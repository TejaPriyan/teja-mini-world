import { smoothAngle } from './camera-rig.js';
import { foodStock, weaponStock, vehicleStock, petStock } from './economy.js';
import { distance } from './world.js';

export const ROOM = { w: 720, h: 600 };

export function createInterior(venue) {
  const kind =
    venue.id === 'market' || venue.id === 'cafe'
      ? 'food'
      : venue.id === 'range'
        ? 'guns'
        : venue.id === 'dealer'
          ? 'dealer'
          : venue.id === 'home'
            ? 'home'
            : venue.id === 'exhibition'
              ? 'expo'
              : ['farm', 'factory', 'harbor', 'dungeon', 'park', 'race', 'marble'].includes(venue.id)
                ? venue.id
                : 'arcade';

  const room = {
    venue,
    kind,
    player: { x: 360, y: 520, angle: -Math.PI / 2 },
    exit: { x: 360, y: 560 },
    hotspots: [],
    props: [],
    counter: { x: 360, y: 285 },
    time: 0,
  };

  const prop = (model, x, y, size, w = 65, h = 65, elevation = 0, height = false) =>
    room.props.push({ model, x, y, size, w, h, elevation, height });

  if (kind === 'food') {
    const tops = [2.08, 1.71, 1.05];
    for (let i = 0; i < 3; i++) {
      prop('mini-market--' + ['display-fruit', 'display-bread', 'freezer'][i], 150 + i * 210, 150, 2.4, 80, 80);
      prop('food-kit--' + ['burger', 'pizza', 'apple'][i], 150 + i * 210, 150, 0.42, 0, 0, tops[i]);
    }
    room.counter = { x: 360, y: 450 };
    room.clerk = { x: 360, y: 330 };
    prop('furniture-kit--table', 360, 390, 3.6, 120, 50);
    prop('mini-market--cash-register', 395, 390, 0.55, 0, 0, 1.42);
    for (const x of [140, 580]) {
      prop('furniture-kit--table', x, 400, 1.7, 50, 36);
      prop('furniture-kit--chair', x + 58, 400, 0.88, 25, 25, 0, true);
    }
  } else if (kind === 'guns') {
    for (let i = 0; i < 3; i++) {
      prop('blaster-kit21--crate-medium', 155 + i * 205, 170, 1.8, 68, 68, 0);
      prop('blaster-kit21--crate-medium', 155 + i * 205, 170, 1.6, 0, 0, 0.42);
      prop('blaster-kit21--blaster-' + ['a', 'b', 'c'][i], 155 + i * 205, 170, 1.0, 0, 0, 0.80);
    }
    room.counter = { x: 360, y: 450 };
    room.clerk = { x: 360, y: 330 };
    prop('furniture-kit--table', 360, 390, 3.6, 120, 50);
    prop('mini-market--cash-register', 405, 390, 0.55, 0, 0, 1.42);
  } else if (kind === 'dealer') {
    prop('car-kit--sedan-sports', 155, 185, 4.4, 110, 82);
    prop('car-kit--race', 565, 185, 4.4, 110, 82);
    prop('car-kit--ambulance', 155, 420, 4.6, 110, 82);
    prop('car-kit--firetruck', 565, 420, 4.8, 110, 82);
    room.counter = { x: 360, y: 365 };
    room.clerk = { x: 360, y: 245 };
    prop('furniture-kit--table', 360, 305, 3.2, 110, 46);
    prop('mini-market--cash-register', 385, 305, 0.55, 0, 0, 1.26);
  } else if (kind === 'home') {
    // Player Home & Companion Pet Sanctuary with bed, lounge, bookcase, home arcade, and pet corner.
    prop('furniture-kit--bedDouble', 145, 165, 2.4, 78, 78, 0, false);
    prop('furniture-kit--loungeDesignSofa', 565, 165, 2.2, 82, 55, 0, false);
    prop('furniture-kit--bookcaseOpen', 140, 360, 1.9, 52, 42, 0, true);
    prop('furniture-kit--cabinetTelevision', 565, 325, 1.8, 62, 42, 0, false);
    prop('furniture-kit--bear', 140, 465, 0.82, 40, 40, 0, true);
    prop('mini-arcade--arcade-machine', 565, 455, 1.85, 58, 58, 0, true);
    petStock.forEach((pet, i) => {
      prop(pet.model, 270 + i * 60, 150, pet.height, 34, 34, 0, true);
    });
    room.counter = { x: 360, y: 390 };
    room.clerk = { x: 360, y: 270 };
    prop('furniture-kit--table', 360, 330, 3.0, 100, 44);
    prop('mini-arcade--prizes', 360, 330, 0.85, 0, 0, 1.18);
  } else if (['farm', 'factory', 'harbor', 'dungeon', 'park', 'race', 'marble'].includes(kind)) {
    const sets = {
      farm: [
        ['mini-market--display-fruit', 155, 170, 2.2, false],
        ['car-kit--tractor', 550, 190, 3.9, false],
        ['food-kit--corn', 160, 410, 1.0, false],
        ['food-kit--carrot', 550, 410, 1.0, false],
      ],
      factory: [
        ['blaster-kit21--crate-medium', 150, 180, 2.2, false],
        ['blaster-kit21--crate-medium', 550, 180, 2.2, false],
        ['mini-market--shelf-boxes', 150, 400, 2.2, false],
        ['car-kit--truck', 540, 420, 4.6, false],
      ],
      harbor: [
        ['boat-sail-a', 155, 210, 4.5, false],
        ['mini-dungeon--chest', 550, 170, 1.4, false],
        ['mini-dungeon--barrel', 550, 380, 1.2, false],
      ],
      dungeon: [
        ['mini-dungeon--chest', 155, 190, 1.5, false],
        ['mini-dungeon--barrel', 555, 190, 1.3, false],
        ['mini-dungeon--weapon-sword', 150, 400, 1.5, true],
        ['mini-dungeon--shield-round', 550, 400, 1.2, true],
      ],
      park: [
        ['furniture-kit--bench', 155, 190, 0.95, true],
        ['nature-kit--tree_default', 550, 190, 2.9, true],
        ['nature-kit--rock_largeA', 150, 400, 1.9, false],
        ['nature-kit--plant_bush', 550, 400, 1.9, false],
      ],
      race: [
        ['car-kit--race', 160, 210, 4.5, false],
        ['car-kit--sedan-sports', 550, 210, 4.5, false],
        ['car-kit--kart-oobi', 550, 420, 2.0, false],
      ],
      marble: [
        ['marble-kit--curve', 155, 190, 2.8, false],
        ['marble-kit--straight', 155, 400, 2.8, false],
        ['marble-kit--ramp-long-a', 550, 190, 2.8, false],
        ['marble-kit--marble-high', 550, 410, 1.0, false],
      ],
    };
    for (const [name, x, y, size, useHeight] of sets[kind]) {
      prop(name, x, y, size, Math.max(45, size * 24), Math.max(45, size * 24), 0, useHeight);
    }
    room.counter = { x: 360, y: 290 };
    room.clerk = { x: 360, y: 170 };
    prop('furniture-kit--table', 360, 225, 3.0, 100, 46);
    prop('mini-market--cash-register', 360, 225, 0.55, 0, 0, 1.18);
  } else {
    for (let i = 0; i < 4; i++) {
      prop('mini-arcade--' + ['arcade-machine', 'pinball', 'claw-machine', 'dance-machine'][i], 110 + i * 165, 135, 1.9, 60, 65);
    }
    prop('mini-arcade--air-hockey', 155, 375, 2.8, 100, 65);
    prop(kind === 'expo' ? 'car-kit--race' : 'mini-arcade--basketball-game', 565, 365, kind === 'expo' ? 4.4 : 2.3, 115, 85);
    prop('mini-arcade--prize-wheel', 565, 495, 2.2, 55, 45, 0, true);
    room.counter = { x: 360, y: 345 };
    room.clerk = { x: 360, y: 225 };
    prop('furniture-kit--table', 360, 280, 2.9, 98, 44);
    prop('mini-arcade--cash-register', 360, 280, 0.65, 0, 0, 1.14);
  }

  if (kind === 'food') {
    foodStock.forEach((item, i) =>
      room.hotspots.push({
        type: 'foodItem',
        item: item.id,
        label: 'Buy ' + item.name + ' · ' + item.price + ' coins',
        x: 150 + i * 210,
        y: 225,
      }),
    );
  }
  if (kind === 'guns') {
    weaponStock.forEach((item, i) =>
      room.hotspots.push({
        type: 'weaponItem',
        item: item.id,
        label: item.name + ' · Buy / equip · ' + item.price + ' coins',
        x: 155 + i * 205,
        y: 240,
      }),
    );
  }
  if (kind === 'dealer') {
    const spots = [
      { id: 'sports', x: 155, y: 265 },
      { id: 'race', x: 565, y: 265 },
      { id: 'ambulance', x: 250, y: 420 },
      { id: 'firetruck', x: 470, y: 420 },
    ];
    for (const sp of spots) {
      const v = vehicleStock.find((i) => i.id === sp.id);
      room.hotspots.push({
        type: 'vehicleItem',
        item: v.id,
        label: `Buy ${v.name} · ${v.price} coins`,
        x: sp.x,
        y: sp.y,
      });
    }
  }
  if (kind === 'home') {
    room.hotspots.push({
      type: 'restBed',
      label: 'Rest in cozy bed · Restore 100% HP',
      x: 145,
      y: 245,
    });
    petStock.forEach((pet, i) => {
      room.hotspots.push({
        type: 'petItem',
        item: pet.id,
        label: `Adopt / walk ${pet.name} · ${pet.price} coins`,
        x: 270 + i * 60,
        y: 210,
      });
    });
    room.hotspots.push({
      type: 'game',
      gameId: 'space',
      label: 'Play Home Arcade · Orbit Shooter',
      x: 495,
      y: 455,
    });
  }
  if (kind === 'expo' || kind === 'arcade') {
    const titles = ['Space Shooter', 'Circuit Race', 'Shooting Range', 'Marble Run'];
    ['space', 'race', 'range', 'marble'].forEach((id, i) =>
      room.hotspots.push({
        type: 'game',
        gameId: kind === 'expo' ? id : venue.id,
        label: 'Play ' + (kind === 'expo' ? titles[i] : venue.tag),
        x: 110 + i * 165,
        y: 200,
      }),
    );
  }
  return room;
}

