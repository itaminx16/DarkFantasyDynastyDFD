(function (DG) {
  'use strict';

  function ensureSimSchema(state) {
    if (!state) return;
    if (!Array.isArray(state.worldChronicle)) state.worldChronicle = [];
    if (!state.aiDiplomacy || typeof state.aiDiplomacy !== 'object') {
      state.aiDiplomacy = { wars: [], alliances: [], plagues: [] };
    }
    if (!Array.isArray(state.aiDiplomacy.wars)) state.aiDiplomacy.wars = [];
    if (!Array.isArray(state.aiDiplomacy.alliances)) state.aiDiplomacy.alliances = [];
    if (!Array.isArray(state.aiDiplomacy.plagues)) state.aiDiplomacy.plagues = [];
    if (!state.bountySystem || typeof state.bountySystem !== 'object') {
      state.bountySystem = { cooldownDays: 0, activePartyId: null, totalDefeated: 0 };
    }
    if (typeof state.bountySystem.cooldownDays !== 'number') state.bountySystem.cooldownDays = 0;
    if (typeof state.bountySystem.totalDefeated !== 'number') state.bountySystem.totalDefeated = 0;
    if (state.pendingNewsBanner === undefined) state.pendingNewsBanner = null;
    if (state.tournament === undefined) state.tournament = null;
    if (!state.lastTournamentYear) state.lastTournamentYear = 1141;
    if (typeof state.day !== 'number' || state.day < 1) state.day = 1;
    if (typeof state.nextCampEventDay !== 'number') state.nextCampEventDay = state.day + 8;
    if (!state.campEventLastDay || typeof state.campEventLastDay !== 'object') state.campEventLastDay = {};
    if (!state.campBuffs || typeof state.campBuffs !== 'object') state.campBuffs = {};

    if (state.world && Array.isArray(state.world.pois)) {
      state.world.pois.forEach(function (p) {
        if (p.type === 'village') {
          if (typeof p.wood !== 'number') p.wood = 15;
          if (typeof p.ore !== 'number') p.ore = 10;
          if (typeof p.goods !== 'number') p.goods = 25;
          if (typeof p.foodStock !== 'number') p.foodStock = 50;
          if (typeof p.prosperity !== 'number') p.prosperity = 60;
          if (typeof p.raidedDaysLeft !== 'number') p.raidedDaysLeft = p.raidedMonths > 0 ? 18 : 0;
        }
      });
    }

    if (state.world && Array.isArray(state.world.castles)) {
      state.world.castles.forEach(function (c) {
        if (typeof c.prosperity !== 'number') c.prosperity = c.isCapital ? 78 : 65;
      });
    }

    if (Array.isArray(state.houses)) {
      state.houses.forEach(function (h) {
        if (typeof h.kingRelation !== 'number') h.kingRelation = h.isKing ? 100 : 35;
        if (typeof h.prosperity !== 'number') h.prosperity = h.isKing ? 80 : 65;
        if (typeof h.goldTreasury !== 'number') h.goldTreasury = h.isKing ? 420 : 210;
        if (typeof h.raidedByPlayerCount !== 'number') h.raidedByPlayerCount = 0;
        if (typeof h.executedByPlayerCount !== 'number') h.executedByPlayerCount = 0;
        if (h.bloodVendetta === undefined) h.bloodVendetta = false;
      });
    }
    ensureEconomySchema(state);
  }

  function getLocationRegion(world, x, y) {
    var w = (world && world.width) || 300;
    var h = (world && world.height) || 240;
    if (y < h * 0.34) return 'north';
    if (y > h * 0.66) return 'south';
    if (x < w * 0.48) return 'west';
    return 'east';
  }

  function getRegionLabel(region) {
    if (region === 'north') return 'Північ — Залізна Корона';
    if (region === 'south') return 'Південь — Багряне Сонце';
    if (region === 'west') return 'Західне Прикордоння';
    if (region === 'east') return 'Східний Тракт і Пустки';
    return 'Прикордоння';
  }

  function getRegionInfo(world, x, y) {
    var reg = getLocationRegion(world, x, y);
    if (reg === 'north') {
      return { id: 'north', name: 'Північ — Королівство Залізної Корони', taxMult: 1.0, contractMult: 1.0, undergroundMarket: false, desc: 'Дешевші залізна руда та хутро, частіше північні найманці.' };
    }
    if (reg === 'south') {
      return { id: 'south', name: 'Південь — Імперія Багряного Сонця', taxMult: 1.08, contractMult: 1.0, undergroundMarket: false, desc: 'Вигідний збут шовку та вина, але вищі податки й патрулі Інквізиції.' };
    }
    if (reg === 'west') {
      return { id: 'west', name: 'Західне Прикордоння — Князівство Срібних Маршів', taxMult: 1.0, contractMult: 1.20, undergroundMarket: false, desc: 'Буферні землі з частими сутичками; контракти платять +20%.' };
    }
    return { id: 'east', name: 'Східний Тракт та Дикий Кряж — Вільні Міста', taxMult: 0.95, contractMult: 1.05, undergroundMarket: true, desc: 'Зона вільного ринку та підпільних базарів, де приймають навіть темні фракції.' };
  }

  function getLocalBiomeProfile(world, x, y) {
    var reg = getLocationRegion(world, x, y);
    if (!world || !DG.World || !DG.World.getTile) {
      return { region: reg, forestRatio: 0, swampRatio: 0, mountainRatio: 0 };
    }
    var w = world.width || 450;
    var h = world.height || 360;
    var total = 0;
    var forest = 0;
    var swamp = 0;
    var mountain = 0;
    for (var dy = -6; dy <= 6; dy++) {
      for (var dx = -6; dx <= 6; dx++) {
        var nx = Math.max(0, Math.min(w - 1, Math.round(x) + dx));
        var ny = Math.max(0, Math.min(h - 1, Math.round(y) + dy));
        var t = DG.World.getTile(world, nx, ny);
        total += 1;
        if (t === 'FOREST') forest += 1;
        else if (t === 'SWAMP') swamp += 1;
        else if (t === 'MOUNTAIN') mountain += 1;
      }
    }
    return {
      region: reg,
      forestRatio: total ? forest / total : 0,
      swampRatio: total ? swamp / total : 0,
      mountainRatio: total ? mountain / total : 0
    };
  }

  function getRegionalBeastsForLocation(state, loc, opts) {
    var o = opts || {};
    var locType = o.locType || (loc && loc.type) || 'castle';
    var world = state && state.world;
    var x = loc && loc.x != null ? loc.x : 0;
    var y = loc && loc.y != null ? loc.y : 0;
    var bio = getLocalBiomeProfile(world, x, y);

    if (locType === 'black_market') {
      var listBm = ['swamp_toad', 'death_hound'];
      var isNightNow = (DG.World && DG.World.isNight) ? DG.World.isNight(state) : false;
      if (isNightNow || (state && (state.originId === 'vampire' || state.originId === 'necromancer' || state.originId === 'witch'))) {
        listBm.push('vampire_bat');
      }
      return listBm;
    }
    if (locType === 'orc_stronghold') return ['war_boar'];
    if (locType === 'elven_sanctuary') return ['war_falcon'];
    if (locType === 'cursed_haven') return ['death_hound', 'vampire_bat', 'swamp_toad'];
    if (locType === 'black_mire') return ['swamp_toad'];
    if (locType === 'royal_academy') {
      var isCursedOpen = (DG.Roster && DG.Roster.hasCursedInParty && DG.Roster.hasCursedInParty(state)) && !(state && state.party && state.party.disguiseActive);
      return (!isCursedOpen && ((state && state.resources && state.resources.fame) || 0) >= 70) ? ['war_mastiff', 'silver_hound'] : ['war_mastiff'];
    }
    if (locType === 'kennel_falconry') {
      var kf = ['war_hound', 'war_mastiff', 'war_falcon', 'war_boar'];
      if (((state && state.resources && state.resources.fame) || 0) >= 65) kf.push('silver_hound');
      if (canAccessBlackMarket(state)) kf.push('swamp_toad');
      return kf;
    }
    if (locType === 'ranger_camp') return ['war_falcon', 'war_boar'];

    if (locType === 'base') {
      var baseType = o.baseType || '';
      if (baseType === 'dawn_bastion') return ['silver_hound'];
      if (baseType === 'necropolis') return ['death_hound'];
      if (baseType === 'crimson_manor') return ['vampire_bat'];
      if (baseType === 'swamp_hut') return ['swamp_toad'];
      if (baseType === 'wolf_sanctuary' || baseType === 'sacred_grove' || baseType === 'longhouse') return ['war_boar', 'war_falcon'];
      if (baseType === 'castle' || baseType === 'mercenary_camp') return ['war_hound'];
      return [];
    }

    if (locType === 'village') {
      if (bio.swampRatio >= 0.14) return ['swamp_toad'];
      if (bio.region === 'north' || bio.forestRatio >= 0.25) return ['war_falcon', 'war_boar'];
      return ['war_hound'];
    }

    // Звичайні великі міста та замки (без темних звірів і без Срібного хорта Ордену)
    if (bio.swampRatio >= 0.16) return ['war_hound', 'swamp_toad'];
    if (bio.region === 'north' || bio.forestRatio >= 0.28) return ['war_hound', 'war_falcon', 'war_boar'];
    return ['war_hound', 'war_mastiff'];
  }

  function ensureEconomySchema(state) {
    if (!state) return;
    if (!state.cargo || typeof state.cargo !== 'object') state.cargo = {};
    if (!state.contraband || typeof state.contraband !== 'object') state.contraband = {};
    if (!state.blackMarkets || typeof state.blackMarkets !== 'object') state.blackMarkets = {};
    if (!Array.isArray(state.workshops)) state.workshops = [];
    if (!Array.isArray(state.playerCaravans)) state.playerCaravans = [];
    if (state.pendingCaravanAlert === undefined) state.pendingCaravanAlert = null;
    var goods = (DG.Data && DG.Data.TRADE_GOODS) || {};
    var world = state.world;
    if (!world) return;

    function initLocMarket(loc) {
      if (!loc || (loc.marketStock && typeof loc.marketStock === 'object')) return;
      var reg = getLocationRegion(world, loc.x, loc.y);
      var stock = {};
      Object.keys(goods).forEach(function (gid) {
        var g = goods[gid];
        stock[gid] = g.region === reg ? 16 : (reg === 'east' || reg === 'west' || g.region === 'center' ? 7 : 3);
      });
      loc.marketStock = stock;
    }
    (world.castles || []).forEach(initLocMarket);
    (world.pois || []).forEach(function (p) {
      if (p.type === 'village' || p.type === 'crossroads' || p.type === 'dwarf_citadel' || p.type === 'elven_sanctuary' || p.type === 'orc_stronghold' || p.type === 'cursed_haven') {
        initLocMarket(p);
      }
    });
  }

  function getCargoUsed(state) {
    if (!state || !state.cargo) return 0;
    return Object.keys(state.cargo).reduce(function (sum, k) {
      return sum + (Number(state.cargo[k]) || 0);
    }, 0);
  }

  function getCargoCapacity(state) {
    var active = (state && Array.isArray(state.roster)) ? state.roster.length : 1;
    var res = (state && Array.isArray(state.reserve)) ? state.reserve.length : 0;
    return 40 + active * 5 + res * 2;
  }

  function isLocationInCrisisOrWar(state, loc) {
    if (!state) return { active: false, reason: '', mult: 1.0 };
    if (loc && loc.fallenToCrisis) {
      return { active: true, reason: 'Захоплено кризою', mult: 3.8 };
    }
    if (loc && state.activeSiege && state.activeSiege.castleId === loc.id) {
      return { active: true, reason: 'Облога', mult: 3.8 };
    }
    if (loc && (loc.plagueDays || 0) > 0) {
      return { active: true, reason: 'Чума', mult: 3.6 };
    }
    if (state.crisis && state.crisis.active) {
      if (!loc) {
        return { active: true, reason: state.crisis.active === 'great_plague' ? 'Велика Чума' : 'Криза', mult: state.crisis.active === 'great_plague' ? 3.6 : 3.4 };
      }
      if (state.crisis.active === 'great_plague') {
        // Під час Великої Чуми дефіцит діє саме в уражених містах — це дає реальний арбітраж зі здорових земель
        return { active: false, reason: '', mult: 1.0 };
      }
      var hasNearCrisisThreat = (state.world && Array.isArray(state.world.roamingParties) && state.world.roamingParties.some(function (rp) {
        return rp && rp.isCrisis && DG.Utils.dist(rp.x, rp.y, loc.x, loc.y) <= 55;
      })) || (state.world && Array.isArray(state.world.pois) && state.world.pois.some(function (p) {
        return p && p.type === 'village' && ((p.raidedMonths || 0) > 0 || p.underThreat) && DG.Utils.dist(p.x, p.y, loc.x, loc.y) <= 45;
      }));
      if (hasNearCrisisThreat) {
        return { active: true, reason: 'Зона Кризи', mult: 3.4 };
      }
      return { active: false, reason: '', mult: 1.0 };
    }
    if (loc && loc.houseId && Array.isArray(state.houses)) {
      var locHouse = state.houses.find(function (h) { return h.id === loc.houseId; });
      if (locHouse && locHouse.isFeud) {
        return { active: true, reason: 'Ворожнеча', mult: 3.2 };
      }
      if (state.aiDiplomacy && Array.isArray(state.aiDiplomacy.wars) && state.aiDiplomacy.wars.some(function (w) {
        return w.attackerId === loc.houseId || w.defenderId === loc.houseId;
      })) {
        return { active: true, reason: 'Війна Домів', mult: 3.25 };
      }
    }
    if (state.realmDiplomacy && state.realmDiplomacy.status === 'WAR') {
      if (!loc) return { active: true, reason: 'Війна Королівств', mult: 3.2 };
      var nearWarFront = (state.world && Array.isArray(state.world.pois) && state.world.pois.some(function (p) {
        return p && p.type === 'village' && ((p.raidedMonths || 0) > 0 || p.underThreat) && DG.Utils.dist(p.x, p.y, loc.x, loc.y) <= 45;
      })) || (state.world && state.world.height && loc.y >= state.world.height * 0.30 && loc.y <= state.world.height * 0.70);
      if (nearWarFront) {
        return { active: true, reason: 'Прифронтова зона війни', mult: 3.2 };
      }
    }
    return { active: false, reason: '', mult: 1.0 };
  }

  function getScarcityMultiplier(state, loc, keyOrItem) {
    var crisisInfo = isLocationInCrisisOrWar(state, loc);
    if (!crisisInfo.active) return 1.0;
    if (!keyOrItem) return 1.0;
    var isString = typeof keyOrItem === 'string';
    var id = isString ? keyOrItem : (keyOrItem.id || '');
    var isFood = id === 'grain' || id === 'food';
    var isMedical = id === 'bandage' || id === 'witch_elixir' || id === 'alchemical_stim' ||
      (!isString && keyOrItem.isConsumable && (keyOrItem.consumableKind === 'bandage' || keyOrItem.consumableKind === 'witch_elixir'));
    var isSilverWeapon = (!isString && Boolean(keyOrItem.isSilver)) || id.indexOf('silver') !== -1;
    if (isFood || isMedical || isSilverWeapon) {
      return crisisInfo.mult;
    }
    return 1.0;
  }

  function getGoodPrice(state, loc, goodId, isSelling, stockOverride) {
    ensureEconomySchema(state);
    var goods = (DG.Data && DG.Data.TRADE_GOODS) || {};
    var g = goods[goodId];
    if (!g) return 30;
    var reg = loc ? getLocationRegion(state.world, loc.x, loc.y) : 'west';
    var regionMult = 1.0;
    if (g.region === reg) regionMult = (reg === 'north' && (goodId === 'iron_ore' || goodId === 'furs')) ? 0.56 : 0.62;
    else if ((g.region === 'north' && reg === 'south') || (g.region === 'south' && reg === 'north')) regionMult = 1.85;
    else if (reg === 'east') regionMult = isSelling ? 1.15 : 0.94;
    else regionMult = 1.24;

    var curStock = (typeof stockOverride === 'number')
      ? stockOverride
      : ((loc && loc.marketStock && typeof loc.marketStock[goodId] === 'number') ? loc.marketStock[goodId] : 8);
    var stockMult = DG.Utils.clamp(1.22 - Math.min(24, Math.max(0, curStock)) * 0.017, 0.80, 1.22);
    var sInfo = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : null;
    var seasonMult = 1.0;
    if (sInfo && goodId === 'grain') {
      if (sInfo.id === 'autumn') seasonMult = 0.5;
      else if (sInfo.id === 'spring') seasonMult = 1.15;
    }

    var regTax = (!isSelling && reg === 'south') ? 1.08 : 1.0;
    var campDisc = (state.campBuffs && state.campBuffs.merchantDiscountDays > 0 && state.campBuffs.merchantDiscountPct > 0)
      ? state.campBuffs.merchantDiscountPct
      : 0;
    var scarcityMult = getScarcityMultiplier(state, loc, goodId);
    var buyPrice = Math.max(8, Math.round(g.basePrice * regionMult * stockMult * seasonMult * regTax * (1 - campDisc) * scarcityMult));
    if (isSelling) {
      var southLuxBonus = (reg === 'south' && (goodId === 'silk' || goodId === 'wine')) ? 1.15 : 1.0;
      return Math.max(5, Math.round(buyPrice * 0.78 * southLuxBonus * (1 + campDisc)));
    }
    return buyPrice;
  }

  function buyTradeGood(state, loc, goodId, qty) {
    ensureEconomySchema(state);
    var q = Math.max(1, qty || 1);
    var g = DG.Data && DG.Data.TRADE_GOODS && DG.Data.TRADE_GOODS[goodId];
    if (!g || !loc || !loc.marketStock) return { ok: false, message: 'Товар не знайдено.' };
    if ((loc.marketStock[goodId] || 0) < q) return { ok: false, message: 'На ринку бракує цього товару.' };
    if (getCargoUsed(state) + q > getCargoCapacity(state)) return { ok: false, message: 'Обоз переповнений! Продайте частину вантажу.' };
    var unitPrice = getGoodPrice(state, loc, goodId, false);
    var total = unitPrice * q;
    if ((state.resources.gold || 0) < total) return { ok: false, message: 'Потрібно ' + total + ' золота.' };

    state.resources.gold -= total;
    loc.marketStock[goodId] -= q;
    state.cargo[goodId] = (state.cargo[goodId] || 0) + q;
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, total: total, message: 'Куплено ' + g.name + ' x' + q + ' за ' + total + ' зол.' };
  }

  function sellTradeGood(state, loc, goodId, qty) {
    ensureEconomySchema(state);
    var q = Math.max(1, qty || 1);
    var g = DG.Data && DG.Data.TRADE_GOODS && DG.Data.TRADE_GOODS[goodId];
    if (!g || !loc || !loc.marketStock) return { ok: false, message: 'Товар не знайдено.' };
    if ((state.cargo[goodId] || 0) < q) return { ok: false, message: 'У вашому обозі немає цього товару.' };
    var postStock = Math.min(35, (loc.marketStock[goodId] || 0) + q);
    var unitPrice = getGoodPrice(state, loc, goodId, true, postStock);
    var total = unitPrice * q;
    state.resources.gold += total;
    state.cargo[goodId] -= q;
    if (state.cargo[goodId] <= 0) delete state.cargo[goodId];
    loc.marketStock[goodId] = postStock;
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, total: total, message: 'Продано ' + g.name + ' x' + q + ' за +' + total + ' зол.!' };
  }

  function replenishRegionalMarkets(state) {
    ensureEconomySchema(state);
    var goods = (DG.Data && DG.Data.TRADE_GOODS) || {};
    var world = state.world;
    if (!world) return;
    function stepLoc(loc) {
      if (!loc || !loc.marketStock) return;
      var reg = getLocationRegion(world, loc.x, loc.y);
      Object.keys(goods).forEach(function (gid) {
        var target = goods[gid].region === reg ? 16 : (reg === 'center' || goods[gid].region === 'center' ? 7 : 3);
        var cur = loc.marketStock[gid] || 0;
        if (cur < target) loc.marketStock[gid] = Math.min(target, cur + 2);
        else if (cur > target + 4) loc.marketStock[gid] = Math.max(target, cur - 1);
      });
    }
    (world.castles || []).forEach(stepLoc);
    (world.pois || []).forEach(function (p) { if (p.type === 'village' || p.type === 'crossroads') stepLoc(p); });
  }

  var PLAYER_CARAVAN_COST = 350;
  var PLAYER_CARAVAN_MIN_TREASURER = 10;
  var PLAYER_CARAVAN_PAYOUT_DAYS = 10;

  function getTreasurerDiscountMult(state) {
    var mods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : null;
    return (mods && typeof mods.costDiscountMult === 'number') ? mods.costDiscountMult : 1.0;
  }

  function getSupplyFoodQuote(state, loc, kind, house) {
    if (!state || !state.resources) return { ok: false, cost: 25, amount: 0 };
    var sMods = (DG.World && DG.World.getSeasonModifiers) ? DG.World.getSeasonModifiers(state) : { foodPriceMult: 1, villageFoodPriceMult: 1 };
    var discMult = getTreasurerDiscountMult(state);
    var amount = 45;
    var rawCost = 25;
    var stockUsed = 15;
    var hasStock = true;
    var relationOk = true;
    var note = '';

    if (kind === 'home_castle') {
      rawCost = 25;
      amount = 45;
      stockUsed = 0;
    } else if (kind === 'npc_castle') {
      rawCost = 30 * (sMods.foodPriceMult || 1);
      amount = 45;
      stockUsed = 15;
      hasStock = Boolean(house && (house.foodStock || 0) >= 15);
      relationOk = Boolean(!house || (house.relation || 0) >= -50);
      if ((sMods.foodPriceMult || 1) > 1) {
        note = '( +'+ Math.round(((sMods.foodPriceMult || 1) - 1) * 100) + '% весна)';
      }
    } else if (kind === 'village') {
      var witchTax = state.originId === 'witch' ? 1.15 : 1.0;
      rawCost = 20 * (sMods.villageFoodPriceMult || 1) * witchTax;
      amount = 35;
      stockUsed = 15;
      hasStock = Boolean(loc && (loc.foodStock || 0) >= 15);
      if ((sMods.villageFoodPriceMult || 1) < 1) note = '( -50%!)';
      else if ((sMods.villageFoodPriceMult || 1) > 1) note = '( +15%)';
      if (witchTax > 1) note += ' +15% підозра';
    } else if (kind === 'camp') {
      rawCost = 22;
      amount = 30;
      stockUsed = 15;
      hasStock = Boolean(loc && (loc.foodStock || 0) >= 15);
    } else {
      rawCost = 18 * (sMods.foodPriceMult || 1);
      amount = 25;
      stockUsed = 15;
      hasStock = Boolean(loc && (loc.foodStock || 0) >= 15);
    }

    var campDiscF = (state.campBuffs && state.campBuffs.merchantDiscountDays > 0 && state.campBuffs.merchantDiscountPct > 0)
      ? (1 - state.campBuffs.merchantDiscountPct)
      : 1.0;
    var foodScarcity = getScarcityMultiplier(state, loc, 'food');
    var cost = Math.max(5, Math.round(rawCost * discMult * campDiscF * foodScarcity));
    if (foodScarcity > 1) {
      note += '( Дефіцит ×'+ foodScarcity.toFixed(1) + ')';
    }
    if (discMult < 1) {
      note += ' (Скарбник -' + Math.round((1 - discMult) * 100) + '%)';
    }
    var maxFood = state.resources.maxFood || 300;
    var roomForFood = (state.resources.food || 0) < maxFood;
    var canAfford = (state.resources.gold || 0) >= cost;
    var notVampire = state.originId !== 'vampire';
    return {
      ok: Boolean(notVampire && hasStock && relationOk && roomForFood && canAfford),
      kind: kind,
      cost: cost,
      rawCost: Math.round(rawCost),
      discountMult: discMult,
      amount: amount,
      stockUsed: stockUsed,
      hasStock: hasStock,
      relationOk: relationOk,
      roomForFood: roomForFood,
      canAfford: canAfford,
      note: note
    };
  }

  function buySupplies(state, loc, kind, house) {
    if (!state || !state.resources) return { ok: false, message: 'Немає стану гри.' };
    if (state.originId === 'vampire') return { ok: false, message: 'Вампіри не харчуються людським провіантом.' };
    var q = getSupplyFoodQuote(state, loc, kind, house);
    if (!q.relationOk) return { ok: false, message: 'Замок відмовляється продавати припаси ворогам.' };
    if (!q.hasStock) return { ok: false, message: 'У місцевих коморах закінчився запас провіанту.' };
    if (!q.roomForFood) return { ok: false, message: 'Обоз провіанту вже заповнений!' };
    if (!q.canAfford) return { ok: false, message: 'Потрібно ' + q.cost + ' золота.' };

    state.resources.gold -= q.cost;
    var gained = (DG.World && DG.World.addFood) ? DG.World.addFood(state, q.amount) : q.amount;
    if (kind === 'npc_castle' && house) {
      house.foodStock = Math.max(0, (house.foodStock || 0) - q.stockUsed);
      house.relation = DG.Utils.clamp((house.relation || 0) + 2, -100, 100);
    } else if (loc && q.stockUsed > 0) {
      loc.foodStock = Math.max(0, (loc.foodStock || 0) - q.stockUsed);
    }
    if (DG.Audio) DG.Audio.playSfx('coins');
    var locTitle = loc ? loc.name : (house ? house.name : 'Табір');
    var msg = 'Закуплено ' + gained + ' од. провіанту у «' + locTitle + '» за ' + q.cost + ' зол.';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, gained: gained, cost: q.cost, discountMult: q.discountMult, message: msg };
  }

  function getMarketItemPrice(state, itemId, opts) {
    var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    if (!it) return 0;
    var o = opts || {};
    var cMult = (it.isConsumable && DG.Stronghold && DG.Stronghold.getConsumableCostMult) ? DG.Stronghold.getConsumableCostMult(state) : 1.0;
    var taxMult = o.taxMult || 1.0;
    var discMult = getTreasurerDiscountMult(state);
    var campDiscM = (state.campBuffs && state.campBuffs.merchantDiscountDays > 0 && state.campBuffs.merchantDiscountPct > 0)
      ? (1 - state.campBuffs.merchantDiscountPct)
      : 1.0;
    var scarcityMult = getScarcityMultiplier(state, o.loc || null, it);
    var effMult = Math.max(0.45, cMult * taxMult * discMult * campDiscM) * scarcityMult;
    return Math.max(5, Math.round((it.price || 50) * effMult));
  }

  function buyMarketItem(state, itemId, opts) {
    var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    if (!it) return { ok: false, message: 'Предмет не знайдено.' };
    if ((state.armory || []).length >= 48) return { ok: false, message: 'Обоз загону заповнений (48/48)!' };
    var price = getMarketItemPrice(state, itemId, opts);
    if ((state.resources.gold || 0) < price) return { ok: false, message: 'Потрібно ' + price + ' золота.' };
    state.resources.gold -= price;
    state.armory.push(itemId);
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, cost: price, item: it, message: 'Придбано: ' + it.name + ' за ' + price + ' зол. (в обоз).' };
  }

  function canDispatchPlayerCaravan(state) {
    ensureEconomySchema(state);
    if (!state || !state.world) return { ok: false, reason: 'Немає даних світу.', activeCount: 0, maxCount: 0, treasurerSkill: 0 };
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { treasurerSkill: 0 };
    var trSkill = cMods.treasurerSkill || 0;
    var wsCount = (state.workshops || []).length;
    var active = (state.world.roamingParties || []).filter(function (rp) { return rp.kind === 'player_caravan'; }).length;
    var maxCount = Math.min(3, Math.max(1, wsCount));
    if (wsCount < 1) {
      return { ok: false, reason: 'Потрібна хоча б 1 власна майстерня в селі чи замку.', activeCount: active, maxCount: 0, treasurerSkill: trSkill };
    }
    if (trSkill < PLAYER_CARAVAN_MIN_TREASURER) {
      return { ok: false, reason: 'Потрібен Скарбник у Таємній Раді з навичкою ≥ ' + PLAYER_CARAVAN_MIN_TREASURER + ' (зараз ' + trSkill + ').', activeCount: active, maxCount: maxCount, treasurerSkill: trSkill };
    }
    if (active >= maxCount) {
      return { ok: false, reason: 'Досягнуто ліміту власних караванів (' + active + '/' + maxCount + ').', activeCount: active, maxCount: maxCount, treasurerSkill: trSkill };
    }
    if ((state.world.castles || []).length < 2) {
      return { ok: false, reason: 'Потрібно щонайменше 2 замки на континенті.', activeCount: active, maxCount: maxCount, treasurerSkill: trSkill };
    }
    if ((state.resources.gold || 0) < PLAYER_CARAVAN_COST) {
      return { ok: false, reason: 'Для спорядження каравану потрібно ' + PLAYER_CARAVAN_COST + ' золота.', activeCount: active, maxCount: maxCount, treasurerSkill: trSkill };
    }
    return { ok: true, reason: '', activeCount: active, maxCount: maxCount, treasurerSkill: trSkill };
  }

  function computeEscortPower(state, escortIds) {
    if (!state || !Array.isArray(escortIds) || !escortIds.length) return 0;
    var res = state.reserve || [];
    return escortIds.reduce(function (sum, fid) {
      var f = res.find(function (x) { return x && x.id === fid && (x.hp == null || x.hp > 0); });
      if (!f) return sum;
      return sum + (f.level || 1) * 14 + Math.round((f.meleeSkill || 50) * 0.45);
    }, 0);
  }

  function releaseCaravanEscorts(state, caravanId, woundedPenalty) {
    if (!state || !Array.isArray(state.reserve)) return 0;
    var count = 0;
    state.reserve.forEach(function (f) {
      if (f && f.caravanEscortId === caravanId) {
        f.caravanEscortId = null;
        if (woundedPenalty) {
          f.hp = Math.max(5, Math.round((f.maxHp || 60) * 0.4));
        }
        count += 1;
      }
    });
    return count;
  }

  function assignCaravanEscort(state, caravanId, fighterIds) {
    ensureEconomySchema(state);
    if (!state || !state.world || !Array.isArray(state.reserve)) return { ok: false, message: 'Немає резерву.' };
    var rp = (state.world.roamingParties || []).find(function (p) { return p && p.id === caravanId && p.kind === 'player_caravan'; });
    if (!rp) return { ok: false, message: 'Караван не знайдено.' };
    releaseCaravanEscorts(state, caravanId, false);
    var ids = Array.isArray(fighterIds) ? fighterIds.slice(0, 3) : [];
    var assigned = [];
    ids.forEach(function (fid) {
      var f = state.reserve.find(function (x) { return x && x.id === fid && !x.caravanEscortId && (x.hp == null || x.hp > 0); });
      if (f) {
        f.caravanEscortId = rp.id;
        assigned.push(f.id);
      }
    });
    rp.escortIds = assigned;
    rp.escortPower = computeEscortPower(state, assigned);
    var rec = (state.playerCaravans || []).find(function (c) { return c.id === rp.id; });
    if (rec) rec.escortIds = assigned.slice();
    return {
      ok: true,
      escortIds: assigned,
      escortPower: rp.escortPower,
      message: assigned.length ? ('Каравану «'+ rp.name + '» призначено охорону ('+ assigned.length + ' бійців із резерву, міць: '+ rp.escortPower + ').') : 'Охорону каравану знято.'
    };
  }

  function createPlayerCaravan(state, srcCastleId, destCastleId, escortIds) {
    var chk = canDispatchPlayerCaravan(state);
    if (!chk.ok) return { ok: false, message: chk.reason };
    var castles = state.world.castles || [];
    var ws = state.workshops[0];
    var srcC = (srcCastleId && castles.find(function (c) { return c.id === srcCastleId; }))
      || (ws && castles.find(function (c) { return c.id === ws.locId; }))
      || castles[0];
    var destC = (destCastleId && castles.find(function (c) { return c.id === destCastleId && c.id !== srcC.id; }))
      || castles.filter(function (c) { return c.id !== srcC.id; }).sort(function (a, b) {
        return DG.Utils.dist(b.x, b.y, srcC.x, srcC.y) - DG.Utils.dist(a.x, a.y, srcC.x, srcC.y);
      })[0];
    if (!srcC || !destC || srcC.id === destC.id) {
      return { ok: false, message: 'Оберіть два різні замки для маршруту каравану.' };
    }

    state.resources.gold -= PLAYER_CARAVAN_COST;
    var cPath = (DG.World && DG.World.findRoadPath)
      ? DG.World.findRoadPath(state.world, { x: srcC.x, y: srcC.y }, { x: destC.x, y: destC.y })
      : [];
    if (cPath.length > 1) cPath.shift();
    var pHouse = state.houses.find(function (h) { return h.isPlayer; }) || { id: state.dynasty.playerHouseId, name: state.dynasty.houseName, heraldry: state.dynasty.heraldry };
    var rp = DG.World.createRoamingParty({
      kind: 'player_caravan',
      hostile: false,
      isPlayerCaravan: true,
      name: 'Караван Дому «' + pHouse.name + '»',
      houseId: pHouse.id,
      heraldryColor: (pHouse.heraldry && pHouse.heraldry.primary) || '#d4af37',
      tier: 2,
      x: srcC.x,
      y: srcC.y,
      srcCastleId: srcC.id,
      destCastleId: destC.id,
      targetX: destC.x,
      targetY: destC.y,
      path: cPath,
      _pathGoalX: destC.x,
      _pathGoalY: destC.y,
      state: 'travel',
      daysUntilPayout: PLAYER_CARAVAN_PAYOUT_DAYS,
      underAttack: false,
      rescueDaysLeft: 0,
      attackerInfo: null,
      cargoGold: 75,
      cargoFood: 20
    });
    rp.escortIds = [];
    rp.escortPower = 0;
    state.world.roamingParties.push(rp);
    state.playerCaravans.push({ id: rp.id, srcCastleId: srcC.id, destCastleId: destC.id, srcName: srcC.name, destName: destC.name, escortIds: [] });

    if (Array.isArray(escortIds) && escortIds.length) {
      assignCaravanEscort(state, rp.id, escortIds);
    }

    if (DG.Audio) DG.Audio.playSfx('coins');
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('trade_baron', state);
    }
    var escTxt = (rp.escortIds && rp.escortIds.length) ? (', охорона: ' + rp.escortIds.length + ' бійців') : '';
    var msg = 'Споряджено торговий караван Дому між «'+ srcC.name + '» та «'+ destC.name + '» (-'+ PLAYER_CARAVAN_COST + ' зол., прибуток кожні 10 дн.'+ escTxt + ')!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, caravan: rp, message: msg };
  }

  var BLACK_MARKET_GOODS = {
    blood_vials: { id: 'blood_vials', name: 'Флакони Багряної Крові', basePrice: 95, sellPrice: 165, icon: 'blood' },
    plague_poisons: { id: 'plague_poisons', name: 'Заборонені отрути', basePrice: 85, sellPrice: 150, icon: 'maester' },
    cursed_relics: { id: 'cursed_relics', name: 'Прокляті трофеї', basePrice: 110, sellPrice: 195, icon: 'bestiary' }
  };

  function canAccessBlackMarket(state) {
    if (!state) return false;
    var illicitOrigins = ['vampire', 'plague_doctor', 'deserters', 'necromancer', 'witch', 'werewolf', 'cursed_knight'];
    if (illicitOrigins.indexOf(state.originId) !== -1) return true;
    if ((state.darkExposure || 0) > 0) return true;
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : null;
    if (cMods && (cMods.intrigueBonus || 0) >= 3) return true;
    return false;
  }

  function getBlackMarketRaidRisk(state, castleId) {
    ensureEconomySchema(state);
    var stall = state.blackMarkets[castleId] || { heat: 10 };
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : null;
    var spyBonus = cMods ? (cMods.intrigueBonus || 0) : 0;
    var cloak = Boolean(state.party && state.party.disguiseActive);
    return Number(DG.Utils.clamp(0.18 + (stall.heat || 10) * 0.005 - spyBonus * 0.015 - (cloak ? 0.08 : 0), 0.05, 0.75).toFixed(2));
  }

  function openBlackMarketStall(state, castleId) {
    ensureEconomySchema(state);
    if (!canAccessBlackMarket(state)) {
      return { ok: false, message: 'Підпільні притони довіряють лише темним орденам, дезертирам, вампірам, чумним лікарям або майстерним шпигунам.' };
    }
    if (state.blackMarkets[castleId]) {
      return { ok: true, stall: state.blackMarkets[castleId], message: 'Ваша таємна ятка тут уже діє.' };
    }
    var cost = 180;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно 180 золота для підкупу наглядача Чорного ринку.' };
    }
    state.resources.gold -= cost;
    state.blackMarkets[castleId] = {
      castleId: castleId,
      openedDay: state.day || 1,
      heat: 10,
      raids: 0
    };
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'У катакомбах під містом відкрито таємну ятку Чорного ринку (-180 зол.)!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, stall: state.blackMarkets[castleId], message: msg };
  }

  function tradeBlackMarket(state, castleId, goodId, mode, qty, rng) {
    ensureEconomySchema(state);
    var r = rng || Math.random;
    var g = BLACK_MARKET_GOODS[goodId];
    if (!g) return { ok: false, message: 'Невідомий товар Чорного ринку.' };
    var stall = state.blackMarkets[castleId];
    if (!stall) return { ok: false, message: 'Спершу відкрийте ятку Чорного ринку в цьому місті.' };
    var q = Math.max(1, qty || 1);
    var m = mode || 'sell';
    var risk = getBlackMarketRaidRisk(state, castleId);
    var totalGold = 0;

    if (m === 'buy') {
      totalGold = g.basePrice * q;
      if ((state.resources.gold || 0) < totalGold) {
        return { ok: false, message: 'Потрібно ' + totalGold + ' золота.' };
      }
      state.resources.gold -= totalGold;
      state.contraband[goodId] = (state.contraband[goodId] || 0) + q;
    } else {
      var stock = state.contraband[goodId] || 0;
      if (stock < q) {
        // Автоконвертація темних трофеїв або запасів крові при збуті
        if (goodId === 'cursed_relics' && state.trophies && (state.trophies.cursed_bone || 0) >= q) {
          state.trophies.cursed_bone -= q;
          stock = q;
        } else if (goodId === 'blood_vials' && state.originId === 'vampire' && (state.resources.blood || 0) >= q * 20) {
          state.resources.blood -= q * 20;
          stock = q;
        } else {
          return { ok: false, message: 'У таємному обозі бракує контрабанди «' + g.name + '».' };
        }
      } else {
        state.contraband[goodId] = stock - q;
      }
      totalGold = g.sellPrice * q;
      state.resources.gold += totalGold;
    }

    stall.heat = Math.min(80, (stall.heat || 10) + 6);
    var raided = r() < risk;
    var fine = 0;
    if (raided) {
      stall.raids = (stall.raids || 0) + 1;
      stall.heat = Math.min(90, stall.heat + 12);
      fine = Math.min(state.resources.gold || 0, m === 'sell' ? Math.round(totalGold * 0.40) : 85);
      state.resources.gold = Math.max(0, (state.resources.gold || 0) - fine);
      var castleObj = (state.world && state.world.castles) ? state.world.castles.find(function (c) { return c.id === castleId; }) : null;
      if (castleObj && castleObj.houseId && DG.Dynasty && DG.Dynasty.changeRelation) {
        DG.Dynasty.changeRelation(state, castleObj.houseId, -15);
      }
      if (DG.World && DG.World.exposeDarkNature) {
        DG.World.exposeDarkNature(state, 1, 'облава міської варти на Чорному ринку');
      }
      var rMsg = 'ОБЛАВА ВАРТИ на Чорному ринку! Конфісковано '+ fine + ' зол., стосунки з місцевим Домом -15!';
      if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, rMsg, 'danger');
      return { ok: true, raided: true, fine: fine, totalGold: totalGold, risk: risk, message: rMsg };
    }

    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = m === 'buy'
      ? ('Придбано контрабанду «'+ g.name + '» x'+ q + ' за '+ totalGold + ' зол.')
      : ('Збуто «'+ g.name + '» x'+ q + ' на Чорному ринку за +'+ totalGold + ' зол.!');
    return { ok: true, raided: false, fine: 0, totalGold: totalGold, risk: risk, message: msg };
  }

  function getAverageWarbandLevel(state) {
    if (!state || !Array.isArray(state.roster) || !state.roster.length) return 1;
    var sum = state.roster.reduce(function (acc, f) { return acc + (Number(f.level) || 1); }, 0);
    return Math.max(1, Math.round(sum / state.roster.length));
  }

  function trySpawnBountyHunter(state, forcedHouse, rng) {
    if (!state || !state.world || !Array.isArray(state.houses)) return null;
    ensureSimSchema(state);
    var r = rng || Math.random;
    var parties = state.world.roamingParties || [];
    if (parties.some(function (rp) { return rp.kind === 'bounty_hunter'; })) return null;
    if ((state.bountySystem.cooldownDays || 0) > 0) return null;

    var house = (forcedHouse && !forcedHouse.isPlayer && forcedHouse.bloodVendetta)
      ? forcedHouse
      : state.houses.find(function (h) { return !h.isPlayer && h.bloodVendetta; });
    if (!house) return null;

    var srcCastle = (state.world.castles || []).find(function (c) { return c.houseId === house.id; }) || (state.world.castles && state.world.castles[0]);
    var sx = srcCastle ? srcCastle.x : Math.max(12, Math.min(state.world.width - 13, (state.party.tileX || 100) + 18));
    var sy = srcCastle ? srcCastle.y : Math.max(12, Math.min(state.world.height - 13, (state.party.tileY || 80) + 14));
    var capLvl = Math.max(2, getAverageWarbandLevel(state) + 1);
    var perks = ['bounty_executioner', 'bounty_tracker', 'bounty_duelist'];
    var pickedPerk = DG.Utils.pick(perks, r);
    var baseName = (DG.Data && DG.Data.MALE_NAMES) ? DG.Utils.pick(DG.Data.MALE_NAMES, r) : 'Ворон';
    var capName = 'Капітан ' + baseName + ' «Мисливець за Головами»';

    var hunter = DG.World.createRoamingParty({
      kind: 'bounty_hunter',
      hostile: true,
      name: 'Мисливці за Головами («' + house.name + '»)',
      houseId: house.id,
      bountyContractHouseId: house.id,
      commanderName: capName,
      captainLevel: capLvl,
      uniquePerk: pickedPerk,
      heraldryColor: (house.heraldry && house.heraldry.primary) || '#8a1c1c',
      tier: DG.Utils.clamp(Math.ceil(capLvl / 2), 2, 3),
      x: sx,
      y: sy,
      targetX: state.party ? state.party.tileX : sx,
      targetY: state.party ? state.party.tileY : sy,
      state: 'hunt',
      cargoGold: 120 + capLvl * 25
    });
    parties.push(hunter);
    state.bountySystem.activePartyId = hunter.id;
    pushWorldNews(
      state,
      'Дім «'+ house.name + '» призначив нагороду за вашу голову! В похід вийшов '+ capName + '(Рів. '+ capLvl + ').',
      house.castleName || house.name,
      'danger',
      true
    );
    return hunter;
  }

  function buildWorkshop(state, locId, typeId) {
    ensureEconomySchema(state);
    if (state && state.originId === 'leshy') {
      return { ok: false, message: 'Дух Древньої Пущі не будує міських майстерень — пробуджуйте Священні Гаї в лісах!' };
    }
    var wt = DG.Data && DG.Data.WORKSHOP_TYPES && DG.Data.WORKSHOP_TYPES[typeId];
    if (!wt) return { ok: false, message: 'Невідомий тип майстерні.' };
    var loc = (state.world.castles || []).find(function (c) { return c.id === locId && c.houseId === state.dynasty.playerHouseId; })
      || (state.world.pois || []).find(function (p) { return p.id === locId && p.type === 'village' && p.houseId === state.dynasty.playerHouseId; });
    if (!loc) return { ok: false, message: 'Майстерні можна будувати лише у власних замках та селах!' };
    if (state.workshops.some(function (w) { return w.locId === locId && w.typeId === typeId; })) {
      return { ok: false, message: 'Така майстерня тут уже працює.' };
    }
    if ((state.resources.gold || 0) < wt.cost) return { ok: false, message: 'Потрібно ' + wt.cost + ' золота.' };
    state.resources.gold -= wt.cost;
    var reg = getLocationRegion(state.world, loc.x, loc.y);
    var entry = {
      id: DG.Utils.nextId('ws'),
      locId: loc.id,
      locName: loc.name,
      typeId: typeId,
      region: reg,
      builtYear: state.date ? state.date.year : 1142
    };
    state.workshops.push(entry);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'У «' + loc.name + '» відкрито майстерню «' + wt.name + '» (+' + wt.weeklyBaseGold + ' зол./тиждень)!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, workshop: entry, message: msg };
  }

  function processWeeklyWorkshops(state) {
    ensureEconomySchema(state);
    if (!state.workshops || !state.workshops.length) return 0;
    var sInfo = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : null;
    var totalGold = 0;
    state.workshops.forEach(function (w) {
      var wt = DG.Data && DG.Data.WORKSHOP_TYPES && DG.Data.WORKSHOP_TYPES[w.typeId];
      if (!wt) return;
      var loc = (state.world.castles || []).find(function (c) { return c.id === w.locId; })
        || (state.world.pois || []).find(function (p) { return p.id === w.locId; });
      if (!loc || loc.houseId !== state.dynasty.playerHouseId) return;
      if ((loc.raidedMonths || 0) > 0) return;
      var prospMult = 0.75 + ((loc.prosperity || 65) / 100) * 0.55;
      var autMult = (sInfo && sInfo.id === 'autumn') ? 1.2 : 1.0;
      totalGold += Math.round(wt.weeklyBaseGold * prospMult * autMult);
    });
    if (totalGold > 0) {
      state.resources.gold += totalGold;
      DG.Dynasty.addEventLog(state, 'Тижневий прибуток власних майстерень ('+ state.workshops.length + '): +'+ totalGold + ' золота!', 'good');
    }
    return totalGold;
  }

  function pushWorldNews(state, headline, region, kind, isMajor) {
    ensureSimSchema(state);
    var entry = {
      date: DG.Utils.formatDate(state.date),
      year: state.date ? state.date.year : 1142,
      region: region || 'Континент',
      kind: kind || 'normal',
      headline: headline
    };
    state.worldChronicle.unshift(entry);
    if (state.worldChronicle.length > 80) state.worldChronicle.length = 80;
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '[' + entry.region + '] ' + headline, kind === 'danger' ? 'danger' : (kind === 'dynasty' ? 'dynasty' : 'normal'));
    }
    if (isMajor) {
      state.pendingNewsBanner = entry;
    }
    return entry;
  }

  function areAiHousesAllied(state, idA, idB) {
    ensureSimSchema(state);
    return state.aiDiplomacy.alliances.some(function (al) {
      return (al.a === idA && al.b === idB) || (al.a === idB && al.b === idA);
    });
  }

  function areAiHousesAtWar(state, idA, idB) {
    ensureSimSchema(state);
    return state.aiDiplomacy.wars.some(function (w) {
      return (w.attackerId === idA && w.defenderId === idB) || (w.attackerId === idB && w.defenderId === idA);
    });
  }

  function startTournament(state, capitalCastle, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    var capitals = (state.world && state.world.castles ? state.world.castles : []).filter(function (c) { return c.isCapital; });
    var cap = capitalCastle || (capitals.length ? DG.Utils.pick(capitals, r) : (state.world && state.world.castles && state.world.castles[0]));
    if (!cap) return null;
    var hostHouse = state.houses.find(function (h) { return h.id === cap.houseId; });
    state.tournament = {
      castleId: cap.id,
      castleName: cap.name,
      houseId: cap.houseId,
      daysLeft: 60,
      playerRound: 1,
      completed: false,
      prizeGold: 450,
      startedYear: state.date ? state.date.year : 1142
    };
    state.lastTournamentYear = state.date ? state.date.year : 1142;
    pushWorldNews(
      state,
      'Оголошено Великий Королівський Турнір у столиці «'+ cap.name + '» (60 днів)! Головний приз — 450 зол. та Турнірний клинок.',
      hostHouse ? hostHouse.name : cap.name,
      'dynasty',
      true
    );
    return state.tournament;
  }

  function tickEconomyDaily(state, rng) {
    if (!state || !state.world || !Array.isArray(state.world.pois)) return;
    ensureSimSchema(state);
    var r = rng || Math.random;
    var world = state.world;
    var parties = world.roamingParties || [];
    var villages = world.pois.filter(function (p) { return p.type === 'village'; });

    if (state.bountySystem) {
      state.bountySystem.cooldownDays = Math.max(0, (state.bountySystem.cooldownDays || 0) - 1);
      if (state.bountySystem.activePartyId && !parties.some(function (rp) { return rp.id === state.bountySystem.activePartyId; })) {
        state.bountySystem.activePartyId = null;
      }
    }

    // Щоденне остигання підозри варти на Чорному ринку
    if (state.blackMarkets && typeof state.blackMarkets === 'object') {
      Object.keys(state.blackMarkets).forEach(function (cid) {
        var stall = state.blackMarkets[cid];
        if (stall && typeof stall.heat === 'number' && stall.heat > 10) {
          stall.heat = Math.max(10, stall.heat - 2);
        }
      });
    }

    // Власні торгові каравани гравця (Гільдія Купців Дому)
    for (var pci = parties.length - 1; pci >= 0; pci--) {
      var pc = parties[pci];
      if (!pc || pc.kind !== 'player_caravan') continue;
      if (pc.underAttack) {
        pc.rescueDaysLeft = Math.max(0, (pc.rescueDaysLeft != null ? pc.rescueDaysLeft : 4) - 1);
        if (pc.rescueDaysLeft <= 0) {
          releaseCaravanEscorts(state, pc.id, true);
          parties.splice(pci, 1);
          state.playerCaravans = (state.playerCaravans || []).filter(function (rec) { return rec.id !== pc.id; });
          if (state.pendingCaravanAlert && state.pendingCaravanAlert.caravanId === pc.id) {
            state.pendingCaravanAlert = null;
          }
          pushWorldNews(state, 'Розбійники розграбували ваш торговий караван — ніхто не встиг на виручку!', 'Торгівля', 'danger', true);
        }
      } else {
        pc.daysUntilPayout = (pc.daysUntilPayout != null ? pc.daysUntilPayout : PLAYER_CARAVAN_PAYOUT_DAYS) - 1;
        if (pc.daysUntilPayout <= 0) {
          pc.daysUntilPayout = PLAYER_CARAVAN_PAYOUT_DAYS;
          var payout = DG.Utils.randInt(45, 80, r);
          state.resources.gold += payout;
          if (DG.Dynasty && DG.Dynasty.addEventLog) {
            DG.Dynasty.addEventLog(state, 'Караван Дому завершив торговий цикл: +'+ payout + ' золота!', 'good');
          }
        }
      }
    }

    if (state.tournament && state.tournament.daysLeft > 0) {
      state.tournament.daysLeft -= 1;
      if (state.tournament.daysLeft <= 0) {
        var tName = state.tournament.castleName || 'Столиця';
        state.tournament = null;
        pushWorldNews(state, 'Королівський Турнір у «' + tName + '» завершився. Глашатаї роз\'їхалися по краю.', tName, 'normal', false);
      }
    }

    villages.forEach(function (v) {
      if ((v.raidedMonths || 0) > 0 || (v.raidedDaysLeft || 0) > 0) {
        if ((v.raidedDaysLeft || 0) <= 0) v.raidedDaysLeft = 18;
        v.raidedDaysLeft -= 1;
        v.raidedMonths = v.raidedDaysLeft > 0 ? Math.max(1, Math.ceil(v.raidedDaysLeft / 30)) : 0;

        // Антикризове відновлення: Король або власник висилає караван відбудови
        var hasRebuild = parties.some(function (rp) { return rp.kind === 'rebuild_caravan' && rp.destPoiId === v.id; });
        var ownerH = state.houses.find(function (h) { return h.id === v.houseId; }) || state.houses.find(function (h) { return h.isKing; });
        var srcCastle = (ownerH && world.castles.find(function (c) { return c.houseId === ownerH.id; })) || world.castles[0];
        var maxRpCap = (DG.World && DG.World.MAX_ROAMING_PARTIES) ? (DG.World.MAX_ROAMING_PARTIES + 2) : 58;
        if (!hasRebuild && srcCastle && parties.length < maxRpCap && r() < 0.25) {
          var rPath = DG.World.findRoadPath ? DG.World.findRoadPath(world, { x: srcCastle.x, y: srcCastle.y }, { x: v.x, y: v.y }) : [];
          if (rPath.length > 1) rPath.shift();
          parties.push(DG.World.createRoamingParty({
            kind: 'rebuild_caravan',
            name: 'Караван відбудови «' + v.name + '»',
            houseId: ownerH ? ownerH.id : null,
            heraldryColor: (ownerH && ownerH.heraldry.primary) || '#8a6d3b',
            tier: 1,
            x: srcCastle.x, y: srcCastle.y,
            homeCastleId: srcCastle.id,
            destPoiId: v.id,
            targetX: v.x, targetY: v.y,
            path: rPath,
            _pathGoalX: v.x, _pathGoalY: v.y,
            state: 'rebuild',
            cargoGold: 25,
            cargoFood: 35
          }));
        }

        if (v.raidedDaysLeft <= 0) {
          v.raidedMonths = 0;
          v.raidedDaysLeft = 0;
          v.underThreat = false;
          v.prosperity = Math.max(42, v.prosperity || 40);
          pushWorldNews(state, 'Село «' + v.name + '» повністю відбудовано завдяки допомозі місцевої влади!', 'Економіка', 'good', false);
        }
        return;
      }

      // Замкнутий цикл виробництва (деревина, руда, провіант, товари)
      var prodMult = (v.prosperity || 60) >= 75 ? 1.3 : 1.0;
      v.wood = Math.min(80, (v.wood || 0) + Math.round(2 * prodMult));
      v.ore = Math.min(60, (v.ore || 0) + 1);
      v.foodStock = Math.min(150, (v.foodStock || 50) + 2);
      v.goods = Math.min(100, (v.goods || 20) + 2);

      if ((v.wood + v.ore) >= 38 && parties.length < 36 && r() < 0.22) {
        var hasTrade = parties.some(function (rp) { return rp.kind === 'trade_caravan' && rp.homePoiId === v.id; });
        var nearestCastle = null;
        var bestD = 9999;
        world.castles.forEach(function (c) {
          var d = DG.Utils.dist(v.x, v.y, c.x, c.y);
          if (d < bestD) { bestD = d; nearestCastle = c; }
        });
        if (!hasTrade && nearestCastle) {
          v.wood = Math.max(0, v.wood - 22);
          v.ore = Math.max(0, v.ore - 12);
          var vh = state.houses.find(function (hh) { return hh.id === v.houseId; }) || state.houses[0];
          var cPath = DG.World.findRoadPath ? DG.World.findRoadPath(world, { x: v.x, y: v.y }, { x: nearestCastle.x, y: nearestCastle.y }) : [];
          if (cPath.length > 1) cPath.shift();
          parties.push(DG.World.createRoamingParty({
            kind: 'trade_caravan',
            name: 'Торговий караван «' + v.name + '»',
            houseId: vh.id,
            heraldryColor: vh.heraldry.primary,
            tier: (v.prosperity || 60) >= 78 ? 2 : 1,
            x: v.x, y: v.y,
            homePoiId: v.id,
            destCastleId: nearestCastle.id,
            targetX: nearestCastle.x, targetY: nearestCastle.y,
            path: cPath,
            _pathGoalX: nearestCastle.x, _pathGoalY: nearestCastle.y,
            state: 'travel',
            cargoGold: 42 + Math.floor((v.prosperity || 60) * 0.45),
            cargoFood: 26
          }));
        }
      }
    });

    tickCampEventsDaily(state, r);
  }

  function tickCampEventsDaily(state, rng) {
    if (!state || !state.party) return null;
    ensureSimSchema(state);
    if ((state.day || 1) < (state.nextCampEventDay || 8)) return null;
    if (state.pendingCampConflict || state.pendingRoadEvent || state.pendingSuccession || state.pendingChildEvent || state.pendingCampAmbush) {
      return null;
    }
    var r = rng || Math.random;
    var picked = (DG.Events && typeof DG.Events.pickCampEvent === 'function')
      ? DG.Events.pickCampEvent(state, r)
      : null;

    if (!picked && DG.Events && typeof DG.Events.pickCampConflict === 'function' && (state.roster || []).length >= 2) {
      picked = DG.Events.pickCampConflict(state, r);
    }
    if (!picked) return null;

    state.pendingCampConflict = picked;
    if (!state.campEventLastDay || typeof state.campEventLastDay !== 'object') state.campEventLastDay = {};
    if (picked.id) state.campEventLastDay[picked.id] = state.day || 1;
    state.nextCampEventDay = (state.day || 1) + DG.Utils.randInt(7, 11, r);
    return picked;
  }

  function succeedAiLord(state, house, reason, rng) {
    var r = rng || Math.random;
    var oldName = house.lord ? house.lord.name : 'Старий лорд';
    var heirs = DG.Dynasty.getHouseHeirs(house);
    var nextLord = heirs.length > 0 ? heirs.shift() : null;
    if (!nextLord) {
      nextLord = DG.Dynasty.createCharacter({
        age: DG.Utils.randInt(20, 32, r),
        currentYear: state.date ? state.date.year : 1142,
        houseId: house.id,
        isRuler: true
      }, r);
    }
    nextLord.isRuler = true;
    house.lord = nextLord;
    // Нові стосунки до гравця залежно від рис спадкоємця
    var traitMod = DG.Dynasty.getTraitRelationBonus(nextLord);
    house.relation = DG.Utils.clamp(Math.round((house.relation || 0) * 0.45 + traitMod + DG.Utils.randInt(-12, 12, r)), -100, 100);
    if (DG.Dynasty.replenishHouseCandidates) {
      DG.Dynasty.replenishHouseCandidates(house, state.date ? state.date.year : 1142, r);
    }
    var titleWord = house.isKing ? 'Король' : 'Князь';
    var traitTxt = (nextLord.traits || []).map(function (tid) { return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : ''; }).filter(Boolean).join(', ');
    var headline = titleWord + ' ' + oldName + ' (Дім «' + house.name + '») ' + (reason || 'помер') + '; владу успадкував ' + nextLord.name + (traitTxt ? ' (' + traitTxt + ')' : '') + '!';
    pushWorldNews(state, headline, house.castleName || house.name, 'dynasty', true);
    return nextLord;
  }

  function tickAiPoliticsMonthly(state, rng) {
    if (!state || !state.houses || !state.world) return;
    ensureSimSchema(state);
    var r = rng || Math.random;
    var aiHouses = state.houses.filter(function (h) { return !h.isPlayer && h.castleId && h.lord; });
    if (aiHouses.length < 2) return;

    // 1. Активні епідемії чуми
    for (var pi = state.aiDiplomacy.plagues.length - 1; pi >= 0; pi--) {
      var pl = state.aiDiplomacy.plagues[pi];
      pl.monthsLeft -= 1;
      (state.world.pois || []).forEach(function (v) {
        if (v.type !== 'village') return;
        var vKIdx = typeof v.kingdomIndex === 'number' ? v.kingdomIndex : (DG.World && DG.World.getKingdomIdx ? DG.World.getKingdomIdx(state.world, v.x, v.y) : 0);
        if (vKIdx === pl.kingdomIndex) {
          v.prosperity = Math.max(20, (v.prosperity || 60) - 4);
        }
      });
      if (pl.monthsLeft <= 0) {
        pushWorldNews(state, 'Епідемія моровиці у регіоні «' + pl.regionName + '» нарешті відступила.', pl.regionName, 'good', false);
        state.aiDiplomacy.plagues.splice(pi, 1);
      }
    }
    if (state.aiDiplomacy.plagues.length === 0 && r() < 0.05) {
      var kIdx = r() < 0.5 ? 0 : 1;
      var kName = (state.kingdoms[kIdx] && state.kingdoms[kIdx].name) || 'Південне Королівство';
      state.aiDiplomacy.plagues.push({ kingdomIndex: kIdx, regionName: kName, monthsLeft: 4 });
      pushWorldNews(state, 'У регіоні «' + kName + '» спалахнула моровиця чуми! Ціни та смертність зростають.', kName, 'danger', true);
    }

    // 2. Смертність лордів ШІ у війнах та від хвороб
    aiHouses.forEach(function (h) {
      var inWar = state.aiDiplomacy.wars.some(function (w) { return w.attackerId === h.id || w.defenderId === h.id; });
      var inPlague = state.aiDiplomacy.plagues.some(function (p) { return p.kingdomIndex === h.kingdomIndex; });
      if ((inWar && r() < 0.04) || (inPlague && r() < 0.03)) {
        succeedAiLord(state, h, inWar ? 'загинув у феодальній війні' : 'став жертвою моровиці', r);
      }
    });

    // 3. Весілля та оборонні союзи між ШІ-домами
    if (r() < 0.25) {
      var h1 = DG.Utils.pick(aiHouses, r);
      var h2 = DG.Utils.pick(aiHouses.filter(function (x) { return x.id !== h1.id && !areAiHousesAtWar(state, h1.id, x.id); }), r);
      if (h1 && h2 && !areAiHousesAllied(state, h1.id, h2.id)) {
        state.aiDiplomacy.alliances.push({ a: h1.id, b: h2.id, sinceYear: state.date.year });
        if (state.aiDiplomacy.alliances.length > 8) state.aiDiplomacy.alliances.shift();
        pushWorldNews(state, 'Доми «' + h1.name + '» та «' + h2.name + '» скріпили династичний союз шлюбом спадкоємців.', 'Дипломатія', 'dynasty', false);
      }
    }

    // 4. Локальні феодальні війни за спірні села + реальний вихід військ на карту
    if (state.aiDiplomacy.wars.length < 2 && r() < 0.24) {
      var att = DG.Utils.pick(aiHouses.filter(function (h) { return !h.isKing; }), r) || aiHouses[0];
      var candidates = aiHouses.filter(function (h) { return h.id !== att.id && !areAiHousesAllied(state, att.id, h.id) && !areAiHousesAtWar(state, att.id, h.id); });
      var def = candidates.length ? DG.Utils.pick(candidates, r) : null;
      var defVillages = def ? (state.world.pois || []).filter(function (p) { return p.type === 'village' && p.houseId === def.id; }) : [];
      var attCastle = att ? state.world.castles.find(function (c) { return c.houseId === att.id; }) : null;
      if (att && def && defVillages.length && attCastle) {
        var targetVil = DG.Utils.pick(defVillages, r);
        state.aiDiplomacy.wars.push({ attackerId: att.id, defenderId: def.id, targetPoiId: targetVil.id, startYear: state.date.year, monthsLeft: 8 });
        state.world.roamingParties.push(DG.World.createRoamingParty({
          kind: 'house_war_army',
          name: 'Дружина Дому «' + att.name + '»',
          houseId: att.id,
          heraldryColor: att.heraldry.primary,
          tier: 2,
          x: attCastle.x, y: attCastle.y,
          homeCastleId: attCastle.id,
          destPoiId: targetVil.id,
          targetX: targetVil.x, targetY: targetVil.y,
          state: 'siege',
          cargoGold: 75,
          cargoFood: 35
        }));
        pushWorldNews(state, 'Дім «' + att.name + '» оголосив війну Дому «' + def.name + '» і рушив військом на село «' + targetVil.name + '»!', att.castleName || 'Континент', 'danger', true);
      }
    }

    for (var wi = state.aiDiplomacy.wars.length - 1; wi >= 0; wi--) {
      state.aiDiplomacy.wars[wi].monthsLeft -= 1;
      if (state.aiDiplomacy.wars[wi].monthsLeft <= 0) {
        var wEnded = state.aiDiplomacy.wars.splice(wi, 1)[0];
        var ha = state.houses.find(function (h) { return h.id === wEnded.attackerId; });
        var hb = state.houses.find(function (h) { return h.id === wEnded.defenderId; });
        if (ha && hb) pushWorldNews(state, 'Між Домами «' + ha.name + '» та «' + hb.name + '» укладено тимчасовий мир.', 'Дипломатія', 'normal', false);
      }
    }

    // 5. Внутрішні заколоти в бідних селах & захоплення покинутих веж розбійниками
    var poorVillages = (state.world.pois || []).filter(function (p) { return p.type === 'village' && ((p.prosperity || 60) < 38 || (p.raidedMonths || 0) > 0); });
    if (poorVillages.length && state.world.roamingParties.length < 36 && r() < 0.14) {
      var pv = DG.Utils.pick(poorVillages, r);
      state.world.roamingParties.push(DG.World.createRoamingParty({
        kind: 'peasant_rebels',
        name: 'Бунтівники з «' + pv.name + '»',
        houseId: pv.houseId,
        heraldryColor: '#7a4228',
        tier: 1,
        x: pv.x, y: pv.y,
        homePoiId: pv.id,
        targetX: pv.x + DG.Utils.randInt(-10, 10, r),
        targetY: pv.y + DG.Utils.randInt(-10, 10, r),
        state: 'patrol',
        cargoGold: 20
      }));
      pushWorldNews(state, 'У збіднілому селі «' + pv.name + '» спалахнув селянський бунт!', pv.name, 'danger', false);
    }

    var ruinsList = (state.world.pois || []).filter(function (p) { return p.type === 'ruins'; });
    var strongCamps = (state.world.pois || []).filter(function (p) { return p.type === 'bandit_camp' && (p.tier || 1) >= 2; });
    if (ruinsList.length && strongCamps.length && r() < 0.14) {
      var ruinedTower = DG.Utils.pick(ruinsList, r);
      ruinedTower.type = 'bandit_camp';
      ruinedTower.name = 'Вежа Ватажка (' + ruinedTower.name + ')';
      ruinedTower.tier = 2;
      ruinedTower.resources = 45;
      pushWorldNews(state, 'Розбійницький ватажок захопив покинуту твердиню «' + ruinedTower.name + '»!', 'Полісся', 'danger', true);
    }

    // 6. Періодичний Королівський Турнір (влітку трапляється значно частіше)
    var curYear = state.date ? state.date.year : 1142;
    var tSeason = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : null;
    var tMult = (tSeason && tSeason.tournamentMult) ? tSeason.tournamentMult : 1.0;
    var minYearsGap = tMult >= 2 ? 1 : 2;
    var tRollChance = Math.min(0.85, 0.28 * tMult);
    if (!state.tournament && (curYear - (state.lastTournamentYear || 1141)) >= minYearsGap && (r() < tRollChance || (curYear - (state.lastTournamentYear || 1141)) >= 3)) {
      startTournament(state, null, r);
    }

    // 7. Немезида: спавн Мисливців за Головами при активній Кровній помсті
    if (r() < 0.65) {
      trySpawnBountyHunter(state, null, r);
    }
  }

  function handleSimArrival(state, rp, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    var world = state.world;

    if (rp.kind === 'rebuild_caravan') {
      var vil = (world.pois || []).find(function (p) { return p.id === rp.destPoiId; });
      if (vil) {
        vil.raidedMonths = 0;
        vil.raidedDaysLeft = 0;
        vil.underThreat = false;
        vil.prosperity = Math.min(85, Math.max(45, (vil.prosperity || 40) + 16));
        pushWorldNews(state, 'Караван відбудови прибув у село «' + vil.name + '» — торгівля відновлена!', vil.name, 'good', false);
      }
      return true;
    }

    if (rp.kind === 'house_war_army') {
      var tVil = (world.pois || []).find(function (p) { return p.id === rp.destPoiId && p.type === 'village'; });
      var attHouse = state.houses.find(function (h) { return h.id === rp.houseId; });
      if (tVil && attHouse && tVil.houseId !== attHouse.id) {
        var oldHouse = state.houses.find(function (h) { return h.id === tVil.houseId; });
        var oldName = oldHouse ? oldHouse.name : 'попередніх господарів';
        if (r() < 0.72) {
          DG.World.transferVillageOwnership(state, tVil.id, attHouse.id);
          if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
          pushWorldNews(state, 'Дім «' + attHouse.name + '» здобув і приєднав село «' + tVil.name + '» (колишнє володіння «' + oldName + '»)!', tVil.name, 'dynasty', true);
        } else {
          tVil.prosperity = Math.max(25, (tVil.prosperity || 60) - 10);
          pushWorldNews(state, 'Гарнізон «' + oldName + '» відбив штурм військ Дому «' + attHouse.name + '» під «' + tVil.name + '»!', tVil.name, 'normal', false);
        }
      }
      return true;
    }

    return false;
  }

  function resolveAiSkirmish(state, a, b) {
    if (!a || !b) return false;
    if (a.kind === 'house_war_army' && b.houseId && b.houseId !== a.houseId && (areAiHousesAtWar(state, a.houseId, b.houseId) || b.hostile)) {
      return true;
    }
    return false;
  }

  DG.WorldSim = {
    PLAYER_CARAVAN_COST: PLAYER_CARAVAN_COST,
    PLAYER_CARAVAN_MIN_TREASURER: PLAYER_CARAVAN_MIN_TREASURER,
    PLAYER_CARAVAN_PAYOUT_DAYS: PLAYER_CARAVAN_PAYOUT_DAYS,
    BLACK_MARKET_GOODS: BLACK_MARKET_GOODS,
    isLocationInCrisisOrWar: isLocationInCrisisOrWar,
    getScarcityMultiplier: getScarcityMultiplier,
    computeEscortPower: computeEscortPower,
    assignCaravanEscort: assignCaravanEscort,
    releaseCaravanEscorts: releaseCaravanEscorts,
    canAccessBlackMarket: canAccessBlackMarket,
    getBlackMarketRaidRisk: getBlackMarketRaidRisk,
    openBlackMarketStall: openBlackMarketStall,
    tradeBlackMarket: tradeBlackMarket,
    ensureSimSchema: ensureSimSchema,
    pushWorldNews: pushWorldNews,
    startTournament: startTournament,
    areAiHousesAllied: areAiHousesAllied,
    areAiHousesAtWar: areAiHousesAtWar,
    tickEconomyDaily: tickEconomyDaily,
    tickCampEventsDaily: tickCampEventsDaily,
    tickAiPoliticsMonthly: tickAiPoliticsMonthly,
    succeedAiLord: succeedAiLord,
    handleSimArrival: handleSimArrival,
    resolveAiSkirmish: resolveAiSkirmish,
    getLocationRegion: getLocationRegion,
    getRegionLabel: getRegionLabel,
    getRegionInfo: getRegionInfo,
    getLocalBiomeProfile: getLocalBiomeProfile,
    getRegionalBeastsForLocation: getRegionalBeastsForLocation,
    ensureEconomySchema: ensureEconomySchema,
    getCargoUsed: getCargoUsed,
    getCargoCapacity: getCargoCapacity,
    getGoodPrice: getGoodPrice,
    buyTradeGood: buyTradeGood,
    sellTradeGood: sellTradeGood,
    getTreasurerDiscountMult: getTreasurerDiscountMult,
    getSupplyFoodQuote: getSupplyFoodQuote,
    buySupplies: buySupplies,
    getMarketItemPrice: getMarketItemPrice,
    buyMarketItem: buyMarketItem,
    canDispatchPlayerCaravan: canDispatchPlayerCaravan,
    createPlayerCaravan: createPlayerCaravan,
    getAverageWarbandLevel: getAverageWarbandLevel,
    trySpawnBountyHunter: trySpawnBountyHunter,
    replenishRegionalMarkets: replenishRegionalMarkets,
    buildWorkshop: buildWorkshop,
    processWeeklyWorkshops: processWeeklyWorkshops
  };
  DG.Economy = DG.WorldSim;
})(window.DG = window.DG || {});
