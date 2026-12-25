import { paintAssetCity } from './city-art.js';
import { W, H, roadsX, roadsY, door, RAIL_Y, buildings, navigationRoute } from './world.js';

export class PixelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = {};
    this.width = 0;
    this.height = 0;
    this.scale = 1;
    this.camera = { x: 0, y: 0 };
  }

  async load() {
    const paths = {
      manRide: 'characters/man_cycle.png',
      womanRide: 'characters/woman_cycle.png',
      manFall: 'characters/man_fall.png',
      womanFall: 'characters/woman_fall.png',
      man: 'characters/man.png',
      man1: 'characters/man_walk1.png',
      man2: 'characters/man_walk2.png',
      woman: 'characters/woman.png',
      woman1: 'characters/woman_walk1.png',
      woman2: 'characters/woman_walk2.png',
      ship: 'space/pixel-ship.png',
      enemyShip: 'space/pixel-enemy.png',
      town: 'tiles/tiny-town.png',
      city: 'tiles/roguelike-modern-city.png',
      pico: 'tiles/pico-city.png',
      farm: 'tiles/tiny-farm.png',
      gunner: 'characters/gunner.png',
      robot: 'characters/robot.png',
      spacebg: 'space/background.png',
      laser: 'space/laser.png',
      boat: 'items/boat.png',
    };
    for (const n of [
      'arcade-machine', 'pinball', 'claw-machine', 'dance-machine', 'air-hockey', 'prize-wheel', 'prizes',
      'corn', 'tomato', 'tractor', 'truck', 'shelf-boxes', 'barrel', 'weapon-sword', 'shield-round',
      'curve', 'straight', 'ramp-long-a', 'basketball-game', 'race', 'sedan-sports', 'kart-oobi',
      'blaster-b', 'blaster-c', 'blaster-d', 'cash-register', 'display-fruit', 'display-bread',
      'freezer', 'burger', 'pizza', 'apple', 'blaster-a', 'marble-high', 'rocks', 'character-orc',
      'table', 'chest', 'coin', 'potion', 'carrot', 'crate-medium', 'cup-coffee', 'bread',
      'train-tram-classic', 'bullet-foam', 'detail-parasol-a', 'ambulance', 'firetruck', 'garbage-truck', 'cone',
      'animal-dog', 'animal-cat', 'animal-fox', 'animal-bunny', 'animal-cow', 'animal-deer', 'animal-crab', 'animal-chick',
      'bedDouble', 'bookcaseOpen', 'bear', 'loungeDesignSofa', 'cabinetTelevision',
      'emote_alert', 'emote_cash', 'emote_heart', 'emote_star', 'emote_exclamation', 'emote_faceHappy',
    ]) {
      paths[n] = 'items/' + n + '.png';
    }
    for (const n of ['sports_red', 'sedan_blue', 'taxi', 'van', 'police', 'bus', 'cycle', 'scooter']) {
      paths[n] = 'cars/' + n + '.png';
    }
    await Promise.all(
      Object.entries(paths).map(
        ([k, p]) =>
          new Promise((resolve) => {
            const im = new Image();
            im.onload = () => {
              this.images[k] = im;
              resolve();
            };
            im.onerror = () => resolve();
            im.src = '/new-assets/' + p;
          }),
      ),
    );
    paintAssetCity(this);
  }

  resize() {
    this.width = innerWidth;
    this.height = innerHeight;
    this.canvas.width = innerWidth;
    this.canvas.height = innerHeight;
    this.ctx.imageSmoothingEnabled = false;
  }

  rect(x, y, w, h, c) {
    this.ctx.fillStyle = c;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  text(s, x, y, size = 13, c = '#f9f0d5', align = 'center') {
    const g = this.ctx;
    g.font = `bold ${size}px monospace`;
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(s, x, y);
  }

  sprite(key, x, y, w = 32, h = 40, angle = 0, flipX = false) {
    const g = this.ctx;
    const im = this.images[key];
    if (!im) {
      this.rect(x - w / 2, y - h / 2, w, h, '#f4ce73');
      return;
    }
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(angle);
    if (flipX) g.scale(-1, 1);
    g.drawImage(im, -w / 2, -h / 2, w, h);
    g.restore();
  }

  // Draw vehicles upright on E/W streets (horizontally flipped left) and top-down on N/S streets.
  drawCar(type, x, y, angle, bike = false, rider = null, siren = false, time = 0) {
    const g = this.ctx;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    if (Math.abs(sin) > 0.72 && !bike && this.images.pico && !['ambulance', 'firetruck', 'race'].includes(type)) {
      const col = type === 'sports_red' || type === 'rival' ? 15 : type === 'taxi' || type === 'bus' ? 18 : type === 'police' ? 17 : 16;
      const row = sin < 0 ? 11 : 14;
      g.save();
      g.translate(Math.round(x), Math.round(y));
      g.drawImage(this.images.pico, col * 8, row * 8, 8, 8, -22, -26, 44, 52);
      g.restore();
    } else {
      const left = cos < 0;
      const tilt = Math.atan2(sin, Math.abs(cos)) * (left ? -0.35 : 0.35);
      const is3DPreview = ['ambulance', 'firetruck', 'race'].includes(type);
      this.sprite(type, x, y, bike ? 48 : is3DPreview ? 84 : 96, bike ? 24 : is3DPreview ? 54 : 40, tilt, left);
      if (bike && rider) {
        this.sprite(rider, x, y - 12, 27, 34, tilt, left);
      }
    }
    if (siren) {
      const red = Math.floor(time * 8) % 2 === 0;
      g.fillStyle = red ? '#ff3b30cc' : '#2dabffcc';
      g.beginPath();
      g.arc(x, y - 18, 9, 0, Math.PI * 2);
      g.fill();
    }
  }

  tree(x, y) {
    if (!this.images.city) return;
    this.ctx.drawImage(this.images.city, 32 * 16, 10 * 16, 16, 32, Math.round(x - 24), Math.round(y - 52), 48, 80);
  }

  town(t, { night = false, weather = 'clear', moving = false, character = 'man', weapon = null } = {}) {
    if (this.width !== innerWidth || this.height !== innerHeight) this.resize();
    const g = this.ctx;
    this.scale = Math.max(0.68, Math.min(1.12, innerHeight / 820));
    this.camera.x = t.player.x;
    this.camera.y = t.player.y;
    g.fillStyle = '#18382d';
    g.fillRect(0, 0, this.width, this.height);
    g.save();
    g.translate(this.width / 2, this.height / 2);
    g.scale(this.scale, this.scale);
    g.translate(-this.camera.x, -this.camera.y);

    const minX = Math.max(0, Math.floor((t.player.x - this.width / this.scale / 2) / 1024));
    const maxX = Math.min(Math.ceil(W / 1024) - 1, Math.floor((t.player.x + this.width / this.scale / 2) / 1024));
    const minY = Math.max(0, Math.floor((t.player.y - this.height / this.scale / 2) / 1024));
    const maxY = Math.min(Math.ceil(H / 1024) - 1, Math.floor((t.player.y + this.height / this.scale / 2) / 1024));
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        g.drawImage(this.cityChunk(cx, cy), cx * 1024, cy * 1024);
      }
    }

    for (const b of buildings) {
      const d = door(b);
      this.rect(d.x - 14, d.y - 8, 28, 12, b.id === 'home' ? '#ffb703' : '#f3ce71');
      this.text('⌄', d.x, d.y - 12 + Math.sin(t.time * 3) * 3, 22, '#fff0b5');
    }

    // Offshore sailboats along Bluewater Coast.
    for (const boat of t.boats || []) {
      if (Math.abs(boat.x - this.camera.x) > 1300 || Math.abs(boat.y - this.camera.y) > 950) continue;
      g.strokeStyle = '#ffffff66';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(boat.x - boat.dir * 28, boat.y + 4);
      g.lineTo(boat.x - boat.dir * 56, boat.y + 12);
      g.stroke();
      this.sprite('boat', boat.x, boat.y + Math.sin(t.time * 2.5 + boat.x) * 3, 46, 62, boat.angle - Math.PI / 2);
    }

    const activeTarget = t.dispatchTarget || (t.target ? door(t.target) : null);
    if (activeTarget) {
      const route = navigationRoute(t.player, activeTarget);
      g.strokeStyle = t.dispatchTarget ? '#ff6b6b' : '#f9d75c';
      g.lineWidth = 5;
      g.setLineDash([18, 12]);
      g.beginPath();
      route.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
      g.stroke();
      g.setLineDash([]);
      g.strokeStyle = t.dispatchTarget ? '#ff8787' : '#ffdf7d';
      g.lineWidth = 4;
      g.setLineDash([7, 9]);
      g.beginPath();
      g.arc(activeTarget.x, activeTarget.y, 38 + Math.sin(t.time * 4) * 4, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      if (t.dispatchTarget) {
        this.text(t.dispatchTarget.label || 'DISPATCH ZONE', activeTarget.x, activeTarget.y - 46, 13, '#ffe066');
      }

      // On-screen directional GPS compass arrow around the player.
      const distToTarget = Math.hypot(activeTarget.x - t.player.x, activeTarget.y - t.player.y);
      if (distToTarget > 180) {
        const ang = Math.atan2(activeTarget.y - t.player.y, activeTarget.x - t.player.x);
        const ax = t.player.x + Math.cos(ang) * 76;
        const ay = t.player.y + Math.sin(ang) * 76;
        g.save();
        g.translate(ax, ay);
        g.rotate(ang);
        g.fillStyle = '#ffe066';
        g.beginPath();
        g.moveTo(12, 0);
        g.lineTo(-8, -7);
        g.lineTo(-4, 0);
        g.lineTo(-8, 7);
        g.closePath();
        g.fill();
        g.restore();
      }
    }

    // Traffic signals at road junctions.
    for (const x of roadsX) {
      for (const y of roadsY) {
        this.rect(x + 65, y - 73, 7, 24, '#254438');
        this.rect(x + 64, y - 86, 10, 18, '#263c34');
        this.rect(x + 66, y - 83, 6, 6, Math.floor(t.time / 6) % 2 ? '#e49b72' : '#a7d47c');
      }
    }

    // Tire skid / boost dust & blaster spark particles.
    for (const f of t.fx || []) {
      g.fillStyle = f.color || '#ffd166';
      g.beginPath();
      g.arc(f.x, f.y, Math.max(2, (f.size || 6) * (f.life / 0.4)), 0, Math.PI * 2);
      g.fill();
    }

    // Interactive town targets in parks & plazas.
    for (const tgt of t.targets || []) {
      if (tgt.respawn > 0) continue;
      g.strokeStyle = '#ff6f61';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(tgt.x, tgt.y, 22 + Math.sin(t.time * 4) * 3, 0, Math.PI * 2);
      g.stroke();
      this.sprite('potion', tgt.x, tgt.y - 6, 36, 36, Math.sin(t.time * 2) * 0.12);
    }

    const drawables = [
      ...t.cars.map((c) => ({ ...c, kind: 'car' })),
      ...t.npcs.map((n) => ({ ...n, kind: 'npc' })),
      ...(t.wildlife || []).map((w) => ({ ...w, kind: 'wildlife' })),
    ];
    if (t.pet && !t.pet.hidden) drawables.push({ ...t.pet, kind: 'pet' });
    if (!t.car && t.ride <= 0) drawables.push({ ...t.player, kind: 'player' });
    drawables.sort((a, b) => a.y - b.y);

    for (const o of drawables) {
      if (Math.abs(o.x - this.camera.x) > 1200 || Math.abs(o.y - this.camera.y) > 900) continue;
      g.fillStyle = '#18392b35';
      g.beginPath();
      g.ellipse(o.x, o.y + 13, o.kind === 'car' ? 28 : o.kind === 'wildlife' || o.kind === 'pet' ? 11 : 12, 7, 0, 0, Math.PI * 2);
      g.fill();

      if (o.kind === 'car') {
        const rider = o.bike && t.car?.id === o.id ? character + 'Ride' : null;
        this.drawCar(o.type, o.x, o.y, o.angle, o.bike, rider, o.siren && t.car?.id === o.id, t.time);
      } else if (o.kind === 'wildlife') {
        const sz = o.kind === 'animal-cow' || o.id.includes('cow') || o.id.includes('deer') ? 42 : 30;
        const flip = Math.cos(o.angle || 0) < 0;
        this.sprite(o.model.split('--')[1], o.x, o.y - 6 - (o.hop || 0) * 5, sz, sz, 0, flip);
      } else if (o.kind === 'pet') {
        const flip = Math.cos(o.angle || 0) < 0;
        this.sprite(o.id, o.x, o.y - 6 - (o.hop || 0) * 18, 30, 30, 0, flip);
      } else {
        if (o.kind === 'player' && t.player.hurtTimer > 0 && Math.floor(t.time * 14) % 2) continue;
        let key = o.type || character;
        if ((o.kind === 'npc' && o.walking !== false) || (o.kind === 'player' && moving)) {
          key += (Math.floor(t.time * 8) % 2) + 1;
        }
        this.sprite(key, o.x, o.y - 7, 30, 42);
        if (o.kind === 'npc') {
          if (o.activeEmote) {
            this.sprite(o.activeEmote, o.x, o.y - 42 + Math.sin(t.time * 4 + o.phase) * 3, 24, 24);
          }
          if (Math.hypot(o.x - t.player.x, o.y - t.player.y) < 150) {
            this.text(`${o.name.toUpperCase()} · ${o.role.toUpperCase()}`, o.x, o.y - 58, 9, '#ffe8a3');
          }
        }
        if (o.kind === 'player') {
          this.text('YOU', o.x, o.y - 37, 9, '#fff3c6');
          if (weapon) {
            const left = Math.cos(o.angle) < 0;
            this.sprite(weapon, o.x + (left ? -16 : 16), o.y - 4, 26, 26, 0, left);
          }
        }
      }
    }

    // Horizontal coastline train flush on rail bed, facing direction of travel.
    for (let i = 0; i < 3; i++) {
      const tx = t.train.x - i * 185 * t.train.direction;
      if (this.images.pico) {
        g.save();
        g.translate(Math.round(tx), RAIL_Y);
        if (t.train.direction < 0) g.scale(-1, 1);
        for (let k = 0; k < 4; k++) {
          g.drawImage(this.images.pico, (11 + k) * 8, 14 * 8, 8, 8, -90 + k * 45, -26, 46, 48);
        }
        g.restore();
      } else {
        this.sprite('train-tram-classic', tx, RAIL_Y, 195, 76, 0, t.train.direction < 0);
      }
    }

    for (const b of t.shots || []) {
      this.sprite('laser', b.x, b.y, 9, 25, b.angle + Math.PI / 2);
    }

    // Floating coin & XP world popups.
    for (const p of t.popups || []) {
      this.text(p.text, p.x, p.y, 13, p.color || '#ffe066');
    }

    g.restore();

    // Atmosphere & Weather overlays (Evening Night, Golden Hour Sunset, or Coastal Rain).
    if (night) {
      g.fillStyle = '#0e193888';
      g.fillRect(0, 0, this.width, this.height);
    } else if (weather === 'sunset') {
      g.fillStyle = '#e07a5f36';
      g.fillRect(0, 0, this.width, this.height);
    } else if (weather === 'rain') {
      g.fillStyle = '#1d355744';
      g.fillRect(0, 0, this.width, this.height);
      g.strokeStyle = '#a8dadc88';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let i = 0; i < 55; i++) {
        const rx = ((i * 197 + t.time * 220) % (this.width + 80)) - 40;
        const ry = ((i * 263 + t.time * 680) % (this.height + 60)) - 30;
        g.moveTo(rx, ry);
        g.lineTo(rx - 7, ry + 22);
      }
      g.stroke();
    }
  }

  mini(gm, { character = 'man', weapon = null } = {}) {
    if (this.width !== innerWidth || this.height !== innerHeight) this.resize();
    const g = this.ctx;
    g.fillStyle = '#172d28';
    g.fillRect(0, 0, this.width, this.height);
    const s = Math.min(this.width / 1200, this.height / 900);
    g.save();
    g.translate((this.width - 1200 * s) / 2, (this.height - 900 * s) / 2);
    g.scale(s, s);
    const id = gm.id;

    this.rect(
      0,
      0,
      1200,
      900,
      id === 'space'
        ? '#17233e'
        : id === 'harbor'
          ? '#2b8fb8'
          : id === 'dungeon'
            ? '#4d5360'
            : id === 'cafe'
              ? '#dbccad'
              : id === 'factory'
                ? '#7c8b85'
                : id === 'marble'
                  ? '#344156'
                  : '#88aa73',
    );

    if (id === 'space') {
      const bg = this.images.spacebg;
      if (bg) {
        for (let x = 0; x < 1200; x += 256) {
          for (let y = -256; y < 900; y += 256) {
            g.drawImage(bg, x, y + ((gm.time * 30) % 256), 256, 256);
          }
        }
      }
      for (let i = 0; i < 90; i++) {
        this.rect((i * 173) % 1200, (i * 257 + gm.time * 35) % 900, (i % 3) + 1, (i % 3) + 1, '#c1d4df');
      }
    } else if (id === 'harbor') {
      if (this.images.pico) {
        for (let x = 0; x < 1200; x += 48) {
          for (let y = 0; y < 900; y += 48) {
            const tileRow = (x + y) % 96 === 0 ? 0 : 1;
            g.drawImage(this.images.pico, 1 * 8, tileRow * 8, 8, 8, x, y, 48, 48);
          }
        }
      }
      this.rect(0, 0, 1200, 32, '#dfc68c');
      this.rect(0, 868, 1200, 32, '#dfc68c');
    } else if (['cafe', 'range', 'factory', 'dungeon'].includes(id)) {
      const tileCol = id === 'dungeon' ? 2 : 7;
      const tileRow = id === 'dungeon' ? 19 : 20;
      for (let x = 0; x < 1200; x += 32) {
        for (let y = 0; y < 900; y += 32) {
          g.drawImage(this.images.city, tileCol * 16, tileRow * 16, 16, 16, x, y, 32, 32);
        }
      }
    } else if (id === 'marble') {
      this.rect(120, 100, 960, 700, '#222d3f');
      this.rect(140, 120, 920, 660, '#44586f');
      this.rect(340, 240, 42, 420, '#c69e63');
      this.rect(620, 120, 42, 420, '#c69e63');
      this.rect(860, 290, 42, 490, '#c69e63');
      g.strokeStyle = '#7bd5f5';
      g.lineWidth = 4;
      g.strokeRect(140, 120, 920, 660);
    } else {
      for (let x = 0; x < 1200; x += 32) {
        for (let y = 0; y < 900; y += 32) {
          g.drawImage(this.images.city, 0, 24 * 16, 16, 16, x, y, 32, 32);
        }
      }
    }

    if (id === 'race') {
      this.rect(170, 90, 860, 720, '#4e6165');
      this.rect(375, 285, 450, 330, '#769e69');
      g.strokeStyle = '#ecdca4';
      g.lineWidth = 3;
      g.setLineDash([18, 20]);
      g.strokeRect(275, 180, 650, 540);
      g.setLineDash([]);
      const cp = gm.checks[gm.check];
      g.strokeStyle = '#f5d579';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cp.x, cp.y, 57, 0, Math.PI * 2);
      g.stroke();
      this.text('CHECKPOINT', cp.x, cp.y - 75, 15);
      for (let i = 0; i < 28; i++) {
        for (const y of [95, 800]) this.rect(180 + i * 30, y, 28, 8, i % 2 ? '#f0e7cc' : '#b37b65');
      }
      for (let i = 0; i < 8; i++) this.rect(304, 657 + i * 14, 20, 12, i % 2 ? '#f4edda' : '#293d37');
      for (let i = 0; i < 5; i++) this.tree(425 + i * 88, 445);
      this.text('SUNSET CIRCUIT', 600, 520, 20, '#ecedcb');
    }

    if (id === 'factory') {
      this.rect(60, 600, 1080, 60, '#526767');
      for (let x = 60; x < 1140; x += 30) this.rect(x + ((gm.time * 65) % 30), 601, 3, 58, '#a3b6a7');
    }
    if (id === 'cafe') {
      this.rect(90, 160, 1020, 150, '#ae8865');
      this.text('COFFEE COUNTER', 260, 148, 17, '#1b2c3d');
      this.text('BAKERY COUNTER', 940, 148, 17, '#1b2c3d');
    }
    if (id === 'range') {
      for (let x = 100; x < 1200; x += 150) this.sprite('crate-medium', x, 100, 65, 65);
    }

    const items = [...gm.entities, ...gm.shots, { ...gm.player, kind: gm.player.kind }].sort((a, b) => a.y - b.y);
    for (const o of items) {
      const x = o.x;
      const y = o.y;
      if (o.id === 'player' && gm.invul > 0 && Math.floor(gm.time * 12) % 2) continue;

      if (['gunner', 'target', 'marble', 'rock', 'enemy', 'table', 'chest', 'crystal', 'star', 'coffee', 'bread'].includes(o.kind)) {
        const key = {
          gunner: 'gunner',
          target: 'robot',
          marble: 'marble-high',
          rock: 'rocks',
          enemy: 'character-orc',
          table: 'table',
          chest: 'chest',
          crystal: 'potion',
          star: 'coin',
          coffee: 'cup-coffee',
          bread: 'bread',
        }[o.kind];
        const size = o.kind === 'table' ? 100 : o.kind === 'rock' ? 68 : o.kind === 'star' || o.kind === 'crystal' ? 42 : 55;
        this.sprite(key, x, y, size, size, o.kind === 'gunner' ? o.angle + Math.PI / 2 : 0);
        if (o.kind === 'gunner' && weapon) {
          this.sprite(weapon, x + Math.cos(o.angle) * 26, y + Math.sin(o.angle) * 26, 28, 28, Math.cos(o.angle) < 0 ? Math.PI - o.angle : o.angle);
        }
      } else if (['player', 'customer'].includes(o.kind)) {
        const jumpOff = o.id === 'player' ? Math.sin((gm.jump / 0.8) * Math.PI) * 50 : 0;
        const spr =
          o.kind === 'customer'
            ? 'woman'
            : gm.jump > 0.05
              ? character + 'Fall'
              : character + ((Math.floor(gm.time * 7) % 2) + 1);
        this.sprite(spr, x, y - jumpOff, 36, 52);
        if (o.want) {
          this.rect(x - 62, y - 78, 124, 29, '#f5edcf');
          this.text(o.want.toUpperCase(), x, y - 57, 15, '#34513a');
        }
      } else if (o.kind === 'ship' || o.kind === 'enemyShip') {
        this.sprite(o.kind === 'ship' ? 'ship' : 'enemyShip', x, y, 54, 48);
      } else if (o.kind === 'car' || o.kind === 'rival') {
        this.drawCar(o.kind === 'car' ? 'sports_red' : 'taxi', x, y, o.angle || 0);
      } else if (o.kind === 'boat') {
        this.sprite('boat', x, y, 60, 80, o.angle - Math.PI / 2);
      } else if (o.kind === 'plot') {
        this.rect(x - 40, y - 35, 80, 70, '#946e4c');
        for (let k = 0; k < 3; k++) this.rect(x - 34, y - 26 + k * 22, 68, 3, '#654e36');
        if (o.state > 0) {
          this.rect(x - 6, y - 15, 12, 30, '#589341');
          this.rect(x - 19, y - 5, 38, 12, '#88b94e');
          if (o.state === 2) this.rect(x - 12, y - 25, 24, 21, '#efbd57');
        }
        this.text(o.state === 0 ? 'PLANT' : o.state === 1 ? 'GROWING' : 'HARVEST', x, y + 57, 12, '#fff2ce');
      } else if (o.kind === 'shot') {
        this.sprite('laser', x, y, 9, 28, (o.angle ?? -Math.PI / 2) + Math.PI / 2);
      } else if (o.kind === 'bin' || o.kind === 'parcel') {
        const z = o.kind === 'bin' ? 42 : 20;
        this.rect(x - z, y - z, z * 2, z * 2, o.color);
        this.rect(x - 3, y - z, 6, z * 2, '#fff6');
        if (o.kind === 'bin') this.text(['CORAL', 'BLUE', 'GOLD'][o.bin], x, y + 65, 14, '#fff4dc');
      } else if (o.kind === 'barrier' || o.kind === 'wall') {
        const w = o.w || 76;
        const h = o.h || 24;
        this.rect(x - w / 2, y - h / 2, w, h, o.kind === 'wall' ? '#a68255' : '#d78b72');
        if (o.kind === 'barrier') {
          for (let k = 0; k < 3; k++) this.rect(x - 30 + k * 23, y - 12, 9, 24, '#fff1ca');
        }
      } else {
        g.save();
        g.translate(x, y);
        g.rotate(Math.PI / 4);
        this.rect(-12, -12, 24, 24, o.kind === 'crystal' ? '#a6caec' : '#f9cf70');
        g.restore();
      }
    }

    if (gm.attack > 0) {
      g.strokeStyle = '#ffe098';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(gm.player.x, gm.player.y, 90, 0, Math.PI * 2);
      g.stroke();
    }
    if (gm.carrying !== null) {
      this.text(
        'CARRYING: ' + (typeof gm.carrying === 'number' ? ['CORAL', 'BLUE', 'GOLD'][gm.carrying] : gm.carrying).toUpperCase(),
        600,
        855,
        16,
        '#fff4cb',
      );
    }
    if (gm.timeLimit) {
      const rem = Math.max(0, gm.timeLimit - gm.elapsed);
      this.text('TIME LEFT: ' + rem.toFixed(0) + 's', 1070, 38, 15, rem < 12 ? '#ff8b80' : '#ffe494');
    }
    g.restore();
  }
}
