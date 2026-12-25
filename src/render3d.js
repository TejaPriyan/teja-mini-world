import { CameraRig, clipCamera, smoothAngle } from './camera-rig.js';
import { buildArena, assetObject } from './arenas3d.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { buildAssetCity } from './city3d.js';
import { W, H, ROAD, roadsX, roadsY, door, RAIL_Y, navigationRoute } from './world.js';

const S = 24;

function townGroundY(x, y) {
  if (roadsX.some((v) => Math.abs(v - x) <= ROAD / 2) || roadsY.some((v) => Math.abs(v - y) <= ROAD / 2)) {
    return 0.08;
  }
  if (
    roadsX.some((v) => Math.abs(v - x) <= ROAD / 2 + 72) ||
    roadsY.some((v) => Math.abs(v - y) <= ROAD / 2 + 72)
  ) {
    return 0.035;
  }
  if (y > H - 240) return 0.012;
  return 0;
}

export class WorldRenderer {
  constructor(host) {
    this.host = host;
    this.cameraRig = new CameraRig();
    this.cameraRoom = null;
    this.models = {};
    this.clips = {};
    this.modelStats = {};
    this.dynamic = new Map();
    this.emoteMaterials = new Map();
    this.boltPool = [];
    this.rainPool = [];
    this.townLamps = [];
    this.mode = '';

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#a8c3b3');
    this.scene.fog = new THREE.Fog('#a8c3b3', 55, 145);
    this.camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 450);

