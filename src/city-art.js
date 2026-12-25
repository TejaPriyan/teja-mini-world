import { W, H, ROAD, RAIL_Y, allBuildings, roadsX, roadsY, trees, stations } from './world.js';

const CHUNK = 1024;

export function paintAssetCity(p) {
  p.chunks = new Map();
  p.cityChunk = (cx, cy) => {
    const key = cx + ',' + cy;
    if (p.chunks.has(key)) {
      // Touch LRU order on read.
      const existing = p.chunks.get(key);
      p.chunks.delete(key);
      p.chunks.set(key, existing);
      return existing;
    }
    const c = document.createElement('canvas');
    c.width = CHUNK;
    c.height = CHUNK;
    paint(p, c, cx * CHUNK, cy * CHUNK);
    p.chunks.set(key, c);
    if (p.chunks.size > 40) p.chunks.delete(p.chunks.keys().next().value);
    return c;
  };
  p.background = document.createElement('canvas');
  p.background.width = 1300;
  p.background.height = 780;
  paint(p, p.background, 3350, 2090);
}

function paint(p, out, ox, oy) {
  const old = p.ctx;
  const g = out.getContext('2d');
  p.ctx = g;
  g.imageSmoothingEnabled = false;
  g.save();
  g.translate(-ox, -oy);
  const right = ox + out.width;
  const bottom = oy + out.height;

  const tile = (c, r, x, y, w = 32, h = 32) =>
    g.drawImage(p.images.city, c * 16, r * 16, 16, 16, Math.round(x), Math.round(y), w, h);

  const pico = (c, r, x, y, w = 32, h = 32) => {
    if (!p.images.pico) return;
    g.drawImage(p.images.pico, c * 8, r * 8, 8, 8, Math.round(x), Math.round(y), w, h);
  };

  const fill = (c, r, x, y, w, h, s = 32, sheet = 'city') => {
    const x1 = Math.max(x, Math.floor(ox / s) * s);
    const y1 = Math.max(y, Math.floor(oy / s) * s);
    const fn = sheet === 'pico' ? pico : tile;
    for (let yy = y1; yy < Math.min(y + h, bottom); yy += s) {
      for (let xx = x1; xx < Math.min(x + w, right); xx += s) {
        fn(c, r, xx, yy, Math.min(s, x + w - xx), Math.min(s, y + h - yy));
      }
    }
  };

  // 1. Inland grass, golden sandy beach, and animated ocean water waves.
  fill(0, 24, 0, 0, W, H - 240);
  if (p.images.pico) {
    fill(10, 1, 0, H - 240, W, 100, 32, 'pico');
    fill(1, 0, 0, H - 140, W, 140, 32, 'pico');
    for (let x = Math.floor(ox / 96) * 96; x < right; x += 96) {
      pico(1, 1, x + 32, H - 96, 32, 32);
    }
  } else {
    fill(6, 24, 0, H - 240, W, 100);
    fill(27, 5, 0, H - 140, W, 140);
  }

  // Beach parasols and lounge mats along Bluewater Coast.
  if (bottom > H - 240 && oy < H - 120) {
    for (let x = 900; x < W - 400; x += 650) {
      if (x < ox - 100 || x > right + 100) continue;
      if (roadsX.some((rx) => Math.abs(x - rx) < ROAD / 2 + 180)) continue;
      p.rect(x + 135, H - 205, 50, 22, '#e76f51');
      p.rect(x + 140, H - 201, 40, 14, '#f4a261');
      if (p.images['detail-parasol-a']) {
        p.sprite('detail-parasol-a', x + 160, H - 205, 46, 46);
      }
    }
  }

  // 2. Sidewalks and clean dark asphalt roads (using center asphalt tile 11,19).
  for (const y of roadsY) {
    fill(7, 20, 0, y - ROAD / 2 - 72, W, ROAD + 144);
    fill(11, 19, 0, y - ROAD / 2, W, ROAD);
    for (let x = Math.floor(ox / 96) * 96; x < right; x += 96) {
      tile(9, 19, x, y - 16);
    }
  }
  for (const x of roadsX) {
    fill(7, 20, x - ROAD / 2 - 72, 0, ROAD + 144, H - 180);
    fill(11, 19, x - ROAD / 2, 0, ROAD, H - 180);
    for (let y = Math.floor(oy / 96) * 96; y < Math.min(bottom, H - 180); y += 96) {
      tile(9, 20, x - 16, y);
    }
  }

  // Sidewalk benches and streetlamp posts along avenues.
  for (const ry of roadsY) {
    const sy = ry - ROAD / 2 - 48;
    if (sy < oy - 60 || sy > bottom + 60) continue;
    for (let x = 950; x < W - 400; x += 600) {
      if (x < ox - 140 || x > right + 140) continue;
      if (roadsX.some((rx) => Math.abs(x - rx) < ROAD / 2 + 120 || Math.abs(x + 110 - rx) < ROAD / 2 + 120)) continue;
      p.rect(x - 4, sy - 16, 8, 26, '#394a59');
      p.rect(x - 8, sy - 22, 16, 8, '#ffe394');
      p.rect(x + 88, sy - 8, 44, 16, '#8d5b3e');
      p.rect(x + 90, sy - 12, 40, 6, '#b07b57');
    }
  }

  // 3. Clean intersection boxes + 4-way crosswalks.
  for (const x of roadsX) {
    for (const y of roadsY) {
      if (x + ROAD / 2 + 48 < ox || x - ROAD / 2 - 48 > right || y + ROAD / 2 + 48 < oy || y - ROAD / 2 - 48 > bottom) {
        continue;
      }
      fill(11, 19, x - ROAD / 2, y - ROAD / 2, ROAD, ROAD);
      for (let i = -ROAD / 2 + 16; i < ROAD / 2 - 16; i += 32) {
        tile(12, 22, x + i, y - ROAD / 2 - 36, 20, 32);
        tile(12, 22, x + i, y + ROAD / 2 + 4, 20, 32);
        tile(9, 22, x - ROAD / 2 - 36, y + i, 32, 20);
        tile(9, 22, x + ROAD / 2 + 4, y + i, 32, 20);
      }
    }
  }

  // 4. Buildings: paved plaza pad, clean brick wall tiles, crisp tiled roof, glass windows, doors only on enterables.
  for (const b of allBuildings) {
    if (b.x + b.w / 2 < ox || b.x - b.w / 2 > right || b.y + b.h / 2 + 80 < oy || b.y - b.h / 2 - 30 > bottom) {
      continue;
    }
    const left = b.x - b.w / 2;
    const top = b.y - b.h / 2;
    const style = b.id === 'home' ? 0 : Math.floor(b.x / 650) % 3;
    const wallCol = [2, 6, 10][style];
    const roofCol = [0, 16, 24][style];
    const winCol = style === 1 ? 25 : 26;
    const winRow = style === 1 ? 19 : 16;

    fill(7, 20, left - 16, top - 12, b.w + 32, b.h + 84);
    fill(wallCol, 5, left, top + 76, b.w, b.h - 76);

    // Tiled roof without distorting borders.
    const roofH = 96;
    fill(roofCol + 1, 1, left - 4, top - 16, b.w + 8, roofH, 32);
    tile(roofCol, 0, left - 4, top - 16, 32, 32);
    tile(roofCol + 2, 0, left + b.w - 28, top - 16, 32, 32);
    tile(roofCol, 2, left - 4, top - 16 + roofH - 32, 32, 32);
    tile(roofCol + 2, 2, left + b.w - 28, top - 16 + roofH - 32, 32, 32);

    // Framed glass windows on front wall.
    for (let x = left + 26; x < left + b.w - 42; x += 68) {
      for (let y = top + 102; y < top + b.h - 78; y += 68) {
        tile(winCol, winRow, x, y, 40, 40);
      }
    }

    if (!b.decor) {
      g.drawImage(p.images.city, 20 * 16, 26 * 16, 16, 32, b.x - 22, b.y + b.h / 2 - 64, 44, 64);
      p.rect(left + 6, b.y + 46, b.w - 12, 38, b.id === 'home' ? '#2c1d11f2' : '#0f1c31f0');
      p.text(b.name.toUpperCase(), b.x, b.y + 71, 17, b.id === 'home' ? '#ffe082' : '#edfbff');
    }
  }

  // Outdoor Café Patios & Industrial Service Props.
  for (const [cx, cy] of [
    [3580, 2610],
    [4220, 2610],
    [10780, 8610],
    [11420, 8610],
  ]) {
    if (cx >= ox - 60 && cx <= right + 60 && cy >= oy - 60 && cy <= bottom + 60) {
      if (p.images.table) p.sprite('table', cx, cy + 8, 42, 32);
      if (p.images['detail-parasol-a']) p.sprite('detail-parasol-a', cx, cy - 6, 48, 48);
    }
  }
  for (const [ix, iy] of [
    [8480, 4980],
    [9120, 4980],
    [10780, 4980],
    [11420, 4980],
  ]) {
    if (ix >= ox - 60 && ix <= right + 60 && iy >= oy - 60 && iy <= bottom + 60) {
      if (p.images['crate-medium']) p.sprite('crate-medium', ix, iy, 36, 36);
      if (p.images.cone) {
        p.sprite('cone', ix - 36, iy + 14, 22, 22);
        p.sprite('cone', ix + 36, iy + 14, 22, 22);
      }
    }
  }

  // 5. Clover Farmlands plowed soil beds, fenced border, and healthy ripe crops (col 6 in tiny-farm.png).
  if (p.images.farm && right > 10700 && ox < 12200 && bottom > 5960 && oy < 6900) {
    for (let y = 6060; y < 6820; y += 48) {
      for (let x = 10760; x < 12080; x += 48) {
        g.drawImage(p.images.farm, 1 * 16, 1 * 16, 16, 16, x, y, 48, 48);
      }
    }
    const cropRows = [0, 2, 3]; // Carrots, corn, tomatoes
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 14; col++) {
        const x = 10800 + col * 90;
        const y = 6100 + row * 90;
        if (x < ox - 50 || x > right || y < oy - 50 || y > bottom) continue;
        g.drawImage(p.images.farm, 6 * 16, cropRows[row % 3] * 16, 16, 16, x, y, 48, 48);
      }
    }
    for (let x = 10740; x <= 12060; x += 48) {
      tile(20, 14, x, 6012, 48, 36);
      tile(20, 14, x, 6820, 48, 36);
    }
  }

  // 6. Trees with accurate 16x32 canopy-trunk slices, wildflower accents, plus coastal palms from pico-city.png.
  for (let idx = 0; idx < trees.length; idx++) {
    const t = trees[idx];
    if (t.x < ox - 70 || t.x > right + 70 || t.y < oy - 120 || t.y > bottom + 120) continue;
    if (t.species !== 3 && idx % 3 === 0) {
      p.rect(t.x + 24, t.y + 8, 6, 6, idx % 2 === 0 ? '#ff6b6b' : '#ffd166');
      p.rect(t.x + 32, t.y + 14, 5, 5, '#70e000');
    }
    if (t.species === 3 && p.images.pico) {
      g.drawImage(p.images.pico, 23 * 8, 10 * 8, 8, 16, Math.round(t.x - 32), Math.round(t.y - 112), 64, 128);
    } else if (t.species === 0) {
      g.drawImage(p.images.city, 34 * 16, 12 * 16, 16, 32, Math.round(t.x - 36), Math.round(t.y - 104), 72, 128);
    } else {
      const col = 31 + (t.species % 3);
      g.drawImage(p.images.city, col * 16, 10 * 16, 16, 32, Math.round(t.x - 36), Math.round(t.y - 104), 72, 128);
    }
  }

  // 7. Coastline railway track on crushed-gravel ballast + station platforms.
  if (bottom > RAIL_Y - 120 && oy < RAIL_Y + 80) {
    p.rect(ox, RAIL_Y - 26, right - ox, 52, '#5c5950');
    for (let x = Math.floor(ox / 32) * 32; x < right; x += 32) {
      if (p.images.pico) {
        pico(5, 11, x, RAIL_Y - 20, 32, 40);
      } else {
        p.rect(x + 4, RAIL_Y - 18, 8, 36, '#7a593f');
      }
    }
    if (!p.images.pico) {
      p.rect(ox, RAIL_Y - 11, right - ox, 4, '#cfd9e3');
      p.rect(ox, RAIL_Y + 7, right - ox, 4, '#cfd9e3');
    }
    for (const st of stations) {
      if (st.x + 400 < ox || st.x - 400 > right) continue;
      fill(7, 20, st.x - 360, RAIL_Y - 108, 720, 80);
      p.rect(st.x - 160, RAIL_Y - 95, 320, 28, '#101d32ea');
      p.text(st.name.toUpperCase(), st.x, RAIL_Y - 76, 13, '#ffe298');
    }
  }

  g.restore();
  p.ctx = old;
}
