/* Happy Farm: Ultimate Farmer — game data catalog */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const U = HF.Utils;

  const PRODUCTS = {
    grass: { name: 'Grass', name_es: 'Hierba', icon: '🌿', color: '#65c24f', price: 4, kind: 'feed', plural: 'Grass', plural_es: 'Hierba', desc: 'Fresh green feed for most animals.', desc_es: 'Heno fresco para la mayoría de los animales.' },
    grain: { name: 'Grain', name_es: 'Grano', icon: '🌾', color: '#e6b34a', price: 8, kind: 'feed', plural: 'Grain', plural_es: 'Grano', desc: 'Hearty feed for pigs and the flour mill.', desc_es: 'Alimento para cerdos y para el molino.' },
    egg: { name: 'Egg', name_es: 'Huevo', icon: '🥚', color: '#f7e4b4', price: 14, kind: 'good', plural: 'Eggs', plural_es: 'Huevos', desc: 'A fresh farm egg.', desc_es: 'Un huevo fresco de la granja.' },
    duck_egg: { name: 'Duck Egg', name_es: 'Huevo de Pato', icon: '🥚', color: '#a9dcff', price: 22, kind: 'good', plural: 'Duck Eggs', plural_es: 'Huevos de Pato', desc: 'A rich, sky-blue duck egg.', desc_es: 'Un sabroso huevo de pato azulado.' },
    fur: { name: 'Soft Fur', name_es: 'Piel Suave', icon: '🧶', color: '#e7cfae', price: 26, kind: 'good', plural: 'Soft Fur', plural_es: 'Pieles Suaves', desc: 'Fluffy fur brushed from happy rabbits.', desc_es: 'Piel esponjosa de conejos felices.' },
    wool: { name: 'Wool', name_es: 'Lana', icon: '☁️', color: '#ece9dc', price: 34, kind: 'good', plural: 'Wool', plural_es: 'Lana', desc: 'Warm fleece sheared from sheep.', desc_es: 'Lana cálida esquilada de las ovejas.' },
    milk: { name: 'Milk', name_es: 'Leche', icon: '🥛', color: '#eef7ff', price: 42, kind: 'good', plural: 'Milk', plural_es: 'Leche', desc: 'Creamy milk from dairy cows.', desc_es: 'Leche cremosa de vaca.' },
    goat_milk: { name: 'Goat Milk', name_es: 'Leche de Cabra', icon: '🍼', color: '#fff0cd', price: 46, kind: 'good', plural: 'Goat Milk', plural_es: 'Leche de Cabra', desc: 'Rich milk from happy goats.', desc_es: 'Leche rica de cabras felices.' },
    truffle: { name: 'Truffle', name_es: 'Trufa', icon: '🍄', color: '#d9a37e', price: 48, kind: 'good', plural: 'Truffles', plural_es: 'Trufas', desc: 'A fancy truffle sniffed out by pigs.', desc_es: 'Una trufa fina encontrada por los cerdos.' },
    flour: { name: 'Flour', name_es: 'Harina', icon: '🥣', color: '#f5e5c3', price: 34, kind: 'good', plural: 'Flour', plural_es: 'Harina', desc: 'Fine flour milled from golden grain.', desc_es: 'Harina fina molida de grano dorado.' },
    bread: { name: 'Bread', name_es: 'Pan', icon: '🍞', color: '#f0b15a', price: 92, kind: 'good', plural: 'Loaves of Bread', plural_es: 'Panes', desc: 'Freshly baked farmhouse bread.', desc_es: 'Pan casero recién horneado.' },
    cheese: { name: 'Cheese', name_es: 'Queso', icon: '🧀', color: '#ffd34d', price: 108, kind: 'good', plural: 'Cheese', plural_es: 'Quesos', desc: 'A golden wheel of aged cheese.', desc_es: 'Una rueda de queso curado.' },
    fabric: { name: 'Fabric', name_es: 'Tela', icon: '🧵', color: '#c6a4ee', price: 88, kind: 'good', plural: 'Fabric', plural_es: 'Telas', desc: 'Soft cloth woven from wool.', desc_es: 'Tela suave tejida con lana.' },
    blanket: { name: 'Cozy Blanket', name_es: 'Manta', icon: '🧣', color: '#79cfc3', price: 180, kind: 'good', plural: 'Cozy Blankets', plural_es: 'Mantas', desc: 'Fabric and fur woven into a cozy blanket.', desc_es: 'Manta acogedora de tela y piel.' },
    gift_box: { name: 'Gift Box', name_es: 'Caja Regalo', icon: '🎁', color: '#ff8fa3', price: 280, kind: 'good', plural: 'Gift Boxes', plural_es: 'Cajas Regalo', desc: 'A premium hamper of bread and cheese.', desc_es: 'Cesta premium con pan y queso.' },
  };

  const ANIMALS = {
    chicken: { key: 'chicken', name: 'Chicken', name_es: 'Gallina', icon: '🐔', price: 60, product: 'egg', feed: 'grass', interval: 9, sell: 32, unlockLevel: 1, speed: 24, upgradeBase: 45, accent: '#fff3d6', plural: 'Chickens', plural_es: 'Gallinas', desc: 'Busy little layers. Turns grass into fresh eggs.', desc_es: 'Ponedoras incansables. Convierten hierba en huevos.' },
    duck: { key: 'duck', name: 'Duck', name_es: 'Pato', icon: '🦆', price: 110, product: 'duck_egg', feed: 'grass', interval: 11, sell: 62, unlockLevel: 2, speed: 26, upgradeBase: 70, accent: '#ffe27a', plural: 'Ducks', plural_es: 'Patos', desc: 'Cheerful quackers that lay premium duck eggs.', desc_es: 'Patos alegres que ponen huevos premium.' },
    rabbit: { key: 'rabbit', name: 'Rabbit', name_es: 'Conejo', icon: '🐰', price: 150, product: 'fur', feed: 'grass', interval: 12, sell: 85, unlockLevel: 11, speed: 32, upgradeBase: 95, accent: '#ead7c4', plural: 'Rabbits', plural_es: 'Conejos', desc: 'Fluffy hoppers that shed soft, valuable fur.', desc_es: 'Conejos esponjosos que sueltan piel suave.' },
    pig: { key: 'pig', name: 'Pig', name_es: 'Cerdo', icon: '🐖', price: 300, product: 'truffle', feed: 'grain', interval: 15, sell: 170, unlockLevel: 12, speed: 23, upgradeBase: 160, accent: '#ffb6c8', plural: 'Pigs', plural_es: 'Cerdos', desc: 'Grain-loving sniffers that dig up fancy truffles.', desc_es: 'Cerdos que comen grano y buscan trufas.' },
    cow: { key: 'cow', name: 'Cow', name_es: 'Vaca', icon: '🐄', price: 340, product: 'milk', feed: 'grass', interval: 16, sell: 195, unlockLevel: 21, speed: 18, upgradeBase: 180, accent: '#f5f1e8', plural: 'Cows', plural_es: 'Vacas', desc: 'Gentle dairy cows that fill buckets with milk.', desc_es: 'Vacas lecheras que llenan cubos de leche.' },
    goat: { key: 'goat', name: 'Goat', name_es: 'Cabra', icon: '🐐', price: 300, product: 'goat_milk', feed: 'grass', interval: 15, sell: 175, unlockLevel: 22, speed: 27, upgradeBase: 165, accent: '#f3e4c5', plural: 'Goats', plural_es: 'Cabras', desc: 'Clever goats with rich, creamy milk.', desc_es: 'Cabras listas con leche cremosa.' },
    sheep: { key: 'sheep', name: 'Sheep', name_es: 'Oveja', icon: '🐑', price: 250, product: 'wool', feed: 'grass', interval: 14, sell: 145, unlockLevel: 31, speed: 20, upgradeBase: 140, accent: '#f7f4ea', plural: 'Sheep', plural_es: 'Ovejas', desc: 'Cloud-soft sheep growing cozy wool coats.', desc_es: 'Ovejas suaves que producen lana.' },
  };
  const ANIMAL_ORDER = ['chicken', 'duck', 'rabbit', 'pig', 'cow', 'goat', 'sheep'];

  const RECIPES = {
    flour: { id: 'flour', building: 'mill', inputs: { grain: 2 }, output: 'flour', qty: 1, time: 8 },
    bread: { id: 'bread', building: 'bakery', inputs: { flour: 2 }, output: 'bread', qty: 1, time: 10 },
    cheese: { id: 'cheese', building: 'cheese', inputs: { milk: 2 }, output: 'cheese', qty: 1, time: 10 },
    fabric: { id: 'fabric', building: 'textile', inputs: { wool: 2 }, output: 'fabric', qty: 1, time: 10 },
    gift_box: { id: 'gift_box', building: 'packaging', inputs: { bread: 1, cheese: 1 }, output: 'gift_box', qty: 1, time: 16 },
    blanket: { id: 'blanket', building: 'packaging', inputs: { fabric: 1, fur: 1 }, output: 'blanket', qty: 1, time: 14 },
  };

  const BUILDINGS = {
    mill: { key: 'mill', name: 'Flour Mill', name_es: 'Molino', icon: '🌬️', badge: '🌾', price: 180, unlockLevel: 8, slot: 0, recipes: ['flour'], baseTime: 8, accent: '#f2dfbd', desc: 'Grinds golden grain into fine flour.', desc_es: 'Muele grano dorado para hacer harina.' },
    bakery: { key: 'bakery', name: 'Bakery', name_es: 'Panadería', icon: '🥐', badge: '🍞', price: 220, unlockLevel: 9, slot: 1, recipes: ['bread'], baseTime: 10, accent: '#ffd3c4', desc: 'Bakes soft flour into delicious bread.', desc_es: 'Hornea harina en delicioso pan.' },
    cheese: { key: 'cheese', name: 'Cheese Factory', name_es: 'Quesería', icon: '🧀', badge: '🧀', price: 260, unlockLevel: 22, slot: 2, recipes: ['cheese'], baseTime: 10, accent: '#ffe58a', desc: 'Turns fresh milk into golden cheese.', desc_es: 'Convierte leche fresca en queso dorado.' },
    textile: { key: 'textile', name: 'Textile Factory', name_es: 'Fábrica Textil', icon: '🧵', badge: '🧵', price: 280, unlockLevel: 31, slot: 3, recipes: ['fabric'], baseTime: 10, accent: '#d6c2f5', desc: 'Weaves warm wool into soft fabric.', desc_es: 'Teje lana en tela suave.' },
    packaging: { key: 'packaging', name: 'Packaging Factory', name_es: 'Empaquetadora', icon: '🎁', badge: '🎁', price: 380, unlockLevel: 41, slot: 4, recipes: ['gift_box', 'blanket'], baseTime: 14, accent: '#b9dcff', desc: 'Combines goods into premium gift boxes and blankets.', desc_es: 'Combina productos en cajas regalo y mantas.' },
  };
  const BUILDING_ORDER = ['mill', 'bakery', 'cheese', 'textile', 'packaging'];

  const UPGRADES = {
    sprinkler: { key: 'sprinkler', name: 'Sprinkler System', name_es: 'Riego Automático', icon: '💧', cat: 'farm', max: 5, baseCost: 140, growth: 1.7, desc: 'Crops grow 12% faster per level.', desc_es: 'Los cultivos crecen un 12% más rápido por nivel.' },
    hay: { key: 'hay', name: 'Happy Hay', name_es: 'Heno Feliz', icon: '🌾', cat: 'farm', max: 5, baseCost: 170, growth: 1.7, desc: 'Animals produce 10% faster per level.', desc_es: 'Los animales producen un 10% más rápido por nivel.' },
    market: { key: 'market', name: 'Market Deals', name_es: 'Buenos Tratos', icon: '📈', cat: 'farm', max: 5, baseCost: 200, growth: 1.7, desc: 'All sales earn +6% coins per level.', desc_es: 'Todas las ventas ganan +6% monedas por nivel.' },
    truckCap: { key: 'truckCap', name: 'Cargo Bed', name_es: 'Remolque Grande', icon: '📦', cat: 'truck', max: 4, baseCost: 180, growth: 1.6, desc: '+3 truck cargo capacity per level.', desc_es: '+3 de capacidad de carga por nivel.' },
    truckSpeed: { key: 'truckSpeed', name: 'Turbo Engine', name_es: 'Motor Turbo', icon: '⚡', cat: 'truck', max: 4, baseCost: 160, growth: 1.6, desc: 'Deliveries are 12% faster per level.', desc_es: 'Las entregas son un 12% más rápidas por nivel.' },
    truckLoad: { key: 'truckLoad', name: 'Loading Conveyor', name_es: 'Cinta de Carga', icon: '🛠️', cat: 'truck', max: 4, baseCost: 140, growth: 1.6, desc: 'Auto-load moves goods 20% faster per level.', desc_es: 'La autocarga mueve productos un 20% más rápido por nivel.' },
    storage: { key: 'storage', name: 'Bigger Barn', name_es: 'Granero Más Grande', icon: '🏠', cat: 'storage', max: 5, baseCost: 120, growth: 1.65, desc: '+6 storage capacity per level.', desc_es: '+6 de capacidad de almacenamiento por nivel.' },
    cages: { key: 'cages', name: 'Extra Cages', name_es: 'Jaulas Extra', icon: '🧺', cat: 'cages', max: 4, baseCost: 150, growth: 1.65, desc: '+1 bear cage capacity per level.', desc_es: '+1 de capacidad de jaulas por nivel.' },
  };
  const UPGRADE_ORDER = ['sprinkler', 'hay', 'market', 'truckCap', 'truckSpeed', 'truckLoad', 'storage', 'cages'];

  const SHOP_TABS = [
    { id: 'animals', label: 'Animals', label_es: 'Animales', icon: '🐄' },
    { id: 'buildings', label: 'Buildings', label_es: 'Edificios', icon: '🏭' },
    { id: 'farm', label: 'Farm', label_es: 'Granja', icon: '🌱' },
    { id: 'truck', label: 'Truck', label_es: 'Camión', icon: '🚚' },
    { id: 'storage', label: 'Storage', label_es: 'Almacén', icon: '📦' },
    { id: 'cages', label: 'Cages', label_es: 'Jaulas', icon: '🧺' },
  ];

  const WORLDS = [
    { id: 1, name: 'Green Farm', name_es: 'Granja Verde', subtitle: 'Where every great farmer begins', subtitle_es: 'Donde empieza todo granjero', icon: '🌻', from: 1, to: 10, desc: 'Sunny meadows, clucking chickens and your very first eggs. Learn the farm rhythm and watch out for the first hungry bear!', desc_es: 'Praderas soleadas, gallinas y tus primeros huevos. ¡Aprende el ritmo de la granja y cuidado con el primer oso!', theme: 'meadow', unlockLevel: 1 },
    { id: 2, name: 'Animal Valley', name_es: 'Valle Animal', subtitle: 'Fluffy, snuffly and full of life', subtitle_es: 'Peludos, curiosos y llenos de vida', icon: '🐇', from: 11, to: 20, desc: 'Rabbits hop and pigs sniff out truffles in a leafy valley. Bake bread, fill the truck and keep the bears at bay.', desc_es: 'Conejos y cerdos buscan trufas en un valle frondoso. Hornea pan, llena el camión y espanta a los osos.', theme: 'valley', unlockLevel: 11 },
    { id: 3, name: 'Dairy Land', name_es: 'Tierra Lechera', subtitle: 'Milk, cheese and creamy dreams', subtitle_es: 'Leche, queso y sueños cremosos', icon: '🧀', from: 21, to: 30, desc: 'Cows and goats graze on rolling hills. Turn their milk into golden cheese and grow your dairy empire.', desc_es: 'Vacas y cabras pastan en colinas. Convierte su leche en queso dorado y haz crecer tu imperio lechero.', theme: 'dairy', unlockLevel: 21 },
    { id: 4, name: 'Wool Kingdom', name_es: 'Reino de la Lana', subtitle: 'Soft wool, warm hearts', subtitle_es: 'Lana suave, corazones cálidos', icon: '🐑', from: 31, to: 40, desc: 'Cloud-white sheep rule these golden fields. Spin wool into cozy fabric and trade it across the kingdom.', desc_es: 'Ovejas blancas reinan en estos campos dorados. Teje lana en tela suave y comercíala por el reino.', theme: 'wool', unlockLevel: 31 },
    { id: 5, name: 'Factory Land', name_es: 'Tierra de Fábricas', subtitle: 'Big machines, bigger profits', subtitle_es: 'Grandes máquinas, mayores ganancias', icon: '🏭', from: 41, to: 50, desc: 'Smoky chimneys and humming conveyor belts! Package premium gifts and blankets to earn your best prices yet.', desc_es: '¡Chimeneas y cintas transportadoras! Empaqueta regalos y mantas premium para ganar más que nunca.', theme: 'factory', unlockLevel: 41 },
    { id: 6, name: 'Grand Farm', name_es: 'Gran Granja', subtitle: 'The ultimate farmer challenge', subtitle_es: 'El desafío del granjero definitivo', icon: '👑', from: 51, to: 60, desc: 'Every animal, every factory and every trick you have learned. Complete the final challenges to become the Ultimate Farmer!', desc_es: 'Cada animal, cada fábrica y cada truco aprendido. ¡Supera los retos finales y conviértete en el Granjero Definitivo!', theme: 'grand', unlockLevel: 51 },
  ];

  const MAX_ANIMALS = 30;
  const MAX_GROUND_PRODUCTS = 18;
  const ANIMAL_MAX_LEVEL = 5;
  const BUILDING_MAX_LEVEL = 5;
  const BEAR_SELL_PRICE = 140;
  const STAR_BONUS = 30; // per star, first clear only

  function loc(obj, field) {
    if (!obj) return '';
    const lang = (HF.I18n && HF.I18n.lang) ? HF.I18n.lang() : 'en';
    if (lang !== 'en' && obj[field + '_es']) return obj[field + '_es'];
    return obj[field] || '';
  }

  function productName(id) { return loc(PRODUCTS[id], 'name'); }
  function productPlural(id) { return loc(PRODUCTS[id], 'plural') || productName(id); }
  function animalName(id) { return loc(ANIMALS[id], 'name'); }
  function animalPlural(id) { return loc(ANIMALS[id], 'plural') || animalName(id); }
  function productPrice(id) { return PRODUCTS[id] ? PRODUCTS[id].price : 0; }

  function upgradeCost(key, level) {
    const u = UPGRADES[key];
    if (!u) return 0;
    return Math.round((u.baseCost * Math.pow(u.growth, level)) / 5) * 5;
  }
  function upgradeValue(key, level) {
    switch (key) {
      case 'sprinkler': return `${Math.round((1 + 0.12 * level) * 100) / 100}× growth`;
      case 'hay': return `${Math.round((1 + 0.10 * level) * 100) / 100}× production`;
      case 'market': return `+${6 * level}% sale price`;
      case 'truckCap': return `${6 + 3 * level} cargo`;
      case 'truckSpeed': return `${Math.round(22 * Math.pow(0.88, level))}s delivery`;
      case 'truckLoad': return `${(0.55 * Math.pow(0.8, level)).toFixed(2)}s per item`;
      case 'storage': return `${30 + 6 * level} storage`;
      case 'cages': return `${2 + level} cages`;
      default: return '';
    }
  }

  function animalUpgradeCost(type, level) {
    const a = ANIMALS[type];
    if (!a) return 0;
    return Math.round((a.upgradeBase * Math.pow(1.55, level - 1)) / 5) * 5;
  }
  function animalInterval(type, level, hayLevel) {
    const base = ANIMALS[type].interval;
    const levelFactor = 1 - 0.07 * (level - 1);
    const hayFactor = 1 + 0.10 * (hayLevel || 0);
    return Math.max(3, base * levelFactor / hayFactor);
  }
  function animalSellValue(type, level, marketLevel) {
    const a = ANIMALS[type];
    if (!a) return 0;
    return Math.round((a.sell + 14 * (level - 1)) * (1 + 0.06 * (marketLevel || 0)));
  }
  function animalProductValue(type, level, marketLevel) {
    const a = ANIMALS[type];
    if (!a) return 0;
    const p = PRODUCTS[a.product];
    return Math.round(p.price * (1 + 0.04 * (level - 1)) * (1 + 0.06 * (marketLevel || 0)));
  }
  function marketMultiplier(marketLevel) { return 1 + 0.06 * (marketLevel || 0); }
  function salePrice(product, marketLevel) { return Math.round(PRODUCTS[product].price * marketMultiplier(marketLevel)); }
  function buildingUpgradeCost(type, level) {
    const b = BUILDINGS[type];
    return Math.round((b.price * 0.6 * Math.pow(1.55, level - 1)) / 5) * 5;
  }
  function factoryCapacity(level) { return 2 + (level - 1); }
  function factoryDuration(recipeId, buildingLevel) {
    const r = RECIPES[recipeId];
    return r.time / (1 + 0.1 * ((buildingLevel || 1) - 1));
  }
  function growTime(kind, sprinklerLevel) {
    const base = kind === 'wheat' ? 22 : 16;
    return base / (1 + 0.12 * (sprinklerLevel || 0));
  }
  function truckCapacity(capLevel) { return 6 + 3 * (capLevel || 0); }
  function truckTravelTime(speedLevel) { return 22 * Math.pow(0.88, speedLevel || 0); }
  function truckReturnTime(speedLevel) { return 9 * Math.pow(0.88, speedLevel || 0); }
  function truckLoadInterval(loadLevel) { return 0.55 * Math.pow(0.8, loadLevel || 0); }
  function storageCapacity(storageLevel) { return 30 + 6 * (storageLevel || 0); }
  function cageCapacity(cagesLevel) { return 2 + (cagesLevel || 0); }

  HF.Catalog = {
    PRODUCTS, ANIMALS, ANIMAL_ORDER, RECIPES, BUILDINGS, BUILDING_ORDER, UPGRADES, UPGRADE_ORDER,
    SHOP_TABS, WORLDS, MAX_ANIMALS, MAX_GROUND_PRODUCTS, ANIMAL_MAX_LEVEL, BUILDING_MAX_LEVEL,
    BEAR_SELL_PRICE, STAR_BONUS,
    loc, productName, productPlural, animalName, animalPlural, productPrice, upgradeCost, upgradeValue, animalUpgradeCost, animalInterval,
    animalSellValue, animalProductValue, marketMultiplier, salePrice, buildingUpgradeCost,
    factoryCapacity, factoryDuration, growTime, truckCapacity, truckTravelTime, truckReturnTime,
    truckLoadInterval, storageCapacity, cageCapacity,
  };
})();
