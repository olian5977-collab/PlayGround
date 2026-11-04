/* Harvest Hustle — game data: products, animals, factories, crops, upgrades, levels */

export const PRODUCTS = {
  eggs: {
    name: 'Eggs', short: 'Egg', price: 16, color: '#f6e6b0', tint: '#c9a44a',
    desc: 'Fresh eggs from the henhouse.', group: 'animal',
  },
  milk: {
    name: 'Milk', short: 'Milk', price: 28, color: '#eaf5fb', tint: '#94b8c9',
    desc: 'Creamy milk, ready for the dairy.', group: 'animal',
  },
  wool: {
    name: 'Wool', short: 'Wool', price: 26, color: '#f4efe2', tint: '#b9ab91',
    desc: 'Soft fleece for the loom.', group: 'animal',
  },
  truffles: {
    name: 'Truffles', short: 'Truffle', price: 34, color: '#7a5038', tint: '#3e2718',
    desc: 'Earthy treasures found by pigs.', group: 'animal',
  },
  wheat: {
    name: 'Wheat', short: 'Wheat', price: 6, color: '#e8c06a', tint: '#a97c2c',
    desc: 'Golden grain for the bakery.', group: 'crop',
  },
  bread: {
    name: 'Bread', short: 'Bread', price: 62, color: '#c98a45', tint: '#8c5625',
    desc: 'Warm loaves from the bakery.', group: 'crafted',
  },
  cheese: {
    name: 'Cheese', short: 'Cheese', price: 98, color: '#f2c14e', tint: '#c28a1c',
    desc: 'Aged wheels from the dairy.', group: 'crafted',
  },
  cloth: {
    name: 'Cloth', short: 'Cloth', price: 92, color: '#8bb7d6', tint: '#4f7f9e',
    desc: 'Fine bolts from the loom.', group: 'crafted',
  },
  oil: {
    name: 'Truffle Oil', short: 'Oil', price: 140, color: '#d8a83c', tint: '#8b6312',
    desc: 'Luxury oil from the press.', group: 'crafted',
  },
};

export const PRODUCT_ORDER = ['eggs', 'milk', 'wool', 'truffles', 'wheat', 'bread', 'cheese', 'cloth', 'oil'];

export const ANIMALS = {
  chicken: {
    name: 'Chicken', plural: 'Chickens', cost: 50, product: 'eggs', time: 6,
    feed: 1, scale: 1, unlock: 1,
    desc: 'Lays eggs. Cheap, cheerful, and always peckish.',
  },
  cow: {
    name: 'Cow', plural: 'Cows', cost: 160, product: 'milk', time: 10,
    feed: 1, scale: 1, unlock: 3,
    desc: 'Produces rich milk. A big appetite and a big payoff.',
  },
  sheep: {
    name: 'Sheep', plural: 'Sheep', cost: 115, product: 'wool', time: 11,
    feed: 1, scale: 1, unlock: 4,
    desc: 'Grows fluffy wool for the loom.',
  },
  pig: {
    name: 'Pig', plural: 'Pigs', cost: 95, product: 'truffles', time: 8,
    feed: 1, scale: 1, unlock: 5,
    desc: 'Sniffs out truffles. Keep it well fed.',
  },
};

export const CROPS = {
  grass: {
    name: 'Grass', cost: 0, grow: 8, yield: 4, gives: 'feed',
    tint: '#67a845', dark: '#3d7a2e', unlock: 1, key: '1',
    desc: 'Fast-growing animal feed. Free to sow.',
  },
  wheat: {
    name: 'Wheat', cost: 8, grow: 12, yield: 3, gives: 'wheat',
    tint: '#d1a544', dark: '#9a7424', unlock: 2, key: '2',
    desc: 'Bakery grain. Costs a little seed money.',
  },
};

export const FACTORIES = {
  bakery: {
    name: 'Bakery', product: 'bread', out: 2, time: 8, unlock: 2,
    inputs: { wheat: 2, eggs: 2 }, color: '#d79a55', roof: '#a8583d',
    desc: 'Bakes wheat and eggs into hearty bread.',
  },
  dairy: {
    name: 'Dairy', product: 'cheese', out: 2, time: 9, unlock: 3,
    inputs: { milk: 3 }, color: '#9fc4d8', roof: '#577f93',
    desc: 'Turns fresh milk into aged cheese wheels.',
  },
  loom: {
    name: 'Loom', product: 'cloth', out: 2, time: 10, unlock: 4,
    inputs: { wool: 3 }, color: '#b898c8', roof: '#755287',
    desc: 'Weaves soft wool into fine cloth.',
  },
  press: {
    name: 'Oil Press', product: 'oil', out: 2, time: 11, unlock: 5,
    inputs: { truffles: 3 }, color: '#a8a46a', roof: '#6f6a37',
    desc: 'Presses truffles into luxury truffle oil.',
  },
};

