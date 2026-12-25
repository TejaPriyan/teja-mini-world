import { W, H, ROAD, RAIL_Y, districts, allBuildings, buildings, roadsX, roadsY, door, stations, navigationRoute } from './world.js';

export function paintMap(canvas, town, { full = false, zoom = 1, center = null } = {}) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const c = center || town.player;
  const scale = full ? Math.min(w / W, h / H) * zoom : Math.min(w, h) / 2500;
  const ox = full ? w / 2 - (center?.x ?? W / 2) * scale : w / 2 - c.x * scale;
  const oy = full ? h / 2 - (center?.y ?? H / 2) * scale : h / 2 - c.y * scale;

  g.fillStyle = '#162d3b';
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(ox, oy);
  g.scale(scale, scale);

  for (const d of districts) {
    g.fillStyle = d.color;
    g.fillRect(d.x, d.y, d.w, d.h);
  }

  // Beach shoreline and Bluewater Coast ocean band.
  g.fillStyle = '#dfc68c';
  g.fillRect(0, H - 240, W, 100);
  g.fillStyle = '#257ca3';
  g.fillRect(0, H - 140, W, 140);

  // Sidewalks & streets.
  g.fillStyle = '#aec1c8';
  for (const x of roadsX) g.fillRect(x - ROAD / 2 - 35, 0, ROAD + 70, H - 160);
  for (const y of roadsY) g.fillRect(0, y - ROAD / 2 - 35, W, ROAD + 70);

  g.fillStyle = '#263c4e';
  for (const x of roadsX) g.fillRect(x - ROAD / 2, 0, ROAD, H - 160);
  for (const y of roadsY) g.fillRect(0, y - ROAD / 2, W, ROAD);

  // Coastline Railway line + live train indicator.
  g.fillStyle = '#5c5850';
  g.fillRect(0, RAIL_Y - 30, W, 60);
  g.strokeStyle = '#d7e2ec';
  g.lineWidth = Math.max(12, 1.5 / scale);
  g.setLineDash([120, 70]);
  g.beginPath();
  g.moveTo(0, RAIL_Y);
  g.lineTo(W, RAIL_Y);
  g.stroke();
  g.setLineDash([]);

  for (const st of stations) {
    g.fillStyle = '#ffe298';
    g.fillRect(st.x - 160, RAIL_Y - 90, 320, 48);
  }
  if (town.train) {
    g.fillStyle = '#ffd644';
    g.fillRect(town.train.x - 140, RAIL_Y - 36, 280, 72);
  }

  for (const b of allBuildings) {
    g.fillStyle = b.decor ? '#ccd7db88' : '#f1e5b5';
    g.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
  }

  if (town.target) {
    const route = navigationRoute(town.player, door(town.target));
    g.strokeStyle = '#fbe163';
    g.lineWidth = full ? 4 / scale : 3 / scale;
    g.lineJoin = 'round';
    g.beginPath();
    route.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.stroke();
  }

  if (full) {
    g.textAlign = 'center';
    g.font = 'bold ' + 12 / scale + 'px Arial';
    for (const d of districts) {
      g.fillStyle = '#f5fbffbb';
      g.fillText(d.name, d.x + d.w / 2, d.y + 320);
    }
  }

  for (const [i, b] of buildings.entries()) {
    const d = door(b);
    g.fillStyle = town.target?.id === b.id ? '#ffe36a' : '#91f5ec';
    g.beginPath();
    g.arc(d.x, d.y, (full ? 8 : 3) / scale, 0, Math.PI * 2);
    g.fill();
    if (full) {
      g.fillStyle = '#122b38';
      g.font = 'bold ' + 10 / scale + 'px Arial';
      g.textAlign = 'center';
      g.fillText(String(i + 1), d.x, d.y + 3 / scale);
    }
  }

  g.translate(town.player.x, town.player.y);
  g.rotate(town.player.angle);
  g.fillStyle = '#fff';
  g.strokeStyle = '#0c293e';
  g.lineWidth = 2 / scale;
  g.beginPath();
  g.moveTo(10 / scale, 0);
  g.lineTo(-6 / scale, -6 / scale);
  g.lineTo(-3 / scale, 0);
  g.lineTo(-6 / scale, 6 / scale);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();

  if (full) {
    g.fillStyle = '#e2f2f8';
    g.font = '12px Arial';
    g.fillText('N ↑', 12, 20);
    g.fillText('600 × 500 m · Click a marker to set GPS', 12, h - 13);
  }
  return { scale, ox, oy };
}
