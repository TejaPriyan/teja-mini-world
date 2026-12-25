// Shared shop, garage, pet adoption, home customization, and city rank rules.
export const foodStock = [
  { id: 'burger', name: 'Burger', price: 20, heal: 40, desc: 'Juicy grilled burger (+40 HP)' },
  { id: 'pizza', name: 'Pizza', price: 30, heal: 40, desc: 'Hot stone-baked slice (+40 HP)' },
  { id: 'apple', name: 'Apple', price: 10, heal: 40, desc: 'Crisp Clover Orchard apple (+40 HP)' },
];

export const weaponStock = [
  { id: 'blaster-a', name: 'SCOUT', price: 75, cooldown: 0.24, desc: 'Balanced foam-bolt sidearm.' },
  { id: 'blaster-b', name: 'PULSE', price: 125, cooldown: 0.18, desc: 'Rapid-cycling twin-core blaster.' },
  { id: 'blaster-c', name: 'STRIKER', price: 175, cooldown: 0.14, desc: 'High-velocity pro range blaster.' },
];

export const vehicleStock = [
  {
    id: 'sports',
    name: 'Apex GT Coupe',
    price: 150,
    model: 'car-kit--sedan-sports',
    sprite: 'sports_red',
    dispatch: 'vip',
    desc: 'Agile street coupe parked outside the showroom.',
  },
  {
    id: 'ambulance',
    name: 'Metro Rescue',
    price: 180,
    model: 'car-kit--ambulance',
    sprite: 'ambulance',
    siren: true,
    dispatch: 'medic',
    desc: 'Emergency medical unit with siren lights & Rescue Dispatch.',
  },
  {
    id: 'firetruck',
    name: 'Blaze Engine 7',
    price: 220,
    model: 'car-kit--firetruck',
    sprite: 'firetruck',
    siren: true,
    dispatch: 'fire',
    desc: 'Heavy fire response engine with siren lights & Fire Dispatch.',
  },
  {
    id: 'race',
    name: 'Sunset Formula',
    price: 260,
    model: 'car-kit--race',
    sprite: 'race',
    dispatch: 'race',
    desc: 'Championship circuit car built for high-speed street runs.',
  },
];

export const petStock = [
  {
    id: 'animal-dog',
    name: 'Biscuit (Dog)',
    price: 80,
    model: 'cube-pets--animal-dog',
    height: 0.72,
    desc: 'Loyal pup that trots beside you and spots bonus coins (+20% street tips).',
  },
  {
    id: 'animal-cat',
    name: 'Mochi (Cat)',
    price: 80,
    model: 'cube-pets--animal-cat',
    height: 0.58,
    desc: 'Curious café cat that purrs along on every adventure (+20% street tips).',
  },
  {
    id: 'animal-fox',
    name: 'Rusty (Fox)',
    price: 110,
    model: 'cube-pets--animal-fox',
    height: 0.65,
    desc: 'Clever Woodlands fox with a bushy tail (+20% street tips).',
  },
  {
    id: 'animal-bunny',
    name: 'Clover (Bunny)',
    price: 70,
    model: 'cube-pets--animal-bunny',
    height: 0.52,
    desc: 'Energetic garden hopper from Clover Farmlands (+20% street tips).',
  },
];

export const homeStock = [
  {
    id: 'bedDouble',
    name: 'Cozy Double Bed',
    price: 75,
    model: 'furniture-kit--bedDouble',
    size: 2.4,
    height: false,
    x: 155,
    y: 170,
    desc: 'Rest at home anytime to restore 100% HP.',
  },
  {
    id: 'loungeDesignSofa',
    name: 'Designer Lounge Sofa',
    price: 85,
    model: 'furniture-kit--loungeDesignSofa',
    size: 2.2,
    height: false,
    x: 555,
    y: 175,
    desc: 'Plush studio sofa for relaxing after missions.',
  },
  {
    id: 'cabinetTelevision',
    name: 'Home Cinema TV',
    price: 110,
    model: 'furniture-kit--cabinetTelevision',
    size: 1.8,
    height: false,
    x: 555,
    y: 300,
    desc: 'Retro widescreen console setup.',
  },
  {
    id: 'bookcaseOpen',
    name: 'Scholar Bookcase',
    price: 65,
    model: 'furniture-kit--bookcaseOpen',
    size: 1.9,
    height: true,
    x: 150,
    y: 310,
    desc: 'Filled with Teja City history & maps.',
  },
  {
    id: 'bear',
    name: 'Giant Plush Bear',
    price: 60,
    model: 'furniture-kit--bear',
    size: 0.85,
    height: true,
    x: 245,
    y: 165,
    desc: 'Cheerful mascot watching over your trophy room.',
  },
  {
    id: 'arcade-machine',
    name: 'Home Arcade Cabinet',
    price: 130,
    model: 'mini-arcade--arcade-machine',
    size: 1.85,
    height: true,
    x: 560,
    y: 425,
    desc: 'Play Orbit Arcade directly from your living room!',
  },
];

