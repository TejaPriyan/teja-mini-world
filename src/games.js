import { clamp, distance } from './world.js';

let uid = 0;
const e = (kind, x, y, extra = {}) => ({ id: 'e' + uid++, kind, x, y, ...extra });

export const instructions = {
  space: 'WASD / arrows to fly · Hold Space to fire · Destroy 18 enemy ships',
  race: 'W / Up: accelerate · S: brake · A / D: steer · Space: nitro · Beat the rivals in 3 laps',
  dungeon: 'WASD / arrows to explore · Space to swing sword · Collect 8 crystals',
  farm: 'Move to a garden bed · E to plant / harvest · Harvest 8 crops before 90s',
  cafe: 'E at Coffee or Bakery counter to pick up · E by customer to serve · 90s shift',
  factory: 'E by a colored parcel to pick up · E at matching bin to sort · Avoid 3 misses',
  harbor: 'WASD / arrows to sail · Collect 8 treasure chests · Avoid the rocky islands',
  park: 'WASD / arrows to run · Space to jump over wide lane barriers · Collect 8 stars',
  range: 'Move aim with mouse or WASD · Hold Space or click to fire · Hit 12 robots before 75s',
  marble: 'WASD / arrows to roll & bounce off walls · Collect 8 tokens · Dodge moving bumpers',
};

export function createGame(venue) {
  const g = {
    id: venue.id,
    venue,
    time: 0,
    score: 0,
    health: 3,
    cool: 0,
    invul: 0,
    jump: 0,
    moving: false,
    player: { id: 'player', kind: 'player', x: 600, y: 680, angle: -Math.PI / 2 },
    entities: [],
    shots: [],
    elapsed: 0,
    carrying: null,
    ended: false,
    won: false,
    goal: venue.goal,
    w: 1200,
    h: 900,
    timeLimit: null,
  };

  const add = (...a) => g.entities.push(e(...a));

  if (g.id === 'space') {
    g.player.kind = 'ship';
    g.spawn = 0;
  }

  if (g.id === 'race') {
    g.player.kind = 'car';
    g.player.x = 320;
    g.player.y = 720;
    g.player.angle = 0;
    g.speed = 0;
    g.nitro = 100;
    g.position = 4;
    g.check = 0;
    g.checks = [
      { x: 920, y: 720 },
      { x: 920, y: 180 },
      { x: 280, y: 180 },
      { x: 280, y: 720 },
    ];
    for (let i = 0; i < 3; i++) add('rival', 400 + i * 150, 720, { phase: i * 0.07, progress: i * 0.07 });
  }

  if (g.id === 'dungeon') {
    for (let i = 0; i < 8; i++) add('crystal', 180 + (i % 4) * 280, 240 + Math.floor(i / 4) * 350);
    for (let i = 0; i < 5; i++) add('enemy', 200 + i * 190, 430, { hp: 2, angle: 0 });
    for (let i = 0; i < 4; i++) add('rock', 340 + i * 165, 350, { r: 32 });
  }

  if (g.id === 'farm') {
    g.timeLimit = 90;
    for (let i = 0; i < 12; i++) add('plot', 240 + (i % 4) * 240, 240 + Math.floor(i / 4) * 185, { state: 0, grown: 0 });
  }

  if (g.id === 'cafe') {
    g.timeLimit = 90;
    add('coffee', 250, 240);
    add('bread', 950, 240);
    g.order = 0;
    add('customer', 600, 340, { want: 'coffee', angle: Math.PI / 2 });
    for (let i = 0; i < 4; i++) add('table', 250 + i * 235, 570, { r: 32 });
  }

  if (g.id === 'factory') {
    ['#e28c7e', '#7cbbe0', '#e4c969'].forEach((color, i) => add('bin', 260 + i * 340, 270, { color, bin: i }));
    g.spawn = 0;
    g.missed = 0;
  }

  if (g.id === 'harbor') {
    g.player.kind = 'boat';
    g.player.x = 600;
    g.player.y = 760;
    const chests = [];
    for (let i = 0; i < 8; i++) {
      const cx = 170 + (i % 4) * 280;
      const cy = 180 + Math.floor(i / 4) * 390;
      chests.push({ x: cx, y: cy });
      add('chest', cx, cy);
    }
    for (let i = 0; i < 11; i++) {
      let rx = 150 + (i * 187) % 900;
      let ry = 285 + (i % 3) * 145;
      // Keep every rock clear of player spawn and all chest pickup radii.
      if (distance({ x: rx, y: ry }, g.player) < 115 || chests.some((c) => distance({ x: rx, y: ry }, c) < 95)) {
        ry += 70;
      }
      if (distance({ x: rx, y: ry }, g.player) >= 95 && chests.every((c) => distance({ x: rx, y: ry }, c) >= 85)) {
        add('rock', rx, ry, { r: 28 });
      }
    }
  }

  if (g.id === 'park') {
    for (let i = 0; i < 8; i++) add('star', 180 + (i % 4) * 280, 240 + Math.floor(i / 4) * 360);
    for (let i = 0; i < 6; i++) {
      add('barrier', 165 + i * 174, 420, { base: 165 + i * 174, phase: i * 0.7, w: 120, h: 24, r: 44 });
    }
  }

  if (g.id === 'range') {
    g.player.kind = 'gunner';
    g.timeLimit = 75;
    g.spawn = 0;
    g.spawned = 0;
  }

  if (g.id === 'marble') {
    g.player.kind = 'marble';
    g.vx = 0;
    g.vy = 0;
    for (let i = 0; i < 8; i++) add('star', 160 + (i % 4) * 280, 190 + Math.floor(i / 4) * 500);
    for (const [wx, wy, ww, wh] of [
      [361, 450, 42, 420],
      [641, 330, 42, 420],
      [881, 535, 42, 490],
    ]) {
      add('wall', wx, wy, { w: ww, h: wh });
    }
    for (let i = 0; i < 5; i++) add('barrier', 200 + i * 195, 440, { base: 200 + i * 195, phase: i, r: 28, w: 68, h: 26 });
  }

  return g;
}

