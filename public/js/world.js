(function (DG) {
  'use strict';

  var MAP_W = 450;
  var MAP_H = 360;
  var TILE_SIZE = 28;
  var DAYS_PER_TILE_BASE = 0.004;
  var PASSIVE_DAYS_PER_SEC = 0.0222;
  var DAY_PHASES = [
    { id: 'dawn', name: 'Світанок', icon: '☼', start: 0.00, end: 0.22, isNight: false, rgb: [255, 198, 128], alpha: 0.04, tint: 'rgba(255, 198, 128, 0.04)' },
    { id: 'morning', name: 'Ранок', icon: '☼', start: 0.22, end: 0.46, isNight: false, rgb: [255, 244, 214], alpha: 0.01, tint: 'rgba(255, 244, 214, 0.01)' },
    { id: 'day', name: 'День', icon: '☼', start: 0.46, end: 0.72, isNight: false, rgb: [255, 250, 235], alpha: 0.00, tint: '' },
    { id: 'dusk', name: 'Сутінки', icon: '☾', start: 0.72, end: 0.81, isNight: false, rgb: [182, 98, 66], alpha: 0.04, tint: 'rgba(182, 98, 66, 0.04)' },
    { id: 'evening', name: 'Вечір', icon: '☽', start: 0.81, end: 0.90, isNight: false, rgb: [26, 30, 62], alpha: 0.06, tint: 'rgba(26, 30, 62, 0.06)' },
    { id: 'night', name: 'Ніч', icon: '☾', start: 0.90, end: 1.00, isNight: true, rgb: [10, 14, 34], alpha: 0.10, tint: 'rgba(10, 14, 34, 0.10)' }
  ];
  var FOOD_PER_TRAVEL_DAY = 0.45;
  var DEFAULT_MAX_FOOD = 300;

  function getTile(world, x, y) {
    if (!world || !world.tilesStr) return 'OCEAN';
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return 'OCEAN';
    var code = world.tilesStr.charAt(y * world.width + x);
    return DG.Data.CODE_TO_TILE[code] || 'PLAINS';
  }

  function idxToOwnerChar(idx) {
    if (idx < 0) return '_';
    if (idx < 10) return String(idx);
    return String.fromCharCode(65 + (idx - 10)); // 10 -> 'A'
  }

  function getOwnerIdx(world, x, y) {
    if (!world || !world.ownerStr) return -1;
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return -1;
    var ch = world.ownerStr.charAt(y * world.width + x);
    if (!ch || ch === '_') return -1;
    if (ch >= '0' && ch <= '9') return parseInt(ch, 10);
    var code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return 10 + (code - 65);
    return -1;
  }

  function getKingdomIdx(world, x, y) {
    if (!world || !world.kingdomStr) return -1;
    if (x < 0 || y < 0 || x >= world.width || y >= world.height) return -1;
    var ch = world.kingdomStr.charAt(y * world.width + x);
    if (ch === '0') return 0;
    if (ch === '1') return 1;
    return -1;
  }

  function buildHouseRulerAndHeirs(houseId, isKing, currentYear, rng) {
    var lord = DG.Dynasty.createCharacter({
      age: DG.Utils.randInt(isKing ? 34 : 26, isKing ? 56 : 50, rng),
      currentYear: currentYear,
      houseId: houseId,
      isRuler: true
    }, rng);

    var heirs = [];
    var count = isKing ? 3 : 2;
    for (var k = 0; k < count; k++) {
      heirs.push(DG.Dynasty.createCharacter({
        gender: k === 0 ? 'male' : (k === 1 ? 'female' : (rng() < 0.5 ? 'male' : 'female')),
        age: DG.Utils.randInt(16, Math.max(18, lord.age - 16), rng),
        currentYear: currentYear,
        houseId: houseId,
        parentIds: [lord.id]
      }, rng));
    }

    return { lord: lord, heirs: heirs };
  }

  function createNewGameState(config) {
    var cfg = config || {};
    var seed = cfg.seed || Math.floor(Math.random() * 899999 + 100000);
    var rng = DG.Utils.createRng(seed);
    var startYear = 1142;

    var playerHeraldry = cfg.heraldry || DG.Heraldry.generateCoatOfArms(rng, ['#233b5c', '#7d1a1a']);
    var usedColors = ['#233b5c', '#7d1a1a', playerHeraldry.primary];

    var founderTraits = Array.isArray(cfg.traits) && cfg.traits.length
      ? cfg.traits.slice()
      : ['strong', 'noble'];

    var founder = DG.Dynasty.createCharacter({
      name: cfg.founderName || DG.Utils.pick(DG.Data.MALE_NAMES, rng),
      gender: 'male',
      age: 20,
      currentYear: startYear,
      birthMonth: 4,
      traits: founderTraits,
      isRuler: true,
      hasCrown: false,
      reignStartYear: startYear,
      houseId: 'house_player'
    }, rng);

    var kingdoms = DG.Data.KINGDOM_PRESETS.map(function (kp) {
      return {
        id: kp.id,
        index: kp.index,
        name: kp.name,
        shortName: kp.shortName,
        color: kp.color,
        capitalHouseId: 'house_king_' + kp.index,
        capitalId: 'castle_king_' + kp.index
      };
    });

    var usedHouseNames = [cfg.houseName || 'Чорного Ворона'];
    var usedCastleNames = [];

    var houses = [];

    // 0 і 1 — Королівські столиці Півночі та Півдня
    DG.Data.KINGDOM_PRESETS.forEach(function (kp, kIdx) {
      var hId = 'house_king_' + kIdx;
      usedHouseNames.push(kp.royalHouseName);
      usedCastleNames.push(kp.capitalName);
      var fam = buildHouseRulerAndHeirs(hId, true, startYear, rng);
      houses.push({
        id: hId,
        index: kIdx,
        kingdomId: kp.id,
        kingdomIndex: kIdx,
        isPlayer: false,
        isLandless: false,
        isKing: true,
        isCapital: true,
        titleType: 'Королівство',
        name: kp.royalHouseName,
        castleName: kp.capitalName,
        motto: kp.motto,
        heraldry: kp.heraldry,
        relation: kIdx === 0 ? 15 : -10,
        isAlly: false,
        isFeud: false,
        lord: fam.lord,
        heirs: fam.heirs,
        foodStock: 200,
        castleId: 'castle_king_' + kIdx,
        lastAudienceYear: 0,
        lastPetitionYear: 0,
        lastRaidYear: 0
      });
    });

    // 2..5 — 4 васальні Доми Півночі; 6..9 — 4 васальні Доми Півдня
    var vassalKingdomMap = [0, 0, 0, 0, 1, 1, 1, 1];
    var vassalRelations = [22, 8, -28, -55, 16, -12, -58, 18];

    for (var vi = 0; vi < vassalKingdomMap.length; vi++) {
      var kIndex = vassalKingdomMap[vi];
      var hIdx = 2 + vi;
      var houseId = 'house_vassal_' + hIdx;

      var hPool = DG.Data.HOUSE_NAMES.filter(function (n) { return usedHouseNames.indexOf(n) === -1; });
      var cPool = DG.Data.CASTLE_NAMES.filter(function (n) { return usedCastleNames.indexOf(n) === -1; });
      var hName = DG.Utils.pick(hPool.length ? hPool : DG.Data.HOUSE_NAMES, rng);
      var cName = DG.Utils.pick(cPool.length ? cPool : DG.Data.CASTLE_NAMES, rng);
      usedHouseNames.push(hName);
      usedCastleNames.push(cName);

      var heraldry = DG.Heraldry.generateCoatOfArms(rng, usedColors);
      usedColors.push(heraldry.primary);

      var famV = buildHouseRulerAndHeirs(houseId, false, startYear, rng);
      houses.push({
        id: houseId,
        index: hIdx,
        kingdomId: kingdoms[kIndex].id,
        kingdomIndex: kIndex,
        isPlayer: false,
        isLandless: false,
        isKing: false,
        isCapital: false,
        titleType: DG.Utils.pick(DG.Data.VASSAL_TITLES, rng),
        name: hName,
        castleName: cName,
        motto: DG.Utils.pick(DG.Data.MOTTOS, rng),
        heraldry: heraldry,
        relation: vassalRelations[vi],
        isAlly: false,
        isFeud: false,
        lord: famV.lord,
        heirs: famV.heirs,
        foodStock: DG.Utils.randInt(100, 165, rng),
        castleId: 'castle_vassal_' + hIdx,
        lastAudienceYear: 0,
        lastPetitionYear: 0,
        lastRaidYear: 0
      });
    }

    // 10 — Вільний Дім гравця (без володінь на старті!)
    var playerHouse = {
      id: 'house_player',
      index: 10,
      kingdomId: null,
      kingdomIndex: -1,
      isPlayer: true,
      isLandless: true,
      isKing: false,
      isCapital: false,
      titleType: 'Вільний загін',
      name: cfg.houseName || 'Чорного Ворона',
      castleName: null,
      motto: cfg.motto || '«Кров пам\'ятає кожну зраду»',
      heraldry: playerHeraldry,
      relation: 100,
      isAlly: false,
      isFeud: false,
      castleId: null
    };
    houses.push(playerHouse);

    var landedHouses = houses.slice(0, 10);
    var world = generateWorld(seed, kingdoms, landedHouses, rng);
    var spawnSpot = findStartingSpawnTile(world);

    var characters = {};
    characters[founder.id] = founder;

    var originId = (cfg.originId && DG.Data && DG.Data.CAMPAIGN_ORIGINS && DG.Data.CAMPAIGN_ORIGINS[cfg.originId]) ? cfg.originId : 'noble';
    var explicitOrigin = Boolean(cfg.originId && DG.Data && DG.Data.CAMPAIGN_ORIGINS && DG.Data.CAMPAIGN_ORIGINS[cfg.originId]);
    var originDef = (DG.Data && DG.Data.CAMPAIGN_ORIGINS && DG.Data.CAMPAIGN_ORIGINS[originId]) || { baseType: 'castle', startGold: 1500, startFood: 210 };
    var diffModes = (DG.Data && DG.Data.DIFFICULTY_MODES) || {};
    var difficultyId = (cfg.difficulty && diffModes[cfg.difficulty]) ? cfg.difficulty : 'voivode';
    var diffDef = diffModes[difficultyId] || { goldMult: 1, foodMult: 1, enemyStatMult: 1, contractPayMult: 1, crisisPressureMult: 1, scoreMult: 1 };
    var baseStartGold = explicitOrigin ? originDef.startGold : 750;
    var baseStartFood = explicitOrigin ? originDef.startFood : 210;
    var startGold = Math.round(baseStartGold * (diffDef.goldMult || 1));
    var startFood = Math.round(baseStartFood * (diffDef.foodMult || 1));
    var startBlood = originId === 'vampire' ? Math.round((originDef.startBlood || 80) * (diffDef.foodMult || 1)) : 0;

    var state = {
      worldSeed: seed,
      difficulty: difficultyId,
      ironman: Boolean(cfg.ironman),
      originId: originId,
      _explicitOrigin: explicitOrigin,
      strongholdType: originDef.baseType || originDef.strongholdType || 'castle',
      date: { day: 1, month: 4, year: startYear },
      day: 1,
      nextCampEventDay: 8,
      campEventLastDay: {},
      campBuffs: {},
      speed: 1,
      paused: false,
      resources: {
        gold: startGold,
        food: startFood,
        maxFood: Math.max(DEFAULT_MAX_FOOD, startFood),
        blood: startBlood,
        maxBlood: Math.max(200, startBlood),
        witchBrew: originDef.startWitchBrew || 0,
        mead: originDef.startMead || 0,
        fame: 20
      },
      dynasty: {
        playerHouseId: 'house_player',
        houseName: playerHouse.name,
        motto: playerHouse.motto,
        heraldry: playerHeraldry,
        currentLordId: founder.id,
        designatedHeirId: null,
        memberIds: [founder.id],
        feastBonusMonths: 0,
        lastTrainYear: 0
      },
      kingdoms: kingdoms,
      houses: houses,
      realmDiplomacy: {
        status: 'PEACE',
        sinceYear: startYear,
        monthsInStatus: 0,
        warCount: 0
      },
      characters: characters,
      world: world,
      roster: [],
      reserve: [],
      armory: [],
      activeContract: null,
      castleUpgrades: { smithy: 1, training: 1, maester: 1, crypt: 1 },
      dungeon: [],
      claims: {},
      crisis: {
        active: null,
        threatRemaining: 0,
        threatMax: 0,
        startYear: 0,
        history: [],
        nextCheckYear: startYear + 15
      },
      party: {
        tileX: spawnSpot.x,
        tileY: spawnSpot.y,
        px: spawnSpot.x * TILE_SIZE + TILE_SIZE * 0.5,
        py: spawnSpot.y * TILE_SIZE + TILE_SIZE * 0.5,
        path: [],
        pendingCastleId: null,
        pendingPoiId: null,
        pendingRoamingId: null,
        pursuitTargetId: null,
        pursuitRepathAccum: 0,
        encounterCooldown: 0,
        dayAccumulator: 0,
        passiveDayAccumulator: 0,
        foodAccumulator: 0,
        restFoodAccumulator: 0,
        roadEventCooldown: 18,
        campAmbushCooldown: 0,
        lastRoadEventId: null,
        daysSinceBattle: 0,
        forestStealthed: false
      },
      chronicle: [],
      eventLog: [],
      pendingSuccession: null,
      pendingRoadEvent: null
    };

    if (DG.Roster && DG.Roster.createInitialWarband) {
      DG.Roster.createInitialWarband(state, rng);
    }
    initFactionRelations(state);
    if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) {
      DG.Stronghold.ensureStrongholdSchema(state);
    }
    if (DG.WorldSim && DG.WorldSim.ensureSimSchema) {
      DG.WorldSim.ensureSimSchema(state);
    }
    ensureFogSchema(state, cfg.fogOfWar !== false);
    if (state.fog && state.fog.enabled) {
      revealFogAround(state, spawnSpot.x, spawnSpot.y, 22);
    }
    revealOriginFactionSense(state);

    // Унікальні дипломатичні та патрульні умови походження
    if (originId === 'noble') {
      (houses || []).forEach(function (h) {
        if (!h.isPlayer && !h.isFeud) h.relation = DG.Utils.clamp((h.relation || 0) + 12, -100, 100);
      });
    } else if (originId === 'deserters' && houses.length > 0) {
      var formerHouse = houses[0];
      formerHouse.relation = -40;
      formerHouse.isFeud = true;
      formerHouse.isAlly = false;
      var hCastle = (world.castles || []).find(function (c) { return c.houseId === formerHouse.id; });
      var px0 = hCastle ? DG.Utils.clamp(hCastle.x + 4, 8, MAP_W - 9) : DG.Utils.clamp(spawnSpot.x + 18, 8, MAP_W - 9);
      var py0 = hCastle ? DG.Utils.clamp(hCastle.y + 3, 8, MAP_H - 9) : DG.Utils.clamp(spawnSpot.y + 8, 8, MAP_H - 9);
      world.roamingParties.push(createRoamingParty({
        kind: 'bandit_patrol',
        category: 'human',
        hostile: true,
        name: 'Каральний загін «' + formerHouse.name + '»',
        missionLabel: 'Полювання на дезертирів',
        houseId: formerHouse.id,
        heraldryColor: (formerHouse.heraldry && formerHouse.heraldry.primary) || '#8a1e1e',
        tier: 2,
        x: px0, y: py0,
        targetX: spawnSpot.x, targetY: spawnSpot.y,
        state: 'hunt_player'
      }));
      DG.Dynasty.addEventLog(state, '‡ Дім «' + formerHouse.name + '» (-40 відносин) вислав за вашими дезертирами каральний загін!', 'danger');
    } else if (originId === 'necromancer') {
      (houses || []).forEach(function (h) {
        if (!h.isPlayer) h.relation = DG.Utils.clamp((h.relation || 0) - 35, -100, 100);
      });
      DG.Dynasty.addEventLog(state, '† Як Син Культиста ви отримуєте +4 місця в строю та Похмурий Некрополь, але міста бояться вашої нежиті!', 'dynasty');
    } else if (originId === 'vampire') {
      founder.curse = 'vampire';
      founder.immortal = true;
      DG.Dynasty.addEventLog(state, '◆ Ваш Багряний Маєток підсилює Таємну Раду (+6 до інтриг). Живіть зграю ресурсом «Кров»!', 'dynasty');
    } else if (originId === 'werewolf') {
      DG.Dynasty.addEventLog(state, '♞ Стародавнє Капище в Хащах ховає Зграю від Інквізиції. Ви швидкі в лісах (+35%) і полюєте на дичину напряму!', 'dynasty');
    } else if (originId === 'witch') {
      DG.Dynasty.addEventLog(state, '✧ Ковен Трясовини вільно крокує по болотах і варить еліксири з трофеїв монстрів (+3 Варива).', 'dynasty');
    } else if (originId === 'dhampir') {
      (houses || []).forEach(function (h) {
        if (!h.isPlayer) h.relation = DG.Utils.clamp((h.relation || 0) + 20, -100, 100);
      });
      revealDhampirSense(state);
      DG.Dynasty.addEventLog(state, '☩ Орден Срібної Крові благословив ваш похід (+20 репутації, +30% зачистка лігв, чуття нечисті в радіусі 25 тайлів)!', 'dynasty');
    } else if (originId === 'cursed_knight') {
      var kingH = (houses || []).find(function (h) { return h.isKing; }) || houses[0];
      if (kingH) {
        kingH.relation = -50;
        kingH.isFeud = true;
        kingH.isAlly = false;
      }
      DG.Dynasty.addEventLog(state, '⚑ Прокляті Лати вросли у плоть! Король оголосив вас зрадником (-50 відносин) — не залишайтесь без бою понад 7 днів!', 'danger');
    } else if (originId === 'leshy') {
      founder.specialClass = 'leshy';
      founder.immortal = true;
      state.party.forestStealthed = getTile(world, spawnSpot.x, spawnSpot.y) === 'FOREST';
      DG.Dynasty.addEventLog(state, '❧ Дух Древньої Пущі пробудився! У лісі ви непомітні на привалі й можете пробуджувати Священні Гаї.', 'dynasty');
    } else if (originId === 'plague_doctor') {
      DG.Dynasty.addEventLog(state, '✧ Таємна Лабораторія відкрита! Витратники -50% ціни, +25% сили, Віварій захоплює монстрів на мутагени!', 'dynasty');
    } else if (originId === 'ulfhednar') {
      state.party.satisfaction = 92;
      DG.Dynasty.addEventLog(state, '† Шлях Вовка кличе на Південь! Імунітет до зимових штрафів і страху перед переважаючим ворогом!', 'dynasty');
    }

    DG.Dynasty.addEventLog(
      state,
      founder.name + ' вирушає в похід («' + originDef.name + '») на чолі «' + playerHouse.name + '»!',
      'dynasty'
    );

    if (DG.Portrait && typeof DG.Portrait.assignUniqueHousePortraits === 'function') {
      DG.Portrait.assignUniqueHousePortraits(state);
    }

    return state;
  }

  function findStartingSpawnTile(world) {
    var w = (world && world.width) || MAP_W;
    var h = (world && world.height) || MAP_H;
    var cross = (world.pois || []).find(function (p) { return p.type === 'crossroads' && p.y < h * 0.5; });
    if (cross) return { x: cross.x, y: cross.y };

    var y0 = Math.floor(h * 0.27);
    var y1 = Math.floor(h * 0.44);
    var x0 = Math.floor(w * 0.36);
    var x1 = Math.floor(w * 0.64);
    for (var y = y0; y < y1; y++) {
      for (var x = x0; x < x1; x++) {
        if (getTile(world, x, y) === 'STONE_ROAD') return { x: x, y: y };
      }
    }
    return { x: world.castles[2].x + 3, y: world.castles[2].y };
  }

  function generateWorld(seed, kingdoms, landedHouses, rng) {
    var r = rng || DG.Utils.createRng(seed);
    var elevNoise = DG.Utils.createNoise2D(seed + 11);
    var moistNoise = DG.Utils.createNoise2D(seed + 97);
    var coastNoise = DG.Utils.createNoise2D(seed + 211);
    var borderNoise = DG.Utils.createNoise2D(seed + 313);

    var total = MAP_W * MAP_H;
    var tileCodes = new Array(total);
    var borderYCache = new Array(MAP_W);

    for (var bx = 0; bx < MAP_W; bx++) {
      borderYCache[bx] = MAP_H * 0.5 + Math.sin(bx * 0.022 + (seed % 7)) * (MAP_H * 0.038) + (borderNoise(bx / 55, 1.4, 2) - 0.5) * (MAP_H * 0.06);
    }

    var bRivX0 = Math.round(MAP_W * 0.16);
    var bRivX1 = Math.round(MAP_W * 0.84);
    var bMtX0 = Math.round(MAP_W * 0.22);
    var bMtX1 = Math.round(MAP_W * 0.78);

    for (var y = 0; y < MAP_H; y++) {
      for (var x = 0; x < MAP_W; x++) {
        var normX = (x - MAP_W * 0.5) / (MAP_W * 0.48);
        var normY = (y - MAP_H * 0.5) / (MAP_H * 0.47);
        var radial = Math.sqrt(normX * normX + normY * normY) + (coastNoise(x / 34, y / 34, 3) - 0.5) * 0.28;

        if (radial > 1.02 || x < 4 || y < 4 || x >= MAP_W - 4 || y >= MAP_H - 4) {
          tileCodes[y * MAP_W + x] = 'O';
          continue;
        }

        var e = elevNoise(x / 34, y / 34, 4);
        var m = moistNoise(x / 32 + 4.3, y / 32 + 2.1, 3);
        var bY = borderYCache[x];
        var distToBorder = Math.abs(y - bY);

        var code = 'P';
        if (x >= bRivX0 && x <= bRivX1 && distToBorder < 2.2) {
          code = 'W';
        } else if (distToBorder < 6.5 && (x < bMtX0 || x > bMtX1 || (e > 0.54 && distToBorder > 2.4))) {
          code = 'M';
        } else {
          var northRiver = Math.abs((x - MAP_W * 0.36) - Math.sin(y * 0.045 + 1) * 16);
          var southRiver = Math.abs((x - MAP_W * 0.63) - Math.cos(y * 0.042 + 2) * 18);
          if ((y < bY - 4 && northRiver < 1.2) || (y > bY + 4 && southRiver < 1.2)) {
            code = 'W';
          } else if (e > 0.69) {
            code = 'M';
          } else if (e < 0.24) {
            code = 'W';
          } else if (m > 0.66 && e < 0.46) {
            code = 'S';
          } else if (m > 0.52) {
            code = 'F';
          } else {
            code = 'P';
          }
        }
        tileCodes[y * MAP_W + x] = code;
      }
    }

    // 10 замків/столиць для 10 феодальних Домів (масштабовано 1.5x під 450x360)
    var zones = [
      { minX: 198, maxX: 252, minY: 54, maxY: 90, side: 0 },    // 0: Столиця Півночі
      { minX: 198, maxX: 252, minY: 267, maxY: 306, side: 1 },  // 1: Столиця Півдня
      { minX: 78, maxX: 135, minY: 102, maxY: 144, side: 0 },   // 2: Васал Півночі 1
      { minX: 57, maxX: 117, minY: 42, maxY: 81, side: 0 },     // 3: Васал Півночі 2
      { minX: 308, maxX: 378, minY: 42, maxY: 87, side: 0 },    // 4: Васал Півночі 3
      { minX: 308, maxX: 381, minY: 105, maxY: 147, side: 0 },  // 5: Васал Півночі 4
      { minX: 66, maxX: 132, minY: 213, maxY: 255, side: 1 },   // 6: Васал Півдня 1
      { minX: 72, maxX: 141, minY: 276, maxY: 315, side: 1 },   // 7: Васал Півдня 2
      { minX: 306, maxX: 378, minY: 213, maxY: 258, side: 1 },  // 8: Васал Півдня 3
      { minX: 303, maxX: 375, minY: 276, maxY: 315, side: 1 }   // 9: Васал Півдня 4
    ];

    var castles = [];
    for (var zi = 0; zi < landedHouses.length; zi++) {
      var z = zones[zi];
      var house = landedHouses[zi];
      var chosen = null;

      for (var tries = 0; tries < 140; tries++) {
        var cx = DG.Utils.randInt(z.minX, z.maxX, r);
        var cy = DG.Utils.randInt(z.minY, z.maxY, r);
        var codeAt = tileCodes[cy * MAP_W + cx];
        if (codeAt === 'O') continue;
        if (z.side === 0 && cy >= borderYCache[cx] - 10) continue;
        if (z.side === 1 && cy <= borderYCache[cx] + 10) continue;

        var okDist = castles.every(function (c) {
          return DG.Utils.dist(c.x, c.y, cx, cy) >= 48;
        });
        if (!okDist) continue;
        if (codeAt === 'P' || codeAt === 'F') {
          chosen = { x: cx, y: cy };
          break;
        }
        if (!chosen) chosen = { x: cx, y: cy };
      }

      if (!chosen) {
        chosen = {
          x: Math.floor((z.minX + z.maxX) * 0.5),
          y: Math.floor((z.minY + z.maxY) * 0.5)
        };
      }

      for (var dy = -2; dy <= 2; dy++) {
        for (var dx = -2; dx <= 2; dx++) {
          var tx = DG.Utils.clamp(chosen.x + dx, 5, MAP_W - 6);
          var ty = DG.Utils.clamp(chosen.y + dy, 5, MAP_H - 6);
          tileCodes[ty * MAP_W + tx] = 'P';
        }
      }

      castles.push({
        id: house.castleId,
        houseId: house.id,
        kingdomId: house.kingdomId,
        kingdomIndex: house.kingdomIndex,
        isCapital: Boolean(house.isCapital),
        isPlayer: false,
        name: house.castleName,
        x: chosen.x,
        y: chosen.y
      });
    }

    var ownerChars = new Array(total);
    var kingdomChars = new Array(total);
    for (var ty2 = 0; ty2 < MAP_H; ty2++) {
      for (var tx2 = 0; tx2 < MAP_W; tx2++) {
        var idx = ty2 * MAP_W + tx2;
        if (tileCodes[idx] === 'O') {
          ownerChars[idx] = '_';
          kingdomChars[idx] = '_';
          continue;
        }

        var bVal = borderYCache[tx2];
        var kSide = ty2 < bVal ? 0 : 1;
        kingdomChars[idx] = String(kSide);

        var nShiftX = (borderNoise(tx2 / 24, ty2 / 24, 2) - 0.5) * 20;
        var nShiftY = (borderNoise(tx2 / 24 + 7.1, ty2 / 24 + 3.4, 2) - 0.5) * 20;
        var sx = tx2 + nShiftX;
        var sy = ty2 + nShiftY;

        var bestOwner = kSide === 0 ? 0 : 1;
        var bestDist = Infinity;
        for (var ci = 0; ci < castles.length; ci++) {
          if (castles[ci].kingdomIndex !== kSide) continue;
          var weight = castles[ci].isCapital ? 0.92 : 1.0;
          var d = DG.Utils.dist(sx, sy, castles[ci].x, castles[ci].y) * weight;
          if (d < bestDist) {
            bestDist = d;
            bestOwner = ci;
          }
        }
        ownerChars[idx] = idxToOwnerChar(bestOwner);
      }
    }

    var world = {
      width: MAP_W,
      height: MAP_H,
      tileSize: TILE_SIZE,
      tilesStr: tileCodes.join(''),
      ownerStr: ownerChars.join(''),
      kingdomStr: kingdomChars.join(''),
      castles: castles,
      pois: [],
      roamingParties: []
    };

    var roadPairs = [
      [0, 2], [0, 3], [0, 4], [0, 5], [2, 3], [4, 5],
      [1, 6], [1, 7], [1, 8], [1, 9], [6, 7], [8, 9],
      [0, 1], [2, 6], [5, 8]
    ];

    for (var rp = 0; rp < roadPairs.length; rp++) {
      carveRoadIntoCodes(tileCodes, castles[roadPairs[rp][0]], castles[roadPairs[rp][1]], 'H');
    }

    world.tilesStr = tileCodes.join('');
    populateContinentPOIs(world, tileCodes, ownerChars, landedHouses, r);
    ensureWorldReachability(world, tileCodes);
    world.tilesStr = tileCodes.join('');
    world.ownerStr = ownerChars.join('');
    spawnRoamingParties(world, landedHouses, r);

    return world;
  }

  function carveRoadIntoCodes(tileCodes, start, goal, roadCode) {
    var path = runAStarRaw(MAP_W, MAP_H, start, goal, function (idx) {
      var c = tileCodes[idx];
      if (c === 'O') return 999;
      if (c === 'H') return 0.5;
      if (c === 'R' || c === 'B') return 0.7;
      if (c === 'P') return 1.2;
      if (c === 'F') return 2.4;
      if (c === 'S') return 3.6;
      if (c === 'W') return 7.5;
      if (c === 'M') return 13.5;
      return 2.0;
    }, true);

    if (!path) return;
    for (var i = 0; i < path.length; i++) {
      var p = path[i];
      var idx = p.y * MAP_W + p.x;
      var cur = tileCodes[idx];
      if (cur === 'O') continue;
      if (cur === 'W' || cur === 'B') {
        tileCodes[idx] = 'B';
      } else if (cur === 'H') {
        tileCodes[idx] = 'H';
      } else {
        tileCodes[idx] = roadCode;
      }
    }
  }

  function populateContinentPOIs(world, tileCodes, ownerChars, landedHouses, rng) {
    var pois = [];
    var usedNames = {};

    function pickName(pool) {
      var avail = pool.filter(function (n) { return !usedNames[n]; });
      var chosen = DG.Utils.pick(avail.length ? avail : pool, rng);
      usedNames[chosen] = true;
      return chosen;
    }

    function isSpotFree(x, y, minCastleDist, minPoiDist) {
      if (x < 8 || y < 8 || x >= MAP_W - 8 || y >= MAP_H - 8) return false;
      var c = tileCodes[y * MAP_W + x];
      var tInfo = DG.Data.TERRAIN[DG.Data.CODE_TO_TILE[c]];
      if (!tInfo || !tInfo.passable) return false;
      for (var i = 0; i < world.castles.length; i++) {
        if (DG.Utils.dist(x, y, world.castles[i].x, world.castles[i].y) < minCastleDist) return false;
      }
      for (var j = 0; j < pois.length; j++) {
        if (DG.Utils.dist(x, y, pois[j].x, pois[j].y) < minPoiDist) return false;
      }
      return true;
    }

    // 1. Села (масштабовано x1.6 для 450x360)
    for (var hi = 0; hi < landedHouses.length; hi++) {
      var castle = world.castles[hi];
      var house = landedHouses[hi];
      var vCount = (house.isCapital || hi % 2 === 0) ? 3 : 2;
      var placed = 0;

      for (var attempt = 0; attempt < 420 && placed < vCount; attempt++) {
        var angle = rng() * Math.PI * 2;
        var rad = DG.Utils.randInt(15, 42, rng);
        var vx = Math.round(castle.x + Math.cos(angle) * rad);
        var vy = Math.round(castle.y + Math.sin(angle) * rad);
        if (!isSpotFree(vx, vy, 11, 11)) continue;
        if (ownerChars[vy * MAP_W + vx] !== idxToOwnerChar(hi)) continue;
        if (tileCodes[vy * MAP_W + vx] === 'S') continue;

        tileCodes[vy * MAP_W + vx] = 'P';
        var workSpot = { x: vx + 2, y: vy + 2 };
        for (var wt = 0; wt < 16; wt++) {
          var wxTry = DG.Utils.clamp(vx + DG.Utils.randInt(-5, 5, rng), 8, MAP_W - 9);
          var wyTry = DG.Utils.clamp(vy + DG.Utils.randInt(-5, 5, rng), 8, MAP_H - 9);
          var wc = tileCodes[wyTry * MAP_W + wxTry];
          if ((wc === 'P' || wc === 'F') && DG.Utils.dist(vx, vy, wxTry, wyTry) >= 3) {
            workSpot = { x: wxTry, y: wyTry };
            break;
          }
        }
        var village = {
          id: DG.Utils.nextId('poi_vil'),
          type: 'village',
          name: pickName(DG.Data.VILLAGE_NAMES),
          houseId: house.id,
          x: vx,
          y: vy,
          foodStock: DG.Utils.randInt(50, 85, rng),
          prosperity: DG.Utils.randInt(55, 76, rng),
          goods: DG.Utils.randInt(18, 42, rng),
          workSpot: workSpot,
          lastRumorYear: 0,
          exploredYear: 0,
          underThreat: false,
          threatMonthsLeft: 0,
          raidedMonths: 0
        };
        pois.push(village);
        carveRoadIntoCodes(tileCodes, village, castle, 'R');
        placed += 1;
      }
    }

    // 2. Роздоріжжя на головних кам'яних трактах
    var stoneTiles = [];
    for (var sy = 10; sy < MAP_H - 10; sy += 2) {
      for (var sx = 10; sx < MAP_W - 10; sx += 2) {
        if (tileCodes[sy * MAP_W + sx] === 'H') stoneTiles.push({ x: sx, y: sy });
      }
    }
    for (var ct = 0; ct < 320 && pois.filter(function (p) { return p.type === 'crossroads'; }).length < 8 && stoneTiles.length; ct++) {
      var st = DG.Utils.pick(stoneTiles, rng);
      if (!isSpotFree(st.x, st.y, 16, 26)) continue;
      var oIdx = parseInt(ownerChars[st.y * MAP_W + st.x], 10);
      pois.push({
        id: DG.Utils.nextId('poi_crs'),
        type: 'crossroads',
        name: pickName(DG.Data.CROSSROADS_NAMES),
        houseId: landedHouses[isNaN(oIdx) ? 0 : oIdx].id,
        x: st.x,
        y: st.y,
        foodStock: DG.Utils.randInt(40, 65, rng),
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 3. Лісові табори
    var forestSpots = [];
    for (var fy = 10; fy < MAP_H - 10; fy += 2) {
      for (var fx = 10; fx < MAP_W - 10; fx += 2) {
        if (tileCodes[fy * MAP_W + fx] === 'F') forestSpots.push({ x: fx, y: fy });
      }
    }
    for (var cmpTry = 0; cmpTry < 420 && pois.filter(function (p) { return p.type === 'camp'; }).length < 8 && forestSpots.length; cmpTry++) {
      var fp = DG.Utils.pick(forestSpots, rng);
      if (!isSpotFree(fp.x, fp.y, 13, 18)) continue;
      var cIdx = parseInt(ownerChars[fp.y * MAP_W + fp.x], 10);
      pois.push({
        id: DG.Utils.nextId('poi_cmp'),
        type: 'camp',
        name: pickName(DG.Data.CAMP_NAMES),
        houseId: landedHouses[isNaN(cIdx) ? 0 : cIdx].id,
        x: fp.x,
        y: fp.y,
        foodStock: DG.Utils.randInt(35, 60, rng),
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 4. Покинуті руїни (10)
    for (var rnTry = 0; rnTry < 750 && pois.filter(function (p) { return p.type === 'ruins'; }).length < 10; rnTry++) {
      var rx = DG.Utils.randInt(10, MAP_W - 11, rng);
      var ry = DG.Utils.randInt(10, MAP_H - 11, rng);
      var rc = tileCodes[ry * MAP_W + rx];
      if (rc === 'H' || rc === 'R' || rc === 'B') continue;
      if (!isSpotFree(rx, ry, 14, 18)) continue;
      var rIdx = parseInt(ownerChars[ry * MAP_W + rx], 10);
      pois.push({
        id: DG.Utils.nextId('poi_rns'),
        type: 'ruins',
        name: pickName(DG.Data.RUINS_NAMES),
        houseId: landedHouses[isNaN(rIdx) ? 0 : rIdx].id,
        x: rx,
        y: ry,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 5. Лігва чудовиськ (10) у прикордонні й лісах
    for (var lTry = 0; lTry < 720 && pois.filter(function (p) { return p.type === 'lair'; }).length < 10; lTry++) {
      var lx = DG.Utils.randInt(14, MAP_W - 15, rng);
      var ly = DG.Utils.randInt(14, MAP_H - 15, rng);
      var lc = tileCodes[ly * MAP_W + lx];
      if (lc !== 'F' && lc !== 'S' && lc !== 'P') continue;
      if (!isSpotFree(lx, ly, 15, 16)) continue;
      var lIdx = parseInt(ownerChars[ly * MAP_W + lx], 10);
      var nearBorder = Math.abs(ly - Math.round(MAP_H * 0.5)) < Math.round(MAP_H * 0.125);
      pois.push({
        id: DG.Utils.nextId('poi_lair'),
        type: 'lair',
        name: pickName(DG.Data.LAIR_NAMES),
        houseId: landedHouses[isNaN(lIdx) ? 0 : lIdx].id,
        x: lx,
        y: ly,
        tier: nearBorder || rng() < 0.45 ? 2 : 1,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 6. Табори розбійників (8)
    for (var bTry = 0; bTry < 700 && pois.filter(function (p) { return p.type === 'bandit_camp'; }).length < 8; bTry++) {
      var bx = DG.Utils.randInt(14, MAP_W - 15, rng);
      var by = DG.Utils.randInt(14, MAP_H - 15, rng);
      var bc = tileCodes[by * MAP_W + bx];
      if (bc === 'H' || bc === 'B') continue;
      if (!isSpotFree(bx, by, 14, 16)) continue;
      var bIdx = parseInt(ownerChars[by * MAP_W + bx], 10);
      pois.push({
        id: DG.Utils.nextId('poi_band'),
        type: 'bandit_camp',
        name: pickName(DG.Data.BANDIT_CAMP_NAMES),
        houseId: landedHouses[isNaN(bIdx) ? 0 : bIdx].id,
        x: bx,
        y: by,
        tier: rng() < 0.5 ? 2 : 1,
        resources: DG.Utils.randInt(22, 42, rng),
        foodStock: 25,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 7. Стоянки орків (6) у диких землях та прикордонні
    for (var oTry = 0; oTry < 680 && pois.filter(function (p) { return p.type === 'orc_camp'; }).length < 6; oTry++) {
      var ox = DG.Utils.randInt(16, MAP_W - 17, rng);
      var oy = DG.Utils.randInt(16, MAP_H - 17, rng);
      var oc = tileCodes[oy * MAP_W + ox];
      if (oc !== 'F' && oc !== 'P' && oc !== 'S') continue;
      if (!isSpotFree(ox, oy, 16, 18)) continue;
      var oIdx2 = parseInt(ownerChars[oy * MAP_W + ox], 10);
      pois.push({
        id: DG.Utils.nextId('poi_orc'),
        type: 'orc_camp',
        name: pickName(DG.Data.ORC_CAMP_NAMES),
        houseId: landedHouses[isNaN(oIdx2) ? 0 : oIdx2].id,
        x: ox,
        y: oy,
        tier: rng() < 0.45 ? 2 : 1,
        resources: DG.Utils.randInt(25, 45, rng),
        foodStock: 20,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 8. Прокляті цвинтарі (6) для генерації нежиті
    for (var gTry = 0; gTry < 680 && pois.filter(function (p) { return p.type === 'graveyard'; }).length < 6; gTry++) {
      var gx = DG.Utils.randInt(16, MAP_W - 17, rng);
      var gy = DG.Utils.randInt(16, MAP_H - 17, rng);
      var gc = tileCodes[gy * MAP_W + gx];
      if (gc === 'H' || gc === 'B' || gc === 'R') continue;
      if (!isSpotFree(gx, gy, 14, 17)) continue;
      var gIdx = parseInt(ownerChars[gy * MAP_W + gx], 10);
      pois.push({
        id: DG.Utils.nextId('poi_grav'),
        type: 'graveyard',
        name: pickName(DG.Data.GRAVEYARD_NAMES),
        houseId: landedHouses[isNaN(gIdx) ? 0 : gIdx].id,
        x: gx,
        y: gy,
        tier: rng() < 0.4 ? 2 : 1,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 9. Вовчі капища у лісах (5)
    for (var wTry = 0; wTry < 780 && pois.filter(function (p) { return p.type === 'wolf_shrine'; }).length < 5; wTry++) {
      var wx = DG.Utils.randInt(16, MAP_W - 17, rng);
      var wy = DG.Utils.randInt(16, MAP_H - 17, rng);
      var wc = tileCodes[wy * MAP_W + wx];
      if (wc !== 'F' && wc !== 'D') continue;
      if (!isSpotFree(wx, wy, 15, 16)) continue;
      var wIdx = parseInt(ownerChars[wy * MAP_W + wx], 10);
      pois.push({
        id: DG.Utils.nextId('poi_wolf'),
        type: 'wolf_shrine',
        name: pickName(DG.Data.WOLF_SHRINE_NAMES),
        houseId: landedHouses[isNaN(wIdx) ? 0 : wIdx].id,
        x: wx,
        y: wy,
        tier: rng() < 0.45 ? 2 : 1,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 10. Багряні склепи Вампірів у горах/пагорбах (5)
    for (var cTry = 0; cTry < 820 && pois.filter(function (p) { return p.type === 'crimson_crypt'; }).length < 5; cTry++) {
      var cxp = DG.Utils.randInt(16, MAP_W - 17, rng);
      var cyp = DG.Utils.randInt(16, MAP_H - 17, rng);
      var cc = tileCodes[cyp * MAP_W + cxp];
      if (cc !== 'H' && cc !== 'P') continue;
      var nearMt = false;
      for (var mdy = -3; mdy <= 3 && !nearMt; mdy++) {
        for (var mdx = -3; mdx <= 3 && !nearMt; mdx++) {
          if (tileCodes[(cyp + mdy) * MAP_W + (cxp + mdx)] === 'M') nearMt = true;
        }
      }
      if (!nearMt && cTry < 320) continue;
      if (!isSpotFree(cxp, cyp, 15, 16)) continue;
      var cIdx = parseInt(ownerChars[cyp * MAP_W + cxp], 10);
      pois.push({
        id: DG.Utils.nextId('poi_crypt'),
        type: 'crimson_crypt',
        name: pickName(DG.Data.CRIMSON_CRYPT_NAMES),
        houseId: landedHouses[isNaN(cIdx) ? 0 : cIdx].id,
        x: cxp,
        y: cyp,
        tier: rng() < 0.35 ? 3 : 2,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 11. Чорні трясовини Відьом (5)
    for (var bTry = 0; bTry < 820 && pois.filter(function (p) { return p.type === 'black_mire'; }).length < 5; bTry++) {
      var bx = DG.Utils.randInt(16, MAP_W - 17, rng);
      var by = DG.Utils.randInt(16, MAP_H - 17, rng);
      var bc = tileCodes[by * MAP_W + bx];
      if (bc !== 'S' && bTry < 360) continue;
      if (bc === 'B' || bc === 'R' || bc === 'M') continue;
      if (!isSpotFree(bx, by, 14, 15)) continue;
      var bIdx = parseInt(ownerChars[by * MAP_W + bx], 10);
      pois.push({
        id: DG.Utils.nextId('poi_mire'),
        type: 'black_mire',
        name: pickName(DG.Data.BLACK_MIRE_NAMES),
        houseId: landedHouses[isNaN(bIdx) ? 0 : bIdx].id,
        x: bx,
        y: by,
        tier: rng() < 0.45 ? 2 : 1,
        foodStock: 0,
        lastRumorYear: 0,
        exploredYear: 0
      });
    }

    // 12. 4 Легендарні цитаделі Босів у далеких кутках карти (приховані в тумані війни)
    var legLairs = (DG.Data && DG.Data.LEGENDARY_LAIRS) || [];
    var cornerCoords = {
      nw: { x0: 14, x1: Math.floor(MAP_W * 0.25), y0: 14, y1: Math.floor(MAP_H * 0.25) },
      ne: { x0: Math.floor(MAP_W * 0.72), x1: MAP_W - 15, y0: 14, y1: Math.floor(MAP_H * 0.28) },
      sw: { x0: 14, x1: Math.floor(MAP_W * 0.28), y0: Math.floor(MAP_H * 0.72), y1: MAP_H - 15 },
      se: { x0: Math.floor(MAP_W * 0.72), x1: MAP_W - 15, y0: Math.floor(MAP_H * 0.72), y1: MAP_H - 15 }
    };
    legLairs.forEach(function (ll) {
      var box = cornerCoords[ll.corner] || cornerCoords.nw;
      var placed = false;
      for (var lt = 0; lt < 220; lt++) {
        var lx = DG.Utils.randInt(box.x0, box.x1, rng);
        var ly = DG.Utils.randInt(box.y0, box.y1, rng);
        var lc = tileCodes[ly * MAP_W + lx];
        if (lc === 'B' || lc === 'R') continue;
        if (lt < 160 && !isSpotFree(lx, ly, 12, 12)) continue;
        var lIdx = parseInt(ownerChars[ly * MAP_W + lx], 10);
        pois.push({
          id: DG.Utils.nextId('poi_leg'),
          type: 'legendary_lair',
          bossId: ll.bossId,
          name: ll.name,
          desc: ll.desc,
          houseId: landedHouses[isNaN(lIdx) ? 0 : lIdx].id,
          x: lx,
          y: ly,
          tier: 3,
          foodStock: 0,
          defeated: false,
          lastRumorYear: 0,
          exploredYear: 0
        });
        placed = true;
        break;
      }
      if (!placed) {
        pois.push({
          id: DG.Utils.nextId('poi_leg'),
          type: 'legendary_lair',
          bossId: ll.bossId,
          name: ll.name,
          desc: ll.desc,
          houseId: landedHouses[0].id,
          x: Math.min(MAP_W - 15, Math.max(15, box.x0 + 4)),
          y: Math.min(MAP_H - 15, Math.max(15, box.y0 + 4)),
          tier: 3,
          foodStock: 0,
          defeated: false,
          lastRumorYear: 0,
          exploredYear: 0
        });
      }
    });

    world.battleMarkers = [];
    world.spawnedUniqueHeroes = [];
    world.outposts = [];
    world.pois = pois;
    ensureFactionSettlements(world, tileCodes, landedHouses, rng);
  }

  function ensureFactionSettlements(world, tileCodes, landedHouses, rng) {
    if (!world) return 0;
    if (!Array.isArray(world.pois)) world.pois = [];
    var r = rng || Math.random;
    var w = world.width || MAP_W;
    var h = world.height || MAP_H;
    var pois = world.pois;
    var added = 0;

    function getCodeAt(x, y) {
      if (Array.isArray(tileCodes)) return tileCodes[y * w + x] || 'P';
      if (world.tilesStr) return world.tilesStr.charAt(y * w + x) || 'P';
      return 'P';
    }

    function isFreeSpot(x, y, minDist) {
      if (x < 10 || y < 10 || x >= w - 10 || y >= h - 10) return false;
      var c = getCodeAt(x, y);
      var tInfo = DG.Data && DG.Data.TERRAIN && DG.Data.TERRAIN[DG.Data.CODE_TO_TILE[c]];
      if (!tInfo || !tInfo.passable) return false;
      for (var i = 0; i < (world.castles || []).length; i++) {
        if (DG.Utils.dist(x, y, world.castles[i].x, world.castles[i].y) < 16) return false;
      }
      for (var j = 0; j < pois.length; j++) {
        if (DG.Utils.dist(x, y, pois[j].x, pois[j].y) < (minDist || 18)) return false;
      }
      return true;
    }

    function nearTile(x, y, targetCode, rad) {
      for (var dy = -rad; dy <= rad; dy++) {
        for (var dx = -rad; dx <= rad; dx++) {
          var nx = DG.Utils.clamp(x + dx, 0, w - 1);
          var ny = DG.Utils.clamp(y + dy, 0, h - 1);
          if (getCodeAt(nx, ny) === targetCode) return true;
        }
      }
      return false;
    }

    var usedNames = {};
    pois.forEach(function (p) { if (p && p.name) usedNames[p.name] = true; });
    function pickFName(pool, fallback) {
      var list = Array.isArray(pool) ? pool : [fallback];
      var avail = list.filter(function (n) { return !usedNames[n]; });
      var chosen = avail.length ? avail[0] : list[pois.length % list.length];
      usedNames[chosen] = true;
      return chosen;
    }

    var specs = [
      {
        type: 'dwarf_citadel',
        count: 2,
        names: DG.Data.DWARF_CITADEL_NAMES,
        tier: 2,
        pref: function (x, y, pass) {
          var c = getCodeAt(x, y);
          return (c === 'P' || c === 'F') && (pass > 500 || nearTile(x, y, 'M', 3));
        }
      },
      {
        type: 'elven_sanctuary',
        count: 2,
        names: DG.Data.ELVEN_SANCTUARY_NAMES,
        tier: 2,
        pref: function (x, y, pass) {
          var c = getCodeAt(x, y);
          return (pass > 500 && (c === 'F' || c === 'P')) || c === 'F';
        }
      },
      {
        type: 'orc_stronghold',
        count: 2,
        names: DG.Data.ORC_STRONGHOLD_NAMES,
        tier: 3,
        pref: function (x, y, pass) {
          var c = getCodeAt(x, y);
          return (c === 'P' || c === 'F' || c === 'S') && (pass > 500 || x >= Math.round(w * 0.45));
        }
      },
      {
        type: 'cursed_haven',
        count: 2,
        names: DG.Data.CURSED_HAVEN_NAMES,
        tier: 3,
        pref: function (x, y, pass) {
          var c = getCodeAt(x, y);
          return (pass > 500 && c !== 'B' && c !== 'H') || (c === 'S' || (nearTile(x, y, 'M', 3) && (c === 'P' || c === 'S' || c === 'F')));
        }
      }
    ];

    specs.forEach(function (sp) {
      var existing = pois.filter(function (p) { return p && p.type === sp.type; });
      while (existing.length < sp.count) {
        var halfIdx = existing.length % 2;
        var yMin = halfIdx === 0 ? 12 : Math.round(h * 0.5);
        var yMax = halfIdx === 0 ? Math.round(h * 0.5) : h - 13;
        var chosen = null;
        for (var tries = 0; tries < 900; tries++) {
          var tx = DG.Utils.randInt(14, w - 15, r);
          var ty = tries < 600 ? DG.Utils.randInt(yMin, yMax, r) : DG.Utils.randInt(14, h - 15, r);
          if (!isFreeSpot(tx, ty, tries > 650 ? 10 : 22)) continue;
          if (!sp.pref(tx, ty, tries)) continue;
          chosen = { x: tx, y: ty };
          break;
        }
        if (!chosen) {
          chosen = findNearestPassableTile(world, Math.round(w * (0.25 + halfIdx * 0.5)), Math.round(h * (0.3 + existing.length * 0.25))) ||
            { x: Math.round(w * 0.5), y: Math.round(h * 0.5) };
        }
        var rec = {
          id: DG.Utils.nextId('poi_fac'),
          type: sp.type,
          name: pickFName(sp.names, sp.type),
          houseId: (landedHouses && landedHouses[0] && landedHouses[0].id) || null,
          x: chosen.x,
          y: chosen.y,
          tier: sp.tier,
          foodStock: sp.type === 'orc_stronghold' ? 80 : 60,
          orcDuelWon: sp.type === 'orc_stronghold' ? false : undefined,
          defeated: false,
          lastRumorYear: 0,
          exploredYear: 0
        };
        pois.push(rec);
        existing.push(rec);
        added += 1;
      }
    });
    return added;
  }

  function ensureWorldReachability(world, tileCodes) {
    if (!world) return 0;
    var w = world.width || MAP_W;
    var h = world.height || MAP_H;
    var codes = Array.isArray(tileCodes) ? tileCodes : (world.tilesStr ? world.tilesStr.split('') : null);
    if (!codes || codes.length < w * h) return 0;

    function isPassableCode(c) {
      return c !== 'O' && c !== 'W' && c !== 'M';
    }

    var root = (world.castles && world.castles[0]) || { x: Math.floor(w * 0.5), y: Math.floor(h * 0.25) };
    var rootIdx = root.y * w + root.x;
    if (!isPassableCode(codes[rootIdx])) {
      codes[rootIdx] = 'P';
    }

    var visited = new Uint8Array(w * h);
    var queue = new Int32Array(w * h);
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    function floodFrom(startX, startY) {
      var sIdx = startY * w + startX;
      if (visited[sIdx] || !isPassableCode(codes[sIdx])) return;
      var qHead = 0;
      var qTail = 0;
      visited[sIdx] = 1;
      queue[qTail++] = sIdx;
      while (qHead < qTail) {
        var cur = queue[qHead++];
        var cx = cur % w;
        var cy = (cur - cx) / w;
        for (var d = 0; d < 4; d++) {
          var nx = cx + dirs[d][0];
          var ny = cy + dirs[d][1];
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          var nIdx = ny * w + nx;
          if (visited[nIdx] || !isPassableCode(codes[nIdx])) continue;
          visited[nIdx] = 1;
          queue[qTail++] = nIdx;
        }
      }
    }

    floodFrom(root.x, root.y);

    var targets = [];
    (world.castles || []).forEach(function (c) {
      if (c && typeof c.x === 'number' && typeof c.y === 'number') targets.push(c);
    });
    (world.pois || []).forEach(function (p) {
      if (p && typeof p.x === 'number' && typeof p.y === 'number') targets.push(p);
    });

    var fixedCount = 0;

    targets.forEach(function (t) {
      var tx = Math.max(2, Math.min(w - 3, Math.round(t.x)));
      var ty = Math.max(2, Math.min(h - 3, Math.round(t.y)));
      var tIdx = ty * w + tx;
      if (!isPassableCode(codes[tIdx])) {
        codes[tIdx] = codes[tIdx] === 'W' ? 'B' : 'P';
      }
      if (visited[tIdx]) return;

      // Знаходимо найближчий вже досяжний замок як орієнтир
      var goal = root;
      var bestD = Infinity;
      (world.castles || []).forEach(function (c) {
        if (!c) return;
        var cIdx = c.y * w + c.x;
        if (!visited[cIdx]) return;
        var d = DG.Utils.dist(tx, ty, c.x, c.y);
        if (d < bestD) {
          bestD = d;
          goal = c;
        }
      });

      // Прокладаємо короткий шлях крізь гірський перевал або річковий міст до найближчої досяжної землі
      var path = runAStarRaw(w, h, { x: tx, y: ty }, { x: goal.x, y: goal.y }, function (idx) {
        if (visited[idx]) return 0.5;
        var c = codes[idx];
        if (c === 'O') return 80;
        if (c === 'W') return 5.5;
        if (c === 'M') return 7.0;
        if (c === 'H' || c === 'R' || c === 'B') return 0.8;
        return 1.2;
      }, false);

      if (path && path.length) {
        for (var i = 0; i < path.length; i++) {
          var pt = path[i];
          var pIdx = pt.y * w + pt.x;
          var curCode = codes[pIdx];
          if (curCode === 'W') {
            codes[pIdx] = 'B';
          } else if (curCode === 'M' || curCode === 'O') {
            codes[pIdx] = 'P';
          }
          // Щоб перевал/міст не застрягав діагоналлю, перевіряємо стик з попереднім кроком
          if (i > 0) {
            var prev = path[i - 1];
            if (prev.x !== pt.x && prev.y !== pt.y) {
              var midIdx = prev.y * w + pt.x;
              if (!isPassableCode(codes[midIdx])) {
                codes[midIdx] = codes[midIdx] === 'W' ? 'B' : 'P';
              }
            }
          }
          if (visited[pIdx]) break;
        }
        floodFrom(tx, ty);
        fixedCount += 1;
      }
    });

    if (!Array.isArray(tileCodes)) {
      world.tilesStr = codes.join('');
    }
    return fixedCount;
  }

  function initFactionRelations(state) {
    if (!state) return;
    if (state.factionRelations && typeof state.factionRelations === 'object') return;
    var o = state.originId || 'noble';
    var isElfAlly = o === 'leshy' || o === 'werewolf' || o === 'witch';
    var isElfFoe = o === 'necromancer' || o === 'vampire';
    var isDark = o === 'vampire' || o === 'necromancer' || o === 'witch' || o === 'cursed_knight' || o === 'plague_doctor';
    var isOrcFoe = o === 'noble' || o === 'dhampir';
    state.factionRelations = {
      dwarf: isDark ? -25 : 10,
      elf: isElfAlly ? 40 : (isElfFoe ? -50 : 0),
      orc: isOrcFoe ? -60 : -15,
      cursed: isDark ? 50 : (o === 'dhampir' ? -80 : -20)
    };
  }

  function revealOriginFactionSense(state) {
    if (!state || !state.world || !Array.isArray(state.world.pois)) return 0;
    var o = state.originId || 'noble';
    var found = 0;
    var seeElves = o === 'leshy' || o === 'werewolf';
    var seeHaven = o === 'vampire' || o === 'necromancer' || o === 'witch' || o === 'cursed_knight' || o === 'plague_doctor';
    if (!seeElves && !seeHaven) return 0;
    state.world.pois.forEach(function (p) {
      if (!p) return;
      if ((seeElves && p.type === 'elven_sanctuary') || (seeHaven && p.type === 'cursed_haven')) {
        p.sensedByOrigin = true;
        revealFogAround(state, p.x, p.y, 4);
        found += 1;
      }
    });
    return found;
  }

  var MAX_ROAMING_PARTIES = 56;

  var AMBUSH_TUNING = {
    campNearDangerRadius: 9,
    campNearDangerChance: 0.05,
    campWildTerrainChance: 0.025,
    campBaseChance: 0.005,
    campAmbushCooldownDays: 14,
    roamingInterceptRadius: 1.15,
    roadEventChance: 0.14,
    roadEventCooldownDays: 25,
    postEncounterCooldownSec: 10,
    postEncounterIgnoreSec: 28
  };

  var ROAMING_META = {
    trade_caravan: { label: 'Торговий караван', category: 'human', hostile: false, speed: 102 },
    supply_caravan: { label: 'Караван постачання', category: 'human', hostile: false, speed: 98 },
    rebuild_caravan: { label: 'Караван відбудови', category: 'human', hostile: false, speed: 110 },
    noble_patrol: { label: 'Патруль знатного Дому', category: 'human', hostile: false, speed: 122 },
    house_war_army: { label: 'Похідне військо Дому', category: 'human', hostile: false, speed: 118 },
    militia: { label: 'Сільське ополчення', category: 'human', hostile: false, speed: 108 },
    peasants: { label: 'Селяни', category: 'human', hostile: false, speed: 88 },
    peasant_rebels: { label: 'Селянські бунтівники', category: 'human', hostile: true, speed: 104 },
    mercenaries: { label: 'Загін найманців', category: 'human', hostile: false, speed: 124 },
    bandit_scout: { label: 'Розвідники розбійників', category: 'human', hostile: true, speed: 130 },
    bandit_raider: { label: 'Рейдери-мародери', category: 'human', hostile: true, speed: 116 },
    bandit_patrol: { label: 'Ватага розбійників', category: 'human', hostile: true, speed: 118 },
    orc_scout: { label: 'Орки-розвідники', category: 'orc', hostile: true, speed: 128 },
    orc_raider: { label: 'Налітники орків', category: 'orc', hostile: true, speed: 114 },
    beast_pack: { label: 'Зграя чудовиськ', category: 'beast', hostile: true, speed: 126 },
    undead_horde: { label: 'Полчище нежиті', category: 'undead', hostile: true, speed: 96 },
    vampire_coven: { label: 'Ковен вампірів', category: 'undead', hostile: true, speed: 132 },
    werewolf_pack: { label: 'Зграя вовкулаків', category: 'beast', hostile: true, speed: 138 },
    witch_coven: { label: 'Шабаш відьом', category: 'undead', hostile: true, speed: 108 },
    inquisitor_squad: { label: 'Загін Інквізиції', category: 'human', hostile: true, speed: 134 },
    relief_army: { label: 'Армія деблокади', category: 'human', hostile: true, speed: 130 },
    vassal_patrol: { label: 'Васальне військо', category: 'human', hostile: false, speed: 122 },
    bounty_hunter: { label: 'Мисливці за Головами', category: 'human', hostile: true, speed: 134 },
    player_caravan: { label: 'Караван Дому', category: 'human', hostile: false, speed: 106 },
    crisis_army: { label: 'Армія вторгнення', category: 'human', hostile: true, speed: 114 }
  };

  function createRoamingParty(opts) {
    var meta = ROAMING_META[opts.kind] || ROAMING_META.noble_patrol;
    var sx = DG.Utils.clamp(Math.round(opts.x), 8, MAP_W - 9);
    var sy = DG.Utils.clamp(Math.round(opts.y), 8, MAP_H - 9);
    var category = opts.category || meta.category;
    return {
      id: DG.Utils.nextId('roam'),
      kind: opts.kind,
      category: category,
      hostile: opts.hostile != null ? opts.hostile : meta.hostile,
      isCrisis: Boolean(opts.isCrisis),
      crisisKind: opts.crisisKind || null,
      name: opts.name || meta.label,
      missionLabel: opts.missionLabel || meta.label,
      houseId: opts.houseId || null,
      bountyContractHouseId: opts.bountyContractHouseId || null,
      captainLevel: opts.captainLevel || null,
      uniquePerk: opts.uniquePerk || null,
      isPlayerCaravan: Boolean(opts.isPlayerCaravan),
      isVassalRevolt: Boolean(opts.isVassalRevolt),
      isCrusadeSquad: Boolean(opts.isCrusadeSquad),
      alliedToPlayer: Boolean(opts.alliedToPlayer),
      escortIds: Array.isArray(opts.escortIds) ? opts.escortIds.slice() : [],
      escortPower: opts.escortPower || 0,
      srcCastleId: opts.srcCastleId || null,
      daysUntilPayout: opts.daysUntilPayout != null ? opts.daysUntilPayout : 10,
      underAttack: Boolean(opts.underAttack),
      rescueDaysLeft: opts.rescueDaysLeft || 0,
      attackerInfo: opts.attackerInfo || null,
      heraldryColor: opts.heraldryColor || (category === 'orc' ? '#3d7a36' : (category === 'undead' ? '#6a4aa1' : '#692222')),
      tier: opts.tier || 1,
      speed: opts.speed || meta.speed,
      x: sx,
      y: sy,
      px: sx * TILE_SIZE + TILE_SIZE * 0.5,
      py: sy * TILE_SIZE + TILE_SIZE * 0.5,
      homeX: opts.homeX != null ? opts.homeX : sx,
      homeY: opts.homeY != null ? opts.homeY : sy,
      homePoiId: opts.homePoiId || null,
      homeCastleId: opts.homeCastleId || null,
      destPoiId: opts.destPoiId || null,
      destCastleId: opts.destCastleId || null,
      targetX: opts.targetX != null ? opts.targetX : sx,
      targetY: opts.targetY != null ? opts.targetY : sy,
      path: Array.isArray(opts.path) ? opts.path : [],
      _pathGoalX: opts._pathGoalX != null ? opts._pathGoalX : null,
      _pathGoalY: opts._pathGoalY != null ? opts._pathGoalY : null,
      initialPathLen: opts.initialPathLen || 0,
      isPlayerEscort: Boolean(opts.isPlayerEscort),
      ambushTriggered: Boolean(opts.ambushTriggered),
      escortArrived: Boolean(opts.escortArrived),
      state: opts.state || 'patrol',
      cargoGold: opts.cargoGold || 0,
      cargoFood: opts.cargoFood || 0,
      lootAmount: opts.lootAmount || 0,
      ignorePlayerTimer: 0,
      commanderName: opts.commanderName || DG.Utils.pick(DG.Data.MALE_NAMES)
    };
  }

  function pickRandomHouseOrVillageDest(world, originId, rng) {
    var r = rng || Math.random;
    var candidates = [];
    (world.castles || []).forEach(function (c) {
      if (c.id !== originId) candidates.push({ x: c.x, y: c.y, destCastleId: c.id, destPoiId: null });
    });
    (world.pois || []).forEach(function (p) {
      if (p.type === 'village' && p.id !== originId && (p.raidedMonths || 0) === 0) {
        candidates.push({ x: p.x, y: p.y, destCastleId: null, destPoiId: p.id });
      }
    });
    return candidates.length ? DG.Utils.pick(candidates, r) : null;
  }

  function spawnRoamingParties(world, landedHouses, rng) {
    var r = rng || Math.random;
    var parties = [];
    var villages = (world.pois || []).filter(function (p) { return p.type === 'village'; });

    // 1. Торгові каравани (3)
    for (var ti = 0; ti < Math.min(3, villages.length); ti++) {
      var v = villages[ti * 2 % villages.length];
      var dest = pickRandomHouseOrVillageDest(world, v.id, r);
      var h = landedHouses.find(function (lh) { return lh.id === v.houseId; }) || landedHouses[0];
      if (dest) {
        parties.push(createRoamingParty({
          kind: 'trade_caravan',
          name: 'Торговий караван «' + v.name + '»',
          houseId: h.id,
          heraldryColor: h.heraldry.primary,
          tier: 1,
          x: v.x, y: v.y,
          homePoiId: v.id,
          destPoiId: dest.destPoiId, destCastleId: dest.destCastleId,
          targetX: dest.x, targetY: dest.y,
          state: 'travel',
          cargoGold: DG.Utils.randInt(35, 65, r),
          cargoFood: DG.Utils.randInt(18, 34, r)
        }));
      }
    }

    // 2. Селяни біля сіл (3) і Ополчення (3)
    for (var pi = 0; pi < Math.min(3, villages.length); pi++) {
      var pv = villages[pi];
      var ph = landedHouses.find(function (lh) { return lh.id === pv.houseId; }) || landedHouses[0];
      var ws = pv.workSpot || { x: pv.x + 3, y: pv.y + 3 };
      parties.push(createRoamingParty({
        kind: 'peasants',
        name: 'Селяни з «' + pv.name + '»',
        houseId: ph.id,
        heraldryColor: '#756647',
        tier: 1,
        x: pv.x, y: pv.y,
        homePoiId: pv.id,
        targetX: ws.x, targetY: ws.y,
        state: 'work'
      }));

      var mv = villages[(pi + 2) % villages.length];
      var mh = landedHouses.find(function (lh) { return lh.id === mv.houseId; }) || landedHouses[0];
      parties.push(createRoamingParty({
        kind: 'militia',
        name: 'Ополчення «' + mv.name + '»',
        houseId: mh.id,
        heraldryColor: mh.heraldry.primary,
        tier: 1,
        x: mv.x, y: mv.y,
        homePoiId: mv.id,
        targetX: mv.x + DG.Utils.randInt(-9, 9, r),
        targetY: mv.y + DG.Utils.randInt(-9, 9, r),
        state: 'patrol'
      }));
    }

    // 3. Каравани постачання (2) і Патрулі знатних Домів (4)
    for (var hi = 0; hi < 4; hi++) {
      var house = landedHouses[(hi * 2 + 1) % landedHouses.length];
      var castle = world.castles.find(function (c) { return c.houseId === house.id; });
      if (!castle) continue;
      parties.push(createRoamingParty({
        kind: 'noble_patrol',
        name: 'Патруль Дому «' + house.name + '»',
        houseId: house.id,
        heraldryColor: house.heraldry.primary,
        tier: house.isKing ? 2 : 1,
        x: castle.x + 2, y: castle.y + 2,
        homeCastleId: castle.id,
        targetX: castle.x + DG.Utils.randInt(-18, 18, r),
        targetY: castle.y + DG.Utils.randInt(-18, 18, r),
        state: 'patrol'
      }));
    }
    for (var si = 0; si < 2; si++) {
      var sCastle = world.castles[si];
      var sHouse = landedHouses.find(function (lh) { return lh.id === sCastle.houseId; }) || landedHouses[0];
      var crs = (world.pois || []).find(function (p) { return p.type === 'crossroads'; }) || villages[0];
      if (sCastle && crs) {
        parties.push(createRoamingParty({
          kind: 'supply_caravan',
          name: 'Обоз постачання Дому «' + sHouse.name + '»',
          houseId: sHouse.id,
          heraldryColor: sHouse.heraldry.primary,
          tier: 2,
          x: sCastle.x, y: sCastle.y,
          homeCastleId: sCastle.id,
          destPoiId: crs.id,
          targetX: crs.x, targetY: crs.y,
          state: 'travel',
          cargoGold: 30,
          cargoFood: 40
        }));
      }
    }

    // 4. Незалежні найманці (2)
    for (var mi = 0; mi < 2; mi++) {
      var mc = world.castles[(mi * 3) % world.castles.length];
      parties.push(createRoamingParty({
        kind: 'mercenaries',
        name: 'Вільна рота найманців',
        houseId: null,
        heraldryColor: '#4c5e75',
        tier: mi === 0 ? 2 : 1,
        x: mc.x + 4, y: mc.y - 3,
        targetX: mc.x + DG.Utils.randInt(-25, 25, r),
        targetY: mc.y + DG.Utils.randInt(-25, 25, r),
        state: 'patrol',
        cargoGold: 45
      }));
    }

    // 5. Екологія таборів: Розвідники розбійників і орків
    (world.pois || []).filter(function (p) { return p.type === 'bandit_camp'; }).slice(0, 3).forEach(function (bc) {
      var bv = villages.length ? DG.Utils.pick(villages, r) : { x: bc.x + 12, y: bc.y + 12 };
      parties.push(createRoamingParty({
        kind: 'bandit_scout',
        name: 'Розвідники розбійників',
        heraldryColor: '#7a2525',
        tier: 1,
        x: bc.x, y: bc.y,
        homePoiId: bc.id,
        targetX: bv.x, targetY: bv.y,
        state: 'scout'
      }));
    });
    (world.pois || []).filter(function (p) { return p.type === 'orc_camp'; }).slice(0, 2).forEach(function (oc) {
      var ov = villages.length ? DG.Utils.pick(villages, r) : { x: oc.x - 10, y: oc.y + 10 };
      parties.push(createRoamingParty({
        kind: 'orc_scout',
        category: 'orc',
        name: 'Орки-розвідники',
        heraldryColor: '#3f7836',
        tier: oc.tier || 1,
        x: oc.x, y: oc.y,
        homePoiId: oc.id,
        targetX: ov.x, targetY: ov.y,
        state: 'scout'
      }));
    });

    // 6. Звірі та Нежить
    (world.pois || []).filter(function (p) { return p.type === 'lair'; }).slice(0, 2).forEach(function (lair) {
      parties.push(createRoamingParty({
        kind: 'beast_pack',
        category: 'beast',
        name: 'Зграя лютих звірів',
        heraldryColor: '#5c3c24',
        tier: lair.tier || 1,
        x: lair.x, y: lair.y,
        homePoiId: lair.id,
        targetX: lair.x + DG.Utils.randInt(-14, 14, r),
        targetY: lair.y + DG.Utils.randInt(-14, 14, r),
        state: 'patrol'
      }));
    });
    (world.pois || []).filter(function (p) { return p.type === 'graveyard'; }).slice(0, 2).forEach(function (gr) {
      parties.push(createRoamingParty({
        kind: 'undead_horde',
        category: 'undead',
        name: 'Блукаюча нежить',
        heraldryColor: '#664599',
        tier: gr.tier || 1,
        x: gr.x, y: gr.y,
        homePoiId: gr.id,
        targetX: gr.x + DG.Utils.randInt(-14, 14, r),
        targetY: gr.y + DG.Utils.randInt(-14, 14, r),
        state: 'patrol'
      }));
    });

    world.roamingParties = parties;
  }

  function getDayPhaseInfo(state) {
    var p = (state && state.world && typeof state.world.dayProgress === 'number' && !isNaN(state.world.dayProgress))
      ? state.world.dayProgress
      : 0.25;
    p = p - Math.floor(p);
    if (p < 0) p += 1;
    var chosen = DAY_PHASES[DAY_PHASES.length - 1];
    for (var i = 0; i < DAY_PHASES.length; i++) {
      if (p >= DAY_PHASES[i].start && p < DAY_PHASES[i].end) {
        chosen = DAY_PHASES[i];
        break;
      }
    }

    var n = DAY_PHASES.length;
    var mids = [];
    for (var m = 0; m < n; m++) {
      mids.push((DAY_PHASES[m].start + DAY_PHASES[m].end) * 0.5);
    }
    var prevIdx = n - 1;
    var nextIdx = 0;
    var prevMid = mids[n - 1] - 1;
    var nextMid = mids[0];
    if (p >= mids[n - 1]) {
      prevIdx = n - 1;
      nextIdx = 0;
      prevMid = mids[n - 1];
      nextMid = mids[0] + 1;
    } else if (p >= mids[0]) {
      for (var k = 0; k < n - 1; k++) {
        if (p >= mids[k] && p < mids[k + 1]) {
          prevIdx = k;
          nextIdx = k + 1;
          prevMid = mids[k];
          nextMid = mids[k + 1];
          break;
        }
      }
    }
    var rawT = DG.Utils.clamp((p - prevMid) / Math.max(0.0001, nextMid - prevMid), 0, 1);
    var sT = rawT * rawT * (3 - 2 * rawT);
    var p0 = DAY_PHASES[prevIdx];
    var p1 = DAY_PHASES[nextIdx];
    var lr = Math.round(p0.rgb[0] + (p1.rgb[0] - p0.rgb[0]) * sT);
    var lg = Math.round(p0.rgb[1] + (p1.rgb[1] - p0.rgb[1]) * sT);
    var lb = Math.round(p0.rgb[2] + (p1.rgb[2] - p0.rgb[2]) * sT);
    var lAlpha = Math.min(0.10, Math.max(0, p0.alpha + (p1.alpha - p0.alpha) * sT));
    var smoothTint = lAlpha < 0.0015
      ? ''
      : ('rgba(' + lr + ', ' + lg + ', ' + lb + ', ' + lAlpha.toFixed(4) + ')');

    return {
      id: chosen.id,
      name: chosen.name,
      icon: chosen.icon,
      isNight: chosen.isNight,
      tint: smoothTint,
      tintAlpha: lAlpha,
      progress: p,
      angleDeg: Math.round(p * 360)
    };
  }

  function applyDayProgress(state, dayDelta, onWholeDay) {
    if (!state || !state.world) return;
    if (typeof state.world.dayProgress !== 'number' || isNaN(state.world.dayProgress)) {
      state.world.dayProgress = 0.25;
    }
    var delta = Number(dayDelta) || 0;
    if (delta <= 0) return;
    state.world.dayProgress += delta;
    while (state.world.dayProgress >= 1) {
      state.world.dayProgress -= 1;
      if (typeof onWholeDay === 'function') onWholeDay();
    }
    state.world.isNight = getDayPhaseInfo(state).isNight;
  }

  function advanceHours(state, hours) {
    if (!state || !state.world) return;
    var h = Number(hours) || 0;
    if (h <= 0) return;
    applyDayProgress(state, h / 24, function () {
      advanceDay(state, false, 1.0);
    });
  }

  function getDifficultyConfig(state) {
    var modes = (DG.Data && DG.Data.DIFFICULTY_MODES) || {};
    var id = (state && state.difficulty && modes[state.difficulty]) ? state.difficulty : 'voivode';
    return modes[id] || {
      id: 'voivode',
      name: 'Воєвода',
      tag: 'Стандарт',
      icon: '‡',
      goldMult: 1,
      foodMult: 1,
      enemyStatMult: 1,
      contractPayMult: 1,
      crisisPressureMult: 1,
      scoreMult: 1
    };
  }

  function getCampaignSummary(state) {
    var diff = getDifficultyConfig(state);
    var daysSurvived = Math.max(1, (state && typeof state.day === 'number') ? state.day : 1);
    var yearsSurvived = Math.max(0, ((state && state.date && state.date.year) ? state.date.year : 1142) - 1142);
    var chronicle = (state && Array.isArray(state.chronicle)) ? state.chronicle : [];
    var lord = (state && state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
    var lordAch = (lord && lord.achievements) || {};

    var battlesWon = lordAch.battlesWon || 0;
    var enemiesKilled = lordAch.enemiesKilled || 0;
    chronicle.forEach(function (entry) {
      var a = (entry && entry.achievements) || {};
      battlesWon += (a.battlesWon || 0);
      enemiesKilled += (a.enemiesKilled || 0);
    });

    var castlesControlled = 0;
    if (state && state.world && Array.isArray(state.world.castles)) {
      castlesControlled = state.world.castles.filter(function (c) { return c && c.houseId === 'house_player'; }).length;
    }

    var livingHeirs = 0;
    if (state && state.dynasty && Array.isArray(state.dynasty.memberIds) && state.characters) {
      livingHeirs = state.dynasty.memberIds.filter(function (id) {
        var ch = state.characters[id];
        return ch && ch.alive !== false && id !== state.dynasty.currentLordId;
      }).length;
    }

    var crisisLog = (state && state.crisis && Array.isArray(state.crisis.historyLog)) ? state.crisis.historyLog : [];
    var crisesOvercome = crisisLog.filter(function (cl) { return cl && cl.outcome !== 'crisis_victory'; }).length;
    var fame = Math.floor((state && state.resources && state.resources.fame) || 0);
    var generations = chronicle.length + 1;

    var rawScore = Math.round(
      daysSurvived * 1.5
      + battlesWon * 35
      + enemiesKilled * 4
      + castlesControlled * 280
      + livingHeirs * 65
      + crisesOvercome * 450
      + fame * 2.2
    );
    var dynastyScore = Math.round(rawScore * (diff.scoreMult || 1));

    var rankTitle = 'Мандрівний Загін';
    if (dynastyScore >= 4000) rankTitle = 'Безсмертна Династія';
    else if (dynastyScore >= 2200) rankTitle = 'Великий Дім Континенту';
    else if (dynastyScore >= 1100) rankTitle = 'Володарі Земель';
    else if (dynastyScore >= 450) rankTitle = 'Лицарський Рід';

    return {
      difficultyId: diff.id,
      difficultyName: diff.name,
      difficultyTag: diff.tag,
      difficultyIcon: diff.icon || '‡',
      daysSurvived: daysSurvived,
      yearsSurvived: yearsSurvived,
      generations: generations,
      battlesWon: battlesWon,
      enemiesKilled: enemiesKilled,
      castlesControlled: castlesControlled,
      livingHeirs: livingHeirs,
      crisesOvercome: crisesOvercome,
      fame: fame,
      dynastyScore: dynastyScore,
      rankTitle: rankTitle
    };
  }

  function ensureLivingWorldSchema(state) {
    if (!state || !state.world) return;
    if (!state.difficulty || !(DG.Data && DG.Data.DIFFICULTY_MODES && DG.Data.DIFFICULTY_MODES[state.difficulty])) {
      state.difficulty = 'voivode';
    }
    if (typeof state.day !== 'number' || state.day < 1) {
      var yr = (state.date && state.date.year) ? state.date.year : 1142;
      var mo = (state.date && state.date.month) ? state.date.month : 4;
      var dy = (state.date && state.date.day) ? state.date.day : 1;
      state.day = Math.max(1, (yr - 1142) * 360 + (mo - 4) * 30 + dy);
    }
    if (typeof state.nextCampEventDay !== 'number') {
      state.nextCampEventDay = state.day + 7;
    }
    if (!state.campEventLastDay || typeof state.campEventLastDay !== 'object') {
      state.campEventLastDay = {};
    }
    if (!state.campBuffs || typeof state.campBuffs !== 'object') {
      state.campBuffs = {};
    }
    if (typeof state.world.dayProgress !== 'number' || isNaN(state.world.dayProgress)) {
      state.world.dayProgress = 0.25;
    }
    state.world.isNight = getDayPhaseInfo(state).isNight;
    if (!state.crisis) {
      state.crisis = {
        active: null,
        threatRemaining: 0,
        threatMax: 0,
        startYear: 0,
        history: [],
        nextCheckYear: (state.date ? state.date.year : 1142) + 3
      };
    }
    if (!Array.isArray(state.world.battleMarkers)) state.world.battleMarkers = [];
    if (!Array.isArray(state.world.spawnedUniqueHeroes)) state.world.spawnedUniqueHeroes = [];
    if (state.activeSiege === undefined) state.activeSiege = null;
    ensureFactionSettlements(state.world, null, state.houses, Math.random);
    initFactionRelations(state);
    revealOriginFactionSense(state);
    if (state.party) {
      if (state.party.pursuitTargetId === undefined) state.party.pursuitTargetId = null;
      if (state.party.pursuitRepathAccum === undefined) state.party.pursuitRepathAccum = 0;
      if (state.party.encounterCooldown === undefined) state.party.encounterCooldown = 0;
    }
    (state.world.pois || []).forEach(function (p) {
      if (p.type === 'village') {
        if (p.prosperity == null) p.prosperity = 60;
        if (p.goods == null) p.goods = 25;
        if (p.raidedMonths == null) p.raidedMonths = 0;
      }
      if (p.type === 'bandit_camp' || p.type === 'orc_camp') {
        if (p.resources == null) p.resources = 30;
      }
    });
    (state.world.roamingParties || []).forEach(function (rp) {
      var meta = ROAMING_META[rp.kind] || ROAMING_META.noble_patrol;
      if (!rp.category) rp.category = meta.category;
      if (rp.hostile === undefined) rp.hostile = meta.hostile;
      if (!rp.speed) rp.speed = meta.speed;
      if (rp.ignorePlayerTimer == null) rp.ignorePlayerTimer = 0;
    });
  }

  function ensureDarkReactionSchema(state) {
    if (!state) return;
    if (typeof state.darkExposure !== 'number') state.darkExposure = 0;
    if (!state.crusade || typeof state.crusade !== 'object') {
      state.crusade = { active: false, intensity: 1, startedDay: 0, squadsDefeated: 0, targetDefeats: 3 };
    } else {
      if (!state.crusade.targetDefeats) state.crusade.targetDefeats = 3;
      if (typeof state.crusade.squadsDefeated !== 'number') state.crusade.squadsDefeated = 0;
    }
    if (!Array.isArray(state.darkVisitors)) state.darkVisitors = [];
  }

  function isDarkPlayer(state) {
    if (!state) return false;
    var darkOrigins = ['vampire', 'necromancer', 'werewolf', 'witch', 'cursed_knight', 'leshy'];
    if (darkOrigins.indexOf(state.originId) !== -1) return true;
    if (DG.Roster && typeof DG.Roster.hasCursedInParty === 'function') {
      var chk = DG.Roster.hasCursedInParty(state);
      if (chk && chk.hasCursed && !chk.orderProtected) return true;
    }
    return false;
  }

  function spawnDarkVisitor(state, rng) {
    ensureDarkReactionSchema(state);
    if (!state || !isDarkPlayer(state)) return null;
    if (state.darkVisitors.length >= 4) return null;
    var r = rng || Math.random;
    var templates = [
      {
        kindLabel: 'Дикий Вовкулака',
        role: 'Перевертень-вигнанець',
        specialClass: 'werewolf',
        curse: 'werewolf',
        name: DG.Utils.pick(DG.Data.MALE_NAMES || ['Сірий Ікл'], r) + ' (Лютий)',
        level: 3,
        hp: 94,
        meleeSkill: 68,
        meleeDef: 15,
        weapon: 'war_axe',
        armor: 'leather_lamellar',
        perks: ['wolf_thick_hide', 'berserk'],
        cost: 45
      },
      {
        kindLabel: 'Відьма Ковену',
        role: 'Болотна відьма',
        specialClass: 'witch',
        name: 'Морена (Ковен)',
        level: 3,
        hp: 68,
        meleeSkill: 50,
        rangedSkill: 64,
        meleeDef: 14,
        weapon: 'rondel_dagger',
        armor: 'gambeson',
        perks: ['witch_mire_veil'],
        cost: 40
      },
      {
        kindLabel: 'Культист Темряви',
        role: 'Адепт Ночі',
        specialClass: 'necromancer',
        name: DG.Utils.pick(DG.Data.MALE_NAMES || ['Мстислав'], r) + ' (Культист)',
        level: 2,
        hp: 64,
        meleeSkill: 52,
        meleeDef: 12,
        weapon: 'militia_spear',
        armor: 'gambeson',
        perks: ['necro_flesh_craft'],
        cost: 0
      }
    ];
    var tmpl = DG.Utils.pick(templates, r) || templates[0];
    var visitor = Object.assign({ id: DG.Utils.nextId('darkvis'), arrivedDay: state.day || 1 }, tmpl);
    state.darkVisitors.push(visitor);
    var msg = '● На поклик вашої темної слави до бази прибув союзник: ' + visitor.name + ' (' + visitor.kindLabel + ', ' + (visitor.cost > 0 ? visitor.cost + ' зол.' : 'безкоштовно') + ')!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return visitor;
  }

  function declareLightCrusade(state, reason) {
    ensureDarkReactionSchema(state);
    if (!state || !state.world) return false;
    state.crusade.active = true;
    state.crusade.startedDay = state.day || 1;
    state.crusade.intensity = (state.crusade.intensity || 1);
    (state.houses || []).forEach(function (h) {
      if (h && !h.isPlayer && !h.vassalToPlayer && !h.isAlly) {
        h.relation = DG.Utils.clamp((h.relation || 0) - 20, -100, 100);
      }
    });
    var pCastle = (state.world.castles || []).find(function (c) { return c.isPlayer; });
    var tx = pCastle ? pCastle.x : ((state.party && state.party.tileX) || Math.floor(MAP_W / 2));
    var ty = pCastle ? pCastle.y : ((state.party && state.party.tileY) || Math.floor(MAP_H / 2));
    var lightCastles = (state.world.castles || []).filter(function (c) { return !c.isPlayer; });
    var parties = state.world.roamingParties || [];
    for (var i = 0; i < 2; i++) {
      var src = lightCastles[i % Math.max(1, lightCastles.length)] || { x: 20 + i * 25, y: 20 };
      parties.push(createRoamingParty({
        kind: 'inquisitor_squad',
        category: 'human',
        hostile: true,
        isCrusadeSquad: true,
        name: 'Хрестоносці Інквізиції',
        heraldryColor: '#d9b54a',
        tier: 3,
        x: src.x,
        y: src.y,
        targetX: tx,
        targetY: ty,
        state: 'hunt',
        cargoGold: 130,
        cargoFood: 30
      }));
    }
    var msg = '☩ ХРЕСТОВИЙ ПОХІД! Світлі фракції викрили вашу темну природу' + (reason ? (' (' + reason + ')') : '') + ' та вислали орден Інквізиції!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'danger');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) DG.WorldSim.pushWorldNews(state, msg, 'Орден Світла', 'danger', true);
    return true;
  }

  function exposeDarkNature(state, amount, reason) {
    ensureDarkReactionSchema(state);
    if (!state || !isDarkPlayer(state)) return { exposed: false, crusadeStarted: false };
    state.darkExposure = (state.darkExposure || 0) + (amount || 1);
    var started = false;
    if (state.darkExposure >= 3 && !state.crusade.active) {
      started = declareLightCrusade(state, reason || 'викриття нечистої сили');
    } else if (!state.darkVisitors.length && state.darkExposure >= 1) {
      spawnDarkVisitor(state);
    }
    return { exposed: true, darkExposure: state.darkExposure, crusadeStarted: started };
  }

  function tickDarkWorldReactionsDaily(state, rng) {
    ensureDarkReactionSchema(state);
    if (!state || !isDarkPlayer(state) || !state.world) return;
    var r = rng || Math.random;
    var px = state.party ? state.party.tileX : 150;
    var py = state.party ? state.party.tileY : 90;
    var curseInfo = (DG.Roster && typeof DG.Roster.hasCursedInParty === 'function')
      ? DG.Roster.hasCursedInParty(state)
      : null;
    var cloaked = Boolean(
      (curseInfo && (curseInfo.disguised || curseInfo.orderProtected)) ||
      (state.world && state.world.curseDisguised) ||
      (state.party && state.party.disguiseActive)
    );

    if (!cloaked && (state.day || 1) % 3 === 0) {
      var nearLightCastle = (state.world.castles || []).some(function (c) {
        return !c.isPlayer && DG.Utils.dist(c.x, c.y, px, py) <= 6;
      });
      if (nearLightCastle && r() < 0.15) {
        exposeDarkNature(state, 1, 'неприховане перебування біля світлої твердині');
      }
    }

    if (state.crusade && state.crusade.active && (state.day || 1) % 14 === 0) {
      var activeCrusaders = (state.world.roamingParties || []).filter(function (rp) { return rp.kind === 'inquisitor_squad'; }).length;
      if (activeCrusaders < 2 && (state.world.castles || []).length) {
        var srcC = DG.Utils.pick(state.world.castles.filter(function (c) { return !c.isPlayer; }), r) || state.world.castles[0];
        if (srcC) {
          var patrolTx = cloaked ? DG.Utils.clamp(srcC.x + DG.Utils.randInt(-24, 24, r), 12, MAP_W - 13) : px;
          var patrolTy = cloaked ? DG.Utils.clamp(srcC.y + DG.Utils.randInt(-24, 24, r), 12, MAP_H - 13) : py;
          state.world.roamingParties.push(createRoamingParty({
            kind: 'inquisitor_squad',
            hostile: true,
            isCrusadeSquad: true,
            name: 'Каральний загін Хрестового походу',
            heraldryColor: '#d9b54a',
            tier: 3,
            x: srcC.x,
            y: srcC.y,
            targetX: patrolTx,
            targetY: patrolTy,
            state: cloaked ? 'patrol' : 'hunt',
            cargoGold: 110,
            cargoFood: 25
          }));
        }
      }
    }

    var hasBase = Boolean(DG.Stronghold && DG.Stronghold.hasAccessibleBase && DG.Stronghold.hasAccessibleBase(state));
    if (hasBase && (state.darkExposure >= 1 || (state.crusade && state.crusade.active)) && (state.day || 1) % 10 === 0 && state.darkVisitors.length < 4 && r() < 0.75) {
      spawnDarkVisitor(state, r);
    }
  }

  function spawnSatelliteCamp(state, parentCamp, r) {
    var world = state.world;
    var sameType = (world.pois || []).filter(function (p) { return p.type === parentCamp.type; });
    if (sameType.length >= 9) return;
    for (var t = 0; t < 25; t++) {
      var nx = DG.Utils.clamp(parentCamp.x + DG.Utils.randInt(-26, 26, r), 12, MAP_W - 13);
      var ny = DG.Utils.clamp(parentCamp.y + DG.Utils.randInt(-26, 26, r), 12, MAP_H - 13);
      var tile = getTile(world, nx, ny);
      if (tile !== 'PLAINS' && tile !== 'FOREST' && tile !== 'SWAMP') continue;
      var tooClose = world.pois.some(function (p) { return DG.Utils.dist(p.x, p.y, nx, ny) < 12; }) ||
        world.castles.some(function (c) { return DG.Utils.dist(c.x, c.y, nx, ny) < 14; });
      if (tooClose) continue;
      var h = getHouseForTile(state, nx, ny) || state.houses[0];
      var pool = parentCamp.type === 'orc_camp' ? DG.Data.ORC_CAMP_NAMES : DG.Data.BANDIT_CAMP_NAMES;
      var newCamp = {
        id: DG.Utils.nextId(parentCamp.type === 'orc_camp' ? 'poi_orc' : 'poi_band'),
        type: parentCamp.type,
        name: DG.Utils.pick(pool, r),
        houseId: h.id,
        x: nx, y: ny,
        tier: 1,
        resources: 25,
        foodStock: 20,
        lastRumorYear: 0,
        exploredYear: 0
      };
      world.pois.push(newCamp);
      DG.Dynasty.addEventLog(state, 'Посилені вороги заснували новий табір: «' + newCamp.name + '»!', 'danger');
      return;
    }
  }

  function triggerCrisis(state, forcedCrisisId) {
    if (!state || !state.crisis || state.crisis.active) return null;
    if (!Array.isArray(state.crisis.history)) state.crisis.history = [];
    if (!Array.isArray(state.crisis.historyLog)) state.crisis.historyLog = [];
    var keys = Object.keys(DG.Data.CRISES).filter(function (k) {
      var def = DG.Data.CRISES[k];
      if (!def || def.isEndgame) return false;
      return state.crisis.history.length === 0 || state.crisis.history[state.crisis.history.length - 1] !== k;
    });
    var crisisId = forcedCrisisId && DG.Data.CRISES[forcedCrisisId] ? forcedCrisisId : DG.Utils.pick(keys);
    var cDef = DG.Data.CRISES[crisisId];
    if (!cDef) return null;

    var durationDays = cDef.durationDays || 30;
    state.crisis.active = crisisId;
    state.crisis.startYear = state.date.year;
    state.crisis.durationDays = durationDays;
    state.crisis.daysLeft = durationDays;
    state.crisis.worldDefense = 50;
    state.crisis.worldBattlesWon = 0;
    state.crisis.worldBattlesLost = 0;
    state.crisis.playerContribution = 0;
    state.crisis.lastDailyReport = 'Початок кризи — армії Домів і гарнізони збирають знамена.';
    state.crisis.fallenCastles = [];
    state.crisis.coalitionHouses = [];
    state.crisis.daysUntilNextFall = 10;
    state.pendingCrisisAlert = crisisId;

    var cCastles = (state.world && state.world.castles) ? state.world.castles : [];
    var villages = (state.world && state.world.pois) ? state.world.pois.filter(function (p) { return p.type === 'village'; }) : [];
    var ww = (state.world && state.world.width) || MAP_W;
    var hh = (state.world && state.world.height) || MAP_H;

    if (['northern_horde', 'great_plague', 'inquisition_hunt', 'blood_moon'].indexOf(crisisId) !== -1) {
      state.crisis.isMajorEndgame = true;
      state.crisis.threatMax = 4;
      state.crisis.threatRemaining = 4;
      if (crisisId === 'great_plague' && cCastles.length) {
        cCastles.slice(0, 3).forEach(function (plC) {
          plC.plagueDays = 25;
        });
      }
      var eSpawns = [
        { x: Math.floor(MAP_W / 2), y: 12 },
        { x: Math.floor(MAP_W / 2), y: MAP_H - 13 },
        { x: 12, y: Math.floor(MAP_H / 2) },
        { x: MAP_W - 13, y: Math.floor(MAP_H / 2) }
      ];
      eSpawns.forEach(function (sp, idx) {
        var tgtC = cCastles[idx % Math.max(1, cCastles.length)] || { x: Math.floor(MAP_W / 2), y: Math.floor(MAP_H / 2) };
        state.world.roamingParties.push(createRoamingParty({
          kind: 'crisis_army',
          category: cDef.category || (crisisId === 'northern_horde' ? 'orc' : (crisisId === 'blood_moon' ? 'undead' : 'human')),
          isCrisis: true,
          crisisKind: cDef.armyKind,
          name: cDef.name + ' (Авангард)',
          heraldryColor: cDef.color,
          tier: 3,
          x: sp.x,
          y: sp.y,
          destCastleId: tgtC.id || null,
          targetX: tgtC.x,
          targetY: tgtC.y,
          state: 'raid',
          cargoGold: 240,
          cargoFood: 45
        }));
      });
      var mMsg = '⚑ ГЛОБАЛЬНА КРИЗА (' + durationDays + ' дн.): «' + cDef.name + '»! ' + cDef.desc;
      DG.Dynasty.addEventLog(state, mMsg, 'danger');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, mMsg, 'Континент', 'danger', true);
      }
      return cDef;
    }

    if (crisisId === 'eclipse_invasion') {
      var darkOrigins = ['necromancer', 'vampire', 'werewolf', 'witch', 'cursed_knight', 'leshy'];
      var isDarkOrigin = darkOrigins.indexOf(state.originId) !== -1;
      var mode = isDarkOrigin ? 'crusade' : 'darkness';
      state.crisis.isMajorEndgame = true;
      state.crisis.eclipseMode = mode;
      state.crisis.threatMax = 4;
      state.crisis.threatRemaining = 4;

      var pCastle = cCastles.find(function (c) { return c.isPlayer; });
      var goalX = pCastle ? pCastle.x : ((state.party && state.party.tileX) || Math.floor(MAP_W / 2));
      var goalY = pCastle ? pCastle.y : ((state.party && state.party.tileY) || Math.floor(MAP_H / 2));
      var edgeSpawns = [
        { x: Math.floor(MAP_W / 2), y: 12 },
        { x: Math.floor(MAP_W / 2), y: MAP_H - 13 },
        { x: 12, y: Math.floor(MAP_H / 2) },
        { x: MAP_W - 13, y: Math.floor(MAP_H / 2) }
      ];
      edgeSpawns.forEach(function (sp) {
        state.world.roamingParties.push(createRoamingParty({
          kind: 'crisis_army',
          category: isDarkOrigin ? 'human' : 'undead',
          isCrisis: true,
          crisisKind: isDarkOrigin ? 'crisis_crusade' : 'crisis_eclipse',
          name: isDarkOrigin ? 'Хрестовий Похід Вищого Інквізитора' : 'Армія Темряви (Затемнення)',
          heraldryColor: isDarkOrigin ? '#c9a646' : '#6c2b96',
          tier: 3,
          x: sp.x,
          y: sp.y,
          targetX: goalX,
          targetY: goalY,
          state: 'raid',
          cargoGold: 220,
          cargoFood: 45
        }));
      });
      DG.Dynasty.addEventLog(state, '● ВИПРОБУВАННЯ КОРОНИ (' + durationDays + ' дн.): «' + cDef.name + '»! Чотири ворожі армії наступають з усіх країв світу!', 'danger');
      return cDef;
    }

    state.crisis.isMajorEndgame = false;
    state.crisis.threatMax = 5;
    state.crisis.threatRemaining = 5;

    if ((crisisId === 'noble_war' || crisisId === 'world_war' || crisisId === 'barons_schism') && state.realmDiplomacy) {
      state.realmDiplomacy.status = 'WAR';
      state.realmDiplomacy.warCount = (state.realmDiplomacy.warCount || 0) + 1;
    }

    var armyNameMap = {
      greenskin_invasion: 'Велика Орда Орків',
      undead_scourge: 'Чорне Військо Нежиті',
      peasant_revolution: 'Колона Чорних Вил (Повстанці)',
      world_war: 'Ударна Армія Світової Війни',
      barons_schism: 'Полк Бунтівних Баронів',
      fanatic_crusade: 'Каральний Полк Фанатиків',
      noble_war: 'Велика Армія Королівства'
    };
    var spawnCount = 5;
    for (var i = 0; i < spawnCount; i++) {
      var targetC = cCastles.length ? cCastles[(i * 2) % cCastles.length] : null;
      var targetV = villages.length ? villages[(i * 3) % villages.length] : null;
      var dest = (crisisId === 'peasant_revolution' || crisisId === 'world_war' || crisisId === 'barons_schism' || crisisId === 'fanatic_crusade')
        ? (targetC || targetV || { x: Math.round(ww / 2), y: Math.round(hh / 2) })
        : (targetV || targetC || { x: Math.round(ww / 2), y: Math.round(hh / 2) });

      var src;
      if (crisisId === 'greenskin_invasion') {
        src = (state.world.pois || []).find(function (p) { return p.type === 'orc_camp' || p.type === 'orc_stronghold'; }) || { x: Math.round(ww * 0.28 + i * 24), y: Math.round(hh * 0.5) };
      } else if (crisisId === 'undead_scourge') {
        src = (state.world.pois || []).find(function (p) { return p.type === 'graveyard'; }) || { x: Math.round(ww * 0.5), y: Math.round(hh * 0.5) };
      } else if (crisisId === 'peasant_revolution' && villages.length) {
        src = villages[(i * 4 + 1) % villages.length];
      } else if (cCastles.length) {
        src = cCastles[i % cCastles.length];
      } else {
        src = { x: Math.round(ww * 0.5), y: Math.round(hh * 0.5) };
      }

      state.world.roamingParties.push(createRoamingParty({
        kind: 'crisis_army',
        category: cDef.category || 'human',
        isCrisis: true,
        crisisKind: cDef.armyKind,
        name: armyNameMap[crisisId] || cDef.name,
        heraldryColor: cDef.color,
        tier: 3,
        x: src.x,
        y: src.y,
        destCastleId: (dest && dest.houseId !== undefined && !dest.type) ? dest.id : null,
        destPoiId: (dest && dest.type === 'village') ? dest.id : null,
        targetX: dest.x,
        targetY: dest.y,
        state: 'raid',
        cargoGold: 150,
        cargoFood: 40
      }));
    }

    var startMsg = '⚑ КОНТИНЕНТАЛЬНА КРИЗА (' + durationDays + ' дн.): «' + cDef.name + '»! ' + cDef.desc;
    DG.Dynasty.addEventLog(state, startMsg, 'danger');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
      DG.WorldSim.pushWorldNews(state, startMsg, 'Континент', 'danger', true);
    }
    return cDef;
  }

  function applyCrisisFallConsequences(state, crisisId, cDef, rng) {
    var r = rng || Math.random;
    var castles = (state.world && Array.isArray(state.world.castles)) ? state.world.castles : [];
    var aiHouses = (state.houses || []).filter(function (h) { return !h.isPlayer && h.castleId; });
    var fallenIds = Array.isArray(state.crisis.fallenCastles) ? state.crisis.fallenCastles.slice() : [];

    // Якщо жоден замок ще не впав, але криза перемогла за підсумком 30 днів — щонайменше 1 не-гравцевий замок зазнає поразки
    if (fallenIds.length === 0) {
      var candidate = castles.find(function (c) { return !c.isPlayer && !c.isCapital; }) || castles.find(function (c) { return !c.isPlayer; });
      if (candidate) fallenIds.push(candidate.id);
    }

    state.darkEra = {
      active: true,
      crisisId: crisisId,
      name: cDef ? cDef.name : crisisId,
      startedYear: (state.date && state.date.year) || 1142,
      yearsLeft: 5
    };

    if (crisisId === 'peasant_revolution') {
      var communeNames = [];
      fallenIds.slice(0, 3).forEach(function (cid) {
        var cObj = castles.find(function (c) { return c.id === cid && !c.isPlayer; });
        if (cObj) {
          cObj.isFreeCommune = true;
          cObj.prosperity = Math.max(20, Math.round((cObj.prosperity || 60) * 0.72));
          communeNames.push(cObj.name);
        }
      });
      aiHouses.forEach(function (h) {
        if (typeof h.treasury === 'number') h.treasury = Math.max(0, Math.round(h.treasury * 0.7));
      });
      if (communeNames.length && DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, '⚑ РЕВОЛЮЦІЙНІ КОМУНИ: у твердинях ' + communeNames.join(', ') + ' знать повалено — правлять Вільні Комуни!', 'Континент', 'danger', true);
      }
    } else if (crisisId === 'world_war' || crisisId === 'noble_war' || crisisId === 'barons_schism') {
      // Перерозподіл замків між сильнішими Домами — карта континенту реально змінює кордони!
      var victorHouse = aiHouses.length ? DG.Utils.pick(aiHouses, r) : null;
      var changedNames = [];
      if (victorHouse) {
        fallenIds.slice(0, 2).forEach(function (cid) {
          var cObj = castles.find(function (c) { return c.id === cid && !c.isPlayer && !c.isCapital && c.houseId !== victorHouse.id; });
          if (cObj) {
            transferCastleOwnership(state, cObj.id, victorHouse.id);
            cObj.prosperity = Math.max(25, Math.round((cObj.prosperity || 65) * 0.75));
            changedNames.push(cObj.name);
          }
        });
        if (changedNames.length && DG.Renderer && DG.Renderer.invalidateBuffers) {
          DG.Renderer.invalidateBuffers();
        }
      }
      if (state.aiDiplomacy && Array.isArray(state.aiDiplomacy.vendettas) && aiHouses.length >= 2) {
        state.aiDiplomacy.vendettas.push({
          id: DG.Utils.nextId('vnd'),
          houseA: aiHouses[0].id,
          houseB: aiHouses[1].id,
          reason: 'наслідки великої війни за переділ континенту',
          sinceYear: (state.date && state.date.year) || 1142,
          intensity: 3
        });
      }
      if (changedNames.length && victorHouse && DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, '⚑ ПЕРЕДІЛ КОРДОНІВ: після перемоги кризи Дім «' + victorHouse.name + '» утримав за собою твердині ' + changedNames.join(', ') + '!', 'Континент', 'dynasty', true);
      }
    } else if (crisisId === 'fanatic_crusade' || crisisId === 'inquisition_hunt') {
      fallenIds.slice(0, 3).forEach(function (cid) {
        var cObj = castles.find(function (c) { return c.id === cid && !c.isPlayer; });
        if (cObj) {
          cObj.zealotOccupied = true;
          cObj.prosperity = Math.max(22, Math.round((cObj.prosperity || 60) * 0.78));
        }
      });
      if (isDarkPlayer(state)) {
        state.darkExposure = Math.min(10, (state.darkExposure || 0) + 2);
      }
    } else {
      // Навала орків, нежить, чума, кривавий місяць — глибоке спустошення й дефіцит
      fallenIds.slice(0, 3).forEach(function (cid) {
        var cObj = castles.find(function (c) { return c.id === cid && !c.isPlayer; });
        if (cObj) {
          cObj.prosperity = Math.max(18, Math.round((cObj.prosperity || 60) * 0.62));
          if (crisisId === 'great_plague') cObj.plagueDays = 20;
        }
      });
    }

    // Спавн додаткових економічних шоків у тавернах після падіння світу
    if (DG.WorldSim && typeof DG.WorldSim.spawnEconomyShock === 'function') {
      DG.WorldSim.spawnEconomyShock(state, r);
      DG.WorldSim.spawnEconomyShock(state, r);
    }
  }

  function resolveCrisis(state, opts) {
    if (!state || !state.crisis || !state.crisis.active) return null;
    var o = opts || {};
    var outcome = o.outcome || 'player_victory'; // 'player_victory' | 'world_victory' | 'crisis_victory'
    var crisisId = state.crisis.active;
    var cDef = DG.Data.CRISES[crisisId];
    var isMajorCrisis = Boolean((cDef && cDef.isEndgame) || state.crisis.isMajorEndgame);
    var contribution = state.crisis.playerContribution || 0;

    if (!Array.isArray(state.crisis.history)) state.crisis.history = [];
    if (!Array.isArray(state.crisis.historyLog)) state.crisis.historyLog = [];
    state.crisis.history.push(crisisId);
    state.crisis.historyLog.unshift({
      crisisId: crisisId,
      name: cDef ? cDef.name : crisisId,
      outcome: outcome,
      year: (state.date && state.date.year) || 1142,
      daysElapsed: (state.crisis.durationDays || 30) - Math.max(0, state.crisis.daysLeft || 0),
      worldDefense: Math.round(state.crisis.worldDefense || 0),
      playerContribution: contribution
    });
    if (state.crisis.historyLog.length > 16) state.crisis.historyLog.length = 16;
    state.crisis.lastOutcome = state.crisis.historyLog[0];

    // Якщо криза перемогла — застосовуємо тривалі наслідки до того, як очистимо поля
    if (outcome === 'crisis_victory') {
      applyCrisisFallConsequences(state, crisisId, cDef, o.rng);
    }

    var curResolveDay = state.dayCount || state.day || (state.date && state.date.totalDays) || getTotalDays(state.date) || 1;
    state.crisis.lastCrisisId = crisisId;
    state.crisis.completedCount = (state.crisis.completedCount || 0) + 1;
    state.crisis.nextCrisisDay = curResolveDay + 180; // Наступна криза через пів року (6 місяців = 180 днів)
    state.crisis.active = null;
    state.crisis.isMajorEndgame = false;
    state.crisis.threatRemaining = 0;
    state.crisis.daysUntilNextFall = 0;
    state.crisis.daysLeft = 0;
    state.crisis.nextCheckYear = (state.date ? state.date.year : 1142) + 1;

    if (state.world && Array.isArray(state.world.castles)) {
      state.world.castles.forEach(function (c) {
        if (outcome !== 'crisis_victory') {
          c.fallenToCrisis = false;
          c.fallenCrisisId = null;
          c.plagueDays = 0;
        } else {
          // У разі падіння світу руїни поступово оговтуються, але шрами лишаються
          c.fallenToCrisis = false;
          c.fallenCrisisId = null;
        }
      });
    }
    state.crisis.fallenCastles = [];
    if (state.world && Array.isArray(state.world.roamingParties)) {
      state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return !rp.isCrisis; });
    }
    if ((crisisId === 'noble_war' || crisisId === 'world_war' || crisisId === 'barons_schism') && state.realmDiplomacy) {
      state.realmDiplomacy.status = outcome === 'crisis_victory' ? 'WAR' : 'TRUCE';
    }

    // === ВАРІАНТ 1: СВІТ УПАВ ПІД КРИЗОЮ ===
    if (outcome === 'crisis_victory') {
      var fallTxt = (cDef && cDef.crisisWinText)
        ? cDef.crisisWinText
        : ('Криза «' + (cDef ? cDef.name : crisisId) + '» зломила опір Королівств! Настала Темна Доба.');
      var fullFallMsg = '⚑ СВІТ УПАВ ПІД КРИЗОЮ «' + (cDef ? cDef.name : '') + '»! ' + fallTxt;
      if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, fullFallMsg, 'danger');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) DG.WorldSim.pushWorldNews(state, fullFallMsg, 'Континент', 'danger', true);
      return state.crisis.lastOutcome;
    }

    // === ВАРІАНТ 2: СВІТ САМОСТІЙНО ПОБОРОВ КРИЗУ (БЕЗ ВИРІШАЛЬНОЇ УЧАСТІ ГРАВЦЯ) ===
    if (outcome === 'world_victory') {
      var winTxt = (cDef && cDef.worldWinText)
        ? cDef.worldWinText
        : ('Доми континенту власними силами зупинили кризу «' + (cDef ? cDef.name : crisisId) + '»!');
      var sideGold = contribution > 0 ? Math.min(350, Math.round(120 + contribution * 90)) : 75;
      var sideFame = contribution > 0 ? Math.min(80, Math.round(25 + contribution * 25)) : 0;
      state.resources.gold += sideGold;
      state.resources.fame += sideFame;
      var wMsg = '★ СВІТ ВИСТОЯВ! ' + winTxt + (sideFame > 0
        ? (' За ваш посильний внесок Доми передали +' + sideGold + ' зол. та +' + sideFame + ' Слави.')
        : (' Світ сам здолав загрозу — відновлення торгівлі принесло +' + sideGold + ' зол.'));
      if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, wMsg, 'dynasty');
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) DG.WorldSim.pushWorldNews(state, wMsg, 'Континент', 'good', true);
      return state.crisis.lastOutcome;
    }

    // === ВАРІАНТ 3: ПЕРЕМОГА ЗА АКТИВНОЇ УЧАСТІ ГРАВЦЯ (АБО ФІНАЛЬНА БИТВА) ===
    var rewardGold = isMajorCrisis ? 900 : 450;
    var rewardFame = isMajorCrisis ? 180 : 110;
    state.resources.gold += rewardGold;
    state.resources.fame += rewardFame;
    state.houses.forEach(function (h) {
      if (h.isKing) h.relation = DG.Utils.clamp(h.relation + (isMajorCrisis ? 25 : 20), -100, 100);
    });

    var trophyLabel = '';
    if (isMajorCrisis && DG.Roster && typeof DG.Roster.addItemToArmory === 'function') {
      var trophyPool = ['tournament_blade', 'silver_sword', 'greatsword', 'war_bow', 'full_plate'];
      var trophyId = trophyPool.find(function (id) { return DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[id]; }) || 'greatsword';
      if (DG.Stronghold && typeof DG.Stronghold.generateFamedItem === 'function') {
        var famedObj = DG.Stronghold.generateFamedItem(state, trophyId);
        if (famedObj && famedObj.id) trophyId = famedObj.id;
      }
      DG.Roster.addItemToArmory(state, trophyId);
      var tDef = DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[trophyId];
      if (tDef && tDef.name) trophyLabel = ', трофей: «' + tDef.name + '»';
    }

    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    if (playerHouse) {
      if (playerHouse.titleType === 'Вільний загін') playerHouse.titleType = 'Баронство';
      else if (playerHouse.titleType === 'Баронство') playerHouse.titleType = 'Графство';
      else if (playerHouse.titleType === 'Графство') playerHouse.titleType = 'Князівство';
      if (lord) lord.hasCrown = !playerHouse.isLandless;

      if (cDef && (cDef.id === 'noble_war' || cDef.id === 'world_war')) {
        var freeVillage = (state.world.pois || []).find(function (p) { return p.type === 'village' && p.houseId !== playerHouse.id; });
        if (freeVillage) {
          playerHouse.isLandless = false;
          if (playerHouse.kingdomIndex < 0) {
            playerHouse.kingdomIndex = 0;
            playerHouse.kingdomId = 'kingdom_north';
          }
          if (lord) lord.hasCrown = true;
          transferVillageOwnership(state, freeVillage.id, playerHouse.id);
          if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
        }
      }
    }

    if (cDef && cDef.isEndgame) {
      var castlesOwned = (state.world && state.world.castles ? state.world.castles : []).filter(function (c) { return c.isPlayer; }).length;
      var relicCnt = (state.dynasty && Array.isArray(state.dynasty.relics)) ? state.dynasty.relics.length : 0;
      var kills = (state.dynasty && state.dynasty.totalKills) || 0;
      var gens = (state.chronicle || []).length + 1;
      var finalScore = Math.round((state.resources.fame || 0) * 2 + (state.resources.gold || 0) * 0.25 + kills * 12 + gens * 150 + castlesOwned * 300 + relicCnt * 250);
      state.goldenAge = {
        active: true,
        achievedYear: state.date ? state.date.year : 1142,
        mode: (state.crisis && state.crisis.eclipseMode) || cDef.id || 'darkness',
        finalScore: finalScore,
        scoreRecorded: false
      };
      if (DG.Stronghold && DG.Stronghold.awakenRelicEpithet) {
        DG.Stronghold.awakenRelicEpithet(state, null, 'sivergrad_dawn', 'Перемога у кризі: ' + cDef.name);
      }
      if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, '♛ ЗОЛОТИЙ ВІК ДИНАСТІЇ! Кризу «' + cDef.name + '» подолано! Фінальний рахунок: ' + finalScore + ' (+15% до прибутку караванів і майстерень).', 'Континент', 'dynasty', true);
      }
      if (DG.Storage && typeof DG.Storage.recordHallOfFame === 'function') {
        DG.Storage.recordHallOfFame(state, 'Перемога над фінальною кризою: ' + cDef.name, { isVictory: true });
      }
    }
    if (DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('crisis_victor', state);
    }
    DG.Dynasty.addEventLog(state, '‡ КРИЗУ ПОДОЛАНО: «' + (cDef ? cDef.name : '') + '»! Рід вкрив себе вічною славою (+' + rewardGold + ' зол., +' + rewardFame + ' Слави' + trophyLabel + ', підвищення титулу!).', 'dynasty');
    return state.crisis.lastOutcome;
  }

  function checkEndgameCrisisTrigger(state) {
    if (!state || !state.crisis || state.crisis.active) return null;
    var curDay = state.dayCount || state.day || (state.date && state.date.totalDays) || getTotalDays(state.date) || 1;
    var recurringDue = Boolean(typeof state.crisis.nextCrisisDay === 'number' && state.crisis.nextCrisisDay > 0 && curDay >= state.crisis.nextCrisisDay);
    if (state.goldenAge && state.goldenAge.active && !recurringDue) return null;

    var pHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
    var isKing = Boolean(pHouse && pHouse.isKing);
    var defeatedLairs = (state.world && Array.isArray(state.world.pois))
      ? state.world.pois.filter(function (p) { return p.type === 'legendary_lair' && p.defeated; }).length
      : 0;
    if (!recurringDue && (isKing || defeatedLairs >= 3) && (!Array.isArray(state.crisis.history) || state.crisis.history.indexOf('eclipse_invasion') === -1)) {
      return triggerCrisis(state, 'eclipse_invasion');
    }
    var allCrisisPool = ['peasant_revolution', 'world_war', 'northern_horde', 'great_plague', 'inquisition_hunt', 'blood_moon', 'barons_schism', 'fanatic_crusade'];
    if (curDay >= 100 && !state.crisis.day100Triggered) {
      state.crisis.day100Triggered = true;
      var darkHint = isDarkPlayer(state) && (state.darkExposure || 0) >= 2;
      var pool100 = allCrisisPool.filter(function (k) {
        return !Array.isArray(state.crisis.history) || state.crisis.history.indexOf(k) === -1;
      });
      var picked = darkHint ? 'inquisition_hunt' : (DG.Utils.pick(pool100.length ? pool100 : allCrisisPool));
      return triggerCrisis(state, picked || 'world_war');
    }
    // Після першої кризи нові глобальні випробування спалахують кожні пів року (~180 днів) без повторення поспіль!
    if (recurringDue) {
      var lastId = state.crisis.lastCrisisId || '';
      var unseenPool = allCrisisPool.filter(function (k) {
        return k !== lastId && (!Array.isArray(state.crisis.history) || state.crisis.history.indexOf(k) === -1);
      });
      var nonRepeatPool = allCrisisPool.filter(function (k) { return k !== lastId; });
      var nextPool = unseenPool.length ? unseenPool : nonRepeatPool;
      var nextPicked = DG.Utils.pick(nextPool) || 'world_war';
      state.crisis.nextCrisisDay = curDay + 180;
      return triggerCrisis(state, nextPicked);
    }
    return null;
  }

  function cureCastlePlague(state, castleId, mode) {
    if (!state || !state.world || !Array.isArray(state.world.castles)) {
      return { ok: false, message: 'Немає даних замків.' };
    }
    var castle = state.world.castles.find(function (c) { return c.id === castleId; });
    if (!castle) return { ok: false, message: 'Замок не знайдено.' };
    if (!((castle.plagueDays || 0) > 0)) {
      return { ok: false, message: 'У замку «' + castle.name + '» зараз немає спалаху чуми.' };
    }
    var m = mode || 'healers';
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var hasPlagueMask = Boolean(
      (state.armory || []).indexOf('plague_mask_helm') !== -1 ||
      (state.roster || []).some(function (f) { return f && f.helmetId === 'plague_mask_helm'; })
    );
    var hasMaester = Boolean(state.council && state.council.maester);
    var hasElixir = Boolean((state.armory || []).indexOf('witch_elixir') !== -1);
    var discount = (state.originId === 'plague_doctor' || hasPlagueMask || hasMaester || hasElixir) ? 0.5 : 1.0;

    var ownerH = (state.houses || []).find(function (h) { return h.id === castle.houseId; });
    var defGain = 0;
    var msg = '';

    if (m === 'quarantine') {
      var skillOk = Boolean(lord && ((lord.leadership || 0) >= 6 || (lord.intrigue || 0) >= 6 || (lord.martial || 0) >= 6));
      if (!skillOk && ownerH && !ownerH.isPlayer) {
        ownerH.relation = DG.Utils.clamp((ownerH.relation || 0) - 10, -100, 100);
      }
      castle.plagueDays = 0;
      defGain = 11;
      state.resources.fame = (state.resources.fame || 0) + 10;
      msg = '⚑ У «' + castle.name + '» запроваджено суворий карантин і спалено заражені вози — вогнище чуми ліквідовано (+10 Слави' + (skillOk ? '' : ', стосунки -10') + ')!';
    } else {
      var goldCost = Math.round(90 * discount);
      var foodCost = Math.round(20 * discount);
      if ((state.resources.gold || 0) < goldCost) {
        return { ok: false, message: 'Потрібно ' + goldCost + ' золота для лазарету й лікувальних трав.' };
      }
      if (state.originId !== 'vampire' && (state.resources.food || 0) < foodCost) {
        return { ok: false, message: 'Потрібно ' + foodCost + ' провіанту для підтримки хворих у лазареті.' };
      }
      state.resources.gold -= goldCost;
      if (state.originId !== 'vampire') state.resources.food = Math.max(0, (state.resources.food || 0) - foodCost);
      castle.plagueDays = 0;
      castle.prosperity = Math.min(90, (castle.prosperity || 50) + 6);
      if (ownerH && !ownerH.isPlayer) {
        ownerH.relation = DG.Utils.clamp((ownerH.relation || 0) + 14, -100, 100);
      }
      defGain = 15;
      state.resources.fame = (state.resources.fame || 0) + 16;
      msg = '◈ У «' + castle.name + '» розгорнуто польовий лазарет (-' + goldCost + ' зол.) — епідемію подолано (+16 Слави, +14 до стосунків)!';
    }

    var crisisResolved = false;
    if (state.crisis && state.crisis.active === 'great_plague') {
      state.crisis.worldDefense = DG.Utils.clamp((state.crisis.worldDefense || 50) + defGain, 0, 100);
      state.crisis.playerContribution = (state.crisis.playerContribution || 0) + 1.5;
      var stillInfected = state.world.castles.filter(function (c) { return (c.plagueDays || 0) > 0; }).length;
      msg += ' Опір світу проти Чуми: ' + state.crisis.worldDefense + '% (заражених замків лишилось: ' + stillInfected + ').';
      if (state.crisis.worldDefense >= 100 || (stillInfected === 0 && state.crisis.worldDefense >= 80)) {
        resolveCrisis(state, { outcome: 'player_victory' });
        crisisResolved = true;
      }
    }
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'good');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) DG.WorldSim.pushWorldNews(state, msg, castle.name, 'good', false);
    if (DG.Audio) DG.Audio.playSfx('coins');
    return { ok: true, castle: castle, defGain: defGain, crisisResolved: crisisResolved, message: msg };
  }

  function fallNextCastleToCrisis(state, rng) {
    if (!state || !state.crisis || !state.crisis.active || !state.world || !Array.isArray(state.world.castles)) return null;
    var r = rng || Math.random;
    var standingAi = state.world.castles.filter(function (c) { return !c.fallenToCrisis && !c.isPlayer; });
    var standingAny = standingAi.length ? standingAi : state.world.castles.filter(function (c) { return !c.fallenToCrisis; });
    if (!standingAny.length) return null;
    var victim = DG.Utils.pick(standingAny, r) || standingAny[0];
    victim.fallenToCrisis = true;
    victim.fallenCrisisId = state.crisis.active;
    if (!Array.isArray(state.crisis.fallenCastles)) state.crisis.fallenCastles = [];
    if (state.crisis.fallenCastles.indexOf(victim.id) === -1) {
      state.crisis.fallenCastles.push(victim.id);
    }
    var cDef = DG.Data && DG.Data.CRISES ? DG.Data.CRISES[state.crisis.active] : null;
    var msg = '♜ МІСТО ВПАЛО! «' + victim.name + '» занепало під ударом кризи «' + (cDef ? cDef.name : '') + '»!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'danger');
    if (DG.WorldSim && DG.WorldSim.pushWorldNews) DG.WorldSim.pushWorldNews(state, msg, victim.name, 'danger', true);
    return victim;
  }

  function tickEndgameCrisisDaily(state, rng) {
    if (!state || !state.world) return null;
    var r = rng || Math.random;
    (state.world.castles || []).forEach(function (c) {
      if ((c.plagueDays || 0) > 0) c.plagueDays -= 1;
    });
    if (state.darkEra && state.darkEra.active && state.date) {
      var elapsedYears = (state.date.year || 1142) - (state.darkEra.startedYear || 1142);
      if (elapsedYears >= (state.darkEra.yearsLeft || 5)) {
        state.darkEra.active = false;
        if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
          DG.WorldSim.pushWorldNews(state, '✦ Континент поступово оговтався після Темної Доби («' + (state.darkEra.name || '') + '») — торгові тракти оживають.', 'Континент', 'good', false);
        }
      }
    }
    if (!state.crisis || !state.crisis.active) return null;
    var cDef = DG.Data && DG.Data.CRISES ? DG.Data.CRISES[state.crisis.active] : null;
    if (!cDef) return null;

    // Міграція старих збережень із активною кризою без 30-денних полів
    if (typeof state.crisis.durationDays !== 'number') state.crisis.durationDays = cDef.durationDays || 30;
    if (typeof state.crisis.daysLeft !== 'number') state.crisis.daysLeft = state.crisis.durationDays;
    if (typeof state.crisis.worldDefense !== 'number') state.crisis.worldDefense = 50;
    if (typeof state.crisis.worldBattlesWon !== 'number') state.crisis.worldBattlesWon = 0;
    if (typeof state.crisis.worldBattlesLost !== 'number') state.crisis.worldBattlesLost = 0;
    if (typeof state.crisis.playerContribution !== 'number') state.crisis.playerContribution = 0;

    if (state.crisis.active === 'great_plague' && (state.day || 1) % 8 === 0) {
      var healthyC = (state.world.castles || []).filter(function (c) { return !(c.plagueDays > 0); });
      if (healthyC.length) {
        var nextPl = DG.Utils.pick(healthyC, r);
        if (nextPl) {
          nextPl.plagueDays = 25;
          if (DG.Dynasty && DG.Dynasty.addEventLog) {
            DG.Dynasty.addEventLog(state, '◆ Велика Чума спалахнула у «' + nextPl.name + '» — ціни на ліки та їжу злетіли!', 'danger');
          }
        }
      }
    }

    // 1. Розрахунок автономної сили спротиву світу (незалежно від гравця!)
    var castles = state.world.castles || [];
    var standingCastles = castles.filter(function (c) { return !c.fallenToCrisis; });
    var fallenCount = castles.length - standingCastles.length;
    var dip = state.aiDiplomacy || {};
    var alliancesCnt = Array.isArray(dip.alliances) ? dip.alliances.length : 0;
    var coalitionsCnt = Array.isArray(dip.coalitions) ? dip.coalitions.length : 0;
    var vendettasCnt = Array.isArray(dip.vendettas) ? dip.vendettas.length : 0;
    var playerCoalCnt = Array.isArray(state.crisis.coalitionHouses) ? state.crisis.coalitionHouses.length : 0;
    var activeHeroes = (state.wanderingHeroes || []).filter(function (h) { return h && h.status === 'wandering'; });
    var plagueCount = castles.filter(function (c) { return (c.plagueDays || 0) > 0; }).length;

    // Базовий шанс перемоги світу у щоденній сутичці (0.28..0.74): залежить від єдності Домів, замків, героїв та внутрішньої ворожнечі
    var diffCrisisMult = getDifficultyConfig(state).crisisPressureMult || 1.0;
    var worldWinChance = 0.48
      + Math.min(0.14, (alliancesCnt + coalitionsCnt) * 0.025)
      + Math.min(0.14, playerCoalCnt * 0.035)
      + Math.min(0.08, activeHeroes.length * 0.012)
      - Math.min(0.15, fallenCount * 0.05)
      - Math.min(0.10, vendettasCnt * 0.025)
      - Math.min(0.10, plagueCount * 0.03)
      + (1.0 - diffCrisisMult) * 0.16;
    worldWinChance = DG.Utils.clamp(worldWinChance, 0.22, 0.78);

    var npcHouses = (state.houses || []).filter(function (h) { return !h.isPlayer && h.castleId; });
    var actorHouse = npcHouses.length ? DG.Utils.pick(npcHouses, r) : null;
    var actorHero = (activeHeroes.length && r() < 0.35) ? DG.Utils.pick(activeHeroes, r) : null;
    var roll = r();

    if (roll < worldWinChance) {
      var gain = 4 + Math.floor(r() * 5); // +4..+8
      state.crisis.worldDefense = DG.Utils.clamp(state.crisis.worldDefense + gain, 0, 100);
      state.crisis.worldBattlesWon += 1;

      // Світ сам може знищити одну з кризових армій на карті!
      var crisisArmies = (state.world.roamingParties || []).filter(function (rp) { return rp.isCrisis; });
      if (crisisArmies.length > 0 && r() < 0.16) {
        var slainArmy = crisisArmies[0];
        state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== slainArmy.id; });
        state.crisis.threatRemaining = Math.max(0, (state.crisis.threatRemaining || 1) - 1);
      }

      var heroNote = actorHero ? (' разом із мандрівним героєм ' + actorHero.name) : '';
      var houseNote = actorHouse ? ('Дім «' + actorHouse.name + '»') : 'Гарнізони Королівств';
      state.crisis.lastDailyReport = houseNote + heroNote + ' відбили натиск кризи (+' + gain + '% до спротиву світу).';
      if (state.crisis.daysLeft % 4 === 0 && DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, '★ ' + state.crisis.lastDailyReport, (actorHouse && actorHouse.castleName) || 'Континент', 'good', false);
      }
    } else {
      var loss = Math.max(2, Math.round((4 + Math.floor(r() * 6)) * diffCrisisMult)); // -4..-9 * diff
      state.crisis.worldDefense = DG.Utils.clamp(state.crisis.worldDefense - loss, 0, 100);
      state.crisis.worldBattlesLost += 1;
      var defHouse = actorHouse ? ('Дім «' + actorHouse.name + '»') : 'Прикордонні застави';
      state.crisis.lastDailyReport = 'Криза «' + cDef.name + '» прорвала оборону: ' + defHouse + ' відступає (-' + loss + '% спротиву світу).';
      if (state.crisis.daysLeft % 4 === 0 && DG.WorldSim && DG.WorldSim.pushWorldNews) {
        DG.WorldSim.pushWorldNews(state, '⚑ ' + state.crisis.lastDailyReport, (actorHouse && actorHouse.castleName) || 'Континент', 'danger', false);
      }
    }

    // 2. Штурм твердині кожні 10 днів — замок падає лише якщо світ справді програє ініціативу!
    if (typeof state.crisis.daysUntilNextFall === 'number') {
      state.crisis.daysUntilNextFall -= 1;
      if (state.crisis.daysUntilNextFall <= 0) {
        if (state.crisis.worldDefense < 56) {
          fallNextCastleToCrisis(state, r);
        } else if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
          state.crisis.worldDefense = DG.Utils.clamp(state.crisis.worldDefense + 4, 0, 100);
          DG.WorldSim.pushWorldNews(state, '◈ Об\'єднані гарнізони відбили великий штурм кризи «' + cDef.name + '» — жоден замок не впав!', 'Континент', 'good', false);
        }
        state.crisis.daysUntilNextFall = 10;
      }
    }

    // 3. Зворотний відлік 30-денного терміну кризи й автономна розв'язка
    state.crisis.daysLeft = Math.max(0, state.crisis.daysLeft - 1);

    if (state.crisis.worldDefense >= 100) {
      return resolveCrisis(state, { outcome: state.crisis.playerContribution >= 2 ? 'player_victory' : 'world_victory', rng: r });
    }
    if (state.crisis.worldDefense <= 0) {
      return resolveCrisis(state, { outcome: 'crisis_victory', rng: r });
    }
    if (state.crisis.daysLeft <= 0) {
      if (state.crisis.worldDefense >= 50) {
        return resolveCrisis(state, { outcome: state.crisis.playerContribution >= 2 ? 'player_victory' : 'world_victory', rng: r });
      }
      return resolveCrisis(state, { outcome: 'crisis_victory', rng: r });
    }
    return null;
  }

  function uniteLordAgainstCrisis(state, houseId, method) {
    if (!state || !state.crisis || !state.crisis.active) {
      return { ok: false, message: 'Зараз немає активної глобальної кризи.' };
    }
    var house = (state.houses || []).find(function (h) { return h.id === houseId && !h.isPlayer; });
    if (!house) return { ok: false, message: 'Дім не знайдено.' };
    if (!Array.isArray(state.crisis.coalitionHouses)) state.crisis.coalitionHouses = [];
    if (state.crisis.coalitionHouses.indexOf(houseId) !== -1) {
      return { ok: true, coalition: state.crisis.coalitionHouses, message: 'Дім «' + house.name + '» уже у вашій коаліції порятунку!' };
    }

    var m = method || 'diplomacy';
    var hasPact = Boolean(DG.Dynasty && DG.Dynasty.hasMarriagePact && DG.Dynasty.hasMarriagePact(state, house.id));
    if (m === 'force') {
      if ((state.resources.fame || 0) < 50 && !(state.playerFaction && state.playerFaction.active)) {
        return { ok: false, message: 'Для силового примусу лорда потрібна Слава ≥ 50 або власна Фракція.' };
      }
      house.relation = DG.Utils.clamp((house.relation || 0) - 15, -100, 100);
      house.isAlly = true;
      house.isFeud = false;
    } else {
      var freeJoin = Boolean(house.vassalToPlayer || house.isAlly || hasPact);
      if (!freeJoin && (house.relation || 0) < 20) {
        return { ok: false, message: 'Для мирного союзу потрібні стосунки +20 або примусьте силою!' };
      }
      var cost = freeJoin ? 0 : 100;
      if ((state.resources.gold || 0) < cost) {
        return { ok: false, message: 'Потрібно ' + cost + ' золота на об\'єднання знамен.' };
      }
      state.resources.gold -= cost;
      house.isAlly = true;
      house.isFeud = false;
      house.relation = DG.Utils.clamp((house.relation || 0) + 15, -100, 100);
    }

    state.crisis.coalitionHouses.push(house.id);
    state.crisis.worldDefense = DG.Utils.clamp((state.crisis.worldDefense || 50) + 8, 0, 100);
    state.crisis.playerContribution = (state.crisis.playerContribution || 0) + 0.5;
    if (state.world && Array.isArray(state.world.roamingParties)) {
      var hCastle = (state.world.castles || []).find(function (c) { return c.houseId === house.id; }) || state.world.castles[0];
      if (hCastle) {
        var rp = createRoamingParty({
          kind: 'vassal_patrol',
          houseId: house.id,
          name: 'Коаліція «' + house.name + '»',
          x: hCastle.x,
          y: hCastle.y,
          heraldryColor: (house.heraldry && house.heraldry.primary) || '#4f7cac',
          hostile: false,
          tier: 3
        });
        rp.alliedToPlayer = true;
        state.world.roamingParties.push(rp);
      }
    }
    var msg = '◈ Дім «' + house.name + '» приєднався до Коаліції порятунку краю (+8% до спротиву світу, союзників: ' + state.crisis.coalitionHouses.length + ')!';
    if (DG.Dynasty && DG.Dynasty.addEventLog) DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { ok: true, coalition: state.crisis.coalitionHouses, message: msg };
  }

  function getCrisisFinalBattleEncounter(state) {
    if (!state || !state.crisis || !state.crisis.active) return null;
    var cDef = DG.Data && DG.Data.CRISES ? DG.Data.CRISES[state.crisis.active] : null;
    if (!cDef) return null;
    return {
      kind: 'crisis_final_battle',
      crisisId: state.crisis.active,
      isCrisis: true,
      isEndgameCrisis: true,
      isCrisisFinal: true,
      isBoss: true,
      tier: 4,
      coalitionCount: Array.isArray(state.crisis.coalitionHouses) ? state.crisis.coalitionHouses.length : 0,
      title: '‡ ФІНАЛЬНА БИТВА: ' + cDef.name,
      bossName: cDef.bossName || 'Повелитель Катастрофи',
      heraldryColor: cDef.color || '#8e24aa',
      rewardGold: 600,
      rewardFood: 80
    };
  }

  function tickLivingWorldDaily(state, rng) {
    var r = rng || Math.random;
    var world = state.world;
    if (!world || !Array.isArray(world.pois) || !Array.isArray(world.roamingParties)) return;
    ensureLivingWorldSchema(state);

    var parties = world.roamingParties;
    var villages = world.pois.filter(function (p) { return p.type === 'village'; });
    var seasonInfo = getSeasonModifiers(state);
    var caravanChance = Math.min(0.75, 0.25 * (seasonInfo.caravanMult || 1));

    // 1. Поселення накопичують товари й запускають Торгові каравани, Селян та Ополчення
    var hasWorldSimDaily = Boolean(DG.WorldSim && DG.WorldSim.tickEconomyDaily);
    villages.forEach(function (v) {
      if ((v.raidedMonths || 0) > 0) return; // Розграбоване село не торгує!
      if (!hasWorldSimDaily) {
        v.goods = Math.min(100, (v.goods || 20) + 2 + Math.floor((v.prosperity || 60) / 28));
        v.foodStock = Math.min(140, (v.foodStock || 50) + 1);
      }

      if (v.goods >= 50 && parties.length < MAX_ROAMING_PARTIES && r() < caravanChance) {
        var dest = pickRandomHouseOrVillageDest(world, v.id, r);
        var hasOwnCaravan = parties.some(function (rp) { return rp.kind === 'trade_caravan' && rp.homePoiId === v.id && (seasonInfo.id !== 'autumn'); });
        if (dest && !hasOwnCaravan) {
          v.goods -= 35;
          var h = state.houses.find(function (hh) { return hh.id === v.houseId; }) || state.houses[0];
          parties.push(createRoamingParty({
            kind: 'trade_caravan',
            name: 'Торговий караван «' + v.name + '»',
            houseId: h.id,
            heraldryColor: h.heraldry.primary,
            tier: v.prosperity >= 80 ? 2 : 1,
            x: v.x, y: v.y,
            homePoiId: v.id,
            destPoiId: dest.destPoiId, destCastleId: dest.destCastleId,
            targetX: dest.x, targetY: dest.y,
            state: 'travel',
            cargoGold: 35 + Math.floor((v.prosperity || 60) * 0.4),
            cargoFood: 24
          }));
        }
      }

      if (parties.length < MAX_ROAMING_PARTIES && r() < 0.06) {
        var hasPeasants = parties.some(function (rp) { return rp.kind === 'peasants' && rp.homePoiId === v.id; });
        if (!hasPeasants) {
          var ws = v.workSpot || { x: v.x + 3, y: v.y + 3 };
          parties.push(createRoamingParty({
            kind: 'peasants',
            name: 'Селяни з «' + v.name + '»',
            houseId: v.houseId,
            heraldryColor: '#756647',
            tier: 1,
            x: v.x, y: v.y,
            homePoiId: v.id,
            targetX: ws.x, targetY: ws.y,
            state: 'work'
          }));
        }
      }

      if (parties.length < MAX_ROAMING_PARTIES && r() < 0.05) {
        var hasMilitia = parties.some(function (rp) { return rp.kind === 'militia' && rp.homePoiId === v.id; });
        if (!hasMilitia) {
          var mh = state.houses.find(function (hh) { return hh.id === v.houseId; }) || state.houses[0];
          parties.push(createRoamingParty({
            kind: 'militia',
            name: 'Ополчення «' + v.name + '»',
            houseId: mh.id,
            heraldryColor: mh.heraldry.primary,
            tier: 1,
            x: v.x, y: v.y,
            homePoiId: v.id,
            targetX: v.x + DG.Utils.randInt(-9, 9, r),
            targetY: v.y + DG.Utils.randInt(-9, 9, r),
            state: 'patrol'
          }));
        }
      }
    });

    // 2. Замки знатних домів — ПОСТІЙНІ гарнізонні патрулі, обози та охорона земель (незалежно від ліміту ворожих банд!)
    var standingCastles = (world.castles || []).filter(function (c) { return !c.fallenToCrisis; });
    var patrolCnt = parties.filter(function (rp) { return rp.kind === 'noble_patrol'; }).length;
    var militiaCnt = parties.filter(function (rp) { return rp.kind === 'militia'; }).length;
    var supplyCnt = parties.filter(function (rp) { return rp.kind === 'supply_caravan'; }).length;
    var minPatrolTarget = Math.max(4, Math.min(8, Math.ceil(standingCastles.length * 0.6)));

    if (standingCastles.length && patrolCnt < minPatrolTarget && (patrolCnt < 3 || r() < 0.45)) {
      // Вибираємо замок без власного активного патруля (або випадковий вцілілий замок)
      var unpatrolled = standingCastles.filter(function (c) {
        return !parties.some(function (rp) { return rp.kind === 'noble_patrol' && rp.homeCastleId === c.id; });
      });
      var pCastle = unpatrolled.length ? DG.Utils.pick(unpatrolled, r) : DG.Utils.pick(standingCastles, r);
      var pHouse = pCastle && state.houses.find(function (hh) { return hh.id === pCastle.houseId; });
      if (pCastle && pHouse) {
        // Якщо поруч із замком є вороги (мародери, нежить, орки), патруль одразу виходить на перехоплення!
        var nearbyHostile = parties.find(function (e) {
          return e && e.hostile && DG.Utils.dist(pCastle.x, pCastle.y, e.x, e.y) <= 28;
        });
        var ptRawX = nearbyHostile ? nearbyHostile.x : DG.Utils.clamp(pCastle.x + DG.Utils.randInt(-20, 20, r), 8, world.width - 9);
        var ptRawY = nearbyHostile ? nearbyHostile.y : DG.Utils.clamp(pCastle.y + DG.Utils.randInt(-20, 20, r), 8, world.height - 9);
        var ptSafe = findNearestPassableTile(world, ptRawX, ptRawY, 18) || { x: pCastle.x, y: pCastle.y };
        parties.push(createRoamingParty({
          kind: 'noble_patrol',
          name: 'Дружина Дому «' + pHouse.name + '»',
          houseId: pHouse.id,
          heraldryColor: (pHouse.heraldry && pHouse.heraldry.primary) || '#4f7cac',
          tier: pHouse.isKing ? 3 : 2,
          x: pCastle.x, y: pCastle.y,
          homeCastleId: pCastle.id,
          targetX: ptSafe.x, targetY: ptSafe.y,
          state: 'patrol'
        }));
        patrolCnt += 1;
      }
    }

    if (villages.length && militiaCnt < 4 && r() < 0.25) {
      var mVil = DG.Utils.pick(villages.filter(function (v) { return !(v.raidedMonths > 0); }), r);
      if (mVil && !parties.some(function (rp) { return rp.kind === 'militia' && rp.homePoiId === mVil.id; })) {
        var mvh = state.houses.find(function (hh) { return hh.id === mVil.houseId; }) || state.houses[0];
        var msafe = findNearestPassableTile(world, DG.Utils.clamp(mVil.x + DG.Utils.randInt(-9, 9, r), 8, world.width - 9), DG.Utils.clamp(mVil.y + DG.Utils.randInt(-9, 9, r), 8, world.height - 9), 14) || { x: mVil.x, y: mVil.y };
        parties.push(createRoamingParty({
          kind: 'militia',
          name: 'Ополчення «' + mVil.name + '»',
          houseId: mvh.id,
          heraldryColor: (mvh.heraldry && mvh.heraldry.primary) || '#6f7f5a',
          tier: 1,
          x: mVil.x, y: mVil.y,
          homePoiId: mVil.id,
          targetX: msafe.x, targetY: msafe.y,
          state: 'patrol'
        }));
      }
    }

    if (standingCastles.length && supplyCnt < 3 && villages.length && r() < 0.18) {
      var sCastle = DG.Utils.pick(standingCastles, r);
      var sHouse = sCastle && state.houses.find(function (hh) { return hh.id === sCastle.houseId; });
      if (sCastle && sHouse) {
        var crsList = world.pois.filter(function (p) { return p.type === 'crossroads' || p.type === 'camp'; });
        var sTarget = crsList.length ? DG.Utils.pick(crsList, r) : DG.Utils.pick(villages, r);
        parties.push(createRoamingParty({
          kind: 'supply_caravan',
          name: 'Обоз постачання Дому «' + sHouse.name + '»',
          houseId: sHouse.id,
          heraldryColor: (sHouse.heraldry && sHouse.heraldry.primary) || '#8a6d3b',
          tier: 2,
          x: sCastle.x, y: sCastle.y,
          homeCastleId: sCastle.id,
          destPoiId: sTarget.id,
          targetX: sTarget.x, targetY: sTarget.y,
          state: 'travel',
          cargoGold: 30,
          cargoFood: 42
        }));
      }
    }

    if (parties.length < MAX_ROAMING_PARTIES && parties.filter(function (rp) { return rp.kind === 'mercenaries'; }).length < 3 && r() < 0.08) {
      var mc = DG.Utils.pick(world.castles, r);
      parties.push(createRoamingParty({
        kind: 'mercenaries',
        name: 'Вільна рота найманців',
        heraldryColor: '#4c5e75',
        tier: r() < 0.4 ? 2 : 1,
        x: mc.x, y: mc.y,
        targetX: mc.x + DG.Utils.randInt(-24, 24, r),
        targetY: mc.y + DG.Utils.randInt(-24, 24, r),
        state: 'patrol',
        cargoGold: 50
      }));
    }

    // Регіональні особливості геополітики: Південь (активніша Інквізиція) та Західне Прикордоння (частіші сутички)
    if (parties.length < MAX_ROAMING_PARTIES && DG.WorldSim && DG.WorldSim.getLocationRegion) {
      var southCastles = (world.castles || []).filter(function (c) { return DG.WorldSim.getLocationRegion(world, c.x, c.y) === 'south'; });
      if (southCastles.length && parties.filter(function (rp) { return rp.kind === 'inquisitor_squad'; }).length < 2 && r() < 0.04) {
        var scC = DG.Utils.pick(southCastles, r);
        parties.push(createRoamingParty({
          kind: 'inquisitor_squad',
          category: 'inquisitor',
          name: 'Південний патруль Інквізиції',
          heraldryColor: '#9e283b',
          tier: 2,
          x: scC.x, y: scC.y,
          targetX: scC.x + DG.Utils.randInt(-28, 28, r),
          targetY: scC.y + DG.Utils.randInt(-28, 28, r),
          state: 'patrol'
        }));
      }
      var westCastles = (world.castles || []).filter(function (c) { return DG.WorldSim.getLocationRegion(world, c.x, c.y) === 'west'; });
      if (westCastles.length && parties.filter(function (rp) { return rp.kind === 'bandit_patrol'; }).length < 4 && r() < 0.05) {
        var wcC = DG.Utils.pick(westCastles, r);
        var wH = state.houses.find(function (hh) { return hh.id === wcC.houseId; }) || state.houses[0];
        parties.push(createRoamingParty({
          kind: 'bandit_patrol',
          category: 'human',
          hostile: true,
          name: 'Прикордонні мародери Маршів',
          houseId: wH ? wH.id : null,
          heraldryColor: '#6c2424',
          tier: 2,
          x: wcC.x + DG.Utils.randInt(-12, 12, r),
          y: wcC.y + DG.Utils.randInt(-12, 12, r),
          targetX: wcC.x + DG.Utils.randInt(-25, 25, r),
          targetY: wcC.y + DG.Utils.randInt(-25, 25, r),
          state: 'patrol'
        }));
      }
    }

    // 3. Екологія ворожих таборів (розвідники -> рейдери -> посилення табору)
    world.pois.forEach(function (poi) {
      if (poi.type !== 'bandit_camp' && poi.type !== 'orc_camp') return;
      poi.resources = Math.min(120, (poi.resources || 25) + 1);
      if (parties.length >= MAX_ROAMING_PARTIES) return;

      var isOrc = poi.type === 'orc_camp';
      var scoutKind = isOrc ? 'orc_scout' : 'bandit_scout';
      var raiderKind = isOrc ? 'orc_raider' : 'bandit_raider';
      var hasActiveFromCamp = parties.some(function (rp) { return rp.homePoiId === poi.id; });

      if (!hasActiveFromCamp && villages.length && r() < 0.25) {
        var tgtV = DG.Utils.pick(villages, r);
        if (poi.resources >= 48) {
          poi.resources -= 28;
          parties.push(createRoamingParty({
            kind: raiderKind,
            category: isOrc ? 'orc' : 'human',
            name: isOrc ? 'Налітники орків' : 'Рейдери-мародери',
            heraldryColor: isOrc ? '#3f7836' : '#7a2525',
            tier: Math.max(1, poi.tier || 1),
            x: poi.x, y: poi.y,
            homePoiId: poi.id,
            destPoiId: tgtV.id,
            targetX: tgtV.x, targetY: tgtV.y,
            state: 'raid'
          }));
        } else {
          parties.push(createRoamingParty({
            kind: scoutKind,
            category: isOrc ? 'orc' : 'human',
            name: isOrc ? 'Орки-розвідники' : 'Розвідники розбійників',
            heraldryColor: isOrc ? '#3f7836' : '#7a2525',
            tier: 1,
            x: poi.x, y: poi.y,
            homePoiId: poi.id,
            targetX: tgtV.x, targetY: tgtV.y,
            state: 'scout'
          }));
        }
      }
    });

    // 4. Звірі та Нежить (без економіки, полюють у біомах)
    if (parties.length < MAX_ROAMING_PARTIES && r() < 0.1) {
      var beasts = world.pois.filter(function (p) { return p.type === 'lair'; });
      if (beasts.length && parties.filter(function (rp) { return rp.kind === 'beast_pack'; }).length < 3) {
        var lr = DG.Utils.pick(beasts, r);
        parties.push(createRoamingParty({
          kind: 'beast_pack',
          category: 'beast',
          name: 'Зграя лісових чудовиськ',
          heraldryColor: '#5c3c24',
          tier: lr.tier || 1,
          x: lr.x, y: lr.y,
          homePoiId: lr.id,
          targetX: lr.x + DG.Utils.randInt(-16, 16, r),
          targetY: lr.y + DG.Utils.randInt(-16, 16, r),
          state: 'patrol'
        }));
      }
      var graves = world.pois.filter(function (p) { return p.type === 'graveyard'; });
      if (graves.length && parties.filter(function (rp) { return rp.kind === 'undead_horde'; }).length < 3) {
        var gr = DG.Utils.pick(graves, r);
        parties.push(createRoamingParty({
          kind: 'undead_horde',
          category: 'undead',
          name: 'Полчище нежиті',
          heraldryColor: '#664599',
          tier: gr.tier || 1,
          x: gr.x, y: gr.y,
          homePoiId: gr.id,
          targetX: gr.x + DG.Utils.randInt(-16, 16, r),
          targetY: gr.y + DG.Utils.randInt(-16, 16, r),
          state: 'patrol'
        }));
      }
      var wolfShrines = world.pois.filter(function (p) { return p.type === 'wolf_shrine'; });
      if (wolfShrines.length && parties.filter(function (rp) { return rp.kind === 'werewolf_pack'; }).length < 2) {
        var ws = DG.Utils.pick(wolfShrines, r);
        parties.push(createRoamingParty({
          kind: 'werewolf_pack',
          category: 'beast',
          name: 'Зграя вовкулаків',
          heraldryColor: '#8c4b2b',
          tier: ws.tier || 2,
          x: ws.x, y: ws.y,
          homePoiId: ws.id,
          targetX: ws.x + DG.Utils.randInt(-18, 18, r),
          targetY: ws.y + DG.Utils.randInt(-18, 18, r),
          state: 'patrol'
        }));
      }
      var crypts = world.pois.filter(function (p) { return p.type === 'crimson_crypt'; });
      if (crypts.length && parties.filter(function (rp) { return rp.kind === 'vampire_coven'; }).length < 2) {
        var cr = DG.Utils.pick(crypts, r);
        parties.push(createRoamingParty({
          kind: 'vampire_coven',
          category: 'undead',
          name: 'Ковен вампірів',
          heraldryColor: '#8f1d2c',
          tier: cr.tier || 2,
          x: cr.x, y: cr.y,
          homePoiId: cr.id,
          targetX: cr.x + DG.Utils.randInt(-18, 18, r),
          targetY: cr.y + DG.Utils.randInt(-18, 18, r),
          state: 'patrol'
        }));
      }
      var mires = world.pois.filter(function (p) { return p.type === 'black_mire'; });
      if (mires.length && parties.filter(function (rp) { return rp.kind === 'witch_coven'; }).length < 2) {
        var bm = DG.Utils.pick(mires, r);
        parties.push(createRoamingParty({
          kind: 'witch_coven',
          category: 'undead',
          name: 'Шабаш болотних відьом',
          heraldryColor: '#2c6b53',
          tier: bm.tier || 2,
          x: bm.x, y: bm.y,
          homePoiId: bm.id,
          targetX: bm.x + DG.Utils.randInt(-16, 16, r),
          targetY: bm.y + DG.Utils.randInt(-16, 16, r),
          state: 'patrol'
        }));
      }
    }

    // 5. Кризи: додаткові армії вторгнення
    if (state.crisis && state.crisis.active && !(state.goldenAge && state.goldenAge.active) && parties.length < MAX_ROAMING_PARTIES && villages.length) {
      var crisisArmies = parties.filter(function (rp) { return rp.isCrisis; }).length;
      if (crisisArmies < 4 && r() < 0.14) {
        var cDef = DG.Data.CRISES[state.crisis.active];
        var vTgt = DG.Utils.pick(villages, r);
        var cOrigin = world.castles[0];
        if (cDef && vTgt) {
          var isEcCrusade = (cDef.id === 'eclipse_invasion' && state.crisis.eclipseMode === 'crusade');
          var isEcDark = (cDef.id === 'eclipse_invasion' && !isEcCrusade);
          parties.push(createRoamingParty({
            kind: 'crisis_army',
            category: cDef.id === 'greenskin_invasion' ? 'orc' : ((cDef.id === 'undead_scourge' || isEcDark) ? 'undead' : 'human'),
            isCrisis: true,
            crisisKind: isEcCrusade ? 'crisis_crusade' : (isEcDark ? 'crisis_eclipse' : cDef.armyKind),
            name: cDef.id === 'greenskin_invasion' ? 'Велика Орда Орків' : (cDef.id === 'undead_scourge' ? 'Армія Мерців' : (isEcCrusade ? 'Хрестовий Похід Вищого Інквізитора' : (isEcDark ? 'Армія Темряви (Затемнення)' : 'Вторгнення Домів'))),
            heraldryColor: isEcCrusade ? '#c9a646' : (isEcDark ? '#6c2b96' : cDef.color),
            tier: 3,
            x: cOrigin.x, y: cOrigin.y,
            destPoiId: vTgt.id,
            targetX: vTgt.x, targetY: vTgt.y,
            state: 'raid',
            cargoGold: 110,
            cargoFood: 30
          }));
        }
      }
    }
  }

  function tickLivingWorldMonthly(state, rng) {
    var r = rng || Math.random;
    ensureLivingWorldSchema(state);
    (state.world.pois || []).forEach(function (poi) {
      if (poi.type === 'village' && (poi.raidedMonths || 0) > 0 && !(poi.raidedDaysLeft > 0)) {
        poi.raidedMonths -= 1;
        if (poi.raidedMonths === 0) {
          poi.underThreat = false;
          poi.prosperity = Math.min(70, (poi.prosperity || 35) + 12);
          DG.Dynasty.addEventLog(state, 'Село «' + poi.name + '» відбудувалося після набігу та відновило каравани!', 'good');
        }
      }
    });

    if (!checkEndgameCrisisTrigger(state) && state.crisis && !state.crisis.active) {
      var yearReady = state.date.year >= (state.crisis.nextCheckYear || 1157);
      if ((yearReady && r() < 0.28) || (state.resources.fame >= 260 && r() < 0.30)) {
        triggerCrisis(state);
      }
    }

    if (DG.WorldSim && DG.WorldSim.tickAiPoliticsMonthly) {
      DG.WorldSim.tickAiPoliticsMonthly(state, r);
    }
  }

  function estimateRoamingStrength(rp) {
    if (!rp) return 24;
    var k = rp.kind || '';
    var bonus = 0;
    if (k === 'crisis_army' || k === 'house_war_army' || k === 'relief_army') bonus = 16;
    else if (k === 'inquisitor_squad' || k === 'vampire_coven' || k === 'mercenaries' || k === 'bounty_hunter') bonus = 8;
    else if (k === 'noble_patrol' || k === 'vassal_patrol') bonus = 6;
    else if (k === 'peasants' || k === 'trade_caravan' || k === 'supply_caravan' || k === 'rebuild_caravan') bonus = -16;
    var base = Math.max(14, ((rp.tier || 1) * 32) + bonus);
    if ((rp.woundedTimer || 0) > 0 || (rp.woundedDays || 0) > 0) base = Math.round(base * 0.82);
    return base;
  }

  function estimatePlayerPartyStrength(state) {
    if (!state || !Array.isArray(state.roster) || !state.roster.length) return 24;
    var sum = state.roster.reduce(function (s, f) {
      return s + 16 + (((f && f.level) || 1) * 7);
    }, 0);
    return Math.max(24, sum);
  }

  function isRoadArmyKind(kind) {
    return kind === 'noble_patrol' || kind === 'house_war_army' || kind === 'vassal_patrol' ||
      kind === 'mercenaries' || kind === 'relief_army' || kind === 'inquisitor_squad';
  }

  function isRoamingHostileToPlayer(state, rp) {
    if (!rp || rp.isPlayerEscort || rp.kind === 'player_caravan' || rp.alliedToPlayer) return false;
    if (rp.kind === 'inquisitor_squad') {
      var inqChk = (DG.Roster && typeof DG.Roster.hasCursedInParty === 'function')
        ? DG.Roster.hasCursedInParty(state)
        : { hasCursed: false, disguised: false, orderProtected: false };
      if (!inqChk || !inqChk.hasCursed || inqChk.orderProtected || inqChk.disguised) {
        return false;
      }
      return true;
    }
    if (rp.hostile) return true;
    if (!state || !Array.isArray(state.houses) || !rp.houseId) return false;
    var h = state.houses.find(function (x) { return x.id === rp.houseId; });
    if (!h || h.isPlayer) return false;
    if (h.isFeud || h.bloodVendetta || (h.relation || 0) <= -40) return true;
    var pHouse = state.houses.find(function (x) { return x.isPlayer; });
    if (state.realmDiplomacy && state.realmDiplomacy.status === 'WAR' && pHouse &&
        pHouse.kingdomIndex >= 0 && h.kingdomIndex >= 0 && h.kingdomIndex !== pHouse.kingdomIndex &&
        (rp.kind === 'noble_patrol' || rp.kind === 'house_war_army' || rp.kind === 'vassal_patrol' || rp.kind === 'relief_army')) {
      return true;
    }
    return false;
  }

  function areRoamingPartiesHostile(state, a, b) {
    if (!a || !b || a.id === b.id) return false;
    if (a.isPlayerEscort || b.isPlayerEscort) return false;
    if (a.kind === 'player_caravan' || b.kind === 'player_caravan') return false;

    if (DG.WorldSim && DG.WorldSim.resolveAiSkirmish &&
        (DG.WorldSim.resolveAiSkirmish(state, a, b) || DG.WorldSim.resolveAiSkirmish(state, b, a))) {
      return true;
    }

    var civilMap = { trade_caravan: true, supply_caravan: true, rebuild_caravan: true, peasants: true };
    var orderMap = { noble_patrol: true, house_war_army: true, vassal_patrol: true, militia: true, mercenaries: true, inquisitor_squad: true, relief_army: true };
    var darkMap = { undead_horde: true, vampire_coven: true, witch_coven: true };
    var wildHostileMap = {
      bandit_scout: true, bandit_raider: true, bandit_patrol: true,
      orc_scout: true, orc_raider: true, beast_pack: true, werewolf_pack: true,
      peasant_rebels: true, crisis_army: true
    };

    var aCivil = Boolean(civilMap[a.kind]);
    var bCivil = Boolean(civilMap[b.kind]);
    var aOrder = Boolean(orderMap[a.kind]);
    var bOrder = Boolean(orderMap[b.kind]);
    var aDark = Boolean(darkMap[a.kind]);
    var bDark = Boolean(darkMap[b.kind]);
    var aFoe = Boolean(wildHostileMap[a.kind] || aDark);
    var bFoe = Boolean(wildHostileMap[b.kind] || bDark);

    // Війни AI домів або війни королівств між патрулями/арміями
    if (a.houseId && b.houseId && a.houseId !== b.houseId && !(aCivil && bCivil)) {
      if (DG.WorldSim && DG.WorldSim.areAiHousesAtWar && DG.WorldSim.areAiHousesAtWar(state, a.houseId, b.houseId)) {
        return true;
      }
      if (state && state.crisis && state.crisis.active === 'noble_war' &&
          (a.kind === 'house_war_army' || a.isCrisis || aOrder) && (b.kind === 'house_war_army' || b.isCrisis || bOrder)) {
        return true;
      }
      if (state && state.realmDiplomacy && state.realmDiplomacy.status === 'WAR' && Array.isArray(state.houses)) {
        var hA = state.houses.find(function (h) { return h.id === a.houseId; });
        var hB = state.houses.find(function (h) { return h.id === b.houseId; });
        if (hA && hB && hA.kingdomIndex >= 0 && hB.kingdomIndex >= 0 && hA.kingdomIndex !== hB.kingdomIndex &&
            (a.kind === 'house_war_army' || a.kind === 'crisis_army' || a.kind === 'noble_patrol' ||
             b.kind === 'house_war_army' || b.kind === 'crisis_army' || b.kind === 'noble_patrol')) {
          return true;
        }
      }
    }

    // Інквізиція проти темних ковенів/нежиті
    if ((a.kind === 'inquisitor_squad' && bDark) || (b.kind === 'inquisitor_squad' && aDark)) return true;

    // Порядок проти ворогів (бандити, орки, чудовиська, нежить, криза, бунтівники)
    if ((aOrder && (bFoe || b.hostile)) || (bOrder && (aFoe || a.hostile))) {
      // Не бити мирний патруль просто через випадкову мітку без ворожнечі, якщо обидва orderMap
      if (!(aOrder && bOrder)) return true;
    }

    // Хижаки/рейдери проти цивільних караванів/селян
    if ((a.hostile && bCivil && (!a.houseId || a.houseId !== b.houseId)) ||
        (b.hostile && aCivil && (!b.houseId || b.houseId !== a.houseId))) {
      return true;
    }

    // Міжфракційні сутички чудовиськ, орків, нежиті та розбійників
    var aBandit = a.kind && a.kind.indexOf('bandit_') === 0;
    var bBandit = b.kind && b.kind.indexOf('bandit_') === 0;
    var aOrc = a.category === 'orc';
    var bOrc = b.category === 'orc';
    var aBeast = a.kind === 'beast_pack' || a.kind === 'werewolf_pack';
    var bBeast = b.kind === 'beast_pack' || b.kind === 'werewolf_pack';
    if ((aOrc && (bDark || bBandit)) || (bOrc && (aDark || aBandit))) return true;
    if ((aBeast && bDark) || (bBeast && aDark)) return true;

    return false;
  }

  function resolveWorldSkirmishes(state) {
    var parties = state.world && state.world.roamingParties;
    if (!parties || parties.length < 2) return;
    var toRemove = {};
    if (!Array.isArray(state.world.activeSkirmishes)) state.world.activeSkirmishes = [];
    var civilMap = { trade_caravan: true, supply_caravan: true, rebuild_caravan: true, peasants: true };

    for (var i = 0; i < parties.length; i++) {
      var a = parties[i];
      if (toRemove[a.id]) continue;
      for (var j = i + 1; j < parties.length; j++) {
        var b = parties[j];
        if (toRemove[b.id]) continue;
        if (a.isPlayerEscort || b.isPlayerEscort) continue;
        if (DG.Utils.dist(a.x, a.y, b.x, b.y) > 1.8) continue;

        // Власні каравани гравця під атакою розбійників або ворожих патрулів під час війни
        if (a.kind === 'player_caravan' || b.kind === 'player_caravan') {
          var pc = a.kind === 'player_caravan' ? a : b;
          var other = a.kind === 'player_caravan' ? b : a;
          if (!pc.underAttack && other.kind !== 'player_caravan') {
            var pHouse = (state.houses || []).find(function (h) { return h.isPlayer; });
            var oHouse = other.houseId ? (state.houses || []).find(function (h) { return h.id === other.houseId; }) : null;
            var isRealmWarPatrol = Boolean(
              state.realmDiplomacy && state.realmDiplomacy.status === 'WAR' &&
              oHouse && pHouse && pHouse.kingdomIndex >= 0 &&
              oHouse.kingdomIndex !== pHouse.kingdomIndex &&
              (other.kind === 'noble_patrol' || other.kind === 'house_war_army' || other.kind === 'vassal_patrol')
            );
            var isEnemyHousePatrol = Boolean(oHouse && !oHouse.isPlayer && (oHouse.isFeud || oHouse.bloodVendetta || (oHouse.relation || 0) <= -40));
            if (other.hostile || isRealmWarPatrol || isEnemyHousePatrol) {
              var escortIds = Array.isArray(pc.escortIds) ? pc.escortIds : [];
              var escortPow = (DG.WorldSim && DG.WorldSim.computeEscortPower)
                ? DG.WorldSim.computeEscortPower(state, escortIds)
                : (pc.escortPower || 0);
              var raiderPow = (other.tier || 1) * 45;
              if (escortIds.length > 0 && escortPow >= raiderPow) {
                toRemove[other.id] = true;
                (state.reserve || []).forEach(function (ef) {
                  if (ef && ef.caravanEscortId === pc.id) {
                    if (DG.Roster && DG.Roster.grantXpAndLevelUp) {
                      DG.Roster.grantXpAndLevelUp(state, ef, 25);
                    } else {
                      ef.xp = (ef.xp || 0) + 25;
                    }
                    ef.hp = Math.max(5, (ef.hp || ef.maxHp) - Math.max(1, Math.round((ef.maxHp || 60) * 0.1)));
                  }
                });
                if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
                  DG.WorldSim.pushWorldNews(state, '◈ Охорона каравану Дому відбила напад «' + other.name + '» (+25 XP охоронцям)!', 'Торгівля', 'good', false);
                }
              } else {
                pc.underAttack = true;
                pc.rescueDaysLeft = escortPow > 0 ? 6 : 4;
                pc.attackerInfo = {
                  roamingId: other.id,
                  kind: other.kind,
                  name: other.name,
                  category: other.category || 'human',
                  tier: other.tier || 1,
                  houseId: other.houseId || null
                };
                state.pendingCaravanAlert = { caravanId: pc.id, x: pc.x, y: pc.y, attackerName: other.name };
                if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
                  DG.WorldSim.pushWorldNews(state, '⚑ НАПАД НА КАРАВАН ДОМУ! «' + other.name + '» атакували ваш караван (' + pc.rescueDaysLeft + ' дн. на порятунок)!', 'Торгівля', 'danger', true);
                }
              }
            }
          }
          continue;
        }

        if (!areRoamingPartiesHostile(state, a, b)) continue;

        var powA = estimateRoamingStrength(a) * (0.85 + Math.random() * 0.4);
        var powB = estimateRoamingStrength(b) * (0.85 + Math.random() * 0.4);
        var winner = powA >= powB ? a : b;
        var loser = powA >= powB ? b : a;
        toRemove[loser.id] = true;
        winner.woundedDays = 3;
        winner.woundedTimer = 18;
        winner.path = [];

        if (civilMap[loser.kind] && (winner.kind === 'bandit_raider' || winner.kind === 'orc_raider') && winner.homePoiId) {
          winner.lootAmount = (winner.lootAmount || 0) + (loser.cargoGold || 35);
          var camp = (state.world.pois || []).find(function (p) { return p.id === winner.homePoiId; });
          if (camp) {
            winner.state = 'return';
            winner.targetX = camp.x;
            winner.targetY = camp.y;
          }
        }

        var skX = Math.round((a.x + b.x) * 0.5);
        var skY = Math.round((a.y + b.y) * 0.5);
        state.world.activeSkirmishes.push({ x: skX, y: skY, ttlSec: 4.5, aName: winner.name, bName: loser.name });
        if (state.world.activeSkirmishes.length > 12) {
          state.world.activeSkirmishes.splice(0, state.world.activeSkirmishes.length - 12);
        }

        var visR = getPartyVisionRadius(state) + 6;
        var nearPlayer = state.party && DG.Utils.dist(skX, skY, state.party.tileX, state.party.tileY) <= visR;
        if ((nearPlayer || winner.kind === 'house_war_army' || loser.kind === 'house_war_army' || winner.isCrisis || loser.isCrisis) &&
            DG.Dynasty && DG.Dynasty.addEventLog) {
          DG.Dynasty.addEventLog(state, '‡ Сутичка на землях: «' + winner.name + '» розбили «' + loser.name + '»!', 'normal');
        }
      }
    }

    if (Object.keys(toRemove).length > 0) {
      state.world.roamingParties = parties.filter(function (rp) { return !toRemove[rp.id]; });
      if (state.party && state.party.pursuitTargetId && toRemove[state.party.pursuitTargetId]) {
        state.party.pursuitTargetId = null;
      }
    }
  }

  function handleRoamingArrival(state, rp, r) {
    var world = state.world;
    var removeSelf = false;

    if (rp.isPlayerEscort) {
      rp.escortArrived = true;
      return false;
    }

    if (DG.WorldSim && DG.WorldSim.handleSimArrival && DG.WorldSim.handleSimArrival(state, rp, r)) {
      return true;
    }

    if (rp.kind === 'player_caravan') {
      var nextDestId = rp.srcCastleId;
      rp.srcCastleId = rp.destCastleId;
      rp.destCastleId = nextDestId;
      var destC = (world.castles || []).find(function (c) { return c.id === rp.destCastleId; }) || (world.castles && world.castles[0]);
      if (destC) {
        rp.targetX = destC.x;
        rp.targetY = destC.y;
        rp.path = [];
        rp._pathGoalX = null;
        rp._pathGoalY = null;
      }
      return false;
    }

    if (rp.kind === 'noble_hunt' || rp.kind === 'noble_entourage') {
      var nextCastles = (world.castles || []).filter(function (c) { return c.id !== rp.destCastleId && !c.fallenToCrisis; });
      var nextTargetC = nextCastles.length ? DG.Utils.pick(nextCastles, r) : (world.castles && world.castles[0]);
      if (nextTargetC) {
        rp.destCastleId = nextTargetC.id;
        rp.targetX = nextTargetC.x;
        rp.targetY = nextTargetC.y;
        rp.path = [];
        rp._pathGoalX = null;
        rp._pathGoalY = null;
      }
      return false;
    }

    if (rp.kind === 'trade_caravan') {
      var orig = (world.pois || []).find(function (p) { return p.id === rp.homePoiId; });
      if (orig) orig.prosperity = Math.min(100, (orig.prosperity || 60) + 5);
      if (rp.destPoiId) {
        var dp = (world.pois || []).find(function (p) { return p.id === rp.destPoiId; });
        if (dp) {
          dp.prosperity = Math.min(100, (dp.prosperity || 60) + 6);
          dp.foodStock = Math.min(150, (dp.foodStock || 50) + 20);
        }
      } else if (rp.destCastleId) {
        if (state.activeSiege && state.activeSiege.castleId === rp.destCastleId) {
          removeSelf = true;
        } else {
          var dc = world.castles.find(function (c) { return c.id === rp.destCastleId; });
          if (dc) dc.prosperity = Math.min(100, (dc.prosperity || 65) + 6);
          var dh = dc && state.houses.find(function (h) { return h.id === dc.houseId; });
          if (dh) dh.foodStock = Math.min(250, (dh.foodStock || 120) + 22);
        }
      }
      removeSelf = true;
    } else if (rp.kind === 'supply_caravan') {
      var sp = (world.pois || []).find(function (p) { return p.id === rp.destPoiId; });
      if (sp) sp.foodStock = Math.min(140, (sp.foodStock || 40) + 25);
      removeSelf = true;
    } else if (rp.kind === 'peasants') {
      var hv = (world.pois || []).find(function (p) { return p.id === rp.homePoiId; });
      if (rp.state === 'work' && hv) {
        rp.state = 'return';
        rp.targetX = hv.x;
        rp.targetY = hv.y;
      } else if (hv) {
        hv.goods = Math.min(100, (hv.goods || 20) + 14);
        hv.foodStock = Math.min(140, (hv.foodStock || 50) + 8);
        removeSelf = true;
      } else {
        removeSelf = true;
      }
    } else if (rp.kind === 'bandit_scout' || rp.kind === 'orc_scout') {
      var scCamp = (world.pois || []).find(function (p) { return p.id === rp.homePoiId; });
      if (!scCamp) {
        removeSelf = true;
      } else if (rp.state === 'scout') {
        rp.state = 'return';
        rp.targetX = scCamp.x;
        rp.targetY = scCamp.y;
      } else {
        scCamp.resources = Math.min(120, (scCamp.resources || 25) + 28);
        removeSelf = true;
      }
    } else if (rp.kind === 'bandit_raider' || rp.kind === 'orc_raider') {
      var rCamp = (world.pois || []).find(function (p) { return p.id === rp.homePoiId; });
      if (rp.state === 'raid') {
        var rVil = (world.pois || []).find(function (p) { return p.id === rp.destPoiId; });
        if (rVil && rVil.type === 'village' && (rVil.raidedMonths || 0) === 0) {
          rVil.raidedMonths = 3;
          rVil.underThreat = true;
          rVil.prosperity = Math.max(15, (rVil.prosperity || 60) - 18);
          rp.lootAmount += 45;
          DG.Dynasty.addEventLog(state, '⚑ Рейдери (' + rp.name + ') пограбували село «' + rVil.name + '»!', 'danger');
        }
        if (rCamp) {
          rp.state = 'return';
          rp.targetX = rCamp.x;
          rp.targetY = rCamp.y;
        } else {
          removeSelf = true;
        }
      } else if (rCamp) {
        rCamp.resources = Math.min(120, (rCamp.resources || 30) + Math.max(30, rp.lootAmount || 35));
        if (rCamp.resources >= 85) {
          if ((rCamp.tier || 1) < 3) {
            rCamp.tier = (rCamp.tier || 1) + 1;
            rCamp.resources -= 45;
            DG.Dynasty.addEventLog(state, 'Табір «' + rCamp.name + '» посилився награбованим до рівня ' + rCamp.tier + '!', 'danger');
          } else {
            rCamp.resources -= 55;
            spawnSatelliteCamp(state, rCamp, r);
          }
        }
        removeSelf = true;
      } else {
        removeSelf = true;
      }
    } else if (rp.kind === 'crisis_army') {
      var cVil = (world.pois || []).find(function (p) { return p.id === rp.destPoiId; });
      if (cVil && cVil.type === 'village') {
        cVil.raidedMonths = 4;
        cVil.underThreat = true;
        cVil.prosperity = Math.max(10, (cVil.prosperity || 60) - 24);
        DG.Dynasty.addEventLog(state, '⚑ ' + rp.name + ' спалила околиці села «' + cVil.name + '»!', 'danger');
      }
      var nextVils = (world.pois || []).filter(function (p) { return p.type === 'village' && (p.raidedMonths || 0) === 0; });
      if (nextVils.length) {
        var nv = DG.Utils.pick(nextVils, r);
        rp.destPoiId = nv.id;
        rp.targetX = nv.x;
        rp.targetY = nv.y;
      } else {
        rp.targetX = DG.Utils.clamp(rp.x + DG.Utils.randInt(-25, 25, r), 12, MAP_W - 13);
        rp.targetY = DG.Utils.clamp(rp.y + DG.Utils.randInt(-25, 25, r), 12, MAP_H - 13);
      }
    } else if (rp.kind === 'inquisitor_squad' || rp.kind === 'bounty_hunter') {
      if (!Array.isArray(state.world.battleMarkers)) state.world.battleMarkers = [];
      if (state.activeSiege === undefined) state.activeSiege = null;
      var inqChkA = (rp.kind === 'inquisitor_squad' && DG.Roster && DG.Roster.hasCursedInParty)
        ? DG.Roster.hasCursedInParty(state)
        : { hasCursed: true, disguised: false, orderProtected: false };
      if (state.party && (rp.kind === 'bounty_hunter' || (inqChkA.hasCursed && !inqChkA.orderProtected && !inqChkA.disguised))) {
        rp.targetX = state.party.tileX;
        rp.targetY = state.party.tileY;
      } else {
        rp.targetX = DG.Utils.clamp(rp.homeX + Math.floor((r() - 0.5) * 44), 10, world.width - 11);
        rp.targetY = DG.Utils.clamp(rp.homeY + Math.floor((r() - 0.5) * 44), 10, world.height - 11);
      }
    } else {
      // Патрулі, ополчення, найманці, звірі, нежить обирають нову точку у своєму ареалі
      var pickedSettlement = false;
      if (isRoadArmyKind(rp.kind) && r() < 0.65) {
        var hubs = [];
        (world.castles || []).forEach(function (c) {
          if (DG.Utils.dist(c.x, c.y, rp.homeX, rp.homeY) <= 80 && (c.x !== rp.x || c.y !== rp.y)) hubs.push(c);
        });
        (world.pois || []).forEach(function (p) {
          if ((p.type === 'village' || p.type === 'crossroads') && DG.Utils.dist(p.x, p.y, rp.homeX, rp.homeY) <= 75 && (p.x !== rp.x || p.y !== rp.y)) hubs.push(p);
        });
        if (hubs.length > 0) {
          var destHub = DG.Utils.pick(hubs, r);
          rp.targetX = destHub.x;
          rp.targetY = destHub.y;
          pickedSettlement = true;
        }
      }
      if (!pickedSettlement) {
        var span = rp.kind === 'mercenaries' ? 40 : (rp.kind === 'militia' ? 10 : 22);
        for (var tries = 0; tries < 10; tries++) {
          var nx = DG.Utils.clamp(rp.homeX + Math.floor((r() - 0.5) * span * 2), 10, world.width - 11);
          var ny = DG.Utils.clamp(rp.homeY + Math.floor((r() - 0.5) * span * 2), 10, world.height - 11);
          var tInfo = DG.Data.TERRAIN[getTile(world, nx, ny)];
          if (tInfo && tInfo.passable) {
            rp.targetX = nx;
            rp.targetY = ny;
            break;
          }
        }
      }
    }

    return removeSelf;
  }

  function isRoadCaravanKind(kind) {
    return kind === 'trade_caravan' || kind === 'supply_caravan' || kind === 'rebuild_caravan' || kind === 'player_caravan';
  }

  function ensureRoamingRoadPath(world, rp, allowRoadArmy) {
    if (!world || !rp || (!isRoadCaravanKind(rp.kind) && !(allowRoadArmy && isRoadArmyKind(rp.kind)))) return;
    if (Array.isArray(rp.path) && rp.path.length > 0 && rp._pathGoalX === rp.targetX && rp._pathGoalY === rp.targetY) {
      return;
    }
    var p = findRoadPath(world, { x: rp.x, y: rp.y }, { x: rp.targetX, y: rp.targetY });
    if (p.length > 1) p.shift();
    rp.path = p;
    rp._pathGoalX = rp.targetX;
    rp._pathGoalY = rp.targetY;
    if (!rp.initialPathLen && p.length > 0) rp.initialPathLen = p.length;
  }

  function updateRoamingParties(state, dtSeconds) {
    var world = state.world;
    if (!world || !Array.isArray(world.roamingParties)) return;
    var ts = world.tileSize;
    var keep = [];

    if (Array.isArray(world.activeSkirmishes) && world.activeSkirmishes.length) {
      world.activeSkirmishes.forEach(function (sk) {
        if (sk && sk.ttlSec != null) sk.ttlSec -= dtSeconds;
      });
      world.activeSkirmishes = world.activeSkirmishes.filter(function (sk) { return sk && sk.ttlSec > 0; });
    }

    var playerPow = estimatePlayerPartyStrength(state);
    var sModsRp = getSeasonModifiers(state);
    var isWinterRp = Boolean(sModsRp && sModsRp.isWinter);
    var partiesList = world.roamingParties;
    var partyCurseState = (DG.Roster && typeof DG.Roster.hasCursedInParty === 'function')
      ? DG.Roster.hasCursedInParty(state)
      : { hasCursed: false, disguised: false, orderProtected: false };

    for (var i = 0; i < partiesList.length; i++) {
      var rp = partiesList[i];
      if (rp.ignorePlayerTimer > 0) {
        rp.ignorePlayerTimer = Math.max(0, rp.ignorePlayerTimer - dtSeconds);
      }
      if (rp.woundedTimer > 0) {
        rp.woundedTimer = Math.max(0, rp.woundedTimer - dtSeconds);
        if (rp.woundedTimer <= 0) rp.woundedDays = 0;
      }

      if (rp.escortArrived || (rp.kind === 'player_caravan' && rp.underAttack)) {
        keep.push(rp);
        continue;
      }

      // Гарантуємо, що жоден загін не застрягне на непрохідному тайлі (гори, річка, океан)
      var curTileId = getTile(world, rp.x, rp.y);
      var curTerrain = DG.Data.TERRAIN[curTileId] || DG.Data.TERRAIN.PLAINS;
      if (!curTerrain.passable) {
        var rescuedPos = findNearestPassableTile(world, rp.x, rp.y, 24) || (world.castles && world.castles[0] ? { x: world.castles[0].x, y: world.castles[0].y } : { x: state.party.tileX, y: state.party.tileY });
        rp.x = rescuedPos.x;
        rp.y = rescuedPos.y;
        rp.px = rp.x * ts + ts * 0.5;
        rp.py = rp.y * ts + ts * 0.5;
        rp.path = [];
        curTileId = getTile(world, rp.x, rp.y);
        curTerrain = DG.Data.TERRAIN[curTileId] || DG.Data.TERRAIN.PLAINS;
      }
      var biomeMult = curTerrain.speedMult || 0.7;
      var winterOffRoadMult = (isWinterRp && curTileId !== 'ROAD') ? 0.82 : 1.0;
      var woundedMult = ((rp.woundedTimer || 0) > 0 || (rp.woundedDays || 0) > 0) ? 0.72 : 1.0;
      var debuffMult = winterOffRoadMult * woundedMult;
      var isCaravan = isRoadCaravanKind(rp.kind);
      var aiIntent = 'patrol';

      var inqCanSeePlayer = Boolean(
        rp.kind === 'inquisitor_squad' &&
        partyCurseState &&
        partyCurseState.hasCursed &&
        !partyCurseState.orderProtected &&
        !partyCurseState.disguised
      );
      var inqDetectDist = inqCanSeePlayer ? 42 : 0;
      var inqDistNow = (rp.kind === 'inquisitor_squad' && state.party) ? DG.Utils.dist(rp.x, rp.y, state.party.tileX, state.party.tileY) : 999;
      if (rp.kind === 'inquisitor_squad' && partyCurseState && partyCurseState.hasCursed && partyCurseState.disguised && !partyCurseState.orderProtected && inqDistNow <= 18) {
        if (DG.Meta && typeof DG.Meta.unlock === 'function') {
          DG.Meta.unlock('elusive', state);
        }
      }
      if ((rp.kind === 'inquisitor_squad' && inqDetectDist > 0 && state.party && inqDistNow <= inqDetectDist) ||
          (rp.kind === 'bounty_hunter' && state.party && DG.Utils.dist(rp.x, rp.y, state.party.tileX, state.party.tileY) <= 68)) {
        aiIntent = 'chase';
        rp.targetX = state.party.tileX;
        rp.targetY = state.party.tileY;
        rp.path = [];
      } else if (state.party && !rp.isPlayerEscort && rp.kind !== 'player_caravan' && (rp.ignorePlayerTimer || 0) <= 0) {
        var distToPl = DG.Utils.dist(rp.x, rp.y, state.party.tileX, state.party.tileY);
        if (distToPl <= 16 && isRoamingHostileToPlayer(state, rp)) {
          var rpPow = estimateRoamingStrength(rp);
          var noFlee = Boolean(rp.isCrisis || rp.isVassalRevolt || rp.kind === 'bounty_hunter' || rp.kind === 'inquisitor_squad' || rp.kind === 'relief_army');
          if (rpPow >= playerPow * 1.15) {
            aiIntent = 'chase';
            rp.targetX = state.party.tileX;
            rp.targetY = state.party.tileY;
            rp.path = [];
          } else if (rpPow < playerPow * 0.72 && !noFlee && distToPl <= 14) {
            aiIntent = 'flee';
            var fdx = rp.x - state.party.tileX;
            var fdy = rp.y - state.party.tileY;
            var flen = Math.hypot(fdx, fdy);
            if (flen < 0.01) { fdx = 1; fdy = 0; flen = 1; }
            var rawFx = DG.Utils.clamp(Math.round(rp.x + (fdx / flen) * 14), 8, world.width - 9);
            var rawFy = DG.Utils.clamp(Math.round(rp.y + (fdy / flen) * 14), 8, world.height - 9);
            var safeFlee = findNearestPassableTile(world, rawFx, rawFy, 18) || { x: rp.x, y: rp.y };
            rp.targetX = safeFlee.x;
            rp.targetY = safeFlee.y;
            rp.path = [];
          }
        }
      }

      // Живі сутички між загонами: патрулі та дружини активно перехоплюють мародерів, розбійників, орків і нежить!
      if (aiIntent === 'patrol' && !isCaravan && rp.kind !== 'peasants' && !rp.isPlayerEscort) {
        var isDefender = (rp.kind === 'noble_patrol' || rp.kind === 'militia' || rp.kind === 'vassal_patrol' || rp.kind === 'mercenaries' || rp.kind === 'relief_army');
        var rpSelfPow = estimateRoamingStrength(rp);
        var bestTarget = null;
        var bestDist = isDefender ? 22 : 12.5;
        var minPowRatio = isDefender ? 0.65 : 0.85;
        for (var k = 0; k < partiesList.length; k++) {
          var cand = partiesList[k];
          if (!cand || cand.id === rp.id) continue;
          var cd = DG.Utils.dist(rp.x, rp.y, cand.x, cand.y);
          if (cd <= bestDist && areRoamingPartiesHostile(state, rp, cand) && rpSelfPow >= estimateRoamingStrength(cand) * minPowRatio) {
            bestDist = cd;
            bestTarget = cand;
          }
        }
        if (bestTarget) {
          aiIntent = 'skirmish';
          rp.targetX = bestTarget.x;
          rp.targetY = bestTarget.y;
          rp.path = [];
        }
      }

      rp._aiIntent = aiIntent;
      var metaSpeed = (ROAMING_META[rp.kind] && ROAMING_META[rp.kind].speed) || 115;
      var baseRpSpeed = Math.max(rp.speed || 0, metaSpeed);
      var fleeMult = aiIntent === 'flee' ? 0.86 : 1.0;
      rp._lastEffectiveSpeedPx = baseRpSpeed * biomeMult * debuffMult * fleeMult;
      var useRoadPath = isCaravan || (isRoadArmyKind(rp.kind) && aiIntent === 'patrol' && DG.Utils.dist(rp.x, rp.y, rp.targetX, rp.targetY) > 6);

      if (useRoadPath) {
        ensureRoamingRoadPath(world, rp, true);
      }

      function isStepPassable(tx, ty) {
        if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return false;
        var ti = DG.Data.TERRAIN[getTile(world, tx, ty)];
        return Boolean(ti && ti.passable);
      }

      // Якщо є обчислений прохідний шлях (дорогою або в обхід гір/річок) — ідемо строго по ньому!
      if (Array.isArray(rp.path) && rp.path.length > 0) {
        var wp = rp.path[0];
        if (!isStepPassable(wp.x, wp.y)) {
          rp.path = [];
        } else {
          var wxPx = wp.x * ts + ts * 0.5;
          var wyPx = wp.y * ts + ts * 0.5;
          var wdx = wxPx - rp.px;
          var wdy = wyPx - rp.py;
          var wDist = Math.hypot(wdx, wdy);
          var cSpeed = rp._lastEffectiveSpeedPx * (state.speed || 1);
          var cStep = cSpeed * dtSeconds;

          if (wDist <= cStep || wDist < 2.5) {
            rp.px = wxPx;
            rp.py = wyPx;
            rp.x = wp.x;
            rp.y = wp.y;
            rp.path.shift();
            if (rp.path.length === 0) {
              if (isCaravan || DG.Utils.dist(rp.x, rp.y, rp.targetX, rp.targetY) <= 1.5) {
                var shouldRem = handleRoamingArrival(state, rp, Math.random);
                if (!shouldRem) keep.push(rp);
                continue;
              }
            }
          } else {
            var cNextPx = rp.px + (wdx / wDist) * cStep;
            var cNextPy = rp.py + (wdy / wDist) * cStep;
            var cNx = DG.Utils.clamp(Math.floor(cNextPx / ts), 0, world.width - 1);
            var cNy = DG.Utils.clamp(Math.floor(cNextPy / ts), 0, world.height - 1);
            if (isStepPassable(cNx, cNy)) {
              rp.px = cNextPx;
              rp.py = cNextPy;
              rp.x = cNx;
              rp.y = cNy;
            } else {
              // Крок по діагоналі зачепив кут непрохідної клітинки — центруємося на поточній точці маршруту
              rp.px = wp.x * ts + ts * 0.5;
              rp.py = wp.y * ts + ts * 0.5;
              rp.x = wp.x;
              rp.y = wp.y;
              rp.path.shift();
            }
          }
          keep.push(rp);
          continue;
        }
      }

      // Переконуємось, що ціль сама лежить на прохідній клітинці
      if (!isStepPassable(rp.targetX, rp.targetY)) {
        var safeTgt = findNearestPassableTile(world, rp.targetX, rp.targetY, 18) || { x: rp.x, y: rp.y };
        rp.targetX = safeTgt.x;
        rp.targetY = safeTgt.y;
      }

      var txPx = rp.targetX * ts + ts * 0.5;
      var tyPx = rp.targetY * ts + ts * 0.5;
      var dx = txPx - rp.px;
      var dy = tyPx - rp.py;
      var distLeft = Math.hypot(dx, dy);

      if (distLeft < 5) {
        var shouldRemove = handleRoamingArrival(state, rp, Math.random);
        if (rp.targetX !== Math.floor(txPx / ts) || rp.targetY !== Math.floor(tyPx / ts)) {
          rp.path = [];
        }
        if (!shouldRemove) keep.push(rp);
        continue;
      }

      var speedPx = rp._lastEffectiveSpeedPx * (state.speed || 1);
      var step = Math.min(distLeft, speedPx * dtSeconds);
      var nextPx = rp.px + (dx / distLeft) * step;
      var nextPy = rp.py + (dy / distLeft) * step;
      var nxTile = DG.Utils.clamp(Math.floor(nextPx / ts), 0, world.width - 1);
      var nyTile = DG.Utils.clamp(Math.floor(nextPy / ts), 0, world.height - 1);

      if (isStepPassable(nxTile, nyTile)) {
        rp.px = nextPx;
        rp.py = nextPy;
        rp.x = nxTile;
        rp.y = nyTile;
      } else {
        // Попереду гори або вода! Спершу будуємо чесний обхідний маршрут (A*), щоб обійти хребет або піти через міст
        var detour = findPath(world, { x: rp.x, y: rp.y }, { x: rp.targetX, y: rp.targetY });
        if (Array.isArray(detour) && detour.length > 1) {
          detour.shift();
          rp.path = detour;
          rp._pathGoalX = rp.targetX;
          rp._pathGoalY = rp.targetY;
          var firstWp = detour[0];
          if (firstWp && isStepPassable(firstWp.x, firstWp.y)) {
            var dWx = firstWp.x * ts + ts * 0.5 - rp.px;
            var dWy = firstWp.y * ts + ts * 0.5 - rp.py;
            var dWl = Math.hypot(dWx, dWy);
            if (dWl > 0.1) {
              var dStep = Math.min(dWl, step);
              var sPx = rp.px + (dWx / dWl) * dStep;
              var sPy = rp.py + (dWy / dWl) * dStep;
              var sTx = DG.Utils.clamp(Math.floor(sPx / ts), 0, world.width - 1);
              var sTy = DG.Utils.clamp(Math.floor(sPy / ts), 0, world.height - 1);
              if (isStepPassable(sTx, sTy)) {
                rp.px = sPx;
                rp.py = sPy;
                rp.x = sTx;
                rp.y = sTy;
              }
            }
          }
        } else {
          // Спробуємо ковзання вздовж однієї з осей, або обираємо нову досяжну ціль
          if (nxTile !== rp.x && isStepPassable(nxTile, rp.y)) {
            rp.px = nextPx;
            rp.x = nxTile;
          } else if (nyTile !== rp.y && isStepPassable(rp.x, nyTile)) {
            rp.py = nextPy;
            rp.y = nyTile;
          } else {
            var altX = DG.Utils.clamp(rp.x + Math.round((Math.random() - 0.5) * 16), 8, world.width - 9);
            var altY = DG.Utils.clamp(rp.y + Math.round((Math.random() - 0.5) * 16), 8, world.height - 9);
            var altSafe = findNearestPassableTile(world, altX, altY, 16) || { x: rp.x, y: rp.y };
            rp.targetX = altSafe.x;
            rp.targetY = altSafe.y;
            rp.path = [];
          }
        }
      }
      keep.push(rp);
    }

    world.roamingParties = keep;
    world._skirmishAccum = (world._skirmishAccum || 0) + dtSeconds;
    if (world._skirmishAccum >= 0.7) {
      world._skirmishAccum = 0;
      resolveWorldSkirmishes(state);
    }
  }

  function getTotalDays(date) {
    return date ? ((date.year - 1142) * 360 + (date.month - 1) * 30 + (date.day || 1)) : 0;
  }

  function markContractCompleted(state, ctr) {
    if (!state || !ctr) return;
    var emp = (state.houses || []).find(function (h) { return h.id === ctr.employerHouseId; });
    if (!emp || emp.isPlayer) return;
    var nowDays = getTotalDays(state.date);
    var cdDays = DG.Utils && DG.Utils.randInt ? DG.Utils.randInt(10, 15) : 12;
    emp._contractCooldownUntilDay = nowDays + cdDays;
    emp._contractPoolCache = [];
    emp._contractPoolDay = -999;
  }

  function rollEscortJourneyPlan(state, rng) {
    var r = rng || Math.random;
    var roll = r();
    var triggerPct = DG.Utils.randInt(34, 68, r);
    // ~35% спокійний шлях (+чайові купців), ~25% інтерактивна дорожня дилема без обов'язкового бою, ~40% різна засідка за біомом/регіоном
    if (roll < 0.35) {
      return { outcome: 'peaceful', triggerProgress: 101 };
    }
    if (roll < 0.60) {
      return { outcome: 'dilemma', triggerProgress: triggerPct };
    }
    return { outcome: 'ambush', triggerProgress: triggerPct };
  }

  function buildEscortAmbushEncounter(state, escortRp, rng) {
    var r = rng || Math.random;
    var tx = escortRp ? escortRp.x : (state.party ? state.party.tileX : 30);
    var ty = escortRp ? escortRp.y : (state.party ? state.party.tileY : 30);
    var tile = (state && state.world) ? getTile(state.world, tx, ty) : 'PLAINS';
    var region = (DG.WorldSim && DG.WorldSim.getLocationRegion && state && state.world)
      ? DG.WorldSim.getLocationRegion(state.world, tx, ty)
      : 'north';
    var isNight = Boolean(state && state.world && state.world.dayTime != null && (state.world.dayTime < 0.25 || state.world.dayTime > 0.78));
    var isWar = Boolean(state && state.realmDiplomacy && state.realmDiplomacy.status === 'WAR');
    var activeCrisis = state && state.crisis && state.crisis.active;
    var cModsE = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { ambushWarnChance: 0 };
    var warned = r() < (cModsE.ambushWarnChance || 0);
    var baseTier = Math.max(1, Math.min(3, (escortRp && escortRp.tier) || (state.date && state.date.year >= 1144 ? 2 : 1)));

    var pool = [];
    if (activeCrisis === 'greenskin_invasion') {
      pool.push({ kind: 'orc_raider', category: 'orc', title: 'Наліт зеленошкірих на обоз!', desc: 'Орчі розвідники й гобліни вискочили на тракт, вимагаючи здобич.', tier: Math.max(2, baseTier), rewardGold: 75, rewardFood: 18, heraldryColor: '#3d7a36' });
    }
    if (activeCrisis === 'undead_scourge' || isNight || tile === 'SWAMP' || tile === 'CURSED_WOODS') {
      pool.push({ kind: 'undead_horde', category: 'undead', title: 'Нічний напад нежиті на тракті!', desc: 'Із туману піднялися мерці й упирі, оточивши вози каравану!', tier: baseTier, rewardGold: 65, rewardFood: 10, heraldryColor: '#523b7a' });
    }
    if (tile === 'FOREST' || tile === 'CURSED_WOODS') {
      pool.push({ kind: 'lair', category: 'beast', title: 'Зграя лютововків на лісовому тракті!', desc: 'Голодні лісові хижаки кинулися на коней та вози каравану!', tier: baseTier, rewardGold: 55, rewardFood: 24, heraldryColor: '#5c3c24' });
      pool.push({ kind: 'bandit_scout', category: 'human', title: 'Лісові браконьєри й лучники!', desc: 'Засідка спритних лісових стрільців перекрила просіку.', tier: baseTier, rewardGold: 60, rewardFood: 16, heraldryColor: '#3f5a2c' });
    }
    if (tile === 'MOUNTAINS' || tile === 'HILLS') {
      pool.push({ kind: 'orc_scout', category: 'orc', title: 'Гірські налітники Залізного Хребта!', desc: 'Гірські рейдери скотили валуни на дорогу й пішли в атаку.', tier: Math.max(2, baseTier), rewardGold: 72, rewardFood: 16, heraldryColor: '#4c5c3b' });
      pool.push({ kind: 'bandit_camp', category: 'human', title: 'Ватага гірських розбійників!', desc: 'Загартовані гірські нальотчики вимагають данину за прохід перевалом.', tier: Math.max(2, baseTier), rewardGold: 68, rewardFood: 14, heraldryColor: '#6b3a24' });
    }
    if (isWar || region === 'west') {
      pool.push({ kind: 'house_patrol', category: 'human', title: 'Перехоплювачі ворожого Дому!', desc: 'Кінний роз\'їзд конкуруючого Дому намагається конфіскувати вантаж як військову контрабанду.', tier: Math.max(2, baseTier), rewardGold: 85, rewardFood: 18, heraldryColor: '#7a2222' });
    }
    if (region === 'south' || region === 'east') {
      pool.push({ kind: 'bandit_patrol', category: 'human', title: 'Південні найманці-перехоплювачі!', desc: 'Озброєні вільні найманці влаштували засаду на торговій дорозі.', tier: baseTier, rewardGold: 70, rewardFood: 14, heraldryColor: '#7a4f1b' });
    }
    if (!pool.length) {
      pool.push({ kind: 'bandit_scout', category: 'human', title: 'Придорожні дезертири!', desc: 'Втікачі з війська перегородили шлях обозу, вимагаючи харчі й срібло.', tier: baseTier, rewardGold: 55, rewardFood: 15, heraldryColor: '#5c2d24' });
    }

    var picked = DG.Utils.pick(pool, r);
    return Object.assign({}, picked, {
      isEscortAmbush: true,
      ambushWarned: warned,
      worldX: tx,
      worldY: ty
    });
  }

  function buildEscortDilemma(state, escortRp, rng) {
    var r = rng || Math.random;
    var tx = escortRp ? escortRp.x : (state.party ? state.party.tileX : 30);
    var ty = escortRp ? escortRp.y : (state.party ? state.party.tileY : 30);
    var destName = (state.activeContract && state.activeContract.destCastleName) || 'замку';
    var dilemmas = [
      {
        id: 'escort_corrupt_toll',
        title: 'Самовільна застава митника на мосту',
        npc: { name: 'Митник Богдан', title: 'Самоназваний збирач мостового', gender: 'male', age: 46, npcPortraitKey: 'npc_merchant' },
        desc: 'Дорогою до «' + destName + '» озброєна застава перегородила переправу. Пихатий митник вимагає 35 золотих «воєнного мита», погрожуючи затримати вози на три дні.',
        choices: [
          { id: 'pay_toll', label: 'Сплатити 35 зол. і проїхати без затримок', hint: '-35 зол., без бою та втрат часу' },
          { id: 'intimidate_toll', label: 'Пригрозити сталлю й грамотою Дому (Лідерство / Слава)', hint: 'Перевірка авторитету: безкоштовний прохід (+15 Слави) або бій із заставою' },
          { id: 'outwit_toll', label: 'Підсунути підроблений пропуск та хитро відвернути варту (Інтрига)', hint: 'Успіх дає +20 зол. економії й швидкий прохід' },
          { id: 'fight_toll', label: 'Прорвати заставу силою зброї!', hint: 'Тактичний бій + трофеї застави' }
        ]
      },
      {
        id: 'escort_stranded_pilgrims',
        title: 'Зламаний віз паломників на тракті',
        npc: { name: 'Сестра Олена', title: 'Проводирка мандрівників', gender: 'female', age: 36, npcPortraitKey: 'npc_herbalist_f' },
        desc: 'На узбіччі тракту до «' + destName + '» застряг віз із прочанами й пораненими. Вони просять трохи провіанту й допомоги з колесом, перш ніж стемніє.',
        choices: [
          { id: 'help_pilgrims', label: 'Поділитися їжею (-15 їжі) та полагодити колесо', hint: '+30 Слави, +8 настрою Гвардії, вдячність краю' },
          { id: 'trade_pilgrims', label: 'Виміняти в них рідкісні ліки за 30 зол.', hint: '-30 зол., зцілює +15 HP правителю та бійцям' },
          { id: 'ride_past', label: 'Не затримувати караван і рушити далі за графіком', hint: 'Караван прискорюється без витрат' }
        ]
      },
      {
        id: 'escort_smuggler_shortcut',
        title: 'Контрабандист пропонує таємний обхід',
        npc: { name: 'Провідник Хміль', title: 'Знавець забутих просік', gender: 'male', age: 40, npcPortraitKey: 'npc_scout' },
        desc: 'Місцевий провідник шепоче, що попереду дорогу розмило дощами, і пропонує провести обоз до «' + destName + '» сухою стежкою контрабандистів за 25 золотих.',
        choices: [
          { id: 'take_shortcut', label: 'Заплатити 25 зол. і скоротити шлях', hint: '-25 зол., +45 зол. премії за швидку доставку вантажу' },
          { id: 'check_smuggler', label: 'Перевірити його намір досвідом розвідника (Інтрига)', hint: 'Викриває схованку припасів (+20 їжі) або веде безпечно' },
          { id: 'stay_main_road', label: 'Відмовитися й триматися королівського тракту', hint: 'Надійний шлях без ризику (+5 настрою Гвардії)' }
        ]
      },
      {
        id: 'escort_rival_customs',
        title: 'Перевірка патруля сусіднього Дому',
        npc: { name: 'Хорунжий Мстислав', title: 'Командир прикордонного роз\'їзду', gender: 'male', age: 33, npcPortraitKey: 'npc_knight' },
        desc: 'Прикордонний роз\'їзд сусіднього барона зупиняє ваш обоз до «' + destName + '» для огляду товару, підозрюючи перевезення зброї для ворогів.',
        choices: [
          { id: 'diplomatic_pass', label: 'Показати печатку наймача й домовитися як шляхтич', hint: '+15 Слави, +5 стосунків, мирний прохід' },
          { id: 'bribe_patrol', label: 'Тихо вручити хорунжому 40 зол. «на вино»', hint: '-40 зол., миттєвий прохід без огляду' },
          { id: 'fight_patrol', label: 'Відмовити в огляді й оголити клинки!', hint: 'Бій із прикордонним роз\'їздом (+трофеї)' }
        ]
      }
    ];
    var picked = DG.Utils.pick(dilemmas, r);
    return Object.assign({}, picked, { worldX: tx, worldY: ty });
  }

  function resolveEscortDilemma(state, dilemma, choiceId, rng) {
    if (!state || !dilemma) return { ok: false, message: 'Подію не знайдено.' };
    var r = rng || Math.random;
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var eff = (lord && DG.Dynasty && DG.Dynasty.getEffectiveStats) ? DG.Dynasty.getEffectiveStats(lord) : { leadership: 6, intrigue: 6, combat: 6 };
    var ctr = state.activeContract;

    if (choiceId === 'pay_toll') {
      var cost = Math.min(35, state.resources.gold || 0);
      state.resources.gold -= cost;
      return { ok: true, message: 'Ви сплатили ' + cost + ' зол. мита, і караван спокійно перетнув міст.' };
    }
    if (choiceId === 'intimidate_toll') {
      if ((eff.leadership || 5) + ((state.resources.fame || 0) >= 60 ? 2 : 0) >= 8 || r() < 0.55) {
        state.resources.fame += 15;
        return { ok: true, message: 'Митник злякався вашого герба й пропустив обоз безкоштовно (+15 Слави)!' };
      }
      return {
        ok: true,
        startCombat: { kind: 'bandit_patrol', category: 'human', title: 'Бій із самозваною заставою на мосту', desc: 'Митник наказав варті атакувати ваш загін!', tier: 1, isEscortAmbush: true, rewardGold: 65, rewardFood: 12, heraldryColor: '#6b3420' },
        message: 'Митник не поступився — застава взялася за зброю!'
      };
    }
    if (choiceId === 'outwit_toll') {
      if ((eff.intrigue || 5) >= 7 || r() < 0.55) {
        state.resources.gold += 20;
        return { ok: true, message: 'Хитрий маневр спрацював: ви провели обоз без мита й отримали +20 зол. подяки купця!' };
      }
      state.resources.gold = Math.max(0, (state.resources.gold || 0) - 25);
      return { ok: true, message: 'Варта помітила підступ, але вдалося відкупитися за 25 зол. без кровопролиття.' };
    }
    if (choiceId === 'fight_toll' || choiceId === 'fight_patrol') {
      return {
        ok: true,
        startCombat: {
          kind: choiceId === 'fight_patrol' ? 'house_patrol' : 'bandit_patrol',
          category: 'human',
          title: choiceId === 'fight_patrol' ? 'Сутичка з прикордонним роз\'їздом' : 'Бій із заставою на мосту',
          desc: 'Ви вирішили пробити дорогу каравану силою сталі!',
          tier: choiceId === 'fight_patrol' ? 2 : 1,
          isEscortAmbush: true,
          rewardGold: 75,
          rewardFood: 14,
          heraldryColor: '#7a2222'
        },
        message: 'Клинки оголено — бій на переправі!'
      };
    }
    if (choiceId === 'help_pilgrims') {
      state.resources.food = Math.max(0, (state.resources.food || 0) - 15);
      state.resources.fame += 30;
      if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(state, 8, 'допомога паломникам');
      return { ok: true, message: 'Паломники благословили ваш рід (-15 їжі, +30 Слави, +8 настрою Гвардії)!' };
    }
    if (choiceId === 'trade_pilgrims') {
      var mCost = Math.min(30, state.resources.gold || 0);
      state.resources.gold -= mCost;
      if (lord) lord.health = Math.min(lord.maxHealth || 100, (lord.health || 80) + 15);
      (state.roster || []).forEach(function (f) { if (f) f.hp = Math.min(f.maxHp || 70, (f.hp || 50) + 15); });
      return { ok: true, message: 'Ви придбали цілющі трави (-' + mCost + ' зол., +15 HP правителю й Гвардії).' };
    }
    if (choiceId === 'take_shortcut') {
      if ((state.resources.gold || 0) >= 25) state.resources.gold -= 25;
      if (ctr) ctr.rewardGold = (ctr.rewardGold || 140) + 45;
      return { ok: true, message: 'Скорочена стежка вивела обоз сухим шляхом — купець додає +45 зол. премії до контракту!' };
    }
    if (choiceId === 'check_smuggler') {
      state.resources.food = (state.resources.food || 0) + 20;
      return { ok: true, message: 'Ви розкусили провідника й знайшли покинуту схованку припасів (+20 їжі)!' };
    }
    if (choiceId === 'diplomatic_pass') {
      state.resources.fame += 15;
      return { ok: true, message: 'Хорунжий визнав печатку наймача й віддав честь вашому загону (+15 Слави).' };
    }
    if (choiceId === 'bribe_patrol') {
      state.resources.gold = Math.max(0, (state.resources.gold || 0) - 40);
      return { ok: true, message: 'Патруль пропустив обоз без огляду (-40 зол.).' };
    }
    if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(state, 5, 'впевнений марш');
    return { ok: true, message: 'Караван продовжив шлях без перешкод.' };
  }

  function generateContractPoolForHouse(state, house) {
    if (!house || house.isPlayer || !state || !state.world) return [];
    var castle = state.world.castles.find(function (c) { return c.houseId === house.id; });
    if (!castle) return [];
    var nowTotalDays = getTotalDays(state.date);
    var activeCrisisId = state.crisis && state.crisis.active;
    var hasRoyalCrisis = Boolean(
      activeCrisisId && house.isKing &&
      (state.world.roamingParties || []).some(function (rp) { return rp.isCrisis; })
    );
    if (!hasRoyalCrisis && typeof house._contractCooldownUntilDay === 'number' && nowTotalDays < house._contractCooldownUntilDay) {
      return [];
    }
    if (Array.isArray(house._contractPoolCache) && house._contractPoolCache.length > 0 &&
        typeof house._contractPoolDay === 'number' && (nowTotalDays - house._contractPoolDay) < 5) {
      return house._contractPoolCache.filter(function (o) {
        if (o.kind === 'clear_lair' || o.kind === 'beast_hunt' || o.kind === 'expedition_rescue' || o.kind === 'recover_heirloom') {
          return !o.targetPoiId || (state.world.pois || []).some(function (p) { return p.id === o.targetPoiId && !p.defeated; });
        }
        if (o.kind === 'hunt_party' || o.kind === 'crisis_vanguard') {
          return !o.targetRoamingId || (state.world.roamingParties || []).some(function (rp) { return rp.id === o.targetRoamingId; });
        }
        return true;
      });
    }

    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { contractPayMult: 1 };
    var deserterMult = (state.originId === 'deserters') ? 1.20 : 1.0;
    var locReg = (DG.WorldSim && DG.WorldSim.getLocationRegion) ? DG.WorldSim.getLocationRegion(state.world, castle.x, castle.y) : 'north';
    var westBorderMult = locReg === 'west' ? 1.20 : 1.0;
    var shockContractMult = (DG.WorldSim && DG.WorldSim.getCastleContractBonusMult) ? DG.WorldSim.getCastleContractBonusMult(state, castle) : 1.0;
    var diffPayMult = getDifficultyConfig(state).contractPayMult || 1.0;
    var payMult = (cMods.contractPayMult || 1) * deserterMult * westBorderMult * shockContractMult * diffPayMult;
    var dhampirHuntMult = (state.originId === 'dhampir') ? 1.30 : 1.0;
    var scaleGold = function (g) { return Math.max(30, Math.round(g * payMult)); };
    var scaleHuntGold = function (g) { return Math.max(35, Math.round(g * payMult * dhampirHuntMult)); };

    // Аналізуємо реальну економічну, військову та географічну потребу ЦЬОГО замку
    var isWinter = state.date && (state.date.month === 12 || state.date.month === 1 || state.date.month === 2);
    var hasFamineShock = Boolean(state.worldShocks && state.worldShocks.some(function (s) {
      return s && s.type === 'famine' && (s.castleId === castle.id || s.houseId === house.id);
    }));
    var isFoodScarce = hasFamineShock || (castle.foodStock != null && castle.foodStock < 65) || (isWinter && (castle.prosperity || 65) < 72);
    var isRealmWar = Boolean(state.realmDiplomacy && state.realmDiplomacy.status === 'WAR');
    var hasVendetta = Boolean(state.aiDiplomacy && Array.isArray(state.aiDiplomacy.vendettas) && state.aiDiplomacy.vendettas.some(function (v) {
      return v && (v.houseA === house.id || v.houseB === house.id);
    }));
    var isMilitaryTension = isRealmWar || hasVendetta || locReg === 'west';
    var isProsperous = Boolean(castle.isCapital || (castle.prosperity || 65) >= 72 || locReg === 'east');
    var castleHash = Math.abs(((castle.x || 5) * 41) ^ ((castle.y || 9) * 89) ^ (Math.floor(nowTotalDays / 5) * 17) ^ (String(castle.id || '').length * 29));

    var candidates = [];

    // 1. КРИЗОВИЙ АВАНГАРД (якщо триває глобальна криза)
    if (activeCrisisId) {
      var crisisTarget = (state.world.roamingParties || []).find(function (rp) { return rp.isCrisis; });
      if (crisisTarget && (house.isKing || DG.Utils.dist(crisisTarget.x, crisisTarget.y, castle.x, castle.y) <= 95)) {
        candidates.push({
          priority: 100,
          id: DG.Utils.nextId('ctr'),
          kind: 'crisis_vanguard',
          categoryLabel: 'Авангард Кризи',
          needReason: 'Глобальна криза загрожує землям Дому — терміново потрібен удар по ворожій армії.',
          employerHouseId: house.id,
          employerName: house.name,
          title: 'Передовий удар по «' + crisisTarget.name + '»',
          desc: 'Дім «' + house.name + '» призначив найвищу нагороду за розгром кризового загону «' + crisisTarget.name + '».',
          objective: 'Розбити кризовий загін «' + crisisTarget.name + '»',
          targetPoiId: null,
          targetRoamingId: crisisTarget.id,
          targetX: crisisTarget.x,
          targetY: crisisTarget.y,
          daysLimit: 24,
          daysLeft: 24,
          daysTotal: 24,
          progress: 0,
          rewardGold: scaleHuntGold(380)
        });
      }
    }

    // 2. ТЕРМІНОВИЙ ПІДВІЗ ПРОВІАНТУ (коли в замку голод, зима або порожні комори)
    if (isFoodScarce) {
      candidates.push({
        priority: 92,
        id: DG.Utils.nextId('ctr'),
        kind: 'deliver_supplies',
        categoryLabel: 'Провіант',
        needReason: hasFamineShock ? 'У цих землях лютує неврожай — гарнізону бракує зерна.' : 'Комори замку спорожніли — потрібна термінова доставка 25 одиниць їжі.',
        employerHouseId: house.id,
        employerName: house.name,
        sourceCastleId: castle.id,
        targetCastleId: castle.id,
        targetCastleName: castle.name,
        requiredFood: 25,
        title: 'Постачання хліба для «' + castle.name + '»',
        desc: 'Доставте 25 одиниць провіанту до комор замку «' + castle.name + '» (закупіть у селах або добудьте полюванням).',
        objective: 'Привезти 25 їжі у замок «' + castle.name + '»',
        targetPoiId: null,
        targetRoamingId: null,
        targetX: castle.x,
        targetY: castle.y,
        daysLimit: 18,
        daysLeft: 18,
        daysTotal: 18,
        progress: 0,
        rewardGold: scaleGold(175)
      });
    }

    // 3. ЗАЧИСТКА ЛІГВА або ПОЛЮВАННЯ НА ЗВІРА (лише якщо поруч є реальна загроза!)
    var threats = (state.world.pois || []).filter(function (p) {
      if (p.defeated) return false;
      if (!(p.type === 'lair' || p.type === 'bandit_camp' || p.type === 'orc_camp' || p.type === 'graveyard' || p.type === 'wolf_shrine')) return false;
      return DG.Utils.dist(p.x, p.y, castle.x, castle.y) <= 78;
    });
    if (threats.length > 0) {
      threats.sort(function (a, b) { return DG.Utils.dist(a.x, a.y, castle.x, castle.y) - DG.Utils.dist(b.x, b.y, castle.x, castle.y); });
      var targetPoi = threats[0];
      var distPoi = Math.round(DG.Utils.dist(targetPoi.x, targetPoi.y, castle.x, castle.y));
      var isBeast = targetPoi.type === 'lair' || targetPoi.type === 'wolf_shrine';
      var pLabel = DG.Data.POI_TYPES[targetPoi.type] ? DG.Data.POI_TYPES[targetPoi.type].label : 'Лігво';
      candidates.push({
        priority: 82 - Math.min(20, Math.floor(distPoi / 4)),
        id: DG.Utils.nextId('ctr'),
        kind: isBeast ? 'beast_hunt' : 'clear_lair',
        categoryLabel: isBeast ? 'Лови на звіра' : 'Зачистка',
        needReason: isBeast
          ? ('Хижаки з «' + targetPoi.name + '» (' + distPoi + ' кл.) нападають на худобу й лісорубів.')
          : (pLabel + ' «' + targetPoi.name + '» за ' + distPoi + ' кл. загрожує безпеці околиць.'),
        employerHouseId: house.id,
        employerName: house.name,
        title: (isBeast ? 'Полювання на тварюк: ' : ('Зачистка (' + pLabel + '): ')) + targetPoi.name,
        desc: 'Дім «' + house.name + '» наймає вашу Гвардію, щоб знищити загрозу в «' + targetPoi.name + '».',
        objective: 'Знищити «' + targetPoi.name + '»',
        targetPoiId: targetPoi.id,
        targetRoamingId: null,
        targetX: targetPoi.x,
        targetY: targetPoi.y,
        daysLimit: 20,
        daysLeft: 20,
        daysTotal: 20,
        progress: 0,
        rewardGold: scaleHuntGold(150 + (targetPoi.tier || 1) * 65)
      });
    }

    // 4. ПОЛЮВАННЯ НА РОЗБІЙНИЦЬКУ ВАТАГУ (якщо ворог реально бродить поруч)
    var nearbyHostiles = (state.world.roamingParties || []).filter(function (rp) {
      return rp.hostile && !rp.isPlayerEscort && !rp.isCrisis && DG.Utils.dist(rp.x, rp.y, castle.x, castle.y) <= 75;
    });
    if (nearbyHostiles.length > 0) {
      nearbyHostiles.sort(function (a, b) { return DG.Utils.dist(a.x, a.y, castle.x, castle.y) - DG.Utils.dist(b.x, b.y, castle.x, castle.y); });
      var bandit = nearbyHostiles[0];
      candidates.push({
        priority: 76,
        id: DG.Utils.nextId('ctr'),
        kind: 'hunt_party',
        categoryLabel: 'Полювання',
        needReason: 'Ватага «' + bandit.name + '» помічена розвідкою на дорогах цього володіння.',
        employerHouseId: house.id,
        employerName: house.name,
        title: 'Знешкодження ватаги: ' + bandit.name,
        desc: 'Перехопіть і розбийте ворожий загін «' + bandit.name + '», що грабує місцевих подорожніх.',
        objective: 'Перехопити й розбити «' + bandit.name + '»',
        targetPoiId: null,
        targetRoamingId: bandit.id,
        targetX: bandit.x,
        targetY: bandit.y,
        daysLimit: 18,
        daysLeft: 18,
        daysTotal: 18,
        progress: 0,
        rewardGold: scaleHuntGold(145)
      });
    }

    // 5. ПЕРЕХОПЛЕННЯ ВОРОЖОГО КУР'ЄРА або ПРИКОРДОННИЙ ПАТРУЛЬ (війна / ворожнеча / Західне Прикордоння)
    if (isMilitaryTension) {
      var borderVillages = (state.world.pois || []).filter(function (p) {
        return (p.type === 'village' || p.type === 'crossroads') && DG.Utils.dist(p.x, p.y, castle.x, castle.y) >= 12 && DG.Utils.dist(p.x, p.y, castle.x, castle.y) <= 68;
      });
      if (castleHash % 2 === 0 && borderVillages.length > 0) {
        var patPoi = borderVillages[castleHash % borderVillages.length];
        candidates.push({
          priority: 79,
          id: DG.Utils.nextId('ctr'),
          kind: 'border_patrol',
          categoryLabel: 'Патруль',
          needReason: isRealmWar ? 'Воєнний стан вимагає пильного контролю прикордонних шляхів.' : 'На Західному Прикордонні почастішали диверсії та контрабанда.',
          employerHouseId: house.id,
          employerName: house.name,
          title: 'Прикордонний патруль біля «' + patPoi.name + '»',
          desc: 'Проведіть військовий огляд околиць «' + patPoi.name + '» та розберіться з підозрілими особами на рубежі.',
          objective: 'Прибути з патрулем до «' + patPoi.name + '»',
          targetPoiId: patPoi.id,
          targetName: patPoi.name,
          targetRoamingId: null,
          targetX: patPoi.x,
          targetY: patPoi.y,
          daysLimit: 16,
          daysLeft: 16,
          daysTotal: 16,
          progress: 0,
          rewardGold: scaleGold(155)
        });
      } else {
        candidates.push({
          priority: 81,
          id: DG.Utils.nextId('ctr'),
          kind: 'intercept_courier',
          categoryLabel: 'Перехоплення',
          needReason: hasVendetta ? 'Ворожий Дім шле таємних гінців через ці землі.' : 'Воєнна розвідка зафіксувала ворожого зв\'язкового на тракті.',
          employerHouseId: house.id,
          employerName: house.name,
          sourceCastleId: castle.id,
          title: 'Перехоплення ворожого кур\'єра',
          desc: 'Після прийняття контракту на дорозі неподалік з\'явиться кінний ескорт ворожого гінця — наздоженіть його до втечі!',
          objective: 'Перехопити ворожого кур\'єра на карті',
          targetPoiId: null,
          targetRoamingId: null,
          targetX: castle.x,
          targetY: castle.y,
          daysLimit: 16,
          daysLeft: 16,
          daysTotal: 16,
          progress: 0,
          rewardGold: scaleGold(185)
        });
      }
    }

    // 6. ЕКСПЕДИЦІЯ / ПОШУК РЕЛІКВІЇ В РУЇНАХ (якщо поруч є давні руїни)
    var nearbyRuins = (state.world.pois || []).filter(function (p) {
      return (p.type === 'ruins' || p.type === 'camp') && DG.Utils.dist(p.x, p.y, castle.x, castle.y) <= 82;
    });
    if (nearbyRuins.length > 0 && (castleHash % 3 !== 2)) {
      var rPoi = nearbyRuins[castleHash % nearbyRuins.length];
      var isRelic = castleHash % 2 === 0;
      candidates.push({
        priority: 72,
        id: DG.Utils.nextId('ctr'),
        kind: isRelic ? 'recover_heirloom' : 'expedition_rescue',
        categoryLabel: isRelic ? 'Реліквія' : 'Порятунок',
        needReason: isRelic
          ? ('У руїнах «' + rPoi.name + '» загублено фамільну скриньку Дому «' + house.name + '».')
          : ('Розвідувальна партія Дому не повернулася з «' + rPoi.name + '».'),
        employerHouseId: house.id,
        employerName: house.name,
        title: (isRelic ? 'Пошук реліквії у «' : 'Порятунок експедиції у «') + rPoi.name + '»',
        desc: isRelic
          ? ('Дістаньтеся «' + rPoi.name + '» і поверніть загублену реліквію (або самі вирішіть її долю).')
          : ('Знайдіть зниклих слідопитів у «' + rPoi.name + '» — там можлива засідка або таємна знахідка.'),
        objective: 'Обстежити локацію «' + rPoi.name + '»',
        targetPoiId: rPoi.id,
        targetName: rPoi.name,
        targetRoamingId: null,
        targetX: rPoi.x,
        targetY: rPoi.y,
        daysLimit: 19,
        daysLeft: 19,
        daysTotal: 19,
        progress: 0,
        rewardGold: scaleGold(170)
      });
    }

    // 7. ТОРГОВИЙ КАРАВАН / СУПРОВІД ПОСЛА / ПРИДВОРНА ІНТРИГА / ДЕПЕША (контекстно, а не всі одразу!)
    var otherCastles = (state.world.castles || []).filter(function (c) {
      return c.id !== castle.id && !c.isPlayer && !c.fallenToCrisis;
    });
    if (otherCastles.length > 0) {
      otherCastles.sort(function (a, b) {
        var da = Math.abs(DG.Utils.dist(a.x, a.y, castle.x, castle.y) - 58);
        var db = Math.abs(DG.Utils.dist(b.x, b.y, castle.x, castle.y) - 58);
        return da - db;
      });
      var destCastle = otherCastles[castleHash % Math.min(3, otherCastles.length)];
      var tripDist = Math.round(DG.Utils.dist(castle.x, castle.y, destCastle.x, destCastle.y));

      // Торговий караван — переважно в заможних замках, на Східному Тракті або при нестачі товару в сусіда
      if (isProsperous || locReg === 'east' || (castleHash % 3 === 0)) {
        candidates.push({
          priority: locReg === 'east' ? 78 : 66,
          id: DG.Utils.nextId('ctr'),
          kind: 'escort_caravan',
          categoryLabel: 'Караван',
          needReason: locReg === 'east'
            ? 'Жвава торгівля Східного Тракту потребує надійної охорони обозу.'
            : ('Купці «' + castle.name + '» везуть партію товарів до «' + destCastle.name + '».'),
          employerHouseId: house.id,
          employerName: house.name,
          sourceCastleId: castle.id,
          sourceCastleName: castle.name,
          destCastleId: destCastle.id,
          destCastleName: destCastle.name,
          title: 'Охорона каравану до «' + destCastle.name + '»',
          desc: 'Супроводьте обоз дорогами до «' + destCastle.name + '» (шлях може пройти спокійно, принести дорожню дилему або бій).',
          objective: 'Доставити караван у «' + destCastle.name + '»',
          targetPoiId: null,
          targetRoamingId: null,
          targetX: destCastle.x,
          targetY: destCastle.y,
          daysLimit: Math.max(24, Math.ceil(tripDist * 0.25) + 12),
          daysLeft: Math.max(24, Math.ceil(tripDist * 0.25) + 12),
          daysTotal: Math.max(24, Math.ceil(tripDist * 0.25) + 12),
          progress: 0,
          rewardGold: scaleGold(160 + Math.round(tripDist * 1.45))
        });
      }

      // Супровід дипломата або Придворна інтрига (у столицях та багатих замках)
      var dipTarget = otherCastles[(castleHash + 1) % otherCastles.length];
      var dipDist = Math.round(DG.Utils.dist(castle.x, castle.y, dipTarget.x, dipTarget.y));
      if (castle.isCapital || isProsperous) {
        if (castleHash % 2 === 0) {
          candidates.push({
            priority: 74,
            id: DG.Utils.nextId('ctr'),
            kind: 'court_intrigue',
            categoryLabel: 'Інтрига Двору',
            needReason: 'Боржник і таємний інформатор Дому переховується в «' + dipTarget.name + '».',
            employerHouseId: house.id,
            employerName: house.name,
            sourceCastleId: castle.id,
            targetCastleId: dipTarget.id,
            targetCastleName: dipTarget.name,
            title: 'Таємне доручення в «' + dipTarget.name + '»',
            desc: 'Прибудьте до «' + dipTarget.name + '» та стягніть таємний борг або викрийте шпигуна (дипломатія, інтрига або дуель).',
            objective: 'Вирішити справу в замку «' + dipTarget.name + '»',
            targetPoiId: null,
            targetRoamingId: null,
            targetX: dipTarget.x,
            targetY: dipTarget.y,
            daysLimit: 20,
            daysLeft: 20,
            daysTotal: 20,
            progress: 0,
            rewardGold: scaleGold(165 + Math.round(dipDist * 0.9))
          });
        } else {
          candidates.push({
            priority: 73,
            id: DG.Utils.nextId('ctr'),
            kind: 'escort_envoy',
            categoryLabel: 'Посольство',
            needReason: 'Дім «' + house.name + '» відправляє важливого посланця на переговори до «' + dipTarget.name + '».',
            employerHouseId: house.id,
            employerName: house.name,
            sourceCastleId: castle.id,
            sourceCastleName: castle.name,
            destCastleId: dipTarget.id,
            destCastleName: dipTarget.name,
            title: 'Супровід дипломата до «' + dipTarget.name + '»',
            desc: 'Проведіть карету посланця трактом до «' + dipTarget.name + '» (автосупровід з динамічними подіями в дорозі).',
            objective: 'Доставити посланця в «' + dipTarget.name + '»',
            targetPoiId: null,
            targetRoamingId: null,
            targetX: dipTarget.x,
            targetY: dipTarget.y,
            daysLimit: Math.max(22, Math.ceil(dipDist * 0.25) + 12),
            daysLeft: Math.max(22, Math.ceil(dipDist * 0.25) + 12),
            daysTotal: Math.max(22, Math.ceil(dipDist * 0.25) + 12),
            progress: 0,
            rewardGold: scaleGold(175 + Math.round(dipDist * 1.35))
          });
        }
      } else if (castleHash % 2 === 1 || candidates.length < 2) {
        candidates.push({
          priority: 64,
          id: DG.Utils.nextId('ctr'),
          kind: 'deliver_dispatch',
          categoryLabel: 'Депеша',
          needReason: 'Термінова дипломатична переписка між прикордонними замками.',
          employerHouseId: house.id,
          employerName: house.name,
          sourceCastleId: castle.id,
          targetCastleId: dipTarget.id,
          targetCastleName: dipTarget.name,
          title: 'Таємна депеша до «' + dipTarget.name + '»',
          desc: 'Якнайшвидше доставте запечатаного листа лорду замку «' + dipTarget.name + '».',
          objective: 'Прибути в замок «' + dipTarget.name + '»',
          targetPoiId: null,
          targetRoamingId: null,
          targetX: dipTarget.x,
          targetY: dipTarget.y,
          daysLimit: 16,
          daysLeft: 16,
          daysTotal: 16,
          progress: 0,
          rewardGold: scaleGold(125 + Math.round(dipDist * 0.95))
        });
      }
    }

    // Відбираємо 2–3 найактуальніших контракти, унікальних за типом, щоб замки реально відрізнялися
    candidates.sort(function (a, b) { return (b.priority || 0) - (a.priority || 0); });
    var picked = [];
    var seenKinds = {};
    var maxOffers = (castleHash % 2 === 0 || activeCrisisId || isMilitaryTension) ? 3 : 2;
    for (var ci = 0; ci < candidates.length && picked.length < maxOffers; ci++) {
      var cand = candidates[ci];
      if (seenKinds[cand.kind]) continue;
      seenKinds[cand.kind] = true;
      picked.push(cand);
    }

    house._contractPoolCache = picked;
    house._contractPoolDay = nowTotalDays;
    return picked;
  }

  function generateContractForHouse(state, house) {
    var pool = generateContractPoolForHouse(state, house);
    return pool.length ? pool[0] : null;
  }

  function acceptContract(state, offer) {
    if (!state || !offer) return { ok: false, message: 'Невірний контракт.' };
    if (state.activeContract) {
      return { ok: false, message: 'У вас уже є активний контракт! Завершіть або розірвіть його.' };
    }

    var ctr = JSON.parse(JSON.stringify(offer));
    ctr.daysTotal = ctr.daysLimit || 20;
    ctr.daysLeft = ctr.daysTotal;
    ctr.progress = 0;
    ctr.acceptedYear = state.date ? state.date.year : 1142;

    if (ctr.kind === 'escort_caravan' || ctr.kind === 'escort_envoy') {
      var src = (state.world.castles || []).find(function (c) { return c.id === ctr.sourceCastleId; }) ||
        getCastleAtTile(state.world, state.party.tileX, state.party.tileY) || state.world.castles[0];
      var dst = (state.world.castles || []).find(function (c) { return c.id === ctr.destCastleId; }) ||
        state.world.castles.find(function (c) { return src && c.id !== src.id; }) || src;
      var roadPath = findRoadPath(state.world, { x: src.x, y: src.y }, { x: dst.x, y: dst.y });
      if (roadPath.length > 1) roadPath.shift();
      var empHouse = (state.houses || []).find(function (h) { return h.id === ctr.employerHouseId; });
      var escortPlan = rollEscortJourneyPlan(state, Math.random);

      var caravanRp = createRoamingParty({
        kind: 'trade_caravan',
        name: (ctr.kind === 'escort_envoy' ? 'Карета Посланця («' : 'Охоронюваний караван («') + dst.name + '»)',
        houseId: ctr.employerHouseId,
        heraldryColor: (empHouse && empHouse.heraldry && empHouse.heraldry.primary) || '#8a6d3b',
        tier: 1,
        x: src.x,
        y: src.y,
        homeCastleId: src.id,
        destCastleId: dst.id,
        targetX: dst.x,
        targetY: dst.y,
        speed: ctr.kind === 'escort_envoy' ? 76 : 68,
        state: 'escort',
        isPlayerEscort: true,
        escortPlan: escortPlan.outcome,
        escortTriggerProgress: escortPlan.triggerProgress,
        escortEventResolved: false,
        ambushTriggered: false,
        escortArrived: false,
        path: roadPath,
        initialPathLen: Math.max(1, roadPath.length),
        _pathGoalX: dst.x,
        _pathGoalY: dst.y,
        cargoGold: 60,
        cargoFood: 35
      });

      state.world.roamingParties.push(caravanRp);
      state.party.tileX = src.x;
      state.party.tileY = src.y;
      state.party.px = src.x * state.world.tileSize + state.world.tileSize * 0.5;
      state.party.py = src.y * state.world.tileSize + state.world.tileSize * 0.5;
      state.party.path = [];
      state.party.pursuitTargetId = null;
      state.party.pendingCastleId = null;
      state.party.pendingPoiId = null;
      state.party.escortRoamingId = caravanRp.id;
      state.paused = false;

      ctr.escortRoamingId = caravanRp.id;
      ctr.escortPlan = escortPlan.outcome;
      ctr.targetX = dst.x;
      ctr.targetY = dst.y;
    } else if (ctr.kind === 'intercept_courier') {
      // Створюємо реального ворожого кур'єра на карті неподалік від замку
      var srcC = (state.world.castles || []).find(function (c) { return c.id === ctr.sourceCastleId; }) || state.world.castles[0];
      var sx = srcC ? srcC.x : state.party.tileX;
      var sy = srcC ? srcC.y : state.party.tileY;
      var spawnTile = findNearestPassableTile(state.world, sx + DG.Utils.randInt(-16, 16), sy + DG.Utils.randInt(-14, 14), 18) || { x: sx + 4, y: sy + 4 };
      var courierRp = createRoamingParty({
        kind: 'bandit_scout',
        category: 'human',
        name: 'Ворожий таємний кур\'єр',
        hostile: true,
        heraldryColor: '#5c1f2e',
        tier: 2,
        x: spawnTile.x,
        y: spawnTile.y,
        speed: 62,
        rewardGold: 55
      });
      state.world.roamingParties.push(courierRp);
      ctr.targetRoamingId = courierRp.id;
      ctr.targetX = courierRp.x;
      ctr.targetY = courierRp.y;
      if (state.fog && state.fog.enabled) revealFogAround(state, courierRp.x, courierRp.y, 2);
    }

    state.activeContract = ctr;
    if (DG.LivingStory && DG.LivingStory.setPinnedObjective) {
      DG.LivingStory.setPinnedObjective(state, 'contract');
    }
    var empCacheH = (state.houses || []).find(function (h) { return h.id === ctr.employerHouseId; });
    if (empCacheH && Array.isArray(empCacheH._contractPoolCache)) {
      empCacheH._contractPoolCache = empCacheH._contractPoolCache.filter(function (o) { return o.id !== offer.id; });
    }
    DG.Dynasty.addEventLog(state, '§ Укладено контракт із Домом «' + ctr.employerName + '»: ' + ctr.title + ' (+' + ctr.rewardGold + ' зол.).', 'dynasty');
    return { ok: true, contract: ctr };
  }

  function breakActiveContract(state, isExpired) {
    if (!state || !state.activeContract) return { ok: false, message: 'Немає активного контракту.' };
    var ctr = state.activeContract;
    if (state.party && state.party.escortRoamingId) {
      var eId = state.party.escortRoamingId;
      state.party.escortRoamingId = null;
      if (state.world && Array.isArray(state.world.roamingParties)) {
        state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== eId && !rp.isPlayerEscort; });
      }
    }
    var emp = (state.houses || []).find(function (h) { return h.id === ctr.employerHouseId; });
    var relPen = isExpired ? -14 : -10;
    if (emp && !emp.isPlayer) {
      emp.relation = DG.Utils.clamp((emp.relation || 0) + relPen, -100, 100);
    }
    state.resources.fame = Math.max(0, (state.resources.fame || 0) - 8);
    state.activeContract = null;
    var msg = (isExpired ? '◈ Термін контракту «' : '✕ Розірвано контракт «') + ctr.title + '» (' + relPen + ' стосунків, -8 Слави).';
    DG.Dynasty.addEventLog(state, msg, 'danger');
    return { ok: true, message: msg };
  }

  function finishGenericContract(state, ctr, customMsg, bonusGold, bonusFame, relBase) {
    var gold = (ctr.rewardGold || 100) + (bonusGold || 0);
    state.resources.gold += gold;
    state.resources.fame += (12 + (bonusFame || 0));
    var cMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { relationGainMult: 1 };
    var relGain = Math.round((relBase || 10) * (cMods.relationGainMult || 1));
    var emp = (state.houses || []).find(function (h) { return h.id === ctr.employerHouseId; });
    if (emp && !emp.isPlayer) emp.relation = DG.Utils.clamp((emp.relation || 0) + relGain, -100, 100);

    var done = Object.assign({}, ctr, { rewardGold: gold });
    markContractCompleted(state, done);
    state.activeContract = null;
    var msg = customMsg || ('§ Контракт «' + ctr.title + '» виконано! +' + gold + ' зол., +' + relGain + ' стосунків.');
    DG.Dynasty.addEventLog(state, msg, 'dynasty');
    return { completed: true, contract: done, message: msg };
  }

  function completeDeliverDispatch(state, castle) {
    if (!state || !castle || !state.activeContract) return { completed: false };
    var ctr = state.activeContract;

    if (ctr.kind === 'deliver_dispatch' && ctr.targetCastleId === castle.id) {
      return finishGenericContract(state, ctr, '§ Депешу доставлено в замок «' + castle.name + '»! +' + (ctr.rewardGold || 90) + ' зол.', 0, 0, 10);
    }

    if (ctr.kind === 'deliver_supplies' && ctr.targetCastleId === castle.id) {
      var reqFood = ctr.requiredFood || 25;
      if ((state.resources.food || 0) < reqFood) {
        return { completed: false, hint: 'Для здачі контракту в «' + castle.name + '» потрібно мати при собі щонайменше ' + reqFood + ' їжі.' };
      }
      state.resources.food -= reqFood;
      castle.foodStock = Math.min(200, (castle.foodStock || 40) + reqFood);
      return finishGenericContract(state, ctr, '❧ Провіант (' + reqFood + ' їжі) доставлено до «' + castle.name + '»! Отримано +' + (ctr.rewardGold || 175) + ' зол., +15 стосунків!', 0, 10, 15);
    }

    if (ctr.kind === 'court_intrigue' && ctr.targetCastleId === castle.id) {
      return {
        completed: false,
        interactiveEvent: {
          kind: 'court_intrigue',
          contractId: ctr.id,
          title: 'Таємна справа у «' + castle.name + '»',
          npc: { name: 'Боржник-Шпигун', title: 'Розшукувана особа при дворі', gender: 'male', age: 42, npcPortraitKey: 'npc_spy' },
          desc: 'У бічній галереї «' + castle.name + '» ви знаходите людину, яку розшукує Дім «' + ctr.employerName + '». Він пропонує відкуп золотом, якщо ви відпустите його тихо.',
          choices: [
            { id: 'ctr_intrigue_enforce', label: 'Примусити сплатити борг і виконати наказ наймача', hint: 'Повна нагорода контракту (+' + ctr.rewardGold + ' зол., +12 стосунків)' },
            { id: 'ctr_intrigue_blackmail', label: 'Взяти таємний відкуп (+90 зол.) і скласти хибний звіт (Інтрига)', hint: 'Більше золота (+90 зол.), але ризик репутації (-8 Слави)' },
            { id: 'ctr_intrigue_duel', label: 'Заарештувати його збройною силою!', hint: 'Тактичний бій з його охоронцями + трофеї' }
          ]
        }
      };
    }

    return { completed: false };
  }

  function checkContractPoiArrival(state, poi) {
    if (!state || !poi || !state.activeContract) return null;
    var ctr = state.activeContract;
    if (ctr.targetPoiId !== poi.id) return null;

    if (ctr.kind === 'border_patrol') {
      return {
        kind: 'border_patrol',
        contractId: ctr.id,
        title: 'Прикордонний огляд біля «' + poi.name + '»',
        npc: { name: 'Десятник варти', title: 'Місцевий оповісник рубежу', gender: 'male', age: 35, npcPortraitKey: 'npc_scout' },
        desc: 'Ваш загін прибув на рубіж біля «' + poi.name + '». За старими кущами ви помічаєте контрабандистів із возами зброї, що ховаються від дозору.',
        choices: [
          { id: 'ctr_patrol_seize', label: 'Оточити контрабандистів і конфіскувати зброю без бою (Лідерство)', hint: 'Завершує контракт +25 Слави та +20 їжі' },
          { id: 'ctr_patrol_bribe', label: 'Відпустити їх за хабар (+85 зол.) і доповісти, що кордон чистий', hint: '+85 зол. зверху контракту, -10 Слави' },
          { id: 'ctr_patrol_fight', label: 'Атакувати контрабандистів і розбити їх у бою!', hint: 'Тактичний бій + повна нагорода контракту та лут' }
        ]
      };
    }

    if (ctr.kind === 'recover_heirloom' || ctr.kind === 'expedition_rescue') {
      var isRelic = ctr.kind === 'recover_heirloom';
      return {
        kind: ctr.kind,
        contractId: ctr.id,
        title: (isRelic ? 'Сховок реліквії у «' : 'Зникла експедиція у «') + poi.name + '»',
        npc: { name: isRelic ? 'Старий шукач' : 'Поранений слідопит', title: 'Знайдений серед руїн', gender: 'male', age: 39, npcPortraitKey: 'npc_hunter' },
        desc: isRelic
          ? ('Серед завалених склепінь «' + poi.name + '» ви знаходите фамільну скриньку Дому «' + ctr.employerName + '» — але вихід уже оточують мародери!')
          : ('Ви знайшли вцілілих слідопитів у підвалі «' + poi.name + '». Вони поранені, а зовні нишпорить зграя хижаків.'),
        choices: [
          { id: 'ctr_ruin_stealth', label: 'Вивести людей і скриньку потайним ходом (Інтрига / обережність)', hint: 'Завершує контракт без бою (+' + ctr.rewardGold + ' зол., +20 Слави)' },
          { id: 'ctr_ruin_fight', label: 'Пробитися через засідку з мечами наголо!', hint: 'Тактичний бій + подвійна слава й трофеї' }
        ]
      };
    }
    return null;
  }

  function resolveContractEvent(state, ev, choiceId) {
    if (!state || !ev || !state.activeContract) return { ok: false, message: 'Контракт більше не активний.' };
    var ctr = state.activeContract;

    if (choiceId === 'ctr_intrigue_enforce') {
      return Object.assign({ ok: true }, finishGenericContract(state, ctr, '§ Борг стягнуто, справу Дому «' + ctr.employerName + '» завершено (+' + ctr.rewardGold + ' зол., +12 стосунків)!', 0, 15, 12));
    }
    if (choiceId === 'ctr_intrigue_blackmail') {
      state.resources.fame = Math.max(0, (state.resources.fame || 0) - 8);
      return Object.assign({ ok: true }, finishGenericContract(state, ctr, '❖ Ви забрали таємний відкуп і здали звіт (+' + (ctr.rewardGold + 90) + ' зол., -8 Слави).', 90, -8, 4));
    }
    if (choiceId === 'ctr_patrol_seize') {
      state.resources.food = (state.resources.food || 0) + 20;
      return Object.assign({ ok: true }, finishGenericContract(state, ctr, '★ Контрабандистів роззброєно без кровопролиття! Контракт виконано (+' + ctr.rewardGold + ' зол., +25 Слави, +20 їжі)!', 0, 25, 14));
    }
    if (choiceId === 'ctr_patrol_bribe') {
      state.resources.fame = Math.max(0, (state.resources.fame || 0) - 10);
      return Object.assign({ ok: true }, finishGenericContract(state, ctr, '◈ Патруль закрито з таємним зиском (+' + (ctr.rewardGold + 85) + ' зол., -10 Слави).', 85, -10, 6));
    }
    if (choiceId === 'ctr_ruin_stealth') {
      return Object.assign({ ok: true }, finishGenericContract(state, ctr, '★ Ви успішно вивели все цінне потайним ходом (+' + ctr.rewardGold + ' зол., +20 Слави)!', 0, 20, 14));
    }
    // Бойові варіанти (ctr_intrigue_duel, ctr_patrol_fight, ctr_ruin_fight)
    var isBeastFight = ev.kind === 'expedition_rescue';
    return {
      ok: true,
      startCombat: {
        kind: isBeastFight ? 'lair' : 'bandit_patrol',
        category: isBeastFight ? 'beast' : 'human',
        title: ev.title,
        desc: 'Ви вирішили завершити контракт силою сталі!',
        tier: 2,
        poiId: ctr.targetPoiId || null,
        isContractEventCombat: true,
        rewardGold: 55,
        rewardFood: 14,
        heraldryColor: '#692222'
      },
      message: 'Починається тактичний бій за контрактом!'
    };
  }

  function runAStarRaw(w, h, start, goal, costAtIdxFn, cardinalOnly) {
    var total = w * h;
    var startIdx = start.y * w + start.x;
    var goalIdx = goal.y * w + goal.x;

    var gScore = new Float32Array(total);
    var fScore = new Float32Array(total);
    var cameFrom = new Int32Array(total);
    var stateFlag = new Uint8Array(total);

    for (var i = 0; i < total; i++) {
      gScore[i] = 1e9;
      fScore[i] = 1e9;
      cameFrom[i] = -1;
    }

    gScore[startIdx] = 0;
    fScore[startIdx] = Math.hypot(goal.x - start.x, goal.y - start.y);

    var heap = [startIdx];
    stateFlag[startIdx] = 1;

    function heapPush(node) {
      heap.push(node);
      var idx = heap.length - 1;
      while (idx > 0) {
        var parent = (idx - 1) >> 1;
        if (fScore[heap[parent]] <= fScore[heap[idx]]) break;
        var tmp = heap[parent];
        heap[parent] = heap[idx];
        heap[idx] = tmp;
        idx = parent;
      }
    }

    function heapPop() {
      var top = heap[0];
      var last = heap.pop();
      if (heap.length > 0) {
        heap[0] = last;
        var idx = 0;
        var len = heap.length;
        while (true) {
          var left = idx * 2 + 1;
          var right = idx * 2 + 2;
          var smallest = idx;
          if (left < len && fScore[heap[left]] < fScore[heap[smallest]]) smallest = left;
          if (right < len && fScore[heap[right]] < fScore[heap[smallest]]) smallest = right;
          if (smallest === idx) break;
          var tmp = heap[idx];
          heap[idx] = heap[smallest];
          heap[smallest] = tmp;
          idx = smallest;
        }
      }
      return top;
    }

    var dirs = cardinalOnly
      ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

    var iterations = 0;
    while (heap.length > 0 && iterations < 80000) {
      iterations += 1;
      var current = heapPop();
      if (stateFlag[current] === 2) continue;
      stateFlag[current] = 2;

      if (current === goalIdx) {
        var result = [];
        var c = current;
        while (c !== -1) {
          result.push({ x: c % w, y: Math.floor(c / w) });
          c = cameFrom[c];
        }
        result.reverse();
        return result;
      }

      var cx = current % w;
      var cy = Math.floor(current / w);

      for (var d = 0; d < dirs.length; d++) {
        var nx = cx + dirs[d][0];
        var ny = cy + dirs[d][1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        var nIdx = ny * w + nx;
        if (stateFlag[nIdx] === 2) continue;

        var stepCost = costAtIdxFn(nIdx);
        if (stepCost >= 900) continue;

        if (dirs[d][0] !== 0 && dirs[d][1] !== 0) {
          var sideA = costAtIdxFn(cy * w + nx);
          var sideB = costAtIdxFn(ny * w + cx);
          if (sideA >= 900 && sideB >= 900) continue;
          stepCost *= 1.414;
        }

        var tentativeG = gScore[current] + stepCost;
        if (tentativeG < gScore[nIdx]) {
          cameFrom[nIdx] = current;
          gScore[nIdx] = tentativeG;
          fScore[nIdx] = tentativeG + Math.hypot(goal.x - nx, goal.y - ny) * 0.6;
          stateFlag[nIdx] = 1;
          heapPush(nIdx);
        }
      }
    }
    return null;
  }

  function findNearestPassableTile(world, tx, ty, maxRadius) {
    tx = DG.Utils.clamp(tx, 0, world.width - 1);
    ty = DG.Utils.clamp(ty, 0, world.height - 1);
    var t = DG.Data.TERRAIN[getTile(world, tx, ty)];
    if (t && t.passable) return { x: tx, y: ty };

    var lim = typeof maxRadius === 'number' && maxRadius > 0 ? maxRadius : 20;
    for (var rad = 1; rad <= lim; rad++) {
      for (var dy = -rad; dy <= rad; dy++) {
        for (var dx = -rad; dx <= rad; dx++) {
          var nx = tx + dx;
          var ny = ty + dy;
          if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
          var nt = DG.Data.TERRAIN[getTile(world, nx, ny)];
          if (nt && nt.passable) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  function findPath(world, startTile, goalTile) {
    var goal = findNearestPassableTile(world, goalTile.x, goalTile.y);
    if (!goal) return [];
    if (startTile.x === goal.x && startTile.y === goal.y) return [];

    var path = runAStarRaw(world.width, world.height, startTile, goal, function (idx) {
      var code = world.tilesStr.charAt(idx);
      var tId = DG.Data.CODE_TO_TILE[code];
      var info = DG.Data.TERRAIN[tId];
      return info && info.passable ? info.pathCost : 999;
    }, false);
    return path || [];
  }

  function findRoadPath(world, startTile, goalTile) {
    var goal = findNearestPassableTile(world, goalTile.x, goalTile.y);
    if (!goal) return [];
    if (startTile.x === goal.x && startTile.y === goal.y) return [];

    var path = runAStarRaw(world.width, world.height, startTile, goal, function (idx) {
      var code = world.tilesStr.charAt(idx);
      var tId = DG.Data.CODE_TO_TILE[code];
      var info = DG.Data.TERRAIN[tId];
      if (!info || !info.passable) return 999;
      if (tId === 'STONE_ROAD') return 0.22;
      if (tId === 'ROAD' || tId === 'BRIDGE') return 0.28;
      if (tId === 'PLAINS') return 14.0;
      if (tId === 'FOREST') return 24.0;
      if (tId === 'SWAMP') return 38.0;
      return 18.0;
    }, false);
    return path || findPath(world, startTile, goal);
  }

  function estimateTrip(world, path) {
    if (!path || path.length <= 1) return { days: 0, food: 0 };
    var days = 0;
    var food = 0;
    for (var i = 1; i < path.length; i++) {
      var prev = path[i - 1];
      var cur = path[i];
      var distTiles = (prev.x !== cur.x && prev.y !== cur.y) ? 1.414 : 1.0;
      var tId = getTile(world, cur.x, cur.y);
      var tInfo = DG.Data.TERRAIN[tId] || DG.Data.TERRAIN.PLAINS;
      var stepDays = (distTiles * DAYS_PER_TILE_BASE) / (tInfo.speedMult || 1);
      days += stepDays;
      food += stepDays * FOOD_PER_TRAVEL_DAY * (tInfo.foodMult || 1);
    }
    return {
      days: Math.max(1, Math.round(days)),
      food: Math.max(1, Math.ceil(food))
    };
  }

  function addFood(state, amount) {
    if (!state || !state.resources) return 0;
    var maxFood = state.resources.maxFood || DEFAULT_MAX_FOOD;
    var before = state.resources.food;
    state.resources.food = DG.Utils.clamp(before + amount, 0, maxFood);
    return state.resources.food - before;
  }

  function addBlood(state, amount) {
    if (!state || !state.resources) return 0;
    var maxB = state.resources.maxBlood || 200;
    var before = typeof state.resources.blood === 'number' ? state.resources.blood : 0;
    state.resources.blood = DG.Utils.clamp(before + amount, 0, maxB);
    return state.resources.blood - before;
  }

  function launchWildBeastHunt(state) {
    if (!state || !state.world || !state.party) return null;
    var curTile = getTile(state.world, state.party.tileX, state.party.tileY);
    var isHills = curTile === 'MOUNTAIN';
    return {
      kind: 'wolf_hunt',
      title: isHills ? 'Полювання Зграї в гірських ущелинах' : 'Дике полювання Зграї в хащах',
      tier: 1 + Math.min(2, Math.floor((state.resources.fame || 20) / 140)),
      heraldryColor: '#4e5d38',
      isWildHunt: true
    };
  }

  function paintHouseDomain(world, cx, cy, radius, house) {
    if (!world || !world.ownerStr || !house) return;
    var ownerArr = world.ownerStr.split('');
    var newChar = idxToOwnerChar(house.index);
    for (var dy = -radius; dy <= radius; dy++) {
      for (var dx = -radius; dx <= radius; dx++) {
        var nx = cx + dx;
        var ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
        if (dx * dx + dy * dy > radius * radius) continue;
        var idx = ny * world.width + nx;
        if (ownerArr[idx] !== '_') {
          ownerArr[idx] = newChar;
        }
      }
    }
    world.ownerStr = ownerArr.join('');
  }

  function transferCastleOwnership(state, castleId, newHouseId) {
    if (!state || !state.world) return false;
    var castle = (state.world.castles || []).find(function (c) { return c.id === castleId; });
    var newHouse = state.houses.find(function (h) { return h.id === newHouseId; });
    if (!castle || !newHouse) return false;

    var oldHouse = state.houses.find(function (h) { return h.id === castle.houseId; });
    castle.houseId = newHouse.id;
    castle.isPlayer = Boolean(newHouse.isPlayer);
    castle.kingdomId = newHouse.kingdomId || castle.kingdomId;
    castle.kingdomIndex = newHouse.kingdomIndex >= 0 ? newHouse.kingdomIndex : castle.kingdomIndex;

    if (newHouse.isLandless || !newHouse.castleId) {
      newHouse.isLandless = false;
      newHouse.castleId = castle.id;
      newHouse.castleName = castle.name;
      newHouse.kingdomId = castle.kingdomId;
      newHouse.kingdomIndex = castle.kingdomIndex;
    }
    if (newHouse.titleType === 'Вільний загін' || newHouse.titleType === 'Баронство') {
      newHouse.titleType = 'Графство';
    }
    if (newHouse.isPlayer && state.dynasty) {
      var lord = state.characters[state.dynasty.currentLordId];
      if (lord) lord.hasCrown = true;
      if (DG.Roster) DG.Roster.syncLordFighter(state);
      revealFogAround(state, castle.x, castle.y, 28);
    }

    if (oldHouse && !oldHouse.isPlayer) {
      var remainingCastle = state.world.castles.find(function (c) { return c.houseId === oldHouse.id; });
      if (!remainingCastle) {
        oldHouse.castleId = null;
        oldHouse.isLandless = true;
      }
    }

    paintHouseDomain(state.world, castle.x, castle.y, 22, newHouse);

    // Передаємо найближче село колишнього власника біля замку
    (state.world.pois || []).forEach(function (poi) {
      if (poi.type === 'village' && oldHouse && poi.houseId === oldHouse.id && DG.Utils.dist(poi.x, poi.y, castle.x, castle.y) <= 42) {
        transferVillageOwnership(state, poi.id, newHouse.id);
      }
    });

    DG.Dynasty.addEventLog(state, '⚑ Замок «' + castle.name + '» перейшов під прапор Дому «' + newHouse.name + '»!', 'dynasty');
    return true;
  }

  function transferVillageOwnership(state, poiId, newHouseId) {
    var world = state.world;
    var poi = (world.pois || []).find(function (p) { return p.id === poiId; });
    var newHouse = state.houses.find(function (h) { return h.id === newHouseId; });
    if (!poi || !newHouse) return false;

    poi.houseId = newHouse.id;
    poi.underThreat = false;
    poi.raidedMonths = 0;

    var ownerArr = world.ownerStr.split('');
    var newChar = idxToOwnerChar(newHouse.index);
    var radius = 13;
    for (var dy = -radius; dy <= radius; dy++) {
      for (var dx = -radius; dx <= radius; dx++) {
        var nx = poi.x + dx;
        var ny = poi.y + dy;
        if (nx < 0 || ny < 0 || nx >= world.width || ny >= world.height) continue;
        if (dx * dx + dy * dy > radius * radius) continue;
        var idx = ny * world.width + nx;
        if (ownerArr[idx] !== '_' && (newHouse.kingdomIndex < 0 || world.kingdomStr.charAt(idx) === String(newHouse.kingdomIndex))) {
          ownerArr[idx] = newChar;
        }
      }
    }
    world.ownerStr = ownerArr.join('');
    return true;
  }

  function getCastleAtTile(world, tx, ty) {
    return world.castles.find(function (c) {
      return Math.abs(c.x - tx) <= 2 && Math.abs(c.y - ty) <= 2;
    }) || null;
  }

  function getPoiAtTile(world, tx, ty) {
    if (!world || !Array.isArray(world.pois)) return null;
    return world.pois.find(function (p) {
      return Math.abs(p.x - tx) <= 1 && Math.abs(p.y - ty) <= 1;
    }) || null;
  }

  function getHouseForTile(state, tx, ty) {
    if (!state || !state.world) return null;
    var oIdx = getOwnerIdx(state.world, tx, ty);
    if (oIdx < 0) return null;
    return state.houses[oIdx] || null;
  }

  function getKingdomForTile(state, tx, ty) {
    if (!state || !state.world) return null;
    var kIdx = getKingdomIdx(state.world, tx, ty);
    if (kIdx < 0) return null;
    return (state.kingdoms && state.kingdoms[kIdx]) || null;
  }

  function isAtHomeCastle(state) {
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    if (!playerHouse || playerHouse.isLandless || !playerHouse.castleId) return false;
    var home = state.world.castles.find(function (c) { return c.id === playerHouse.castleId; });
    if (!home) return false;
    return Math.abs(state.party.tileX - home.x) <= 2 && Math.abs(state.party.tileY - home.y) <= 2;
  }

  function isGoodHuntingTile(world, tx, ty) {
    if (!world) return false;
    var cur = getTile(world, tx, ty);
    if (cur === 'FOREST' || cur === 'SWAMP') return true;
    for (var dy = -2; dy <= 2; dy++) {
      for (var dx = -2; dx <= 2; dx++) {
        var t = getTile(world, tx + dx, ty + dy);
        if (t === 'WATER' || t === 'FOREST') return true;
      }
    }
    return false;
  }

  function toggleCampMode(state) {
    if (!state || !state.party) return { ok: false, message: 'Немає стану загону.' };
    if (state.party.escortRoamingId) {
      return { ok: false, message: 'Неможливо розбити табір під час автосупроводу каравану!' };
    }
    state.party.camping = !state.party.camping;
    if (state.party.camping) {
      state.party.path = [];
      state.party.pursuitTargetId = null;
      state.party.pendingCastleId = null;
      state.party.pendingPoiId = null;
      state.party.pendingRoamingId = null;
      state.paused = false;
      var goodHunt = isGoodHuntingTile(state.world, state.party.tileX, state.party.tileY);
      var msg = goodHunt
        ? '▲ Розбито табір біля дикої місцевості! Мисливці здобувають дичину (+3–5 їжі/д), броня й рани заліковуються вдвічі швидше, платня -25%.'
        : '▲ Розбито польовий табір! Бійці самі фуражують (+1–2 їжі/д) і швидше відновлюються (-25% платні).';
      DG.Dynasty.addEventLog(state, msg, 'good');
      return { ok: true, camping: true, goodHunt: goodHunt, message: msg };
    }
    DG.Dynasty.addEventLog(state, 'Табір згорнуто — загін готовий до маршу.', 'normal');
    return { ok: true, camping: false, message: 'Табір згорнуто.' };
  }

  function handleVampireBloodStarvation(state, lord, isTraveling, rng) {
    var pool = (state.roster || []).concat(state.reserve || []).filter(function (f) {
      return f && !f.isLord && !f.isVampire && f.curse !== 'vampire' &&
        !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal;
    });
    if (pool.length > 0) {
      var enslaved = pool.filter(function (f) { return f.isSlave || f.isThrall; });
      var victim = enslaved.length > 0 ? enslaved[0] : pool[Math.floor((rng || Math.random)() * pool.length) % pool.length];
      addBlood(state, 24);
      victim.weaknessDays = Math.max(victim.weaknessDays || 0, 3);
      victim.hp = Math.max(8, (victim.hp || 50) - 10);
      lord.bloodTorpor = false;
      if (DG.Roster && DG.Roster.adjustSatisfaction) {
        DG.Roster.adjustSatisfaction(state, -8, 'Укус у таборі');
      }
      var vAcc = (DG.Utils && DG.Utils.declineNameAcc) ? DG.Utils.declineNameAcc(victim.name) : victim.name;
      DG.Dynasty.addEventLog(state, '◆ Невгамовна Спрага Крові! Знесилений владика впився в шию ' + vAcc + ' (+24 Крові, жертва ослаблена на 3 дні, -8 моралі).', 'danger');
      return;
    }

    lord.bloodTorpor = true;
    lord.health = Math.max(1, lord.health - (isTraveling ? 4 : 2));
    state.resources.fame = Math.max(0, state.resources.fame - 1);
    if (state.date.day % 2 === 1) {
      DG.Dynasty.addEventLog(state, '◆ Кривавий торпор! Безсмертний правитель знесилений без Крові (-45% характеристик, лікування в поході заблоковано).', 'danger');
    }
  }

  function advanceDay(state, isTraveling, foodMult, rng) {
    var r = rng || Math.random;
    var lord = state.characters[state.dynasty.currentLordId];
    if (!lord || !lord.isAlive || state.pendingSuccession) return;

    // Щоденна платня найманцям
    var wages = DG.Roster ? DG.Roster.getDailyWages(state) : 0;
    if (wages > 0) {
      if (state.resources.gold >= wages) {
        state.resources.gold -= wages;
      } else {
        state.resources.gold = 0;
        if (DG.Roster && DG.Roster.adjustSatisfaction) {
          DG.Roster.adjustSatisfaction(state, -8, 'затримка платні');
          if (DG.Roster.checkSatisfactionMutiny) {
            DG.Roster.checkSatisfactionMutiny(state, r);
          }
        }
        if (state.date.day % 4 === 1) {
          state.resources.fame = Math.max(0, state.resources.fame - 1);
          DG.Dynasty.addEventLog(state, 'Бракує золота на платню найманцям! Задоволення та бойовий дух падають.', 'danger');
        }
      }
    }

    // Витрата провіанту або Крові залежно від походження, переродження та пори року
    var seasonMod = getSeasonModifiers(state);
    var usesBlood = Boolean(state.originId === 'vampire' || (lord && (lord.curse === 'vampire' || lord.isVampire || lord.specialClass === 'vampire')));
    var fMult = (typeof foodMult === 'number' ? foodMult : 1.0) * (seasonMod.foodMult || 1.0);
    var upkeep = DG.Roster ? DG.Roster.getDailyFoodUpkeep(state) : FOOD_PER_TRAVEL_DAY;

    if (usesBlood) {
      var vampCount = (state.roster || []).filter(function (u) { return u && (u.isVampire || u.curse === 'vampire'); }).length;
      var livingMercCount = (state.roster || []).concat(state.reserve || []).filter(function (u) {
        return u && !u.isVampire && u.curse !== 'vampire' && !u.isThrall && !u.isZombie && !u.isUndead;
      }).length;
      var bloodNeed = Math.max(2, 1 + vampCount * 2 + Math.ceil(livingMercCount * 0.5));
      if (isTraveling) {
        if ((state.resources.blood || 0) >= bloodNeed) {
          state.resources.blood -= bloodNeed;
          lord.bloodTorpor = false;
        } else {
          state.resources.blood = 0;
          handleVampireBloodStarvation(state, lord, true, r);
        }
      } else if (state.party && state.party.camping) {
        var campBloodCost = Math.max(1, Math.floor(bloodNeed * 0.5));
        if ((state.resources.blood || 0) >= campBloodCost) state.resources.blood -= campBloodCost;
        var bGain = isGoodHuntingTile(state.world, state.party.tileX, state.party.tileY) ? DG.Utils.randInt(3, 6, r) : DG.Utils.randInt(2, 4, r);
        addBlood(state, bGain);
        if ((state.resources.blood || 0) > 0) lord.bloodTorpor = false;
      } else if (isAtHomeCastle(state)) {
        if ((state.resources.blood || 0) > 0) lord.bloodTorpor = false;
      } else {
        var idleBloodCost = Math.max(1, Math.floor(bloodNeed * 0.5));
        if ((state.resources.blood || 0) >= idleBloodCost) {
          state.resources.blood -= idleBloodCost;
          lord.bloodTorpor = false;
        } else {
          state.resources.blood = 0;
          handleVampireBloodStarvation(state, lord, false, r);
        }
      }
    }

    if (isTraveling) {
      if (DG.Roster && DG.Roster.healWarbandDaily) {
        DG.Roster.healWarbandDaily(state, true);
      }
      if (!usesBlood) {
        state.party.foodAccumulator = (state.party.foodAccumulator || 0) + upkeep * fMult;
        if (state.party.foodAccumulator >= 1) {
          var take = Math.floor(state.party.foodAccumulator);
          state.party.foodAccumulator -= take;
          if (state.resources.food > 0) {
            state.resources.food = Math.max(0, state.resources.food - take);
          } else {
            lord.health = Math.max(0, lord.health - 4);
            state.resources.fame = Math.max(0, state.resources.fame - 1);
            if (state.date.day % 3 === 1) {
              DG.Dynasty.addEventLog(state, 'У загоні закінчився провіант! Воїни та правитель голодують.', 'danger');
            }
            if (lord.health <= 0) {
              DG.Dynasty.triggerLordDeath(state, lord, 'Помер від голоду й виснаження у поході');
              if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state);
              return;
            }
          }
        }
      }
      // Органічне виявлення точок знахідок і слідів іменних чудовиськ на горизонті під час мандрів
      if (state.party && Array.isArray(state.worldDiscoveries)) {
        state.worldDiscoveries.forEach(function (wd) {
          if (wd && !wd.resolved && !wd.revealed && DG.Utils.dist(state.party.tileX, state.party.tileY, wd.x, wd.y) <= 13) {
            wd.revealed = true;
            if (DG.Dynasty && DG.Dynasty.addEventLog) {
              DG.Dynasty.addEventLog(state, '✦ На горизонті помічено знахідку: «' + wd.title + '»!', 'good');
            }
          }
        });
      }
      if (state.party && Array.isArray(state.monsterHunts)) {
        state.monsterHunts.forEach(function (mh) {
          if (mh && !mh.slain && !mh.revealed && DG.Utils.dist(state.party.tileX, state.party.tileY, mh.x, mh.y) <= 10) {
            mh.revealed = true;
            if (DG.Dynasty && DG.Dynasty.addEventLog) {
              DG.Dynasty.addEventLog(state, '† Розвідники натрапили на слід чудовиська: «' + mh.name + '»!', 'danger');
            }
          }
        });
      }
      if (DG.LivingStory && typeof DG.LivingStory.evaluateAmbitionProgress === 'function') {
        DG.LivingStory.evaluateAmbitionProgress(state);
      }
      // Органічне відкриття виняткових сюжетних ліній та перероджень просто під час подорожі картою
      if (DG.LivingStory && typeof DG.LivingStory.tryTriggerMapStoryEncounter === 'function') {
        DG.LivingStory.tryTriggerMapStoryEncounter(state, r);
      }
      // Несподівані сюжетні повороти в дорозі до активної цілі (Skyrim-style)
      if (DG.LivingStory && typeof DG.LivingStory.tryTriggerQuestRoadTwist === 'function') {
        DG.LivingStory.tryTriggerQuestRoadTwist(state, r);
      }
    } else {
      var isCamping = Boolean(state.party && state.party.camping);
      var isStarvingIdle = !isCamping && !isAtHomeCastle(state) && (usesBlood ? (state.resources.blood || 0) <= 0 : (state.resources.food || 0) <= 0);
      // Відновлення здоров'я під час привалу або полювання в таборі (не при голоді чи торпорі)
      if (!isStarvingIdle && !lord.bloodTorpor && lord.health < lord.maxHealth) lord.health = Math.min(lord.maxHealth, lord.health + (isCamping ? 4 : 1));
      if (!isStarvingIdle && DG.Roster && DG.Roster.healWarbandDaily) {
        DG.Roster.healWarbandDaily(state, false);
      }
      if (isCamping && !usesBlood) {
        state.party.foodAccumulator = (state.party.foodAccumulator || 0) + upkeep * 0.5 * fMult;
        if (state.party.foodAccumulator >= 1) {
          var campTake = Math.floor(state.party.foodAccumulator);
          state.party.foodAccumulator -= campTake;
          if (state.resources.food > 0) state.resources.food = Math.max(0, state.resources.food - campTake);
        }
        var goodHunt = isGoodHuntingTile(state.world, state.party.tileX, state.party.tileY);
        var hunted = goodHunt ? DG.Utils.randInt(2, 4, r) : DG.Utils.randInt(1, 2, r);
        addFood(state, hunted);
        if (state.date.day % 5 === 1) {
          DG.Dynasty.addEventLog(state, '▲ Мисливці з табору добули провіант (+' + hunted + ' їжі), воїни підлатали броню й рани.', 'good');
        }
        // Ризик нічної засідки в небезпечній місцевості (зменшено частоту + кулдаун 14 дн.)
        if (state.party) state.party.campAmbushCooldown = Math.max(0, (state.party.campAmbushCooldown || 0) - 1);
        var nearDanger = (state.world.pois || []).some(function (p) {
          return (p.type === 'lair' || p.type === 'bandit_camp' || p.type === 'orc_camp' || p.type === 'graveyard') &&
            DG.Utils.dist(p.x, p.y, state.party.tileX, state.party.tileY) <= AMBUSH_TUNING.campNearDangerRadius;
        });
        var campTer = getTile(state.world, state.party.tileX, state.party.tileY);
        var ambushChance = (nearDanger ? AMBUSH_TUNING.campNearDangerChance : 0) +
          ((campTer === 'FOREST' || campTer === 'SWAMP') ? AMBUSH_TUNING.campWildTerrainChance : AMBUSH_TUNING.campBaseChance);
        if (!state.pendingCampAmbush && (state.party.campAmbushCooldown || 0) <= 0 && ambushChance > 0 && r() < ambushChance) {
          state.party.camping = false;
          state.party.campAmbushCooldown = AMBUSH_TUNING.campAmbushCooldownDays;
          state.paused = true;
          state.pendingCampAmbush = {
            kind: nearDanger ? 'lair' : 'bandit_patrol',
            title: 'Нічний напад на табір!',
            tier: nearDanger ? 2 : 1,
            weather: 'night',
            isNightAmbush: true,
            heraldryColor: '#4c1a1a'
          };
          DG.Dynasty.addEventLog(state, '☾ Тривога! З темряви на нічний табір напали хижаки та розбійники!', 'danger');
        }
      } else if (!isAtHomeCastle(state) && !usesBlood) {
        state.party.restFoodAccumulator = (state.party.restFoodAccumulator || 0) + upkeep * 0.35;
        if (state.party.restFoodAccumulator >= 1) {
          state.party.restFoodAccumulator -= 1;
          if (state.resources.food > 0) {
            state.resources.food -= 1;
          } else {
            lord.health = Math.max(0, lord.health - 2);
            if (state.date.day % 4 === 1) {
              DG.Dynasty.addEventLog(state, '❧ Загін голодує на стоянці без припасів (-HP)!', 'danger');
            }
            if (lord.health <= 0) {
              DG.Dynasty.triggerLordDeath(state, lord, 'Помер від голоду під час простою');
              if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state);
              return;
            }
          }
        }
      }
    }

    if (DG.Roster) {
      DG.Roster.syncLordFighter(state);
      if (typeof DG.Roster.tickDailyInfections === 'function') {
        DG.Roster.tickDailyInfections(state);
      }
      if (typeof DG.Roster.checkSlaveEscape === 'function') {
        DG.Roster.checkSlaveEscape(state, r);
      }
    }
    if (Array.isArray(state.captives) && state.captives.length) {
      state.captives.forEach(function (c) {
        c.daysHeld = (c.daysHeld || 0) + 1;
      });
    }

    // Табірні події тепер керуються антиспам-системою у world_sim.js (nextCampEventDay / campEventLastDay)
    if (!Array.isArray(state.world.battleMarkers)) state.world.battleMarkers = [];
    if (!Array.isArray(state.world.spawnedUniqueHeroes)) state.world.spawnedUniqueHeroes = [];
    if (state.activeSiege === undefined) state.activeSiege = null;
    ensureFactionSettlements(state.world, null, state.houses, Math.random);
    initFactionRelations(state);
    revealOriginFactionSense(state);

    state.day = (state.day || 1) + 1;
    state.dayCount = Math.max((state.dayCount || 0) + 1, state.day);
    if (state.date) state.date.totalDays = Math.max(state.date.totalDays || 1, state.day);
    if (state.campBuffs) {
      if (state.campBuffs.speedBoostDays > 0) state.campBuffs.speedBoostDays -= 1;
      if (state.campBuffs.merchantDiscountDays > 0) {
        state.campBuffs.merchantDiscountDays -= 1;
        if (state.campBuffs.merchantDiscountDays <= 0) state.campBuffs.merchantDiscountPct = 0;
      }
      if (state.campBuffs.elderCurseDays > 0) state.campBuffs.elderCurseDays -= 1;
      if (state.campBuffs.bloodMoonBuffDays > 0) state.campBuffs.bloodMoonBuffDays -= 1;
    }
    if (Array.isArray(state.roster)) {
      for (var cf = 0; cf < state.roster.length; cf++) {
        var fItem = state.roster[cf];
        if (!fItem) continue;
        if (fItem.weaknessDays > 0) fItem.weaknessDays -= 1;
        if (fItem.restBuffDays > 0) fItem.restBuffDays -= 1;
        if (fItem.injurySuppressedDays > 0) fItem.injurySuppressedDays -= 1;
        if (fItem.stomachSicknessDays > 0) fItem.stomachSicknessDays -= 1;
      }
    }

    state.date.day += 1;
    var monthRolled = false;
    if (state.date.day > 30) {
      state.date.day = 1;
      state.date.month += 1;
      monthRolled = true;
      if (state.date.month > 12) {
        state.date.month = 1;
        state.date.year += 1;
      }
    }

    tickLivingWorldDaily(state, r);
    tickDarkWorldReactionsDaily(state, r);
    tickEndgameCrisisDaily(state, r);
    if ((state.dayCount || state.day || 1) >= 100 && state.crisis && !state.crisis.active) {
      checkEndgameCrisisTrigger(state);
    }

    if (DG.WorldSim && DG.WorldSim.tickEconomyDaily) {
      DG.WorldSim.tickEconomyDaily(state, r);
    }

    if (DG.Council && DG.Council.tickPlotsDaily) {
      DG.Council.tickPlotsDaily(state, r);
    }

    if (state.activeContract && state.activeContract.targetRoamingId && state.world && Array.isArray(state.world.roamingParties)) {
      var hTgt = state.world.roamingParties.find(function (rp) { return rp.id === state.activeContract.targetRoamingId; });
      if (hTgt) {
        state.activeContract.targetX = hTgt.x;
        state.activeContract.targetY = hTgt.y;
      }
    }

    if (state.activeContract && typeof state.activeContract.daysLeft === 'number') {
      state.activeContract.daysLeft -= 1;
      if (state.activeContract.daysLeft <= 0) {
        breakActiveContract(state, true);
      }
    }

    if (state.originId === 'cursed_knight' && state.party) {
      state.party.daysSinceBattle = (state.party.daysSinceBattle || 0) + 1;
      if (state.party.daysSinceBattle > 7) {
        lord.bloodHungerPenalty = Math.min(35, (lord.bloodHungerPenalty || 0) + 3);
        if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
        lord.health = Math.min(lord.maxHealth, lord.health);
        if (state.date.day % 2 === 1) {
          DG.Dynasty.addEventLog(state, '⚑ Голод Проклятих Лат (' + state.party.daysSinceBattle + ' дн. без бою): броня висмоктує життєву силу (-' + lord.bloodHungerPenalty + ' макс. HP)!', 'danger');
        }
      }
    }

    if (state.date.day % 7 === 0 && DG.Stronghold && DG.Stronghold.processWeeklyTraining) {
      DG.Stronghold.processWeeklyTraining(state);
    }
    if (state.date.day % 7 === 0 && DG.Stronghold && DG.Stronghold.processWeeklyGroves) {
      DG.Stronghold.processWeeklyGroves(state);
    }
    if (state.date.day % 7 === 0 && state.originId === 'ulfhednar' && state.resources && (state.resources.mead || 0) > 0 && state.party && (state.party.satisfaction || 80) < 85 && DG.Roster && DG.Roster.adjustSatisfaction) {
      state.resources.mead -= 1;
      DG.Roster.adjustSatisfaction(state, 8, 'північна медовуха');
    }
    if (state.date.day % 7 === 0 && DG.Stronghold && DG.Stronghold.getCampTavernWeeklyGold) {
      var campGold = DG.Stronghold.getCampTavernWeeklyGold(state);
      if (campGold > 0) {
        state.resources.gold += campGold;
        DG.Dynasty.addEventLog(state, '▲ Корчма Табору Вільних Мечів принесла тижневий дохід: +' + campGold + ' зол.', 'good');
      }
    }
    if (state.date.day % 7 === 0 && DG.WorldSim) {
      if (DG.WorldSim.processWeeklyWorkshops) DG.WorldSim.processWeeklyWorkshops(state);
      if (DG.WorldSim.replenishRegionalMarkets) DG.WorldSim.replenishRegionalMarkets(state);
    }

    // Облога змором (Облоговий табір біля замку)
    if (state.activeSiege) {
      tickActiveSiegeDaily(state, r);
    }

    if (monthRolled) {
      DG.Dynasty.processMonthlyTick(state, r);
      tickLivingWorldMonthly(state, r);
      if (DG.Council && DG.Council.tickCouncilMonthly) {
        DG.Council.tickCouncilMonthly(state, r);
      }
      if (state.pendingSuccession) return;
    }

    if (DG.Audio && DG.Audio.sync) {
      DG.Audio.sync(state);
    }
    if (DG.Meta && typeof DG.Meta.checkStateMilestones === 'function') {
      DG.Meta.checkStateMilestones(state);
    }

    if (isTraveling && !state.pendingRoadEvent) {
      state.party.roadEventCooldown = Math.max(0, (state.party.roadEventCooldown || 0) - 1);
      if (state.party.roadEventCooldown === 0 && r() < AMBUSH_TUNING.roadEventChance) {
        var evt = (DG.Events && DG.Events.pickRoadEvent) ? DG.Events.pickRoadEvent(state, r) : DG.Utils.pick(DG.Data.ROAD_EVENTS, r);
        var violentMap = { ravine_ambush: 1, orc_ambush: 1, undead_fog: 1, toll_knights: 1 };
        if (evt && (evt.id === state.party.lastRoadEventId || (violentMap[evt.id] && violentMap[state.party.lastRoadEventId]))) {
          evt = (DG.Events && DG.Events.pickRoadEvent ? DG.Events.pickRoadEvent(state, r) : DG.Utils.pick(DG.Data.ROAD_EVENTS, r)) || evt;
        }
        if (evt) {
          state.party.roadEventCooldown = AMBUSH_TUNING.roadEventCooldownDays;
          state.party.lastRoadEventId = evt.id;
          state.pendingRoadEvent = evt.id;
        }
      }
    }
  }

  function updateSimulation(state, dtSeconds, callbacks) {
    if (!state || state.paused || state.pendingSuccession || state.pendingRoadEvent) return;

    var prevDay = state.date.day;
    var prevMonth = state.date.month;

    updateRoamingParties(state, dtSeconds);
    state.party.encounterCooldown = Math.max(0, (state.party.encounterCooldown || 0) - dtSeconds);

    // Автоматичний супровід торгового каравану строго по дорогах (A*)
    if (state.party.escortRoamingId) {
      var escortRp = (state.world.roamingParties || []).find(function (rp) { return rp.id === state.party.escortRoamingId; });
      if (!escortRp) {
        state.party.escortRoamingId = null;
      } else {
        var tsE = state.world.tileSize;
        var movePxE = Math.hypot(escortRp.px - state.party.px, escortRp.py - state.party.py);
        state.party.px = escortRp.px;
        state.party.py = escortRp.py;
        state.party.tileX = escortRp.x;
        state.party.tileY = escortRp.y;
        state.party.path = [];
        revealFogAround(state, state.party.tileX, state.party.tileY, getPartyVisionRadius(state));
        if (state.originId === 'dhampir') revealDhampirSense(state);

        var eTileId = getTile(state.world, state.party.tileX, state.party.tileY);
        var eTer = DG.Data.TERRAIN[eTileId] || DG.Data.TERRAIN.ROAD;
        var eDayDelta = ((movePxE / tsE) * DAYS_PER_TILE_BASE) / (eTer.speedMult || 1);
        state.party.dayAccumulator = (state.party.dayAccumulator || 0) + eDayDelta;
        while (state.party.dayAccumulator >= 1) {
          state.party.dayAccumulator -= 1;
          advanceDay(state, true, eTer.foodMult || 0.7);
          if (state.pendingSuccession) {
            if (callbacks && callbacks.onSuccession) callbacks.onSuccession();
            return;
          }
          if (state.pendingRoadEvent) {
            if (callbacks && callbacks.onRoadEvent) callbacks.onRoadEvent(state.pendingRoadEvent);
            return;
          }
        }

        if (state.activeContract && (state.activeContract.kind === 'escort_caravan' || state.activeContract.kind === 'escort_envoy')) {
          var initLen = Math.max(1, escortRp.initialPathLen || 20);
          var remLen = Array.isArray(escortRp.path) ? escortRp.path.length : 0;
          state.activeContract.progress = DG.Utils.clamp(Math.round(((initLen - remLen) / initLen) * 100), 0, 100);

          if (!escortRp.escortPlan) {
            var dynPlan = rollEscortJourneyPlan(state, Math.random);
            escortRp.escortPlan = dynPlan.outcome;
            escortRp.escortTriggerProgress = dynPlan.triggerProgress;
          }

          if (!escortRp.escortEventResolved && escortRp.escortPlan !== 'peaceful' && state.activeContract.progress >= (escortRp.escortTriggerProgress || 50)) {
            escortRp.escortEventResolved = true;
            escortRp.ambushTriggered = true;
            if (escortRp.escortPlan === 'dilemma' && callbacks && callbacks.onEscortDilemma) {
              var dil = buildEscortDilemma(state, escortRp, Math.random);
              callbacks.onEscortDilemma(dil);
              return;
            }
            if (escortRp.escortPlan === 'ambush' && callbacks && callbacks.onEscortAmbush) {
              var ambEnc = buildEscortAmbushEncounter(state, escortRp, Math.random);
              callbacks.onEscortAmbush(ambEnc);
              return;
            }
          }
        }

        if (escortRp.escortArrived) {
          var wasPeaceful = escortRp.escortPlan === 'peaceful';
          state.world.roamingParties = (state.world.roamingParties || []).filter(function (rp) { return rp.id !== escortRp.id; });
          state.party.escortRoamingId = null;
          var doneCtr = state.activeContract ? Object.assign({}, state.activeContract) : null;
          if (doneCtr) {
            var peacefulBonus = wasPeaceful ? Math.round((doneCtr.rewardGold || 120) * 0.2) : 0;
            var eGold = (doneCtr.rewardGold || 120) + peacefulBonus;
            state.resources.gold += eGold;
            state.resources.fame += (wasPeaceful ? 18 : 14);
            var eMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { relationGainMult: 1 };
            var eRel = Math.round((wasPeaceful ? 16 : 12) * (eMods.relationGainMult || 1));
            var eEmp = state.houses.find(function (h) { return h.id === doneCtr.employerHouseId; });
            if (eEmp && !eEmp.isPlayer) eEmp.relation = DG.Utils.clamp((eEmp.relation || 0) + eRel, -100, 100);
            var escLabel = doneCtr.kind === 'escort_envoy' ? 'Посланця' : 'Караван';
            var peaceTxt = wasPeaceful ? (' Дорога минула без втрат (+' + peacefulBonus + ' зол. премії)!') : '';
            DG.Dynasty.addEventLog(state, '▸ ' + escLabel + ' успішно доставлено в «' + (doneCtr.destCastleName || 'замок') + '»!' + peaceTxt + ' +' + eGold + ' зол., +' + eRel + ' стос.', 'dynasty');
            doneCtr.rewardGold = eGold;
            markContractCompleted(state, doneCtr);
            state.activeContract = null;
            if (DG.Audio) DG.Audio.playSfx('coins');
            if (callbacks && callbacks.onContractComplete) callbacks.onContractComplete(doneCtr);
          }
        }

        if ((state.date.day !== prevDay || state.date.month !== prevMonth) && callbacks && callbacks.onTimeChange) {
          callbacks.onTimeChange(state.date.month !== prevMonth);
        }
        return;
      }
    }

    // Безперервне переслідування обраного рухомого загону
    var path = state.party.path;
    var curIdleTile = getTile(state.world, state.party.tileX, state.party.tileY);
    state.party.forestStealthed = Boolean(state.originId === 'leshy' && (!path || path.length === 0) && curIdleTile === 'FOREST');

    if (state.party.pursuitTargetId) {
      var pTarget = (state.world.roamingParties || []).find(function (rp) { return rp.id === state.party.pursuitTargetId; });
      if (!pTarget) {
        state.party.pursuitTargetId = null;
      } else {
        var distNow = DG.Utils.dist(state.party.tileX, state.party.tileY, pTarget.x, pTarget.y);
        if (distNow <= 2.35) {
          state.party.path = [];
          state.party.pursuitTargetId = null;
          state.party.pendingRoamingId = null;
          if (callbacks && callbacks.onRoamingIntercept) callbacks.onRoamingIntercept(pTarget);
          return;
        }
        state.party.pursuitRepathAccum = (state.party.pursuitRepathAccum || 0) + dtSeconds;
        var lastGoal = state.party.path && state.party.path.length ? state.party.path[state.party.path.length - 1] : null;
        var movedFar = !lastGoal || DG.Utils.dist(lastGoal.x, lastGoal.y, pTarget.x, pTarget.y) >= 1.5;
        if ((!state.party.path || state.party.path.length === 0 || (state.party.pursuitRepathAccum >= 0.25 && movedFar))) {
          state.party.pursuitRepathAccum = 0;
          var pPath = findPath(state.world, { x: state.party.tileX, y: state.party.tileY }, { x: pTarget.x, y: pTarget.y });
          if (pPath.length > 1) {
            pPath.shift();
            state.party.path = pPath;
          }
        }
      }
    } else if (state.party.encounterCooldown <= 0 && !state.party.forestStealthed) {
      // Випадкова засідка ворожого загону поруч із гравцем (з урахуванням плаща маскування)
      var ambusher = (state.world.roamingParties || []).find(function (rp) {
        return isRoamingHostileToPlayer(state, rp) && (rp.ignorePlayerTimer || 0) <= 0 && DG.Utils.dist(state.party.tileX, state.party.tileY, rp.x, rp.y) <= AMBUSH_TUNING.roamingInterceptRadius;
      });
      if (ambusher && callbacks && callbacks.onRoamingIntercept) {
        state.party.path = [];
        callbacks.onRoamingIntercept(ambusher);
        return;
      }
    }

    if (path && path.length > 0) {
      state.party.forestStealthed = false;
      var ts = state.world.tileSize;
      var curTileId = getTile(state.world, state.party.tileX, state.party.tileY);
      var terrain = DG.Data.TERRAIN[curTileId] || DG.Data.TERRAIN.PLAINS;
      var baseTerSpeed = (state.originId === 'witch' && curTileId === 'SWAMP') ? 1.0 : (terrain.speedMult || 0.7);

      var seasonTravel = getSeasonModifiers(state);
      var isStoneRoad = curTileId === 'STONE_ROAD' || curTileId === 'BRIDGE';
      var offRoadS = state.originId === 'witch' ? 1.0 : (seasonTravel.offRoadSpeedMult || 1);
      var sSpeedMult = isStoneRoad ? (seasonTravel.speedMult || 1) : Math.min(seasonTravel.speedMult || 1, offRoadS);
      if (state.originId === 'ulfhednar' && seasonTravel.id === 'winter') {
        sSpeedMult = Math.max(1.0, sSpeedMult);
      }
      var wolfWildMult = (state.originId === 'werewolf' && (curTileId === 'FOREST' || curTileId === 'MOUNTAIN')) ? 1.35 : 1.0;
      var campSpeedMult = (state.campBuffs && state.campBuffs.speedBoostDays > 0) ? 1.2 : 1;
      var cloakSpeedMult = ((state.world && state.world.curseDisguised) || (state.party && state.party.disguiseActive)) ? 0.85 : 1;
      var effectiveTravelMult = Math.max(0.25, baseTerSpeed * sSpeedMult * wolfWildMult * campSpeedMult * cloakSpeedMult);
      var speedMult = (state.speed || 1) * effectiveTravelMult;
      var pxPerSec = 172 * speedMult;
      var activePursuitId = state.party.pursuitTargetId || state.party.pendingRoamingId;
      if (activePursuitId && Array.isArray(state.world.roamingParties)) {
        var pursuedRp = state.world.roamingParties.find(function (rp) { return rp && rp.id === activePursuitId; });
        if (pursuedRp) {
          var targetEff1x = pursuedRp._lastEffectiveSpeedPx || ((ROAMING_META[pursuedRp.kind] && ROAMING_META[pursuedRp.kind].speed) || 118);
          var targetSpeedNow = targetEff1x * (state.speed || 1);
          pxPerSec = Math.max(pxPerSec * 1.22, targetSpeedNow + 36 * (state.speed || 1));
        }
      }
      state.party._lastSpeedPxPerSec = pxPerSec;

      var remainingStep = pxPerSec * dtSeconds;
      var maxTileSteps = 12;
      while (remainingStep > 0.001 && path.length > 0 && maxTileSteps-- > 0) {
        var targetTile = path[0];
        var tx = targetTile.x * ts + ts * 0.5;
        var ty = targetTile.y * ts + ts * 0.5;
        var dx = tx - state.party.px;
        var dy = ty - state.party.py;
        var distLeft = Math.hypot(dx, dy);

        var moveAmt = Math.min(distLeft, remainingStep);
        var tilesMoved = moveAmt / ts;
        var dayDelta = (tilesMoved * DAYS_PER_TILE_BASE) / effectiveTravelMult;
        var stoppedByEvent = false;
        applyDayProgress(state, dayDelta, function () {
          if (stoppedByEvent) return;
          advanceDay(state, true, terrain.foodMult || 1);
          if (state.pendingSuccession) {
            stoppedByEvent = true;
            if (callbacks && callbacks.onSuccession) callbacks.onSuccession();
            return;
          }
          if (state.pendingRoadEvent) {
            stoppedByEvent = true;
            if (callbacks && callbacks.onRoadEvent) callbacks.onRoadEvent(state.pendingRoadEvent);
          }
        });
        if (stoppedByEvent) return;

        if (distLeft <= remainingStep) {
          remainingStep -= distLeft;
          state.party.px = tx;
          state.party.py = ty;
          state.party.tileX = targetTile.x;
          state.party.tileY = targetTile.y;
          path.shift();
          revealFogAround(state, state.party.tileX, state.party.tileY, getPartyVisionRadius(state));
          if (state.originId === 'dhampir') revealDhampirSense(state);

          // Якщо переслідували рухомий патруль — перевіряємо перехоплення на кожному кроці
          var chaseId = state.party.pursuitTargetId || state.party.pendingRoamingId;
          if (chaseId) {
            var rpTarget = (state.world.roamingParties || []).find(function (rp) { return rp.id === chaseId; });
            if (rpTarget && DG.Utils.dist(state.party.tileX, state.party.tileY, rpTarget.x, rpTarget.y) <= 2.5) {
              state.party.path = [];
              state.party.pursuitTargetId = null;
              state.party.pendingRoamingId = null;
              if (callbacks && callbacks.onRoamingIntercept) callbacks.onRoamingIntercept(rpTarget);
              return;
            }
          }

          if (path.length === 0) {
            var castle = null;
            var poi = null;

            if (state.party.pendingCastleId) {
              castle = state.world.castles.find(function (c) { return c.id === state.party.pendingCastleId; });
              state.party.pendingCastleId = null;
            } else if (state.party.pendingPoiId && Array.isArray(state.world.pois)) {
              poi = state.world.pois.find(function (p) { return p.id === state.party.pendingPoiId; });
              state.party.pendingPoiId = null;
            } else {
              castle = getCastleAtTile(state.world, state.party.tileX, state.party.tileY);
              if (!castle) poi = getPoiAtTile(state.world, state.party.tileX, state.party.tileY);
            }

            if (castle) {
              var lord = state.characters[state.dynasty.currentLordId];
              if (lord && lord.achievements && !castle.isPlayer) {
                lord.achievements.castlesVisited += 1;
              }
              if (callbacks && callbacks.onCastleArrive) callbacks.onCastleArrive(castle);
            } else if (poi) {
              if (callbacks && callbacks.onPoiArrive) callbacks.onPoiArrive(poi);
            } else if (callbacks && callbacks.onPathComplete) {
              callbacks.onPathComplete();
            }
            break;
          }
        } else {
          state.party.px += (dx / distLeft) * remainingStep;
          state.party.py += (dy / distLeft) * remainingStep;
          remainingStep = 0;
        }
      }
    } else {
      var stoppedPassive = false;
      applyDayProgress(state, dtSeconds * PASSIVE_DAYS_PER_SEC * (state.speed || 1), function () {
        if (stoppedPassive) return;
        advanceDay(state, false, 1.0);
        if (state.pendingSuccession) {
          stoppedPassive = true;
          if (callbacks && callbacks.onSuccession) callbacks.onSuccession();
        }
      });
      if (stoppedPassive) return;
    }

    if ((state.date.day !== prevDay || state.date.month !== prevMonth) && callbacks && callbacks.onTimeChange) {
      callbacks.onTimeChange(state.date.month !== prevMonth);
    }
  }

  function ensureFogSchema(state, defaultEnabled) {
    if (!state || !state.world) return null;
    var cellTiles = 4;
    var gw = Math.ceil((state.world.width || MAP_W) / cellTiles);
    var gh = Math.ceil((state.world.height || MAP_H) / cellTiles);
    var total = gw * gh;
    if (!state.fog || typeof state.fog !== 'object' || typeof state.fog.explored !== 'string' || state.fog.explored.length !== total) {
      state.fog = {
        enabled: Boolean(defaultEnabled),
        gridW: gw,
        gridH: gh,
        cellTiles: cellTiles,
        explored: new Array(total + 1).join(defaultEnabled ? '0' : '1'),
        _dirty: true
      };
    } else if (state.fog._dirty === undefined) {
      state.fog._dirty = true;
    }
    return state.fog;
  }

  function getPartyVisionRadius(state) {
    var rad = 18;
    if (!state) return rad;
    var warband = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    var hasScout = warband.some(function (f) {
      var rLow = String(f.role || '').toLowerCase();
      var bgId = f.background && f.background.id;
      return bgId === 'poacher' || rLow.indexOf('розвід') !== -1 || rLow.indexOf('слідопит') !== -1 || rLow.indexOf('лучн') !== -1;
    });
    if (hasScout) rad += 4;
    if (warband.some(function (f) { return f.curse === 'vampire'; })) rad += 2;
    if (DG.Council && DG.Council.getModifiers) {
      var spMods = DG.Council.getModifiers(state);
      rad += Math.min(8, Math.floor((spMods.spymasterSkill || 0) * 0.4));
    }
    var sModsVis = getSeasonModifiers(state);
    if (sModsVis && sModsVis.visionMult && sModsVis.visionMult !== 1) {
      rad = Math.round(rad * sModsVis.visionMult);
    }
    return rad;
  }

  function isTileExplored(state, tx, ty) {
    if (!state || !state.fog || !state.fog.enabled) return true;
    var fog = state.fog;
    var ct = fog.cellTiles || 4;
    var cx = Math.floor(tx / ct);
    var cy = Math.floor(ty / ct);
    if (cx < 0 || cy < 0 || cx >= fog.gridW || cy >= fog.gridH) return false;
    return fog.explored.charAt(cy * fog.gridW + cx) === '1';
  }

  function isTileVisibleNow(state, tx, ty) {
    if (!state || !state.world) return true;
    if (!state.fog || !state.fog.enabled) return true;
    var world = state.world;
    var rVis = getPartyVisionRadius(state);
    if (state.party) {
      if (DG.Utils.dist(tx, ty, state.party.tileX, state.party.tileY) <= rVis) return true;
    }
    var i;
    var castles = world.castles || [];
    for (i = 0; i < castles.length; i++) {
      if (castles[i].isPlayer && DG.Utils.dist(tx, ty, castles[i].x, castles[i].y) <= 20) return true;
    }
    var outposts = world.outposts || [];
    for (i = 0; i < outposts.length; i++) {
      if (outposts[i].isPlayer && DG.Utils.dist(tx, ty, outposts[i].x, outposts[i].y) <= 16) return true;
    }
    var groves = world.bloodGroves || [];
    for (i = 0; i < groves.length; i++) {
      if (DG.Utils.dist(tx, ty, groves[i].x, groves[i].y) <= 12) return true;
    }
    var rps = world.roamingParties || [];
    for (i = 0; i < rps.length; i++) {
      if (rps[i].kind === 'player_caravan' && DG.Utils.dist(tx, ty, rps[i].x, rps[i].y) <= 10) return true;
    }
    return false;
  }

  function revealFogAround(state, tx, ty, radiusTiles) {
    if (!state || !state.fog || !state.fog.enabled) return false;
    var fog = state.fog;
    var ct = fog.cellTiles || 4;
    var gw = fog.gridW;
    var gh = fog.gridH;
    var rTiles = radiusTiles || 18;
    var rCells = Math.ceil(rTiles / ct);
    var cx0 = Math.floor(tx / ct);
    var cy0 = Math.floor(ty / ct);
    var minX = Math.max(0, cx0 - rCells);
    var maxX = Math.min(gw - 1, cx0 + rCells);
    var minY = Math.max(0, cy0 - rCells);
    var maxY = Math.min(gh - 1, cy0 + rCells);
    var arr = fog.explored.split('');
    var changed = false;
    var rSq = rTiles * rTiles;
    for (var cy = minY; cy <= maxY; cy++) {
      var wy = cy * ct + ct * 0.5;
      for (var cx = minX; cx <= maxX; cx++) {
        var idx = cy * gw + cx;
        if (arr[idx] === '1') continue;
        var wx = cx * ct + ct * 0.5;
        var dx = wx - tx;
        var dy = wy - ty;
        if (dx * dx + dy * dy <= rSq) {
          arr[idx] = '1';
          changed = true;
        }
      }
    }
    if (changed) {
      fog.explored = arr.join('');
      fog._dirty = true;
    }
    return changed;
  }

  function buyRegionalMap(state, cx, cy, cost, locationObj) {
    if (!state || !state.world) return { ok: false, message: 'Немає карти світу.' };
    var price = typeof cost === 'number' ? cost : 45;
    if (locationObj && locationObj.mapBought) {
      return { ok: false, message: 'Карту цього краю вже придбано.' };
    }
    if ((state.resources.gold || 0) < price) {
      return { ok: false, message: 'Потрібно ' + price + ' золота для купівлі карти.' };
    }
    state.resources.gold -= price;
    ensureFogSchema(state, false);
    if (state.fog && state.fog.enabled) {
      revealFogAround(state, cx, cy, 68);
    }
    if (locationObj) locationObj.mapBought = true;
    var newlyFound = [];
    (state.world.castles || []).forEach(function (c) {
      if (DG.Utils.dist(cx, cy, c.x, c.y) <= 68) newlyFound.push(c.name);
    });
    if (DG.Audio) DG.Audio.playSfx('coins');
    var msg = '◎ Куплено пергаментну карту регіону (-' + price + ' зол.)! Відкрито дороги й землі' +
      (newlyFound.length ? ' (' + newlyFound.slice(0, 4).join(', ') + ').' : '.');
    DG.Dynasty.addEventLog(state, msg, 'good');
    return { ok: true, message: msg, newlyFound: newlyFound };
  }

  function revealDhampirSense(state) {
    if (!state || state.originId !== 'dhampir' || !state.world || !state.party) return 0;
    var found = 0;
    var cursedTypes = { lair: 1, graveyard: 1, wolf_shrine: 1, crimson_crypt: 1, black_mire: 1, cursed_haven: 1 };
    (state.world.pois || []).forEach(function (p) {
      if (!cursedTypes[p.type]) return;
      if (DG.Utils.dist(state.party.tileX, state.party.tileY, p.x, p.y) <= 25) {
        p.sensedByDhampir = true;
        revealFogAround(state, p.x, p.y, 2);
        found += 1;
      }
    });
    return found;
  }

  function spawnInquisitorHunt(state, originCastle, force) {
    if (!state || !state.world) return null;
    if (!force && DG.Stronghold && DG.Stronghold.hasInquisitionShield && DG.Stronghold.hasInquisitionShield(state)) {
      if (DG.Dynasty && DG.Dynasty.addEventLog) {
        DG.Dynasty.addEventLog(state, '♞ Древнє Капище в Хащах приховало слід Зграї від Інквізиції!', 'good');
      }
      return null;
    }
    ensureLivingWorldSchema(state);
    var parties = state.world.roamingParties || [];
    if (parties.filter(function (rp) { return rp.kind === 'inquisitor_squad'; }).length >= 2) {
      return parties.find(function (rp) { return rp.kind === 'inquisitor_squad'; });
    }
    var w = state.world.width || MAP_W;
    var h = state.world.height || MAP_H;
    var castle = originCastle || (state.world.castles || []).find(function (c) { return !c.isPlayer; }) || (state.world.castles && state.world.castles[0]);
    var sx = castle ? Math.min(w - 10, castle.x + 2) : Math.max(10, (state.party ? state.party.tileX - 10 : 50));
    var sy = castle ? Math.min(h - 10, castle.y + 2) : Math.max(10, (state.party ? state.party.tileY - 10 : 50));
    var tx = state.party ? state.party.tileX : sx;
    var ty = state.party ? state.party.tileY : sy;
    var squad = createRoamingParty({
      kind: 'inquisitor_squad',
      category: 'human',
      hostile: true,
      name: 'Загін Інквізиції Ордену',
      missionLabel: 'Полювання на проклятих',
      heraldryColor: '#d9c484',
      tier: 3,
      x: sx,
      y: sy,
      targetX: tx,
      targetY: ty,
      state: 'hunt_player'
    });
    parties.push(squad);
    state.world.roamingParties = parties;
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '‡ Церква вислала Загін Інквізиції (срібна зброя та вогонь) на полювання за вашим загоном!', 'danger');
    }
    return squad;
  }

  function getSeasonModifiers(state) {
    var m = (state && state.date && state.date.month) ? state.date.month : 4;
    if (DG.Utils && DG.Utils.getSeasonInfo) return DG.Utils.getSeasonInfo(m);
    return { id: 'spring', name: 'Весна', icon: '❧', speedMult: 1, offRoadSpeedMult: 0.75, foodMult: 1, fatigueMult: 1, foodPriceMult: 1.15, villageFoodPriceMult: 1.15, visionMult: 1, caravanMult: 1, tournamentMult: 1, rainChance: 0.25 };
  }

  function recordBattleMarker(state, opts) {
    if (!state || !state.world || !opts) return null;
    if (!Array.isArray(state.world.battleMarkers)) state.world.battleMarkers = [];
    var cas = opts.casualties != null ? opts.casualties : (opts.participants || 0);
    var vic = opts.victor || opts.victorName || (state.dynasty ? state.dynasty.houseName : 'Невідомий');
    var isLg = Boolean(opts.isBoss || opts.isLegendary);
    var marker = {
      id: DG.Utils.nextId('bmk'),
      title: opts.title || 'Пам\'ятна січ',
      x: opts.x != null ? opts.x : (state.party ? state.party.tileX : 100),
      y: opts.y != null ? opts.y : (state.party ? state.party.tileY : 100),
      year: state.date ? state.date.year : 1142,
      month: state.date ? state.date.month : 4,
      casualties: cas,
      participants: opts.participants || cas || 12,
      victor: vic,
      victorName: opts.victorName || vic,
      lordDied: Boolean(opts.lordDied),
      isBoss: isLg,
      isLegendary: isLg,
      isSiege: Boolean(opts.isSiege),
      fallenHeroes: Array.isArray(opts.fallenHeroes) ? opts.fallenHeroes.slice() : [],
      enemyCommander: opts.enemyCommander || '',
      enemyForce: opts.enemyForce || '',
      enemiesKilled: opts.enemiesKilled || 0,
      summary: opts.summary || 'Кривава битва, що увійшла в літопис краю.'
    };
    state.world.battleMarkers.unshift(marker);
    if (state.world.battleMarkers.length > 40) state.world.battleMarkers.length = 40;
    return marker;
  }

  function startStarveSiege(state, castleId) {
    if (!state || !state.world || !state.party) return { ok: false, message: 'Немає даних карти.' };
    var castle = (state.world.castles || []).find(function (c) { return c.id === castleId; });
    if (!castle || castle.isPlayer) return { ok: false, message: 'Цей замок неможливо взяти в облогу.' };
    if (Math.abs(state.party.tileX - castle.x) > 3 || Math.abs(state.party.tileY - castle.y) > 3) {
      return { ok: false, message: 'Підведіть загін впритул до стін замку для розбиття Облогового табору!' };
    }
    var house = state.houses.find(function (h) { return h.id === castle.houseId; });
    if (house) {
      house.isFeud = true;
      house.isAlly = false;
      house.relation = -100;
    }
    state.party.path = [];
    state.party.camping = false;
    state.activeSiege = {
      castleId: castle.id,
      castleName: castle.name,
      houseId: castle.houseId,
      days: 0,
      daysActive: 0,
      garrisonFood: 100,
      maxFood: 100,
      maxGarrisonFood: 100,
      reliefSpawned: false,
      startedYear: state.date ? state.date.year : 1142
    };
    DG.Dynasty.addEventLog(state, '▲ Під стінами «' + castle.name + '» розбито Облоговий табір! Каравани постачання перекрито.', 'dynasty');
    return { ok: true, siege: state.activeSiege, message: 'Розбито Облоговий табір біля «' + castle.name + '»!' };
  }

  function liftStarveSiege(state, quiet) {
    if (!state || !state.activeSiege) return false;
    var cname = state.activeSiege.castleName || 'замку';
    state.activeSiege = null;
    if (!quiet) {
      DG.Dynasty.addEventLog(state, 'Облогу «' + cname + '» знято.', 'normal');
    }
    return true;
  }

  function tickActiveSiegeDaily(state, rng) {
    var sg = state.activeSiege;
    if (!sg || !state.world) return;
    var castle = (state.world.castles || []).find(function (c) { return c.id === sg.castleId; });
    if (!castle || castle.isPlayer || !state.party || Math.abs(state.party.tileX - castle.x) > 3 || Math.abs(state.party.tileY - castle.y) > 3) {
      liftStarveSiege(state, false);
      return;
    }
    var r = rng || Math.random;
    sg.daysActive = (sg.daysActive || 0) + 1;
    sg.days = sg.daysActive;
    if (sg.maxGarrisonFood == null) sg.maxGarrisonFood = sg.maxFood || 100;
    var seasonMod = getSeasonModifiers(state);
    var drain = seasonMod.id === 'winter' ? 14 : 9;
    sg.garrisonFood = Math.max(0, sg.garrisonFood - drain);

    if (!sg.reliefSpawned && sg.daysActive >= 3 && r() < 0.28) {
      sg.reliefSpawned = true;
      var eHouse = state.houses.find(function (h) { return h.id === sg.houseId; });
      var sw = state.world.width || MAP_W;
      var sh = state.world.height || MAP_H;
      var ox = DG.Utils.clamp(castle.x + (castle.x < sw * 0.5 ? 24 : -24), 10, sw - 11);
      var oy = DG.Utils.clamp(castle.y + DG.Utils.randInt(-12, 12, r), 10, sh - 11);
      state.world.roamingParties.push(createRoamingParty({
        kind: 'relief_army',
        category: 'human',
        hostile: true,
        name: 'Армія деблокади «' + (eHouse ? eHouse.name : castle.name) + '»',
        houseId: sg.houseId,
        heraldryColor: eHouse && eHouse.heraldry ? eHouse.heraldry.primary : '#7d1a1a',
        tier: (eHouse && eHouse.isKing) ? 3 : 2,
        x: ox, y: oy,
        targetX: castle.x, targetY: castle.y,
        state: 'relief'
      }));
      DG.Dynasty.addEventLog(state, '◆ НАБЛИЖАЄТЬСЯ ДЕБЛОКАДА! На порятунок «' + castle.name + '» виступила ворожа армія!', 'danger');
    }

    if (sg.garrisonFood <= 0) {
      var prevKingdom = castle.kingdomId;
      var wasCap = Boolean(castle.isCapital);
      transferCastleOwnership(state, castle.id, state.dynasty.playerHouseId);
      if (state.crownFaction && state.crownFaction.activeWar && wasCap && state.crownFaction.targetKingdomId === prevKingdom && DG.Dynasty && DG.Dynasty.crownPlayerKing) {
        DG.Dynasty.crownPlayerKing(state, prevKingdom);
      }
      state.resources.fame += 35;
      if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
      DG.Dynasty.addEventLog(state, '⚑ ГОЛОД ЗЛАМАВ ГАРНІЗОН! «' + castle.name + '» здався без кровопролитного штурму (+35 Слави)!', 'dynasty');
      state.activeSiege = null;
    }
  }

  function skipMonths(state, monthsCount) {
    var totalDays = monthsCount * 30;
    for (var i = 0; i < totalDays; i++) {
      advanceDay(state, false, 1.0);
      if (state.pendingSuccession) break;
    }
    if (DG.Audio && DG.Audio.sync) {
      DG.Audio.sync(state);
    }
    if (DG.Meta && typeof DG.Meta.checkStateMilestones === 'function') {
      DG.Meta.checkStateMilestones(state);
    }
  }

  function checkSmartAutoPause(state) {
    if (!state || !state.party || state.paused || state.pendingSuccession || state.pendingRoadEvent) {
      return { shouldPause: false };
    }
    var curDay = state.dayCount || state.day || (state.date ? getTotalDays(state.date) : 1) || 1;
    var isTraveling = Array.isArray(state.party.path) && state.party.path.length > 0;
    var isFast = (state.speed || 1) >= 2;
    var parties = (state.world && Array.isArray(state.world.roamingParties)) ? state.world.roamingParties : [];

    // 1. Перевірка небезпечних ворожих загонів поруч під час маршу або прискорення часу
    var nearestHostile = null;
    var nearestDist = 999;
    for (var i = 0; i < parties.length; i++) {
      var rp = parties[i];
      if (!rp || rp.id === state.party.pursuitTargetId) continue;
      if (!isRoamingHostileToPlayer(state, rp)) continue;
      if (state.fog && state.fog.enabled && !isTileVisibleNow(state, rp.x, rp.y)) continue;
      var d = DG.Utils.dist(state.party.tileX, state.party.tileY, rp.x, rp.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearestHostile = rp;
      }
    }

    if (nearestHostile && nearestDist <= 5.5 && (isTraveling || isFast)) {
      var sameThreatRecently = state.party._lastThreatPauseId === nearestHostile.id &&
        typeof state.party._lastThreatPauseDay === 'number' &&
        (curDay - state.party._lastThreatPauseDay) < 2;
      if (!sameThreatRecently) {
        state.party._lastThreatPauseId = nearestHostile.id;
        state.party._lastThreatPauseDay = curDay;
        return {
          shouldPause: true,
          reason: 'hostile_near',
          partyId: nearestHostile.id,
          partyName: nearestHostile.name || 'Ворожий загін',
          distance: Math.round(nearestDist * 10) / 10,
          toast: '⚑ Автопауза: поруч ворожий загін «' + (nearestHostile.name || 'Вороги') + '»!'
        };
      }
    } else if (nearestDist > 7.5 && state.party._lastThreatPauseId) {
      state.party._lastThreatPauseId = null;
    }

    // 2. Попередження про критично малий запас їжі (менш ніж на 3 дні)
    if (state.originId !== 'vampire' && state.resources) {
      var dailyFood = (DG.Roster && typeof DG.Roster.getDailyFoodConsumption === 'function')
        ? DG.Roster.getDailyFoodConsumption(state)
        : Math.max(1, ((state.roster || []).length || 1) * 1.5);
      var foodNow = Number(state.resources.food) || 0;
      if (foodNow <= dailyFood * 3 && (isTraveling || isFast)) {
        var warnedRecently = typeof state.party._lowFoodWarnedDay === 'number' &&
          state.party._lowFoodWarnedDay > 0 &&
          (curDay - state.party._lowFoodWarnedDay) < 5;
        if (!warnedRecently) {
          state.party._lowFoodWarnedDay = curDay;
          return {
            shouldPause: true,
            reason: 'low_food',
            foodDaysLeft: Math.max(0, Math.floor(foodNow / Math.max(0.5, dailyFood))),
            toast: '◆ Автопауза: запасів провіанту лишилось менш ніж на 3 дні!'
          };
        }
      } else if (foodNow > dailyFood * 4 && state.party._lowFoodWarnedDay) {
        state.party._lowFoodWarnedDay = 0;
      }
    }

    return { shouldPause: false };
  }

  DG.World = {
    MAP_W: MAP_W,
    MAP_H: MAP_H,
    MAX_ROAMING_PARTIES: MAX_ROAMING_PARTIES,
    TILE_SIZE: TILE_SIZE,
    DAYS_PER_TILE_BASE: DAYS_PER_TILE_BASE,
    FOOD_PER_TRAVEL_DAY: FOOD_PER_TRAVEL_DAY,
    DEFAULT_MAX_FOOD: DEFAULT_MAX_FOOD,
    getTile: getTile,
    getOwnerIdx: getOwnerIdx,
    getKingdomIdx: getKingdomIdx,
    createNewGameState: createNewGameState,
    getDifficultyConfig: getDifficultyConfig,
    getCampaignSummary: getCampaignSummary,
    generateWorld: generateWorld,
    generateContractForHouse: generateContractForHouse,
    generateContractPoolForHouse: generateContractPoolForHouse,
    acceptContract: acceptContract,
    breakActiveContract: breakActiveContract,
    completeDeliverDispatch: completeDeliverDispatch,
    ensureLivingWorldSchema: ensureLivingWorldSchema,
    createRoamingParty: createRoamingParty,
    tickLivingWorldDaily: tickLivingWorldDaily,
    tickLivingWorldMonthly: tickLivingWorldMonthly,
    triggerCrisis: triggerCrisis,
    resolveCrisis: resolveCrisis,
    ROAMING_META: ROAMING_META,
    AMBUSH_TUNING: AMBUSH_TUNING,
    estimateRoamingStrength: estimateRoamingStrength,
    estimatePlayerPartyStrength: estimatePlayerPartyStrength,
    isRoamingHostileToPlayer: isRoamingHostileToPlayer,
    areRoamingPartiesHostile: areRoamingPartiesHostile,
    isRoadArmyKind: isRoadArmyKind,
    markContractCompleted: markContractCompleted,
    rollEscortJourneyPlan: rollEscortJourneyPlan,
    buildEscortAmbushEncounter: buildEscortAmbushEncounter,
    buildEscortDilemma: buildEscortDilemma,
    resolveEscortDilemma: resolveEscortDilemma,
    checkContractPoiArrival: checkContractPoiArrival,
    resolveContractEvent: resolveContractEvent,
    checkEndgameCrisisTrigger: checkEndgameCrisisTrigger,
    cureCastlePlague: cureCastlePlague,
    tickEndgameCrisisDaily: tickEndgameCrisisDaily,
    fallNextCastleToCrisis: fallNextCastleToCrisis,
    uniteLordAgainstCrisis: uniteLordAgainstCrisis,
    getCrisisFinalBattleEncounter: getCrisisFinalBattleEncounter,
    spawnInquisitorHunt: spawnInquisitorHunt,
    getSeasonModifiers: getSeasonModifiers,
    recordBattleMarker: recordBattleMarker,
    startStarveSiege: startStarveSiege,
    liftStarveSiege: liftStarveSiege,
    ensureFogSchema: ensureFogSchema,
    ensureDarkReactionSchema: ensureDarkReactionSchema,
    isDarkPlayer: isDarkPlayer,
    exposeDarkNature: exposeDarkNature,
    declareLightCrusade: declareLightCrusade,
    spawnDarkVisitor: spawnDarkVisitor,
    tickDarkWorldReactionsDaily: tickDarkWorldReactionsDaily,
    getPartyVisionRadius: getPartyVisionRadius,
    isTileExplored: isTileExplored,
    isTileVisibleNow: isTileVisibleNow,
    revealFogAround: revealFogAround,
    revealDhampirSense: revealDhampirSense,
    ensureFactionSettlements: ensureFactionSettlements,
    ensureWorldReachability: ensureWorldReachability,
    initFactionRelations: initFactionRelations,
    revealOriginFactionSense: revealOriginFactionSense,
    buyRegionalMap: buyRegionalMap,
    findPath: findPath,
    findRoadPath: findRoadPath,
    findNearestPassableTile: findNearestPassableTile,
    estimateTrip: estimateTrip,
    addFood: addFood,
    addBlood: addBlood,
    launchWildBeastHunt: launchWildBeastHunt,
    paintHouseDomain: paintHouseDomain,
    transferCastleOwnership: transferCastleOwnership,
    transferVillageOwnership: transferVillageOwnership,
    getCastleAtTile: getCastleAtTile,
    getPoiAtTile: getPoiAtTile,
    getHouseForTile: getHouseForTile,
    getKingdomForTile: getKingdomForTile,
    isAtHomeCastle: isAtHomeCastle,
    isGoodHuntingTile: isGoodHuntingTile,
    PASSIVE_DAYS_PER_SEC: PASSIVE_DAYS_PER_SEC,
    DAY_PHASES: DAY_PHASES,
    getDayPhaseInfo: getDayPhaseInfo,
    advanceHours: advanceHours,
    toggleCampMode: toggleCampMode,
    advanceDay: advanceDay,
    updateSimulation: updateSimulation,
    skipMonths: skipMonths,
    checkSmartAutoPause: checkSmartAutoPause
  };
})(window.DG = window.DG || {});
