// World units: 24 pixels = 1 metre. All simulation and map positions share this scale.
export const S = 24;
export const W = 14400;
export const H = 12000;
export const ROAD = 384;
export const RAIL_Y = 10980;

export const venues = [
  { id: 'space', name: 'Orbit Arcade', tag: 'SPACE SHOOTER', x: 6300, y: 2350, color: '#7289d4', icon: '✦', desc: 'Pilot your ship, dodge incoming fire and clear 18 enemy drones.', goal: 18 },
  { id: 'race', name: 'Sunset Motors', tag: 'STREET RACING', x: 8800, y: 4750, color: '#d98a59', icon: '⚑', desc: 'Drive three laps around the circuit. Follow the glowing checkpoints and avoid rival cars.', goal: 3 },
  { id: 'dungeon', name: 'Adventure Guild', tag: 'DUNGEON QUEST', x: 8700, y: 7150, color: '#9377b4', icon: '◆', desc: 'Explore the courtyard, collect eight crystals and defend yourself from the guardians.', goal: 8 },
  { id: 'farm', name: 'Clover Gardens', tag: 'FARM & HARVEST', x: 11100, y: 7150, color: '#78a561', icon: '❀', desc: 'Plant seeds in the garden beds, let them grow, then harvest eight fresh crops.', goal: 8 },
  { id: 'cafe', name: 'Little Day Café', tag: 'CAFÉ SERVICE', x: 3900, y: 2350, color: '#d18d83', icon: '☕', desc: 'Read each customer’s order. Collect coffee or bread from the matching counter and deliver six orders.', goal: 6 },
  { id: 'factory', name: 'Maker Works', tag: 'FACTORY SORTING', x: 11100, y: 4750, color: '#c7a953', icon: '⚙', desc: 'Take colored packages from the conveyor and deliver them to matching bins. Sort eight packages.', goal: 8 },
  { id: 'harbor', name: 'Bluewater Harbor', tag: 'SAILING ADVENTURE', x: 1500, y: 9550, color: '#65a6be', icon: '⚓', desc: 'Sail the lagoon, collect eight treasures and steer clear of the rocky islands.', goal: 8 },
  { id: 'park', name: 'Skyline Park', tag: 'OBSTACLE RUN', x: 6300, y: 7150, color: '#72a79a', icon: '↟', desc: 'Collect eight golden stars around the course. Jump over the moving obstacles with Space.', goal: 8 },
  { id: 'range', name: 'Blaster Supply', tag: 'GUN SHOP & RANGE', x: 4700, y: 2350, color: '#d99d48', icon: '⌖', desc: 'Equip a blaster and hit twelve moving practice targets. Earn coins in the shooting range.', goal: 12 },
  { id: 'marble', name: 'Marble Pavilion', tag: 'MARBLE RUN', x: 6300, y: 4750, color: '#b487d7', icon: '◉', desc: 'Roll through the course, collect eight tokens and avoid the moving bumpers.', goal: 8 },
];

export const station = { id: 'station', name: 'Teja Central', tag: 'COASTLINE RAIL', x: 11100, y: 10670, color: '#789688' };
export const westStation = { id: 'station-west', name: 'West Harbor Station', tag: 'COASTLINE RAIL', x: 1100, y: 10670, color: '#789688' };
export const stations = [station, westStation];

const extras = [
  { id: 'home', name: 'Teja Residence', tag: 'PLAYER HOME & PETS', x: 1500, y: 2350, color: '#e3a857' },
  { id: 'market', name: 'Harvest Market', tag: 'GROCERIES', x: 11100, y: 8350, color: '#cabc78' },
  { id: 'exhibition', name: 'World Expo', tag: 'ARCADE & EXHIBITION', x: 7100, y: 2350, color: '#a785de' },
  { id: 'dealer', name: 'Teja Auto Gallery', tag: 'VEHICLE SHOWROOM', x: 3900, y: 4750, color: '#71b9dc' },
];

export const roadsX = [600, 3000, 5400, 7800, 10200, 12600, 13800];
export const roadsY = [600, 3000, 5400, 7800, 10200, 11400];

