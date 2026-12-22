/* Happy Farm: Ultimate Farmer — inventory helpers (capacity-safe) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const C = HF.Catalog;

  function used(farm) {
    return Object.values(farm.inventory || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  }
  function capacity(state) {
    return C.storageCapacity(state.farm.upgrades.storage || 0);
  }
  function free(state) {
    return Math.max(0, capacity(state) - used(state.farm));
  }
  function add(farm, product, qty) {
    if (!C.PRODUCTS[product] || !(qty > 0)) return 0;
    farm.inventory[product] = (farm.inventory[product] || 0) + qty;
    return qty;
  }
  /** Adds up to qty items, limited by storage capacity. Returns how many fit. */
  function addUpTo(state, product, qty) {
    const n = Math.min(Math.max(0, Math.floor(qty)), free(state));
    if (n <= 0) return 0;
    add(state.farm, product, n);
    return n;
  }
  function remove(farm, product, qty) {
    const have = farm.inventory[product] || 0;
    if (have < qty) return false;
    if (have === qty) delete farm.inventory[product];
    else farm.inventory[product] = have - qty;
    return true;
  }
  function count(farm, product) { return farm.inventory[product] || 0; }
  function barnValue(state) {
    let total = 0;
    const mult = 1 + 0.06 * (state.farm.upgrades.market || 0);
    Object.keys(state.farm.inventory).forEach((p) => {
      if (C.PRODUCTS[p]) total += Math.round(C.PRODUCTS[p].price * mult) * state.farm.inventory[p];
    });
    return total;
  }

  HF.Inv = { used, free, capacity, add, addUpTo, remove, count, barnValue };
})();
