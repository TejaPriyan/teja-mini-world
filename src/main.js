import { WalkSteering, bindCameraInput } from './camera-rig.js';
import {
  foodStock,
  weaponStock,
  vehicleStock,
  petStock,
  homeStock,
  buyFood,
  buyWeapon,
  buyVehicle,
  buyPet,
  buyHomeItem,
  cityRank,
} from './economy.js';
import { createInterior, moveInterior, interiorInteraction, renderInterior2D, renderInterior3D } from './interiors.js';
import { paintMap } from './map.js';
import './style.css';
import {
  venues,
  buildings,
  W,
  H,
  spawn,
  door,
  distance,
  clamp,
  newTown,
  tickTown,
  moveBody,
  blocked,
  districtAt,
  driveVehicle,
  stations,
  boardTrain,
  rideTrain,
  cancelTrainRide,
  occupied,
} from './world.js';
import { PixelRenderer } from './render2d.js';
import { createGame, tickGame, instructions } from './games.js';
import { Soundscape } from './sound.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');

let save = {
  coins: 0,
  completed: [],
  best: {},
  positions: {},
  carPositions: {},
  ownedVehicles: [],
  ownedPets: [],
  homeItems: ['bedDouble'],
  pet: null,
  activeVehicle: 'sports',
  missionsDone: 0,
  settings: { master: 0.65, effects: 0.8, ambience: 0.5, muted: false, night: false, weather: 'clear' },
};
try {
  const v = JSON.parse(localStorage.getItem('teja-world-v2') || 'null');
  if (v && typeof v.coins === 'number' && Array.isArray(v.completed)) {
    save = { ...save, ...v, settings: { ...save.settings, ...v.settings } };
  }
} catch {}
if (save.mapVersion !== 4) {
  save.positions = {};
  save.carPositions = {};
  save.mapVersion = 4;
}
save.ownedWeapons = save.ownedWeapons || (save.weapon ? [save.weapon] : []);
save.ownedVehicles = save.ownedVehicles || (save.ownedCar ? ['sports'] : []);
save.ownedPets = save.ownedPets || [];
save.homeItems = save.homeItems || ['bedDouble'];
save.missionsDone = save.missionsDone || 0;
save.settings.weather = save.settings.weather || 'clear';
if (!save.starterGranted) {
  save.coins += 100;
  save.starterGranted = true;
}
save.food = save.food || 0;
save.health = save.health ?? 100;
save.character = save.character || 'man';
save.weapon = save.weapon || null;

let interior = null;
let mode = null;
let town = newTown();
let game = null;
let modalOpen = false;
let paused = false;
let moving = false;
let world3 = null;
let mission = null;
let toastTimer = 0;
let saveTimer = 0;
let activeVenue = null;
let pointerDown = false;
let pointerPos = { x: innerWidth / 2, y: innerHeight / 3 };
let pointerActive = false;

const walkSteering = new WalkSteering();
let cameraInput = null;
const keys = new Set();
const press = new Set();
const sound = new Soundscape(save.settings);

const brand = `<div class="brandline"><span class="mark">t.</span><div class="brand">TEJA MINI WORLD<small>A WORLD OF YOUR OWN</small></div></div>`;
app.innerHTML = `<canvas id="scene" class="hidden" aria-label="2D game world"></canvas><div id="scene3d" class="hidden"></div>
<section class="home" id="home"></section>
<div class="hud hidden" id="hud">
  <div class="hud-top">
    <div class="identity panel">${brand}<div class="sub" id="location">Clover Avenue</div></div>
    <div class="hud-controls">
      <div class="wallet panel">◈ <strong id="coins">0</strong></div>
      <button class="icon-btn panel" id="weather-btn" data-do="weather" title="Cycle Sky & Weather">☀ Day</button>
      <button class="icon-btn panel" data-do="map" title="Town map (M)">Map</button>
      <button class="icon-btn panel" data-do="settings" title="Settings">Sound</button>
      <button class="icon-btn panel" data-do="pause" title="Pause (Escape)">Ⅱ</button>
    </div>
  </div>
  <aside class="quest panel" id="quest"></aside>
  <div class="game-hud panel hidden" id="game-hud"></div>
  <div class="controls panel"><span><kbd>W A S D</kbd> Move</span><span><kbd>E</kbd> Interact</span><span><kbd>G</kbd> Dispatch</span><span><kbd>M</kbd> Map</span></div>
  <div class="mini-map panel" id="minimap"><canvas id="map-canvas" width="180" height="142"></canvas><small>TEJA TOWN · <span id="clock">09:00</span></small></div>
  <div id="prompt" class="prompt hidden"></div>
  <div class="touch"><button class="up" data-key="ArrowUp" aria-label="Move up">↑</button><button class="left" data-key="ArrowLeft" aria-label="Move left">←</button><button class="down" data-key="ArrowDown" aria-label="Move down">↓</button><button class="right" data-key="ArrowRight" aria-label="Move right">→</button></div>
  <div class="touch-actions"><button data-key="KeyE" aria-label="Interact">E</button><button data-key="Space" aria-label="Action">●</button></div>
</div>
<div class="toast hidden" id="toast" role="status"></div>
<div class="modal-shade hidden" id="modal-shade"><section class="modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"></section></div>
<div class="loading hidden" id="loading"><div><div class="spinner"></div><div class="brand">A LITTLE ADVENTURE AWAITS</div><p id="load-message">Preparing your town…</p></div></div>`;

$('#home').innerHTML = `<div class="title-screen">
  <div class="game-logo">TEJA<span>MINI WORLD</span></div>
  <div class="select-world">CHOOSE YOUR WORLD</div>
  <div class="world-select">
    <button class="portal-button" data-world="2d">
      <div class="portal-art"><img id="pixel-preview" src="/new-assets/previews/pixel.png" alt="Pixel city"/><img class="hero-sprite" src="/new-assets/characters/man.png" alt="Pixel character"/></div>
      <h2>2D PIXEL WORLD</h2><span class="start-label">▶ START 2D</span>
    </button>
    <button class="portal-button" data-world="3d">
      <div class="portal-art"><img src="/new-assets/previews/city.png" alt="Low-poly city"/></div>
      <h2>3D LOW-POLY WORLD</h2><span class="start-label">▶ START 3D</span>
    </button>
  </div>
  <div class="game-menu">
    <button data-do="character">CHARACTER</button>
    <button data-do="settings">AUDIO & SKY</button>
    <button data-do="help">CONTROLS</button>
    <button data-do="credits">ASSET LIBRARY</button>
  </div>
  <div class="game-status" id="home-progress"></div>
</div>`;

$('#hud').insertAdjacentHTML(
  'beforeend',
  `<div class="player-stats"><img id="avatar" src="/new-assets/characters/man.png" alt="Player"/><div><strong id="player-level">TEJA · RANK 1</strong><div class="health-track"><span id="health-fill"></span></div><small id="health-text">100 / 100 HP</small></div></div>
  <div class="quickbar">
    <button data-do="eat" title="Eat food (1)"><img src="/new-assets/items/burger.png" alt="Food"/><span id="food-count">0</span></button>
    <button id="weapon-btn" data-do="inventory" title="Backpack & Pets (2)"><img id="weapon-icon" src="/new-assets/items/blaster-a.png" alt="Blaster"/><span>2</span></button>
    <button id="pet-btn" data-do="dispatch" title="Start Street Dispatch Mission (G)"><img id="pet-icon" src="/new-assets/items/animal-dog.png" alt="Companion & Dispatch"/><span>G</span></button>
    <button data-do="switch" title="Switch 2D / 3D world">⇄<span>WORLD</span></button>
  </div>
  <div id="camera-tools" class="camera-tools panel"><span>Drag to look · Scroll to zoom</span><div><button id="camera-center" title="Recenter camera (R)">R · BEHIND ME</button><button id="camera-follow" title="Toggle auto-follow (F)">F · FOLLOW ON</button></div><small>Q / C orbit · V near / wide</small></div>`,
);