export function interiorBlocked(room, x, y) {
  return (
    x < 45 ||
    x > ROOM.w - 45 ||
    y < 45 ||
    y > ROOM.h - 30 ||
    room.props.some((p) => p.w && Math.abs(x - p.x) < p.w / 2 + 14 && Math.abs(y - p.y) < p.h / 2 + 14)
  );
}

export function moveInterior(room, dx, dy) {
  const p = room.player;
  if (!interiorBlocked(room, p.x + dx, p.y)) p.x += dx;
  if (!interiorBlocked(room, p.x, p.y + dy)) p.y += dy;
}

export function interiorInteraction(room) {
  if (distance(room.player, room.exit) < 70) return { type: 'exit', label: 'Exit to city' };
  const nearby = room.hotspots
    .filter((p) => distance(room.player, p) < 55)
    .sort((a, b) => distance(room.player, a) - distance(room.player, b));
  if (nearby.length) return nearby[0];
  if (distance(room.player, room.counter) < 75) {
    const type =
      room.kind === 'food'
        ? 'food'
        : room.kind === 'guns'
          ? 'guns'
          : room.kind === 'dealer'
            ? 'dealer'
            : room.kind === 'home'
              ? 'home'
              : 'play';
    return {
      type,
      label: {
        food: 'Browse food at the counter',
        guns: 'Browse blasters at the counter',
        dealer: 'Visit the vehicle dealer',
        home: 'Manage pets, home decor & trophies',
        play: 'Start ' + room.venue.tag,
      }[type],
    };
  }
  return null;
}

