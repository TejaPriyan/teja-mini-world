import * as THREE from 'three';

export function buildArena(r, g) {
  r.clear();
  r.mode = g.id;
  r.cameraReady = false;
  r.sun.intensity = 2.1;
  r.scene.fog.near = 85;
  r.scene.fog.far = 180;
  r.scene.background.set(g.id === 'space' ? '#060d29' : '#82c8ed');
  r.scene.fog.color.copy(r.scene.background);

  const place = (name, x, y, size, height = 0, angle = 0, byHeight = false) => {
    const m = r.model(name, size, byHeight);
    m.position.set(x / 24, height, y / 24);
    m.rotation.y = angle;
    r.root.add(m);
    return m;
  };

  // Arena base floor top flush at y = 0.
  r.box(25, -0.35, 18.75, 58, 0.35, 45, g.id === 'space' ? '#050c23' : g.id === 'harbor' ? '#258fbd' : '#739b53');
  if (['cafe', 'factory', 'dungeon', 'range', 'marble'].includes(g.id)) {
    for (let y = 0; y < 900; y += 150) {
      for (let x = 0; x < 1200; x += 150) {
        place('mini-market--floor', x + 75, y + 75, 150 / 24, -0.18);
      }
    }
  }

  if (g.id === 'race') {
    for (const y of [180, 720]) {
      for (let x = 280; x <= 920; x += 160) place('racing-kit--roadStraight', x, y, 200 / 24, 0, Math.PI / 2);
    }
    for (const x of [280, 920]) {
      for (let y = 180; y <= 720; y += 135) place('racing-kit--roadStraight', x, y, 200 / 24, 0.005);
    }
    for (const [x, y, angle] of [
      [280, 180, 0],
      [920, 180, Math.PI / 2],
      [920, 720, Math.PI],
      [280, 720, -Math.PI / 2],
    ]) {
      place('racing-kit--roadCornerSmall', x, y, 200 / 24, 0.02, angle);
    }
    for (let x = 170; x < 1100; x += 80) {
      for (const y of [55, 845]) place('racing-kit--' + (Math.floor(x / 80) % 2 ? 'barrierRed' : 'barrierWhite'), x, y, 3.2, 0, Math.PI / 2);
    }
    for (let y = 250; y < 700; y += 190) {
      place('racing-kit--grandStandCovered', 70, y, 7, 0, Math.PI / 2);
      place('racing-kit--grandStand', 1130, y, 7, 0, -Math.PI / 2);
    }
    place('racing-kit--overheadRound', 380, 720, 8, 0, Math.PI / 2);
    place('racing-kit--pitsGarage', 620, 410, 7);
    place('racing-kit--flagCheckers', 350, 620, 1.3);
    place('racing-kit--flagCheckers', 350, 820, 1.3);
    for (let i = 0; i < 6; i++) place('nature-kit--tree_oak', 420 + i * 72, 540, 2.5, 0, 0, true);
    r.raceMarker = r.ring(1.8, '#ffff72');
    r.root.add(r.raceMarker);
  }

  if (g.id === 'range') {
    for (let x = 120; x < 1200; x += 180) {
      place('blaster-kit21--crate-medium', x, 100, 3, 0);
      place('blaster-kit21--crate-medium', x, 108, 3, 0.69);
    }
    for (let i = 0; i < 4; i++) {
      place('blaster-kit21--crate-medium', 120 + i * 80, 810, 1.8, 0);
      place('blaster-kit21--blaster-' + ['a', 'b', 'c', 'd'][i], 120 + i * 80, 810, 1.25, 0.42);
    }
    r.label('BLASTER PRACTICE RANGE', 25, 3, '#ffdb5f', 4);
  }

  if (g.id === 'cafe') {
    place('mini-market--display-fruit', 250, 185, 4.6);
    place('mini-market--display-bread', 950, 185, 4.6);
    place('furniture-kit--table', 600, 185, 3.6);
    place('mini-market--cash-register', 600, 185, 1.1, 1.42);
    r.label('COFFEE COUNTER', 250 / 24, 155 / 24, '#ffdc5f', 4.6);
    r.label('BAKERY COUNTER', 950 / 24, 155 / 24, '#ffdc5f', 4.6);
  }

  if (g.id === 'factory') {
    for (let x = 100; x < 1200; x += 220) place('mini-market--shelf-boxes', x, 100, 5.5);
    r.box(25, 0, 26.25, 45, 0.25, 2.8, '#515965');
  }

  if (g.id === 'dungeon') {
    place('mini-dungeon--gate', 600, 85, 7);
    for (let i = 0; i < 7; i++) {
      place('mini-dungeon--barrel', 80 + i * 173, 105, 1.5);
      place('mini-dungeon--rocks', 80 + i * 173, 790, 1.5);
    }
  }

  if (g.id === 'farm') {
    for (let x = 120; x < 1200; x += 160) place('nature-kit--fence_planks', x, 110, 6);
    place('car-kit--tractor', 1040, 780, 3.5);
  }

  if (g.id === 'marble') {
    for (let x = 100; x < 1200; x += 100) {
      place('marble-kit--straight', x, 70, 4.2);
      place('marble-kit--straight', x, 830, 4.2);
    }
  }

  if (g.id === 'park') {
    for (let i = 0; i < 12; i++) place('nature-kit--tree_oak', 60 + (i % 6) * 215, i < 6 ? 70 : 850, 3.6, 0, 0, true);
  }

  if (g.id === 'harbor') {
    for (let i = 0; i < 12; i++) place('watercraft-pack--buoy', 70 + (i % 6) * 215, i < 6 ? 70 : 845, 1.6, 0, 0, true);
  }

  if (g.id === 'space') {
    for (let i = 0; i < 22; i++) {
      place('space-kit--meteor_detailed', (i * 177) % 1200, (i * 283) % 900, 0.55 + (i % 3) * 0.25, 0, i * 0.7);
    }
  }
}

