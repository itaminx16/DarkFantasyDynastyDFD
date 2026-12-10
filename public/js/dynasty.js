(function (DG) {
  'use strict';

  function hasConflict(traitList, candidateId) {
    var candidate = DG.Data.TRAITS[candidateId];
    if (!candidate) return true;
    if (traitList.indexOf(candidateId) !== -1) return true;
    var opposites = candidate.opposite || [];
    for (var i = 0; i < traitList.length; i++) {
      var existing = DG.Data.TRAITS[traitList[i]];
      if (!existing) continue;
      if (opposites.indexOf(existing.id) !== -1) return true;
      if ((existing.opposite || []).indexOf(candidateId) !== -1) return true;
    }
    return false;
  }

  function addTraitSafe(char, traitId) {
    if (!char || !DG.Data.TRAITS[traitId]) return false;
    if (hasConflict(char.traits, traitId)) return false;
    char.traits.push(traitId);
    var bonus = DG.Data.TRAITS[traitId].healthBonus || 0;
    char.maxHealth = Math.max(40, (char.maxHealth || 100) + bonus);
    char.health = DG.Utils.clamp((char.health || 100) + Math.max(0, bonus), 1, char.maxHealth);
    return true;
  }

  function computeMaxHealth(traits) {
    var base = 100;
    (traits || []).forEach(function (tid) {
      var t = DG.Data.TRAITS[tid];
      if (t && t.healthBonus) base += t.healthBonus;
    });
    return Math.max(45, base);
  }

  function createCharacter(opts, rng) {
    var r = rng || Math.random;
    var gender = (opts && opts.gender) || (r() < 0.55 ? 'male' : 'female');
    var namePool = gender === 'male' ? DG.Data.MALE_NAMES : DG.Data.FEMALE_NAMES;
    var name = (opts && opts.name) || DG.Utils.pick(namePool, r);
    var age = (opts && typeof opts.age === 'number') ? opts.age : 20;
    var currentYear = (opts && opts.currentYear) || 1142;
    var birthMonth = (opts && opts.birthMonth) || DG.Utils.randInt(1, 12, r);
    var birthYear = (opts && opts.birthYear != null) ? opts.birthYear : (currentYear - age);

    var traits = [];
    if (opts && Array.isArray(opts.traits)) {
      opts.traits.forEach(function (tid) {
        if (!hasConflict(traits, tid) && DG.Data.TRAITS[tid]) traits.push(tid);
      });
    } else {
      var count = DG.Utils.randInt(1, 2, r);
      for (var i = 0; i < count * 3 && traits.length < count; i++) {
        var tid = DG.Utils.pick(DG.Data.CONGENITAL_TRAIT_IDS, r);
        if (!hasConflict(traits, tid)) traits.push(tid);
      }
    }

    var maxHealth = computeMaxHealth(traits);
    var dna = (opts && opts.dna) || DG.Portrait.generateDNA(r, gender);

    var baseStats = (opts && opts.baseStats) || {
      combat: DG.Utils.randInt(4, 8, r),
      defense: DG.Utils.randInt(4, 8, r),
      leadership: DG.Utils.randInt(4, 8, r),
      intrigue: DG.Utils.randInt(4, 8, r)
    };

    var chObj = {
      id: (opts && opts.id) || DG.Utils.nextId('char'),
      name: name,
      gender: gender,
      age: age,
      birthYear: birthYear,
      birthMonth: birthMonth,
      health: maxHealth,
      maxHealth: maxHealth,
      baseStats: baseStats,
      traits: traits,
      dna: dna,
      isRuler: Boolean(opts && opts.isRuler),
      isAlive: opts && opts.isAlive === false ? false : true,
      curse: (opts && opts.curse) || null,
      infection: (opts && opts.infection) || null,
      spouseId: (opts && opts.spouseId) || null,
      parentIds: (opts && opts.parentIds) || [],
      houseId: (opts && opts.houseId) || null,
      reignStartYear: (opts && opts.reignStartYear) || null,
      achievements: (opts && opts.achievements) || {
        marriages: 0,
        childrenBorn: 0,
        castlesVisited: 0,
        eventsResolved: 0,
        diplomacyDeals: 0,
        battlesWon: 0,
        enemiesKilled: 0
      }
    };
    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(chObj, null, null);
    }
    return chObj;
  }

  function getEffectiveStats(char) {
    if (!char) return { combat: 0, defense: 0, leadership: 0, intrigue: 0 };
    var res = {
      combat: char.baseStats.combat,
      defense: char.baseStats.defense,
      leadership: char.baseStats.leadership,
      intrigue: char.baseStats.intrigue
    };

    (char.traits || []).forEach(function (tid) {
      var t = DG.Data.TRAITS[tid];
      if (!t || !t.stats) return;
      res.combat += t.stats.combat || 0;
      res.defense += t.stats.defense || 0;
      res.leadership += t.stats.leadership || 0;
      res.intrigue += t.stats.intrigue || 0;
    });

    (char.injuries || []).forEach(function (iid) {
      var inj = DG.Data.PERMANENT_INJURIES[iid];
      if (!inj || !inj.statPenalty) return;
      res.combat += inj.statPenalty.combat || 0;
      res.defense += inj.statPenalty.defense || 0;
      res.leadership += inj.statPenalty.leadership || 0;
      res.intrigue += inj.statPenalty.intrigue || 0;
    });

    if (char.age < 10) {
      res.combat -= 4;
      res.defense -= 4;
      res.leadership -= 4;
      res.intrigue -= 3;
    } else if (char.age < 16) {
      res.combat -= 2;
      res.defense -= 2;
      res.leadership -= 2;
      res.intrigue -= 1;
    } else if (char.age >= 60 && !isImmortalCharacter(char)) {
      var decline = Math.min(4, Math.floor((char.age - 55) / 6));
      res.combat -= decline;
      res.defense -= Math.floor(decline * 0.6);
      res.leadership += 1;
      res.intrigue += 1;
    }

    res.combat = Math.max(1, res.combat);
    res.defense = Math.max(1, res.defense);
    res.leadership = Math.max(1, res.leadership);
    res.intrigue = Math.max(1, res.intrigue);
    return res;
  }

  function inheritTraits(parentA, parentB, rng) {
    var r = rng || Math.random;
    var traits = [];
    var poolA = (parentA && parentA.traits) || [];
    var poolB = (parentB && parentB.traits) || [];

    DG.Data.CONGENITAL_TRAIT_IDS.forEach(function (tid) {
      var inA = poolA.indexOf(tid) !== -1;
      var inB = poolB.indexOf(tid) !== -1;
      if (!inA && !inB) return;
      var chance = (inA && inB) ? 0.78 : 0.45;
      if (r() < chance && !hasConflict(traits, tid)) {
        traits.push(tid);
      }
    });

    if (traits.length < 3 && r() < 0.22) {
      var extra = DG.Utils.pick(DG.Data.CONGENITAL_TRAIT_IDS, r);
      if (!hasConflict(traits, extra)) traits.push(extra);
    }

    return traits;
  }

  function getTraitRelationBonus(char) {
    var sum = 0;
    (char && char.traits || []).forEach(function (tid) {
      var t = DG.Data.TRAITS[tid];
      if (t && t.relationMod) sum += t.relationMod;
    });
    return sum;
  }

  function getHouseHeirs(house) {
    if (!house) return [];
    return house.heirs || house.candidates || [];
  }

  function getMarriageAssessment(state, house, candidate, targetMember) {
    if (!house || !candidate || !targetMember) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: 'Невірні дані шлюбу.' };
    }
    if (house.isFeud) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: 'Між Домами триває кровна помста — шлюб неможливий!' };
    }
    if (targetMember.spouseId) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: targetMember.name + ' вже перебуває у шлюбі.' };
    }
    if (targetMember.age < 16) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: 'Шлюб дозволено з 16 років.' };
    }
    if (candidate.age < 16) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: candidate.name + ' ще занадто молодий(а) для шлюбу (< 16 р.).' };
    }
    if (candidate.gender === targetMember.gender) {
      return { allowed: false, dowryCost: 0, relationGain: 0, reason: 'Династичний шлюб потребує чоловіка й жінки для продовження роду.' };
    }

    var lord = state.characters[state.dynasty.currentLordId];
    var lordStats = getEffectiveStats(lord);
    var traitBonus = getTraitRelationBonus(lord);
    var effectiveRel = house.relation + Math.floor(lordStats.leadership * 1.6) + Math.floor(state.resources.fame * 0.15) + traitBonus;

    if (effectiveRel < -25) {
      return {
        allowed: false,
        dowryCost: 0,
        relationGain: 0,
        reason: 'Дім «' + house.name + '» відкидає сватовство через ворожі стосунки.'
      };
    }

    var baseDowry = house.isKing ? 185 : 125;
    var relDiscount = DG.Utils.clamp(Math.floor(house.relation * 0.7), -55, 55);
    var leadershipDiscount = lordStats.leadership * 4;
    var dowryCost = Math.max(45, baseDowry - relDiscount - leadershipDiscount);
    var relationGain = 26 + Math.floor(lordStats.leadership * 0.8);

    if (state.resources.gold < dowryCost) {
      return {
        allowed: false,
        dowryCost: dowryCost,
        relationGain: relationGain,
        reason: 'Бракує золота для весільного посагу (' + dowryCost + ' зол.).'
      };
    }

    return {
      allowed: true,
      dowryCost: dowryCost,
      relationGain: relationGain,
      reason: 'Шлюб скріпить союз між Домами.'
    };
  }

  function applyChancellorRelGain(state, rawGain) {
    if (rawGain <= 0 || !DG.Council || !DG.Council.getModifiers) return rawGain;
    var mods = DG.Council.getModifiers(state);
    return Math.round(rawGain * (mods.relationGainMult || 1));
  }

  function performMarriage(state, houseId, candidateId, targetMemberId) {
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house) return { ok: false, message: 'Дім не знайдено.' };
    var pool = getHouseHeirs(house);
    var candIdx = pool.findIndex(function (c) { return c.id === candidateId; });
    if (candIdx === -1) return { ok: false, message: 'Обраного нареченого/наречену вже засватано.' };

    var candidate = pool[candIdx];
    var target = state.characters[targetMemberId || state.dynasty.currentLordId];
    var assessment = getMarriageAssessment(state, house, candidate, target);
    if (!assessment.allowed) {
      return { ok: false, message: assessment.reason };
    }

    var finalRelGain = applyChancellorRelGain(state, assessment.relationGain);
    state.resources.gold -= assessment.dowryCost;
    state.resources.fame += house.isKing ? 30 : 18;
    house.relation = DG.Utils.clamp(house.relation + finalRelGain, -100, 100);
    house.isAlly = true;
    house.isFeud = false;
    house.permanentFeud = false;
    house.bloodVendetta = false;
    house.marriagePact = {
      active: true,
      nonAggression: true,
      startedYear: state.date ? state.date.year : 1142,
      spouseName: candidate.name,
      eliteRecruitsUnlocked: true
    };

    candidate.spouseId = target.id;
    candidate.houseId = state.dynasty.playerHouseId;
    candidate.originHouseName = house.name;
    state.characters[candidate.id] = candidate;
    target.spouseId = candidate.id;
    pool.splice(candIdx, 1);

    var lord = state.characters[state.dynasty.currentLordId];
    if (lord && lord.achievements) {
      lord.achievements.marriages += 1;
      lord.achievements.diplomacyDeals += 1;
    }

    var msg = target.name + ' та ' + candidate.name + ' (Дім «' + house.name + '») уклали династичний шлюб, пакт про ненапад і союз! Стосунки +' + finalRelGain + '.';
    addEventLog(state, msg, 'dynasty');

    return { ok: true, message: msg };
  }

  function hasMarriagePact(state, houseId) {
    var house = getHouse(state, houseId);
    return Boolean(house && house.marriagePact && house.marriagePact.active);
  }

  function getMarriageEliteRecruits(state, houseId) {
    var house = getHouse(state, houseId);
    if (!house || !(house.marriagePact && house.marriagePact.active)) return [];
    var isNorth = house.kingdomId === 'kingdom_north' || house.kingdomIndex === 0;
    if (isNorth) {
      return [
        {
          id: 'elite_north_huscarl_' + house.id,
          name: 'Північний Гускарл Дому «' + house.name + '»',
          role: 'Гвардійський гускарл',
          level: 3,
          hp: 96,
          maxFatigue: 108,
          meleeSkill: 70,
          rangedSkill: 28,
          meleeDef: 18,
          rangedDef: 14,
          resolve: 66,
          initiative: 96,
          dailyWage: 14,
          hireCost: 220,
          weapon: 'war_axe',
          shield: 'kite_shield',
          armor: 'half_plate',
          helmet: 'great_helm',
          perks: ['brawny', 'colossus'],
          isFactionElite: true
        },
        {
          id: 'elite_north_ranger_' + house.id,
          name: 'Слідопит Марки Дому «' + house.name + '»',
          role: 'Елітний стрілець',
          level: 3,
          hp: 76,
          maxFatigue: 104,
          meleeSkill: 54,
          rangedSkill: 74,
          meleeDef: 10,
          rangedDef: 18,
          resolve: 58,
          initiative: 112,
          dailyWage: 12,
          hireCost: 195,
          weapon: 'war_bow',
          shield: null,
          armor: 'leather_lamellar',
          helmet: 'kettle_helm',
          perks: ['sharpshooter', 'pathfinder'],
          isFactionElite: true
        }
      ];
    }
    return [
      {
        id: 'elite_south_paladin_' + house.id,
        name: 'Латний Алібардир Дому «' + house.name + '»',
        role: 'Фракційна еліта',
        level: 3,
        hp: 92,
        maxFatigue: 110,
        meleeSkill: 72,
        rangedSkill: 32,
        meleeDef: 19,
        rangedDef: 16,
        resolve: 68,
        initiative: 100,
        dailyWage: 15,
        hireCost: 235,
        weapon: 'arming_sword',
        shield: 'tower_shield',
        armor: 'half_plate',
        helmet: 'great_helm',
        perks: ['shield_expert', 'colossus'],
        isFactionElite: true
      },
      {
        id: 'elite_south_arbalest_' + house.id,
        name: 'Королівський Арбалетник Дому «' + house.name + '»',
        role: 'Елітний арбалетник',
        level: 3,
        hp: 78,
        maxFatigue: 100,
        meleeSkill: 52,
        rangedSkill: 76,
        meleeDef: 11,
        rangedDef: 17,
        resolve: 60,
        initiative: 104,
        dailyWage: 13,
        hireCost: 205,
        weapon: 'heavy_crossbow',
        shield: null,
        armor: 'chainmail',
        helmet: 'kettle_helm',
        perks: ['sharpshooter', 'nimble'],
        isFactionElite: true
      }
    ];
  }

  function recruitMarriageElite(state, houseId, recruitIdx) {
    if (!state) return { ok: false, message: 'Недійсний стан.' };
    var templates = getMarriageEliteRecruits(state, houseId);
    var tmpl = templates[recruitIdx || 0];
    if (!tmpl) return { ok: false, message: 'Елітних рекрутів відкриває династичний шлюб із цим Домом.' };
    if ((state.resources.gold || 0) < tmpl.hireCost) {
      return { ok: false, message: 'Потрібно ' + tmpl.hireCost + ' золота для найму елітного бійця.' };
    }
    var maxAct = (DG.Roster && DG.Roster.getMaxLivingActiveSize) ? DG.Roster.getMaxLivingActiveSize(state) : ((DG.Roster && DG.Roster.MAX_ACTIVE_SIZE) || 10);
    var maxRes = (DG.Roster && DG.Roster.getMaxLivingReserveSize) ? DG.Roster.getMaxLivingReserveSize(state) : ((DG.Roster && DG.Roster.MAX_RESERVE_SIZE) || 6);
    var actLiving = (state.roster || []).filter(function (f) { return f && !f.isZombie && !f.isUndead; }).length;
    var resLiving = (state.reserve || []).filter(function (f) { return f && !f.isZombie && !f.isUndead; }).length;
    var putInActive = actLiving < maxAct;
    var putInReserve = !putInActive && resLiving < maxRes;
    if (!putInActive && !putInReserve) {
      return { ok: false, message: 'Немає вільного місця ні в основному загоні, ні в резерві!' };
    }

    state.resources.gold -= tmpl.hireCost;
    var fighter = DG.Roster && DG.Roster.ensureFighterSchema
      ? DG.Roster.ensureFighterSchema({
          id: DG.Utils.nextId('elite'),
          name: DG.Utils.pick(DG.Data.MALE_NAMES || ['Ратибор']) + ' (' + tmpl.role + ')',
          role: tmpl.role,
          level: tmpl.level,
          xp: 0,
          hp: tmpl.hp,
          maxHp: tmpl.hp,
          fatigue: 0,
          maxFatigue: tmpl.maxFatigue,
          meleeSkill: tmpl.meleeSkill,
          rangedSkill: tmpl.rangedSkill,
          meleeDef: tmpl.meleeDef,
          rangedDef: tmpl.rangedDef,
          resolve: tmpl.resolve,
          initiative: tmpl.initiative,
          dailyWage: tmpl.dailyWage,
          perks: tmpl.perks.slice(),
          isFactionElite: true,
          originHouseId: houseId,
          equipment: {
            weapon: tmpl.weapon,
            shield: tmpl.shield,
            armor: tmpl.armor,
            helmet: tmpl.helmet,
            accessory: null,
            bag1: null,
            bag2: null,
            bag3: null,
            bag4: null
          }
        })
      : null;

    if (!fighter) return { ok: false, message: 'Не вдалося сформувати бійця.' };
    if (DG.Roster && DG.Roster.computeFighterCombatStats) DG.Roster.computeFighterCombatStats(fighter, null);
    if (putInActive) state.roster.push(fighter);
    else state.reserve.push(fighter);

    var msg = '◈ Завдяки шлюбному союзу найнято фракційну еліту: ' + fighter.name + ' (-' + tmpl.hireCost + ' зол.)!';
    addEventLog(state, msg, 'good');
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, fighter: fighter, message: msg };
  }

  var GUARDIAN_TYPES = {
    warrior: {
      id: 'warrior',
      name: 'Шлях Меча (Опікун-воїн)',
      desc: 'Навчає фехтуванню: +Бій/+Захист, шанс здобути «Силач» чи «Хоробрий», а у 16 р. дає перк «Колос».'
    },
    schemer: {
      id: 'schemer',
      name: 'Шлях Тіні (Опікун-інтриган)',
      desc: 'Вчить таємних змов: +Інтрига/+Лідерство, шанс здобути «Хитрий», а у 16 р. дає «Красномовний» та +25% до викупів.'
    },
    maester: {
      id: 'maester',
      name: 'Шлях Корони (Канцлер / Мейстер)',
      desc: 'Виховує розум і тактику: +Лідерство/+Захист, шанс здобути «Благородний» або «Геній» та перк «Здібний учень».'
    }
  };

  var CHILD_UPBRINGING_EVENTS = [
    {
      id: 'wooden_swords',
      title: 'Двобій на дерев\'яних мечах',
      text: 'Під час тренування у дворі дитина кидає виклик сину досвідченого десятника й б\'ється з неабияким завзяттям.',
      choices: [
        { label: 'Хвалити за сміливість і натиск (+1 Бій, шанс риси «Хоробрий»)', stat: 'combat', delta: 1, trait: 'brave' },
        { label: 'Навчити тримати щит і вичікувати (+1 Захист)', stat: 'defense', delta: 1, trait: null },
        { label: 'Порадити хитру підніжку (+1 Інтрига, шанс риси «Хитрий»)', stat: 'intrigue', delta: 1, trait: 'cunning' }
      ]
    },
    {
      id: 'court_eavesdrop',
      title: 'Тінь за гобеленом',
      text: 'Ви помічаєте, як дитина принишкла за стінним гобеленом, підслуховуючи ваші таємні переговори з послами.',
      choices: [
        { label: 'Заохотити спостережливість (+1 Інтрига, шанс риси «Хитрий»)', stat: 'intrigue', delta: 1, trait: 'cunning' },
        { label: 'Розповісти про лицарську честь (+1 Лідерство, шанс риси «Благородний»)', stat: 'leadership', delta: 1, trait: 'noble' },
        { label: 'Доручити охороняти покої (+1 Захист)', stat: 'defense', delta: 1, trait: 'noble' }
      ]
    },
    {
      id: 'poacher_trial',
      title: 'Суд над лісовим браконьєром',
      text: 'Варта привела зголоднілого селянина, спійманого з оленем у княжому лісі. Дитина уважно стежить за вашим вироком.',
      choices: [
        { label: 'Проявити милість і мудрість (+1 Лідерство, шанс «Благородний»)', stat: 'leadership', delta: 1, trait: 'noble' },
        { label: 'Покарати суворо, щоб навчити твердості (+1 Бій, шанс «Жорстокий»)', stat: 'combat', delta: 1, trait: 'cruel' },
        { label: 'Розібрати закони краю з мейстером (+1 Інтрига, шанс «Геній»)', stat: 'intrigue', delta: 1, trait: 'genius' }
      ]
    },
    {
      id: 'night_storm',
      title: 'Нічна буря над бастіоном',
      text: 'Гроза стрясає твердиню. Грім гуркоче над вежами, а коні у стайні тривожно іржуть.',
      choices: [
        { label: 'Разом заспокоїти коней під зливою (+1 Бій, шанс «Силач»)', stat: 'combat', delta: 1, trait: 'strong' },
        { label: 'Читати стародавні хроніки перемог (+1 Лідерство, шанс «Геній»)', stat: 'leadership', delta: 1, trait: 'genius' },
        { label: 'Перевірити засуви брами й варту (+1 Захист, шанс «Хоробрий»)', stat: 'defense', delta: 1, trait: 'brave' }
      ]
    }
  ];

  function resolveChildUpbringingChoice(state, childId, eventId, choiceIdx, rng) {
    var r = rng || Math.random;
    var ch = state && state.characters ? state.characters[childId] : null;
    var evt = CHILD_UPBRINGING_EVENTS.find(function (e) { return e.id === eventId; });
    if (!ch || !evt) {
      if (state) state.pendingChildEvent = null;
      return { ok: false, message: 'Подію виховання не знайдено.' };
    }
    var choice = evt.choices[choiceIdx] || evt.choices[0];
    if (!ch.baseStats) ch.baseStats = { combat: 5, defense: 5, leadership: 5, intrigue: 5 };
    if (choice.stat && typeof ch.baseStats[choice.stat] === 'number') {
      ch.baseStats[choice.stat] = Math.min(16, ch.baseStats[choice.stat] + (choice.delta || 1));
    }
    var gainedTrait = null;
    if (choice.trait && r() < 0.65 && addTraitSafe(ch, choice.trait)) {
      gainedTrait = DG.Data.TRAITS[choice.trait] ? DG.Data.TRAITS[choice.trait].name : choice.trait;
    }
    if (!Array.isArray(ch.upbringingEventsDone)) ch.upbringingEventsDone = [];
    if (ch.upbringingEventsDone.indexOf(evt.id) === -1) ch.upbringingEventsDone.push(evt.id);
    state.pendingChildEvent = null;

    var statLabels = { combat: 'Бій', defense: 'Захист', leadership: 'Лідерство', intrigue: 'Інтрига' };
    var msg = ch.name + ' («' + evt.title + '»): +' + (choice.delta || 1) + ' ' + (statLabels[choice.stat] || '') +
      (gainedTrait ? ' та нова риса «' + gainedTrait + '»!' : '.');
    addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, gainedTrait: gainedTrait };
  }

  function resolveRegentUsurp(state, action, rng) {
    var r = rng || Math.random;
    if (!state || !state.dynasty || !state.dynasty.regent) {
      if (state) state.pendingChildEvent = null;
      return { ok: false, message: 'Регента не знайдено.' };
    }
    var reg = state.dynasty.regent;
    state.pendingChildEvent = null;
    if (action === 'bribe') {
      var cost = Math.min(state.resources.gold || 0, 75);
      state.resources.gold = Math.max(0, (state.resources.gold || 0) - cost);
      reg.opinion = DG.Utils.clamp((reg.opinion || 0) + 35, -100, 100);
      var m1 = 'Золото вгамувало амбіції регента ' + reg.name + ' (-' + cost + ' зол., лояльність зросла).';
      addEventLog(state, m1, 'dynasty');
      return { ok: true, message: m1 };
    }
    if (action === 'intrigue') {
      var spLvl = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).spymasterSkill || 0) : 0;
      if (spLvl + r() * 10 >= 8) {
        reg.opinion = DG.Utils.clamp((reg.opinion || 0) + 20, -100, 100);
        state.resources.fame += 10;
        var m2 = 'Шпигуни притисли регента ' + reg.name + ' компроматом — він знову скорився юному спадкоємцю!';
        addEventLog(state, m2, 'good');
        return { ok: true, message: m2 };
      }
      var stolen = Math.min(state.resources.gold || 0, 50);
      state.resources.gold -= stolen;
      state.dynasty.regent = { name: 'Вірний управитель двору', opinion: 25, roleName: 'Управитель' };
      var m3 = reg.name + ' розграбував казну (-' + stolen + ' зол.) та втік перед вартою!';
      addEventLog(state, m3, 'danger');
      return { ok: true, message: m3 };
    }
    state.resources.fame = Math.max(0, (state.resources.fame || 0) - 10);
    state.dynasty.regent = { name: 'Рада старійшин Дому', opinion: 20, roleName: 'Регентська рада' };
    var m4 = 'Гвардія заарештувала регента ' + reg.name + ' за замах на владу Дому (-10 Слави).';
    addEventLog(state, m4, 'danger');
    return { ok: true, message: m4 };
  }

  function getMostLoyalVeteran(state) {
    if (!state) return null;
    var candidates = (state.roster || []).concat(state.reserve || []).filter(function (f) {
      return f && !f.isLord && !f.isHeir && !f.isRelative &&
        !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal && !f.isSlave && !f.isThrall;
    });
    if (!candidates.length) return null;
    candidates.sort(function (a, b) { return (b.level || 1) - (a.level || 1) || (b.xp || 0) - (a.xp || 0); });
    return candidates[0];
  }

  function getEligibleRosterSuccessors(state) {
    if (!state) return [];
    var pool = (state.roster || []).concat(state.reserve || []);
    return pool.filter(function (f) {
      return f && !f.isLord && !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal && (f.hp == null || f.hp > 0);
    });
  }

  function promoteRosterSuccessor(state, fighterId, opts) {
    if (!state || !state.dynasty) return { ok: false, message: 'Немає активної династії.' };
    var elig = getEligibleRosterSuccessors(state);
    if (!elig.length) return { ok: false, message: 'У загоні немає живих бійців, здатних очолити похід.' };
    var chosen = fighterId ? elig.find(function (f) { return f.id === fighterId; }) : elig[0];
    if (!chosen) return { ok: false, message: 'Обраного бійця не знайдено у загоні.' };

    var rng = DG.Utils.createRng((state.worldSeed || 1) + '_' + chosen.id + '_' + Date.now());
    var oldHouseName = state.dynasty.houseName || 'Ворона';
    var playerHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
    var hasCrown = playerHouse ? !playerHouse.isLandless : false;

    var customName = opts && opts.newHouseName ? String(opts.newHouseName).trim() : '';
    var housePool = (DG.Data && Array.isArray(DG.Data.HOUSE_NAMES)) ? DG.Data.HOUSE_NAMES.filter(function (n) { return n !== oldHouseName; }) : [];
    var newHouseName = customName || (housePool.length ? DG.Utils.pick(housePool, rng) : (chosen.name + 'ичів'));
    var mottoPool = (DG.Data && Array.isArray(DG.Data.MOTTOS)) ? DG.Data.MOTTOS : ['«Кров і Залізо»'];
    var newMotto = (opts && opts.newMotto) ? String(opts.newMotto).trim() : DG.Utils.pick(mottoPool, rng);
    var newHeraldry = (DG.Heraldry && DG.Heraldry.generateCoatOfArms)
      ? DG.Heraldry.generateCoatOfArms(rng)
      : { primary: '#5c2020', accent: '#d8b44c', division: 'diagonal', emblem: 'sword' };

    var prevLordFighter = (state.roster || []).find(function (f) { return f.isLord; });
    if (prevLordFighter && prevLordFighter.id !== chosen.id) {
      if (prevLordFighter.equipment && Array.isArray(state.armory)) {
        ['weapon', 'shield', 'helmet', 'armor', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
          var itId = prevLordFighter.equipment[sl];
          if (!itId) return;
          if (prevLordFighter.armorLocked && (sl === 'armor' || sl === 'helmet')) return;
          var itDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itId];
          if (itDef && itDef.isNatural) return;
          if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itId, { forceKeep: true, silent: true });
          else state.armory.push(itId);
          prevLordFighter.equipment[sl] = null;
        });
      }
      state.roster = (state.roster || []).filter(function (f) { return f.id !== prevLordFighter.id; });
    }

    state.roster = (state.roster || []).filter(function (f) { return f.id !== chosen.id; });
    state.reserve = (state.reserve || []).filter(function (f) { return f.id !== chosen.id; });

    var newLord = createCharacter({
      name: chosen.name,
      gender: chosen.gender || 'male',
      age: chosen.age || DG.Utils.randInt(22, 34, rng),
      currentYear: state.date ? state.date.year : 1142,
      dna: chosen.dna,
      traits: chosen.traits && chosen.traits.length ? chosen.traits.slice() : ['brave'],
      baseStats: {
        combat: DG.Utils.clamp(Math.round((chosen.meleeSkill || 58) / 8) + (chosen.level || 1), 6, 15),
        defense: DG.Utils.clamp(Math.round((chosen.meleeDef || 10) / 3) + 4, 5, 14),
        leadership: DG.Utils.clamp(Math.round((chosen.resolve || 50) / 8) + 2, 6, 14),
        intrigue: DG.Utils.randInt(4, 8, rng)
      },
      houseId: state.dynasty.playerHouseId || 'house_player',
      isRuler: true,
      hasCrown: hasCrown,
      reignStartYear: state.date ? state.date.year : 1142
    }, rng);
    if (chosen.specialClass) newLord.specialClass = chosen.specialClass;
    if (chosen.curse) newLord.curse = chosen.curse;
    if (chosen.race) newLord.race = chosen.race;
    if (chosen.curse === 'vampire' || chosen.isVampire || chosen.specialClass === 'leshy') newLord.immortal = true;
    newLord.health = chosen.hp || newLord.maxHealth;

    state.characters[newLord.id] = newLord;
    if (!Array.isArray(state.dynasty.memberIds)) state.dynasty.memberIds = [];
    state.dynasty.memberIds.push(newLord.id);
    state.dynasty.houseName = newHouseName;
    state.dynasty.motto = newMotto;
    state.dynasty.heraldry = newHeraldry;
    state.dynasty.foundedYear = state.date ? state.date.year : 1142;
    state.dynasty.generation = (state.dynasty.generation || 1) + 1;
    state.dynasty.currentLordId = newLord.id;
    state.dynasty.designatedHeirId = null;
    state.dynasty.regent = null;
    state.dynasty.feastBonusMonths = 0;

    if (playerHouse) {
      playerHouse.name = newHouseName;
      playerHouse.motto = newMotto;
      playerHouse.heraldry = newHeraldry;
    }

    chosen.isLord = true;
    chosen.isHeir = false;
    chosen.isRelative = true;
    chosen.isSlave = false;
    chosen.isThrall = false;
    chosen.charId = newLord.id;
    chosen.dailyWage = 0;
    chosen.role = 'Голова Дому';
    chosen.formationRow = 'front';
    chosen.formationSlot = (prevLordFighter && prevLordFighter.formationSlot != null) ? prevLordFighter.formationSlot : 2;
    state.roster.unshift(chosen);

    state.resources.fame = Math.max(0, Math.round((state.resources.fame || 0) * 0.85));
    state.pendingSuccession = null;
    state.pendingChildEvent = null;
    if (state.party) {
      state.party.path = [];
      state.party.pendingCastleId = null;
      state.party.pendingPoiId = null;
      state.party.pendingRoamingId = null;
    }

    if (DG.Roster && DG.Roster.syncLordFighter) {
      DG.Roster.syncLordFighter(state);
    }
    applySuccessionReactions(state, newLord);

    var headline = '♛ Нова династія «' + newHouseName + '»! Колишній боєць загону ' + newLord.name + ' прийняв прапор походу після занепаду Дому «' + oldHouseName + '».';
    addEventLog(state, headline + ' (Скарбниця і загін збережено, -15% Слави).', 'dynasty');
    state.worldChronicle = state.worldChronicle || [];
    state.worldChronicle.unshift({
      date: DG.Utils.formatDate(state.date),
      year: state.date ? state.date.year : 1142,
      region: 'Континент',
      kind: 'dynasty',
      headline: headline
    });
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state);

    return { ok: true, newLord: newLord, fighter: chosen, houseName: newHouseName, message: headline };
  }

  function assignGuardian(state, childId, guardianType, fighterId) {
    if (!state || !state.characters) return { ok: false, message: 'Немає даних.' };
    var ch = state.characters[childId];
    if (!ch || !ch.isAlive) return { ok: false, message: 'Дитину не знайдено.' };
    if (ch.age < 6 || ch.age > 16) return { ok: false, message: 'Опікуна можна призначати лише дітям 6–16 років.' };
    var gDef = GUARDIAN_TYPES[guardianType];
    if (!gDef) return { ok: false, message: 'Невірний тип опікуна.' };

    var mentorName = gDef.name;
    if (fighterId && state.roster) {
      var mentorF = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (f) { return f.id === fighterId; });
      if (mentorF) mentorName = mentorF.name + ' (' + gDef.name + ')';
    }

    ch.guardian = { type: guardianType, mentorName: mentorName, fighterId: fighterId || null, assignedYear: state.date.year };
    var msg = ch.name + ' отримав(ла) опікуна: ' + mentorName + '.';
    addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg };
  }

  function applyGuardianYearlyStep(state, ch) {
    if (!ch || !ch.guardian || !ch.baseStats) return;
    var gType = ch.guardian.type;
    var mentorF = null;
    if (ch.guardian.fighterId && state) {
      mentorF = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (f) {
        return f && f.id === ch.guardian.fighterId && (f.hp == null || f.hp > 0);
      }) || null;
    }
    var mentorBonus = (mentorF && (mentorF.level || 1) >= 4) ? 1 : 0;
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { heirLearnBonus: 0 };
    var maesterAccel = cMods.heirLearnBonus || 0;
    if (ch.age >= 7 && ch.age <= 16 && (ch.age % 2 === 0 || (maesterAccel >= 2 && ch.age % 2 === 1) || (maesterAccel >= 1 && ch.age % 3 === 0))) {
      if (gType === 'warrior') {
        ch.baseStats.combat = Math.min(15, ch.baseStats.combat + 1 + (mentorBonus && ch.age === 14 ? 1 : 0));
        if (ch.age % 4 === 0) ch.baseStats.defense = Math.min(15, ch.baseStats.defense + 1);
      } else if (gType === 'schemer') {
        ch.baseStats.intrigue = Math.min(15, ch.baseStats.intrigue + 1 + (mentorBonus && ch.age === 14 ? 1 : 0));
        if (ch.age % 4 === 0) ch.baseStats.leadership = Math.min(15, ch.baseStats.leadership + 1);
      } else if (gType === 'maester') {
        ch.baseStats.leadership = Math.min(15, ch.baseStats.leadership + 1 + (mentorBonus && ch.age === 14 ? 1 : 0));
        if (ch.age % 4 === 0) ch.baseStats.defense = Math.min(15, ch.baseStats.defense + 1);
      }
    }
    if (ch.age === 16 && !ch.guardianGraduated) {
      ch.guardianGraduated = true;
      if (!Array.isArray(ch.educationPerks)) ch.educationPerks = [];
      if (mentorF && mentorF.weaponAffinity && !ch.weaponAffinity) {
        ch.weaponAffinity = mentorF.weaponAffinity;
      }
      if (gType === 'warrior') {
        if (ch.educationPerks.indexOf('colossus') === -1) ch.educationPerks.push('colossus');
        addTraitSafe(ch, 'strong') || addTraitSafe(ch, 'brave');
        addEventLog(state, ch.name + ' завершив(ла) військовий вишкіл у опікуна' + (mentorF ? (' (' + mentorF.name + ')') : '') + ' й здобув(ла) бойовий перк «Колос»!', 'dynasty');
      } else if (gType === 'schemer') {
        ch.ransomBonus = Math.max(ch.ransomBonus || 0, 0.25);
        addTraitSafe(ch, 'eloquent') || addTraitSafe(ch, 'cunning');
        addEventLog(state, ch.name + ' опанував(ла) мистецтво інтриг і дипломатії (+25% до викупів)!', 'dynasty');
      } else if (gType === 'maester') {
        if (ch.educationPerks.indexOf('student') === -1) ch.educationPerks.push('student');
        addTraitSafe(ch, 'genius') || addTraitSafe(ch, 'noble');
        addEventLog(state, ch.name + ' завершив(ла) науку в Мейстера й здобув(ла) хист та перк «Здібний учень»!', 'dynasty');
      }
    }
  }

  function getClaimCost(state) {
    var lord = state && state.characters ? state.characters[state.dynasty.currentLordId] : null;
    var eff = getEffectiveStats(lord);
    var spBonus = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).spymasterSkill || 0) : 0;
    return Math.max(35, 110 - (eff.intrigue || 4) * 4 - spBonus * 2);
  }

  function fabricateClaim(state, houseId) {
    if (!state || !state.houses) return { ok: false, message: 'Немає даних.' };
    if (!state.claims || typeof state.claims !== 'object') state.claims = {};
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || house.isPlayer) return { ok: false, message: 'Невірний Дім.' };
    if (state.claims[house.id]) {
      return { ok: false, message: 'Ваш Дім уже має сфабриковану претензію на землі «' + house.castleName + '»!' };
    }
    var cost = getClaimCost(state);
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Потрібно ' + cost + ' золота для підкупу писарів та шпигунів.' };
    }

    var lord = state.characters[state.dynasty.currentLordId];
    var eff = getEffectiveStats(lord);
    var spBonus = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).spymasterSkill || 0) : 0;
    state.resources.gold -= cost;
    house.relation = DG.Utils.clamp((house.relation || 0) - 15, -100, 100);

    var successChance = DG.Utils.clamp(0.45 + (eff.intrigue || 4) * 0.045 + spBonus * 0.02, 0.30, 0.92);
    if (Math.random() < successChance) {
      state.claims[house.id] = {
        houseId: house.id,
        castleId: house.castleId,
        castleName: house.castleName,
        fabricatedYear: state.date.year
      };
      if (lord && lord.achievements) lord.achievements.diplomacyDeals += 1;
      if (DG.Audio) DG.Audio.playSfx('coins');
      var okMsg = 'Шпигуни сфабрикували давню грамоту на замок «' + house.castleName + '» (Дім «' + house.name + '»)! Тепер можна оголосити війну за захоплення.';
      addEventLog(state, okMsg, 'dynasty');
      return { ok: true, message: okMsg };
    }

    var failMsg = 'Змову викрито! Дім «' + house.name + '» розлючений (-15 стосунків, -' + cost + ' зол.).';
    addEventLog(state, failMsg, 'danger');
    return { ok: false, message: failMsg };
  }

  function declareClaimWar(state, houseId) {
    if (!state || !state.claims) return { ok: false, message: 'Немає претензій.' };
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || house.isPlayer) return { ok: false, message: 'Невірний Дім.' };
    var claim = state.claims[house.id];
    if (!claim) return { ok: false, message: 'Спочатку сфабрикуйте претензію на цей замок!' };

    house.isFeud = true;
    house.isAlly = false;
    house.relation = -100;
    state.resources.fame += 15;
    addEventLog(state, '‡ ОГОЛОШЕНО ВІЙНУ ЗА ПРЕТЕНЗІЄЮ: Військо «' + state.dynasty.houseName + '» іде на штурм замку «' + house.castleName + '»!', 'danger');

    return {
      ok: true,
      encounter: {
        kind: 'castle_siege',
        title: 'Штурм замку «' + house.castleName + '»',
        desc: 'Гарнізон Дому «' + house.name + '» вийшов на мури боронити свою твердиню!',
        tier: house.isKing ? 3 : 2,
        enemyHouseId: house.id,
        castleId: house.castleId,
        heraldryColor: house.heraldry.primary,
        rewardGold: house.isKing ? 260 : 170
      }
    };
  }

  // === ДИПЛОМАТІЯ ТА ІНТРИГИ CK3 ===
  function sendGift(state, houseId) {
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || house.isPlayer) return { ok: false, message: 'Невірний Дім.' };
    var nowDay = (state.date && state.date.totalDays) || 0;
    if (typeof house.lastGiftDay === 'number' && (nowDay - house.lastGiftDay) < 30) {
      var waitD = 30 - (nowDay - house.lastGiftDay);
      return { ok: false, message: 'Посланці до Дому «' + house.name + '» ще не повернулися (зачекайте ' + waitD + ' дн.).' };
    }
    var cost = house.isKing ? 100 : 65;
    if (state.resources.gold < cost) return { ok: false, message: 'Недостатньо золота (' + cost + ' зол.).' };

    var lord = state.characters[state.dynasty.currentLordId];
    var rawBonus = (lord && lord.traits && lord.traits.indexOf('eloquent') !== -1) ? 22 : 18;
    var bonus = applyChancellorRelGain(state, rawBonus);
    state.resources.gold -= cost;
    house.lastGiftDay = nowDay;
    house.relation = DG.Utils.clamp(house.relation + bonus, -100, 100);
    if (lord && lord.achievements) lord.achievements.diplomacyDeals += 1;

    var msg = 'Піднесено дари Дому «' + house.name + '» (-' + cost + ' зол., стосунки +' + bonus + ').';
    addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function requestAudience(state, houseId) {
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || house.isPlayer) return { ok: false, message: 'Невірний Дім.' };
    if (house.lastAudienceYear === state.date.year) {
      return { ok: false, message: 'Цього року аудієнція в цьому Домі вже відбулася.' };
    }

    var lord = state.characters[state.dynasty.currentLordId];
    var eff = getEffectiveStats(lord);
    house.lastAudienceYear = state.date.year;

    var roll = eff.leadership * 0.7 + eff.intrigue * 0.6 + Math.random() * 6;
    if (roll >= 9.5) {
      var audRel = applyChancellorRelGain(state, 14);
      house.relation = DG.Utils.clamp(house.relation + audRel, -100, 100);
      state.resources.fame += house.isKing ? 10 : 6;
      if (lord && lord.achievements) lord.achievements.diplomacyDeals += 1;
      var okMsg = 'Аудієнція при дворі «' + house.castleName + '» пройшла блискуче (+' + audRel + ' стосунків, Слава).';
      addEventLog(state, okMsg, 'good');
      return { ok: true, message: okMsg };
    } else {
      house.relation = DG.Utils.clamp(house.relation - 7, -100, 100);
      var failMsg = 'Двір Дому «' + house.name + '» зустрів вашу делегацію прохолодно (-7 стосунків).';
      addEventLog(state, failMsg, 'danger');
      return { ok: false, message: failMsg };
    }
  }

  function submitKingPetition(state, kingHouseId, kind) {
    var kingHouse = state.houses.find(function (h) { return h.id === kingHouseId && h.isKing; });
    if (!kingHouse) return { ok: false, message: 'Королівський двір не знайдено.' };
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!playerHouse) return { ok: false, message: 'Дім гравця не знайдено.' };
    if (!playerHouse.isLandless && playerHouse.kingdomId && kingHouse.kingdomId !== playerHouse.kingdomId) {
      return { ok: false, message: 'Петицію можна подавати лише своєму Королю-сеньйору.' };
    }
    if (kingHouse.lastPetitionYear === state.date.year) {
      return { ok: false, message: 'Король розглядає лише одну петицію на рік.' };
    }

    var lord = state.characters[state.dynasty.currentLordId];
    if (kind === 'gold') {
      if (kingHouse.relation < 25) {
        return { ok: false, message: 'Потрібні стосунки з Королем щонайменше +25.' };
      }
      kingHouse.lastPetitionYear = state.date.year;
      kingHouse.relation = DG.Utils.clamp(kingHouse.relation - 12, -100, 100);
      state.resources.gold += 95;
      if (lord && lord.achievements) lord.achievements.diplomacyDeals += 1;
      var msgG = 'Король ' + kingHouse.lord.name + ' схвалив королівську субсидію (+95 золота, стосунки -12).';
      addEventLog(state, msgG, 'dynasty');
      return { ok: true, message: msgG };
    }

    if (kind === 'village') {
      if (kingHouse.relation < 45 || state.resources.fame < 40) {
        return { ok: false, message: 'Для дарування села потрібні стосунки +45 та Слава 40.' };
      }
      var disputed = (state.world.pois || []).filter(function (p) {
        if (p.type !== 'village' || p.houseId === playerHouse.id) return false;
        var ownerH = state.houses.find(function (h) { return h.id === p.houseId; });
        return ownerH && ownerH.kingdomId === kingHouse.kingdomId && !ownerH.isKing;
      });
      if (disputed.length === 0) {
        return { ok: false, message: 'У межах цього Королівства немає вільних сіл для дарування.' };
      }
      disputed.sort(function (a, b) {
        return DG.Utils.dist(a.x, a.y, state.party.tileX, state.party.tileY) - DG.Utils.dist(b.x, b.y, state.party.tileX, state.party.tileY);
      });
      var targetVillage = disputed[0];
      var prevOwner = state.houses.find(function (h) { return h.id === targetVillage.houseId; });

      var wasLandless = Boolean(playerHouse.isLandless);
      playerHouse.isLandless = false;
      playerHouse.kingdomId = kingHouse.kingdomId;
      playerHouse.kingdomIndex = kingHouse.kingdomIndex;
      playerHouse.titleType = 'Баронство';
      if (lord) lord.hasCrown = true;

      DG.World.transferVillageOwnership(state, targetVillage.id, playerHouse.id);
      if (DG.Roster) DG.Roster.syncLordFighter(state);

      kingHouse.lastPetitionYear = state.date.year;
      kingHouse.relation = DG.Utils.clamp(kingHouse.relation - 14, -100, 100);
      if (prevOwner) prevOwner.relation = DG.Utils.clamp(prevOwner.relation - 24, -100, 100);
      state.resources.fame += 18;
      if (lord && lord.achievements) lord.achievements.diplomacyDeals += 1;

      var msgV = (wasLandless ? 'Король дарував вам лен! ' : '') +
        'Село «' + targetVillage.name + '» передано у володіння Дому «' + playerHouse.name + '»!';
      addEventLog(state, msgV, 'dynasty');
      return { ok: true, message: msgV, territoryChanged: true };
    }

    if (kind === 'war_support') {
      if (state.resources.gold < 45) return { ok: false, message: 'Потрібно 45 золота на королівську казну.' };
      state.resources.gold -= 45;
      kingHouse.lastPetitionYear = state.date.year;
      kingHouse.relation = DG.Utils.clamp(kingHouse.relation + 18, -100, 100);
      state.resources.fame += 18;
      var msgW = 'Ви надіслали військову пожертву Королю (-45 зол., +18 стосунків, +18 Слави).';
      addEventLog(state, msgW, 'good');
      return { ok: true, message: msgW };
    }

    return { ok: false, message: 'Невідома петиція.' };
  }

  function declareBloodFeud(state, houseId) {
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || house.isPlayer || house.isKing) {
      return { ok: false, message: 'Кровну помсту можна оголосити лише феодальному Дому-васалу або супернику.' };
    }
    if (house.marriagePact && house.marriagePact.nonAggression) {
      return { ok: false, message: 'Між вами діє шлюбний пакт про ненапад! Спершу розірвіть союз.' };
    }
    if (house.relation >= -50) {
      return { ok: false, message: 'Стосунки мають бути нижчими за -50 для оголошення кровної помсти.' };
    }
    if (house.isFeud) {
      return { ok: false, message: 'Кровна помста вже триває.' };
    }

    house.isFeud = true;
    house.isAlly = false;
    house.relation = Math.min(house.relation, -80);
    state.resources.fame += 8;

    var msg = 'Оголошено кровну помсту Дому «' + house.name + '»! Присяга помсти висічена на сталі.';
    addEventLog(state, msg, 'danger');
    return { ok: true, message: msg };
  }

  var ROYAL_TITLES = {
    banneret: { id: 'banneret', name: 'Лицар-Банерет', fameReq: 120, goldCost: 120, bonusRoster: 1, taxBonus: 0.15 },
    count: { id: 'count', name: 'Граф Корони', fameReq: 240, goldCost: 250, bonusRoster: 2, taxBonus: 0.30 },
    duke: { id: 'duke', name: 'Великий Князь', fameReq: 400, goldCost: 450, bonusRoster: 2, taxBonus: 0.45 },
    grand_marshal: { id: 'grand_marshal', name: 'Король-Суверен', fameReq: 600, goldCost: 0, bonusRoster: 3, taxBonus: 0.60 }
  };

  function bribeRoyalCouncil(state, kingHouseId) {
    var kingHouse = state.houses.find(function (h) { return h.id === kingHouseId && h.isKing; });
    if (!kingHouse) return { ok: false, message: 'Королівський двір не знайдено.' };
    if ((state.resources.gold || 0) < 120) return { ok: false, message: 'Потрібно 120 золота для підкупу радників Корони.' };
    state.resources.gold -= 120;
    kingHouse.relation = DG.Utils.clamp((kingHouse.relation || 0) + 22, -100, 100);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'Королівські радники прийняли золото (-120 зол., стосунки з Королем +22)!';
    addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg };
  }

  function slanderNobleHouse(state, kingHouseId, targetHouseId) {
    var kingHouse = state.houses.find(function (h) { return h.id === kingHouseId && h.isKing; });
    var target = state.houses.find(function (h) { return h.id === targetHouseId && !h.isPlayer && !h.isKing; });
    if (!kingHouse || !target) return { ok: false, message: 'Оберіть шляхетний Дім для інтриги.' };
    if ((state.resources.gold || 0) < 75) return { ok: false, message: 'Потрібно 75 золота на доноси при дворі.' };
    if (kingHouse.lastSlanderYear === state.date.year) return { ok: false, message: 'Ви вже плели інтриги у Тронній залі цього року.' };

    var lord = state.characters[state.dynasty.currentLordId];
    var eff = getEffectiveStats(lord);
    state.resources.gold -= 75;
    kingHouse.lastSlanderYear = state.date.year;

    if (eff.intrigue + Math.random() * 5 >= 8) {
      target.kingRelation = DG.Utils.clamp((target.kingRelation || 35) - 35, -100, 100);
      target.relation = DG.Utils.clamp((target.relation || 0) - 18, -100, 100);
      kingHouse.relation = DG.Utils.clamp((kingHouse.relation || 0) + 10, -100, 100);
      var okMsg = 'Ваш донос очорнив Дім «' + target.name + '» перед Королем! (+10 стосунків з Короною).';
      addEventLog(state, okMsg, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, 'При дворі «' + kingHouse.castleName + '» вибухнув скандал: Дім «' + target.name + '» втратив довіру Корони.', kingHouse.castleName, 'dynasty', false);
      }
      return { ok: true, message: okMsg };
    }
    kingHouse.relation = DG.Utils.clamp((kingHouse.relation || 0) - 10, -100, 100);
    var fMsg = 'Королівська варта розкрила ваш наклеп (-10 стосунків з Королем)!';
    addEventLog(state, fMsg, 'danger');
    return { ok: false, message: fMsg };
  }

  function claimRoyalTitle(state, kingHouseId, titleId) {
    var kingHouse = state.houses.find(function (h) { return h.id === kingHouseId && h.isKing; });
    var tDef = ROYAL_TITLES[titleId];
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!kingHouse || !tDef || !pHouse) return { ok: false, message: 'Невірні дані титулу.' };
    if (state.dynasty.royalTitle === titleId) return { ok: false, message: 'Ви вже носите цей титул.' };
    if ((state.resources.fame || 0) < tDef.fameReq) return { ok: false, message: 'Потрібно щонайменше ' + tDef.fameReq + ' Слави!' };
    if ((state.resources.gold || 0) < tDef.goldCost) return { ok: false, message: 'Потрібно ' + tDef.goldCost + ' золота для королівської грамоти!' };
    if (kingHouse.relation < 20) return { ok: false, message: 'Потрібні стосунки з Королем щонайменше +20!' };

    state.resources.gold -= tDef.goldCost;
    state.resources.fame += 20;
    state.dynasty.royalTitle = titleId;
    pHouse.titleType = tDef.name;
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '♛ Король ' + kingHouse.lord.name + ' надав вам титул «' + tDef.name + '» (+' + tDef.bonusRoster + ' до ліміту строю, +' + Math.round(tDef.taxBonus * 100) + '% доходу)!';
    addEventLog(state, msg, 'dynasty');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, 'Дім «' + pHouse.name + '» удостоєно високого титулу: ' + tDef.name + '!', kingHouse.castleName, 'dynasty', true);
    }
    return { ok: true, message: msg };
  }

  function callAllyCampaign(state, allyHouseId, targetHouseId) {
    var ally = state.houses.find(function (h) { return h.id === allyHouseId && !h.isPlayer; });
    var target = state.houses.find(function (h) { return h.id === targetHouseId && !h.isPlayer && h.id !== allyHouseId; });
    var hasPact = hasMarriagePact(state, allyHouseId);
    if (!ally || (!ally.isAlly && !hasPact && !ally.vassalToPlayer)) {
      return { ok: false, message: 'Закликати в похід можна лише союзний Дім (після шлюбу або васалітету).' };
    }
    if (hasPact && (ally.relation || 0) < 20) {
      return { ok: false, message: 'Для спільного походу за шлюбним пактом потрібні стосунки щонайменше +20.' };
    }
    if (!target) return { ok: false, message: 'Оберіть ворожий Дім як ціль походу.' };
    if (ally.lastAllyCampaignYear === state.date.year) return { ok: false, message: 'Союзник уже висилав військо цього року.' };

    var rawCost = ally.relation >= 60 ? 0 : 60;
    var cost = hasPact ? Math.round(rawCost * 0.5) : rawCost;
    if ((state.resources.gold || 0) < cost) return { ok: false, message: 'Потрібно ' + cost + ' золота на харчі союзному війську.' };

    var allyCastle = state.world.castles.find(function (c) { return c.houseId === ally.id; });
    var targetVil = (state.world.pois || []).find(function (p) { return p.type === 'village' && p.houseId === target.id; });
    var targetCastle = state.world.castles.find(function (c) { return c.houseId === target.id; });
    var dest = targetVil || targetCastle;
    if (!allyCastle || !dest) return { ok: false, message: 'Немає шляху для союзного війська.' };

    state.resources.gold -= cost;
    ally.lastAllyCampaignYear = state.date.year;
    if (DG.World && DG.World.createRoamingParty) {
      state.world.roamingParties.push(DG.World.createRoamingParty({
        kind: 'house_war_army',
        name: 'Союзне військо «' + ally.name + '»',
        houseId: ally.id,
        heraldryColor: ally.heraldry.primary,
        tier: 2,
        x: allyCastle.x, y: allyCastle.y,
        homeCastleId: allyCastle.id,
        destPoiId: targetVil ? targetVil.id : null,
        targetX: dest.x, targetY: dest.y,
        state: 'siege',
        cargoGold: 80,
        cargoFood: 40
      }));
    }
    var msg = '‡ Союзний Дім «' + ally.name + '» відгукнувся на ваш поклик і вирушив військом на землі Дому «' + target.name + '»!';
    addEventLog(state, msg, 'dynasty');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, 'За закликом Дому «' + state.dynasty.houseName + '» армія «' + ally.name + '» іде війною на «' + target.name + '»!', allyCastle.name, 'dynasty', false);
    }
    return { ok: true, message: msg };
  }

  function executeFeudRaid(state, houseId) {
    var house = state.houses.find(function (h) { return h.id === houseId; });
    if (!house || !house.isFeud) return { ok: false, message: 'Між вами не оголошено ворожнечі.' };
    if (house.lastRaidYear === state.date.year) {
      return { ok: false, message: 'Набіг чи диверсію проти цього Дому вже проведено цього року.' };
    }

    var lord = state.characters[state.dynasty.currentLordId];
    var eff = getEffectiveStats(lord);
    house.lastRaidYear = state.date.year;

    var roll = eff.combat * 0.65 + eff.intrigue * 0.65 + Math.random() * 6;
    if (roll >= 10) {
      var loot = 60 + Math.floor(Math.random() * 35);
      state.resources.gold += loot;
      DG.World.addFood(state, 24);
      state.resources.fame += 10;
      house.relation = DG.Utils.clamp(house.relation - 15, -100, 100);
      var okMsg = 'Нічний набіг на землі Дому «' + house.name + '» приніс +' + loot + ' золота та +24 їжі!';
      addEventLog(state, okMsg, 'dynasty');
      return { ok: true, message: okMsg };
    } else {
      lord.health = Math.max(1, lord.health - 14);
      house.relation = DG.Utils.clamp(house.relation - 10, -100, 100);
      var fMsg = 'Варта Дому «' + house.name + '» влаштувала засідку — загін відступив (-14 здоров\'я).';
      addEventLog(state, fMsg, 'danger');
      return { ok: false, message: fMsg };
    }
  }

  function addEventLog(state, text, type) {
    if (!state.eventLog) state.eventLog = [];
    state.eventLog.unshift({
      date: DG.Utils.formatDate(state.date),
      text: text,
      type: type || 'normal'
    });
    if (state.eventLog.length > 50) {
      state.eventLog.length = 50;
    }
  }

  function getLivingChildren(state, parentId) {
    return state.dynasty.memberIds
      .map(function (id) { return state.characters[id]; })
      .filter(function (c) {
        return c && c.isAlive && c.parentIds && c.parentIds.indexOf(parentId) !== -1;
      });
  }

  function getPlayerMonthlyIncome(state) {
    var lord = state.characters[state.dynasty.currentLordId];
    var lordStats = getEffectiveStats(lord);
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var isLandless = !playerHouse || playerHouse.isLandless;

    var castleGold = (!isLandless && playerHouse.castleId)
      ? (75 + Math.floor(lordStats.leadership * 3.5) + Math.floor(state.resources.fame * 0.12))
      : 0;

    var playerVillages = (state.world && Array.isArray(state.world.pois) ? state.world.pois : []).filter(function (p) {
      return p.type === 'village' && p.houseId === state.dynasty.playerHouseId;
    });

    var activeVillages = 0;
    var threatenedVillages = 0;
    var villageGold = 0;
    var villageFood = 0;

    playerVillages.forEach(function (v) {
      if (v.underThreat) threatenedVillages += 1;
      if ((v.raidedMonths || 0) > 0) return;
      activeVillages += 1;
      villageGold += 15 + Math.floor((v.prosperity || 60) * 0.18);
      villageFood += 12;
    });

    var titleDef = state.dynasty && state.dynasty.royalTitle ? ROYAL_TITLES[state.dynasty.royalTitle] : null;
    var titleMult = 1 + (titleDef ? (titleDef.taxBonus || 0) : 0);
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { taxMult: 1 };
    var vassalHouses = state.houses.filter(function (h) {
      return h.vassalToPlayer && !h.isPlayer && (h.vassalLoyalty == null || h.vassalLoyalty >= 25);
    });
    var vassalTaxGold = vassalHouses.length * 22;
    var crownTaxGold = playerHouse && playerHouse.isKing ? 50 : 0;
    var grossGold = Math.round((castleGold + villageGold + vassalTaxGold + crownTaxGold) * titleMult * (cMods.taxMult || 1));
    var titheGold = (!isLandless && !(playerHouse && playerHouse.isKing) && grossGold > 0) ? Math.max(1, Math.round(grossGold * 0.1)) : 0;
    var netGold = grossGold - titheGold;

    return {
      isLandless: isLandless,
      castleGold: castleGold,
      villageGold: villageGold,
      vassalTaxGold: vassalTaxGold,
      crownTaxGold: crownTaxGold,
      titheGold: titheGold,
      netGold: netGold,
      villageFood: villageFood,
      totalVillages: playerVillages.length,
      activeVillages: activeVillages,
      threatenedVillages: threatenedVillages
    };
  }

  function spawnChild(state, parentA, parentB, rng) {
    var r = rng || Math.random;
    var gender = r() < 0.55 ? 'male' : 'female';
    var traits = inheritTraits(parentA, parentB, r);
    var dna = DG.Portrait.mixDNA(parentA.dna, parentB.dna, gender, r);

    var statAvg = function (k) {
      var a = (parentA.baseStats && parentA.baseStats[k]) || 5;
      var b = (parentB.baseStats && parentB.baseStats[k]) || 5;
      return DG.Utils.clamp(Math.round((a + b) * 0.5) + DG.Utils.randInt(-1, 2, r), 3, 10);
    };

    var child = createCharacter({
      gender: gender,
      age: 0,
      birthYear: state.date.year,
      birthMonth: state.date.month,
      traits: traits,
      dna: dna,
      baseStats: {
        combat: statAvg('combat'),
        defense: statAvg('defense'),
        leadership: statAvg('leadership'),
        intrigue: statAvg('intrigue')
      },
      parentIds: [parentA.id, parentB.id],
      houseId: state.dynasty.playerHouseId,
      isRuler: false
    }, r);

    state.characters[child.id] = child;
    state.dynasty.memberIds.push(child.id);
    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(child, state, null);
    }

    if (parentA.achievements) parentA.achievements.childrenBorn += 1;

    if (!state.dynasty.designatedHeirId || !state.characters[state.dynasty.designatedHeirId] || !state.characters[state.dynasty.designatedHeirId].isAlive) {
      state.dynasty.designatedHeirId = child.id;
    }

    var traitNames = child.traits.map(function (t) { return DG.Data.TRAITS[t].name; }).join(', ');
    var bornLabel = child.gender === 'female' ? 'народилася донька' : 'народився син';
    addEventLog(
      state,
      'У Домі «' + state.dynasty.houseName + '» ' + bornLabel + ': ' + child.name + (traitNames ? ' (' + traitNames + ')' : '') + '!',
      'dynasty'
    );
    return child;
  }

  function isImmortalCharacter(char) {
    return Boolean(char && (char.curse === 'vampire' || char.specialClass === 'leshy' || char.immortal));
  }

  function computeMonthlyDeathChance(char) {
    if (!char) return 0;
    if (typeof char.health === 'number' && char.health <= 0) return 1.0;
    if (isImmortalCharacter(char)) return 0;
    var age = char.age;
    if (age < 60 && char.health > 20) return 0;

    var chance = 0;
    if (age >= 60) {
      chance = 0.012 + Math.pow((age - 59) / 24, 2.2) * 0.28;
    }
    if (age >= 84) chance = 1.0;

    var traitMult = 1.0;
    (char.traits || []).forEach(function (tid) {
      var t = DG.Data.TRAITS[tid];
      if (t && t.mortalityMult) traitMult *= t.mortalityMult;
    });

    if (char.health < 45) traitMult *= 1.45;
    if (char.health <= 0) return 1.0;

    return DG.Utils.clamp(chance * traitMult, 0, 1);
  }

  function recordChronicleEntry(state, deceased, causeOfDeath) {
    if (!state.chronicle) state.chronicle = [];
    var stats = getEffectiveStats(deceased);
    var ach = deceased.achievements || {};
    var yearsRuled = Math.max(1, state.date.year - (deceased.reignStartYear || state.date.year));
    var bBuilt = 0;
    if (state.castleUpgrades) {
      Object.keys(state.castleUpgrades).forEach(function (k) {
        bBuilt += Math.max(0, (state.castleUpgrades[k] || 1) - 1);
      });
    }

    state.chronicle.unshift({
      charId: deceased.id,
      name: deceased.name,
      ageAtDeath: deceased.age,
      reignStart: deceased.reignStartYear || state.date.year,
      reignEnd: state.date.year,
      yearsRuled: yearsRuled,
      causeOfDeath: causeOfDeath,
      traits: deceased.traits.slice(),
      stats: stats,
      achievements: {
        marriages: ach.marriages || 0,
        childrenBorn: ach.childrenBorn || 0,
        castlesVisited: ach.castlesVisited || 0,
        eventsResolved: ach.eventsResolved || 0,
        diplomacyDeals: ach.diplomacyDeals || 0,
        battlesWon: ach.battlesWon || 0,
        enemiesKilled: ach.enemiesKilled || 0,
        buildingsBuilt: bBuilt
      },
      fameAtDeath: state.resources.fame
    });
  }

  function triggerLordDeath(state, lord, causeOfDeath) {
    lord.isAlive = false;
    lord.isRuler = false;
    recordChronicleEntry(state, lord, causeOfDeath);
    addEventLog(
      state,
      lord.name + ' відійшов у вічність у віці ' + lord.age + ' р. (' + causeOfDeath + ').',
      'danger'
    );
    state.party.path = [];
    state.pendingSuccession = {
      deceasedId: lord.id,
      causeOfDeath: causeOfDeath,
      year: state.date.year
    };
    if (state && state.ironman && DG.Storage && typeof DG.Storage.saveAuto === 'function') {
      DG.Storage.saveAuto(state, 'ironman_lord_death');
    }
  }

  function assignMinorRegent(state, deceasedId) {
    var deceased = deceasedId ? state.characters[deceasedId] : null;
    if (deceased && deceased.spouseId && state.characters[deceased.spouseId] && state.characters[deceased.spouseId].isAlive) {
      var sp = state.characters[deceased.spouseId];
      return { name: sp.name, roleName: 'Мати/Батько-регент', opinion: 45, dna: sp.dna, age: sp.age, gender: sp.gender };
    }
    if (state.council && state.council.members) {
      var best = null;
      var bestRole = null;
      Object.keys(state.council.members).forEach(function (rk) {
        var m = state.council.members[rk];
        if (m && (!best || (m.skill || 0) > (best.skill || 0))) {
          best = m;
          bestRole = (DG.Council && DG.Council.ROLES[rk]) ? DG.Council.ROLES[rk].title : 'Радник';
        }
      });
      if (best) {
        return { name: best.name, roleName: bestRole + '-регент', opinion: best.opinion || 10, dna: best.dna, age: best.age, gender: best.gender };
      }
    }
    return { name: 'Старший каштелян', roleName: 'Управитель-регент', opinion: 15 };
  }

  function applySuccession(state, chosenHeirId, opts) {
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var hasCrown = playerHouse ? !playerHouse.isLandless : false;
    var deceasedId = state.pendingSuccession ? state.pendingSuccession.deceasedId : state.dynasty.currentLordId;
    var kidsBefore = deceasedId ? getLivingChildren(state, deceasedId) : [];
    kidsBefore.sort(function (a, b) { return (b.age || 0) - (a.age || 0); });
    var eldestKid = kidsBefore.length ? kidsBefore[0] : null;

    function returnFighterGearToArmory(f) {
      if (!f || !f.equipment || !Array.isArray(state.armory)) return;
      ['weapon', 'shield', 'helmet', 'armor', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
        var itId = f.equipment[sl];
        if (!itId) return;
        if (f.armorLocked && (sl === 'armor' || sl === 'helmet')) return;
        var itDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itId];
        if (itDef && itDef.isNatural) return;
        if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itId, { forceKeep: true, silent: true });
        else state.armory.push(itId);
        f.equipment[sl] = null;
      });
    }

    var newLord = chosenHeirId ? state.characters[chosenHeirId] : null;
    var promotedVet = null;
    if (opts && opts.mode === 'roster_successor') {
      var rRes = promoteRosterSuccessor(state, opts.fighterId, opts);
      if (rRes && rRes.ok) return rRes.newLord;
    }
    if (opts && opts.mode === 'veteran') {
      var vet = getMostLoyalVeteran(state);
      if (vet) {
        promotedVet = vet;
        var rV = DG.Utils.createRng(vet.id || Date.now());
        newLord = createCharacter({
          name: vet.name,
          gender: vet.gender || 'male',
          age: vet.age || 28,
          currentYear: state.date.year,
          dna: vet.dna,
          traits: vet.traits && vet.traits.length ? vet.traits : ['brave', 'strong'],
          baseStats: {
            combat: Math.min(13, 6 + Math.floor((vet.level || 1) * 0.8)),
            defense: Math.min(12, 5 + Math.floor((vet.level || 1) * 0.7)),
            leadership: 7,
            intrigue: 5
          },
          houseId: state.dynasty.playerHouseId,
          isRuler: true,
          hasCrown: hasCrown,
          reignStartYear: state.date.year
        }, rV);
        if (vet.specialClass) newLord.specialClass = vet.specialClass;
        if (vet.curse) newLord.curse = vet.curse;
        if (vet.curse === 'vampire' || vet.isVampire || vet.specialClass === 'leshy') newLord.immortal = true;
        state.characters[newLord.id] = newLord;
        state.dynasty.memberIds.push(newLord.id);
        state.roster = (state.roster || []).filter(function (x) { return x.id !== vet.id; });
        state.reserve = (state.reserve || []).filter(function (x) { return x.id !== vet.id; });
        state.resources.fame = Math.max(0, Math.round(state.resources.fame * 0.75));
        addEventLog(state, '‡ Названий спадкоємець! Вірний ветеран гвардії ' + newLord.name + ' прийняв ім\'я та прапор Дому (-25% Слави).', 'dynasty');
      }
    }

    if (!newLord || !newLord.isAlive) {
      var rng = DG.Utils.createRng(state.worldSeed + '_' + state.date.year + '_cousin');
      newLord = createCharacter({
        age: DG.Utils.randInt(19, 27, rng),
        currentYear: state.date.year,
        houseId: state.dynasty.playerHouseId,
        isRuler: true,
        hasCrown: hasCrown,
        reignStartYear: state.date.year
      }, rng);
      var oId = state.originId || 'noble';
      if (oId === 'vampire') { newLord.curse = 'vampire'; newLord.specialClass = 'vampire'; newLord.immortal = true; }
      else if (oId === 'werewolf') { newLord.curse = 'werewolf'; newLord.specialClass = 'werewolf'; }
      else if (oId === 'necromancer' || oId === 'witch' || oId === 'dhampir' || oId === 'cursed_knight' || oId === 'plague_doctor' || oId === 'ulfhednar') {
        newLord.specialClass = oId;
      } else if (oId === 'leshy') {
        newLord.specialClass = 'leshy';
        newLord.immortal = true;
      }
      state.characters[newLord.id] = newLord;
      state.dynasty.memberIds.push(newLord.id);
      state.resources.fame = Math.max(0, Math.round(state.resources.fame * 0.6));
      addEventLog(
        state,
        'Пряма гілка урвалася! Загін і рід очолив далекий родич ' + newLord.name + ' (Слава впала).',
        'dynasty'
      );
    } else if (!opts || opts.mode !== 'veteran') {
      newLord.isRuler = true;
      newLord.hasCrown = hasCrown;
      newLord.reignStartYear = state.date.year;
      if (eldestKid && eldestKid.id !== newLord.id && eldestKid.isAlive) {
        eldestKid.disinheritedGrudge = true;
        state.resources.fame = Math.max(0, (state.resources.fame || 0) - 12);
        addEventLog(state, '◆ Старший спадкоємець ' + eldestKid.name + ' ображений обходом права первородства (-12 Слави)!', 'danger');
      }
      addEventLog(
        state,
        'Новим Головою Дому «' + state.dynasty.houseName + '» проголошено ' + newLord.name + ' (' + newLord.age + ' р.)!',
        'dynasty'
      );
    }

    if ((newLord.age || 0) < 16) {
      state.dynasty.regent = assignMinorRegent(state, deceasedId);
      addEventLog(state, '♛ Через малоліття (' + newLord.age + ' р.) регентом Дому призначено: ' + state.dynasty.regent.name + ' (' + state.dynasty.regent.roleName + ').', 'dynasty');
    } else {
      state.dynasty.regent = null;
    }

    state.dynasty.currentLordId = newLord.id;
    state.dynasty.feastBonusMonths = 0;

    var children = getLivingChildren(state, newLord.id);
    state.dynasty.designatedHeirId = children.length ? children[0].id : null;
    state.pendingSuccession = null;
    state.pendingChildEvent = null;

    // Якщо у роду є замок — повертаємо туди, інакше загін лишається на місці походу
    var homeCastle = (playerHouse && playerHouse.castleId)
      ? state.world.castles.find(function (c) { return c.id === playerHouse.castleId; })
      : null;
    if (homeCastle) {
      state.party.tileX = homeCastle.x;
      state.party.tileY = homeCastle.y;
      state.party.px = homeCastle.x * state.world.tileSize + state.world.tileSize * 0.5;
      state.party.py = homeCastle.y * state.world.tileSize + state.world.tileSize * 0.5;
    }
    state.party.path = [];
    state.party.pendingCastleId = null;
    state.party.pendingPoiId = null;
    state.party.pendingRoamingId = null;

    // Передаємо командування загоном новому Голові Дому та спадкові реліквії / іменну зброю
    if (DG.Roster) {
      var prevLordFighter = (state.roster || []).find(function (f) { return f.isLord; });
      var prevLordChar = deceasedId && state.characters ? state.characters[deceasedId] : null;
      var prevLordName = prevLordChar ? prevLordChar.name : 'Попередній Голова';
      var inheritedHeirlooms = Array.isArray(state.dynasty._pendingHeirlooms) ? state.dynasty._pendingHeirlooms.slice() : [];
      state.dynasty._pendingHeirlooms = [];
      if (prevLordFighter && prevLordFighter.equipment) {
        ['weapon', 'armor'].forEach(function (hsl) {
          var hid = prevLordFighter.equipment[hsl];
          var hDef = hid && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[hid] : null;
          if (hDef && (hDef.isNamed || hDef.isRelic || hDef.isFamed)) {
            if (!inheritedHeirlooms.some(function (x) { return x.id === hid; })) {
              inheritedHeirlooms.push({ slot: hsl, id: hid });
            }
          }
        });
      }
      var existingNewFighter = null;
      if (!promotedVet) {
        ['roster', 'reserve', 'dynastyPool'].forEach(function (pk) {
          if (existingNewFighter || !Array.isArray(state[pk])) return;
          var idx = state[pk].findIndex(function (f) { return f && f.charId === newLord.id && !f.isLord; });
          if (idx !== -1) existingNewFighter = state[pk].splice(idx, 1)[0];
        });
      }
      if (prevLordFighter) {
        returnFighterGearToArmory(prevLordFighter);
      }
      if (promotedVet) {
        var rIdx = (state.roster || []).indexOf(prevLordFighter);
        if (rIdx !== -1) state.roster.splice(rIdx, 1);
        promotedVet.isLord = true;
        promotedVet.isHeir = false;
        promotedVet.isRelative = true;
        promotedVet.charId = newLord.id;
        promotedVet.dailyWage = 0;
        promotedVet.role = 'Голова Дому';
        promotedVet.formationRow = 'front';
        promotedVet.formationSlot = (prevLordFighter && prevLordFighter.formationSlot != null) ? prevLordFighter.formationSlot : 2;
        state.roster.unshift(promotedVet);
      } else if (existingNewFighter) {
        var oldIdx = (state.roster || []).indexOf(prevLordFighter);
        if (oldIdx !== -1) state.roster.splice(oldIdx, 1);
        existingNewFighter.isLord = true;
        existingNewFighter.isHeir = false;
        existingNewFighter.isRelative = true;
        existingNewFighter.dailyWage = 0;
        existingNewFighter.role = 'Голова Дому';
        existingNewFighter.formationRow = (prevLordFighter && prevLordFighter.formationRow) || 'front';
        existingNewFighter.formationSlot = (prevLordFighter && prevLordFighter.formationSlot != null) ? prevLordFighter.formationSlot : 2;
        state.roster.unshift(existingNewFighter);
      } else if (prevLordFighter) {
        prevLordFighter.level = 1;
        prevLordFighter.xp = 0;
        prevLordFighter.perks = Array.isArray(newLord.educationPerks) ? newLord.educationPerks.slice() : [];
        prevLordFighter.specialClass = newLord.specialClass || null;
        prevLordFighter.curse = newLord.curse || null;
        prevLordFighter.isVampire = Boolean(newLord.curse === 'vampire');
        prevLordFighter.isWerewolf = Boolean(newLord.curse === 'werewolf');
        prevLordFighter.isNecromancer = Boolean(newLord.specialClass === 'necromancer');
        prevLordFighter.isWitch = Boolean(newLord.specialClass === 'witch');
        prevLordFighter.armorLocked = Boolean(newLord.specialClass === 'cursed_knight');
        prevLordFighter.injuries = (newLord.injuries || []).slice();
        prevLordFighter.equipment = {
          weapon: 'arming_sword',
          shield: 'buckler',
          helmet: 'padded_cap',
          armor: 'gambeson',
          accessory: null,
          bag1: null,
          bag2: null,
          bag3: null,
          bag4: null
        };
      }
      var lordF = DG.Roster.syncLordFighter(state);
      var heirloomNames = [];
      if (lordF && Array.isArray(state.armory) && Array.isArray(state.dynasty.relics) && state.dynasty.relics.length) {
        state.dynasty.relics.forEach(function (rel) {
          var aIdx = state.armory.indexOf(rel.id);
          if (aIdx !== -1) {
            DG.Roster.equipItem(state, lordF.id, aIdx, rel.kind === 'armor' ? 'armor' : 'weapon');
            heirloomNames.push(rel.name);
          }
        });
      }
      if (lordF && inheritedHeirlooms.length && Array.isArray(state.armory)) {
        inheritedHeirlooms.forEach(function (ih) {
          var hIdx = state.armory.indexOf(ih.id);
          if (hIdx !== -1) {
            if (!(lordF.armorLocked && ih.slot === 'armor')) {
              DG.Roster.equipItem(state, lordF.id, hIdx, ih.slot === 'armor' ? 'armor' : 'weapon');
            }
          }
          var itemObj = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[ih.id] : null;
          if (itemObj) {
            itemObj.isHeirloom = true;
            itemObj.inheritedFrom = prevLordName;
            itemObj.generationsHeld = (itemObj.generationsHeld || 1) + 1;
            if (itemObj.isNamed && DG.Roster.registerNamedItem) {
              DG.Roster.registerNamedItem(state, itemObj);
            } else if (itemObj.isRelic && Array.isArray(state.dynasty.relics)) {
              var relDesc = state.dynasty.relics.find(function (r) { return r && r.id === ih.id; });
              if (relDesc) {
                relDesc.isHeirloom = true;
                relDesc.inheritedFrom = prevLordName;
                relDesc.generationsHeld = itemObj.generationsHeld;
                if (DG.Stronghold && DG.Stronghold.registerRelicDescriptor) DG.Stronghold.registerRelicDescriptor(relDesc);
              }
            } else if (itemObj.isFamed && Array.isArray(state.dynasty.famedItems)) {
              var famDesc = state.dynasty.famedItems.find(function (fi) { return fi && fi.id === ih.id; });
              if (famDesc) {
                famDesc.isHeirloom = true;
                famDesc.inheritedFrom = prevLordName;
                famDesc.generationsHeld = itemObj.generationsHeld;
                if (DG.Stronghold && DG.Stronghold.registerFamedItemDescriptor) DG.Stronghold.registerFamedItemDescriptor(famDesc);
              }
            }
            if (heirloomNames.indexOf(itemObj.name) === -1) heirloomNames.push(itemObj.name);
          }
        });
        lordF.heirloomMoraleBonus = true;
        if (heirloomNames.length) {
          addEventLog(
            state,
            '♛ СПАДКОВІСТЬ РОДУ: ' + newLord.name + ' успадкував(ла) родинне спорядження (' + heirloomNames.join(', ') + ') від ' + prevLordName + ' (+12 Рішучості та Впевнений дух у бою)!',
            'dynasty'
          );
        }
      }
    }

    applySuccessionReactions(state, newLord);
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state);
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('blood_dynasty', state);
      var hasFamedOrRelic = Boolean(
        (state.dynasty && ((state.dynasty.famedItems && state.dynasty.famedItems.length) || (state.dynasty.relics && state.dynasty.relics.length))) ||
        ((state.roster || []).some(function (f) {
          if (!f || !f.equipment) return false;
          return ['weapon', 'armor', 'helmet', 'shield'].some(function (sl) {
            var it = f.equipment[sl] && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[f.equipment[sl]] : null;
            return Boolean(it && (it.isFamed || it.isRelic || it.isNamed || it.isHeirloom));
          });
        }))
      );
      if (hasFamedOrRelic) DG.Meta.unlock('legacy_of_steel', state);
    }

    return newLord;
  }

  function applySuccessionReactions(state, newLord) {
    if (!state || !state.houses || !newLord) return;
    var allyReset = 0;
    var hostileProvoked = 0;
    state.houses.forEach(function (h) {
      if (h.isPlayer) return;
      if (h.isAlly) {
        h.relation = DG.Utils.clamp(h.relation - 8, -100, 100);
        allyReset += 1;
      } else if (!h.isKing && (h.relation < -20 || h.isFeud) && (newLord.age < 25 || (state.resources.fame || 0) < 90)) {
        h.relation = DG.Utils.clamp(h.relation - 14, -100, 100);
        if (h.relation < -55) h.isFeud = true;
        hostileProvoked += 1;
      } else {
        h.relation = DG.Utils.clamp((h.relation || 0) - 6, -100, 100);
      }
    });
    if (allyReset > 0) {
      addEventLog(state, 'Усі Доми насторожено оцінюють нового правителя (-6/-8 стос.): підтвердіть авторитет ділом!', 'normal');
    }
    if (hostileProvoked > 0 && DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, 'Побачивши зміну влади у Домі «' + state.dynasty.houseName + '», ворожі лорди готують напади!', state.dynasty.houseName, 'danger', false);
    }
  }

  function replenishHouseCandidates(house, currentYear, rng, state) {
    if (!house || house.isPlayer) return;
    var r = rng || Math.random;
    var pool = getHouseHeirs(house).filter(function (c) { return c.age <= 44; });
    var targetCount = house.isKing ? 3 : 2;
    while (pool.length < targetCount) {
      var hasMale = pool.some(function (c) { return c.gender === 'male'; });
      var hasFemale = pool.some(function (c) { return c.gender === 'female'; });
      var pickGender = !hasFemale ? 'female' : (!hasMale ? 'male' : (r() < 0.5 ? 'female' : 'male'));
      var lordDna = house.lord ? house.lord.dna : null;
      var childDna = (lordDna && DG.Portrait && DG.Portrait.mixDNA)
        ? DG.Portrait.mixDNA(lordDna, DG.Portrait.generateDNA(r, pickGender), pickGender, r)
        : undefined;
      var newCand = createCharacter({
        age: DG.Utils.randInt(16, 26, r),
        currentYear: currentYear,
        houseId: house.id,
        gender: pickGender,
        dna: childDna,
        parentIds: house.lord ? [house.lord.id] : []
      }, r);
      if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
        DG.Portrait.ensureCharacterPortrait(newCand, state || null, {
          region: house.kingdomIndex === 1 ? 'south' : 'north',
          isRoyalHouse: Boolean(house.isKing)
        });
      }
      pool.push(newCand);
    }
    house.heirs = pool;
  }

  function processKingdomPolitics(state, r) {
    if (!state.realmDiplomacy) {
      state.realmDiplomacy = { status: 'PEACE', sinceYear: state.date.year, monthsInStatus: 0, warCount: 0 };
    }
    var rd = state.realmDiplomacy;
    rd.monthsInStatus = (rd.monthsInStatus || 0) + 1;

    if (rd.status === 'PEACE' && rd.monthsInStatus >= 14 && r() < 0.08) {
      rd.status = 'WAR';
      rd.sinceYear = state.date.year;
      rd.monthsInStatus = 0;
      rd.warCount = (rd.warCount || 0) + 1;
      addEventLog(state, 'Північне та Південне Королівства оголосили війну! На кордоні спалахнули сутички.', 'danger');
    } else if (rd.status === 'WAR' && rd.monthsInStatus >= 9 && r() < 0.14) {
      rd.status = 'TRUCE';
      rd.sinceYear = state.date.year;
      rd.monthsInStatus = 0;
      addEventLog(state, 'Після виснажливих боїв королі Півночі та Півдня уклали перемир\'я.', 'dynasty');
    } else if (rd.status === 'TRUCE' && rd.monthsInStatus >= 10 && r() < 0.2) {
      rd.status = 'PEACE';
      rd.sinceYear = state.date.year;
      rd.monthsInStatus = 0;
      addEventLog(state, 'Строк перемир\'я сплив — у краї встановився крихкий мир.', 'normal');
    }
  }

  function processMonthlyTick(state, rng) {
    var r = rng || Math.random;
    var lord = state.characters[state.dynasty.currentLordId];
    if (!lord || !lord.isAlive) return;

    // 1. Податки з Родового Замку та підвладних сіл (із десятиною Королю)
    var income = getPlayerMonthlyIncome(state);
    state.resources.gold += income.netGold;
    DG.World.addFood(state, income.villageFood);

    var homeCastle = state.world.castles.find(function (c) { return c.isPlayer; });
    if (homeCastle && Math.abs(state.party.tileX - homeCastle.x) <= 2 && Math.abs(state.party.tileY - homeCastle.y) <= 2) {
      DG.World.addFood(state, 8);
      lord.health = Math.min(lord.maxHealth, lord.health + 4);
    }

    // 2. Загроза селам гравця та відновлення
    var hasFeud = state.houses.some(function (h) { return h.isFeud; });
    var isWar = state.realmDiplomacy && state.realmDiplomacy.status === 'WAR';
    var threatChance = (isWar || hasFeud) ? 0.12 : 0.045;

    var playerVillages = (state.world.pois || []).filter(function (p) {
      return p.type === 'village' && p.houseId === state.dynasty.playerHouseId;
    });

    playerVillages.forEach(function (v) {
      if (v.raidedMonths > 0 && !(v.raidedDaysLeft > 0)) {
        v.raidedMonths -= 1;
        if (v.raidedMonths === 0) {
          addEventLog(state, 'Село «' + v.name + '» оговталося після набігу й знову сплачує податок.', 'good');
        }
      } else if (v.underThreat) {
        v.threatMonthsLeft -= 1;
        if (v.threatMonthsLeft <= 0) {
          v.underThreat = false;
          v.raidedMonths = 3;
          addEventLog(state, 'Мародери розграбували незахищене село «' + v.name + '»! Дохід призупинено на 3 міс.', 'danger');
        }
      }
    });

    if (playerVillages.every(function (v) { return !v.underThreat && !v.raidedMonths; }) && playerVillages.length > 0 && r() < threatChance) {
      var targetV = DG.Utils.pick(playerVillages, r);
      targetV.underThreat = true;
      targetV.threatMonthsLeft = 3;
      addEventLog(state, 'Тривога! На ваше село «' + targetV.name + '» сунуть нальотчики — вирушіть туди для захисту!', 'danger');
    }

    // 3. Політика Королівств (війни та перемир'я) та щомісячний тік васалів
    processKingdomPolitics(state, r);
    tickVassalsMonthly(state, r);

    // 4. Старіння персонажів династії, виховання дітей та регентство
    Object.keys(state.characters).forEach(function (cid) {
      var ch = state.characters[cid];
      if (!ch || !ch.isAlive || ch.isVassalLord) return;
      if (ch.birthMonth === state.date.month) {
        ch.age += 1;
        applyGuardianYearlyStep(state, ch);
        var isDirectKid = Array.isArray(ch.parentIds) && ch.parentIds.indexOf(lord.id) !== -1;
        if (isDirectKid && ch.age === 6 && !ch.guardian && !state.pendingChildEvent) {
          state.pendingChildEvent = { kind: 'choose_path', childId: ch.id };
          addEventLog(state, '§ ' + ch.name + ' виповнилося 6 років — час обрати шлях навчання й опікуна!', 'dynasty');
        } else if (isDirectKid && (ch.age === 10 || ch.age === 14) && !state.pendingChildEvent) {
          var doneIds = ch.upbringingEventsDone || [];
          var avail = CHILD_UPBRINGING_EVENTS.filter(function (ev) { return doneIds.indexOf(ev.id) === -1; });
          if (avail.length > 0) {
            var evPick = DG.Utils.pick(avail, r);
            state.pendingChildEvent = { kind: 'upbringing', childId: ch.id, eventId: evPick.id };
          }
        }
        if (ch.age === 16 && ch.id !== lord.id) {
          addEventLog(state, '§ ' + ch.name + ' досягає повноліття (16 р.) і тепер може стати в бойовий стрій гвардії або до Таємної Ради!', 'good');
        }
        if (ch.age >= 62 && !isImmortalCharacter(ch)) {
          ch.health = Math.max(15, ch.health - DG.Utils.randInt(1, 3, r));
        }
      }
    });

    if (state.dynasty.regent) {
      if ((lord.age || 0) >= 16) {
        addEventLog(state, '♛ Регентство завершено! ' + lord.name + ' досяг повноліття й перебрав повну владу Дому.', 'dynasty');
        state.dynasty.regent = null;
      } else if ((state.dynasty.regent.opinion || 0) < -20 && !state.pendingChildEvent && r() < 0.08) {
        state.pendingChildEvent = { kind: 'regent_usurp' };
      }
    }

    // 5. Народження дітей
    var checkBirthFor = function (parent) {
      if (!parent || !parent.isAlive || !parent.spouseId) return;
      var spouse = state.characters[parent.spouseId];
      if (!spouse || !spouse.isAlive) return;
      var mother = parent.gender === 'female' ? parent : spouse;
      if (mother.age < 16 || mother.age > 44) return;
      var kids = getLivingChildren(state, parent.id);
      if (kids.length >= 6) return;

      var bonus = (state.dynasty.feastBonusMonths > 0) ? 0.08 : 0;
      if (r() < 0.11 + bonus) {
        spawnChild(state, parent, spouse, r);
      }
    };

    checkBirthFor(lord);
    if (state.dynasty.feastBonusMonths > 0) state.dynasty.feastBonusMonths -= 1;

    getLivingChildren(state, lord.id).forEach(function (child) {
      if (child.spouseId && getLivingChildren(state, child.id).length < 3) {
        checkBirthFor(child);
      }
    });

    // 6. Старіння та династії Королів і Васалів
    (state.houses || []).forEach(function (house) {
      if (house.isPlayer) return;
      if (house.lord && house.lord.birthMonth === state.date.month) {
        house.lord.age += 1;
      }
      var heirs = getHouseHeirs(house);
      heirs.forEach(function (h) {
        if (h.birthMonth === state.date.month) h.age += 1;
      });
      if (house.lord && house.lord.age >= 62 && r() < computeMonthlyDeathChance(house.lord)) {
        var oldName = house.lord.name;
        var nextHeir = heirs.length > 0 ? heirs.shift() : null;
        if (nextHeir) {
          nextHeir.isRuler = true;
          house.lord = nextHeir;
        } else {
          house.lord = createCharacter({
            age: DG.Utils.randInt(22, 34, r),
            currentYear: state.date.year,
            houseId: house.id,
            isRuler: true
          }, r);
        }
        if (house.lord && DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
          DG.Portrait.ensureCharacterPortrait(house.lord, state, {
            region: house.kingdomIndex === 1 ? 'south' : 'north',
            isKing: Boolean(house.isKing),
            isRoyalHouse: Boolean(house.isKing)
          });
        }
        var oldIsFem = house.lord && house.lord.gender === 'female';
        var titleWord = house.isKing ? 'Король' : 'Лорд';
        var inheritVerb = oldIsFem ? 'успадкувала' : 'успадкував';
        addEventLog(state, titleWord + ' ' + oldName + ' (Дім «' + house.name + '») помер. Владу ' + inheritVerb + ' ' + house.lord.name + '.', 'normal');
      }
      replenishHouseCandidates(house, state.date.year, r, state);
      house.foodStock = Math.min(200, (house.foodStock || 80) + 12);
    });

    if (state.world && Array.isArray(state.world.pois)) {
      state.world.pois.forEach(function (poi) {
        if (poi.type === 'village' || poi.type === 'camp' || poi.type === 'crossroads') {
          poi.foodStock = Math.min(95, (poi.foodStock || 45) + 12);
        }
      });
    }

    // 7. Смерть дружини та Голови Дому
    if (lord.spouseId) {
      var sp = state.characters[lord.spouseId];
      if (sp && sp.isAlive && r() < computeMonthlyDeathChance(sp)) {
        sp.isAlive = false;
        lord.spouseId = null;
        addEventLog(state, sp.name + ', дружина Голови Дому, померла у віці ' + sp.age + ' р.', 'danger');
      }
    }

    var deathChance = computeMonthlyDeathChance(lord);
    if (deathChance > 0 && r() < deathChance) {
      var cause = lord.age >= 60 ? 'Відійшов від старості та виснаження' : 'Загинув від тяжкої недуги';
      triggerLordDeath(state, lord, cause);
    }
  }

  function getHouse(state, houseId) {
    if (!state || !Array.isArray(state.houses) || !houseId) return null;
    return state.houses.find(function (h) { return h.id === houseId; }) || null;
  }

  function changeRelation(state, houseId, delta) {
    var h = getHouse(state, houseId);
    if (!h) return;
    h.relation = DG.Utils.clamp((h.relation || 0) + (delta || 0), -100, 100);
    if (h.relation < -50 && !h.isKing && !h.isPlayer && !(h.marriagePact && h.marriagePact.nonAggression)) {
      h.isFeud = true;
    }
  }

  function ensurePlayerFactionSchema(state) {
    if (!state) return null;
    if (!state.playerFaction || typeof state.playerFaction !== 'object') {
      state.playerFaction = {
        active: false,
        name: (state.dynasty && state.dynasty.houseName) || 'Вільний Дім',
        proclaimedYear: null,
        titheRate: 0.15
      };
    }
    (state.houses || []).forEach(function (h) {
      if (h && h.vassalToPlayer && !h.isPlayer) {
        if (typeof h.vassalLoyalty !== 'number') h.vassalLoyalty = 70;
        if (h.vassalDemand === undefined) h.vassalDemand = null;
      }
    });
    return state.playerFaction;
  }

  function proclaimOwnFaction(state, customName) {
    if (!state || !state.dynasty) return { ok: false, message: 'Недійсний стан гри.' };
    ensurePlayerFactionSchema(state);
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse) return { ok: false, message: 'Дім гравця не знайдено.' };
    var hasCastle = (state.world && Array.isArray(state.world.castles)) && state.world.castles.some(function (c) { return c.isPlayer; });
    if (!hasCastle) {
      return { ok: false, message: 'Щоб проголосити власну фракцію та суверенний Дім, спершу заснуйте чи захопіть Твердиню (10 000 зол.)!' };
    }
    if (state.playerFaction.active) {
      return { ok: true, faction: state.playerFaction, message: 'Ваш Дім уже проголошено незалежною фракцією!' };
    }
    var facName = (customName && String(customName).trim()) || playerHouse.name || state.dynasty.houseName;
    state.playerFaction = {
      active: true,
      name: facName,
      proclaimedYear: state.date ? state.date.year : 1142,
      titheRate: 0.15
    };
    playerHouse.isIndependentFaction = true;
    if (!playerHouse.isKing) playerHouse.titleType = 'Незалежний Дім';
    state.resources.fame = (state.resources.fame || 0) + 50;
    addEventLog(state, '♛ ПРОГОЛОШЕНО ВЛАСНУ ФРАКЦІЮ! Дім «' + facName + '» став незалежною державною силою (+50 Слави)!', 'dynasty');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, '♛ Дім «' + facName + '» проголосив суверенну фракцію на континенті!', playerHouse.castleName || facName, 'dynasty', true);
    }
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('kingmaker', state);
    }
    return { ok: true, faction: state.playerFaction, message: 'Проголошено власну фракцію «' + facName + '»! Тепер ви можете переманювати лордів у васали та скликати васальні знамена.' };
  }

  function vassalizeHouse(state, houseId, method) {
    if (!state || !state.dynasty) return { ok: false, message: 'Недійсний стан.' };
    ensurePlayerFactionSchema(state);
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse) return { ok: false, message: 'Дім гравця не знайдено.' };
    if (!playerHouse.isKing && !(state.playerFaction && state.playerFaction.active)) {
      return { ok: false, message: 'Спершу заснуйте Твердиню та проголосіть власну Фракцію (або здобудьте Корону)!' };
    }
    var house = getHouse(state, houseId);
    if (!house || house.isPlayer || house.isKing || house.vassalToPlayer) {
      return { ok: false, message: 'Цей Дім не можна зробити васалом.' };
    }
    var hasPact = hasMarriagePact(state, house.id);
    var mode = method || 'diplomacy';
    if (mode === 'intimidation') {
      if ((state.resources.fame || 0) < 80) {
        return { ok: false, message: 'Для примусового підкорення потрібна Слава ≥ 80.' };
      }
      house.vassalLoyalty = 45;
      house.relation = DG.Utils.clamp((house.relation || 0) - 10, -100, 100);
    } else {
      var cost = hasPact ? 120 : 250;
      if (!hasPact && (house.relation || 0) < 50) {
        return { ok: false, message: 'Потрібні стосунки +50 або шлюбний пакт із цим Домом.' };
      }
      if ((state.resources.gold || 0) < cost) {
        return { ok: false, message: 'Потрібно ' + cost + ' золота на васальну присягу.' };
      }
      state.resources.gold -= cost;
      house.vassalLoyalty = 75;
      house.relation = DG.Utils.clamp((house.relation || 0) + 12, -100, 100);
    }
    house.vassalToPlayer = true;
    house.vassalOverlordId = playerHouse.id;
    house.isAlly = true;
    house.isFeud = false;
    house.permanentFeud = false;
    house.vassalDemand = null;
    state.resources.fame = (state.resources.fame || 0) + 25;
    var msg = '♛ Дім «' + house.name + '» присягнув на вірність як ваш ВАСАЛ (лояльність: ' + house.vassalLoyalty + '/100, +22 зол./міс. десятини)!';
    addEventLog(state, msg, 'dynasty');
    return { ok: true, house: house, message: msg };
  }

  function triggerVassalRevolt(state, vassalHouse) {
    if (!state || !vassalHouse) return null;
    vassalHouse.vassalToPlayer = false;
    vassalHouse.vassalOverlordId = null;
    vassalHouse.isAlly = false;
    vassalHouse.isFeud = true;
    vassalHouse.vassalDemand = null;
    vassalHouse.vassalLoyalty = 0;
    vassalHouse.relation = -75;

    var vCastle = (state.world && Array.isArray(state.world.castles))
      ? state.world.castles.find(function (c) { return c.houseId === vassalHouse.id; })
      : null;
    var pCastle = (state.world && Array.isArray(state.world.castles))
      ? state.world.castles.find(function (c) { return c.isPlayer; })
      : null;
    var dest = pCastle || (state.party ? { x: state.party.tileX, y: state.party.tileY } : { x: 150, y: 90 });

    if (state.world && Array.isArray(state.world.roamingParties) && DG.World && DG.World.createRoamingParty) {
      var sx = vCastle ? vCastle.x : Math.max(10, dest.x - 14);
      var sy = vCastle ? vCastle.y : Math.max(10, dest.y - 14);
      state.world.roamingParties.push(DG.World.createRoamingParty({
        kind: 'house_war_army',
        hostile: true,
        isVassalRevolt: true,
        name: 'Бунтівне військо васала «' + vassalHouse.name + '»',
        houseId: vassalHouse.id,
        heraldryColor: (vassalHouse.heraldry && vassalHouse.heraldry.primary) || '#8a2323',
        tier: 2,
        x: sx,
        y: sy,
        homeCastleId: vCastle ? vCastle.id : null,
        targetX: dest.x,
        targetY: dest.y,
        state: 'raid',
        cargoGold: 95,
        cargoFood: 35
      }));
    }

    var msg = '⚑ ЗАКОЛОТ ВАСАЛА! Дім «' + vassalHouse.name + '» через знехтувані вимоги підняв повстання та розірвав присягу!';
    addEventLog(state, msg, 'danger');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, msg, vassalHouse.name, 'danger', true);
    }
    return { ok: true, houseId: vassalHouse.id, message: msg };
  }

  function tickVassalsMonthly(state, rng) {
    if (!state || !Array.isArray(state.houses)) return 0;
    ensurePlayerFactionSchema(state);
    var r = rng || Math.random;
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var totalDay = (state.date && state.date.totalDays) || (state.day || 1);
    var vassals = state.houses.filter(function (h) { return h.vassalToPlayer && !h.isPlayer; });
    var revolts = 0;

    vassals.forEach(function (vh, idx) {
      var ownsCastle = (state.world && Array.isArray(state.world.castles)) && state.world.castles.some(function (c) { return c.houseId === vh.id; });
      var ownVillages = (state.world && Array.isArray(state.world.pois))
        ? state.world.pois.filter(function (p) { return p.type === 'village' && p.houseId === vh.id; })
        : [];
      var hasThreatenedLand = ownVillages.some(function (v) { return v.underThreat || (v.raidedMonths || 0) > 0; });

      if (!ownsCastle && ownVillages.length === 0) {
        if (!vh.vassalDemand || vh.vassalDemand.type !== 'fief') {
          vh.vassalDemand = { type: 'fief', desc: 'Вимагає наділ (село або форпост)', createdDay: totalDay };
          addEventLog(state, '§ Васал «' + vh.name + '» вимагає земельний наділ (село) за вірну службу!', 'dynasty');
        }
        vh.vassalLoyalty = DG.Utils.clamp((vh.vassalLoyalty != null ? vh.vassalLoyalty : 70) - 10, 0, 100);
      } else if (hasThreatenedLand) {
        if (!vh.vassalDemand || vh.vassalDemand.type !== 'protection') {
          vh.vassalDemand = { type: 'protection', desc: 'Вимагає захисту своїх розграбованих земель', createdDay: totalDay };
          addEventLog(state, '◈ Васал «' + vh.name + '» благає про захист своїх земель!', 'danger');
        }
        vh.vassalLoyalty = DG.Utils.clamp((vh.vassalLoyalty != null ? vh.vassalLoyalty : 70) - 8, 0, 100);
      } else {
        if (vh.vassalDemand) vh.vassalDemand = null;
        vh.vassalLoyalty = DG.Utils.clamp((vh.vassalLoyalty != null ? vh.vassalLoyalty : 70) + 2, 0, 100);
      }

      if ((vh.vassalLoyalty != null ? vh.vassalLoyalty : 70) <= 15) {
        triggerVassalRevolt(state, vh);
        revolts += 1;
        return;
      }

      // Лояльні васали виставляють патрулі для охорони володінь гравця
      if ((vh.vassalLoyalty || 70) >= 35 && state.world && Array.isArray(state.world.roamingParties) && DG.World && DG.World.createRoamingParty) {
        var maxCap = DG.World.MAX_ROAMING_PARTIES || 56;
        var hasOwnPatrol = state.world.roamingParties.some(function (rp) { return rp.kind === 'vassal_patrol' && rp.houseId === vh.id; });
        var pCastle = state.world.castles.find(function (c) { return c.isPlayer; }) || state.world.castles[0];
        var vBase = state.world.castles.find(function (c) { return c.houseId === vh.id; }) || ownVillages[0] || pCastle;
        if (!hasOwnPatrol && vBase && state.world.roamingParties.length < maxCap && r() < 0.6) {
          var vp = DG.World.createRoamingParty({
            kind: 'vassal_patrol',
            houseId: vh.id,
            name: 'Патруль васала «' + vh.name + '»',
            x: vBase.x,
            y: vBase.y,
            targetX: pCastle ? pCastle.x : vBase.x,
            targetY: pCastle ? pCastle.y : vBase.y,
            heraldryColor: (vh.heraldry && vh.heraldry.primary) || '#4f7cac',
            hostile: false,
            tier: 2
          });
          vp.alliedToPlayer = true;
          state.world.roamingParties.push(vp);
        }
      }
    });
    return revolts;
  }

  function pacifyVassal(state, houseId, action, targetVillageId) {
    if (!state || !state.dynasty) return { ok: false, message: 'Недійсний стан.' };
    ensurePlayerFactionSchema(state);
    var vh = getHouse(state, houseId);
    if (!vh || !vh.vassalToPlayer) return { ok: false, message: 'Васала не знайдено.' };
    var pHouse = getHouse(state, state.dynasty.playerHouseId);

    if (action === 'grant_village') {
      var villages = (state.world && Array.isArray(state.world.pois))
        ? state.world.pois.filter(function (p) { return p.type === 'village' && pHouse && p.houseId === pHouse.id; })
        : [];
      var targetV = targetVillageId ? villages.find(function (v) { return v.id === targetVillageId; }) : villages[0];
      if (!targetV) return { ok: false, message: 'У вас немає вільного села для передачі васалу.' };
      if (DG.World && DG.World.transferVillageOwnership) {
        DG.World.transferVillageOwnership(state, targetV.id, vh.id);
      } else {
        targetV.houseId = vh.id;
      }
      vh.vassalLoyalty = DG.Utils.clamp((vh.vassalLoyalty || 50) + 35, 0, 100);
      vh.vassalDemand = null;
      vh.relation = DG.Utils.clamp((vh.relation || 0) + 20, -100, 100);
      var msgV = '§ Васалу «' + vh.name + '» надано село «' + targetV.name + '» (лояльність: ' + vh.vassalLoyalty + '/100)!';
      addEventLog(state, msgV, 'dynasty');
      return { ok: true, village: targetV, message: msgV };
    }

    var giftCost = 120;
    if ((state.resources.gold || 0) < giftCost) {
      return { ok: false, message: 'Потрібно 120 золота на субсидію захисту васала.' };
    }
    state.resources.gold -= giftCost;
    vh.vassalLoyalty = DG.Utils.clamp((vh.vassalLoyalty || 50) + 22, 0, 100);
    if (vh.vassalDemand && vh.vassalDemand.type === 'protection') vh.vassalDemand = null;
    vh.relation = DG.Utils.clamp((vh.relation || 0) + 10, -100, 100);
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    var msgG = '◈ Надано субсидію васалу «' + vh.name + '» (-120 зол., лояльність: ' + vh.vassalLoyalty + '/100).';
    addEventLog(state, msgG, 'good');
    return { ok: true, message: msgG };
  }

  function ensureCrownFactionSchema(state) {
    if (!state) return null;
    if (!state.crownFaction) {
      state.crownFaction = {
        active: false,
        targetKingdomId: null,
        leaderHouseId: state.dynasty ? state.dynasty.playerHouseId : 'house_player',
        members: [],
        activeWar: false,
        claimedCrown: false,
        foundedDay: 0
      };
    }
    if (!Array.isArray(state.crownFaction.members)) state.crownFaction.members = [];
    return state.crownFaction;
  }

  function createCrownFaction(state, kingdomId) {
    if (!state || !state.dynasty) return { ok: false, msg: 'Недійсний стан гри.' };
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse) return { ok: false, msg: 'Дім гравця не знайдено.' };
    if (playerHouse.isKing) return { ok: false, msg: 'Ваш Дім уже носить Королівську Корону!' };
    var cf = ensureCrownFactionSchema(state);
    if (cf.active && cf.targetKingdomId === kingdomId) {
      return { ok: true, msg: 'Фракція претендента вже діє.' };
    }
    var kHouses = (state.houses || []).filter(function (h) { return h.kingdomId === kingdomId && !h.isPlayer; });
    var king = kHouses.find(function (h) { return h.isKing; });
    if (!king) return { ok: false, msg: 'У цьому королівстві немає чинного Монарха.' };
    if ((state.resources.fame || 0) < 60 && playerHouse.isLandless) {
      return { ok: false, msg: 'Потрібен хоча б власний замок або 60 Слави, щоб заявити права на Трон!' };
    }
    cf.active = true;
    cf.targetKingdomId = kingdomId;
    cf.leaderHouseId = playerHouse.id;
    cf.members = [];
    cf.activeWar = false;
    cf.foundedDay = (state.date && state.date.totalDays) || 1;
    addEventLog(state, '♛ Дім «' + playerHouse.name + '» створив Фракцію Претендентів на Трон (' + king.name + ')!', 'dynasty');
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('shield');
    return { ok: true, msg: 'Фракцію боротьби за Корону сформовано! Заручіться підтримкою лордів.' };
  }

  function getCrownFactionStrength(state, kingdomId) {
    var cf = ensureCrownFactionSchema(state);
    var playerHouse = getHouse(state, state.dynasty && state.dynasty.playerHouseId);
    var rosterPower = (state.roster || []).reduce(function (sum, f) { return sum + ((f.hp || 0) > 0 ? 1 : 0); }, 0);
    var playerCastles = (state.world && state.world.castles ? state.world.castles : []).filter(function (c) { return c.isPlayer; }).length;
    var playerPower = 20 + rosterPower * 4 + playerCastles * 25 + Math.min(40, Math.round((state.resources.fame || 0) * 0.15));

    var alliedHouses = [];
    var memberPower = 0;
    (cf.members || []).forEach(function (hid) {
      var h = getHouse(state, hid);
      if (h && !h.isKing && !h.isLandless) {
        alliedHouses.push(h);
        memberPower += 32 + ((h.stats && h.stats.combat) || 10) * 2;
      }
    });

    var tKid = kingdomId || cf.targetKingdomId || (playerHouse && playerHouse.kingdomId);
    var king = (state.houses || []).find(function (h) { return h.kingdomId === tKid && h.isKing; });
    var loyalPower = king ? (55 + ((king.stats && king.stats.combat) || 12) * 2) : 60;
    (state.houses || []).forEach(function (h) {
      if (h.kingdomId === tKid && !h.isKing && !h.isPlayer && cf.members.indexOf(h.id) === -1 && !h.vassalToPlayer) {
        loyalPower += h.isLandless ? 10 : 28;
      }
    });

    var totalFaction = playerPower + memberPower;
    var ratio = loyalPower > 0 ? totalFaction / loyalPower : 2;
    return {
      playerPower: playerPower,
      memberPower: memberPower,
      totalPower: totalFaction,
      crownPower: loyalPower,
      ratio: Number(ratio.toFixed(2)),
      alliedHouses: alliedHouses,
      kingHouse: king || null,
      readyForWar: totalFaction >= Math.round(loyalPower * 0.65) || cf.members.length >= 1
    };
  }

  function recruitLordToFaction(state, houseId, method) {
    var cf = ensureCrownFactionSchema(state);
    if (!cf.active) return { ok: false, msg: 'Спочатку заснуйте Фракцію боротьби за Корону у столиці.' };
    var house = getHouse(state, houseId);
    var lord = state.characters[state.dynasty.currentLordId];
    if (!house || !lord || house.isPlayer || house.isKing) return { ok: false, msg: 'Неможливо завербувати цей Дім.' };
    if (cf.members.indexOf(houseId) !== -1) return { ok: false, msg: 'Цей Дім уже приєднався до вашої фракції.' };

    var stats = getEffectiveStats(lord);
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { bribeMult: 1, intrigueBonus: 0 };
    var methodType = method || 'gold';

    if (methodType === 'gold') {
      var bribeCost = Math.max(180, Math.round((340 - (house.relation || 0) * 2) * (cMods.bribeMult || 1)));
      if ((state.resources.gold || 0) < bribeCost) {
        return { ok: false, msg: 'Потрібно ' + bribeCost + ' золота для таємного підкупу лорда.' };
      }
      state.resources.gold -= bribeCost;
      cf.members.push(houseId);
      changeRelation(state, houseId, 18);
      addEventLog(state, '❖ Дім «' + house.name + '» прийняв ваше золото (' + bribeCost + ' зол.) та приєднався до фракції!', 'diplomacy');
      return { ok: true, msg: 'Дім «' + house.name + '» присягнув вашій фракції!' };
    }

    if (methodType === 'marriage') {
      if (!house.isAlly && (house.relation || 0) < 30) {
        return { ok: false, msg: 'Потрібен союз або стосунки +30 для залучення через кровні узи.' };
      }
      cf.members.push(houseId);
      changeRelation(state, houseId, 14);
      addEventLog(state, '❖ Союзницький Дім «' + house.name + '» підтримав ваші претензії на Корону!', 'diplomacy');
      return { ok: true, msg: 'Союзник підтримав вашу фракцію!' };
    }

    // Метод інтриги (шантаж / сфабрикований компромат)
    var intScore = stats.intrigue + (cMods.intrigueBonus || 0) + (house.relation || 0) * 0.15;
    if (intScore < 14) {
      changeRelation(state, houseId, -16);
      return { ok: false, msg: 'Інтрига провалилась! Потрібно більше Інтриги (поточний шанс замалий). Стосунки впали.' };
    }
    cf.members.push(houseId);
    addEventLog(state, '† Таємний компромат змусив Дім «' + house.name + '» вступити у вашу фракцію!', 'diplomacy');
    return { ok: true, msg: 'Шантаж подіяв! Дім «' + house.name + '» у фракції.' };
  }

  function declareCrownWar(state, kingdomId) {
    var cf = ensureCrownFactionSchema(state);
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    var tKid = kingdomId || cf.targetKingdomId;
    var king = (state.houses || []).find(function (h) { return h.kingdomId === tKid && h.isKing; });
    if (!cf.active || !king) return { ok: false, msg: 'Потрібна активна фракція та цільовий монарх.' };
    if (cf.activeWar) return { ok: false, msg: 'Війна за Корону вже триває! Візьміть штурмом чи облогою столицю монарха.' };

    cf.targetKingdomId = tKid;
    cf.activeWar = true;
    king.isFeud = true;
    changeRelation(state, king.id, -80);

    // Союзники фракції також стають на бік претендента
    (cf.members || []).forEach(function (hid) {
      var h = getHouse(state, hid);
      if (h) {
        h.isAlly = true;
        h.isFeud = false;
        if (h.relation < 35) h.relation = 35;
      }
    });

    state.resources.fame += 45;
    addEventLog(state, '‡ ОГОЛОШЕНО ВІЙНУ ЗА КОРОНУ! Ваша фракція виступила проти ' + king.name + ' (' + king.castleName + ')!', 'war');
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('sword');
    return {
      ok: true,
      capitalCastleId: king.castleId,
      msg: 'Війна за Корону почалась! Захопіть столицю «' + king.castleName + '», щоб зійти на Трон!'
    };
  }

  function crownPlayerKing(state, kingdomId) {
    if (!state || !state.dynasty) return { ok: false, msg: 'Недійсний стан.' };
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse) return { ok: false, msg: 'Дім гравця не знайдено.' };
    var lord = state.characters[state.dynasty.currentLordId];
    var cf = ensureCrownFactionSchema(state);
    var tKid = kingdomId || cf.targetKingdomId || playerHouse.kingdomId;

    var oldKing = (state.houses || []).find(function (h) { return h.kingdomId === tKid && h.isKing && !h.isPlayer; });
    if (oldKing) {
      oldKing.isKing = false;
      oldKing.isFeud = false;
      oldKing.titleType = 'Князівство';
    }

    playerHouse.isKing = true;
    playerHouse.isLandless = false;
    playerHouse.kingdomId = tKid;
    playerHouse.titleType = 'Королівська Династія';
    if (lord) {
      lord.hasCrown = true;
      lord.title = 'Король';
    }
    state.dynasty.royalTitle = 'grand_marshal';
    state.resources.fame += 180;
    cf.active = false;
    cf.activeWar = false;
    cf.claimedCrown = true;

    (cf.members || []).forEach(function (hid) {
      var h = getHouse(state, hid);
      if (h && !h.isPlayer) {
        h.vassalToPlayer = true;
        h.isAlly = true;
        h.relation = Math.max(h.relation || 0, 50);
      }
    });

    if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('kingmaker', state);
    }
    if (DG.Stronghold && DG.Stronghold.awakenRelicEpithet) {
      var crownEp = DG.Stronghold.awakenRelicEpithet(state, null, 'crown_sovereign', 'Коронація Монарха');
      if (!crownEp || !crownEp.ok) {
        DG.Stronghold.awakenRelicEpithet(state, null, 'sivergrad_dawn', 'Коронація Монарха');
      }
    }
    addEventLog(state, '♛ КОРОНАЦІЯ! ' + (lord ? lord.name : 'Голова Дому') + ' зійшов на Трон як новий Король! Дім «' + playerHouse.name + '» править краєм!', 'dynasty');
    if (DG.World && DG.World.checkEndgameCrisisTrigger) {
      DG.World.checkEndgameCrisisTrigger(state);
    }
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    return { ok: true, msg: 'Коронація відбулась! Ви тепер суверенний Король і можете жалувати землі васалам та скликати васальне ополчення!' };
  }

  function callVassalBanners(state, targetCastleId) {
    if (!state || !state.dynasty) return { ok: false, msg: 'Недійсний стан.' };
    ensurePlayerFactionSchema(state);
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse || (!playerHouse.isKing && !(state.playerFaction && state.playerFaction.active))) {
      return { ok: false, msg: 'Лише коронований Монарх або проголошена власна Фракція може скликати васальні знамена!' };
    }
    var vassals = (state.houses || []).filter(function (h) { return h.vassalToPlayer && !h.isPlayer; });
    if (vassals.length === 0) {
      return { ok: false, msg: 'У вас ще немає васалів. Залучайте союзників або даруйте завойовані замки родичам і ветеранам!' };
    }
    var cost = 45;
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, msg: 'Потрібно 45 золота на виплату похідного утримання васалам.' };
    }
    state.resources.gold -= cost;

    var countSpawned = 0;
    var anchor = targetCastleId ? (state.world.castles || []).find(function (c) { return c.id === targetCastleId; }) : null;
    if (!anchor && state.party) anchor = { x: state.party.tileX, y: state.party.tileY };

    vassals.forEach(function (vh, idx) {
      var vc = (state.world.castles || []).find(function (c) { return c.houseId === vh.id; }) || anchor;
      if (!vc || !state.world.roamingParties) return;
      var spawnedRp = (DG.World && typeof DG.World.createRoamingParty === 'function')
        ? DG.World.createRoamingParty({
            kind: 'vassal_patrol',
            houseId: vh.id,
            name: 'Васальне військо Дому «' + vh.name + '»',
            x: vc.x,
            y: vc.y,
            targetCastleId: targetCastleId || null,
            targetX: anchor ? anchor.x : vc.x,
            targetY: anchor ? anchor.y : vc.y,
            heraldryColor: (vh.heraldry && vh.heraldry.primary) || '#4f7cac',
            hostile: false,
            tier: 2
          })
        : {
            id: 'vassal_patrol_' + vh.id + '_' + Date.now() + '_' + idx,
            kind: 'vassal_patrol',
            category: 'human',
            hostile: false,
            houseId: vh.id,
            name: 'Васальне військо Дому «' + vh.name + '»',
            x: vc.x,
            y: vc.y,
            px: vc.x * (state.world.tileSize || 28) + (state.world.tileSize || 28) * 0.5,
            py: vc.y * (state.world.tileSize || 28) + (state.world.tileSize || 28) * 0.5,
            targetX: anchor ? anchor.x : vc.x,
            targetY: anchor ? anchor.y : vc.y,
            speed: 30,
            tier: 2
          };
      spawnedRp.alliedToPlayer = true;
      spawnedRp.targetCastleId = targetCastleId || null;
      state.world.roamingParties.push(spawnedRp);
      countSpawned += 1;
    });

    addEventLog(state, '⚑ Скликано знамена васалів! ' + countSpawned + ' васальних загонів вирушили на службу Короні!', 'war');
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('shield');
    return { ok: true, spawned: countSpawned, msg: 'Скликано ' + countSpawned + ' васальних загонів!' };
  }

  function grantFiefToVassal(state, targetKind, targetId, candidateId, candidateKind) {
    if (!state || !state.dynasty || !state.world) return { ok: false, msg: 'Недійсний стан.' };
    var playerHouse = getHouse(state, state.dynasty.playerHouseId);
    if (!playerHouse) return { ok: false, msg: 'Дім гравця не знайдено.' };

    var targetObj = null;
    if (targetKind === 'castle') {
      targetObj = (state.world.castles || []).find(function (c) { return c.id === targetId && c.isPlayer; });
      if (!targetObj) return { ok: false, msg: 'Цей замок не належить вам.' };
      var myCastles = (state.world.castles || []).filter(function (c) { return c.isPlayer; });
      if (myCastles.length <= 1) {
        return { ok: false, msg: 'Не можна віддати свій єдиний замок! Завоюйте додаткову твердиню.' };
      }
    } else {
      targetObj = (state.world.pois || []).find(function (p) { return p.id === targetId && p.type === 'village' && p.houseId === playerHouse.id; });
      if (!targetObj) return { ok: false, msg: 'Це село не належить вашому Дому.' };
    }

    var vassalName = 'Новостворений Рід';
    var portrait = '❖';
    var stats = { combat: 10, defense: 10, leadership: 9, intrigue: 7 };

    function stripAndReturnVassalGear(ftr) {
      if (!ftr || !ftr.equipment || !Array.isArray(state.armory)) return;
      ['weapon', 'shield', 'helmet', 'armor', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
        var itId = ftr.equipment[sl];
        if (!itId) return;
        if (ftr.armorLocked && (sl === 'armor' || sl === 'helmet')) return;
        var itDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[itId];
        if (itDef && itDef.isNatural) return;
        state.armory.push(itId);
        ftr.equipment[sl] = null;
      });
    }

    if (candidateKind === 'fighter') {
      var fIdx = (state.roster || []).findIndex(function (f) { return f.id === candidateId && !f.isLord; });
      if (fIdx === -1) return { ok: false, msg: 'Бійця не знайдено у загоні.' };
      var f = state.roster[fIdx];
      vassalName = f.name + ' (Рід)';
      portrait = '◈';
      stats = {
        combat: Math.max(8, Math.round((f.meleeSkill || 60) / 6)),
        defense: Math.max(8, Math.round(((f.meleeDef || 10) + (f.rangedDef || 8)) / 2)),
        leadership: Math.max(9, Math.round((f.resolve || 50) / 5)),
        intrigue: 7
      };
      stripAndReturnVassalGear(f);
      state.roster.splice(fIdx, 1);
    } else {
      var rel = state.characters[candidateId];
      if (!rel || !rel.isAlive || rel.id === state.dynasty.currentLordId || rel.age < 16) {
        return { ok: false, msg: 'Потрібен живий дорослий родич (16+ р.), який не є Головою Дому.' };
      }
      vassalName = rel.name.split(' ')[0] + ' з ' + targetObj.name;
      portrait = rel.portrait || '♛';
      stats = getEffectiveStats(rel);
      rel.houseRole = 'Васал (' + targetObj.name + ')';
      rel.isVassalLord = true;
      ['roster', 'reserve', 'dynastyPool'].forEach(function (pk) {
        if (!Array.isArray(state[pk])) return;
        for (var ri = state[pk].length - 1; ri >= 0; ri--) {
          if (state[pk][ri] && state[pk][ri].charId === rel.id) {
            stripAndReturnVassalGear(state[pk][ri]);
            state[pk].splice(ri, 1);
          }
        }
      });
    }

    var newIndex = state.houses.length;
    var houseId = 'house_vassal_' + newIndex + '_' + Date.now();
    var vassalLordObj = candidateKind === 'fighter'
      ? createCharacter({
          name: vassalName.replace(' (Рід)', ''),
          gender: 'male',
          age: 28,
          houseId: houseId,
          baseStats: stats,
          traits: ['brave']
        })
      : state.characters[candidateId];
    var vHeraldry = (DG.Heraldry && DG.Heraldry.generateCoatOfArms)
      ? DG.Heraldry.generateCoatOfArms(DG.Utils.createRng(houseId))
      : { primary: '#2f5d8a', accent: '#d8b44c', division: 'quartered', emblem: 'tower' };
    var vKingdomId = targetObj.kingdomId || playerHouse.kingdomId || 'kingdom_north';
    var vKingdomIdx = targetObj.kingdomIndex >= 0 ? targetObj.kingdomIndex : (playerHouse.kingdomIndex >= 0 ? playerHouse.kingdomIndex : 0);
    var vassalHouse = {
      id: houseId,
      index: newIndex,
      name: vassalName,
      motto: 'Вірність сюзерену',
      lordName: vassalLordObj ? vassalLordObj.name : vassalName,
      lord: vassalLordObj,
      candidates: [],
      foodStock: 60,
      kingRelation: 55,
      portrait: portrait,
      color: vHeraldry.primary || '#2f5d8a',
      heraldry: vHeraldry,
      titleType: targetKind === 'castle' ? 'Васальне Баронство' : 'Васальне Помістя',
      kingdomId: vKingdomId,
      kingdomIndex: vKingdomIdx,
      isPlayer: false,
      isKing: false,
      isAlly: true,
      isFeud: false,
      isLandless: false,
      vassalToPlayer: true,
      vassalOverlordId: playerHouse.id,
      castleId: targetKind === 'castle' ? targetObj.id : null,
      castleName: targetObj.name,
      relation: 75,
      stats: stats,
      traits: ['brave', 'noble']
    };
    state.houses.push(vassalHouse);

    if (targetKind === 'castle' && DG.World && DG.World.transferCastleOwnership) {
      DG.World.transferCastleOwnership(state, targetObj.id, vassalHouse.id);
    } else if (DG.World && DG.World.transferVillageOwnership) {
      DG.World.transferVillageOwnership(state, targetObj.id, vassalHouse.id);
    }

    state.resources.fame += 25;
    addEventLog(state, '§ Пожалувано фьєф «' + targetObj.name + '»! Створено новий васальний Дім «' + vassalHouse.name + '» (+22 зол./міс. податку).', 'dynasty');
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    return { ok: true, vassalHouse: vassalHouse, msg: 'Створено васальний Дім «' + vassalHouse.name + '»! Він платитиме податки та виставить військо.' };
  }

  function levyEmergencyTax(state) {
    if (!state || !state.dynasty || !state.resources) return { ok: false, message: 'Немає даних.' };
    var pHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
    var hasBase = Boolean(pHouse && (!pHouse.isLandless || pHouse.castleId));
    if (!hasBase && !(DG.Stronghold && DG.Stronghold.hasAccessibleBase && DG.Stronghold.hasAccessibleBase(state))) {
      return { ok: false, message: 'Потрібне володіння або власна база для збору надзвичайного податку.' };
    }
    var nowDay = (state.date && state.date.totalDays) || 0;
    if (typeof state.dynasty.lastEmergencyTaxDay === 'number' && (nowDay - state.dynasty.lastEmergencyTaxDay) < 30) {
      var left = 30 - (nowDay - state.dynasty.lastEmergencyTaxDay);
      return { ok: false, message: 'Піддані ще не оговталися після попереднього побору (через ' + left + ' дн.).' };
    }
    if ((state.resources.fame || 0) < 10) {
      return { ok: false, message: 'Потрібно щонайменше 10 Слави для збору надзвичайного податку.' };
    }
    state.resources.fame = Math.max(0, (state.resources.fame || 0) - 10);
    state.resources.gold = (state.resources.gold || 0) + 65;
    state.dynasty.lastEmergencyTaxDay = nowDay;
    if (DG.Roster && DG.Roster.adjustSatisfaction) {
      DG.Roster.adjustSatisfaction(state, -4, 'надзвичайний податок');
    }
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    var msg = '◈ Зібрано надзвичайний подушний податок (+65 зол., -10 Слави, -4% настрою).';
    addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, goldGain: 65 };
  }

  function hostFeast(state, castleName) {
    if (!state || !state.dynasty || !state.resources) return { ok: false, message: 'Немає даних.' };
    var usesBlood = state.originId === 'vampire';
    if ((state.resources.gold || 0) < 70 || (!usesBlood && (state.resources.food || 0) < 15)) {
      return { ok: false, message: usesBlood ? 'Потрібно 70 золота для бенкету.' : 'Потрібно 70 золота та 15 їжі для бенкету.' };
    }
    state.resources.gold -= 70;
    if (!usesBlood) state.resources.food -= 15;
    state.resources.fame = (state.resources.fame || 0) + 14;
    var lord = state.characters && state.characters[state.dynasty.currentLordId];
    if (lord) lord.health = Math.min(lord.maxHealth, lord.health + 15);
    state.dynasty.feastBonusMonths = 6;
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    var msg = 'У твердині ' + (castleName || 'Роду') + ' відгримів бенкет (+14 Слави, приріст здоров\'я та родючості).';
    addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg };
  }

  function trainHeirAtCourt(state, charId) {
    if (!state || !state.dynasty || !state.characters) return { ok: false, message: 'Немає даних.' };
    var target = state.characters[charId];
    if (!target || !target.isAlive) return { ok: false, message: 'Спадкоємця не знайдено.' };
    if (state.dynasty.lastTrainYear === state.date.year) return { ok: false, message: 'Навчання при дворі вже проведено цього року.' };
    if ((state.resources.gold || 0) < 60) return { ok: false, message: 'Потрібно 60 золота для наставників.' };
    state.resources.gold -= 60;
    state.dynasty.lastTrainYear = state.date.year;
    var statKeys = ['combat', 'defense', 'leadership', 'intrigue'];
    var chosen = statKeys[Math.floor(Math.random() * statKeys.length)];
    var labelMap = { combat: 'Бій', defense: 'Захист', leadership: 'Лідерство', intrigue: 'Інтрига' };
    target.baseStats[chosen] = (target.baseStats[chosen] || 4) + 1;
    if (DG.Audio && DG.Audio.playSfx) DG.Audio.playSfx('coins');
    var msg = target.name + ' пройшов(ла) навчання при дворі: +1 ' + labelMap[chosen] + '!';
    addEventLog(state, msg, 'good');
    return { ok: true, message: msg, stat: chosen };
  }

  DG.Dynasty = {
    GUARDIAN_TYPES: GUARDIAN_TYPES,
    CHILD_UPBRINGING_EVENTS: CHILD_UPBRINGING_EVENTS,
    ROYAL_TITLES: ROYAL_TITLES,
    bribeRoyalCouncil: bribeRoyalCouncil,
    slanderNobleHouse: slanderNobleHouse,
    claimRoyalTitle: claimRoyalTitle,
    callAllyCampaign: callAllyCampaign,
    assignGuardian: assignGuardian,
    resolveChildUpbringingChoice: resolveChildUpbringingChoice,
    resolveRegentUsurp: resolveRegentUsurp,
    getMostLoyalVeteran: getMostLoyalVeteran,
    getEligibleRosterSuccessors: getEligibleRosterSuccessors,
    promoteRosterSuccessor: promoteRosterSuccessor,
    getClaimCost: getClaimCost,
    fabricateClaim: fabricateClaim,
    declareClaimWar: declareClaimWar,
    createCharacter: createCharacter,
    getEffectiveStats: getEffectiveStats,
    inheritTraits: inheritTraits,
    addTraitSafe: addTraitSafe,
    getTraitRelationBonus: getTraitRelationBonus,
    getHouseHeirs: getHouseHeirs,
    getMarriageAssessment: getMarriageAssessment,
    performMarriage: performMarriage,
    hasMarriagePact: hasMarriagePact,
    getMarriageEliteRecruits: getMarriageEliteRecruits,
    recruitMarriageElite: recruitMarriageElite,
    ensurePlayerFactionSchema: ensurePlayerFactionSchema,
    proclaimOwnFaction: proclaimOwnFaction,
    vassalizeHouse: vassalizeHouse,
    pacifyVassal: pacifyVassal,
    triggerVassalRevolt: triggerVassalRevolt,
    tickVassalsMonthly: tickVassalsMonthly,
    changeRelation: changeRelation,
    sendGift: sendGift,
    requestAudience: requestAudience,
    submitKingPetition: submitKingPetition,
    declareBloodFeud: declareBloodFeud,
    executeFeudRaid: executeFeudRaid,
    getLivingChildren: getLivingChildren,
    getPlayerMonthlyIncome: getPlayerMonthlyIncome,
    computeMonthlyDeathChance: computeMonthlyDeathChance,
    processMonthlyTick: processMonthlyTick,
    triggerLordDeath: triggerLordDeath,
    applySuccession: applySuccession,
    addEventLog: addEventLog,
    replenishHouseCandidates: replenishHouseCandidates,
    ensureCrownFactionSchema: ensureCrownFactionSchema,
    createCrownFaction: createCrownFaction,
    getCrownFactionStrength: getCrownFactionStrength,
    recruitLordToFaction: recruitLordToFaction,
    declareCrownWar: declareCrownWar,
    crownPlayerKing: crownPlayerKing,
    callVassalBanners: callVassalBanners,
    grantFiefToVassal: grantFiefToVassal,
    levyEmergencyTax: levyEmergencyTax,
    hostFeast: hostFeast,
    trainHeirAtCourt: trainHeirAtCourt
  };
})(window.DG = window.DG || {});
