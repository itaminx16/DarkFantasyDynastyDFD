(function (DG) {
  'use strict';

  var MAX_ACTIVE_SIZE = 10;
  var MAX_ROSTER_SIZE = MAX_ACTIVE_SIZE;
  var MAX_RESERVE_SIZE = 6;
  var MAX_DYNASTY_SIZE = 6;
  var MAX_WEREWOLVES = 3;
  var HIDDEN_DARK_EXILE_CHANCE = 0.08;
  var UNIQUE_HERO_CLASSES = ['ulfhednar', 'dhampir', 'leshy', 'witch', 'cursed_knight', 'plague_doctor'];

  function getUniqueHeroKey(archOrFighter) {
    if (!archOrFighter) return null;
    if (archOrFighter.uniqueHeroKey) return archOrFighter.uniqueHeroKey;
    var sc = archOrFighter.specialClass || null;
    if (sc && UNIQUE_HERO_CLASSES.indexOf(sc) !== -1) return sc;
    return null;
  }

  function isUniqueHeroSpawned(state, uniqueKey) {
    if (!uniqueKey || !state) return false;
    var arr = (state.world && Array.isArray(state.world.spawnedUniqueHeroes)) ? state.world.spawnedUniqueHeroes : [];
    if (arr.indexOf(uniqueKey) !== -1) return true;
    var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    return all.some(function (f) {
      return f && (f.hp == null || f.hp > 0) && getUniqueHeroKey(f) === uniqueKey;
    });
  }

  function markUniqueHeroSpawned(state, uniqueKey) {
    if (!uniqueKey || !state || !state.world) return false;
    if (!Array.isArray(state.world.spawnedUniqueHeroes)) state.world.spawnedUniqueHeroes = [];
    if (state.world.spawnedUniqueHeroes.indexOf(uniqueKey) === -1) {
      state.world.spawnedUniqueHeroes.push(uniqueKey);
      return true;
    }
    return false;
  }

  var SKIN_TONES = ['pale', 'light', 'tanned', 'olive', 'corpse_grey'];
  var BODY_TYPES = ['lean', 'average', 'burly'];

  var TALENT_KEYS = ['hp', 'fatigue', 'melee', 'ranged', 'mdef', 'resolve', 'init'];

  function getPerkDef(perkId) {
    if (!perkId || !DG.Data) return null;
    return (DG.Data.PERKS && DG.Data.PERKS[perkId]) || (DG.Data.SPECIAL_PERKS && DG.Data.SPECIAL_PERKS[perkId]) || null;
  }

  function generateAppearance(fighter, rng) {
    var seedStr = String((fighter && (fighter.id || fighter.name || fighter.role)) || 'unit');
    var r = rng || DG.Utils.createRng(seedStr);
    var sc = (fighter && fighter.specialClass) || '';
    var tone = SKIN_TONES[Math.floor(r() * 4)];
    if (fighter && (fighter.isZombie || fighter.isUndead || sc === 'necromancer')) tone = 'corpse_grey';
    else if (fighter && (fighter.curse === 'vampire' || fighter.isVampire || sc === 'vampire' || sc === 'dhampir')) tone = 'pale';
    else if (sc === 'leshy') tone = 'olive';

    var bType = BODY_TYPES[Math.floor(r() * 3)];
    if (sc === 'werewolf' || sc === 'cursed_knight' || sc === 'ulfhednar') bType = 'burly';
    else if (sc === 'witch' || sc === 'vampire' || sc === 'necromancer') bType = 'lean';

    var dna = (fighter && fighter.dna) || {};
    var isFem = fighter && fighter.gender === 'female';
    var hairS = dna.hairStyle != null ? (dna.hairStyle % 9) : Math.floor(r() * 9);
    var beardS = isFem ? 0 : (dna.beardStyle != null ? (dna.beardStyle % 8) : Math.floor(r() * 8));
    var hairC = dna.hairIdx != null ? (dna.hairIdx % 6) : Math.floor(r() * 6);
    var hScale = Number((0.92 + r() * 0.16).toFixed(2));
    var hasInj = fighter && Array.isArray(fighter.injuries) && fighter.injuries.length > 0;
    var scarIdx = hasInj ? (1 + (Math.floor(r() * 4) % 4)) : 0;

    return {
      skinTone: tone,
      heightScale: DG.Utils.clamp(hScale, 0.92, 1.08),
      bodyType: bType,
      hairStyle: hairS,
      beardStyle: beardS,
      hairColor: hairC,
      scarIndex: scarIdx
    };
  }

  function ensureAppearance(f, rng) {
    if (!f) return null;
    if (!f.appearance || typeof f.appearance !== 'object') {
      f.appearance = generateAppearance(f, rng);
    } else {
      var def = generateAppearance(f, rng);
      if (!f.appearance.skinTone) f.appearance.skinTone = def.skinTone;
      if (typeof f.appearance.heightScale !== 'number') f.appearance.heightScale = def.heightScale;
      if (!f.appearance.bodyType) f.appearance.bodyType = def.bodyType;
      if (f.appearance.hairStyle == null) f.appearance.hairStyle = def.hairStyle;
      if (f.appearance.beardStyle == null) f.appearance.beardStyle = def.beardStyle;
      if (f.appearance.hairColor == null) f.appearance.hairColor = def.hairColor;
      if (f.appearance.scarIndex == null) f.appearance.scarIndex = def.scarIndex;
    }
    return f.appearance;
  }

  function isDynastyMember(fighter) {
    return Boolean(fighter && (fighter.isLord || fighter.isHeir || fighter.isRelative || fighter.charId));
  }

  function rollTalents(rng, preferKey, minStars) {
    var r = rng || Math.random;
    var pool = TALENT_KEYS.slice();
    var talents = {};
    var picks = 0;

    if (preferKey && pool.indexOf(preferKey) !== -1) {
      talents[preferKey] = minStars ? Math.max(minStars, DG.Utils.randInt(2, 3, r)) : DG.Utils.randInt(2, 3, r);
      pool.splice(pool.indexOf(preferKey), 1);
      picks += 1;
    }

    while (picks < 3 && pool.length > 0) {
      var idx = DG.Utils.randInt(0, pool.length - 1, r);
      var key = pool.splice(idx, 1)[0];
      var roll = r();
      var stars = roll < 0.50 ? 1 : (roll < 0.85 ? 2 : 3);
      if (minStars && stars < minStars) stars = minStars;
      talents[key] = stars;
      picks += 1;
    }
    return talents;
  }

  function hasPerk(fighter, perkId) {
    return Boolean(fighter && Array.isArray(fighter.perks) && fighter.perks.indexOf(perkId) !== -1);
  }

  function findFighterInWarband(state, fighterId) {
    if (!state || !fighterId) return null;
    if (Array.isArray(state.roster)) {
      for (var i = 0; i < state.roster.length; i++) {
        if (state.roster[i].id === fighterId) return { fighter: state.roster[i], pool: 'active', index: i };
      }
    }
    if (Array.isArray(state.reserve)) {
      for (var j = 0; j < state.reserve.length; j++) {
        if (state.reserve[j].id === fighterId) return { fighter: state.reserve[j], pool: 'reserve', index: j };
      }
    }
    if (Array.isArray(state.dynastyPool)) {
      for (var k = 0; k < state.dynastyPool.length; k++) {
        if (state.dynastyPool[k].id === fighterId) return { fighter: state.dynastyPool[k], pool: 'dynasty', index: k };
      }
    }
    return null;
  }

  function pickWeaponAffinity(fighter, rng) {
    var r = rng || Math.random;
    var eq = (fighter && fighter.equipment) || {};
    var wp = eq.weapon && DG.Data.ITEMS ? DG.Data.ITEMS[eq.weapon] : null;
    if (wp && wp.weaponClass && wp.id !== 'fists') return wp.weaponClass;
    var pool = ['spear', 'sword', 'axe', 'hammer', 'polearm', 'greatsword', 'dagger', 'bow', 'crossbow'];
    return DG.Utils.pick(pool, r);
  }

  function generateCaptiveBio(fighter) {
    if (!fighter) return 'Колишній противник, узятий живим у бою й посаджений у колодки.';
    var sc = fighter.specialClass || '';
    if (fighter.isLeshy || sc === 'leshy') {
      return 'Древній Лісовик, схоплений у запеклому бою та скутий залізними обручами. У жилах бранця досі тече густий деревний сік пралісу.';
    }
    if (fighter.isWerewolf || sc === 'werewolf' || fighter.curse === 'werewolf') {
      return 'Лютий перевертень, приборканий сітками й кайданами після бою. Навіть у клітці хижо стежить за вартовими.';
    }
    if (fighter.isVampire || sc === 'vampire' || fighter.curse === 'vampire') {
      return 'Темний упир, якого заскочили зненацька й закували у срібні пута до заходу сонця.';
    }
    if (fighter.isWitch || sc === 'witch') {
      return 'Чаклунка боліт із кляпом і зв\'язаними руками, захоплена після розгрому ворожого ковену.';
    }
    if (fighter.isNecromancer || sc === 'necromancer') {
      return 'Тлумач забороненої магії смерті, позбавлений посоха й узятий під посилену охорону.';
    }
    if (fighter.isOrc || fighter.race === 'orc') {
      return 'Загартований орк-воїн, якого вдалося оглушити й затягнути в міцні ланцюги після січі.';
    }
    if (fighter.isInquisitor) {
      return 'Суворий боєць Церкви та мисливець на проклятих, захоплений у полон попри залізну обітницю.';
    }
    return 'Колишній противник (' + (fighter.origRole || fighter.role || 'воїн') + '), захоплений живим після бою та закутий у колодки.';
  }

  function generateFighterBio(fighter, rng) {
    var r = rng || Math.random;
    var origins = (DG.Data && DG.Data.BIO_ORIGINS) || ['Вільний найманець із прикордоння,'];
    var events = (DG.Data && DG.Data.BIO_EVENTS) || ['який пережив не одну зимову кампанію'];
    var motives = (DG.Data && DG.Data.BIO_MOTIVES) || ['і тепер шукає чесної плати та слави під прапором загону.'];
    if (fighter && fighter.isLord) {
      return 'Законний голова та провідник Дому, загартований феодальною політикою і сталлю. Особисто веде гвардію крізь темні часи заради величі династії.';
    }
    if (fighter && (fighter.isRelative || fighter.isHeir)) {
      var relRole = fighter.relationLabel || 'Близький родич голови загону';
      return relRole + ', який добровільно розділив небезпечний шлях із лідером та б\'ється пліч-о-пліч за виживання й честь роду.';
    }
    if (fighter && fighter.isSlave) {
      if (fighter.specialClass || (fighter.race && fighter.race !== 'human')) {
        return 'Незвичайний бранець (' + (fighter.role || 'воїн') + '), скутий залізним нашийником і змушений битися в авангарді за наказом володаря.';
      }
      return 'Колишній боржник і невільник, якого доля кинула в кайдани після розорення його землі. Воює без платні за миску юшки та надію колись викупити свободу.';
    }
    if (fighter && fighter.isCaptive) {
      return generateCaptiveBio(fighter);
    }
    if (fighter && (fighter.isLeshy || fighter.specialClass === 'leshy')) {
      return 'Прадавній хранитель лісових хащ, чия дерев\'яна плоть сплетена з коріння та моху. Служить поклику стародавніх сил.';
    }
    if (fighter && (fighter.isWerewolf || fighter.specialClass === 'werewolf')) {
      return 'Людина, в чиїй крові пробудився первісний звір. В бою перетворюється на нестримного вовкулаку.';
    }
    if (fighter && (fighter.isVampire || fighter.specialClass === 'vampire')) {
      return 'Істота ночі благородного чи проклятого роду, що п\'є силу ворогів і боїться лише вогню та срібла.';
    }
    var bgTxt = (fighter && fighter.background && fighter.background.name)
      ? (fighter.background.name + ', ')
      : '';
    return bgTxt + DG.Utils.pick(origins, r) + ' ' + DG.Utils.pick(events, r) + ' ' + DG.Utils.pick(motives, r);
  }

  function ensureFighterSchema(f, rng) {
    if (!f) return f;
    var r = rng || Math.random;
    if (!f.rank || !DG.Data.RANKS[f.rank]) {
      var lvl = f.level || 1;
      f.rank = lvl >= 7 ? 'veteran' : (lvl >= 4 || f.isLord ? 'fighter' : 'novice');
    }
    if (!f.baseCombat) {
      f.baseCombat = {
        hp: f.maxHp || 60,
        melee: f.meleeSkill || 54,
        ranged: f.rangedSkill || 40,
        def: f.meleeDef || 6,
        rdef: f.rangedDef || 5,
        resolve: f.resolve || 45,
        fat: f.baseMaxFatigue || 95,
        init: f.baseInitiative || 100
      };
    }
    if (f.baseCombat.ranged == null) f.baseCombat.ranged = 40;
    if (f.baseCombat.rdef == null) f.baseCombat.rdef = Math.max(2, Math.floor((f.baseCombat.def || 5) * 0.8));
    if (f.baseCombat.fat == null) f.baseCombat.fat = 96;
    if (f.baseCombat.init == null) f.baseCombat.init = 100;

    if (!f.talents || typeof f.talents !== 'object') {
      f.talents = rollTalents(r, f.isLord ? 'melee' : null);
    }
    if (!Array.isArray(f.perks)) f.perks = [];
    if (f.perkPoints == null) f.perkPoints = 0;
    if (!Array.isArray(f.injuries)) f.injuries = [];
    if (!Array.isArray(f.traits)) f.traits = [];

    if (!f.equipment) f.equipment = {};
    var eq = f.equipment;
    if (eq.weapon === undefined) eq.weapon = null;
    if (eq.shield === undefined) eq.shield = null;
    if (eq.helmet === undefined) eq.helmet = null;
    if (eq.armor === undefined) eq.armor = null;
    if (eq.accessory === undefined) eq.accessory = null;
    if (eq.bag1 === undefined) eq.bag1 = null;
    if (eq.bag2 === undefined) eq.bag2 = null;
    if (eq.bag3 === undefined) eq.bag3 = null;
    if (eq.bag4 === undefined) eq.bag4 = null;

    var wItem = eq.weapon ? DG.Data.ITEMS[eq.weapon] : null;
    if (wItem && wItem.twoHanded && eq.shield) {
      eq.shield = null;
    }
    f.isSlave = Boolean(f.isSlave);
    if (f.isSlave) f.dailyWage = 0;
    if (f.curse === undefined) f.curse = null;
    if (f.infection === undefined) f.infection = null;
    if (!f.specialClass) {
      if (f.isZombie || f.undeadKind === 'zombie') f.specialClass = 'zombie';
      else if (f.isLeshy) f.specialClass = 'leshy';
      else if (f.isNecromancer || (f.background && f.background.id === 'player_necromancer')) f.specialClass = 'necromancer';
      else if (f.isWitch) f.specialClass = 'witch';
      else if (f.isVampire || f.curse === 'vampire') f.specialClass = 'vampire';
      else if (f.isWerewolf || f.curse === 'werewolf') f.specialClass = 'werewolf';
      else if (f.isInquisitor) f.specialClass = 'dhampir';
      else f.specialClass = null;
    }
    f.isLeshy = Boolean(f.isLeshy || f.specialClass === 'leshy');
    f.isWerewolf = Boolean(f.isWerewolf || f.specialClass === 'werewolf' || f.curse === 'werewolf');
    f.isVampire = Boolean(f.isVampire || f.specialClass === 'vampire' || f.curse === 'vampire');
    f.isWitch = Boolean(f.isWitch || f.specialClass === 'witch');
    f.isNecromancer = Boolean(f.isNecromancer || f.specialClass === 'necromancer');
    f.isZombie = Boolean(f.isZombie || f.specialClass === 'zombie');

    var skipRandomMercBg = Boolean(
      f.background || f.isLord || f.isSlave || f.isZombie || f.isRelative || f.isHeir ||
      f.specialClass || f.isBeast || f.isCaptive || (f.race && f.race !== 'human')
    );
    if (!skipRandomMercBg && DG.Data && Array.isArray(DG.Data.MERC_BACKGROUNDS) && DG.Data.MERC_BACKGROUNDS.length) {
      var bgPool = DG.Data.MERC_BACKGROUNDS.filter(function (b) { return !b.isDark; });
      if (!bgPool.length) bgPool = DG.Data.MERC_BACKGROUNDS;
      f.background = bgPool[Math.floor(r() * bgPool.length) % bgPool.length];
    }
    if (!f.weaponAffinity) {
      f.weaponAffinity = pickWeaponAffinity(f, r);
    }
    if (!f.bio) {
      f.bio = generateFighterBio(f, r);
    }
    if (f.formationRow !== 'front' && f.formationRow !== 'back') {
      f.formationRow = (wItem && (wItem.isRanged || wItem.weaponClass === 'polearm')) ? 'back' : 'front';
    }
    if (typeof f.formationSlot !== 'number' || f.formationSlot < 0 || f.formationSlot > 4) {
      f.formationSlot = null;
    }
    if (f.specialClass === 'cursed_knight') f.armorLocked = true;
    f.armorLocked = Boolean(f.armorLocked);
    if (f.isZombie || f.isUndead || f.isThrall) f.dailyWage = 0;
    if (!Array.isArray(f.bondIds)) f.bondIds = [];
    if (!f.bondProgress || typeof f.bondProgress !== 'object') f.bondProgress = {};
    if (!f.weaponHistory || typeof f.weaponHistory !== 'object') f.weaponHistory = {};
    ensureAppearance(f, r);

    return f;
  }

  function getArmorTotals(fighter, state) {
    var eq = (fighter && fighter.equipment) || {};
    var hl = eq.helmet && DG.Data.ITEMS[eq.helmet] ? DG.Data.ITEMS[eq.helmet] : null;
    var ar = eq.armor && DG.Data.ITEMS[eq.armor] ? DG.Data.ITEMS[eq.armor] : null;
    var sh = eq.shield && DG.Data.ITEMS[eq.shield] ? DG.Data.ITEMS[eq.shield] : null;
    var wp = eq.weapon && DG.Data.ITEMS[eq.weapon] ? DG.Data.ITEMS[eq.weapon] : null;
    var ac = eq.accessory && DG.Data.ITEMS[eq.accessory] ? DG.Data.ITEMS[eq.accessory] : null;

    var head = hl ? hl.armor : 0;
    var body = ar ? ar.armor : 0;
    if (ar && ar.isRelic && ar.relicKind === 'armor') {
      var relicMult = (state && DG.Stronghold) ? DG.Stronghold.getRelicMultiplier(state) : (fighter._relicMult || 1);
      body = Math.round(body * relicMult);
    }
    if (body > 0 && fighter.armorAttachment && DG.Data.ARMOR_ATTACHMENTS && DG.Data.ARMOR_ATTACHMENTS[fighter.armorAttachment]) {
      body += DG.Data.ARMOR_ATTACHMENTS[fighter.armorAttachment].armorBonus || 0;
    }
    if (fighter.runicArmorBonus > 0) {
      body += fighter.runicArmorBonus;
    }
    var rawShieldDef = sh ? sh.defBonus : 0;
    var shieldDef = hasPerk(fighter, 'shield_expert') ? Math.round(rawShieldDef * 1.25) : rawShieldDef;
    var shieldResolve = sh ? (sh.resolveBonus || 0) : 0;

    var armorOnlyPenalty = (hl ? (hl.maxFatPenalty || 0) : 0) + (ar ? (ar.maxFatPenalty || 0) : 0);
    if (hasPerk(fighter, 'brawny')) {
      armorOnlyPenalty = Math.round(armorOnlyPenalty * 0.65);
    }
    if (hasPerk(fighter, 'ck_heavy_stride')) {
      armorOnlyPenalty = Math.round(armorOnlyPenalty * 0.75);
    }
    var weaponShieldPenalty = (wp ? (wp.maxFatPenalty || 0) : 0) + (sh ? (sh.maxFatPenalty || 0) : 0);
    var fatPenalty = armorOnlyPenalty + weaponShieldPenalty;

    return {
      head: head,
      body: body,
      shieldDef: shieldDef,
      shieldResolve: shieldResolve,
      armorFatPenalty: armorOnlyPenalty,
      fatPenalty: fatPenalty,
      accessory: ac
    };
  }

  function computeFighterCombatStats(fighter, charRef) {
    ensureFighterSchema(fighter);
    if (charRef && Array.isArray(charRef.educationPerks) && charRef.educationPerks.length) {
      charRef.educationPerks.forEach(function (ep) {
        if (fighter.perks.indexOf(ep) === -1) fighter.perks.push(ep);
      });
    }
    var injMelee = 0;
    var injRanged = 0;
    var injDef = 0;
    var injAp = 0;
    var injRes = 0;
    var injHp = 0;
    var injFat = 0;
    var injInit = 0;

    var injSuppressed = (fighter.injurySuppressedDays || 0) > 0;
    if (!injSuppressed) {
      (fighter.injuries || []).forEach(function (iid) {
        var inj = DG.Data.PERMANENT_INJURIES[iid];
        if (!inj) return;
        injMelee += inj.meleeMod || 0;
        injRanged += inj.rangedMod || 0;
        injDef += inj.defMod || 0;
        injAp += inj.apMod || 0;
        injRes += inj.resolveMod || 0;
        injHp += inj.hpMod || 0;
        injFat += inj.fatMod || 0;
        injInit += inj.initMod || 0;
      });
    }

    var campB = fighter.campStatBonuses || {};
    var campMelee = (campB.melee || 0) + ((fighter.restBuffDays || 0) > 0 ? 5 : 0) - ((fighter.weaknessDays || 0) > 0 ? 6 : 0) - ((fighter.stomachSicknessDays || 0) > 0 ? 5 : 0);
    var campRanged = (campB.ranged || 0) + ((fighter.restBuffDays || 0) > 0 ? 5 : 0) - ((fighter.weaknessDays || 0) > 0 ? 6 : 0) - ((fighter.stomachSicknessDays || 0) > 0 ? 5 : 0);
    var campDef = campB.def || 0;
    var campRes = (campB.resolve || 0) + ((fighter.restBuffDays || 0) > 0 ? 8 : 0) - ((fighter.stomachSicknessDays || 0) > 0 ? 6 : 0);
    var campHp = campB.hp || 0;
    var campFat = ((fighter.restBuffDays || 0) > 0 ? 8 : 0) - ((fighter.weaknessDays || 0) > 0 ? 10 : 0) - ((fighter.stomachSicknessDays || 0) > 0 ? 8 : 0);
    var campInit = campB.init || 0;

    var lvlBonus = ((fighter.level || 1) - 1);
    var totals = getArmorTotals(fighter);
    var acc = totals.accessory;
    var hasBodyArmor = Boolean(fighter.equipment && fighter.equipment.armor && DG.Data.ITEMS[fighter.equipment.armor]);
    var attDef = (hasBodyArmor && fighter.armorAttachment && DG.Data.ARMOR_ATTACHMENTS && DG.Data.ARMOR_ATTACHMENTS[fighter.armorAttachment]) || null;
    var attRes = attDef ? (attDef.resolveBonus || 0) : 0;
    var attMelee = attDef ? (attDef.meleeBonus || 0) : 0;
    var accRes = (acc ? (acc.resolveBonus || 0) : 0) + (totals.shieldResolve || 0) + attRes;
    var accInit = acc ? (acc.initBonus || 0) : 0;
    var accFat = acc ? (acc.fatBonus || 0) : 0;
    var accDef = acc ? (acc.defBonus || 0) : 0;
    var accRdef = acc ? (acc.rangedDefBonus || 0) : 0;

    var mut = fighter.mutagenBonuses || { hp: 0, melee: 0, def: 0, init: 0, resolve: 0, fat: 0 };
    if ((fighter.isLord || fighter.isHeir || fighter.isRelative) && charRef) {
      if (charRef.curse && !fighter.curse) fighter.curse = charRef.curse;
      if (charRef.infection && !fighter.infection) fighter.infection = charRef.infection;
      var eff = DG.Dynasty.getEffectiveStats(charRef);
      var hungerPen = charRef.bloodHungerPenalty || 0;
      var leshyHp = (fighter.specialClass === 'leshy' && hasPerk(fighter, 'leshy_ironbark')) ? 25 : 0;
      var perkHpBonus = (hasPerk(fighter, 'ck_blood_iron') ? 18 : 0) + (hasPerk(fighter, 'ulf_beast_heart') ? 18 : 0);
      var rawMaxHp = Math.max(28, Math.round(charRef.maxHealth - hungerPen + injHp + campHp + (mut.hp || 0) + lvlBonus * 4 + leshyHp + perkHpBonus + (fighter.curse === 'werewolf' ? 12 : 0)));
      if (hasPerk(fighter, 'colossus')) rawMaxHp = Math.round(rawMaxHp * 1.25);

      var cMelee = (fighter.curse === 'vampire' || fighter.curse === 'werewolf') ? 6 : 0;
      var cInit = (fighter.curse === 'werewolf' ? 10 : (fighter.curse === 'vampire' ? 8 : 0)) + (hasPerk(fighter, 'wolf_feral_agility') ? 10 : 0);
      var cRes = (fighter.curse === 'vampire' ? 10 : 0) + (hasPerk(fighter, 'vamp_noble_blood') ? 15 : 0) + (hasPerk(fighter, 'witch_cursed_fetish') ? 12 : 0) + (hasPerk(fighter, 'ck_blood_iron') ? 10 : 0);
      var ulfHeavyLord = isUlfhednarHeavyArmored(fighter);
      var ulfLordInit = (fighter.specialClass === 'ulfhednar' && !ulfHeavyLord) ? (hasPerk(fighter, 'ulf_wolf_skin') ? 27 : 12) : 0;
      var ulfLordDef = (fighter.specialClass === 'ulfhednar' && !ulfHeavyLord) ? (hasPerk(fighter, 'ulf_wolf_skin') ? 22 : 10) : 0;
      var specDefBonus = ulfLordDef + (hasPerk(fighter, 'leshy_moss_skin') ? 10 : 0) + (hasPerk(fighter, 'dhampir_inquisitor_eye') ? 8 : 0);
      var specFatBonus = (hasPerk(fighter, 'witch_cursed_fetish') ? 10 : 0) + (hasPerk(fighter, 'ulf_beast_heart') ? 12 : 0);
      fighter.ulfHeavyPenalized = ulfHeavyLord;
      var meleeSkill = Math.max(25, 48 + eff.combat * 4 + lvlBonus * 3 + injMelee + attMelee + cMelee + campMelee + (mut.melee || 0));
      var rangedSkill = Math.max(25, 40 + eff.intrigue * 2 + eff.combat * 2 + lvlBonus * 2 + injRanged + campRanged + (hasPerk(fighter, 'sharpshooter') ? 12 : 0));
      var baseFat = Math.max(60, 94 + eff.defense * 2 + lvlBonus * 3 + injFat + accFat + specFatBonus + campFat + (mut.fat || 0));
      var effMaxFat = Math.max(38, baseFat - totals.fatPenalty);
      var baseInit = Math.max(60, 96 + eff.intrigue * 2 + lvlBonus * 2 + injInit + accInit + cInit + ulfLordInit + campInit + (mut.init || 0));
      var effInit = Math.max(40, baseInit - Math.round(totals.fatPenalty * 0.4));
      var dodgeBonus = (hasPerk(fighter, 'dodge') ? Math.floor(effInit * 0.15) : 0) + specDefBonus;

      var meleeDef = Math.max(0, 5 + eff.defense * 2 + lvlBonus * 2 + injDef + accDef + dodgeBonus + campDef + (mut.def || 0));
      var rangedDef = Math.max(0, 4 + eff.defense * 2 + lvlBonus * 2 + injDef + accRdef + dodgeBonus + campDef + (mut.def || 0) + (hasPerk(fighter, 'anticipation') ? 10 : 0));
      var rawRes = Math.max(20, 48 + eff.leadership * 4 + lvlBonus * 3 + injRes + accRes + cRes + campRes + (mut.resolve || 0));
      var resolve = hasPerk(fighter, 'fortified_mind') ? Math.round(rawRes * 1.25) : rawRes;
      var apMax = DG.Utils.clamp(9 + injAp, 6, 10);

      var isBloodTorpor = Boolean(charRef && charRef.bloodTorpor);
      if (isBloodTorpor) {
        meleeSkill = Math.max(12, Math.round(meleeSkill * 0.55));
        rangedSkill = Math.max(12, Math.round(rangedSkill * 0.55));
        meleeDef = Math.max(0, Math.round(meleeDef * 0.55));
        rangedDef = Math.max(0, Math.round(rangedDef * 0.55));
        effInit = Math.max(20, Math.round(effInit * 0.55));
        effMaxFat = Math.max(20, Math.round(effMaxFat * 0.55));
      }
      fighter.bloodTorpor = isBloodTorpor;

      fighter.name = charRef.name;
      fighter.age = charRef.age;
      fighter.gender = charRef.gender;
      fighter.dna = charRef.dna;
      fighter.traits = (charRef.traits || []).slice();
      fighter.injuries = (charRef.injuries || []).slice();
      fighter.curse = charRef.curse || fighter.curse || null;
      fighter.infection = charRef.infection !== undefined ? charRef.infection : (fighter.infection || null);
      fighter.isRuler = Boolean(charRef.isRuler);
      fighter.hasCrown = Boolean(charRef.hasCrown);
      fighter.maxHp = rawMaxHp;
      if (fighter.hp == null) {
        var chRatio = DG.Utils.clamp((charRef.health || rawMaxHp) / Math.max(1, charRef.maxHealth || 76), 0.1, 1);
        fighter.hp = Math.round(rawMaxHp * chRatio);
      } else if (typeof fighter._lastSyncedCharHealth === 'number' && charRef.health !== fighter._lastSyncedCharHealth) {
        fighter.hp = DG.Utils.clamp(fighter.hp + (charRef.health - fighter._lastSyncedCharHealth), 1, rawMaxHp);
      }
      fighter.hp = DG.Utils.clamp(fighter.hp, 1, rawMaxHp);
      fighter._lastSyncedCharHealth = charRef.health;
      fighter.meleeSkill = meleeSkill;
      fighter.rangedSkill = rangedSkill;
      fighter.meleeDef = meleeDef;
      fighter.rangedDef = rangedDef;
      fighter.resolve = resolve;
      fighter.baseMaxFatigue = baseFat;
      fighter.maxFatigue = effMaxFat;
      fighter.armorFatPenalty = totals.armorFatPenalty;
      fighter.fatPenalty = totals.fatPenalty;
      fighter.baseInitiative = baseInit;
      fighter.initiative = effInit;
      fighter.isNimbleActive = hasPerk(fighter, 'nimble') && totals.armorFatPenalty <= 16;
      fighter.apMax = apMax;
      return fighter;
    }

    var base = fighter.baseCombat;
    var mcMelee = (fighter.curse === 'vampire' || fighter.curse === 'werewolf') ? 6 : 0;
    var mcInit = (fighter.curse === 'werewolf' ? 10 : (fighter.curse === 'vampire' ? 8 : 0)) + (hasPerk(fighter, 'wolf_feral_agility') ? 10 : 0);
    var mcRes = (fighter.curse === 'vampire' ? 10 : 0) + (hasPerk(fighter, 'vamp_noble_blood') ? 15 : 0) + (hasPerk(fighter, 'witch_cursed_fetish') ? 12 : 0) + (hasPerk(fighter, 'ck_blood_iron') ? 10 : 0);
    var mcHp = (fighter.curse === 'werewolf' ? 12 : 0) + (hasPerk(fighter, 'ck_blood_iron') ? 18 : 0) + (hasPerk(fighter, 'ulf_beast_heart') ? 18 : 0);
    var mcFat = (hasPerk(fighter, 'witch_cursed_fetish') ? 10 : 0) + (hasPerk(fighter, 'ulf_beast_heart') ? 12 : 0);
    var maxHp = Math.max(35, base.hp + (mut.hp || 0) + lvlBonus * 4 + injHp + campHp + mcHp + (fighter.specialClass === 'leshy' && hasPerk(fighter, 'leshy_ironbark') ? 25 : 0));
    if (hasPerk(fighter, 'colossus')) maxHp = Math.round(maxHp * 1.25);

    var mSkill = Math.max(25, base.melee + (mut.melee || 0) + lvlBonus * 3 + injMelee + attMelee + mcMelee + campMelee);
    var rSkill = Math.max(22, (base.ranged || 40) + lvlBonus * 2 + injRanged + campRanged + (hasPerk(fighter, 'sharpshooter') ? 12 : 0));
    var bFat = Math.max(60, (base.fat || 96) + (mut.fat || 0) + lvlBonus * 3 + injFat + accFat + mcFat + campFat);
    var maxFat = Math.max(38, bFat - totals.fatPenalty);
    fighter.ulfHeavyPenalized = isUlfhednarHeavyArmored(fighter);
    var ulfLightArmor = fighter.specialClass === 'ulfhednar' && !fighter.ulfHeavyPenalized;
    var ulfInit = ulfLightArmor ? (hasPerk(fighter, 'ulf_wolf_skin') ? 27 : 12) : 0;
    var ulfDef = ulfLightArmor ? (hasPerk(fighter, 'ulf_wolf_skin') ? 22 : 10) : 0;
    var mcSpecDef = ulfDef + (hasPerk(fighter, 'leshy_moss_skin') ? 10 : 0) + (hasPerk(fighter, 'dhampir_inquisitor_eye') ? 8 : 0);
    var bInit = Math.max(60, (base.init || 100) + (mut.init || 0) + lvlBonus * 2 + injInit + accInit + mcInit + ulfInit + campInit);
    var eInit = Math.max(40, bInit - Math.round(totals.fatPenalty * 0.4));
    var dBonus = (hasPerk(fighter, 'dodge') ? Math.floor(eInit * 0.15) : 0) + mcSpecDef;

    fighter.maxHp = maxHp;
    fighter.hp = DG.Utils.clamp(fighter.hp != null ? fighter.hp : maxHp, 1, maxHp);
    fighter.meleeSkill = mSkill;
    fighter.rangedSkill = rSkill;
    fighter.meleeDef = Math.max(0, base.def + (mut.def || 0) + lvlBonus * 2 + injDef + accDef + dBonus + campDef);
    fighter.rangedDef = Math.max(0, (base.rdef || base.def) + (mut.def || 0) + lvlBonus * 2 + injDef + accRdef + dBonus + campDef + (hasPerk(fighter, 'anticipation') ? 10 : 0));
    var bRes = Math.max(20, base.resolve + (mut.resolve || 0) + lvlBonus * 3 + injRes + accRes + mcRes + campRes);
    fighter.resolve = fighter.isZombie ? 99 : (hasPerk(fighter, 'fortified_mind') ? Math.round(bRes * 1.25) : bRes);
    fighter.baseMaxFatigue = bFat;
    fighter.maxFatigue = maxFat;
    fighter.armorFatPenalty = totals.armorFatPenalty;
    fighter.fatPenalty = totals.fatPenalty;
    fighter.baseInitiative = bInit;
    fighter.initiative = eInit;
    fighter.isNimbleActive = hasPerk(fighter, 'nimble') && totals.armorFatPenalty <= 16;
    var baseAp = (fighter.race === 'dwarf' || fighter.baseApMax === 8) ? 8 : 9;
    fighter.apMax = fighter.isZombie ? 6 : DG.Utils.clamp(baseAp + injAp, 6, 10);
    return fighter;
  }

  function getEffectiveStats(fighter) {
    if (!fighter) return null;
    computeFighterCombatStats(fighter, null);
    return {
      maxHp: fighter.maxHp,
      meleeSkill: fighter.meleeSkill,
      rangedSkill: fighter.rangedSkill,
      meleeDef: fighter.meleeDef,
      rangedDef: fighter.rangedDef,
      maxFatigue: fighter.maxFatigue,
      initiative: fighter.initiative,
      resolve: fighter.resolve,
      armorFatPenalty: fighter.armorFatPenalty,
      isNimbleActive: fighter.isNimbleActive
    };
  }

  function syncLordFighter(state) {
    if (!state || !state.dynasty) return null;
    if (!Array.isArray(state.roster)) state.roster = [];
    if (!Array.isArray(state.reserve)) state.reserve = [];
    if (!Array.isArray(state.dynastyPool)) state.dynastyPool = [];

    var lord = state.characters[state.dynasty.currentLordId];
    if (!lord) return null;

    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    lord.hasCrown = playerHouse ? !playerHouse.isLandless : false;

    var all = state.roster.concat(state.reserve, state.dynastyPool);
    var f = all.find(function (x) { return x.isLord; });
    if (!f) {
      f = {
        id: DG.Utils.nextId('ftr_lord'),
        isLord: true,
        isRelative: true,
        role: 'Голова Дому',
        rank: 'fighter',
        level: 1,
        xp: 0,
        perkPoints: 2,
        perks: [],
        dailyWage: 0,
        talents: rollTalents(DG.Utils.createRng(lord.id || 101), 'melee', 2),
        injuries: (lord.injuries || []).slice(),
        equipment: {
          weapon: 'arming_sword',
          shield: 'buckler',
          helmet: 'padded_cap',
          armor: 'gambeson',
          accessory: null,
          bag1: null,
          bag2: null,
          bag3: null,
          bag4: null
        }
      };
      state.roster.unshift(f);
    }
    computeFighterCombatStats(f, lord);

    function syncCharPool(poolArr) {
      for (var i = poolArr.length - 1; i >= 0; i--) {
        var rf = poolArr[i];
        if ((rf.isHeir || rf.isRelative) && rf.charId && !rf.isLord) {
          var ch = state.characters[rf.charId];
          if (!ch || !ch.isAlive) {
            poolArr.splice(i, 1);
          } else {
            computeFighterCombatStats(rf, ch);
          }
        }
      }
    }
    syncCharPool(state.reserve);
    syncCharPool(state.roster);
    syncCharPool(state.dynastyPool);

    return f;
  }

  function getFormationRowSize(state) {
    var cap = getMaxActiveSize ? getMaxActiveSize(state) : MAX_ACTIVE_SIZE;
    return Math.max(5, Math.ceil(cap / 2));
  }

  function ensureFormationSlots(state) {
    if (!state || !Array.isArray(state.roster)) return;
    var rowSize = getFormationRowSize(state);
    var used = { front: new Array(rowSize).fill(false), back: new Array(rowSize).fill(false) };
    var unassigned = [];
    var cap = getMaxActiveSize ? getMaxActiveSize(state) : MAX_ACTIVE_SIZE;
    state.roster.slice(0, cap).forEach(function (f) {
      var row = f.formationRow === 'back' ? 'back' : 'front';
      var sl = f.formationSlot;
      if (typeof sl === 'number' && sl >= 0 && sl < rowSize && !used[row][sl]) {
        used[row][sl] = true;
        f.formationRow = row;
        f.formationSlot = sl;
      } else {
        unassigned.push(f);
      }
    });
    var mid = Math.floor(rowSize / 2);
    var slotPrefOrder = [mid];
    for (var offset = 1; offset <= rowSize; offset++) {
      if (mid - offset >= 0) slotPrefOrder.push(mid - offset);
      if (mid + offset < rowSize) slotPrefOrder.push(mid + offset);
    }
    unassigned.forEach(function (f) {
      var wItem = f.equipment && f.equipment.weapon && DG.Data.ITEMS[f.equipment.weapon];
      var pref = (f.formationRow === 'back' || (wItem && (wItem.isRanged || wItem.weaponClass === 'polearm'))) ? 'back' : 'front';
      var order = pref === 'back' ? ['back', 'front'] : ['front', 'back'];
      var placed = false;
      for (var oi = 0; oi < order.length && !placed; oi++) {
        var rName = order[oi];
        for (var si = 0; si < slotPrefOrder.length; si++) {
          var sIdx = slotPrefOrder[si];
          if (!used[rName][sIdx]) {
            used[rName][sIdx] = true;
            f.formationRow = rName;
            f.formationSlot = sIdx;
            placed = true;
            break;
          }
        }
      }
    });
  }

  function setFighterFormationSlot(state, fighterId, targetRow, targetSlot) {
    if (!state || !Array.isArray(state.roster)) return { ok: false, message: 'Немає строю.' };
    if (targetRow !== 'front' && targetRow !== 'back') return { ok: false, message: 'Невірний ряд.' };
    var rowSize = getFormationRowSize(state);
    if (typeof targetSlot !== 'number' || targetSlot < 0 || targetSlot >= rowSize) return { ok: false, message: 'Невірний слот.' };
    ensureFormationSlots(state);
    var ref = findFighterInWarband(state, fighterId);
    if (!ref) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if ((f.isHeir || f.isRelative) && (f.age || 0) < 16) {
      return { ok: false, message: 'Юний родич (' + f.age + ' р.) ще не може увійти до строю.' };
    }
    var occupant = state.roster.slice(0, getMaxActiveSize(state)).find(function (o) {
      return o.formationRow === targetRow && o.formationSlot === targetSlot;
    });
    if (occupant && occupant.id === f.id) return { ok: true, message: '' };

    if (ref.pool === 'active') {
      if (occupant) {
        occupant.formationRow = f.formationRow;
        occupant.formationSlot = f.formationSlot;
      }
      f.formationRow = targetRow;
      f.formationSlot = targetSlot;
      return { ok: true, message: f.name + ' зайняв ' + (targetRow === 'front' ? 'передній' : 'задній') + ' ряд.' };
    }

    var srcArr = getPoolArray(state, ref.pool);
    var isLivingF = !f.isZombie && !f.isUndead;
    if (occupant) {
      if (occupant.isLord) return { ok: false, message: 'Голова Дому не може залишити бойовий стрій.' };
      if (ref.pool === 'dynasty' && !isDynastyMember(occupant)) {
        return { ok: false, message: 'У «Династію» можна переводити лише родичів Дому!' };
      }
      var isLivingOcc = !occupant.isZombie && !occupant.isUndead;
      if (isLivingF && !isLivingOcc) {
        var livActCapO = getMaxLivingActiveSize(state);
        var livActCntO = state.roster.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
        if (livActCntO >= livActCapO) {
          return { ok: false, message: 'Бойовий стрій заповнений для живих бійців (макс. ' + livActCapO + '; додаткові слоти — лише для нежиті).' };
        }
      }
      var occIdx = state.roster.indexOf(occupant);
      srcArr[ref.index] = occupant;
      state.roster[occIdx] = f;
      f.formationRow = targetRow;
      f.formationSlot = targetSlot;
      return { ok: true, message: f.name + ' та ' + occupant.name + ' помінялися місцями.' };
    }

    var maxAct = getMaxActiveSize(state);
    if (state.roster.length >= maxAct) {
      return { ok: false, message: 'Бойовий стрій заповнений (макс. ' + maxAct + ').' };
    }
    if (isLivingF) {
      var livActCap = getMaxLivingActiveSize(state);
      var livActCnt = state.roster.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
      if (livActCnt >= livActCap) {
        return { ok: false, message: 'Бойовий стрій заповнений для живих бійців (макс. ' + livActCap + '; додаткові слоти — лише для нежиті).' };
      }
    }
    srcArr.splice(ref.index, 1);
    f.formationRow = targetRow;
    f.formationSlot = targetSlot;
    state.roster.push(f);
    return { ok: true, message: f.name + ' став у ' + (targetRow === 'front' ? 'передній' : 'задній') + ' ряд!' };
  }

  function ensureWarbandSchema(state) {
    if (!state) return;
    if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
    var relicMult = (DG.Stronghold && DG.Stronghold.getRelicMultiplier) ? DG.Stronghold.getRelicMultiplier(state) : 1;
    if (!Array.isArray(state.roster)) state.roster = [];
    if (!Array.isArray(state.reserve)) state.reserve = [];
    if (!Array.isArray(state.dynastyPool)) state.dynastyPool = [];
    if (!Array.isArray(state.armory)) state.armory = [];
    if (!Array.isArray(state.captives)) state.captives = [];
    state.roster.forEach(function (f) { f._relicMult = relicMult; computeFighterCombatStats(f, null); });
    state.reserve.forEach(function (f) { f._relicMult = relicMult; computeFighterCombatStats(f, null); });
    state.dynastyPool.forEach(function (f) { f._relicMult = relicMult; computeFighterCombatStats(f, null); });
    syncLordFighter(state);
    ensureFormationSlots(state);
  }

  function createMercenaryFromArch(arch, rng) {
    var r = rng || Math.random;
    function rollStat(v, dMin, dMax) {
      if (Array.isArray(v)) return DG.Utils.randInt(v[0], v[1], r);
      if (typeof v === 'number') return v;
      return DG.Utils.randInt(dMin, dMax, r);
    }
    var gender = 'male';
    var name = DG.Utils.pick(DG.Data.MALE_NAMES, r);
    var hp = rollStat(arch.hp, 60, 72);
    var melee = rollStat(arch.melee, 50, 62);
    var ranged = rollStat(arch.ranged, 34, 46);
    var def = rollStat(arch.def, 6, 12);
    var rdef = typeof arch.rdef === 'number' ? arch.rdef : Math.max(2, def + DG.Utils.randInt(-2, 2, r));
    var res = rollStat(arch.res !== undefined ? arch.res : arch.resolve, 48, 60);
    var fat = rollStat(arch.fat, 90, 108);
    var init = rollStat(arch.init, 92, 110);
    var cost = rollStat(arch.cost, 90, 160);
    var age = DG.Utils.randInt(19, 36, r);
    var rank = arch.rank || 'novice';
    var preferTalent = ranged > melee ? 'ranged' : (rank === 'veteran' ? 'melee' : null);

    var bg = null;
    if (arch.bgId && DG.Data && Array.isArray(DG.Data.MERC_BACKGROUNDS)) {
      bg = DG.Data.MERC_BACKGROUNDS.find(function (b) { return b.id === arch.bgId; }) || null;
    } else if (!arch.isSlave && DG.Data && Array.isArray(DG.Data.MERC_BACKGROUNDS) && DG.Data.MERC_BACKGROUNDS.length) {
      var normalBgs = DG.Data.MERC_BACKGROUNDS.filter(function (b) { return !b.isDark; });
      bg = DG.Utils.pick(normalBgs.length ? normalBgs : DG.Data.MERC_BACKGROUNDS, r);
    }
    if (bg && bg.bonuses) {
      hp += bg.bonuses.hp || 0;
      melee += bg.bonuses.melee || 0;
      ranged += bg.bonuses.ranged || 0;
      def += bg.bonuses.def || 0;
      res += bg.bonuses.resolve || 0;
      fat += bg.bonuses.fat || 0;
      init += bg.bonuses.init || 0;
    }

    var wItem = arch.weapon && DG.Data.ITEMS ? DG.Data.ITEMS[arch.weapon] : null;
    var f = {
      id: DG.Utils.nextId('ftr'),
      isLord: false,
      isHeir: false,
      isSlave: Boolean(arch.isSlave),
      isZombie: Boolean(arch.isZombie),
      isNecromancer: Boolean(arch.isNecromancer),
      isWitch: Boolean(arch.isWitch),
      isVampire: Boolean(arch.isVampire),
      isWerewolf: Boolean(arch.isWerewolf),
      curse: arch.curse || null,
      specialClass: arch.specialClass || null,
      uniqueHeroKey: getUniqueHeroKey(arch),
      isUniqueHero: Boolean(getUniqueHeroKey(arch)),
      race: arch.race || 'human',
      foodUpkeepMult: arch.foodUpkeepMult || 1,
      baseApMax: arch.apMax || 9,
      armorLocked: Boolean(arch.armorLocked || arch.specialClass === 'cursed_knight'),
      name: name,
      gender: gender,
      age: age,
      role: arch.role,
      rank: rank,
      background: bg,
      weaponAffinity: arch.weaponAffinity || ((wItem && wItem.weaponClass) ? wItem.weaponClass : pickWeaponAffinity(null, r)),
      formationRow: (wItem && (wItem.isRanged || wItem.weaponClass === 'polearm')) ? 'back' : 'front',
      dna: DG.Portrait.generateDNA(r, gender),
      traits: [],
      injuries: [],
      level: rank === 'veteran' ? 4 : (rank === 'fighter' ? 2 : 1),
      xp: 0,
      perkPoints: rank === 'veteran' ? 2 : (rank === 'fighter' ? 1 : 0),
      perks: Array.isArray(arch.perks) ? arch.perks.slice() : [],
      talents: rollTalents(r, preferTalent),
      hireCost: cost,
      dailyWage: (arch.isSlave || arch.isZombie || arch.isUndead || arch.isThrall) ? 0 : arch.wage,
      baseCombat: { hp: hp, melee: melee, ranged: ranged, def: def, rdef: rdef, resolve: res, fat: fat, init: init },
      hp: hp,
      maxHp: hp,
      equipment: {
        weapon: arch.weapon || 'rusty_sword',
        shield: arch.shield || null,
        helmet: arch.helmet || null,
        armor: arch.armor || null,
        accessory: arch.accessory || null,
        bag1: arch.bag1 || null,
        bag2: null,
        bag3: null,
        bag4: null
      }
    };
    return computeFighterCombatStats(f, null);
  }

  function createInitialWarband(state, rng) {
    var r = rng || Math.random;
    state.roster = [];
    state.reserve = [];
    state.dynastyPool = [];
    state.armory = [
      'padded_cap', 'gambeson', 'buckler', 'battle_standard', 'war_axe',
      'light_crossbow', 'handgonne', 'lucky_charm',
      'throwing_net', 'bandage', 'bandage', 'fire_pot', 'smoke_bomb'
    ];
    syncLordFighter(state);
    var lf = state.roster.find(function (x) { return x.isLord; });
    if (lf && lf.equipment && !lf.equipment.bag1) {
      var bIdx = state.armory.indexOf('bandage');
      if (bIdx !== -1) {
        state.armory.splice(bIdx, 1);
        lf.equipment.bag1 = 'bandage';
      }
    }

    var vPool = DG.Data.RECRUIT_ARCHETYPES.village;
    var cPool = DG.Data.RECRUIT_ARCHETYPES.castle;
    var originId = state.originId || 'noble';
    var explicit = Boolean(state._explicitOrigin);

    if (!explicit) {
      var shieldBearer = createMercenaryFromArch(cPool[7] || cPool[0], r);
      shieldBearer.role = 'Гвардієць-щитоносець';
      shieldBearer.dailyWage = 4;
      shieldBearer.formationRow = 'front';
      shieldBearer.formationSlot = 1;
      shieldBearer.equipment.weapon = 'rusty_sword';
      shieldBearer.equipment.shield = 'buckler';
      shieldBearer.equipment.helmet = 'padded_cap';
      shieldBearer.equipment.armor = 'gambeson';
      computeFighterCombatStats(shieldBearer, null);

      var spearman = createMercenaryFromArch(vPool[0], r);
      spearman.formationRow = 'front';
      spearman.formationSlot = 3;
      var archer = createMercenaryFromArch(vPool[2], r);
      archer.formationRow = 'back';
      archer.formationSlot = 2;

      var scoutReserve = createMercenaryFromArch(vPool[5] || vPool[3], r);
      scoutReserve.role = 'Розвідник у резерві';
      scoutReserve.hp = Math.max(24, Math.round(scoutReserve.maxHp * 0.65));

      state.roster.push(shieldBearer, spearman, archer);
      state.reserve.push(scoutReserve);
    } else if (originId === 'noble') {
      if (lf) {
        lf.equipment.armor = 'leather_lamellar';
        lf.equipment.helmet = 'iron_nasal_helm';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var g1 = createMercenaryFromArch(cPool[7] || cPool[0], r);
      g1.role = 'Вірний стражник';
      g1.dailyWage = 4;
      g1.formationRow = 'front';
      g1.formationSlot = 1;
      g1.equipment.weapon = 'arming_sword';
      g1.equipment.shield = 'kite_shield';
      g1.equipment.helmet = 'kettle_helm';
      g1.equipment.armor = 'chainmail';
      computeFighterCombatStats(g1, null);

      var g2 = createMercenaryFromArch(cPool[0] || vPool[0], r);
      g2.role = 'Стражник списоносець';
      g2.dailyWage = 4;
      g2.formationRow = 'front';
      g2.formationSlot = 3;
      g2.equipment.weapon = 'militia_spear';
      g2.equipment.shield = 'buckler';
      g2.equipment.helmet = 'padded_cap';
      g2.equipment.armor = 'padded_surcoat';
      computeFighterCombatStats(g2, null);
      state.roster.push(g1, g2);
    } else if (originId === 'deserters') {
      if (lf) {
        lf.role = 'Ветеран-мечник (Дезертир)';
        lf.level = 3;
        lf.perkPoints = 2;
        lf.equipment.weapon = 'arming_sword';
        lf.equipment.shield = 'kite_shield';
        lf.equipment.armor = 'chainmail';
        lf.equipment.helmet = 'kettle_helm';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var dSpear = createMercenaryFromArch(cPool[0] || vPool[0], r);
      dSpear.role = 'Ветеран-списоносець';
      dSpear.rank = 'veteran';
      dSpear.level = 3;
      dSpear.perkPoints = 2;
      dSpear.dailyWage = 9;
      dSpear.formationRow = 'front';
      dSpear.formationSlot = 3;
      dSpear.equipment.weapon = 'pike_lance';
      dSpear.equipment.armor = 'chainmail';
      dSpear.equipment.helmet = 'kettle_helm';
      computeFighterCombatStats(dSpear, null);

      var dCross = createMercenaryFromArch(cPool[4] || cPool[2] || vPool[2], r);
      dCross.role = 'Ветеран-арбалетник';
      dCross.rank = 'veteran';
      dCross.level = 3;
      dCross.perkPoints = 2;
      dCross.dailyWage = 9;
      dCross.formationRow = 'back';
      dCross.formationSlot = 2;
      dCross.equipment.weapon = 'heavy_crossbow';
      dCross.equipment.armor = 'leather_lamellar';
      dCross.equipment.helmet = 'padded_cap';
      computeFighterCombatStats(dCross, null);

      state.roster.push(dSpear, dCross);
      // Всі троє взаємні Побратими (Shieldbrothers)
      var trio = state.roster.slice(0, 3);
      for (var ti = 0; ti < trio.length; ti++) {
        trio[ti].bondIds = trio.filter(function (_, oj) { return oj !== ti; }).map(function (o) { return o.id; });
      }
    } else if (originId === 'necromancer') {
      if (lf) {
        lf.specialClass = 'necromancer';
        lf.isNecromancer = true;
        lf.role = 'Син Культиста (Некромант)';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'back';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'wood_axe';
        lf.equipment.armor = 'leather_lamellar';
        lf.equipment.helmet = 'padded_cap';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var zArch = createRisenZombieFighter({
        name: 'Зомбі-Лучник', hp: 64, melee: 40, ranged: 62,
        equipment: { weapon: 'short_bow', armor: 'leather_lamellar', helmet: 'padded_cap', shield: null }
      }, r);
      zArch.role = 'Неживий стрілець';
      zArch.formationRow = 'back';
      zArch.formationSlot = 1;

      var zSw1 = createRisenZombieFighter({
        name: 'Повсталий Мечник', hp: 82, melee: 56, ranged: 30,
        equipment: { weapon: 'rusty_sword', armor: 'gambeson', helmet: 'padded_cap', shield: 'buckler' }
      }, r);
      zSw1.role = 'Зомбі-мечник';
      zSw1.formationRow = 'front';
      zSw1.formationSlot = 1;

      var zSw2 = createRisenZombieFighter({
        name: 'Кістяний Гвардієць', hp: 82, melee: 56, ranged: 30,
        equipment: { weapon: 'wood_axe', armor: 'gambeson', helmet: 'padded_cap', shield: null }
      }, r);
      zSw2.role = 'Зомбі-сокирник';
      zSw2.formationRow = 'front';
      zSw2.formationSlot = 3;

      var zKnight = createRisenZombieFighter({
        name: 'Полеглий Лицар-Мрець', hp: 124, melee: 70, ranged: 30,
        equipment: { weapon: 'greatsword', armor: 'half_plate', helmet: 'great_helm', shield: null }
      }, r);
      zKnight.role = 'Полеглий Лицар (Зомбі)';
      zKnight.formationRow = 'front';
      zKnight.formationSlot = 2;

      state.roster.push(zKnight, zSw1, zSw2, zArch);
    } else if (originId === 'vampire') {
      if (lf) {
        lf.specialClass = 'vampire';
        lf.isVampire = true;
        lf.curse = 'vampire';
        lf.role = 'Новообернений Вампір';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.equipment.weapon = 'arming_sword';
        lf.equipment.armor = 'chainmail';
        lf.equipment.helmet = null;
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var vampChild = createMercenaryFromArch(cPool[7] || cPool[0], r);
      vampChild.specialClass = 'vampire';
      vampChild.isVampire = true;
      vampChild.curse = 'vampire';
      vampChild.role = 'Вампір-Послушник';
      vampChild.dailyWage = 0;
      vampChild.formationRow = 'front';
      vampChild.formationSlot = 1;
      vampChild.equipment.weapon = 'arming_sword';
      vampChild.equipment.armor = 'leather_lamellar';
      computeFighterCombatStats(vampChild, null);

      var thrall1 = createMercenaryFromArch(vPool[0], r);
      thrall1.isThrall = true;
      thrall1.role = 'Кривавий Прислужник';
      thrall1.dailyWage = 0;
      thrall1.formationRow = 'front';
      thrall1.formationSlot = 3;
      thrall1.equipment.weapon = 'militia_spear';
      thrall1.equipment.shield = 'buckler';
      thrall1.equipment.armor = 'gambeson';
      computeFighterCombatStats(thrall1, null);

      var thrall2 = createMercenaryFromArch(vPool[2], r);
      thrall2.isThrall = true;
      thrall2.role = 'Кривавий Стрілець';
      thrall2.dailyWage = 0;
      thrall2.formationRow = 'back';
      thrall2.formationSlot = 2;
      thrall2.equipment.weapon = 'short_bow';
      thrall2.equipment.armor = 'gambeson';
      computeFighterCombatStats(thrall2, null);

      state.roster.push(vampChild, thrall1, thrall2);
    } else if (originId === 'werewolf') {
      if (lf) {
        lf.specialClass = 'werewolf';
        lf.isWerewolf = true;
        lf.curse = 'werewolf';
        lf.role = 'Ватажок Зграї Вовкулак';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.equipment.weapon = 'war_axe';
        lf.equipment.armor = 'leather_lamellar';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var wolfMate = createMercenaryFromArch(cPool[0] || vPool[0], r);
      wolfMate.specialClass = 'werewolf';
      wolfMate.isWerewolf = true;
      wolfMate.curse = 'werewolf';
      wolfMate.role = 'Вовкулака-Побратим';
      wolfMate.dailyWage = 3;
      wolfMate.formationRow = 'front';
      wolfMate.formationSlot = 1;
      wolfMate.equipment.weapon = 'wood_axe';
      wolfMate.equipment.armor = 'leather_lamellar';
      computeFighterCombatStats(wolfMate, null);
      if (lf) {
        lf.bondIds = [wolfMate.id];
        wolfMate.bondIds = [lf.id];
      }

      var hunt1 = createMercenaryFromArch(vPool[2], r);
      hunt1.role = 'Лісовий Ловець';
      hunt1.formationRow = 'back';
      hunt1.formationSlot = 2;
      hunt1.equipment.weapon = 'short_bow';
      hunt1.equipment.armor = 'leather_lamellar';
      computeFighterCombatStats(hunt1, null);

      var hunt2 = createMercenaryFromArch(vPool[1] || vPool[0], r);
      hunt2.role = 'Слідопит Зграї';
      hunt2.formationRow = 'front';
      hunt2.formationSlot = 3;
      hunt2.equipment.weapon = 'militia_spear';
      hunt2.equipment.armor = 'gambeson';
      computeFighterCombatStats(hunt2, null);

      state.roster.push(wolfMate, hunt1, hunt2);
    } else if (originId === 'witch') {
      if (lf) {
        lf.specialClass = 'witch';
        lf.isWitch = true;
        lf.role = 'Болотна Відьма (Ковен)';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'back';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'wood_axe';
        lf.equipment.armor = 'gambeson';
        lf.equipment.bag1 = 'witch_elixir';
        lf.equipment.bag2 = 'cursed_poison_vial';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var ac1 = createMercenaryFromArch(vPool[0], r);
      ac1.role = 'Болотний послушник';
      ac1.formationRow = 'front';
      ac1.formationSlot = 1;
      ac1.equipment.weapon = 'militia_spear';
      ac1.equipment.armor = 'gambeson';
      ac1.equipment.bag1 = 'throwing_net';
      computeFighterCombatStats(ac1, null);

      var ac2 = createMercenaryFromArch(vPool[1] || vPool[0], r);
      ac2.role = 'Вигнанець Трясовини';
      ac2.formationRow = 'front';
      ac2.formationSlot = 3;
      ac2.equipment.weapon = 'militia_spear';
      ac2.equipment.armor = 'gambeson';
      ac2.equipment.bag1 = 'throwing_net';
      computeFighterCombatStats(ac2, null);

      var ghoul = createRisenZombieFighter({
        name: 'Приручений Упир', hp: 72, melee: 56, ranged: 30,
        equipment: { weapon: 'rusty_sword', armor: null, helmet: null, shield: null }
      }, r);
      ghoul.role = 'Болотний Упир';
      ghoul.formationRow = 'front';
      ghoul.formationSlot = 2;
      state.roster.push(ac1, ac2, ghoul);
    } else if (originId === 'dhampir') {
      if (lf) {
        lf.specialClass = 'dhampir';
        lf.role = 'Дампір-Мисливець (Орден)';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'front';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'silver_sword';
        lf.equipment.armor = 'leather_lamellar';
        lf.equipment.bag1 = 'heavy_crossbow';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var inq1 = createMercenaryFromArch(cPool[4] || cPool[2] || vPool[2], r);
      inq1.role = 'Арбалетник-інквізитор';
      inq1.formationRow = 'back';
      inq1.formationSlot = 1;
      inq1.equipment.weapon = 'silver_crossbow';
      inq1.equipment.armor = 'gambeson';
      inq1.equipment.bag1 = 'throwing_net';
      computeFighterCombatStats(inq1, null);

      var inq2 = createMercenaryFromArch(cPool[4] || cPool[2] || vPool[2], r);
      inq2.role = 'Мисливець зі сріблом';
      inq2.formationRow = 'back';
      inq2.formationSlot = 3;
      inq2.equipment.weapon = 'silver_crossbow';
      inq2.equipment.armor = 'gambeson';
      inq2.equipment.bag1 = 'throwing_net';
      computeFighterCombatStats(inq2, null);
      state.roster.push(inq1, inq2);
    } else if (originId === 'cursed_knight') {
      if (lf) {
        lf.specialClass = 'cursed_knight';
        lf.armorLocked = true;
        lf.role = 'Клятвопорушник у Проклятих Латах';
        lf.level = 3;
        lf.perkPoints = 2;
        lf.formationRow = 'front';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'greatsword';
        lf.equipment.armor = 'half_plate';
        lf.equipment.helmet = 'great_helm';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var dL1 = createMercenaryFromArch(cPool[0] || vPool[0], r);
      dL1.role = 'Знедолений латник';
      dL1.formationRow = 'front';
      dL1.formationSlot = 1;
      dL1.equipment.weapon = 'arming_sword';
      dL1.equipment.shield = 'kite_shield';
      dL1.equipment.armor = 'chainmail';
      computeFighterCombatStats(dL1, null);

      var dL2 = createMercenaryFromArch(cPool[7] || vPool[0], r);
      dL2.role = 'Похмурий гвардієць';
      dL2.formationRow = 'front';
      dL2.formationSlot = 3;
      dL2.equipment.weapon = 'arming_sword';
      dL2.equipment.shield = 'kite_shield';
      dL2.equipment.armor = 'chainmail';
      computeFighterCombatStats(dL2, null);
      state.roster.push(dL1, dL2);
    } else if (originId === 'leshy') {
      if (lf) {
        lf.specialClass = 'leshy';
        lf.role = 'Дух Древньої Пущі (Лісовик)';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'front';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'war_spear';
        lf.equipment.armor = null;
        lf.equipment.helmet = null;
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var lArc1 = createMercenaryFromArch(vPool[2], r);
      lArc1.role = 'Дикий лісовий лучник';
      lArc1.formationRow = 'back';
      lArc1.formationSlot = 1;
      lArc1.equipment.weapon = 'short_bow';
      lArc1.equipment.armor = 'leather_lamellar';
      computeFighterCombatStats(lArc1, null);

      var lArc2 = createMercenaryFromArch(vPool[2], r);
      lArc2.role = 'Лісовий звіролов';
      lArc2.formationRow = 'back';
      lArc2.formationSlot = 3;
      lArc2.equipment.weapon = 'short_bow';
      lArc2.equipment.armor = 'leather_lamellar';
      computeFighterCombatStats(lArc2, null);

      var direWolf = createMercenaryFromArch(vPool[1] || vPool[0], r);
      direWolf.name = 'Сірий Лютововк';
      direWolf.role = 'Звір Пущі';
      direWolf.isBeast = true;
      direWolf.beastKind = 'wolf';
      direWolf.dailyWage = 0;
      direWolf.formationRow = 'front';
      direWolf.formationSlot = 4;
      direWolf.baseCombat = { hp: 78, melee: 66, ranged: 20, def: 14, rdef: 12, resolve: 75, fat: 120, init: 130 };
      direWolf.hp = 78;
      direWolf.maxHp = 78;
      direWolf.equipment = { weapon: 'dire_wolf_fangs', shield: null, helmet: null, armor: null, accessory: null, bag1: null, bag2: null, bag3: null, bag4: null };
      computeFighterCombatStats(direWolf, null);
      state.roster.push(lArc1, lArc2, direWolf);
    } else if (originId === 'plague_doctor') {
      if (lf) {
        lf.specialClass = 'plague_doctor';
        lf.role = 'Чумний Лікар-Алхімік';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'back';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'assassin_dagger';
        lf.equipment.armor = 'gambeson';
        lf.equipment.bag1 = 'plague_vial';
        lf.equipment.bag2 = 'fire_pot';
        lf.equipment.bag3 = 'bandage';
        lf.equipment.bag4 = 'smoke_bomb';
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var b1 = createMercenaryFromArch(vPool[1] || vPool[0], r);
      b1.role = 'Піддослідний громила';
      b1.formationRow = 'front';
      b1.formationSlot = 1;
      b1.baseCombat.hp += 32;
      b1.baseCombat.init = Math.max(60, b1.baseCombat.init - 18);
      b1.hp = b1.baseCombat.hp;
      b1.equipment.weapon = 'war_hammer';
      b1.equipment.armor = 'gambeson';
      computeFighterCombatStats(b1, null);

      var b2 = createMercenaryFromArch(vPool[1] || vPool[0], r);
      b2.role = 'Мутований громила';
      b2.formationRow = 'front';
      b2.formationSlot = 3;
      b2.baseCombat.hp += 32;
      b2.baseCombat.init = Math.max(60, b2.baseCombat.init - 18);
      b2.hp = b2.baseCombat.hp;
      b2.equipment.weapon = 'wood_axe';
      b2.equipment.armor = 'gambeson';
      computeFighterCombatStats(b2, null);

      var apoth = createMercenaryFromArch(vPool[3] || vPool[0], r);
      apoth.role = 'Асистент-апотекарій';
      apoth.formationRow = 'back';
      apoth.formationSlot = 1;
      apoth.equipment.weapon = 'rusty_sword';
      apoth.equipment.armor = 'gambeson';
      apoth.equipment.bag1 = 'fire_pot';
      apoth.equipment.bag2 = 'bandage';
      apoth.equipment.bag3 = 'smoke_bomb';
      computeFighterCombatStats(apoth, null);
      state.roster.push(b1, b2, apoth);
    } else if (originId === 'ulfhednar') {
      if (lf) {
        lf.specialClass = 'ulfhednar';
        lf.role = 'Воїн-Вовк (Ульфхеднар)';
        lf.level = 2;
        lf.perkPoints = 1;
        lf.formationRow = 'front';
        lf.formationSlot = 2;
        lf.equipment.weapon = 'greataxe';
        lf.equipment.armor = null;
        lf.equipment.helmet = null;
        computeFighterCombatStats(lf, state.characters[state.dynasty.currentLordId]);
      }
      var nr1 = createMercenaryFromArch(vPool[1] || vPool[0], r);
      nr1.role = 'Північний нальотчик';
      nr1.formationRow = 'front';
      nr1.formationSlot = 1;
      nr1.equipment.weapon = 'war_axe';
      nr1.equipment.shield = 'buckler';
      nr1.equipment.armor = 'gambeson';
      computeFighterCombatStats(nr1, null);

      var nr2 = createMercenaryFromArch(vPool[0], r);
      nr2.role = 'Воїн північного клану';
      nr2.formationRow = 'front';
      nr2.formationSlot = 3;
      nr2.equipment.weapon = 'war_axe';
      nr2.equipment.shield = 'buckler';
      nr2.equipment.armor = 'gambeson';
      computeFighterCombatStats(nr2, null);
      state.roster.push(nr1, nr2);
    }

    ensureFormationSlots(state);

    // Створюємо стартового родича з передісторією лише для походжень, де це логічно сюжетно
    var RELATIVE_START_ORIGINS = {
      noble: true,
      necromancer: true,
      vampire: true,
      ulfhednar: true,
      werewolf: true,
      witch: true
    };
    var lordId = state.dynasty && state.dynasty.currentLordId;
    var lord = lordId && state.characters[lordId];
    var lordName = lord ? lord.name : 'лідера';
    var existingRel = getEligibleRelativesForDynasty(state);
    if (RELATIVE_START_ORIGINS[originId] && !existingRel.length && lord && DG.Dynasty && typeof DG.Dynasty.createCharacter === 'function') {
      var relMetaByOrigin = {
        noble: {
          gender: 'male', age: 17,
          role: 'Молодший брат лорда',
          relationLabel: 'Молодший брат лорда ' + lordName,
          bg: { id: 'dynasty_noble_kin', name: 'Шляхетний вигнанець', desc: 'Рідний брат голови Дому, що втратив землі разом із родиною.' },
          bio: 'Молодший брат ' + lordName + '. Після втрати родинного маєтку присягнув носити зброю поруч із братом, доки ім\'я Дому знову не залунає при королівському дворі.'
        },
        necromancer: {
          gender: 'male', age: 18,
          role: 'Брат по таємному культу',
          relationLabel: 'Брат по культу та крові (' + lordName + ')',
          specialClass: 'necromancer', isNecromancer: true,
          bg: { id: 'dynasty_cult_kin', name: 'Учень забороненого культу', desc: 'Зведений брат і співучасник некромантських ритуалів.' },
          bio: 'Молодший брат ' + lordName + ', який разом із ним пережив розгром родинного святилища Інквізицією та зберіг заборонені манускрипти.'
        },
        vampire: {
          gender: 'male', age: 19,
          role: 'Кровний брат клану',
          relationLabel: 'Обернений брат по крові (' + lordName + ')',
          specialClass: 'vampire', isVampire: true, curse: 'vampire',
          bg: { id: 'dynasty_vamp_kin', name: 'Новообернений родич', desc: 'Розділив темне прокляття ночі в ту ж саму годину, що й голова клану.' },
          bio: 'Кровний брат ' + lordName + ', який прийняв темний дар тієї ж фатальної ночі. Вірний ватажку клану, доки в їхніх жилах тече одна стародавня кров.'
        },
        ulfhednar: {
          gender: 'male', age: 18,
          role: 'Побратим Північного клану',
          relationLabel: 'Кровний брат Північного клану',
          specialClass: 'ulfhednar',
          bg: { id: 'dynasty_clan_kin', name: 'Син північного клану', desc: 'Воїн із засніженого фйорду, пов\'язаний із лідером клятвою крові.' },
          bio: 'Кровний брат ' + lordName + ' із північного клану. Покинув рідний довгий дім разом із братом, щоб знайти славу в південних війнах.'
        },
        werewolf: {
          gender: 'male', age: 18,
          role: 'Кревний вовкулака зграї',
          relationLabel: 'Кровний брат по Зграї',
          specialClass: 'werewolf', isWerewolf: true, curse: 'werewolf',
          bg: { id: 'dynasty_pack_kin', name: 'Мисливець зі зграї', desc: 'Носій вовчої крові, який тримається поруч із ватажком Зграї.' },
          bio: 'Рідний брат ' + lordName + ', якого вкусили під час того ж полювання під повним місяцем. Тепер вони ділять один лісовий слід і один закон Зграї.'
        },
        witch: {
          gender: 'female', age: 18,
          role: 'Сестра Ковену',
          relationLabel: 'Сестра по крові й Ковену',
          specialClass: 'witch', isWitch: true,
          bg: { id: 'dynasty_coven_kin', name: 'Послушниця Трясовини', desc: 'Сестра очільниці Ковену, знавчиня трав, отрут і заклять.' },
          bio: 'Молодша сестра ' + lordName + ', вигодувана болотяними травами й давніми шепотами Ковену. З дитинства прикриває спину сестри в пущі.'
        }
      };
      var rm = relMetaByOrigin[originId] || relMetaByOrigin.noble;
      var relNamePool = rm.gender === 'female' ? DG.Data.FEMALE_NAMES : DG.Data.MALE_NAMES;
      var relChar = DG.Dynasty.createCharacter({
        name: DG.Utils.pick(relNamePool, r),
        gender: rm.gender,
        age: rm.age,
        currentYear: state.date ? state.date.year : 1142,
        houseId: lord.houseId || 'house_player',
        parentIds: lord.parentIds ? lord.parentIds.slice() : []
      }, r);
      relChar.relationLabel = rm.relationLabel;
      relChar.originId = originId;
      relChar.customBackground = rm.bg;
      relChar.customBio = rm.bio;
      relChar.customRole = rm.role;
      if (rm.specialClass) relChar.specialClass = rm.specialClass;
      if (rm.curse) relChar.curse = rm.curse;
      state.characters[relChar.id] = relChar;
      if (Array.isArray(state.dynasty.memberIds)) {
        state.dynasty.memberIds.push(relChar.id);
      }
      if (!state.dynasty.designatedHeirId) {
        state.dynasty.designatedHeirId = relChar.id;
      }
      enlistRelativeToDynasty(state, relChar.id);
    } else if (RELATIVE_START_ORIGINS[originId] && existingRel.length) {
      enlistRelativeToDynasty(state, existingRel[0].id);
    }

    (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).forEach(function (f) {
      var uKey = getUniqueHeroKey(f);
      if (uKey) markUniqueHeroSpawned(state, uKey);
    });

    return state.roster;
  }

  function generateRecruitsForLocation(tier, seed, count, opts) {
    var rawPool = DG.Data.RECRUIT_ARCHETYPES[tier] || DG.Data.RECRUIT_ARCHETYPES.village;
    var stateRef = opts && opts.state ? opts.state : null;
    var isHumanSettlement = (tier === 'village' || tier === 'castle' || tier === 'capital');
    var pool = rawPool.filter(function (a) {
      if (!a) return false;
      if (isHumanSettlement && a.isDarkRecruit) return false;
      var uk = getUniqueHeroKey(a);
      if (uk && stateRef && isUniqueHeroSpawned(stateRef, uk)) return false;
      return true;
    });
    if (!pool.length) pool = rawPool.slice();
    if (opts && opts.region === 'north' && isHumanSettlement) {
      var northFav = pool.filter(function (a) {
        return a && (a.specialClass === 'ulfhednar' || /сокир|берсерк/i.test(a.role || ''));
      });
      if (northFav.length) pool = pool.concat(northFav);
    }
    var rng = DG.Utils.createRng(seed);
    var list = [];
    var n = count || 3;
    var usedUnique = {};
    var startOffset = Math.floor(rng() * pool.length);
    for (var i = 0; i < n; i++) {
      var chosen = null;
      for (var step = 0; step < pool.length; step++) {
        var cand = pool[(startOffset + i + step) % pool.length];
        var cuk = getUniqueHeroKey(cand);
        if (cuk && (usedUnique[cuk] || (stateRef && isUniqueHeroSpawned(stateRef, cuk)))) continue;
        chosen = cand;
        if (cuk) usedUnique[cuk] = true;
        break;
      }
      if (!chosen) {
        var nonUniq = pool.find(function (a) { return !getUniqueHeroKey(a); });
        chosen = nonUniq || pool[(startOffset + i) % pool.length];
      }
      list.push(createMercenaryFromArch(chosen, rng));
    }

    // У звичайних людських поселеннях — лише рідкісний (~8%) шанс на 1 прихованого темного вигнанця
    if (isHumanSettlement && list.length > 0 && rng() < HIDDEN_DARK_EXILE_CHANCE) {
      var darkPool = ((DG.Data && DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.cursed) || []).filter(function (a) {
        if (!a) return false;
        var uk = getUniqueHeroKey(a);
        return !(uk && (usedUnique[uk] || (stateRef && isUniqueHeroSpawned(stateRef, uk))));
      });
      if (darkPool.length) {
        var darkArch = DG.Utils.pick(darkPool, rng);
        var exile = createMercenaryFromArch(darkArch, rng);
        var exileBios = (DG.Data && Array.isArray(DG.Data.HIDDEN_DARK_EXILE_BIOS) && DG.Data.HIDDEN_DARK_EXILE_BIOS.length)
          ? DG.Data.HIDDEN_DARK_EXILE_BIOS
          : ['Місцеві обходять його стороною і шепочуться, що він продав душу в Чорному Лісі.'];
        exile.isHiddenDarkExile = true;
        exile.bio = DG.Utils.pick(exileBios, rng);
        list[list.length - 1] = exile;
      }
    }
    return list;
  }

  function generateSlavesForLocation(seed, count) {
    var pool = (DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.slave) || [];
    if (!pool.length) return [];
    var rng = DG.Utils.createRng(seed + 71);
    var list = [];
    var n = count || 2;
    for (var i = 0; i < n; i++) {
      list.push(createMercenaryFromArch(pool[i % pool.length], rng));
    }
    return list;
  }

  function removeRecruitFromLocation(locObj, poolKey, recruitId) {
    if (!locObj || !recruitId) return false;
    var removed = false;
    if (locObj._recruitCache && typeof locObj._recruitCache === 'object') {
      var keys = poolKey ? [poolKey] : Object.keys(locObj._recruitCache);
      keys.forEach(function (k) {
        var bucket = locObj._recruitCache[k];
        if (bucket && Array.isArray(bucket.list)) {
          var before = bucket.list.length;
          bucket.list = bucket.list.filter(function (r) { return r && r.id !== recruitId && !r._hired; });
          if (bucket.list.length < before) removed = true;
        }
      });
    }
    if (Array.isArray(locObj.recruits)) {
      var bMain = locObj.recruits.length;
      locObj.recruits = locObj.recruits.filter(function (r) { return r && r.id !== recruitId && !r._hired; });
      if (locObj.recruits.length < bMain) removed = true;
    }
    return removed;
  }

  function getLocationRecruits(state, locObj, poolKey, tier, seed, count, opts) {
    var key = poolKey || 'main';
    var monthKey = (state && state.date) ? (state.date.year * 12 + state.date.month) : 0;
    var mergedOpts = Object.assign({}, opts || {}, { state: state });
    if (locObj && locObj._recruitCache && locObj._recruitCache[key] && locObj._recruitCache[key].monthKey === monthKey) {
      var cached = locObj._recruitCache[key].list.filter(function (r) { return r && !r._hired; });
      locObj._recruitCache[key].list = cached;
      if (key === 'main' || key === 'race') locObj.recruits = cached;
      return cached;
    }

    var generated;
    if (tier === 'slave') {
      generated = generateSlavesForLocation(seed, count);
    } else if (tier === 'cursed') {
      generated = generateCursedRecruits(seed, count, mergedOpts);
    } else {
      generated = generateRecruitsForLocation(tier, seed, count, mergedOpts);
    }

    if (typeof markUniqueHeroSpawned === 'function' && state) {
      generated.forEach(function (rec) {
        if (rec && rec.uniqueHeroKey) markUniqueHeroSpawned(state, rec.uniqueHeroKey);
      });
    }

    if (locObj) {
      if (!locObj._recruitCache || typeof locObj._recruitCache !== 'object') locObj._recruitCache = {};
      locObj._recruitCache[key] = { monthKey: monthKey, list: generated };
      if (key === 'main' || key === 'race') locObj.recruits = generated;
    }
    return generated;
  }

  function generateCursedRecruits(seed, count, opts) {
    var rawPool = (DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.cursed) || [];
    if (!rawPool.length) return [];
    var stateRef = opts && opts.state ? opts.state : null;
    var pool = rawPool.filter(function (a) {
      var uk = getUniqueHeroKey(a);
      return !(uk && stateRef && isUniqueHeroSpawned(stateRef, uk));
    });
    if (!pool.length) pool = rawPool.filter(function (a) { return !getUniqueHeroKey(a); });
    if (!pool.length) pool = rawPool.slice();
    var rng = DG.Utils.createRng((seed || 101) + 93);
    var list = [];
    var n = count || 2;
    var usedUnique = {};
    for (var i = 0; i < n; i++) {
      var chosen = null;
      for (var step = 0; step < pool.length; step++) {
        var cand = pool[(i + step) % pool.length];
        var cuk = getUniqueHeroKey(cand);
        if (cuk && (usedUnique[cuk] || (stateRef && isUniqueHeroSpawned(stateRef, cuk)))) continue;
        chosen = cand;
        if (cuk) usedUnique[cuk] = true;
        break;
      }
      if (!chosen) {
        chosen = pool.find(function (a) { return !getUniqueHeroKey(a); }) || pool[i % pool.length];
      }
      list.push(createMercenaryFromArch(chosen, rng));
    }
    return list;
  }

  function isUlfhednarHeavyArmored(fighter) {
    if (!fighter || fighter.specialClass !== 'ulfhednar') return false;
    var eq = fighter.equipment || {};
    var armorId = eq.armor;
    var helmId = eq.helmet;
    if (armorId && armorId !== 'gambeson' && armorId !== 'leather_lamellar' && armorId !== 'padded_surcoat') return true;
    if (helmId && helmId !== 'padded_cap') return true;
    return false;
  }

  function getMaxLivingActiveSize(state) {
    var bonus = 0;
    if (state && state.dynasty && state.dynasty.royalTitle && DG.Dynasty && DG.Dynasty.ROYAL_TITLES) {
      var t = DG.Dynasty.ROYAL_TITLES[state.dynasty.royalTitle];
      if (t) bonus = t.bonusRoster || 0;
    }
    return MAX_ACTIVE_SIZE + bonus;
  }

  function getMaxLivingReserveSize() {
    return MAX_RESERVE_SIZE;
  }

  function countWarbandZombies(state) {
    if (!state) return 0;
    return (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).filter(function (f) {
      return Boolean(f && f.isZombie);
    }).length;
  }

  function getZombieCap(state, battleNecros) {
    if (!state) return 0;
    var necros = Array.isArray(battleNecros) && battleNecros.length
      ? battleNecros
      : (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).filter(function (f) {
          return Boolean(f && f.specialClass === 'necromancer' && (f.hp == null || f.hp > 0));
        });
    var cap = 0;
    necros.forEach(function (nc) {
      var hasDarkHorde = Array.isArray(nc.perks) && nc.perks.indexOf('necro_dark_horde') !== -1;
      cap += 3 + (hasDarkHorde ? 2 : 0);
    });
    if (DG.Stronghold && DG.Stronghold.getBaseType && DG.Stronghold.getBaseType(state) === 'necropolis' &&
        (!DG.Stronghold.hasAccessibleBase || DG.Stronghold.hasAccessibleBase(state))) {
      var pitLvl = DG.Stronghold.getBuildingLevel ? (DG.Stronghold.getBuildingLevel(state, 'training') || 0) : 0;
      cap += pitLvl * 2;
    }
    return cap;
  }

  function getMaxActiveSize(state) {
    var bonus = getMaxLivingActiveSize(state) - MAX_ACTIVE_SIZE;
    if (state && state.originId === 'necromancer') {
      bonus += 4;
    }
    return MAX_ACTIVE_SIZE + bonus;
  }

  function getMaxReserveSize(state) {
    return MAX_RESERVE_SIZE + (state && state.originId === 'necromancer' ? 6 : 0);
  }

  function isWerewolfFighter(f) {
    return Boolean(f && !f.isZombie && (f.curse === 'werewolf' || f.isWerewolf || f.specialClass === 'werewolf'));
  }

  function countWarbandWerewolves(state) {
    if (!state) return 0;
    var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    return all.filter(isWerewolfFighter).length;
  }

  function enforceWerewolfCap(state, newcomerId) {
    if (!state) return { duelOccurred: false };
    var allRefs = [];
    ['roster', 'reserve', 'dynastyPool'].forEach(function (poolKey) {
      (state[poolKey] || []).forEach(function (f, idx) {
        if (isWerewolfFighter(f)) allRefs.push({ poolKey: poolKey, index: idx, fighter: f });
      });
    });
    if (allRefs.length <= MAX_WEREWOLVES) return { duelOccurred: false };

    var duelists = allRefs.filter(function (r) { return !r.fighter.isLord; });
    if (duelists.length < 2) duelists = allRefs.slice();
    duelists.sort(function (a, b) {
      if (a.fighter.id === newcomerId) return -1;
      if (b.fighter.id === newcomerId) return 1;
      return ((a.fighter.meleeSkill || 50) + (a.fighter.maxHp || 60)) - ((b.fighter.meleeSkill || 50) + (b.fighter.maxHp || 60));
    });
    var challenger = duelists[0];
    var rival = duelists[duelists.length - 1];
    var chalScore = (challenger.fighter.meleeSkill || 60) + (challenger.fighter.hp || 60);
    var rivScore = (rival.fighter.meleeSkill || 60) + (rival.fighter.hp || 60);
    var loserRef = chalScore >= rivScore ? rival : challenger;
    var winnerRef = loserRef === rival ? challenger : rival;

    var arr = state[loserRef.poolKey];
    var lIdx = arr.indexOf(loserRef.fighter);
    if (lIdx !== -1) arr.splice(lIdx, 1);
    if (loserRef.fighter.charId && state.characters && state.characters[loserRef.fighter.charId]) {
      var deadCh = state.characters[loserRef.fighter.charId];
      deadCh.isAlive = false;
      deadCh.deathYear = state.date ? state.date.year : deadCh.deathYear;
    }
    if (loserRef.fighter.equipment) {
      ['weapon', 'shield', 'helmet', 'armor', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
        var itId = loserRef.fighter.equipment[sl];
        if (!itId || !Array.isArray(state.armory)) return;
        if (loserRef.fighter.armorLocked && (sl === 'armor' || sl === 'helmet')) return;
        var itDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itId];
        if (itDef && itDef.isNatural) return;
        state.armory.push(itId);
      });
    }
    winnerRef.fighter.hp = Math.max(10, Math.round((winnerRef.fighter.hp || 60) * 0.65));
    var msg = 'КРОВАВА БІЙКА ЗА ВОЖАЦТВО! У загоні забагато вовкулаків (>3) — '+
      winnerRef.fighter.name + ' роздер ' + loserRef.fighter.name + ' на смерть, зберігши зграю з 3 вовкулаків!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'danger');
    if (DG.Utils && DG.Utils.showToast) DG.Utils.showToast(msg);
    return { duelOccurred: true, winnerName: winnerRef.fighter.name, loserName: loserRef.fighter.name, message: msg };
  }

  function createRisenZombieFighter(stateOrInfo, corpseInfo, necromancer) {
    var hasStateArg = Boolean(stateOrInfo && (stateOrInfo.dynasty || stateOrInfo.roster || stateOrInfo.characters));
    var ci = hasStateArg ? (corpseInfo || {}) : (stateOrInfo || {});
    var nec = hasStateArg ? necromancer : null;
    var hasFlesh = nec && Array.isArray(nec.perks) && nec.perks.indexOf('necro_flesh_craft') !== -1;
    var debuff = hasFlesh ? 0.90 : 0.80;
    var ciHp = ci.maxHp != null ? ci.maxHp : ci.hp;
    var baseHp = Math.max(36, Math.round((ciHp ? ciHp : 56) * debuff * (hasFlesh ? 1.25 : 1.0)));
    var baseMelee = Math.max(38, Math.round((ci.melee ? ci.melee : 52) * debuff));
    var baseRanged = Math.max(10, Math.round((ci.ranged ? ci.ranged : 20) * debuff));
    var baseDef = Math.max(2, Math.round((ci.def ? ci.def : 6) * debuff));
    var ciEq = ci.equipment || {};
    var wpId = ci.weaponId || ciEq.weapon || 'wood_axe';
    if (wpId === 'battering_ram_head') wpId = 'wood_axe';
    var origRole = ci.role ? ('Мрець: ' + ci.role) : 'Піднятий мрець';
    var f = {
      id: DG.Utils.nextId('zmb'),
      isLord: false,
      isHeir: false,
      isSlave: false,
      isZombie: true,
      isUndead: true,
      undeadKind: 'zombie',
      specialClass: 'zombie',
      freshCorpse: true,
      raisedFrom: Object.assign({}, ci),
      armorVisual: ci.armorVisual || null,
      helmVisual: ci.helmVisual || null,
      dna: ci.dna ? Object.assign({}, ci.dna) : null,
      appearance: Object.assign({}, ci.appearance || {}, { skinTone: 'corpse_grey' }),
      name: 'Мрець (' + (ci.name || 'Повсталий') + ')',
      role: origRole,
      rank: 'novice',
      gender: 'male',
      age: 35,
      dailyWage: 0,
      xp: 0,
      level: 1,
      perkPoints: 0,
      perks: [],
      traits: [],
      injuries: [],
      talents: {},
      baseCombat: { hp: baseHp, melee: baseMelee, ranged: baseRanged, def: baseDef, rdef: baseDef, resolve: 99, fat: 110, init: 64 },
      hp: baseHp,
      maxHp: baseHp,
      equipment: {
        weapon: wpId,
        shield: ci.shieldId || ciEq.shield || null,
        helmet: ci.helmetId || ciEq.helmet || null,
        armor: ci.armorId || ciEq.armor || null,
        accessory: null,
        bag1: null,
        bag2: null,
        bag3: null,
        bag4: null
      }
    };
    return computeFighterCombatStats(f, null);
  }

  function hireFighter(state, recruit, opts) {
    if (!state || !recruit) return { ok: false, message: 'Невірний боєць.' };
    var isInstanceRecruit = Boolean(recruit.id || (opts && opts.location));
    if (isInstanceRecruit && recruit._hired) return { ok: false, message: 'Цього бійця вже найнято!' };
    if (!Array.isArray(state.reserve)) state.reserve = [];
    var isUndeadRecruit = Boolean(recruit.isZombie || recruit.isUndead);
    var maxAct = getMaxActiveSize(state);
    var maxRes = getMaxReserveSize(state);
    var maxLivingAct = getMaxLivingActiveSize(state);
    var maxLivingRes = getMaxLivingReserveSize(state);
    var livingActCount = (state.roster || []).filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
    var livingResCount = (state.reserve || []).filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
    var canPutActive = state.roster.length < maxAct && (isUndeadRecruit || livingActCount < maxLivingAct);
    var canPutReserve = state.reserve.length < maxRes && (isUndeadRecruit || livingResCount < maxLivingRes);
    if (!canPutActive && !canPutReserve) {
      return {
        ok: false,
        message: isUndeadRecruit
          ? ('Загін нежиті заповнений (' + maxAct + ' у строю + ' + maxRes + ' у резерві)!')
          : ('Слоти для живих бійців заповнені (' + maxLivingAct + ' у строю + ' + maxLivingRes + ' у резерві)! Додаткові слоти некроманта — лише для нежиті.')
      };
    }
    var disc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
    var cost = Math.max(15, Math.round((recruit.hireCost || 50) * disc));
    if (state.resources.gold < cost) {
      return { ok: false, message: 'Недостатньо золота (' + cost + ' зол.).' };
    }
    state.resources.gold -= cost;
    if (isInstanceRecruit) recruit._hired = true;
    if (isInstanceRecruit && typeof markUniqueHeroSpawned === 'function' && recruit.uniqueHeroKey) {
      markUniqueHeroSpawned(state, recruit.uniqueHeroKey);
    }
    if (opts && opts.location) {
      removeRecruitFromLocation(opts.location, opts.poolKey || null, recruit.id);
    }
    var cloned = JSON.parse(JSON.stringify(recruit));
    delete cloned._hired;
    cloned.id = DG.Utils.nextId('ftr');
    computeFighterCombatStats(cloned, null);

    var placeMsg = '';
    if (canPutActive) {
      state.roster.push(cloned);
      placeMsg = 'приєднався до бойового строю!';
    } else {
      state.reserve.push(cloned);
      placeMsg = 'зарахований у резерв загону!';
    }
    DG.Dynasty.addEventLog(state, 'Найнято бійця: ' + cloned.name + ' (' + cloned.role + ', платня ' + cloned.dailyWage + ' зол./день).', 'good');
    var capRes = enforceWerewolfCap(state, cloned.id);
    if (capRes && capRes.duelOccurred) {
      placeMsg += ' ' + capRes.message;
    }
    return { ok: true, message: cloned.name + ' ' + placeMsg, duelOccurred: Boolean(capRes && capRes.duelOccurred), fighter: cloned };
  }

  function dismissFighter(state, fighterId) {
    var ref = findFighterInWarband(state, fighterId);
    if (!ref) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (f.isLord) return { ok: false, message: 'Голова Дому не може покинути власний загін!' };
    if (f.caravanEscortId) return { ok: false, message: 'Боєць зараз охороняє торговий караван!' };
    if (isDynastyMember(f)) return { ok: false, message: 'Родича Дому не можна звільнити — переведіть його до вкладки «Династія»!' };
    if (ref.pool === 'active' && state.roster.length <= 1) {
      return { ok: false, message: 'У бойовому строю має залишатися хоча б 1 боєць!' };
    }

    var arr = ref.pool === 'active' ? state.roster : (ref.pool === 'dynasty' ? state.dynastyPool : state.reserve);
    var removed = arr.splice(ref.index, 1)[0];
    if (removed.equipment) {
      ['weapon', 'shield', 'helmet', 'armor', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (slot) {
        var itId = removed.equipment[slot];
        if (!itId) return;
        if (removed.armorLocked && (slot === 'armor' || slot === 'helmet')) return;
        var itDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itId];
        if (itDef && itDef.isNatural) return;
        state.armory.push(itId);
      });
    }
    DG.Dynasty.addEventLog(state, removed.name + ' (' + removed.role + ') покинув загін. Спорядження повернуто в обоз.', 'normal');
    return { ok: true, message: removed.name + ' звільнений зі служби.' };
  }

  function getPoolArray(state, poolName) {
    if (poolName === 'active') return state.roster;
    if (poolName === 'dynasty') return state.dynastyPool;
    if (poolName === 'reserve') return state.reserve;
    return null;
  }

  function moveFighter(state, fighterId, targetPool, targetIndex) {
    if (!state) return { ok: false, message: 'Немає стану.' };
    if (!Array.isArray(state.reserve)) state.reserve = [];
    if (!Array.isArray(state.dynastyPool)) state.dynastyPool = [];
    var ref = findFighterInWarband(state, fighterId);
    if (!ref) return { ok: false, message: 'Бійця не знайдено.' };

    var f = ref.fighter;
    if (f.caravanEscortId) {
      return { ok: false, message: 'Боєць зараз супроводжує торговий караван і не може змінити стрій!' };
    }
    if (targetPool !== 'active' && targetPool !== 'reserve' && targetPool !== 'dynasty') {
      return { ok: false, message: 'Невірний слот.' };
    }

    if (targetPool === 'dynasty' && !isDynastyMember(f)) {
      return { ok: false, message: 'У вкладку «Династія» можна додавати лише родичів Дому!' };
    }

    if (targetPool === 'active' && (f.isHeir || f.isRelative) && (f.age || 0) < 16) {
      return { ok: false, message: 'Родич молодший 16 років ще проходить вишкіл і не може увійти до бойового строю.' };
    }

    var srcArr = getPoolArray(state, ref.pool);
    var dstArr = getPoolArray(state, targetPool);

    if (ref.pool === targetPool) {
      if (targetIndex == null || targetIndex < 0 || targetIndex >= dstArr.length || targetIndex === ref.index) {
        return { ok: true, message: '' };
      }
      var moved = srcArr.splice(ref.index, 1)[0];
      dstArr.splice(targetIndex, 0, moved);
      return { ok: true, message: moved.name + ' змінив позицію.' };
    }

    if (ref.pool === 'active' && state.roster.length <= 1) {
      return { ok: false, message: 'У бойовому строю має бути хоча б 1 боєць!' };
    }
    if (ref.pool === 'active' && f.isLord && targetPool !== 'active') {
      return { ok: false, message: 'Голова Дому особисто очолює бойовий стрій.' };
    }

    var maxDst = targetPool === 'active' ? getMaxActiveSize(state) : (targetPool === 'dynasty' ? MAX_DYNASTY_SIZE : getMaxReserveSize(state));
    var dstName = targetPool === 'active' ? 'Бойовий стрій' : (targetPool === 'dynasty' ? 'Династія' : 'Резерв');
    var isTargetSwap = targetIndex != null && targetIndex >= 0 && targetIndex < dstArr.length;
    if (dstArr.length >= maxDst && !isTargetSwap) {
      return { ok: false, message: dstName + ' заповнена (макс. ' + maxDst + ').' };
    }

    var isLivingF = !f.isZombie && !f.isUndead;
    if (!isTargetSwap && isLivingF && (targetPool === 'active' || targetPool === 'reserve')) {
      var livingDstCap = targetPool === 'active' ? getMaxLivingActiveSize(state) : getMaxLivingReserveSize(state);
      var livingDstCount = dstArr.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
      if (livingDstCount >= livingDstCap) {
        return { ok: false, message: dstName + ' заповнена для живих бійців (макс. ' + livingDstCap + '; додаткові слоти — лише для нежиті).' };
      }
    }

    // Обмін місцями при перетягуванні на зайнятий слот іншого пулу
    if (isTargetSwap) {
      var occupant = dstArr[targetIndex];
      if (occupant.isLord && targetPool === 'active' && ref.pool !== 'active') {
        return { ok: false, message: 'Голова Дому не може залишити бойовий стрій.' };
      }
      if (ref.pool === 'dynasty' && !isDynastyMember(occupant)) {
        return { ok: false, message: 'Неможливо поміняти родича з найманцем у вкладці «Династія»!' };
      }
      if (targetPool === 'active' && (f.isHeir || f.isRelative) && (f.age || 0) < 16) {
        return { ok: false, message: 'Юний родич (' + f.age + ' р.) ще не може увійти до строю.' };
      }
      if (ref.pool === 'active' && (occupant.isHeir || occupant.isRelative) && (occupant.age || 0) < 16) {
        return { ok: false, message: 'Юний родич (' + occupant.age + ' р.) ще не може увійти до строю.' };
      }
      var isLivingOcc = !occupant.isZombie && !occupant.isUndead;
      if (isLivingF && !isLivingOcc && (targetPool === 'active' || targetPool === 'reserve')) {
        var capTD = targetPool === 'active' ? getMaxLivingActiveSize(state) : getMaxLivingReserveSize(state);
        var cntTD = dstArr.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
        if (cntTD >= capTD) {
          return { ok: false, message: dstName + ' заповнена для живих бійців (макс. ' + capTD + '; додаткові слоти — лише для нежиті).' };
        }
      }
      if (!isLivingF && isLivingOcc && (ref.pool === 'active' || ref.pool === 'reserve')) {
        var srcName = ref.pool === 'active' ? 'Бойовий стрій' : 'Резерв';
        var capSR = ref.pool === 'active' ? getMaxLivingActiveSize(state) : getMaxLivingReserveSize(state);
        var cntSR = srcArr.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
        if (cntSR >= capSR) {
          return { ok: false, message: srcName + ' заповнений для живих бійців (макс. ' + capSR + ').' };
        }
      }
      srcArr[ref.index] = occupant;
      dstArr[targetIndex] = f;
      return { ok: true, message: f.name + ' та ' + occupant.name + ' помінялися місцями.' };
    }

    srcArr.splice(ref.index, 1);
    dstArr.push(f);
    return {
      ok: true,
      message: f.name + (targetPool === 'active' ? ' вийшов у бойовий стрій!' : (targetPool === 'dynasty' ? ' переведений до гвардії «Династія».' : ' переведений у резерв.'))
    };
  }

  function swapFighterSlots(state, poolA, idxA, poolB, idxB) {
    if (!state) return { ok: false, message: 'Немає стану.' };
    var arrA = getPoolArray(state, poolA);
    if (!arrA || idxA < 0 || idxA >= arrA.length) return { ok: false, message: 'Невірне джерело.' };
    return moveFighter(state, arrA[idxA].id, poolB, idxB);
  }

  function getEligibleRelativesForDynasty(state) {
    if (!state || !state.dynasty || !state.characters) return [];
    var existingCharIds = {};
    state.roster.concat(state.reserve || [], state.dynastyPool || []).forEach(function (f) {
      if (f.charId) existingCharIds[f.charId] = true;
    });

    var lordId = state.dynasty.currentLordId;
    var lord = state.characters[lordId];
    var candidateIds = (state.dynasty.memberIds || []).slice();
    if (lord && lord.spouseId && candidateIds.indexOf(lord.spouseId) === -1) {
      candidateIds.push(lord.spouseId);
    }

    var out = [];
    candidateIds.forEach(function (cid) {
      if (cid === lordId || existingCharIds[cid]) return;
      var ch = state.characters[cid];
      if (!ch || !ch.isAlive) return;
      if ((ch.age || 0) >= 12) out.push(ch);
    });
    return out;
  }

  function getEligibleHeirsForReserve(state) {
    return getEligibleRelativesForDynasty(state);
  }

  function buildDynastyRelativeFighter(state, ch) {
    var rng = DG.Utils.createRng(ch.id || Date.now());
    var isDesignated = state.dynasty && state.dynasty.designatedHeirId === ch.id;
    var alreadyEquippedOnce = Boolean(ch.initialKitIssued);
    ch.initialKitIssued = true;
    var fObj = {
      id: DG.Utils.nextId('ftr_heir'),
      charId: ch.id,
      isLord: false,
      isHeir: true,
      isRelative: true,
      name: ch.name,
      gender: ch.gender,
      age: ch.age,
      role: ch.customRole || (ch.age < 16 ? 'Юний родич' : (isDesignated ? 'Спадкоємець Дому' : 'Воїн династії')),
      relationLabel: ch.relationLabel || null,
      originId: ch.originId || state.originId || null,
      specialClass: ch.specialClass || null,
      curse: ch.curse || null,
      isVampire: Boolean(ch.specialClass === 'vampire' || ch.curse === 'vampire'),
      isWerewolf: Boolean(ch.specialClass === 'werewolf' || ch.curse === 'werewolf'),
      isWitch: Boolean(ch.specialClass === 'witch'),
      isNecromancer: Boolean(ch.specialClass === 'necromancer'),
      background: ch.customBackground || { id: 'dynasty_kin', name: 'Воїн династії', desc: 'Кровний родич голови Дому.' },
      bio: ch.customBio || null,
      rank: ch.age >= 18 ? 'fighter' : 'novice',
      dna: ch.dna,
      traits: (ch.traits || []).slice(),
      injuries: (ch.injuries || []).slice(),
      level: 1,
      xp: 0,
      perkPoints: 2,
      perks: Array.isArray(ch.educationPerks) ? ch.educationPerks.slice() : [],
      talents: rollTalents(rng, 'melee', 2),
      hireCost: 0,
      dailyWage: 0,
      baseCombat: { hp: ch.maxHealth || 76, melee: 59, ranged: 49, def: 9, rdef: 8, resolve: 60, fat: 102, init: 108 },
      hp: ch.health || ch.maxHealth || 76,
      maxHp: ch.maxHealth || 76,
      equipment: {
        weapon: alreadyEquippedOnce ? null : (ch.specialClass === 'witch' ? 'wood_axe' : 'rusty_sword'),
        shield: null,
        helmet: alreadyEquippedOnce ? null : ((ch.specialClass === 'vampire' || ch.specialClass === 'witch') ? null : 'padded_cap'),
        armor: alreadyEquippedOnce ? null : 'gambeson',
        accessory: null,
        bag1: null,
        bag2: null,
        bag3: null,
        bag4: null
      }
    };
    if (!fObj.bio) fObj.bio = generateFighterBio(fObj, rng);
    return fObj;
  }

  function enlistRelativeToDynasty(state, charId) {
    if (!state || !state.characters) return { ok: false, message: 'Немає даних.' };
    if (!Array.isArray(state.dynastyPool)) state.dynastyPool = [];
    if (state.dynastyPool.length >= MAX_DYNASTY_SIZE) {
      return { ok: false, message: 'Вкладка «Династія» заповнена (максимум ' + MAX_DYNASTY_SIZE + ' родичів)!' };
    }
    var ch = state.characters[charId];
    if (!ch || !ch.isAlive) return { ok: false, message: 'Родича не знайдено.' };
    if (ch.id === state.dynasty.currentLordId) return { ok: false, message: 'Голова Дому вже у строю.' };
    if ((ch.age || 0) < 12) return { ok: false, message: 'Родич занадто малий для військового вишколу (потрібно 12+ років).' };

    var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    if (all.some(function (f) { return f.charId === charId; })) {
      return { ok: false, message: ch.name + ' вже перебуває у загоні.' };
    }

    var f = buildDynastyRelativeFighter(state, ch);
    computeFighterCombatStats(f, ch);
    state.dynastyPool.push(f);
    DG.Dynasty.addEventLog(state, 'Родич ' + ch.name + ' (' + ch.age + ' р.) прибув у вкладку «Династія»!', 'dynasty');
    return { ok: true, message: ch.name + ' доданий у «Династію»!' };
  }

  function enlistHeirToReserve(state, charId) {
    if (!state || !state.characters) return { ok: false, message: 'Немає даних.' };
    if (!Array.isArray(state.reserve)) state.reserve = [];
    var maxResCap = getMaxReserveSize(state);
    if (state.reserve.length >= maxResCap) {
      return { ok: false, message: 'Резерв заповнений (максимум ' + maxResCap + ' місць)!' };
    }
    var livResCap = getMaxLivingReserveSize(state);
    var livResCnt = state.reserve.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
    if (livResCnt >= livResCap) {
      return { ok: false, message: 'Резерв живих бійців заповнений (макс. ' + livResCap + '; додаткові місця — лише для нежиті)!' };
    }
    var ch = state.characters[charId];
    if (!ch || !ch.isAlive) return { ok: false, message: 'Спадкоємця не знайдено.' };
    if (ch.id === state.dynasty.currentLordId) return { ok: false, message: 'Голова Дому вже у строю.' };
    if ((ch.age || 0) < 12) return { ok: false, message: 'Дитина занадто мала для військового вишколу (потрібно 12+ років).' };

    var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    if (all.some(function (f) { return f.charId === charId; })) {
      return { ok: false, message: ch.name + ' вже перебуває у загоні.' };
    }

    var f = buildDynastyRelativeFighter(state, ch);
    computeFighterCombatStats(f, ch);
    state.reserve.push(f);
    DG.Dynasty.addEventLog(state, ch.name + ' (' + ch.age + ' р.) прибув до резерву загону для військового вишколу!', 'dynasty');
    return { ok: true, message: ch.name + ' зарахований у резерв загону!' };
  }

  function canUnlockPerk(fighter, perkId) {
    if (!fighter || !perkId) return { ok: false, reason: 'Невірний перк' };
    var perk = getPerkDef(perkId);
    if (!perk) return { ok: false, reason: 'Перк не знайдено' };
    ensureFighterSchema(fighter);
    if (fighter.perks.indexOf(perkId) !== -1) return { ok: false, reason: 'Вже вивчено' };
    if ((fighter.perkPoints || 0) < 1) return { ok: false, reason: 'Немає очок перків' };
    if (perk.classId) {
      if (fighter.specialClass !== perk.classId) {
        return { ok: false, reason: 'Лише для класу: ' + perk.classId };
      }
      var unlockedSpecial = fighter.perks.filter(function (pid) {
        var sp = DG.Data.SPECIAL_PERKS && DG.Data.SPECIAL_PERKS[pid];
        return sp && sp.classId === perk.classId;
      }).length;
      var reqSpecial = perk.tier === 4 ? 4 : (perk.tier - 1);
      if (unlockedSpecial < reqSpecial) {
        return { ok: false, reason: 'Потрібно вивчити класових перків: ' + reqSpecial };
      }
      return { ok: true };
    }
    var reqUnlocked = (perk.tier - 1);
    if (fighter.perks.length < reqUnlocked) {
      return { ok: false, reason: 'Потрібно вивчити перків: ' + reqUnlocked };
    }
    return { ok: true };
  }

  function unlockPerk(state, fighterId, perkId) {
    var ref = findFighterInWarband(state, fighterId);
    if (!ref) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    var check = canUnlockPerk(f, perkId);
    if (!check.ok) return { ok: false, message: check.reason };

    f.perks.push(perkId);
    f.perkPoints -= 1;

    var charRef = f.isLord
      ? state.characters[state.dynasty.currentLordId]
      : (f.charId ? state.characters[f.charId] : null);

    if (perkId === 'gifted') {
      if (f.baseCombat) {
        f.baseCombat.melee += 4;
        f.baseCombat.ranged = (f.baseCombat.ranged || 40) + 4;
        f.baseCombat.def += 3;
        f.baseCombat.rdef = (f.baseCombat.rdef || f.baseCombat.def) + 3;
        f.baseCombat.hp += 6;
      }
      if (charRef && charRef.baseStats) {
        charRef.baseStats.combat += 1;
        charRef.baseStats.defense += 1;
        charRef.maxHealth += 6;
        charRef.health = Math.min(charRef.maxHealth, charRef.health + 6);
      }
    }

    computeFighterCombatStats(f, charRef);
    if (perkId === 'colossus' && f.hp < f.maxHp) {
      f.hp = Math.min(f.maxHp, Math.round(f.hp * 1.25));
      if (charRef) charRef.health = f.hp;
    }

    var perk = getPerkDef(perkId);
    DG.Dynasty.addEventLog(state, f.name + ' опанував перк «' + perk.name + '»!', 'good');
    return { ok: true, message: f.name + ' вивчив «' + perk.name + '».' };
  }

  function isCompanionItem(itemId) {
    var it = itemId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    return Boolean(it && it.isCompanionItem);
  }

  function equipItem(state, fighterId, stashIdx, explicitSlot) {
    var ref = findFighterInWarband(state, fighterId);
    if (!ref || stashIdx < 0 || stashIdx >= state.armory.length) return false;
    var fighter = ref.fighter;
    ensureFighterSchema(fighter);

    var itemId = state.armory[stashIdx];
    var item = DG.Data.ITEMS[itemId];
    if (!item) return false;

    var targetSlot = explicitSlot || item.slot;
    if ((targetSlot === 'armor' || targetSlot === 'helmet') && (fighter.armorLocked || fighter.specialClass === 'cursed_knight')) {
      if (DG.Utils && DG.Utils.showToast) DG.Utils.showToast('Живі обладунки зрослися з плоттю Проклятого Лицаря — їх неможливо зняти!');
      return false;
    }
    if (targetSlot === 'consumable') {
      var bags = ['bag1', 'bag2', 'bag3', 'bag4'];
      targetSlot = bags.find(function (b) { return !fighter.equipment[b]; }) || 'bag1';
    }
    if (targetSlot === 'bag1' || targetSlot === 'bag2' || targetSlot === 'bag3' || targetSlot === 'bag4') {
      if (item.slot !== 'weapon' && item.slot !== 'shield' && item.slot !== 'accessory' && item.slot !== 'consumable') return false;
    } else if (targetSlot !== item.slot) {
      return false;
    }

    state.armory.splice(stashIdx, 1);
    var prev = fighter.equipment[targetSlot];
    if (prev) state.armory.push(prev);
    fighter.equipment[targetSlot] = itemId;

    // Дворучна / дальня зброя в основній руці знімає щит до обозу
    if (targetSlot === 'weapon' && item.twoHanded && fighter.equipment.shield) {
      state.armory.push(fighter.equipment.shield);
      fighter.equipment.shield = null;
    }
    // Якщо одягаємо щит, а в руках дворучна зброя — замінюємо її або повертаємо в обоз
    if (targetSlot === 'shield' && fighter.equipment.weapon) {
      var curW = DG.Data.ITEMS[fighter.equipment.weapon];
      if (curW && curW.twoHanded) {
        state.armory.push(fighter.equipment.weapon);
        fighter.equipment.weapon = null;
      }
    }

    var charRef = fighter.isLord
      ? state.characters[state.dynasty.currentLordId]
      : (fighter.charId ? state.characters[fighter.charId] : null);
    computeFighterCombatStats(fighter, charRef);
    return true;
  }

  function unequipItem(state, fighterId, slot) {
    var ref = findFighterInWarband(state, fighterId);
    if (!ref) return false;
    var fighter = ref.fighter;
    ensureFighterSchema(fighter);
    if ((slot === 'armor' || slot === 'helmet') && (fighter.armorLocked || fighter.specialClass === 'cursed_knight')) {
      if (DG.Utils && DG.Utils.showToast) DG.Utils.showToast('Живі обладунки зрослися з плоттю Проклятого Лицаря — їх неможливо зняти!');
      return false;
    }
    if (!fighter.equipment || !fighter.equipment[slot]) return false;
    state.armory.push(fighter.equipment[slot]);
    fighter.equipment[slot] = null;

    var charRef = fighter.isLord
      ? state.characters[state.dynasty.currentLordId]
      : (fighter.charId ? state.characters[fighter.charId] : null);
    computeFighterCombatStats(fighter, charRef);
    return true;
  }

  function getItemSellPrice(item) {
    if (!item) return 8;
    return Math.max(5, Math.round((item.price || 20) * 0.40));
  }

  function sellArmoryItem(state, stashIdx) {
    if (!state || !Array.isArray(state.armory) || stashIdx < 0 || stashIdx >= state.armory.length) return 0;
    var peekId = state.armory[stashIdx];
    var item = DG.Data.ITEMS[peekId];
    if (item && (item.isRelic || item.isFamed || item.isNamed || item.isHeirloom)) {
      if (DG.Utils && DG.Utils.showToast) DG.Utils.showToast('Родові реліквії та легендарні трофеї не продаються!', 'danger');
      return 0;
    }
    state.armory.splice(stashIdx, 1);
    var gold = getItemSellPrice(item);
    state.resources.gold += gold;
    return gold;
  }

  function applyPermanentInjury(state, fighter, injuryId) {
    if (!fighter || !DG.Data.PERMANENT_INJURIES[injuryId]) return false;
    if (!fighter.injuries) fighter.injuries = [];
    if (fighter.injuries.indexOf(injuryId) !== -1) return false;

    fighter.injuries.push(injuryId);
    if (fighter.isLord) {
      var lord = state.characters[state.dynasty.currentLordId];
      if (lord) {
        if (!lord.injuries) lord.injuries = [];
        if (lord.injuries.indexOf(injuryId) === -1) lord.injuries.push(injuryId);
      }
      syncLordFighter(state);
    } else if (fighter.charId && state.characters[fighter.charId]) {
      var ch = state.characters[fighter.charId];
      if (!ch.injuries) ch.injuries = [];
      if (ch.injuries.indexOf(injuryId) === -1) ch.injuries.push(injuryId);
      computeFighterCombatStats(fighter, ch);
    } else {
      computeFighterCombatStats(fighter, null);
    }
    return true;
  }

  function grantXpAndLevelUp(state, fighter, xpGain) {
    if (!fighter) return false;
    ensureFighterSchema(fighter);
    var isDyn = isDynastyMember(fighter);
    var mult = (hasPerk(fighter, 'student') ? 1.25 : 1.0) * (isDyn ? 1.40 : 1.0);
    fighter.xp = (fighter.xp || 0) + Math.round(xpGain * mult);
    var leveled = false;

    while (fighter.xp >= (fighter.level || 1) * 100) {
      fighter.xp -= (fighter.level || 1) * 100;
      fighter.level = (fighter.level || 1) + 1;
      fighter.perkPoints = (fighter.perkPoints || 0) + 1;
      leveled = true;

      var t = fighter.talents || {};
      var dynBonus = isDyn ? 1 : 0;
      var hpRoll = 2 + (t.hp || 0) + dynBonus;
      var meleeRoll = 2 + (t.melee || 0) + dynBonus;
      var rangedRoll = 2 + (t.ranged || 0) + dynBonus;
      var defRoll = 1 + (t.mdef || 0);
      var resRoll = 2 + (t.resolve || 0) + dynBonus;
      var fatRoll = 2 + (t.fatigue || 0);
      var initRoll = 2 + (t.init || 0);

      if (fighter.baseCombat) {
        fighter.baseCombat.hp += hpRoll;
        fighter.baseCombat.melee += meleeRoll;
        fighter.baseCombat.ranged = (fighter.baseCombat.ranged || 40) + rangedRoll;
        fighter.baseCombat.def += defRoll;
        fighter.baseCombat.rdef = (fighter.baseCombat.rdef || fighter.baseCombat.def) + Math.max(1, Math.floor(defRoll * 0.8));
        fighter.baseCombat.resolve += resRoll;
        fighter.baseCombat.fat = (fighter.baseCombat.fat || 96) + fatRoll;
        fighter.baseCombat.init = (fighter.baseCombat.init || 100) + initRoll;
      }

      if (fighter.level >= 7) fighter.rank = 'veteran';
      else if (fighter.level >= 4) fighter.rank = 'fighter';

      if (fighter.isLord) {
        var lord = state.characters[state.dynasty.currentLordId];
        if (lord && lord.baseStats) {
          lord.baseStats.combat += 1;
          lord.maxHealth += hpRoll + 2;
          lord.health = Math.min(lord.maxHealth, lord.health + hpRoll + 2);
        }
      } else if (fighter.charId && state.characters[fighter.charId]) {
        var ch = state.characters[fighter.charId];
        ch.maxHealth += hpRoll;
        ch.health = Math.min(ch.maxHealth, ch.health + hpRoll);
      }
    }

    if (fighter.isLord) {
      syncLordFighter(state);
    } else if (fighter.charId && state.characters[fighter.charId]) {
      computeFighterCombatStats(fighter, state.characters[fighter.charId]);
    } else {
      computeFighterCombatStats(fighter, null);
    }
    if (leveled && DG.Audio) {
      DG.Audio.playSfx('coins');
    }
    return leveled;
  }

  function healWarbandDaily(state, isTraveling) {
    if (!state) return;
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { marchHealBonus: 0, sickHealBonus: 0 };
    var maesterBonus = (!isTraveling && DG.Stronghold && DG.Stronghold.getMaesterDailyHealBonus)
      ? DG.Stronghold.getMaesterDailyHealBonus(state)
      : 0;
    var marchHeal = isTraveling ? ((cMods.marchHealBonus || 0) + (cMods.sickHealBonus || 0)) : 0;

    var campBonus = (!isTraveling && state.party && state.party.camping) ? 3 : 0;
    var necroMender = (state.roster || []).concat(state.reserve || []).some(function (n) {
      return n.specialClass === 'necromancer' && hasPerk(n, 'necro_flesh_craft');
    });

    function syncCharHealthFromFighter(f) {
      if (!state.characters) return;
      var ch = f.isLord ? (state.dynasty && state.characters[state.dynasty.currentLordId]) : (f.charId ? state.characters[f.charId] : null);
      if (ch && f.maxHp > 0) {
        ch.health = DG.Utils.clamp(Math.round((ch.maxHealth || f.maxHp) * (f.hp / f.maxHp)), 1, ch.maxHealth || f.maxHp);
        f._lastSyncedCharHealth = ch.health;
      }
    }

    if (Array.isArray(state.roster) && (!isTraveling || marchHeal > 0 || campBonus > 0 || maesterBonus > 0)) {
      var activeHeal = isTraveling ? marchHeal : (2 + maesterBonus + campBonus);
      var lordChar = (state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
      state.roster.forEach(function (f) {
        if (f.isZombie) {
          if (necroMender && !isTraveling && f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + 4);
          }
          return;
        }
        if (f.isLord && lordChar && lordChar.bloodTorpor) {
          return;
        }
        if (activeHeal > 0 && f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + activeHeal);
        }
        if (f.isLord || f.isHeir || f.isRelative) syncCharHealthFromFighter(f);
      });
    }
    var healPools = (state.reserve || []).concat(state.dynastyPool || []);
    if (healPools.length) {
      var resHeal = (isTraveling ? (4 + marchHeal) : (6 + maesterBonus + campBonus));
      healPools.forEach(function (f) {
        if (f.isZombie) return;
        if (f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + resHeal);
        }
        if (f.isHeir || f.isRelative) syncCharHealthFromFighter(f);
      });
    }
  }

  function getDailyWages(state) {
    if (!state) return 0;
    var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    var raw = all.reduce(function (sum, f) {
      if (isDynastyMember(f) || f.isSlave || f.isZombie || f.isUndead || f.isThrall) return sum;
      var disc = (Array.isArray(f.perks) && f.perks.indexOf('grateful') !== -1) ? 5 : 0;
      return sum + Math.max(0, (f.dailyWage || 0) - disc);
    }, 0);
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { wageMult: 1 };
    var campMult = (state.party && state.party.camping) ? 0.75 : 1.0;
    return raw > 0 ? Math.max(1, Math.round(raw * (cMods.wageMult || 1) * campMult)) : 0;
  }

  function checkSlaveEscape(state, rng) {
    if (!state || !state.party) return { escaped: false };
    var r = rng || Math.random;
    var sat = typeof state.party.satisfaction === 'number' ? state.party.satisfaction : 75;
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var weakLord = lord && lord.health < 35;
    if (sat >= 45 && !weakLord) return { escaped: false };
    var slaves = (state.roster || []).concat(state.reserve || []).filter(function (f) { return f.isSlave; });
    if (!slaves.length) return { escaped: false };
    var chance = sat < 25 ? 0.25 : 0.12;
    if (r() < chance) {
      var esc = slaves[slaves.length - 1];
      dismissFighter(state, esc.id);
      var msg = 'Нічна втеча! Раб '+ esc.name + ' розбив кайдани й утік у темряву через слабкий нагляд!';
      DG.Dynasty.addEventLog(state, msg, 'danger');
      return { escaped: true, name: esc.name, message: msg };
    }
    return { escaped: false };
  }

  function ensureCaptivesSchema(state) {
    if (!state) return [];
    if (!Array.isArray(state.captives)) state.captives = [];
    if (typeof state.wagonCagesLevel !== 'number' || state.wagonCagesLevel < 0) state.wagonCagesLevel = 0;
    return state.captives;
  }

  function getMaxCaptives(state) {
    var base = 2;
    if (!state) return base;
    var cages = Math.min(2, Math.max(0, Number(state.wagonCagesLevel) || 0));
    var perkBonus = 0;
    var lordF = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (f) { return f && f.isLord; });
    if (lordF) {
      if (hasPerk(lordF, 'dynasty_leader')) perkBonus += 2;
      if (hasPerk(lordF, 'slaver_chains')) perkBonus += 2;
    }
    var dungeonBonus = 0;
    if (DG.Stronghold && DG.Stronghold.hasAccessibleBase && DG.Stronghold.hasAccessibleBase(state)) {
      var dLvl = DG.Stronghold.getBuildingLevel ? DG.Stronghold.getBuildingLevel(state, 'dungeon') : 1;
      dungeonBonus = dLvl >= 3 ? 4 : (dLvl >= 2 ? 2 : 1);
    }
    return base + cages + perkBonus + dungeonBonus;
  }

  function upgradeWagonCages(state) {
    ensureCaptivesSchema(state);
    var cur = Math.min(2, Math.max(0, Number(state.wagonCagesLevel) || 0));
    if (cur >= 2) return { ok: false, message: 'Клітки на возах уже максимально посилені (+2 слоти).' };
    var cost = cur === 0 ? 160 : 320;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота для розбудови кліток в обозі.' };
    }
    state.resources.gold -= cost;
    state.wagonCagesLevel = cur + 1;
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'Обоз обладнано міцними залізними колодками (+1 слот полонених, ліміт тепер ' + getMaxCaptives(state) + ').';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, level: state.wagonCagesLevel, maxCaptives: getMaxCaptives(state), message: msg };
  }

  function buildCaptiveBackground(data) {
    var d = data || {};
    var sc = d.specialClass || '';
    if (d.isLeshy || sc === 'leshy') {
      return { id: 'captive_leshy', name: 'Полонений Древній Лісовик', desc: 'Прадавній хранитель хащ, узятий у полон у бою.' };
    }
    if (d.isWerewolf || sc === 'werewolf' || d.curse === 'werewolf') {
      return { id: 'captive_werewolf', name: 'Схоплений Вовкулака', desc: 'Дикий перевертень, утриманий срібними й залізними ланцюгами.' };
    }
    if (d.isVampire || sc === 'vampire' || d.curse === 'vampire') {
      return { id: 'captive_vampire', name: 'Полонений Упир', desc: 'Нічний кровопивця, закутий у колодки.' };
    }
    if (d.isWitch || sc === 'witch') {
      return { id: 'captive_witch', name: 'Полонена Відьма', desc: 'Чаклунка боліт зі зв\'язаними руками.' };
    }
    if (d.isNecromancer || sc === 'necromancer') {
      return { id: 'captive_necromancer', name: 'Полонений Некромант', desc: 'Чорнокнижник, позбавлений посоха та гримуарів.' };
    }
    if (d.isOrc || d.race === 'orc') {
      return { id: 'captive_orc', name: 'Орк-бранець', desc: 'Здоровий оркський воїн у міцних кайданах.' };
    }
    if (d.isInquisitor) {
      return { id: 'captive_inquisitor', name: 'Полонений Інквізитор', desc: 'Воїн ордену, схоплений у січі.' };
    }
    if (d.race === 'dwarf') return { id: 'captive_dwarf', name: 'Полонений Дварф', desc: 'Підгірний воїн у залізних путах.' };
    if (d.race === 'elf') return { id: 'captive_elf', name: 'Полонений Ельф', desc: 'Лісовий стрілець у полоні.' };
    if (d.race === 'goblin') return { id: 'captive_goblin', name: 'Полонений Гоблін', desc: 'Спритний розбійник у клітці.' };
    return { id: 'captive_warrior', name: 'Полонений воїн', desc: 'Роззброєний противник, захоплений після битви.' };
  }

  function getCaptiveSellPrice(state, cap) {
    if (!cap) return 60;
    var tpl = cap.fighterTemplate || {};
    var lvl = Math.max(1, Number(cap.level || tpl.level || 1));
    var rank = tpl.rank || 'fighter';
    var base = rank === 'veteran' ? 115 : (rank === 'fighter' ? 80 : 55);
    if (tpl.isLeshy || tpl.specialClass === 'leshy' || tpl.isWerewolf || tpl.specialClass === 'werewolf' ||
        tpl.isVampire || tpl.specialClass === 'vampire' || tpl.isNecromancer || tpl.specialClass === 'necromancer' ||
        tpl.isWitch || tpl.specialClass === 'witch' || tpl.specialClass === 'cursed_knight') {
      base = Math.max(base, 175);
    } else if (tpl.isOrc || tpl.race === 'orc' || tpl.isInquisitor || tpl.specialClass === 'ulfhednar' || tpl.specialClass === 'dhampir') {
      base = Math.max(base, 125);
    }
    var price = base + (lvl - 1) * 22;
    var lordF = state && (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (f) { return f && f.isLord; });
    if (lordF && hasPerk(lordF, 'slaver_chains')) {
      price = Math.round(price * 1.25);
    }
    return Math.max(45, price);
  }

  function addCaptive(state, data) {
    var list = ensureCaptivesSchema(state);
    if (list.length >= getMaxCaptives(state)) return null;
    var d = data || {};
    var rng = Math.random;
    var sc = d.specialClass || (d.isLeshy ? 'leshy' : (d.isWerewolf ? 'werewolf' : (d.isVampire ? 'vampire' : (d.isWitch ? 'witch' : (d.isNecromancer ? 'necromancer' : null)))));
    var isSupernatural = Boolean(sc === 'leshy' || sc === 'werewolf' || sc === 'vampire' || sc === 'witch' || sc === 'necromancer' || sc === 'cursed_knight' || sc === 'dhampir' || sc === 'plague_doctor' || sc === 'ulfhednar' || d.isLeshy || d.isWerewolf || d.isVampire || d.isWitch || d.isNecromancer || d.isInquisitor);
    var bs = d.baseStats || {};
    var bgObj = buildCaptiveBackground(Object.assign({}, d, { specialClass: sc }));
    var unit = {
      id: DG.Utils.nextId('ftr_cap'),
      name: d.name || 'Полонений воїн',
      role: d.role || ('Полонений ' + (d.origRole || 'воїн')),
      origRole: d.origRole || d.role || 'Воїн',
      rank: d.rank || 'fighter',
      level: Math.max(1, Number(d.level) || 1),
      xp: 0,
      perkPoints: 0,
      perks: Array.isArray(d.perks) ? d.perks.slice() : [],
      race: d.race || (d.isOrc ? 'orc' : 'human'),
      specialClass: sc,
      curse: d.curse || (d.isWerewolf ? 'werewolf' : (d.isVampire ? 'vampire' : null)),
      isLeshy: Boolean(d.isLeshy || sc === 'leshy'),
      isWerewolf: Boolean(d.isWerewolf || sc === 'werewolf'),
      isVampire: Boolean(d.isVampire || sc === 'vampire' || d.curse === 'vampire'),
      isUndead: Boolean(d.isUndead),
      isWitch: Boolean(d.isWitch || sc === 'witch'),
      isNecromancer: Boolean(d.isNecromancer || sc === 'necromancer'),
      isInquisitor: Boolean(d.isInquisitor),
      isThrall: Boolean(d.isThrall),
      isOrc: Boolean(d.isOrc || d.race === 'orc'),
      armorLocked: Boolean(d.armorLocked || sc === 'cursed_knight'),
      armorVisual: d.armorVisual || null,
      helmVisual: d.helmVisual || null,
      dna: d.dna || (DG.Portrait ? DG.Portrait.randomDNA(rng) : null),
      traits: [],
      injuries: [],
      talents: rollTalents(rng),
      hireCost: 0,
      dailyWage: (d.isUndead || d.isThrall) ? 0 : 8,
      baseCombat: {
        hp: bs.hp || 70,
        melee: bs.melee || 56,
        ranged: bs.ranged || 42,
        def: bs.def || 8,
        rdef: bs.rdef || 6,
        resolve: bs.resolve || 52,
        fat: bs.fat || 98,
        init: bs.init || 100
      },
      hp: bs.hp || 70,
      maxHp: bs.hp || 70,
      background: bgObj,
      isCaptive: true,
      equipment: {
        weapon: d.weaponId || (d.isLeshy || sc === 'leshy' ? 'war_spear' : 'rusty_sword'),
        shield: d.shieldId !== undefined ? d.shieldId : null,
        helmet: d.helmetId !== undefined ? d.helmetId : ((isSupernatural || d.isOrc) ? null : 'padded_cap'),
        armor: d.armorId !== undefined ? d.armorId : ((isSupernatural || d.isOrc) ? null : 'gambeson'),
        accessory: null,
        bag1: null, bag2: null, bag3: null, bag4: null
      }
    };
    unit.bio = generateCaptiveBio(unit);
    ensureFighterSchema(unit, rng);
    computeFighterCombatStats(unit, null);
    var entry = {
      id: DG.Utils.nextId('cap'),
      name: unit.name,
      role: unit.role || 'Полонений воїн',
      level: unit.level,
      rarity: isSupernatural ? 'supernatural' : (unit.rank === 'veteran' ? 'elite' : 'common'),
      daysHeld: 0,
      daysNeeded: 3,
      fighterTemplate: unit
    };
    list.push(entry);
    return entry;
  }

  function recruitCaptive(state, captiveId, mode) {
    return performCaptiveAction(state, captiveId, mode || 'persuade');
  }

  function performCaptiveAction(state, captiveId, mode, opts) {
    var list = ensureCaptivesSchema(state);
    var idx = list.findIndex(function (c) { return c.id === captiveId; });
    if (idx === -1) return { ok: false, message: 'Полоненого не знайдено.' };
    var cap = list[idx];
    var tpl = cap.fighterTemplate || {};
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var lordFighter = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (f) { return f && f.isLord; });
    var eff = (lord && DG.Dynasty && DG.Dynasty.getEffectiveStats) ? DG.Dynasty.getEffectiveStats(lord) : { leadership: 5 };

    if (mode === 'release') {
      list.splice(idx, 1);
      state.resources.fame += 5;
      adjustSatisfaction(state, 2, 'милосердя до бранця');
      var rm = 'Ви відпустили полоненого ' + cap.name + ' на волю (+5 Слави, +2 Настрою).';
      DG.Dynasty.addEventLog(state, rm, 'normal');
      return { ok: true, message: rm };
    }

    if (mode === 'execute') {
      list.splice(idx, 1);
      state.resources.fame += 6;
      var dropMsg = '';
      if (tpl.equipment && tpl.equipment.weapon && tpl.equipment.weapon !== 'fists' && (state.armory || []).length < 48) {
        state.armory.push(tpl.equipment.weapon);
        var wItem = DG.Data.ITEMS && DG.Data.ITEMS[tpl.equipment.weapon];
        if (wItem) dropMsg = ' Забрано трофей: ' + wItem.name + '.';
      }
      var exMsg = 'Полоненого ' + cap.name + ' страчено перед строєм (+6 Слави).' + dropMsg;
      DG.Dynasty.addEventLog(state, exMsg, 'normal');
      return { ok: true, message: exMsg };
    }

    if (mode === 'sell_slave') {
      var price = getCaptiveSellPrice(state, cap);
      list.splice(idx, 1);
      state.resources.gold += price;
      if (DG.Audio) DG.Audio.playSfx('coins');
      var sMsg = 'Полоненого ' + cap.name + ' продано работорговцям за +' + price + ' зол.!';
      DG.Dynasty.addEventLog(state, sMsg, 'good');
      return { ok: true, gold: price, message: sMsg };
    }

    if (mode === 'ransom') {
      if (tpl.isUndead || tpl.isWerewolf || tpl.isVampire || tpl.isLeshy || tpl.isOrc) {
        return { ok: false, message: 'За монстрів та надприродних істот міські роди не платять викуп!' };
      }
      var rPrice = Math.max(40, Math.round(getCaptiveSellPrice(state, cap) * 0.75));
      list.splice(idx, 1);
      state.resources.gold += rPrice;
      state.resources.fame += 2;
      if (DG.Audio) DG.Audio.playSfx('coins');
      var rnMsg = 'Полоненого ' + cap.name + ' викупила родина за +' + rPrice + ' зол. (+2 Слави).';
      DG.Dynasty.addEventLog(state, rnMsg, 'good');
      return { ok: true, gold: rPrice, message: rnMsg };
    }

    if (mode === 'drink_blood') {
      var hasVamp = (state.originId === 'vampire') || (state.roster || []).concat(state.reserve || []).some(function (u) {
        return u && (u.isVampire || u.curse === 'vampire' || u.specialClass === 'vampire');
      });
      if (!hasVamp) return { ok: false, message: 'У загоні немає вампіра!' };
      if (tpl.isUndead) return { ok: false, message: 'У мерця немає живої крові!' };
      list.splice(idx, 1);
      var gainedB = (state.originId === 'vampire' && DG.World && DG.World.addBlood) ? DG.World.addBlood(state, 35) : 0;
      (state.roster || []).forEach(function (u) {
        if (u && (u.isVampire || u.curse === 'vampire' || u.specialClass === 'vampire')) {
          u.hp = Math.min(u.maxHp, (u.hp || u.maxHp) + 20);
        }
      });
      adjustSatisfaction(state, 4, 'кривавий бенкет');
      var blMsg = 'Вампіри випили кров бранця ' + cap.name + (gainedB ? ' (+' + gainedB + ' Крові, +20 HP)' : ' (+20 HP вампірам)') + '.';
      DG.Dynasty.addEventLog(state, blMsg, 'dynasty');
      return { ok: true, message: blMsg };
    }

    if (mode === 'flesh_pit_altar') {
      var orig = state.originId || 'noble';
      if (orig === 'necromancer') {
        var zCap = getZombieCap(state);
        var curZ = countWarbandZombies(state);
        if (curZ >= zCap || ((state.roster || []).length >= getMaxActiveSize(state) && (state.reserve || []).length >= getMaxReserveSize(state))) {
          return { ok: false, message: 'Ліміт нежиті або місць загону вичерпано (' + curZ + '/' + zCap + ')!' };
        }
        list.splice(idx, 1);
        var zNew = createRisenZombieFighter({
          name: 'Зшитий ' + cap.name,
          hp: Math.max(82, (tpl.maxHp || 75) + 12),
          melee: Math.max(58, (tpl.meleeSkill || 54) + 4),
          ranged: tpl.rangedSkill || 30,
          equipment: {
            weapon: (tpl.equipment && tpl.equipment.weapon) || 'rusty_sword',
            armor: (tpl.equipment && tpl.equipment.armor) || 'gambeson',
            helmet: (tpl.equipment && tpl.equipment.helmet) || 'padded_cap',
            shield: (tpl.equipment && tpl.equipment.shield) || null
          }
        }, Math.random);
        zNew.role = 'Зшитий у Ямі Плоті';
        if ((state.roster || []).length < getMaxActiveSize(state)) state.roster.push(zNew);
        else state.reserve.push(zNew);
        ensureFormationSlots(state);
        var zMsg = 'У Ямі Плоті з бранця ' + cap.name + ' безкоштовно зшито нового Зомбі-воїна!';
        DG.Dynasty.addEventLog(state, zMsg, 'dynasty');
        return { ok: true, fighter: zNew, message: zMsg };
      }
      if (orig === 'cursed_knight') {
        list.splice(idx, 1);
        if (lordFighter) {
          if (!lordFighter.baseCombat) lordFighter.baseCombat = {};
          lordFighter.baseCombat.melee = (lordFighter.baseCombat.melee || 65) + 1;
          lordFighter.baseCombat.hp = (lordFighter.baseCombat.hp || 90) + 4;
          computeFighterCombatStats(lordFighter, lord);
          lordFighter.hp = Math.min(lordFighter.maxHp, (lordFighter.hp || lordFighter.maxHp) + 15);
        }
        adjustSatisfaction(state, 8, 'жертва на вівтар лат');
        var ckMsg = 'Бранця ' + cap.name + ' принесено в жертву на Вівтарі Лат (Лицар: +1 Бій, +4 HP, +8 Настрою)!';
        DG.Dynasty.addEventLog(state, ckMsg, 'dynasty');
        return { ok: true, message: ckMsg };
      }
      if (orig === 'witch') {
        list.splice(idx, 1);
        if ((state.armory || []).length < 48) state.armory.push('witch_elixir');
        if (state.resources) state.resources.witchBrew = (state.resources.witchBrew || 0) + 1;
        adjustSatisfaction(state, 6, 'ритуал Ковену');
        var wMsg = 'Відьма принесла ' + cap.name + ' у жертву болоту (+1 Відьомський еліксир, +1 Вариво, +6 Настрою)!';
        DG.Dynasty.addEventLog(state, wMsg, 'dynasty');
        return { ok: true, message: wMsg };
      }
      return { ok: false, message: 'Вівтар доступний лише Некроманту, Проклятому Лицарю або Відьмі.' };
    }

    var maxAct = getMaxLivingActiveSize(state);
    var livingAct = (state.roster || []).filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
    var activeFull = (state.roster || []).length >= getMaxActiveSize(state) || livingAct >= maxAct;
    var maxRes = getMaxLivingReserveSize(state);
    var livingRes = (state.reserve || []).filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
    var reserveFull = (state.reserve || []).length >= getMaxReserveSize(state) || livingRes >= maxRes;
    if (activeFull && reserveFull) {
      return { ok: false, message: 'У загоні та резерві немає вільних місць для живих бійців!' };
    }

    var ft = JSON.parse(JSON.stringify(tpl));
    ft.id = DG.Utils.nextId('ftr');

    if (mode === 'enslave') {
      list.splice(idx, 1);
      ft.isSlave = true;
      ft.isCaptive = false;
      ft.dailyWage = 0;
      ft.bio = generateFighterBio(ft);
      ensureFighterSchema(ft, Math.random);
      computeFighterCombatStats(ft, null);
      if (!activeFull) state.roster.push(ft);
      else state.reserve.push(ft);
      ensureFormationSlots(state);
      adjustSatisfaction(state, -5, 'поневолення бранця');
      var em = 'Полонений ' + ft.name + ' закований у раби (0 зол./д).';
      DG.Dynasty.addEventLog(state, em, 'normal');
      return { ok: true, message: em, fighter: ft };
    }

    // persuade (Завербувати)
    var needDays = Math.max(1, (cap.daysNeeded || 3) - (lordFighter && hasPerk(lordFighter, 'slaver_chains') ? 1 : 0));
    var ready = (cap.daysHeld || 0) >= needDays || eff.leadership >= 10;
    if (!ready) {
      if ((state.resources.gold || 0) < 25) {
        return { ok: false, message: 'Полонений ще не зламаний (утримуйте ' + Math.max(1, needDays - (cap.daysHeld || 0)) + ' дн.) або підкупіть за 25 зол.' };
      }
      state.resources.gold -= 25;
    }
    list.splice(idx, 1);
    ft.isSlave = false;
    ft.isCaptive = true;
    ft.role = ft.origRole || ft.role.replace(/^Полонений\s+/i, '') || 'Завербований боєць';
    ft.bio = generateCaptiveBio(ft) + ' Зрештою присягнув вашому прапору.';
    ensureFighterSchema(ft, Math.random);
    computeFighterCombatStats(ft, null);
    if (!activeFull) state.roster.push(ft);
    else state.reserve.push(ft);
    ensureFormationSlots(state);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var pm = 'Полонений ' + ft.name + ' присягнув вашому прапору й приєднався до загону!';
    DG.Dynasty.addEventLog(state, pm, 'good');
    return { ok: true, message: pm, fighter: ft };
  }

  function getDailyFoodUpkeep(state) {
    if (state && state.originId === 'vampire') return 0;
    if (state && state.originId === 'leshy' && state.party && state.party.camping && state.world && DG.World && DG.World.getTile) {
      var lt = DG.World.getTile(state.world, state.party.tileX, state.party.tileY);
      if (lt === 'FOREST') return 0;
    }
    function eaterWeight(f) {
      if (!f || f.isZombie || f.isUndead) return 0;
      return (f.race === 'orc' || f.foodUpkeepMult === 2) ? 2 : 1;
    }
    var activeEaters = (state && Array.isArray(state.roster) ? state.roster.reduce(function (s, f) { return s + eaterWeight(f); }, 0) : 1) +
      (state && Array.isArray(state.reserve) ? state.reserve.reduce(function (s, f) { return s + eaterWeight(f); }, 0) : 0) +
      (state && Array.isArray(state.dynastyPool) ? state.dynastyPool.reduce(function (s, f) { return s + eaterWeight(f); }, 0) : 0);
    var count = Math.max(0, activeEaters);
    if (count <= 0) return 0;
    var base = 0.14 + count * 0.06;
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { foodMult: 1 };
    return Number((base * (cMods.foodMult || 1)).toFixed(3));
  }

  function usesZeroFood(state) {
    if (!state) return false;
    if (state.originId === 'vampire') return true;
    return getDailyFoodUpkeep(state) <= 0.001;
  }

  function adjustSatisfaction(state, delta, reason) {
    if (!state || !state.party) return 70;
    if (typeof state.party.satisfaction !== 'number') state.party.satisfaction = 72;
    state.party.satisfaction = DG.Utils.clamp(state.party.satisfaction + delta, 0, 100);
    if (reason && delta <= -10) {
      DG.Dynasty.addEventLog(state, 'Невдоволення в таборі (' + reason + '): мораль загону ' + state.party.satisfaction + '%.', 'danger');
    }
    return state.party.satisfaction;
  }

    function getTrainingCenterRecruits(state, poi) {
    if (!state || !poi) return [];
    var monthKey = (state.date ? state.date.year * 12 + state.date.month : 0);
    if (poi._recruitCache && poi._recruitCache.training && poi._recruitCache.training.monthKey === monthKey) {
      poi._recruitCache.training.list = poi._recruitCache.training.list.filter(function (r) { return r && !r._hired; });
      return poi._recruitCache.training.list;
    }

    var seed = (state.date ? state.date.year * 89 + state.date.month * 17 : 101) + (poi.x || 1) * 7 + (poi.y || 1) * 13;
    var rng = DG.Utils.createRng(seed);
    var specsByPoi = {
      royal_academy: [
        { role: 'Лицар Академії', rank: 'veteran', level: 3, reqFame: 60, perks: ['colossus', 'shield_expert', 'weapon_mastery'], weapon: 'arming_sword', shield: 'kite_shield', armor: 'chainmail', helmet: 'barbute_helm', weaponAffinity: 'sword', hireCost: 270, dailyWage: 18, baseArch: { role: 'Лицар-гвардієць', rank: 'veteran', hp: 82, melee: 68, ranged: 34, def: 16, rdef: 10, resolve: 66, fat: 108, init: 100, cost: 270, wage: 18, weapon: 'arming_sword', shield: 'kite_shield', armor: 'chainmail', helmet: 'barbute_helm' } },
        { role: 'Алебардист Гарнізону', rank: 'veteran', level: 3, reqFame: 45, perks: ['brawny', 'rotation', 'weapon_mastery'], weapon: 'pike_lance', shield: null, armor: 'brigandine', helmet: 'kettle_helm', weaponAffinity: 'polearm', hireCost: 245, dailyWage: 16, baseArch: { role: 'Алебардист', rank: 'veteran', hp: 78, melee: 66, ranged: 32, def: 12, rdef: 8, resolve: 62, fat: 110, init: 98, cost: 245, wage: 16, weapon: 'pike_lance', shield: null, armor: 'brigandine', helmet: 'kettle_helm' } },
        { role: 'Арбалетник Ордену', rank: 'fighter', level: 2, reqFame: 30, perks: ['sharpshooter', 'fast_hands'], weapon: 'heavy_crossbow', shield: null, armor: 'leather_lamellar', helmet: 'kettle_helm', weaponAffinity: 'crossbow', hireCost: 205, dailyWage: 14, baseArch: { role: 'Арбалетник', rank: 'fighter', hp: 66, melee: 44, ranged: 67, def: 8, rdef: 14, resolve: 58, fat: 100, init: 106, cost: 205, wage: 14, weapon: 'heavy_crossbow', shield: null, armor: 'leather_lamellar', helmet: 'kettle_helm' } }
      ],
      kennel_falconry: [
        { role: 'Майстер-псар', rank: 'veteran', level: 3, reqFame: 45, perks: ['pathfinder', 'colossus', 'footwork'], weapon: 'war_spear', shield: 'buckler', armor: 'leather_lamellar', helmet: 'iron_nasal_helm', accessory: 'war_hound', weaponAffinity: 'spear', hireCost: 235, dailyWage: 14, baseArch: { role: 'Псар', rank: 'veteran', hp: 76, melee: 64, ranged: 46, def: 12, rdef: 10, resolve: 60, fat: 108, init: 108, cost: 235, wage: 14, weapon: 'war_spear', shield: 'buckler', armor: 'leather_lamellar', helmet: 'iron_nasal_helm' } },
        { role: 'Сокольник двору', rank: 'fighter', level: 2, reqFame: 25, perks: ['sharpshooter', 'dodge'], weapon: 'war_bow', shield: null, armor: 'padded_surcoat', helmet: 'padded_cap', accessory: 'war_falcon', weaponAffinity: 'bow', hireCost: 215, dailyWage: 13, baseArch: { role: 'Сокольник', rank: 'fighter', hp: 64, melee: 46, ranged: 66, def: 10, rdef: 14, resolve: 56, fat: 102, init: 116, cost: 215, wage: 13, weapon: 'war_bow', shield: null, armor: 'padded_surcoat', helmet: 'padded_cap' } },
        { role: 'Загонич вепрів', rank: 'fighter', level: 2, reqFame: 20, perks: ['brawny', 'backstabber'], weapon: 'war_axe', shield: 'kite_shield', armor: 'leather_lamellar', helmet: 'iron_nasal_helm', accessory: 'war_boar', weaponAffinity: 'axe', hireCost: 225, dailyWage: 13, baseArch: { role: 'Загонич', rank: 'fighter', hp: 74, melee: 62, ranged: 36, def: 11, rdef: 8, resolve: 58, fat: 108, init: 100, cost: 225, wage: 13, weapon: 'war_axe', shield: 'kite_shield', armor: 'leather_lamellar', helmet: 'iron_nasal_helm' } }
      ],
      ranger_camp: [
        { role: 'Слідопит-ветеран', rank: 'veteran', level: 4, reqFame: 75, perks: ['pathfinder', 'sharpshooter', 'dodge', 'nimble'], weapon: 'war_bow', shield: null, armor: 'leather_lamellar', helmet: 'padded_cap', weaponAffinity: 'bow', hireCost: 310, dailyWage: 17, baseArch: { role: 'Елітний слідопит', rank: 'veteran', hp: 72, melee: 56, ranged: 74, def: 13, rdef: 18, resolve: 64, fat: 110, init: 122, cost: 310, wage: 17, weapon: 'war_bow', shield: null, armor: 'leather_lamellar', helmet: 'padded_cap' } },
        { role: 'Ловець-єгер', rank: 'veteran', level: 3, reqFame: 40, perks: ['pathfinder', 'fast_hands', 'backstabber'], weapon: 'arming_sword', shield: null, armor: 'leather_lamellar', helmet: 'iron_nasal_helm', bag1: 'throwing_net', weaponAffinity: 'sword', hireCost: 230, dailyWage: 14, baseArch: { role: 'Єгер', rank: 'veteran', hp: 74, melee: 65, ranged: 58, def: 13, rdef: 12, resolve: 60, fat: 108, init: 115, cost: 230, wage: 14, weapon: 'arming_sword', shield: null, armor: 'leather_lamellar', helmet: 'iron_nasal_helm' } },
        { role: 'Гірський розвідник', rank: 'fighter', level: 2, reqFame: 20, perks: ['pathfinder', 'dodge'], weapon: 'war_spear', shield: 'buckler', armor: 'padded_surcoat', helmet: 'padded_cap', weaponAffinity: 'spear', hireCost: 175, dailyWage: 11, baseArch: { role: 'Розвідник', rank: 'fighter', hp: 66, melee: 60, ranged: 52, def: 12, rdef: 12, resolve: 56, fat: 106, init: 118, cost: 175, wage: 11, weapon: 'war_spear', shield: 'buckler', armor: 'padded_surcoat', helmet: 'padded_cap' } }
      ]
    };

    var specs = specsByPoi[poi.type] || specsByPoi.royal_academy;
    var list = specs.map(function (sp) {
      var rec = createMercenaryFromArch(sp.baseArch, rng);
      rec.role = sp.role;
      rec.rank = sp.rank;
      rec.level = sp.level;
      rec.reqFame = sp.reqFame || 0;
      rec.hireCost = sp.hireCost;
      rec.dailyWage = sp.dailyWage;
      rec.weaponAffinity = sp.weaponAffinity || rec.weaponAffinity;
      rec.perks = sp.perks.filter(function (pk) { return Boolean(DG.Data.PERKS && DG.Data.PERKS[pk]); });
      if (sp.accessory) rec.equipment.accessory = sp.accessory;
      if (sp.bag1) rec.equipment.bag1 = sp.bag1;
      if (rec.baseCombat) {
        rec.baseCombat.hp += (sp.level - 1) * 5;
        rec.baseCombat.melee += (sp.level - 1) * 3;
        rec.baseCombat.ranged += (sp.level - 1) * 3;
      }
      rec.isEliteCenterRecruit = true;
      rec.bio = 'Вишколений у «' + poi.name + '» боєць (' + sp.level + '-й рів.) із готовими бойовими навичками.';
      computeFighterCombatStats(rec, null);
      rec.hp = rec.maxHp;
      rec.formationRow = (rec.rangedSkill > rec.meleeSkill) ? 'back' : 'front';
      return rec;
    });

    if (!poi._recruitCache || typeof poi._recruitCache !== 'object') poi._recruitCache = {};
    poi._recruitCache.training = { monthKey: monthKey, list: list };
    return list;
  }

  function trainFighterAtAcademy(state, fighterId, poi) {
    if (!state || !poi) return { ok: false, message: 'Локація недоступна.' };
    var ref = findFighterInWarband(state, fighterId);
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (f.isZombie || f.isUndead) return { ok: false, message: 'Мертвих неможливо навчати у військовій академії.' };
    var monthKey = (state.date ? state.date.year * 12 + state.date.month : 0);
    if (!poi._trainedFighters || poi._trainedFightersMonth !== monthKey) {
      poi._trainedFighters = {};
      poi._trainedFightersMonth = monthKey;
    }
    if (poi._trainedFighters[f.id]) {
      return { ok: false, message: f.name + ' уже пройшов стройовий вишкіл цього місяця.' };
    }
    var cost = 90;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота для інтенсивного вишколу.' };
    }
    state.resources.gold -= cost;
    poi._trainedFighters[f.id] = true;
    var lvlRes = grantXpAndLevelUp(state, f, 125);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = f.name + ' пройшов вишкіл у «' + poi.name + '» (+125 XP' + (lvlRes && lvlRes.leveledUp ? ', рівень ' + f.level + '!' : '') + ').';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg, fighter: f };
  }

  function getFactionAccess(state, poi) {
    if (!state || !poi) return { access: 'open', reason: '', canTrade: true, canRecruit: true, canDuel: false, canStorm: false };
    var o = state.originId || 'noble';
    var curseChk = hasCursedInParty(state);
    var trophies = state.trophies || {};
    var rels = state.factionRelations || {};
    var fame = (state.resources && state.resources.fame) || 0;

    if (poi.type === 'dwarf_citadel') {
      var darkUndead = o === 'necromancer' || o === 'vampire' || o === 'witch';
      var hasOrcTrophies = (trophies.monster_fang || 0) >= 2;
      if (darkUndead && !curseChk.disguised && !hasOrcTrophies) {
        return {
          access: 'blocked',
          reason: 'Варта Карак-Думу не пропускає проклятих без Плаща маскування [P] або 2+ трофеїв Ікол монстрів/орків!',
          canTrade: false, canRecruit: false, canDuel: false, canStorm: false
        };
      }
      return {
        access: 'open',
        reason: hasOrcTrophies ? 'Клани цінують ваші бойові трофеї проти зеленошкірих!' : 'Ворота підгірної цитаделі відчинені для поважних гостей.',
        canTrade: true, canRecruit: true, canDuel: false, canStorm: false
      };
    }

    if (poi.type === 'elven_sanctuary') {
      if (o === 'necromancer' || o === 'vampire') {
        return {
          access: 'hostile',
          reason: 'Вартові Гаю оголосили нежить осквернителями пралісу — вхід закритий!',
          canTrade: false, canRecruit: false, canDuel: false, canStorm: false
        };
      }
      var elfAlly = o === 'leshy' || o === 'werewolf' || o === 'witch' || (rels.elf || 0) >= 30;
      if (elfAlly || fame >= 80 || poi.forestContractDone) {
        return {
          access: 'open',
          reason: elfAlly ? 'Природний союз: Ельфи вітають дітей і вартових лісу!' : 'Ваша слава відчинила шлях до таємного святилища.',
          canTrade: true, canRecruit: true, canDuel: false, canStorm: false
        };
      }
      return {
        access: 'locked',
        reason: 'Древні ельфи не пускають чужинців без Слави >= 80 або виконаного лісового контракту.',
        canTrade: false, canRecruit: false, canDuel: false, canStorm: false
      };
    }

    if (poi.type === 'orc_stronghold') {
      if (poi.orcDuelWon) {
        return {
          access: 'open',
          reason: 'Ви здолали Вождя в ритуальному поєдинку — клан визнає вашу силу та відкрив ринок!',
          canTrade: true, canRecruit: true, canDuel: false, canStorm: false
        };
      }
      var hasDwarf = (state.roster || []).concat(state.reserve || []).some(function (f) { return f && f.race === 'dwarf'; });
      if (o === 'noble' || o === 'dhampir' || hasDwarf) {
        return {
          access: 'hostile',
          reason: 'Воїни Кривавого Ікла шаленіють при вигляді знаті, дампірів та дварфів!',
          canTrade: false, canRecruit: false, canDuel: false, canStorm: true
        };
      }
      if (o === 'cursed_knight' || o === 'deserters' || o === 'werewolf' || o === 'ulfhednar') {
        return {
          access: 'duel_only',
          reason: 'Орки пустять вас у фортецю лише після перемоги над Вождем у ритуальному поєдинку!',
          canTrade: false, canRecruit: false, canDuel: true, canStorm: true
        };
      }
      return {
        access: 'hostile',
        reason: 'Зеленошкірі вимагають поєдинку честі або готуються до бою.',
        canTrade: false, canRecruit: false, canDuel: true, canStorm: true
      };
    }

    if (poi.type === 'cursed_haven') {
      var darkFriendly = o === 'vampire' || o === 'necromancer' || o === 'witch' || o === 'cursed_knight' || o === 'plague_doctor';
      if (darkFriendly) {
        return {
          access: 'open',
          reason: 'Рідна підземна гавань Темряви: маскування не потрібне, Інквізиція сюди не сягає.',
          canTrade: true, canRecruit: true, canDuel: false, canStorm: false
        };
      }
      return {
        access: 'hostile',
        reason: 'Кубло Проклятих (Рів. 3)! Світлі загони та Дампіри можуть узяти притулок штурмом за нагороду Ордену.',
        canTrade: false, canRecruit: false, canDuel: false, canStorm: true
      };
    }

    return { access: 'open', reason: '', canTrade: true, canRecruit: true, canDuel: false, canStorm: false };
  }

  function applyRunicForge(state, fighterId, mode) {
    if (!state || !state.resources) return { ok: false, message: 'Немає стану гри.' };
    var ref = findFighterInWarband(state, fighterId);
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    if (!state.trophies) state.trophies = { wolf_pelt: 0, cursed_bone: 0, monster_fang: 0 };
    var goldCost = mode === 'weapon' ? 160 : 140;
    if ((state.resources.gold || 0) < goldCost) {
      return { ok: false, message: 'Потрібно ' + goldCost + ' золота для рунного кування.' };
    }
    var fangCnt = state.trophies.monster_fang || 0;
    var peltCnt = state.trophies.wolf_pelt || 0;
    if (fangCnt + peltCnt < 2) {
      return { ok: false, message: 'Потрібно 2 трофеї (ікла монстрів або шкури вовків).' };
    }
    if (mode === 'weapon' && f.runicWeaponBonus) {
      return { ok: false, message: 'Зброя ' + f.name + ' вже загартована рунами (+15% шкоди).' };
    }

    state.resources.gold -= goldCost;
    var need = 2;
    var takeFang = Math.min(fangCnt, need);
    state.trophies.monster_fang = fangCnt - takeFang;
    need -= takeFang;
    if (need > 0) state.trophies.wolf_pelt = Math.max(0, peltCnt - need);

    if (mode === 'weapon') {
      f.runicWeaponBonus = true;
      DG.Dynasty.addEventLog(state, 'Рунна кузня: зброя бійця '+ f.name + ' загартована (+15% шкоди назавжди)!', 'good');
      return { ok: true, message: 'Рунні майстри викували клинок для ' + f.name + ' (+15% шкоди)!' };
    }
    f.runicArmorBonus = (f.runicArmorBonus || 0) + 25;
    computeFighterCombatStats(f, null);
    DG.Dynasty.addEventLog(state, 'Рунна кузня: лати '+ f.name + ' укріплено (+25 броні корпусу назавжди)!', 'good');
    return { ok: true, message: 'Обладунки ' + f.name + ' посилено рунами (+25 броні)!' };
  }

  function useElvenSpring(state) {
    if (!state || !state.resources) return { ok: false, message: 'Немає стану.' };
    var o = state.originId || 'noble';
    var isAlly = o === 'leshy' || o === 'werewolf' || o === 'witch' || ((state.factionRelations && state.factionRelations.elf) || 0) >= 30;
    var cost = isAlly ? 0 : 35;
    if ((state.resources.gold || 0) < cost) return { ok: false, message: 'Потрібно ' + cost + ' золота пожертви Джерелу.' };
    state.resources.gold -= cost;

    var curedInjuries = 0;
    (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).forEach(function (f) {
      if (!f || f.isZombie || f.isUndead) return;
      if (Array.isArray(f.injuries) && f.injuries.length > 0) {
        f.injuries.pop();
        curedInjuries += 1;
      }
      f.weaknessDays = 0;
      f.stomachSicknessDays = 0;
      f.nextBattleFatigueBonus = 0;
      computeFighterCombatStats(f, f.isLord ? state.characters[state.dynasty.currentLordId] : null);
      f.hp = f.maxHp;
    });
    if (state.characters) {
      Object.keys(state.characters).forEach(function (cid) {
        var ch = state.characters[cid];
        if (!ch || ch.alive === false) return;
        ch.health = ch.maxHealth || ch.health;
        if (Array.isArray(ch.injuries) && ch.injuries.length > 0) ch.injuries.pop();
      });
    }
    if (DG.Audio) DG.Audio.playSfx('heal');
    DG.Dynasty.addEventLog(state, 'Джерело Вічного Листя повністю зцілило загін'+ (curedInjuries ? ' та вилікувало '+ curedInjuries + ' бойових травм!' : '!'), 'good');
    return { ok: true, curedInjuries: curedInjuries, message: 'Усі живі бійці повністю зцілені' + (curedInjuries ? ' (-' + curedInjuries + ' травм)!' : '!') };
  }

  function hireOrcWithBarter(state, recruit, payMode, opts) {
    if (!state || !recruit) return { ok: false, message: 'Немає рекрута.' };
    var isInstanceRecruit = Boolean(recruit.id || (opts && opts.location));
    if (isInstanceRecruit && recruit._hired) return { ok: false, message: 'Цього бійця вже найнято!' };
    if ((state.roster || []).length >= getMaxLivingActiveSize(state) && (state.reserve || []).length >= getMaxLivingReserveSize(state)) {
      return { ok: false, message: 'У загоні й резерві немає місця!' };
    }
    var cost = recruit.hireCost || 100;
    if (payMode === 'food') {
      var foodCost = Math.max(25, Math.round(cost * 0.65));
      if ((state.resources.food || 0) < foodCost) return { ok: false, message: 'Потрібно ' + foodCost + ' провіанту.' };
      state.resources.food -= foodCost;
    } else if (payMode === 'captive') {
      if (!Array.isArray(state.captives) || state.captives.length < 1) {
        return { ok: false, message: 'У вашому обозі немає жодного полоненого для обміну!' };
      }
      state.captives.shift();
    } else {
      if ((state.resources.gold || 0) < cost) return { ok: false, message: 'Потрібно ' + cost + ' золота.' };
      state.resources.gold -= cost;
    }

    if (isInstanceRecruit) recruit._hired = true;
    if (isInstanceRecruit && typeof markUniqueHeroSpawned === 'function' && recruit.uniqueHeroKey) {
      markUniqueHeroSpawned(state, recruit.uniqueHeroKey);
    }
    if (opts && opts.location) {
      removeRecruitFromLocation(opts.location, opts.poolKey || null, recruit.id);
    }
    var cloned = JSON.parse(JSON.stringify(recruit));
    delete cloned._hired;
    cloned.id = DG.Utils.nextId('ftr');
    if ((state.roster || []).length < getMaxLivingActiveSize(state)) {
      state.roster.push(cloned);
    } else {
      state.reserve.push(cloned);
    }
    if (DG.Audio) DG.Audio.playSfx('coins');
    DG.Dynasty.addEventLog(state, 'Клан орків приєднав бійця: '+ cloned.name + '('+ cloned.role + ')!', 'good');
    return { ok: true, fighter: cloned, message: 'Найнято: ' + cloned.name + ' (' + cloned.role + ')!' };
  }

  function buyCursedHavenBlood(state) {
    if (!state || !state.resources) return { ok: false, message: 'Немає стану.' };
    var cost = 65;
    if ((state.resources.gold || 0) < cost) return { ok: false, message: 'Потрібно 65 золота за флакони з Кров\'ю.' };
    state.resources.gold -= cost;
    var gained = (DG.World && DG.World.addBlood) ? DG.World.addBlood(state, 45) : 45;
    if (state.characters && state.dynasty && state.characters[state.dynasty.currentLordId]) {
      state.characters[state.dynasty.currentLordId].bloodTorpor = false;
    }
    if (DG.Audio) DG.Audio.playSfx('coins');
    DG.Dynasty.addEventLog(state, 'Кривавий ринок: куплено флакони Крові (+'+ gained + 'Крові за 65 зол.).', 'good');
    return { ok: true, gained: gained, message: 'Запаси Крові поповнено (+' + gained + ')!' };
  }

  function auctionPrisonerAtHaven(state, source, id) {
    if (!state) return { ok: false, message: 'Немає стану.' };
    if (source === 'dungeon') {
      var dIdx = (state.dungeon || []).findIndex(function (p) { return p.id === id; });
      if (dIdx === -1) return { ok: false, message: 'В\'язня не знайдено.' };
      var p = state.dungeon.splice(dIdx, 1)[0];
      var sumD = Math.max(120, Math.round((p.ransomGold || 180) * 1.15));
      state.resources.gold += sumD;
      if (DG.Audio) DG.Audio.playSfx('coins');
      DG.Dynasty.addEventLog(state, 'Аукціон невільників: бранця «'+ p.name + '» продано миттєво за +'+ sumD + ' золота!', 'good');
      return { ok: true, gold: sumD, message: 'Продано «' + p.name + '» за +' + sumD + ' золота!' };
    }
    var cIdx = (state.captives || []).findIndex(function (c) { return c.id === id; });
    if (cIdx === -1) return { ok: false, message: 'Полоненого не знайдено.' };
    var cap = state.captives[cIdx];
    var sumC = Math.round(getCaptiveSellPrice(state, cap) * 1.15);
    state.captives.splice(cIdx, 1);
    state.resources.gold += sumC;
    if (DG.Audio) DG.Audio.playSfx('coins');
    DG.Dynasty.addEventLog(state, 'Аукціон невільників: полоненого «' + (cap ? cap.name : 'бранець') + '» продано за +' + sumC + ' золота!', 'good');
    return { ok: true, gold: sumC, message: 'Продано за +' + sumC + ' золота!' };
  }

  function checkSatisfactionMutiny(state, rng) {
    if (!state || !state.party) return { mutiny: false };
    var r = rng || Math.random;
    var sat = typeof state.party.satisfaction === 'number' ? state.party.satisfaction : 72;
    if (sat > 22) return { mutiny: false };
    var mercs = (state.roster || []).concat(state.reserve || []).filter(function (f) {
      return f && !f.isLord && !isDynastyMember(f) &&
        !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal && !f.isSlave && !f.isThrall;
    });
    if (!mercs.length) return { mutiny: false };
    if (r() < 0.35) {
      var deserter = mercs[mercs.length - 1];
      dismissFighter(state, deserter.id);
      state.party.satisfaction = DG.Utils.clamp(sat + 15, 0, 100);
      var msg = 'ДЕЗЕРТИРСТВО! Незадоволений '+ deserter.name + ' покинув загін через заборгованість та брак перемог!';
      DG.Dynasty.addEventLog(state, msg, 'danger');
      return { mutiny: true, message: msg, deserterName: deserter.name };
    }
    return { mutiny: false };
  }

  function infectFighter(state, fighterId, type) {
    var ref = findFighterInWarband(state, fighterId);
    if (!ref || !ref.fighter) return { ok: false, message: 'Бійця не знайдено.' };
    var f = ref.fighter;
    ensureFighterSchema(f);
    if (f.isZombie || f.isUndead || f.isWolf || f.isAnimal || f.specialClass === 'leshy' || f.specialClass === 'dhampir') {
      return { ok: false, message: 'Природа цього бійця стійка до прокляття крові.' };
    }
    if (f.curse || f.infection) return { ok: false, message: 'Боєць вже несе прокляття в крові.' };
    var infType = type === 'sanguis_noctis' ? 'sanguis_noctis' : 'lycanthropy';
    f.infection = { type: infType, daysLeft: 7 };
    var ch = null;
    if (f.isLord && state.dynasty) ch = state.characters[state.dynasty.currentLordId];
    else if (f.charId) ch = state.characters[f.charId];
    if (ch) ch.infection = { type: infType, daysLeft: 7 };
    var diseaseName = infType === 'sanguis_noctis' ? 'Багряна Чума (Вампіризм)' : 'Звірина Кров (Лікантропія)';
    DG.Dynasty.addEventLog(state, ' '+ f.name + ' заражений хворобою «'+ diseaseName + '»! Вилікуйте у Вежі Мейстера за 7 днів!', 'danger');
    return { ok: true, fighter: f, infection: f.infection };
  }

  function transformCursedFighter(state, fighter) {
    if (!fighter || !fighter.infection) return false;
    ensureFighterSchema(fighter);
    var infType = fighter.infection.type;
    var curseId = infType === 'sanguis_noctis' ? 'vampire' : 'werewolf';
    fighter.infection = null;
    fighter.curse = curseId;
    if (curseId === 'vampire') fighter.isVampire = true;
    if (curseId === 'werewolf') fighter.isWerewolf = true;

    var ch = null;
    if (fighter.isLord && state.dynasty) ch = state.characters[state.dynasty.currentLordId];
    else if (fighter.charId) ch = state.characters[fighter.charId];
    if (ch) {
      ch.infection = null;
      ch.curse = curseId;
    }

    computeFighterCombatStats(fighter, ch);
    var msg = curseId === 'vampire'
      ? (' '+ fighter.name + ' не встиг зцілитися за 7 днів і став Вампіром (Безсмертний вночі, та горить на сонці)!')
      : (' '+ fighter.name + ' перетворився на Вовкулаку (Звірина лють і регенерація в бою)!');
    DG.Dynasty.addEventLog(state, msg, 'danger');
    if (curseId === 'werewolf') enforceWerewolfCap(state, fighter.id);
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state);
    return true;
  }

  function tickDailyInfections(state) {
    if (!state) return [];
    var transformed = [];
    var pool = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    pool.forEach(function (f) {
      if (!f || !f.infection || !f.infection.type) return;
      f.infection.daysLeft = Math.max(0, (f.infection.daysLeft || 7) - 1);
      var ch = (f.isLord && state.dynasty) ? state.characters[state.dynasty.currentLordId] : (f.charId ? state.characters[f.charId] : null);
      if (ch && ch.infection) ch.infection.daysLeft = f.infection.daysLeft;
      if (f.infection.daysLeft <= 0) {
        if (transformCursedFighter(state, f)) transformed.push(f);
      }
    });
    return transformed;
  }

  var DARK_ORIGIN_IDS = ['necromancer', 'vampire', 'werewolf', 'witch', 'cursed_knight', 'leshy'];
  var DARK_SPECIAL_CLASSES = ['vampire', 'werewolf', 'necromancer', 'witch', 'cursed_knight', 'leshy', 'zombie'];

  function hasCursedInParty(state) {
    if (state && state.originId === 'dhampir') {
      return { hasCursed: false, cursedFighters: [], disguised: true, orderProtected: true };
    }
    var combined = (state && Array.isArray(state.roster) ? state.roster : [])
      .concat(state && Array.isArray(state.reserve) ? state.reserve : [])
      .concat(state && Array.isArray(state.dynastyPool) ? state.dynastyPool : []);
    var list = combined.filter(function (f) {
      return f && (
        f.curse === 'vampire' ||
        f.curse === 'werewolf' ||
        f.isVampire ||
        f.isWerewolf ||
        f.isNecromancer ||
        f.isWitch ||
        f.isZombie ||
        f.isUndead ||
        f.isThrall ||
        DARK_SPECIAL_CLASSES.indexOf(f.specialClass) !== -1
      );
    });
    return {
      hasCursed: list.length > 0 || Boolean(state && DARK_ORIGIN_IDS.indexOf(state.originId) !== -1),
      cursedFighters: list,
      disguised: Boolean(state && state.world && state.world.curseDisguised)
    };
  }

  function toggleCurseDisguise(state) {
    if (!state || !state.world) return false;
    state.world.curseDisguised = !state.world.curseDisguised;
    DG.Dynasty.addEventLog(
      state,
      state.world.curseDisguised
        ? 'Прокляті воїни одягли темні плащі з каптурами (вхід у міста безпечний, швидкість маршу -15%).'
        : 'Прокляті воїни зняли плащі-маскування — рух загону відновлено, та вдень у містах небезпечно!',
      'normal'
    );
    return state.world.curseDisguised;
  }

  function areShieldbrothers(fA, fB) {
    if (!fA || !fB || fA.id === fB.id) return false;
    return Array.isArray(fA.bondIds) && fA.bondIds.indexOf(fB.id) !== -1;
  }

  function addBondProgress(state, idA, idB, delta) {
    if (!state || !idA || !idB || idA === idB) return { bonded: false, progress: 0 };
    var rA = findFighterInWarband(state, idA);
    var rB = findFighterInWarband(state, idB);
    if (!rA || !rB || !rA.fighter || !rB.fighter) return { bonded: false, progress: 0 };
    var fA = rA.fighter;
    var fB = rB.fighter;
    ensureFighterSchema(fA);
    ensureFighterSchema(fB);

    if (areShieldbrothers(fA, fB)) {
      return { bonded: true, progress: 5 };
    }
    if (fA.isZombie || fB.isZombie) {
      return { bonded: false, progress: 0 };
    }
    var add = Math.max(1, delta || 1);
    fA.bondProgress[idB] = (fA.bondProgress[idB] || 0) + add;
    fB.bondProgress[idA] = (fB.bondProgress[idA] || 0) + add;
    var p = Math.min(fA.bondProgress[idB], fB.bondProgress[idA]);

    if (p >= 5 && fA.bondIds.length < 2 && fB.bondIds.length < 2) {
      fA.bondIds.push(idB);
      fB.bondIds.push(idA);
      DG.Dynasty.addEventLog(state, ' '+ fA.name + ' та '+ fB.name + ' пройшли кров і вогонь пліч-о-пліч та стали Побратимами (+6 Захисту, +10 Рішучості поруч)!', 'good');
      return { bonded: true, newlyBonded: true, progress: p };
    }
    return { bonded: false, newlyBonded: false, progress: p };
  }

  var NAMED_WEAPON_BONUSES = {
    crit: { key: 'crit', name: 'Смертоносна гострота', desc: '+5% шанс криту (×1.5 шкоди)', critBonus: 0.05 },
    fear_aura: { key: 'fear_aura', name: 'Аура Жаху', desc: 'Знижує Захист сусідніх ворогів (-5) та лякає при ударі', fearAura: true },
    lifesteal: { key: 'lifesteal', name: 'Жага Крові', desc: 'Вампіризм: лікує 15% від завданої HP-шкоди', lifestealBonus: 0.15 }
  };

  var NAMED_WEAPON_TITLES = [
    'Кровопивця',
    'Гроза Лордів',
    'Згуба Тиранів',
    'Клинок Слави',
    'Смертонос',
    'Нещадний Страж'
  ];

  function registerNamedItem(state, desc) {
    if (!desc || !desc.id) return null;
    if (state) {
      if (!state.namedItems || typeof state.namedItems !== 'object') state.namedItems = {};
      state.namedItems[desc.id] = Object.assign({}, desc);
    }
    if (DG.Data && DG.Data.ITEMS) {
      var base = (desc.baseId && DG.Data.ITEMS[desc.baseId]) ? DG.Data.ITEMS[desc.baseId] : null;
      DG.Data.ITEMS[desc.id] = Object.assign({}, base || {}, desc, {
        isNamed: true
      });
    }
    return desc;
  }

  function hydrateNamedItems(state) {
    if (!state || !state.namedItems || typeof state.namedItems !== 'object') return 0;
    var count = 0;
    Object.keys(state.namedItems).forEach(function (nid) {
      var desc = state.namedItems[nid];
      if (desc && desc.id) {
        registerNamedItem(null, desc);
        count += 1;
      }
    });
    return count;
  }

  function awakenNamedWeapon(state, fighter, weaponId, rng) {
    if (!state || !fighter || !weaponId || !DG.Data || !DG.Data.ITEMS) return null;
    var baseDef = DG.Data.ITEMS[weaponId];
    if (!baseDef || baseDef.slot !== 'weapon' || baseDef.isNamed || baseDef.isRelic || baseDef.isFamed || baseDef.isNatural || baseDef.isSiegeRam) {
      return null;
    }
    var r = rng || Math.random;
    var bonusKeys = Object.keys(NAMED_WEAPON_BONUSES);
    var bonusKey = DG.Utils.pick(bonusKeys, r) || 'crit';
    var bonusDef = NAMED_WEAPON_BONUSES[bonusKey];
    var titlePrefix = DG.Utils.pick(NAMED_WEAPON_TITLES, r) || 'Кровопивця';
    var rankTitle = fighter.isLord ? 'Лорда' : 'Капітана';
    var shortName = (fighter.name || 'Воїна').split(' ')[0];
    var namedId = 'named_wp_' + DG.Utils.nextId('item');
    var hist = (fighter.weaponHistory && fighter.weaponHistory[weaponId]) || { battles: 15, kills: 1, lordOrBossKills: 1 };

    var desc = {
      id: namedId,
      baseId: weaponId,
      baseName: baseDef.name,
      name: '«' + titlePrefix + ' ' + rankTitle + ' ' + shortName + '»',
      slot: 'weapon',
      weaponClass: baseDef.weaponClass || 'sword',
      tier: Math.max(baseDef.tier || 1, 2),
      minDmg: (baseDef.minDmg || 16) + 3,
      maxDmg: (baseDef.maxDmg || 26) + 5,
      armorMult: baseDef.armorMult || 1.0,
      pierce: baseDef.pierce || 0.25,
      apCost: baseDef.apCost || 4,
      fatCost: baseDef.fatCost || 10,
      maxFatPenalty: Math.max(1, (baseDef.maxFatPenalty || 3) - 1),
      twoHanded: Boolean(baseDef.twoHanded),
      isRanged: Boolean(baseDef.isRanged),
      range: baseDef.range || 1,
      needsReload: Boolean(baseDef.needsReload),
      reloadAp: baseDef.reloadAp || 0,
      reloadFat: baseDef.reloadFat || 0,
      isSilver: Boolean(baseDef.isSilver),
      hitBonus: (baseDef.hitBonus || 4) + 4,
      price: Math.round((baseDef.price || 100) * 3.2),
      visual: baseDef.visual || 'sword',
      isNamed: true,
      namedBonus: bonusKey,
      namedBonusName: bonusDef.name,
      namedBonusDesc: bonusDef.desc,
      critBonus: bonusDef.critBonus || 0,
      fearAura: Boolean(bonusDef.fearAura),
      lifestealBonus: bonusDef.lifestealBonus || 0,
      battlesSurvived: hist.battles || 15,
      totalKills: hist.kills || 0,
      lordKills: hist.lordOrBossKills || 1,
      originalOwnerName: fighter.name,
      isHeirloom: Boolean(fighter.isLord),
      generationsHeld: 1,
      awakenedYear: state.date ? state.date.year : 1142,
      desc: 'Колишній «' + baseDef.name + '», загартований у ' + (hist.battles || 15) + ' битвах. Бонус: ' + bonusDef.name + ' (' + bonusDef.desc + ').'
    };

    registerNamedItem(state, desc);
    if (fighter.equipment && fighter.equipment.weapon === weaponId) {
      fighter.equipment.weapon = desc.id;
    }
    if (fighter.weaponHistory) {
      fighter.weaponHistory[desc.id] = { battles: hist.battles, kills: hist.kills, lordOrBossKills: hist.lordOrBossKills };
    }
    if (state.resources) state.resources.fame = (state.resources.fame || 0) + 35;
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(
        state,
        'ПРОБУДЖЕННЯ ІМЕННОЇ ЗБРОЇ! «'+ baseDef.name + '» у руках '+ fighter.name + ' пережив '+ (hist.battles || 15) + ' битв і став легендою: '+ desc.name + '('+ bonusDef.name + ': '+ bonusDef.desc + ', +35 Слави)!',
        'dynasty'
      );
    }
    return desc;
  }

  function recordWeaponBattleHistory(state, fighter, battleMeta, rng) {
    if (!state || !fighter || !fighter.equipment || !fighter.equipment.weapon) return null;
    var wpId = fighter.equipment.weapon;
    var wDef = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[wpId] : null;
    if (!wDef || wDef.isNatural || wDef.isSiegeRam) return null;
    if (!fighter.weaponHistory || typeof fighter.weaponHistory !== 'object') fighter.weaponHistory = {};
    if (!fighter.weaponHistory[wpId]) {
      fighter.weaponHistory[wpId] = { battles: 0, kills: 0, lordOrBossKills: 0 };
    }
    var hist = fighter.weaponHistory[wpId];
    var meta = battleMeta || {};
    hist.battles = (hist.battles || 0) + 1;
    hist.kills = (hist.kills || 0) + (meta.kills || 0);
    hist.lordOrBossKills = (hist.lordOrBossKills || 0) + (meta.lordOrBossKills || 0);

    if (wDef.isNamed && state.namedItems && state.namedItems[wpId]) {
      state.namedItems[wpId].battlesSurvived = (state.namedItems[wpId].battlesSurvived || 0) + 1;
      state.namedItems[wpId].totalKills = (state.namedItems[wpId].totalKills || 0) + (meta.kills || 0);
      state.namedItems[wpId].lordKills = (state.namedItems[wpId].lordKills || 0) + (meta.lordOrBossKills || 0);
      registerNamedItem(state, state.namedItems[wpId]);
      return null;
    }

    if (!wDef.isRelic && !wDef.isNamed && !wDef.isFamed && hist.battles >= 15 && hist.lordOrBossKills >= 1) {
      return awakenNamedWeapon(state, fighter, wpId, rng);
    }
    return null;
  }

  DG.Roster = {
    NAMED_WEAPON_BONUSES: NAMED_WEAPON_BONUSES,
    registerNamedItem: registerNamedItem,
    hydrateNamedItems: hydrateNamedItems,
    awakenNamedWeapon: awakenNamedWeapon,
    recordWeaponBattleHistory: recordWeaponBattleHistory,
    MAX_ACTIVE_SIZE: MAX_ACTIVE_SIZE,
    MAX_WEREWOLVES: MAX_WEREWOLVES,
    isUlfhednarHeavyArmored: isUlfhednarHeavyArmored,
    getMaxLivingActiveSize: getMaxLivingActiveSize,
    getMaxLivingReserveSize: getMaxLivingReserveSize,
    countWarbandZombies: countWarbandZombies,
    getZombieCap: getZombieCap,
    getMaxActiveSize: getMaxActiveSize,
    getMaxReserveSize: getMaxReserveSize,
    generateAppearance: generateAppearance,
    getPerkDef: getPerkDef,
    countWarbandWerewolves: countWarbandWerewolves,
    enforceWerewolfCap: enforceWerewolfCap,
    createRisenZombieFighter: createRisenZombieFighter,
    generateFighterBio: generateFighterBio,
    ensureFormationSlots: ensureFormationSlots,
    getFormationRowSize: getFormationRowSize,
    setFighterFormationSlot: setFighterFormationSlot,
    generateSlavesForLocation: generateSlavesForLocation,
    checkSlaveEscape: checkSlaveEscape,
    ensureCaptivesSchema: ensureCaptivesSchema,
    getMaxCaptives: getMaxCaptives,
    upgradeWagonCages: upgradeWagonCages,
    getCaptiveSellPrice: getCaptiveSellPrice,
    addCaptive: addCaptive,
    recruitCaptive: recruitCaptive,
    performCaptiveAction: performCaptiveAction,
    adjustSatisfaction: adjustSatisfaction,
    checkSatisfactionMutiny: checkSatisfactionMutiny,
    getFactionAccess: getFactionAccess,
    applyRunicForge: applyRunicForge,
    useElvenSpring: useElvenSpring,
    hireOrcWithBarter: hireOrcWithBarter,
    buyCursedHavenBlood: buyCursedHavenBlood,
    auctionPrisonerAtHaven: auctionPrisonerAtHaven,
    MAX_ROSTER_SIZE: MAX_ROSTER_SIZE,
    MAX_RESERVE_SIZE: MAX_RESERVE_SIZE,
    MAX_DYNASTY_SIZE: MAX_DYNASTY_SIZE,
    HIDDEN_DARK_EXILE_CHANCE: HIDDEN_DARK_EXILE_CHANCE,
    UNIQUE_HERO_CLASSES: UNIQUE_HERO_CLASSES,
    getUniqueHeroKey: getUniqueHeroKey,
    isUniqueHeroSpawned: isUniqueHeroSpawned,
    markUniqueHeroSpawned: markUniqueHeroSpawned,
    TALENT_KEYS: TALENT_KEYS,
    isDynastyMember: isDynastyMember,
    hasPerk: hasPerk,
    findFighterInWarband: findFighterInWarband,
    ensureFighterSchema: ensureFighterSchema,
    ensureWarbandSchema: ensureWarbandSchema,
    getEffectiveStats: getEffectiveStats,
    computeFighterCombatStats: computeFighterCombatStats,
    syncLordFighter: syncLordFighter,
    createInitialWarband: createInitialWarband,
    createMercenaryFromArch: createMercenaryFromArch,
    generateRecruitsForLocation: generateRecruitsForLocation,
    generateCursedRecruits: generateCursedRecruits,
    getLocationRecruits: getLocationRecruits,
    removeRecruitFromLocation: removeRecruitFromLocation,
    infectFighter: infectFighter,
    transformCursedFighter: transformCursedFighter,
    tickDailyInfections: tickDailyInfections,
    hasCursedInParty: hasCursedInParty,
    toggleCurseDisguise: toggleCurseDisguise,
    areShieldbrothers: areShieldbrothers,
    addBondProgress: addBondProgress,
    hireFighter: hireFighter,
    dismissFighter: dismissFighter,
    moveFighter: moveFighter,
    swapFighterSlots: swapFighterSlots,
    getEligibleRelativesForDynasty: getEligibleRelativesForDynasty,
    getEligibleHeirsForReserve: getEligibleHeirsForReserve,
    enlistRelativeToDynasty: enlistRelativeToDynasty,
    enlistHeirToReserve: enlistHeirToReserve,
    canUnlockPerk: canUnlockPerk,
    unlockPerk: unlockPerk,
    equipItem: equipItem,
    unequipItem: unequipItem,
    isCompanionItem: isCompanionItem,
    getItemSellPrice: getItemSellPrice,
    sellArmoryItem: sellArmoryItem,
    getTrainingCenterRecruits: getTrainingCenterRecruits,
    trainFighterAtAcademy: trainFighterAtAcademy,
    applyPermanentInjury: applyPermanentInjury,
    grantXpAndLevelUp: grantXpAndLevelUp,
    healWarbandDaily: healWarbandDaily,
    getArmorTotals: getArmorTotals,
    getDailyWages: getDailyWages,
    getDailyFoodUpkeep: getDailyFoodUpkeep,
    usesZeroFood: usesZeroFood
  };
})(window.DG = window.DG || {});