export function assetObject(r, o, weapon = null) {
  const map = {
    ship: ['craft_racer', 2.2],
    enemyShip: ['space-kit--craft_miner', 2.2],
    car: ['racing-kit--raceCarRed', 2.8],
    rival: ['racing-kit--' + ['raceCarGreen', 'raceCarOrange', 'raceCarWhite'][Number(o.id.slice(1)) % 3], 2.8],
    boat: ['boat-sail-a', 2.6],
    marble: ['marble-kit--marble-high', 1.5],
    rock: ['nature-kit--rock_largeA', 2.2],
    enemy: ['mini-dungeon--character-orc', 1.8],
    crystal: ['mini-dungeon--potion', 0.9],
    chest: ['mini-dungeon--chest', 1.5],
    star: ['mini-dungeon--coin', 0.85],
    shot: ['blaster-kit21--bullet-foam', 0.45],
    coffee: ['food-kit--cup-coffee', 1.25],
    bread: ['food-kit--bread', 1.25],
    table: ['mini-dungeon--table', 3],
    barrier: ['racing-kit--barrierRed', 3.4],
    bin: ['blaster-kit21--crate-medium', 3],
    parcel: ['blaster-kit21--crate-medium', 1.3],
    target: ['mini-dungeon--shield-round', 2.1],
  };

  if (o.kind === 'wall') {
    const grp = new THREE.Group();
    r.box(0, 0, 0, (o.w || 40) / 24, 1.4, (o.h || 40) / 24, '#c69e63', grp);
    return grp;
  }

  if (o.kind === 'plot') {
    const obj = r.model('nature-kit--ground_grass', 3.3);
    const crop = r.model('food-kit--carrot', 1);
    crop.position.y = 0.2;
    crop.name = 'crop';
    obj.add(crop);
    return obj;
  }

  if (o.kind === 'gunner') {
    const obj = r.model('character-male-a', 1.85, true);
    const gunModel = weapon ? 'blaster-kit21--' + weapon : 'blaster-kit21--blaster-a';
    const gun = r.model(gunModel, 0.95);
    gun.position.set(0.35, 1.0, 0.22);
    obj.add(gun);
    return obj;
  }

  if (map[o.kind]) {
    const [name, size] = map[o.kind];
    const m = r.model(name, size, ['enemy'].includes(o.kind));
    if (o.kind === 'bin') {
      const marker = r.ring(1.6, o.color);
      marker.position.y = 0.08;
      marker.userData.owned = true;
      m.add(marker);
    }
    if (o.kind === 'parcel' && o.color) {
      r.box(0, 0.26, 0, 1.02, 0.16, 1.22, o.color, m);
    }
    return m;
  }
  return null;
}
