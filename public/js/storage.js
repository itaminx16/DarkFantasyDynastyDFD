(function (DG) {
  'use strict';

  var SAVE_VERSION = 6;
  var SAVE_KEY = 'dynasty_rpg_save_v6_origins';
  var LEGACY_V5_KEY = 'dynasty_rpg_save_v5_living';
  var AUTO_SAVE_KEY = 'dynasty_save_auto';
  var IRONMAN_SAVE_KEY = 'dynasty_save_ironman';
  var MANUAL_SLOT_KEYS = {
    slot_1: 'dynasty_save_slot_1',
    slot_2: 'dynasty_save_slot_2',
    slot_3: 'dynasty_save_slot_3'
  };
  var SETTINGS_KEY = 'dynasty_rpg_settings_v1';
  var HALL_OF_FAME_KEY = 'dynasty_hall_of_fame';
  var ONBOARDING_KEY = 'dynasty_rpg_onboarding_done';
  var META_INDEX_KEY = 'dynasty_save_meta_index_v1';
  var lastQuotaWarnAt = 0;

  function readMetaIndex() {
    if (typeof localStorage === 'undefined') return {};
    try {
      var raw = localStorage.getItem(META_INDEX_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (_e) {
      return {};
    }
  }

  function writeMetaIndexEntry(key, meta) {
    if (typeof localStorage === 'undefined' || !key) return;
    try {
      var idx = readMetaIndex();
      idx[key] = meta || null;
      localStorage.setItem(META_INDEX_KEY, JSON.stringify(idx));
    } catch (_e) {}
  }

  function removeMetaIndexEntry(key) {
    if (typeof localStorage === 'undefined' || !key) return;
    try {
      var idx = readMetaIndex();
      if (key in idx) {
        delete idx[key];
        localStorage.setItem(META_INDEX_KEY, JSON.stringify(idx));
      }
    } catch (_e) {}
  }

  function warnStorageQuota(err) {
    var now = Date.now();
    if (now - lastQuotaWarnAt < 15000) return;
    lastQuotaWarnAt = now;
    if (DG.Utils && typeof DG.Utils.showToast === 'function') {
      DG.Utils.showToast('◆ Не вдалося зберегти гру: пам\'ять браузера (localStorage) переповнена! Видаліть старий слот або експортуйте сейв у JSON.');
    }
  }

  function resolveSlotKey(slotId) {
    if (slotId === 'auto' || slotId === AUTO_SAVE_KEY) return AUTO_SAVE_KEY;
    if (slotId === 'ironman' || slotId === IRONMAN_SAVE_KEY) return IRONMAN_SAVE_KEY;
    if (MANUAL_SLOT_KEYS[slotId]) return MANUAL_SLOT_KEYS[slotId];
    if (slotId === 'dynasty_save_slot_1' || slotId === 'dynasty_save_slot_2' || slotId === 'dynasty_save_slot_3') return slotId;
    if (slotId === 'legacy' || slotId === SAVE_KEY) return SAVE_KEY;
    return null;
  }

  function computeDayCount(state) {
    if (!state || !state.date) return Math.max(1, Number(state && state.dayCount) || 1);
    var yr = Number(state.date.year) || 1142;
    var m = Number(state.date.month) || 1;
    var d = Number(state.date.day) || 1;
    return Math.max(1, (yr - 1142) * 360 + (m - 1) * 30 + d);
  }

  function extractSaveMeta(state, savedAt) {
    if (!state || typeof state !== 'object') return null;
    var origId = state.originId || 'noble';
    var origDef = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) ? DG.Data.CAMPAIGN_ORIGINS[origId] : null;
    var dateText = (DG.Utils && typeof DG.Utils.formatDate === 'function' && state.date)
      ? DG.Utils.formatDate(state.date)
      : ((state.date ? (state.date.day + '.' + state.date.month + '.' + state.date.year) : '1142'));
    return {
      houseName: (state.dynasty && state.dynasty.houseName) ? state.dynasty.houseName : 'Невідомий Дім',
      originId: origId,
      originName: (origDef && origDef.name) ? origDef.name : origId,
      dateText: dateText,
      dayCount: computeDayCount(state),
      year: (state.date && state.date.year) || 1142,
      gold: Math.floor((state.resources && state.resources.gold) || 0),
      fame: Math.floor((state.resources && state.resources.fame) || 0),
      rosterCount: Array.isArray(state.roster) ? state.roster.length : 0,
      ironman: Boolean(state.ironman),
      version: SAVE_VERSION,
      savedAt: savedAt || Date.now()
    };
  }

  function migrateV5ToV6(state) {
    if (!state || typeof state !== 'object') return state;
    if (!state.originId) state.originId = 'noble';
    var origDef = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) ? DG.Data.CAMPAIGN_ORIGINS[state.originId] : null;
    if (!state.strongholdType) state.strongholdType = origDef ? origDef.baseType : 'castle';
    if (!state.originMeta || typeof state.originMeta !== 'object') state.originMeta = {};

    // Нормалізація або конвертація лічильника днів у реальний 12-місячний календар
    if (!state.date || typeof state.date !== 'object') {
      var totalDays = Math.max(1, Number(state.dayCount) || 1);
      var zeroIdx = totalDays - 1;
      var yrOffset = Math.floor(zeroIdx / 360);
      var remDays = zeroIdx % 360;
      var mIdx = Math.floor(remDays / 30) + 1;
      var dIdx = (remDays % 30) + 1;
      state.date = { day: dIdx, month: mIdx, year: 1142 + yrOffset };
    } else {
      state.date.day = Math.max(1, Math.min(30, Number(state.date.day) || 1));
      state.date.month = Math.max(1, Math.min(12, Number(state.date.month) || 4));
      state.date.year = Number(state.date.year) || 1142;
    }

    if (state.originId === 'vampire' && state.resources) {
      if (typeof state.resources.blood !== 'number') state.resources.blood = 120;
      if (typeof state.resources.maxBlood !== 'number') state.resources.maxBlood = 200;
    }
    return state;
  }

  function isValidStateObject(s) {
    return Boolean(
      s && s.kingdoms && s.houses && s.world && s.world.tilesStr &&
      s.dynasty && s.characters && s.resources && s.date &&
      Array.isArray(s.roster) && Array.isArray(s.reserve) && Array.isArray(s.armory)
    );
  }

  function ensureStateDefaults(loadedState) {
    if (!loadedState) return null;
    loadedState.ironman = Boolean(loadedState.ironman);
    if (loadedState.world && !Array.isArray(loadedState.world.spawnedUniqueHeroes)) {
      loadedState.world.spawnedUniqueHeroes = [];
    }
    if (DG.World && DG.World.ensureFogSchema) {
      DG.World.ensureFogSchema(loadedState, loadedState.fog ? loadedState.fog.enabled : true);
    }
    if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(loadedState);
    if (DG.WorldSim && DG.WorldSim.ensureSimSchema) DG.WorldSim.ensureSimSchema(loadedState);
    if (DG.Council && DG.Council.ensureCouncilSchema) DG.Council.ensureCouncilSchema(loadedState);
    if (DG.Roster && DG.Roster.hydrateNamedItems) DG.Roster.hydrateNamedItems(loadedState);
    if (DG.Dynasty && DG.Dynasty.ensurePlayerFactionSchema) DG.Dynasty.ensurePlayerFactionSchema(loadedState);
    if (DG.World && DG.World.ensureDarkReactionSchema) DG.World.ensureDarkReactionSchema(loadedState);
    if (loadedState.originId === 'vampire' && loadedState.resources) {
      if (typeof loadedState.resources.blood !== 'number') loadedState.resources.blood = 120;
      if (typeof loadedState.resources.maxBlood !== 'number') loadedState.resources.maxBlood = 200;
    }
    if (loadedState.party && loadedState.world) {
      var disq = Boolean(loadedState.world.curseDisguised || loadedState.party.disguiseActive);
      loadedState.world.curseDisguised = disq;
      loadedState.party.disguiseActive = disq;
    }
    var fChar = loadedState.dynasty && loadedState.characters ? loadedState.characters[loadedState.dynasty.currentLordId] : null;
    if (fChar) {
      if (loadedState.originId === 'vampire') {
        if (!fChar.curse) fChar.curse = 'vampire';
        fChar.immortal = true;
      } else if (loadedState.originId === 'leshy') {
        if (!fChar.specialClass) fChar.specialClass = 'leshy';
        fChar.immortal = true;
      }
    }
    if (loadedState.activeSiege) {
      if (loadedState.activeSiege.maxGarrisonFood == null) loadedState.activeSiege.maxGarrisonFood = loadedState.activeSiege.maxFood || 100;
      if (loadedState.activeSiege.days == null) loadedState.activeSiege.days = loadedState.activeSiege.daysActive || 0;
    }
    if (DG.Portrait && typeof DG.Portrait.assignUniqueHousePortraits === 'function') {
      DG.Portrait.assignUniqueHousePortraits(loadedState);
    }
    return loadedState;
  }

  var RLE_PREFIX = 'rle2:';

  function rleEncode(str) {
    if (typeof str !== 'string' || str.length < 32) return str;
    if (str.indexOf(RLE_PREFIX) === 0) return str;
    var out = [RLE_PREFIX];
    var len = str.length;
    var i = 0;
    while (i < len) {
      var ch = str.charAt(i);
      var run = 1;
      while (i + run < len && str.charAt(i + run) === ch) {
        run++;
      }
      if (ch === '~' || run >= 5) {
        out.push('~' + run + ':' + ch);
      } else {
        out.push(str.slice(i, i + run));
      }
      i += run;
    }
    var encoded = out.join('');
    return encoded.length < str.length ? encoded : str;
  }

  function rleDecode(str) {
    if (typeof str !== 'string' || str.indexOf(RLE_PREFIX) !== 0) return str;
    var out = [];
    var len = str.length;
    var i = RLE_PREFIX.length;
    while (i < len) {
      var ch = str.charAt(i);
      if (ch === '~') {
        var colonIdx = str.indexOf(':', i + 1);
        if (colonIdx === -1 || colonIdx + 1 >= len) return str;
        var count = parseInt(str.slice(i + 1, colonIdx), 10);
        var valCh = str.charAt(colonIdx + 1);
        if (!isNaN(count) && count > 0) {
          out.push(new Array(count + 1).join(valCh));
        }
        i = colonIdx + 2;
      } else {
        out.push(ch);
        i++;
      }
    }
    return out.join('');
  }

  function compressStateForStorage(state) {
    if (!state || typeof state !== 'object') return state;
    var cloned = Object.assign({}, state);
    if (state.world && typeof state.world === 'object') {
      var w = Object.assign({}, state.world);
      if (typeof w.tilesStr === 'string') w.tilesStr = rleEncode(w.tilesStr);
      if (typeof w.ownerStr === 'string') w.ownerStr = rleEncode(w.ownerStr);
      if (typeof w.kingdomStr === 'string') w.kingdomStr = rleEncode(w.kingdomStr);
      cloned.world = w;
    }
    if (state.fog && typeof state.fog === 'object' && typeof state.fog.exploredStr === 'string') {
      cloned.fog = Object.assign({}, state.fog, { exploredStr: rleEncode(state.fog.exploredStr) });
    }
    return cloned;
  }

  function decompressStateFromStorage(state) {
    if (!state || typeof state !== 'object') return state;
    if (state.world && typeof state.world === 'object') {
      if (typeof state.world.tilesStr === 'string') state.world.tilesStr = rleDecode(state.world.tilesStr);
      if (typeof state.world.ownerStr === 'string') state.world.ownerStr = rleDecode(state.world.ownerStr);
      if (typeof state.world.kingdomStr === 'string') state.world.kingdomStr = rleDecode(state.world.kingdomStr);
    }
    if (state.fog && typeof state.fog === 'object' && typeof state.fog.exploredStr === 'string') {
      state.fog.exploredStr = rleDecode(state.fog.exploredStr);
    }
    return state;
  }

  function parsePayloadEnvelope(parsed) {
    if (!parsed || typeof parsed !== 'object') return null;
    var ver = Number(parsed.version);
    if (ver === SAVE_VERSION || ver === 5) {
      var rawState = decompressStateFromStorage(parsed.state);
      var normState = ver === 5 ? migrateV5ToV6(rawState) : rawState;
      if (isValidStateObject(normState)) {
        return {
          version: SAVE_VERSION,
          savedAt: parsed.savedAt || Date.now(),
          meta: parsed.meta || extractSaveMeta(normState, parsed.savedAt),
          state: normState
        };
      }
    } else if (isValidStateObject(parsed)) {
      var directNorm = migrateV5ToV6(decompressStateFromStorage(parsed));
      return {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        meta: extractSaveMeta(directNorm),
        state: directNorm
      };
    }
    return null;
  }

  function buildPayload(state, reason) {
    var now = Date.now();
    var meta = extractSaveMeta(state, now);
    if (reason && meta) meta.reason = String(reason);
    return {
      version: SAVE_VERSION,
      savedAt: now,
      meta: meta,
      state: compressStateForStorage(state)
    };
  }

  function saveToSlot(state, slotId, reason) {
    if (!state || !isValidStateObject(state) || typeof localStorage === 'undefined') {
      return { ok: false, reason: 'Некоректний стан або сховище недоступне.' };
    }
    var isManual = slotId === 'slot_1' || slotId === 'slot_2' || slotId === 'slot_3' ||
      slotId === MANUAL_SLOT_KEYS.slot_1 || slotId === MANUAL_SLOT_KEYS.slot_2 || slotId === MANUAL_SLOT_KEYS.slot_3;
    if (state.ironman && isManual) {
      return {
        ok: false,
        blockedByIronman: true,
        reason: 'У режимі «Залізна воля (Ironman)» ручні збереження заблоковано!'
      };
    }
    var key = resolveSlotKey(slotId);
    if (!key) return { ok: false, reason: 'Невідомий слот збереження.' };
    try {
      var payload = buildPayload(state, reason);
      localStorage.setItem(key, JSON.stringify(payload));
      writeMetaIndexEntry(key, payload.meta);
      return { ok: true, slotId: slotId, key: key, meta: payload.meta };
    } catch (err) {
      warnStorageQuota(err);
      return { ok: false, reason: 'Помилка запису в localStorage (можливо переповнено пам\'ять).' };
    }
  }

  function saveAuto(state, reason) {
    if (!state || typeof localStorage === 'undefined') return false;
    try {
      var payload = buildPayload(state, reason || 'auto');
      var serialized = JSON.stringify(payload);
      var targetKey = state.ironman ? IRONMAN_SAVE_KEY : AUTO_SAVE_KEY;
      localStorage.setItem(targetKey, serialized);
      writeMetaIndexEntry(targetKey, payload.meta);
      // Прибираємо дублікат SAVE_KEY, щоб не витрачати вдвічі більше квоти localStorage
      try { localStorage.removeItem(SAVE_KEY); } catch (_r) {}
      return true;
    } catch (err) {
      warnStorageQuota(err);
      return false;
    }
  }

  function saveGame(state) {
    return saveAuto(state, 'save');
  }

  function loadFromSlot(slotId) {
    if (typeof localStorage === 'undefined') return null;
    var key = resolveSlotKey(slotId);
    if (!key) return null;
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      var env = parsePayloadEnvelope(parsed);
      if (!env || !env.state) return null;
      return ensureStateDefaults(env.state);
    } catch (err) {
      return null;
    }
  }

  function loadGame() {
    if (typeof localStorage === 'undefined') return null;
    try {
      var idx = readMetaIndex();
      var candidates = [AUTO_SAVE_KEY, IRONMAN_SAVE_KEY, SAVE_KEY].filter(function (k) {
        return Boolean(localStorage.getItem(k));
      });
      candidates.sort(function (a, b) {
        var ta = (idx[a] && idx[a].savedAt) || 0;
        var tb = (idx[b] && idx[b].savedAt) || 0;
        return tb - ta;
      });
      for (var i = 0; i < candidates.length; i++) {
        var raw = localStorage.getItem(candidates[i]);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        var env = parsePayloadEnvelope(parsed);
        if (env && env.state) return ensureStateDefaults(env.state);
      }

      // Автоматична міграція зі збереження v5
      var legacyRaw = localStorage.getItem(LEGACY_V5_KEY);
      if (!legacyRaw) return null;
      var legacyParsed = JSON.parse(legacyRaw);
      if (!legacyParsed || legacyParsed.version !== 5 || !legacyParsed.state) return null;
      var migrated = migrateV5ToV6(legacyParsed.state);
      if (!isValidStateObject(migrated)) return null;
      saveGame(migrated);
      return ensureStateDefaults(migrated);
    } catch (err) {
      return null;
    }
  }

  function deleteSlot(slotId) {
    if (typeof localStorage === 'undefined') return false;
    var key = resolveSlotKey(slotId);
    if (!key) return false;
    try {
      localStorage.removeItem(key);
      removeMetaIndexEntry(key);
      if (key === IRONMAN_SAVE_KEY || key === AUTO_SAVE_KEY) {
        var legacyRaw = localStorage.getItem(SAVE_KEY);
        if (legacyRaw) {
          try {
            var lp = JSON.parse(legacyRaw);
            var isLegacyIron = Boolean((lp && lp.meta && lp.meta.ironman) || (lp && lp.state && lp.state.ironman));
            if ((key === IRONMAN_SAVE_KEY && isLegacyIron) || (key === AUTO_SAVE_KEY && !isLegacyIron)) {
              localStorage.removeItem(SAVE_KEY);
            }
          } catch (_le) {
            localStorage.removeItem(SAVE_KEY);
          }
        }
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function listSaveSlots() {
    var defs = [
      { id: 'auto', key: AUTO_SAVE_KEY, label: 'Автозбереження', isAuto: true, isIronman: false },
      { id: 'ironman', key: IRONMAN_SAVE_KEY, label: 'Залізна воля (Ironman)', isAuto: true, isIronman: true },
      { id: 'slot_1', key: MANUAL_SLOT_KEYS.slot_1, label: 'Слот 1', isAuto: false, isIronman: false },
      { id: 'slot_2', key: MANUAL_SLOT_KEYS.slot_2, label: 'Слот 2', isAuto: false, isIronman: false },
      { id: 'slot_3', key: MANUAL_SLOT_KEYS.slot_3, label: 'Слот 3', isAuto: false, isIronman: false }
    ];
    var metaIndex = readMetaIndex();
    return defs.map(function (d) {
      var exists = false;
      var meta = null;
      if (typeof localStorage !== 'undefined') {
        try {
          var raw = localStorage.getItem(d.key);
          if (raw) {
            exists = true;
            if (metaIndex[d.key] && metaIndex[d.key].houseName) {
              meta = metaIndex[d.key];
            } else {
              var parsed = JSON.parse(raw);
              var env = parsePayloadEnvelope(parsed);
              if (env && env.state) {
                meta = env.meta || extractSaveMeta(env.state, env.savedAt);
                writeMetaIndexEntry(d.key, meta);
              } else {
                exists = false;
              }
            }
          } else if (metaIndex[d.key]) {
            removeMetaIndexEntry(d.key);
          }
        } catch (_e) {
          exists = false;
        }
      }
      return {
        id: d.id,
        key: d.key,
        label: d.label,
        isAuto: d.isAuto,
        isIronman: d.isIronman,
        exists: exists,
        meta: meta
      };
    });
  }

  function exportSaveJson(state) {
    if (!state || !isValidStateObject(state)) return null;
    return JSON.stringify({
      app: 'DynastyRPG',
      format: 'dynasty_save',
      version: SAVE_VERSION,
      exportedAt: Date.now(),
      meta: extractSaveMeta(state),
      state: compressStateForStorage(state)
    }, null, 2);
  }

  function importSaveJson(jsonText) {
    if (!jsonText || typeof jsonText !== 'string') {
      return { ok: false, error: 'Файл порожній або має невірний формат.' };
    }
    try {
      var parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Некоректна структура JSON.' };
      }
      if (parsed.version != null && Number(parsed.version) !== SAVE_VERSION && Number(parsed.version) !== 5) {
        return { ok: false, error: 'Несумісна версія збереження (' + parsed.version + '). Очікується v' + SAVE_VERSION + '.' };
      }
      var env = parsePayloadEnvelope(parsed);
      if (!env || !env.state) {
        return { ok: false, error: 'Збереження пошкоджене або бракує ключових даних династії.' };
      }
      var hydrated = ensureStateDefaults(env.state);
      return {
        ok: true,
        version: SAVE_VERSION,
        meta: env.meta || extractSaveMeta(hydrated, env.savedAt),
        state: hydrated
      };
    } catch (err) {
      return { ok: false, error: 'Не вдалося розібрати JSON-файл збереження.' };
    }
  }

  function downloadSaveFile(state) {
    var jsonStr = exportSaveJson(state);
    if (!jsonStr || typeof document === 'undefined' || typeof Blob === 'undefined') return false;
    try {
      var blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'Dynasty_Save.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 250);
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearSave(includeManual) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(LEGACY_V5_KEY);
      localStorage.removeItem(AUTO_SAVE_KEY);
      localStorage.removeItem(IRONMAN_SAVE_KEY);
      removeMetaIndexEntry(AUTO_SAVE_KEY);
      removeMetaIndexEntry(IRONMAN_SAVE_KEY);
      if (includeManual) {
        Object.keys(MANUAL_SLOT_KEYS).forEach(function (k) {
          localStorage.removeItem(MANUAL_SLOT_KEYS[k]);
          removeMetaIndexEntry(MANUAL_SLOT_KEYS[k]);
        });
      }
    } catch (err) {
      // ігнорувати
    }
  }

  function hasSave() {
    if (typeof localStorage === 'undefined') return false;
    if (localStorage.getItem(AUTO_SAVE_KEY) || localStorage.getItem(IRONMAN_SAVE_KEY) || localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_V5_KEY)) {
      return true;
    }
    return Boolean(
      localStorage.getItem(MANUAL_SLOT_KEYS.slot_1) ||
      localStorage.getItem(MANUAL_SLOT_KEYS.slot_2) ||
      localStorage.getItem(MANUAL_SLOT_KEYS.slot_3)
    );
  }

  // --- Налаштування комфорту (темп бою, масштаб моделей та тексту, автопауза) ---
  function clampSettings(raw) {
    var s = raw && typeof raw === 'object' ? raw : {};
    var spd = Number(s.combatSpeed);
    if (spd !== 1 && spd !== 2 && spd !== 3) spd = 1;
    var ms = Number(s.modelScale);
    if (isNaN(ms)) ms = 1.0;
    ms = Math.round(Math.max(0.85, Math.min(1.25, ms)) * 20) / 20;
    var ts = Number(s.textScale);
    if (isNaN(ts)) ts = 1.0;
    ts = Math.round(Math.max(0.90, Math.min(1.20, ts)) * 20) / 20;
    var sap = s.smartAutoPause !== false;
    return {
      combatSpeed: spd,
      modelScale: ms,
      textScale: ts,
      smartAutoPause: sap
    };
  }

  function getSettings() {
    if (typeof localStorage === 'undefined') return clampSettings({});
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      return clampSettings(raw ? JSON.parse(raw) : {});
    } catch (_e) {
      return clampSettings({});
    }
  }

  function applyVisualSettings(settings) {
    var s = clampSettings(settings || getSettings());
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--dg-font-scale', String(s.textScale));
      document.documentElement.style.setProperty('--dg-model-scale', String(s.modelScale));
    }
    return s;
  }

  function setSettings(patch) {
    var current = getSettings();
    var merged = clampSettings(Object.assign({}, current, patch || {}));
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
      } catch (_e) {}
    }
    applyVisualSettings(merged);
    return merged;
  }

  function getModelScale() {
    return getSettings().modelScale;
  }

  function getTextScale() {
    return getSettings().textScale;
  }

  function getSmartAutoPause() {
    return getSettings().smartAutoPause !== false;
  }

  function setSmartAutoPause(enabled) {
    return setSettings({ smartAutoPause: Boolean(enabled) }).smartAutoPause;
  }

  // --- Онбординг ---
  function isOnboardingDone() {
    if (typeof localStorage === 'undefined') return true;
    try {
      return localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch (_e) {
      return false;
    }
  }

  function setOnboardingDone(done) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(ONBOARDING_KEY, done ? '1' : '0');
    } catch (_e) {}
  }

  // --- Зал Слави Династій (делегує в DG.Meta, якщо підключено) ---
  function getHallOfFame() {
    if (DG.Meta && typeof DG.Meta.getHallOfFame === 'function') {
      return DG.Meta.getHallOfFame();
    }
    if (typeof localStorage === 'undefined') return [];
    try {
      var raw = localStorage.getItem(HALL_OF_FAME_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (_e) {
      return [];
    }
  }

  function recordHallOfFame(state, endingReason, extra) {
    if (DG.Meta && typeof DG.Meta.recordHallOfFame === 'function') {
      return DG.Meta.recordHallOfFame(state, endingReason, extra);
    }
    if (!state || typeof localStorage === 'undefined') return null;
    var list = getHallOfFame();
    if (state.hallOfFameId && !((extra && extra.force))) {
      var existing = list.find(function (e) { return e.id === state.hallOfFameId; });
      if (existing) return existing;
    }

    var lord = (state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
    var origId = state.originId || 'noble';
    var origDef = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) ? DG.Data.CAMPAIGN_ORIGINS[origId] : null;
    var daysSurvived = computeDayCount(state);
    var endYear = (state.date && state.date.year) || 1142;
    var yearsSurvived = Math.max(1, endYear - 1142 + 1);
    var totalBattles = 0;
    var totalKills = 0;
    var founderName = (lord && lord.name) || 'Засновник';
    if (Array.isArray(state.chronicle) && state.chronicle.length > 0) {
      var oldest = state.chronicle[state.chronicle.length - 1];
      if (oldest && oldest.name) founderName = oldest.name;
      state.chronicle.forEach(function (c) {
        if (c && c.achievements) {
          totalBattles += c.achievements.battlesWon || 0;
          totalKills += c.achievements.enemiesKilled || 0;
        }
      });
    }
    if (lord && lord.achievements) {
      totalBattles += lord.achievements.battlesWon || 0;
      totalKills += lord.achievements.enemiesKilled || 0;
    }
    var pHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
    var titleStr = (state.crownFaction && state.crownFaction.isKing)
      ? 'Король Династії'
      : (pHouse && pHouse.titleType ? pHouse.titleType : 'Голова Роду');

    var fameVal = Math.floor((state.resources && state.resources.fame) || 0);
    var goldVal = Math.floor((state.resources && state.resources.gold) || 0);
    var isVictory = Boolean((extra && extra.isVictory) || (state.goldenAge && state.goldenAge.active));
    var score = (state.goldenAge && state.goldenAge.finalScore)
      ? state.goldenAge.finalScore
      : Math.round(fameVal * 2 + totalBattles * 25 + daysSurvived * 0.5 + (isVictory ? 500 : 0) + (state.ironman ? 300 : 0));

    var entryId = state.hallOfFameId || ('hof_' + Date.now() + '_' + Math.floor(Math.random() * 10000));
    state.hallOfFameId = entryId;

    var entry = {
      id: entryId,
      houseName: (state.dynasty && state.dynasty.houseName) ? state.dynasty.houseName : 'Невідомий Дім',
      founderName: founderName,
      lastLordName: (lord && lord.name) || founderName,
      originId: origId,
      originName: (origDef && origDef.name) ? origDef.name : origId,
      heraldry: (state.dynasty && state.dynasty.heraldry) ? JSON.parse(JSON.stringify(state.dynasty.heraldry)) : null,
      daysSurvived: daysSurvived,
      yearsSurvived: yearsSurvived,
      endYear: endYear,
      title: titleStr,
      fame: fameVal,
      gold: goldVal,
      battlesWon: totalBattles,
      enemiesKilled: totalKills,
      generations: ((state.chronicle && state.chronicle.length) || 0) + 1,
      ironman: Boolean(state.ironman),
      isVictory: isVictory,
      endingReason: endingReason || (isVictory ? 'Тріумф династії' : 'Згасання роду'),
      score: score,
      recordedAt: Date.now()
    };

    list = list.filter(function (x) { return x && x.id !== entryId; });
    list.unshift(entry);
    list.sort(function (a, b) {
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      return (b.recordedAt || 0) - (a.recordedAt || 0);
    });
    if (list.length > 50) list = list.slice(0, 50);

    try {
      localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(list));
    } catch (_e) {}
    return entry;
  }

  function clearHallOfFame() {
    if (DG.Meta && typeof DG.Meta.clearHallOfFame === 'function') {
      DG.Meta.clearHallOfFame();
      return;
    }
    if (typeof localStorage === 'undefined') return;
    try { localStorage.removeItem(HALL_OF_FAME_KEY); } catch (_e) {}
  }

  DG.Storage = {
    SAVE_VERSION: SAVE_VERSION,
    SAVE_KEY: SAVE_KEY,
    LEGACY_V5_KEY: LEGACY_V5_KEY,
    AUTO_SAVE_KEY: AUTO_SAVE_KEY,
    IRONMAN_SAVE_KEY: IRONMAN_SAVE_KEY,
    MANUAL_SLOT_KEYS: MANUAL_SLOT_KEYS,
    SETTINGS_KEY: SETTINGS_KEY,
    HALL_OF_FAME_KEY: HALL_OF_FAME_KEY,
    ONBOARDING_KEY: ONBOARDING_KEY,
    migrateV5ToV6: migrateV5ToV6,
    isValidStateObject: isValidStateObject,
    extractSaveMeta: extractSaveMeta,
    saveToSlot: saveToSlot,
    saveAuto: saveAuto,
    saveGame: saveGame,
    loadFromSlot: loadFromSlot,
    loadGame: loadGame,
    deleteSlot: deleteSlot,
    listSaveSlots: listSaveSlots,
    exportSaveJson: exportSaveJson,
    importSaveJson: importSaveJson,
    downloadSaveFile: downloadSaveFile,
    clearSave: clearSave,
    hasSave: hasSave,
    getSettings: getSettings,
    setSettings: setSettings,
    applyVisualSettings: applyVisualSettings,
    getModelScale: getModelScale,
    getTextScale: getTextScale,
    getSmartAutoPause: getSmartAutoPause,
    setSmartAutoPause: setSmartAutoPause,
    isOnboardingDone: isOnboardingDone,
    setOnboardingDone: setOnboardingDone,
    getHallOfFame: getHallOfFame,
    recordHallOfFame: recordHallOfFame,
    clearHallOfFame: clearHallOfFame,
    rleEncode: rleEncode,
    rleDecode: rleDecode
  };
})(window.DG = window.DG || {});