function syncPet() {
  if (!save.pet) {
    town.pet = null;
    return;
  }
  const meta = petStock.find((p) => p.id === save.pet);
  if (!meta) {
    town.pet = null;
    return;
  }
  if (!town.pet || town.pet.id !== meta.id) {
    town.pet = {
      id: meta.id,
      name: meta.name,
      model: meta.model,
      height: meta.height,
      x: town.player.x - 45,
      y: town.player.y + 20,
      angle: town.player.angle,
      hop: 0,
    };
  }
}

function addPopup(text, x = town.player.x, y = town.player.y - 45, color = '#ffe066') {
  town.popups = town.popups || [];
  town.popups.push({ text, x, y, color, life: 1.4 });
}

function recenterCamera() {
  if (mode !== '3d' || game || modalOpen) return;
  const p = interior?.player || town.car || town.player;
  world3.cameraRig.recenter(p.angle);
  walkSteering.reset();
  toast('Camera centered behind you.');
}

function toggleCameraFollow() {
  if (mode !== '3d' || game || modalOpen) return;
  world3.cameraRig.autoFollow = !world3.cameraRig.autoFollow;
  $('#camera-follow').textContent = world3.cameraRig.autoFollow ? 'F · FOLLOW ON' : 'F · FREE ORBIT';
  toast(world3.cameraRig.autoFollow ? 'Camera follows your walking direction' : 'Free orbit. Drag to choose any angle.');
}

$('#camera-center').onclick = recenterCamera;
$('#camera-follow').onclick = toggleCameraFollow;

function walkDirection(inp) {
  if (mode !== '3d') {
    const length = Math.hypot(inp.x, inp.y) || 1;
    return { x: inp.x / length, y: inp.y / length };
  }
  return walkSteering.direction(inp.x, inp.y, world3.cameraRig.yaw, world3.cameraRig.revision);
}

const pixel = new PixelRenderer($('#scene'));
const assets = pixel.load().then(() => {
  $('#pixel-preview').src = pixel.background.toDataURL();
});

function persist() {
  if (mode) {
    const owned = town.cars.find((c) => c.id === 'owned');
    if (owned) {
      save.carPositions = save.carPositions || {};
      save.carPositions[mode] = { x: owned.x, y: owned.y, angle: owned.angle };
    }
  }
  if (mode && !game && !interior) save.positions[mode] = { x: town.player.x, y: town.player.y };
  try {
    localStorage.setItem('teja-world-v2', JSON.stringify(save));
  } catch {
    toast('Your browser could not save progress. Keep this tab open.');
  }
}

function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.remove('hidden');
  toastTimer = 4;
}

function closeModal() {
  walkSteering.reset();
  modalOpen = false;
  paused = false;
  $('#modal-shade').classList.add('hidden');
  keys.clear();
  press.clear();
  pointerDown = false;
  (mode === '3d' ? world3?.renderer.domElement : $('#scene'))?.focus({ preventScroll: true });
}

function modal(title, content, actions = []) {
  cameraInput?.cancel();
  keys.clear();
  press.clear();
  pointerDown = false;
  modalOpen = true;
  $('#modal-shade').classList.remove('hidden');
  $('#modal').classList.remove('atlas-modal');
  $('#modal').innerHTML = `<div class="modal-head"><div class="eyebrow">TEJA MINI WORLD · ${mode ? mode.toUpperCase() : 'WELCOME'}</div><button class="close" aria-label="Close dialog">×</button></div><h2 id="modal-title">${title}</h2>${content}<div class="actions">${actions.map((a, i) => `<button class="${i ? 'secondary' : 'primary'}" data-action="${i}">${a.label}</button>`).join('')}</div>`;
  $('#modal .close').onclick = () => {
    if (game?.ended) returnTown();
    else closeModal();
  };
  actions.forEach((a, i) => {
    $(`[data-action="${i}"]`).onclick = () => {
      sound.play('click');
      a.fn();
    };
  });
  $('#modal .close').focus();
}

function updateWallet() {
  updateStats();
  const r = cityRank(save);
  $('#coins').textContent = save.coins;
  $('#home-progress').textContent = `RANK ${r.rank} ${r.title} · ${save.completed.length}/20 challenges · ${save.coins} coins`;
}

function questUI() {
  const qEl = $('#quest');
  const r = cityRank(save);
  qEl.classList.toggle('tracked', !!town.target || !!mission);
  const completed = save.completed.filter((k) => k.startsWith(mode)).length;
  if (mission) {
    const timeRem = mission.timer ? ` · ${Math.ceil(mission.timer)}s left` : '';
    qEl.innerHTML = `<div class="eyebrow">${mission.kind === 'dispatch' ? '🚨 STREET DISPATCH' : '📦 NEIGHBORHOOD QUEST'}</div><h3>${mission.title}</h3><p>${mission.desc}${timeRem}</p><p>Reward · <strong>${mission.reward} coins</strong>${save.pet ? ' (+20% pet bonus)' : ''}</p>`;
  } else {
    qEl.innerHTML = `<div class="eyebrow">RANK ${r.rank} · ${r.title}</div><h3>${town.target ? 'Next stop: ' + town.target.name : 'Explore & Upgrade Teja'}</h3><p>${town.target ? 'Follow the gold GPS route and press E at the entrance.' : 'Talk to NPCs (!), press G for Street Dispatch, or visit Teja Residence.'}</p><div class="progress"><span style="width:${(completed / venues.length) * 100}%"></span></div><p>${completed}/${venues.length} venues · ${save.missionsDone || 0} street jobs</p>`;
  }
}

function startStreetDispatch() {
  if (!mode || game || interior) {
    toast('Step outside onto the city streets to launch a dispatch mission.');
    return;
  }
  const pool = [...venues, ...buildings.filter((b) => b.id === 'market' || b.id === 'exhibition')];
  const candidates = pool.filter((b) => distance(town.player, door(b)) > 1600);
  const target = (candidates.length ? candidates : pool)[Math.floor(Math.random() * (candidates.length || pool.length))];
  const d = door(target);
  const vehicleKind = town.car?.dispatch || (town.car?.siren ? 'emergency' : 'courier');
  const titles = {
    medic: 'Emergency Medical Rush',
    fire: 'Fire Alarm Response',
    patrol: 'District Safety Patrol',
    vip: 'VIP Express Run',
    courier: 'Urgent District Dispatch',
  };
  const baseReward = town.car?.siren ? 55 : 40;
  mission = {
    kind: 'dispatch',
    title: titles[vehicleKind] || 'Urgent District Dispatch',
    desc: `Reach ${target.name} in ${districtAt(target)} before time runs out!`,
    target,
    point: { x: d.x, y: d.y + 18, label: target.name.toUpperCase() },
    timer: 75,
    reward: baseReward,
  };
  town.dispatchTarget = mission.point;
  town.target = target;
  sound.play('bell', 0.45);
  questUI();
  toast(`${mission.title}: Head to ${target.name}! Follow the GPS beacon.`);
}

function cycleWeather() {
  const states = [
    { night: false, weather: 'clear', label: '☀ Day' },
    { night: false, weather: 'sunset', label: '🌇 Sunset' },
    { night: true, weather: 'clear', label: '🌙 Night' },
    { night: false, weather: 'rain', label: '🌧 Rain' },
  ];
  const curIdx = states.findIndex(
    (s) => !!s.night === !!save.settings.night && s.weather === (save.settings.weather || 'clear'),
  );
  const next = states[(curIdx + 1) % states.length];
  save.settings.night = next.night;
  save.settings.weather = next.weather;
  const btn = $('#weather-btn');
  if (btn) btn.textContent = next.label;
  persist();
  toast(`Atmosphere set to ${next.label.slice(2)}`);
}