export const districts = [
  { name: 'OLD TOWN', x: 0, y: 0, w: 3000, h: 5400, color: '#608786' },
  { name: 'DOWNTOWN', x: 3000, y: 0, w: 4800, h: 5400, color: '#597cad' },
  { name: 'MOTOR DISTRICT', x: 7800, y: 0, w: 2400, h: 5400, color: '#a58567' },
  { name: 'IRONWORKS', x: 10200, y: 0, w: 4200, h: 5400, color: '#81808d' },
  { name: 'WOODLANDS', x: 0, y: 5400, w: 5400, h: 4800, color: '#547e55' },
  { name: 'SKYLINE GARDENS', x: 5400, y: 5400, w: 4800, h: 4800, color: '#6a9771' },
  { name: 'CLOVER FARMLANDS', x: 10200, y: 5400, w: 4200, h: 4800, color: '#b0a266' },
  { name: 'BLUEWATER COAST', x: 0, y: 10200, w: 14400, h: 1800, color: '#4b8da3' },
];

export const districtAt = (p) =>
  districts.find((d) => p.x >= d.x && p.x < d.x + d.w && p.y >= d.y && p.y < d.y + d.h)?.name || 'BLUEWATER COAST';

export const buildings = [...venues, ...stations, ...extras].map((v, i) => ({
  ...v,
  w: v.id.startsWith('station') ? 360 : 480,
  h: v.id.startsWith('station') ? 360 : 480,
  model:
    v.id === 'factory'
      ? 'city-kit-industrial20--building-b'
      : v.id === 'farm'
        ? 'modular-buildings--building-sample-house-a'
        : v.id === 'home'
          ? 'modular-buildings--building-sample-house-b'
          : 'building-' + String.fromCharCode(97 + (i % 8)),
}));

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const door = (b) => ({ x: b.x, y: b.y + (b.h || 480) / 2 + 60 });

export const scenery = [];
for (let row = 0; row < 4; row++) {
  for (let col = 0; col < 5; col++) {
    for (let iy = 0; iy < 3; iy++) {
      for (let ix = 0; ix < 3; ix++) {
        const x = 1150 + col * 2400 + ix * 650;
        const y = 1150 + row * 2400 + iy * 650;
        const d = districtAt({ x, y });
        if (
          buildings.some((b) => Math.abs(b.x - x) < 650 && Math.abs(b.y - y) < 700) ||
          d === 'WOODLANDS' ||
          d === 'CLOVER FARMLANDS'
        ) {
          continue;
        }
        const i = scenery.length;
        const industrial = d === 'IRONWORKS';
        const tower = d === 'DOWNTOWN' && iy === 0;
        scenery.push({
          id: 'scenery' + i,
          decor: true,
          name: industrial ? 'WORKSHOP' : tower ? 'CITY OFFICES' : 'CITY HOMES',
          x,
          y,
          w: 420,
          h: 420,
          color: '#8797a4',
          model: industrial
            ? 'city-kit-industrial20--building-' + ['a', 'b', 'c'][i % 3]
            : tower
              ? 'city-kit-commercial21--building-skyscraper-' + (i % 2 ? 'a' : 'b')
              : d === 'OLD TOWN'
                ? 'modular-buildings--building-sample-house-' + ['a', 'b', 'c'][i % 3]
                : 'city-kit-commercial21--building-' + ['i', 'j', 'k', 'l', 'm', 'n'][i % 6],
        });
      }
    }
  }
}

export const allBuildings = [...buildings, ...scenery];
export const roadNear = (x, y, margin = 0) =>
  roadsX.some((v) => Math.abs(v - x) < ROAD / 2 + margin) || roadsY.some((v) => Math.abs(v - y) < ROAD / 2 + margin);

const inFarmPlot = (x, y) => x >= 10680 && x <= 12260 && y >= 5920 && y <= 6900;

export const trees = [];
for (let i = 0; i < 1500; i++) {
  const x = 170 + (i * 719) % 13500;
  const y = 180 + (i * 997) % 11420;
  if (
    roadNear(x, y, 85) ||
    Math.abs(y - RAIL_Y) < 120 ||
    inFarmPlot(x, y) ||
    allBuildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 110 && Math.abs(y - b.y) < b.h / 2 + 180)
  ) {
    continue;
  }
  const district = districtAt({ x, y });
  if (district === 'CLOVER FARMLANDS' && i % 4) continue;
  trees.push({
    x,
    y,
    height: district === 'BLUEWATER COAST' ? 7 + (i % 4) : 6 + (i % 7),
    species: district === 'BLUEWATER COAST' ? 3 : i % 4,
  });
}

