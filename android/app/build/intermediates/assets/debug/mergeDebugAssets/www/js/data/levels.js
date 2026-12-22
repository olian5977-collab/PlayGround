/* Happy Farm: Ultimate Farmer — 6 worlds, 60 handcrafted campaign levels */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const C = HF.Catalog;

  const o = (type, target, extra) => Object.assign({ type, target }, extra || {});
  const collect = (product, target) => o('collect', target, { product });
  const harvest = (crop, target) => o('harvest', target, { crop });
  const earn = (target) => o('earn', target);
  const own = (animal, target) => o('own', target, { animal });
  const capture = (target) => o('capture', target);
  const deliver = (target, product) => o('deliver', target, product ? { product } : null);
  const produce = (product, target) => o('produce', target, { product });
  const produceAny = (target) => o('produce_any', target);
  const upgrade = (target) => o('upgrade', target);

  function B(count, first, gap) {
    if (!count) return { count: 0, first: 0, gap: 0, max: 0, speed: 0 };
    return { count, first: first || 24, gap: gap || 30, max: Math.min(3, Math.max(1, Math.ceil(count / 2))), speed: 54 };
  }

  function L(id, name, name_es, time, reward, startMoney, objectives, extra) {
    const lvl = Object.assign({
      id, world: Math.ceil(id / 10), name, name_es,
      time, par: [Math.round(time * 0.52), Math.round(time * 0.82)],
      reward, startMoney,
      startAnimals: {}, startBuildings: [], startItems: {},
      objectives, bears: B(0),
      availableBuildings: C.BUILDING_ORDER.filter((b) => C.BUILDINGS[b].unlockLevel <= id),
    }, extra || {});
    return lvl;
  }

  const LEVELS = [
    // ───────────── WORLD 1 · GREEN FARM ─────────────
    L(1, 'First Eggs', 'Primeros Huevos', 240, 110, 150,
      [collect('egg', 4), own('chicken', 2)],
      { startAnimals: { chicken: 2 }, startItems: { grass: 3 } }),
    L(2, 'Feeding Time', 'Hora de Comer', 240, 120, 116,
      [harvest('grass', 8), collect('egg', 6)],
      { startAnimals: { duck: 1 }, startItems: { grass: 2 }, bears: B(0) }),
    L(3, 'Duck Business', 'El Negocio del Pato', 250, 130, 124,
      [collect('duck_egg', 6), own('duck', 2), earn(200)],
      { startAnimals: { chicken: 1, duck: 1 }, startItems: { grass: 2 } }),
    L(4, 'Bear Alert!', '¡Alerta de Oso!', 250, 140, 132,
      [capture(1), collect('egg', 8)],
      { startAnimals: { chicken: 1 }, startItems: { grass: 2 }, bears: B(1, 18, 30) }),
    L(5, 'Growing Farm', 'Granja en Crecimiento', 260, 150, 140,
      [own('chicken', 4), earn(350), deliver(10)], { bears: B(1, 22, 30) }),
    L(6, 'Egg Basket', 'Cesta de Huevos', 260, 160, 148,
      [collect('egg', 12), collect('duck_egg', 8), earn(450)],
      { startAnimals: { duck: 1 }, startItems: { grass: 2 }, bears: B(1, 22, 30) }),
    L(7, 'Golden Grain', 'Grano Dorado', 270, 170, 156,
      [harvest('grain', 10), earn(500), collect('egg', 10)], { bears: B(1, 24, 30) }),
    L(8, 'Mill Day', 'Día del Molino', 280, 180, 164,
      [produce('flour', 4), harvest('grain', 12), own('chicken', 5)],
      { startBuildings: ['mill'], startItems: { grain: 2, grass: 2 }, bears: B(2, 24, 30) }),
    L(9, 'Fresh Bread', 'Pan Recién Hecho', 300, 190, 172,
      [produce('bread', 3), collect('egg', 10), earn(600)],
      { startBuildings: ['mill', 'bakery'], startItems: { grain: 4, grass: 2 }, bears: B(2, 24, 28) }),
    L(10, 'Green Farm Star', 'Estrella de la Granja Verde', 330, 220, 180,
      [deliver(24), earn(900), collect('egg', 16), capture(2)],
      { startItems: { grass: 2 }, bears: B(2, 20, 28) }),

    // ───────────── WORLD 2 · ANIMAL VALLEY ─────────────
    L(11, 'Rabbit Friends', 'Amigos Conejos', 280, 190, 188,
      [own('rabbit', 3), collect('fur', 6), earn(500)],
      { startAnimals: { rabbit: 2 }, startItems: { grass: 3 }, bears: B(1, 24, 30) }),
    L(12, 'Piggy Truffles', 'Trufas de Cerdito', 290, 200, 196,
      [own('pig', 2), collect('truffle', 5), harvest('grain', 12)],
      { startAnimals: { pig: 2 }, startItems: { grain: 3 }, bears: B(2, 22, 30) }),
    L(13, 'Bunny Bonanza', 'Fiebre de Conejos', 300, 210, 204,
      [collect('fur', 12), deliver(18), earn(800)],
      { startAnimals: { rabbit: 1 }, startItems: { grass: 2 }, bears: B(2, 22, 28) }),
    L(14, 'Valley Bakery', 'Panadería del Valle', 320, 220, 212,
      [produce('bread', 5), own('rabbit', 4), earn(900)],
      { startItems: { grain: 2, grass: 2 }, bears: B(2, 24, 28) }),
    L(15, 'Truffle Treats', 'Delicias de Trufa', 320, 230, 220,
      [collect('truffle', 10), produce('flour', 4), deliver(20), earn(1100)],
      { startAnimals: { pig: 1 }, startItems: { grain: 2 }, bears: B(2, 22, 26) }),
    L(16, 'Bear Season', 'Temporada de Osos', 300, 240, 228,
      [capture(3), collect('duck_egg', 12), own('pig', 3)],
      { startItems: { grass: 2 }, bears: B(3, 14, 20) }),
    L(17, 'Valley Feast', 'Festín del Valle', 340, 250, 236,
      [collect('egg', 14), collect('fur', 10), collect('truffle', 8), earn(1100)], { bears: B(2, 22, 28) }),
    L(18, 'Bread Basket', 'Cesta de Pan', 330, 260, 244,
      [produce('bread', 8), collect('duck_egg', 12), deliver(24), earn(1300)],
      { startItems: { grain: 2 }, bears: B(2, 22, 26) }),
    L(19, 'Animal Care', 'Cuidado Animal', 340, 270, 252,
      [upgrade(3), own('rabbit', 5), own('pig', 4), collect('fur', 12)], { bears: B(2, 24, 28) }),
    L(20, 'Animal Valley Star', 'Estrella del Valle Animal', 360, 300, 260,
      [own('chicken', 6), deliver(30), earn(1600), capture(3)], { bears: B(3, 18, 24) }),

    // ───────────── WORLD 3 · DAIRY LAND ─────────────
    L(21, 'First Milk', 'Primera Leche', 300, 240, 268,
      [own('cow', 2), collect('milk', 6), earn(800)],
      { startAnimals: { cow: 2 }, startItems: { grass: 3 }, bears: B(1, 26, 30) }),
    L(22, 'Cheese Time', 'Hora del Queso', 320, 250, 276,
      [produce('cheese', 4), collect('milk', 10), own('goat', 2)],
      { startAnimals: { goat: 2 }, startBuildings: ['cheese'], startItems: { grass: 3, milk: 2 }, bears: B(2, 24, 28) }),
    L(23, 'Goat Milk', 'Leche de Cabra', 320, 260, 284,
      [collect('goat_milk', 8), deliver(18), earn(1000)],
      { startAnimals: { cow: 1, goat: 1 }, startItems: { grass: 2 }, bears: B(2, 22, 28) }),
    L(24, 'Dairy Delivery', 'Entrega Láctea', 330, 270, 292,
      [collect('milk', 14), collect('goat_milk', 10), deliver(24), earn(1400)], { bears: B(2, 22, 26) }),
    L(25, 'Cheese Cellar', 'Bodega de Queso', 340, 280, 300,
      [produce('cheese', 8), upgrade(2), earn(1600)],
      { startItems: { milk: 2 }, bears: B(2, 24, 28) }),
    L(26, 'Milky Way', 'Vía Láctea', 340, 290, 308,
      [own('cow', 5), own('goat', 4), collect('milk', 18), capture(3)],
      { startAnimals: { cow: 1, goat: 1 }, bears: B(3, 18, 24) }),
    L(27, 'Cream of Crop', 'Crema de la Cosecha', 350, 300, 316,
      [harvest('grass', 20), collect('milk', 16), produce('cheese', 6), earn(1600)], { bears: B(2, 24, 28) }),
    L(28, 'Dairy Market', 'Mercado Lechero', 350, 310, 324,
      [deliver(28), earn(2000), collect('goat_milk', 12)], { bears: B(3, 20, 26) }),
    L(29, 'Cheese & Bread', 'Queso y Pan', 360, 320, 332,
      [produce('cheese', 8), produce('bread', 8), deliver(30), earn(2200)], { bears: B(3, 22, 26) }),
    L(30, 'Dairy Land Star', 'Estrella Lechera', 380, 360, 340,
      [collect('milk', 20), collect('goat_milk', 14), produce('cheese', 10), capture(4), earn(2600)], { bears: B(4, 16, 22) }),

    // ───────────── WORLD 4 · WOOL KINGDOM ─────────────
    L(31, 'Woolly Friends', 'Amigos Lanudos', 310, 270, 348,
      [own('sheep', 3), collect('wool', 8), earn(1200)],
      { startAnimals: { sheep: 2 }, startBuildings: ['textile'], startItems: { grass: 3 }, bears: B(1, 26, 30) }),
    L(32, 'Spinning Yarn', 'Hilando Lana', 320, 280, 356,
      [produce('fabric', 4), collect('wool', 10), deliver(20)],
      { startAnimals: { sheep: 1 }, startItems: { wool: 2 }, bears: B(2, 24, 28) }),
    L(33, 'Fur & Fiber', 'Piel y Fibra', 330, 290, 364,
      [produce('fabric', 8), collect('fur', 12), earn(1800)], { bears: B(2, 22, 28) }),
    L(34, 'Wool Works', 'Telar Real', 340, 300, 372,
      [own('sheep', 5), produce('fabric', 10), earn(2200)],
      { startAnimals: { sheep: 1 }, bears: B(3, 20, 26) }),
    L(35, 'Textile Trade', 'Comercio Textil', 340, 310, 380,
      [deliver(30), produce('fabric', 8), upgrade(3), earn(2400)], { bears: B(3, 20, 24) }),
    L(36, 'Rabbit Fluff', 'Pelusa de Conejo', 340, 320, 388,
      [collect('fur', 18), own('rabbit', 6), deliver(26)],
      { startAnimals: { rabbit: 1 }, bears: B(3, 20, 24) }),
    L(37, 'Warm Winter', 'Invierno Cálido', 350, 330, 396,
      [produce('fabric', 12), produce('bread', 6), earn(2600)], { bears: B(3, 20, 24) }),
    L(38, 'Shepherd\'s Pride', 'Orgullo Pastor', 350, 340, 404,
      [produce('fabric', 10), collect('wool', 18), collect('milk', 14), own('sheep', 6)], { bears: B(3, 20, 24) }),
    L(39, 'Wool Market', 'Mercado Lanero', 360, 350, 412,
      [deliver(34), earn(3000), capture(4), produce('fabric', 10)], { bears: B(4, 16, 22) }),
    L(40, 'Wool Kingdom Star', 'Estrella Lanera', 380, 400, 420,
      [own('sheep', 7), collect('wool', 24), produce('fabric', 14), capture(4), earn(3400)], { bears: B(4, 16, 20) }),

    // ───────────── WORLD 5 · FACTORY LAND ─────────────
    L(41, 'Packaging Day', 'Día de Empaque', 330, 320, 428,
      [produce('gift_box', 2), produce('bread', 6), produce('cheese', 6)],
      { startAnimals: { sheep: 1, cow: 1 }, startBuildings: ['mill', 'bakery', 'cheese', 'textile', 'packaging'], startItems: { grain: 4, milk: 4, wool: 4 }, bears: B(2, 24, 28) }),
    L(42, 'Gift Boxes', 'Cajas de Regalo', 340, 330, 436,
      [produce('gift_box', 5), deliver(30), earn(2800)], { startItems: { bread: 1, cheese: 1 }, bears: B(3, 20, 26) }),
    L(43, 'Cozy Blankets', 'Mantas Acogedoras', 340, 340, 444,
      [produce('blanket', 4), produce('fabric', 8), collect('fur', 14)],
      { startItems: { fabric: 1, fur: 1 }, bears: B(3, 20, 26) }),
    L(44, 'Factory Flow', 'Ritmo de Fábrica', 360, 350, 452,
      [produce('flour', 10), produce('bread', 8), produce('cheese', 8), earn(3200)], { bears: B(3, 20, 24) }),
    L(45, 'Double Shift', 'Doble Turno', 360, 360, 460,
      [produce('gift_box', 6), produce('blanket', 6), deliver(36)], { bears: B(3, 18, 24) }),
    L(46, 'Factory Frenzy', 'Fiebre Fabril', 370, 370, 468,
      [produceAny(20), capture(4), earn(3600)], { bears: B(4, 16, 22) }),
    L(47, 'Premium Goods', 'Productos Premium', 380, 380, 476,
      [produce('gift_box', 8), produce('blanket', 8), earn(4200), deliver(40)], { bears: B(4, 16, 22) }),
    L(48, 'Grand Supply', 'Gran Suministro', 380, 390, 484,
      [collect('milk', 20), collect('wool', 20), harvest('grain', 20), produce('gift_box', 6)], { bears: B(4, 16, 22) }),
    L(49, 'Factory Boss', 'Jefe de Fábrica', 400, 420, 492,
      [produce('gift_box', 10), produce('blanket', 10), produce('bread', 10), produce('cheese', 10), capture(5)], { bears: B(5, 14, 20) }),
    L(50, 'Factory Land Star', 'Estrella Fabril', 420, 460, 500,
      [produce('gift_box', 12), produce('blanket', 12), deliver(48), earn(5200), capture(5)], { bears: B(5, 14, 18) }),

    // ───────────── WORLD 6 · GRAND FARM ─────────────
    L(51, 'Grand Opening', 'Gran Inauguración', 380, 400, 508,
      [collect('egg', 20), collect('milk', 20), collect('wool', 16), earn(4200)], { bears: B(4, 18, 24) }),
    L(52, 'Farm Feast', 'Banquete Campestre', 390, 410, 516,
      [produce('bread', 10), produce('cheese', 10), produce('fabric', 10), deliver(40)],
      { startBuildings: ['mill', 'bakery', 'cheese', 'textile', 'packaging'], bears: B(4, 18, 24) }),
    L(53, 'Bear Patrol', 'Patrulla Osuna', 390, 420, 524,
      [capture(6), collect('truffle', 16), collect('duck_egg', 16), earn(4800)], { bears: B(6, 12, 16) }),
    L(54, 'Ultimate Supply', 'Suministro Definitivo', 400, 430, 532,
      [harvest('grass', 30), harvest('grain', 24), produce('flour', 12), produce('gift_box', 8)], { bears: B(4, 18, 22) }),
    L(55, 'Market Master', 'Maestro del Mercado', 400, 440, 540,
      [deliver(50), earn(5600), collect('goat_milk', 18)], { bears: B(4, 18, 22) }),
    L(56, 'Luxury Line', 'Línea de Lujo', 410, 450, 548,
      [produce('blanket', 12), produce('gift_box', 12), earn(6000)], { bears: B(5, 16, 20) }),
    L(57, 'Farm Empire', 'Imperio Agrícola', 430, 480, 556,
      [own('chicken', 10), produceAny(24), upgrade(5), earn(5200)], { bears: B(5, 16, 20) }),
    L(58, 'Everything Farm', 'Granja Total', 430, 490, 564,
      [collect('egg', 20), collect('milk', 20), collect('wool', 20), collect('fur', 16), collect('truffle', 14), deliver(40)], { bears: B(5, 16, 20) }),
    L(59, 'Final Harvest', 'Cosecha Final', 450, 540, 572,
      [harvest('grass', 40), produce('gift_box', 14), produce('blanket', 14), capture(6), earn(6800)], { bears: B(6, 12, 16) }),
    L(60, 'Ultimate Farmer', 'Granjero Definitivo', 480, 650, 580,
      [deliver(60), earn(8000), capture(6), produceAny(30), own('chicken', 12), own('cow', 6)],
      { bears: B(6, 10, 15), startItems: { grain: 4, grass: 4 } }),
  ];

  LEVELS.forEach((lvl) => {
    lvl.par[0] = Math.min(lvl.time - 15, lvl.par[0]);
    lvl.par[1] = Math.min(lvl.time - 5, Math.max(lvl.par[0] + 15, lvl.par[1]));
    lvl.world = Math.ceil(lvl.id / 10);
    lvl.indexInWorld = ((lvl.id - 1) % 10) + 1;
  });

  const byId = {};
  LEVELS.forEach((l) => { byId[l.id] = l; });
  const worlds = C.WORLDS.map((w) => Object.assign({}, w, { levels: LEVELS.filter((l) => l.world === w.id) }));

  function getLevel(id) { return byId[id] || null; }
  function getWorld(id) { return worlds.find((w) => w.id === id) || worlds[0]; }
  function totalStars() { return LEVELS.length * 3; }

  HF.Levels = { LEVELS, worlds, getLevel, getWorld, totalStars };
})();
