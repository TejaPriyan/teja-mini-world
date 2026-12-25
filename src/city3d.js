import * as THREE from 'three';
import { W, H, S, ROAD, RAIL_Y, allBuildings, buildings, roadsX, roadsY, trees, door, stations } from './world.js';

const seat = (mesh, groundY = 0) => {
  mesh.position.y = groundY - (mesh.userData.minY || 0);
  return mesh;
};

// Build non-overlapping spans strictly between perpendicular intersections.
function spansBetween(start, end, cuts, halfCut) {
  const sorted = [...cuts].sort((a, b) => a - b);
  const out = [];
  let cur = start;
  for (const c of sorted) {
    const a = c - halfCut;
    const b = c + halfCut;
    if (a > cur) out.push([cur, a]);
    cur = Math.max(cur, b);
  }
  if (end > cur) out.push([cur, end]);
  return out;
}

export function buildAssetCity(r) {
  r.clear();
  r.mode = 'town';
  r.cameraRoom = null;
  r.cameraReady = false;
  r.scene.background.set('#82c8ed');
  r.scene.fog.color.set('#a6d7eb');
  r.scene.fog.near = 140;
  r.scene.fog.far = 285;
  r.buildingMeshes = [];
  r.cityChunks = new Map();
  r.townLamps = [];
  r.townTargetMeshes = new Map();

  // Ground layers: inland grass top at y = 0, beach sand at y = 0.012, ocean water at y = 0.025.
  const coastLandEnd = H - 240;
  r.box(W / S / 2, -0.20, coastLandEnd / S / 2, W / S, 0.40, coastLandEnd / S, '#7fa057');
  r.box(W / S / 2, 0.006, (H - 190) / S, W / S, 0.012, 130 / S, '#dfc68c');
  r.box(W / S / 2, 0.012, (H + 140) / S, W / S, 0.026, 620 / S, '#2b8fb8');

  const roadTop = 0.08;
  const roadTileScaleHeight = (ROAD / S) * 0.02;
  const roadCrossingScaleHeight = ((ROAD / S) / 2) * 0.02;

  // Horizontal and vertical sidewalk curbs placed in non-overlapping spans (top = 0.035).
  const swW = (ROAD + 144) / S;
  for (const y of roadsY) {
    r.box(W / S / 2, -0.005, y / S, W / S, 0.08, swW, '#c8c6b8');
  }
  for (const x of roadsX) {
    for (const [y0, y1] of spansBetween(0, H - 200, roadsY, (ROAD + 144) / 2)) {
      r.box(x / S, -0.005, (y0 + y1) / S / 2, swW, 0.08, (y1 - y0) / S, '#c8c6b8');
    }
  }

  // Road straight spans cleanly fitted between intersections at uniform top = +0.08m.
  for (const y of roadsY) {
    for (const [x0, x1] of spansBetween(0, W, roadsX, ROAD / 2)) {
      const segLen = (x1 - x0) / S;
      const count = Math.max(1, Math.round(segLen / (ROAD / S)));
      const unitLen = segLen / count;
      for (let i = 0; i < count; i++) {
        const m = r.model('racing-kit--roadStraight', ROAD / S);
        m.scale.z *= unitLen / (ROAD / S);
        m.position.set(x0 / S + (i + 0.5) * unitLen, roadTop - roadTileScaleHeight, y / S);
        m.rotation.y = Math.PI / 2;
        r.root.add(m);
      }
    }
  }

  for (const x of roadsX) {
    for (const [y0, y1] of spansBetween(0, H - 180, roadsY, ROAD / 2)) {
      const segLen = (y1 - y0) / S;
      const count = Math.max(1, Math.round(segLen / (ROAD / S)));
      const unitLen = segLen / count;
      for (let i = 0; i < count; i++) {
        const m = r.model('racing-kit--roadStraight', ROAD / S);
        m.scale.z *= unitLen / (ROAD / S);
        m.position.set(x / S, roadTop - roadTileScaleHeight, y0 / S + (i + 0.5) * unitLen);
        r.root.add(m);
      }
    }
  }

  // Intersections flush at top = +0.082m so crosswalks sit clearly above terrain and flush with roads.
  for (const x of roadsX) {
    for (const y of roadsY) {
      const m = r.model('racing-kit--roadCrossing', ROAD / S);
      m.position.set(x / S, roadTop + 0.002 - roadCrossingScaleHeight, y / S);
      r.root.add(m);
    }
  }

  // Ballast bed and properly scaled railway tracks (length 10m = 240px, width 2.5m, top = +0.105m).
  for (const [x0, x1] of spansBetween(0, W, roadsX, ROAD / 2 + 12)) {
    r.box((x0 + x1) / S / 2, 0.02, RAIL_Y / S, (x1 - x0) / S, 0.04, 128 / S, '#787165');
  }
  for (let x = 120; x < W; x += 240) {
    const m = r.model('train-kit--railroad-straight', 240 / S);
    m.position.set(x / S, -0.145, RAIL_Y / S);
    m.rotation.y = Math.PI / 2;
    r.root.add(m);
  }

  // Railway station platforms and labels.
  for (const stop of stations) {
    r.box(stop.x / S, 0.06, 10845 / S, 760 / S, 0.14, 130 / S, '#bcb7a3');
    const lbl = r.label(stop.name.toUpperCase(), stop.x / S, 10845 / S, '#ffe298', 3.4);
    r.root.add(lbl);
  }

  // Coastal boardwalk promenade and ocean buoys.
  for (let x = 900; x < W - 400; x += 650) {
    if (roadsX.some((rx) => Math.abs(x - rx) < ROAD / 2 + 180)) continue;
    const buoy = r.model(x % 1300 === 900 ? 'watercraft-pack--buoy-flag' : 'watercraft-pack--buoy', 1.6, true);
    buoy.position.set(x / S, 0.02, (H - 85) / S);
    r.root.add(buoy);
    const umbrella = r.model('city-kit-commercial21--detail-parasol-a', 2.4);
    umbrella.position.set((x + 160) / S, 0.02, (H - 185) / S);
    r.root.add(umbrella);
  }
  for (const bx of [1900, 10500]) {
    const bh = r.model('watercraft-pack--boat-house-a', 8.5);
    bh.position.set(bx / S, 0.02, (H - 135) / S);
    r.root.add(bh);
  }

  // Farm tilled soil bed cleanly aligned with crops and fence.
  r.box(11390 / S, 0.015, 6415 / S, 1340 / S, 0.03, 740 / S, '#7f5e3b');

  r.marker = r.ring(1.5, '#ffdf63');
  r.marker.userData.owned = true;
  r.root.add(r.marker);

  const rebuildActiveBuildings = (active) => {
    const list = [];
    for (const key of active) {
      const g = r.cityChunks.get(key);
      if (g?.userData.buildings) list.push(...g.userData.buildings);
    }
    r.buildingMeshes = list;
  };

  r.streamCity = (px, py) => {
    const cx = Math.floor(px / 1800);
    const cy = Math.floor(py / 1800);
    const active = new Set();
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x * 1800 > W || y * 1800 > H) continue;
        const key = x + ',' + y;
        active.add(key);
        if (!r.cityChunks.has(key)) {
          const group = new THREE.Group();
          r.root.add(group);
          r.cityChunks.set(key, group);
          fillChunk(r, group, x * 1800, y * 1800);
        }
      }
    }
    for (const [key, group] of r.cityChunks) {
      const vis = active.has(key);
      group.visible = vis;
      if (!vis && r.cityChunks.size > 40) {
        const [gx, gy] = key.split(',').map(Number);
        if (Math.abs(gx - cx) > 3 || Math.abs(gy - cy) > 3) {
          r.root.remove(group);
          if (group.userData.lamps) {
            r.townLamps = r.townLamps.filter((l) => !group.userData.lamps.includes(l));
          }
          r.cityChunks.delete(key);
        }
      }
    }
    rebuildActiveBuildings(active);
  };
}