    this.sun = new THREE.DirectionalLight('#fff1cc', 2.4);
    this.sun.position.set(35, 65, 25);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 185 });
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight('#deeff3', '#657648', 2.4);
    this.scene.add(this.hemi);

    // Pooled warm point lights activated near streetlights during night mode.
    this.nightLights = Array.from({ length: 3 }, () => {
      const l = new THREE.PointLight('#ffcf78', 0, 18, 1.6);
      this.scene.add(l);
      return l;
    });

    // Dedicated siren point light for emergency vehicles.
    this.sirenLight = new THREE.PointLight('#ff3b30', 0, 16, 1.4);
    this.scene.add(this.sirenLight);

    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.focus = new THREE.Vector3();
    this.closeCamera = true;
    this.restPromise = Promise.resolve();
  }

  async _loadList(loader, names) {
    await Promise.all(
      names.map(async (n) => {
        if (this.models[n]) return;
        try {
          const g = await loader.loadAsync('/new-assets/models/' + n + '.glb');
          g.scene.traverse((o) => {
            if (o.isMesh) {
              o.castShadow = !/road|railroad|floor/.test(n);
              o.receiveShadow = true;
            }
          });
          this.models[n] = g.scene;
          this.clips[n] = g.animations;
          g.scene.updateMatrixWorld(true);
          const b = new THREE.Box3().setFromObject(g.scene);
          this.modelStats[n] = {
            size: b.getSize(new THREE.Vector3()),
            center: b.getCenter(new THREE.Vector3()),
            minY: b.min.y,
          };
        } catch (err) {
          console.warn('Model unavailable:', n);
        }
      }),
    );
  }

  async load() {
    const loader = new GLTFLoader();
    const core = [
      'building-a', 'building-b', 'building-c', 'building-d',
      'building-e', 'building-f', 'building-g', 'building-h',
      'sedan', 'taxi', 'police', 'delivery', 'hatchback-sports',
      'character-male-a', 'character-female-a', 'train', 'boat-sail-a', 'craft_racer',
    ];
    const manifest = await fetch('/new-assets/models/manifest.json').then((r) => r.json());
    const manifestKeys = Object.keys(manifest);
    const townKeys = manifestKeys.filter(
      (n) =>
        n.startsWith('city-kit-') ||
        n.startsWith('modular-buildings--') ||
        n.startsWith('racing-kit--road') ||
        n.startsWith('racing-kit--light') ||
        n.startsWith('train-kit--') ||
        n.startsWith('nature-kit--') ||
        n.startsWith('watercraft-pack--') ||
        n.startsWith('car-kit--') ||
        n.startsWith('blaster-kit21--') ||
        n.startsWith('food-kit--') ||
        n.startsWith('cube-pets--') ||
        n.startsWith('furniture-kit--') ||
        n === 'mini-arcade--arcade-machine' ||
        n === 'mini-arcade--prize-wheel' ||
        n === 'mini-arcade--prizes',
    );
    const rest = manifestKeys.filter((n) => !townKeys.includes(n));
    await this._loadList(loader, [...new Set([...core, ...townKeys])]);
    this.restPromise = this._loadList(loader, rest);
  }

  ensureAll() {
    return this.restPromise;
  }

  box(x, y, z, w, h, d, color, root = this.root) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 }),
    );
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = h > 0.2;
    mesh.receiveShadow = true;
    mesh.userData.owned = true;
    root.add(mesh);
    return mesh;
  }

  model(name, size, height = false) {
    const src = this.models[name];
    if (!src) {
      console.warn('Missing model:', name);
      return new THREE.Group();
    }
    const m = cloneSkeleton(src);
    const wrap = new THREE.Group();
    const stat = this.modelStats[name];
    let v, c, minY;
    if (stat) {
      v = stat.size;
      c = stat.center;
      minY = stat.minY;
    } else {
      m.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(m);
      v = b.getSize(new THREE.Vector3());
      c = b.getCenter(new THREE.Vector3());
      minY = b.min.y;
    }
    const scale = size / (height ? v.y : Math.max(v.x, v.z));
    m.scale.multiplyScalar(scale);
    m.position.set(-c.x * scale, -minY * scale, -c.z * scale);
    wrap.add(m);
    wrap.userData.minY = 0;
    wrap.userData.height = v.y * scale;
    wrap.userData.size = new THREE.Vector3(v.x * scale, v.y * scale, v.z * scale);

    if (name.startsWith('character') || name.includes('character-') || name.startsWith('cube-pets--')) {
      const mixer = new THREE.AnimationMixer(m);
      const clips = this.clips[name] || [];
      wrap.userData.mixer = mixer;
      wrap.userData.actions = Object.fromEntries(clips.map((clip) => [clip.name, clip]));
      wrap.userData.walk = clips.find((clip) => /walk|run|jump/i.test(clip.name)) || clips[0];
      wrap.userData.idle = clips.find((clip) => /idle/i.test(clip.name)) || clips[0];
    }
    return wrap;
  }

  emoteMaterial(kind) {
    if (this.emoteMaterials.has(kind)) return this.emoteMaterials.get(kind);
    const meta = {
      emote_exclamation: { sym: '!', bg: '#ffcf48', fg: '#16243a' },
      emote_cash: { sym: '$', bg: '#63e294', fg: '#0f281e' },
      emote_heart: { sym: '♥', bg: '#ff7b89', fg: '#2b0d14' },
      emote_star: { sym: '★', bg: '#79d8ff', fg: '#10273b' },
      emote_faceHappy: { sym: '☺', bg: '#ffe793', fg: '#1c2b3a' },
    }[kind] || { sym: '!', bg: '#ffcf48', fg: '#16243a' };

    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = meta.bg;
    g.beginPath();
    g.arc(48, 44, 34, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#0f1c30';
    g.stroke();
    g.font = 'bold 42px Arial';
    g.fillStyle = meta.fg;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(meta.sym, 48, 46);
    const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: true });
    this.emoteMaterials.set(kind, mat);
    return mat;
  }

  label(text, x, z, color = '#fff1ce', y = 6) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#0b1734ed';
    g.beginPath();
    g.roundRect(0, 0, 512, 96, 16);
    g.fill();
    g.font = 'bold 31px Arial';
    g.fillStyle = color;
    g.textAlign = 'center';
    g.fillText(text, 256, 59);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
    sp.position.set(x, y, z);
    sp.scale.set(6, 1.125, 1);
    sp.userData.owned = true;
    this.root.add(sp);
    return sp;
  }

  clear() {
    this.root.traverse((o) => {
      if (o.userData.owned) {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      }
    });
    this.scene.remove(this.root);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.dynamic.clear();
    this.boltPool = [];
    this.rainPool = [];
    this.townLamps = [];
    for (const l of this.nightLights) l.intensity = 0;
    this.sirenLight.intensity = 0;
  }

  setupTown() {
    buildAssetCity(this);
  }

  worldBounds(m) {
    return new THREE.Box3().setFromObject(m);
  }

  bounds(m) {
    return new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
  }

  ring(size, color) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(size, 0.07, 8, 32),
      new THREE.MeshBasicMaterial({ color }),
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  dynamicModel(id, model, size, height = false) {
    const existing = this.dynamic.get(id);
    if (existing && existing.userData.modelName === model) {
      return existing;
    }
    if (existing) {
      this.root.remove(existing);
      this.dynamic.delete(id);
    }
    const m = this.model(model, size, height || model.startsWith('character') || model.startsWith('cube-pets--'));
    m.userData.modelName = model;
    this.root.add(m);
    this.dynamic.set(id, m);
    return m;
  }

  renderTown(
    t,
    { night = false, weather = 'clear', moving = false, character = 'man', weapon = null, dt = 1 / 60, running = false } = {},
  ) {
    if (this.mode !== 'town') this.setupTown();
    this.streamCity(t.player.x, t.player.y);

    const isSunset = !night && weather === 'sunset';
    const isRain = weather === 'rain';

    // Synchronized atmosphere & lighting across directional sun, sky hemisphere, and streetlamps.
    this.sun.intensity = night ? 0.65 : isRain ? 1.35 : isSunset ? 2.1 : 2.4;
    this.sun.color.set(night ? '#a8c4ff' : isSunset ? '#ffae63' : isRain ? '#c8d9e6' : '#fff1cc');
    this.hemi.intensity = night ? 0.55 : isRain ? 1.4 : isSunset ? 1.85 : 2.3;
    this.hemi.color.set(night ? '#446394' : isSunset ? '#f7b28b' : isRain ? '#7890a8' : '#deeff3');
    this.hemi.groundColor.set(night ? '#1c2432' : isSunset ? '#6d553e' : '#657648');
    this.scene.background.set(night ? '#12223f' : isSunset ? '#d98a6c' : isRain ? '#536e85' : '#82c8ed');
    this.scene.fog.color.copy(this.scene.background);

    if ((night || isSunset) && this.townLamps.length) {
      const nearest = this.townLamps
        .map((lamp) => ({
          lamp,
          d: Math.hypot(lamp.position.x - t.player.x / S, lamp.position.z - t.player.y / S),
        }))
        .sort((a, b) => a.d - b.d)
        .slice(0, this.nightLights.length);
      this.nightLights.forEach((light, i) => {
        const pick = nearest[i];
        if (pick) {
          light.position.set(pick.lamp.position.x, 4.4, pick.lamp.position.z);
          light.intensity = night ? 10 : 5;
        } else {
          light.intensity = 0;
        }
      });
    } else {
      for (const l of this.nightLights) l.intensity = 0;
    }

    // Emergency vehicle siren flasher when driving ambulance, firetruck, or police cruiser.
    if (t.car && t.car.siren) {
      const redPhase = Math.floor(t.time * 8) % 2 === 0;
      this.sirenLight.color.set(redPhase ? '#ff3b30' : '#2dabff');
      this.sirenLight.position.set(t.car.x / S, 2.8, t.car.y / S);
      this.sirenLight.intensity = 9;
    } else {
      this.sirenLight.intensity = 0;
    }

    // Lazy-instantiate and animate cars within active streaming range.
    for (const c of t.cars) {
      const near = Math.hypot(c.x - t.player.x, c.y - t.player.y) < 5200;
      const existing = this.dynamic.get(c.id);
      if (!near) {
        if (existing) existing.visible = false;
        continue;
      }
      const carSize = c.bike ? 2 : c.model?.includes('firetruck') || c.model?.includes('truck') ? 5.2 : 4.6;
      const m = existing || this.dynamicModel(c.id, c.model, carSize);
      m.visible = true;
      m.position.set(c.x / S, townGroundY(c.x, c.y), c.y / S);
      m.rotation.y = -c.angle + Math.PI / 2;
    }

    // Lazy-instantiate NPCs within range with ground-flush walk/idle cycles and floating emote badges.
    for (const n of t.npcs) {
      const near = Math.hypot(n.x - t.player.x, n.y - t.player.y) < 3400;
      const existing = this.dynamic.get(n.id);
      const badge = this.dynamic.get(n.id + '-emote');
      if (!near) {
        if (existing) existing.visible = false;
        if (badge) badge.visible = false;
        continue;
      }
      const m = existing || this.dynamicModel(n.id, n.type === 'man' ? 'character-male-a' : 'character-female-a', 1.72, true);
      m.visible = true;
      m.position.set(n.x / S, townGroundY(n.x, n.y), n.y / S);
      m.rotation.y = -(n.angle ?? 0) + Math.PI / 2;
      this.animate(m, t.time, n.walking !== false);

      if (n.activeEmote) {
        let sp = badge;
        if (!sp) {
          sp = new THREE.Sprite(this.emoteMaterial(n.activeEmote));
          sp.scale.set(0.62, 0.62, 1);
          this.root.add(sp);
          this.dynamic.set(n.id + '-emote', sp);
        } else {
          sp.material = this.emoteMaterial(n.activeEmote);
        }
        sp.visible = true;
        sp.position.set(n.x / S, townGroundY(n.x, n.y) + 2.25 + Math.sin(t.time * 4 + n.phase) * 0.08, n.y / S);
      } else if (badge) {
        badge.visible = false;
      }
    }

    // Living wildlife across Clover Farmlands, Woodlands, and Bluewater Beach.
    for (const w of t.wildlife || []) {
      const near = Math.hypot(w.x - t.player.x, w.y - t.player.y) < 3800;
      const existing = this.dynamic.get(w.id);
      if (!near) {
        if (existing) existing.visible = false;
        continue;
      }
      const m = existing || this.dynamicModel(w.id, w.model, w.height, true);
      m.visible = true;
      m.position.set(w.x / S, townGroundY(w.x, w.y) + (w.hop || 0) * 0.09, w.y / S);
      m.rotation.y = -(w.angle ?? 0) + Math.PI / 2;
      this.animate(m, t.time, true);
    }

    // Offshore sailboats cruising along Bluewater Coast.
    for (const boat of t.boats || []) {
      const near = Math.hypot(boat.x - t.player.x, boat.y - t.player.y) < 5500;
      const existing = this.dynamic.get(boat.id);
      if (!near) {
        if (existing) existing.visible = false;
        continue;
      }
      const m = existing || this.dynamicModel(boat.id, 'boat-sail-a', 4.4);
      m.visible = true;
      m.position.set(boat.x / S, 0.04 + Math.sin(t.time * 2.4 + boat.x * 0.01) * 0.06, boat.y / S);
      m.rotation.y = -boat.angle + Math.PI / 2;
    }

    // Companion pet trotting behind the player.
    const existingPet = this.dynamic.get('player-pet');
    if (t.pet && !t.pet.hidden) {
      const pm = this.dynamicModel('player-pet', t.pet.model, t.pet.height || 0.65, true);
      pm.visible = true;
      pm.position.set(t.pet.x / S, townGroundY(t.pet.x, t.pet.y) + (t.pet.hop || 0), t.pet.y / S);
      pm.rotation.y = smoothAngle(pm.rotation.y || 0, -(t.pet.angle ?? 0) + Math.PI / 2, dt, 14);
      this.animate(pm, t.time, true);
    } else if (existingPet) {
      existingPet.visible = false;
    }

    // Hero character synced to ground level and walking/sprinting clips.
    for (const [id, m] of this.dynamic) {
      if (id.startsWith('hero-')) m.visible = false;
    }
    const p = this.dynamicModel('hero-' + character, character === 'woman' ? 'character-female-a' : 'character-male-a', 1.72, true);
    p.visible = !t.car && t.ride <= 0;
    p.position.set(t.player.x / S, townGroundY(t.player.x, t.player.y), t.player.y / S);
    p.rotation.y = smoothAngle(p.rotation.y, -t.player.angle + Math.PI / 2, dt, 14);
    this.animate(p, t.time, moving ? (running ? 'sprint' : 'walk') : 'idle');

    // Three-car coastline train resting flush on rail crown (+0.105m).
    for (let i = 0; i < 3; i++) {
      const m = this.dynamicModel('train' + i, 'train', 8);
      m.position.set((t.train.x - i * 195 * t.train.direction) / S, 0.105, RAIL_Y / S);
      m.rotation.y = t.train.direction * Math.PI / 2;
    }

    // GPS route and bouncing target marker.
    const activeTarget = t.dispatchTarget || (t.target ? door(t.target) : null);
    this.marker.visible = !!activeTarget;
    const routeKey =
      (t.dispatchTarget ? `${t.dispatchTarget.x},${t.dispatchTarget.y}` : t.target?.id) +
      ':' +
      Math.floor(t.player.x / 80) +
      ':' +
      Math.floor(t.player.y / 80);
    if (this.routeKey !== routeKey || !this.root.getObjectByName('gps-route')) {
      this.routeKey = routeKey;
      const old = this.root.getObjectByName('gps-route');
      if (old) {
        this.root.remove(old);
        old.geometry.dispose();
        old.material.dispose();
      }
      if (activeTarget) {
        const points = navigationRoute(t.player, activeTarget).map((pt) => new THREE.Vector3(pt.x / S, 0.16, pt.y / S));
        const path = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(points),
          new THREE.LineDashedMaterial({ color: '#ffdb65', dashSize: 1.4, gapSize: 0.65, depthTest: true }),
        );
        path.name = 'gps-route';
        path.userData.owned = true;
        path.computeLineDistances();
        this.root.add(path);
      }
    }
    if (activeTarget) {
      this.marker.position.set(activeTarget.x / S, 0.28, activeTarget.y / S);
      this.marker.scale.setScalar(1 + Math.sin(t.time * 3) * 0.12);
    }

    // Interactive blaster targets in parks & plazas.
    for (const tgt of t.targets || []) {
      const near = tgt.respawn <= 0 && Math.hypot(tgt.x - t.player.x, tgt.y - t.player.y) < 3500;
      const existing = this.dynamic.get('tgt-' + tgt.id);
      if (!near) {
        if (existing) existing.visible = false;
        continue;
      }
      const m = existing || this.dynamicModel('tgt-' + tgt.id, 'mini-dungeon--crystal', 1.2, true);
      m.visible = true;
      m.position.set(tgt.x / S, 0.35 + Math.sin(t.time * 3 + tgt.x) * 0.12, tgt.y / S);
      m.rotation.y = t.time * 1.4;
    }

    // Attached hand blaster aligned cleanly with hero facing.
    for (const [id, m] of this.dynamic) {
      if (id.startsWith('blaster-')) m.visible = false;
    }
    if (weapon && t.ride <= 0) {
      const gun = this.dynamicModel(weapon, 'blaster-kit21--' + weapon, 0.65);
      gun.visible = !t.car;
      const facing = -p.rotation.y + Math.PI / 2;
      const fx = Math.cos(facing);
      const fz = Math.sin(facing);
      gun.position.set(p.position.x - fz * 0.24 + fx * 0.32, p.position.y + 1.0, p.position.z + fx * 0.24 + fz * 0.32);
      gun.rotation.y = p.rotation.y;
    }

    // Pooled projectiles (zero per-frame mesh allocation or leak).
    const shots = t.shots || [];
    while (this.boltPool.length < shots.length) {
      const m = this.model('blaster-kit21--bullet-foam', 0.35);
      this.root.add(m);
      this.boltPool.push(m);
    }
    for (let i = 0; i < this.boltPool.length; i++) {
      const m = this.boltPool[i];
      if (i < shots.length) {
        const b = shots[i];
        m.visible = true;
        m.position.set(b.x / S, townGroundY(b.x, b.y) + 1.0, b.y / S);
        m.rotation.y = -b.angle + Math.PI / 2;
      } else {
        m.visible = false;
      }
    }

    // Pooled 3D rain streaks when rain weather is active.
    if (isRain) {
      while (this.rainPool.length < 45) {
        const drop = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.75, 0.03),
          new THREE.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.55 }),
        );
        drop.userData.owned = true;
        this.root.add(drop);
        this.rainPool.push(drop);
      }
      const px = t.player.x / S;
      const pz = t.player.y / S;
      for (let i = 0; i < this.rainPool.length; i++) {
        const drop = this.rainPool[i];
        drop.visible = true;
        const ox = ((i * 7.3) % 28) - 14;
        const oz = ((i * 11.7) % 28) - 14;
        const ry = 14 - (((t.time * 22 + i * 1.9) % 14));
        drop.position.set(px + ox, ry, pz + oz);
      }
    } else {
      for (const drop of this.rainPool) drop.visible = false;
    }

    this.follow(t.player.x / S, t.player.y / S, false, {
      dt,
      heading: townHeading(t),
      moving: moving || t.ride > 0,
      driving: !!t.car,
    });
    this.draw();
  }

  get yaw() {
    return this.cameraRig.yaw;
  }

  set yaw(value) {
    this.cameraRig.yaw = value;
  }

  groundPoint(clientX, clientY, planeY = 0.8) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY), hit)
      ? { x: hit.x * S, y: hit.z * S }
      : null;
  }

  follow(x, z, mini = false, { dt = 1 / 60, heading = -Math.PI / 2, moving = false, driving = false } = {}) {
    if (mini) {
      this.camera.position.set(25, 38, 48);
      this.camera.lookAt(25, 0, 18.5);
      this.sun.position.set(42, 65, 34);
      this.sun.target.position.set(25, 0, 18.5);
      this.sun.target.updateMatrixWorld();
      return;
    }
    this.cameraRig.update(dt, heading, moving, driving);
    const target = new THREE.Vector3(x, 1.3, z);
    const offset = this.cameraRig.offset();
    if (!this.cameraReady) this.focus.copy(target);
    else this.focus.lerp(target, 1 - Math.exp(-14 * dt));
    const desired = { x: this.focus.x + offset.x, y: this.focus.y + offset.y, z: this.focus.z + offset.z };
    const boxes = (this.buildingMeshes || []).map((m) => m.userData.cameraBox).filter(Boolean);
    const safe = clipCamera(this.focus, desired, boxes, this.cameraRoom);
    const destination = new THREE.Vector3(safe.x, safe.y, safe.z);
    if (!this.cameraReady) {
      this.camera.position.copy(destination);
      this.cameraReady = true;
    } else {
      this.camera.position.lerp(destination, 1 - Math.exp(-12 * dt));
    }
    const final = clipCamera(this.focus, this.camera.position, boxes, this.cameraRoom);
    this.camera.position.set(final.x, final.y, final.z);
    this.camera.lookAt(this.focus);

    // Snap directional shadow camera target to texel grid to prevent shadow edge shimmer.
    const texel = 110 / 2048;
    const sx = Math.round(x / texel) * texel;
    const sz = Math.round(z / texel) * texel;
    this.sun.position.set(sx + 35, 65, sz + 25);
    this.sun.target.position.set(sx, 0, sz);
    this.sun.target.updateMatrixWorld();
  }

  setupMini(g) {
    buildArena(this, g);
  }

  objectFor(o, weapon) {
    const asset = assetObject(this, o, weapon);
    if (asset) return asset;
    let obj;
    if (['player', 'customer'].includes(o.kind)) {
      obj = this.model(o.kind === 'player' ? 'character-male-a' : 'character-female-a', 1.85, true);
    } else if (o.kind === 'ship') {
      obj = this.model('craft_racer', 2.2);
    } else if (o.kind === 'enemyShip') {
      obj = this.model('space-kit--craft_miner', 2.2);
    } else if (o.kind === 'car' || o.kind === 'rival') {
      obj = this.model(o.kind === 'car' ? 'hatchback-sports' : 'taxi', 2.6);
    } else if (o.kind === 'boat') {
      obj = this.model('boat-sail-a', 2.6);
    } else {
      obj = new THREE.Group();
      const colors = {
        rock: '#7e8b86',
        enemy: '#b77486',
        crystal: '#93ceeb',
        chest: '#d9ac65',
        star: '#f6d074',
        shot: '#9df6d7',
        coffee: '#f2e7cc',
        bread: '#d4a363',
        table: '#ad835f',
        barrier: '#da9177',
        plot: '#98734f',
      };
      const sizes = {
        rock: [2, 1.3, 2],
        enemy: [1.2, 1.4, 1.2],
        crystal: [0.65, 1.3, 0.65],
        star: [0.7, 0.7, 0.7],
        chest: [1.2, 0.7, 1],
        shot: [0.15, 0.2, 0.8],
        table: [3.3, 1.1, 2],
        barrier: [3, 1, 1],
        plot: [3.3, 0.15, 2.9],
        bin: [3, 1.7, 3],
        parcel: [1.3, 1.1, 1.3],
      };
      const size = sizes[o.kind] || [1.5, 0.8, 1.5];
      this.box(0, 0, 0, ...size, o.color || colors[o.kind] || '#dfca8a', obj);
      if (o.kind === 'plot') {
        const crop = this.box(0, 0.15, 0, 1, 0.8, 1, '#e9c16c', obj);
        crop.name = 'crop';
      }
      if (o.kind === 'enemy') {
        this.box(-0.28, 0.8, -0.61, 0.18, 0.18, 0.03, '#fff', obj);
        this.box(0.28, 0.8, -0.61, 0.18, 0.18, 0.03, '#fff', obj);
      }
    }
    return obj;
  }

  renderMini(g, { dt = 1 / 60, weapon = null } = {}) {
    if (this.mode !== g.id) this.setupMini(g);
    this.sun.intensity = g.id === 'space' || g.id === 'dungeon' ? 1.5 : 2.3;
    this.sun.color.set('#fff1cc');
    this.hemi.intensity = g.id === 'space' ? 1.0 : 2.1;

    const entities = [...g.entities, ...g.shots, g.player];
    const ids = new Set(entities.map((e) => e.id));
    for (const [id, m] of this.dynamic) {
      if (!ids.has(id)) {
        this.root.remove(m);
        this.dynamic.delete(id);
      }
    }
    for (const o of entities) {
      let m = this.dynamic.get(o.id);
      if (!m) {
        m = this.objectFor(o, weapon);
        this.root.add(m);
        this.dynamic.set(o.id, m);
      }
      m.position.set(o.x / S, 0.02, o.y / S);
      if (o.id === 'player') {
        m.position.y += Math.sin((g.jump / 0.8) * Math.PI) * 2;
        m.visible = !(g.invul > 0 && Math.floor(g.time * 12) % 2);
        m.rotation.y = -(o.angle ?? -Math.PI / 2) + Math.PI / 2;
        this.animate(m, g.time, !!g.moving);
      } else if (o.kind === 'customer' || o.kind === 'enemy') {
        m.rotation.y = -(o.angle ?? 0) + Math.PI / 2;
        this.animate(m, g.time, true);
      } else if (o.kind === 'shot') {
        m.rotation.y = -(o.angle ?? -Math.PI / 2) + Math.PI / 2;
      } else if (o.kind === 'rival' || o.kind === 'boat' || o.kind === 'enemyShip') {
        m.rotation.y = -(o.angle ?? 0) + Math.PI / 2;
      } else if (o.kind === 'plot') {
        const crop = m.getObjectByName('crop');
        if (crop) {
          crop.visible = o.state > 0;
          crop.scale.setScalar(o.state === 1 ? 0.45 : 1);
        }
      } else if (o.kind === 'rock' && g.id === 'space') {
        m.rotation.y = g.time * 0.4 + o.x * 0.01;
        m.rotation.x = g.time * 0.25;
      } else if (['star', 'crystal'].includes(o.kind)) {
        m.rotation.y = g.time * 2;
        m.position.y = 0.65 + Math.sin(g.time * 3) * 0.18;
      }
      if (o.kind === 'boat') m.position.y = 0.06 + Math.sin(g.time * 3 + o.x * 0.02) * 0.08;
    }

    if (g.id === 'race' && this.raceMarker) {
      const cp = g.checks[g.check];
      this.raceMarker.position.set(cp.x / S, 0.14, cp.y / S);
    }
    if (g.id === 'race') {
      const p = g.player;
      const x = p.x / S;
      const z = p.y / S;
      const desired = new THREE.Vector3(x - Math.cos(p.angle) * 7, 5, z - Math.sin(p.angle) * 7);
      if (!this.cameraReady) {
        this.camera.position.copy(desired);
        this.cameraReady = true;
      } else {
        this.camera.position.lerp(desired, 1 - Math.exp(-5.5 * dt));
      }
      this.camera.lookAt(x + Math.cos(p.angle) * 3, 1, z + Math.sin(p.angle) * 3);
      this.sun.position.set(x + 25, 55, z + 20);
      this.sun.target.position.set(x, 0, z);
      this.sun.target.updateMatrixWorld();
    } else {
      this.follow(0, 0, true, { dt });
    }
    this.draw();
  }

  animate(m, time, motion) {
    const u = m.userData;
    if (!u.mixer) return;
    const name = typeof motion === 'string' ? motion : motion ? 'walk' : 'idle';
    const clip = u.actions?.[name] || (motion ? u.walk : u.idle);
    if (clip && u.current !== clip) {
      if (u.current) u.mixer.clipAction(u.current).fadeOut(0.14);
      u.mixer.clipAction(clip).reset().fadeIn(0.14).play();
      u.current = clip;
    }
    const dt = Math.max(0, Math.min(0.1, time - (u.lastTime ?? time)));
    u.lastTime = time;
    u.mixer.update(dt);
  }

  draw() {
    if (
      this.renderer.domElement.width !== Math.floor(innerWidth * this.renderer.getPixelRatio()) ||
      this.renderer.domElement.height !== Math.floor(innerHeight * this.renderer.getPixelRatio())
    ) {
      this.renderer.setSize(innerWidth, innerHeight);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
    }
    this.renderer.render(this.scene, this.camera);
  }
}

function townHeading(t) {
  return t.car ? t.car.angle : t.ride > 0 ? (t.train.direction === 1 ? 0 : Math.PI) : t.player.angle;
}