export function blocked(x, y, r = 14) {
  return (
    x < 60 ||
    y < 60 ||
    x > W - 60 ||
    y > H - 180 ||
    allBuildings.some((b) => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(y - b.y) < b.h / 2 + r) ||
    trees.some((t) => Math.hypot(x - t.x, y - t.y) < 18 + r)
  );
}

export const vehicleRadius = (c) => (c.bike ? 24 : 54);
export function occupied(x, y, r, obstacles = []) {
  return obstacles.some((c) => Math.hypot(x - c.x, y - c.y) < r + vehicleRadius(c));
}

export function moveBody(p, dx, dy, r = 14, obstacles = []) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 20));
  for (let i = 0; i < steps; i++) {
    const x = clamp(p.x + dx / steps, 60, W - 60);
    const y = clamp(p.y + dy / steps, 60, H - 180);
    if (!blocked(x, p.y, r) && !occupied(x, p.y, r, obstacles)) p.x = x;
    if (!blocked(p.x, y, r) && !occupied(p.x, y, r, obstacles)) p.y = y;
  }
}

export const spawn = { x: 3900, y: 2740, angle: -Math.PI / 2 };

const createTownTargets = () => {
  const spots = [
    [4220, 2660],
    [4520, 2660],
    [6050, 2660],
    [6550, 2660],
    [6100, 7450],
    [6520, 7450],
    [1350, 9850],
    [8520, 7450],
    [10860, 7450],
    [10850, 10820],
    [1400, 10820],
    [3650, 5050],
  ];
  return spots
    .map(([x, y], i) => ({ id: 'target' + i, x, y, hp: 2, maxHp: 2, respawn: 0 }))
    .filter((pt) => !blocked(pt.x, pt.y, 24));
};

const npcProfiles = [
  { name: 'Maya', role: 'Barista', bio: 'Roasting espresso beans for the morning rush at Little Day Café.', emote: 'emote_heart' },
  { name: 'Sam', role: 'Courier Lead', bio: 'Coordinating express neighborhood parcels across all eight districts.', emote: 'emote_exclamation' },
  { name: 'Leo', role: 'Chief Mechanic', bio: 'Tuning engines and emergency sirens for Sunset Motors & Auto Gallery.', emote: 'emote_cash' },
  { name: 'Asha', role: 'Botanist', bio: 'Tending heirloom carrots, sweet corn and wildlife in Clover Gardens.', emote: 'emote_star' },
  { name: 'Finn', role: 'Harbor Skipper', bio: 'Charting safe channels around the rocky islands of Bluewater Coast.', emote: 'emote_exclamation' },
  { name: 'Nila', role: 'Arcade Champion', bio: 'Defending the high-score crown at Orbit Arcade & World Expo.', emote: 'emote_star' },
  { name: 'Theo', role: 'Park Ranger', bio: 'Looking after the deer, foxes and obstacle trails in Woodlands & Skyline Park.', emote: 'emote_heart' },
  { name: 'Ravi', role: 'Rail Conductor', bio: 'Keeping the Coastline Express running on time between West Harbor and Teja Central.', emote: 'emote_cash' },
];