async function enterWorld(next) {
  if (mode) persist();
  sound.start();
  $('#loading').classList.remove('hidden');
  $('#load-message').textContent =
    next === '3d' ? 'Unpacking buildings, cars, pets, wildlife and the railway…' : 'Painting the neighborhood…';
  try {
    await assets;
    if (next === '3d' && !world3) {
      const { WorldRenderer } = await import('./render3d.js');
      world3 = new WorldRenderer($('#scene3d'));
      await world3.load();
      cameraInput = bindCameraInput(
        world3.renderer.domElement,
        world3.cameraRig,
        () => mode === '3d' && !modalOpen && !game && !paused,
      );
    }
    mode = next;
    document.body.dataset.world = mode;
    walkSteering.reset();
    game = null;
    interior = null;
    mission = null;
    town = newTown();
    parkOwnedCar();
    syncPet();
    const pos = save.mapVersion === 4 ? save.positions[mode] : null;
    save.mapVersion = 4;
    if (pos && !blocked(pos.x, pos.y)) Object.assign(town.player, pos);
    $('#home').classList.add('hidden');
    $('#hud').classList.remove('hidden');
    $('#scene').classList.toggle('hidden', mode !== '2d');
    $('#scene3d').classList.toggle('hidden', mode !== '3d');
    $('#quest').classList.remove('hidden');
    $('#minimap').classList.remove('hidden');
    $('#game-hud').classList.add('hidden');
    $('#location').textContent = `${mode.toUpperCase()} WORLD · CLOVER AVENUE`;
    closeModal();
    updateWallet();
    questUI();
    toast(
      mode === '3d'
        ? 'WASD to walk · Drag to look · G for Street Dispatch · E interacts'
        : 'WASD to walk · G for Street Dispatch · E interacts · M opens map',
    );
  } catch (err) {
    console.error(err);
    modal(
      'The world could not open',
      `<p>${next === '3d' ? 'Your browser may not support WebGL. You can still explore the 2D world.' : 'Please refresh and try again.'}</p>`,
      [{ label: 'Try 2D World', fn: () => enterWorld('2d') }],
    );
  } finally {
    $('#loading').classList.add('hidden');
  }
}

function goHome() {
  persist();
  cameraInput?.cancel();
  delete document.body.dataset.world;
  mode = null;
  game = null;
  interior = null;
  activeVenue = null;
  closeModal();
  $('#home').classList.remove('hidden');
  $('#hud').classList.add('hidden');
  $('#scene').classList.add('hidden');
  $('#scene3d').classList.add('hidden');
  updateWallet();
}

function updateStats() {
  const r = cityRank(save);
  $('#player-level').textContent = `RANK ${r.rank} · ${r.title}`;
  $('#health-fill').style.width = save.health + '%';
  $('#health-text').textContent = save.health + ' / 100 HP';
  $('#food-count').textContent = save.food;
  $('#avatar').src = '/new-assets/characters/' + save.character + '.png';
  $('#weapon-icon').src = '/new-assets/items/' + (save.weapon || 'blaster-a') + '.png';
  $('#weapon-btn')?.classList.toggle('equipped', !!save.weapon);
  $('#pet-icon').src = '/new-assets/items/' + (save.pet || 'animal-dog') + '.png';
  $('#pet-btn')?.classList.toggle('equipped', !!save.pet || !!mission);
  const wBtn = $('#weather-btn');
  if (wBtn) {
    wBtn.textContent = save.settings.night
      ? '🌙 Night'
      : save.settings.weather === 'sunset'
        ? '🌇 Sunset'
        : save.settings.weather === 'rain'
          ? '🌧 Rain'
          : '☀ Day';
  }
}

function eat() {
  if (!save.food) {
    toast('Visit Little Day Café or Harvest Market to buy food.');
    return;
  }
  const canHealMini = game && !game.ended && game.health < 3;
  if (save.health >= 100 && !canHealMini) {
    toast('You are already at full health.');
    return;
  }
  save.food--;
  if (canHealMini) game.health = Math.min(3, game.health + 1);
  save.health = Math.min(100, save.health + 40);
  sound.play('coin');
  updateStats();
  persist();
  toast('Meal eaten. +40 health.');
}

function characterMenu() {
  modal(
    'CHOOSE YOUR CHARACTER',
    `<p>Select one of your supplied character assets.</p><div class="shop-items"><div class="shop-item"><img style="image-rendering:pixelated" src="/new-assets/characters/man.png" alt="Character A"/><strong>EXPLORER</strong></div><div class="shop-item"><img style="image-rendering:pixelated" src="/new-assets/characters/woman.png" alt="Character B"/><strong>ADVENTURER</strong></div></div>`,
    [
      {
        label: 'Explorer',
        fn: () => {
          save.character = 'man';
          updateStats();
          persist();
          closeModal();
        },
      },
      {
        label: 'Adventurer',
        fn: () => {
          save.character = 'woman';
          updateStats();
          persist();
          closeModal();
        },
      },
    ],
  );
}

function shopResult(result) {
  if (result.ok) {
    sound.play('coin');
    syncPet();
    updateWallet();
    persist();
  }
  toast(result.message);
  return result.ok;
}

function foodShop() {
  modal(
    interior?.venue.name.toUpperCase() || 'FOOD STORE',
    `<p>Buy a meal for your backpack. Press 1 to eat it. Wallet: ${save.coins} coins.</p><div class="shop-items">${foodStock.map((i) => `<div class="shop-item"><img src="/new-assets/items/${i.id}.png" alt="${i.name}"/><strong>${i.name}</strong><p>+40 health · ${i.price} coins</p><button class="primary" data-food-id="${i.id}">BUY ${i.price}</button></div>`).join('')}</div>`,
    [...(interior?.venue.id === 'cafe' ? [{ label: 'PLAY CAFÉ SERVICE', fn: () => startGame(venues.find((v) => v.id === 'cafe')) }] : []), { label: 'BACK TO SHOP', fn: closeModal }],
  );
  document.querySelectorAll('[data-food-id]').forEach((b) => {
    b.onclick = () => {
      if (shopResult(buyFood(save, b.dataset.foodId))) foodShop();
    };
  });
}

function gunShop() {
  modal(
    'BLASTER SUPPLY',
    `<p>Wallet: ${save.coins} coins. Owned weapons can be equipped free.</p><div class="shop-items">${weaponStock.map((i) => `<div class="shop-item"><img src="/new-assets/items/${i.id}.png" alt="${i.name}"/><strong>${i.name}</strong><p>${save.ownedWeapons.includes(i.id) ? 'OWNED' : i.price + ' coins'}</p><button class="primary" data-gun-id="${i.id}">${save.weapon === i.id ? 'EQUIPPED' : save.ownedWeapons.includes(i.id) ? 'EQUIP' : 'BUY & EQUIP'}</button></div>`).join('')}</div>`,
    [{ label: 'ENTER PRACTICE RANGE', fn: () => startGame(venues.find((v) => v.id === 'range')) }, { label: 'BACK TO SHOP', fn: closeModal }],
  );
  document.querySelectorAll('[data-gun-id]').forEach((b) => {
    b.onclick = () => {
      if (shopResult(buyWeapon(save, b.dataset.gunId))) gunShop();
    };
  });
}