export const FACTORY_ORDER = ['bakery', 'dairy', 'loom', 'press'];

export const UPGRADES = {
  silo: {
    name: 'Feed Silo', icon: 'silo', max: 2, costs: [120, 240],
    desc: 'Store more grass for hungry animals.', effect: '+12 feed capacity',
  },
  warehouse: {
    name: 'Warehouse', icon: 'crate', max: 2, costs: [150, 300],
    desc: 'Expand the barn so you can hold more goods.', effect: '+20 storage',
  },
  truck: {
    name: 'Delivery Truck', icon: 'truck', max: 2, costs: [180, 360],
    desc: 'A bigger truck visits more often.', effect: '+8 truck space, faster visits',
  },
  husbandry: {
    name: 'Animal Care', icon: 'heart', max: 2, costs: [200, 400],
    desc: 'Happy animals produce goods faster.', effect: '-12% production time',
  },
  factory: {
    name: 'Factory Tools', icon: 'gear', max: 2, costs: [220, 440],
    desc: 'Sharper machines process recipes faster.', effect: '-12% processing time',
  },
  irrigation: {
    name: 'Irrigation', icon: 'water', max: 2, costs: [160, 320],
    desc: 'Crops grow faster, watered or not.', effect: '-15% crop growth time',
  },
  pasture: {
    name: 'Pasture Land', icon: 'fence', max: 2, costs: [200, 400],
    desc: 'Room for two more animals.', effect: '+2 animal slots',
  },
  farmhand: {
    name: 'Farmhand', icon: 'hand', max: 1, costs: [350],
    desc: 'Hired help gathers fallen goods automatically.', effect: 'Auto-collect goods',
  },
};

export const UPGRADE_ORDER = ['silo', 'warehouse', 'truck', 'husbandry', 'factory', 'irrigation', 'pasture', 'farmhand'];

export function goalText(goal) {
  const p = PRODUCTS[goal.product];
  switch (goal.type) {
    case 'collect': return `Collect ${goal.count} ${p ? p.name.toLowerCase() : 'goods'}`;
    case 'produce': return `Make ${goal.count} ${p ? p.name.toLowerCase() : 'goods'}`;
    case 'earn': return `Earn $${goal.amount}`;
    case 'sell': return `Sell ${goal.count} goods`;
    default: return 'Objective';
  }
}

export function goalIcon(goal) {
  if (goal.type === 'earn') return 'coin';
  if (goal.type === 'sell') return 'truck';
  return goal.product;
}

const L = (n) => n;

