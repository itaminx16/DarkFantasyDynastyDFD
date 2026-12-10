(function (DG) {
  'use strict';

  function ensureSimSchema(state) {
    if (!state) return;
    if (!Array.isArray(state.worldChronicle)) state.worldChronicle = [];
    if (!state.aiDiplomacy || typeof state.aiDiplomacy !== 'object') {
      state.aiDiplomacy = { wars: [], alliances: [], plagues: [], bloodTies: [], coalitions: [], vendettas: [] };
    }
    if (!Array.isArray(state.aiDiplomacy.wars)) state.aiDiplomacy.wars = [];
    if (!Array.isArray(state.aiDiplomacy.alliances)) state.aiDiplomacy.alliances = [];
    if (!Array.isArray(state.aiDiplomacy.plagues)) state.aiDiplomacy.plagues = [];
    if (!Array.isArray(state.aiDiplomacy.bloodTies)) state.aiDiplomacy.bloodTies = [];
    if (!Array.isArray(state.aiDiplomacy.coalitions)) state.aiDiplomacy.coalitions = [];
    if (!Array.isArray(state.aiDiplomacy.vendettas)) state.aiDiplomacy.vendettas = [];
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
    if (!Array.isArray(state.worldEvents)) state.worldEvents = [];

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
    ensureLivingWorldSchema(state);
    if (DG.LivingStory && DG.LivingStory.ensureSchema) {
      DG.LivingStory.ensureSchema(state);
      if (state.world && Array.isArray(state.world.roamingParties) && !state._seededFieldNobles) {
        var curNobles = state.world.roamingParties.filter(function (rp) {
          return rp && (rp.kind === 'noble_hunt' || rp.kind === 'noble_entourage');
        });
        if (curNobles.length < 2 && DG.LivingStory.spawnNobleFieldParty) {
          DG.LivingStory.spawnNobleFieldParty(state, Math.random, { useLord: true });
          DG.LivingStory.spawnNobleFieldParty(state, Math.random, { useLord: false });
          state._seededFieldNobles = true;
        }
      }
    }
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

  function ensureEconomySchema(state) {
    if (!state) return;
    if (!state.cargo || typeof state.cargo !== 'object') state.cargo = {};
    if (!state.contraband || typeof state.contraband !== 'object') state.contraband = {};
    if (!state.contrabandOrigin || typeof state.contrabandOrigin !== 'object') state.contrabandOrigin = {};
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
    var shock = getActiveEconomyShock(state, loc, goodId);
    var shockBuyMult = 1.0;
    var shockSellMult = 1.0;
    if (shock) {
      if (shock.mode === 'deficit') {
        shockBuyMult = shock.priceMult || 1.65;
        shockSellMult = shock.priceMult || 1.65;
      } else if (shock.mode === 'surplus') {
        shockBuyMult = shock.buyMult || 0.65;
        shockSellMult = shock.buyMult || 0.72;
      }
    }
    var buyPrice = Math.max(8, Math.round(g.basePrice * regionMult * stockMult * seasonMult * regTax * (1 - campDisc) * scarcityMult * shockBuyMult));
    if (isSelling) {
      var southLuxBonus = (reg === 'south' && (goodId === 'silk' || goodId === 'wine')) ? 1.15 : 1.0;
      var baseSell = Math.max(5, Math.round(g.basePrice * regionMult * stockMult * seasonMult * scarcityMult * shockSellMult * 0.78 * southLuxBonus * (1 + campDisc)));
      return baseSell;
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
        var target = goods[gid].region === reg ? 16 : (reg === 'east' || reg === 'west' || goods[gid].region === 'center' ? 7 : 3);
        var cur = loc.marketStock[gid] || 0;
        if (cur < target) loc.marketStock[gid] = Math.min(target, cur + 2);
        else if (cur > target + 4) loc.marketStock[gid] = Math.max(target, cur - 1);
      });
    }
    (world.castles || []).forEach(stepLoc);
    (world.pois || []).forEach(function (p) { if (p.type === 'village' || p.type === 'crossroads') stepLoc(p); });

    Object.keys(state.blackMarkets || {}).forEach(function (cid) {
      var st = state.blackMarkets[cid];
      if (!st) return;
      if (!st.stock || typeof st.stock !== 'object') {
        st.stock = { blood_vials: 3, plague_poisons: 3, cursed_relics: 3 };
      } else {
        Object.keys(BLACK_MARKET_GOODS).forEach(function (bgid) {
          st.stock[bgid] = Math.min(4, (st.stock[bgid] || 0) + 2);
        });
      }
      st.heat = Math.max(8, (st.heat || 10) - 6);
    });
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
        note = ' (❧ +' + Math.round(((sMods.foodPriceMult || 1) - 1) * 100) + '% весна)';
      }
    } else if (kind === 'village') {
      var witchTax = state.originId === 'witch' ? 1.15 : 1.0;
      rawCost = 20 * (sMods.villageFoodPriceMult || 1) * witchTax;
      amount = 35;
      stockUsed = 15;
      hasStock = Boolean(loc && (loc.foodStock || 0) >= 15);
      if ((sMods.villageFoodPriceMult || 1) < 1) note = ' (❧ -50%!)';
      else if ((sMods.villageFoodPriceMult || 1) > 1) note = ' (❧ +15%)';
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
      note += ' (⚑ Дефіцит ×' + foodScarcity.toFixed(1) + ')';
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

  // =========================================================================
  // РЕГІОНАЛЬНІ РИНКИ ЗБРОЇ Й ОБЛАДУНКІВ (ЖИВА ЕКОНОМІКА ТА ТИЖНЕВА РОТАЦІЯ)
  // =========================================================================
  var REGIONAL_MARKET_POOLS = {
    north: {
      title: 'Північні кузні',
      specialtyLabel: 'Північна кузня',
      weapons: ['dane_axe', 'steel_halberd', 'executioner_blade', 'battle_axe', 'spear', 'longsword', 'hunting_bow', 'spiked_flail'],
      armors: ['northern_wolf_scale', 'gothic_sallet', 'runic_heater_shield', 'chainmail', 'kite_shield', 'padded_gambeson', 'kettle_hat']
    },
    south: {
      title: 'Південні майстерні',
      specialtyLabel: 'Південна робота',
      weapons: ['southern_sabre', 'estoc', 'siege_arbalest', 'crossbow', 'longsword', 'arming_sword', 'steel_halberd'],
      armors: ['southern_brigandine', 'winged_barbute', 'siege_pavise', 'full_plate', 'leather_jerkin', 'kite_shield', 'padded_gambeson']
    },
    west: {
      title: 'Арсенали Прикордоння',
      specialtyLabel: 'Прикордонний арсенал',
      weapons: ['spiked_flail', 'steel_halberd', 'estoc', 'crossbow', 'battle_axe', 'arming_sword', 'spear'],
      armors: ['siege_pavise', 'gothic_sallet', 'plague_mask_helm', 'chainmail', 'leather_jerkin', 'wooden_shield', 'kettle_hat']
    },
    east: {
      title: 'Східний Тракт і анклави',
      specialtyLabel: 'Рідкісний експорт',
      weapons: ['runic_warhammer', 'elven_longbow', 'southern_sabre', 'greatsword', 'dane_axe', 'hunting_bow', 'spear'],
      armors: ['dwarven_runic_plate', 'elven_leaf_mail', 'runic_heater_shield', 'winged_barbute', 'chainmail', 'leather_jerkin', 'padded_gambeson']
    }
  };

  function hashMarketSeed(str) {
    var h = 2166136261;
    var s = String(str || 'market');
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function makeDetRng(seed) {
    var x = (seed >>> 0) || 123456789;
    return function () {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return ((x >>> 0) % 100000) / 100000;
    };
  }

  function getCastleMarketWeek(state) {
    var totalDays = (state && state.date)
      ? (((state.date.year || 1142) - 1142) * 360 + ((state.date.month || 1) - 1) * 30 + (state.date.day || 1))
      : (state && (state.dayCount || state.day)) || 1;
    return {
      totalDays: totalDays,
      weekIdx: Math.floor(Math.max(0, totalDays - 1) / 7),
      refreshInDays: Math.max(1, 7 - (Math.max(0, totalDays - 1) % 7))
    };
  }

  function getCastleMarketStock(state, castle, opts) {
    var itemsDb = (DG.Data && DG.Data.ITEMS) || {};
    var o = opts || {};
    var world = state && state.world;
    var c = castle || (world && world.castles && world.castles[0]) || { id: 'default_castle', name: 'Замок', x: 60, y: 60, prosperity: 60 };
    var reg = world ? getLocationRegion(world, c.x, c.y) : 'north';
    var pool = REGIONAL_MARKET_POOLS[reg] || REGIONAL_MARKET_POOLS.north;
    var wk = getCastleMarketWeek(state);
    var detR = makeDetRng(hashMarketSeed(c.id + ':' + wk.weekIdx));

    var prosperity = typeof c.prosperity === 'number' ? c.prosperity : 60;
    var inCrisisOrWar = isLocationInCrisisOrWar(state, c);
    var underSiege = Boolean(c.underSiege || c.fallenToCrisis);
    var plagueHere = Boolean((c.plagueDays || 0) > 0 || (state && state.crisis && state.crisis.active === 'great_plague'));
    var shock = getActiveEconomyShock(state, c.id);
    var warDemand = Boolean(shock && shock.kind === 'war_demand');
    var famineHere = Boolean(shock && shock.kind === 'famine');
    var blockadeHere = Boolean(shock && shock.kind === 'raider_blockade');

    // Перевіряємо близькість до гномійських/ельфійських анклавів для додаткового рідкісного імпорту
    var nearDwarf = false;
    var nearElf = false;
    if (world && Array.isArray(world.pois)) {
      world.pois.forEach(function (p) {
        if (!p) return;
        var d = DG.Utils.dist(c.x, c.y, p.x, p.y);
        if (d <= 36) {
          if (p.factionRace === 'dwarf' || p.type === 'dwarf_hold') nearDwarf = true;
          if (p.factionRace === 'elf' || p.type === 'elf_sanctuary') nearElf = true;
        }
      });
    }

    var weaponPool = pool.weapons.slice();
    var armorPool = pool.armors.slice();
    if (nearDwarf) {
      if (weaponPool.indexOf('runic_warhammer') === -1) weaponPool.unshift('runic_warhammer');
      if (armorPool.indexOf('dwarven_runic_plate') === -1) armorPool.unshift('dwarven_runic_plate');
      if (armorPool.indexOf('runic_heater_shield') === -1) armorPool.unshift('runic_heater_shield');
    }
    if (nearElf) {
      if (weaponPool.indexOf('elven_longbow') === -1) weaponPool.unshift('elven_longbow');
      if (armorPool.indexOf('elven_leaf_mail') === -1) armorPool.unshift('elven_leaf_mail');
    }
    if (plagueHere && armorPool.indexOf('plague_mask_helm') === -1) {
      armorPool.unshift('plague_mask_helm');
    }

    // Детерміноване щотижневе перемішування та вибір асортименту (різні замки мають різний набір!)
    function pickRotating(list, wantCount, mustIncludeFirst) {
      var valid = list.filter(function (id) { return Boolean(itemsDb[id]); });
      var chosen = [];
      if (mustIncludeFirst && valid.length) {
        chosen.push(valid[0]);
      }
      var rest = valid.filter(function (id) { return chosen.indexOf(id) === -1; });
      for (var i = rest.length - 1; i > 0; i--) {
        var j = Math.floor(detR() * (i + 1));
        var tmp = rest[i];
        rest[i] = rest[j];
        rest[j] = tmp;
      }
      while (chosen.length < wantCount && rest.length) {
        chosen.push(rest.shift());
      }
      return chosen;
    }

    var weaponTargetCount = underSiege ? 4 : (prosperity >= 72 ? 6 : 5);
    var armorTargetCount = underSiege ? 4 : (prosperity >= 72 ? 6 : 5);
    var chosenWeapons = pickRotating(weaponPool, weaponTargetCount, true);
    var chosenArmors = pickRotating(armorPool, armorTargetCount, true);
    var supplyIds = ['throwing_net', 'fire_pot', 'healing_salve', 'smoke_bomb'].filter(function (id) { return Boolean(itemsDb[id]); });
    if (itemsDb.witch_elixir && (plagueHere || prosperity >= 65)) supplyIds.push('witch_elixir');

    if (!c._marketBought || typeof c._marketBought !== 'object') c._marketBought = {};

    function buildEntry(itemId) {
      var it = itemsDb[itemId];
      if (!it) return null;
      var isRare = (it.price || 0) >= 240;
      var isRegionalSpec = it.regionTag === reg || (nearDwarf && it.regionTag === 'dwarf') || (nearElf && it.regionTag === 'elf');
      var baseStock = it.isConsumable ? 4 : (isRare ? (prosperity >= 72 ? 2 : 1) : (prosperity >= 65 ? 3 : 2));
      var shortageNote = '';

      // Економіка впливає на наявність і зникнення товарів!
      if ((underSiege || prosperity < 36) && isRare) {
        baseStock = 0;
        shortageNote = underSiege ? 'Немає поставок (облога)' : 'Майстерні простоюють (занепад)';
      } else if ((warDemand || blockadeHere) && !it.isConsumable && detR() < 0.34) {
        baseStock = Math.max(0, baseStock - 1);
        if (baseStock === 0) shortageNote = warDemand ? 'Розкуплено військом' : 'Затримано на трактах';
      } else if (famineHere && it.isConsumable) {
        baseStock = Math.max(1, baseStock - 1);
      }
      if (plagueHere && itemId === 'plague_mask_helm') {
        baseStock = Math.max(2, baseStock);
      }

      var boughtKey = wk.weekIdx + ':' + itemId;
      var bought = c._marketBought[boughtKey] || 0;
      var stock = Math.max(0, baseStock - bought);
      var regMult = isRegionalSpec ? 0.90 : 1.0;
      var shockMult = warDemand && !it.isConsumable ? 1.22 : (blockadeHere ? 1.15 : 1.0);
      var price = Math.max(8, Math.round(getMarketItemPrice(state, itemId, { taxMult: (o.taxMult || 1.0) * regMult * shockMult, loc: c })));

      return {
        itemId: itemId,
        item: it,
        stock: stock,
        maxStock: baseStock,
        price: price,
        isRegionalSpecialty: isRegionalSpec,
        specialtyTag: isRegionalSpec ? (it.regionTag === 'dwarf' ? 'Гномійська кузня' : (it.regionTag === 'elf' ? 'Ельфійська робота' : pool.specialtyLabel)) : '',
        shortageNote: shortageNote || (stock <= 0 ? 'Розкуплено до нового обозу' : '')
      };
    }

    var economyNote = 'Стабільний підвіз руди та ремісничих виробів.';
    var prosperityLabel = prosperity >= 75 ? 'Квітуча' : (prosperity >= 50 ? 'Стабільна' : (prosperity >= 35 ? 'Ослаблена' : 'Занепад'));
    if (underSiege) economyNote = 'Замок в облозі — рідкісні обладунки зникли з прилавків, ціни підскочили.';
    else if (plagueHere) economyNote = 'Спалах чуми — з\'явилися чумні маски та ліки, ремісники скоротили виробництво.';
    else if (warDemand) economyNote = 'Військова лихоманка — дружини скуповують зброю (+22% до цін, частина полиць порожніє).';
    else if (blockadeHere) economyNote = 'Набіги на трактах затримують каравани — імпортна зброя у дефіциті.';
    else if (famineHere) economyNote = 'Голод у володінні — комори порожні, ремісники працюють упівсили.';
    else if (prosperity >= 75) economyNote = 'Процвітаюче місто — відкриті кращі регіональні кузні, знижка -10% на місцеві вироби!';
    else if (inCrisisOrWar) economyNote = 'Воєнний час — підвищений попит на сталь і лати.';

    return {
      castleId: c.id,
      region: reg,
      regionName: pool.title,
      specialtyLabel: pool.specialtyLabel,
      weekIdx: wk.weekIdx,
      refreshInDays: wk.refreshInDays,
      prosperity: Math.round(prosperity),
      prosperityLabel: prosperityLabel,
      foodStock: Math.round(c.foodStock || 60),
      economyNote: economyNote,
      weapons: chosenWeapons.map(buildEntry).filter(Boolean),
      armors: chosenArmors.map(buildEntry).filter(Boolean),
      supplies: supplyIds.map(buildEntry).filter(Boolean)
    };
  }

  function recordCastleMarketPurchase(state, castle, itemId) {
    if (!castle || !itemId) return;
    var wk = getCastleMarketWeek(state);
    if (!castle._marketBought || typeof castle._marketBought !== 'object') castle._marketBought = {};
    var key = wk.weekIdx + ':' + itemId;
    castle._marketBought[key] = (castle._marketBought[key] || 0) + 1;
    // Очищаємо застарілі тижні
    Object.keys(castle._marketBought).forEach(function (k) {
      if (k.indexOf(wk.weekIdx + ':') !== 0) delete castle._marketBought[k];
    });
  }

  function buyMarketItem(state, itemId, opts) {
    var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    if (!it) return { ok: false, message: 'Предмет не знайдено.' };
    if ((state.armory || []).length >= 48) return { ok: false, message: 'Обоз загону заповнений (48/48)!' };
    var o = opts || {};
    var price = typeof o.overridePrice === 'number' ? o.overridePrice : getMarketItemPrice(state, itemId, o);
    if (o.loc && o.checkCastleStock) {
      var mkt = getCastleMarketStock(state, o.loc, o);
      var allEntries = [].concat(mkt.weapons, mkt.armors, mkt.supplies);
      var entry = allEntries.find(function (e) { return e.itemId === itemId; });
      if (entry) {
        if (entry.stock <= 0) {
          return { ok: false, message: 'Цей предмет розкуплено або зник через економічну ситуацію (поповнення через ' + mkt.refreshInDays + ' дн.).' };
        }
        price = entry.price;
      }
    }
    if ((state.resources.gold || 0) < price) return { ok: false, message: 'Потрібно ' + price + ' золота.' };
    state.resources.gold -= price;
    state.armory.push(itemId);
    if (o.loc && o.checkCastleStock) {
      recordCastleMarketPurchase(state, o.loc, itemId);
    }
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
      message: assigned.length ? ('◈ Каравану «' + rp.name + '» призначено охорону (' + assigned.length + ' бійців із резерву, міць: ' + rp.escortPower + ').') : 'Охорону каравану знято.'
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
    var msg = '▸ Споряджено торговий караван Дому між «' + srcC.name + '» та «' + destC.name + '» (-' + PLAYER_CARAVAN_COST + ' зол., прибуток кожні 10 дн.' + escTxt + ')!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, caravan: rp, message: msg };
  }

  var BLACK_MARKET_GOODS = {
    blood_vials: { id: 'blood_vials', name: 'Флакони Багряної Крові', basePrice: 95, sellPrice: 165, icon: '◆' },
    plague_poisons: { id: 'plague_poisons', name: 'Заборонені отрути', basePrice: 85, sellPrice: 150, icon: '✧' },
    cursed_relics: { id: 'cursed_relics', name: 'Прокляті трофеї', basePrice: 110, sellPrice: 195, icon: '†' }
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
    var cloak = Boolean((state.world && state.world.curseDisguised) || (state.party && state.party.disguiseActive));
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
      raids: 0,
      stock: { blood_vials: 3, plague_poisons: 3, cursed_relics: 3 }
    };
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '◎ У катакомбах під містом відкрито таємну ятку Чорного ринку (-180 зол.)!';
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
    if (!stall.stock || typeof stall.stock !== 'object') {
      stall.stock = { blood_vials: 3, plague_poisons: 3, cursed_relics: 3 };
    }
    var q = Math.max(1, qty || 1);
    var m = mode || 'sell';
    var risk = getBlackMarketRaidRisk(state, castleId);
    var totalGold = 0;
    var sameCityPenalty = false;

    if (m === 'buy') {
      var avail = stall.stock[goodId] || 0;
      if (avail < q) {
        return { ok: false, message: 'У місцевого скупника закінчилась «' + g.name + '» (поповнення щотижня).' };
      }
      totalGold = g.basePrice * q;
      if ((state.resources.gold || 0) < totalGold) {
        return { ok: false, message: 'Потрібно ' + totalGold + ' золота.' };
      }
      state.resources.gold -= totalGold;
      stall.stock[goodId] = avail - q;
      state.contraband[goodId] = (state.contraband[goodId] || 0) + q;
      state.contrabandOrigin[goodId] = castleId;
    } else {
      var stock = state.contraband[goodId] || 0;
      var fromTrophyOrBlood = false;
      if (stock < q) {
        if (goodId === 'cursed_relics' && state.trophies && (state.trophies.cursed_bone || 0) >= q) {
          state.trophies.cursed_bone -= q;
          fromTrophyOrBlood = true;
        } else if (goodId === 'blood_vials' && state.originId === 'vampire' && (state.resources.blood || 0) >= q * 20) {
          state.resources.blood -= q * 20;
          fromTrophyOrBlood = true;
        } else {
          return { ok: false, message: 'У таємному обозі бракує контрабанди «' + g.name + '».' };
        }
      } else {
        state.contraband[goodId] = stock - q;
        if (state.contrabandOrigin && state.contrabandOrigin[goodId] === castleId) {
          sameCityPenalty = true;
        }
        if (state.contraband[goodId] <= 0 && state.contrabandOrigin) {
          delete state.contrabandOrigin[goodId];
        }
      }
      var unitSell = (!fromTrophyOrBlood && sameCityPenalty)
        ? Math.round(g.basePrice * 0.70)
        : g.sellPrice;
      totalGold = unitSell * q;
      state.resources.gold += totalGold;
    }

    stall.heat = Math.min(85, (stall.heat || 10) + 8);
    var raided = r() < risk;
    var fine = 0;
    if (raided) {
      stall.raids = (stall.raids || 0) + 1;
      stall.heat = Math.min(95, stall.heat + 14);
      fine = Math.min(state.resources.gold || 0, m === 'sell' ? Math.round(totalGold * 0.65) : 120);
      state.resources.gold = Math.max(0, (state.resources.gold || 0) - fine);
      var castleObj = (state.world && state.world.castles) ? state.world.castles.find(function (c) { return c.id === castleId; }) : null;
      if (castleObj && castleObj.houseId && DG.Dynasty && DG.Dynasty.changeRelation) {
        DG.Dynasty.changeRelation(state, castleObj.houseId, -15);
      }
      if (DG.World && DG.World.exposeDarkNature) {
        DG.World.exposeDarkNature(state, 1, 'облава міської варти на Чорному ринку');
      }
      var rMsg = '⚑ ОБЛАВА ВАРТИ на Чорному ринку! Конфісковано ' + fine + ' зол., стосунки з місцевим Домом -15!';
      if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, rMsg, 'danger');
      return { ok: true, raided: true, fine: fine, totalGold: totalGold, risk: risk, message: rMsg };
    }

    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = m === 'buy'
      ? ('◎ Придбано контрабанду «' + g.name + '» x' + q + ' за ' + totalGold + ' зол. (збут вигідний в іншому місті).')
      : (sameCityPenalty
          ? ('◎ Збуто «' + g.name + '» x' + q + ' у тому ж місті за півціни: +' + totalGold + ' зол. (перевезіть в інший замок для прибутку).')
          : ('◎ Збуто «' + g.name + '» x' + q + ' на Чорному ринку за +' + totalGold + ' зол.!'));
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
      '† Дім «' + house.name + '» призначив нагороду за вашу голову! В похід вийшов ' + capName + ' (Рів. ' + capLvl + ').',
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
    var msg = wt.icon + ' У «' + loc.name + '» відкрито майстерню «' + wt.name + '» (+' + wt.weeklyBaseGold + ' зол./тиждень)!';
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
      var gaMult = (state.goldenAge && state.goldenAge.active) ? 1.15 : 1.0;
      totalGold += Math.round(wt.weeklyBaseGold * prospMult * autMult * gaMult);
    });
    if (totalGold > 0) {
      state.resources.gold += totalGold;
      DG.Dynasty.addEventLog(state, '◈ Тижневий прибуток власних майстерень (' + state.workshops.length + '): +' + totalGold + ' золота!', 'good');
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
      '★ Оголошено Великий Королівський Турнір у столиці «' + cap.name + '» (60 днів)! Головний приз — 450 зол. та Турнірний клинок.',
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
          pushWorldNews(state, '⚑ Розбійники розграбували ваш торговий караван — ніхто не встиг на виручку!', 'Торгівля', 'danger', true);
        }
      } else {
        pc.daysUntilPayout = (pc.daysUntilPayout != null ? pc.daysUntilPayout : PLAYER_CARAVAN_PAYOUT_DAYS) - 1;
        if (pc.daysUntilPayout <= 0) {
          pc.daysUntilPayout = PLAYER_CARAVAN_PAYOUT_DAYS;
          var gaCarMult = (state.goldenAge && state.goldenAge.active) ? 1.15 : 1.0;
          var payout = Math.round(DG.Utils.randInt(45, 80, r) * gaCarMult);
          state.resources.gold += payout;
          if (DG.Dynasty && DG.Dynasty.addEventLog) {
            DG.Dynasty.addEventLog(state, '▸ Караван Дому завершив торговий цикл: +' + payout + ' золота!', 'good');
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
          v.prosperity = Math.max(46, v.prosperity || 46);
          v.foodStock = Math.max(40, v.foodStock || 40);
          pushWorldNews(state, 'Село «' + v.name + '» повністю відбудовано завдяки допомозі місцевої влади!', 'Економіка', 'good', false);
        }
        return;
      }

      // Самовідновлення мирного села (процвітання поступово повертається до 68–74!)
      if (typeof v.prosperity !== 'number') v.prosperity = 60;
      if (v.prosperity < 68 && r() < (v.prosperity < 45 ? 0.65 : 0.35)) {
        v.prosperity = Math.min(82, v.prosperity + 1);
      }

      // Замкнутий цикл виробництва (деревина, руда, провіант, товари)
      var prodMult = (v.prosperity || 60) >= 75 ? 1.3 : 1.0;
      v.wood = Math.min(80, (v.wood || 0) + Math.round(2 * prodMult));
      v.ore = Math.min(60, (v.ore || 0) + 1);
      v.foodStock = Math.min(160, (v.foodStock || 50) + 3);
      v.goods = Math.min(100, (v.goods || 20) + 2);

      // Торгові каравани мають власну квоту (до 10 активних), щоб ворожі загони після 100+ дня не душили економіку!
      var activeTradeCaravans = parties.filter(function (rp) { return rp.kind === 'trade_caravan'; }).length;
      if ((v.wood + v.ore) >= 34 && activeTradeCaravans < 10 && r() < 0.24) {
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

    // Самовідновлення економіки замків і гарнізонів у мирні дні (після війн, голоду та криз!)
    (world.castles || []).forEach(function (c) {
      if (!c) return;
      if (typeof c.prosperity !== 'number') c.prosperity = 62;
      if (typeof c.foodStock !== 'number') c.foodStock = 85;
      if (typeof c.garrisonStrength !== 'number') c.garrisonStrength = 100;
      if ((c.sabotagedDays || 0) > 0) c.sabotagedDays = Math.max(0, c.sabotagedDays - 1);

      var ownerH = (state.houses || []).find(function (h) { return h.id === c.houseId; });
      var ownedHealthyVillages = villages.filter(function (v) { return v.houseId === c.houseId && !(v.raidedMonths > 0); }).length;

      if (c.underSiege || c.fallenToCrisis) {
        c.prosperity = Math.max(20, c.prosperity - 0.5);
        c.foodStock = Math.max(0, c.foodStock - 2);
      } else if ((c.plagueDays || 0) > 0) {
        c.prosperity = Math.max(28, c.prosperity - 0.4);
        c.foodStock = Math.min(140, c.foodStock + 1);
      } else {
        // Мирне самовідновлення процвітання, комор та гарнізону
        var targetProsp = Math.min(86, 66 + ownedHealthyVillages * 4);
        if (c.prosperity < targetProsp) {
          var stepP = c.prosperity < 42 ? 1.2 : 0.55;
          c.prosperity = Math.min(targetProsp, Number((c.prosperity + stepP).toFixed(2)));
        }
        var dailyFoodGain = 2 + ownedHealthyVillages * 2;
        c.foodStock = Math.min(180, c.foodStock + dailyFoodGain);
        if (ownerH) {
          ownerH.foodStock = Math.min(200, (ownerH.foodStock || 60) + dailyFoodGain);
        }
        var garStep = (c.sabotagedDays || 0) > 0 ? 0.5 : 2;
        c.garrisonStrength = Math.min(100, c.garrisonStrength + garStep);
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

  // =========================================================================
  // ЖИВИЙ СВІТ: ВІЛЬНІ АВАНТЮРИСТИ, СЕЗОННІ ЧУТКИ Й ЕКОНОМІКА, КРОВНІ ЗВ'ЯЗКИ
  // =========================================================================

  var WANDERING_HERO_ARCHETYPES = [
    { role: 'Мандрівний Чемпіон', gender: 'male', epithets: ['Срібний Вовк', 'Залізний Кулак', 'Щитолом', 'Грозовий Клинок'], weaponId: 'longsword', armorId: 'chainmail', bonusMelee: 14, bonusDef: 9, bonusHp: 22, fameBase: 48 },
    { role: 'Вільна Дуелянтка', gender: 'female', epithets: ['Буревісниця', 'Нічна Тінь', 'Сталева Троянда', 'Соколина Зоря'], weaponId: 'longsword', armorId: 'leather_jerkin', bonusMelee: 15, bonusDef: 11, bonusHp: 14, fameBase: 44 },
    { role: 'Мисливиця на чудовиськ', gender: 'female', epithets: ['Вовча Кров', 'Срібна Стріла', 'Зореслава Пущі', 'Мисливиця Світанку'], weaponId: 'crossbow', armorId: 'leather_jerkin', bonusMelee: 12, bonusDef: 9, bonusHp: 16, fameBase: 42 },
    { role: 'Найманський Капітан', gender: 'male', epithets: ['Кривавий Спис', 'Старий Ведмідь', 'Безстрашний', 'Залізний Гриф'], weaponId: 'battle_axe', armorId: 'chainmail', bonusMelee: 16, bonusDef: 8, bonusHp: 26, fameBase: 52 },
    { role: 'Слідопит Прикордоння', gender: 'male', epithets: ['Сірий Крук', 'Вітер Степу', 'Яструбине Око', 'Тихий Крок'], weaponId: 'hunting_bow', armorId: 'leather_jerkin', bonusMelee: 11, bonusDef: 10, bonusHp: 14, fameBase: 36 },
    { role: 'Шляхетна Вигнанниця', gender: 'female', epithets: ['з Білої Вежі', 'Нескорена', 'Полум\'я Півночі', 'Дочка Вітру'], weaponId: 'spear', armorId: 'chainmail', bonusMelee: 13, bonusDef: 12, bonusHp: 18, fameBase: 46 }
  ];

  var ECONOMY_SHOCK_TEMPLATES = [
    {
      kind: 'famine',
      mode: 'deficit',
      icon: '❧',
      titlePrefix: 'Голод та недород',
      goods: ['grain', 'ale', 'salt'],
      priceMult: 1.75,
      contractMult: 1.35,
      seasons: ['winter', 'spring', 'summer', 'autumn'],
      rumorFn: function (cName) {
        return 'У землях «' + cName + '» спорожніли комори — зерно, пиво й сіль там скуповують у півтора-два рази дорожче!';
      }
    },
    {
      kind: 'war_demand',
      mode: 'deficit',
      icon: '‡',
      titlePrefix: 'Лихоманка озброєння',
      goods: ['forged_arms', 'iron_ore', 'timber'],
      priceMult: 1.70,
      contractMult: 1.40,
      seasons: ['spring', 'summer', 'autumn', 'winter'],
      rumorFn: function (cName) {
        return 'Ковалі «' + cName + '» працюють удень і вночі: замок шалено скуповує залізну руду, деревину та ковану зброю (+70%) і доплачує за контракти!';
      }
    },
    {
      kind: 'raider_blockade',
      mode: 'deficit',
      icon: '⚑',
      titlePrefix: 'Набіги на торгових трактах',
      goods: ['salt', 'wine', 'spices', 'silk'],
      priceMult: 1.65,
      contractMult: 1.45,
      seasons: ['spring', 'summer', 'autumn'],
      rumorFn: function (cName) {
        return 'Розбійники перекрили тракти до «' + cName + '» — південні товари, прянощі й сіль у величезній ціні, а нагороди за контракти зросли на +45%!';
      }
    },
    {
      kind: 'fever_outbreak',
      mode: 'deficit',
      icon: '✧',
      titlePrefix: 'Пошесть лихоманки',
      goods: ['spices', 'wine', 'amber'],
      priceMult: 1.65,
      contractMult: 1.25,
      seasons: ['autumn', 'winter', 'spring'],
      rumorFn: function (cName) {
        return 'У «' + cName + '» лютує гарячка — цілителі щедро платять за прянощі, бурштин і вино (+65%).';
      }
    },
    {
      kind: 'winter_freeze',
      mode: 'deficit',
      icon: '✦',
      titlePrefix: 'Люта холоднеча',
      goods: ['furs', 'wool', 'timber'],
      priceMult: 1.72,
      contractMult: 1.20,
      seasons: ['winter', 'autumn'],
      rumorFn: function (cName) {
        return 'Морози вдарили по «' + cName + '» — хутро, вовну та деревину там розхоплюють за золоту ціну (+72%)!';
      }
    },
    {
      kind: 'trade_surplus',
      mode: 'surplus',
      icon: '◈',
      titlePrefix: 'Ярмарковий надлишок',
      goods: null,
      buyMult: 0.65,
      contractMult: 1.0,
      seasons: ['spring', 'summer', 'autumn', 'winter'],
      rumorFn: function (cName, goodNames) {
        return 'Купці завалили ринок «' + cName + '» товаром (' + goodNames + ') — зараз там можна закупитися на 35% дешевше й вигідно перепродати!';
      }
    }
  ];

  var COALITION_NAMES = [
    'Союз Залізної Крові',
    'Північна Ліга',
    'Пакт Багряної Зорі',
    'Рада Вільних Знамен',
    'Оборонний Союз Маршів',
    'Клятва Срібного Щита'
  ];

  function createWanderingHero(state, rng, opts) {
    var r = rng || Math.random;
    var o = opts || {};
    var arch = o.arch || DG.Utils.pick(WANDERING_HERO_ARCHETYPES, r);
    var gender = o.gender || arch.gender || (r() < 0.5 ? 'female' : 'male');
    var firstName = (DG.Data && typeof DG.Data.pickUniqueName === 'function')
      ? DG.Data.pickUniqueName(state, gender, r)
      : DG.Utils.pick(gender === 'female'
          ? ((DG.Data && DG.Data.FEMALE_NAMES) || ['Олена', 'Зоряна', 'Мирослава', 'Дарина', 'Богдана', 'Ярослава'])
          : ((DG.Data && DG.Data.MALE_NAMES) || ['Яромир', 'Богдан', 'Любомир', 'Святослав', 'Ратибор', 'Всеволод']), r);
    var epithet = DG.Utils.pick(arch.epithets, r);
    var fullName = firstName + ' ' + epithet;
    var age = o.age || DG.Utils.randInt(21, 39, r);
    var level = o.level || DG.Utils.randInt(2, 5, r);
    var castles = (state && state.world && state.world.castles) ? state.world.castles.filter(function (c) { return !c.fallenToCrisis; }) : [];
    var startCastle = o.castle || (castles.length ? DG.Utils.pick(castles, r) : null);
    var dna = (DG.Portrait && DG.Portrait.generateDNA) ? DG.Portrait.generateDNA(r, gender) : null;
    var traitPool = ['strong', 'brave', 'iron_lungs', 'cunning', 'noble', 'scarred', 'swift'].filter(function (tid) {
      return DG.Data && DG.Data.TRAITS && DG.Data.TRAITS[tid];
    });
    var traits = traitPool.length ? [DG.Utils.pick(traitPool, r)] : [];

    var hero = {
      id: DG.Utils.nextId('hero'),
      name: fullName,
      firstName: firstName,
      epithet: epithet,
      gender: gender,
      role: arch.role,
      age: age,
      level: level,
      fame: (arch.fameBase || 40) + level * 8 + DG.Utils.randInt(0, 18, r),
      dna: dna,
      traits: traits,
      hp: 68 + arch.bonusHp + level * 5,
      meleeSkill: 52 + arch.bonusMelee + level * 3,
      meleeDef: 10 + arch.bonusDef + level * 2,
      resolve: 48 + level * 4,
      weaponId: arch.weaponId || 'longsword',
      armorId: arch.armorId || 'chainmail',
      dailyWage: 10 + level * 2,
      hireCost: 140 + level * 45,
      castleId: startCastle ? startCastle.id : null,
      castleName: startCastle ? startCastle.name : 'Шляхи континенту',
      x: startCastle ? startCastle.x : 120,
      y: startCastle ? startCastle.y : 120,
      traveling: false,
      relation: DG.Utils.randInt(-5, 18, r),
      isRival: false,
      status: 'wandering',
      tournamentWins: r() < 0.35 ? 1 : 0,
      monstersSlain: DG.Utils.randInt(1, 6, r),
      lastTreatedYear: 0,
      lastDueledYear: 0,
      lastYearAged: (state && state.date && state.date.year) || 1142,
      deeds: [
        (gender === 'female' ? 'Почала' : 'Почав') + ' мандри континентом біля стін «' + (startCastle ? startCastle.name : 'Прикордоння') + '».'
      ]
    };

    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(hero, state, {
        role: arch.role,
        region: startCastle && state && state.world ? getLocationRegion(state.world, startCastle.x, startCastle.y) : 'north'
      });
    }
    return hero;
  }

  function spawnEconomyShock(state, rng, preferredCastle) {
    if (!state || !state.world || !Array.isArray(state.world.castles)) return null;
    var r = rng || Math.random;
    var sInfo = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : { id: 'spring' };
    var activeIds = {};
    (state.economyShocks || []).forEach(function (sh) { if (sh && sh.castleId) activeIds[sh.castleId] = true; });
    var availCastles = state.world.castles.filter(function (c) {
      return c && !c.fallenToCrisis && !activeIds[c.id];
    });
    var castle = preferredCastle || (availCastles.length ? DG.Utils.pick(availCastles, r) : null);
    if (!castle) return null;

    var seasonTemplates = ECONOMY_SHOCK_TEMPLATES.filter(function (t) {
      return !t.seasons || t.seasons.indexOf(sInfo.id) !== -1;
    });
    var activeKinds = {};
    (state.economyShocks || []).forEach(function (sh) { if (sh && sh.kind) activeKinds[sh.kind] = true; });
    var freshTemplates = seasonTemplates.filter(function (t) { return !activeKinds[t.kind]; });
    var pickPool = freshTemplates.length ? freshTemplates : (seasonTemplates.length ? seasonTemplates : ECONOMY_SHOCK_TEMPLATES);
    var tpl = DG.Utils.pick(pickPool, r);
    var goodsList = tpl.goods ? tpl.goods.slice() : null;
    if (!goodsList) {
      var reg = getLocationRegion(state.world, castle.x, castle.y);
      var allGoods = (DG.Data && DG.Data.TRADE_GOODS) || {};
      goodsList = Object.keys(allGoods).filter(function (gid) { return allGoods[gid].region === reg; });
      if (!goodsList.length) goodsList = ['grain', 'wool'];
    }
    var goodNames = goodsList.map(function (gid) {
      return (DG.Data && DG.Data.TRADE_GOODS && DG.Data.TRADE_GOODS[gid]) ? DG.Data.TRADE_GOODS[gid].name : gid;
    }).join(', ');

    var shock = {
      id: DG.Utils.nextId('shk'),
      kind: tpl.kind,
      mode: tpl.mode,
      icon: tpl.icon,
      title: tpl.titlePrefix + ' — «' + castle.name + '»',
      castleId: castle.id,
      castleName: castle.name,
      x: castle.x,
      y: castle.y,
      goods: goodsList,
      priceMult: tpl.priceMult || 1.0,
      buyMult: tpl.buyMult || 1.0,
      contractMult: tpl.contractMult || 1.0,
      monthsLeft: DG.Utils.randInt(2, 4, r),
      rumor: tpl.rumorFn(castle.name, goodNames)
    };
    state.economyShocks.push(shock);
    if (tpl.mode === 'surplus' && castle.marketStock) {
      goodsList.forEach(function (gid) {
        castle.marketStock[gid] = Math.min(30, (castle.marketStock[gid] || 6) + 8);
      });
    } else if (tpl.mode === 'deficit' && castle.marketStock) {
      goodsList.forEach(function (gid) {
        castle.marketStock[gid] = Math.max(0, (castle.marketStock[gid] || 4) - 4);
      });
    }
    return shock;
  }

  function getActiveEconomyShock(state, loc, goodId) {
    if (!state || !loc || !Array.isArray(state.economyShocks) || !state.economyShocks.length) return null;
    for (var i = 0; i < state.economyShocks.length; i++) {
      var sh = state.economyShocks[i];
      if (!sh || sh.castleId !== loc.id) continue;
      if (!goodId || (Array.isArray(sh.goods) && sh.goods.indexOf(goodId) !== -1)) {
        return sh;
      }
    }
    return null;
  }

  function getCastleContractBonusMult(state, castle) {
    if (!state || !castle) return 1.0;
    var sh = getActiveEconomyShock(state, castle, null);
    if (sh && sh.contractMult && sh.contractMult > 1) return sh.contractMult;
    return 1.0;
  }

  function ensureLivingWorldSchema(state) {
    if (!state) return;
    if (!Array.isArray(state.wanderingHeroes)) state.wanderingHeroes = [];
    if (!Array.isArray(state.economyShocks)) state.economyShocks = [];
    if (!state.world || !Array.isArray(state.world.castles) || !state.world.castles.length) return;

    // 1. Засіваємо стартових мандрівних героїв (чоловіків та жінок із власними портретами)
    if (state.wanderingHeroes.length === 0) {
      var usedArch = 0;
      var targetCount = Math.min(7, Math.max(5, state.world.castles.length - 1));
      for (var i = 0; i < targetCount; i++) {
        var arch = WANDERING_HERO_ARCHETYPES[usedArch % WANDERING_HERO_ARCHETYPES.length];
        usedArch++;
        var castle = state.world.castles[i % state.world.castles.length];
        state.wanderingHeroes.push(createWanderingHero(state, Math.random, { arch: arch, castle: castle }));
      }
    }

    // 2. Засіваємо стартові сезонні економічні чутки в тавернах
    if (state.economyShocks.length === 0) {
      for (var si = 0; si < 3; si++) {
        spawnEconomyShock(state, Math.random);
      }
    }

    // 3. Початкові історичні кровні зв'язки та суперництво Домів, щоб континент уже дихав історією
    var aiHouses = (state.houses || []).filter(function (h) { return !h.isPlayer && h.castleId; });
    if (aiHouses.length >= 4 && state.aiDiplomacy && state.aiDiplomacy.bloodTies.length === 0 && state.aiDiplomacy.vendettas.length === 0) {
      var h0 = aiHouses[0];
      var h1 = aiHouses[1];
      var h2 = aiHouses[2];
      var h3 = aiHouses[3];
      state.aiDiplomacy.bloodTies.push({
        id: DG.Utils.nextId('bt'),
        houseA: h0.id,
        houseB: h1.id,
        spouseA: (h0.lord && h0.lord.name) || 'Старший рід',
        spouseB: (h1.lord && h1.lord.name) || 'Союзний рід',
        sinceYear: ((state.date && state.date.year) || 1142) - 4
      });
      if (!areAiHousesAllied(state, h0.id, h1.id)) {
        state.aiDiplomacy.alliances.push({ a: h0.id, b: h1.id, sinceYear: ((state.date && state.date.year) || 1142) - 4 });
      }
      state.aiDiplomacy.vendettas.push({
        id: DG.Utils.nextId('vnd'),
        houseA: h2.id,
        houseB: h3.id,
        reason: 'давня суперечка за прикордонні землі та честь роду',
        sinceYear: ((state.date && state.date.year) || 1142) - 6,
        intensity: 2
      });
    }
  }

  function getWanderingHeroesAtCastle(state, castleId) {
    ensureSimSchema(state);
    if (!castleId) return [];
    return (state.wanderingHeroes || []).filter(function (h) {
      return h && h.status === 'wandering' && !h.traveling && h.castleId === castleId;
    });
  }

  function getTavernRumors(state, currentCastleId) {
    ensureSimSchema(state);
    var rumors = [];
    // 1. Активні економічні шоки та вигідна торгівля
    (state.economyShocks || []).forEach(function (sh) {
      if (!sh) return;
      rumors.push({
        kind: sh.mode === 'surplus' ? 'surplus' : 'deficit',
        icon: sh.icon || '❖',
        title: sh.title,
        text: sh.rumor,
        castleId: sh.castleId,
        castleName: sh.castleName,
        x: sh.x,
        y: sh.y,
        isLocal: sh.castleId === currentCastleId,
        monthsLeft: sh.monthsLeft || 1
      });
    });
    // 2. Свіжі новини про коаліції та кровну ворожнечу Домів
    ((state.aiDiplomacy && state.aiDiplomacy.coalitions) || []).slice(0, 2).forEach(function (col) {
      var target = (state.houses || []).find(function (h) { return h.id === col.targetHouseId; });
      var cObj = target && state.world && (state.world.castles || []).find(function (c) { return c.houseId === target.id; });
      rumors.push({
        kind: 'politics',
        icon: '‡',
        title: 'Коаліція «' + col.name + '»',
        text: 'Кілька Домів згуртувалися в «' + col.name + '»' + (target ? (' проти Дому «' + target.name + '»') : '') + ' — очікуються облоги та переділ земель.',
        castleId: cObj ? cObj.id : null,
        castleName: cObj ? cObj.name : '',
        x: cObj ? cObj.x : null,
        y: cObj ? cObj.y : null,
        isLocal: false,
        monthsLeft: col.monthsLeft || 4
      });
    });
    // 3. Де зараз бачили знаменитих мандрівних героїв
    (state.wanderingHeroes || []).filter(function (h) { return h && h.status === 'wandering'; }).slice(0, 2).forEach(function (hero) {
      rumors.push({
        kind: 'hero',
        icon: hero.isRival ? '†' : '★',
        title: hero.name + ' (' + hero.role + ')',
        text: (hero.traveling
          ? ('За чутками, ' + hero.name + ' зараз у дорозі до «' + hero.castleName + '».')
          : (hero.name + ' зупини' + (hero.gender === 'female' ? 'лася' : 'вся') + ' в таверні «' + hero.castleName + '» (Слава ' + hero.fame + ', перемог на турнірах: ' + (hero.tournamentWins || 0) + ').')),
        castleId: hero.castleId,
        castleName: hero.castleName,
        x: hero.x,
        y: hero.y,
        isLocal: hero.castleId === currentCastleId,
        monthsLeft: 1
      });
    });
    return rumors;
  }

  function treatWanderingHero(state, heroId) {
    ensureSimSchema(state);
    var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === heroId && h.status === 'wandering'; });
    if (!hero) return { ok: false, message: 'Авантюриста вже немає в таверні.' };
    if ((state.resources.gold || 0) < 15) return { ok: false, message: 'Потрібно 15 золота, щоб пригостити келихом.' };
    var curYear = (state.date && state.date.year) || 1142;
    if (hero.lastTreatedYear === curYear) {
      return { ok: false, message: 'Ви вже пригощали ' + hero.firstName + ' цього року.' };
    }
    state.resources.gold -= 15;
    hero.lastTreatedYear = curYear;
    hero.relation = DG.Utils.clamp((hero.relation || 0) + 18, -100, 100);
    if (hero.relation >= 0) hero.isRival = false;
    hero.hireCost = Math.max(70, Math.round((hero.hireCost || 180) * 0.82));
    var tip = (state.economyShocks && state.economyShocks[0]) ? (' «' + state.economyShocks[0].rumor + '»') : '';
    if (DG.Audio) DG.Audio.playSfx('coins');
    return {
      ok: true,
      message: hero.name + ' оціни' + (hero.gender === 'female' ? 'ла' : 'в') + ' гостинність (+18 стосунків, ціна найму знижена)!' + tip
    };
  }

  function createHeroDuelEncounter(state, heroId) {
    ensureSimSchema(state);
    var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === heroId && h.status === 'wandering'; });
    if (!hero) return { ok: false, message: 'Цієї особи вже немає в таверні.' };
    var curYear = (state.date && state.date.year) || 1142;
    if (hero.lastDueledYear === curYear) {
      return { ok: false, message: hero.firstName + ' вже сходи' + (hero.gender === 'female' ? 'лася' : 'вся') + ' з вами на арені цього року.' };
    }
    return {
      ok: true,
      encounter: {
        kind: 'wandering_hero_duel',
        isArena: true,
        soloLordDuel: true,
        nonLethal: true,
        duelHeroId: hero.id,
        duelHero: hero,
        tier: Math.min(3, Math.max(1, Math.floor((hero.level || 2) / 2))),
        title: 'Поєдинок честі: ' + hero.name,
        desc: 'Чесний нелетальний поєдинок 1 на 1 на арені. Перемога дає +55 зол., +25 Слави, +18 прихильності та -25% до ціни найму.'
      }
    };
  }

  function applyHeroDuelOutcome(state, heroId, won) {
    ensureSimSchema(state);
    var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === heroId; });
    if (!hero) return { ok: false, msg: 'Героя не знайдено.' };
    var curYear = (state.date && state.date.year) || 1142;
    hero.lastDueledYear = curYear;
    var isFem = hero.gender === 'female';
    var heroTitleAcc = isFem ? 'мандрівну героїню' : 'мандрівного героя';
    var heroWordNom = isFem ? 'Героїня' : 'Герой';
    var rivalNom = isFem ? 'ваша запекла суперниця' : 'ваш запеклий суперник';
    var rivalIns = isFem ? 'вашою суперницею' : 'вашим суперником';

    if (won) {
      var goldReward = 55;
      state.resources.gold = (state.resources.gold || 0) + goldReward;
      state.resources.fame = (state.resources.fame || 0) + 25;
      if ((hero.relation || 0) < -15) {
        hero.isRival = true;
        hero.relation = DG.Utils.clamp(hero.relation - 10, -100, 100);
        hero.deeds.unshift((isFem ? 'Зазнала' : 'Зазнав') + ' поразки в поєдинку честі проти «' + state.dynasty.houseName + '» і ' + (isFem ? 'затаїла' : 'затаїв') + ' образу.');
      } else {
        hero.isRival = false;
        hero.relation = DG.Utils.clamp((hero.relation || 0) + 18, -100, 100);
        hero.hireCost = Math.max(60, Math.round((hero.hireCost || 180) * 0.75));
        hero.deeds.unshift((isFem ? 'Визнала' : 'Визнав') + ' майстерність Дому «' + state.dynasty.houseName + '» у чесній дуелі 1 на 1.');
      }
      if (DG.Dynasty && DG.Dynasty.addEventLog) {
        DG.Dynasty.addEventLog(state, '‡ Ви здолали ' + heroTitleAcc + ' ' + hero.name + ' у поєдинку честі (+25 Слави, +' + goldReward + ' зол.)!', 'good');
      }
      var winMsg = 'Перемога в поєдинку честі проти ' + hero.name + '! +25 Слави, +' + goldReward + ' зол.' +
        (hero.isRival ? (' Тепер це ' + rivalNom + '!') : (' ' + heroWordNom + ' ' + (isFem ? 'пройнялася' : 'пройнявся') + ' повагою (+18 прихильності, -25% ціни найму).'));
      return { ok: true, won: true, goldReward: goldReward, msg: winMsg, message: winMsg };
    }

    var wager = Math.min(state.resources.gold || 0, 20);
    state.resources.gold = Math.max(0, (state.resources.gold || 0) - wager);
    hero.fame = (hero.fame || 40) + 14;
    hero.isRival = true;
    hero.relation = DG.Utils.clamp((hero.relation || 0) - 18, -100, 100);
    hero.deeds.unshift((isFem ? 'Здолала' : 'Здолав') + ' у поєдинку честі бійця Дому «' + state.dynasty.houseName + '» (+14 Слави).');
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '† ' + hero.name + ' ' + (isFem ? 'взяла' : 'взяв') + ' гору в поєдинку честі (-' + wager + ' зол.) та ' + (isFem ? 'стала' : 'став') + ' ' + rivalIns + '!', 'danger');
    }
    var lossMsg = hero.name + ' ' + (isFem ? 'перемогла' : 'переміг') + ' у поєдинку честі (-' + wager + ' зол.) і тепер ' + (isFem ? 'стала' : 'став') + ' ' + rivalIns + '!';
    return { ok: true, won: false, goldReward: 0, msg: lossMsg, message: lossMsg };
  }

  function duelWanderingHero(state, heroId, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === heroId && h.status === 'wandering'; });
    if (!hero) return { ok: false, message: 'Цієї особи вже немає в таверні.' };
    var curYear = (state.date && state.date.year) || 1142;
    if (hero.lastDueledYear === curYear) {
      return { ok: false, message: hero.firstName + ' вже сходи' + (hero.gender === 'female' ? 'лася' : 'вся') + ' з вами на арені цього року.' };
    }
    var lord = state.characters && state.characters[state.dynasty.currentLordId];
    var lordFighter = (state.roster || []).find(function (f) { return f.isLord; }) || (state.roster && state.roster[0]);
    var playerScore = ((lordFighter && lordFighter.meleeSkill) || 55) + ((lordFighter && lordFighter.meleeDef) || 10) + ((lord && DG.Dynasty.getEffectiveStats(lord).combat) || 6) * 2 + DG.Utils.randInt(0, 22, r);
    var heroScore = (hero.meleeSkill || 62) + (hero.meleeDef || 14) + DG.Utils.randInt(0, 22, r);
    return applyHeroDuelOutcome(state, heroId, playerScore >= heroScore);
  }

  function recruitWanderingHero(state, heroId) {
    ensureSimSchema(state);
    var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === heroId && h.status === 'wandering'; });
    if (!hero) return { ok: false, message: 'Цей мандрівник уже покинув таверну.' };
    if (hero.isRival && (hero.relation || 0) < 0) {
      return { ok: false, message: hero.name + ' — ' + (hero.gender === 'female' ? 'ваша суперниця' : 'ваш суперник') + ' і відмовляється служити під вашим прапором. Спочатку пригостіть у таверні!' };
    }
    var cost = hero.hireCost || 160;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота для найму ' + hero.name + '.' };
    }
    var maxAct = (DG.Roster && DG.Roster.getMaxActiveSize) ? DG.Roster.getMaxActiveSize(state) : 10;
    var maxRes = (DG.Roster && DG.Roster.getMaxReserveSize) ? DG.Roster.getMaxReserveSize(state) : 10;
    var toReserve = (state.roster || []).length >= maxAct;
    if (toReserve && (state.reserve || []).length >= maxRes) {
      return { ok: false, message: 'У Гвардії та Резерві немає вільних місць!' };
    }

    state.resources.gold -= cost;
    var wDef = (DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[hero.weaponId]) ? hero.weaponId : 'longsword';
    var aDef = (DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[hero.armorId]) ? hero.armorId : 'chainmail';
    var fighter = {
      id: DG.Utils.nextId('fgt'),
      name: hero.name,
      gender: hero.gender,
      age: hero.age,
      role: hero.role,
      dna: hero.dna,
      avatarSeed: hero.avatarSeed,
      teenPortraitKey: hero.teenPortraitKey,
      adultPortraitKey: hero.adultPortraitKey,
      elderPortraitKey: hero.elderPortraitKey,
      level: hero.level || 3,
      xp: 0,
      hp: hero.hp || 88,
      maxHp: hero.hp || 88,
      meleeSkill: hero.meleeSkill || 66,
      rangedSkill: hero.weaponId === 'crossbow' || hero.weaponId === 'hunting_bow' ? 66 : 36,
      meleeDef: hero.meleeDef || 18,
      rangedDef: 10,
      resolve: hero.resolve || 56,
      fatigue: 0,
      maxFatigue: 108,
      dailyWage: hero.dailyWage || 14,
      traits: (hero.traits || []).slice(),
      perks: [],
      perkPoints: Math.max(1, (hero.level || 2) - 1),
      equipment: {
        weapon: wDef,
        offhand: (wDef === 'longsword' || wDef === 'spear' || wDef === 'battle_axe') ? 'heater_shield' : null,
        armor: aDef,
        helmet: 'nasal_helm',
        accessory: null
      },
      bio: (hero.gender === 'female' ? 'Колишня мандрівна героїня' : 'Колишній мандрівний герой') + ' (' + hero.role + ', Слава ' + hero.fame + ', перемог на турнірах: ' + (hero.tournamentWins || 0) + ').',
      isWanderingHero: true
    };
    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(fighter, state, { role: fighter.role });
    }

    if (toReserve) {
      if (!Array.isArray(state.reserve)) state.reserve = [];
      state.reserve.push(fighter);
    } else {
      state.roster.push(fighter);
    }

    hero.status = 'recruited';
    hero.traveling = false;
    // Прибираємо фішку героя з карти, якщо він ще йшов
    if (state.world && Array.isArray(state.world.roamingParties)) {
      state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.heroId !== hero.id; });
    }
    if (DG.Audio) DG.Audio.playSfx('coins');
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '★ ' + (hero.gender === 'female' ? 'Знаменита авантюристка ' : 'Знаменитий авантюрист ') + hero.name + ' приєдна' + (hero.gender === 'female' ? 'лася' : 'вся') + ' до вашої Гвардії!', 'good');
    }
    return {
      ok: true,
      fighter: fighter,
      message: hero.name + ' приєдна' + (hero.gender === 'female' ? 'лася' : 'вся') + ' до ' + (toReserve ? 'Резерву' : 'Гвардії') + '!'
    };
  }

  function tickWanderingHeroesMonthly(state, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    var curYear = (state.date && state.date.year) || 1142;
    var castles = (state.world && state.world.castles) ? state.world.castles.filter(function (c) { return !c.fallenToCrisis; }) : [];
    if (!castles.length) return;

    var activeHeroes = (state.wanderingHeroes || []).filter(function (h) { return h && h.status === 'wandering'; });

    activeHeroes.forEach(function (hero) {
      // Старіння раз на рік
      if ((hero.lastYearAged || curYear) < curYear) {
        var diff = curYear - (hero.lastYearAged || curYear);
        hero.age = (hero.age || 25) + diff;
        hero.lastYearAged = curYear;
        if (hero.age >= 54 && r() < 0.28) {
          hero.status = 'retired';
          hero.traveling = false;
          pushWorldNews(state, '✦ ' + (hero.gender === 'female' ? 'Легендарна авантюристка ' : 'Легендарний авантюрист ') + hero.name + ' (' + hero.age + ' р., Слава ' + hero.fame + ') повіси' + (hero.gender === 'female' ? 'ла' : 'в') + ' меч на цвях і піш' + (hero.gender === 'female' ? 'ла' : 'ов') + ' на спочинок.', hero.castleName || 'Континент', 'dynasty', false);
          return;
        }
      }

      // Підвищення слави, турнірні перемоги або полювання на чудовиськ
      var featRoll = r();
      if (featRoll < 0.14) {
        hero.tournamentWins = (hero.tournamentWins || 0) + 1;
        hero.fame = (hero.fame || 40) + 18;
        hero.level = Math.min(10, (hero.level || 2) + 1);
        hero.meleeSkill = Math.min(92, (hero.meleeSkill || 62) + 2);
        var tCastle = castles.find(function (c) { return c.id === hero.castleId; }) || DG.Utils.pick(castles, r);
        hero.deeds.unshift((hero.gender === 'female' ? 'Виграла' : 'Виграв') + ' лицарський турнір у «' + tCastle.name + '» (' + curYear + ' р.).');
        if (hero.deeds.length > 5) hero.deeds.pop();
        pushWorldNews(state, '★ ' + (hero.gender === 'female' ? 'Мандрівна героїня ' : 'Мандрівний герой ') + hero.name + ' здобу' + (hero.gender === 'female' ? 'ла' : 'в') + ' перемогу на турнірі в «' + tCastle.name + '»!', tCastle.name, 'dynasty', false);
      } else if (featRoll < 0.30) {
        hero.monstersSlain = (hero.monstersSlain || 0) + 1;
        hero.fame = (hero.fame || 40) + 10;
        var prey = DG.Utils.pick(['зграю лютих вовкулак', 'розбійницьку ватагу', 'гніздо лісових упирів', 'велетенського вепра-людожера'], r);
        hero.deeds.unshift('Знищи' + (hero.gender === 'female' ? 'ла' : 'в') + ' ' + prey + ' біля «' + (hero.castleName || 'тракту') + '».');
        if (hero.deeds.length > 5) hero.deeds.pop();
      }

      // Самостійні подорожі картою між замками
      if (!hero.traveling && castles.length > 1 && r() < 0.42) {
        var destC = DG.Utils.pick(castles.filter(function (c) { return c.id !== hero.castleId; }), r);
        var srcC = castles.find(function (c) { return c.id === hero.castleId; }) || castles[0];
        if (destC && srcC) {
          hero.traveling = true;
          hero.destCastleId = destC.id;
          hero.castleName = destC.name;
          if (state.world && Array.isArray(state.world.roamingParties) && state.world.roamingParties.length < 44 && DG.World && DG.World.createRoamingParty) {
            state.world.roamingParties.push(DG.World.createRoamingParty({
              kind: 'wandering_hero',
              heroId: hero.id,
              name: (hero.isRival ? '† ' : '★ ') + hero.name,
              heraldryColor: hero.isRival ? '#b53a3a' : '#d8b25c',
              tier: Math.min(3, Math.max(1, Math.floor((hero.level || 2) / 2))),
              x: srcC.x,
              y: srcC.y,
              destCastleId: destC.id,
              targetX: destC.x,
              targetY: destC.y,
              state: 'travel',
              hostile: false,
              cargoGold: 30
            }));
          } else {
            // Якщо карта переповнена загонами, переміщуємо напряму
            hero.castleId = destC.id;
            hero.x = destC.x;
            hero.y = destC.y;
            hero.traveling = false;
          }
        }
      }
    });

    // Підтримуємо 6–7 живих мандрівних героїв у світі
    var stillActive = (state.wanderingHeroes || []).filter(function (h) { return h && h.status === 'wandering'; });
    if (stillActive.length < 6) {
      var fresh = createWanderingHero(state, r, { age: DG.Utils.randInt(19, 27, r) });
      state.wanderingHeroes.push(fresh);
      pushWorldNews(state, '★ Нова зірка на шляхах краю: ' + fresh.name + ' (' + fresh.role + ', ' + fresh.age + ' р.) з\'яви' + (fresh.gender === 'female' ? 'лася' : 'вся') + ' в «' + fresh.castleName + '»!', fresh.castleName, 'good', false);
    }
  }

  function tickEconomyShocksMonthly(state, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    for (var i = state.economyShocks.length - 1; i >= 0; i--) {
      state.economyShocks[i].monthsLeft -= 1;
      if (state.economyShocks[i].monthsLeft <= 0) {
        state.economyShocks.splice(i, 1);
      }
    }
    while (state.economyShocks.length < 3) {
      var sh = spawnEconomyShock(state, r);
      if (!sh) break;
    }
    if (state.economyShocks.length < 5 && r() < 0.45) {
      var freshShock = spawnEconomyShock(state, r);
      if (freshShock) {
        pushWorldNews(state, freshShock.icon + ' ' + freshShock.rumor, freshShock.castleName, freshShock.mode === 'surplus' ? 'good' : 'normal', false);
      }
    }
  }

  function getHouseDiplomaticWeb(state, houseId) {
    ensureSimSchema(state);
    var dip = state.aiDiplomacy || {};
    var byIdHouse = function (hid) {
      return (state.houses || []).find(function (h) { return h.id === hid; }) || null;
    };
    var bloodTies = (dip.bloodTies || []).filter(function (bt) {
      return bt.houseA === houseId || bt.houseB === houseId;
    }).map(function (bt) {
      var other = byIdHouse(bt.houseA === houseId ? bt.houseB : bt.houseA);
      return { otherHouse: other, spouseA: bt.spouseA, spouseB: bt.spouseB, sinceYear: bt.sinceYear };
    }).filter(function (x) { return Boolean(x.otherHouse); });

    var vendettas = (dip.vendettas || []).filter(function (v) {
      return v.houseA === houseId || v.houseB === houseId;
    }).map(function (v) {
      var other = byIdHouse(v.houseA === houseId ? v.houseB : v.houseA);
      return { otherHouse: other, reason: v.reason, sinceYear: v.sinceYear };
    }).filter(function (x) { return Boolean(x.otherHouse); });

    var coalitions = (dip.coalitions || []).filter(function (col) {
      return (col.memberIds || []).indexOf(houseId) !== -1 || col.targetHouseId === houseId;
    }).map(function (col) {
      return {
        name: col.name,
        isTarget: col.targetHouseId === houseId,
        targetHouse: byIdHouse(col.targetHouseId),
        members: (col.memberIds || []).map(byIdHouse).filter(Boolean),
        monthsLeft: col.monthsLeft || 1
      };
    });

    return { bloodTies: bloodTies, vendettas: vendettas, coalitions: coalitions };
  }

  function succeedAiLord(state, house, reason, rng) {
    var r = rng || Math.random;
    var oldName = house.lord ? house.lord.name : 'Старий лорд';
    var heirs = DG.Dynasty.getHouseHeirs(house);
    var nextLord = heirs.length > 0 ? heirs.shift() : null;

    // Якщо прямих спадкоємців немає, кровний союзник може реально успадкувати володіння!
    if (!nextLord && !house.isKing && state.aiDiplomacy && Array.isArray(state.aiDiplomacy.bloodTies)) {
      var tie = state.aiDiplomacy.bloodTies.find(function (bt) {
        return bt.houseA === house.id || bt.houseB === house.id;
      });
      if (tie) {
        var inheritorId = tie.houseA === house.id ? tie.houseB : tie.houseA;
        var inheritor = (state.houses || []).find(function (h) { return h.id === inheritorId && !h.isPlayer && h.castleId; });
        var houseVillages = (state.world && state.world.pois || []).filter(function (p) { return p.type === 'village' && p.houseId === house.id; });
        var houseCastles = (state.world && state.world.castles || []).filter(function (c) { return c.houseId === house.id && !c.isCapital; });
        if (inheritor && houseCastles.length > 0 && r() < 0.45 && DG.World && DG.World.transferCastleOwnership) {
          var inhCastle = houseCastles[0];
          DG.World.transferCastleOwnership(state, inhCastle.id, inheritor.id);
          if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
          pushWorldNews(state, '♛ Через відсутність прямих спадкоємців у Домі «' + house.name + '» замок «' + inhCastle.name + '» за правом крові перейшов до Дому «' + inheritor.name + '»!', inhCastle.name, 'dynasty', true);
        } else if (inheritor && houseVillages.length > 0 && r() < 0.65 && DG.World && DG.World.transferVillageOwnership) {
          var inhVil = houseVillages[0];
          DG.World.transferVillageOwnership(state, inhVil.id, inheritor.id);
          if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
          pushWorldNews(state, '§ За кровним шлюбним правом село «' + inhVil.name + '» після смерті лорда «' + house.name + '» відійшло Дому «' + inheritor.name + '»!', inhVil.name, 'dynasty', false);
        }
      }
    }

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
    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(nextLord, state, {
        region: house.kingdomIndex === 1 ? 'south' : 'north',
        isKing: Boolean(house.isKing),
        isRoyalHouse: Boolean(house.isKing)
      });
    }
    // Нові стосунки до гравця залежно від рис спадкоємця
    var traitMod = DG.Dynasty.getTraitRelationBonus(nextLord);
    house.relation = DG.Utils.clamp(Math.round((house.relation || 0) * 0.45 + traitMod + DG.Utils.randInt(-12, 12, r)), -100, 100);
    if (DG.Dynasty.replenishHouseCandidates) {
      DG.Dynasty.replenishHouseCandidates(house, state.date ? state.date.year : 1142, r, state);
    }
    var titleWord = house.isKing ? 'Король' : 'Князь';
    var inheritVerb = nextLord.gender === 'female' ? 'успадкувала' : 'успадкував';
    var traitTxt = (nextLord.traits || []).map(function (tid) { return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : ''; }).filter(Boolean).join(', ');
    var headline = titleWord + ' ' + oldName + ' (Дім «' + house.name + '») ' + (reason || 'помер') + '; владу ' + inheritVerb + ' ' + nextLord.name + (traitTxt ? ' (' + traitTxt + ')' : '') + '!';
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

    // 3. Кровні шлюби, союзи, зради та коаліції Домів (жива політика континенту!)
    if (r() < 0.28) {
      var h1 = DG.Utils.pick(aiHouses, r);
      var h2 = DG.Utils.pick(aiHouses.filter(function (x) { return x.id !== h1.id && !areAiHousesAtWar(state, h1.id, x.id); }), r);
      if (h1 && h2 && !areAiHousesAllied(state, h1.id, h2.id)) {
        state.aiDiplomacy.alliances.push({ a: h1.id, b: h2.id, sinceYear: state.date.year });
        if (state.aiDiplomacy.alliances.length > 10) state.aiDiplomacy.alliances.shift();
        var heirs1 = DG.Dynasty.getHouseHeirs ? DG.Dynasty.getHouseHeirs(h1) : [];
        var heirs2 = DG.Dynasty.getHouseHeirs ? DG.Dynasty.getHouseHeirs(h2) : [];
        var groomOrBride = heirs1[0] ? heirs1[0].name : (h1.lord && h1.lord.name);
        var partner = heirs2.find(function (c) { return !heirs1[0] || c.gender !== heirs1[0].gender; }) || (h2.lord && h2.lord);
        var partnerName = partner ? partner.name : 'представником роду';
        state.aiDiplomacy.bloodTies.push({
          id: DG.Utils.nextId('bt'),
          houseA: h1.id,
          houseB: h2.id,
          spouseA: groomOrBride || h1.name,
          spouseB: partnerName,
          sinceYear: state.date.year
        });
        if (state.aiDiplomacy.bloodTies.length > 12) state.aiDiplomacy.bloodTies.shift();
        // Примирення старої ворожнечі через шлюб
        state.aiDiplomacy.vendettas = state.aiDiplomacy.vendettas.filter(function (v) {
          return !((v.houseA === h1.id && v.houseB === h2.id) || (v.houseA === h2.id && v.houseB === h1.id));
        });
        var coupleTxt = (groomOrBride && partnerName) ? (' (' + groomOrBride + ' та ' + partnerName + ')') : '';
        pushWorldNews(state, '❖ Доми «' + h1.name + '» та «' + h2.name + '» скріпили кровний союз шлюбом' + coupleTxt + '.', 'Дипломатія', 'dynasty', false);
      }
    }

    // 3a. Зради союзників і спалахи кровної ворожнечі
    if (state.aiDiplomacy.alliances.length > 0 && r() < 0.14) {
      var betrayIdx = Math.floor(r() * state.aiDiplomacy.alliances.length);
      var broken = state.aiDiplomacy.alliances.splice(betrayIdx, 1)[0];
      var traitor = state.houses.find(function (h) { return h.id === broken.a && !h.isPlayer && h.castleId; });
      var victim = state.houses.find(function (h) { return h.id === broken.b && !h.isPlayer && h.castleId; });
      if (traitor && victim) {
        state.aiDiplomacy.bloodTies = state.aiDiplomacy.bloodTies.filter(function (bt) {
          return !((bt.houseA === traitor.id && bt.houseB === victim.id) || (bt.houseA === victim.id && bt.houseB === traitor.id));
        });
        state.aiDiplomacy.vendettas.push({
          id: DG.Utils.nextId('vnd'),
          houseA: traitor.id,
          houseB: victim.id,
          reason: 'віроломна зрада союзної клятви',
          sinceYear: state.date.year,
          intensity: 3
        });
        if (state.aiDiplomacy.vendettas.length > 8) state.aiDiplomacy.vendettas.shift();
        pushWorldNews(state, '† ЗРАДА! Дім «' + traitor.name + '» розірвав союз і завдав удару в спину Дому «' + victim.name + '» — спалахнула кровна ворожнеча!', traitor.castleName || 'Континент', 'danger', true);
      }
    }

    // 3b. Коаліції проти надмірно сильних або ворожих Домів
    for (var ci = state.aiDiplomacy.coalitions.length - 1; ci >= 0; ci--) {
      state.aiDiplomacy.coalitions[ci].monthsLeft -= 1;
      if (state.aiDiplomacy.coalitions[ci].monthsLeft <= 0) {
        var colEnded = state.aiDiplomacy.coalitions.splice(ci, 1)[0];
        pushWorldNews(state, 'Коаліція «' + colEnded.name + '» вичерпала свої сили й розпалася.', 'Дипломатія', 'normal', false);
      }
    }
    if (state.aiDiplomacy.coalitions.length < 2 && aiHouses.length >= 4 && r() < 0.16) {
      // Шукаємо найсильніший не-королівський або розрослий Дім як ціль коаліції
      var ranked = aiHouses.slice().sort(function (a, b) {
        var aScore = (state.world.castles || []).filter(function (c) { return c.houseId === a.id; }).length * 3 +
          (state.world.pois || []).filter(function (p) { return p.type === 'village' && p.houseId === a.id; }).length;
        var bScore = (state.world.castles || []).filter(function (c) { return c.houseId === b.id; }).length * 3 +
          (state.world.pois || []).filter(function (p) { return p.type === 'village' && p.houseId === b.id; }).length;
        return bScore - aScore;
      });
      var colTarget = ranked[0];
      var colPool = aiHouses.filter(function (h) {
        return h.id !== colTarget.id && !areAiHousesAllied(state, h.id, colTarget.id);
      });
      if (colTarget && colPool.length >= 2) {
        var m1 = colPool[0];
        var m2 = colPool[1];
        var colMembers = [m1.id, m2.id];
        if (colPool[2] && r() < 0.5) colMembers.push(colPool[2].id);
        var colName = DG.Utils.pick(COALITION_NAMES, r);
        state.aiDiplomacy.coalitions.push({
          id: DG.Utils.nextId('col'),
          name: colName,
          leaderHouseId: m1.id,
          memberIds: colMembers,
          targetHouseId: colTarget.id,
          formedYear: state.date.year,
          monthsLeft: DG.Utils.randInt(10, 18, r)
        });
        var memNames = colMembers.map(function (mid) {
          var mh = state.houses.find(function (x) { return x.id === mid; });
          return mh ? '«' + mh.name + '»' : '';
        }).filter(Boolean).join(', ');
        pushWorldNews(state, '◈ Сформовано коаліцію «' + colName + '» (' + memNames + ') проти посилення Дому «' + colTarget.name + '»!', colTarget.castleName || 'Континент', 'danger', true);
      }
    }

    // Живе народження нових спадкоємців у феодальних Домах із власними унікальними портретами та ДНК
    if (r() < 0.34) {
      var fertileHouses = aiHouses.filter(function (h) {
        var hl = DG.Dynasty.getHouseHeirs ? DG.Dynasty.getHouseHeirs(h) : [];
        return h.lord && (h.lord.age || 30) <= 52 && hl.length < 4;
      });
      if (fertileHouses.length && DG.Dynasty && DG.Dynasty.createCharacter) {
        var fh = DG.Utils.pick(fertileHouses, r);
        var babyGender = r() < 0.5 ? 'female' : 'male';
        var babyDna = (fh.lord && fh.lord.dna && DG.Portrait && DG.Portrait.mixDNA)
          ? DG.Portrait.mixDNA(fh.lord.dna, DG.Portrait.generateDNA(r, babyGender), babyGender, r)
          : undefined;
        var aiBaby = DG.Dynasty.createCharacter({
          age: 0,
          birthYear: state.date ? state.date.year : 1142,
          birthMonth: state.date ? state.date.month : 1,
          houseId: fh.id,
          gender: babyGender,
          dna: babyDna,
          parentIds: fh.lord ? [fh.lord.id] : []
        }, r);
        if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
          DG.Portrait.ensureCharacterPortrait(aiBaby, state, {
            region: fh.kingdomIndex === 1 ? 'south' : 'north',
            isRoyalHouse: Boolean(fh.isKing)
          });
        }
        if (!Array.isArray(fh.heirs)) fh.heirs = [];
        fh.heirs.push(aiBaby);
        pushWorldNews(
          state,
          'У Домі «' + fh.name + '» ' + (babyGender === 'female' ? 'народилася спадкоємиця ' : 'народився спадкоємець ') + aiBaby.name + '!',
          fh.castleName || fh.name,
          'dynasty',
          false
        );
      }
    }

    // 3c. Сезонні живі події краю (ярмарки, врожаї, фестивалі менестрелів)
    for (var ei = state.worldEvents.length - 1; ei >= 0; ei--) {
      state.worldEvents[ei].monthsLeft -= 1;
      if (state.worldEvents[ei].monthsLeft <= 0) {
        state.worldEvents.splice(ei, 1);
      }
    }
    if (state.worldEvents.length < 2 && r() < 0.36) {
      var sInf = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : { id: 'spring' };
      var castles = (state.world && state.world.castles) ? state.world.castles.filter(function (c) { return !c.fallenToCrisis; }) : [];
      var vils = (state.world && state.world.pois) ? state.world.pois.filter(function (p) { return p.type === 'village' && !(p.raidedMonths > 0); }) : [];
      var evRoll = r();
      if (evRoll < 0.45 && castles.length) {
        var fairCastle = DG.Utils.pick(castles, r);
        fairCastle.prosperity = Math.min(100, (fairCastle.prosperity || 65) + 10);
        if (fairCastle.marketStock) {
          Object.keys(fairCastle.marketStock).forEach(function (gk) {
            fairCastle.marketStock[gk] = Math.min(28, (fairCastle.marketStock[gk] || 4) + 5);
          });
        }
        state.worldEvents.push({
          id: DG.Utils.nextId('wev'),
          kind: 'grand_fair',
          icon: '❖',
          title: 'Велика Ярмарка у «' + fairCastle.name + '»',
          castleId: fairCastle.id,
          locId: fairCastle.id,
          castleName: fairCastle.name,
          locName: fairCastle.name,
          monthsLeft: 2,
          desc: 'Купці з усього краю завезли повні вози товарів (+10 процвітання, повні ринки).'
        });
        pushWorldNews(state, '❖ У твердині «' + fairCastle.name + '» відкрилася Велика Ярмарка — ринки переповнені товарами!', fairCastle.name, 'good', false);
      } else if (evRoll < 0.80 && vils.length && sInf.id !== 'winter') {
        var harvVil = DG.Utils.pick(vils, r);
        harvVil.prosperity = Math.min(100, (harvVil.prosperity || 60) + 12);
        harvVil.foodStock = Math.min(160, (harvVil.foodStock || 50) + 40);
        state.worldEvents.push({
          id: DG.Utils.nextId('wev'),
          kind: 'bumper_harvest',
          icon: '❧',
          title: 'Щедрий урожай у «' + harvVil.name + '»',
          locId: harvVil.id,
          castleName: harvVil.name,
          locName: harvVil.name,
          monthsLeft: 2,
          desc: 'Повні комори провіанту (+40 запасів їжі та +12 процвітання).'
        });
        pushWorldNews(state, '❧ У селі «' + harvVil.name + '» зібрали рекордний урожай — комори переповнені провіантом!', harvVil.name, 'good', false);
      } else if (castles.length) {
        var bardCastle = DG.Utils.pick(castles, r);
        state.worldEvents.push({
          id: DG.Utils.nextId('wev'),
          kind: 'minstrel_festival',
          icon: '♪',
          title: 'Свято Менестрелів у «' + bardCastle.name + '»',
          castleId: bardCastle.id,
          locId: bardCastle.id,
          castleName: bardCastle.name,
          locName: bardCastle.name,
          monthsLeft: 2,
          desc: 'Таверни гудуть піснями про героїв, а рекрути й торговці стікаються до стін замку.'
        });
        pushWorldNews(state, '♪ У «' + bardCastle.name + '» триває Свято Менестрелів — у тавернах повно чуток та шукачів пригод.', bardCastle.name, 'dynasty', false);
      }
    }

    // 3d. Оновлення сезонних економічних шоків (таверни й торгівля) та мандрівних героїв
    tickEconomyShocksMonthly(state, r);
    tickWanderingHeroesMonthly(state, r);

    // 4. Феодальні війни за села та ЗАМКИ (з урахуванням кровної ворожнечі й коаліцій!)
    if (state.aiDiplomacy.wars.length < 3 && r() < 0.30) {
      var att = null;
      var def = null;
      // Пріоритет 1: активна коаліція або кровна ворожнеча
      if (state.aiDiplomacy.coalitions.length && r() < 0.55) {
        var activeCol = DG.Utils.pick(state.aiDiplomacy.coalitions, r);
        att = aiHouses.find(function (h) { return h.id === activeCol.leaderHouseId; });
        def = aiHouses.find(function (h) { return h.id === activeCol.targetHouseId; });
      } else if (state.aiDiplomacy.vendettas.length && r() < 0.60) {
        var vnd = DG.Utils.pick(state.aiDiplomacy.vendettas, r);
        att = aiHouses.find(function (h) { return h.id === vnd.houseA; });
        def = aiHouses.find(function (h) { return h.id === vnd.houseB; });
      }
      if (!att || !def || att.id === def.id || areAiHousesAtWar(state, att.id, def.id)) {
        att = DG.Utils.pick(aiHouses.filter(function (h) { return !h.isKing; }), r) || aiHouses[0];
        var candidates = aiHouses.filter(function (h) { return h.id !== att.id && !areAiHousesAllied(state, att.id, h.id) && !areAiHousesAtWar(state, att.id, h.id); });
        def = candidates.length ? DG.Utils.pick(candidates, r) : null;
      }

      var defVillages = def ? (state.world.pois || []).filter(function (p) { return p.type === 'village' && p.houseId === def.id; }) : [];
      var defCastles = def ? (state.world.castles || []).filter(function (c) { return c.houseId === def.id && !c.isCapital && !c.fallenToCrisis; }) : [];
      var attCastle = att ? state.world.castles.find(function (c) { return c.houseId === att.id; }) : null;

      if (att && def && attCastle && (defCastles.length || defVillages.length)) {
        var siegeCastle = (defCastles.length > 0 && (defVillages.length === 0 || r() < 0.38)) ? DG.Utils.pick(defCastles, r) : null;
        var targetVil = !siegeCastle && defVillages.length ? DG.Utils.pick(defVillages, r) : null;
        if (siegeCastle) {
          state.aiDiplomacy.wars.push({ attackerId: att.id, defenderId: def.id, targetCastleId: siegeCastle.id, startYear: state.date.year, monthsLeft: 10 });
          state.world.roamingParties.push(DG.World.createRoamingParty({
            kind: 'house_war_army',
            name: 'Облогове військо «' + att.name + '»',
            houseId: att.id,
            heraldryColor: att.heraldry.primary,
            tier: 3,
            x: attCastle.x, y: attCastle.y,
            homeCastleId: attCastle.id,
            destCastleId: siegeCastle.id,
            targetX: siegeCastle.x, targetY: siegeCastle.y,
            state: 'siege',
            cargoGold: 110,
            cargoFood: 45
          }));
          pushWorldNews(state, '‡ Дім «' + att.name + '» кинув виклик Дому «' + def.name + '» і повів облогову армію на замок «' + siegeCastle.name + '»!', siegeCastle.name, 'danger', true);
        } else if (targetVil) {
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

    // 8. Живі сюжети, іменні Лорди на карті, посли, Сейм, зв'язки Гвардії та Турнір
    if (DG.LivingStory && DG.LivingStory.tickLivingStoryMonthly) {
      DG.LivingStory.tickLivingStoryMonthly(state, r);
    }
  }

  function handleSimArrival(state, rp, rng) {
    ensureSimSchema(state);
    var r = rng || Math.random;
    var world = state.world;

    if (rp.kind === 'wandering_hero') {
      var hero = (state.wanderingHeroes || []).find(function (h) { return h && h.id === rp.heroId; });
      if (hero && hero.status === 'wandering') {
        var destC = (world.castles || []).find(function (c) { return c.id === rp.destCastleId; });
        if (destC) {
          hero.castleId = destC.id;
          hero.castleName = destC.name;
          hero.x = destC.x;
          hero.y = destC.y;
        }
        hero.traveling = false;
      }
      return true;
    }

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
      var attHouse = state.houses.find(function (h) { return h.id === rp.houseId; });
      if (rp.destCastleId && attHouse) {
        var tCastle = (world.castles || []).find(function (c) { return c.id === rp.destCastleId && !c.isCapital && !c.isPlayer; });
        if (tCastle && tCastle.houseId !== attHouse.id) {
          var prevHouse = state.houses.find(function (h) { return h.id === tCastle.houseId; });
          var prevName = prevHouse ? prevHouse.name : 'попередніх господарів';
          if (r() < 0.56 && DG.World && DG.World.transferCastleOwnership) {
            DG.World.transferCastleOwnership(state, tCastle.id, attHouse.id);
            if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
            pushWorldNews(state, '⚑ ПАДІННЯ ТВЕРДИНІ! Дім «' + attHouse.name + '» штурмом узяв замок «' + tCastle.name + '» у Дому «' + prevName + '» — кордони континенту змінилися!', tCastle.name, 'dynasty', true);
          } else {
            tCastle.prosperity = Math.max(25, (tCastle.prosperity || 65) - 12);
            pushWorldNews(state, '◈ Гарнізон Дому «' + prevName + '» відстояв мури «' + tCastle.name + '» проти облоги «' + attHouse.name + '»!', tCastle.name, 'normal', false);
          }
        }
        return true;
      }

      var tVil = (world.pois || []).find(function (p) { return p.id === rp.destPoiId && p.type === 'village'; });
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
    if (a.kind === 'wandering_hero' || b.kind === 'wandering_hero') return false;
    if (a.kind === 'house_war_army' && b.houseId && b.houseId !== a.houseId && (areAiHousesAtWar(state, a.houseId, b.houseId) || b.hostile)) {
      return true;
    }
    return false;
  }

  function getPlayerCaravanSummary(state) {
    if (!state || !state.world) {
      return { count: 0, maxCount: 1, underAttackCount: 0, totalExpectedDailyGold: 0, goldenAgeMult: 1, caravans: [] };
    }
    var chk = canDispatchPlayerCaravan(state);
    var gaMult = (state.goldenAge && state.goldenAge.active) ? 1.15 : 1.0;
    var active = (state.world.roamingParties || []).filter(function (rp) { return rp && rp.kind === 'player_caravan'; });
    var underAttackCount = 0;
    var caravans = active.map(function (pc) {
      if (pc.underAttack) underAttackCount++;
      var escorts = (state.reserve || []).filter(function (rf) { return rf && rf.caravanEscortId === pc.id; }).length;
      return {
        id: pc.id,
        name: pc.name || 'Караван Дому',
        daysUntilPayout: pc.daysUntilPayout != null ? pc.daysUntilPayout : PLAYER_CARAVAN_PAYOUT_DAYS,
        underAttack: Boolean(pc.underAttack),
        rescueDaysLeft: pc.rescueDaysLeft || 0,
        escortCount: escorts
      };
    });
    var dailyPerCaravan = (62.5 / Math.max(1, PLAYER_CARAVAN_PAYOUT_DAYS)) * gaMult;
    return {
      count: active.length,
      maxCount: (chk && chk.maxCount) || 1,
      underAttackCount: underAttackCount,
      totalExpectedDailyGold: Number((active.length * dailyPerCaravan).toFixed(2)),
      goldenAgeMult: gaMult,
      caravans: caravans
    };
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
    getCastleMarketStock: getCastleMarketStock,
    recordCastleMarketPurchase: recordCastleMarketPurchase,
    buyMarketItem: buyMarketItem,
    canDispatchPlayerCaravan: canDispatchPlayerCaravan,
    createPlayerCaravan: createPlayerCaravan,
    getPlayerCaravanSummary: getPlayerCaravanSummary,
    getAverageWarbandLevel: getAverageWarbandLevel,
    trySpawnBountyHunter: trySpawnBountyHunter,
    replenishRegionalMarkets: replenishRegionalMarkets,
    buildWorkshop: buildWorkshop,
    processWeeklyWorkshops: processWeeklyWorkshops,
    ensureLivingWorldSchema: ensureLivingWorldSchema,
    createWanderingHero: createWanderingHero,
    getWanderingHeroesAtCastle: getWanderingHeroesAtCastle,
    treatWanderingHero: treatWanderingHero,
    createHeroDuelEncounter: createHeroDuelEncounter,
    applyHeroDuelOutcome: applyHeroDuelOutcome,
    duelWanderingHero: duelWanderingHero,
    recruitWanderingHero: recruitWanderingHero,
    tickWanderingHeroesMonthly: tickWanderingHeroesMonthly,
    spawnEconomyShock: spawnEconomyShock,
    getActiveEconomyShock: getActiveEconomyShock,
    getCastleContractBonusMult: getCastleContractBonusMult,
    getTavernRumors: getTavernRumors,
    tickEconomyShocksMonthly: tickEconomyShocksMonthly,
    getHouseDiplomaticWeb: getHouseDiplomaticWeb
  };
  DG.Economy = DG.WorldSim;
})(window.DG = window.DG || {});