export const interiorAction = (room) => interiorInteraction(room)?.type || null;

export function renderInterior3D(r, room, { character = 'man', moving = false, dt = 1 / 60, running = false } = {}) {
  if (r.mode !== 'interior:' + room.venue.id) {
    r.clear();
    r.mode = 'interior:' + room.venue.id;
    r.cameraReady = false;
    r.buildingMeshes = [];
    r.cameraRoom = { min: { x: 1.8, y: 0.4, z: 1.8 }, max: { x: ROOM.w / 24 - 1.8, y: 20, z: ROOM.h / 24 + 3.5 } };
    r.scene.background.set('#16243b');
    r.scene.fog.near = 100;
    r.scene.fog.far = 180;

    const place = (model, x, y, size, elevation = 0, height = false) => {
      const m = r.model(model, size, height);
      m.position.set(x / 24, elevation, y / 24);
      r.root.add(m);
      if (!model.includes('floor') && !model.includes('character') && !model.includes('cube-pets--')) {
        m.updateMatrixWorld(true);
        m.userData.cameraBox = r.worldBounds(m);
        r.buildingMeshes.push(m);
      }
      return m;
    };

    // Floor top sits cleanly at y = 0.00 (-0.12 offset matches 0.12m tile thickness).
    for (let x = 0; x < ROOM.w; x += 96) {
      for (let y = 0; y < ROOM.h; y += 96) {
        place('mini-arcade--floor', x + 48, y + 48, 4, -0.12);
      }
    }
    // Sealed north windowed wall + west/east walls + corner columns + south entrance threshold.
    for (let x = 48; x < ROOM.w; x += 96) place('mini-arcade--wall-window', x, 0, 4, 0);
    for (let y = 48; y < ROOM.h; y += 96) {
      const a = place('mini-arcade--wall', 0, y, 4, 0);
      a.rotation.y = Math.PI / 2;
      const b = place('mini-arcade--wall', ROOM.w, y, 4, 0);
      b.rotation.y = Math.PI / 2;
    }
    for (const [cx, cy] of [
      [0, 0],
      [ROOM.w, 0],
      [0, ROOM.h],
      [ROOM.w, ROOM.h],
    ]) {
      place('mini-arcade--column', cx, cy, 3.8, 0, true);
    }
    place('mini-arcade--column', 288, ROOM.h, 3.6, 0, true);
    place('mini-arcade--column', 432, ROOM.h, 3.6, 0, true);

    for (const p of room.props) place(p.model, p.x, p.y, p.size, p.elevation, p.height);
    place('mini-arcade--character-employee', room.clerk?.x || 360, room.clerk?.y || 175, 1.75, 0, true);

    r.root.updateMatrixWorld(true);
    for (const mesh of r.buildingMeshes) mesh.userData.cameraBox = r.worldBounds(mesh);

    r.label(room.venue.name.toUpperCase(), 15, 1.8, '#7aeeff', 4.4);
    r.label('EXIT TO CITY', 15, 24.4, '#ffe298', 2.2);
    for (const h of room.hotspots) {
      const marker = r.ring(0.65, '#ffd66a');
      marker.position.set(h.x / 24, 0.05, h.y / 24);
      marker.userData.owned = true;
      r.root.add(marker);
      const shortTitle =
        h.type === 'game'
          ? h.label
          : h.type === 'foodItem'
            ? foodStock.find((i) => i.id === h.item)?.name
            : h.type === 'weaponItem'
              ? weaponStock.find((i) => i.id === h.item)?.name
              : h.type === 'vehicleItem'
                ? vehicleStock.find((i) => i.id === h.item)?.name || 'SPORTS CAR'
                : h.type === 'petItem'
                  ? petStock.find((i) => i.id === h.item)?.name.split(' ')[0] || 'PET'
                  : 'REST BED';
      const sign = r.label(shortTitle.toUpperCase(), h.x / 24, (h.y - 45) / 24, '#ffe9ab', 2.4);
      sign.scale.set(2.9, 0.56, 1);
    }
    const ring = r.ring(1.15, '#78f9da');
    ring.position.set(room.counter.x / 24, 0.05, room.counter.y / 24);
    ring.userData.owned = true;
    r.root.add(ring);
  }

  const hero = r.dynamicModel(
    'indoor-' + character,
    character === 'woman' ? 'character-female-a' : 'character-male-a',
    1.72,
    true,
  );
  hero.position.set(room.player.x / 24, 0, room.player.y / 24);
  hero.rotation.y = smoothAngle(hero.rotation.y, -room.player.angle + Math.PI / 2, dt, 14);
  r.animate(hero, room.time, moving ? (running ? 'sprint' : 'walk') : 'idle');
  r.follow(room.player.x / 24, room.player.y / 24, false, { dt, heading: room.player.angle, moving });
  r.draw();
}