function homeShop() {
  const r = cityRank(save);
  modal(
    'TEJA RESIDENCE · HOME & PETS',
    `<p><strong>City Rank ${r.rank}: ${r.title}</strong> (${r.points} pts · ${save.completed.length} trophies · ${save.missionsDone || 0} street jobs) · Wallet: <strong>${save.coins} coins</strong></p>
    <p>Adopt a companion pet to follow you around the city (+20% street mission tips) or furnish your residence:</p>
    <div class="shop-items">${petStock
      .map((p) => {
        const owned = (save.ownedPets || []).includes(p.id);
        const active = save.pet === p.id;
        return `<div class="shop-item"><img src="/new-assets/items/${p.id}.png" alt="${p.name}"/><strong>${p.name}</strong><p>${owned ? 'ADOPTED' : p.price + ' coins'}</p><button class="primary" data-pet-id="${p.id}">${active ? 'WALKING WITH YOU' : owned ? 'WALK WITH PET' : 'ADOPT · ' + p.price}</button></div>`;
      })
      .join('')}</div>
    <div class="shop-items">${homeStock
      .map((h) => {
        const owned = (save.homeItems || ['bedDouble']).includes(h.id);
        return `<div class="shop-item"><img src="/new-assets/items/${h.id}.png" alt="${h.name}"/><strong>${h.name}</strong><p>${owned ? 'INSTALLED' : h.price + ' coins'}</p><button class="primary" data-home-id="${h.id}">${owned ? 'OWNED' : 'BUY · ' + h.price}</button></div>`;
      })
      .join('')}</div>`,
    [
      {
        label: 'REST & HEAL 100% HP',
        fn: () => {
          save.health = 100;
          sound.play('chime', 0.6);
          updateStats();
          persist();
          closeModal();
          toast('Rested at Teja Residence! Health restored to 100%.');
        },
      },
      { label: 'BACK TO RESIDENCE', fn: closeModal },
    ],
  );
  document.querySelectorAll('[data-pet-id]').forEach((b) => {
    b.onclick = () => {
      shopResult(buyPet(save, b.dataset.petId));
      homeShop();
    };
  });
  document.querySelectorAll('[data-home-id]').forEach((b) => {
    b.onclick = () => {
      if (shopResult(buyHomeItem(save, b.dataset.homeId))) homeShop();
    };
  });
}

function inventory() {
  const gun = weaponStock.find((w) => w.id === save.weapon);
  const owned = weaponStock.filter((w) => save.ownedWeapons.includes(w.id));
  const pet = petStock.find((p) => p.id === save.pet);
  const ownedPets = petStock.filter((p) => (save.ownedPets || []).includes(p.id));
  const r = cityRank(save);
  modal(
    'YOUR BACKPACK & COMPANIONS',
    `<p><strong>Rank ${r.rank} (${r.title})</strong> · Meals: <strong>${save.food}</strong> · Blaster: <strong>${gun ? gun.name : 'None'}</strong> · Companion: <strong>${pet ? pet.name : 'None'}</strong></p>
    ${owned.length ? `<div class="shop-items">${owned.map((w) => `<div class="shop-item"><img src="/new-assets/items/${w.id}.png" alt="${w.name}"/><strong>${w.name}</strong><button class="primary" data-equip-id="${w.id}">${save.weapon === w.id ? 'EQUIPPED' : 'EQUIP'}</button></div>`).join('')}</div>` : '<p>Visit Blaster Supply to buy blasters, or Teja Residence in Old Town to adopt a companion pet.</p>'}
    ${ownedPets.length ? `<div class="shop-items">${ownedPets.map((p) => `<div class="shop-item"><img src="/new-assets/items/${p.id}.png" alt="${p.name}"/><strong>${p.name}</strong><button class="primary" data-walk-pet="${p.id}">${save.pet === p.id ? 'FOLLOWING' : 'CALL PET'}</button></div>`).join('')}</div>` : ''}`,
    [
      { label: 'Eat a meal (+40 HP)', fn: () => { eat(); closeModal(); } },
      { label: 'Start Street Dispatch (G)', fn: () => { closeModal(); startStreetDispatch(); } },
      { label: 'Back', fn: closeModal },
    ],
  );
  document.querySelectorAll('[data-equip-id]').forEach((b) => {
    b.onclick = () => {
      save.weapon = b.dataset.equipId;
      sound.play('click');
      updateStats();
      persist();
      inventory();
    };
  });
  document.querySelectorAll('[data-walk-pet]').forEach((b) => {
    b.onclick = () => {
      save.pet = b.dataset.walkPet;
      syncPet();
      sound.play('coin');
      updateStats();
      persist();
      inventory();
    };
  });
}

function settings() {
  modal(
    'AUDIO & ATMOSPHERE',
    `<p>Adjust the town’s sounds and sky atmosphere. Your preferences are saved automatically.</p>
    <label class="volume-row">Master volume <input aria-label="Master volume" type="range" data-setting="master" min="0" max="1" step=".05" value="${save.settings.master}"></label>
    <label class="volume-row">Game & interaction sounds <input aria-label="Effect volume" type="range" data-setting="effects" min="0" max="1" step=".05" value="${save.settings.effects}"></label>
    <label class="volume-row">Town ambience & engines <input aria-label="Ambient volume" type="range" data-setting="ambience" min="0" max="1" step=".05" value="${save.settings.ambience}"></label>
    <label class="volume-row">Mute all sounds <input aria-label="Mute sounds" type="checkbox" data-setting="muted" ${save.settings.muted ? 'checked' : ''}></label>
    <label class="volume-row">Evening night lights <input aria-label="Evening atmosphere" type="checkbox" data-setting="night" ${save.settings.night ? 'checked' : ''}></label>`,
    [
      { label: 'Cycle Sky / Weather', fn: () => { cycleWeather(); settings(); } },
      { label: 'Back to exploring', fn: closeModal },
    ],
  );
  document.querySelectorAll('[data-setting]').forEach((el) => {
    el.oninput = () => {
      save.settings[el.dataset.setting] = el.type === 'checkbox' ? el.checked : Number(el.value);
      sound.start();
      sound.apply();
      updateStats();
      persist();
    };
  });
}

function showMap() {
  if (!mode) return;
  if (game || interior) {
    toast('Step outside to use the city map.');
    return;
  }
  modal(
    'TEJA CITY · DISTRICT MAP',
    `<div class="city-map-layout">
      <div>
        <canvas id="city-atlas" width="900" height="700" aria-label="City district map"></canvas>
        <div class="map-zoom"><button id="zoom-out">−</button><span>Scroll to zoom · Drag to pan</span><button id="zoom-in">+</button></div>
      </div>
      <div class="destination-list">${buildings.map((b, i) => `<button class="map-entry" data-destination="${b.id}"><strong>${i + 1}. ${b.name}</strong><span>${b.tag} · ${Math.round(distance(town.player, door(b)) / 24)} m</span></button>`).join('')}</div>
    </div>`,
    [
      { label: 'BACK TO CITY', fn: closeModal },
      { label: 'START DISPATCH (G)', fn: () => { closeModal(); startStreetDispatch(); } },
      ...(town.target || town.dispatchTarget
        ? [
            {
              label: 'CLEAR GPS',
              fn: () => {
                town.target = null;
                town.dispatchTarget = null;
                mission = null;
                questUI();
                closeModal();
              },
            },
          ]
        : []),
    ],
  );
  $('#modal').classList.add('atlas-modal');
  const canvas = $('#city-atlas');
  let zoom = 1;
  const center = { x: W / 2, y: H / 2 };
  let transform;
  let drag = null;

  const draw = () => {
    center.x = clamp(center.x, 0, W);
    center.y = clamp(center.y, 0, H);
    transform = paintMap(canvas, town, { full: true, zoom, center });
  };
  const setZoom = (value, clientX = null, clientY = null) => {
    const nextZoom = clamp(value, 1, 4);
    if (clientX !== null && transform) {
      const rect = canvas.getBoundingClientRect();
      const cx = (clientX - rect.left) * (canvas.width / rect.width);
      const cy = (clientY - rect.top) * (canvas.height / rect.height);
      const wx = (cx - transform.ox) / transform.scale;
      const wy = (cy - transform.oy) / transform.scale;
      zoom = nextZoom;
      const nextScale = Math.min(canvas.width / W, canvas.height / H) * zoom;
      center.x = clamp(wx - (cx - canvas.width / 2) / nextScale, 0, W);
      center.y = clamp(wy - (cy - canvas.height / 2) / nextScale, 0, H);
    } else {
      zoom = nextZoom;
    }
    draw();
  };

  draw();
  $('#zoom-in').onclick = () => setZoom(zoom * 1.4);
  $('#zoom-out').onclick = () => setZoom(zoom / 1.4);
  canvas.onwheel = (e) => {
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY);
  };
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const rect = canvas.getBoundingClientRect();
    center.x -= ((e.clientX - drag.x) * canvas.width) / rect.width / transform.scale;
    center.y -= ((e.clientY - drag.y) * canvas.height) / rect.height / transform.scale;
    drag.x = e.clientX;
    drag.y = e.clientY;
    draw();
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 5) {
      const rect = canvas.getBoundingClientRect();
      const x = (((e.clientX - rect.left) * canvas.width) / rect.width - transform.ox) / transform.scale;
      const y = (((e.clientY - rect.top) * canvas.height) / rect.height - transform.oy) / transform.scale;
      const b = buildings.reduce((a, b2) => (distance(door(b2), { x, y }) < distance(door(a), { x, y }) ? b2 : a));
      if (distance(door(b), { x, y }) < 600 / zoom) select(b);
    }
    drag = null;
  };
  function select(b) {
    town.target = b;
    closeModal();
    questUI();
    toast(b.name + ' marked. Follow the gold GPS route.');
  }
  document.querySelectorAll('[data-destination]').forEach((btn) => {
    btn.onclick = () => select(buildings.find((b) => b.id === btn.dataset.destination));
  });
}