const createWildlife = () => {
  const items = [
    // Clover Farmlands pasture animals
    { id: 'wild-cow0', kind: 'animal-cow', model: 'cube-pets--animal-cow', height: 1.35, baseX: 11850, baseY: 7350, radius: 110, speed: 0.45, phase: 0.2 },
    { id: 'wild-cow1', kind: 'animal-cow', model: 'cube-pets--animal-cow', height: 1.35, baseX: 12180, baseY: 7420, radius: 95, speed: 0.38, phase: 1.9 },
    { id: 'wild-chick0', kind: 'animal-chick', model: 'cube-pets--animal-chick', height: 0.38, baseX: 11520, baseY: 7360, radius: 75, speed: 0.9, phase: 0.7 },
    { id: 'wild-chick1', kind: 'animal-chick', model: 'cube-pets--animal-chick', height: 0.38, baseX: 11640, baseY: 7440, radius: 70, speed: 1.05, phase: 2.4 },
    { id: 'wild-bunny0', kind: 'animal-bunny', model: 'cube-pets--animal-bunny', height: 0.52, baseX: 10620, baseY: 7320, radius: 90, speed: 0.85, phase: 1.1 },
    // Woodlands & Skyline Gardens forest animals
    { id: 'wild-deer0', kind: 'animal-deer', model: 'cube-pets--animal-deer', height: 1.45, baseX: 2100, baseY: 6700, radius: 160, speed: 0.48, phase: 0.4 },
    { id: 'wild-deer1', kind: 'animal-deer', model: 'cube-pets--animal-deer', height: 1.45, baseX: 4100, baseY: 8600, radius: 150, speed: 0.42, phase: 2.7 },
    { id: 'wild-fox0', kind: 'animal-fox', model: 'cube-pets--animal-fox', height: 0.65, baseX: 1750, baseY: 8450, radius: 140, speed: 0.75, phase: 1.5 },
    { id: 'wild-fox1', kind: 'animal-fox', model: 'cube-pets--animal-fox', height: 0.65, baseX: 6850, baseY: 7480, radius: 115, speed: 0.72, phase: 3.1 },
    { id: 'wild-bunny1', kind: 'animal-bunny', model: 'cube-pets--animal-bunny', height: 0.52, baseX: 5900, baseY: 7480, radius: 95, speed: 0.92, phase: 2.0 },
    // Bluewater Coast beach crabs
    { id: 'wild-crab0', kind: 'animal-crab', model: 'cube-pets--animal-crab', height: 0.32, baseX: 2200, baseY: 11810, radius: 120, speed: 0.8, phase: 0.5 },
    { id: 'wild-crab1', kind: 'animal-crab', model: 'cube-pets--animal-crab', height: 0.32, baseX: 6600, baseY: 11810, radius: 130, speed: 0.75, phase: 1.8 },
    { id: 'wild-crab2', kind: 'animal-crab', model: 'cube-pets--animal-crab', height: 0.32, baseX: 10900, baseY: 11810, radius: 120, speed: 0.82, phase: 3.3 },
  ];
  return items.map((w) => ({ ...w, x: w.baseX, y: w.baseY, angle: 0, hop: 0 }));
};

const createCoastBoats = () =>
  Array.from({ length: 5 }, (_, i) => ({
    id: 'coast-boat' + i,
    x: 1600 + i * 2600,
    y: H - 70 + (i % 2) * 35,
    dir: i % 2 === 0 ? 1 : -1,
    speed: 65 + (i % 3) * 18,
    angle: i % 2 === 0 ? 0 : Math.PI,
  }));

export function newTown() {
  const parkedConfigs = [
    { type: 'cycle', model: 'car-kit--kart-oobi', bike: true, x: 4100, y: 2740 },
    { type: 'cycle', model: 'car-kit--kart-oobi', bike: true, x: 4235, y: 2740 },
    { type: 'ambulance', model: 'car-kit--ambulance', bike: false, siren: true, dispatch: 'medic', x: 4370, y: 2740 },
    { type: 'firetruck', model: 'car-kit--firetruck', bike: false, siren: true, dispatch: 'fire', x: 4520, y: 2740 },
    { type: 'police', model: 'police', bike: false, siren: true, dispatch: 'patrol', x: 4670, y: 2740 },
    { type: 'sports_red', model: 'car-kit--sedan-sports', bike: false, dispatch: 'vip', x: 4815, y: 2740 },
  ];

  return {
    player: { ...spawn, hp: 100, maxHp: 100, hurtTimer: 0 },
    car: null,
    target: null,
    ride: 0,
    cars: [
      ...Array.from({ length: 84 }, (_, i) => ({
        id: 'car' + i,
        x: 0,
        y: 0,
        angle: 0,
        type: ['sedan_blue', 'taxi', 'sports_red', 'van', 'police', 'bus'][i % 6],
        model: ['sedan', 'taxi', 'hatchback-sports', 'delivery', 'police', 'car-kit--truck'][i % 6],
        siren: i % 6 === 4,
        phase: i / 84,
        speed: 170 + (i % 4) * 30,
        route: i % 20,
        held: false,
        abandonTimer: 0,
      })),
      ...parkedConfigs.map((cfg, i) => ({
        id: 'parked' + i,
        x: cfg.x,
        y: cfg.y,
        angle: 0,
        type: cfg.type,
        model: cfg.model,
        bike: cfg.bike,
        siren: !!cfg.siren,
        dispatch: cfg.dispatch || null,
        held: true,
      })),
    ],
    npcs: Array.from({ length: 80 }, (_, i) => {
      const prof = npcProfiles[i % npcProfiles.length];
      return {
        id: 'npc' + i,
        x: 0,
        y: 0,
        angle: 0,
        phase: i * 0.8,
        type: i % 2 ? 'woman' : 'man',
        name: prof.name,
        role: prof.role,
        bio: prof.bio,
        hasQuest: i % 4 === 0,
        emote: i % 4 === 0 ? prof.emote : null,
        moodTimer: 0,
        walking: true,
      };
    }),
    wildlife: createWildlife(),
    boats: createCoastBoats(),
    pet: null,
    fx: [],
    popups: [],
    targets: createTownTargets(),
    train: { x: station.x, y: RAIL_Y, direction: -1, stop: station.id, justArrived: null },
    railTime: 0,
    time: 0,
  };
}

