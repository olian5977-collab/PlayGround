// Game balance and content for Farm Frenzy 2 — Sunny Acres.

export const ANIMALS = {
  chicken: {
    key: 'chicken',
    name: 'Chicken',
    plural: 'Chickens',
    price: 95,
    product: 'egg',
    productName: 'Egg',
    yield: 1,
    feed: 1,
    duration: 9,
    unlock: 1,
    blurb: 'A cheerful layer. One egg every 9 seconds.',
    color: '#fff4d9',
  },
  cow: {
    key: 'cow',
    name: 'Cow',
    plural: 'Cows',
    price: 275,
    product: 'milk',
    productName: 'Milk',
    yield: 2,
    feed: 2,
    duration: 15,
    unlock: 2,
    blurb: 'Produces 2 milk every 15 seconds.',
    color: '#fffaf0',
  },
  sheep: {
    key: 'sheep',
    name: 'Sheep',
    plural: 'Sheep',
    price: 230,
    product: 'wool',
    productName: 'Wool',
    yield: 1,
    feed: 2,
    duration: 18,
    unlock: 3,
    blurb: 'Grows one cozy wool every 18 seconds.',
    color: '#fffdf2',
  },
};

export const PRODUCTS = {
  egg: { key: 'egg', name: 'Egg', icon: 'i-egg', base: 42, color: '#f5cb71', blurb: 'Fresh from the coop' },
  milk: { key: 'milk', name: 'Milk', icon: 'i-milk', base: 34, color: '#9bc9dd', blurb: 'Cold, creamy, delicious' },
  wool: { key: 'wool', name: 'Wool', icon: 'i-wool', base: 46, color: '#c6bda6', blurb: 'Soft and springy' },
  cake: { key: 'cake', name: 'Country cake', icon: 'i-cake', base: 180, color: '#eaa39b', blurb: 'The market favorite' },
  cheese: { key: 'cheese', name: 'Farmhouse cheese', icon: 'i-cheese', base: 92, color: '#f0c44e', blurb: 'Aged in the cellar' },
  yarn: { key: 'yarn', name: 'Wool yarn', icon: 'i-yarn', base: 122, color: '#ca85b2', blurb: 'Spun with care' },
};

export const PRODUCT_ORDER = ['egg', 'milk', 'wool', 'cake', 'cheese', 'yarn'];

export const RECIPES = [
  {
    key: 'cake',
    name: 'Country cake',
    output: 'cake',
    inputs: { egg: 2, milk: 1 },
    duration: 8,
    blurb: 'Two eggs, a splash of milk, and a very hot oven.',
  },
  {
    key: 'cheese',
    name: 'Farmhouse cheese',
    output: 'cheese',
    inputs: { milk: 2 },
    duration: 6,
    blurb: 'Press two pails of milk into a golden wheel.',
  },
  {
    key: 'yarn',
    name: 'Wool yarn',
    output: 'yarn',
    inputs: { wool: 2 },
    duration: 7,
    blurb: 'Spin two fleeces into a market-ready skein.',
  },
];

export const UPGRADES = {
  well: {
    key: 'well',
    name: 'Deeper well',
    icon: 'i-water',
    desc: 'Hold 3 more water in the well tank.',
    price: 175,
    max: 2,
    stat: 'waterCap',
    amount: 3,
  },
  silo: {
    key: 'silo',
    name: 'Bigger feed silo',
    icon: 'i-feed',
    desc: 'Store 8 more bags of animal feed.',
    price: 150,
    max: 2,
    stat: 'feedCap',
    amount: 8,
  },
  warehouse: {
    key: 'warehouse',
    name: 'Warehouse shelves',
    icon: 'i-crate',
    desc: 'Add 4 more slots for your goods.',
    price: 210,
    max: 2,
    stat: 'capacity',
    amount: 4,
  },
  dog: {
    key: 'dog',
    name: 'Guard dog',
    icon: 'i-dog',
    desc: 'Biscuit the sheepdog chases bears away for you.',
    price: 480,
    max: 1,
    stat: 'dog',
    amount: 1,
  },
};

export const FEED_PRICE = 36;
export const FEED_BAG = 5;