function pause() {
  if (!mode) return;
  paused = true;
  modal('Take a little breather', `<p>Your adventure is paused. Progress, pets, vehicles and coins stay with you when you switch worlds.</p>`, [
    { label: 'Continue', fn: closeModal },
    ...(game ? [{ label: 'Leave game', fn: returnTown }] : []),
    { label: 'Choose another world', fn: goHome },
  ]);
  persist();
}

async function enterVenue(v) {
  persist();
  walkSteering.reset();
  if (mode === '3d' && world3) await world3.ensureAll();
  activeVenue = v;
  interior = createInterior(v);
  sound.play('door');
  closeModal();
  $('#quest').classList.add('hidden');
  $('#minimap').classList.add('hidden');
  $('#location').textContent = v.name.toUpperCase() + ' · INTERIOR';
  toast('Walk to any display or the glowing counter and press E.');
}

function exitInterior() {
  interior = null;
  returnTown();
  sound.play('door');
  toast('Back on the street. Press M for map or G for Street Dispatch.');
}

function purchaseCar(id = 'sports') {
  const result = buyVehicle(save, id);
  if (result.ok || result.owned) {
    parkOwnedCar(true);
    if (result.owned) {
      sound.play('click');
      toast('Vehicle summoned outside Teja Auto Gallery!');
      persist();
      return true;
    }
  }
  shopResult(result);
  return result.ok;
}

function dealerShop() {
  const ownedList = save.ownedVehicles || (save.ownedCar ? ['sports'] : []);
  modal(
    'TEJA AUTO GALLERY · SHOWROOM',
    `<p>Purchase or summon any vehicle in your garage. Emergency units feature working sirens & dispatch bonuses! Wallet: <strong>${save.coins} coins</strong>.</p>
    <div class="shop-items">${vehicleStock
      .map((v) => {
        const isOwned = ownedList.includes(v.id) || (v.id === 'sports' && save.ownedCar);
        const isActive = (save.activeVehicle || 'sports') === v.id && isOwned;
        return `<div class="shop-item"><img src="/new-assets/items/${v.id === 'sports' ? 'sedan-sports' : v.id}.png" alt="${v.name}"/><strong>${v.name}</strong><p>${isOwned ? 'IN GARAGE' : v.price + ' coins'}</p><button class="primary" data-car-id="${v.id}">${isActive ? 'PARKED OUTSIDE' : isOwned ? 'SUMMON OUTSIDE' : 'BUY · ' + v.price}</button></div>`;
      })
      .join('')}</div>`,
    [{ label: 'BACK TO SHOWROOM', fn: closeModal }],
  );
  document.querySelectorAll('[data-car-id]').forEach((b) => {
    b.onclick = () => {
      if (purchaseCar(b.dataset.carId)) dealerShop();
    };
  });
}

function parkOwnedCar(resetPos = false) {
  const ownedList = save.ownedVehicles || (save.ownedCar ? ['sports'] : []);
  if (!save.ownedCar && !ownedList.length) return;
  const spec = vehicleStock.find((v) => v.id === (save.activeVehicle || 'sports')) || vehicleStock[0];
  const b = buildings.find((b2) => b2.id === 'dealer');
  const position = !resetPos ? save.carPositions?.[mode] : null;
  const restored =
    position && Number.isFinite(position.x) && Number.isFinite(position.y) && !blocked(position.x, position.y, 56) ? position : {};
  const existing = town.cars.find((c) => c.id === 'owned');
  if (existing) {
    Object.assign(existing, {
      type: spec.sprite,
      model: spec.model,
      siren: !!spec.siren,
      dispatch: spec.dispatch,
      ...(resetPos ? { x: b.x + 140, y: door(b).y + 65, angle: 0 } : {}),
    });
    return;
  }
  town.cars.push({
    id: 'owned',
    x: b.x + 140,
    y: door(b).y + 65,
    angle: 0,
    type: spec.sprite,
    model: spec.model,
    siren: !!spec.siren,
    dispatch: spec.dispatch,
    held: true,
    ...restored,
  });
}

function useInterior() {
  const hit = interiorInteraction(interior);
  if (!hit) return;
  const action = hit.type;
  if (action === 'exit') exitInterior();
  else if (action === 'food') foodShop();
  else if (action === 'guns') gunShop();
  else if (action === 'dealer') dealerShop();
  else if (action === 'home') homeShop();
  else if (action === 'restBed') {
    save.health = 100;
    sound.play('chime', 0.6);
    updateStats();
    persist();
    toast('Rested in your cozy bed! Health restored to 100%.');
  } else if (action === 'foodItem') shopResult(buyFood(save, hit.item));
  else if (action === 'weaponItem') shopResult(buyWeapon(save, hit.item));
  else if (action === 'vehicleItem') purchaseCar(hit.item || 'sports');
  else if (action === 'petItem') shopResult(buyPet(save, hit.item));
  else if (action === 'play' || action === 'game') {
    const v = venues.find((v2) => v2.id === (hit.gameId || interior.venue.id)) || venues[0];
    modal(v.name, `<p>${v.desc}</p><p>${instructions[v.id]}</p>`, [
      { label: 'PLAY ' + v.tag, fn: () => startGame(v) },
      { label: 'KEEP EXPLORING', fn: closeModal },
    ]);
  }
}

async function startGame(v) {
  persist();
  if (mode === '3d' && world3) await world3.ensureAll();
  interior = null;
  game = createGame(v);
  closeModal();
  $('#quest').classList.add('hidden');
  $('#minimap').classList.add('hidden');
  $('#game-hud').classList.remove('hidden');
  $('#prompt').classList.add('hidden');
  $('#location').textContent = `${mode.toUpperCase()} WORLD · ${v.name.toUpperCase()}`;
}

function returnTown() {
  walkSteering.reset();
  game = null;
  activeVenue = null;
  closeModal();
  $('#quest').classList.remove('hidden');
  $('#minimap').classList.remove('hidden');
  $('#game-hud').classList.add('hidden');
  $('#location').textContent = `${mode.toUpperCase()} WORLD · CLOVER AVENUE`;
  questUI();
  persist();
}

