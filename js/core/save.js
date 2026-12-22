/* Happy Farm: Ultimate Farmer — robust local save / load with backup recovery */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const S = HF.State;
  const memory = { primary: null, backup: null };

  function storageGet(key) {
    try {
      const v = window.localStorage.getItem(key);
      if (v !== null) return v;
    } catch (e) { /* localStorage may be unavailable */ }
    return key === S.SAVE_KEY ? memory.primary : memory.backup;
  }
  function storageSet(key, value) {
    if (key === S.SAVE_KEY) memory.primary = value; else memory.backup = value;
    try { window.localStorage.setItem(key, value); } catch (e) { /* keep memory fallback */ }
  }
  function storageRemove(key) {
    if (key === S.SAVE_KEY) memory.primary = null; else memory.backup = null;
    try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  function parseProfile(raw) {
    if (!raw) return null;
    try {
      const json = JSON.parse(raw);
      return S.sanitizeProfile(json);
    } catch (e) {
      return null;
    }
  }

  function load() {
    const info = { status: 'fresh', profile: null, recoveredFromBackup: false, repaired: false };
    const rawPrimary = storageGet(S.SAVE_KEY);
    const rawBackup = storageGet(S.BACKUP_KEY);
    if (rawPrimary) {
      const p = parseProfile(rawPrimary);
      if (p) {
        info.profile = p;
        info.status = 'ok';
        // If sanitizing changed something, rewrite a clean copy and keep it recoverable.
        try {
          const original = JSON.parse(rawPrimary);
          if (JSON.stringify(original) !== JSON.stringify(p)) {
            info.repaired = true;
            info.status = 'repaired';
          }
        } catch (e) { /* already parsed */ }
        return info;
      }
    }
    if (rawBackup) {
      const p = parseProfile(rawBackup);
      if (p) {
        info.profile = p;
        info.status = 'recovered';
        info.recoveredFromBackup = true;
        try { storageSet(S.SAVE_KEY, JSON.stringify(S.serialize(p))); } catch (e) { /* ignore */ }
        return info;
      }
    }
    if (rawPrimary || rawBackup) {
      info.status = 'corrupt';
      return info;
    }
    return info;
  }

  function save(profile) {
    if (!profile) return false;
    let data;
    try { data = JSON.stringify(S.serialize(profile)); } catch (e) { console.error('Save serialization failed', e); return false; }
    const prev = storageGet(S.SAVE_KEY);
    let keepPrev = false;
    if (prev && prev !== data) {
      try {
        const parsed = JSON.parse(prev);
        keepPrev = !!(parsed && typeof parsed === 'object' && (parsed.v === undefined || parsed.v <= S.VERSION));
      } catch (e) { keepPrev = false; }
    }
    if (keepPrev) storageSet(S.BACKUP_KEY, prev);
    else if (!storageGet(S.BACKUP_KEY)) storageSet(S.BACKUP_KEY, data);
    storageSet(S.SAVE_KEY, data);
    return true;
  }

  function clear() {
    storageRemove(S.SAVE_KEY);
    storageRemove(S.BACKUP_KEY);
  }

  /** For QA and debugging only. */
  function injectForTest(primary, backup) {
    memory.primary = primary === undefined ? null : primary;
    memory.backup = backup === undefined ? null : backup;
    try {
      if (primary === undefined) window.localStorage.removeItem(S.SAVE_KEY); else if (primary !== null) window.localStorage.setItem(S.SAVE_KEY, primary);
      if (backup === undefined) window.localStorage.removeItem(S.BACKUP_KEY); else if (backup !== null) window.localStorage.setItem(S.BACKUP_KEY, backup);
    } catch (e) { /* ignore */ }
  }

  HF.Save = { load, save, clear, parseProfile, injectForTest };
})();