export function renderInterior2D(p, room, { character = 'man', moving = false } = {}) {
  if (p.width !== innerWidth || p.height !== innerHeight) p.resize();
  const g = p.ctx;
  g.fillStyle = '#142136';
  g.fillRect(0, 0, p.width, p.height);
  const s = Math.min((p.width - 30) / ROOM.w, (p.height - 140) / ROOM.h);
  g.save();
  g.translate((p.width - ROOM.w * s) / 2, 90);
  g.scale(s, s);

  for (let x = 0; x < ROOM.w; x += 32) {
    for (let y = 0; y < ROOM.h; y += 32) {
      g.drawImage(p.images.city, 7 * 16, 20 * 16, 16, 16, x, y, 32, 32);
    }
  }
  p.rect(0, 0, 720, 30, '#293953');
  p.text(room.venue.name.toUpperCase(), 360, 23, 16);
  p.rect(315, 550, 90, 45, '#294d56');
  p.text('EXIT', 360, 579, 15, '#79f9dc');

  for (const o of room.props) {
    const key = o.model.split('--')[1];
    if (o.model.includes('nature-kit--tree')) p.tree(o.x, o.y);
    else if (p.images[key]) p.sprite(key, o.x, o.y - o.elevation * 25, Math.max(30, o.size * 25), Math.max(30, o.size * 25));
    else p.sprite('table', o.x, o.y, Math.max(40, o.w), Math.max(40, o.h));
  }

  for (const h of room.hotspots) {
    g.strokeStyle = '#c08d1b';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(h.x, h.y, 15, 0, Math.PI * 2);
    g.stroke();
  }

  p.sprite('woman', room.clerk?.x || 360, room.clerk?.y || 175, 28, 43);
  g.strokeStyle = '#7af0cc';
  g.lineWidth = 3;
  g.strokeRect(room.counter.x - 27, room.counter.y - 19, 54, 38);
  p.rect(room.counter.x - 42, room.counter.y + 24, 84, 20, '#0f1b2de6');
  p.text('COUNTER', room.counter.x, room.counter.y + 39, 11, '#7af0cc');

  p.sprite(character + (moving ? (Math.floor(room.time * 8) % 2) + 1 : ''), room.player.x, room.player.y - 8, 28, 42);
  g.restore();
}
