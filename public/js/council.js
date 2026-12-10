(function (DG) {
  'use strict';

  var ROLES = {
    chancellor: {
      id: 'chancellor',
      title: 'Канцлер',
      statName: 'Дипломатія',
      icon: '§',
      desc: 'Збільшує приріст стосунків із Королем і Домами та підвищує оплату за контракти.'
    },
    marshal: {
      id: 'marshal',
      title: 'Маршал',
      statName: 'Військова справа',
      icon: '‡',
      desc: 'Зменшує щоденну платню найманцям і витрату провіанту, прискорює лікування у поході.'
    },
    treasurer: {
      id: 'treasurer',
      title: 'Скарбник',
      statName: 'Управління',
      icon: '◈',
      desc: 'Підвищує податки із замку та сіл, здешевлює торгівлю й розбудову твердині.'
    },
    spymaster: {
      id: 'spymaster',
      title: 'Таємний Радник',
      statName: 'Інтрига',
      icon: '†',
      desc: 'Розкриває дані про ворожі замки й лігва, попереджає про засідки та підсилює змови.'
    },
    maester: {
      id: 'maester',
      title: 'Мейстер',
      statName: 'Вченість',
      icon: '§',
      desc: 'Прискорює навчання спадкоємців, лікує хвороби та покращує шанси у дорожніх подіях.'
    }
  };

  var ROLE_ORDER = ['chancellor', 'marshal', 'treasurer', 'spymaster', 'maester'];

  var COUNCIL_TRAITS = [
    { id: 'ambitious', name: 'Амбітний', ambitious: true, skillMod: 2, opinionMod: -10 },
    { id: 'loyal', name: 'Вірний', ambitious: false, skillMod: 0, opinionMod: 18 },
    { id: 'cunning', name: 'Хитромудрий', ambitious: true, skillMod: 2, opinionMod: -5 },
    { id: 'learned', name: 'Начитаний', ambitious: false, skillMod: 2, opinionMod: 6 },
    { id: 'greedy', name: 'Корисливий', ambitious: true, skillMod: 1, opinionMod: -12 },
    { id: 'just', name: 'Справедливий', ambitious: false, skillMod: 1, opinionMod: 10 },
    { id: 'brave', name: 'Стійкий', ambitious: false, skillMod: 1, opinionMod: 5 }
  ];

  var PLOT_TYPES = {
    sabotage_garrison: {
      id: 'sabotage_garrison',
      name: 'Диверсія в гарнізоні',
      cost: 85,
      days: 14,
      desc: 'Підкупити варту й підпалити арсенал перед походом на замок.',
      effectSummary: '-35% сили гарнізону на 30 дн., -30 провіанту замку, легший штурм і облога.',
      riskSummary: 'Провал: -35 стосунків, -8 Слави.'
    },
    sow_discord: {
      id: 'sow_discord',
      name: 'Посіяти розбрат при дворі',
      cost: 95,
      days: 16,
      desc: 'Підкинути підроблені листи сусідам і королівській раді.',
      effectSummary: 'Розриває союз цілі, створює ворожнечу з сусіднім Домом, -25 прихильності Короля й послаблення на Сеймі.',
      riskSummary: 'Провал: -35 стосунків, -8 Слави.'
    },
    assassinate: {
      id: 'assassinate',
      name: 'Отруєння правителя',
      cost: 115,
      days: 22,
      desc: 'Підсипати отруту ворожому лорду, викликавши кризу спадкування.',
      effectSummary: 'Усуває сильного Лорда, передає замок молодшому спадкоємцю, зриває похід і +12 Слави.',
      riskSummary: 'Провал: -35 стосунків, ризик Кровної Помсти.'
    },
    abduct_heir: {
      id: 'abduct_heir',
      name: 'Викрадення спадкоємця',
      cost: 90,
      days: 18,
      desc: 'Перехопити спадкоємця Дому на дорозі заради тиску або викупу.',
      effectSummary: 'Кидає спадкоємця до Темниці (викуп / мир / васалітет) або дає +180–280 зол. викупу одразу.',
      riskSummary: 'Провал: -35 стосунків, -8 Слави.'
    },
    incite_revolt: {
      id: 'incite_revolt',
      name: 'Підбурювання селянського бунту',
      cost: 75,
      days: 16,
      desc: 'Підіслати агітаторів до сіл суперника, піднявши озброєний заколот.',
      effectSummary: '-25 процвітання села, зриває торгівлю й виставляє загін повстанців проти ворога.',
      riskSummary: 'Провал: -35 стосунків, -8 Слави.'
    }
  };

  function generateCandidate(roleKey, rng, minSkill, maxSkill) {
    var r = rng || Math.random;
    var rk = ROLES[roleKey] ? roleKey : DG.Utils.pick(ROLE_ORDER, r);
    var femChance = (rk === 'chancellor' || rk === 'spymaster') ? 0.42 : (rk === 'treasurer' || rk === 'maester' ? 0.28 : 0.16);
    var gender = r() < femChance ? 'female' : 'male';
    var namePool = gender === 'female' ? DG.Data.FEMALE_NAMES : DG.Data.MALE_NAMES;
    var tr = DG.Utils.pick(COUNCIL_TRAITS, r);
    var lo = typeof minSkill === 'number' ? minSkill : 5;
    var hi = typeof maxSkill === 'number' ? maxSkill : 16;
    var baseSkill = DG.Utils.randInt(lo, hi, r);
    var skill = DG.Utils.clamp(baseSkill + (tr ? tr.skillMod : 0), 1, 20);
    var age = DG.Utils.randInt(24, 54, r);
    var opinion = DG.Utils.clamp(14 + DG.Utils.randInt(-6, 18, r) + (tr ? tr.opinionMod : 0), -40, 80);

    var cand = {
      id: DG.Utils.nextId('cnd'),
      name: DG.Utils.pick(namePool, r),
      gender: gender,
      age: age,
      role: rk,
      councilRole: rk,
      skill: skill,
      traitId: tr.id,
      traitName: tr.name,
      ambitious: Boolean(tr.ambitious),
      opinion: opinion,
      hireCost: 30 + skill * 6,
      sickMonths: 0,
      dna: DG.Portrait ? DG.Portrait.generateDNA(r, gender) : { hairIdx: 1, beardStyle: 0, skinIdx: 1 }
    };
    if (DG.Portrait && typeof DG.Portrait.ensureCharacterPortrait === 'function') {
      DG.Portrait.ensureCharacterPortrait(cand, null, null);
    }
    return cand;
  }

  function ensureCouncilSchema(state, rng) {
    if (!state) return null;
    var r = rng || Math.random;
    if (!state.council || typeof state.council !== 'object') {
      state.council = {
        members: { chancellor: null, marshal: null, treasurer: null, spymaster: null, maester: null },
        candidates: [],
        activePlot: null,
        lastSearchDay: -99
      };
    }
    if (!state.council.members || typeof state.council.members !== 'object') {
      state.council.members = { chancellor: null, marshal: null, treasurer: null, spymaster: null, maester: null };
    }
    ROLE_ORDER.forEach(function (rk) {
      if (state.council.members[rk] === undefined) state.council.members[rk] = null;
    });
    if (!Array.isArray(state.council.candidates)) {
      state.council.candidates = [];
    }
    if (state.council.candidates.length === 0) {
      state.council.candidates.push(generateCandidate('chancellor', r, 6, 13));
      state.council.candidates.push(generateCandidate('marshal', r, 6, 13));
      state.council.candidates.push(generateCandidate('spymaster', r, 6, 14));
    }
    return state.council;
  }

  function getModifiers(state) {
    var empty = {
      chancellorSkill: 0,
      marshalSkill: 0,
      treasurerSkill: 0,
      spymasterSkill: 0,
      maesterSkill: 0,
      relationGainMult: 1.0,
      contractPayMult: 1.0,
      wageMult: 1.0,
      foodMult: 1.0,
      marchHealBonus: 0,
      taxMult: 1.0,
      costDiscountMult: 1.0,
      intelRadius: 0,
      ambushWarnChance: 0,
      plotPower: 0,
      intrigueBonus: 0,
      bribeMult: 1.0,
      heirLearnBonus: 0,
      eventLuckBonus: 0,
      sickHealBonus: 0
    };
    var vampIntrigueBonus = (state && state.originId === 'vampire') ? 6 : 0;
    if (!state || !state.council || !state.council.members) {
      empty.plotPower = vampIntrigueBonus;
      empty.intrigueBonus = vampIntrigueBonus;
      empty.intelRadius = vampIntrigueBonus > 0 ? 18 : 0;
      return empty;
    }
    var m = state.council.members;

    var chSkill = (m.chancellor && !m.chancellor.sickMonths) ? (m.chancellor.skill || 0) : (m.chancellor ? Math.floor((m.chancellor.skill || 0) * 0.5) : 0);
    var maSkill = (m.marshal && !m.marshal.sickMonths) ? (m.marshal.skill || 0) : (m.marshal ? Math.floor((m.marshal.skill || 0) * 0.5) : 0);
    var trSkill = (m.treasurer && !m.treasurer.sickMonths) ? (m.treasurer.skill || 0) : (m.treasurer ? Math.floor((m.treasurer.skill || 0) * 0.5) : 0);
    var spSkill = (m.spymaster && !m.spymaster.sickMonths) ? (m.spymaster.skill || 0) : (m.spymaster ? Math.floor((m.spymaster.skill || 0) * 0.5) : 0);
    var msSkill = (m.maester && !m.maester.sickMonths) ? (m.maester.skill || 0) : (m.maester ? Math.floor((m.maester.skill || 0) * 0.5) : 0);

    return {
      chancellorSkill: chSkill,
      marshalSkill: maSkill,
      treasurerSkill: trSkill,
      spymasterSkill: spSkill,
      maesterSkill: msSkill,
      relationGainMult: 1 + chSkill * 0.03,
      contractPayMult: 1 + chSkill * 0.025,
      wageMult: Math.max(0.65, 1 - maSkill * 0.015),
      foodMult: Math.max(0.70, 1 - maSkill * 0.012),
      marchHealBonus: Math.floor(maSkill / 5),
      taxMult: 1 + trSkill * 0.025,
      costDiscountMult: Math.max(0.72, 1 - trSkill * 0.012),
      bribeMult: Math.max(0.72, 1 - trSkill * 0.012),
      intelRadius: spSkill > 0 ? (24 + spSkill * 2 + (vampIntrigueBonus > 0 ? 6 : 0)) : (vampIntrigueBonus > 0 ? 18 : 0),
      ambushWarnChance: Math.min(0.85, spSkill * 0.04),
      plotPower: spSkill + vampIntrigueBonus,
      intrigueBonus: spSkill + vampIntrigueBonus,
      heirLearnBonus: msSkill >= 12 ? 2 : (msSkill >= 6 ? 1 : 0),
      eventLuckBonus: Math.floor(msSkill / 4),
      sickHealBonus: Math.floor(msSkill / 4)
    };
  }

  function getSearchCost(state) {
    var mods = getModifiers(state);
    return Math.max(35, Math.round(55 * mods.costDiscountMult));
  }

  var SEARCH_COOLDOWN_DAYS = 15;

  function getAbsDay(state) {
    var d = state && state.date;
    if (!d) return 0;
    return (Number(d.year) || 0) * 360 + ((Number(d.month) || 1) - 1) * 30 + (Number(d.day) || 1);
  }

  function syncCouncilWithCharacters(state) {
    if (!state || !state.council || !state.characters) return;
    function charOf(c) { return c && c.charId ? state.characters[c.charId] : null; }
    function dead(c) {
      if (!c || !c.charId) return false;
      var ch = state.characters[c.charId];
      return !ch || ch.isAlive === false;
    }
    state.council.candidates = (state.council.candidates || []).filter(function (c) { return !dead(c); });
    state.council.candidates.forEach(function (c) { var ch = charOf(c); if (ch && typeof ch.age === 'number') c.age = ch.age; });
    ROLE_ORDER.forEach(function (rk) {
      var m = state.council.members[rk];
      if (!m || !m.charId) return;
      if (dead(m)) {
        state.council.members[rk] = null;
        DG.Dynasty.addEventLog(state, '✦ ' + ROLES[rk].title + ' ' + m.name + ' (рідня Дому) відійшов(ла) у вічність — посада вільна.', 'danger');
        return;
      }
      var ch = charOf(m);
      if (ch && typeof ch.age === 'number') m.age = ch.age;
    });
  }

  function searchCourtTalents(state, rng) {
    ensureCouncilSchema(state, rng);
    var r = rng || Math.random;
    var cost = getSearchCost(state);
    var today = getAbsDay(state);
    var sinceSearch = today - (typeof state.council.lastSearchDay === 'number' ? state.council.lastSearchDay : -99999);
    if (today > 0 && sinceSearch < SEARCH_COOLDOWN_DAYS) {
      return { ok: false, cooldown: SEARCH_COOLDOWN_DAYS - sinceSearch, message: 'Гінці ще не повернулися: наступний пошук талантів через ' + (SEARCH_COOLDOWN_DAYS - sinceSearch) + ' дн.' };
    }
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Для пошуку талантів при дворі потрібно ' + cost + ' золота.' };
    }
    state.resources.gold -= cost;

    var fresh = [];
    var pickedRoles = ROLE_ORDER.slice();
    for (var i = pickedRoles.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = pickedRoles[i];
      pickedRoles[i] = pickedRoles[j];
      pickedRoles[j] = tmp;
    }
    fresh.push(generateCandidate(pickedRoles[0], r, 12, 19));
    fresh.push(generateCandidate(pickedRoles[1], r, 7, 15));
    fresh.push(generateCandidate(pickedRoles[2], r, 6, 15));
    fresh.push(generateCandidate(pickedRoles[3], r, 5, 16));

    var keepDynasty = (state.council.candidates || []).filter(function (c) { return c && c.isDynastyChild; });
    state.council.candidates = keepDynasty.concat(fresh);
    if (today > 0) state.council.lastSearchDay = today;
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'Гінці об\'їздили двори королівства та привели ' + fresh.length + ' нових кандидатів до Таємної Ради (-' + cost + ' зол.).';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, candidates: state.council.candidates };
  }

  function appointCouncilor(state, roleKey, candidateId) {
    ensureCouncilSchema(state);
    if (!ROLES[roleKey]) return { ok: false, message: 'Невідома посада в Раді.' };
    var cIdx = state.council.candidates.findIndex(function (c) { return c.id === candidateId; });
    if (cIdx === -1) return { ok: false, message: 'Кандидата не знайдено.' };
    var cand = state.council.candidates[cIdx];
    var hireCost = typeof cand.hireCost === 'number' ? Math.max(0, cand.hireCost) : 50;
    if ((state.resources.gold || 0) < hireCost) {
      return { ok: false, message: 'Для призначення потрібно ' + hireCost + ' золота.' };
    }

    state.resources.gold -= hireCost;
    state.council.candidates.splice(cIdx, 1);

    var prev = state.council.members[roleKey];
    var grudgeNote = '';
    if (prev) {
      if (prev.ambitious || (prev.opinion || 0) < 20) {
        prev.opinion = DG.Utils.clamp((prev.opinion || 0) - 35, -100, 100);
        state.resources.fame = Math.max(0, (state.resources.fame || 0) - 4);
        grudgeNote = ' Усунений ' + prev.name + ' затаїв люту образу (-4 Слави)!';
        if (prev.opinion >= -50) {
          state.council.candidates.push(prev);
        }
      } else {
        prev.opinion = DG.Utils.clamp((prev.opinion || 0) - 12, -100, 100);
        state.council.candidates.push(prev);
      }
    }

    cand.role = roleKey;
    state.council.members[roleKey] = cand;
    if (DG.Audio) DG.Audio.playSfx('coins');

    var msg = cand.name + ' призначений на посаду «' + ROLES[roleKey].title + '» (' + ROLES[roleKey].statName + ' ' + cand.skill + ').' + grudgeNote;
    DG.Dynasty.addEventLog(state, msg, grudgeNote ? 'danger' : 'dynasty');
    return { ok: true, message: msg, councilor: cand };
  }

  function dismissCouncilor(state, roleKey) {
    ensureCouncilSchema(state);
    var prev = state.council.members[roleKey];
    if (!prev) return { ok: false, message: 'Ця посада і так вільна.' };
    state.council.members[roleKey] = null;
    if (prev.ambitious) {
      state.resources.fame = Math.max(0, (state.resources.fame || 0) - 5);
      DG.Dynasty.addEventLog(state, 'Звільнений амбітний радник ' + prev.name + ' розносить злі чутки (-5 Слави).', 'danger');
    } else {
      DG.Dynasty.addEventLog(state, prev.name + ' залишив посаду «' + ROLES[roleKey].title + '».', 'normal');
    }
    return { ok: true, message: prev.name + ' знятий з посади.' };
  }

  function giftCouncilor(state, roleKey) {
    ensureCouncilSchema(state);
    var m = state.council.members[roleKey];
    if (!m) return { ok: false, message: 'На цій посаді нікого немає.' };
    if ((state.resources.gold || 0) < 35) {
      return { ok: false, message: 'Для подарунка раднику потрібно 35 золота.' };
    }
    state.resources.gold -= 35;
    m.opinion = DG.Utils.clamp((m.opinion || 0) + 25, -100, 100);
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = 'Ви обдарували радника ' + m.name + ' (-35 зол., ставлення +25 → ' + m.opinion + ').';
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg };
  }

  function adjustAllOpinions(state, delta) {
    ensureCouncilSchema(state);
    ROLE_ORDER.forEach(function (rk) {
      var m = state.council.members[rk];
      if (m) m.opinion = DG.Utils.clamp((m.opinion || 0) + delta, -100, 100);
    });
  }

  function triggerBetrayal(state, roleKey, m, r) {
    var stolenGold = Math.min(Math.floor(state.resources.gold || 0), 40 + (m.skill || 6) * 4);
    state.resources.gold = Math.max(0, (state.resources.gold || 0) - stolenGold);
    state.resources.fame = Math.max(0, (state.resources.fame || 0) - 10);
    var aiHouses = (state.houses || []).filter(function (h) { return !h.isPlayer; });
    if (aiHouses.length) {
      var targetH = DG.Utils.pick(aiHouses, r);
      targetH.relation = DG.Utils.clamp((targetH.relation || 0) - 16, -100, 100);
    }
    state.council.members[roleKey] = null;
    var headline = '† ЗРАДА В РАДІ! ' + ROLES[roleKey].title + ' ' + m.name + ' зненавидів ваш Дім, викрав ' + stolenGold + ' зол. і злив таємниці ворогам!';
    DG.Dynasty.addEventLog(state, headline, 'danger');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, headline, 'Двір «' + state.dynasty.houseName + '»', 'danger', true);
    }
  }

  function tickCouncilMonthly(state, rng) {
    ensureCouncilSchema(state, rng);
    var r = rng || Math.random;
    var mods = getModifiers(state);
    syncCouncilWithCharacters(state);

    ROLE_ORDER.forEach(function (rk) {
      var m = state.council.members[rk];
      if (!m) return;

      if (!m.charId && state.date && state.date.month === 1) {
        m.age = (m.age || 35) + 1;
      }

      if (m.sickMonths > 0) {
        m.sickMonths = Math.max(0, m.sickMonths - (1 + (rk !== 'maester' && mods.sickHealBonus > 0 ? 1 : 0)));
      } else if (r() < (m.age >= 58 ? 0.05 : 0.02)) {
        m.sickMonths = 2;
        DG.Dynasty.addEventLog(state, ROLES[rk].title + ' ' + m.name + ' занедужав (ефективність знижена на 50%).', 'normal');
      }

      var deathChance = m.age >= 70 ? 0.08 : (m.age >= 62 ? 0.025 : 0.002);
      if (m.sickMonths > 0) deathChance += 0.025;
      if (!m.charId && r() < deathChance) {
        state.council.members[rk] = null;
        DG.Dynasty.addEventLog(state, '✦ ' + ROLES[rk].title + ' ' + m.name + ' (' + m.age + ' р.) помер від недуги й старості.', 'danger');
        return;
      }

      if ((state.resources.gold || 0) < 15) m.opinion = DG.Utils.clamp((m.opinion || 0) - 5, -100, 100);
      else if (m.ambitious && r() < 0.35) m.opinion = DG.Utils.clamp((m.opinion || 0) - 2, -100, 100);

      if ((m.opinion || 0) < -50) {
        triggerBetrayal(state, rk, m, r);
      }
    });
  }

  function getPlotCost(state, plotType) {
    var pDef = PLOT_TYPES[plotType];
    if (!pDef) return 100;
    var mods = getModifiers(state);
    return Math.max(40, Math.round(pDef.cost * mods.costDiscountMult));
  }

  function getPlotSuccessChance(state, targetHouse, plotType) {
    var lord = state && state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var eff = lord && DG.Dynasty ? DG.Dynasty.getEffectiveStats(lord) : { intrigue: 5 };
    var mods = getModifiers(state);
    var targetInt = (targetHouse && targetHouse.lord && targetHouse.lord.baseStats && targetHouse.lord.baseStats.intrigue) || 6;
    var base = plotType === 'sabotage_garrison' ? 54
      : (plotType === 'sow_discord' ? 50
      : (plotType === 'incite_revolt' ? 48
      : (plotType === 'abduct_heir' ? 42 : 36)));
    var raw = base + (eff.intrigue || 5) * 3.2 + (mods.plotPower || 0) * 2.4 - targetInt * 2.5;
    return DG.Utils.clamp(Math.round(raw), 18, 92);
  }

  function startPlot(state, targetHouseId, plotType) {
    ensureCouncilSchema(state);
    if (state.council.activePlot) {
      return { ok: false, message: 'Вже готується інша таємна змова («' + state.council.activePlot.typeName + '»)! Зачекайте завершення.' };
    }
    var pDef = PLOT_TYPES[plotType];
    if (!pDef) return { ok: false, message: 'Невідомий тип змови.' };
    var house = (state.houses || []).find(function (h) { return h.id === targetHouseId && !h.isPlayer; });
    if (!house) return { ok: false, message: 'Цільовий Дім не знайдено.' };

    var cost = getPlotCost(state, plotType);
    if ((state.resources.gold || 0) < cost) {
      return { ok: false, message: 'Для фінансування агентів потрібно ' + cost + ' золота.' };
    }

    var chance = getPlotSuccessChance(state, house, plotType);
    state.resources.gold -= cost;
    state.council.activePlot = {
      id: DG.Utils.nextId('plt'),
      targetHouseId: house.id,
      targetHouseName: house.name,
      type: plotType,
      typeName: pDef.name,
      progressDays: 0,
      daysTotal: pDef.days,
      successChance: chance,
      stageNoteSent: false
    };

    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '† Розпочато таємну змову «' + pDef.name + '» проти Дому «' + house.name + '» (шанс успіху: ' + chance + '%, ' + pDef.days + ' дн.).';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, plot: state.council.activePlot };
  }

  function cancelPlot(state) {
    ensureCouncilSchema(state);
    if (!state.council.activePlot) return { ok: false, message: 'Немає активної змови.' };
    var old = state.council.activePlot;
    state.council.activePlot = null;
    DG.Dynasty.addEventLog(state, 'Змову проти Дому «' + old.targetHouseName + '» згорнуто.', 'normal');
    return { ok: true, message: 'Змову скасовано.' };
  }

  function resolvePlotOutcome(state, plot, rng) {
    var r = rng || Math.random;
    var house = (state.houses || []).find(function (h) { return h.id === plot.targetHouseId; });
    state.council.activePlot = null;
    if (!house) return null;

    var roll = r() * 100;
    var succeeded = roll <= (plot.successChance || 50);

    if (!succeeded) {
      house.relation = DG.Utils.clamp((house.relation || 0) - 35, -100, 100);
      if (house.relation <= -65 && !house.isKing) house.isFeud = true;
      state.resources.fame = Math.max(0, (state.resources.fame || 0) - 8);
      var fMsg = '† Змову («' + plot.typeName + '») проти Дому «' + house.name + '» викрито! Стосунки -35, -8 Слави.';
      DG.Dynasty.addEventLog(state, fMsg, 'danger');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, 'При дворі «' + house.castleName + '» схопили найманих шпигунів Дому «' + state.dynasty.houseName + '»!', house.castleName, 'danger', true);
      }
      return { ok: true, succeeded: false, message: fMsg };
    }

    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('master_of_shadows', state);
    }

    if (plot.type === 'sabotage_garrison') {
      var tCastle = (state.world && state.world.castles || []).find(function (c) { return c.houseId === house.id; });
      if (tCastle) {
        tCastle.sabotagedDays = 30;
        tCastle.garrisonStrength = Math.max(25, Math.round((tCastle.garrisonStrength || 100) * 0.65));
        tCastle.foodStock = Math.max(0, (tCastle.foodStock || 60) - 30);
        tCastle.prosperity = Math.max(20, (tCastle.prosperity || 60) - 12);
      }
      house.foodStock = Math.max(0, (house.foodStock || 60) - 30);
      state.resources.fame = (state.resources.fame || 0) + 10;
      var sMsg = '† Успіх змови! Ваші диверсанти спалили склади й підкупили варту «' + (tCastle ? tCastle.name : house.castleName) + '» — гарнізон ослаблено на 35% (30 дн.) та знищено провіант!';
      DG.Dynasty.addEventLog(state, sMsg, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, 'Пожежа у зброярні «' + (tCastle ? tCastle.name : house.castleName) + '»: гарнізон ослаблений перед можливим штурмом!', house.castleName, 'danger', false);
      }
      return { ok: true, succeeded: true, message: sMsg };
    }

    if (plot.type === 'sow_discord') {
      house.kingRelation = DG.Utils.clamp((house.kingRelation != null ? house.kingRelation : 35) - 25, -100, 100);
      house.sejmPenalty = (house.sejmPenalty || 0) + 3;
      var rival = (state.houses || []).find(function (h) { return !h.isPlayer && h.id !== house.id && !h.isEliminated; });
      var brokenNote = '';
      if (state.aiDiplomacy) {
        if (Array.isArray(state.aiDiplomacy.alliances)) {
          var prevLen = state.aiDiplomacy.alliances.length;
          state.aiDiplomacy.alliances = state.aiDiplomacy.alliances.filter(function (al) {
            return al.a !== house.id && al.b !== house.id;
          });
          if (state.aiDiplomacy.alliances.length < prevLen) brokenNote = ' Розірвано союз Дому!';
        }
        if (rival && Array.isArray(state.aiDiplomacy.vendettas)) {
          var alreadyV = state.aiDiplomacy.vendettas.some(function (v) {
            return (v.a === house.id && v.b === rival.id) || (v.b === house.id && v.a === rival.id);
          });
          if (!alreadyV) {
            state.aiDiplomacy.vendettas.push({
              a: house.id,
              b: rival.id,
              reason: 'підкинуті шпигунські листи й підозра у зраді',
              sinceYear: (state.date && state.date.year) || 1142
            });
            brokenNote += ' Між Домами «' + house.name + '» та «' + rival.name + '» спалахнула ворожнеча!';
          }
        }
      }
      state.resources.fame = (state.resources.fame || 0) + 10;
      var dMsg = '† Успіх змови! Підроблені листи очорнили Дім «' + house.name + '» (-25 прихильності Короля, послаблено на Сеймі).' + brokenNote;
      DG.Dynasty.addEventLog(state, dMsg, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, 'Скандал при дворі: Дім «' + house.name + '» звинувачують у таємній змові проти сусідів!', house.castleName, 'dynasty', true);
      }
      return { ok: true, succeeded: true, message: dMsg };
    }

    if (plot.type === 'assassinate') {
      var oldLordName = house.lord ? house.lord.name : 'ворожий лорд';
      if (DG.WorldSim && DG.WorldSim.succeedAiLord) {
        DG.WorldSim.succeedAiLord(state, house, 'був таємно отруєний змовниками', r);
      } else if (house.lord) {
        house.lord = DG.Dynasty.createCharacter({ age: 25, currentYear: state.date.year, houseId: house.id, isRuler: true }, r);
      }
      state.resources.fame += 12;
      var aMsg = '† Успіх змови! Лорда ' + oldLordName + ' (Дім «' + house.name + '») отруєно у власному замку; влада перейшла до нового спадкоємця!';
      DG.Dynasty.addEventLog(state, aMsg, 'dynasty');
      return { ok: true, succeeded: true, message: aMsg };
    }

    if (plot.type === 'abduct_heir') {
      var heirs = DG.Dynasty && DG.Dynasty.getHouseHeirs ? DG.Dynasty.getHouseHeirs(house) : [];
      var victim = heirs.length ? heirs.shift() : DG.Dynasty.createCharacter({
        age: DG.Utils.randInt(17, 26, r),
        currentYear: state.date.year,
        houseId: house.id
      }, r);
      var hasDungeonBase = Boolean(DG.Stronghold && DG.Stronghold.hasAccessibleBase && DG.Stronghold.hasAccessibleBase(state));
      var kMsg = '';
      if (hasDungeonBase && DG.Stronghold && DG.Stronghold.imprisonNoble) {
        DG.Stronghold.imprisonNoble(state, {
          name: victim.name + ' (Спадкоємець)',
          dna: victim.dna,
          age: victim.age,
          houseId: house.id,
          houseName: house.name,
          heraldryColor: (house.heraldry && house.heraldry.primary) || '#6e2323',
          ransomGold: house.isKing ? 340 : 220
        });
        kMsg = '◆ Успіх змови! Ваші агенти викрали ' + victim.name + ' (Дім «' + house.name + '») й кинули до Темниці!';
      } else {
        var fieldRansom = house.isKing ? 280 : 180;
        state.resources.gold = (state.resources.gold || 0) + fieldRansom;
        state.resources.fame = (state.resources.fame || 0) + 15;
        kMsg = '◈ Успіх змови! Ваші агенти перехопили ' + victim.name + ' (Дім «' + house.name + '») і без власної темниці взяли швидкий викуп +' + fieldRansom + ' зол. (+15 Слави)!';
      }
      house.relation = DG.Utils.clamp((house.relation || 0) - 25, -100, 100);
      DG.Dynasty.addEventLog(state, kMsg, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, 'Сенсація: невідомі викрали спадкоємця Дому «' + house.name + '» прямо з дороги!', house.castleName, 'dynasty', true);
      }
      return { ok: true, succeeded: true, message: kMsg };
    }

    // incite_revolt
    var targetVillages = (state.world && state.world.pois ? state.world.pois : []).filter(function (p) {
      return p.type === 'village' && p.houseId === house.id;
    });
    var tv = targetVillages.length ? DG.Utils.pick(targetVillages, r) : null;
    if (tv) {
      tv.underThreat = true;
      tv.prosperity = Math.max(15, (tv.prosperity || 60) - 25);
      if (DG.World && DG.World.createRoamingParty && Array.isArray(state.world.roamingParties)) {
        state.world.roamingParties.push(DG.World.createRoamingParty({
          kind: 'peasant_rebels',
          name: 'Повстанці «' + tv.name + '»',
          houseId: house.id,
          heraldryColor: '#7a4228',
          tier: 2,
          x: tv.x, y: tv.y,
          homePoiId: tv.id,
          targetX: tv.x + DG.Utils.randInt(-8, 8, r),
          targetY: tv.y + DG.Utils.randInt(-8, 8, r),
          state: 'patrol',
          cargoGold: 30
        }));
      }
    }
    var rMsg = '⚑ Успіх змови! У володіннях Дому «' + house.name + '»' + (tv ? ' (село «' + tv.name + '»)' : '') + ' спалахнув селянський бунт!';
    DG.Dynasty.addEventLog(state, rMsg, 'dynasty');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, 'У землях Дому «' + house.name + '» бунтівні селяни взялися за вила й сокири!', house.castleName, 'danger', false);
    }
    return { ok: true, succeeded: true, message: rMsg };
  }

  function tickPlotsDaily(state, rng) {
    ensureCouncilSchema(state, rng);
    var plot = state.council.activePlot;
    if (!plot) return null;
    var mods = getModifiers(state);
    plot.progressDays = (plot.progressDays || 0) + 1;

    if (!plot.stageNoteSent && plot.progressDays >= Math.floor(plot.daysTotal * 0.5)) {
      plot.stageNoteSent = true;
      if ((mods.plotPower || 0) >= 10) {
        plot.successChance = DG.Utils.clamp((plot.successChance || 50) + 6, 18, 94);
      }
      DG.Dynasty.addEventLog(
        state,
        '◎ Таємний Радник доповідає: агенти проникли до Дому «' + plot.targetHouseName + '» — змова на півдорозі (' + plot.successChance + '%).',
        'normal'
      );
    }

    if (plot.progressDays >= plot.daysTotal) {
      return resolvePlotOutcome(state, plot, rng);
    }
    return null;
  }

  function addDynastyCandidate(state, charObj, preferredRole) {
    ensureCouncilSchema(state);
    if (!charObj || !charObj.isAlive) return { ok: false, message: 'Персонажа не знайдено.' };
    if ((charObj.age || 0) < 16) return { ok: false, message: 'До Таємної Ради приймають лише з 16 років.' };
    if (state.council.candidates.some(function (c) { return c.charId === charObj.id; }) ||
      ROLE_ORDER.some(function (rk) { return state.council.members[rk] && state.council.members[rk].charId === charObj.id; })) {
      return { ok: false, message: charObj.name + ' уже бере участь у Таємній Раді.' };
    }

    var st = (DG.Dynasty && DG.Dynasty.getEffectiveStats) ? DG.Dynasty.getEffectiveStats(charObj) : (charObj.baseStats || {});
    var role = preferredRole;
    if (!role) {
      if ((st.intrigue || 0) >= (st.combat || 0) && (st.intrigue || 0) >= (st.leadership || 0)) role = 'spymaster';
      else if ((st.combat || 0) >= (st.leadership || 0)) role = 'marshal';
      else role = 'chancellor';
    }
    var matchVal = role === 'marshal' ? (st.combat || 5)
      : (role === 'spymaster' ? (st.intrigue || 5)
        : (role === 'treasurer' ? Math.round(((st.leadership || 5) + (st.intrigue || 5)) * 0.5) : (st.leadership || 5)));
    var skill = DG.Utils.clamp(4 + Math.round(matchVal * 1.35), 6, 20);
    var firstTraitId = (charObj.traits && charObj.traits[0]) || 'loyal';
    var trDef = DG.Data && DG.Data.TRAITS && DG.Data.TRAITS[firstTraitId];

    var cand = {
      id: DG.Utils.nextId('cnd_dyn'),
      charId: charObj.id,
      isDynastyChild: true,
      name: charObj.name,
      gender: charObj.gender || 'male',
      age: charObj.age,
      role: role,
      skill: skill,
      traitId: firstTraitId,
      traitName: trDef ? trDef.name : 'Спадкоємець роду',
      ambitious: firstTraitId === 'ambitious' || firstTraitId === 'cruel',
      opinion: 45,
      hireCost: 0,
      sickMonths: 0,
      dna: charObj.dna
    };
    state.council.candidates.unshift(cand);
    var msg = '♛ ' + charObj.name + ' (' + ROLES[role].title + ', навик ' + skill + ') представлений(а) кандидатом у Таємну Раду (безкоштовно для рідні)!';
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, message: msg, candidate: cand };
  }

  DG.Council = {
    ROLES: ROLES,
    ROLE_ORDER: ROLE_ORDER,
    PLOT_TYPES: PLOT_TYPES,
    ensureCouncilSchema: ensureCouncilSchema,
    generateCandidate: generateCandidate,
    addDynastyCandidate: addDynastyCandidate,
    getModifiers: getModifiers,
    getSearchCost: getSearchCost,
    searchCourtTalents: searchCourtTalents,
    appointCouncilor: appointCouncilor,
    dismissCouncilor: dismissCouncilor,
    giftCouncilor: giftCouncilor,
    adjustAllOpinions: adjustAllOpinions,
    tickCouncilMonthly: tickCouncilMonthly,
    getPlotCost: getPlotCost,
    getPlotSuccessChance: getPlotSuccessChance,
    startPlot: startPlot,
    cancelPlot: cancelPlot,
    tickPlotsDaily: tickPlotsDaily
  };
})(window.DG = window.DG || {});
