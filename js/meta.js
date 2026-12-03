(function (DG) {
  'use strict';

  var HALL_OF_FAME_KEY = 'dynasty_hall_of_fame';
  var ACHIEVEMENTS_KEY = 'dynasty_achievements';

  var ACHIEVEMENTS = [
    { id: 'first_blood', icon: 'combat', title: 'Перша кров', desc: 'Здобудьте першу перемогу в тактичному бою.' },
    { id: 'wings_of_night', icon: 'bestiary', title: 'Крила ночі', desc: 'Випийте кров ворожого лорда чи командира Укусом вампіра.' },
    { id: 'elusive', icon: 'spymaster', title: 'Невловимий', desc: 'Уникніть викриття Інквізицією під Плащем маскування.' },
    { id: 'stronghold_lord', icon: 'castle', title: 'Владар твердині', desc: 'Заснуйте власну твердиню за 10 000 золота.' },
    { id: 'legacy_of_steel', icon: 'forged_arms', title: 'Спадок сталі', desc: 'Передайте іменну зброю чи реліквію спадкоємцю роду.' },
    { id: 'crisis_victor', icon: 'chancellor', title: 'Переможець Кризи', desc: 'Переживіть 100-й день або здолайте глобальну кризу.' },
    { id: 'iron_will', icon: 'marshal', title: 'Залізна воля', desc: 'Протримайтеся 50 днів у режимі «Залізна воля (Ironman)».' },
    { id: 'beastmaster', icon: 'bestiary', title: 'Володар звірів', desc: 'Випустіть бойового звіра-супутника в тактичному бою.' },
    { id: 'blood_dynasty', icon: 'diplomacy', title: 'Спадкоємність крові', desc: 'Передайте владу другому поколінню династії.' },
    { id: 'trade_baron', icon: 'taxes', title: 'Купецький магнат', desc: 'Накопичіть 5 000 золота або спорядіть власний караван.' },
    { id: 'relic_awakener', icon: 'forged_arms', title: 'Пробудження легенди', desc: 'Здобудьте іменну зброю або пробудіть епітет реліквії.' },
    { id: 'slayer_of_legends', icon: 'bestiary', title: 'Вбивця чудовиськ', desc: 'Подолайте боса Легендарного Лігва.' },
    { id: 'kingmaker', icon: '♛', title: 'Корона Заліза', desc: 'Проголосіть власний Дім або станьте Королем.' },
    { id: 'necrolord', icon: 'bestiary', title: 'Повелитель мертвих', desc: 'Підніміть труп на полі бою силами некромантії.' },
    { id: 'swift_justice', icon: 'amber', title: 'Блискавична розправа', desc: 'Розгроміть слабкого ворога через миттєвий Автобій.' },
    { id: 'veteran_commander', icon: 'talent_search', title: 'Загартований полководець', desc: 'Виграйте 10 битв за одну кампанію.' },
    { id: 'vassal_master', icon: 'diplomacy', title: 'Сюзерен земель', desc: 'Укладіть союз або прийміть васальну присягу лорда.' },
    { id: 'master_of_shadows', icon: 'lore', title: 'Тіньовий кардинал', desc: 'Успішно завершіть інтригу Таємної Ради або претензію на замок.' }
  ];

  var ACHIEVEMENT_MAP = {};
  ACHIEVEMENTS.forEach(function (a) { ACHIEVEMENT_MAP[a.id] = a; });

  function computeDayCount(state) {
    if (!state || !state.date) return Math.max(1, Number(state && state.dayCount) || 1);
    var yr = Number(state.date.year) || 1142;
    var m = Number(state.date.month) || 1;
    var d = Number(state.date.day) || 1;
    return Math.max(1, (yr - 1142) * 360 + (m - 1) * 30 + d);
  }

  function getUnlockedMap() {
    if (typeof localStorage === 'undefined') return {};
    try {
      var raw = localStorage.getItem(ACHIEVEMENTS_KEY);
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function saveUnlockedMap(map) {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(map || {}));
    } catch (_e) {}
  }

  function isUnlocked(id) {
    var map = getUnlockedMap();
    return Boolean(map[id]);
  }

  function getProgress() {
    var map = getUnlockedMap();
    var list = ACHIEVEMENTS.map(function (a) {
      var rec = map[a.id] || null;
      return {
        id: a.id,
        icon: a.icon,
        title: a.title,
        desc: a.desc,
        unlocked: Boolean(rec),
        unlockedAt: rec ? rec.unlockedAt : null,
        houseName: rec ? rec.houseName : null,
        dayCount: rec ? rec.dayCount : null
      };
    });
    var unlockedCount = list.filter(function (x) { return x.unlocked; }).length;
    var totalCount = ACHIEVEMENTS.length;
    return {
      unlockedCount: unlockedCount,
      totalCount: totalCount,
      percent: totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0,
      list: list
    };
  }

  function unlock(id, state, opts) {
    var def = ACHIEVEMENT_MAP[id];
    if (!def) return { ok: false, reason: 'Невідоме досягнення: ' + id };
    var map = getUnlockedMap();
    if (map[id]) {
      return { ok: false, alreadyUnlocked: true, achievement: def };
    }
    map[id] = {
      unlockedAt: Date.now(),
      houseName: (state && state.dynasty && state.dynasty.houseName) ? state.dynasty.houseName : null,
      dayCount: state ? computeDayCount(state) : null
    };
    saveUnlockedMap(map);

    if (!(opts && opts.silent)) {
      if (DG.UI && typeof DG.UI.showAchievementBanner === 'function') {
        DG.UI.showAchievementBanner(def);
      }
      if (DG.Audio && typeof DG.Audio.playSfx === 'function') {
        DG.Audio.playSfx('coins');
      }
    }
    return { ok: true, newlyUnlocked: true, achievement: def };
  }

  function clearAchievements() {
    if (typeof localStorage === 'undefined') return;
    try { localStorage.removeItem(ACHIEVEMENTS_KEY); } catch (_e) {}
  }

  function countTotalBattlesWon(state) {
    if (!state) return 0;
    var sum = 0;
    if (Array.isArray(state.chronicle)) {
      state.chronicle.forEach(function (c) {
        if (c && c.achievements) sum += c.achievements.battlesWon || 0;
      });
    }
    var lord = (state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
    if (lord && lord.achievements) sum += lord.achievements.battlesWon || 0;
    return sum;
  }

  function checkStateMilestones(state) {
    if (!state) return [];
    var unlockedNow = [];
    var tryUnlock = function (aid) {
      var res = unlock(aid, state);
      if (res && res.newlyUnlocked) unlockedNow.push(aid);
    };
    var days = computeDayCount(state);
    if (days >= 100 || (state.goldenAge && state.goldenAge.active)) {
      tryUnlock('crisis_victor');
    }
    if (state.ironman && days >= 50) {
      tryUnlock('iron_will');
    }
    if (state.resources && (state.resources.gold || 0) >= 5000) {
      tryUnlock('trade_baron');
    }
    if (countTotalBattlesWon(state) >= 10) {
      tryUnlock('veteran_commander');
    }
    var hasFoundedBase = Boolean(
      state.stronghold && state.stronghold.foundedByPlayer &&
      state.world && Array.isArray(state.world.castles) && state.world.castles.some(function (c) { return c.isPlayer; })
    );
    if (hasFoundedBase) {
      tryUnlock('stronghold_lord');
    }
    if (Array.isArray(state.houses) && state.houses.some(function (h) { return !h.isPlayer && (h.isAlly || h.vassalToPlayer); })) {
      tryUnlock('vassal_master');
    }
    if ((state.crownFaction && state.crownFaction.isKing) || (state.playerFaction && state.playerFaction.proclaimed)) {
      tryUnlock('kingmaker');
    }
    if (Array.isArray(state.chronicle) && state.chronicle.length >= 1) {
      tryUnlock('blood_dynasty');
    }
    return unlockedNow;
  }

  function countAwakenedRelics(state) {
    if (!state || !state.dynasty) return 0;
    var famed = Array.isArray(state.dynasty.famedItems) ? state.dynasty.famedItems : [];
    var awakenedFamed = famed.filter(function (f) {
      return Boolean(f && (f.awakened || (Array.isArray(f.epithets) && f.epithets.length > 0)));
    }).length;
    var relics = Array.isArray(state.dynasty.relics) ? state.dynasty.relics.length : 0;
    return Math.max(awakenedFamed + relics, famed.length > 0 && awakenedFamed === 0 ? 0 : awakenedFamed + relics);
  }

  function buildEpitaph(state, reason, extra) {
    var days = computeDayCount(state);
    var base = String(reason || '').trim();
    if (!base) {
      base = (extra && extra.isVictory) ? 'Здолав фінальну кризу та врятував край' : 'Завершив похід крізь темні часи';
    }
    if (base.indexOf('день') !== -1 || base.indexOf('дн.') !== -1) {
      return base;
    }
    return base + ' на ' + days + '-й день';
  }

  function getHallOfFame() {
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
    if (!state || typeof localStorage === 'undefined') return null;
    var list = getHallOfFame();
    if (state.hallOfFameId && !(extra && extra.force)) {
      var existing = list.find(function (e) { return e.id === state.hallOfFameId; });
      if (existing) return existing;
    }

    var lord = (state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
    var origId = state.originId || 'noble';
    var origDef = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) ? DG.Data.CAMPAIGN_ORIGINS[origId] : null;
    var daysSurvived = computeDayCount(state);
    var endYear = (state.date && state.date.year) || 1142;
    var yearsSurvived = Math.max(1, endYear - 1142 + 1);
    var totalBattles = countTotalBattlesWon(state);
    var totalKills = 0;
    var firstMemberId = (state.dynasty && Array.isArray(state.dynasty.memberIds) && state.dynasty.memberIds.length) ? state.dynasty.memberIds[0] : null;
    var firstMember = (firstMemberId && state.characters) ? state.characters[firstMemberId] : null;
    var founderName = (state.dynasty && state.dynasty.founderName) || (firstMember && firstMember.name) || (lord && lord.name) || 'Засновник';
    if (Array.isArray(state.chronicle) && state.chronicle.length > 0) {
      var oldest = state.chronicle[state.chronicle.length - 1];
      if (oldest && oldest.name) founderName = oldest.name;
      state.chronicle.forEach(function (c) {
        if (c && c.achievements) totalKills += c.achievements.enemiesKilled || 0;
      });
    }
    if (lord && lord.achievements) totalKills += lord.achievements.enemiesKilled || 0;

    var pHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
    var highestTitle = (state.crownFaction && state.crownFaction.isKing)
      ? 'Король Династії'
      : ((state.playerFaction && state.playerFaction.proclaimed)
          ? 'Володар Незалежного Дому'
          : ((pHouse && pHouse.titleType) ? pHouse.titleType : 'Голова Роду'));

    var fameVal = Math.floor((state.resources && state.resources.fame) || 0);
    var goldVal = Math.floor((state.resources && state.resources.gold) || 0);
    var isVictory = Boolean((extra && extra.isVictory) || (state.goldenAge && state.goldenAge.active));
    var awakenedRelics = countAwakenedRelics(state);
    var epitaph = (extra && extra.epitaph) ? extra.epitaph : buildEpitaph(state, endingReason, { isVictory: isVictory });

    var score = (state.goldenAge && state.goldenAge.finalScore)
      ? state.goldenAge.finalScore
      : Math.round(fameVal * 2 + totalBattles * 25 + daysSurvived * 0.5 + awakenedRelics * 120 + (isVictory ? 500 : 0) + (state.ironman ? 300 : 0));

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
      title: highestTitle,
      highestTitle: highestTitle,
      awakenedRelics: awakenedRelics,
      epitaph: epitaph,
      fame: fameVal,
      gold: goldVal,
      battlesWon: totalBattles,
      enemiesKilled: totalKills,
      generations: ((state.chronicle && state.chronicle.length) || 0) + 1,
      ironman: Boolean(state.ironman),
      isVictory: isVictory,
      endingReason: epitaph,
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
    if (typeof localStorage === 'undefined') return;
    try { localStorage.removeItem(HALL_OF_FAME_KEY); } catch (_e) {}
  }

  DG.Meta = {
    HALL_OF_FAME_KEY: HALL_OF_FAME_KEY,
    ACHIEVEMENTS_KEY: ACHIEVEMENTS_KEY,
    ACHIEVEMENTS: ACHIEVEMENTS,
    ACHIEVEMENT_MAP: ACHIEVEMENT_MAP,
    getUnlockedMap: getUnlockedMap,
    isUnlocked: isUnlocked,
    getProgress: getProgress,
    unlock: unlock,
    clearAchievements: clearAchievements,
    checkStateMilestones: checkStateMilestones,
    countAwakenedRelics: countAwakenedRelics,
    buildEpitaph: buildEpitaph,
    getHallOfFame: getHallOfFame,
    recordHallOfFame: recordHallOfFame,
    clearHallOfFame: clearHallOfFame
  };
})(window.DG = window.DG || {});