function hit(g, sound) {
  if (g.invul > 0 || g.jump > 0) return;
  g.health--;
  g.invul = 1.4;
  sound.play?.('impact', 0.35);
  sound.tone?.(120, 0.15, 0.15, 'sawtooth');
}

function circleHitsWall(x, y, r, wall) {
  const hw = (wall.w || 40) / 2;
  const hh = (wall.h || 40) / 2;
  const cx = clamp(x, wall.x - hw, wall.x + hw);
  const cy = clamp(y, wall.y - hh, wall.y + hh);
  return Math.hypot(x - cx, y - cy) < r;
}

export function tickGame(g, dt, input, sound) {
  if (g.ended) return;
  g.time += dt;
  g.elapsed += dt;
  g.cool = Math.max(0, g.cool - dt);
  g.invul = Math.max(0, g.invul - dt);
  g.jump = Math.max(0, g.jump - dt);

  if (g.timeLimit && g.elapsed >= g.timeLimit) {
    g.health = 0;
    g.ended = true;
    g.won = false;
    g.hint = 'Time ran out! Try a little faster.';
    sound.play?.('lose', 0.35);
    return;
  }

  const p = g.player;
  let dx = input.x;
  let dy = input.y;
  const mag = Math.hypot(dx, dy);
  g.moving = mag > 0;
  if (mag) {
    dx /= mag;
    dy /= mag;
    if (g.id !== 'race' && !(g.id === 'range' && input.aimAngle !== undefined)) {
      p.angle = Math.atan2(dy, dx);
    }
  }
  if (g.id === 'range' && input.aimAngle !== undefined) {
    p.angle = input.aimAngle;
  }

  let speed = 230;
  if (g.id === 'race') {
    const onTrack =
      p.x > 190 && p.x < 1010 && p.y > 110 && p.y < 790 && !(p.x > 375 && p.x < 825 && p.y > 285 && p.y < 615);
    const boost = input.action && g.nitro > 0;
    g.nitro = clamp(g.nitro + (boost ? -30 : 8) * dt, 0, 100);
    const maxRaceSpeed = onTrack ? (boost ? 430 : 300) : 165;
    g.speed = clamp(g.speed - input.y * dt * 210, -100, maxRaceSpeed);
    if (!input.y) g.speed *= Math.exp(-1.2 * dt);
    if (!onTrack && g.speed > maxRaceSpeed) g.speed *= Math.exp(-3.5 * dt);
    if (input.y > 0 && g.speed > 0) g.speed -= dt * 240;
    p.angle += input.x * dt * 2.1 * Math.min(1, Math.abs(g.speed) / 65) * (g.speed < 0 ? -1 : 1);
    dx = Math.cos(p.angle);
    dy = Math.sin(p.angle);
    speed = g.speed;
    g.moving = Math.abs(g.speed) > 10;
  }

  if (g.id === 'marble') {
    g.vx = (g.vx + dx * dt * 620) * Math.pow(0.24, dt);
    g.vy = (g.vy + dy * dt * 620) * Math.pow(0.24, dt);
    g.moving = Math.hypot(g.vx, g.vy) > 12;
    const rawNx = p.x + g.vx * dt;
    const rawNy = p.y + g.vy * dt;
    if (rawNx <= 75 || rawNx >= 1125) {
      g.vx = -g.vx * 0.72;
      sound.play?.('metal', 0.18);
    }
    if (rawNy <= 115 || rawNy >= 785) {
      g.vy = -g.vy * 0.72;
      sound.play?.('metal', 0.18);
    }
    let nextX = clamp(rawNx, 75, 1125);
    let nextY = clamp(rawNy, 115, 785);
    const walls = g.entities.filter((o) => o.kind === 'wall');
    if (walls.some((w) => circleHitsWall(nextX, p.y, 18, w))) {
      g.vx = -g.vx * 0.72;
      nextX = p.x;
      sound.play?.('metal', 0.22);
    }
    p.x = nextX;
    if (walls.some((w) => circleHitsWall(p.x, nextY, 18, w))) {
      g.vy = -g.vy * 0.72;
      nextY = p.y;
      sound.play?.('metal', 0.22);
    }
    p.y = nextY;
  } else {
    const nx = clamp(p.x + dx * dt * speed, 70, 1130);
    const ny = clamp(p.y + dy * dt * speed, 100, 810);
    const collides = (x, y) => g.entities.some((o) => ['rock', 'table'].includes(o.kind) && distance({ x, y }, o) < (o.r || 30) + 18);
    if (!collides(nx, p.y)) p.x = nx;
    if (!collides(p.x, ny)) p.y = ny;
  }

  if (input.action && g.id === 'park' && g.cool === 0) {
    g.jump = 0.85;
    g.cool = 0.95;
    sound.play?.('step', 0.35);
    sound.tone?.(500, 0.08, 0.05);
  }

  if (g.id === 'space') {
    p.angle = -Math.PI / 2;
    g.spawn -= dt;
    if (g.spawn <= 0) {
      g.entities.push(e('enemyShip', 120 + Math.random() * 960, 80, { hp: 1 }));
      g.spawn = Math.max(0.35, 1 - g.score * 0.02);
    }
    if (input.action && g.cool === 0) {
      g.shots.push(e('shot', p.x, p.y - 30));
      g.cool = 0.16;
      sound.play?.('laser', 0.18);
    }
    for (const s of g.shots) s.y -= 650 * dt;
    for (const o of g.entities) {
      o.y += dt * (95 + g.score * 3);
      o.x += Math.sin(g.time * 2 + Number(o.id.slice(1))) * dt * 35;
      if (distance(o, p) < 35) {
        hit(g, sound);
        o.dead = true;
      }
      if (o.y > 850) {
        hit(g, sound);
        o.dead = true;
      }
      for (const s of g.shots) {
        if (!s.dead && !o.dead && distance(s, o) < 32) {
          s.dead = true;
          o.dead = true;
          g.score++;
          sound.play?.('explosion', 0.15);
          sound.tone?.(220, 0.07, 0.035);
        }
      }
    }
    g.shots = g.shots.filter((s) => !s.dead && s.y > 25);
  }

  if (g.id === 'race') {
    const cp = g.checks[g.check];
    if (distance(p, cp) < 92) {
      g.check++;
      sound.play?.('coin', 0.4);
      if (g.check === 4) {
        g.check = 0;
        g.score++;
      }
    }
    // Gentle bounce off central pitwall rather than letting car park in the infield pond.
    if (p.x > 375 && p.x < 825 && p.y > 285 && p.y < 615) {
      p.x -= Math.cos(p.angle) * dt * Math.max(80, Math.abs(g.speed));
      p.y -= Math.sin(p.angle) * dt * Math.max(80, Math.abs(g.speed));
      g.speed *= 0.4;
    }
    for (const o of g.entities) {
      o.progress += dt * 0.047;
      o.phase = o.progress % 1;
      const f = o.phase * 4;
      const k = Math.floor(f);
      const a = g.checks[(k + 3) % 4];
      const b = g.checks[k];
      o.x = a.x + (b.x - a.x) * (f - k);
      o.y = a.y + (b.y - a.y) * (f - k);
      o.angle = Math.atan2(b.y - a.y, b.x - a.x);
      if (distance(o, p) < 42 && g.invul === 0) {
        g.invul = 1;
        g.speed *= 0.45;
        p.x = clamp(p.x - 30 * dx, 80, 1120);
        p.y = clamp(p.y - 30 * dy, 100, 810);
        sound.play?.('impact', 0.3);
      }
    }
    const prev = g.checks[(g.check + 3) % 4];
    const next = g.checks[g.check];
    const segment = clamp(1 - distance(p, next) / distance(prev, next), 0, 1);
    g.position = 1 + g.entities.filter((o) => o.progress > g.score + (g.check + segment) / 4).length;
    if (g.entities.every((o) => o.progress >= g.goal) && g.score < g.goal) {
      g.health = 0;
      g.ended = true;
      g.won = false;
      g.hint = 'The rivals crossed the finish line ahead of you!';
      sound.play?.('lose', 0.35);
      return;
    }
  }

  if (g.id === 'dungeon') {
    if (input.action && g.cool === 0) {
      g.cool = 0.4;
      g.attack = 0.2;
      sound.tone?.(330, 0.1, 0.06);
      for (const o of g.entities) {
        if (o.kind === 'enemy' && distance(o, p) < 105) {
          o.hp--;
          const kd = Math.max(1, distance(o, p));
          o.x = clamp(o.x + ((o.x - p.x) / kd) * 45, 80, 1120);
          o.y = clamp(o.y + ((o.y - p.y) / kd) * 45, 110, 800);
          sound.play?.('impact', 0.25);
          if (o.hp <= 0) o.dead = true;
        }
      }
    }
    g.attack = Math.max(0, (g.attack || 0) - dt);
    const rocks = g.entities.filter((r) => r.kind === 'rock');
    for (const o of g.entities) {
      if (o.kind === 'enemy' && !o.dead) {
        const d = distance(p, o);
        const stepX = ((p.x - o.x) / (d || 1)) * dt * 52;
        const stepY = ((p.y - o.y) / (d || 1)) * dt * 52;
        if (rocks.every((r) => distance({ x: o.x + stepX, y: o.y }, r) >= (r.r || 30) + 18)) o.x += stepX;
        if (rocks.every((r) => distance({ x: o.x, y: o.y + stepY }, r) >= (r.r || 30) + 18)) o.y += stepY;
        o.angle = Math.atan2(p.y - o.y, p.x - o.x);
        if (d < 30) hit(g, sound);
      }
      if (o.kind === 'crystal' && distance(o, p) < 36) {
        o.dead = true;
        g.score++;
        sound.play?.('coin', 0.4);
      }
    }
  }

  if (g.id === 'farm') {
    for (const o of g.entities) {
      if (o.state === 1) {
        o.grown += dt;
        if (o.grown > 4) {
          o.state = 2;
          sound.play?.('chime', 0.15);
        }
      }
      if (input.interact && distance(o, p) < 75) {
        input.interact = false;
        if (o.state === 0) {
          o.state = 1;
          o.grown = 0;
          sound.play?.('step');
        } else if (o.state === 2) {
          o.state = 0;
          g.score++;
          sound.play?.('coin', 0.5);
        }
      }
    }
  }

  if (g.id === 'cafe') {
    const guest = g.entities.find((o) => o.kind === 'customer');
    g.hint = 'Order: ' + guest.want + ' · Holding: ' + (g.carrying || 'nothing');
    if (input.interact) {
      const o = g.entities.find((e2) => distance(e2, p) < 90 && ['coffee', 'bread', 'customer'].includes(e2.kind));
      if (o) {
        if (o.kind === 'customer') {
          if (g.carrying === o.want) {
            g.score++;
            g.carrying = null;
            o.want = g.score % 2 ? 'bread' : 'coffee';
            o.x = clamp(320 + ((g.score * 210) % 560), 220, 980);
            sound.play?.('coin');
          } else {
            g.hint = 'This guest would like ' + o.want + '.';
            sound.tone?.(190, 0.08, 0.08);
          }
        } else {
          g.carrying = o.kind;
          sound.play?.('click');
        }
      }
    }
  }

  if (g.id === 'factory') {
    g.hint =
      (g.carrying === null ? 'Pick up a parcel from the conveyor.' : 'Holding ' + ['CORAL', 'BLUE', 'GOLD'][g.carrying] + ' · Find the matching bin.') +
      (g.missed ? ` · Missed ${g.missed}/3` : '');
    g.spawn -= dt;
    if (g.spawn <= 0) {
      const bin = Math.floor(Math.random() * 3);
      g.entities.push(e('parcel', 100, 630, { bin, color: ['#e28c7e', '#7cbbe0', '#e4c969'][bin] }));
      g.spawn = 2.3;
    }
    for (const o of g.entities) {
      if (o.kind === 'parcel') {
        o.x += dt * 65;
        if (o.x > 1120) {
          o.dead = true;
          g.missed++;
          sound.play?.('impact', 0.25);
          if (g.missed >= 3) {
            g.health = 0;
            g.ended = true;
            g.won = false;
            g.hint = 'Too many parcels dropped off the conveyor!';
            sound.play?.('lose', 0.35);
            return;
          }
        }
      }
    }
    if (input.interact) {
      if (g.carrying !== null) {
        const bin = g.entities.find((o) => o.kind === 'bin' && distance(o, p) < 95);
        if (bin) {
          if (bin.bin === g.carrying) {
            g.score++;
            g.carrying = null;
            sound.play?.('coin');
          } else {
            g.hint = 'Match the parcel color to the bin.';
            sound.tone?.(180, 0.08, 0.08);
          }
        }
      } else {
        const box = g.entities.find((o) => o.kind === 'parcel' && distance(o, p) < 80);
        if (box) {
          g.carrying = box.bin;
          box.dead = true;
          sound.play?.('click');
        }
      }
    }
  }

  if (g.id === 'harbor') {
    for (const o of g.entities) {
      if (o.kind === 'chest' && distance(p, o) < 40) {
        o.dead = true;
        g.score++;
        sound.play?.('coin');
      }
      if (o.kind === 'rock' && distance(p, o) < o.r + 21) {
        const before = g.health;
        hit(g, sound);
        if (g.health < before) sound.play?.('splash', 0.3);
      }
    }
  }

  if (g.id === 'park' || g.id === 'marble') {
    for (const o of g.entities) {
      if (o.kind === 'star' && distance(p, o) < 38) {
        o.dead = true;
        g.score++;
        sound.play?.('coin');
      }
      if (o.kind === 'barrier') {
        o.y = 440 + Math.sin(g.time * 1.4 + o.phase) * 160;
        const reach = g.id === 'park' ? (Math.abs(p.x - o.x) < (o.w || 80) / 2 && Math.abs(p.y - o.y) < 26) : distance(p, o) < 38;
        if (reach) {
          hit(g, sound);
          if (g.id === 'marble') {
            g.vx = -g.vx * 0.9 - Math.sign(o.x - p.x || 1) * 180;
            g.vy = -g.vy * 0.9 - Math.sign(o.y - p.y || 1) * 180;
          }
        }
      }
    }
  }

  if (g.id === 'range') {
    g.spawn -= dt;
    if (g.spawn <= 0 && g.spawned < 12) {
      g.entities.push(
        e('target', 180 + (g.spawned % 4) * 280, 200 + Math.floor(g.spawned / 4) * 90, {
          base: 180 + (g.spawned % 4) * 280,
          phase: g.spawned,
        }),
      );
      g.spawned++;
      g.spawn = 0.7;
    }
    const weaponCool = input.weapon === 'blaster-c' ? 0.13 : input.weapon === 'blaster-b' ? 0.15 : 0.18;
    const shotSpeed = input.weapon === 'blaster-c' ? 780 : 650;
    if (input.action && g.cool === 0) {
      g.shots.push(
        e('shot', p.x + Math.cos(p.angle) * 25, p.y + Math.sin(p.angle) * 25, {
          vx: Math.cos(p.angle) * shotSpeed,
          vy: Math.sin(p.angle) * shotSpeed,
          angle: p.angle,
        }),
      );
      g.cool = weaponCool;
      sound.play?.('laser', 0.3);
    }
    for (const o of g.entities) {
      o.x = o.base + Math.sin(g.time * 1.7 + o.phase) * 65;
      for (const b of g.shots) {
        if (!b.dead && !o.dead && distance(b, o) < 34) {
          b.dead = true;
          o.dead = true;
          g.score++;
          sound.play?.('explosion', 0.22);
        }
      }
    }
    for (const b of g.shots) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    g.shots = g.shots.filter((b) => !b.dead && b.x > 0 && b.x < 1200 && b.y > 0 && b.y < 900);
  }

  g.entities = g.entities.filter((o) => !o.dead);
  if (g.score >= g.goal) {
    g.ended = true;
    g.won = true;
  } else if (g.health <= 0) {
    g.ended = true;
    g.won = false;
    sound.play?.('lose', 0.35);
  }
}