function finishGame() {
  const v = game.venue;
  const key = mode + ':' + v.id;
  let reward = 0;
  save.health = Math.max(1, save.health - (3 - game.health) * 15);
  if (game.won) {
    reward = save.pet ? 60 : 50;
    save.coins += reward;
    if (!save.completed.includes(key)) save.completed.push(key);
    const time = Number(game.elapsed.toFixed(1));
    save.best[key] = Math.min(save.best[key] || Infinity, time);
    sound.play('win', 0.55);
    sound.play('jingle', 0.7);
  }
  persist();
  updateWallet();
  const r = cityRank(save);
  modal(
    game.won ? 'A little victory!' : 'Ready for another try?',
    `<div class="eyebrow">${v.name} · ${mode.toUpperCase()} · RANK ${r.rank} ${r.title}</div><p>${game.won ? `Challenge complete! You earned <strong>${reward} coins</strong>${save.pet ? ' (including companion pet bonus)' : ''} in ${Math.round(game.elapsed)} seconds.` : `You reached ${game.score} / ${game.goal}. Try again with a fresh set of hearts.`}</p>${save.best[key] ? `<p>Your best completion: ${save.best[key]} seconds.</p>` : ''}`,
    [
      { label: 'Back to town', fn: returnTown },
      { label: 'Play again', fn: () => startGame(v) },
    ],
  );
}

function completeMission() {
  if (!mission) return;
  const bonus = save.pet ? Math.round(mission.reward * 1.2) : mission.reward;
  save.coins += bonus;
  save.missionsDone = (save.missionsDone || 0) + 1;
  const title = mission.title || 'Delivery';
  mission = null;
  town.dispatchTarget = null;
  town.target = null;
  sound.play('win', 0.5);
  sound.play('coin', 0.7);
  addPopup(`+${bonus} COINS!`, town.player.x, town.player.y - 48, '#70e000');
  updateWallet();
  persist();
  questUI();
  toast(`${title} completed! +${bonus} coins`);
}

function nearby() {
  if (interior) return null;
  if (town.ride > 0) return { kind: 'ride', boarding: town.ride > 40 };
  if (town.car) return { kind: 'exit' };
  const b = buildings.find((b2) => distance(town.player, door(b2)) < 82);
  if (b) return { kind: b.id.startsWith('station') ? 'station' : 'venue', item: b };
  const c = town.cars.find((c2) => distance(town.player, c2) < 92);
  if (c) return { kind: 'car', item: c };
  const n = town.npcs.find((n2) => distance(town.player, n2) < 55);
  if (n) return { kind: 'npc', item: n };
  return null;
}

function interact() {
  const n = nearby();
  if (!n) return;
  if (n.kind === 'ride') {
    if (n.boarding && cancelTrainRide(town)) {
      sound.play('door');
      toast('Stepped off onto the station platform.');
    }
    return;
  }
  if (n.kind === 'exit') {
    const c = town.car;
    let exit = null;
    for (const [dx, dy] of [
      [0, -95],
      [0, 95],
      [-95, 0],
      [95, 0],
    ]) {
      const p = { x: c.x + dx, y: c.y + dy };
      if (!blocked(p.x, p.y) && !occupied(p.x, p.y, 14, town.cars)) {
        exit = p;
        break;
      }
    }
    if (!exit) {
      toast('Move to an open spot to exit.');
      return;
    }
    Object.assign(town.player, exit);
    town.car.velocity = 0;
    town.car = null;
    sound.play('door');
    toast('Vehicle parked. Press G anytime for Street Dispatch.');
    return;
  }
  if (n.kind === 'car') {
    town.car = n.item;
    n.item.held = true;
    n.item.velocity = 0;
    Object.assign(town.player, { x: n.item.x, y: n.item.y });
    sound.play('door');
    toast(
      n.item.siren
        ? 'Emergency unit active! Sirens on · Press G for Emergency Dispatch · Shift boost · E exit'
        : 'W/S accelerate & brake · A/D steer · Shift boost · G Dispatch · E exit',
    );
    return;
  }
  if (n.kind === 'venue') {
    if (mission && mission.target?.id === n.item.id) {
      completeMission();
    }
    enterVenue(n.item);
    return;
  }
  if (n.kind === 'station') {
    const dest = stations.find((s) => s.id !== n.item.id);
    modal(
      n.item.name,
      `<p>Coastline Rail to <strong>${dest.name}</strong>. Free fare · 40-second journey after boarding.</p><p>Departure is eight seconds after boarding (press E before departure to step off). You can ride back from the other station.</p>`,
      [
        {
          label: 'BOARD FOR ' + dest.name.toUpperCase(),
          fn: () => {
            closeModal();
            boardTrain(town, n.item);
            sound.play('bell', 0.45);
            toast('All aboard! Departing in 8 seconds for ' + dest.name + ' (E to cancel).');
          },
        },
        { label: 'STAY IN THE CITY', fn: closeModal },
      ],
    );
    return;
  }
  if (n.kind === 'npc') {
    const npc = n.item;
    const target = venues[(Number(npc.id.slice(3)) + 3) % venues.length];
    const r = cityRank(save);
    const petLine = save.pet ? ` I love your companion pet!` : ` You can adopt a pet companion at Teja Residence in Old Town!`;
    modal(
      `${npc.name} · ${npc.role}`,
      `<p><em>"${npc.bio}"</em></p><p>${mission ? `You’re currently on "${mission.title}" heading to ${mission.target.name}. Follow the gold GPS route!` : `Hey there, ${r.title}!${petLine} Could you run an urgent parcel over to <strong>${target.name}</strong>?`}</p>`,
      mission
        ? [
            { label: 'Start New Street Dispatch', fn: () => { closeModal(); startStreetDispatch(); } },
            { label: 'See you around', fn: closeModal },
          ]
        : [
            {
              label: `Accept Delivery · ${save.pet ? 36 : 30} coins`,
              fn: () => {
                mission = {
                  kind: 'parcel',
                  title: `Parcel for ${npc.name}`,
                  desc: `Deliver ${npc.name}’s parcel to ${target.name} and press E at the door.`,
                  name: npc.name,
                  target,
                  reward: 30,
                };
                town.target = buildings.find((b) => b.id === target.id);
                town.dispatchTarget = null;
                npc.hasQuest = false;
                closeModal();
                questUI();
                toast(`Destination marked: ${target.name}`);
              },
            },
            { label: 'Launch Timed Street Dispatch', fn: () => { closeModal(); startStreetDispatch(); } },
            { label: 'Just saying hello', fn: closeModal },
          ],
    );
  }
}

function promptUI() {
  const el = $('#prompt');
  const n = nearby();
  el.classList.toggle('hidden', !n || !!game || modalOpen);
  if (n) {
    if (n.kind === 'ride') {
      const wait = Math.max(1, Math.ceil(town.ride - 40));
      el.innerHTML = n.boarding
        ? `<kbd>E</kbd> Step off train · Leaving in ${wait}s for ${town.rideDestination?.name}`
        : `Coastline Rail · Arriving at ${town.rideDestination?.name || 'station'} (${Math.ceil(town.ride)}s)`;
      return;
    }
    const names = {
      exit: 'Park & exit · ' + Math.round((Math.abs(town.car?.velocity || 0) / 24) * 3.6) + ' km/h',
      car: n.item?.bike
        ? mode === '2d'
          ? 'Ride this bike'
          : 'Drive this kart'
        : n.item?.siren
          ? 'Drive emergency unit (Sirens & Dispatch)'
          : 'Drive this car',
      npc: `Talk to ${n.item?.name} (${n.item?.role})`,
      venue: 'Enter ' + n.item?.name,
      station: 'Board at ' + n.item?.name,
    };
    el.innerHTML = `<kbd>E</kbd>${names[n.kind]}`;
  }
}