export const LEVELS = [
  {
    n: 1, title: 'First Eggs', subtitle: 'Learn the ropes on your grandpa’s old farm.',
    time: 150, money: 110, feed: 14,
    animals: ['chicken', 'chicken'], factories: [], seeds: ['grass'],
    crops: ['grass', 'grass', '', '', 'grass', '', '', '', ''],
    crows: false,
    goals: [{ type: 'collect', product: 'eggs', count: 12 }, { type: 'earn', amount: 180 }],
    tip: 'Sow free grass, harvest it for feed, then click hungry chickens. Click eggs to gather them. Sell at the truck — or take the market’s 65% quick sale.',
    unlocks: ['Chickens', 'Grass', 'Market truck'],
  },
  {
    n: 2, title: 'Bread Basket', subtitle: 'Wheat, eggs, and a warm oven. The village is hungry.',
    time: 210, money: 170, feed: 12,
    animals: ['chicken', 'chicken'], factories: ['bakery'], seeds: ['grass', 'wheat'],
    crops: ['wheat', 'grass', 'wheat', '', 'grass', '', 'wheat', '', ''],
    crows: false,
    goals: [
      { type: 'produce', product: 'bread', count: 8 },
      { type: 'collect', product: 'eggs', count: 16 },
      { type: 'earn', amount: 600 },
    ],
    tip: 'Wheat seed costs $8 and yields 3 wheat. The bakery automatically uses 2 wheat + 2 eggs to bake 2 bread.',
    unlocks: ['Bakery', 'Wheat', 'Bread'],
  },
  {
    n: 3, title: 'Milk & Cheese', subtitle: 'A dairy is a big investment. So is a cow.',
    time: 220, money: 240, feed: 16,
    animals: ['cow', 'chicken'], factories: ['bakery', 'dairy'], seeds: ['grass', 'wheat'],
    crops: ['grass', 'wheat', 'grass', 'wheat', '', 'grass', '', 'wheat', ''],
    crows: false,
    goals: [
      { type: 'produce', product: 'cheese', count: 6 },
      { type: 'collect', product: 'milk', count: 8 },
      { type: 'earn', amount: 850 },
    ],
    tip: 'One cow may not be enough. Buy a second in the Farm Shop. The dairy uses 3 milk to make 2 cheese.',
    unlocks: ['Cows', 'Dairy', 'Cheese'],
  },
  {
    n: 4, title: 'Woolly Business', subtitle: 'The tailor needs cloth, and the sheep need grass.',
    time: 230, money: 250, feed: 16,
    animals: ['sheep', 'sheep', 'chicken'], factories: ['bakery', 'dairy', 'loom'], seeds: ['grass', 'wheat'],
    crops: ['grass', 'grass', 'wheat', 'wheat', 'grass', '', 'grass', 'wheat', ''],
    crows: false,
    goals: [
      { type: 'produce', product: 'cloth', count: 6 },
      { type: 'collect', product: 'wool', count: 10 },
      { type: 'earn', amount: 1000 },
    ],
    tip: 'The loom weaves 3 wool into 2 cloth. Keep a second sheep fed and the loom will hum along.',
    unlocks: ['Sheep', 'Loom', 'Cloth'],
  },
  {
    n: 5, title: 'Truffle Trouble', subtitle: 'Pigs, a press, and a flock of very bold crows.',
    time: 240, money: 270, feed: 18,
    animals: ['pig', 'chicken', 'cow'], factories: ['bakery', 'dairy', 'loom', 'press'], seeds: ['grass', 'wheat'],
    crops: ['grass', 'wheat', 'grass', 'wheat', 'grass', '', 'grass', 'wheat', ''],
    crows: true,
    goals: [
      { type: 'produce', product: 'oil', count: 6 },
      { type: 'collect', product: 'truffles', count: 10 },
      { type: 'earn', amount: 1300 },
    ],
    tip: 'Crows steal goods left on the ground! Click a swooping crow to scare it away before it lands.',
    unlocks: ['Pigs', 'Oil Press', 'Crow patrol'],
  },
  {
    n: 6, title: 'Farm Banquet', subtitle: 'Bread, cheese, and cloth for the harvest feast.',
    time: 275, money: 360, feed: 20,
    animals: ['chicken', 'chicken', 'cow', 'sheep'], factories: ['bakery', 'dairy', 'loom'], seeds: ['grass', 'wheat'],
    crops: ['wheat', 'grass', 'wheat', 'grass', 'wheat', 'grass', 'grass', 'wheat', ''],
    crows: false,
    goals: [
      { type: 'produce', product: 'bread', count: 6 },
      { type: 'produce', product: 'cheese', count: 6 },
      { type: 'produce', product: 'cloth', count: 4 },
      { type: 'collect', product: 'eggs', count: 20 },
      { type: 'earn', amount: 1800 },
    ],
    tip: 'Factories run automatically. Click a factory to pause or resume it. Balance your goods — don’t let the barn fill up!',
    unlocks: ['Bigger orders'],
  },
  {
    n: 7, title: 'Market Rush', subtitle: 'The county fair wants everything you can grow.',
    time: 250, money: 420, feed: 22,
    animals: ['chicken', 'cow', 'cow', 'sheep', 'pig'], factories: ['bakery', 'dairy', 'loom', 'press'], seeds: ['grass', 'wheat'],
    crops: ['wheat', 'grass', 'wheat', 'grass', 'wheat', 'grass', 'wheat', 'grass', 'wheat'],
    crows: true,
    goals: [
      { type: 'earn', amount: 2800 },
      { type: 'sell', count: 60 },
    ],
    tip: 'Expanded delivery trucks earn more per trip, but quick market sales count toward “Sell goods” too.',
    unlocks: ['Market contracts'],
  },
  {
    n: 8, title: 'Grand Harvest', subtitle: 'One last push to become the valley’s finest farm.',
    time: 310, money: 520, feed: 24,
    animals: ['chicken', 'chicken', 'cow', 'cow', 'sheep', 'pig'], factories: ['bakery', 'dairy', 'loom', 'press'], seeds: ['grass', 'wheat'],
    crops: ['wheat', 'wheat', 'grass', 'wheat', 'grass', 'grass', 'wheat', 'wheat', 'grass'],
    crows: true,
    goals: [
      { type: 'produce', product: 'bread', count: 10 },
      { type: 'produce', product: 'cheese', count: 10 },
      { type: 'produce', product: 'cloth', count: 8 },
      { type: 'produce', product: 'oil', count: 6 },
      { type: 'earn', amount: 4200 },
    ],
    tip: 'The final test. Upgrade smartly, buy extra animals early, and keep every factory supplied.',
    unlocks: ['Farm legend'],
  },
];

export const STAR_TIMES = { two: 0.2, three: 0.4 };

export const TRUCK_BASE = {
  first: 16, interval: 34, stay: 22, capacity: 18, speed: 1,
};

export const SAVE_KEY = 'harvest-hustle-save-v2';

export function levelById(n) {
  return LEVELS.find(l => l.n === n) || null;
}

export { L };