export const LEVELS = [
  {
    id: 1,
    name: 'First Harvest',
    place: 'Sunny Acres · Morning',
    time: 195,
    startCoins: 110,
    startFeed: 8,
    waterCap: 5,
    feedCap: 14,
    capacity: 8,
    startAnimals: { chicken: 1 },
    maxAnimals: { chicken: 2, cow: 0, sheep: 0 },
    goals: [
      { type: 'ship', item: 'egg', count: 5, label: 'Ship 5 fresh eggs' },
      { type: 'revenue', amount: 250, label: 'Earn 250 coins' },
    ],
    tutorial: true,
    tip: 'Tap the well, water the soil, and keep your chicken fed.',
  },
  {
    id: 2,
    name: 'Dairy Day',
    place: 'Sunny Acres · High Noon',
    time: 250,
    startCoins: 260,
    startFeed: 10,
    waterCap: 6,
    feedCap: 14,
    capacity: 9,
    startAnimals: { chicken: 1, cow: 1 },
    maxAnimals: { chicken: 2, cow: 2, sheep: 0 },
    goals: [
      { type: 'ship', item: 'cheese', count: 3, label: 'Ship 3 farmhouse cheeses' },
      { type: 'revenue', amount: 850, label: 'Earn 850 coins' },
    ],
    tutorial: false,
    tip: 'Two milk make one cheese at the kitchen. Watch for a hungry bear!',
    bearTimes: [70, 145],
  },
  {
    id: 3,
    name: 'Shear Success',
    place: 'Sunny Acres · Golden Hour',
    time: 280,
    startCoins: 310,
    startFeed: 10,
    waterCap: 6,
    feedCap: 16,
    capacity: 10,
    startAnimals: { chicken: 1, cow: 1, sheep: 1 },
    maxAnimals: { chicken: 2, cow: 2, sheep: 2 },
    goals: [
      { type: 'ship', item: 'yarn', count: 4, label: 'Ship 4 skeins of yarn' },
      { type: 'revenue', amount: 1450, label: 'Earn 1,450 coins' },
      { type: 'bears', count: 1, label: 'Shoo away a bear' },
    ],
    tutorial: false,
    tip: 'Wool becomes yarn at the kitchen. The guard dog is a wise investment.',
    bearTimes: [62, 150],
  },
  {
    id: 4,
    name: 'The Grand Gala',
    place: 'Sunny Acres · Festival Day',
    time: 335,
    startCoins: 520,
    startFeed: 12,
    waterCap: 7,
    feedCap: 18,
    capacity: 11,
    startAnimals: { chicken: 1, cow: 1, sheep: 1 },
    maxAnimals: { chicken: 3, cow: 3, sheep: 3 },
    goals: [
      { type: 'ship', item: 'cake', count: 2, label: 'Ship 2 country cakes' },
      { type: 'ship', item: 'cheese', count: 2, label: 'Ship 2 wheels of cheese' },
      { type: 'ship', item: 'yarn', count: 2, label: 'Ship 2 skeins of yarn' },
      { type: 'revenue', amount: 2000, label: 'Earn 2,000 coins' },
    ],
    tutorial: false,
    tip: 'The gala needs a little of everything. Expand your herd and keep the kitchen busy.',
    bearTimes: [55, 125, 205, 275],
  },
];

export const FREE_PLAY = {
  id: 0,
  name: 'Dream Farm',
  place: 'Sunny Acres · No clocks, no worries',
  time: Infinity,
  startCoins: 1200,
  startFeed: 20,
  waterCap: 8,
  feedCap: 24,
  capacity: 14,
  startAnimals: { chicken: 2, cow: 1, sheep: 1 },
  maxAnimals: { chicken: 4, cow: 4, sheep: 4 },
  goals: [],
  tutorial: false,
  freeplay: true,
  tip: 'Take your time. Grow a beautiful farm and try every recipe.',
  bearTimes: [],
};

export const STAR_TIME_RATIO = 0.3;

export function levelById(id) {
  if (id === 0) return FREE_PLAY;
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}

export function nextLevelId(id) {
  const index = LEVELS.findIndex((level) => level.id === id);
  if (index < 0 || index === LEVELS.length - 1) return null;
  return LEVELS[index + 1].id;
}

export function formatTime(seconds) {
  if (seconds === Infinity) return '∞';
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function productInputText(recipe) {
  return Object.entries(recipe.inputs)
    .map(([key, value]) => `${value} ${PRODUCTS[key].name.toLowerCase()}`)
    .join(' + ');
}
