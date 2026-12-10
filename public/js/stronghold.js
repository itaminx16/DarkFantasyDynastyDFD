(function (DG) {
  'use strict';

  var BUILDINGS = {
    smithy: {
      id: 'smithy',
      name: 'Кузня Майстрів',
      icon: '◈',
      desc: 'Відкриває крафт і гартування зброї/броні, а на 3 рівні — кування Спадкової Реліквії Роду (+1% сили за кожного вбитого ворога в історії роду).',
      levels: [
        '1 рів.: Крафт спорядження II рівня та прапора Дому.',
        '2 рів.: Крафт елітної зброї й панцирів III рівня.',
        '3 рів.: Доступне кування Спадкової Реліквії Роду!'
      ],
      costs: {
        2: { gold: 220, food: 30 },
        3: { gold: 480, food: 60 }
      }
    },
    training: {
      id: 'training',
      name: 'Тренувальний Плац',
      icon: '‡',
      desc: 'Усі бійці в резерві та вкладці «Династія» (разом зі спадкоємцями) пасивно отримують досвід щотижня.',
      levels: [
        '1 рів.: +12 XP щотижня кожному резервісту та родичу.',
        '2 рів.: +24 XP щотижня кожному резервісту та родичу.',
        '3 рів.: +40 XP щотижня та посилений вишкіл молоді.'
      ],
      costs: {
        2: { gold: 180, food: 25 },
        3: { gold: 380, food: 50 }
      }
    },
    maester: {
      id: 'maester',
      name: 'Вежа Мейстера (Лазарет)',
      icon: '✧',
      desc: 'Прискорює щоденне загоєння ран (+2/+4/+7 HP/день) і дозволяє назавжди вилікувати важку постійну травму ветерана.',
      levels: [
        '1 рів.: +2 HP/день загоювання; лікування травми: 260 зол.',
        '2 рів.: +4 HP/день загоювання; лікування травми: 200 зол.',
        '3 рів.: +7 HP/день загоювання; лікування травми: 150 зол.'
      ],
      costs: {
        2: { gold: 200, food: 25 },
        3: { gold: 420, food: 50 }
      }
    },
    crypt: {
      id: 'crypt',
      name: 'Склеп та Зала Слави',
      icon: '◈',
      desc: 'Зберігає щити й імена померлих правителів роду. Слава предків підносить стартовий бойовий дух (Мораль) усього загону в бою.',
      levels: [
        '1 рів.: Пам\'ять роду підтримує бойовий дух.',
        '2 рів.: +3 Рішучості та +50% впливу слави предків.',
        '3 рів.: +6 Рішучості й Впевнений старт моралі при славі предків!'
      ],
      costs: {
        2: { gold: 160, food: 20 },
        3: { gold: 360, food: 45 }
      }
    }
  };

  var SMITHY_RECIPES = [
    { itemId: 'battle_standard', reqLevel: 1, gold: 120, food: 10 },
    { itemId: 'arming_sword', reqLevel: 1, gold: 85, food: 5 },
    { itemId: 'war_axe', reqLevel: 1, gold: 95, food: 5 },
    { itemId: 'war_hammer', reqLevel: 1, gold: 105, food: 5 },
    { itemId: 'kite_shield', reqLevel: 1, gold: 70, food: 5 },
    { itemId: 'chainmail', reqLevel: 1, gold: 100, food: 10 },
    { itemId: 'kettle_helm', reqLevel: 1, gold: 75, food: 5 },
    { itemId: 'greatsword', reqLevel: 2, gold: 220, food: 15 },
    { itemId: 'pike_lance', reqLevel: 2, gold: 185, food: 12 },
    { itemId: 'war_bow', reqLevel: 2, gold: 200, food: 10 },
    { itemId: 'heavy_crossbow', reqLevel: 2, gold: 250, food: 15 },
    { itemId: 'tower_shield', reqLevel: 2, gold: 140, food: 10 },
    { itemId: 'half_plate', reqLevel: 2, gold: 215, food: 15 },
    { itemId: 'great_helm', reqLevel: 2, gold: 165, food: 10 },
    { itemId: 'silver_sword', reqLevel: 2, gold: 205, food: 10 },
    { itemId: 'silver_crossbow', reqLevel: 2, gold: 245, food: 12 },
    { itemId: 'fire_pot', reqLevel: 1, gold: 45, food: 4 },
    { itemId: 'smoke_bomb', reqLevel: 1, gold: 38, food: 3 }
  ];

  var TEMPER_MAP = {
    rusty_sword: { targetId: 'arming_sword', gold: 65 },
    wood_axe: { targetId: 'war_axe', gold: 70 },
    militia_spear: { targetId: 'pike_lance', gold: 135 },
    short_bow: { targetId: 'war_bow', gold: 135 },
    light_crossbow: { targetId: 'heavy_crossbow', gold: 145 },
    buckler: { targetId: 'kite_shield', gold: 55 },
    kite_shield: { targetId: 'tower_shield', gold: 85 },
    padded_cap: { targetId: 'kettle_helm', gold: 55 },
    kettle_helm: { targetId: 'great_helm', gold: 105 },
    gambeson: { targetId: 'chainmail', gold: 80 },
    chainmail: { targetId: 'half_plate', gold: 130 }
  };

  var BASE_PROFILES = {
    castle: {
      id: 'castle',
      name: 'Родовий Замок',
      icon: '♜',
      subtitle: 'Твердиня шляхетного роду',
      buildingNames: {
        smithy: 'Кузня Майстрів',
        training: 'Тренувальний Плац',
        maester: 'Вежа Мейстера (Лазарет)',
        crypt: 'Склеп та Зала Слави'
      }
    },
    mercenary_camp: {
      id: 'mercenary_camp',
      name: 'Укріплений Табір Вільних Мечів',
      icon: '▲',
      subtitle: 'Пасивний дохід корчми та -20% до вартості найму рекрутів',
      buildingNames: {
        smithy: 'Польова Зброярня Дезертирів',
        training: 'Корчма-Плац Вільних Мечів (+дохід/тиж.)',
        maester: 'Намет Польового Хірурга',
        crypt: 'Прапор Полеглих Побратимів'
      }
    },
    necropolis: {
      id: 'necropolis',
      name: 'Похмурий Некрополь',
      icon: '†',
      subtitle: 'Яма Плоті для зшивання зомбі та кістяна кузня',
      buildingNames: {
        smithy: 'Кістяна Кузня Некроманта',
        training: 'Яма Плоті (Створення Зомбі)',
        maester: 'Чорний Обеліск Відновлення',
        crypt: 'Склеп Володаря Смерті'
      }
    },
    crimson_manor: {
      id: 'crimson_manor',
      name: 'Багряний Маєток',
      icon: '◆',
      subtitle: 'Темниця крові для бранців та підсилення інтриг',
      buildingNames: {
        smithy: 'Тіньова Майстерня Ночі',
        training: 'Зала Нічного Вишколу',
        maester: 'Багряна Темниця Крові',
        crypt: 'Вівтар Кровороду'
      }
    },
    wolf_sanctuary: {
      id: 'wolf_sanctuary',
      name: 'Древнє Капище в Хащах',
      icon: '♞',
      subtitle: 'Природне укриття Зграї від Інквізиції та лісові вівтарі',
      buildingNames: {
        smithy: 'Кузня Звірячого Ікла',
        training: 'Схил Полювання Зграї',
        maester: 'Джерело Древніх Трав',
        crypt: 'Тотем Первісного Вовка (Щит від Інквізиції)'
      }
    },
    swamp_hut: {
      id: 'swamp_hut',
      name: 'Хатина на Курячих Лапах / Серце Трясовини',
      icon: '✧',
      subtitle: 'Котли Зіллєваріння для еліксирів і проклятих отрут та Вівтар Проклять',
      buildingNames: {
        smithy: 'Котли Зіллєваріння',
        training: 'Круг Болотних Духів',
        maester: 'Вівтар Проклять і Гнилі',
        crypt: 'Коріння Предковічного Багна'
      }
    },
    dawn_bastion: {
      id: 'dawn_bastion',
      name: 'Фортеця Ордену / Бастіон Світанку',
      icon: '☩',
      subtitle: 'Срібна Майстерня (-35% на срібло) та Релікварій Святих (+шкода нечисті)',
      buildingNames: {
        smithy: 'Срібна Майстерня Ордену',
        training: 'Стрільбище Арбалетників Світанку',
        maester: 'Лазарет Капеланів',
        crypt: 'Релікварій Святих (+проти нечисті)'
      }
    },
    black_citadel: {
      id: 'black_citadel',
      name: 'Чорна Цитадель / Руїни Зради',
      icon: '⚑',
      subtitle: 'Арена Кривавих Жертв — страти полонених лордів назавжди підсилюють Лицаря',
      buildingNames: {
        smithy: 'Горно Пекельної Сталі',
        training: 'Арена Кривавих Жертв',
        maester: 'Обеліск Тілесного Гарту',
        crypt: 'Трон Клятвопорушника'
      }
    },
    sacred_grove: {
      id: 'sacred_grove',
      name: 'Серцевічне Древо / Священний Гай',
      icon: '❧',
      subtitle: 'Живі тернові мури й пробудження лісових гаїв для доходу',
      buildingNames: {
        smithy: 'Майстерня Коріння та Луків',
        training: 'Лисячі Стежки Звіроловів',
        maester: 'Джерело Живої Кори',
        crypt: 'Серцевічне Древо Предків'
      }
    },
    plague_tower: {
      id: 'plague_tower',
      name: 'Таємна Лабораторія / Чумна Вежа',
      icon: '✧',
      subtitle: 'Алхімічний Цех стимуляторів, Анатомічний Театр та Віварій мутагенів',
      buildingNames: {
        smithy: 'Алхімічний Цех',
        training: 'Анатомічний Театр',
        maester: 'Госпіталь Пришвидшеного Лікування (3x)',
        crypt: 'Віварій Піддослідних Монстрів'
      }
    },
    longhouse: {
      id: 'longhouse',
      name: 'Довгий Дім / Зала Воїнів (Мідгард-холл)',
      icon: '†',
      subtitle: 'Вогнище Скальдів (+Мораль) та -25% ціна вербування північних воїнів',
      buildingNames: {
        smithy: 'Кузня Північних Сокир',
        training: 'Площа Метання Списів',
        maester: 'Вогнище Скальдів (+Мораль)',
        crypt: 'Курган Полеглих Берсерків'
      }
    }
  };

  function getBaseType(state) {
    if (state && state.strongholdType && BASE_PROFILES[state.strongholdType]) {
      return state.strongholdType;
    }
    var orig = state && state.originId;
    if (orig === 'deserters') return 'mercenary_camp';
    if (orig === 'necromancer') return 'necropolis';
    if (orig === 'vampire') return 'crimson_manor';
    if (orig === 'werewolf') return 'wolf_sanctuary';
    if (orig === 'witch') return 'swamp_hut';
    if (orig === 'dhampir') return 'dawn_bastion';
    if (orig === 'cursed_knight') return 'black_citadel';
    if (orig === 'leshy') return 'sacred_grove';
    if (orig === 'plague_doctor') return 'plague_tower';
    if (orig === 'ulfhednar') return 'longhouse';
    return 'castle';
  }

  function getBaseProfile(state) {
    return BASE_PROFILES[getBaseType(state)] || BASE_PROFILES.castle;
  }

  function getBuildingDef(state, key) {
    var base = BUILDINGS[key];
    if (!base) return null;
    var prof = getBaseProfile(state);
    var customName = prof && prof.buildingNames && prof.buildingNames[key];
    if (!customName || customName === base.name) return base;
    return Object.assign({}, base, { name: customName });
  }

  var CASTLE_FOUND_COST = 7500;
  var OUTPOST_FOUND_COST = 1500;
  var OUTPOST_FOUND_FOOD = 60;
  var OUTPOST_UPGRADE_TO_CASTLE_COST = 6500;
  var OUTPOST_STASH_CAPACITY = 24;
  var OUTPOST_MIN_CITY_DIST = 10;

  var RELIC_EPITHETS = {
    titan_slayer: { key: 'titan_slayer', name: 'Вбивця Титана', desc: '+15% урону по орках, звірах і босах', targetTags: ['orc', 'beast', 'boss'], dmgBonus: 0.15 },
    undead_bane: { key: 'undead_bane', name: 'Гроза Могил', desc: '+15% урону по нежиті та вампірах', targetTags: ['undead', 'vampire'], dmgBonus: 0.15 },
    sivergrad_dawn: { key: 'sivergrad_dawn', name: 'Світанок Сіверграда', desc: '+10 Рішучості союзникам у радіусі 2 гексів', auraResolve: 10, auraRadius: 2 },
    crown_sovereign: { key: 'crown_sovereign', name: 'Вінець Суверена', desc: '+10% урону та +5 до влучності', flatDmgBonus: 0.10, hitBonus: 5 },
    tourney_champion: { key: 'tourney_champion', name: 'Тріумфатор Арени', desc: '+8 до влучності', hitBonus: 8 }
  };

  function getPlayerOutpost(state) {
    if (!state || !state.world || !Array.isArray(state.world.outposts)) return null;
    var pHouseId = (state.dynasty && state.dynasty.playerHouseId) || 'house_player';
    return state.world.outposts.find(function (o) {
      return o && (o.isPlayer || o.houseId === pHouseId);
    }) || null;
  }

  function hasAccessibleBase(state) {
    if (!state) return false;
    return Boolean(getPlayerHomeCastle(state) || getPlayerOutpost(state));
  }

  function getCampTavernWeeklyGold(state) {
    if (!state || !hasAccessibleBase(state) || getBaseType(state) !== 'mercenary_camp') return 0;
    var lvl = getBuildingLevel(state, 'training');
    return 45 + (lvl - 1) * 35;
  }

  function getOriginRecruitDiscount(state) {
    if (!state) return 1.0;
    var bt = getBaseType(state);
    if (bt === 'mercenary_camp') return 0.80;
    if (bt === 'longhouse') return 0.75;
    return 1.0;
  }

  function hasInquisitionShield(state) {
    if (!state || !hasAccessibleBase(state)) return false;
    var bt = getBaseType(state);
    return bt === 'wolf_sanctuary' || bt === 'dawn_bastion';
  }

  function getConsumableCostMult(state) {
    return (state && state.originId === 'plague_doctor') ? 0.50 : 1.0;
  }

  function registerRelicDescriptor(desc) {
    if (!desc || !desc.id || !DG.Data || !DG.Data.ITEMS) return;
    desc.epithets = Array.isArray(desc.epithets) ? desc.epithets.slice(0, 3) : [];
    var epHitBonus = desc.epithets.reduce(function (s, ep) {
      var def = ep && RELIC_EPITHETS[ep.key];
      return s + ((def && def.hitBonus) || 0);
    }, 0);
    var epLore = desc.epithets.length
      ? ('Епітети Предка: ' + desc.epithets.map(function (ep) { return '«' + ep.name + '» (' + ep.desc + ')'; }).join('; '))
      : '';
    if (desc.kind === 'armor') {
      DG.Data.ITEMS[desc.id] = {
        id: desc.id,
        name: desc.name,
        slot: 'armor',
        tier: 3,
        armor: 185 + epHitBonus * 3,
        resolveBonus: epHitBonus,
        maxFatPenalty: 14,
        price: 550,
        visual: 'plate',
        isRelic: true,
        relicKind: 'armor',
        isHeirloom: Boolean(desc.isHeirloom),
        inheritedFrom: desc.inheritedFrom || null,
        generationsHeld: desc.generationsHeld || 1,
        houseName: desc.houseName || '',
        epithets: desc.epithets.slice(),
        lore: epLore
      };
    } else {
      DG.Data.ITEMS[desc.id] = {
        id: desc.id,
        name: desc.name,
        slot: 'weapon',
        weaponClass: 'sword',
        tier: 3,
        minDmg: 30,
        maxDmg: 46,
        armorMult: 1.25,
        pierce: 0.30,
        apCost: 4,
        fatCost: 11,
        maxFatPenalty: 3,
        hitBonus: 10 + epHitBonus,
        price: 550,
        visual: 'sword',
        isRelic: true,
        relicKind: 'sword',
        isHeirloom: Boolean(desc.isHeirloom),
        inheritedFrom: desc.inheritedFrom || null,
        generationsHeld: desc.generationsHeld || 1,
        houseName: desc.houseName || '',
        epithets: desc.epithets.slice(),
        lore: epLore
      };
    }
  }

  function awakenRelicEpithet(state, itemId, epithetKey, deedLabel) {
    ensureStrongholdSchema(state);
    if (!state || !state.dynasty || !Array.isArray(state.dynasty.relics) || !state.dynasty.relics.length) {
      return { ok: false, message: 'У династії ще немає викуваної родової реліквії.' };
    }
    var epDef = RELIC_EPITHETS[epithetKey];
    if (!epDef) return { ok: false, message: 'Невідомий епітет.' };

    var targetRelic = null;
    if (itemId) {
      targetRelic = state.dynasty.relics.find(function (r) { return r.id === itemId; }) || null;
    } else {
      var isOff = Boolean(epDef.dmgBonus || epDef.flatDmgBonus || epDef.hitBonus);
      var lordF = (state.roster || []).find(function (f) { return f.isLord; });
      var lordWp = lordF && lordF.equipment ? lordF.equipment.weapon : null;
      var lordAr = lordF && lordF.equipment ? lordF.equipment.armor : null;
      var matchingSlot = state.dynasty.relics.filter(function (r) {
        return isOff ? (r.kind !== 'armor') : (r.kind === 'armor');
      });
      var pool = matchingSlot.length ? matchingSlot : state.dynasty.relics;
      targetRelic = pool.find(function (r) { return r.id === lordWp || r.id === lordAr; }) || pool[0];
    }
    if (!targetRelic) return { ok: false, message: 'Реліквію не знайдено.' };
    targetRelic.epithets = Array.isArray(targetRelic.epithets) ? targetRelic.epithets : [];
    if (targetRelic.epithets.length >= 3) {
      return { ok: false, message: 'Реліквія вже має максимум (3) епітети предків.' };
    }
    if (targetRelic.epithets.some(function (e) { return e.key === epDef.key; })) {
      return { ok: false, message: 'Епітет уже пробуджено на цій реліквії.' };
    }
    targetRelic.epithets.push({
      key: epDef.key,
      name: epDef.name,
      desc: epDef.desc,
      year: state.date ? state.date.year : 1142,
      deed: deedLabel || ''
    });
    registerRelicDescriptor(targetRelic);
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '‡ ПРОБУДЖЕНО ЕПІТЕТ ПРЕДКА на «' + targetRelic.name + '»: «' + epDef.name + '» (' + epDef.desc + ')!', 'dynasty');
    }
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('relic_awakener', state);
    }
    return { ok: true, relic: targetRelic, epithet: epDef };
  }

  function ensureStrongholdSchema(state) {
    if (!state) return;
    if (state.world && !Array.isArray(state.world.outposts)) {
      state.world.outposts = [];
    }
    if (state.world && Array.isArray(state.world.outposts)) {
      state.world.outposts.forEach(function (op) {
        if (!Array.isArray(op.stash)) op.stash = [];
        if (!op.classBuildingLevel) op.classBuildingLevel = 1;
      });
    }
    if (!Array.isArray(state.castleStash)) state.castleStash = [];
    if (!state.castleUpgrades || typeof state.castleUpgrades !== 'object') {
      state.castleUpgrades = { smithy: 1, training: 1, maester: 1, crypt: 1 };
    } else {
      ['smithy', 'training', 'maester', 'crypt'].forEach(function (k) {
        state.castleUpgrades[k] = DG.Utils.clamp(Number(state.castleUpgrades[k]) || 1, 1, 3);
      });
    }
    if (state.dynasty) {
      if (typeof state.dynasty.totalKills !== 'number') state.dynasty.totalKills = 0;
      if (!Array.isArray(state.dynasty.relics)) state.dynasty.relics = [];
      state.dynasty.relics.forEach(registerRelicDescriptor);
      if (!Array.isArray(state.dynasty.famedItems)) state.dynasty.famedItems = [];
      state.dynasty.famedItems.forEach(registerFamedItemDescriptor);
    }
    if (!Array.isArray(state.dungeon)) state.dungeon = [];
    if (!Array.isArray(state.vivarium)) state.vivarium = [];
    if (!Array.isArray(state.awakenedGroves)) state.awakenedGroves = [];
    if (!state.claims || typeof state.claims !== 'object') state.claims = {};
    if (!state.trophies || typeof state.trophies !== 'object') {
      state.trophies = { wolf_pelt: 0, cursed_bone: 0, monster_fang: 0 };
    }
  }

  function addTrophy(state, trophyId, qty) {
    ensureStrongholdSchema(state);
    if (!trophyId || !(DG.Data && DG.Data.TROPHIES && DG.Data.TROPHIES[trophyId])) return 0;
    var addAmt = Math.max(1, qty || 1);
    state.trophies[trophyId] = (state.trophies[trophyId] || 0) + addAmt;
    return addAmt;
  }

  function attachTrophyToFighterArmor(state, fighterId, attachId) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Майстерня трофеїв працює лише у власній базі або замку.' };
    var att = DG.Data && DG.Data.ARMOR_ATTACHMENTS ? DG.Data.ARMOR_ATTACHMENTS[attachId] : null;
    if (!att) return { ok: false, message: 'Невідоме покращення броні.' };
    if ((state.trophies[att.trophyId] || 0) < 1) {
      var tDef = DG.Data.TROPHIES[att.trophyId];
      return { ok: false, message: 'Бракує трофея: «' + (tDef ? tDef.name : att.trophyId) + '».' };
    }
    var ref = DG.Roster ? DG.Roster.findFighterInWarband(state, fighterId) : null;
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (!f.equipment || !f.equipment.armor) {
      return { ok: false, message: 'Спочатку одягніть броню на бійця ' + f.name + '!' };
    }
    var gCost = getDiscountedGoldCost(state, att.gold);
    if ((state.resources.gold || 0) < gCost) {
      return { ok: false, message: 'Потрібно ' + gCost + ' золота для пришивання покращення.' };
    }

    state.resources.gold -= gCost;
    state.trophies[att.trophyId] -= 1;
    f.armorAttachment = attachId;
    var charRef = f.isLord && state.dynasty ? state.characters[state.dynasty.currentLordId] : (f.charId ? state.characters[f.charId] : null);
    if (DG.Roster) DG.Roster.computeFighterCombatStats(f, charRef);
    if (DG.Audio) DG.Audio.playSfx('coins');

    var msg = '♞ До броні ' + f.name + ' пришито «' + att.name + '» (' + att.desc + ')!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function getPlayerHomeCastle(state) {
    if (!state || !state.houses || !state.world) return null;
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!pHouse || pHouse.isLandless || !pHouse.castleId) return null;
    return (state.world.castles || []).find(function (c) { return c.id === pHouse.castleId; }) || null;
  }

  function getActiveBaseInfo(state) {
    var home = getPlayerHomeCastle(state);
    var prof = getBaseProfile(state);
    if (home) {
      return {
        isCastle: true,
        isOutpost: false,
        castle: home,
        outpost: null,
        type: prof.id,
        icon: prof.icon,
        name: prof.id === 'castle' ? home.name : (prof.name + ' («' + home.name + '»)'),
        subtitle: prof.subtitle
      };
    }
    var outpost = getPlayerOutpost(state);
    if (outpost) {
      return {
        isCastle: false,
        isOutpost: true,
        castle: null,
        outpost: outpost,
        type: prof.id,
        icon: '▲',
        name: outpost.name,
        subtitle: 'Польовий Аванпост 1-го рів. (' + prof.name + ')'
      };
    }
    if (prof.id !== 'castle') {
      return {
        isCastle: false,
        isOutpost: false,
        castle: null,
        outpost: null,
        type: prof.id,
        icon: prof.icon,
        name: prof.name,
        subtitle: prof.subtitle
      };
    }
    return null;
  }

  function canFoundOutpostAt(state, tx, ty) {
    ensureStrongholdSchema(state);
    if (!state || !state.world || !state.party) return { ok: false, message: 'Немає даних світу.' };
    if (getPlayerHomeCastle(state)) return { ok: false, message: 'У вашого Дому вже є власний замок!' };
    if (getPlayerOutpost(state)) return { ok: false, message: 'Ваш Дім уже має польовий Аванпост!' };
    var cx = tx != null ? Math.floor(tx) : (state.party.tileX || 150);
    var cy = ty != null ? Math.floor(ty) : (state.party.tileY || 90);
    if (cx < 8 || cy < 8 || cx >= state.world.width - 8 || cy >= state.world.height - 8) {
      return { ok: false, message: 'Занадто близько до краю континенту.' };
    }
    var tid = DG.World && DG.World.getTile ? DG.World.getTile(state.world, cx, cy) : 'PLAINS';
    var tInfo = DG.Data && DG.Data.TERRAIN ? DG.Data.TERRAIN[tid] : null;
    if (!tInfo || !tInfo.passable || tid === 'WATER' || tid === 'RIVER' || tid === 'MOUNTAIN') {
      return { ok: false, message: 'Аванпост не можна будувати на воді або в непрохідних горах!' };
    }
    var nearCastle = (state.world.castles || []).find(function (c) {
      return DG.Utils.dist(cx, cy, c.x, c.y) <= OUTPOST_MIN_CITY_DIST;
    });
    if (nearCastle) {
      return { ok: false, message: 'Занадто близько до замку «' + nearCastle.name + '» (потрібно > ' + OUTPOST_MIN_CITY_DIST + ' тайлів).' };
    }
    var nearVil = (state.world.pois || []).find(function (p) {
      return p.type === 'village' && DG.Utils.dist(cx, cy, p.x, p.y) <= OUTPOST_MIN_CITY_DIST;
    });
    if (nearVil) {
      return { ok: false, message: 'Занадто близько до поселення «' + nearVil.name + '» (потрібно > ' + OUTPOST_MIN_CITY_DIST + ' тайлів).' };
    }
    return { ok: true, x: cx, y: cy };
  }

  function getOutpostClassFacilityKey(baseType) {
    if (baseType === 'necropolis' || baseType === 'mercenary_camp' || baseType === 'black_citadel') return 'training';
    if (baseType === 'crimson_manor' || baseType === 'swamp_hut' || baseType === 'plague_tower' || baseType === 'longhouse') return 'maester';
    return 'smithy';
  }

  function foundOutpost(state, customName, overrideX, overrideY) {
    ensureStrongholdSchema(state);
    if (!state || !state.houses || !state.world) return { ok: false, message: 'Немає даних світу.' };
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!pHouse) return { ok: false, message: 'Дім не знайдено.' };
    var tx = overrideX != null ? overrideX : state.party.tileX;
    var ty = overrideY != null ? overrideY : state.party.tileY;
    var chk = canFoundOutpostAt(state, tx, ty);
    if (!chk.ok) return chk;

    var usesBlood = state.originId === 'vampire';
    if ((state.resources.gold || 0) < OUTPOST_FOUND_COST || (!usesBlood && (state.resources.food || 0) < OUTPOST_FOUND_FOOD)) {
      return { ok: false, message: 'Для зведення Аванпосту потрібно ' + OUTPOST_FOUND_COST + ' золота' + (usesBlood ? '!' : (' та ' + OUTPOST_FOUND_FOOD + ' їжі!')) };
    }

    var prof = getBaseProfile(state);
    var facKey = getOutpostClassFacilityKey(prof.id);
    var facDef = getBuildingDef(state, facKey);
    var outpostName = (customName && String(customName).trim()) || ('Аванпост «' + pHouse.name + '»');

    state.resources.gold -= OUTPOST_FOUND_COST;
    if (!usesBlood) state.resources.food -= OUTPOST_FOUND_FOOD;
    state.resources.fame += 15;

    var outpost = {
      id: DG.Utils.nextId('outpost'),
      houseId: pHouse.id,
      isPlayer: true,
      baseType: prof.id,
      name: outpostName,
      x: chk.x,
      y: chk.y,
      classBuildingKey: facKey,
      classBuildingName: facDef ? facDef.name : 'Польова споруда',
      classBuildingLevel: 1,
      stash: [],
      builtYear: state.date ? state.date.year : 1142
    };
    state.world.outposts.push(outpost);
    state.stronghold = { baseType: prof.id, outpostId: outpost.id, isOutpost: true };

    if (DG.World && typeof DG.World.revealFogAround === 'function') {
      DG.World.revealFogAround(state, chk.x, chk.y, 18);
    }
    if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '▲ Зведено Польовий Аванпост «' + outpostName + '» (+15 Слави, споруда «' + outpost.classBuildingName + '» 1 рів., скриня 24 слоти)!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, outpost: outpost, message: msg };
  }

  function depositToOutpostStash(state, armoryIdx) {
    ensureStrongholdSchema(state);
    var outpost = getPlayerOutpost(state);
    if (!outpost) return { ok: false, message: 'Спочатку зведіть Аванпост.' };
    if (!Array.isArray(state.armory) || armoryIdx < 0 || armoryIdx >= state.armory.length) {
      return { ok: false, message: 'Предмет в обозі не знайдено.' };
    }
    if (outpost.stash.length >= OUTPOST_STASH_CAPACITY) {
      return { ok: false, message: 'Скриня Аванпосту заповнена (' + OUTPOST_STASH_CAPACITY + '/' + OUTPOST_STASH_CAPACITY + ').' };
    }
    var itemId = state.armory.splice(armoryIdx, 1)[0];
    outpost.stash.push(itemId);
    var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    return { ok: true, itemId: itemId, message: 'Покладено до скрині Аванпосту: «' + (it ? it.name : itemId) + '».' };
  }

  function withdrawFromOutpostStash(state, stashIdx) {
    ensureStrongholdSchema(state);
    var outpost = getPlayerOutpost(state);
    if (!outpost) return { ok: false, message: 'Аванпост не знайдено.' };
    if (!Array.isArray(outpost.stash) || stashIdx < 0 || stashIdx >= outpost.stash.length) {
      return { ok: false, message: 'Предмет у скрині не знайдено.' };
    }
    if ((state.armory || []).length >= 48) {
      return { ok: false, message: 'Обоз загону переповнений (48/48)!' };
    }
    var itemId = outpost.stash.splice(stashIdx, 1)[0];
    state.armory.push(itemId);
    var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    return { ok: true, itemId: itemId, message: 'Забрано в обоз: «' + (it ? it.name : itemId) + '».' };
  }

  function upgradeOutpostToStronghold(state, customName) {
    ensureStrongholdSchema(state);
    if (!state || !state.houses || !state.world) return { ok: false, message: 'Немає даних світу.' };
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!pHouse) return { ok: false, message: 'Дім не знайдено.' };
    if (getPlayerHomeCastle(state)) return { ok: false, message: 'Ваш Дім уже володіє Твердинею!' };
    var outpost = getPlayerOutpost(state);
    if (!outpost) return { ok: false, message: 'Немає активного Аванпосту для розбудови.' };
    if ((state.resources.gold || 0) < OUTPOST_UPGRADE_TO_CASTLE_COST) {
      return { ok: false, message: 'Для розбудови Аванпосту у Твердиню потрібно ' + OUTPOST_UPGRADE_TO_CASTLE_COST + ' золота!' };
    }

    var prof = getBaseProfile(state);
    var tx = outpost.x;
    var ty = outpost.y;
    var kIdx = DG.World && DG.World.getKingdomIdx ? DG.World.getKingdomIdx(state.world, tx, ty) : 0;
    if (kIdx < 0) kIdx = 0;
    var kingdom = (state.kingdoms && state.kingdoms[kIdx]) || (state.kingdoms && state.kingdoms[0]);

    var castleId = DG.Utils.nextId('castle_player');
    var defaultCastleName = prof.id === 'castle' ? ('Твердиня «' + pHouse.name + '»') : (prof.name + ' «' + pHouse.name + '»');
    var castleName = (customName && String(customName).trim()) || outpost.name.replace(/^Аванпост/, prof.id === 'castle' ? 'Твердиня' : prof.name) || defaultCastleName;

    state.resources.gold -= OUTPOST_UPGRADE_TO_CASTLE_COST;
    pHouse.isLandless = false;
    pHouse.castleId = castleId;
    pHouse.castleName = castleName;
    pHouse.kingdomIndex = kIdx;
    pHouse.kingdomId = kingdom ? kingdom.id : 'kingdom_north';
    if (pHouse.titleType === 'Вільний загін') pHouse.titleType = 'Баронство';

    var castleObj = {
      id: castleId,
      houseId: pHouse.id,
      kingdomId: pHouse.kingdomId,
      kingdomIndex: kIdx,
      isCapital: false,
      isPlayer: true,
      baseType: prof.id,
      name: castleName,
      x: tx,
      y: ty
    };
    state.world.castles.push(castleObj);

    // Переносимо рівень класової споруди та весь вміст скрині Аванпосту без втрат
    if (outpost.classBuildingKey) {
      state.castleUpgrades[outpost.classBuildingKey] = Math.max(
        state.castleUpgrades[outpost.classBuildingKey] || 1,
        outpost.classBuildingLevel || 1
      );
    }
    var transferredCount = (outpost.stash || []).length;
    (outpost.stash || []).forEach(function (itId) {
      if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itId, { forceKeep: true, silent: true });
      else state.armory.push(itId);
    });
    state.world.outposts = (state.world.outposts || []).filter(function (o) { return o.id !== outpost.id; });
    state.stronghold = { baseType: prof.id, castleId: castleId, isOutpost: false };

    if (DG.World && typeof DG.World.paintHouseDomain === 'function') {
      DG.World.paintHouseDomain(state.world, tx, ty, 18, pHouse);
    }
    if (DG.World && typeof DG.World.revealFogAround === 'function') {
      DG.World.revealFogAround(state, tx, ty, 28);
    }
    var lord = state.characters[state.dynasty.currentLordId];
    if (lord) lord.hasCrown = true;
    state.resources.fame += 35;
    if (DG.Roster) DG.Roster.syncLordFighter(state);
    if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
    if (DG.Audio) DG.Audio.playSfx('coins');

    var msg = '♜ Аванпост розбудовано у повноцінну Твердиню «' + castleName + '» (+35 Слави' + (transferredCount ? ', перенесено предметів зі скрині: ' + transferredCount : '') + ')!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, castle: castleObj, transferredItemsCount: transferredCount, message: msg };
  }

  function getBuildingLevel(state, key) {
    ensureStrongholdSchema(state);
    return (state.castleUpgrades && state.castleUpgrades[key]) || 1;
  }

  function foundHomeCastle(state, customName) {
    ensureStrongholdSchema(state);
    if (!state || !state.houses || !state.world) return { ok: false, message: 'Немає даних світу.' };
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!pHouse) return { ok: false, message: 'Дім не знайдено.' };
    if (!pHouse.isLandless && pHouse.castleId) {
      return { ok: false, message: 'Ваш Дім уже володіє замком!' };
    }
    if (getPlayerOutpost(state)) {
      return { ok: false, message: 'У вас уже зведено Аванпост — розбудуйте його у Твердиню!' };
    }
    var prof = getBaseProfile(state);
    if ((state.resources.gold || 0) < CASTLE_FOUND_COST) {
      return { ok: false, message: 'Для зведення бази («' + prof.name + '») потрібно ' + CASTLE_FOUND_COST + ' золота!' };
    }

    var tx = DG.Utils.clamp(state.party.tileX || 150, 8, state.world.width - 9);
    var ty = DG.Utils.clamp(state.party.tileY || 90, 8, state.world.height - 9);
    var fTid = DG.World && DG.World.getTile ? DG.World.getTile(state.world, tx, ty) : 'PLAINS';
    if (fTid === 'WATER' || fTid === 'RIVER' || fTid === 'MOUNTAIN') {
      return { ok: false, message: 'Неможливо закласти твердиню на воді чи в горах!' };
    }
    var tooCloseCastle = (state.world.castles || []).find(function (c) {
      return DG.Utils.dist(tx, ty, c.x, c.y) <= 5;
    });
    if (tooCloseCastle) {
      return { ok: false, message: 'Занадто близько до існуючого замку «' + tooCloseCastle.name + '» (потрібно > 5 тайлів).' };
    }
    var kIdx = DG.World && DG.World.getKingdomIdx ? DG.World.getKingdomIdx(state.world, tx, ty) : 0;
    if (kIdx < 0) kIdx = 0;
    var kingdom = (state.kingdoms && state.kingdoms[kIdx]) || (state.kingdoms && state.kingdoms[0]);

    var castleId = DG.Utils.nextId('castle_player');
    var defaultCastleName = prof.id === 'castle' ? ('Твердиня «' + pHouse.name + '»') : (prof.name + ' «' + pHouse.name + '»');
    var castleName = (customName && String(customName).trim()) || pHouse.castleName || defaultCastleName;

    state.resources.gold -= CASTLE_FOUND_COST;
    pHouse.isLandless = false;
    pHouse.castleId = castleId;
    pHouse.castleName = castleName;
    pHouse.kingdomIndex = kIdx;
    pHouse.kingdomId = kingdom ? kingdom.id : 'kingdom_north';
    if (pHouse.titleType === 'Вільний загін') pHouse.titleType = 'Баронство';

    var castleObj = {
      id: castleId,
      houseId: pHouse.id,
      kingdomId: pHouse.kingdomId,
      kingdomIndex: kIdx,
      isCapital: false,
      isPlayer: true,
      baseType: prof.id,
      name: castleName,
      x: tx,
      y: ty
    };
    state.stronghold = { baseType: prof.id, castleId: castleId, foundedByPlayer: true };
    state.world.castles.push(castleObj);

    if (DG.World && typeof DG.World.paintHouseDomain === 'function') {
      DG.World.paintHouseDomain(state.world, tx, ty, 18, pHouse);
    }
    if (DG.World && typeof DG.World.revealFogAround === 'function') {
      DG.World.revealFogAround(state, tx, ty, 28);
    }

    var lord = state.characters[state.dynasty.currentLordId];
    if (lord) lord.hasCrown = true;
    state.resources.fame += 35;
    if (DG.Roster) DG.Roster.syncLordFighter(state);
    if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
    if (DG.Audio) DG.Audio.playSfx('coins');

    var msg = 'Зведено Родовий Замок «' + castleName + '» (+35 Слави)! Відтепер у вас є власна твердиня.';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('stronghold_lord', state);
    }
    return { ok: true, message: msg, castle: castleObj };
  }

  function getDiscountedGoldCost(state, rawGold) {
    var mods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { costDiscountMult: 1 };
    return Math.max(15, Math.round(rawGold * (mods.costDiscountMult || 1)));
  }

  function upgradeBuilding(state, key) {
    ensureStrongholdSchema(state);
    var def = getBuildingDef(state, key);
    if (!def) return { ok: false, message: 'Невідомий тип будівлі.' };
    if (!getPlayerHomeCastle(state)) {
      return getPlayerOutpost(state)
        ? { ok: false, message: 'В Аванпості доступні споруди лише 1-го рівня. Розбудуйте Аванпост у Твердиню (7 500 зол.), щоб покращувати будівлі!' }
        : { ok: false, message: 'Спочатку здобудьте або зведіть Родовий Замок!' };
    }

    var cur = getBuildingLevel(state, key);
    if (cur >= 3) return { ok: false, message: def.name + ' вже максимального 3 рівня.' };

    var nextLvl = cur + 1;
    var cost = def.costs[nextLvl];
    var goldCost = getDiscountedGoldCost(state, cost.gold);
    var usesBlood = state.originId === 'vampire';
    if ((state.resources.gold || 0) < goldCost || (!usesBlood && (state.resources.food || 0) < cost.food)) {
      return { ok: false, message: 'Потрібно ' + goldCost + ' золота' + (usesBlood ? '!' : (' та ' + cost.food + ' їжі!')) };
    }

    state.resources.gold -= goldCost;
    if (!usesBlood) state.resources.food -= cost.food;
    state.castleUpgrades[key] = nextLvl;
    state.resources.fame += 15;
    if (DG.Audio) DG.Audio.playSfx('coins');

    var baseInfo = getActiveBaseInfo(state);
    var msg = 'У базі «' + (baseInfo ? baseInfo.name : 'Твердиня') + '» покращено «' + def.name + '» до ' + nextLvl + ' рівня (+15 Слави)!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, level: nextLvl };
  }

  function getRelicBonusPercent(state) {
    if (!state || !state.dynasty) return 0;
    return Math.min(50, Math.max(0, Math.floor(state.dynasty.totalKills || 0)));
  }

  function getRelicMultiplier(state) {
    return 1 + getRelicBonusPercent(state) * 0.01;
  }

  function craftSmithyItem(state, itemId) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Кузня працює лише у власній базі або замку.' };
    var recipe = SMITHY_RECIPES.find(function (r) { return r.itemId === itemId; });
    if (!recipe) return { ok: false, message: 'Креслення не знайдено.' };
    var lvl = getBuildingLevel(state, 'smithy');
    if (lvl < recipe.reqLevel) {
      return { ok: false, message: 'Потрібна Кузня ' + recipe.reqLevel + ' рівня!' };
    }
    var goldCost = getDiscountedGoldCost(state, recipe.gold);
    if (getBaseType(state) === 'dawn_bastion' && (itemId === 'silver_sword' || itemId === 'silver_crossbow')) {
      goldCost = Math.max(40, Math.round(goldCost * 0.65));
    }
    var usesBlood = state.originId === 'vampire';
    if (state.resources.gold < goldCost || (!usesBlood && state.resources.food < recipe.food)) {
      return { ok: false, message: 'Бракує ресурсів (' + goldCost + ' зол.' + (usesBlood ? ').' : (', ' + recipe.food + ' їжі).')) };
    }

    state.resources.gold -= goldCost;
    if (!usesBlood) state.resources.food -= recipe.food;
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itemId);
    else state.armory.push(itemId);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var it = DG.Data.ITEMS[itemId];
    var msg = 'У Кузні викувано «' + (it ? it.name : itemId) + '» і покладено в обоз!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function getTemperableArmoryItems(state) {
    ensureStrongholdSchema(state);
    var out = [];
    (state.armory || []).forEach(function (itemId, idx) {
      var map = TEMPER_MAP[itemId];
      if (!map) return;
      var srcItem = DG.Data.ITEMS[itemId];
      var dstItem = DG.Data.ITEMS[map.targetId];
      if (!srcItem || !dstItem) return;
      out.push({ idx: idx, source: srcItem, target: dstItem, gold: map.gold });
    });
    return out;
  }

  function temperArmoryItem(state, armoryIdx) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Потрібна власна база або Родовий Замок.' };
    var itemId = state.armory && state.armory[armoryIdx];
    var map = itemId ? TEMPER_MAP[itemId] : null;
    if (!map) return { ok: false, message: 'Цей предмет неможливо перекувати.' };
    var dstPreview = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[map.targetId];
    var reqSmithyLvl = (dstPreview && (dstPreview.tier || 1) >= 3) ? 2 : 1;
    if (getBuildingLevel(state, 'smithy') < reqSmithyLvl) {
      return { ok: false, message: 'Потрібна Кузня ' + reqSmithyLvl + ' рівня для гартування спорядження III рівня!' };
    }
    var tGold = getDiscountedGoldCost(state, map.gold);
    if (state.resources.gold < tGold) {
      return { ok: false, message: 'Потрібно ' + tGold + ' золота для покращення.' };
    }

    state.resources.gold -= tGold;
    state.armory[armoryIdx] = map.targetId;
    if (DG.Audio) DG.Audio.playSfx('coins');
    var dst = DG.Data.ITEMS[map.targetId];
    var msg = 'Майстер загартував спорядження → «' + (dst ? dst.name : map.targetId) + '»!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function forgeDynastyRelic(state, kind) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Потрібна власна база або Родовий Замок.' };
    if (getBuildingLevel(state, 'smithy') < 3) {
      return { ok: false, message: 'Потрібна Кузня Майстрів 3 рівня!' };
    }
    var relicKind = kind === 'armor' ? 'armor' : 'sword';
    if (state.dynasty.relics.some(function (r) { return r.kind === relicKind; })) {
      return { ok: false, message: 'Спадкову реліквію цього типу вже викувано для вашого Дому.' };
    }
    var usesBlood = state.originId === 'vampire';
    if (state.resources.gold < 350 || (!usesBlood && state.resources.food < 40)) {
      return { ok: false, message: 'Потрібно 350 золота' + (usesBlood ? '.' : ' та 40 їжі.') };
    }

    state.resources.gold -= 350;
    if (!usesBlood) state.resources.food -= 40;
    var hName = (state.dynasty && state.dynasty.houseName) || 'Роду';
    var id = 'relic_' + relicKind + '_' + (state.dynasty.relics.length + 1);
    var name = relicKind === 'armor'
      ? ('Родові Лати «' + hName + '»')
      : ('Спадковий Меч «' + hName + '»');
    var desc = { id: id, kind: relicKind, name: name, houseName: hName, forgedYear: state.date.year };
    state.dynasty.relics.push(desc);
    registerRelicDescriptor(desc);
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, id, { forceKeep: true });
    else state.armory.push(id);
    state.resources.fame += 45;
    if (DG.Audio) DG.Audio.playSfx('coins');

    var msg = 'Викувано Спадкову Реліквію Роду: «' + name + '» (+45 Слави, +' + getRelicBonusPercent(state) + '% сили від вбитих ворогів)!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, itemId: id };
  }

  function processWeeklyTraining(state) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state) || !DG.Roster) return 0;
    var lvl = getBuildingLevel(state, 'training');
    var xpAmt = lvl === 3 ? 40 : (lvl === 2 ? 24 : 12);
    var trained = 0;
    var pool = (state.reserve || []).concat(state.dynastyPool || []);
    pool.forEach(function (f) {
      DG.Roster.grantXpAndLevelUp(state, f, xpAmt);
      trained += 1;
    });
    return trained;
  }

  function getMaesterDailyHealBonus(state) {
    if (!hasAccessibleBase(state)) return 0;
    var lvl = getBuildingLevel(state, 'maester');
    var base = lvl === 3 ? 7 : (lvl === 2 ? 4 : 2);
    return (state && state.originId === 'plague_doctor') ? base * 3 : base;
  }

  function getInjuryCureCost(state) {
    var lvl = getBuildingLevel(state, 'maester');
    var baseGold = lvl === 3 ? 150 : (lvl === 2 ? 200 : 260);
    if (state && state.originId === 'plague_doctor') {
      return {
        gold: Math.max(25, Math.round(baseGold / 3)),
        food: 5
      };
    }
    return {
      gold: baseGold,
      food: 15
    };
  }

  function healPermanentInjury(state, fighterId, injuryId) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Лазарет доступний лише у власній базі або замку.' };
    if (!DG.Roster) return { ok: false, message: 'Модуль гвардії недоступний.' };
    var ref = DG.Roster.findFighterInWarband(state, fighterId);
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (!Array.isArray(f.injuries) || f.injuries.indexOf(injuryId) === -1) {
      return { ok: false, message: 'У бійця немає цієї травми.' };
    }

    var cost = getInjuryCureCost(state);
    var usesBlood = state.originId === 'vampire';
    if (state.resources.gold < cost.gold || (!usesBlood && state.resources.food < cost.food)) {
      return { ok: false, message: 'Потрібно ' + cost.gold + ' золота' + (usesBlood ? '.' : (' та ' + cost.food + ' їжі.')) };
    }

    state.resources.gold -= cost.gold;
    if (!usesBlood) state.resources.food -= cost.food;
    f.injuries = f.injuries.filter(function (id) { return id !== injuryId; });
    if (!f.appearance) f.appearance = {};
    f.appearance.scarIndex = ((f.appearance.scarIndex || 0) % 4) + 1;

    var ch = null;
    if (f.isLord && state.dynasty) ch = state.characters[state.dynasty.currentLordId];
    else if (f.charId) ch = state.characters[f.charId];
    if (ch && Array.isArray(ch.injuries)) {
      ch.injuries = ch.injuries.filter(function (id) { return id !== injuryId; });
    }
    DG.Roster.computeFighterCombatStats(f, ch);
    if (DG.Audio) DG.Audio.playSfx('coins');

    var injName = DG.Data.PERMANENT_INJURIES[injuryId] ? DG.Data.PERMANENT_INJURIES[injuryId].name : injuryId;
    var msg = 'Мейстер у Вежі Лазарету вилікував травму «' + injName + '» у бійця ' + f.name + '!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function getCurseCureCost(state) {
    var lvl = getBuildingLevel(state, 'maester');
    return {
      gold: getDiscountedGoldCost(state, lvl === 3 ? 120 : (lvl === 2 ? 150 : 185)),
      food: 10
    };
  }

  function cureCurse(state, fighterId) {
    ensureStrongholdSchema(state);
    if (!hasAccessibleBase(state)) return { ok: false, message: 'Вежа Мейстера доступна лише у власній базі або Родовому Замку.' };
    if (!DG.Roster) return { ok: false, message: 'Модуль гвардії недоступний.' };
    var ref = DG.Roster.findFighterInWarband(state, fighterId);
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (!f.infection || !f.infection.type) {
      return { ok: false, message: f.curse ? 'Прокляття вже остаточно змінило кров і не лікується травами.' : 'У бійця немає активного зараження.' };
    }

    var usesBlood = state.originId === 'vampire';
    var cost = getCurseCureCost(state);
    if ((state.resources.gold || 0) < cost.gold || (!usesBlood && (state.resources.food || 0) < cost.food)) {
      return { ok: false, message: 'Потрібно ' + cost.gold + ' золота' + (usesBlood ? '.' : (' та ' + cost.food + ' їжі.')) };
    }

    state.resources.gold -= cost.gold;
    if (!usesBlood) state.resources.food -= cost.food;
    var oldType = f.infection.type === 'sanguis_noctis' ? 'Багряної Чуми' : 'Звіриної Крові';
    f.infection = null;

    var ch = null;
    if (f.isLord && state.dynasty) ch = state.characters[state.dynasty.currentLordId];
    else if (f.charId) ch = state.characters[f.charId];
    if (ch) ch.infection = null;

    DG.Roster.computeFighterCombatStats(f, ch);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '✧ Мейстер у Вежі Лазарету очистив кров ' + f.name + ' від хвороби «' + oldType + '» до остаточного перетворення!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function getCryptMoraleBonus(state) {
    ensureStrongholdSchema(state);
    var lvl = hasAccessibleBase(state) ? getBuildingLevel(state, 'crypt') : 0;
    var entries = (state && Array.isArray(state.chronicle)) ? state.chronicle : [];
    var totalFame = entries.reduce(function (sum, c) { return sum + (c.fameAtDeath || 0); }, 0);
    var lvlBonus = lvl >= 3 ? 6 : (lvl === 2 ? 3 : 0);
    var fameMult = lvl >= 2 ? 1.5 : 1.0;
    var skaldLvl = (hasAccessibleBase(state) && getBaseType(state) === 'longhouse') ? getBuildingLevel(state, 'maester') : 0;
    var skaldBonus = skaldLvl > 0 ? (2 + skaldLvl * 4) : 0;
    var ancestorResolve = entries.length * 3 + Math.floor((totalFame * fameMult) / 50);
    var resolveBonus = Math.min(34, lvlBonus + ancestorResolve + skaldBonus);
    return {
      cryptLevel: lvl || 1,
      ancestorCount: entries.length,
      totalAncestorFame: totalFame,
      resolveBonus: resolveBonus,
      startingMoraleLevel: (skaldBonus > 0 || resolveBonus >= 10 || (lvl >= 3 && entries.length >= 1)) ? 4 : 3
    };
  }

  function imprisonNoble(state, prisoner) {
    ensureStrongholdSchema(state);
    if (!prisoner) return null;
    var entry = {
      id: DG.Utils.nextId('pris'),
      name: prisoner.name || 'Значний полонений',
      dna: prisoner.dna || null,
      age: prisoner.age || 32,
      houseId: prisoner.houseId || null,
      houseName: prisoner.houseName || 'Невідомий Дім',
      heraldryColor: prisoner.heraldryColor || '#6e2323',
      ransomGold: prisoner.ransomGold || 180,
      capturedYear: state.date ? state.date.year : 1142
    };
    state.dungeon.push(entry);
    DG.Dynasty.addEventLog(state, 'Полоненого командира ' + entry.name + ' (Дім «' + entry.houseName + '») кинуто до темниці!', 'dynasty');
    return entry;
  }

  function resolveDungeonPrisoner(state, prisonerId, action) {
    ensureStrongholdSchema(state);
    var idx = state.dungeon.findIndex(function (p) { return p.id === prisonerId; });
    if (idx === -1) return { ok: false, message: 'Полоненого не знайдено.' };
    var p = state.dungeon[idx];
    state.dungeon.splice(idx, 1);

    var house = state.houses.find(function (h) { return h.id === p.houseId; });
    var lord = state.characters[state.dynasty.currentLordId];
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });

    if (action === 'ransom') {
      var bonusMult = 1.35 * (1 + ((lord && lord.ransomBonus) || 0));
      var sum = Math.round((p.ransomGold || 160) * bonusMult);
      state.resources.gold += sum;
      if (DG.Audio) DG.Audio.playSfx('coins');
      var m1 = 'Родина викупила бранця ' + p.name + ' з темниці за +' + sum + ' золота!';
      DG.Dynasty.addEventLog(state, m1, 'good');
      return { ok: true, message: m1 };
    }

    if (action === 'peace_treaty') {
      if (house && !house.isPlayer) {
        house.isFeud = false;
        house.permanentFeud = false;
        house.bloodVendetta = false;
        house.isAlly = false;
        house.relation = Math.max(house.relation || 0, 10);
        house.truceUntilDay = ((state.date && state.date.totalDays) || (state.day || 1)) + 60;
      }
      if (state.world && Array.isArray(state.world.roamingParties) && house) {
        state.world.roamingParties = state.world.roamingParties.filter(function (rp) {
          return !(rp && rp.kind === 'bounty_hunter' && (rp.bountyContractHouseId === house.id || rp.houseId === house.id));
        });
        if (state.bountySystem && state.bountySystem.activePartyId && !state.world.roamingParties.some(function (rp) { return rp.id === state.bountySystem.activePartyId; })) {
          state.bountySystem.activePartyId = null;
        }
      }
      state.resources.fame = (state.resources.fame || 0) + 20;
      var mTreaty = '✦ Заручник ' + p.name + ' став запорукою МИРНОГО ДОГОВОРУ з Домом «' + p.houseName + '» (60 дн. перемир\'я, ворожнечу та помсту знято, +20 Слави)!';
      DG.Dynasty.addEventLog(state, mTreaty, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, mTreaty, p.houseName, 'dynasty', false);
      }
      return { ok: true, treaty: true, message: mTreaty };
    }

    if (action === 'demand_village') {
      var targetV = (state.world.pois || []).find(function (v) { return v.type === 'village' && v.houseId === p.houseId; });
      if (targetV && pHouse) {
        if (pHouse.isLandless) {
          pHouse.isLandless = false;
          if (house && house.kingdomId) {
            pHouse.kingdomId = house.kingdomId;
            pHouse.kingdomIndex = house.kingdomIndex;
          }
          pHouse.titleType = 'Баронство';
          if (lord) lord.hasCrown = true;
        }
        DG.World.transferVillageOwnership(state, targetV.id, pHouse.id);
        if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
        if (house) house.relation = DG.Utils.clamp(house.relation - 15, -100, 100);
        state.resources.fame += 25;
        var m2 = 'В обмін на свободу ' + p.name + ' Дім «' + p.houseName + '» поступився селом «' + targetV.name + '» (+25 Слави)!';
        DG.Dynasty.addEventLog(state, m2, 'dynasty');
        return { ok: true, message: m2, territoryChanged: true };
      }
      if (house) {
        house.isFeud = false;
        house.permanentFeud = false;
        house.relation = Math.max(house.relation || 0, 5);
      }
      state.resources.fame += 35;
      var m2b = p.name + ' присягнув відмовитися від усіх претензій до вашого Дому (+35 Слави)!';
      DG.Dynasty.addEventLog(state, m2b, 'dynasty');
      return { ok: true, message: m2b };
    }

    // Публічна страта (у Чорній Цитаделі підсилює Проклятого Лицаря на Арені Кривавих Жертв)
    state.resources.fame += 45;
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, 'arming_sword');
    else state.armory.push('arming_sword');
    if (getBaseType(state) === 'black_citadel' && lord && lord.baseStats) {
      lord.baseStats.combat = Math.min(25, (lord.baseStats.combat || 6) + 1);
      lord.baseStats.defense = Math.min(25, (lord.baseStats.defense || 5) + 1);
      lord.maxHealth += 12;
      lord.health = Math.min(lord.maxHealth, lord.health + 12);
      if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
    }
    if (house && !house.isPlayer) {
      house.isFeud = true;
      house.permanentFeud = true;
      house.bloodVendetta = true;
      house.executedByPlayerCount = (house.executedByPlayerCount || 0) + 1;
      house.isAlly = false;
      house.relation = -100;
      if (house.lord && house.lord.name === p.name) {
        var replacement = (house.heirs && house.heirs.length) ? house.heirs.shift() : DG.Dynasty.createCharacter({ age: 26, currentYear: state.date.year, houseId: house.id, isRuler: true }, Math.random);
        replacement.isRuler = true;
        house.lord = replacement;
      }
      if (DG.WorldSim && DG.WorldSim.trySpawnBountyHunter) {
        DG.WorldSim.trySpawnBountyHunter(state, house);
      }
    }
    var m3 = getBaseType(state) === 'black_citadel'
      ? ('⚑ Жертва на Арені Кривавих Жертв: ' + p.name + ' підніс силу Проклятого Лицаря (+1 Бій, +1 Захист, +12 макс. HP, +45 Слави)!')
      : ('Публічна страта ' + p.name + ' принесла +45 Слави та Лицарський меч! Дім «' + p.houseName + '» оголосив вічну Кровну Помсту!');
    DG.Dynasty.addEventLog(state, m3, 'danger');
    return { ok: true, message: m3 };
  }

  function brewWitchConcoction(state, mode) {
    ensureStrongholdSchema(state);
    if (!state || state.originId !== 'witch') {
      return { ok: false, message: 'Відьомське вариво доступне лише Ковену Трясовини.' };
    }
    if (!hasAccessibleBase(state)) {
      return { ok: false, message: 'Спершу зведіть Хатину на Болотах або Аванпост для Котлів Зіллєваріння.' };
    }
    var targetId = mode === 'poison' ? 'cursed_poison_vial' : 'witch_elixir';
    var hasBrew = (state.resources && (state.resources.witchBrew || 0) >= 1);
    var trophyKey = null;
    if (!hasBrew) {
      var tKeys = Object.keys(state.trophies || {});
      for (var i = 0; i < tKeys.length; i++) {
        if ((state.trophies[tKeys[i]] || 0) >= 1) {
          trophyKey = tKeys[i];
          break;
        }
      }
      if (!trophyKey) {
        return { ok: false, message: 'Потрібен 1 інгредієнт «Відьомське вариво» або 1 трофей з монстра!' };
      }
      state.trophies[trophyKey] -= 1;
    } else {
      state.resources.witchBrew -= 1;
    }
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, targetId);
    else state.armory.push(targetId);
    var it = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[targetId];
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '✧ У Котлах Зіллєваріння зварено «' + (it ? it.name : targetId) + '» і покладено в обоз!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, itemId: targetId, message: msg };
  }

  function getReliquaryUndeadBonus(state) {
    if (!state || !hasAccessibleBase(state) || getBaseType(state) !== 'dawn_bastion') return 0;
    var lvl = getBuildingLevel(state, 'crypt');
    return 0.10 + (lvl - 1) * 0.05;
  }

  function awakenForestGrove(state) {
    ensureStrongholdSchema(state);
    if (!state || state.originId !== 'leshy' || !state.world || !state.party) {
      return { ok: false, message: 'Пробудження гаїв доступне лише духам Древньої Пущі.' };
    }
    var curTile = DG.World && DG.World.getTile ? DG.World.getTile(state.world, state.party.tileX, state.party.tileY) : 'PLAINS';
    if (curTile !== 'FOREST') {
      return { ok: false, message: 'Станьте на лісовому тайлі, щоб пробудити Священний Гай!' };
    }
    if (state.awakenedGroves.length >= 6) {
      return { ok: false, message: 'Досягнуто максимуму пробуджених Священних Гаїв (6).' };
    }
    var nearDup = state.awakenedGroves.some(function (g) {
      return DG.Utils.dist(g.x, g.y, state.party.tileX, state.party.tileY) <= 6;
    });
    if (nearDup) {
      return { ok: false, message: 'Поруч уже шумить пробуджений Священний Гай!' };
    }
    var groveCost = 120 + state.awakenedGroves.length * 100;
    if ((state.resources.gold || 0) < groveCost) {
      return { ok: false, message: 'Для пробудження духів гаю потрібно ' + groveCost + ' золота.' };
    }
    state.resources.gold -= groveCost;
    var grove = {
      id: DG.Utils.nextId('grv'),
      x: state.party.tileX,
      y: state.party.tileY,
      name: 'Священний Гай #' + (state.awakenedGroves.length + 1)
    };
    state.awakenedGroves.push(grove);
    state.resources.fame += 12;
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '❧ Пробуджено «' + grove.name + '» (+28 зол. і +12 їжі щотижня)!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, grove: grove, message: msg };
  }

  function processWeeklyGroves(state) {
    ensureStrongholdSchema(state);
    if (!state || state.originId !== 'leshy' || !state.awakenedGroves.length) return 0;
    var n = state.awakenedGroves.length;
    var goldGain = n * 28;
    var foodGain = n * 12;
    state.resources.gold += goldGain;
    if (DG.World && DG.World.addFood) DG.World.addFood(state, foodGain);
    else state.resources.food = Math.min(state.resources.maxFood || 300, (state.resources.food || 0) + foodGain);
    DG.Dynasty.addEventLog(state, '❧ Священні Гаї Пущі (' + n + ') принесли +' + goldGain + ' зол. та +' + foodGain + ' їжі.', 'good');
    return goldGain;
  }

  function craftAlchemicalStim(state, itemId) {
    ensureStrongholdSchema(state);
    if (getBaseType(state) !== 'plague_tower') {
      return { ok: false, message: 'Алхімічний Цех доступний лише у Чумній Вежі.' };
    }
    if (!hasAccessibleBase(state)) {
      return { ok: false, message: 'Спершу зведіть Чумну Вежу або Аванпост.' };
    }
    var targetId = itemId === 'plague_vial' ? 'plague_vial' : 'alchemical_stim';
    var cost = getDiscountedGoldCost(state, 38);
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота для синтезу.' };
    }
    state.resources.gold -= cost;
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, targetId);
    else state.armory.push(targetId);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var it = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[targetId];
    var msg = '✧ В Алхімічному Цеху синтезовано «' + (it ? it.name : targetId) + '»!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, itemId: targetId, message: msg };
  }

  function extractVivariumMutagen(state, specimenId, fighterId) {
    ensureStrongholdSchema(state);
    if (!state || state.originId !== 'plague_doctor') {
      return { ok: false, message: 'Віварій мутагенів доступний лише Чумному Лікарю.' };
    }
    if (!hasAccessibleBase(state)) {
      return { ok: false, message: 'Спершу зведіть Чумну Вежу або Аванпост.' };
    }
    var sIdx = (state.vivarium || []).findIndex(function (s) { return s.id === specimenId; });
    if (sIdx === -1) return { ok: false, message: 'Піддослідного монстра у Віварії не знайдено.' };
    var ref = DG.Roster ? DG.Roster.findFighterInWarband(state, fighterId) : null;
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця для ін’єкції не знайдено.' };
    var spec = state.vivarium.splice(sIdx, 1)[0];
    var f = ref.fighter;
    if (!f.mutagenBonuses) f.mutagenBonuses = { hp: 0, melee: 0, def: 0, init: 0, resolve: 0, fat: 0 };
    var desc = '';
    if (spec.kind === 'vampire') {
      f.mutagenBonuses.init += 10;
      f.mutagenBonuses.def += 6;
      desc = '+10 Ініц., +6 Захисту';
    } else if (spec.kind === 'undead') {
      f.mutagenBonuses.resolve += 12;
      f.mutagenBonuses.fat += 8;
      desc = '+12 Рішучості, +8 Втоми';
    } else {
      f.mutagenBonuses.hp += 14;
      f.mutagenBonuses.melee += 6;
      desc = '+14 HP, +6 Бій';
    }
    var ch = (f.isLord && state.dynasty) ? state.characters[state.dynasty.currentLordId] : (f.charId ? state.characters[f.charId] : null);
    if (ch && ch.baseStats) {
      if (spec.kind === 'vampire') ch.baseStats.defense = (ch.baseStats.defense || 5) + 1;
      else if (spec.kind === 'beast' || spec.kind === 'werewolf') { ch.baseStats.combat = (ch.baseStats.combat || 5) + 1; }
    }
    if (DG.Roster) DG.Roster.computeFighterCombatStats(f, ch);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '✧ Зразки «' + spec.name + '» перероблено на мутаген для ' + f.name + ' (' + desc + ')!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg, fighter: f };
  }

  function stitchFleshZombie(state, roleType) {
    ensureStrongholdSchema(state);
    if (getBaseType(state) !== 'necropolis') {
      return { ok: false, message: 'Яма Плоті доступна лише у Похмурому Некрополі.' };
    }
    if (!hasAccessibleBase(state)) {
      return { ok: false, message: 'Спершу зведіть Некрополь або Аванпост, щоб відкрити Яму Плоті.' };
    }
    var costGold = getDiscountedGoldCost(state, 95);
    if ((state.resources.gold || 0) < costGold) {
      return { ok: false, message: 'Потрібно ' + costGold + ' золота на реагенти та чорні нитки.' };
    }
    if (!DG.Roster || typeof DG.Roster.createRisenZombieFighter !== 'function') {
      return { ok: false, message: 'Модуль некромантії недоступний.' };
    }
    var maxAct = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
    var maxRes = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
    var zombieCap = DG.Roster.getZombieCap ? DG.Roster.getZombieCap(state) : 5;
    var curZombies = DG.Roster.countWarbandZombies
      ? DG.Roster.countWarbandZombies(state)
      : (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).filter(function (f) { return f.isZombie; }).length;
    if (curZombies >= zombieCap) {
      return { ok: false, message: 'Досягнуто ліміту нежиті (' + curZombies + '/' + zombieCap + ')! Розвиньте Яму Плоті, вивчіть «Темна Орда» або найміть ще некроманта.' };
    }
    if ((state.roster || []).length >= maxAct && (state.reserve || []).length >= maxRes) {
      return { ok: false, message: 'Усі активні та резервні слоти загону заповнені!' };
    }

    var preset = roleType === 'archer'
      ? { name: 'Зшитий Стрілець-Мрець', role: 'Зшитий лучник', maxHp: 72, meleeSkill: 42, rangedSkill: 66, weapon: 'short_bow', armor: 'leather_lamellar', helmet: 'padded_cap', row: 'back' }
      : (roleType === 'knight'
          ? { name: 'Сшитий Лицар-Зомбі', role: 'Оброблений у панцирі', maxHp: 118, meleeSkill: 72, rangedSkill: 30, weapon: 'arming_sword', armor: 'chainmail', helmet: 'kettle_helm', shield: 'kite_shield', row: 'front' }
          : { name: 'Повсталий Мрець Ями', role: 'Зомбі-мечник', maxHp: 88, meleeSkill: 58, rangedSkill: 30, weapon: 'rusty_sword', armor: 'gambeson', helmet: 'padded_cap', row: 'front' });

    var activeNecro = (state.roster || []).concat(state.reserve || []).find(function (nf) {
      return nf && (nf.specialClass === 'necromancer' || nf.isNecromancer);
    }) || null;
    var z = DG.Roster.createRisenZombieFighter(state, {
      name: preset.name,
      role: preset.role,
      maxHp: preset.maxHp,
      melee: preset.meleeSkill,
      ranged: preset.rangedSkill,
      weaponId: preset.weapon,
      armorId: preset.armor,
      helmetId: preset.helmet,
      shieldId: preset.shield || null
    }, activeNecro);
    z.role = preset.role;
    z.formationRow = preset.row;
    state.resources.gold -= costGold;
    if ((state.roster || []).length < maxAct) {
      state.roster.push(z);
    } else {
      state.reserve.push(z);
    }
    if (DG.Roster.ensureFormationSlots) DG.Roster.ensureFormationSlots(state);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '† У Ямі Плоті зшито та оживлено «' + z.name + '» (-' + costGold + ' зол., 0 утримання)!';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg, zombie: z };
  }

  function drainPrisonerBlood(state, prisonerId) {
    ensureStrongholdSchema(state);
    if (getBaseType(state) !== 'crimson_manor') {
      return { ok: false, message: 'Багряна Темниця працює лише у Багряному Маєтку.' };
    }
    if (!hasAccessibleBase(state)) {
      return { ok: false, message: 'Спершу зведіть Багряний Маєток або Аванпост.' };
    }
    var idx = (state.dungeon || []).findIndex(function (p) { return p.id === prisonerId; });
    if (idx === -1) return { ok: false, message: 'Бранця не знайдено.' };
    var p = state.dungeon.splice(idx, 1)[0];
    var bloodGain = 45;
    if (DG.World && typeof DG.World.addBlood === 'function') {
      DG.World.addBlood(state, bloodGain);
    } else {
      state.resources.blood = Math.min(state.resources.maxBlood || 200, (state.resources.blood || 0) + bloodGain);
    }
    var lvl = getBuildingLevel(state, 'maester');
    var extra = lvl * 10;
    state.resources.fame += 12;
    if (extra > 0 && DG.World && typeof DG.World.addBlood === 'function') {
      DG.World.addBlood(state, extra);
    }
    var totalGain = bloodGain + extra;
    var diploNote = '';
    if (p.houseId && Array.isArray(state.houses)) {
      var pHouse = state.houses.find(function (h) { return h.id === p.houseId; });
      if (pHouse && !pHouse.isPlayer) {
        pHouse.relation = DG.Utils.clamp((pHouse.relation || 0) - 30, -100, 100);
        if ((p.ransomGold || 0) >= 100 || p.isNoble) {
          pHouse.isFeud = true;
          pHouse.bloodVendetta = true;
          diploNote = ' Дім «' + pHouse.name + '» оголосив Кровну Помсту!';
        } else {
          diploNote = ' (стосунки з Домом «' + pHouse.name + '» -30)';
        }
      }
    }
    var msg = '◆ Висушено бранця ' + p.name + ' у Багряній Темниці: +' + totalGain + ' Крові для зграї вампірів!' + diploNote;
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, bloodGain: totalGain };
  }

  function registerFamedItemDescriptor(desc) {
    if (!desc || !desc.id || !DG.Data || !DG.Data.ITEMS) return;
    DG.Data.ITEMS[desc.id] = Object.assign({}, desc, { isFamed: true, tier: 3 });
  }

  function generateFamedItem(state, bossId, rng) {
    ensureStrongholdSchema(state);
    var r = rng || Math.random;
    var templates = (DG.Data && DG.Data.FAMED_ITEM_TEMPLATES) || [];
    if (!templates.length) return null;
    var existingKeys = (state.dynasty.famedItems || []).map(function (f) { return f.templateKey; });
    var match = bossId ? templates.find(function (t) { return t.bossId === bossId && existingKeys.indexOf(t.key) === -1; }) : null;
    var avail = templates.filter(function (t) { return existingKeys.indexOf(t.key) === -1; });
    var tmpl = match || (avail.length ? DG.Utils.pick(avail, r) : DG.Utils.pick(templates, r));
    if (!tmpl) return null;

    var itemId = 'famed_' + tmpl.key + '_' + ((state.dynasty.famedItems.length || 0) + 1);
    var desc = Object.assign({}, tmpl, {
      id: itemId,
      templateKey: tmpl.key,
      isFamed: true,
      tier: 3,
      foundYear: state.date ? state.date.year : 1142
    });
    delete desc.key;
    state.dynasty.famedItems.push(desc);
    registerFamedItemDescriptor(desc);
    if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itemId, { forceKeep: true });
    else state.armory.push(itemId);
    state.resources.fame += 30;
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '♛ ЗДОБУТО ІМЕННИЙ АРТЕФАКТ: «' + desc.name + '» (+30 Слави, передається у спадок)!', 'dynasty');
    }
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('relic_awakener', state);
    }
    return desc;
  }

  function recruitDarkVisitor(state, visitorId) {
    ensureStrongholdSchema(state);
    if (!state || !Array.isArray(state.darkVisitors)) {
      return { ok: false, message: 'Біля вашої бази зараз немає темних гостей.' };
    }
    var idx = state.darkVisitors.findIndex(function (v) { return v && v.id === visitorId; });
    if (idx === -1) return { ok: false, message: 'Цей союзник уже пішов у ніч.' };
    var vis = state.darkVisitors[idx];
    var cost = vis.cost || 0;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота на підношення темному союзнику.' };
    }
    if (!DG.Roster) return { ok: false, message: 'Модуль гвардії недоступний.' };

    var maxAct = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : (DG.Roster.MAX_ACTIVE_SIZE || 10);
    var maxRes = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : (DG.Roster.MAX_RESERVE_SIZE || 6);
    var putActive = (state.roster || []).length < maxAct;
    var putReserve = !putActive && (state.reserve || []).length < maxRes;
    if (!putActive && !putReserve) {
      return { ok: false, message: 'У загоні та резерві бракує вільного місця!' };
    }

    var archPool = []
      .concat((DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.cursed) || [])
      .concat((DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.special) || [])
      .concat((DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.veterans) || []);
    var arch = archPool.find(function (a) { return a.specialClass === vis.specialClass || a.id === vis.archId; });

    var fighter = null;
    if (arch && DG.Roster.createMercenaryFromArch) {
      fighter = DG.Roster.createMercenaryFromArch(arch, Math.random);
      fighter.name = vis.name || fighter.name;
      fighter.role = vis.role || fighter.role;
      fighter.dailyWage = Math.max(0, Math.round((fighter.dailyWage || 6) * 0.5));
    } else if (DG.Roster.ensureFighterSchema) {
      fighter = DG.Roster.ensureFighterSchema({
        id: DG.Utils.nextId('darkally'),
        name: vis.name,
        role: vis.role || 'Темний союзник',
        level: vis.level || 2,
        xp: 0,
        hp: vis.hp || 76,
        maxHp: vis.hp || 76,
        fatigue: 0,
        maxFatigue: 105,
        meleeSkill: vis.meleeSkill || 64,
        rangedSkill: vis.rangedSkill || 35,
        meleeDef: vis.meleeDef || 14,
        rangedDef: vis.rangedDef || 12,
        resolve: 65,
        initiative: 108,
        dailyWage: 4,
        specialClass: vis.specialClass || null,
        curse: vis.curse || null,
        isWerewolf: vis.specialClass === 'werewolf' || vis.curse === 'werewolf',
        isWitch: vis.specialClass === 'witch',
        isNecromancer: vis.specialClass === 'necromancer',
        perks: Array.isArray(vis.perks) ? vis.perks.slice() : [],
        equipment: {
          weapon: vis.weapon || 'war_axe',
          shield: null,
          armor: (vis.armor && DG.Data.ITEMS && DG.Data.ITEMS[vis.armor]) ? vis.armor : 'gambeson',
          helmet: null,
          accessory: null,
          bag1: null,
          bag2: null,
          bag3: null,
          bag4: null
        }
      });
      if (fighter && DG.Roster.computeFighterCombatStats) DG.Roster.computeFighterCombatStats(fighter, null);
    }
    if (!fighter) return { ok: false, message: 'Не вдалося прийняти темного союзника.' };

    state.resources.gold -= cost;
    state.darkVisitors.splice(idx, 1);
    if (putActive) state.roster.push(fighter);
    else state.reserve.push(fighter);

    var msg = '● ' + fighter.name + ' (' + (vis.kindLabel || vis.role) + ') прибув на поклик вашої темної слави й приєднався до загону!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, fighter: fighter, message: msg };
  }

  function getStrongholdOverview(state) {
    ensureStrongholdSchema(state);
    var active = getActiveBaseInfo(state);
    var upg = (state && state.castleUpgrades) || {};
    var keys = ['smithy', 'training', 'maester', 'crypt'];
    var totalLvl = 0;
    var maxLvl = keys.length * 3;
    for (var i = 0; i < keys.length; i++) {
      totalLvl += Math.min(3, Math.max(0, Number(upg[keys[i]] || 0)));
    }
    var outpost = getPlayerOutpost(state);
    var weeklyGold = getCampTavernWeeklyGold(state);
    if (state && state.originId === 'leshy' && Array.isArray(state.awakenedGroves)) {
      weeklyGold += state.awakenedGroves.length * 28;
    }
    var ownedBase = hasAccessibleBase(state);
    return {
      hasBase: ownedBase,
      baseName: (ownedBase && active) ? active.name : (getBaseProfile(state).name || 'База'),
      totalUpgradeLevels: totalLvl,
      maxUpgradeLevels: maxLvl,
      weeklyPassiveGold: weeklyGold,
      stashCount: (outpost && Array.isArray(outpost.stash)) ? outpost.stash.length : 0,
      prisonerCount: (state && Array.isArray(state.dungeonPrisoners)) ? state.dungeonPrisoners.length : 0
    };
  }

  DG.Stronghold = {
    CASTLE_FOUND_COST: CASTLE_FOUND_COST,
    OUTPOST_FOUND_COST: OUTPOST_FOUND_COST,
    OUTPOST_FOUND_FOOD: OUTPOST_FOUND_FOOD,
    OUTPOST_UPGRADE_TO_CASTLE_COST: OUTPOST_UPGRADE_TO_CASTLE_COST,
    OUTPOST_STASH_CAPACITY: OUTPOST_STASH_CAPACITY,
    OUTPOST_MIN_CITY_DIST: OUTPOST_MIN_CITY_DIST,
    RELIC_EPITHETS: RELIC_EPITHETS,
    BUILDINGS: BUILDINGS,
    BASE_PROFILES: BASE_PROFILES,
    SMITHY_RECIPES: SMITHY_RECIPES,
    TEMPER_MAP: TEMPER_MAP,
    getBaseType: getBaseType,
    getBaseProfile: getBaseProfile,
    getBuildingDef: getBuildingDef,
    hasAccessibleBase: hasAccessibleBase,
    getPlayerOutpost: getPlayerOutpost,
    canFoundOutpostAt: canFoundOutpostAt,
    foundOutpost: foundOutpost,
    depositToOutpostStash: depositToOutpostStash,
    withdrawFromOutpostStash: withdrawFromOutpostStash,
    upgradeOutpostToStronghold: upgradeOutpostToStronghold,
    getActiveBaseInfo: getActiveBaseInfo,
    getStrongholdOverview: getStrongholdOverview,
    getCampTavernWeeklyGold: getCampTavernWeeklyGold,
    getOriginRecruitDiscount: getOriginRecruitDiscount,
    hasInquisitionShield: hasInquisitionShield,
    getConsumableCostMult: getConsumableCostMult,
    brewWitchConcoction: brewWitchConcoction,
    getReliquaryUndeadBonus: getReliquaryUndeadBonus,
    awakenForestGrove: awakenForestGrove,
    processWeeklyGroves: processWeeklyGroves,
    craftAlchemicalStim: craftAlchemicalStim,
    extractVivariumMutagen: extractVivariumMutagen,
    stitchFleshZombie: stitchFleshZombie,
    drainPrisonerBlood: drainPrisonerBlood,
    ensureStrongholdSchema: ensureStrongholdSchema,
    getPlayerHomeCastle: getPlayerHomeCastle,
    getBuildingLevel: getBuildingLevel,
    getDiscountedGoldCost: getDiscountedGoldCost,
    foundHomeCastle: foundHomeCastle,
    upgradeBuilding: upgradeBuilding,
    getRelicBonusPercent: getRelicBonusPercent,
    getRelicMultiplier: getRelicMultiplier,
    craftSmithyItem: craftSmithyItem,
    getTemperableArmoryItems: getTemperableArmoryItems,
    temperArmoryItem: temperArmoryItem,
    forgeDynastyRelic: forgeDynastyRelic,
    awakenRelicEpithet: awakenRelicEpithet,
    processWeeklyTraining: processWeeklyTraining,
    getMaesterDailyHealBonus: getMaesterDailyHealBonus,
    getInjuryCureCost: getInjuryCureCost,
    healPermanentInjury: healPermanentInjury,
    getCurseCureCost: getCurseCureCost,
    cureCurse: cureCurse,
    getCryptMoraleBonus: getCryptMoraleBonus,
    registerRelicDescriptor: registerRelicDescriptor,
    registerFamedItemDescriptor: registerFamedItemDescriptor,
    generateFamedItem: generateFamedItem,
    imprisonNoble: imprisonNoble,
    resolveDungeonPrisoner: resolveDungeonPrisoner,
    recruitDarkVisitor: recruitDarkVisitor,
    addTrophy: addTrophy,
    attachTrophyToFighterArmor: attachTrophyToFighterArmor
  };
})(window.DG = window.DG || {});