export function routePoint(t, route) {
  const col = route % 5;
  const row = Math.floor(route / 5) % 4;
  const l = roadsX[col] + 86;
  const r = roadsX[col + 1] - 86;
  const top = roadsY[row] + 86;
  const bot = roadsY[row + 1] - 86;
  const p = [
    [l, top],
    [r, top],
    [r, bot],
    [l, bot],
  ];
  const lengths = p.map((v, i) => Math.hypot(v[0] - p[(i + 1) % 4][0], v[1] - p[(i + 1) % 4][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let d = (((t % 1) + 1) % 1) * total;
  for (let i = 0; i < 4; i++) {
    if (d <= lengths[i]) {
      const a = p[i];
      const b = p[(i + 1) % 4];
      const f = d / lengths[i];
      return {
        x: a[0] + (b[0] - a[0]) * f,
        y: a[1] + (b[1] - a[1]) * f,
        angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
        total,
      };
    }
    d -= lengths[i];
  }
}

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function tickTown(t, dt) {
  t.time += dt;
  if (t.player.hurtTimer > 0) t.player.hurtTimer = Math.max(0, t.player.hurtTimer - dt);

  for (const c of t.cars) {
    if (c.held) {
      if (t.car === c) {
        c.abandonTimer = 0;
      } else if (c.route !== undefined) {
        c.abandonTimer = (c.abandonTimer || 0) + dt;
        // Return abandoned borrowed traffic cars cleanly to their route once the player moves away.
        if (c.abandonTimer > 18 && distance(t.player, c) > 650) {
          c.held = false;
          c.abandonTimer = 0;
        }
      }
      continue;
    }
    const q = routePoint(c.phase, c.route);
    const forward = { x: Math.cos(q.angle), y: Math.sin(q.angle) };
    const ahead = (other) => {
      const dx = other.x - q.x;
      const dy = other.y - q.y;
      const along = dx * forward.x + dy * forward.y;
      const cross = Math.abs(dx * forward.y - dy * forward.x);
      return along > 0 && along < 165 && cross < 64;
    };
    const waiting = t.cars.some((other) => other !== c && ahead(other)) || (!t.car && ahead(t.player));
    c.actualSpeed = waiting ? 0 : c.speed;
    c.phase += (dt * c.actualSpeed) / q.total;
    Object.assign(c, routePoint(c.phase, c.route));
  }

  for (let i = 0; i < t.npcs.length; i++) {
    const n = t.npcs[i];
    const b = buildings[i % buildings.length];
    const d = door(b);
    const span = 140 + (i % 3) * 38;
    const speed = 0.14 + (i % 4) * 0.03;
    const cycle = t.time * speed + n.phase;
    const nearPlayer = distance(t.player, n) < 120;

    if (nearPlayer && !t.car) {
      // Turn politely toward the player and wave/smile when approached.
      n.walking = false;
      const facePlayer = Math.atan2(t.player.y - n.y, t.player.x - n.x);
      n.angle = n.angle === undefined ? facePlayer : n.angle + wrapAngle(facePlayer - n.angle) * Math.min(1, dt * 10);
      if (!n.hasQuest) n.activeEmote = 'emote_faceHappy';
      else n.activeEmote = n.emote;
    } else {
      // Natural pause at the ends of each stroll segment.
      const velocity = Math.cos(cycle);
      n.walking = Math.abs(velocity) > 0.18;
      n.x = b.x + Math.sin(cycle) * span;
      n.y = d.y + 68 + (i % 2) * 30 + Math.cos(cycle * 0.5) * 8;
      const targetAngle = velocity >= 0 ? 0 : Math.PI;
      n.angle = n.angle === undefined ? targetAngle : n.angle + wrapAngle(targetAngle - n.angle) * Math.min(1, dt * 8);
      n.activeEmote = n.hasQuest ? n.emote : null;
    }
  }

  // Update grazing/roaming wildlife across Farmlands, Woodlands, and Bluewater Beach.
  for (const w of t.wildlife || []) {
    const a = t.time * w.speed + w.phase;
    const nx = w.baseX + Math.sin(a) * w.radius;
    const ny = w.baseY + Math.cos(a * 0.7) * (w.radius * 0.55);
    const dx = nx - w.x;
    const dy = ny - w.y;
    if (Math.hypot(dx, dy) > 0.05) {
      w.angle = Math.atan2(dy, dx);
    }
    w.x = nx;
    w.y = ny;
    w.hop = Math.abs(Math.sin(t.time * (w.speed * 5.5) + w.phase));
  }

  // Update offshore sailboats along Bluewater Coast.
  for (const boat of t.boats || []) {
    boat.x += boat.dir * boat.speed * dt;
    if (boat.x > W - 500) boat.dir = -1;
    if (boat.x < 500) boat.dir = 1;
    boat.angle = boat.dir > 0 ? 0 : Math.PI;
  }

  // Companion pet smoothly follows player when on foot.
  if (t.pet) {
    if (t.car || t.ride > 0) {
      t.pet.x = t.player.x;
      t.pet.y = t.player.y;
      t.pet.hidden = true;
    } else {
      t.pet.hidden = false;
      const dx = t.player.x - Math.cos(t.player.angle) * 52 - t.pet.x;
      const dy = t.player.y - Math.sin(t.player.angle) * 52 - t.pet.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 14) {
        const step = Math.min(dist, (dist > 160 ? 280 : 155) * dt);
        t.pet.x += (dx / dist) * step;
        t.pet.y += (dy / dist) * step;
        t.pet.angle = Math.atan2(dy, dx);
        t.pet.hop = Math.abs(Math.sin(t.time * 11)) * 0.22;
      } else {
        t.pet.hop = Math.abs(Math.sin(t.time * 3)) * 0.05;
      }
    }
  }

  // Update visual particles & floating popups.
  if (t.fx?.length) {
    for (const f of t.fx) {
      f.x += (f.vx || 0) * dt;
      f.y += (f.vy || 0) * dt;
      f.life -= dt;
    }
    t.fx = t.fx.filter((f) => f.life > 0);
  }
  if (t.popups?.length) {
    for (const p of t.popups) {
      p.y -= 28 * dt;
      p.life -= dt;
    }
    t.popups = t.popups.filter((p) => p.life > 0);
  }

  for (const tgt of t.targets || []) {
    if (tgt.respawn > 0) {
      tgt.respawn = Math.max(0, tgt.respawn - dt);
      if (tgt.respawn === 0) tgt.hp = tgt.maxHp || 2;
    }
  }

  const prevStop = t.train.stop;
  t.railTime = (t.railTime || 0) + dt;
  Object.assign(t.train, trainAt(t.railTime));
  t.train.justArrived = t.train.stop && t.train.stop !== prevStop ? t.train.stop : null;
}

// A route follows connected streets, with short walking spurs to the two doorways.
export function navigationRoute(from, to) {
  const near = (a, v) => a.reduce((p, n) => (Math.abs(n - v) < Math.abs(p - v) ? n : p));
  const sx = near(roadsX, from.x);
  const sy = near(roadsY, from.y);
  const tx = near(roadsX, to.x);
  const ty = near(roadsY, to.y);
  const start = Math.abs(from.x - sx) < Math.abs(from.y - sy) ? { x: sx, y: from.y } : { x: from.x, y: sy };
  const end = Math.abs(to.x - tx) < Math.abs(to.y - ty) ? { x: tx, y: to.y } : { x: to.x, y: ty };
  return [from, start, { x: sx, y: sy }, { x: tx, y: sy }, { x: tx, y: ty }, end, to];
}

export function driveVehicle(t, dt, input, boost = false) {
  const c = t.car;
  if (!c) return false;
  const throttle = -input.y;
  const max = c.bike ? 280 : boost ? 700 : 460;
  c.velocity = c.velocity || 0;
  if (throttle) c.velocity += throttle * (c.velocity * throttle < 0 ? 600 : 240) * dt;
  else c.velocity *= Math.exp(-2.2 * dt);
  c.velocity = clamp(c.velocity, -180, max);
  if (Math.abs(c.velocity) > 4) {
    c.angle += input.x * dt * 1.7 * Math.sign(c.velocity) * Math.min(1, Math.abs(c.velocity) / 90);
  }
  const prevSpeed = Math.abs(c.velocity);
  const x = t.player.x;
  const y = t.player.y;
  moveBody(
    t.player,
    Math.cos(c.angle) * c.velocity * dt,
    Math.sin(c.angle) * c.velocity * dt,
    c.bike ? 25 : 56,
    t.cars.filter((other) => other !== c),
  );
  const collided = prevSpeed > 150 && Math.hypot(t.player.x - x, t.player.y - y) < prevSpeed * dt * 0.4;
  if (collided) c.velocity *= 0.2;
  c.x = t.player.x;
  c.y = t.player.y;
  t.player.angle = c.angle;

  // Emit tire dust trail when boosting or drifting around corners.
  if (t.fx && Math.abs(c.velocity) > 260 && (boost || Math.abs(input.x) > 0) && t.fx.length < 36) {
    t.fx.push({
      x: c.x - Math.cos(c.angle) * 34 + (Math.random() - 0.5) * 14,
      y: c.y - Math.sin(c.angle) * 34 + (Math.random() - 0.5) * 14,
      vx: -Math.cos(c.angle) * 35,
      vy: -Math.sin(c.angle) * 35,
      color: boost ? '#ffd166' : '#d8cfc0',
      size: boost ? 9 : 6,
      life: 0.38,
    });
  }
  return collided;
}

export function trainAt(time) {
  const phase = ((time % 96) + 96) % 96;
  if (phase < 8) return { x: station.x, y: RAIL_Y, direction: -1, stop: station.id };
  if (phase < 48) return { x: station.x - (phase - 8) * 250, y: RAIL_Y, direction: -1, stop: null };
  if (phase < 56) return { x: westStation.x, y: RAIL_Y, direction: 1, stop: westStation.id };
  return { x: westStation.x + (phase - 56) * 250, y: RAIL_Y, direction: 1, stop: null };
}

export function boardTrain(t, from) {
  const west = from.id === westStation.id;
  t.railTime = west ? 48 : 0;
  t.ride = 48;
  t.rideDestination = west ? station : westStation;
  t.car = null;
  Object.assign(t.train, trainAt(t.railTime));
  Object.assign(t.player, { x: t.train.x, y: RAIL_Y });
}

export function rideTrain(t, dt) {
  if (t.ride <= 0) return null;
  t.ride = Math.max(0, t.ride - dt);
  t.player.x = t.train.x;
  t.player.y = RAIL_Y;
  if (t.ride === 0) {
    const dest = t.rideDestination || westStation;
    Object.assign(t.player, door(buildings.find((b) => b.id === dest.id)));
    t.player.y += 20;
    return dest;
  }
  return null;
}

export function cancelTrainRide(t) {
  if (!t || t.ride <= 0) return false;
  const nearEast = distance(t.player, station) < distance(t.player, westStation);
  const stop = nearEast ? station : westStation;
  const d = door(buildings.find((b) => b.id === stop.id));
  t.ride = 0;
  t.rideDestination = null;
  t.player.x = d.x;
  t.player.y = d.y + 15;
  return true;
}
