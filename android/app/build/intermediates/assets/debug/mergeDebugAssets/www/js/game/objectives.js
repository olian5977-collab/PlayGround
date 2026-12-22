/* Happy Farm: Ultimate Farmer — objective text, icons and progress evaluation */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const C = HF.Catalog;
  const t = HF.t;

  function productPlural(id) { return C.productPlural(id); }
  function animalPlural(id) { return C.animalPlural(id); }
  function animalName(id) { return C.animalName(id); }

  function text(obj) {
    switch (obj.type) {
      case 'collect':
        if (obj.product === 'egg') return t('Collect {n} {product}', { n: obj.target, product: productPlural('egg') });
        return t('Collect {n} {product}', { n: obj.target, product: productPlural(obj.product) });
      case 'harvest':
        return t('Harvest {n} {crop}', { n: obj.target, crop: productPlural(obj.crop).toLowerCase() });
      case 'earn':
        return t('Earn {n} coins', { n: HF.Utils.fmt(obj.target) });
      case 'own':
        return t('Own {n} {animal}', { n: obj.target, animal: animalPlural(obj.animal).toLowerCase() });
      case 'capture':
        return obj.target === 1 ? t('Capture {n} bear', { n: 1 }) : t('Capture {n} bears', { n: obj.target });
      case 'deliver':
        return obj.product ? t('Deliver {n} {product}', { n: obj.target, product: productPlural(obj.product).toLowerCase() }) : t('Deliver {n} products', { n: obj.target });
      case 'produce':
        return t('Produce {n} {product}', { n: obj.target, product: productPlural(obj.product).toLowerCase() });
      case 'produce_any':
        return t('Produce {n} factory goods', { n: obj.target });
      case 'upgrade':
        return obj.target === 1 ? t('Upgrade once') : t('Upgrade {n} times', { n: obj.target });
      default:
        return '';
    }
  }

  function icon(obj) {
    switch (obj.type) {
      case 'collect': return C.PRODUCTS[obj.product] ? C.PRODUCTS[obj.product].icon : '📦';
      case 'harvest': return obj.crop === 'wheat' ? '🌾' : '🌿';
      case 'earn': return '🪙';
      case 'own': return C.ANIMALS[obj.animal] ? C.ANIMALS[obj.animal].icon : '🐾';
      case 'capture': return '🐻';
      case 'deliver': return '🚚';
      case 'produce': return C.PRODUCTS[obj.product] ? C.PRODUCTS[obj.product].icon : '🏭';
      case 'produce_any': return '🏭';
      case 'upgrade': return '⭐';
      default: return '🎯';
    }
  }

  function value(obj, state) {
    const rt = state.activeLevel;
    const p = rt ? rt.progress : null;
    switch (obj.type) {
      case 'collect': return p && p.collected[obj.product] ? p.collected[obj.product] : 0;
      case 'harvest': return p && p.harvest[obj.crop] ? p.harvest[obj.crop] : 0;
      case 'earn': return p ? p.earned : 0;
      case 'own': return state.farm.animals.filter((a) => a.type === obj.animal).length;
      case 'capture': return p ? p.captures : 0;
      case 'deliver': return p ? (obj.product ? (p.delivered[obj.product] || 0) : p.deliveredAny) : 0;
      case 'produce': return p && p.produced[obj.product] ? p.produced[obj.product] : 0;
      case 'produce_any': return p ? p.producedAny : 0;
      case 'upgrade': return p ? p.upgrades : 0;
      default: return 0;
    }
  }

  function progress(obj, state) {
    return Math.max(0, Math.min(obj.target, value(obj, state)));
  }

  function done(obj, state) {
    return value(obj, state) >= obj.target;
  }

  function allDone(level, state) {
    return level.objectives.every((o) => done(o, state));
  }

  HF.Objectives = { text, icon, value, progress, done, allDone };
})();