export function buyFood(save, id) {
  const item = foodStock.find((i) => i.id === id);
  if (!item) return { ok: false, message: 'That food is unavailable.' };
  if (save.coins < item.price) return { ok: false, message: 'Not enough coins. Complete a game or delivery.' };
  save.coins -= item.price;
  save.food = (save.food || 0) + 1;
  return { ok: true, message: item.name + ' packed. Press 1 to eat and restore 40 health.' };
}

export function buyWeapon(save, id) {
  const item = weaponStock.find((i) => i.id === id);
  if (!item) return { ok: false, message: 'That blaster is unavailable.' };
  save.ownedWeapons = save.ownedWeapons || [];
  if (!save.ownedWeapons.includes(id)) {
    if (save.coins < item.price) return { ok: false, message: 'Not enough coins for this blaster.' };
    save.coins -= item.price;
    save.ownedWeapons.push(id);
  }
  save.weapon = id;
  return { ok: true, message: item.name + ' equipped. Space to fire.' };
}

export function buyVehicle(save, id = 'sports') {
  const item = vehicleStock.find((v) => v.id === id) || vehicleStock[0];
  save.ownedVehicles = save.ownedVehicles || (save.ownedCar ? ['sports'] : []);
  const alreadyOwned = (item.id === 'sports' && save.ownedCar) || save.ownedVehicles.includes(item.id);
  if (alreadyOwned) {
    save.activeVehicle = item.id;
    return { ok: false, owned: true, message: 'You already own this ' + item.name.toLowerCase() + '.' };
  }
  if (save.coins < item.price) {
    return { ok: false, message: `You need ${item.price} coins for ${item.name}.` };
  }
  save.coins -= item.price;
  save.ownedCar = true;
  if (!save.ownedVehicles.includes(item.id)) save.ownedVehicles.push(item.id);
  save.activeVehicle = item.id;
  return { ok: true, message: item.name + ' purchased! Parked outside the showroom.' };
}

export function buyPet(save, id) {
  const pet = petStock.find((p) => p.id === id);
  if (!pet) return { ok: false, message: 'That companion pet is unavailable.' };
  save.ownedPets = save.ownedPets || [];
  if (!save.ownedPets.includes(id)) {
    if (save.coins < pet.price) return { ok: false, message: `You need ${pet.price} coins to adopt ${pet.name}.` };
    save.coins -= pet.price;
    save.ownedPets.push(id);
  }
  save.pet = id;
  return { ok: true, message: pet.name + ' is now following you around Teja City!' };
}

export function buyHomeItem(save, id) {
  const item = homeStock.find((h) => h.id === id);
  if (!item) return { ok: false, message: 'That furniture item is unavailable.' };
  save.homeItems = save.homeItems || ['bedDouble'];
  if (save.homeItems.includes(id)) return { ok: false, message: item.name + ' is already placed in your home.' };
  if (save.coins < item.price) return { ok: false, message: `You need ${item.price} coins for ${item.name}.` };
  save.coins -= item.price;
  save.homeItems.push(id);
  return { ok: true, message: item.name + ' delivered to Teja Residence!' };
}

export function cityRank(save) {
  const games = (save.completed || []).length;
  const cars = (save.ownedVehicles || (save.ownedCar ? ['sports'] : [])).length;
  const pets = (save.ownedPets || []).length;
  const decor = (save.homeItems || ['bedDouble']).length;
  const missions = save.missionsDone || 0;
  const points = games * 2 + cars * 2 + pets * 2 + decor + missions;
  const tiers = [
    { rank: 1, title: 'NEWCOMER', min: 0, next: 6 },
    { rank: 2, title: 'NEIGHBORHOOD HELPER', min: 6, next: 14 },
    { rank: 3, title: 'DISTRICT STAR', min: 14, next: 24 },
    { rank: 4, title: 'FESTIVAL CHAMPION', min: 24, next: 36 },
    { rank: 5, title: 'MAYOR OF TEJA', min: 36, next: 50 },
  ];
  const current = [...tiers].reverse().find((t) => points >= t.min) || tiers[0];
  const pct = Math.min(100, Math.round(((points - current.min) / Math.max(1, current.next - current.min)) * 100));
  return { ...current, points, pct };
}