function drawMap() {
  paintMap($('#map-canvas'), town);
  const hourPrefix = save.settings.night ? '21:' : save.settings.weather === 'sunset' ? '18:' : '09:';
  $('#clock').textContent = hourPrefix + String(Math.floor(town.time / 4) % 60).padStart(2, '0');
  $('#location').textContent = mode.toUpperCase() + ' · ' + districtAt(town.player);
}

document.querySelectorAll('[data-world]').forEach((b) => {
  b.onclick = () => enterWorld(b.dataset.world);
});

document.querySelectorAll('[data-do]').forEach((b) => {
  b.onclick = () => {
    sound.start();
    sound.play('click');
    const a = b.dataset.do;
    if (a === 'character') characterMenu();
    if (a === 'eat') eat();
    if (a === 'inventory') inventory();
    if (a === 'dispatch') startStreetDispatch();
    if (a === 'weather') cycleWeather();
    if (a === 'switch') {
      if (game) toast('Leave this game before switching worlds.');
      else enterWorld(mode === '2d' ? '3d' : '2d');
    }
    if (a === 'help') {
      modal(
        'CONTROLS & FEATURES',
        '<p>WASD / arrows: move & steer<br>Shift: sprint / nitro boost vehicle<br>E: interact, enter a vehicle, talk to NPCs, or park<br>G: start a live timed Street Dispatch Mission<br>Space / Click: fire blaster / jump / sword attack<br>1: eat a meal (+40 HP)<br>2: open backpack, blasters & companion pets<br>Drag mouse / touch: look around in 3D<br>Q / C: orbit camera · wheel: zoom<br>R: center camera · F: auto-follow · V: near / wide view<br>M: city district map<br>Escape: exit a game / pause the city</p>',
        [{ label: 'READY', fn: closeModal }],
      );
    }
    if (a === 'map') showMap();
    if (a === 'pause') pause();
    if (a === 'settings') settings();
    if (a === 'credits') assetLibrary();
  };
});

window.addEventListener('keydown', (ev) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code) && !modalOpen) {
    ev.preventDefault();
  }
  if (!keys.has(ev.code)) press.add(ev.code);
  keys.add(ev.code);
  if (ev.repeat) return;
  if (ev.code === 'Escape') {
    if (modalOpen) {
      if (game?.ended) returnTown();
      else closeModal();
    } else if (game) returnTown();
    else if (interior) exitInterior();
    else pause();
  }
  if (ev.code === 'KeyV' && mode === '3d' && !modalOpen && !game) {
    world3.cameraRig.toggleDistance();
    toast(world3.cameraRig.distance < 11 ? 'Close camera' : 'Wide camera');
  }
  if (ev.code === 'KeyR' && mode === '3d' && !modalOpen && !game) recenterCamera();
  if (ev.code === 'KeyF' && mode === '3d' && !modalOpen && !game) toggleCameraFollow();
  if (ev.code === 'KeyM' && !modalOpen) showMap();
  if (ev.code === 'KeyG' && !modalOpen) startStreetDispatch();
  if (ev.code === 'Digit1' && !modalOpen) eat();
  if (ev.code === 'Digit2' && !modalOpen) inventory();
});

window.addEventListener('keyup', (ev) => keys.delete(ev.code));
window.addEventListener('blur', () => {
  keys.clear();
  press.clear();
  pointerDown = false;
  if (mode && !modalOpen) pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keys.clear();
    press.clear();
    pointerDown = false;
    if (mode && !modalOpen) pause();
    persist();
  }
});

// Pointer aiming and firing support for mini-games (especially Blaster Practice Range).
const trackPointer = (ev) => {
  pointerPos = { x: ev.clientX, y: ev.clientY };
  pointerActive = true;
};
$('#scene').addEventListener('pointermove', trackPointer);
$('#scene3d').addEventListener('pointermove', trackPointer);
$('#scene').addEventListener('pointerdown', (ev) => {
  trackPointer(ev);
  if (game && !modalOpen && ev.button === 0) pointerDown = true;
});
$('#scene3d').addEventListener('pointerdown', (ev) => {
  trackPointer(ev);
  if (game && !modalOpen && ev.button === 0) pointerDown = true;
});
window.addEventListener('pointerup', () => {
  pointerDown = false;
});

document.querySelectorAll('[data-key]').forEach((b) => {
  b.onpointerdown = (ev) => {
    ev.preventDefault();
    b.setPointerCapture(ev.pointerId);
    keys.add(b.dataset.key);
    press.add(b.dataset.key);
  };
  b.onpointerup = b.onpointercancel = () => keys.delete(b.dataset.key);
});

$('#modal-shade').addEventListener('keydown', (ev) => {
  if (ev.code !== 'Tab') return;
  const list = [...$('#modal').querySelectorAll('button,input')];
  if (ev.shiftKey && document.activeElement === list[0]) {
    ev.preventDefault();
    list.at(-1).focus();
  } else if (!ev.shiftKey && document.activeElement === list.at(-1)) {
    ev.preventDefault();
    list[0].focus();
  }
});

function rangeAimAngle() {
  if (!pointerActive || game?.id !== 'range') return undefined;
  let pt = null;
  if (mode === '3d' && world3) {
    pt = world3.groundPoint(pointerPos.x, pointerPos.y, 0.8);
  } else if (mode === '2d') {
    const s = Math.min(innerWidth / 1200, innerHeight / 900);
    pt = {
      x: (pointerPos.x - (innerWidth - 1200 * s) / 2) / s,
      y: (pointerPos.y - (innerHeight - 900 * s) / 2) / s,
    };
  }
  if (!pt) return undefined;
  return Math.atan2(pt.y - game.player.y, pt.x - game.player.x);
}