function fillChunk(r, group, left, top) {
  const inside = (x, y) => x >= left && x < left + 1800 && y >= top && y < top + 1800;
  const place = (name, x, y, size, elevation = 0, rotation = 0, height = false) => {
    const m = r.model(name, size, height);
    m.position.set(x / S, elevation - (m.userData.minY || 0), y / S);
    m.rotation.y = rotation;
    group.add(m);
    return m;
  };

  group.userData.buildings = [];
  group.userData.lamps = [];

  for (const b of allBuildings) {
    if (!inside(b.x, b.y)) continue;
    const m = place(b.model, b.x, b.y, b.w / S, 0.04);
    m.updateMatrixWorld(true);
    m.userData.cameraBox = r.worldBounds(m);
    group.userData.buildings.push(m);
    if (!b.decor) {
      const d = door(b);
      const sign = r.label(b.name.toUpperCase(), b.x / S, (d.y + 18) / S, b.id === 'home' ? '#ffe082' : '#eaffff', 3.8);
      group.add(sign);
      const ring = r.ring(1.05, b.id === 'home' ? '#ffd166' : '#64f0de');
      ring.position.set(d.x / S, 0.14, d.y / S);
      ring.userData.owned = true;
      group.add(ring);
    }
  }

  const species = ['tree_oak', 'tree_default', 'tree_pineDefaultA', 'tree_palm'];
  for (let idx = 0; idx < trees.length; idx++) {
    const t = trees[idx];
    if (!inside(t.x, t.y)) continue;
    place('nature-kit--' + species[t.species], t.x, t.y, t.height, 0, ((t.x * 13 + t.y) % 7) * 0.9, true);
    // Natural wildflower and bush clusters beside trees in parks & woodlands.
    if (t.species !== 3 && idx % 3 === 0) {
      const fl = idx % 2 === 0 ? 'nature-kit--flower_redA' : 'nature-kit--flower_yellowA';
      place(fl, t.x + 28, t.y + 18, 0.55, 0, idx, true);
    }
    if (t.species !== 3 && idx % 7 === 0) {
      place('nature-kit--plant_bush', t.x - 32, t.y + 14, 1.05, 0, idx * 0.5);
    }
  }

  // Sidewalk lights and human-scale benches placed cleanly outside cross-avenues.
  for (const ry of roadsY) {
    for (let x = 950; x < W - 400; x += 600) {
      if (roadsX.some((rx) => Math.abs(x - rx) < ROAD / 2 + 120 || Math.abs(x + 110 - rx) < ROAD / 2 + 120)) continue;
      if (!inside(x, ry - ROAD / 2 - 55)) continue;
      const y = ry - ROAD / 2 - 55;
      const lamp = place('racing-kit--lightPostLarge', x, y, 5.4, 0.04, 0, true);
      group.userData.lamps.push(lamp);
      r.townLamps.push(lamp);
      place('furniture-kit--bench', x + 110, y, 0.95, 0.04, 0, true);
    }
  }

  // Farm crops on top of tilled soil (+0.03m), fenced perimeter, and tractors parked cleanly outside crop beds.
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 14; col++) {
      const x = 10800 + col * 90;
      const y = 6100 + row * 90;
      if (inside(x, y)) place('food-kit--' + ['carrot', 'corn', 'tomato'][row % 3], x, y, 0.6, 0.03);
    }
  }
  for (const [x, y, rot] of [
    [10540, 6450, Math.PI * 0.2],
    [12280, 6450, -Math.PI * 0.4],
  ]) {
    if (inside(x, y)) {
      const tr = place('car-kit--tractor', x, y, 3.8, 0.0, rot);
      seat(tr, 0);
    }
  }
  for (let x = 10740; x <= 12060; x += 120) {
    if (inside(x, 6010)) place('nature-kit--fence_planks', x, 6010, 5, 0.0);
    if (inside(x, 6810)) place('nature-kit--fence_planks', x, 6810, 5, 0.0);
  }

  // Outdoor Café Patio beside Little Day Café (3900, 2350) & Harvest Market (11100, 8350).
  for (const [cx, cy] of [
    [3580, 2610],
    [4220, 2610],
    [10780, 8610],
    [11420, 8610],
  ]) {
    if (inside(cx, cy)) {
      place('city-kit-commercial21--detail-parasol-a', cx, cy, 2.3, 0.0, 0, true);
      place('furniture-kit--table', cx, cy, 1.4, 0.0);
      place('furniture-kit--chair', cx - 34, cy, 0.88, 0.0, Math.PI / 2, true);
      place('furniture-kit--chair', cx + 34, cy, 0.88, 0.0, -Math.PI / 2, true);
      place('food-kit--cup-coffee', cx - 8, cy, 0.28, 0.55);
    }
  }

  // Teja Residence front garden welcoming details (1500, 2350).
  if (inside(1500, 2630)) {
    place('nature-kit--flower_redA', 1290, 2610, 0.7, 0, 0, true);
    place('nature-kit--flower_yellowA', 1710, 2610, 0.7, 0, 0.6, true);
    place('furniture-kit--bench', 1280, 2670, 0.95, 0, 0, true);
  }

  // Motor District & Ironworks industrial detailing (cones, crates, service truck).
  for (const [ix, iy] of [
    [8480, 4980],
    [9120, 4980],
    [10780, 4980],
    [11420, 4980],
  ]) {
    if (inside(ix, iy)) {
      place('blaster-kit21--crate-medium', ix, iy, 1.4, 0.0);
      place('car-kit--cone', ix + 45, iy + 18, 0.72, 0.0, 0, true);
      place('car-kit--cone', ix - 45, iy + 18, 0.72, 0.0, 0, true);
    }
  }

  // World Expo outdoor showcase props seated flush on ground.
  const expo = buildings.find((b) => b.id === 'exhibition');
  if (expo && inside(expo.x, expo.y + 350)) {
    place('mini-arcade--arcade-machine', expo.x - 190, expo.y + 350, 1.8, 0.0, 0, true);
    place('mini-arcade--prize-wheel', expo.x + 190, expo.y + 350, 2.4, 0.0, 0, true);
  }
}