function input() {
  return {
    x: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
    y: (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0),
    action: keys.has('Space') || (!!game && pointerDown),
    interact: press.has('KeyE'),
    weapon: save.weapon,
    aimAngle: rangeAimAngle(),
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.04);
  last = now;
  toastTimer -= dt;
  if (toastTimer <= 0) $('#toast').classList.add('hidden');

  if (mode) {
    const inp = input();
    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight');
    if (mode === '3d' && !modalOpen && !game) {
      const turn = (keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyC') ? 1 : 0);
      if (turn) world3.cameraRig.orbit(-turn * dt * 250, 0);
    }
    moving = !!(inp.x || inp.y);

    if (!modalOpen && !paused) {
      if (game) {
        tickGame(game, dt, inp, sound);
        if (game.ended && !game.resultShown) {
          game.resultShown = true;
          finishGame();
        }
      } else if (interior) {
        interior.time += dt;
        const direction = walkDirection(inp);
        const before = { ...interior.player };
        const speed = sprinting ? 135 : 88;
        moveInterior(interior, direction.x * speed * dt, direction.y * speed * dt);
        moving = Math.hypot(interior.player.x - before.x, interior.player.y - before.y) > 0.001;
        if (moving) interior.player.angle = Math.atan2(direction.y, direction.x);
        if (inp.interact) useInterior();
      } else {
        tickTown(town, dt);
        if (town.train.justArrived && distance(town.player, town.train) < 1800) {
          sound.play('bell', 0.35);
        }

        // Tick active Street Dispatch mission timer & check arrival at beacon zone.
        if (mission?.kind === 'dispatch') {
          const prevSec = Math.ceil(mission.timer);
          mission.timer -= dt;
          if (Math.ceil(mission.timer) !== prevSec) questUI();
          if (town.dispatchTarget && distance(town.player, town.dispatchTarget) < 125) {
            completeMission();
          } else if (mission.timer <= 0) {
            mission = null;
            town.dispatchTarget = null;
            town.target = null;
            sound.play('lose', 0.35);
            questUI();
            toast('Dispatch timer expired! Press G anytime to take a new call.');
          }
        }

        if (town.ride > 0) {
          if (inp.interact) interact();
          const arrived = rideTrain(town, dt);
          if (arrived) {
            sound.play('bell', 0.45);
            sound.play('door');
            toast(arrived.name + '. Thanks for riding with us!');
            persist();
          }
        } else {
          const direction = walkDirection(inp);
          const tx = direction.x;
          const ty = direction.y;
          const n = Math.hypot(tx, ty) || 1;
          const speed = town.car ? (town.car.bike ? 260 : sprinting ? 700 : 460) : sprinting ? 140 : 88;
          if (town.car) {
            if (driveVehicle(town, dt, inp, sprinting)) sound.play('impact', 0.25);
            moving = Math.abs(town.car.velocity || 0) > 5;
          } else {
            const before = { ...town.player };
            moveBody(town.player, (tx / n) * speed * dt, (ty / n) * speed * dt, 14, town.cars);
            moving = Math.hypot(town.player.x - before.x, town.player.y - before.y) > 0.001;
            if (moving) town.player.angle = Math.atan2(ty, tx);

            // Moving traffic hazard gives town HP & food items real gameplay purpose.
            if (town.player.hurtTimer <= 0) {
              const hazard = town.cars.find((c) => !c.held && (c.actualSpeed || 0) > 40 && distance(c, town.player) < 52);
              if (hazard) {
                const kx = Math.sign(town.player.x - hazard.x || 1) * 32;
                const ky = Math.sign(town.player.y - hazard.y || 1) * 32;
                moveBody(town.player, kx, ky, 14, town.cars);
                town.player.hurtTimer = 1.6;
                save.health = Math.max(0, save.health - 12);
                sound.play('impact', 0.45);
                if (save.health <= 0) {
                  save.health = 60;
                  Object.assign(town.player, spawn);
                  sound.play('lose', 0.35);
                  toast('Patched up at Clover Avenue! Buy food or rest at Teja Residence.');
                } else {
                  toast('Watch out for traffic! (-12 HP · Press 1 to eat)');
                }
                updateStats();
              }
            }
          }
          if (inp.interact) interact();

          town.shotCooldown = Math.max(0, (town.shotCooldown || 0) - dt);
          town.shots = town.shots || [];
          const coolMap = { 'blaster-a': 0.24, 'blaster-b': 0.18, 'blaster-c': 0.14 };
          if (inp.action && save.weapon && !town.car && town.shotCooldown === 0) {
            town.shots.push({ x: town.player.x, y: town.player.y, angle: town.player.angle, life: 0.75 });
            town.shotCooldown = coolMap[save.weapon] || 0.22;
            sound.play('laser', 0.3);
          }
          for (const b of town.shots) {
            b.x += Math.cos(b.angle) * 600 * dt;
            b.y += Math.sin(b.angle) * 600 * dt;
            b.life -= dt;
            for (const tgt of town.targets || []) {
              if (tgt.respawn <= 0 && distance(b, tgt) < 36) {
                b.life = 0;
                tgt.hp--;
                sound.play('metal', 0.32);
                if (town.fx) {
                  for (let k = 0; k < 5; k++) {
                    const a = (k / 5) * Math.PI * 2;
                    town.fx.push({ x: tgt.x, y: tgt.y, vx: Math.cos(a) * 65, vy: Math.sin(a) * 65, color: '#72efdd', size: 5, life: 0.3 });
                  }
                }
                if (tgt.hp <= 0) {
                  tgt.respawn = 20;
                  const gain = save.pet ? 6 : 5;
                  save.coins += gain;
                  addPopup(`+${gain} COINS`, tgt.x, tgt.y - 24);
                  updateWallet();
                  persist();
                  sound.play('explosion', 0.28);
                  sound.play('coin', 0.5);
                  toast(`Plaza target blasted! +${gain} coins`);
                }
              }
            }
            if (blocked(b.x, b.y, 3)) b.life = 0;
          }
          town.shots = town.shots.filter((b) => b.life > 0);
        }

        saveTimer += dt;
        if (saveTimer > 5) {
          persist();
          saveTimer = 0;
        }
      }
    }

    sound.tick(dt, {
      moving: !modalOpen && moving,
      driving: game?.id === 'race' || !!town.car,
      ridingTrain: town.ride > 0,
      trainDist: distance(town.player, town.train),
      active: !modalOpen && !paused && (!game || game.id === 'race'),
    });

    $('#camera-tools')?.classList.toggle('hidden', !!game);

    if (game) {
      if (mode === '2d') pixel.mini(game, { character: save.character, weapon: save.weapon });
      else world3.renderMini(game, { dt, weapon: save.weapon });

      const timeStr = game.timeLimit ? ` · ${Math.max(0, Math.ceil(game.timeLimit - game.elapsed))}s left` : ` · ${Math.floor(game.elapsed)}s`;
      $('#game-hud').innerHTML =
        `<h3>${game.venue.name}</h3>` +
        (game.id === 'race' ? `<p>POSITION ${game.position} / 4 · ${Math.round(Math.abs(game.speed) / 2)} KM/H · NITRO ${Math.round(game.nitro)}%</p>` : '') +
        `<p>${game.score} / ${game.goal} · ${game.id === 'race' ? 'Laps' : game.id === 'farm' ? 'Harvests' : 'Progress'} · ${'♥'.repeat(Math.max(0, game.health))}${timeStr}</p>` +
        `<p style="font-size:10px;margin-top:7px">${game.hint || instructions[game.id]}</p>`;
    } else {
      const options = {
        night: save.settings.night,
        weather: save.settings.weather || 'clear',
        moving: !modalOpen && moving,
        character: save.character,
        weapon: save.weapon,
        dt: modalOpen || paused ? 0 : dt,
        running: sprinting,
      };
      if (interior) {
        if (mode === '2d') renderInterior2D(pixel, interior, options);
        else renderInterior3D(world3, interior, options);
        const hit = interiorInteraction(interior);
        const el = $('#prompt');
        el.classList.toggle('hidden', !hit || modalOpen);
        const ownedCars = save.ownedVehicles || (save.ownedCar ? ['sports'] : []);
        const label =
          hit?.type === 'weaponItem' && save.ownedWeapons.includes(hit.item)
            ? 'Equip owned blaster · free'
            : hit?.type === 'vehicleItem' && ownedCars.includes(hit.item)
              ? 'Summon owned vehicle outside'
              : hit?.type === 'petItem' && (save.ownedPets || []).includes(hit.item)
                ? 'Walk with companion pet'
                : hit?.label;
        el.innerHTML = '<kbd>E</kbd> ' + (label || '');
      } else {
        if (mode === '2d') pixel.town(town, options);
        else world3.renderTown(town, options);
        drawMap();
        promptUI();
      }
    }
  } else {
    sound.tick(dt, { active: false, moving: false, driving: false });
  }

  press.clear();
  requestAnimationFrame(frame);
}

updateWallet();
requestAnimationFrame(frame);
window.addEventListener('beforeunload', persist);

async function assetLibrary() {
  const packs = await fetch('/new-assets/asset-catalog.json').then((r) => r.json());
  modal(
    'YOUR ASSET LIBRARY',
    `<p>All ${packs.length} supplied packs are catalogued. The city and games use selected original Kenney assets; alternate formats and unused variants remain in your source folders.</p><p>Art, models, fonts and audio: Kenney · CC0. Pack licenses are preserved in public/new-assets/licenses.</p><div class="asset-list">${packs.map((p) => `<div><strong>${p.name.replace('kenney_', '').replaceAll('-', ' ')}</strong><span>${p.category.replace('_Assets', '')} · ${p.files} files</span></div>`).join('')}</div>`,
    [{ label: 'BACK', fn: closeModal }],
  );
}
