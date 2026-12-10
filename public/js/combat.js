(function (DG) {
  'use strict';

  var COLS = 16;
  var ROWS = 11;
  var HEX_R = 37;
  var HEX_W = Math.sqrt(3) * HEX_R;
  var HEX_H = 2 * HEX_R;
  var WORLD_W = 1180;
  var WORLD_H = 690;
  var CANVAS_W = WORLD_W;
  var CANVAS_H = WORLD_H;
  var ORIGIN_X = 95;
  var ORIGIN_Y = 72;

  var GRID_W = COLS;
  var GRID_H = ROWS;
  var MOVE_STEP_DURATION = 0.35;
  var AI_TURN_DELAY_MS = 420;
  var AI_ACTION_DELAY_MS = 400;
  var combatSpeed = 1;

  function initCombatSpeedFromSettings() {
    if (DG.Storage && typeof DG.Storage.getSettings === 'function') {
      var s = DG.Storage.getSettings();
      if (s && (s.combatSpeed === 1 || s.combatSpeed === 2 || s.combatSpeed === 3)) {
        combatSpeed = s.combatSpeed;
      }
    }
    return combatSpeed;
  }

  function setCombatSpeed(mult) {
    var m = Number(mult);
    if (m !== 1 && m !== 2 && m !== 3) m = 1;
    combatSpeed = m;
    if (DG.Storage && typeof DG.Storage.setSettings === 'function') {
      DG.Storage.setSettings({ combatSpeed: combatSpeed });
    }
    return combatSpeed;
  }

  function getCombatSpeed() {
    return combatSpeed;
  }

  function getEffectiveMoveStepDuration() {
    return MOVE_STEP_DURATION / combatSpeed;
  }

  function getEffectiveAiTurnDelay() {
    return Math.max(45, Math.round(AI_TURN_DELAY_MS / combatSpeed));
  }

  function getEffectiveAiActionDelay() {
    return Math.max(45, Math.round(AI_ACTION_DELAY_MS / combatSpeed));
  }

  var MORALE_LABELS = ['Паніка', 'Зламаний', 'Похитнутий', 'Стійкий', 'Впевнений'];
  var MORALE_COLORS = ['#c23b3b', '#d97236', '#d8b44c', '#c8c2b4', '#69b870'];

  var WEATHERS = {
    clear_day: { id: 'clear_day', name: 'Ясний день', icon: '☼', rangedHitDelta: 0, rangeDelta: 0, nightTint: null },
    night: { id: 'night', name: 'Ніч (смолоскипи)', icon: '☾', rangedHitDelta: -20, rangeDelta: -2, nightTint: 'rgba(10, 16, 38, 0.44)' },
    rain_fog: { id: 'rain_fog', name: 'Злива та туман', icon: '✧', rangedHitDelta: -20, rangeDelta: -1, nightTint: 'rgba(26, 36, 46, 0.28)' }
  };

  var BARE_FISTS = {
    id: 'fists',
    name: 'Голі кулаки',
    slot: 'weapon',
    tier: 1,
    minDmg: 6,
    maxDmg: 12,
    armorMult: 0.45,
    pierce: 0.25,
    apCost: 3,
    fatCost: 5,
    hitBonus: 5,
    range: 1,
    visual: 'fists'
  };

  function getUnitWeapon(unit) {
    if (unit && unit._naturalWeapon) return unit._naturalWeapon;
    if (!unit || !unit.weaponId) return BARE_FISTS;
    return (DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[unit.weaponId]) || BARE_FISTS;
  }

  var activeBattle = null;
  var activeBattleStateRef = null;
  var hoverHex = null;
  var aiTimer = null;
  var floatTexts = [];
  var projectiles = [];
  var particles = [];
  var swingArcs = [];
  var onBattleFinishCallback = null;
  var activeCanvasRef = null;
  var activeRenderHudCb = null;

  // ===== ГЕКСАГОНАЛЬНА МАТЕМАТИКА (Pointy-top Odd-R) =====
  function offsetToCube(col, row) {
    var x = col - ((row - (row & 1)) >> 1);
    var z = row;
    var y = -x - z;
    return { x: x, y: y, z: z };
  }

  function cubeToOffset(x, y, z) {
    var col = x + ((z - (z & 1)) >> 1);
    var row = z;
    return { col: col, row: row };
  }

  function cubeRound(fx, fy, fz) {
    var rx = Math.round(fx);
    var ry = Math.round(fy);
    var rz = Math.round(fz);
    var xDiff = Math.abs(rx - fx);
    var yDiff = Math.abs(ry - fy);
    var zDiff = Math.abs(rz - fz);

    if (xDiff > yDiff && xDiff > zDiff) {
      rx = -ry - rz;
    } else if (yDiff > zDiff) {
      ry = -rx - rz;
    } else {
      rz = -rx - ry;
    }
    return { x: rx, y: ry, z: rz };
  }

  function hexDistance(c1, r1, c2, r2) {
    var a = offsetToCube(c1, r1);
    var b = offsetToCube(c2, r2);
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
  }

  function hexNeighbors(col, row) {
    var odd = (row & 1) === 1;
    var dirs = odd
      ? [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]]
      : [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]];
    var out = [];
    for (var i = 0; i < dirs.length; i++) {
      var nc = col + dirs[i][0];
      var nr = row + dirs[i][1];
      if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS) {
        out.push({ col: nc, row: nr });
      }
    }
    return out;
  }

  function hexToPixel(col, row) {
    var x = ORIGIN_X + HEX_W * (col + 0.5 * (row & 1));
    var y = ORIGIN_Y + HEX_R * 1.5 * row;
    return { x: x, y: y };
  }

  function pixelToHex(px, py) {
    var lx = px - ORIGIN_X;
    var ly = py - ORIGIN_Y;
    var q = (Math.sqrt(3) / 3 * lx - (1 / 3) * ly) / HEX_R;
    var r = ((2 / 3) * ly) / HEX_R;
    var rounded = cubeRound(q, -q - r, r);
    var off = cubeToOffset(rounded.x, rounded.y, rounded.z);
    if (off.col < 0 || off.col >= COLS || off.row < 0 || off.row >= ROWS) return null;
    return off;
  }

  function clampBattleCamera(battle, viewW, viewH) {
    if (!battle || !battle.camera) return;
    var cam = battle.camera;
    var vw = viewW || WORLD_W;
    var vh = viewH || WORLD_H;
    var isLandscapeCompact = vh <= 480 && vw > vh;
    var isPortraitMobile = vw <= 768 && vh >= vw;
    var isNarrow = isPortraitMobile || isLandscapeCompact || vw <= 900;
    var minZoom = isLandscapeCompact ? 0.46 : (isPortraitMobile ? 0.55 : 0.60);
    cam.zoom = DG.Utils.clamp(cam.zoom || 1, minZoom, 1.75);
    var scaledW = WORLD_W * cam.zoom;
    var scaledH = WORLD_H * cam.zoom;
    if (isLandscapeCompact) {
      if (scaledW > vw) {
        cam.x = DG.Utils.clamp(cam.x, vw - scaledW - 16, 16);
      } else {
        cam.x = Math.round((vw - scaledW) * 0.5);
      }
      var minYLand = Math.min(-60, vh - scaledH - 86);
      var maxYLand = Math.max(46, Math.round((vh - scaledH) * 0.42));
      cam.y = DG.Utils.clamp(cam.y, minYLand, maxYLand);
      return;
    }
    if (isNarrow) {
      if (scaledW > vw) {
        cam.x = DG.Utils.clamp(cam.x, vw - scaledW - 14, 14);
      } else {
        cam.x = Math.round((vw - scaledW) * 0.5);
      }
      var minYMob = Math.min(-180, vh - scaledH - 210);
      var maxYMob = Math.max(88, Math.round((vh - scaledH) * 0.36));
      cam.y = DG.Utils.clamp(cam.y, minYMob, maxYMob);
      return;
    }
    // Дозволяємо вільний відступ знизу і зліва, щоб нижня ліва панель не перекривала жодного гекса
    var minX = Math.min(-180, vw - scaledW - 180);
    var maxX = Math.max(260, vw * 0.45);
    var minY = Math.min(-260, vh - scaledH - 280);
    var maxY = Math.max(140, vh * 0.35);
    cam.x = DG.Utils.clamp(cam.x, minX, maxX);
    cam.y = DG.Utils.clamp(cam.y, minY, maxY);
  }

  function resetBattleCamera(battle, viewW, viewH) {
    if (!battle) return null;
    var vw = (viewW && viewW > 120) ? viewW : WORLD_W;
    var vh = (viewH && viewH > 120) ? viewH : WORLD_H;
    var isLandscapeCompact = vh <= 480 && vw > vh;
    var isPortraitMobile = vw <= 768 && vh >= vw;
    if (isLandscapeCompact) {
      var landZoom = DG.Utils.clamp(Math.min((vw - 24) / WORLD_W, (vh - 116) / (WORLD_H * 0.84)), 0.48, 0.78);
      var lFocus = (battle.units || []).find(function (u) { return u.isPlayerSide && u.alive && !u.fled; });
      var lTargetX = WORLD_W * 0.48;
      var lTargetY = WORLD_H * 0.48;
      if (lFocus) {
        var lfpt = hexToPixel(lFocus.col, lFocus.row);
        lTargetX = Math.min(WORLD_W * 0.52, lfpt.x + HEX_W * 2.4);
        lTargetY = lfpt.y;
      }
      battle.camera = {
        zoom: landZoom,
        x: Math.round(vw * 0.5 - lTargetX * landZoom),
        y: Math.round(vh * 0.45 - lTargetY * landZoom),
        initialized: true,
        _viewW: vw,
        _viewH: vh
      };
      clampBattleCamera(battle, vw, vh);
      return battle.camera;
    }
    if (isPortraitMobile || vw <= 900) {
      var mobZoom = DG.Utils.clamp(Math.min((vh - 280) / (WORLD_H * 0.92), 0.84), 0.58, 0.84);
      var activeU = getActiveTurnUnit(battle);
      var focusUnit = (activeU && activeU.isPlayerSide && activeU.alive && !activeU.fled)
        ? activeU
        : (battle.units || []).find(function (u) { return u.isPlayerSide && u.alive && !u.fled; });
      var targetX = WORLD_W * 0.40;
      var targetY = WORLD_H * 0.48;
      if (focusUnit) {
        var fpt = hexToPixel(focusUnit.col, focusUnit.row);
        targetX = Math.min(WORLD_W * 0.48, fpt.x + HEX_W * 1.15);
        targetY = fpt.y;
      }
      battle.camera = {
        zoom: mobZoom,
        x: Math.round(vw * 0.42 - targetX * mobZoom),
        y: Math.round(vh * 0.40 - targetY * mobZoom),
        initialized: true,
        _viewW: vw,
        _viewH: vh
      };
      clampBattleCamera(battle, vw, vh);
      return battle.camera;
    }
    var fitZoom = DG.Utils.clamp(Math.min((vw - 40) / WORLD_W, (vh - 140) / WORLD_H), 0.72, 1.15);
    battle.camera = {
      zoom: fitZoom,
      x: Math.round((vw - WORLD_W * fitZoom) * 0.5 + 16),
      y: Math.round((vh - WORLD_H * fitZoom) * 0.5 - 32),
      initialized: true,
      _viewW: vw,
      _viewH: vh
    };
    clampBattleCamera(battle, vw, vh);
    return battle.camera;
  }

  function panBattleCamera(battle, dx, dy, viewW, viewH) {
    if (!battle) return;
    if (!battle.camera) resetBattleCamera(battle, viewW, viewH);
    battle.camera.x += dx;
    battle.camera.y += dy;
    clampBattleCamera(battle, viewW, viewH);
  }

  function zoomBattleCamera(battle, factor, anchorX, anchorY, viewW, viewH) {
    if (!battle) return;
    if (!battle.camera) resetBattleCamera(battle, viewW, viewH);
    var cam = battle.camera;
    var oldZoom = cam.zoom || 1;
    var newZoom = DG.Utils.clamp(oldZoom * factor, 0.60, 1.75);
    if (Math.abs(newZoom - oldZoom) < 0.001) return;
    var ax = anchorX != null ? anchorX : (viewW || WORLD_W) * 0.5;
    var ay = anchorY != null ? anchorY : (viewH || WORLD_H) * 0.5;
    var wx = (ax - cam.x) / oldZoom;
    var wy = (ay - cam.y) / oldZoom;
    cam.zoom = newZoom;
    cam.x = ax - wx * newZoom;
    cam.y = ay - wy * newZoom;
    clampBattleCamera(battle, viewW, viewH);
  }

  function focusCameraOnUnit(battle, unit, viewW, viewH) {
    if (!battle || !unit) return;
    if (!battle.camera) resetBattleCamera(battle, viewW, viewH);
    var vw = (viewW && viewW > 120) ? viewW : WORLD_W;
    var vh = (viewH && viewH > 120) ? viewH : WORLD_H;
    var pt = hexToPixel(unit.col, unit.row);
    var z = battle.camera.zoom || 1;
    var isLand = vh <= 480 && vw > vh;
    battle.camera.x = Math.round(vw * (vw <= 900 ? 0.48 : 0.52) - pt.x * z);
    battle.camera.y = Math.round(vh * (isLand ? 0.45 : (vw <= 900 ? 0.40 : 0.42)) - pt.y * z);
    clampBattleCamera(battle, vw, vh);
  }

  function screenToWorld(canvas, battle, clientX, clientY) {
    var vw = (canvas && canvas.width) || WORLD_W;
    var vh = (canvas && canvas.height) || WORLD_H;
    var rect = (canvas && canvas.getBoundingClientRect) ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: vw, height: vh };
    var sx = ((clientX - rect.left) / Math.max(1, rect.width)) * vw;
    var sy = ((clientY - rect.top) / Math.max(1, rect.height)) * vh;
    var cam = (battle && battle.camera && battle.camera.initialized) ? battle.camera : { x: 0, y: 0, zoom: 1 };
    return {
      x: (sx - cam.x) / (cam.zoom || 1),
      y: (sy - cam.y) / (cam.zoom || 1),
      screenX: sx,
      screenY: sy
    };
  }

  function hexLine(c1, r1, c2, r2) {
    var n = hexDistance(c1, r1, c2, r2);
    if (n === 0) return [{ col: c1, row: r1 }];
    var a = offsetToCube(c1, r1);
    var b = offsetToCube(c2, r2);
    var results = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var fx = a.x + (b.x - a.x) * t + 1e-6;
      var fy = a.y + (b.y - a.y) * t + 1e-6;
      var fz = a.z + (b.z - a.z) * t - 2e-6;
      var c = cubeRound(fx, fy, fz);
      var off = cubeToOffset(c.x, c.y, c.z);
      if (off.col >= 0 && off.col < COLS && off.row >= 0 && off.row < ROWS) {
        if (!results.length || results[results.length - 1].col !== off.col || results[results.length - 1].row !== off.row) {
          results.push(off);
        }
      }
    }
    return results;
  }

  function getConeHexes(attacker, target) {
    if (!attacker || !target) return [];
    var d = hexDistance(attacker.col, attacker.row, target.col, target.row);
    if (d === 0) return [];
    var ax = hexToPixel(attacker.col, attacker.row);
    var tx = hexToPixel(target.col, target.row);
    var baseAng = Math.atan2(tx.y - ax.y, tx.x - ax.x);

    var cone = [{ col: target.col, row: target.row }];
    var neigh = hexNeighbors(target.col, target.row);
    var scored = [];
    neigh.forEach(function (nb) {
      if (nb.col === attacker.col && nb.row === attacker.row) return;
      var np = hexToPixel(nb.col, nb.row);
      var nd = hexDistance(attacker.col, attacker.row, nb.col, nb.row);
      var ang = Math.atan2(np.y - ax.y, np.x - ax.x);
      var diff = Math.abs(Math.atan2(Math.sin(ang - baseAng), Math.cos(ang - baseAng)));
      if (nd >= d && nd <= d + 1 && diff < 0.72) {
        scored.push({ col: nb.col, row: nb.row, diff: diff });
      }
    });
    scored.sort(function (a, b) { return a.diff - b.diff; });
    for (var i = 0; i < Math.min(2, scored.length); i++) {
      cone.push({ col: scored[i].col, row: scored[i].row });
    }
    return cone;
  }

  // ===== ГЕНЕРАЦІЯ ГЕКСАГОНАЛЬНОГО ПОЛЯ БОЮ =====
  function generateHexGrid(seed) {
    var rng = DG.Utils.createRng(seed || Date.now());
    var grid = new Array(COLS * ROWS);
    var roadRow = Math.floor(ROWS / 2);

    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var idx = r * COLS + c;
        var roll = rng();
        var t = 'flat';

        // Звивистий тракт по центру карти
        var roadCenter = roadRow + Math.round(Math.sin(c * 0.48) * 1.1);
        if (r === roadCenter && c >= 1 && c <= COLS - 2) {
          t = 'road';
        } else if (c >= 3 && c <= COLS - 4) {
          if (roll < 0.09) t = 'forest';
          else if (roll < 0.14) t = 'rock';
          else if (roll < 0.25) t = 'hill';
          else if (roll < 0.34) t = 'mud';
        } else if (roll < 0.10) {
          t = 'hill';
        }
        grid[idx] = t;
      }
    }
    return grid;
  }

  function hasUnitPerk(unit, perkId) {
    return Boolean(unit && Array.isArray(unit.perks) && unit.perks.indexOf(perkId) !== -1);
  }

  function buildEnemyUnitFromArch(arch, idx, isCommander, encounter) {
    var wp = DG.Data.ITEMS[arch.weapon] || DG.Data.ITEMS.wood_axe;
    var sh = arch.shield && DG.Data.ITEMS[arch.shield] ? DG.Data.ITEMS[arch.shield] : null;
    var cmdName = isCommander && encounter.commanderName
      ? encounter.commanderName
      : (isCommander ? DG.Utils.pick(DG.Data.MALE_NAMES) + ' (' + arch.name + ')' : arch.name);

    return {
      uid: 'enemy_' + idx,
      isPlayerSide: false,
      isCommander: isCommander,
      specialClass: arch.specialClass || null,
      isBeast: Boolean(arch.isBeast),
      beastKind: arch.beastKind || null,
      isOrc: Boolean(arch.isOrc),
      isUndead: Boolean(arch.isUndead || arch.isZombie),
      isZombie: Boolean(arch.isZombie),
      undeadKind: arch.undeadKind || null,
      isVampire: Boolean(arch.isVampire),
      vampireTier: arch.vampireTier || 0,
      lifesteal: arch.lifesteal || 0,
      hasShadowStep: Boolean(arch.hasShadowStep),
      shadowStepCd: 0,
      isWerewolf: Boolean(arch.isWerewolf),
      werewolfBeastMode: Boolean(arch.isWerewolf),
      regenPerTurn: arch.regenPerTurn || 0,
      clawsAttacks: arch.clawsAttacks || 1,
      isWitch: Boolean(arch.isWitch),
      hasCharm: Boolean(arch.hasCharm),
      charmCd: 0,
      mireCd: 0,
      isNecromancer: Boolean(arch.isNecromancer),
      prefersBackline: Boolean(arch.prefersBackline),
      raiseCd: 0,
      infectType: arch.infectType || null,
      infectChance: arch.infectChance || 0,
      isInquisitor: Boolean(arch.isInquisitor),
      isThrall: Boolean(arch.isThrall),
      isSummoned: Boolean(arch.isSummoned),
      isBoss: Boolean(arch.isBoss),
      bossId: arch.id || null,
      isArchlich: Boolean(arch.isArchlich),
      isOrcTitan: Boolean(arch.isOrcTitan),
      isCursedKing: Boolean(arch.isCursedKing),
      isBloodPatriarch: Boolean(arch.isBloodPatriarch),
      armorLocked: arch.specialClass === 'cursed_knight',
      dyingFuryUsed: false,
      dyingFuryActive: false,
      silencedTurns: 0,
      fragilityTurns: 0,
      poisonTurns: 0,
      rageInjectionTurns: 0,
      rageCrashPending: false,
      rageFatPen: 25,
      rageHpPen: 10,
      apPenaltyNextTurn: 0,
      stealthed: false,
      vampireTurned: false,
      summonCd: 0,
      cleaveCd: 0,
      fearAuraCd: 0,
      name: cmdName,
      role: arch.name,
      rank: arch.rank || 'novice',
      hp: arch.hp,
      maxHp: arch.hp,
      headArmor: arch.headArmor,
      maxHeadArmor: arch.headArmor,
      bodyArmor: arch.bodyArmor,
      maxBodyArmor: arch.bodyArmor,
      ap: arch.isZombie ? 6 : 9,
      apMax: arch.isZombie ? 6 : 9,
      fatigue: 0,
      maxFatigue: arch.fat || 96,
      initiative: arch.init || 98,
      meleeSkill: arch.melee,
      rangedSkill: arch.ranged || 35,
      meleeDef: (arch.def || 5) + (sh ? sh.defBonus : 0),
      rangedDef: (arch.rdef || arch.def || 5) + (sh ? sh.defBonus : 0),
      resolve: arch.resolve || 45,
      moraleLevel: arch.isZombie ? 2 : 3,
      shieldwall: false,
      loaded: true,
      berserkUsedThisTurn: false,
      frenzyTurns: 0,
      bleedTurns: 0,
      stunnedTurns: 0,
      nettedTurns: 0,
      charmedTurns: 0,
      fireBlockedRegenTurns: 0,
      armorAttachment: null,
      waitedRound: 0,
      shakeTime: 0,
      lungeX: 0,
      lungeY: 0,
      weaponId: wp.id,
      shieldId: sh ? sh.id : null,
      armorVisual: arch.armorVisual || 'gambeson',
      helmVisual: arch.helmVisual !== undefined ? arch.helmVisual : 'cap',
      equipment: {
        weapon: wp.id,
        shield: sh ? sh.id : null,
        helmet: arch.helmVisual === 'greathelm' ? 'great_helm' : (arch.helmVisual === 'kettle' ? 'kettle_helm' : (arch.helmVisual === 'cap' ? 'padded_cap' : null)),
        armor: arch.armorVisual === 'plate' ? 'half_plate' : (arch.armorVisual === 'chainmail' ? 'chainmail' : 'gambeson'),
        accessory: null,
        bag1: arch.bag1 || (wp.isRanged ? 'rusty_sword' : ((arch.id === 'bandit_raider' || arch.id === 'bandit_leader' || arch.id === 'mercenary_captain') ? 'throwing_net' : null)),
        bag2: arch.bag2 || ((arch.id === 'swamp_witch' || arch.id === 'necromancer' || arch.id === 'enemy_crossbowman' || arch.id === 'bandit_poacher') ? 'smoke_bomb' : null),
        bag3: null,
        bag4: null
      },
      perks: Array.isArray(arch.perks) ? arch.perks.slice() : [],
      xpValue: arch.xp || 35,
      alive: true,
      fled: false,
      dna: DG.Portrait.generateDNA(Math.random, 'male'),
      age: DG.Utils.randInt(22, 44),
      injuries: [],
      heraldryColor: encounter.heraldryColor || '#5e1f1f'
    };
  }

  function buildEncounterEnemies(encounter, playerAvgLevel) {
    var specs = [];
    var kind = encounter.kind || 'bandits';
    var tier = encounter.tier || 1;
    var archMap = DG.Data.ENEMY_ARCHETYPES;

    if (Array.isArray(encounter.enemyComposition) && encounter.enemyComposition.length > 0) {
      encounter.enemyComposition.forEach(function (ek, idx) {
        var eArch = archMap[ek];
        if (eArch) {
          specs.push({ arch: eArch, isCommander: idx === encounter.enemyComposition.length - 1 });
        }
      });
      if (!specs.length) {
        specs.push({ arch: archMap.orc_chieftain || archMap.bandit_raider, isCommander: true });
      }
    } else if (kind === 'orc_chieftain_duel') {
      if (archMap.orc_warrior) specs.push({ arch: archMap.orc_warrior, isCommander: false });
      specs.push({ arch: archMap.orc_chieftain || archMap.orc_warlord, isCommander: true });
    } else if (kind === 'cursed_haven_raid') {
      if (archMap.skeleton_warrior) specs.push({ arch: archMap.skeleton_warrior, isCommander: false });
      if (archMap.ghoul) specs.push({ arch: archMap.ghoul, isCommander: false });
      if (archMap.necromancer) specs.push({ arch: archMap.necromancer, isCommander: false });
      specs.push({ arch: archMap.elder_vampire || archMap.vampire_duelist, isCommander: true });
    } else if (kind === 'bounty_hunter') {
      var capLvl = Math.max(2, encounter.captainLevel || (tier + 1));
      specs.push({ arch: archMap.bandit_raider, isCommander: false });
      specs.push({ arch: archMap.enemy_crossbowman, isCommander: false });
      if (capLvl >= 4) specs.push({ arch: archMap.feudal_man_at_arms, isCommander: false });
      var baseCapArch = archMap.mercenary_captain || archMap.hedge_knight;
      var capArch = Object.assign({}, baseCapArch, {
        name: encounter.commanderName || 'Капітан Мисливців за Головами',
        hp: (baseCapArch.hp || 94) + Math.max(0, capLvl - 1) * 12,
        melee: (baseCapArch.melee || 75) + Math.max(0, capLvl - 1) * 3,
        def: (baseCapArch.def || 16) + Math.max(0, capLvl - 1) * 2,
        weapon: capLvl >= 5 ? 'tournament_blade' : 'greatsword',
        bag1: 'throwing_net',
        perks: Array.isArray(baseCapArch.perks)
          ? baseCapArch.perks.concat(encounter.uniquePerk ? [encounter.uniquePerk] : [])
          : (encounter.uniquePerk ? [encounter.uniquePerk, 'berserk'] : ['berserk'])
      });
      specs.push({ arch: capArch, isCommander: true, isBountyCaptain: true });
    } else if (kind === 'crisis_eclipse') {
      specs.push({ arch: archMap.skeleton_warrior, isCommander: false });
      specs.push({ arch: archMap.skeleton_warrior, isCommander: false });
      specs.push({ arch: archMap.necromancer, isCommander: false });
      specs.push({ arch: archMap.elder_vampire || archMap.vampire_duelist, isCommander: false });
      specs.push({ arch: archMap.wight_lord || archMap.house_knight, isCommander: true });
    } else if (kind === 'crisis_crusade' || kind === 'crisis_inquisition') {
      specs.push({ arch: archMap.feudal_man_at_arms, isCommander: false });
      specs.push({ arch: archMap.inquisitor_hunter, isCommander: false });
      specs.push({ arch: archMap.inquisitor_hunter, isCommander: false });
      specs.push({ arch: archMap.house_knight, isCommander: false });
      specs.push({ arch: archMap.inquisitor_captain, isCommander: true });
    } else if (kind === 'crisis_horde') {
      specs.push({ arch: archMap.orc_warrior, isCommander: false });
      specs.push({ arch: archMap.orc_warrior, isCommander: false });
      specs.push({ arch: archMap.berserker || archMap.orc_warrior, isCommander: false });
      specs.push({ arch: archMap.lindwurm_spawn || archMap.orc_warlord, isCommander: true });
    } else if (kind === 'crisis_plague') {
      specs.push({ arch: archMap.ghoul, isCommander: false });
      specs.push({ arch: archMap.ghoul, isCommander: false });
      specs.push({ arch: archMap.swamp_witch || archMap.necromancer, isCommander: false });
      specs.push({ arch: archMap.wight_lord || archMap.necromancer, isCommander: true });
    } else if (kind === 'crisis_blood_moon') {
      specs.push({ arch: archMap.blood_thrall, isCommander: false });
      specs.push({ arch: archMap.feral_vampire, isCommander: false });
      specs.push({ arch: archMap.vampire_duelist, isCommander: false });
      specs.push({ arch: archMap.elder_vampire || archMap.vampire_duelist, isCommander: true });
    } else if (kind === 'crisis_final_battle') {
      var cIdFin = encounter.crisisId || 'northern_horde';
      if (cIdFin === 'great_plague') {
        specs.push({ arch: archMap.ghoul, isCommander: false });
        specs.push({ arch: archMap.ghoul, isCommander: false });
        specs.push({ arch: archMap.swamp_witch || archMap.necromancer, isCommander: false });
        specs.push({ arch: archMap.boss_archlich || archMap.wight_lord, isCommander: true, isBoss: true });
      } else if (cIdFin === 'inquisition_hunt') {
        specs.push({ arch: archMap.inquisitor_hunter, isCommander: false });
        specs.push({ arch: archMap.house_knight, isCommander: false });
        specs.push({ arch: archMap.house_knight, isCommander: false });
        specs.push({ arch: archMap.inquisitor_captain, isCommander: true, isBoss: true });
      } else if (cIdFin === 'blood_moon') {
        specs.push({ arch: archMap.feral_vampire, isCommander: false });
        specs.push({ arch: archMap.vampire_duelist, isCommander: false });
        specs.push({ arch: archMap.elder_vampire, isCommander: false });
        specs.push({ arch: archMap.boss_blood_patriarch || archMap.elder_vampire, isCommander: true, isBoss: true });
      } else {
        specs.push({ arch: archMap.orc_warrior, isCommander: false });
        specs.push({ arch: archMap.berserker || archMap.orc_warrior, isCommander: false });
        specs.push({ arch: archMap.orc_warlord || archMap.orc_warrior, isCommander: false });
        specs.push({ arch: archMap.boss_orc_titan || archMap.orc_warlord, isCommander: true, isBoss: true });
      }
    } else if (kind === 'wolf_shrine' || kind === 'werewolf_pack') {
      var wCount = 1 + Math.min(2, tier);
      for (var wi = 0; wi < wCount; wi++) {
        specs.push({ arch: wi === 0 ? archMap.dire_wolf : archMap.werewolf, isCommander: false });
      }
      specs.push({ arch: tier >= 2 ? archMap.alpha_werewolf : archMap.werewolf, isCommander: true });
    } else if (kind === 'crimson_crypt' || kind === 'vampire_coven') {
      specs.push({ arch: archMap.blood_thrall, isCommander: false });
      specs.push({ arch: archMap.blood_thrall, isCommander: false });
      specs.push({ arch: archMap.feral_vampire, isCommander: false });
      if (tier >= 2) specs.push({ arch: archMap.vampire_duelist, isCommander: false });
      specs.push({ arch: (tier >= 2 || kind === 'crimson_crypt') ? archMap.elder_vampire : archMap.vampire_duelist, isCommander: true });
    } else if (kind === 'black_mire' || kind === 'witch_coven') {
      specs.push({ arch: archMap.ghoul, isCommander: false });
      specs.push({ arch: archMap.blood_thrall, isCommander: false });
      specs.push({ arch: archMap.swamp_witch, isCommander: false });
      if (tier >= 2 && archMap.enemy_leshy) specs.push({ arch: archMap.enemy_leshy, isCommander: false });
      if (tier >= 2) specs.push({ arch: archMap.werewolf, isCommander: false });
      specs.push({ arch: archMap.swamp_witch, isCommander: true });
    } else if (kind === 'inquisitor_squad') {
      specs.push({ arch: archMap.feudal_man_at_arms, isCommander: false });
      specs.push({ arch: archMap.inquisitor_hunter, isCommander: false });
      specs.push({ arch: archMap.inquisitor_hunter, isCommander: false });
      specs.push({ arch: archMap.inquisitor_captain, isCommander: true });
    } else if (kind === 'lair' || kind === 'beast_pack') {
      var gCount = 2 + tier;
      for (var i = 0; i < gCount; i++) {
        specs.push({ arch: i % 2 === 0 ? archMap.dire_wolf : archMap.ghoul, isCommander: false });
      }
      if (tier >= 2 && archMap.enemy_leshy) specs.push({ arch: archMap.enemy_leshy, isCommander: false });
      if (tier >= 3 && archMap.enemy_ulfhednar) specs.push({ arch: archMap.enemy_ulfhednar, isCommander: false });
      specs.push({ arch: tier >= 3 ? archMap.lindwurm_spawn : archMap.werewolf, isCommander: true });
    } else if (kind === 'orc_camp' || kind === 'orc_raider' || kind === 'orc_scout' || kind === 'crisis_orc') {
      var oCount = kind === 'orc_scout' ? 2 + Math.min(2, tier) : (kind === 'crisis_orc' ? 3 + tier : 2 + tier);
      for (var oi = 0; oi < oCount; oi++) {
        if (kind === 'crisis_orc' && oi === 1) specs.push({ arch: archMap.berserker, isCommander: false });
        else specs.push({ arch: (kind !== 'orc_scout' && (oi === 0 || tier >= 2 || kind === 'crisis_orc')) ? archMap.orc_warrior : archMap.orc_young, isCommander: false });
      }
      if (kind === 'crisis_orc' || tier >= 3) {
        specs.push({ arch: archMap.orc_warlord, isCommander: true });
      } else {
        specs.push({ arch: kind === 'orc_scout' ? archMap.orc_young : archMap.orc_warrior, isCommander: true });
      }
    } else if (kind === 'castle_siege') {
      var sCount = 3 + Math.min(2, tier);
      if (encounter.starvePenalty && encounter.starvePenalty >= 0.45) {
        sCount = Math.max(2, sCount - 1);
      }
      for (var si = 0; si < sCount; si++) {
        if (si === 0) specs.push({ arch: archMap.house_knight, isCommander: false });
        else if (si === 1 || si === 3) specs.push({ arch: archMap.enemy_crossbowman, isCommander: false });
        else specs.push({ arch: archMap.feudal_man_at_arms, isCommander: false });
      }
      specs.push({ arch: archMap.house_knight, isCommander: true });
    } else if (kind === 'legendary_lair') {
      var bossKey = encounter.bossId || 'boss_archlich';
      var bossArch = archMap[bossKey] || archMap.boss_archlich;
      if (bossKey === 'boss_orc_titan') {
        specs.push({ arch: archMap.orc_warrior, isCommander: false });
        specs.push({ arch: archMap.orc_warrior, isCommander: false });
        specs.push({ arch: archMap.berserker, isCommander: false });
      } else if (bossKey === 'boss_blood_patriarch') {
        specs.push({ arch: archMap.blood_thrall || archMap.bandit_raider, isCommander: false });
        specs.push({ arch: archMap.feral_vampire || archMap.ghoul, isCommander: false });
        specs.push({ arch: archMap.feral_vampire || archMap.ghoul, isCommander: false });
      } else {
        specs.push({ arch: archMap.skeleton_warrior, isCommander: false });
        specs.push({ arch: archMap.skeleton_warrior, isCommander: false });
        specs.push({ arch: archMap.necromancer || archMap.ghoul, isCommander: false });
      }
      specs.push({ arch: bossArch, isCommander: true });
    } else if (kind === 'graveyard' || kind === 'undead_horde' || kind === 'crisis_undead') {
      var uCount = 2 + tier;
      for (var ui = 0; ui < uCount; ui++) {
        specs.push({ arch: ui === 1 ? archMap.necromancer : (ui % 2 === 0 ? archMap.skeleton_warrior : archMap.ghoul), isCommander: false });
      }
      if (tier >= 3 && archMap.enemy_cursed_knight) specs.push({ arch: archMap.enemy_cursed_knight, isCommander: false });
      specs.push({ arch: (tier >= 2 || kind === 'crisis_undead' || kind === 'graveyard') ? archMap.wight_lord : archMap.necromancer, isCommander: true });
    } else if (kind === 'bandit_camp' || kind === 'bandit_patrol' || kind === 'bandit_scout' || kind === 'bandit_raider') {
      var bCount = kind === 'bandit_scout' ? 2 + Math.min(2, tier) : 2 + tier;
      for (var j = 0; j < bCount; j++) {
        if (j === 1) specs.push({ arch: (tier >= 2 && kind !== 'bandit_scout') ? archMap.enemy_crossbowman : archMap.bandit_poacher, isCommander: false });
        else if (j === 0 && tier >= 2 && kind !== 'bandit_scout') specs.push({ arch: archMap.bandit_raider, isCommander: false });
        else specs.push({ arch: archMap.bandit_thug, isCommander: false });
      }
      if (((kind === 'bandit_raider' && tier >= 2) || (kind === 'bandit_camp' && tier >= 3)) && archMap.enemy_plague_doctor) {
        specs.push({ arch: archMap.enemy_plague_doctor, isCommander: false });
      }
      if (tier >= 3 && kind !== 'bandit_scout') {
        specs.push({ arch: (archMap.enemy_ulfhednar || archMap.berserker), isCommander: false });
      }
      specs.push({ arch: tier >= 3 ? archMap.hedge_knight : (tier >= 2 ? archMap.bandit_leader : archMap.bandit_raider), isCommander: true });
    } else if (kind === 'trade_caravan' || kind === 'supply_caravan') {
      var cCount = 2 + Math.min(2, tier);
      for (var ci = 0; ci < cCount; ci++) {
        specs.push({ arch: (ci === 0 && kind === 'trade_caravan') ? archMap.peasant_worker : archMap.caravan_guard, isCommander: false });
      }
      if (tier >= 2) specs.push({ arch: archMap.enemy_crossbowman, isCommander: false });
      specs.push({ arch: archMap.feudal_man_at_arms, isCommander: true });
    } else if (kind === 'peasants') {
      specs.push({ arch: archMap.peasant_worker, isCommander: false });
      specs.push({ arch: archMap.peasant_worker, isCommander: false });
      specs.push({ arch: archMap.militia_guard, isCommander: true });
    } else if (kind === 'militia' || kind === 'village_raid') {
      specs.push({ arch: archMap.militia_guard, isCommander: false });
      specs.push({ arch: archMap.militia_guard, isCommander: false });
      specs.push({ arch: archMap.bandit_poacher, isCommander: false });
      specs.push({ arch: archMap.feudal_man_at_arms, isCommander: true });
    } else if (kind === 'mercenary_duel') {
      specs.push({ arch: archMap.bandit_raider, isCommander: false });
      specs.push({ arch: archMap.mercenary_captain, isCommander: true });
    } else if (kind === 'tournament_duel') {
      var tRound = encounter.tournamentRound || 1;
      var tArch = tRound >= 3 ? (archMap.enemy_swordmaster || archMap.house_knight) : (tRound === 2 ? archMap.mercenary_captain : archMap.bandit_raider);
      specs.push({ arch: tArch, isCommander: true });
    } else if (kind === 'trial_by_combat') {
      specs.push({ arch: archMap.house_knight || archMap.hedge_knight, isCommander: true });
    } else if (kind === 'wandering_hero_duel') {
      var dh = encounter.duelHero || {};
      var duelBaseArch = (dh.combat || 7) >= 9
        ? (archMap.enemy_swordmaster || archMap.house_knight || archMap.mercenary_captain)
        : (archMap.mercenary_captain || archMap.bandit_raider);
      specs.push({ arch: duelBaseArch, isCommander: true, isWanderingDuelist: true, duelHero: dh });
    } else if (kind === 'peasant_rebels') {
      for (var pi = 0; pi < 3 + Math.min(2, tier); pi++) {
        specs.push({ arch: pi === 0 ? archMap.militia_guard : archMap.peasant_worker, isCommander: false });
      }
      specs.push({ arch: archMap.militia_guard, isCommander: true });
    } else if (kind === 'mercenaries') {
      var mCount = 2 + Math.min(2, tier);
      for (var mi = 0; mi < mCount; mi++) {
        specs.push({ arch: mi === 1 ? archMap.enemy_crossbowman : archMap.bandit_raider, isCommander: false });
      }
      if (tier >= 2 && archMap.enemy_plague_doctor) specs.push({ arch: archMap.enemy_plague_doctor, isCommander: false });
      if (tier >= 3) specs.push({ arch: archMap.enemy_ulfhednar || archMap.enemy_swordmaster, isCommander: false });
      specs.push({ arch: archMap.mercenary_captain, isCommander: true });
    } else {
      var fCount = 2 + Math.min(3, tier);
      for (var k = 0; k < fCount; k++) {
        if (k === 1) specs.push({ arch: tier >= 3 ? archMap.enemy_cannoneer : archMap.enemy_crossbowman, isCommander: false });
        else if (k === 2 && tier >= 3) specs.push({ arch: archMap.enemy_swordmaster, isCommander: false });
        else specs.push({ arch: archMap.feudal_man_at_arms, isCommander: false });
      }
      specs.push({ arch: tier >= 3 ? archMap.house_knight : archMap.hedge_knight, isCommander: true });
    }

    var lvlScale = Number(playerAvgLevel) || 1;
    var isEclipseBattle = Boolean(kind === 'crisis_eclipse' || kind === 'crisis_crusade' || kind === 'crisis_final_battle' || encounter.isEndgameCrisis);
    return specs.map(function (sp, idx) {
      var unit = buildEnemyUnitFromArch(sp.arch, idx, sp.isCommander, encounter);
      if (sp.isBountyCaptain) unit.isBountyCaptain = true;
      if (sp.isWanderingDuelist && sp.duelHero) {
        var dhU = sp.duelHero;
        unit.id = dhU.id || unit.id;
        unit.name = (dhU.epithet && String(dhU.name || '').indexOf(dhU.epithet) === -1)
          ? (dhU.name + ' ' + dhU.epithet)
          : (dhU.name || 'Мандрівний герой');
        unit.role = dhU.title || 'Мандрівний герой';
        unit.gender = dhU.gender || 'male';
        unit.race = dhU.race || 'human';
        unit.dna = dhU.dna || unit.dna;
        unit.avatarSeed = dhU.avatarSeed || dhU.id;
        unit.portraitKey = dhU.portraitKey || null;
        unit.adultPortraitKey = dhU.adultPortraitKey || null;
        unit.heraldryColor = dhU.heraldryColor || '#b89448';
        var dhLvl = Math.max(1, Number(dhU.level || 3));
        var dhComb = Math.max(4, Number(dhU.combat || 7));
        unit.maxHp = Math.round(78 + dhLvl * 8 + dhComb * 3);
        unit.hp = unit.maxHp;
        unit.meleeSkill = Math.round(52 + dhComb * 2.4 + dhLvl * 1.4);
        unit.meleeDef = Math.round(8 + dhComb * 0.9 + dhLvl * 0.7);
        unit.rangedDef = unit.meleeDef;
        unit.headArmor = Math.round(55 + dhLvl * 10);
        unit.maxHeadArmor = unit.headArmor;
        unit.bodyArmor = Math.round(85 + dhLvl * 14);
        unit.maxBodyArmor = unit.bodyArmor;
        unit.weaponId = dhU.weaponId || unit.weaponId || 'arming_sword';
        unit.equipment = Object.assign({}, unit.equipment || {}, { weapon: unit.weaponId });
      }
      if (sp.isBoss) {
        unit.isBoss = true;
        if (encounter.bossName) unit.name = encounter.bossName;
      }
      if (isEclipseBattle && lvlScale >= 5) {
        var extra = lvlScale - 4;
        var hpMult = 1 + extra * 0.14;
        var armMult = 1 + extra * 0.08;
        unit.hp = Math.round(unit.hp * hpMult);
        unit.maxHp = unit.hp;
        unit.meleeSkill = Math.round(unit.meleeSkill + extra * 2.5);
        unit.rangedSkill = Math.round(unit.rangedSkill + extra * 2.5);
        unit.meleeDef = Math.round(unit.meleeDef + extra * 1.5);
        unit.headArmor = Math.round(unit.headArmor * armMult);
        unit.maxHeadArmor = unit.headArmor;
        unit.bodyArmor = Math.round(unit.bodyArmor * armMult);
        unit.maxBodyArmor = unit.bodyArmor;
      }
      return unit;
    });
  }

  function getUnitEffectiveInitiative(u) {
    if (!u || !u.alive || u.fled) return -999;
    var pen = Math.floor((u.fatigue || 0) * 0.5) + (u.moraleLevel <= 1 ? 10 : 0);
    return Math.max(5, (u.initiative || 95) - pen);
  }

  function buildRoundTurnOrder(battle) {
    var aliveUnits = battle.units.filter(function (u) { return u.alive && !u.fled; });
    aliveUnits.sort(function (a, b) {
      var diff = getUnitEffectiveInitiative(b) - getUnitEffectiveInitiative(a);
      if (diff !== 0) return diff;
      if (a.isPlayerSide !== b.isPlayerSide) return a.isPlayerSide ? -1 : 1;
      return a.uid < b.uid ? -1 : 1;
    });
    battle.turnOrder = aliveUnits.map(function (u) { return u.uid; });
    battle.turnIndex = 0;
  }

  function getHexEffect(battle, col, row, kind) {
    if (!battle || !Array.isArray(battle.hexEffects)) return null;
    return battle.hexEffects.find(function (fx) {
      return fx.col === col && fx.row === row && (!kind || fx.kind === kind) && fx.turnsLeft > 0;
    }) || null;
  }

  function addHexEffect(battle, col, row, kind, turns) {
    if (!battle) return;
    if (!Array.isArray(battle.hexEffects)) battle.hexEffects = [];
    var existing = getHexEffect(battle, col, row, kind);
    if (existing) {
      existing.turnsLeft = Math.max(existing.turnsLeft, turns || 2);
    } else {
      battle.hexEffects.push({ col: col, row: row, kind: kind, turnsLeft: turns || 2 });
    }
  }

  function tickHexEffects(battle) {
    if (!battle || !Array.isArray(battle.hexEffects)) return;
    battle.hexEffects = battle.hexEffects.filter(function (fx) {
      fx.turnsLeft -= 1;
      return fx.turnsLeft > 0;
    });
  }

  function hasAdjacentShieldbrother(battle, unit) {
    if (!battle || !unit || !Array.isArray(unit.bondIds) || !unit.bondIds.length) return false;
    for (var i = 0; i < battle.units.length; i++) {
      var ally = battle.units[i];
      if (!ally.alive || ally.fled || ally.uid === unit.uid || ally.isPlayerSide !== unit.isPlayerSide) continue;
      if (!ally.sourceId) continue;
      if (unit.bondIds.indexOf(ally.sourceId) !== -1 && hexDistance(ally.col, ally.row, unit.col, unit.row) === 1) {
        return true;
      }
    }
    return false;
  }

  function applyFireBurnToUnit(state, battle, unit, dmgAmt) {
    if (!unit || !unit.alive || unit.fled) return;
    var burn = typeof dmgAmt === 'number' ? dmgAmt : 10;
    if (unit.specialClass === 'leshy') burn = burn * 2;
    unit.fireBlockedRegenTurns = Math.max(unit.fireBlockedRegenTurns || 0, 2);
    unit.hp = Math.max(0, unit.hp - burn);
    addFloatText(unit.col, unit.row, 'Вогонь -' + burn + '!', '#ff8438');
    pushBattleLog(battle, '⚑ ' + unit.name + ' отримує ' + burn + ' урону від вогню (регенерацію заблоковано)!');
    if (unit.hp <= 0) {
      unit.alive = false;
      pushBattleLog(battle, unit.name + ' згорів у полум\'ї!');
      if (unit.isLord) battle.lordDiedInBattle = true;
      checkBattleEnd(state || null, battle);
    }
  }

  var SPECIAL_SKILL_COOLDOWNS = {
    hypnotic_gaze: 2,
    witch_charm: 3,
    predator_leap: 2,
    bark_shield: 2,
    bat_swarm: 2,
    rage_injection: 2,
    war_cry: 2,
    dread_aura: 2
  };

  function getSpecialSkillScale(caster) {
    var lvl = (caster && caster.level) ? caster.level : 1;
    return 1 + Math.min(0.60, Math.max(0, lvl - 1) * 0.06);
  }

  function beginUnitTurn(state, battle, unit) {
    if (!unit || !unit.alive || unit.fled) return;
    if (unit._beganTurnRound === battle.round) return;
    unit._beganTurnRound = battle.round;
    if (unit.skillCooldowns) {
      Object.keys(unit.skillCooldowns).forEach(function (k) {
        if (unit.skillCooldowns[k] > 0) unit.skillCooldowns[k] -= 1;
        if (unit.skillCooldowns[k] <= 0) delete unit.skillCooldowns[k];
      });
    }
    var apStart = unit.apMax;
    if ((unit.apPenaltyNextTurn || 0) > 0) {
      apStart = Math.max(0, apStart - unit.apPenaltyNextTurn);
      unit.apPenaltyNextTurn = 0;
      addFloatText(unit.col, unit.row, '-AP Гіпноз', '#d27df2');
    }
    unit.ap = apStart;
    unit.fatigue = Math.max(0, (unit.fatigue || 0) - 15);
    unit.shieldwall = false;
    unit.spearwall = false;
    unit.berserkUsedThisTurn = false;
    unit.movedThisTurn = false;
    if ((unit.frenzyTurns || 0) > 0) unit.frenzyTurns -= 1;
    if ((unit.nettedTurns || 0) > 0) unit.nettedTurns -= 1;
    if ((unit.fireBlockedRegenTurns || 0) > 0) unit.fireBlockedRegenTurns -= 1;
    if ((unit.silencedTurns || 0) > 0) unit.silencedTurns -= 1;
    if ((unit.fragilityTurns || 0) > 0) unit.fragilityTurns -= 1;
    if ((unit.shadowStepCd || 0) > 0) unit.shadowStepCd -= 1;
    if ((unit.charmCd || 0) > 0) unit.charmCd -= 1;
    if ((unit.mireCd || 0) > 0) unit.mireCd -= 1;
    if ((unit.raiseCd || 0) > 0) unit.raiseCd -= 1;
    if ((unit.summonCd || 0) > 0) unit.summonCd -= 1;
    if ((unit.cleaveCd || 0) > 0) unit.cleaveCd -= 1;
    if ((unit.fearAuraCd || 0) > 0) unit.fearAuraCd -= 1;
    if ((unit.dreadAuraTurns || 0) > 0) unit.dreadAuraTurns -= 1;
    if ((unit.barkThornsTurns || 0) > 0) unit.barkThornsTurns -= 1;
    if ((unit.nightWingsTurns || 0) > 0) unit.nightWingsTurns -= 1;
    if ((unit.stranglerDefPenTurns || 0) > 0) unit.stranglerDefPenTurns -= 1;
    if ((unit.mesmerizeDefPenTurns || 0) > 0) unit.mesmerizeDefPenTurns -= 1;
    if ((unit.harassedTurns || 0) > 0) unit.harassedTurns -= 1;

    var uHelmObj = (unit.equipment && unit.equipment.helmet && DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS[unit.equipment.helmet] : null;
    if ((unit.specialClass === 'plague_doctor' && hasUnitPerk(unit, 'pd_masked_resilience')) ||
        unit.race === 'leshy' || unit.specialClass === 'leshy' ||
        (uHelmObj && (uHelmObj.poisonResist || 0) >= 0.8)) {
      unit.poisonTurns = 0;
      unit._potentPoison = false;
    }

    // Природна регенерація перевертня (+6 HP/хід) та лісовика у лісі (+8 HP/хід)
    if (!((unit.fireBlockedRegenTurns || 0) > 0) && unit.hp > 0 && unit.hp < unit.maxHp) {
      var curHexT = getHexTerrain(battle, unit.col, unit.row);
      var raceRegen = 0;
      if (unit.isWerewolf || unit.curse === 'werewolf' || unit.race === 'werewolf') {
        raceRegen = 6;
      } else if ((unit.race === 'leshy' || unit.specialClass === 'leshy') && curHexT && (curHexT.id === 'forest' || curHexT.id === 'mud')) {
        raceRegen = 8;
      }
      if (raceRegen > 0) {
        var rHeal = Math.min(unit.maxHp - unit.hp, raceRegen);
        unit.hp += rHeal;
        addFloatText(unit.col, unit.row, '+' + rHeal + ' Реген.', '#5eb868');
      }
    }

    // Отрута (від Чумного Лікаря) ігнорує броню, нежить не отруюється
    if ((unit.poisonTurns || 0) > 0) {
      unit.poisonTurns -= 1;
      if (!unit.isUndead && !unit.isZombie) {
        var pDmg = unit._potentPoison ? 10 : 7;
        if (unit._potentPoison && (unit.bodyArmor || 0) > 0) {
          unit.bodyArmor = Math.max(0, (unit.bodyArmor || 0) - 8);
        }
        unit.hp = Math.max(0, unit.hp - pDmg);
        addFloatText(unit.col, unit.row, 'Отрута -' + pDmg, '#58c98f');
        pushBattleLog(battle, '◆ ' + unit.name + ' втрачає ' + pDmg + ' HP від чумної отрути.');
        if (unit.poisonTurns <= 0) unit._potentPoison = false;
        if (unit.hp <= 0) {
          handleUnitDeath(state || null, battle, null, unit);
          checkBattleEnd(state || null, battle);
          return;
        }
      } else {
        if (unit.poisonTurns <= 0) unit._potentPoison = false;
      }
    }

    // Відкат Ін'єкції сказу
    if ((unit.rageInjectionTurns || 0) > 0) {
      unit.rageInjectionTurns -= 1;
      if (unit.rageInjectionTurns === 0 && unit.rageCrashPending) {
        unit.rageCrashPending = false;
        unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + (unit.rageFatPen || 25));
        unit.hp = Math.max(1, unit.hp - (unit.rageHpPen || 10));
        addFloatText(unit.col, unit.row, 'Відкат сказу!', '#d98a38');
        pushBattleLog(battle, '✧ У ' + unit.name + ' закінчилася дія Ін\'єкції сказу (+' + (unit.rageFatPen || 25) + ' Втоми, -' + (unit.rageHpPen || 10) + ' HP).');
      }
    }

    // Зомбі, Гончак Смерті, Холодна Кров дампіра та Моховий Щит лісовика: імунітет до паніки/кровотечі
    if (unit.isZombie || (unit.isUndead && unit.isCompanion)) {
      unit.moraleLevel = 2;
      unit.bleedTurns = 0;
    }
    if (unit.specialClass === 'dhampir' && hasUnitPerk(unit, 'dhampir_cold_blood')) {
      unit.bleedTurns = 0;
      unit.moraleLevel = Math.max(2, unit.moraleLevel || 2);
    }
    if (unit.specialClass === 'leshy' && hasUnitPerk(unit, 'leshy_moss_skin')) {
      unit.bleedTurns = 0;
    }

    // Аура Жаху Проклятого Лицаря: вороги поруч втрачають мораль
    if (!unit.isZombie && unit.specialClass !== 'dhampir') {
      var hasTerrorOpp = battle.units.some(function (ck) {
        if (!ck.alive || ck.fled || ck.isPlayerSide === unit.isPlayerSide || ck.specialClass !== 'cursed_knight') return false;
        var auraDist = hasUnitPerk(ck, 'ck_terror_presence') ? 2 : 1;
        return hexDistance(ck.col, ck.row, unit.col, unit.row) <= auraDist;
      });
      if (hasTerrorOpp && unit.moraleLevel > 0) {
        shiftMorale(battle, unit, -1, 'Аура Жаху Проклятого Лицаря');
      }
    }

    // Лісовик: маскування в лісі та регенерація від соків лісу
    if (unit.specialClass === 'leshy') {
      var lTer = getHexTerrain(battle, unit.col, unit.row);
      unit.stealthed = (lTer.id === 'forest' && countAdjacentOpponents(battle, unit) === 0);
      if (hasUnitPerk(unit, 'leshy_nature_mend') && (lTer.id === 'forest' || lTer.id === 'flat') && unit.hp < unit.maxHp) {
        var lh = Math.min(unit.maxHp - unit.hp, 8);
        unit.hp += lh;
        if (lh > 0) addFloatText(unit.col, unit.row, '+' + lh + ' Ліс', '#68f278');
      }
    }
    // Дампір: Око Мисливця виявляє замаскованих ворогів (Лісовиків) у радіусі 5 гексів
    if (unit.specialClass === 'dhampir' && hasUnitPerk(unit, 'dhampir_inquisitor_eye')) {
      battle.units.forEach(function (su) {
        if (su.alive && !su.fled && su.isPlayerSide !== unit.isPlayerSide && su.stealthed && hexDistance(unit.col, unit.row, su.col, su.row) <= 5) {
          su.stealthed = false;
          addFloatText(su.col, su.row, 'ВИЯВЛЕНО!', '#88c4f0');
        }
      });
    }

    // Відьма: Відьомське Вариво
    if (unit.specialClass === 'witch' && hasUnitPerk(unit, 'witch_blood_brew')) {
      if (unit.hp < unit.maxHp) unit.hp = Math.min(unit.maxHp, unit.hp + 6);
      unit.fatigue = Math.max(0, (unit.fatigue || 0) - 6);
    }

    // Фіксуємо сусідні зв'язки гравців для розвитку Побратимства (зомбі не мають побратимів)
    if (unit.isPlayerSide && !unit.isZombie && unit.sourceId && battle.adjacentPairs) {
      battle.units.forEach(function (ally) {
        if (!ally.alive || ally.fled || ally.isZombie || !ally.isPlayerSide || !ally.sourceId || ally.uid === unit.uid) return;
        if (hexDistance(ally.col, ally.row, unit.col, unit.row) === 1) {
          var pairKey = unit.sourceId < ally.sourceId ? (unit.sourceId + '|' + ally.sourceId) : (ally.sourceId + '|' + unit.sourceId);
          battle.adjacentPairs[pairKey] = true;
        }
      });
    }

    // Імунітет вампірів до кровотечі + сонячний опік вдень поза підземеллями/склепами
    if (unit.curse === 'vampire' || unit.isVampire || unit.specialClass === 'vampire') {
      unit.bleedTurns = 0;
      if (!battle.noSun && battle.weather && battle.weather.id === 'clear_day') {
        var sunDmg = hasUnitPerk(unit, 'vamp_daywalker') ? 2 : 4;
        unit.hp = Math.max(0, unit.hp - sunDmg);
        addFloatText(unit.col, unit.row, 'Сонце -' + sunDmg, '#f5c258');
        pushBattleLog(battle, '☼ ' + unit.name + ' ослаб на денному сонці (-' + sunDmg + ' HP)!');
        if (unit.hp <= 0) {
          handleUnitDeath(state || null, battle, null, unit);
          checkBattleEnd(state || null, battle);
          return;
        }
      }
    }

    // Вогонь на клітинці на початку ходу
    if (getHexEffect(battle, unit.col, unit.row, 'fire')) {
      applyFireBurnToUnit(state, battle, unit, 10);
      if (!unit.alive) handleUnitDeath(state || null, battle, null, unit);
      if (!unit.alive) checkBattleEnd(state || null, battle);
      if (!unit.alive || battle.status !== 'active') return;
    }

    // Регенерація вовкулаки у формі звіра (15% HP за хід, блокується сріблом або вогнем!)
    if (unit.werewolfBeastMode && unit.hp < unit.maxHp) {
      if ((unit.fireBlockedRegenTurns || 0) <= 0 && !getHexEffect(battle, unit.col, unit.row, 'fire')) {
        var wHealAmt = Math.max(unit.regenPerTurn || 8, Math.round(unit.maxHp * 0.15)) + (hasUnitPerk(unit, 'wolf_moon_vitality') ? 5 : 0);
        var healW = Math.min(unit.maxHp - unit.hp, wHealAmt);
        if (healW > 0) {
          unit.hp += healW;
          addFloatText(unit.col, unit.row, '+' + healW + ' Реген.', '#7ad68e');
          pushBattleLog(battle, '♞ ' + unit.name + ' затягнув рани (+' + healW + ' HP).');
        }
      } else {
        addFloatText(unit.col, unit.row, 'Реген. збито!', '#ff8438');
        pushBattleLog(battle, '⚑★ Срібло або вогонь блокують регенерацію ' + unit.name + '!');
      }
    }

    // Проклятий вовкулака-гравець: автоматична звірина форма вночі або <40% HP
    if (unit.curse === 'werewolf') {
      var isNight = battle.weather && battle.weather.id === 'night';
      if (isNight || unit.hp < unit.maxHp * 0.4) {
        if (!unit.werewolfBeastMode) {
          enterBeastMode(battle, unit, false);
        }
        // Ризик неконтрольованої звіриної люті (атакує найближчого бійця)
        if (Math.random() < 0.25) {
          var adjAll = battle.units.filter(function (o) {
            return o.alive && !o.fled && o.uid !== unit.uid && hexDistance(o.col, o.row, unit.col, unit.row) === 1;
          });
          if (adjAll.length) {
            var rTgt = adjAll[0];
            addFloatText(unit.col, unit.row, 'ЗВІРИНА ЛЮТЬ!', '#d93838');
            pushBattleLog(battle, '♞ ' + unit.name + ' втратив контроль у звіриній люті й кинувся на ' + rTgt.name + '!');
            applyDamageToTarget(state, battle, unit, rTgt, { isRanged: false, skillKey: 'feral_rage', minDmg: 16, maxDmg: 26, weapon: getUnitWeapon(unit) }, false);
            checkBattleEnd(state || null, battle);
            unit.ap = Math.max(0, unit.ap - 4);
            if (battle.status !== 'active') return;
          }
        }
      }
    }

    if ((unit.bleedTurns || 0) > 0) {
      unit.bleedTurns -= 1;
      var bleedDmg = 4;
      unit.hp = Math.max(0, unit.hp - bleedDmg);
      addFloatText(unit.col, unit.row, 'Кровотеча -' + bleedDmg, '#d93838');
      pushBattleLog(battle, unit.name + ' втрачає ' + bleedDmg + ' HP від кровотечі.');
      if (battle.decals && battle.decals.length < 75) {
        battle.decals.push({ col: unit.col, row: unit.row, kind: 'blood', seed: Math.random() });
      }
      if (unit.hp <= 0) {
        pushBattleLog(battle, unit.name + ' стік кров\'ю на полі бою!');
        handleUnitDeath(state || null, battle, null, unit);
        checkBattleEnd(state, battle);
        return;
      }
    }

    if ((unit.stunnedTurns || 0) > 0) {
      if (unit.specialClass === 'ulfhednar' && hasUnitPerk(unit, 'ulf_unbreakable') && unit.hp < unit.maxHp * 0.6) {
        unit.stunnedTurns = 0;
        addFloatText(unit.col, unit.row, 'НЕЗЛАМНІСТЬ!', '#e69848');
      } else {
        unit.stunnedTurns -= 1;
        unit.ap = 0;
        addFloatText(unit.col, unit.row, 'ОГЛУШЕНИЙ!', '#f2d45a');
        pushBattleLog(battle, unit.name + ' приголомшений і пропускає активні дії!');
      }
    }

    // Одурманення Болотної відьми: б'є найближчого союзника своєї сторони (працює як проти гравця, так і проти ворогів!)
    if ((unit.charmedTurns || 0) > 0) {
      unit.charmedTurns -= 1;
      var sameSideAllies = battle.units.filter(function (a) {
        return a.isPlayerSide === unit.isPlayerSide && a.alive && !a.fled && a.uid !== unit.uid;
      });
      if (sameSideAllies.length && unit.ap > 0) {
        sameSideAllies.sort(function (a, b) {
          return hexDistance(a.col, a.row, unit.col, unit.row) - hexDistance(b.col, b.row, unit.col, unit.row);
        });
        var victim = sameSideAllies[0];
        if (hexDistance(victim.col, victim.row, unit.col, unit.row) > 1) {
          var reachCh = getReachableHexes(battle, unit);
          var bestChHex = null;
          var bestChDist = Infinity;
          Object.keys(reachCh).forEach(function (k) {
            var rh = reachCh[k];
            var d = hexDistance(victim.col, victim.row, rh.col, rh.row);
            if (d < bestChDist) {
              bestChDist = d;
              bestChHex = rh;
            }
          });
          if (bestChHex) moveUnitToHex(battle, unit, bestChHex.col, bestChHex.row, state);
        }
        if (hexDistance(victim.col, victim.row, unit.col, unit.row) <= 2 && victim.alive) {
          var chWp = getUnitWeapon(unit);
          var charmMult = unit.charmedPuppetBonus ? 1.20 : 1.0;
          addFloatText(unit.col, unit.row, 'ОДУРМАНИЙ!', '#c06de0');
          pushBattleLog(battle, '✧ Одурманений ' + unit.name + ' збожеволів і вдарив союзника ' + victim.name + '!');
          applyDamageToTarget(state, battle, unit, victim, {
            isRanged: false,
            skillKey: 'charmed_strike',
            minDmg: Math.round((chWp.minDmg || 14) * charmMult),
            maxDmg: Math.round((chWp.maxDmg || 22) * charmMult),
            weapon: chWp
          }, false);
          checkBattleEnd(state, battle);
        }
      }
      unit.ap = 0;
    }

    var adjOpps = getAdjacentOpponents(battle, unit);
    if (adjOpps.some(function (o) { return o.armorAttachment === 'wolf_cloak'; }) && unit.moraleLevel > 1 && Math.random() < 0.25) {
      shiftMorale(battle, unit, -1, 'вовча накидка ворога');
    }

    // Панікуючі юніти можуть відступати на край мапи (без дії на свій хід)
    if (unit.moraleLevel === 0 && !unit.isLord) {
      var edgeCol = unit.isPlayerSide ? 0 : COLS - 1;
      var stepCol = unit.isPlayerSide ? Math.max(0, unit.col - 1) : Math.min(COLS - 1, unit.col + 1);
      var gatePanicBlocked = Boolean(battle.isCastleSiege && battle.siegeGate && !battle.siegeGate.breached &&
        ((unit.col < 7 && stepCol >= 7) || (unit.col >= 7 && stepCol < 7)));
      unit.ap = 0;
      if ((unit.nettedTurns || 0) <= 0 && !gatePanicBlocked && !getUnitAt(battle, stepCol, unit.row) && isPassableHex(battle, stepCol, unit.row)) {
        unit.col = stepCol;
        unit.x = stepCol;
      }
      if (unit.col === edgeCol) {
        unit.fled = true;
        pushBattleLog(battle, unit.name + ' у паніці втік з поля бою!');
        checkBattleEnd(state, battle);
      }
    }
  }

  function getActiveTurnUnit(battle) {
    if (!battle || !battle.turnOrder || battle.turnIndex >= battle.turnOrder.length) return null;
    var uid = battle.turnOrder[battle.turnIndex];
    var u = battle.units.find(function (x) { return x.uid === uid; });
    return (u && u.alive && !u.fled) ? u : null;
  }

  function createBattleSession(state, encounter) {
    DG.Roster.ensureWarbandSchema(state);

    var isSandArena = Boolean(encounter && (encounter.isArena || encounter.soloLordDuel || encounter.kind === 'tournament_duel' || encounter.kind === 'trial_by_combat' || encounter.kind === 'wandering_hero_duel'));
    var isCastleSiege = Boolean(encounter && encounter.kind === 'castle_siege');
    var seasonMods = (DG.World && typeof DG.World.getSeasonModifiers === 'function')
      ? DG.World.getSeasonModifiers(state)
      : { id: 'spring', name: 'Весна', icon: '❧', fatigueMult: 1.0, mudBonus: false };
    if (state.originId === 'ulfhednar' && seasonMods && seasonMods.id === 'winter') {
      seasonMods = Object.assign({}, seasonMods, { fatigueMult: 1.0 });
    }
    var grid = generateHexGrid(Date.now() + state.date.day * 37);
    if (isSandArena) {
      for (var gi = 0; gi < grid.length; gi++) grid[gi] = 'flat';
    } else if (isCastleSiege) {
      for (var sr0 = 0; sr0 < ROWS; sr0++) {
        for (var sc0 = 0; sc0 < COLS; sc0++) {
          if (sc0 === 7) {
            if (sr0 === 4) grid[sr0 * COLS + sc0] = 'gate';
            else if (sr0 === 2 || sr0 === 6 || sr0 === 8) grid[sr0 * COLS + sc0] = 'tower';
            else grid[sr0 * COLS + sc0] = 'wall';
          } else if (sc0 >= 8 || sc0 <= 4) {
            if (grid[sr0 * COLS + sc0] === 'rock' || grid[sr0 * COLS + sc0] === 'forest' || grid[sr0 * COLS + sc0] === 'mud') {
              grid[sr0 * COLS + sc0] = 'flat';
            }
          }
        }
      }
    } else if (seasonMods.id === 'spring' || seasonMods.mudBonus) {
      for (var mr = 0; mr < ROWS; mr++) {
        for (var mc = 3; mc <= COLS - 4; mc++) {
          if (grid[mr * COLS + mc] === 'flat' && ((mr * 17 + mc * 31) % 7 === 0)) {
            grid[mr * COLS + mc] = 'mud';
          }
        }
      }
    }
    var weather = WEATHERS.clear_day;
    var isEclipseActive = Boolean(state && state.crisis && state.crisis.active === 'eclipse_invasion');
    if (!isSandArena) {
      if (encounter && encounter.weather && WEATHERS[encounter.weather]) {
        weather = WEATHERS[encounter.weather];
      } else if (encounter && encounter.isNightAmbush) {
        weather = WEATHERS.night;
      } else if (state && state.world && state.world.isNight) {
        weather = WEATHERS.night;
      } else if (isEclipseActive) {
        var ecRain = (seasonMods && seasonMods.rainChance != null) ? seasonMods.rainChance : 0.18;
        var ecRoll = Math.random();
        if (ecRoll < 0.70) weather = WEATHERS.night;
        else if (ecRoll < 0.70 + ecRain * 0.5) weather = WEATHERS.rain_fog;
      } else {
        var rainChance = (seasonMods && seasonMods.rainChance != null) ? seasonMods.rainChance : 0.18;
        var wRoll = Math.random();
        if (wRoll < 0.20) weather = WEATHERS.night;
        else if (wRoll < 0.20 + rainChance) weather = WEATHERS.rain_fog;
      }
    }
    var units = [];

    if (DG.Roster && DG.Roster.ensureFormationSlots) {
      DG.Roster.ensureFormationSlots(state);
    }

    // Бойова формація на розширеній сітці 16x11 (рядки 2..6 + запасні рядки)
    var frontSlots = [
      { c: 3, r: 2 }, { c: 3, r: 3 }, { c: 3, r: 4 }, { c: 3, r: 5 }, { c: 3, r: 6 },
      { c: 3, r: 7 }, { c: 3, r: 8 }
    ];
    var backSlots = [
      { c: 1, r: 2 }, { c: 1, r: 3 }, { c: 1, r: 4 }, { c: 1, r: 5 }, { c: 1, r: 6 },
      { c: 1, r: 7 }, { c: 1, r: 8 }
    ];
    var overflowSlots = [{ c: 2, r: 1 }, { c: 2, r: 7 }, { c: 2, r: 8 }, { c: 2, r: 9 }, { c: 4, r: 4 }];
    var playerSlots = isSandArena ? [{ c: 5, r: 5 }] : frontSlots.concat(backSlots, overflowSlots);

    var cryptBonus = (DG.Stronghold && DG.Stronghold.getCryptMoraleBonus)
      ? DG.Stronghold.getCryptMoraleBonus(state)
      : { resolveBonus: 0, startingMoraleLevel: 3 };
    var relicMult = (DG.Stronghold && DG.Stronghold.getRelicMultiplier)
      ? DG.Stronghold.getRelicMultiplier(state)
      : 1;

    var curLord = state.dynasty && state.characters ? state.characters[state.dynasty.currentLordId] : null;
    var lordEff = (curLord && DG.Dynasty && DG.Dynasty.getEffectiveStats)
      ? DG.Dynasty.getEffectiveStats(curLord)
      : { combat: 5, defense: 5, leadership: 5, intrigue: 5 };
    var leadResolveBonus = Math.floor((lordEff.leadership || 5) * 1.2);
    var isHonorDuel = encounter && (encounter.kind === 'mercenary_duel' || isSandArena);
    var spMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : { ambushWarnChance: 0, spymasterSkill: 0 };
    var ambushInitBonus = (encounter && encounter.ambushWarned) || (encounter && encounter.isEscortAmbush && (spMods.spymasterSkill || 0) >= 8) ? 12 : 0;

    var maxActive = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
    var cBuffs = (state && state.campBuffs) ? state.campBuffs : {};
    var skipId = cBuffs.skipNextBattleFighterId || null;
    if (skipId) cBuffs.skipNextBattleFighterId = null;
    var startFatExtra = Number(cBuffs.nextBattleStartFatigue || 0);
    if (startFatExtra > 0) cBuffs.nextBattleStartFatigue = 0;
    var poisonLeftCount = (cBuffs.poisonWeaponBattles && cBuffs.poisonWeaponBattles > 0) ? 3 : 0;
    if (poisonLeftCount > 0) cBuffs.poisonWeaponBattles -= 1;

    if (DG.Assets && DG.Assets.assignUniqueWarbandSprites) {
      DG.Assets.assignUniqueWarbandSprites(state);
    }
    var playerList = state.roster.slice(0, maxActive);
    if (skipId && playerList.length > 1) {
      playerList = playerList.filter(function (pf) { return pf.id !== skipId; });
    }
    if (isSandArena && playerList.length > 0) {
      var champ = (encounter && encounter.championId && playerList.find(function (f) { return f.id === encounter.championId; }))
        || playerList.find(function (f) { return f.isLord; })
        || playerList[0];
      playerList = [champ];
    }
    playerList.forEach(function (f, idx) {
      var charLink = f.isLord
        ? (state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null)
        : (f.charId && state.characters ? state.characters[f.charId] : null);
      DG.Roster.computeFighterCombatStats(f, charLink);
      var totals = DG.Roster.getArmorTotals(f, state);
      var spot = isSandArena ? playerSlots[0] : null;
      if (!spot) {
        var fRow = f.formationRow === 'back' ? 'back' : 'front';
        var fSlot = typeof f.formationSlot === 'number' && f.formationSlot >= 0 && f.formationSlot <= 6 ? f.formationSlot : null;
        var rowPool = fRow === 'back' ? backSlots : frontSlots;
        if (fSlot !== null && rowPool[fSlot]) {
          var cand = rowPool[fSlot];
          if (!units.some(function (u) { return u.col === cand.c && u.row === cand.r; })) {
            spot = cand;
          }
        }
        if (!spot) {
          for (var rpIdx = 0; rpIdx < rowPool.length; rpIdx++) {
            var candFree = rowPool[rpIdx];
            if (!units.some(function (u) { return u.col === candFree.c && u.row === candFree.r; })) {
              spot = candFree;
              break;
            }
          }
        }
        if (!spot) {
          spot = playerSlots.find(function (ps) {
            return !units.some(function (u) { return u.col === ps.c && u.row === ps.r; });
          }) || playerSlots[idx] || { c: 0, r: idx % ROWS };
        }
      }
      var col = spot.c;
      var row = spot.r;
      if (grid[row * COLS + col] === 'rock' || grid[row * COLS + col] === 'mud') {
        grid[row * COLS + col] = 'flat';
      }

      var wpId = (f.equipment && f.equipment.weapon) || null;
      var shId = (f.equipment && f.equipment.shield) || null;
      var hlId = (f.equipment && f.equipment.helmet) || null;
      var arId = (f.equipment && f.equipment.armor) || null;
      var wpItem = wpId && DG.Data.ITEMS[wpId] ? DG.Data.ITEMS[wpId] : null;
      var hl = hlId && DG.Data.ITEMS[hlId] ? DG.Data.ITEMS[hlId] : null;
      var ar = arId && DG.Data.ITEMS[arId] ? DG.Data.ITEMS[arId] : null;

      var hasHeirloomGear = Boolean(f.heirloomMoraleBonus || (wpItem && wpItem.isHeirloom) || (ar && ar.isHeirloom));
      var heirloomResolve = hasHeirloomGear ? 12 : 0;

      var duelAtkBonus = (isHonorDuel && (f.isLord || idx === 0)) ? Math.floor((lordEff.combat || 5) * 1.1) : 0;
      var duelDefBonus = (isHonorDuel && (f.isLord || idx === 0)) ? Math.floor((lordEff.defense || 5) * 0.9) : 0;
      var startMorale = (lordEff.leadership >= 10 || hasHeirloomGear) ? Math.max(4, cryptBonus.startingMoraleLevel || 3) : (cryptBonus.startingMoraleLevel || 3);
      var isZomb = Boolean(f.isZombie || f.specialClass === 'zombie');
      var isVampU = Boolean(f.curse === 'vampire' || f.isVampire || f.specialClass === 'vampire');
      var nightVampMult = (isVampU && weather.id === 'night') ? 1.20 : 1.0;
      var vampApPlus = (isVampU && weather.id === 'night') ? 2 : 0;

      var charRef = (f.charId && state && state.characters) ? state.characters[f.charId] : null;
      var resolvedGender = f.gender || (charRef && charRef.gender) || ((DG.Portrait && DG.Portrait.normalizeGender) ? DG.Portrait.normalizeGender(f) : 'male');
      var trophyBon = (DG.LivingStory && DG.LivingStory.getBannerTrophyBonuses) ? DG.LivingStory.getBannerTrophyBonuses(state) : null;

      units.push({
        uid: 'p_' + f.id,
        sourceId: f.id,
        charId: f.charId || null,
        gender: resolvedGender,
        relation: f.relation || (charRef && charRef.relation) || null,
        isRelative: Boolean(f.isRelative || (charRef && charRef.id)),
        age: (typeof f.age === 'number') ? f.age : ((charRef && typeof charRef.age === 'number') ? charRef.age : 24),
        dna: f.dna ? Object.assign({}, f.dna) : (charRef && charRef.dna ? Object.assign({}, charRef.dna) : null),
        portraitKey: f.portraitKey || (charRef && charRef.portraitKey) || null,
        adultPortraitKey: f.adultPortraitKey || (charRef && charRef.adultPortraitKey) || null,
        unitVariantKey: f.unitVariantKey || null,
        builtinPortraitPath: f.builtinPortraitPath || null,
        curse: f.curse || (charRef && charRef.curse) || null,
        isPlayerSide: true,
        isLord: Boolean(f.isLord),
        isHeir: Boolean(f.isHeir),
        isBeast: Boolean(f.isBeast),
        beastKind: f.beastKind || null,
        specialClass: f.specialClass || null,
        ulfHeavyPenalized: Boolean(f.ulfHeavyPenalized),
        appearance: f.appearance ? JSON.parse(JSON.stringify(f.appearance)) : null,
        raisedFrom: f.raisedFrom ? Object.assign({}, f.raisedFrom) : null,
        armorVisual: f.armorVisual || null,
        helmVisual: f.helmVisual || null,
        isZombie: isZomb,
        isUndead: Boolean(isZomb || f.isUndead),
        isNecromancer: Boolean(f.isNecromancer || f.specialClass === 'necromancer'),
        isWitch: Boolean(f.isWitch || f.specialClass === 'witch'),
        isVampire: isVampU,
        isThrall: Boolean(f.isThrall),
        isWerewolf: Boolean(f.isWerewolf || f.specialClass === 'werewolf' || f.curse === 'werewolf'),
        armorLocked: Boolean(f.armorLocked || f.specialClass === 'cursed_knight'),
        dyingFuryUsed: false,
        dyingFuryActive: false,
        silencedTurns: 0,
        fragilityTurns: 0,
        poisonTurns: 0,
        rageInjectionTurns: 0,
        rageCrashPending: false,
        rageFatPen: 25,
        rageHpPen: 10,
        apPenaltyNextTurn: 0,
        stealthed: false,
        vampireTurned: false,
        name: f.name,
        role: f.role,
        rank: f.rank || 'novice',
        col: col,
        row: row,
        x: col,
        y: row,
        facing: 1,
        hp: f.hp + (trophyBon ? trophyBon.maxHp : 0),
        maxHp: f.maxHp + (trophyBon ? trophyBon.maxHp : 0),
        headArmor: totals.head,
        maxHeadArmor: totals.head,
        bodyArmor: totals.body,
        maxBodyArmor: totals.body,
        ap: (isZomb ? 6 : (f.apMax || 9)) + vampApPlus,
        apMax: (isZomb ? 6 : (f.apMax || 9)) + vampApPlus,
        fatigue: 0,
        maxFatigue: f.maxFatigue || 90,
        initiative: Math.round(((f.initiative || 100) + ambushInitBonus + (trophyBon ? trophyBon.initiative : 0)) * nightVampMult),
        meleeSkill: Math.round((f.meleeSkill + duelAtkBonus + (trophyBon ? trophyBon.melee : 0)) * nightVampMult),
        rangedSkill: Math.round((f.rangedSkill || 40) * nightVampMult),
        meleeDef: Math.round((f.meleeDef + totals.shieldDef + duelDefBonus + (trophyBon ? trophyBon.defense : 0)) * nightVampMult),
        rangedDef: Math.round(((f.rangedDef || f.meleeDef) + totals.shieldDef + duelDefBonus + (trophyBon ? trophyBon.defense : 0)) * nightVampMult),
        resolve: isZomb ? 99 : (f.resolve + (cryptBonus.resolveBonus || 0) + leadResolveBonus + heirloomResolve + (trophyBon ? trophyBon.resolve : 0)),
        hasHeirloomBonus: hasHeirloomGear,
        isNimbleActive: Boolean(f.isNimbleActive),
        moraleLevel: isZomb ? 2 : startMorale,
        shieldwall: false,
        spearwall: false,
        loaded: true,
        berserkUsedThisTurn: false,
        frenzyTurns: 0,
        bleedTurns: 0,
        stunnedTurns: 0,
        nettedTurns: 0,
        charmedTurns: 0,
        fireBlockedRegenTurns: 0,
        curse: f.curse || null,
        infection: f.infection ? { type: f.infection.type, daysLeft: f.infection.daysLeft } : null,
        bondIds: Array.isArray(f.bondIds) ? f.bondIds.slice() : [],
        werewolfBeastMode: false,
        armorAttachment: f.armorAttachment || null,
        weaponAffinity: f.weaponAffinity || null,
        race: f.race || 'human',
        runicWeaponBonus: Boolean(f.runicWeaponBonus),
        isSlave: Boolean(f.isSlave),
        waitedRound: 0,
        shakeTime: 0,
        lungeX: 0,
        lungeY: 0,
        knockbackX: 0,
        knockbackY: 0,
        weaponId: wpId,
        shieldId: shId,
        helmetId: hlId || null,
        equipment: JSON.parse(JSON.stringify(f.equipment || {})),
        perks: (f.perks || []).slice(),
        injuries: (f.injuries || []).slice(),
        alive: true,
        fled: false,
        dna: f.dna,
        age: f.age,
        traits: (f.traits || []).slice(),
        isRuler: Boolean(f.isRuler),
        hasCrown: Boolean(f.hasCrown),
        heraldryColor: state.dynasty.heraldry.primary
      });
      var uSpawned = units[units.length - 1];
      var unitExtraFat = Number(f.nextBattleFatigueBonus || 0);
      if (unitExtraFat > 0) f.nextBattleFatigueBonus = 0;
      var combinedFat = startFatExtra + unitExtraFat;
      if (combinedFat > 0) {
        uSpawned.fatigue = Math.min(uSpawned.maxFatigue || 100, (uSpawned.fatigue || 0) + combinedFat);
      }
      if (poisonLeftCount > 0) {
        uSpawned.poisonWeaponActive = true;
        poisonLeftCount -= 1;
      }
    });

    if (encounter && encounter.kind === 'crisis_final_battle' && (encounter.coalitionCount || 0) > 0) {
      var coalAllies = Math.min(3, encounter.coalitionCount);
      var allySlots = [{ c: 3, r: 2 }, { c: 3, r: 8 }, { c: 4, r: 5 }];
      for (var ca = 0; ca < coalAllies; ca++) {
        var aSp = allySlots[ca] || { c: 3, r: ca + 1 };
        units.push({
          uid: 'coal_ally_' + ca,
          sourceId: null,
          isPlayerSide: true,
          isCoalitionAlly: true,
          isLord: false,
          name: 'Коаліційний Лицар ' + (ca + 1),
          role: 'Союзник Коаліції',
          col: aSp.c,
          row: aSp.r,
          x: aSp.c,
          y: aSp.r,
          hp: 105,
          maxHp: 105,
          headArmor: 100,
          maxHeadArmor: 100,
          bodyArmor: 140,
          maxBodyArmor: 140,
          ap: 9,
          apMax: 9,
          fatigue: 0,
          maxFatigue: 105,
          initiative: 102,
          meleeSkill: 68,
          rangedSkill: 35,
          meleeDef: 16,
          rangedDef: 14,
          resolve: 75,
          moraleLevel: 4,
          weaponId: 'arming_sword',
          shieldId: 'kite_shield',
          helmetId: 'great_helm',
          equipment: { weapon: 'arming_sword', shield: 'kite_shield', armor: 'half_plate', helmet: 'great_helm' },
          perks: ['shield_expert', 'colossus'],
          injuries: [],
          alive: true,
          fled: false,
          heraldryColor: '#4f7cac',
          loaded: true
        });
      }
    }

    // Розміщуємо ворогів справа (колонки 12–14 на сітці 16x11; при облозі — на мурах і за брамою)
    var siegeEnemySlots = [
      { c: 8, r: 4 }, { c: 7, r: 2 }, { c: 8, r: 3 }, { c: 7, r: 6 }, { c: 8, r: 5 }, { c: 9, r: 4 }, { c: 10, r: 4 }, { c: 7, r: 8 }
    ];
    var enemySlots = isSandArena ? [{ c: 10, r: 5 }] : (isCastleSiege ? siegeEnemySlots : [
      { c: 12, r: 4 }, { c: 12, r: 2 }, { c: 12, r: 6 }, { c: 13, r: 3 }, { c: 13, r: 5 },
      { c: 13, r: 1 }, { c: 13, r: 7 }, { c: 14, r: 2 }, { c: 14, r: 4 }, { c: 14, r: 6 },
      { c: 12, r: 8 }, { c: 13, r: 9 }
    ]);
    var avgPlLvl = (DG.WorldSim && DG.WorldSim.getAverageWarbandLevel)
      ? DG.WorldSim.getAverageWarbandLevel(state)
      : (state.roster && state.roster.length ? Math.round(state.roster.reduce(function (s, f) { return s + (f.level || 1); }, 0) / state.roster.length) : 1);
    var encForEnemies = isEclipseActive ? Object.assign({}, encounter, { isEndgameCrisis: true }) : encounter;
    var enemies = buildEncounterEnemies(encForEnemies, avgPlLvl);
    if (encounter && encounter.commander && enemies.length > 0) {
      var cmd = encounter.commander;
      var leaderUnit = enemies[0];
      leaderUnit.name = (cmd.title ? (cmd.title + ' ') : '') + cmd.name;
      leaderUnit.role = 'Дім «' + (cmd.houseName || 'Шляхта') + '»';
      leaderUnit.isNamedCommander = true;
      leaderUnit.isLord = Boolean(cmd.isLord);
      leaderUnit.hasCrown = Boolean(cmd.isKing);
      leaderUnit.gender = cmd.gender || 'male';
      leaderUnit.dna = cmd.dna || leaderUnit.dna;
      leaderUnit.avatarSeed = cmd.avatarSeed || leaderUnit.avatarSeed;
      leaderUnit.teenPortraitKey = cmd.teenPortraitKey || null;
      leaderUnit.adultPortraitKey = cmd.adultPortraitKey || null;
      leaderUnit.elderPortraitKey = cmd.elderPortraitKey || null;
      leaderUnit.heraldryColor = cmd.heraldryColor || leaderUnit.heraldryColor;
      var bonusHp = (cmd.isKing ? 45 : (cmd.isLord ? 30 : 18));
      leaderUnit.maxHp = Math.max(leaderUnit.maxHp || 85, 85 + bonusHp);
      leaderUnit.hp = leaderUnit.maxHp;
      leaderUnit.meleeSkill = Math.max(leaderUnit.meleeSkill || 62, 54 + (cmd.combat || 7) * 2);
      leaderUnit.meleeDef = Math.max(leaderUnit.meleeDef || 14, 8 + (cmd.defense || 6));
      leaderUnit.resolve = Math.max(leaderUnit.resolve || 70, 62 + (cmd.leadership || 7) * 2);
      leaderUnit.headArmor = Math.max(leaderUnit.headArmor || 110, 110);
      leaderUnit.maxHeadArmor = leaderUnit.headArmor;
      leaderUnit.bodyArmor = Math.max(leaderUnit.bodyArmor || 145, 145);
      leaderUnit.maxBodyArmor = leaderUnit.bodyArmor;
    }
    var siegeRangedIdx = 0;
    enemies.forEach(function (e, idx) {
      var spot = enemySlots[idx] || { c: isCastleSiege ? 9 : 11, r: idx % ROWS };
      if (isCastleSiege) {
        var wpE = DG.Data.ITEMS[e.weaponId];
        if (wpE && wpE.isRanged) {
          spot = (siegeRangedIdx % 2 === 0) ? { c: 7, r: 2 } : { c: 7, r: 6 };
          siegeRangedIdx += 1;
        } else if (units.some(function (u) { return u.col === spot.c && u.row === spot.r; }) || spot.c === 7) {
          var fallbackSiege = siegeEnemySlots.find(function (s) {
            return s.c >= 8 && !units.some(function (u) { return u.col === s.c && u.row === s.r; });
          });
          if (fallbackSiege) spot = fallbackSiege;
        }
      }
      if (e.isVampire && weather.id === 'night') {
        e.apMax += 2;
        e.ap = e.apMax;
        e.initiative = Math.round(e.initiative * 1.20);
        e.meleeSkill = Math.round(e.meleeSkill * 1.20);
        e.meleeDef = Math.round(e.meleeDef * 1.20);
        e.rangedDef = Math.round(e.rangedDef * 1.20);
      }
      e.col = spot.c;
      e.row = spot.r;
      e.facing = -1;
      e.x = spot.c;
      e.y = spot.r;
      if (grid[e.row * COLS + e.col] === 'rock' || grid[e.row * COLS + e.col] === 'mud') {
        grid[e.row * COLS + e.col] = 'flat';
      }
      if (isCastleSiege && encounter.starvePenalty && encounter.starvePenalty > 0) {
        var stPen = Math.min(0.65, encounter.starvePenalty);
        e.hp = Math.max(10, Math.round(e.hp * (1 - stPen * 0.5)));
        e.fatigue = Math.min(e.maxFatigue - 10, Math.round((e.fatigue || 0) + stPen * 45));
        e.moraleLevel = Math.max(1, e.moraleLevel - (stPen >= 0.35 ? 1 : 0));
      }
      var diffStatMult = (DG.World && typeof DG.World.getDifficultyConfig === 'function')
        ? (DG.World.getDifficultyConfig(state).enemyStatMult || 1.0)
        : 1.0;
      if (diffStatMult !== 1.0) {
        e.maxHp = Math.max(15, Math.round((e.maxHp || e.hp || 50) * diffStatMult));
        e.hp = Math.max(10, Math.round((e.hp || e.maxHp) * diffStatMult));
        e.meleeSkill = Math.max(25, Math.round((e.meleeSkill || 50) * diffStatMult));
        e.rangedSkill = Math.max(20, Math.round((e.rangedSkill || 40) * diffStatMult));
        e.meleeDef = Math.max(0, Math.round((e.meleeDef || 5) * diffStatMult));
        e.rangedDef = Math.max(0, Math.round((e.rangedDef || 5) * diffStatMult));
        e.resolve = Math.max(25, Math.round((e.resolve || 50) * diffStatMult));
      }
      units.push(e);
    });

    var siegeGate = isCastleSiege ? {
      col: 7,
      row: 4,
      hp: encounter.gateAlreadyBreached ? 0 : 120,
      maxHp: 120,
      breached: Boolean(encounter.gateAlreadyBreached)
    } : null;

    if (isCastleSiege && units.length > 0 && (!siegeGate || !siegeGate.breached)) {
      var ramSpot = { c: 4, r: 4 };
      if (units.some(function (u) { return u.col === ramSpot.c && u.row === ramSpot.r; })) {
        ramSpot = { c: 4, r: 3 };
      }
      units.push({
        uid: 'p_battering_ram',
        sourceId: null,
        isPlayerSide: true,
        isBatteringRam: true,
        isLord: false,
        isHeir: false,
        isBeast: false,
        name: 'Штурмовий таран',
        role: 'Облогова машина',
        rank: 'veteran',
        col: ramSpot.c,
        row: ramSpot.r,
        x: ramSpot.c,
        y: ramSpot.r,
        hp: 180,
        maxHp: 180,
        headArmor: 0,
        maxHeadArmor: 0,
        bodyArmor: 160,
        maxBodyArmor: 160,
        ap: 9,
        apMax: 9,
        fatigue: 0,
        maxFatigue: 140,
        initiative: 85,
        meleeSkill: 92,
        rangedSkill: 0,
        meleeDef: 8,
        rangedDef: 22,
        resolve: 95,
        moraleLevel: 4,
        shieldwall: false,
        spearwall: false,
        loaded: true,
        berserkUsedThisTurn: false,
        frenzyTurns: 0,
        bleedTurns: 0,
        stunnedTurns: 0,
        nettedTurns: 0,
        charmedTurns: 0,
        fireBlockedRegenTurns: 0,
        waitedRound: 0,
        shakeTime: 0,
        lungeX: 0,
        lungeY: 0,
        knockbackX: 0,
        knockbackY: 0,
        weaponId: 'battering_ram_head',
        shieldId: null,
        armorVisual: 'plate',
        helmVisual: null,
        equipment: { weapon: 'battering_ram_head' },
        perks: ['steel_brow', 'fortified_mind'],
        injuries: [],
        alive: true,
        fled: false,
        heraldryColor: state.dynasty.heraldry.primary
      });
    }

    var props = [];

    if (state.originId === 'ulfhednar') {
      var pCnt = units.filter(function (u) { return u.isPlayerSide; }).length;
      var eCnt = units.filter(function (u) { return !u.isPlayerSide; }).length;
      if (eCnt > pCnt) {
        var gloryInit = Math.min(25, (eCnt - pCnt) * 4);
        units.forEach(function (u) {
          if (u.isPlayerSide && !u.ulfHeavyPenalized) u.initiative += gloryInit;
        });
      }
    }

    var encKindLower = (encounter && encounter.kind) || '';
    var partyTile = (state && state.world && state.party && DG.World && DG.World.getTile)
      ? DG.World.getTile(state.world, state.party.tileX, state.party.tileY)
      : 'PLAINS';
    var partyReg = (state && state.world && state.party && DG.World && DG.World.getRegionInfo)
      ? DG.World.getRegionInfo(state.world, state.party.tileX, state.party.tileY)
      : null;
    var battleBiome = 'grass';
    if (partyTile === 'SWAMP' || encKindLower === 'black_mire' || encKindLower === 'swamp_witch') {
      battleBiome = 'swamp';
    } else if ((seasonMods && seasonMods.id === 'winter') || partyTile === 'MOUNTAIN' || (partyReg && partyReg.id === 'north')) {
      battleBiome = 'north';
    } else if (partyReg && partyReg.id === 'south') {
      battleBiome = 'south';
    }
    var noSun = Boolean(
      encKindLower === 'crimson_crypt' || encKindLower === 'graveyard' || encKindLower === 'legendary_lair' ||
      encKindLower === 'lair' || encKindLower === 'wolf_shrine' || encKindLower === 'black_mire' || isCastleSiege
    );
    if (DG.Assets && DG.Assets.assignUniqueSquadSprites) {
      var enemyBattleUnits = units.filter(function (bu) { return bu && !bu.isPlayerSide; });
      DG.Assets.assignUniqueSquadSprites(enemyBattleUnits, { preserveExisting: false });
    }
    var battle = {
      encounter: encounter,
      biome: battleBiome,
      originId: state.originId || 'noble',
      bondBonusMult: (state.originId === 'deserters') ? 1.5 : 1.0,
      isSandArena: isSandArena,
      isCastleSiege: isCastleSiege,
      noSun: noSun,
      siegeGate: siegeGate,
      season: seasonMods,
      weather: weather,
      grid: grid,
      props: props,
      decals: [],
      hexEffects: [],
      adjacentPairs: {},
      units: units,
      round: 1,
      turnOrder: [],
      turnIndex: 0,
      turnOwner: 'player',
      selectedUid: null,
      selectedSkillKey: null,
      showAllBars: false,
      targetMode: 'auto',
      cols: COLS,
      rows: ROWS,
      worldW: WORLD_W,
      worldH: WORLD_H,
      camera: { x: 0, y: 0, zoom: 1.0, initialized: false },
      elderCurseActive: Boolean(cBuffs.elderCurseDays > 0),
      bloodMoonBuffActive: Boolean(cBuffs.bloodMoonBuffDays > 0),
      relicMult: relicMult,
      _terrainCanvas: null,
      _terrainHasGrassTex: false,
      log: ['Бій розпочався: ' + (encounter.title || 'Сутичка') + '!' +
        (isCastleSiege ? ' ♜ Штурм замку! Проламайте браму (7,4) Штурмовим тараном або сокирами/молотами!' : '') +
        (seasonMods && seasonMods.id === 'winter' ? ' ✦ Зима: +25% втоми за дії.' : (seasonMods && seasonMods.id === 'spring' ? ' ❧ Весна: розмита багнюка на полі бою.' : '')) +
        (weather.id !== 'clear_day' ? ' Погода: ' + weather.icon + ' ' + weather.name + ' (' + weather.rangedHitDelta + '% влучності стрільців).' : '') +
        (ambushInitBonus > 0 ? ' ◎ Таємний Радник попередив про засідку (+12 Ініц.).' : '') +
        (isHonorDuel ? ' ‡ Бойова майстерність лорда дає перевагу в дуелі!' : '')],
      status: 'active',
      lordDiedInBattle: false,
      newInjuries: [],
      fallenMercs: [],
      fallenCompanions: [],
      releasedCompanions: [],
      xpEarned: 0,
      lootGold: 0,
      lootFood: 0,
      lootItems: [],
      capturedSoldiers: [],
      prisoner: null
    };

    buildRoundTurnOrder(battle);
    var first = getActiveTurnUnit(battle);
    if (first) {
      beginUnitTurn(state, battle, first);
      first._beganInitRound = 1;
      if ((!first.alive || first.fled) && battle.status === 'active') {
        battle.turnIndex += 1;
        first = getActiveTurnUnit(battle);
        if (first) {
          beginUnitTurn(state, battle, first);
          first._beganInitRound = 1;
        }
      }
      if (first && first.alive && !first.fled) {
        battle.selectedUid = first.uid;
        battle.turnOwner = first.isPlayerSide ? 'player' : 'enemy';
      }
    }
    return battle;
  }

  function getHexTerrain(battle, col, row) {
    if (!battle || col < 0 || row < 0 || col >= COLS || row >= ROWS) return DG.Data.HEX_TERRAIN.rock;
    var id = battle.grid[row * COLS + col] || 'flat';
    return DG.Data.HEX_TERRAIN[id] || DG.Data.HEX_TERRAIN.flat;
  }

  function isPassableHex(battle, col, row) {
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
    var t = getHexTerrain(battle, col, row);
    if (t.id === 'gate' && battle.siegeGate && battle.siegeGate.breached) return true;
    return t.passable;
  }

  function getUnitAt(battle, col, row) {
    if (!battle) return null;
    return battle.units.find(function (u) {
      return u.alive && !u.fled && u.col === col && u.row === row;
    }) || null;
  }

  function getAdjacentOpponents(battle, unit) {
    var list = [];
    if (!battle || !unit) return list;
    var uTer = getHexTerrain(battle, unit.col, unit.row);
    var gateClosed = Boolean(battle.isCastleSiege && battle.siegeGate && !battle.siegeGate.breached);
    for (var i = 0; i < battle.units.length; i++) {
      var o = battle.units[i];
      if (!o.alive || o.fled || o.isPlayerSide === unit.isPlayerSide) continue;
      if (hexDistance(o.col, o.row, unit.col, unit.row) !== 1) continue;
      var oTer = getHexTerrain(battle, o.col, o.row);
      if ((uTer.isFortification || oTer.isFortification) && Math.abs((uTer.elevation || 0) - (oTer.elevation || 0)) >= 2) continue;
      if (gateClosed && ((unit.col < 7 && o.col >= 7) || (unit.col >= 7 && o.col < 7))) continue;
      list.push(o);
    }
    return list;
  }

  function countAdjacentOpponents(battle, unit) {
    return getAdjacentOpponents(battle, unit).length;
  }

  function doesMoveTriggerZoC(battle, unit, toCol, toRow) {
    if (!battle || !unit || !unit.alive || unit.fled) return false;
    if (unit.col === toCol && unit.row === toRow) return false;
    if (unit._ignoringZoC) return false;
    if (getHexEffect(battle, unit.col, unit.row, 'smoke')) return false;
    return getAdjacentOpponents(battle, unit).length > 0;
  }

  function activateFootwork(battle, unit, col, row) {
    if (!battle || !unit || !unit.alive || unit.fled || !hasUnitPerk(unit, 'footwork')) return false;
    var apCost = 3;
    var fatCost = 12;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    if (typeof col !== 'number' || typeof row !== 'number') {
      battle.selectedSkillKey = 'footwork_step';
      return true;
    }
    if (hexDistance(unit.col, unit.row, col, row) !== 1 || !isPassableHex(battle, col, row) || getUnitAt(battle, col, row)) {
      return false;
    }
    unit.col = col;
    unit.row = row;
    unit.x = col;
    unit.y = row;
    unit.ap -= apCost;
    unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
    unit.movedThisTurn = true;
    battle.selectedSkillKey = null;
    addFloatText(unit.col, unit.row, 'Легка хода!', '#7be0f5');
    pushBattleLog(battle, unit.name + ' спритно вислизнув з оточення (Легка хода, 3 AP).');
    return true;
  }

  function isSiegeGateClosed(battle) {
    return Boolean(battle && battle.isCastleSiege && battle.siegeGate && !battle.siegeGate.breached);
  }

  function crossesClosedSiegeWall(battle, colA, colB) {
    if (!isSiegeGateClosed(battle)) return false;
    return (colA < 7 && colB >= 7) || (colA >= 7 && colB < 7);
  }

  function canMeleeReach(battle, attacker, target, maxRange) {
    if (!battle || !attacker || !target) return false;
    var dist = hexDistance(attacker.col, attacker.row, target.col, target.row);
    if (dist > (maxRange || 1)) return false;
    var attTer = getHexTerrain(battle, attacker.col, attacker.row);
    var defTer = getHexTerrain(battle, target.col, target.row);
    if ((attTer.isFortification || defTer.isFortification) && Math.abs((attTer.elevation || 0) - (defTer.elevation || 0)) >= 2) {
      return false;
    }
    if (crossesClosedSiegeWall(battle, attacker.col, target.col)) return false;
    if (dist > 1) {
      var line = hexLine(attacker.col, attacker.row, target.col, target.row);
      var gateClosed = isSiegeGateClosed(battle);
      for (var i = 1; i < line.length - 1; i++) {
        var mt = getHexTerrain(battle, line[i].col, line[i].row);
        var gateOpen = Boolean(mt.isGate && battle.siegeGate && battle.siegeGate.breached);
        if ((mt.blocksLos && !gateOpen) || mt.isFortification || (gateClosed && mt.isGate)) return false;
      }
    }
    return true;
  }

  function hasLineOfSight(battle, fromCol, fromRow, toCol, toRow, allowFortElevOverGate) {
    var line = hexLine(fromCol, fromRow, toCol, toRow);
    var srcTer = getHexTerrain(battle, fromCol, fromRow);
    var dstTer = getHexTerrain(battle, toCol, toRow);
    var elevOver = allowFortElevOverGate !== false && ((srcTer.elevation || 0) >= 2 || (dstTer.elevation || 0) >= 2);
    for (var i = 1; i < line.length - 1; i++) {
      var t = getHexTerrain(battle, line[i].col, line[i].row);
      var gatePass = Boolean(t.isGate && battle.siegeGate && (battle.siegeGate.breached || elevOver));
      if (t.blocksLos && !gatePass) return false;
    }
    return true;
  }

  function canTeleportOrLeapTo(battle, unit, destCol, destRow) {
    if (!isPassableHex(battle, destCol, destRow) || getUnitAt(battle, destCol, destRow)) return false;
    if (crossesClosedSiegeWall(battle, unit.col, destCol)) return false;
    var dt = getHexTerrain(battle, destCol, destRow);
    if (unit.col < 7 && dt.isFortification && isSiegeGateClosed(battle)) return false;
    return true;
  }

  function enterBeastMode(battle, caster, isSkillTrigger) {
    if (!caster || caster.werewolfBeastMode) return;
    caster.werewolfBeastMode = true;
    caster._beastSavedGear = {
      weaponId: caster.weaponId || null,
      shieldId: caster.shieldId || null,
      helmetId: caster.helmetId || null,
      helmVisual: caster.helmVisual || null,
      apMax: caster.apMax || 9,
      initiative: caster.initiative || 95,
      shieldDefRemoved: 0
    };
    if (caster.shieldId && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[caster.shieldId]) {
      var shB = DG.Data.ITEMS[caster.shieldId];
      var sDefB = hasUnitPerk(caster, 'shield_expert') ? Math.round((shB.defBonus || 0) * 1.25) : (shB.defBonus || 0);
      caster._beastSavedGear.shieldDefRemoved = sDefB;
      caster.meleeDef = Math.max(0, (caster.meleeDef || 0) - sDefB);
      caster.rangedDef = Math.max(0, (caster.rangedDef || 0) - sDefB);
    }
    if (!caster.armorLocked && caster.specialClass !== 'cursed_knight') {
      caster.helmetId = null;
      caster.helmVisual = null;
    }
    caster.weaponId = null;
    caster.shieldId = null;
    caster.apMax = Math.max(caster.apMax || 9, 11);
    if (isSkillTrigger) caster.ap = Math.min(11, caster.ap + 4);
    else caster.ap = Math.max(caster.ap || 0, caster.apMax);
    caster.initiative += 25;
  }

  function getReachableHexes(battle, unit) {
    if (!battle || !unit || !unit.alive || unit.fled || unit.ap < 1 || (unit.nettedTurns || 0) > 0) return {};
    var remFat = Math.max(0, unit.maxFatigue - (unit.fatigue || 0));
    var bestCost = {};
    var startKey = unit.col + ',' + unit.row;
    bestCost[startKey] = 0;

    var queue = [{ col: unit.col, row: unit.row, apSpent: 0, fatSpent: 0, path: [] }];
    var reachable = {};
    var gateClosed = isSiegeGateClosed(battle);

    var isFlying = Boolean(unit.isFlying);
    while (queue.length > 0) {
      var cur = queue.shift();
      var curTer = getHexTerrain(battle, cur.col, cur.row);
      var neigh = hexNeighbors(cur.col, cur.row);
      for (var i = 0; i < neigh.length; i++) {
        var nb = neigh[i];
        var passableNb = isPassableHex(battle, nb.col, nb.row);
        var occNb = getUnitAt(battle, nb.col, nb.row);
        if (!isFlying) {
          if (!passableNb) continue;
          // Союзники можуть проходити крізь гекси інших союзників (але не зупинятися на них і не проходити крізь ворогів)
          if (occNb && occNb.isPlayerSide !== unit.isPlayerSide) continue;
        }

        var ter = getHexTerrain(battle, nb.col, nb.row);
        if (!isFlying && gateClosed && ((cur.col < 7 && nb.col >= 7) || (cur.col >= 7 && nb.col < 7))) continue;
        if (!isFlying && (curTer.isFortification || ter.isFortification) && Math.abs((curTer.elevation || 0) - (ter.elevation || 0)) >= 2) continue;
        var stepAp = isFlying ? 2 : ter.apCost;
        if (!isFlying && unit.race === 'elf' && ter.id === 'forest') {
          stepAp = 2;
        }
        if (!isFlying && unit.specialClass === 'witch' && hasUnitPerk(unit, 'witch_bog_heart') && ter.id === 'mud') {
          stepAp = 2;
        }
        if (!isFlying && hasUnitPerk(unit, 'pathfinder') && (ter.id === 'forest' || ter.id === 'mud' || ter.id === 'hill')) {
          stepAp = Math.max(1, stepAp - 1);
        }
        var hasSwiftMove = hasUnitPerk(unit, 'rotation') || (unit.specialClass === 'werewolf' && hasUnitPerk(unit, 'wolf_feral_agility'));
        var stepFat = isFlying ? 3 : ((unit.race === 'elf' && ter.id === 'forest') ? 4 : (hasSwiftMove ? Math.max(1, ter.fatCost - 2) : ter.fatCost));
        var sFatMult = (battle.season && battle.season.fatigueMult) || 1;
        if (sFatMult !== 1) stepFat = Math.max(1, Math.round(stepFat * sFatMult));

        var totalAp = cur.apSpent + stepAp;
        var totalFat = cur.fatSpent + stepFat;
        if (totalAp > unit.ap || totalFat > remFat) continue;

        var key = nb.col + ',' + nb.row;
        if (bestCost[key] === undefined || totalAp < bestCost[key]) {
          bestCost[key] = totalAp;
          var newPath = cur.path.concat([{ col: nb.col, row: nb.row, ap: stepAp, fat: stepFat }]);
          if (passableNb && !occNb) {
            reachable[key] = { col: nb.col, row: nb.row, apCost: totalAp, fatCost: totalFat, path: newPath };
          }
          queue.push({ col: nb.col, row: nb.row, apSpent: totalAp, fatSpent: totalFat, path: newPath });
        }
      }
    }
    return reachable;
  }

  function getMovePathPreview(battle, unit, toCol, toRow, cachedReachable) {
    if (!battle || !unit || toCol == null || toRow == null) return null;
    var reach = cachedReachable || getReachableHexes(battle, unit);
    var info = reach[toCol + ',' + toRow];
    if (!info || !Array.isArray(info.path) || !info.path.length) return null;
    var triggersZoC = doesMoveTriggerZoC(battle, unit, toCol, toRow);
    if (!triggersZoC && !unit.isFlying && !(unit.footworkTurns > 0) && info.path.length > 1) {
      var prevC = unit.col;
      var prevR = unit.row;
      for (var pi = 0; pi < info.path.length - 1; pi++) {
        var step = info.path[pi];
        var oppsHere = getAdjacentOpponents(battle, unit, prevC, prevR);
        if (oppsHere && oppsHere.length > 0) {
          triggersZoC = true;
          break;
        }
        prevC = step.col;
        prevR = step.row;
      }
    }
    return {
      col: toCol,
      row: toRow,
      apCost: info.apCost,
      fatCost: info.fatCost,
      path: info.path,
      triggersZoC: triggersZoC
    };
  }

  function getUnitElevationY(battle, col, row) {
    if (!battle || !battle.grid) return 0;
    var uGridT = battle.grid[row * COLS + col];
    return uGridT === 'tower' ? -14 : (uGridT === 'wall' ? -9 : (uGridT === 'hill' ? -8 : 0));
  }

  function getUnitVisualPos(battle, u) {
    if (u && u.moveAnim && Array.isArray(u.moveAnim.waypoints) && u.moveAnim.waypoints.length >= 2) {
      var ma = u.moveAnim;
      var idx = Math.min(ma.segIndex || 0, ma.waypoints.length - 2);
      var a = ma.waypoints[idx];
      var b = ma.waypoints[idx + 1];
      var t = DG.Utils.clamp(ma.segProgress || 0, 0, 1);
      var bob = -Math.sin(t * Math.PI) * 5;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t + bob,
        sortRow: ((a.row != null ? a.row : u.row) + ((b.row != null ? b.row : u.row) - (a.row != null ? a.row : u.row)) * t)
      };
    }
    var pt = hexToPixel(u.col, u.row);
    var elevY = getUnitElevationY(battle, u.col, u.row);
    return { x: pt.x, y: pt.y + elevY, sortRow: u.row };
  }

  function moveUnitToHex(battle, unit, col, row, state) {
    var reach = getReachableHexes(battle, unit);
    var info = reach[col + ',' + row];
    if (!info) return false;

    var curCol = unit.col;
    var curRow = unit.row;
    var spentAp = 0;
    var spentFat = 0;
    var steps = Array.isArray(info.path) && info.path.length ? info.path : [{ col: col, row: row, ap: info.apCost, fat: info.fatCost }];
    var zocCheckedOpps = {};
    var ignoreZoC = Boolean(unit._ignoringZoC || unit.isFlying);
    var startPt = hexToPixel(curCol, curRow);
    var animWaypoints = [{ x: startPt.x, y: startPt.y + getUnitElevationY(battle, curCol, curRow), row: curCol != null ? curRow : 0 }];

    function attachMoveAnim() {
      if (animWaypoints.length >= 2) {
        unit.moveAnim = {
          waypoints: animWaypoints,
          segIndex: 0,
          segProgress: 0,
          segDuration: getEffectiveMoveStepDuration()
        };
      }
    }

    for (var si = 0; si < steps.length; si++) {
      var st = steps[si];

      // Покрокова перевірка ZoC при виході з сусіднього гексу ворога ближнього бою
      if (!ignoreZoC && !getHexEffect(battle, curCol, curRow, 'smoke')) {
        var adjAtStep = getAdjacentOpponents(battle, Object.assign({}, unit, { col: curCol, row: curRow }));
        for (var ai = 0; ai < adjAtStep.length; ai++) {
          var opp = adjAtStep[ai];
          if (!opp.alive || opp.fled || (opp.stunnedTurns || 0) > 0 || zocCheckedOpps[opp.uid]) continue;
          if (hexDistance(opp.col, opp.row, st.col, st.row) <= 1) continue;
          var oppWp = getUnitWeapon(opp);
          if (oppWp.isRanged) continue;
          zocCheckedOpps[opp.uid] = true;
          var zocPrev = getMeleePreview(battle, opp, Object.assign({}, unit, { col: curCol, row: curRow }), 'attack');
          var zocHc = zocPrev ? zocPrev.hitChance : DG.Utils.clamp(Math.round((opp.meleeSkill || 55) - (unit.meleeDef || 5)), 15, 92);
          var zocPreview = zocPrev || {
            isRanged: false,
            skillKey: 'zoc_opportunity',
            minDmg: Math.round((oppWp.minDmg || 8) * 0.9),
            maxDmg: Math.round((oppWp.maxDmg || 14) * 0.9),
            weapon: oppWp
          };
          addFloatText(opp.col, opp.row, 'Перехоплення!', '#ff9b42');
          if (Math.random() * 100 <= zocHc) {
            pushBattleLog(battle, opp.name + ' завдав удару перехоплення (' + zocHc + '%) по ' + unit.name + ' при виході з ЗоК!');
            applyDamageToTarget(state || null, battle, opp, unit, zocPreview, false);
          } else {
            addFloatText(unit.col, unit.row, 'Ухилився', '#a8a298');
            pushBattleLog(battle, unit.name + ' ухилився від перехоплення ' + opp.name + '.');
          }
          if (!unit.alive || unit.hp <= 0) {
            unit.col = curCol; unit.row = curRow; unit.x = curCol; unit.y = curRow;
            unit.ap = Math.max(0, unit.ap - spentAp);
            unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + spentFat);
            attachMoveAnim();
            checkBattleEnd(state || null, battle);
            return true;
          }
        }
      }

      spentAp += st.ap;
      spentFat += st.fat;

      // Перевірка Стіни списів (Spearwall) при спробі увійти в сусідній гекс від списоносця
      var haltedBySpear = false;
      for (var ui = 0; ui < battle.units.length; ui++) {
        var swUnit = battle.units[ui];
        if (!swUnit.alive || swUnit.fled || swUnit.isPlayerSide === unit.isPlayerSide) continue;
        if (!swUnit.spearwall || (swUnit.stunnedTurns || 0) > 0) continue;
        if (hexDistance(swUnit.col, swUnit.row, st.col, st.row) === 1 && hexDistance(swUnit.col, swUnit.row, curCol, curRow) > 1 &&
            canMeleeReach(battle, swUnit, { col: st.col, row: st.row }, 1)) {
          var swWp = getUnitWeapon(swUnit);
          var swHitChance = DG.Utils.clamp(
            Math.round((swUnit.meleeSkill || 56) + (swWp.hitBonus || 10) + 6 - (unit.meleeDef || 5) + ((swUnit.moraleLevel - 3) * 5)),
            20,
            95
          );
          var spPx = hexToPixel(swUnit.col, swUnit.row);
          var tgPx = hexToPixel(st.col, st.row);
          var sdx = tgPx.x - spPx.x;
          var sdy = tgPx.y - spPx.y;
          var slen = Math.max(1, Math.hypot(sdx, sdy));
          swUnit.lungeX = (sdx / slen) * 14;
          swUnit.lungeY = (sdy / slen) * 14;

          if (Math.random() * 100 <= swHitChance) {
            if (DG.Audio) DG.Audio.playSfx('sword');
            var swPrev = {
              isRanged: false,
              skillKey: 'spearwall',
              minDmg: swWp.minDmg || 13,
              maxDmg: swWp.maxDmg || 21,
              weapon: swWp
            };
            addFloatText(swUnit.col, swUnit.row, 'Стіна списів!', '#ffd466');
            pushBattleLog(battle, swUnit.name + ' зупинив і відкинув ' + unit.name + ' ударом Стіни списів (' + swHitChance + '%)!');
            applyDamageToTarget(state || null, battle, swUnit, unit, swPrev, false);
            unit.knockbackX = (sdx / slen) * 26;
            unit.knockbackY = (sdy / slen) * 26;
            if (unit.alive) addFloatText(curCol, curRow, 'Відкинуто!', '#e69850');
            haltedBySpear = true;
            break;
          } else {
            swUnit.spearwall = false;
            addFloatText(st.col, st.row, 'Прорив списів!', '#a8a298');
            pushBattleLog(battle, unit.name + ' прорвав Стіну списів ' + swUnit.name + '!');
          }
        }
      }

      if (haltedBySpear) {
        unit.col = curCol;
        unit.row = curRow;
        unit.x = curCol;
        unit.y = curRow;
        unit.ap = Math.max(0, unit.ap - spentAp);
        unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + spentFat);
        unit.movedThisTurn = true;
        attachMoveAnim();
        checkBattleEnd(state || null, battle);
        return true;
      }
      curCol = st.col;
      curRow = st.row;
      var stepPt = hexToPixel(curCol, curRow);
      animWaypoints.push({ x: stepPt.x, y: stepPt.y + getUnitElevationY(battle, curCol, curRow), row: curRow });
      if (getHexEffect(battle, curCol, curRow, 'fire')) {
        applyFireBurnToUnit(state || null, battle, unit, 10);
        if (!unit.alive || unit.hp <= 0) {
          unit.col = curCol; unit.row = curRow; unit.x = curCol; unit.y = curRow;
          unit.ap = Math.max(0, unit.ap - spentAp);
          unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + spentFat);
          unit.movedThisTurn = true;
          attachMoveAnim();
          handleUnitDeath(state || null, battle, null, unit);
          checkBattleEnd(state || null, battle);
          return true;
        }
      }
    }

    var prevColForFacing = unit.col;
    unit.col = col;
    unit.row = row;
    unit.x = col;
    unit.y = row;
    if (col !== prevColForFacing) {
      unit.facing = col > prevColForFacing ? 1 : -1;
    }
    var nearOppAfterMove = getAdjacentOpponents(battle, unit)[0];
    if (nearOppAfterMove && nearOppAfterMove.col !== col) {
      unit.facing = nearOppAfterMove.col > col ? 1 : -1;
    }
    unit.ap -= info.apCost;
    unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + info.fatCost);
    unit.movedThisTurn = true;
    attachMoveAnim();
    return true;
  }

  function hasAdjacentAlly(battle, unit) {
    for (var i = 0; i < battle.units.length; i++) {
      var a = battle.units[i];
      if (!a.alive || a.fled || a.uid === unit.uid || a.isPlayerSide !== unit.isPlayerSide) continue;
      if (hexDistance(a.col, a.row, unit.col, unit.row) === 1) return true;
    }
    return false;
  }

  function getLeaderAuraBonus(battle, unit) {
    var bonus = { resolve: 0, hit: 0 };
    var leaderApplied = false;
    var bannerApplied = false;
    var epithetAuraApplied = false;
    var epMap = (DG.Stronghold && DG.Stronghold.RELIC_EPITHETS) || {};
    for (var i = 0; i < battle.units.length; i++) {
      var ally = battle.units[i];
      if (!ally.alive || ally.fled || ally.isPlayerSide !== unit.isPlayerSide) continue;
      var d = hexDistance(ally.col, ally.row, unit.col, unit.row);
      if (!leaderApplied && hasUnitPerk(ally, 'dynasty_leader') && d <= 3) {
        bonus.resolve += 10;
        bonus.hit += 5;
        leaderApplied = true;
      }
      var shItem = ally.shieldId && DG.Data.ITEMS[ally.shieldId];
      if (!bannerApplied && shItem && shItem.isBanner && d <= (shItem.bannerRadius || 4)) {
        bonus.resolve += (shItem.resolveBonus || 12);
        bannerApplied = true;
      }
      if (!epithetAuraApplied) {
        var relWp = ally.weaponId && DG.Data.ITEMS[ally.weaponId];
        var relAr = ally.equipment && ally.equipment.armor && DG.Data.ITEMS[ally.equipment.armor];
        var allEps = []
          .concat((relWp && Array.isArray(relWp.epithets)) ? relWp.epithets : [])
          .concat((relAr && Array.isArray(relAr.epithets)) ? relAr.epithets : []);
        for (var ei = 0; ei < allEps.length; ei++) {
          var eDef = allEps[ei] && epMap[allEps[ei].key];
          if (eDef && eDef.auraResolve && d <= (eDef.auraRadius || 2)) {
            bonus.resolve += eDef.auraResolve;
            epithetAuraApplied = true;
            break;
          }
        }
      }
      if (leaderApplied && bannerApplied && epithetAuraApplied) break;
    }
    if (unit.isWerewolf && battle && Array.isArray(battle.units) && battle.units.some(function (wa) {
      return wa.alive && !wa.fled && wa.isPlayerSide === unit.isPlayerSide && hasUnitPerk(wa, 'wolf_pack_alpha') && hexDistance(wa.col, wa.row, unit.col, unit.row) <= 3;
    })) {
      bonus.resolve += 10;
    }
    return bonus;
  }

  function getMeleePreview(battle, attacker, target, skillKey) {
    var weapon = getUnitWeapon(attacker);
    if (weapon.isRanged && skillKey !== 'shield_bash') return null;
    var dist = hexDistance(attacker.col, attacker.row, target.col, target.row);
    var maxRange = skillKey === 'shield_bash' ? 1 : (weapon.range || 1);
    if (dist > maxRange) return null;

    var attTerPre = getHexTerrain(battle, attacker.col, attacker.row);
    var defTerPre = getHexTerrain(battle, target.col, target.row);
    if ((attTerPre.isFortification || defTerPre.isFortification) && Math.abs((attTerPre.elevation || 0) - (defTerPre.elevation || 0)) >= 2) {
      return null;
    }
    var gateClosed = Boolean(battle.isCastleSiege && battle.siegeGate && !battle.siegeGate.breached);
    if (gateClosed && ((attacker.col < 7 && target.col >= 7) || (attacker.col >= 7 && target.col < 7))) {
      return null;
    }

    var isThroughAllies = false;
    if (dist === 2 && skillKey !== 'shield_bash') {
      var mLine = hexLine(attacker.col, attacker.row, target.col, target.row);
      for (var mi = 1; mi < mLine.length - 1; mi++) {
        var midT = getHexTerrain(battle, mLine[mi].col, mLine[mi].row);
        var midGateOpen = Boolean(midT.isGate && battle.siegeGate && battle.siegeGate.breached);
        if ((midT.blocksLos && !midGateOpen) || midT.isFortification || (gateClosed && midT.isGate)) return null;
        var blocker = getUnitAt(battle, mLine[mi].col, mLine[mi].row);
        if (blocker && blocker.isPlayerSide === attacker.isPlayerSide) isThroughAllies = true;
      }
    }

    var hasAff = Boolean(attacker.weaponAffinity && weapon.weaponClass && attacker.weaponAffinity === weapon.weaponClass && skillKey !== 'shield_bash');
    var baseAp = weapon.apCost || 4;
    var baseFat = weapon.fatCost || 10;
    var dmgMult = 1.0;
    var skillHitMod = 0;

    if (skillKey === 'heavy_strike') {
      baseAp = 5;
      baseFat = 20;
      dmgMult = 1.35;
      skillHitMod = -8;
    } else if (skillKey === 'puncture_stab') {
      baseAp = 3;
      baseFat = 14;
      dmgMult = 1.05;
      skillHitMod = -15;
    } else if (skillKey === 'crush_stun') {
      baseAp = 5;
      baseFat = 20;
      dmgMult = 1.15;
      skillHitMod = 2;
    } else if (skillKey === 'shield_bash') {
      if (!attacker.shieldId) return null;
      baseAp = 4;
      baseFat = 18;
      skillHitMod = 4;
    }
    if (weapon.weaponClass === 'dagger' && skillKey === 'attack' && ((target.bodyArmor || 0) >= 80)) {
      skillHitMod -= 18;
    }
    if (hasAff) {
      skillHitMod += 8;
      dmgMult *= 1.10;
      baseFat = Math.max(3, baseFat - 2);
    }
    if (hasUnitPerk(attacker, 'weapon_mastery')) {
      baseFat = Math.max(4, Math.round(baseFat * 0.75));
    }
    var seasonFatMult = (battle.season && battle.season.fatigueMult) || 1;
    if (seasonFatMult !== 1) {
      baseFat = Math.max(2, Math.round(baseFat * seasonFatMult));
    }

    var attTer = getHexTerrain(battle, attacker.col, attacker.row);
    var defTer = getHexTerrain(battle, target.col, target.row);
    var elevMod = ((attTer.elevation || 0) - (defTer.elevation || 0)) * 10;
    var fortAtkMod = attTer.isFortification ? 20 : 0;
    var fortDefBonus = (defTer.isFortification && !attTer.isFortification) ? 20 : 0;

    var adjOpps = countAdjacentOpponents(battle, target);
    var surroundAllies = hasUnitPerk(target, 'underdog') ? 0 : Math.max(0, adjOpps - (dist === 1 ? 1 : 0));
    var surroundBonus = surroundAllies * (hasUnitPerk(attacker, 'backstabber') ? 10 : 5);
    var shieldwallBonus = target.shieldwall ? (hasUnitPerk(target, 'shield_expert') ? 25 : 18) : 0;
    var hasWeaponFearAura = battle && Array.isArray(battle.units) && battle.units.some(function (fu) {
      if (!fu.alive || fu.fled || fu.isPlayerSide === target.isPlayerSide) return false;
      var fwp = fu.weaponId && DG.Data.ITEMS[fu.weaponId];
      return Boolean(fwp && fwp.fearAura && hexDistance(fu.col, fu.row, target.col, target.row) <= 1);
    });
    var dreadAuraDef = ((target.dreadAuraTurns || 0) > 0 ? 15 : 0) + (hasWeaponFearAura ? 5 : 0);
    var footworkBonus = (target.movedThisTurn && hasUnitPerk(target, 'footwork')) ? 5 : 0;
    var loneWolfAtk = (hasUnitPerk(attacker, 'lone_wolf') && !hasAdjacentAlly(battle, attacker)) ? 10 : 0;
    var loneWolfDef = (hasUnitPerk(target, 'lone_wolf') && !hasAdjacentAlly(battle, target)) ? 6 : 0;
    var moraleMod = (attacker.moraleLevel - 3) * 5;
    var aura = getLeaderAuraBonus(battle, attacker);
    var terDef = defTer.defBonus || 0;
    var isClearDay = Boolean(!battle.noSun && battle.weather && battle.weather.id === 'clear_day');
    var isNightW = Boolean(battle.weather && battle.weather.id === 'night');
    var atkDayVampPenalty = (isClearDay && (attacker.curse === 'vampire' || attacker.isVampire)) ? Math.round((attacker.meleeSkill || 50) * (hasUnitPerk(attacker, 'vamp_daywalker') ? 0.08 : 0.15)) : 0;
    var tgtDayVampDefPenalty = (isClearDay && (target.curse === 'vampire' || target.isVampire)) ? Math.round((target.meleeDef || 8) * (hasUnitPerk(target, 'vamp_daywalker') ? 0.08 : 0.15)) : 0;
    if (isClearDay && (attacker.curse === 'vampire' || attacker.isVampire)) {
      baseFat = Math.max(3, Math.round(baseFat * (hasUnitPerk(attacker, 'vamp_daywalker') ? 1.10 : 1.20)));
    }
    var atkBeastBonus = attacker.werewolfBeastMode ? 15 : 0;
    var netDefPen = (target.nettedTurns || 0) > 0 ? 20 : 0;
    var bondMult = (battle && battle.bondBonusMult) || 1.0;
    var bondDefBonus = hasAdjacentShieldbrother(battle, target) ? Math.round(6 * bondMult) : 0;
    var bondAtkBonus = (attacker && attacker.isPlayerSide && hasAdjacentShieldbrother(battle, attacker) && bondMult > 1) ? 4 : 0;
    var leshyForestDef = (target.specialClass === 'leshy' && hasUnitPerk(target, 'leshy_forest_ghost') && defTer.id === 'forest') ? 20 : 0;
    var elfForestDef = (target.race === 'elf' && defTer.id === 'forest') ? 15 : 0;
    var witchBogDef = (target.specialClass === 'witch' && hasUnitPerk(target, 'witch_bog_heart') && defTer.id === 'mud') ? 12 : 0;
    var wolfAlphaAtk = (attacker.isWerewolf && battle.units.some(function (a) {
      return a.alive && !a.fled && a.isPlayerSide === attacker.isPlayerSide && hasUnitPerk(a, 'wolf_pack_alpha') && hexDistance(a.col, a.row, attacker.col, attacker.row) <= 3;
    })) ? 10 : 0;
    var necroHordeAtk = ((attacker.isZombie || attacker.isUndead) && battle.units.some(function (a) {
      return a.alive && !a.fled && a.isPlayerSide === attacker.isPlayerSide && hasUnitPerk(a, 'necro_dark_horde') && hexDistance(a.col, a.row, attacker.col, attacker.row) <= 4;
    })) ? 10 : 0;
    var ckTerrorDef = battle.units.some(function (ck) {
      return ck.alive && !ck.fled && ck.isPlayerSide !== target.isPlayerSide && ck.specialClass === 'cursed_knight' && hasUnitPerk(ck, 'ck_terror_presence') && hexDistance(ck.col, ck.row, target.col, target.row) <= 2;
    }) ? 8 : 0;
    var vampPredRef = (isNightW && (target.isVampire || target.curse === 'vampire') && hasUnitPerk(target, 'vamp_predator_reflex')) ? 12 : 0;
    var nightWingsDef = (target.nightWingsTurns || 0) > 0 ? 15 : 0;
    var stranglerPen = (target.stranglerDefPenTurns || 0) > 0 ? 12 : 0;
    var mesmerizePen = (target.mesmerizeDefPenTurns || 0) > 0 ? 10 : 0;
    var dhampirBoltHit = (skillKey === 'consecrated_strike' && hasUnitPerk(attacker, 'dhampir_quick_bolt')) ? 8 : 0;
    var ulfRushHit = (attacker.movedThisTurn && attacker.specialClass === 'ulfhednar' && hasUnitPerk(attacker, 'ulf_wild_rush')) ? 10 : 0;
    var fragAtkPen = ((attacker.fragilityTurns || 0) > 0 && attacker._fragilityHexAtkPen) ? 15 : 0;
    var elderCursePen = (battle.elderCurseActive && attacker.isPlayerSide) ? 5 : 0;
    var harassPen = (attacker.harassedTurns || 0) > 0 ? 25 : 0;

    var tgtArmorIt = (target.equipment && target.equipment.armor && DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS[target.equipment.armor] : null;
    var itemDodgeDef = (tgtArmorIt && tgtArmorIt.dodgeBonus) ? tgtArmorIt.dodgeBonus : 0;
    var effShieldBonus = Math.max(0, shieldwallBonus - (weapon.ignoreShieldBonus || 0));
    var vampNightHit = (isNightW && (attacker.isVampire || attacker.curse === 'vampire' || attacker.race === 'vampire')) ? 10 : 0;
    var effTargetDef = Math.max(0, target.meleeDef - tgtDayVampDefPenalty + bondDefBonus + fortDefBonus + leshyForestDef + elfForestDef + witchBogDef + vampPredRef + nightWingsDef + itemDodgeDef - netDefPen - ckTerrorDef - stranglerPen - mesmerizePen);
    var hitChance = DG.Utils.clamp(
      Math.round(attacker.meleeSkill + bondAtkBonus + atkBeastBonus + wolfAlphaAtk + necroHordeAtk + vampNightHit - atkDayVampPenalty - fragAtkPen - elderCursePen - harassPen + (weapon.hitBonus || 0) + skillHitMod + dhampirBoltHit + ulfRushHit + fortAtkMod + loneWolfAtk + aura.hit - effTargetDef - terDef - effShieldBonus - dreadAuraDef - footworkBonus - loneWolfDef + elevMod + surroundBonus + moraleMod),
      10,
      95
    );
    var hitBreakdown = [
      { label: 'Бій', val: Math.round(attacker.meleeSkill || 0) },
      { label: 'Зах. цілі', val: -Math.round(effTargetDef) }
    ];
    if (weapon.hitBonus) hitBreakdown.push({ label: 'Зброя', val: weapon.hitBonus });
    if (skillHitMod) hitBreakdown.push({ label: 'Прийом', val: skillHitMod });
    if (elevMod) hitBreakdown.push({ label: 'Висота', val: elevMod });
    if (surroundBonus) hitBreakdown.push({ label: 'Оточення', val: surroundBonus });
    if (shieldwallBonus) hitBreakdown.push({ label: 'Щит', val: -shieldwallBonus });
    if (terDef) hitBreakdown.push({ label: 'Рельєф', val: -terDef });
    if (moraleMod) hitBreakdown.push({ label: 'Мораль', val: moraleMod });
    if (aura.hit) hitBreakdown.push({ label: 'Аура', val: aura.hit });
    if (atkBeastBonus) hitBreakdown.push({ label: 'Звір', val: atkBeastBonus });
    if (atkDayVampPenalty) hitBreakdown.push({ label: 'Сонце', val: -atkDayVampPenalty });
    if (dreadAuraDef) hitBreakdown.push({ label: 'Жах', val: -dreadAuraDef });
    if (harassPen) hitBreakdown.push({ label: 'Натиск', val: -harassPen });

    var frenzyMult = (attacker.frenzyTurns || 0) > 0 ? 1.25 : 1.0;
    var nightVampDmg = (isNightW && (attacker.isVampire || attacker.curse === 'vampire') && hasUnitPerk(attacker, 'vamp_daywalker')) ? 1.10 : 1.0;
    var bloodMoonMult = (battle.bloodMoonBuffActive && (attacker.isVampire || attacker.curse === 'vampire' || attacker.isUndead || attacker.isZombie)) ? 1.20 : 1.0;
    var rageMult = (attacker.rageInjectionTurns || 0) > 0 ? 1.30 : 1.0;
    var dhampirOathMult = (attacker.specialClass === 'dhampir' && hasUnitPerk(attacker, 'dhampir_silver_oath') && (target.isVampire || target.isWerewolf || target.isUndead || target.curse === 'vampire' || target.curse === 'werewolf')) ? 1.25 : 1.0;
    var stakeFinisherMult = (hasUnitPerk(attacker, 'dhampir_stake_finisher') && target.hp < target.maxHp * 0.40) ? 1.20 : 1.0;
    var silverMult = (weapon.isSilver && (target.isWerewolf || target.isVampire || target.isUndead || target.curse === 'werewolf' || target.curse === 'vampire')) ? 1.25 : 1.0;
    var compSilverMult = ((attacker.vsSupernaturalMult || 1) > 1 && (target.isUndead || target.isZombie || target.isVampire || target.isWerewolf || target.curse === 'vampire' || target.curse === 'werewolf'))
      ? attacker.vsSupernaturalMult
      : 1.0;
    var relicSwordMult = (weapon.isRelic && weapon.relicKind === 'sword' && attacker.isPlayerSide) ? (battle.relicMult || 1) : 1.0;
    var epithetDmgMult = 1.0;
    if (Array.isArray(weapon.epithets) && weapon.epithets.length && DG.Stronghold && DG.Stronghold.RELIC_EPITHETS) {
      var epDefs = DG.Stronghold.RELIC_EPITHETS;
      weapon.epithets.forEach(function (ep) {
        var ed = ep && epDefs[ep.key];
        if (!ed) return;
        if (ed.flatDmgBonus) epithetDmgMult += ed.flatDmgBonus;
        if (ed.dmgBonus && Array.isArray(ed.targetTags)) {
          var matchesTag = ed.targetTags.some(function (tag) {
            if (tag === 'orc') return Boolean(target.isOrc);
            if (tag === 'beast') return Boolean(target.isBeast || target.isWerewolf);
            if (tag === 'boss') return Boolean(target.isBoss);
            if (tag === 'undead') return Boolean(target.isUndead || target.isZombie);
            if (tag === 'vampire') return Boolean(target.isVampire || target.curse === 'vampire');
            return false;
          });
          if (matchesTag) epithetDmgMult += ed.dmgBonus;
        }
      });
    }
    var orcAxeMult = (attacker.race === 'orc' && (weapon.weaponClass === 'greataxe' || (weapon.twoHanded && weapon.weaponClass === 'axe'))) ? 1.20 : 1.0;
    var orcInnateMult = attacker.race === 'orc' ? (attacker.hp < attacker.maxHp * 0.5 ? 1.33 : 1.15) : 1.0;
    var dwarfWeaponMult = (attacker.race === 'dwarf' && (weapon.weaponClass === 'axe' || weapon.weaponClass === 'greataxe' || weapon.weaponClass === 'hammer' || weapon.weaponClass === 'mace')) ? 1.14 : 1.0;
    var vampNightInnateDmg = (isNightW && (attacker.isVampire || attacker.curse === 'vampire' || attacker.race === 'vampire')) ? 1.12 : 1.0;
    var antiUndeadMult = (weapon.antiUndead && (target.isUndead || target.isZombie || target.isVampire || target.curse === 'vampire')) ? 1.20 : 1.0;
    var runicMult = attacker.runicWeaponBonus ? 1.15 : 1.0;
    var totalMult = dmgMult * frenzyMult * relicSwordMult * epithetDmgMult * silverMult * compSilverMult * nightVampDmg * vampNightInnateDmg * bloodMoonMult * rageMult * dhampirOathMult * stakeFinisherMult * orcAxeMult * orcInnateMult * dwarfWeaponMult * antiUndeadMult * runicMult;
    var minDmg = skillKey === 'shield_bash' ? 8 : Math.round(weapon.minDmg * totalMult);
    var maxDmg = skillKey === 'shield_bash' ? 16 : Math.round(weapon.maxDmg * totalMult);

    return {
      isRanged: false,
      skillKey: skillKey || 'attack',
      canAttack: attacker.ap >= baseAp && (attacker.fatigue + baseFat <= attacker.maxFatigue),
      apCost: baseAp,
      fatCost: baseFat,
      hitChance: hitChance,
      hitBreakdown: hitBreakdown,
      surroundAllies: surroundAllies,
      surroundBonus: surroundBonus,
      affinityBonus: hasAff,
      isThroughAllies: isThroughAllies,
      minDmg: minDmg,
      maxDmg: maxDmg,
      weapon: weapon
    };
  }

  function getRangedPreview(battle, attacker, target, skillKey) {
    var weapon = getUnitWeapon(attacker);
    if (!weapon || !weapon.isRanged) return null;

    var dist = hexDistance(attacker.col, attacker.row, target.col, target.row);
    var wMod = battle.weather || WEATHERS.clear_day;
    var attTer = getHexTerrain(battle, attacker.col, attacker.row);
    var defTer = getHexTerrain(battle, target.col, target.row);
    var baseRng = weapon.range || 5;
    var fortRangeBonus = attTer.isFortification ? Math.max(1, Math.round(baseRng * 0.2)) : 0;
    var maxRange = Math.max(2, baseRng + fortRangeBonus + (wMod.rangeDelta || 0));
    if (dist < 1 || dist > maxRange) {
      return { isRanged: true, canAttack: false, reason: 'Поза дистанцією (' + maxRange + ' гекс.)', weapon: weapon };
    }
    if (!weapon.isFirearm && !weapon.allowInMelee && countAdjacentOpponents(battle, attacker) > 0) {
      return { isRanged: true, canAttack: false, reason: 'Ворог поруч — неможливо стріляти з лука/арбалета!', weapon: weapon };
    }
    if (weapon.needsReload && !attacker.loaded) {
      return { isRanged: true, canAttack: false, reason: 'Потрібна перезарядка (' + (weapon.reloadAp || 4) + ' AP)', weapon: weapon };
    }

    // Перевірка лінії вогню та укриттів
    var line = hexLine(attacker.col, attacker.row, target.col, target.row);
    var coverCount = 0;
    var hasSmoke = Boolean(getHexEffect(battle, attacker.col, attacker.row, 'smoke') || getHexEffect(battle, target.col, target.row, 'smoke'));
    for (var i = 1; i < line.length - 1; i++) {
      var h = line[i];
      var t = getHexTerrain(battle, h.col, h.row);
      var gatePassableLos = Boolean(t.isGate && battle.siegeGate && (battle.siegeGate.breached || (attTer.elevation || 0) >= 2 || (defTer.elevation || 0) >= 2));
      if (t.blocksLos && !gatePassableLos) {
        return { isRanged: true, canAttack: false, blocked: true, reason: 'Лінію вогню перекриває ' + (t.isGate ? 'зачинена брама!' : 'скеля!'), weapon: weapon };
      }
      if (t.id === 'forest') coverCount += 1;
      if (getUnitAt(battle, h.col, h.row)) coverCount += 1;
      if (getHexEffect(battle, h.col, h.row, 'smoke')) hasSmoke = true;
    }

    var coverPenalty = coverCount * (hasUnitPerk(attacker, 'sharpshooter') ? 9 : 18);
    if (defTer.id === 'forest') coverPenalty += (hasUnitPerk(attacker, 'sharpshooter') ? 8 : 16);
    if (defTer.cover) coverPenalty += hasUnitPerk(attacker, 'sharpshooter') ? Math.round(defTer.cover * 0.5) : defTer.cover;
    var smokePenalty = hasSmoke ? 35 : 0;

    var elevMod = ((attTer.elevation || 0) - (defTer.elevation || 0)) * 10;
    var fortAccBonus = attTer.isFortification ? 20 : 0;
    var distPenalty = Math.max(0, dist - 2) * (weapon.isFirearm ? 5 : 4);
    var shieldwallBonus = target.shieldwall ? (hasUnitPerk(target, 'shield_expert') ? 22 : 16) : 0;
    var aura = getLeaderAuraBonus(battle, attacker);
    var moraleMod = (attacker.moraleLevel - 3) * 4;
    var weatherHitMod = (battle.weather && battle.weather.rangedHitDelta) || 0;
    var hasAff = Boolean(attacker.weaponAffinity && weapon.weaponClass && attacker.weaponAffinity === weapon.weaponClass);
    var isAimed = skillKey === 'aimed_shot' && !weapon.isFirearm;
    var netDefPenR = (target.nettedTurns || 0) > 0 ? 20 : 0;
    var bondDefBonusR = hasAdjacentShieldbrother(battle, target) ? Math.round(6 * ((battle && battle.bondBonusMult) || 1.0)) : 0;
    var witchMireDef = (target.specialClass === 'witch' && hasUnitPerk(target, 'witch_mire_veil') && (defTer.id === 'mud' || defTer.id === 'forest')) ? 15 : 0;
    var elfForestDefR = (target.race === 'elf' && defTer.id === 'forest') ? 15 : 0;
    var nightWingsDefR = (target.nightWingsTurns || 0) > 0 ? 15 : 0;
    var stranglerPenR = (target.stranglerDefPenTurns || 0) > 0 ? 12 : 0;
    var tgtArmorR = (target.equipment && target.equipment.armor && DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS[target.equipment.armor] : null;
    var itemDodgeR = (tgtArmorR && tgtArmorR.dodgeBonus) ? tgtArmorR.dodgeBonus : 0;
    var elfRangedAcc = attacker.race === 'elf' ? 12 : 0;
    var effRangedDef = Math.max(0, (target.rangedDef || target.meleeDef || 5) + bondDefBonusR + witchMireDef + elfForestDefR + nightWingsDefR + itemDodgeR - netDefPenR - stranglerPenR);
    var dhampirXbowHit = (weapon.weaponClass === 'crossbow' && hasUnitPerk(attacker, 'dhampir_quick_bolt')) ? 8 : 0;
    var ulfRushHitR = (attacker.movedThisTurn && attacker.specialClass === 'ulfhednar' && hasUnitPerk(attacker, 'ulf_wild_rush')) ? 10 : 0;
    var elderCursePenR = (battle.elderCurseActive && attacker.isPlayerSide) ? 5 : 0;
    var harassPenR = (attacker.harassedTurns || 0) > 0 ? 25 : 0;

    var hitChance = DG.Utils.clamp(
      Math.round((attacker.rangedSkill || 45) + elfRangedAcc + (weapon.hitBonus || 0) + fortAccBonus + (isAimed ? 18 : 0) + (hasAff ? 8 : 0) + dhampirXbowHit + ulfRushHitR - elderCursePenR - harassPenR + aura.hit - effRangedDef - coverPenalty - smokePenalty - distPenalty - shieldwallBonus + elevMod + moraleMod + weatherHitMod),
      8,
      95
    );
    var hitBreakdownR = [
      { label: 'Стрільба', val: Math.round(attacker.rangedSkill || 45) },
      { label: 'Ухил цілі', val: -Math.round(effRangedDef) }
    ];
    if (isAimed) hitBreakdownR.push({ label: 'Приціл', val: 18 });
    if (hasAff) hitBreakdownR.push({ label: 'Хист', val: 8 });
    if (distPenalty) hitBreakdownR.push({ label: 'Дистанція', val: -distPenalty });
    if (coverPenalty) hitBreakdownR.push({ label: 'Укриття', val: -coverPenalty });
    if (smokePenalty) hitBreakdownR.push({ label: 'Дим', val: -smokePenalty });
    if (shieldwallBonus) hitBreakdownR.push({ label: 'Щит', val: -shieldwallBonus });
    if (elevMod) hitBreakdownR.push({ label: 'Висота', val: elevMod });
    if (weatherHitMod) hitBreakdownR.push({ label: 'Погода', val: weatherHitMod });
    if (moraleMod) hitBreakdownR.push({ label: 'Мораль', val: moraleMod });

    var apCost = isAimed ? 6 : (weapon.apCost || 4);
    var fatCost = isAimed ? 22 : (weapon.fatCost || 14);
    if (hasAff) fatCost = Math.max(4, fatCost - 2);
    if (hasUnitPerk(attacker, 'weapon_mastery')) fatCost = Math.max(5, Math.round(fatCost * 0.75));
    var rSeasonMult = (battle.season && battle.season.fatigueMult) || 1;
    if (rSeasonMult !== 1) fatCost = Math.max(3, Math.round(fatCost * rSeasonMult));
    var frenzyMult = (attacker.frenzyTurns || 0) > 0 ? 1.25 : 1.0;
    var silverMultR = (weapon.isSilver && (target.isWerewolf || target.isVampire || target.isUndead || target.curse === 'werewolf' || target.curse === 'vampire')) ? 1.25 : 1.0;
    var dhampirOathR = (attacker.specialClass === 'dhampir' && hasUnitPerk(attacker, 'dhampir_silver_oath') && (target.isVampire || target.isWerewolf || target.isUndead || target.curse === 'vampire' || target.curse === 'werewolf')) ? 1.25 : 1.0;
    var rageR = (attacker.rageInjectionTurns || 0) > 0 ? 1.30 : 1.0;
    var nightVampR = (battle.weather && battle.weather.id === 'night' && (attacker.isVampire || attacker.curse === 'vampire') && hasUnitPerk(attacker, 'vamp_daywalker')) ? 1.10 : 1.0;
    var bloodMoonMultR = (battle.bloodMoonBuffActive && (attacker.isVampire || attacker.curse === 'vampire' || attacker.isUndead || attacker.isZombie)) ? 1.20 : 1.0;
    var stakeFinisherR = (hasUnitPerk(attacker, 'dhampir_stake_finisher') && target.hp < target.maxHp * 0.40) ? 1.20 : 1.0;
    var runicMultR = attacker.runicWeaponBonus ? 1.15 : 1.0;
    var dmgMult = (isAimed ? 1.12 : 1.0) * (hasAff ? 1.10 : 1.0) * silverMultR * dhampirOathR * rageR * nightVampR * bloodMoonMultR * stakeFinisherR * runicMultR;

    return {
      isRanged: true,
      skillKey: skillKey || 'attack',
      blocked: false,
      canAttack: attacker.ap >= apCost && (attacker.fatigue + fatCost <= attacker.maxFatigue),
      apCost: apCost,
      fatCost: fatCost,
      hitChance: hitChance,
      hitBreakdown: hitBreakdownR,
      coverCount: coverCount,
      coverPenalty: coverPenalty,
      smokePenalty: smokePenalty,
      affinityBonus: hasAff,
      dist: dist,
      minDmg: Math.round(weapon.minDmg * dmgMult * frenzyMult),
      maxDmg: Math.round(weapon.maxDmg * dmgMult * frenzyMult),
      weapon: weapon
    };
  }

  function getSpecialSkillPreview(battle, attacker, target, skillKey) {
    if (!battle || !attacker) return null;
    var sk = skillKey || 'attack';
    var skInfo = getSkillInfo(battle, attacker, sk);
    var apCost = skInfo.apCost || 4;
    var fatCost = skInfo.fatCost != null ? skInfo.fatCost : 14;
    var wp = getUnitWeapon(attacker);
    var dist = target ? hexDistance(attacker.col, attacker.row, target.col, target.row) : 0;
    var rangeMap = target ? getSkillRangeHexes(battle, attacker, sk) : null;
    var inRange = target ? Boolean(rangeMap && rangeMap[target.col + ',' + target.row]) : true;
    var hasEnoughAp = attacker.ap >= apCost;
    var hasEnoughFat = (attacker.fatigue || 0) + fatCost <= attacker.maxFatigue;
    var cdLeft = (attacker.skillCooldowns && attacker.skillCooldowns[sk]) || 0;
    var isSilenced = (attacker.silencedTurns || 0) > 0 && (sk === 'raise_corpse' || sk === 'dark_transfusion' || sk === 'soul_drain' || sk === 'vampire_bite' || sk === 'bat_swarm' || sk === 'hypnotic_gaze' || sk === 'witch_charm' || sk === 'curse_fragility' || sk === 'create_mire' || sk === 'root_snare' || sk === 'thorn_volley');

    var hitChance = 100;
    var minDmg = 0;
    var maxDmg = 0;
    var effectLabel = null;
    var tDef = target ? (target.meleeDef || 5) : 5;
    var tRDef = target ? (target.rangedDef || tDef || 5) : 5;
    var lvlScale = getSpecialSkillScale(attacker);

    if (sk === 'soul_drain') {
      hitChance = DG.Utils.clamp(Math.round((attacker.rangedSkill || attacker.meleeSkill || 60) + 12 - tRDef * 0.4), 35, 95);
      minDmg = Math.round(18 * lvlScale); maxDmg = Math.round(28 * lvlScale);
      effectLabel = 'ігнорує 50% броні, лікує 30%';
    } else if (sk === 'vampire_bite') {
      var hasBL = hasUnitPerk(attacker, 'vamp_blood_lord');
      var bMult = (hasBL ? 1.25 : 1.0) * lvlScale;
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 62) + 8 - tDef * 0.5), 35, 95);
      minDmg = Math.round(18 * bMult); maxDmg = Math.round(28 * bMult);
      effectLabel = 'крадіжка HP, -15 Втоми';
    } else if (sk === 'claw_swipe') {
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 62) + 6 - tDef * 0.6), 30, 95);
      minDmg = Math.round(20 * lvlScale); maxDmg = Math.round(32 * lvlScale);
      effectLabel = '2 цілі, кровотеча';
    } else if (sk === 'throat_bite') {
      var unprotPrev = target && ((target.headArmor || 0) <= 10 || (target.bodyArmor || 0) < (target.maxBodyArmor || 1) * 0.6);
      var tbMult = (unprotPrev ? 1.50 : 1.0) * lvlScale;
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 62) + 4 - tDef * 0.5), 30, 95);
      minDmg = Math.round(28 * tbMult); maxDmg = Math.round(42 * tbMult);
      effectLabel = '+50% по цілі без шолома/лат';
    } else if (sk === 'predator_leap') {
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 62) + 10 - tDef * 0.5), 40, 95);
      if (hasUnitPerk(attacker, 'wolf_savage_leap')) {
        minDmg = Math.round(10 * lvlScale); maxDmg = Math.round(16 * lvlScale);
      }
      effectLabel = (target && target.isBoss) ? 'стрибок (Бос: -2 AP, без стану)' : 'стрибок + оглушення';
    } else if (sk === 'consecrated_strike') {
      var vsDark = target && (target.isUndead || target.isVampire || target.curse === 'vampire' || target.isNecromancer);
      var cMult = vsDark ? 1.40 : 1.0;
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 62) + 8 - tDef), 25, 95);
      minDmg = Math.round((wp.minDmg || 18) * cMult); maxDmg = Math.round((wp.maxDmg || 28) * cMult);
      effectLabel = 'німота на здібності';
    } else if (sk === 'silver_bolt_snap') {
      var vsSilver = target && (target.isUndead || target.isVampire || target.isWerewolf || target.curse === 'vampire' || target.curse === 'werewolf');
      var sMult = (vsSilver ? 1.50 : 1.0) * lvlScale;
      hitChance = DG.Utils.clamp(Math.round((attacker.rangedSkill || 60) + 12 - tRDef * 0.5), 35, 95);
      minDmg = Math.round(18 * sMult); maxDmg = Math.round(27 * sMult);
      effectLabel = 'ігнорує 35% броні';
    } else if (sk === 'hellfire_cleave') {
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 65) + 5 - tDef), 30, 95);
      minDmg = Math.round((wp.minDmg || 22) * 1.25); maxDmg = Math.round((wp.maxDmg || 34) * 1.25);
      effectLabel = 'б\'є сусіда, +12 броні';
    } else if (sk === 'thorn_volley') {
      hitChance = DG.Utils.clamp(Math.round((attacker.rangedSkill || attacker.meleeSkill || 58) + 10 - tRDef * 0.5), 35, 95);
      minDmg = Math.round(16 * lvlScale); maxDmg = Math.round(24 * lvlScale);
      effectLabel = '2 цілі + кровотеча';
    } else if (sk === 'plague_bomb') {
      hitChance = 100; minDmg = Math.round(12 * lvlScale); maxDmg = Math.round(18 * lvlScale);
      effectLabel = 'газ + отрута (2 ходи, без шкоди своїм)';
    } else if (sk === 'wolf_frenzy_charge') {
      hitChance = DG.Utils.clamp(Math.round((attacker.meleeSkill || 64) + 10 - tDef * 0.6), 35, 95);
      minDmg = Math.round((wp.minDmg || 20) * 1.30); maxDmg = Math.round((wp.maxDmg || 34) * 1.30);
      effectLabel = 'збиває Стіну щитів';
    } else if (sk === 'hypnotic_gaze') {
      var resGaze = target ? Math.round(((target.resolve || 50) - 45) * 0.45) : 0;
      hitChance = (target && (target.specialClass === 'dhampir' || target.isZombie)) ? 0 : DG.Utils.clamp(90 - resGaze, 45, 95);
      effectLabel = (target && target.isBoss) ? 'Бос: -2 AP, -1 Мораль' : '-1 Мораль, -3 AP, стан';
    } else if (sk === 'witch_charm') {
      var resCharm = target ? Math.round(((target.resolve || 50) - 45) * 0.5) : 0;
      hitChance = (target && (target.isBoss || target.specialClass === 'dhampir' || target.isZombie || target.isUndead)) ? 0 : DG.Utils.clamp(82 - resCharm, 35, 90);
      effectLabel = (target && target.isBoss) ? 'Бос має імунітет' : 'підкорення на 1–2 ходи';
    } else if (sk === 'curse_fragility') {
      hitChance = 100;
      effectLabel = '-50% броні (2 ходи)';
    } else if (sk === 'iron_chain') {
      hitChance = DG.Utils.clamp(Math.round(88 - tDef * 0.4), 45, 95);
      if (hasUnitPerk(attacker, 'dhampir_iron_grip')) {
        minDmg = Math.round(10 * lvlScale); maxDmg = Math.round(15 * lvlScale);
      }
      effectLabel = 'прикутий (2 ходи)';
    } else if (sk === 'root_snare') {
      hitChance = DG.Utils.clamp(Math.round(90 - tDef * 0.35), 50, 95);
      if (hasUnitPerk(attacker, 'leshy_deep_roots')) {
        minDmg = Math.round(8 * lvlScale); maxDmg = Math.round(12 * lvlScale);
      }
      effectLabel = 'обплутування (2 ходи)';
    } else if (sk === 'dark_transfusion') {
      hitChance = 100; effectLabel = '+15 HP союзнику';
    } else if (sk === 'rage_injection') {
      hitChance = 100; effectLabel = '+30% шкоди, +2 AP';
    } else if (sk === 'field_surgery') {
      hitChance = 100; effectLabel = 'лікування й зняття травми';
    } else if (sk === 'release_companion' || sk.indexOf('release_companion:') === 0) {
      hitChance = 100;
      effectLabel = skInfo.name || 'Випустити звіра-супутника';
    } else if (sk.indexOf('consumable:') === 0) {
      var bSlot = sk.split(':')[1];
      var bItId = attacker.equipment && attacker.equipment[bSlot];
      var bIt = bItId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[bItId] : null;
      hitChance = 100;
      if (bIt && bIt.consumableKind === 'fire_pot') { minDmg = 16; maxDmg = 24; }
      effectLabel = bIt ? bIt.name : 'Витратник';
    } else {
      hitChance = 100;
      effectLabel = skInfo.desc || skInfo.name;
    }

    var reason = null;
    if (isSilenced) reason = 'Мовчання блокує вміння';
    else if (cdLeft > 0) reason = 'Перезарядка (' + cdLeft + ' х.)';
    else if (!hasEnoughAp) reason = 'Мало AP (' + attacker.ap + '/' + apCost + ')';
    else if (!hasEnoughFat) reason = 'Висока втома';
    else if (target && !inRange) reason = 'Поза зоною (' + dist + ' гекс.)';

    return {
      isSpecial: true,
      skillKey: sk,
      skillName: skInfo.name,
      apCost: apCost,
      fatCost: fatCost,
      cdLeft: cdLeft,
      canAttack: !isSilenced && cdLeft <= 0 && hasEnoughAp && hasEnoughFat && inRange,
      hitChance: hitChance,
      minDmg: minDmg,
      maxDmg: maxDmg,
      effectLabel: effectLabel,
      dist: dist,
      reason: reason,
      weapon: wp
    };
  }

  function getAttackPreview(battle, attacker, target, explicitSkillKey) {
    if (!battle || !attacker || !target) return null;
    var sk = explicitSkillKey || (attacker.isPlayerSide ? battle.selectedSkillKey : null) || 'attack';
    if (isSpecialSkill(sk) || sk.indexOf('consumable:') === 0 || sk === 'release_companion' || sk.indexOf('release_companion:') === 0) {
      return getSpecialSkillPreview(battle, attacker, target, sk);
    }
    var weapon = getUnitWeapon(attacker);
    if (sk === 'shield_bash') return getMeleePreview(battle, attacker, target, 'shield_bash');
    if (weapon.isRanged) return getRangedPreview(battle, attacker, target, sk);
    return getMeleePreview(battle, attacker, target, sk);
  }

  function attackSiegeGate(state, battle, attacker) {
    if (!battle || !battle.siegeGate || battle.siegeGate.breached) return false;
    if (!attacker || !attacker.alive || attacker.fled) return false;
    var gate = battle.siegeGate;
    var dist = hexDistance(attacker.col, attacker.row, gate.col, gate.row);
    if (dist !== 1) return false;

    var wp = getUnitWeapon(attacker);
    if (wp.isRanged && !attacker.isBatteringRam) return false;
    var apCost = wp.apCost || 4;
    var fatCost = Math.round((wp.fatCost || 10) * ((battle.season && battle.season.fatigueMult) || 1));
    if (attacker.ap < apCost || attacker.fatigue + fatCost > attacker.maxFatigue) return false;

    var minD = 8;
    var maxD = 14;
    if (attacker.isBatteringRam) {
      minD = 48;
      maxD = 66;
    } else if (wp.weaponClass === 'axe' || wp.weaponClass === 'greataxe' || wp.weaponClass === 'hammer') {
      minD = 18;
      maxD = 28;
    }
    var dmg = DG.Utils.randInt(minD, maxD);
    attacker.ap -= apCost;
    attacker.fatigue = Math.min(attacker.maxFatigue, (attacker.fatigue || 0) + fatCost);

    var aPx = hexToPixel(attacker.col, attacker.row);
    var gPx = hexToPixel(gate.col, gate.row);
    var dx = gPx.x - aPx.x;
    var dy = gPx.y - aPx.y;
    var len = Math.max(1, Math.hypot(dx, dy));
    attacker.lungeX = (dx / len) * 16;
    attacker.lungeY = (dy / len) * 16;

    gate.hp = Math.max(0, gate.hp - dmg);
    if (DG.Audio) DG.Audio.playSfx(attacker.isBatteringRam || wp.weaponClass === 'hammer' ? 'shield' : 'sword');
    addFloatText(gate.col, gate.row, '-' + dmg + ' Брама', '#ffb648');
    pushBattleLog(battle, attacker.name + ' завдав удару по брамі (-' + dmg + ' міцності, лишилось ' + gate.hp + '/' + gate.maxHp + ').');

    if (gate.hp <= 0) {
      gate.breached = true;
      battle._terrainCanvas = null;
      spawnSmokeBlast(gate.col, gate.row, 12, 'rgba(196, 152, 86, 0.78)');
      addFloatText(gate.col, gate.row, 'БРАМУ ПРОЛАМАНО!', '#ffe484');
      pushBattleLog(battle, '✦ БРАМУ ЗАМКУ ПРОЛАМАНО! Штурмові загони можуть зайти у двір фортеці!');
    }
    return true;
  }

  function getSkillRangeHexes(battle, unit, skillKey) {
    var out = {};
    if (!battle || !unit || !unit.alive) return out;
    var sk = skillKey || 'attack';
    if (sk === 'release_companion' || sk.indexOf('release_companion:') === 0) {
      hexNeighbors(unit.col, unit.row).forEach(function (nb) {
        if (isPassableHex(battle, nb.col, nb.row) && !getUnitAt(battle, nb.col, nb.row) && !crossesClosedSiegeWall(battle, unit.col, nb.col)) {
          out[nb.col + ',' + nb.row] = { col: nb.col, row: nb.row, dist: 1, blocked: false };
        }
      });
      return out;
    }
    if (sk === 'footwork_step') {
      hexNeighbors(unit.col, unit.row).forEach(function (nb) {
        if (isPassableHex(battle, nb.col, nb.row) && !getUnitAt(battle, nb.col, nb.row)) {
          out[nb.col + ',' + nb.row] = { col: nb.col, row: nb.row, dist: 1, blocked: false };
        }
      });
      return out;
    }
    if (sk === 'rotation_swap') {
      if ((unit.nettedTurns || 0) > 0) return out;
      hexNeighbors(unit.col, unit.row).forEach(function (nb) {
        var ally = getUnitAt(battle, nb.col, nb.row);
        if (ally && ally.alive && !ally.fled && ally.isPlayerSide === unit.isPlayerSide && (ally.nettedTurns || 0) <= 0) {
          out[nb.col + ',' + nb.row] = { col: nb.col, row: nb.row, dist: 1, blocked: false };
        }
      });
      return out;
    }
    if (sk === 'raise_corpse') {
      (battle.decals || []).forEach(function (dc) {
        if (dc.kind === 'corpse' && (!dc.corpseData || !dc.corpseData.raised) && isPassableHex(battle, dc.col, dc.row) && !getUnitAt(battle, dc.col, dc.row)) {
          var dRc = hexDistance(unit.col, unit.row, dc.col, dc.row);
          if (dRc >= 1 && dRc <= 4) out[dc.col + ',' + dc.row] = { col: dc.col, row: dc.row, dist: dRc, blocked: false };
        }
      });
      return out;
    }
    if (sk === 'bat_swarm') {
      for (var br = 0; br < ROWS; br++) {
        for (var bc = 0; bc < COLS; bc++) {
          var bd = hexDistance(unit.col, unit.row, bc, br);
          if (bd >= 1 && bd <= 5 && canTeleportOrLeapTo(battle, unit, bc, br)) {
            out[bc + ',' + br] = { col: bc, row: br, dist: bd, blocked: false };
          }
        }
      }
      return out;
    }
    if (sk === 'dark_transfusion' || sk === 'soul_drain' || sk === 'vampire_bite' || sk === 'hypnotic_gaze' ||
        sk === 'claw_swipe' || sk === 'throat_bite' || sk === 'predator_leap' || sk === 'witch_charm' ||
        sk === 'curse_fragility' || sk === 'create_mire' || sk === 'consecrated_strike' || sk === 'iron_chain' ||
        sk === 'silver_bolt_snap' || sk === 'hellfire_cleave' || sk === 'thorn_volley' ||
        sk === 'root_snare' || sk === 'rage_injection' || sk === 'plague_bomb' || sk === 'field_surgery' ||
        sk === 'wolf_frenzy_charge') {
      var spRange = 1;
      if (sk === 'hypnotic_gaze') spRange = hasUnitPerk(unit, 'vamp_mesmerize') ? 3 : 2;
      else if (sk === 'dark_transfusion' || sk === 'soul_drain' || sk === 'predator_leap' || sk === 'wolf_frenzy_charge') spRange = 3;
      else if (sk === 'iron_chain') spRange = hasUnitPerk(unit, 'dhampir_iron_grip') ? 4 : 3;
      else if (sk === 'rage_injection') spRange = 2;
      else if (sk === 'witch_charm' || sk === 'curse_fragility' || sk === 'create_mire' || sk === 'root_snare' || sk === 'plague_bomb' || sk === 'silver_bolt_snap' || sk === 'thorn_volley') spRange = 4;
      else if (sk === 'consecrated_strike') spRange = Math.max(1, getUnitWeapon(unit).range || 1);

      var isMeleeSp = (sk === 'vampire_bite' || sk === 'claw_swipe' || sk === 'throat_bite' || sk === 'hellfire_cleave' || (sk === 'consecrated_strike' && !getUnitWeapon(unit).isRanged));
      for (var sr = 0; sr < ROWS; sr++) {
        for (var sc = 0; sc < COLS; sc++) {
          var sd = hexDistance(unit.col, unit.row, sc, sr);
          var minD = (sk === 'field_surgery' || sk === 'rage_injection' || sk === 'dark_transfusion') ? 0 : (sk === 'wolf_frenzy_charge' ? 2 : 1);
          if (sd < minD || sd > spRange) continue;
          if (!isMeleeSp && sd > 1 && !hasLineOfSight(battle, unit.col, unit.row, sc, sr, true)) continue;
          var tgtAt = getUnitAt(battle, sc, sr);
          if (sk === 'create_mire' || sk === 'plague_bomb') {
            if (isPassableHex(battle, sc, sr) && !crossesClosedSiegeWall(battle, unit.col, sc)) out[sc + ',' + sr] = { col: sc, row: sr, dist: sd, blocked: false };
          } else if (sk === 'dark_transfusion' || sk === 'rage_injection' || sk === 'field_surgery') {
            if (tgtAt && tgtAt.alive && tgtAt.isPlayerSide === unit.isPlayerSide) {
              out[sc + ',' + sr] = { col: sc, row: sr, dist: sd, blocked: false };
            }
          } else if (tgtAt && tgtAt.alive && tgtAt.isPlayerSide !== unit.isPlayerSide) {
            if (isMeleeSp && !canMeleeReach(battle, unit, tgtAt, spRange)) continue;
            if (sk === 'predator_leap' && crossesClosedSiegeWall(battle, unit.col, sc)) continue;
            if (sk === 'wolf_frenzy_charge') {
              var hasChargeHex = hexNeighbors(sc, sr).some(function (nb) {
                return canTeleportOrLeapTo(battle, unit, nb.col, nb.row) && canMeleeReach(battle, { col: nb.col, row: nb.row }, tgtAt, 1);
              });
              if (!hasChargeHex) continue;
            }
            out[sc + ',' + sr] = { col: sc, row: sr, dist: sd, blocked: false };
          }
        }
      }
      return out;
    }
    if (sk.indexOf('consumable:') === 0) {
      var bSlot = sk.split(':')[1];
      var bId = unit.equipment && unit.equipment[bSlot];
      var bItem = bId && DG.Data.ITEMS ? DG.Data.ITEMS[bId] : null;
      if (!bItem || !bItem.isConsumable) return out;
      var cRange = bItem.range || 1;
      for (var cr = 0; cr < ROWS; cr++) {
        for (var cc = 0; cc < COLS; cc++) {
          var cd = hexDistance(unit.col, unit.row, cc, cr);
          if (bItem.consumableKind === 'bandage' || bItem.consumableKind === 'witch_elixir' || bItem.consumableKind === 'alchemical_stim') {
            var allyOnHex = getUnitAt(battle, cc, cr);
            if (cd <= cRange && allyOnHex && allyOnHex.alive && allyOnHex.isPlayerSide === unit.isPlayerSide) {
              out[cc + ',' + cr] = { col: cc, row: cr, dist: cd, blocked: false };
            }
          } else if (bItem.consumableKind === 'net' || bItem.consumableKind === 'cursed_poison_vial' || bItem.consumableKind === 'plague_vial') {
            var foeOnHex = getUnitAt(battle, cc, cr);
            if (cd >= 1 && cd <= cRange && foeOnHex && foeOnHex.alive && foeOnHex.isPlayerSide !== unit.isPlayerSide && hasLineOfSight(battle, unit.col, unit.row, cc, cr, true)) {
              out[cc + ',' + cr] = { col: cc, row: cr, dist: cd, blocked: false };
            }
          } else {
            if (cd >= 1 && cd <= cRange && isPassableHex(battle, cc, cr) && hasLineOfSight(battle, unit.col, unit.row, cc, cr, true)) {
              out[cc + ',' + cr] = { col: cc, row: cr, dist: cd, blocked: false };
            }
          }
        }
      }
      return out;
    }
    var weapon = getUnitWeapon(unit);
    var isBash = sk === 'shield_bash';
    var wMod = battle.weather || WEATHERS.clear_day;
    var uTer = getHexTerrain(battle, unit.col, unit.row);
    var fortR = (weapon.isRanged && uTer.isFortification) ? Math.max(1, Math.round((weapon.range || 5) * 0.2)) : 0;
    var maxRange = isBash ? 1 : (weapon.isRanged ? Math.max(2, (weapon.range || 5) + fortR + (wMod.rangeDelta || 0)) : (weapon.range || 1));

    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var d = hexDistance(unit.col, unit.row, c, r);
        if (d < 1 || d > maxRange) continue;
        var blocked = false;
        if ((weapon.isRanged || (weapon.range || 1) > 1) && !isBash && d > 1) {
          var line = hexLine(unit.col, unit.row, c, r);
          var dstTer = getHexTerrain(battle, c, r);
          for (var i = 1; i < line.length - 1; i++) {
            var midTh = getHexTerrain(battle, line[i].col, line[i].row);
            var gateOpenLos = Boolean(midTh.isGate && battle.siegeGate && (battle.siegeGate.breached || (uTer.elevation || 0) >= 2 || (dstTer.elevation || 0) >= 2));
            if ((midTh.blocksLos && !gateOpenLos) || (!weapon.isRanged && (midTh.isFortification || (midTh.isGate && battle.siegeGate && !battle.siegeGate.breached)))) {
              blocked = true;
              break;
            }
          }
        }
        out[c + ',' + r] = { col: c, row: r, dist: d, blocked: blocked };
      }
    }
    return out;
  }

  function getAllAttackPreviewsForTarget(battle, attacker, target) {
    if (!battle || !attacker || !target) return [];
    var weapon = getUnitWeapon(attacker);
    var offensiveConsumables = { net: true, fire_pot: true, smoke_bomb: true, plague_vial: true };
    var skills = getUnitSkills(battle, attacker).filter(function (s) {
      if (s.key.indexOf('consumable:') === 0) {
        return Boolean(offensiveConsumables[s.consumableKind]);
      }
      return s.mode === 'targeted' && s.key !== 'rotation_swap' && s.key !== 'footwork_step';
    });
    var dist = hexDistance(attacker.col, attacker.row, target.col, target.row);

    return skills.map(function (sk) {
      var pv = getAttackPreview(battle, attacker, target, sk.key);
      var maxRange = sk.key === 'shield_bash' ? 1 : (sk.key.indexOf('consumable:') === 0 ? (sk.consumableKind === 'net' ? 2 : 3) : (weapon.range || 1));
      var reason = null;
      if (!pv) {
        reason = dist > maxRange ? ('Поза дистанцією (' + dist + '/' + maxRange + ')') : 'Неможливо';
      } else if (!pv.canAttack) {
        if (pv.reason) reason = pv.reason;
        else if (attacker.ap < pv.apCost) reason = 'Мало AP (' + attacker.ap + '/' + pv.apCost + ')';
        else reason = 'Висока втома';
      }
      var isNonWeapon = sk.key.indexOf('consumable:') === 0 || isSpecialSkill(sk.key);
      var fallbackMin = isNonWeapon ? 0 : (sk.key === 'shield_bash' ? 8 : Math.round((weapon.minDmg || 10) * (sk.key === 'heavy_strike' ? 1.35 : (sk.key === 'aimed_shot' ? 1.12 : 1.0))));
      var fallbackMax = isNonWeapon ? 0 : (sk.key === 'shield_bash' ? 16 : Math.round((weapon.maxDmg || 16) * (sk.key === 'heavy_strike' ? 1.35 : (sk.key === 'aimed_shot' ? 1.12 : 1.0))));
      return {
        hotkey: sk.hotkey,
        key: sk.key,
        name: sk.name,
        apCost: pv && pv.apCost ? pv.apCost : sk.apCost,
        fatCost: pv && pv.fatCost != null ? pv.fatCost : sk.fatCost,
        canAttack: Boolean(pv && pv.canAttack),
        hitChance: pv && pv.hitChance != null ? pv.hitChance : null,
        minDmg: pv && pv.minDmg != null ? pv.minDmg : fallbackMin,
        maxDmg: pv && pv.maxDmg != null ? pv.maxDmg : fallbackMax,
        effectLabel: pv && pv.effectLabel ? pv.effectLabel : (isNonWeapon ? (sk.desc || sk.name) : null),
        surroundBonus: pv && pv.surroundBonus ? pv.surroundBonus : 0,
        coverPenalty: pv && pv.coverPenalty ? pv.coverPenalty : 0,
        isConeAoe: Boolean(weapon.isConeAoe && sk.key !== 'shield_bash' && !isSpecialSkill(sk.key) && sk.key.indexOf('consumable:') !== 0),
        isPush: sk.key === 'shield_bash',
        affinityBonus: Boolean(pv && pv.affinityBonus),
        isThroughAllies: Boolean(pv && pv.isThroughAllies),
        reason: reason
      };
    });
  }

  function addFloatText(col, row, text, color) {
    var pt = hexToPixel(col, row);
    floatTexts.push({
      x: pt.x,
      y: pt.y - 26,
      text: text,
      color: color || '#ffffff',
      life: 1.15
    });
  }

  function spawnProjectile(fromUnit, toCol, toRow, kind) {
    var a = hexToPixel(fromUnit.col, fromUnit.row);
    var b = hexToPixel(toCol, toRow);
    projectiles.push({
      x0: a.x,
      y0: a.y - 8,
      x1: b.x,
      y1: b.y - 8,
      kind: kind || 'arrow',
      life: kind === 'firearm' ? 0.34 : 0.25,
      maxLife: kind === 'firearm' ? 0.34 : 0.25
    });
  }

  function spawnSmokeBlast(col, row, count, color) {
    var pt = hexToPixel(col, row);
    for (var i = 0; i < (count || 8); i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 18 + Math.random() * 44;
      particles.push({
        x: pt.x + (Math.random() - 0.5) * 10,
        y: pt.y - 6 + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 12,
        r: 4 + Math.random() * 6,
        color: color || 'rgba(210, 204, 194, 0.72)',
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9
      });
    }
  }

  function pushBattleLog(battle, msg) {
    battle.log.unshift(msg);
    if (battle.log.length > 35) battle.log.length = 35;
  }

  function shiftMorale(battle, unit, delta, reason) {
    if (!unit || !unit.alive || unit.fled || unit.isZombie || (unit.isUndead && unit.isCompanion)) return;
    if (battle && battle.originId === 'ulfhednar' && unit.isPlayerSide && delta < 0 && reason === 'оточення') {
      return;
    }
    if (unit.isThrall && delta < 0) {
      var hasLivingVampire = battle && Array.isArray(battle.units) && battle.units.some(function (u) {
        return u.alive && !u.fled && u.isPlayerSide === unit.isPlayerSide && (u.isVampire || u.curse === 'vampire');
      });
      if (hasLivingVampire && (unit.moraleLevel + delta) <= 0) {
        unit.moraleLevel = Math.max(1, unit.moraleLevel);
        return;
      }
    }
    if (delta < 0 && (unit.specialClass === 'dhampir' || (unit.specialClass === 'ulfhednar' && hasUnitPerk(unit, 'ulf_unbreakable') && unit.hp < unit.maxHp * 0.6))) {
      return;
    }
    var aura = getLeaderAuraBonus(battle, unit);
    var bondRes = hasAdjacentShieldbrother(battle, unit) ? Math.round(10 * ((battle && battle.bondBonusMult) || 1.0)) : 0;
    if (delta < 0) {
      var effRes = (unit.resolve || 40) + aura.resolve + bondRes;
      var resist = DG.Utils.clamp(effRes / 115, 0.1, 0.85);
      if (Math.random() < resist * 0.45 && delta === -1) return;
    }
    var before = unit.moraleLevel;
    var nextMorale = DG.Utils.clamp(unit.moraleLevel + delta, 0, 4);
    if (delta < 0 && unit.race === 'dwarf' && nextMorale === 0) {
      nextMorale = 1;
    }
    unit.moraleLevel = nextMorale;
    if (unit.moraleLevel !== before) {
      var lbl = MORALE_LABELS[unit.moraleLevel];
      addFloatText(unit.col, unit.row, lbl + '!', MORALE_COLORS[unit.moraleLevel]);
      if (unit.moraleLevel === 0) {
        pushBattleLog(battle, unit.name + ' охоплений панікою (' + reason + ')!');
      }
    }
  }

  function triggerMoraleShockAround(battle, fallenUnit) {
    battle.units.forEach(function (u) {
      if (!u.alive || u.fled || u.isPlayerSide !== fallenUnit.isPlayerSide) return;
      var d = hexDistance(u.col, u.row, fallenUnit.col, fallenUnit.row);
      if (fallenUnit.isLord) {
        shiftMorale(battle, u, -2, 'Загибель Голови Дому!');
      } else if (d <= 4) {
        shiftMorale(battle, u, -1, 'загинув союзник');
      }
    });
  }

  function inflictRandomInjury(state, battle, unit) {
    var keys = Object.keys(DG.Data.PERMANENT_INJURIES);
    var avail = keys.filter(function (k) { return (unit.injuries || []).indexOf(k) === -1; });
    if (avail.length === 0) return null;
    var injId = DG.Utils.pick(avail);
    var inj = DG.Data.PERMANENT_INJURIES[injId];

    if (!unit.injuries) unit.injuries = [];
    unit.injuries.push(injId);

    var rf = state.roster.find(function (f) { return f.id === unit.sourceId; });
    if (rf) DG.Roster.applyPermanentInjury(state, rf, injId);
    battle.newInjuries.push({ name: unit.name, injury: inj.name });
    pushBattleLog(battle, unit.name + ' зазнав постійної травми: «' + inj.name + '»!');
    return inj;
  }

  function handleUnitDeath(state, battle, attacker, target) {
    if (!target || target._deathProcessed) return;
    target._deathProcessed = true;
    target.alive = false;
    target.hp = 0;
    if (target.isCompanion) {
      if (Array.isArray(battle.releasedCompanions)) {
        battle.releasedCompanions.forEach(function (rc) {
          if (rc.compUid === target.uid) rc.survived = false;
        });
      }
      battle.fallenCompanions = battle.fallenCompanions || [];
      battle.fallenCompanions.push({ name: target.name, itemId: target.companionItemId || target.companionType, ownerName: target.ownerName || '' });
      addFloatText(target.col, target.row, 'ЗВІР ПОЛІГ!', '#e83838');
      pushBattleLog(battle, '◆ Супутник «' + target.name + '» загинув у бою!');
      triggerMoraleShockAround(battle, target);
      return;
    }
    if (battle.decals && battle.decals.length < 75) {
      battle.decals.push({
        col: target.col,
        row: target.row,
        kind: 'corpse',
        seed: Math.random(),
        hasShield: Boolean(target.shieldId),
        color: target.heraldryColor,
        corpseData: {
          originalId: target.sourceId || target.id || target.uid || null,
          name: target.name,
          role: target.role || 'Воїн',
          gender: target.gender || 'male',
          race: target.race || 'human',
          archetypeKey: target.archetypeKey || null,
          portraitKey: target.portraitKey || null,
          adultPortraitKey: target.adultPortraitKey || null,
          variantIndex: target.variantIndex != null ? target.variantIndex : null,
          heraldryColor: target.heraldryColor || null,
          weaponId: target.weaponId,
          shieldId: target.shieldId || null,
          armorId: (target.equipment && target.equipment.armor) || null,
          helmetId: (target.equipment && target.equipment.helmet) || null,
          armorVisual: target.armorVisual || null,
          helmVisual: target.helmVisual || null,
          appearance: target.appearance ? Object.assign({}, target.appearance) : null,
          dna: target.dna ? Object.assign({}, target.dna) : null,
          maxHp: target.maxHp,
          maxHeadArmor: target.maxHeadArmor,
          maxBodyArmor: target.maxBodyArmor,
          melee: target.meleeSkill,
          ranged: target.rangedSkill || 20,
          def: target.meleeDef,
          rdef: target.rangedDef || target.meleeDef || 5,
          isOrc: Boolean(target.isOrc),
          isOrcTitan: Boolean(target.isOrcTitan),
          isBeast: Boolean(target.isBeast),
          isWerewolf: Boolean(target.isWerewolf),
          isVampire: Boolean(target.isVampire || target.isBloodPatriarch),
          isWitch: Boolean(target.isWitch),
          isNecromancer: Boolean(target.isNecromancer || target.isArchlich),
          isInquisitor: Boolean(target.isInquisitor),
          specialClass: target.specialClass || null,
          originalEnemySlot: (DG.Assets && DG.Assets.getEnemyArtSlotKey) ? DG.Assets.getEnemyArtSlotKey(target) : null,
          originalVariantKey: (DG.Assets && DG.Assets.getUnitVariantKey) ? DG.Assets.getUnitVariantKey(target) : null,
          originalSpriteKey: (DG.Assets && DG.Assets.getUnitSpriteKey) ? DG.Assets.getUnitSpriteKey(target) : null,
          raised: false
        }
      });
    }
    addFloatText(target.col, target.row, 'УБИТО!', '#e83838');
    pushBattleLog(battle, target.name + ' упав у бою!');

    if (attacker && attacker.specialClass === 'cursed_knight' && attacker.alive) {
      var rep = hasUnitPerk(attacker, 'ck_living_plate') ? 35 : 20;
      attacker.bodyArmor = Math.min(attacker.maxBodyArmor || 200, (attacker.bodyArmor || 0) + rep);
      attacker.headArmor = Math.min(attacker.maxHeadArmor || 140, (attacker.headArmor || 0) + Math.round(rep * 0.5));
      if (hasUnitPerk(attacker, 'ck_living_plate')) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + 8);
      }
      if (attacker.dyingFuryActive && hasUnitPerk(attacker, 'ck_undying_wrath')) {
        attacker.dyingFuryActive = false;
        attacker.hp = Math.min(attacker.maxHp, 15);
        addFloatText(attacker.col, attacker.row, 'ВОСКРЕС! +15 HP', '#ff6448');
      } else {
        addFloatText(attacker.col, attacker.row, '+' + rep + ' Лати', '#d9534f');
      }
    }

    if (attacker && attacker.werewolfBeastMode && hasUnitPerk(attacker, 'wolf_blood_frenzy')) {
      var wh = Math.round(attacker.maxHp * 0.15);
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + wh);
      attacker.ap = Math.min(attacker.apMax + 3, attacker.ap + 3);
      addFloatText(attacker.col, attacker.row, 'Шал +' + wh + ' HP', '#e07b38');
    }

    if (!target.isPlayerSide) {
      if (attacker && attacker.isPlayerSide) {
        attacker._killsThisBattle = (attacker._killsThisBattle || 0) + 1;
        var encKind = battle && battle.encounter ? battle.encounter.kind : null;
        var isImportantTarget = Boolean(
          target.isBoss || target.isCommander || target.isLord || target.isOrcTitan ||
          target.isBloodPatriarch || target.isArchlich ||
          (battle && battle.encounter && (battle.encounter.isBoss || encKind === 'castle_siege' || encKind === 'house_war_army'))
        );
        if (isImportantTarget) {
          attacker._lordOrBossKillsThisBattle = (attacker._lordOrBossKillsThisBattle || 0) + 1;
        }
      }
      battle.units.forEach(function (nc) {
        if (nc.alive && nc.isPlayerSide && nc.specialClass === 'necromancer' && hasUnitPerk(nc, 'necro_soul_harvest')) {
          nc.hp = Math.min(nc.maxHp, nc.hp + 6);
          nc.fatigue = Math.max(0, (nc.fatigue || 0) - 8);
        }
      });
      battle.xpEarned += target.xpValue || 35;
      if (state && state.dynasty) {
        state.dynasty.totalKills = (state.dynasty.totalKills || 0) + 1;
        if (DG.Stronghold && DG.Stronghold.getRelicMultiplier) {
          battle.relicMult = DG.Stronghold.getRelicMultiplier(state);
        }
      }
      if (target.isCommander && battle.encounter && battle.encounter.enemyHouseId && Math.random() < 0.70) {
        target.surrendered = true;
        addFloatText(target.col, target.row, 'Здався в полон!', '#f0cf70');
        pushBattleLog(battle, target.name + ' кинув зброю та здався в полон!');
      }
    } else if (target.isLord) {
      battle.lordDiedInBattle = true;
      pushBattleLog(battle, 'ЖАХЛИВА ВТРАТА: Голова Дому ' + target.name + ' загинув на полі бою!');
    }

    if (attacker && attacker.alive) {
      if (hasUnitPerk(attacker, 'berserk') && !attacker.berserkUsedThisTurn) {
        attacker.berserkUsedThisTurn = true;
        attacker.ap = Math.min(attacker.apMax + 4, attacker.ap + 4);
        addFloatText(attacker.col, attacker.row, 'Берсерк +4 AP!', '#f0c850');
        pushBattleLog(battle, attacker.name + ' у шалі Берсерка відновлює +4 AP!');
      }
      if (hasUnitPerk(attacker, 'killing_frenzy')) {
        attacker.frenzyTurns = 2;
      }
    }
    if (target.isPlayerSide && target.sourceId) {
      battle.units.forEach(function (ally) {
        if (!ally.alive || ally.fled || !ally.isPlayerSide) return;
        if (Array.isArray(ally.bondIds) && ally.bondIds.indexOf(target.sourceId) !== -1) {
          ally.frenzyTurns = Math.max(ally.frenzyTurns || 0, 3);
          addFloatText(ally.col, ally.row, 'ЛЮТЬ ЗА ПОБРАТИМА!', '#ff9b42');
          pushBattleLog(battle, '◈ ' + ally.name + ' впав у праведну лють через смерть побратима ' + target.name + ' (+25% урону)!');
        }
      });
    }
    triggerMoraleShockAround(battle, target);
  }

  function applyDamageToTarget(state, battle, attacker, target, preview, isFirearmBlast) {
    var rawDmg = DG.Utils.randInt(preview.minDmg, preview.maxDmg);
    if (attacker && attacker.isBatteringRam && !target.isGate) rawDmg = Math.max(4, Math.round(rawDmg * 0.35));
    if (attacker && attacker.dyingFuryActive) rawDmg = Math.round(rawDmg * 2.0);
    // Ульфхеднар: чим нижче HP, тим вищий шанс криту (1.5x шкоди); якщо вдягнуті важкі лати — бонус блокується
    if (attacker && attacker.specialClass === 'ulfhednar' && !attacker.ulfHeavyPenalized) {
      var missingRatio = Math.max(0, 1 - (attacker.hp / Math.max(1, attacker.maxHp)));
      var outCrit = 0;
      if (battle && battle.originId === 'ulfhednar' && attacker.isPlayerSide) {
        var pAliveC = battle.units.filter(function (u) { return u.isPlayerSide && u.alive && !u.fled; }).length;
        var eAliveC = battle.units.filter(function (u) { return !u.isPlayerSide && u.alive && !u.fled; }).length;
        if (eAliveC > pAliveC) outCrit = Math.min(0.25, (eAliveC - pAliveC) * 0.05);
      }
      var critCh = Math.min(0.75, missingRatio * (hasUnitPerk(attacker, 'ulf_blood_rage') ? 0.90 : 0.45) + 0.10 + outCrit);
      if (Math.random() < critCh) {
        rawDmg = Math.round(rawDmg * 1.5);
        addFloatText(target.col, target.row, 'ЛЮТИЙ КРИТ!', '#ff8438');
      }
    }
    var wpPreviewObj = preview.weapon || {};
    if (wpPreviewObj.critBonus > 0 && Math.random() < wpPreviewObj.critBonus) {
      rawDmg = Math.round(rawDmg * 1.5);
      addFloatText(target.col, target.row, 'ІМЕННИЙ КРИТ!', '#ffcf48');
    }
    if (attacker && attacker.isPlayerSide && state && DG.Stronghold && DG.Stronghold.getReliquaryUndeadBonus &&
      (target.isUndead || target.isVampire || target.isWerewolf || target.curse === 'vampire' || target.curse === 'werewolf')) {
      var relBon = DG.Stronghold.getReliquaryUndeadBonus(state);
      if (relBon > 0) rawDmg = Math.round(rawDmg * (1 + relBon));
    }
    if (attacker && attacker.specialClass === 'leshy' && hasUnitPerk(attacker, 'leshy_forest_ghost') && getHexTerrain(battle, attacker.col, attacker.row).id === 'forest' && Math.random() < 0.15) {
      rawDmg = Math.round(rawDmg * 1.4);
      addFloatText(target.col, target.row, 'ЗАСІДКА!', '#68f278');
    }
    if (target.shieldwall) rawDmg = Math.round(rawDmg * 0.78);
    if (hasUnitPerk(target, 'indomitable')) rawDmg = Math.round(rawDmg * 0.85);

    var hitHead = Math.random() < 0.25;
    if (hitHead && hasUnitPerk(target, 'steel_brow')) {
      rawDmg = Math.round(rawDmg * 0.65);
    }

    var wpObj = preview.weapon || {};
    var wpCls = wpObj.weaponClass;
    var armorPool = hitHead ? target.headArmor : target.bodyArmor;
    if ((target.fragilityTurns || 0) > 0) armorPool = Math.round(armorPool * 0.5);
    var armorDmg = Math.round(rawDmg * (wpObj.armorMult || 1.0));
    if (attacker && attacker.specialClass === 'cursed_knight' && hasUnitPerk(attacker, 'ck_hellfire_blade')) {
      armorDmg = Math.round(armorDmg * 1.15);
      target.fireBlockedRegenTurns = Math.max(target.fireBlockedRegenTurns || 0, 2);
    }
    if (wpCls === 'hammer' && armorPool >= 60) {
      armorDmg = Math.round(armorDmg * (preview.skillKey === 'crush_stun' ? 1.6 : 1.35));
    }
    if (hasUnitPerk(target, 'battle_forged') && (target.maxHeadArmor + target.maxBodyArmor) >= 120) {
      armorDmg = Math.max(1, Math.round(armorDmg * 0.75));
    }
    var hpDmg = 0;

    if (preview.skillKey === 'puncture_stab' || preview.ignoreArmorPct) {
      // Прокол або ігнорування броні навичкою (Кістяний спис / Рвучкі пазури / Укус вампіра)
      var ign = preview.ignoreArmorPct || 0.60;
      var pAbsorbed = armorPool > 0 ? Math.min(Math.round(armorPool * (1 - ign)), Math.max(1, Math.round(armorDmg * (1 - ign)))) : 0;
      if (pAbsorbed > 0) {
        if (hitHead) target.headArmor = Math.max(0, target.headArmor - pAbsorbed);
        else target.bodyArmor = Math.max(0, target.bodyArmor - pAbsorbed);
      }
      hpDmg = Math.max(3, Math.round(rawDmg * (preview.skillKey === 'puncture_stab' ? 0.85 : 1.0) - pAbsorbed * 0.25));
      if (preview.skillKey === 'puncture_stab') addFloatText(target.col, target.row, 'Прокол!', '#ffe280');
    } else if (armorPool > 0) {
      var absorbed = Math.min(armorPool, armorDmg);
      if (hitHead) target.headArmor = Math.max(0, target.headArmor - absorbed);
      else target.bodyArmor = Math.max(0, target.bodyArmor - absorbed);

      var overflow = armorDmg > armorPool ? Math.round(rawDmg * (1 - armorPool / Math.max(1, armorDmg))) : 0;
      hpDmg = Math.max(2, Math.round(rawDmg * (wpObj.pierce || 0.2) + overflow * 0.7));
      if (wpCls === 'dagger') {
        if (armorPool >= 80) {
          hpDmg = Math.max(1, Math.round(hpDmg * 0.35));
          addFloatText(target.col, target.row, 'Зісковзнув по латах!', '#b0aaa0');
        } else if (armorPool <= 35) {
          hpDmg = Math.round(hpDmg * 1.45);
          addFloatText(target.col, target.row, 'КРИТ!', '#ff8460');
        }
      }
    } else {
      hpDmg = rawDmg;
      if (wpCls === 'dagger') {
        hpDmg = Math.round(rawDmg * 1.45);
        addFloatText(target.col, target.row, 'КРИТ!', '#ff8460');
      }
    }

    if (target.isNimbleActive) {
      hpDmg = Math.max(1, Math.round(hpDmg * 0.70));
    }
    if (target.werewolfBeastMode && hasUnitPerk(target, 'wolf_thick_hide')) {
      hpDmg = Math.max(1, Math.round(hpDmg * 0.80));
    }
    if (preview.isRanged) {
      var hasNecroBoneShield = (target.specialClass === 'necromancer' && hasUnitPerk(target, 'necro_bone_armor')) ||
        ((target.isZombie || target.isUndead) && battle && Array.isArray(battle.units) && battle.units.some(function (nu) {
          return nu.alive && !nu.fled && nu.isPlayerSide === target.isPlayerSide && nu.specialClass === 'necromancer' && hasUnitPerk(nu, 'necro_bone_armor') && hexDistance(nu.col, nu.row, target.col, target.row) <= 1;
        }));
      if (hasNecroBoneShield) hpDmg = Math.max(1, Math.round(hpDmg * 0.85));
    } else if (target.specialClass === 'cursed_knight' && hasUnitPerk(target, 'ck_dark_bastion')) {
      hpDmg = Math.max(1, Math.round(hpDmg * 0.88));
    }
    if (target.specialClass === 'ulfhednar' && hasUnitPerk(target, 'ulf_pain_fuel') && target.hp < target.maxHp * 0.50) {
      hpDmg = Math.max(1, Math.round(hpDmg * 0.88));
    }
    // Лісовик вразливий до сокир та вогню (2x; Залізна Кора знижує сокири до 1.35x)
    if (target.specialClass === 'leshy' && (wpCls === 'axe' || wpCls === 'greataxe')) {
      var axeMult = hasUnitPerk(target, 'leshy_ironbark') ? 1.35 : 2.0;
      hpDmg = Math.round(hpDmg * axeMult);
      addFloatText(target.col, target.row, 'Вразливість (Сокира)!', '#ff944d');
    }

    var isSupernaturalTgt = Boolean(target.isWerewolf || target.isVampire || target.isUndead || target.curse === 'werewolf' || target.curse === 'vampire');
    if (wpObj.isSilver && isSupernaturalTgt) {
      target.fireBlockedRegenTurns = Math.max(target.fireBlockedRegenTurns || 0, 2);
      addFloatText(target.col, target.row, 'Срібло!', '#dce8f5');
    }

    target.hp = Math.max(0, target.hp - hpDmg);
    target.shakeTime = 0.34;
    if (battle) {
      var isBigHit = (hpDmg >= 22 || target.hp === 0);
      battle.camShake = Math.max(battle.camShake || 0, isBigHit ? 0.22 : 0.08);
      if (isBigHit) battle.hitstopTimer = Math.max(battle.hitstopTimer || 0, 0.045);
    }
    var dmgAbsorbed = typeof absorbed === 'number' ? absorbed : 0;
    if (DG.Audio) {
      if (target.shieldwall || dmgAbsorbed >= rawDmg * 0.5) {
        DG.Audio.playSfx('shield');
      }
      if (hpDmg > 0 && (target.hp === 0 || hpDmg >= 6 || dmgAbsorbed < rawDmg * 0.5)) {
        DG.Audio.playSfx('hurt');
      }
    }
    spawnSmokeBlast(target.col, target.row, 5, hpDmg >= 10 ? 'rgba(190, 28, 28, 0.85)' : 'rgba(235, 195, 110, 0.85)');

    if (battle.decals && hpDmg >= 6 && battle.decals.length < 70) {
      battle.decals.push({ col: target.col, row: target.row, kind: 'blood', seed: Math.random() });
    }

    if (target.hp === 0 && target.specialClass === 'cursed_knight' && !target.dyingFuryUsed) {
      target.dyingFuryUsed = true;
      target.dyingFuryActive = true;
      target.hp = 1;
      target.ap = target.apMax;
      addFloatText(target.col, target.row, 'КРОВАВИЙ ВИБУХ! (2x)', '#ff4a2a');
      pushBattleLog(battle, '⚑ ' + target.name + ' спалахнув передсмертним гнівом (1 хід з 2x шкодою перед загибеллю)!');
    }

    if (target.hp === 0 && target.specialClass === 'necromancer' && hasUnitPerk(target, 'necro_phylactery') && !target.phylacteryUsed) {
      target.phylacteryUsed = true;
      target.hp = Math.min(target.maxHp, 15);
      addFloatText(target.col, target.row, 'ФІЛАКТЕРІЯ! 15 HP', '#b584f5');
      pushBattleLog(battle, '◈ Філактерія врятувала ' + target.name + ' від загибелі (+15 HP)!');
    }

    if (target.hp === 0 && hasUnitPerk(target, 'nine_lives') && !target.nineLivesUsed) {
      target.nineLivesUsed = true;
      target.hp = Math.min(target.maxHp, 10);
      addFloatText(target.col, target.row, 'Живучий! 10 HP', '#f0cf70');
      pushBattleLog(battle, target.name + ' дивом вижив на волосині від смерті (10 HP)!');
    }

    var hitLoc = hitHead ? 'у голову' : 'у корпус';
    addFloatText(target.col, target.row, '-' + hpDmg + ' HP', '#ff645c');
    pushBattleLog(battle, attacker.name + ' влучив ' + hitLoc + ' ' + target.name + ' (-' + hpDmg + ' HP).');

    if (!preview.isRanged && (target.barkThornsTurns || 0) > 0 && target.hp > 0 && attacker && attacker.alive) {
      var thornDmg = 8 + Math.floor(Math.random() * 7);
      attacker.hp = Math.max(0, attacker.hp - thornDmg);
      addFloatText(attacker.col, attacker.row, 'Шипи -' + thornDmg, '#75db7e');
      pushBattleLog(battle, '❧ Панцир Кори ' + target.name + ' поранив шипами ' + attacker.name + ' (-' + thornDmg + ' HP)!');
      if (attacker.hp <= 0) {
        handleUnitDeath(state || null, battle, target, attacker);
      }
    }
    if (!preview.isRanged && target.hp > 0 && attacker && attacker.alive && target.specialClass === 'leshy' && hasUnitPerk(target, 'leshy_thorn_bark') && hexDistance(attacker.col, attacker.row, target.col, target.row) <= 1) {
      var barkThornDmg = 4 + Math.floor(Math.random() * 4);
      attacker.hp = Math.max(0, attacker.hp - barkThornDmg);
      addFloatText(attacker.col, attacker.row, 'Терн -' + barkThornDmg, '#5eb868');
      pushBattleLog(battle, '❧ Тернова кора ' + target.name + ' подряпала ' + attacker.name + ' (-' + barkThornDmg + ' HP).');
      if (attacker.hp <= 0) {
        handleUnitDeath(state || null, battle, target, attacker);
        checkBattleEnd(state || null, battle);
      }
    }

    var wpClass = preview.weapon ? preview.weapon.weaponClass : null;
    var bleedImmune = (target.specialClass === 'leshy' && hasUnitPerk(target, 'leshy_moss_skin')) ||
      (target.specialClass === 'dhampir' && hasUnitPerk(target, 'dhampir_cold_blood'));
    var customBleedChance = (wpObj && wpObj.bleedChance) ? wpObj.bleedChance : (wpClass === 'dagger' ? 0.55 : 0.35);
    if (!preview.isRanged && !bleedImmune && hpDmg >= 4 && target.hp > 0 && !target.isUndead && !target.isVampire && target.curse !== 'vampire' && (customBleedChance > 0 && (wpObj && wpObj.bleedChance || wpClass === 'sword' || wpClass === 'axe' || wpClass === 'polearm' || wpClass === 'greatsword' || wpClass === 'greataxe' || wpClass === 'dagger')) && Math.random() < customBleedChance) {
      target.bleedTurns = Math.max(target.bleedTurns || 0, 2);
      addFloatText(target.col, target.row, 'Кровотеча!', '#d93838');
    }
    // Руйнування щита важкими сокирами, алебардами й рунічними молотами
    if (wpObj && wpObj.shieldBreak && target.hp > 0 && target.shieldwall) {
      target.shieldwall = false;
      addFloatText(target.col, target.row, 'Щит розбито!', '#f0a648');
      pushBattleLog(battle, '‡ ' + attacker.name + ' проламав стіну щитів ' + target.name + '!');
    }
    var tgtHelmObj = (target.equipment && target.equipment.helmet && DG.Data && DG.Data.ITEMS) ? DG.Data.ITEMS[target.equipment.helmet] : null;
    var poisonBlocked = target.race === 'leshy' || target.specialClass === 'leshy' || (tgtHelmObj && (tgtHelmObj.poisonResist || 0) >= 0.8);
    var goblinPoison = attacker && attacker.race === 'goblin' && preview.weapon && (preview.weapon.weaponClass === 'dagger' || preview.weapon.weaponClass === 'spear');
    if (!poisonBlocked && (attacker && (attacker.poisonWeaponActive || goblinPoison)) && hpDmg > 0 && target.hp > 0 && !target.isUndead && !target.isZombie) {
      target.poisonTurns = Math.max(target.poisonTurns || 0, 2);
      addFloatText(target.col, target.row, goblinPoison ? 'Отрута гобліна!' : 'Отруєне лезо!', '#58c98f');
    }

    // Вампіризм: лікування від урону живим цілям (раса/клас 20–35%, Іменна зброя «Жага Крові» або Кривавий нетопир)
    var isVampLs = !preview.isRanged && (attacker.isVampire || attacker.curse === 'vampire' || attacker.race === 'vampire') && !target.isUndead;
    var compLsRatio = (attacker && (attacker._companionLifesteal || 0) > 0 && !target.isUndead && !target.isZombie) ? attacker._companionLifesteal : 0;
    var hasNamedLs = wpObj && (wpObj.lifestealBonus || 0) > 0;
    if ((isVampLs || compLsRatio > 0 || hasNamedLs) && hpDmg > 0 && attacker && attacker.alive) {
      var baseVampLs = isVampLs ? ((attacker.lifesteal || 0.25) + (hasUnitPerk(attacker, 'vamp_crimson_thirst') ? 0.10 : 0)) : 0;
      var lsRatio = Math.max(baseVampLs, compLsRatio, wpObj ? (wpObj.lifestealBonus || 0) : 0);
      var lsHeal = Math.max(2, Math.round(hpDmg * lsRatio));
      if (attacker.hp < attacker.maxHp) {
        var actualLs = Math.min(attacker.maxHp - attacker.hp, lsHeal);
        attacker.hp += actualLs;
        if (actualLs > 0) addFloatText(attacker.col, attacker.row, '+' + actualLs + ((isVampLs || compLsRatio > 0) ? ' Кров' : ' Вампіризм'), '#e04860');
      }
    }
    if (attacker && attacker._companionBleed && !bleedImmune && hpDmg > 0 && target.hp > 0 && !target.isUndead && !target.isZombie && !target.isVampire && target.curse !== 'vampire') {
      target.bleedTurns = Math.max(target.bleedTurns || 0, attacker._companionBleed);
      addFloatText(target.col, target.row, 'Кровотеча!', '#d93838');
    }
    if (attacker && attacker._companionPoison && hpDmg > 0 && target.hp > 0 && !target.isUndead && !target.isZombie) {
      target.poisonTurns = Math.max(target.poisonTurns || 0, attacker._companionPoison);
      if (attacker._companionPotentPoison) target._potentPoison = true;
      addFloatText(target.col, target.row, attacker._companionPotentPoison ? 'Кислотна отрута!' : 'Отруйний укус!', '#58c98f');
    }
    if (attacker && attacker._companionHarass && hpDmg > 0 && target.hp > 0) {
      target.harassedTurns = Math.max(target.harassedTurns || 0, attacker._companionHarass);
      addFloatText(target.col, target.row, 'ОСЛІПЛЕНИЙ -25%!', '#f0b848');
      pushBattleLog(battle, '♞ ' + attacker.name + ' дряпає обличчя ' + target.name + ' (-25% влучності на ' + attacker._companionHarass + ' ходи)!');
    }
    if (attacker && attacker._companionKnockback && target.hp > 0 && !target.isBatteringRam && target.race !== 'dwarf') {
      var apB = hexToPixel(attacker.col, attacker.row);
      var tpB = hexToPixel(target.col, target.row);
      var vxB = tpB.x - apB.x;
      var vyB = tpB.y - apB.y;
      var pushBestB = null;
      var bestDotB = -9999;
      hexNeighbors(target.col, target.row).forEach(function (nb) {
        if (!isPassableHex(battle, nb.col, nb.row) || getUnitAt(battle, nb.col, nb.row)) return;
        var nbT = getHexTerrain(battle, nb.col, nb.row);
        if (nbT.isFortification || crossesClosedSiegeWall(battle, target.col, nb.col)) return;
        var np = hexToPixel(nb.col, nb.row);
        var dot = (np.x - tpB.x) * vxB + (np.y - tpB.y) * vyB;
        if (dot > bestDotB) {
          bestDotB = dot;
          pushBestB = nb;
        }
      });
      if (pushBestB && bestDotB > 0) {
        target.col = pushBestB.col;
        target.row = pushBestB.row;
        target.x = pushBestB.col;
        target.y = pushBestB.row;
        var bLen = Math.max(1, Math.hypot(vxB, vyB));
        target.knockbackX = (vxB / bLen) * 18;
        target.knockbackY = (vyB / bLen) * 18;
        addFloatText(target.col, target.row, 'ТАРАН!', '#f0a648');
        pushBattleLog(battle, '♞ ' + attacker.name + ' таранив ' + target.name + ' й відкинув на сусідній гекс!');
        if (getHexEffect(battle, target.col, target.row, 'fire')) {
          applyFireBurnToUnit(state, battle, target, 10);
        }
      }
    }
    if (wpObj && wpObj.fearAura && hpDmg > 0 && target.hp > 0 && !target.isUndead && !target.isZombie) {
      target.dreadAuraTurns = Math.max(target.dreadAuraTurns || 0, 1);
      if (Math.random() < 0.45 && typeof triggerMoraleCheck === 'function') {
        triggerMoraleCheck(battle, target, -12, 'аура жаху зброї');
      }
      addFloatText(target.col, target.row, 'Аура жаху!', '#b983ff');
    }

    // Зараження Багряною Чумою або Лікантропією при пораненні
    if (attacker.infectType && hpDmg >= 4 && target.hp > 0 && target.isPlayerSide && target.sourceId && state && DG.Roster && DG.Roster.infectFighter) {
      if (Math.random() < (attacker.infectChance || 0.25)) {
        var infRes = DG.Roster.infectFighter(state, target.sourceId, attacker.infectType);
        if (infRes && infRes.ok) {
          addFloatText(target.col, target.row, 'ПРОКЛЯТТЯ!', '#d93848');
          pushBattleLog(battle, '◆ ' + target.name + ' підхопив темне зараження від ' + attacker.name + '!');
        }
      }
    }

    if ((preview.skillKey === 'crush_stun' || wpClass === 'hammer' || (wpObj && wpObj.stunChance)) && target.hp > 0) {
      var stunRoll = preview.skillKey === 'crush_stun' ? 0.78 : ((wpObj && wpObj.stunChance) || 0.30);
      var tgtHelmStun = (target.equipment && target.equipment.helmet && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[target.equipment.helmet].stunResist) || 0;
      var tgtArmStun = (target.equipment && target.equipment.armor && DG.Data && DG.Data.ITEMS && DG.Data.ITEMS[target.equipment.armor].stunResist) || 0;
      var dwarfStunRes = target.race === 'dwarf' ? 0.55 : 0;
      var totalStunRes = Math.min(0.85, dwarfStunRes + tgtHelmStun + tgtArmStun);
      var effStunRoll = stunRoll * (1 - totalStunRes);
      if (Math.random() < effStunRoll) {
        target.stunnedTurns = Math.max(target.stunnedTurns || 0, 1);
        addFloatText(target.col, target.row, 'ОГЛУШЕНИЙ!', '#f2d45a');
        pushBattleLog(battle, attacker.name + ' приголомшив ' + target.name + ' важким ударом!');
      } else if (totalStunRes >= 0.4) {
        addFloatText(target.col, target.row, 'Стійкий до оглуш.!', '#c9a65b');
      }
    }

    if ((isFirearmBlast || (hasUnitPerk(attacker, 'fearsome') && hpDmg >= 1)) && target.hp > 0) {
      shiftMorale(battle, target, -1, isFirearmBlast ? 'грім ручниці' : 'жахливий натиск');
    }

    if (hpDmg >= target.maxHp * 0.28 && target.hp > 0) {
      shiftMorale(battle, target, -1, 'важка рана');
      var injChance = hasUnitPerk(target, 'resilient_body') ? 0.22 : 0.45;
      if (state && target.isPlayerSide && Math.random() < injChance) {
        inflictRandomInjury(state, battle, target);
      }
    }
    if (!preview.isRanged && countAdjacentOpponents(battle, target) >= 2 && target.hp > 0 && Math.random() < 0.45) {
      shiftMorale(battle, target, -1, 'оточення');
    }

    // Удар щитом відштовхує ворога на 1 гекс назад (дварфи мають імунітет до відштовхування)
    if (preview.skillKey === 'shield_bash' && target.hp > 0) {
      shiftMorale(battle, target, -1, 'удар щитом');
      target.fatigue = Math.min(target.maxFatigue, (target.fatigue || 0) + 16);
      if (Math.random() < 0.48) {
        target.stunnedTurns = Math.max(target.stunnedTurns || 0, 1);
        addFloatText(target.col, target.row, 'Оглушений!', '#f2d45a');
      }
      if (target.race === 'dwarf') {
        addFloatText(target.col, target.row, 'Непохитний!', '#d99a3c');
      } else {
        var ap = hexToPixel(attacker.col, attacker.row);
        var tp = hexToPixel(target.col, target.row);
        var vx = tp.x - ap.x;
        var vy = tp.y - ap.y;
        var neigh = hexNeighbors(target.col, target.row);
        var pushBest = null;
        var bestDot = -9999;
        neigh.forEach(function (nb) {
          if (!isPassableHex(battle, nb.col, nb.row) || getUnitAt(battle, nb.col, nb.row)) return;
          var nbT = getHexTerrain(battle, nb.col, nb.row);
          if (nbT.isFortification || crossesClosedSiegeWall(battle, target.col, nb.col)) return;
          var np = hexToPixel(nb.col, nb.row);
          var dot = (np.x - tp.x) * vx + (np.y - tp.y) * vy;
          if (dot > bestDot) {
            bestDot = dot;
            pushBest = nb;
          }
        });
        if (pushBest && bestDot > 0) {
          target.col = pushBest.col;
          target.row = pushBest.row;
          target.x = pushBest.col;
          target.y = pushBest.row;
          addFloatText(target.col, target.row, 'Відштовхнуто!', '#7fb4e8');
          if (getHexEffect(battle, target.col, target.row, 'fire')) {
            applyFireBurnToUnit(state, battle, target, 10);
          }
        }
      }
    }

    if (target.hp <= 0) {
      handleUnitDeath(state || null, battle, attacker, target);
    }
  }

  function fireHandgonne(state, battle, attacker, target) {
    var preview = getRangedPreview(battle, attacker, target);
    if (!preview || !preview.canAttack) return false;

    attacker.ap -= preview.apCost;
    attacker.fatigue = Math.min(attacker.maxFatigue, (attacker.fatigue || 0) + preview.fatCost);

    var ap = hexToPixel(attacker.col, attacker.row);
    var tp = hexToPixel(target.col, target.row);
    var dx = tp.x - ap.x;
    var dy = tp.y - ap.y;
    var len = Math.max(1, Math.hypot(dx, dy));
    attacker.lungeX = -(dx / len) * 6;
    attacker.lungeY = -(dy / len) * 6;

    spawnProjectile(attacker, target.col, target.row, 'firearm');
    if (DG.Audio) DG.Audio.playSfx('arrow');
    spawnSmokeBlast(attacker.col, attacker.row, 10, 'rgba(225, 218, 202, 0.78)');
    spawnSmokeBlast(target.col, target.row, 9, 'rgba(255, 168, 72, 0.72)');
    addFloatText(attacker.col, attacker.row, 'ГРІМ РУЧНИЦІ!', '#ffbe55');
    pushBattleLog(battle, attacker.name + ' дав залп із ручниці-пищалі!');

    var coneHexes = getConeHexes(attacker, target);
    var hitAny = false;
    coneHexes.forEach(function (hx) {
      if (!hasLineOfSight(battle, attacker.col, attacker.row, hx.col, hx.row, true)) return;
      var victim = getUnitAt(battle, hx.col, hx.row);
      if (!victim || victim.isPlayerSide === attacker.isPlayerSide) return;
      var vPreview = getRangedPreview(battle, attacker, victim) || preview;
      var chance = vPreview.hitChance || preview.hitChance;
      if (Math.random() * 100 <= chance) {
        hitAny = true;
        applyDamageToTarget(state, battle, attacker, victim, vPreview, true);
      } else {
        addFloatText(victim.col, victim.row, 'Зляканий!', '#d4b46a');
        shiftMorale(battle, victim, -1, 'постріл ручниці');
      }
    });
    attacker.loaded = false;

    if (!hitAny) {
      pushBattleLog(battle, 'Залп ручниці налякав ворогів димом і гуркотом!');
    }

    checkBattleEnd(state, battle);
    return true;
  }

  function performAttack(state, battle, attacker, target, explicitSkillKey) {
    if (!battle || !attacker || !target || !attacker.alive || !target.alive) return false;
    var weapon = getUnitWeapon(attacker);
    var sk = explicitSkillKey || (attacker.isPlayerSide ? battle.selectedSkillKey : null) || 'attack';

    if (weapon.isFirearm && weapon.isConeAoe && sk !== 'shield_bash') {
      var resCone = fireHandgonne(state, battle, attacker, target);
      if (resCone) battle.selectedSkillKey = null;
      return resCone;
    }

    var preview = getAttackPreview(battle, attacker, target, sk);
    if (!preview || !preview.canAttack) return false;

    attacker.ap -= preview.apCost;
    attacker.fatigue = Math.min(attacker.maxFatigue, (attacker.fatigue || 0) + preview.fatCost);
    if (weapon.needsReload && sk !== 'shield_bash') attacker.loaded = false;
    battle.selectedSkillKey = null;

    var ap = hexToPixel(attacker.col, attacker.row);
    var tp = hexToPixel(target.col, target.row);
    var dx = tp.x - ap.x;
    var dy = tp.y - ap.y;
    if (Math.abs(dx) > 1) {
      attacker.facing = dx > 0 ? 1 : -1;
      target.facing = dx > 0 ? -1 : 1;
    }
    var len = Math.max(1, Math.hypot(dx, dy));
    if (weapon.isRanged && sk !== 'shield_bash') {
      spawnProjectile(attacker, target.col, target.row, weapon.projectileKind || weapon.weaponClass);
      if (DG.Audio) DG.Audio.playSfx('arrow');
      attacker.lungeX = -(dx / len) * 4;
      attacker.lungeY = -(dy / len) * 4;
    } else {
      if (DG.Audio) DG.Audio.playSfx(sk === 'shield_bash' ? 'shield' : 'sword');
      attacker.lungeX = (dx / len) * 12;
      attacker.lungeY = (dy / len) * 12;
    }

    var roll = Math.random() * 100;
    if (roll > preview.hitChance) {
      addFloatText(target.col, target.row, 'Промах', '#a8a298');
      pushBattleLog(battle, attacker.name + ' промахнувся по ' + target.name + ' (' + preview.hitChance + '%).');
      return true;
    }

    applyDamageToTarget(state, battle, attacker, target, preview, false);
    checkBattleEnd(state, battle);
    return true;
  }

  var SPECIAL_SKILL_KEYS = [
    'raise_corpse', 'dark_transfusion', 'soul_drain',
    'vampire_bite', 'bat_swarm', 'hypnotic_gaze',
    'beast_fury', 'claw_swipe', 'throat_bite', 'predator_leap',
    'witch_charm', 'curse_fragility', 'create_mire',
    'consecrated_strike', 'iron_chain', 'silver_bolt_snap',
    'hellfire_cleave', 'dread_aura',
    'root_snare', 'bark_shield', 'thorn_volley',
    'rage_injection', 'plague_bomb', 'field_surgery',
    'war_cry', 'wolf_frenzy_charge'
  ];

  var SKILL_FALLBACK_INFO = {
    attack: { name: 'Базова атака', apCost: 4, fatCost: 12, desc: 'Стандартний удар зброєю' },
    heavy_strike: { name: 'Сильний удар', apCost: 5, fatCost: 16, desc: '+35% урону, пробиває броню' },
    aimed_shot: { name: 'Прицільний постріл', apCost: 6, fatCost: 22, desc: '+18% влучності, +12% урону' },
    shieldwall: { name: 'Стіна щитів', apCost: 4, fatCost: 14, desc: '+18/+25 Захисту та -22% урону' },
    shield_bash: { name: 'Удар щитом', apCost: 4, fatCost: 18, desc: 'Відштовхує ворога на 1 гекс' },
    spearwall: { name: 'Стіна списів', apCost: 4, fatCost: 14, desc: 'Зупиняє ворогів при зближенні' },
    round_swing: { name: 'Круговий удар', apCost: 6, fatCost: 24, desc: 'Удар по всіх сусідніх ворогах' },
    footwork_step: { name: 'Легка хода', apCost: 3, fatCost: 12, desc: 'Безпечний відхід без перехоплення' },
    rotation_swap: { name: 'Ротація', apCost: 3, fatCost: 15, desc: 'Обмін місцями із союзником' },
    recover: { name: 'Перепочинок', apCost: 9, fatCost: 0, desc: 'Знімає 50% Втоми' },
    reload: { name: 'Перезарядити', apCost: 4, fatCost: 14, desc: 'Заряджає зброю' },
    rally_banner: { name: 'Підняти прапор', apCost: 5, fatCost: 22, desc: '+1 Мораль союзникам' },
    raise_corpse: { name: 'Підняти труп', apCost: 4, fatCost: 20, desc: 'Воскрешає полеглого бійця як зомбі' },
    dark_transfusion: { name: 'Темне переливання', apCost: 3, fatCost: 10, desc: 'Переносить 15 HP від союзного зомбі' },
    soul_drain: { name: 'Кістяний спис', apCost: 4, fatCost: 16, desc: 'Темна атака (ігнорує 50% броні, лікує 30%)' },
    vampire_bite: { name: 'Укус вампіра', apCost: 3, fatCost: 10, desc: 'Краде HP та -15 Втоми, шанс обернути' },
    bat_swarm: { name: 'Зграя тіней', apCost: 4, fatCost: 25, desc: 'Телепорт на 5 гексів крізь перешкоди' },
    hypnotic_gaze: { name: 'Гіпнотичний погляд', apCost: 4, fatCost: 16, desc: 'Знижує мораль цілі та забирає -3 AP' },
    beast_fury: { name: 'Звірина лють', apCost: 2, fatCost: 12, desc: 'Перетворення у звіра (+AP та пазурі)' },
    claw_swipe: { name: 'Розмах пазурами', apCost: 3, fatCost: 10, desc: 'Атака пазурами вовкулаки' },
    throat_bite: { name: 'Смертельна хватка', apCost: 4, fatCost: 14, desc: 'Укус у горло (+35% урону по беззахисних)' },
    predator_leap: { name: 'Стрибок хижака', apCost: 4, fatCost: 16, desc: 'Стрибок до ворога з миттєвим ударом' },
    witch_charm: { name: 'Одурманення', apCost: 5, fatCost: 22, desc: 'Тимчасово підкорює ворога' },
    curse_fragility: { name: 'Прокляття крихкості', apCost: 3, fatCost: 14, desc: 'Удвічі ослаблює броню ворога на 2 ходи' },
    create_mire: { name: 'Трясовина', apCost: 4, fatCost: 18, desc: 'Перетворює гекси на непрохідну багнюку' },
    consecrated_strike: { name: 'Освячене лезо', apCost: 4, fatCost: 14, desc: '+40% проти нежиті/вампірів і німота' },
    iron_chain: { name: 'Залізний ланцюг', apCost: 3, fatCost: 12, desc: 'Приковує ціль до гекса на 2 ходи' },
    silver_bolt_snap: { name: 'Срібний постріл', apCost: 3, fatCost: 12, desc: '+50% по нежиті, вампірах і вовкулаках' },
    hellfire_cleave: { name: 'Пекельний розруб', apCost: 5, fatCost: 20, desc: 'Б\'є ціль і сусіда, ремонтує броню' },
    dread_aura: { name: 'Жах Проклятих Лат', apCost: 3, fatCost: 14, desc: 'Лякає ворогів поруч і дає +15 Захисту' },
    root_snare: { name: 'Коріння-пастки', apCost: 4, fatCost: 14, desc: 'Обплутує ворога корінням на 2 ходи' },
    bark_shield: { name: 'Панцир Кори', apCost: 3, fatCost: 14, desc: '+45 броні, +15 HP і шипи на 2 ходи' },
    thorn_volley: { name: 'Залп колючок', apCost: 4, fatCost: 15, desc: 'Колючки по 2 цілях + кровотеча' },
    rage_injection: { name: 'Ін\'єкція сказу', apCost: 3, fatCost: 12, desc: '+30% шкоди і +2 AP союзнику на 2 ходи' },
    plague_bomb: { name: 'Чумна бомба', apCost: 4, fatCost: 18, desc: 'Отруйний газ в обхід важких лат' },
    field_surgery: { name: 'Польова хірургія', apCost: 4, fatCost: 16, desc: 'Зцілює союзника та знімає травму' },
    war_cry: { name: 'Бойовий клич', apCost: 3, fatCost: 15, desc: 'Знімає паніку з союзників та лякає ворогів' },
    wolf_frenzy_charge: { name: 'Наскок Вовка', apCost: 4, fatCost: 18, desc: 'Стрибок на 2–3 гекси, збиває Стіну щитів' },
    release_companion: { name: 'Випустити звіра', apCost: 3, fatCost: 10, desc: 'Випускає прирученого звіра-супутника на сусідній гекс (3 AP, 1 раз за бій)' }
  };

  function getSkillInfo(battle, unit, skillKey) {
    var key = skillKey || 'attack';
    if (unit && battle) {
      var unitSkills = getUnitSkills(battle, unit);
      var match = unitSkills.find(function (s) { return s.key === key; });
      if (match) return match;
    }
    if (key.indexOf('consumable:') === 0 && unit && unit.equipment) {
      var bSlot = key.split(':')[1];
      var bItemId = unit.equipment[bSlot];
      var bItem = bItemId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[bItemId] : null;
      if (bItem) {
        return { key: key, name: bItem.name, apCost: bItem.apCost || 4, fatCost: bItem.fatCost || 12, desc: bItem.desc || bItem.name, itemId: bItem.id };
      }
    }
    var fb = SKILL_FALLBACK_INFO[key];
    if (fb) return Object.assign({ key: key }, fb);
    return { key: key, name: 'Бойове вміння', apCost: 4, fatCost: 12, desc: 'Спеціальна тактична дія' };
  }

  function isSpecialSkill(skillKey) {
    return Boolean(skillKey && SPECIAL_SKILL_KEYS.indexOf(skillKey) !== -1);
  }

  function getUnitSkills(battle, unit) {
    if (!unit) return [];
    var wp = getUnitWeapon(unit);
    var skills = [];
    var hasFastHands = hasUnitPerk(unit, 'fast_hands');
    var swapAp = hasFastHands ? 0 : 4;
    var isSilenced = (unit.silencedTurns || 0) > 0;
    var sc = unit.specialClass || (unit.isNecromancer ? 'necromancer' : (unit.isWitch ? 'witch' : (unit.isVampire || unit.curse === 'vampire' ? 'vampire' : (unit.isWerewolf || unit.curse === 'werewolf' ? 'werewolf' : null))));

    // 1. Базова атака / Постріл (або Пазурі Вовкулаки у звіриній формі)
    if (unit.werewolfBeastMode) {
      skills.push({
        key: 'claw_swipe',
        hotkey: 1,
        name: 'Розмах пазурами',
        iconKey: 'claw_swipe',
        apCost: 3,
        fatCost: 10,
        mode: 'targeted',
        disabled: unit.ap < 3 || (unit.fatigue + 10 > unit.maxFatigue),
        desc: 'Швидкий удар пазурами по 2 передніх гексах, накладає кровотечу (3 AP, 10 Вт.)'
      });
      skills.push({
        key: 'throat_bite',
        hotkey: 2,
        name: 'Укус у горло',
        iconKey: 'throat_bite',
        apCost: 5,
        fatCost: 18,
        mode: 'targeted',
        disabled: unit.ap < 5 || (unit.fatigue + 18 > unit.maxFatigue),
        desc: 'Смертельний укус із +50% криту по цілі без шолома або з пошкодженою бронею (5 AP, 18 Вт.)'
      });
      skills.push({
        key: 'predator_leap',
        hotkey: 3,
        name: 'Хижий стрибок',
        iconKey: 'predator_leap',
        apCost: 3,
        fatCost: 16,
        mode: 'targeted',
        disabled: unit.ap < 3 || (unit.fatigue + 16 > unit.maxFatigue),
        desc: 'Стрибок до ворога на відстані 3 гексів із оглушенням і зниженням моралі (3 AP, 16 Вт.)'
      });
    } else {
      var baseAp = wp.apCost || 4;
      var baseFat = wp.fatCost || 10;
      var basicAtkName = wp.id === 'fists' ? 'Удар кулаком'
        : (wp.isConeAoe ? 'Залп ручниці'
        : (wp.weaponClass === 'bow' ? 'Швидкий постріл'
        : (wp.isRanged ? 'Постріл з арбалета'
        : (wp.weaponClass === 'polearm' ? 'Удар через ряд (2 гекс.)'
        : (wp.weaponClass === 'dagger' ? 'Удар кинджалом'
        : (wp.weaponClass === 'spear' ? 'Випад списом'
        : (wp.weaponClass === 'hammer' ? 'Удар молотом' : 'Удар зброєю')))))));
      skills.push({
        key: 'attack',
        hotkey: 1,
        name: basicAtkName,
        iconKey: 'attack',
        weaponVisual: wp.visual,
        apCost: baseAp,
        fatCost: baseFat,
        mode: 'targeted',
        disabled: unit.ap < baseAp || (wp.needsReload && !unit.loaded) || (unit.fatigue + baseFat > unit.maxFatigue),
        desc: wp.minDmg + '–' + wp.maxDmg + ' урону (' + baseAp + ' AP, ' + baseFat + ' Втоми)' + (wp.range === 2 ? ' • Б\'є через союзників' : '')
      });

      // 2. Унікальний спецприйом класу зброї або Перезарядка
      if (wp.weaponClass === 'spear' || wp.id === 'pike_lance' || wp.visual === 'spear') {
        skills.push({
          key: 'spearwall',
          hotkey: 2,
          name: 'Стіна списів',
          iconKey: 'spearwall',
          apCost: 4,
          fatCost: 16,
          mode: 'instant',
          disabled: unit.spearwall || unit.ap < 4 || (unit.fatigue + 16 > unit.maxFatigue),
          desc: 'Автоматично вражає і відкидає назад будь-кого, хто підійде на сусідній гекс (4 AP, 16 Вт.)'
        });
      } else if (wp.weaponClass === 'greatsword' || wp.weaponClass === 'greataxe') {
        skills.push({
          key: 'round_swing',
          hotkey: 2,
          name: 'Вихор / Розмах',
          iconKey: 'round_swing',
          apCost: 6,
          fatCost: 26,
          mode: 'instant',
          disabled: unit.ap < 6 || (unit.fatigue + 26 > unit.maxFatigue),
          desc: 'Круговий удар по ВСІХ сусідніх клітинках (з перком Майстерність зброї — безпечний для своїх, 6 AP)'
        });
      } else if (wp.weaponClass === 'dagger') {
        skills.push({
          key: 'puncture_stab',
          hotkey: 2,
          name: 'Укол у щілину',
          iconKey: 'puncture_stab',
          apCost: 3,
          fatCost: 14,
          mode: 'targeted',
          disabled: unit.ap < 3 || (unit.fatigue + 14 > unit.maxFatigue),
          desc: 'Ігнорує 60% броні важких лат (-15% влучності, 3 AP, 14 Втоми)'
        });
      } else if (wp.weaponClass === 'hammer') {
        skills.push({
          key: 'crush_stun',
          hotkey: 2,
          name: 'Оглушливий удар',
          iconKey: 'crush_stun',
          apCost: 5,
          fatCost: 20,
          mode: 'targeted',
          disabled: unit.ap < 5 || (unit.fatigue + 20 > unit.maxFatigue),
          desc: '+60% руйнування броні та високий шанс оглушити ціль (5 AP, 20 Втоми)'
        });
      } else if (!wp.isRanged) {
        skills.push({
          key: 'heavy_strike',
          hotkey: 2,
          name: 'Розмашистий удар',
          iconKey: 'heavy_strike',
          apCost: 5,
          fatCost: 20,
          mode: 'targeted',
          disabled: unit.ap < 5 || (unit.fatigue + 20 > unit.maxFatigue),
          desc: '+35% урону, -8% влучності (5 AP, 20 Втоми)'
        });
      } else if (!wp.isFirearm) {
        skills.push({
          key: 'aimed_shot',
          hotkey: 2,
          name: 'Прицільний постріл',
          iconKey: 'aimed_shot',
          apCost: 6,
          fatCost: 22,
          mode: 'targeted',
          disabled: unit.ap < 6 || (wp.needsReload && !unit.loaded) || (unit.fatigue + 22 > unit.maxFatigue),
          desc: '+18% влучності, +12% урону (6 AP, 22 Втоми)'
        });
      } else {
        skills.push({
          key: 'reload',
          hotkey: 2,
          name: 'Перезарядити',
          iconKey: 'reload',
          apCost: wp.reloadAp || 8,
          fatCost: wp.reloadFat || 20,
          mode: 'instant',
          disabled: unit.loaded || unit.ap < (wp.reloadAp || 8) || (unit.fatigue + (wp.reloadFat || 20) > unit.maxFatigue),
          desc: 'Заряджає ручницю раз на 2 ходи (' + (wp.reloadAp || 8) + ' AP)'
        });
      }
    }

    // 3. Надприродні та класові активні здібності
    if (sc === 'necromancer') {
      skills.push(
        { key: 'raise_corpse', hotkey: skills.length + 1, name: 'Підняти труп', iconKey: 'raise_corpse', apCost: 4, fatCost: 20, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 20 > unit.maxFatigue), desc: 'Воскрешає труп у радіусі 4 гексів зі збереженням броні й зброї (4 AP, 20 Вт.)' },
        { key: 'dark_transfusion', hotkey: skills.length + 2, name: 'Темне переливання', iconKey: 'dark_transfusion', apCost: 3, fatCost: 10, mode: 'targeted', disabled: isSilenced || unit.ap < 3 || (unit.fatigue + 10 > unit.maxFatigue), desc: 'Забирає 15 HP у союзного зомбі (радіус 3), лікуючи себе або союзника на +15 HP (3 AP)' },
        { key: 'soul_drain', hotkey: skills.length + 3, name: 'Кістяний спис', iconKey: 'soul_drain', apCost: 4, fatCost: 16, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 16 > unit.maxFatigue), desc: 'Темна атака на 3 гекси: ігнорує 50% броні й лікує некроманта на 30% шкоди (4 AP)' }
      );
    } else if (sc === 'vampire') {
      var batAp = hasUnitPerk(unit, 'vamp_night_wings') ? 3 : 4;
      skills.push(
        { key: 'vampire_bite', hotkey: skills.length + 1, name: 'Укус вампіра', iconKey: 'vampire_bite', apCost: 3, fatCost: 10, mode: 'targeted', disabled: isSilenced || unit.ap < 3 || (unit.fatigue + 10 > unit.maxFatigue), desc: 'Ігнорує броню якщо <50%, лікує 100% урону та -15 Втоми, шанс обернути (3 AP)' },
        { key: 'bat_swarm', hotkey: skills.length + 2, name: 'Зграя тіней', iconKey: 'bat_swarm', apCost: batAp, fatCost: 25, mode: 'targeted', disabled: isSilenced || unit.ap < batAp || (unit.fatigue + 25 > unit.maxFatigue), desc: 'Миттєвий телепорт до 5 гексів без атак перехоплення й перешкод (' + batAp + ' AP)' },
        { key: 'hypnotic_gaze', hotkey: skills.length + 3, name: 'Гіпнотичний погляд', iconKey: 'hypnotic_gaze', apCost: 4, fatCost: 16, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 16 > unit.maxFatigue), desc: 'Знижує мораль цілі на 1 і забирає -3 AP наступного ходу (4 AP)' }
      );
    } else if (sc === 'werewolf' && !unit.werewolfBeastMode) {
      var canBeast = (battle.weather && battle.weather.id === 'night') || (unit.hp < unit.maxHp * 0.60);
      skills.push({
        key: 'beast_fury',
        hotkey: skills.length + 1,
        name: 'Звірина лють',
        iconKey: 'beast_fury',
        apCost: 2,
        fatCost: 12,
        mode: 'instant',
        disabled: isSilenced || !canBeast || unit.ap < 2 || (unit.fatigue + 12 > unit.maxFatigue),
        desc: 'Перетворення у звіра (вночі або при HP < 60%): скидає шолом/зброю, дає 11 AP і пазурі (2 AP)'
      });
    } else if (sc === 'witch') {
      skills.push(
        { key: 'witch_charm', hotkey: skills.length + 1, name: 'Одурманення', iconKey: 'witch_charm', apCost: 5, fatCost: 22, mode: 'targeted', disabled: isSilenced || unit.ap < 5 || (unit.fatigue + 22 > unit.maxFatigue), desc: 'Тимчасово підкорює ворога (1–2 ходи б\'є своїх союзників, 5 AP)' },
        { key: 'curse_fragility', hotkey: skills.length + 2, name: 'Прокляття крихкості', iconKey: 'curse_fragility', apCost: 3, fatCost: 14, mode: 'targeted', disabled: isSilenced || unit.ap < 3 || (unit.fatigue + 14 > unit.maxFatigue), desc: 'Зменшує ефективність броні цілі вдвічі на 2 ходи (3 AP)' },
        { key: 'create_mire', hotkey: skills.length + 3, name: 'Трясовина', iconKey: 'create_mire', apCost: 4, fatCost: 18, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 18 > unit.maxFatigue), desc: 'Перетворює вибраний і сусідні гекси на непрохідну багнюку (4 AP)' }
      );
    } else if (sc === 'dhampir') {
      skills.push(
        { key: 'consecrated_strike', hotkey: skills.length + 1, name: 'Освячене лезо', iconKey: 'consecrated_strike', apCost: 4, fatCost: 14, mode: 'targeted', disabled: unit.ap < 4 || (unit.fatigue + 14 > unit.maxFatigue), desc: '+40% проти нежиті/вампірів, збиває реген і накладає німоту на навички (4 AP)' },
        { key: 'iron_chain', hotkey: skills.length + 2, name: 'Залізний ланцюг', iconKey: 'iron_chain', apCost: 3, fatCost: 12, mode: 'targeted', disabled: unit.ap < 3 || (unit.fatigue + 12 > unit.maxFatigue), desc: 'Приковує надприродну або живу ціль до гекса на 2 ходи (3 AP)' },
        { key: 'silver_bolt_snap', hotkey: skills.length + 3, name: 'Срібний постріл', iconKey: 'silver_bolt_snap', apCost: 3, fatCost: 12, mode: 'targeted', disabled: unit.ap < 3 || (unit.fatigue + 12 > unit.maxFatigue), desc: 'Швидкий арбалетний постріл сріблом на 4 гекси: +50% по нежиті/вампірах/вовкулаках, ігнор 35% броні (3 AP)' }
      );
    } else if (sc === 'cursed_knight') {
      skills.push(
        { key: 'hellfire_cleave', hotkey: skills.length + 1, name: 'Пекельний розруб', iconKey: 'hellfire_cleave', apCost: 5, fatCost: 20, mode: 'targeted', disabled: unit.ap < 5 || (unit.fatigue + 20 > unit.maxFatigue), desc: 'Б\'є ціль та ще 1 ворога поруч (+25% урону, 40% пробиття), ремонтує +12 броні за влучання (5 AP)' },
        { key: 'dread_aura', hotkey: skills.length + 2, name: 'Жах Проклятих Лат', iconKey: 'dread_aura', apCost: 3, fatCost: 14, mode: 'instant', disabled: (unit.dreadAuraTurns || 0) > 0 || unit.ap < 3 || (unit.fatigue + 14 > unit.maxFatigue), desc: 'Знижує мораль ворогів у радіусі 2 гексів і дає +15 Захисту на 1 хід (3 AP)' }
      );
    } else if (sc === 'leshy') {
      skills.push(
        { key: 'root_snare', hotkey: skills.length + 1, name: 'Коріння-пастки', iconKey: 'root_snare', apCost: 4, fatCost: 14, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 14 > unit.maxFatigue), desc: 'Обплутує ворога корінням у радіусі 4 гексів на 2 ходи (4 AP)' },
        { key: 'bark_shield', hotkey: skills.length + 2, name: 'Панцир Кори', iconKey: 'bark_shield', apCost: 3, fatCost: 14, mode: 'instant', disabled: isSilenced || unit.ap < 3 || (unit.fatigue + 14 > unit.maxFatigue), desc: 'Зцілює +15 HP, нарощує +45 броні з кори і на 2 ходи повертає шипами 8–14 шкоди нападникам (3 AP)' },
        { key: 'thorn_volley', hotkey: skills.length + 3, name: 'Залп колючок', iconKey: 'thorn_volley', apCost: 4, fatCost: 15, mode: 'targeted', disabled: isSilenced || unit.ap < 4 || (unit.fatigue + 15 > unit.maxFatigue), desc: 'Пронизує колючками ціль і 1 ворога поруч у радіусі 4 гексів (14–22 шкоди + кровотеча, 4 AP)' }
      );
    } else if (sc === 'plague_doctor') {
      var pdDisc = hasUnitPerk(unit, 'pd_alchemical_belt') ? 1 : 0;
      var pdApRage = Math.max(2, 3 - pdDisc);
      var pdApBomb = Math.max(2, 4 - pdDisc);
      var pdApSurg = Math.max(2, 4 - pdDisc);
      skills.push(
        { key: 'rage_injection', hotkey: skills.length + 1, name: 'Ін\'єкція сказу', iconKey: 'rage_injection', apCost: pdApRage, fatCost: 12, mode: 'targeted', disabled: unit.ap < pdApRage || (unit.fatigue + 12 > unit.maxFatigue), desc: 'Дає союзнику +30% шкоди і +2 AP на 2 ходи, потім відкат +25 Втоми й -10 HP (' + pdApRage + ' AP)' },
        { key: 'plague_bomb', hotkey: skills.length + 2, name: 'Чумна бомба', iconKey: 'plague_bomb', apCost: pdApBomb, fatCost: 18, mode: 'targeted', disabled: unit.ap < pdApBomb || (unit.fatigue + 18 > unit.maxFatigue), desc: 'Отруйний газ в обхід важких лат: 12–18 урону й 2 ходи отрути (' + pdApBomb + ' AP)' },
        { key: 'field_surgery', hotkey: skills.length + 3, name: 'Польова хірургія', iconKey: 'field_surgery', apCost: pdApSurg, fatCost: 16, mode: 'targeted', disabled: unit.ap < pdApSurg || (unit.fatigue + 16 > unit.maxFatigue), desc: 'Знімає свіжу травму й лікує союзника прямо в бою (' + pdApSurg + ' AP)' }
      );
    } else if (sc === 'ulfhednar') {
      skills.push(
        { key: 'war_cry', hotkey: skills.length + 1, name: 'Бойовий клич', iconKey: 'war_cry', apCost: 3, fatCost: 15, mode: 'instant', disabled: unit.ap < 3 || (unit.fatigue + 15 > unit.maxFatigue), desc: 'Знімає паніку з союзників поруч та лякає ворогів у радіусі 3 гексів (3 AP)' },
        { key: 'wolf_frenzy_charge', hotkey: skills.length + 2, name: 'Наскок Вовка', iconKey: 'wolf_frenzy_charge', apCost: 4, fatCost: 18, mode: 'targeted', disabled: unit.ap < 4 || (unit.fatigue + 18 > unit.maxFatigue), desc: 'Стрибок на 2–3 гекси до ворога: збиває Стіну щитів, б\'є на +30% шкоди та повертає +2 AP за вбивство (4 AP)' }
      );
    }

    // 4. Щит, Бойовий прапор або Перезарядка арбалета (якщо є вільні слоти й не у звіриній формі)
    var shieldObj = unit.shieldId && DG.Data.ITEMS[unit.shieldId];
    if (!unit.werewolfBeastMode && shieldObj && shieldObj.isBanner && skills.length < 9) {
      skills.push({
        key: 'rally_banner',
        hotkey: skills.length + 1,
        name: 'Підняти прапор',
        iconKey: 'rally_banner',
        apCost: 5,
        fatCost: 22,
        mode: 'instant',
        disabled: unit.ap < 5 || (unit.fatigue + 22 > unit.maxFatigue),
        desc: '+1 Мораль союзникам у радіусі 4 гексів і знімає Паніку (5 AP, 22 Втоми)'
      });
    } else if (!unit.werewolfBeastMode && unit.shieldId && skills.length < 8) {
      skills.push({
        key: 'shieldwall',
        hotkey: skills.length + 1,
        name: 'Стіна щитів',
        iconKey: 'shieldwall',
        apCost: 4,
        fatCost: 14,
        mode: 'instant',
        disabled: unit.shieldwall || unit.ap < 4 || (unit.fatigue + 14 > unit.maxFatigue),
        desc: '+18/+25 Захисту та -22% урону до наступного ходу (4 AP)'
      });
      skills.push({
        key: 'shield_bash',
        hotkey: skills.length + 1,
        name: 'Удар щитом',
        iconKey: 'shield_bash',
        apCost: 4,
        fatCost: 18,
        mode: 'targeted',
        disabled: unit.ap < 4 || (unit.fatigue + 18 > unit.maxFatigue),
        desc: 'Відштовхує ворога на 1 гекс назад і знижує мораль (4 AP)'
      });
    } else if (!unit.werewolfBeastMode && wp.needsReload && !wp.isFirearm && skills.length < 9) {
      skills.push({
        key: 'reload',
        hotkey: skills.length + 1,
        name: 'Перезарядити',
        iconKey: 'reload',
        apCost: wp.reloadAp || 4,
        fatCost: wp.reloadFat || 14,
        mode: 'instant',
        disabled: unit.loaded || unit.ap < (wp.reloadAp || 4) || (unit.fatigue + (wp.reloadFat || 14) > unit.maxFatigue),
        desc: 'Натягує тятиву арбалета (' + (wp.reloadAp || 4) + ' AP)'
      });
    }

    // Перенумеровуємо гарячі клавіші 1..N послідовно та враховуємо перезарядку здібностей
    var cds = unit.skillCooldowns || {};
    for (var sIdx = 0; sIdx < skills.length; sIdx++) {
      skills[sIdx].hotkey = sIdx + 1;
      var sCd = cds[skills[sIdx].key] || 0;
      if (sCd > 0) {
        skills[sIdx].cdLeft = sCd;
        skills[sIdx].disabled = true;
        skills[sIdx].desc = (skills[sIdx].desc || '') + ' [Перезарядка: ' + sCd + ' х.]';
      }
    }

    // Легка хода (якщо вивчено перк)
    if (hasUnitPerk(unit, 'footwork') && skills.length < 9) {
      skills.push({
        key: 'footwork_step',
        hotkey: skills.length + 1,
        name: 'Легка хода',
        iconKey: 'footwork',
        apCost: 3,
        fatCost: 12,
        mode: 'targeted',
        disabled: unit.ap < 3 || (unit.fatigue + 12 > unit.maxFatigue),
        desc: 'Безпечний відхід на 1 сусідній гекс без атаки перехоплення (3 AP, 12 Вт.)'
      });
    }

    // Перепочинок (якщо вивчено перк)
    if (hasUnitPerk(unit, 'recover') && skills.length < 9) {
      skills.push({
        key: 'recover',
        hotkey: skills.length + 1,
        name: 'Перепочинок',
        iconKey: 'recover',
        apCost: 9,
        fatCost: 0,
        mode: 'instant',
        disabled: unit.ap < 9 || (unit.fatigue || 0) <= 0,
        desc: 'Миттєво знімає 50% накопиченої Втоми (9 AP)'
      });
    }

    // Тактична Ротація (обмін місцями із сусіднім союзником)
    if (hasUnitPerk(unit, 'rotation') && skills.length < 9) {
      skills.push({
        key: 'rotation_swap',
        hotkey: skills.length + 1,
        name: 'Ротація',
        iconKey: 'rotation_swap',
        apCost: 3,
        fatCost: 15,
        mode: 'targeted',
        disabled: unit.ap < 3 || (unit.fatigue + 15 > unit.maxFatigue) || (unit.nettedTurns || 0) > 0,
        desc: 'Обмін місцями із сусіднім союзником без атаки перехоплення (3 AP, 15 Вт.)'
      });
    }

    // Слоти сумки (bag1..bag4): витратники на пояс або заміна зброї (крім супутників)
    ['bag1', 'bag2', 'bag3', 'bag4'].forEach(function (bs) {
      if (skills.length >= 9) return;
      var itemId = unit.equipment && unit.equipment[bs];
      var bItem = itemId && DG.Data.ITEMS[itemId];
      if (!bItem || bItem.isCompanionItem) return;
      if (bItem.isConsumable) {
        var cAp = bItem.apCost || 4;
        var cFat = bItem.fatCost || 12;
        skills.push({
          key: 'consumable:' + bs,
          hotkey: skills.length + 1,
          bagSlot: bs,
          consumableKind: bItem.consumableKind,
          name: bItem.name,
          iconKey: bs,
          weaponVisual: bItem.visual,
          itemVisual: bItem.visual,
          itemId: bItem.id,
          apCost: cAp,
          fatCost: cFat,
          mode: 'targeted',
          disabled: unit.ap < cAp || (unit.fatigue + cFat > unit.maxFatigue),
          desc: bItem.desc || bItem.name
        });
        return;
      }
      skills.push({
        key: bs,
        hotkey: skills.length + 1,
        name: 'Дістати: ' + bItem.name,
        iconKey: bs,
        itemVisual: bItem.visual,
        itemId: bItem.id,
        apCost: swapAp,
        fatCost: 0,
        mode: 'instant',
        disabled: unit.ap < swapAp,
        desc: 'Замінити активну зброю/щит на предмет із сумки (' + swapAp + ' AP)'
      });
    });

    // Супутники (слот accessory або bag1..bag4): скіл випуску звіра 1 раз за бій на предмет
    if (unit.equipment && !unit.isCompanion) {
      var hasFreeCompHex = battle
        ? hexNeighbors(unit.col, unit.row).some(function (nb) {
            return isPassableHex(battle, nb.col, nb.row) && !getUnitAt(battle, nb.col, nb.row) && !crossesClosedSiegeWall(battle, unit.col, nb.col);
          })
        : true;
      var compAddedCount = 0;
      ['accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (cs) {
        if (skills.length >= 9) return;
        var cId = unit.equipment[cs];
        var cItem = cId && DG.Data.ITEMS[cId];
        if (!cItem || !cItem.isCompanionItem) return;
        if (unit._releasedCompanionSlots && unit._releasedCompanionSlots[cs]) return;
        var cApCost = cItem.apCost || 3;
        var cFatCost = cItem.fatCost != null ? cItem.fatCost : 10;
        var skKey = compAddedCount === 0 ? 'release_companion' : ('release_companion:' + cs);
        compAddedCount += 1;
        skills.push({
          key: skKey,
          hotkey: skills.length + 1,
          companionSlot: cs,
          companionType: cItem.companionType || cItem.id,
          itemId: cItem.id,
          name: 'Випустити звіра: ' + cItem.name,
          iconKey: 'release_companion',
          weaponVisual: cItem.visual,
          itemVisual: cItem.visual,
          apCost: cApCost,
          fatCost: cFatCost,
          mode: 'targeted',
          disabled: unit.ap < cApCost || (unit.fatigue + cFatCost > unit.maxFatigue) || !hasFreeCompHex,
          desc: cItem.desc || ('Випускає супутника «' + cItem.name + '» на сусідній гекс (' + cApCost + ' AP, 1 раз за бій)')
        });
      });
    }

    return skills;
  }

  function activateSkillSlot(state, battle, unit, hotkeyNum) {
    if (!battle || !unit || !unit.alive || battle.status !== 'active') return { ok: false };
    var skills = getUnitSkills(battle, unit);
    var sk = skills.find(function (s) { return s.hotkey === hotkeyNum; });
    if (!sk) return { ok: false };
    if (sk.disabled) return { ok: false, reason: 'Недостатньо AP або Втоми' };

    if (sk.mode === 'instant') {
      battle.selectedSkillKey = null;
      var done = false;
      if (sk.key === 'shieldwall') done = activateShieldwall(battle, unit);
      else if (sk.key === 'spearwall') done = activateSpearwall(battle, unit);
      else if (sk.key === 'round_swing') done = executeRoundSwing(state, battle, unit);
      else if (sk.key === 'rally_banner') done = activateRallyBanner(battle, unit);
      else if (sk.key === 'reload') done = reloadWeapon(battle, unit);
      else if (sk.key === 'recover') done = activateRecover(battle, unit);
      else if (sk.key === 'beast_fury' || sk.key === 'war_cry' || sk.key === 'dread_aura' || sk.key === 'bark_shield') done = executeSpecialSkill(state, battle, unit, sk.key, unit.col, unit.row);
      else if (sk.key.indexOf('bag') === 0) done = swapBagItem(battle, unit, sk.key);
      return { ok: done, executed: done };
    }

    // Цільова навичка — вмикаємо режим прицілювання
    battle.selectedSkillKey = (battle.selectedSkillKey === sk.key) ? null : sk.key;
    return { ok: true, selectedSkill: battle.selectedSkillKey };
  }

  function setSkillCooldown(caster, sk) {
    var cd = SPECIAL_SKILL_COOLDOWNS[sk];
    if (!cd || !caster) return;
    if (!caster.skillCooldowns) caster.skillCooldowns = {};
    caster.skillCooldowns[sk] = cd;
  }

  function rollSpecialHit(battle, caster, target, sk) {
    if (!target) return true;
    var pv = getSpecialSkillPreview(battle, caster, target, sk);
    var hc = (pv && typeof pv.hitChance === 'number') ? pv.hitChance : 100;
    if (hc >= 100) return true;
    if (hc <= 0) return false;
    return (Math.random() * 100) <= hc;
  }

  function executeSpecialSkill(state, battle, caster, skillKey, col, row) {
    if (!battle || !caster || !caster.alive || battle.status !== 'active') return false;
    var sk = skillKey;
    if ((caster.silencedTurns || 0) > 0 && sk !== 'consecrated_strike' && sk !== 'iron_chain' && sk !== 'silver_bolt_snap' && sk !== 'hellfire_cleave' && sk !== 'dread_aura' && sk !== 'wolf_frenzy_charge' && sk !== 'war_cry' && sk !== 'rage_injection' && sk !== 'plague_bomb' && sk !== 'field_surgery') {
      return false;
    }
    if (caster.skillCooldowns && (caster.skillCooldowns[sk] || 0) > 0) {
      addFloatText(caster.col, caster.row, 'Перезарядка (' + caster.skillCooldowns[sk] + ' х.)', '#d8b26a');
      return false;
    }

    var skills = getUnitSkills(battle, caster);
    var skDef = skills.find(function (s) { return s.key === sk; });
    var apCost = skDef ? skDef.apCost : 4;
    var fatCost = skDef ? skDef.fatCost : 14;
    if (caster.ap < apCost || (caster.fatigue + fatCost > caster.maxFatigue)) return false;

    var target = getUnitAt(battle, col, row);
    var dist = hexDistance(caster.col, caster.row, col, row);
    var lvlScale = getSpecialSkillScale(caster);

    // 1. Вовкулака: миттєва Звірина лють
    if (sk === 'beast_fury') {
      if (caster.werewolfBeastMode) return false;
      var canT = (battle.weather && battle.weather.id === 'night') || (caster.hp < caster.maxHp * 0.60);
      if (!canT) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      enterBeastMode(battle, caster, true);
      battle.selectedSkillKey = null;
      addFloatText(caster.col, caster.row, 'ЗВІРИНА ЛЮТЬ!', '#e87846');
      pushBattleLog(battle, '♞ ' + caster.name + (caster.armorLocked || caster.specialClass === 'cursed_knight' ? ' вивільнив звірину лють у незнімних латах' : ' скинув обладунок та обернувся на люту звірюку') + ' (11 AP, пазурі й регенерація)!');
      return true;
    }

    // 2. Ульфхеднар: Бойовий клич
    if (sk === 'war_cry') {
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      var hasHowl = hasUnitPerk(caster, 'ulf_howl_north');
      battle.units.forEach(function (u) {
        if (!u.alive || u.fled || hexDistance(u.col, u.row, caster.col, caster.row) > 3) return;
        if (u.isPlayerSide === caster.isPlayerSide) {
          if (u.moraleLevel < 2) u.moraleLevel = 2;
          if (hasHowl) u.frenzyTurns = Math.max(u.frenzyTurns || 0, 2);
          addFloatText(u.col, u.row, 'БОЙОВИЙ ДУХ!', '#f0c850');
        } else {
          shiftMorale(battle, u, -1, 'Бойовий клич Ульфхеднара');
        }
      });
      pushBattleLog(battle, '⚑ ' + caster.name + ' вигукнув Бойовий клич Півночі — союзники скинули страх, а вороги здригнулися!');
      return true;
    }

    // 3. Некромант: Підняти труп (зберігає броню та зброю загиблого з дебафом -20%)
    if (sk === 'raise_corpse') {
      if (dist < 1 || dist > 4 || !isPassableHex(battle, col, row) || target) return false;
      var activeZombies = battle.units.filter(function (zu) {
        return zu.alive && !zu.fled && zu.isZombie && zu.isPlayerSide === caster.isPlayerSide;
      }).length;
      var sideNecros = battle.units.filter(function (nu) {
        return nu.alive && !nu.fled && nu.specialClass === 'necromancer' && nu.isPlayerSide === caster.isPlayerSide;
      });
      var zCap = (state && caster.isPlayerSide && DG.Roster && DG.Roster.getZombieCap)
        ? Math.max(4, DG.Roster.getZombieCap(state, sideNecros))
        : Math.max(4, sideNecros.length * 4);
      if (activeZombies >= zCap) {
        addFloatText(caster.col, caster.row, 'Ліміт нежиті (' + activeZombies + '/' + zCap + ')', '#b584f5');
        pushBattleLog(battle, '† ' + caster.name + ' не може контролювати більше нежиті (' + activeZombies + '/' + zCap + ').');
        return false;
      }
      var dcIdx = (battle.decals || []).findIndex(function (dc) {
        return dc.kind === 'corpse' && dc.col === col && dc.row === row && (!dc.corpseData || !dc.corpseData.raised);
      });
      if (dcIdx === -1) return false;
      var dec = battle.decals.splice(dcIdx, 1)[0];
      var cd = dec.corpseData || dec || {};
      var hasFlesh = hasUnitPerk(caster, 'necro_flesh_craft');
      var statMult = hasFlesh ? 0.90 : 0.80;
      var zHp = Math.max(32, Math.round((cd.maxHp || 52) * statMult * (hasFlesh ? 1.25 : 1.0)));
      var zHead = Math.round((cd.maxHeadArmor || 10) * statMult);
      var zBody = Math.round((cd.maxBodyArmor || 22) * statMult);
      var zWp = cd.weaponId && cd.weaponId !== 'battering_ram_head' ? cd.weaponId : 'wood_axe';
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;

      var zNew = {
        uid: 'zmb_' + Date.now() + '_' + battle.units.length,
        sourceId: null,
        isPlayerSide: caster.isPlayerSide,
        gender: cd.gender || 'male',
        race: cd.race || 'human',
        facing: caster.facing != null ? caster.facing : (caster.isPlayerSide ? 1 : -1),
        isZombie: true,
        isUndead: true,
        undeadKind: 'zombie',
        specialClass: 'zombie',
        isSummoned: true,
        summonedByPlayer: Boolean(caster.isPlayerSide),
        summonerUid: caster.uid,
        corpseMeta: cd,
        raisedFrom: cd,
        armorVisual: cd.armorVisual || null,
        helmVisual: cd.helmVisual || null,
        appearance: Object.assign({}, cd.appearance || {}, { skinTone: 'corpse_grey' }),
        dna: cd.dna || null,
        name: 'Мрець (' + (cd.name || 'Воїн') + ')',
        role: 'Мрець: ' + (cd.role || cd.name || 'Воїн'),
        rank: 'novice',
        col: col,
        row: row,
        x: col,
        y: row,
        hp: zHp,
        maxHp: zHp,
        headArmor: zHead,
        maxHeadArmor: zHead,
        bodyArmor: zBody,
        maxBodyArmor: zBody,
        ap: 6,
        apMax: 6,
        fatigue: 0,
        maxFatigue: 100,
        initiative: 64,
        meleeSkill: Math.max(36, Math.round((cd.melee || 50) * statMult)),
        rangedSkill: Math.max(15, Math.round((cd.ranged || 20) * statMult)),
        meleeDef: Math.max(2, Math.round((cd.def || 5) * statMult)),
        rangedDef: Math.max(2, Math.round((cd.rdef || cd.def || 5) * statMult)),
        resolve: 99,
        moraleLevel: 2,
        weaponId: zWp,
        shieldId: cd.shieldId || null,
        equipment: { weapon: zWp, shield: cd.shieldId || null, armor: cd.armorId || null, helmet: cd.helmetId || null },
        perks: [],
        injuries: [],
        alive: true,
        fled: false,
        heraldryColor: caster.heraldryColor || '#4d3b66'
      };
      battle.units.push(zNew);
      battle.turnOrder.push(zNew.uid);
      spawnSmokeBlast(col, row, 9, 'rgba(136, 92, 198, 0.78)');
      addFloatText(col, row, 'ПІДНЯТИЙ ТРУП!', '#b584f5');
      pushBattleLog(battle, '† ' + caster.name + ' підняв труп «' + zNew.name + '» (зі спорядженням загиблого)!');
      if (caster.isPlayerSide && DG.Meta && typeof DG.Meta.unlock === 'function') {
        DG.Meta.unlock('necrolord', state);
      }
      return true;
    }

    // 4. Некромант: Темне переливання (жертвує 15 HP зомбі -> +15 HP собі або союзнику)
    if (sk === 'dark_transfusion') {
      if (!target || !target.alive || target.isPlayerSide !== caster.isPlayerSide || dist > 3) return false;
      var sacZombie = target.isZombie
        ? target
        : battle.units.find(function (z) {
            return z.alive && z.isZombie && z.isPlayerSide === caster.isPlayerSide && hexDistance(caster.col, caster.row, z.col, z.row) <= 3;
          });
      if (!sacZombie || sacZombie.hp <= 1) return false;
      var healTarget = target.isZombie ? caster : target;
      var transfer = Math.min(15, sacZombie.hp);
      var hasDarkTransBonus = hasUnitPerk(caster, 'necro_corpse_explosion');
      var healAmtDt = transfer + (hasDarkTransBonus ? 5 : 0);
      sacZombie.hp = Math.max(0, sacZombie.hp - transfer);
      if (sacZombie.hp === 0) handleUnitDeath(state || null, battle, caster, sacZombie);
      healTarget.hp = Math.min(healTarget.maxHp, healTarget.hp + healAmtDt);
      caster.ap -= apCost;
      if (hasDarkTransBonus) caster.fatigue = Math.max(0, (caster.fatigue || 0) - 8);
      else caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      addFloatText(sacZombie.col, sacZombie.row, '-' + transfer + ' Жертва', '#9b6ee6');
      addFloatText(healTarget.col, healTarget.row, '+' + healAmtDt + ' HP', '#79db94');
      pushBattleLog(battle, '✦ ' + caster.name + ' перелив ' + transfer + ' HP із зомбі ' + sacZombie.name + ' у ' + healTarget.name + ' (+' + healAmtDt + ' HP).');
      checkBattleEnd(state || null, battle);
      return true;
    }

    // 5. Некромант: Кістяний спис / Висмоктування душі
    if (sk === 'soul_drain') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 3 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Промах!', '#a8a298');
        pushBattleLog(battle, '† Кістяний спис ' + caster.name + ' пролетів повз ' + target.name + '.');
        return true;
      }
      var hpBefore = target.hp;
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: true,
        skillKey: 'soul_drain',
        ignoreArmorPct: 0.50,
        minDmg: Math.round(18 * lvlScale),
        maxDmg: Math.round(28 * lvlScale),
        weapon: { weaponClass: 'magic', armorMult: 0.5, pierce: 0.5 }
      }, false);
      var dealt = Math.max(0, hpBefore - target.hp);
      var leach = Math.max(2, Math.round(dealt * 0.30));
      caster.hp = Math.min(caster.maxHp, caster.hp + leach);
      if (hasUnitPerk(caster, 'necro_grave_chill') && target.alive) {
        target.initiative = Math.max(30, (target.initiative || 80) - 20);
        shiftMorale(battle, target, -1, 'Подих Могили');
      }
      addFloatText(caster.col, caster.row, '+' + leach + ' Душа', '#9b6ee6');
      checkBattleEnd(state, battle);
      return true;
    }

    // 6. Вампір: Укус вампіра
    if (sk === 'vampire_bite') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || !canMeleeReach(battle, caster, target, 1)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '◆ ' + target.name + ' відсахнувся від укусу ' + caster.name + '.');
        return true;
      }
      var hasBL = hasUnitPerk(caster, 'vamp_blood_lord');
      var lowArmor = (target.bodyArmor || 0) < (target.maxBodyArmor || 1) * 0.5;
      var dmgBonus = (hasBL ? 1.25 : 1.0) * lvlScale;
      var hpB = target.hp;
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: false,
        skillKey: 'vampire_bite',
        ignoreArmorPct: lowArmor ? 1.0 : 0.25,
        minDmg: Math.round(18 * dmgBonus),
        maxDmg: Math.round(28 * dmgBonus),
        weapon: { weaponClass: 'dagger', armorMult: 0.6, pierce: 0.5 }
      }, false);
      var vDealt = Math.max(0, hpB - target.hp);
      caster.hp = Math.min(caster.maxHp, caster.hp + vDealt);
      caster.fatigue = Math.max(0, (caster.fatigue || 0) - 15);
      var bloodLog = '';
      if (caster.isPlayerSide && state && state.originId === 'vampire' && DG.World && DG.World.addBlood) {
        var bPlus = 12 + (hasUnitPerk(caster, 'vamp_noble_blood') ? 6 : 0);
        DG.World.addBlood(state, bPlus);
        bloodLog = ' (+' + bPlus + ' Крові загону)';
      }
      if (caster.isPlayerSide && (target.isCommander || target.isBoss || target.isLord || target.rank === 'lord') && DG.Meta && typeof DG.Meta.unlock === 'function') {
        DG.Meta.unlock('wings_of_night', state);
      }
      addFloatText(caster.col, caster.row, '+' + vDealt + ' HP / -15 Вт', '#e03e52');
      var turnCh = hasBL ? 0.45 : 0.25;
      if (!target.isUndead && !target.isBeast && !target.isOrc && !target.isBoss && Math.random() < turnCh) {
        target.vampireTurned = true;
        addFloatText(target.col, target.row, 'ОБЕРНУТИЙ!', '#d9384e');
        pushBattleLog(battle, '◆ ' + caster.name + ' заразив ' + target.name + ' темною кров\'ю' + bloodLog + '!');
      } else if (bloodLog) {
        pushBattleLog(battle, '◆ ' + caster.name + ' вгамував спрагу' + bloodLog + '.');
      }
      checkBattleEnd(state, battle);
      return true;
    }

    // 7. Вампір: Зграя тіней (телепорт до 5 гексів без атак перехоплення)
    if (sk === 'bat_swarm') {
      if (dist < 1 || dist > 5 || !canTeleportOrLeapTo(battle, caster, col, row)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      spawnSmokeBlast(caster.col, caster.row, 6, 'rgba(72, 16, 28, 0.85)');
      caster.col = col;
      caster.row = row;
      caster.x = col;
      caster.y = row;
      if (hasUnitPerk(caster, 'vamp_night_wings')) caster.nightWingsTurns = 1;
      spawnSmokeBlast(col, row, 7, 'rgba(182, 24, 48, 0.85)');
      addFloatText(col, row, 'ЗГРАЯ ТІНЕЙ!', '#e03e52');
      pushBattleLog(battle, '◆ ' + caster.name + ' перелетів у тіньовій зграї на позицію (' + col + ',' + row + ').');
      return true;
    }

    // 8. Вампір: Гіпнотичний погляд
    if (sk === 'hypnotic_gaze') {
      var hRng = hasUnitPerk(caster, 'vamp_mesmerize') ? 3 : 2;
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > hRng || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      if (target.specialClass === 'dhampir' || target.isZombie) {
        addFloatText(target.col, target.row, 'ІМУНІТЕТ!', '#88c4f0');
        return true;
      }
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Спротив!', '#a8a298');
        pushBattleLog(battle, '◎ ' + target.name + ' опирався гіпнотичному погляду ' + caster.name + '.');
        return true;
      }
      shiftMorale(battle, target, -1, 'Гіпнотичний погляд вампіра');
      if (target.isBoss) {
        target.apPenaltyNextTurn = Math.max(target.apPenaltyNextTurn || 0, 2);
        if (hasUnitPerk(caster, 'vamp_mesmerize')) target.mesmerizeDefPenTurns = Math.max(target.mesmerizeDefPenTurns || 0, 2);
        addFloatText(target.col, target.row, 'БОС: -2 AP', '#d27df2');
        pushBattleLog(battle, '◎ Бос ' + target.name + ' встояв перед повним гіпнозом (-1 мораль, -2 AP).');
        return true;
      }
      target.apPenaltyNextTurn = Math.max(target.apPenaltyNextTurn || 0, 3);
      target.stunnedTurns = Math.max(target.stunnedTurns || 0, 1);
      if (hasUnitPerk(caster, 'vamp_mesmerize')) target.mesmerizeDefPenTurns = Math.max(target.mesmerizeDefPenTurns || 0, 2);
      addFloatText(target.col, target.row, 'ГІПНОЗ (-3 AP)', '#d27df2');
      pushBattleLog(battle, '◎ ' + caster.name + ' загіпнотизував ' + target.name + ' (-1 мораль, -3 AP).');
      return true;
    }

    // 9. Вовкулака: Розмах пазурами (2 передні гекси + кровотеча)
    if (sk === 'claw_swipe') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || !canMeleeReach(battle, caster, target, 1)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var ignClaw = hasUnitPerk(caster, 'wolf_rending_claws') ? 0.35 : 0;
      var adjTwo = [target];
      var secondTgt = battle.units.find(function (u) {
        return u.alive && !u.fled && u.isPlayerSide !== caster.isPlayerSide && u.uid !== target.uid &&
          canMeleeReach(battle, caster, u, 1) && hexDistance(target.col, target.row, u.col, u.row) === 1;
      });
      if (secondTgt) adjTwo.push(secondTgt);
      adjTwo.forEach(function (t2) {
        if (!rollSpecialHit(battle, caster, t2, sk)) {
          addFloatText(t2.col, t2.row, 'Ухилився!', '#a8a298');
          return;
        }
        applyDamageToTarget(state, battle, caster, t2, {
          isRanged: false,
          skillKey: 'claw_swipe',
          ignoreArmorPct: ignClaw,
          minDmg: Math.round(20 * lvlScale),
          maxDmg: Math.round(32 * lvlScale),
          weapon: { weaponClass: 'axe', armorMult: 0.9, pierce: 0.35 }
        }, false);
        if (t2.alive && !t2.isUndead) t2.bleedTurns = Math.max(t2.bleedTurns || 0, hasUnitPerk(caster, 'wolf_rending_claws') ? 4 : 2);
      });
      checkBattleEnd(state, battle);
      return true;
    }

    // 10. Вовкулака: Укус у горло (+50% крит по незахищеній голові/пошкодженій броні)
    if (sk === 'throat_bite') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || !canMeleeReach(battle, caster, target, 1)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '♞ ' + target.name + ' ухилився від укусу в горло ' + caster.name + '.');
        return true;
      }
      var unprot = (target.headArmor || 0) <= 10 || (target.bodyArmor || 0) < (target.maxBodyArmor || 1) * 0.6;
      var biteMult = (unprot ? 1.50 : 1.0) * lvlScale;
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: false,
        skillKey: 'throat_bite',
        ignoreArmorPct: unprot ? 0.45 : 0.15,
        minDmg: Math.round(28 * biteMult),
        maxDmg: Math.round(42 * biteMult),
        weapon: { weaponClass: 'greatsword', armorMult: 1.1, pierce: 0.4 }
      }, false);
      if (unprot) addFloatText(target.col, target.row, 'УКУС У ГОРЛО +50%!', '#ff4a38');
      checkBattleEnd(state, battle);
      return true;
    }

    // 11. Вовкулака: Хижий стрибок (до 3 гексів, оглушення + паніка)
    if (sk === 'predator_leap') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 3 || crossesClosedSiegeWall(battle, caster.col, target.col)) return false;
      var land = dist === 1
        ? (canMeleeReach(battle, caster, target, 1) ? { col: caster.col, row: caster.row } : null)
        : hexNeighbors(target.col, target.row).find(function (nb) {
            return canTeleportOrLeapTo(battle, caster, nb.col, nb.row) && canMeleeReach(battle, { col: nb.col, row: nb.row }, target, 1);
          });
      if (!land) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      caster.col = land.col;
      caster.row = land.row;
      caster.x = land.col;
      caster.y = land.row;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '♞ ' + caster.name + ' стрибнув до ' + target.name + ', але ціль уникла оглушення.');
        return true;
      }
      shiftMorale(battle, target, -1, 'Хижий стрибок вовкулаки');
      if (target.isBoss) {
        target.apPenaltyNextTurn = Math.max(target.apPenaltyNextTurn || 0, 2);
      } else {
        target.stunnedTurns = Math.max(target.stunnedTurns || 0, 1);
      }
      if (hasUnitPerk(caster, 'wolf_savage_leap')) {
        applyDamageToTarget(state, battle, caster, target, {
          isRanged: false,
          skillKey: 'predator_leap',
          minDmg: Math.round(10 * lvlScale),
          maxDmg: Math.round(16 * lvlScale),
          weapon: getUnitWeapon(caster)
        }, false);
        checkBattleEnd(state, battle);
      }
      addFloatText(target.col, target.row, target.isBoss ? 'СТРИБОК (-2 AP)' : 'СТРИБОК + СТАН!', '#e87846');
      pushBattleLog(battle, '♞ ' + caster.name + ' стрибнув до ' + target.name + (target.isBoss ? ' і похитнув боса!' : ' і оглушив ціль!'));
      return true;
    }

    // 12. Відьма: Одурманення
    if (sk === 'witch_charm') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 4 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      if (target.isBoss || target.specialClass === 'dhampir' || target.isZombie || target.isUndead) {
        addFloatText(target.col, target.row, target.isBoss ? 'ІМУНІТЕТ БОСА!' : 'ІМУНІТЕТ!', '#88c4f0');
        return true;
      }
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Спротив!', '#a8a298');
        pushBattleLog(battle, '✧ ' + target.name + ' опирався чарам одурманення ' + caster.name + '.');
        return true;
      }
      var hasPuppet = hasUnitPerk(caster, 'witch_puppet_master');
      target.charmedTurns = hasPuppet ? 2 : ((target.resolve || 50) < 60 ? 2 : 1);
      target.charmedPuppetBonus = Boolean(hasPuppet);
      if (hasUnitPerk(caster, 'witch_rot_touch') && target.charmedTurns > 0) {
        target.fragilityTurns = Math.max(target.fragilityTurns || 0, 2);
      }
      addFloatText(target.col, target.row, 'ОДУРМАНИЙ!', '#c06de0');
      pushBattleLog(battle, '✧ ' + caster.name + ' одурманила ' + target.name + ' (' + target.charmedTurns + ' хід битиме своїх)!');
      return true;
    }

    // 13. Відьма: Прокляття крихкості (-50% ефективності броні)
    if (sk === 'curse_fragility') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 4 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var hasHexM = hasUnitPerk(caster, 'witch_hex_master');
      target.fragilityTurns = hasHexM ? 3 : 2;
      target._fragilityHexAtkPen = Boolean(hasHexM);
      addFloatText(target.col, target.row, 'КРИХКА БРОНЯ!', '#b868e8');
      pushBattleLog(battle, '✧ ' + caster.name + ' наклала Прокляття крихкості на ' + target.name + ' (броня удвічі слабша).');
      return true;
    }

    // 14. Відьма: Трясовина (перетворює гекси в багнюку)
    if (sk === 'create_mire') {
      if (dist < 1 || dist > 4 || !isPassableHex(battle, col, row) || !hasLineOfSight(battle, caster.col, caster.row, col, row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var mireHexes = [{ col: col, row: row }].concat(hexNeighbors(col, row));
      mireHexes.forEach(function (hx) {
        if (hx.col < 0 || hx.col >= COLS || hx.row < 0 || hx.row >= ROWS) return;
        var curT = getHexTerrain(battle, hx.col, hx.row);
        if (curT.passable && !curT.isFortification) {
          battle.grid[hx.row * COLS + hx.col] = 'mud';
        }
      });
      battle._terrainCanvas = null;
      addFloatText(col, row, 'ТРЯСОВИНА!', '#7d9e58');
      pushBattleLog(battle, '❧ ' + caster.name + ' перетворила землю навколо (' + col + ',' + row + ') на багнисту трясовину!');
      return true;
    }

    // 15. Дампір: Освячене лезо / Срібний болт
    if (sk === 'consecrated_strike') {
      var wpC = getUnitWeapon(caster);
      var cRng = Math.max(1, wpC.range || 1);
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > cRng) return false;
      if (wpC.isRanged ? !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true) : !canMeleeReach(battle, caster, target, cRng)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '☩ Освячений удар ' + caster.name + ' пройшов повз ' + target.name + '.');
        return true;
      }
      var vsSuper = (target.isVampire || target.isUndead || target.isWerewolf || target.curse === 'vampire' || target.curse === 'werewolf') ? 1.40 : 1.0;
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: Boolean(wpC.isRanged),
        skillKey: 'consecrated_strike',
        minDmg: Math.round((wpC.minDmg || 18) * vsSuper),
        maxDmg: Math.round((wpC.maxDmg || 28) * vsSuper),
        weapon: wpC
      }, false);
      target.fireBlockedRegenTurns = Math.max(target.fireBlockedRegenTurns || 0, 3);
      var isWitchHunter = hasUnitPerk(caster, 'dhampir_witch_hunter');
      target.silencedTurns = Math.max(target.silencedTurns || 0, isWitchHunter ? 2 : 1);
      if (isWitchHunter) {
        target.shieldwall = false;
        target.spearwall = false;
        target.frenzyTurns = 0;
        target.rageInjectionTurns = 0;
        target.barkThornsTurns = 0;
        target.nightWingsTurns = 0;
        target.dreadAuraTurns = 0;
      }
      addFloatText(target.col, target.row, 'ОСВЯЧЕНО (НІМОТА)', '#88c4f0');
      pushBattleLog(battle, '☩ ' + caster.name + ' вразив ' + target.name + ' освяченою сталлю (німота на магію, блок регену).');
      checkBattleEnd(state, battle);
      return true;
    }

    // 16. Дампір: Залізний ланцюг
    if (sk === 'iron_chain') {
      var icRng = hasUnitPerk(caster, 'dhampir_iron_grip') ? 4 : 3;
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > icRng || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Промах!', '#a8a298');
        pushBattleLog(battle, '◆ ' + target.name + ' ухилився від ланцюга ' + caster.name + '.');
        return true;
      }
      target.nettedTurns = Math.max(target.nettedTurns || 0, 2);
      if (hasUnitPerk(caster, 'dhampir_iron_grip')) {
        applyDamageToTarget(state, battle, caster, target, { isRanged: true, skillKey: 'iron_chain', ignoreArmorPct: 0.5, minDmg: Math.round(10 * lvlScale), maxDmg: Math.round(15 * lvlScale), weapon: { weaponClass: 'mace', armorMult: 0.5, pierce: 0.6 } }, false);
      }
      addFloatText(target.col, target.row, 'ПРИКОВАНИЙ!', '#a8b8c8');
      pushBattleLog(battle, '◆ ' + caster.name + ' прикував ' + target.name + ' залізним ланцюгом на 2 ходи!');
      checkBattleEnd(state, battle);
      return true;
    }

    // 17. Лісовик: Коріння-пастки
    if (sk === 'root_snare') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 4 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '❧ ' + target.name + ' вирвався з коріння ' + caster.name + '.');
        return true;
      }
      target.nettedTurns = Math.max(target.nettedTurns || 0, 2);
      if (hasUnitPerk(caster, 'leshy_strangler')) {
        target.stranglerDefPenTurns = 2;
      }
      if (hasUnitPerk(caster, 'leshy_deep_roots')) {
        applyDamageToTarget(state, battle, caster, target, { isRanged: true, skillKey: 'root_snare', ignoreArmorPct: 0.4, minDmg: Math.round(8 * lvlScale), maxDmg: Math.round(12 * lvlScale), weapon: { weaponClass: 'polearm', armorMult: 0.4, pierce: 0.5 } }, false);
      }
      addFloatText(target.col, target.row, 'КОРІННЯ (ЗНЕРУХОМЛЕНО)!', '#5eb868');
      pushBattleLog(battle, '❧ ' + caster.name + ' обплутав ' + target.name + ' лісовим корінням на 2 ходи!');
      checkBattleEnd(state, battle);
      return true;
    }

    // 18. Чумний Лікар: Ін'єкція сказу
    if (sk === 'rage_injection') {
      if (!target || !target.alive || target.isPlayerSide !== caster.isPlayerSide || dist > 2) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      battle.selectedSkillKey = null;
      var pure = hasUnitPerk(caster, 'pd_pure_serum');
      target.rageInjectionTurns = 2;
      target.rageCrashPending = true;
      target.rageFatPen = pure ? 12 : 25;
      target.rageHpPen = pure ? 4 : 10;
      target.ap = Math.min(target.apMax + 2, target.ap + 2);
      if (hasUnitPerk(caster, 'pd_adrenaline_rush') && target.moraleLevel < 3) {
        target.moraleLevel = 3;
      }
      addFloatText(target.col, target.row, 'СКАЗ (+30% ШКОДА, +2 AP)', '#58c98f');
      pushBattleLog(battle, '✧ ' + caster.name + ' вколов ' + target.name + ' сироватку сказу (+30% урону, +2 AP на 2 ходи).');
      return true;
    }

    // 19. Чумний Лікар: Чумна бомба
    if (sk === 'plague_bomb') {
      if (dist < 1 || dist > 4 || !isPassableHex(battle, col, row) || !hasLineOfSight(battle, caster.col, caster.row, col, row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var hasVirulentCloud = hasUnitPerk(caster, 'pd_virulent_cloud');
      var gasHexes = [{ col: col, row: row }];
      if (hasVirulentCloud) gasHexes = gasHexes.concat(hexNeighbors(col, row));
      var hasPotentToxin = hasUnitPerk(caster, 'pd_potent_toxin');
      gasHexes.forEach(function (gh) {
        var gu = getUnitAt(battle, gh.col, gh.row);
        spawnSmokeBlast(gh.col, gh.row, 6, 'rgba(88, 201, 143, 0.78)');
        if (gu && gu.alive && !gu.isUndead && !gu.isZombie) {
          if (hasVirulentCloud && gu.isPlayerSide === caster.isPlayerSide) {
            return;
          }
          if (gu.specialClass === 'plague_doctor' && hasUnitPerk(gu, 'pd_masked_resilience')) {
            addFloatText(gu.col, gu.row, 'МАСКА (ІМУНІТЕТ)', '#58c98f');
            return;
          }
          applyDamageToTarget(state, battle, caster, gu, {
            isRanged: true,
            skillKey: 'plague_bomb',
            ignoreArmorPct: 0.90,
            minDmg: Math.round(12 * lvlScale),
            maxDmg: Math.round(18 * lvlScale),
            weapon: { weaponClass: 'dagger', armorMult: 0.1, pierce: 0.9 }
          }, false);
          if (gu.alive) {
            gu.poisonTurns = Math.max(gu.poisonTurns || 0, 2);
            if (hasPotentToxin) {
              gu._potentPoison = true;
              gu.bodyArmor = Math.max(0, (gu.bodyArmor || 0) - 10);
            }
          }
        }
      });
      pushBattleLog(battle, '◆ ' + caster.name + ' кинув Чумну бомбу в обхід важких лат!');
      checkBattleEnd(state, battle);
      return true;
    }

    // 20. Чумний Лікар: Польова хірургія
    if (sk === 'field_surgery') {
      if (!target || !target.alive || target.isPlayerSide !== caster.isPlayerSide || dist > 1) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var hasMasterSurg = hasUnitPerk(caster, 'pd_master_surgeon');
      var healS = hasMasterSurg ? 20 : 12;
      target.hp = Math.min(target.maxHp, target.hp + healS);
      if (hasMasterSurg) {
        target.bleedTurns = 0;
        target.poisonTurns = 0;
      }
      var curedMsg = '';
      if (Array.isArray(target.injuries) && target.injuries.length > 0) {
        var curedId = target.injuries.pop();
        if (state && target.sourceId && DG.Roster && DG.Roster.findFighterInWarband) {
          var rf = DG.Roster.findFighterInWarband(state, target.sourceId);
          if (rf && rf.fighter && Array.isArray(rf.fighter.injuries)) {
            rf.fighter.injuries = rf.fighter.injuries.filter(function (id) { return id !== curedId; });
          }
          if (rf && rf.fighter && rf.fighter.charId && state.characters && state.characters[rf.fighter.charId] && Array.isArray(state.characters[rf.fighter.charId].injuries)) {
            state.characters[rf.fighter.charId].injuries = state.characters[rf.fighter.charId].injuries.filter(function (id) { return id !== curedId; });
          }
        }
        curedMsg = ' (зцілено свіжу травму!)';
      }
      addFloatText(target.col, target.row, 'ХІРУРГІЯ +' + healS + ' HP', '#79db94');
      pushBattleLog(battle, '✚ ' + caster.name + ' провів польову операцію ' + target.name + ' (+' + healS + ' HP)' + curedMsg + '.');
      return true;
    }

    // 21. Дампір: Срібний постріл (дальній срібний постріл на 4 гекси)
    if (sk === 'silver_bolt_snap') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 4 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Промах!', '#a8a298');
        pushBattleLog(battle, '† Срібний болт ' + caster.name + ' пролетів повз ' + target.name + '.');
        return true;
      }
      var sbSup = ((target.isVampire || target.isUndead || target.isWerewolf || target.curse === 'vampire' || target.curse === 'werewolf') ? 1.50 : 1.0) * lvlScale;
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: true,
        skillKey: 'silver_bolt_snap',
        minDmg: Math.round(18 * sbSup),
        maxDmg: Math.round(27 * sbSup),
        weapon: { weaponClass: 'crossbow', isSilver: true, armorMult: 0.75, pierce: 0.35 }
      }, false);
      checkBattleEnd(state, battle);
      return true;
    }

    // 22. Проклятий Лицар: Пекельний розруб (б'є 2 цілей і ремонтує лати)
    if (sk === 'hellfire_cleave') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || !canMeleeReach(battle, caster, target, 1)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var cleaveTargets = [target];
      var secEnemy = hexNeighbors(caster.col, caster.row).map(function (nb) {
        return getUnitAt(battle, nb.col, nb.row);
      }).find(function (u2) {
        return u2 && u2.alive && u2.isPlayerSide !== caster.isPlayerSide && u2.uid !== target.uid && canMeleeReach(battle, caster, u2, 1);
      });
      if (secEnemy) cleaveTargets.push(secEnemy);
      var wpCleave = getUnitWeapon(caster);
      cleaveTargets.forEach(function (ct) {
        if (!rollSpecialHit(battle, caster, ct, sk)) {
          addFloatText(ct.col, ct.row, 'Ухилився!', '#a8a298');
          return;
        }
        applyDamageToTarget(state, battle, caster, ct, {
          isRanged: false,
          skillKey: 'hellfire_cleave',
          minDmg: Math.round((wpCleave.minDmg || 22) * 1.25),
          maxDmg: Math.round((wpCleave.maxDmg || 34) * 1.25),
          weapon: wpCleave
        }, false);
        caster.bodyArmor = Math.min(caster.maxBodyArmor || 200, (caster.bodyArmor || 0) + 12);
        caster.headArmor = Math.min(caster.maxHeadArmor || 140, (caster.headArmor || 0) + 6);
      });
      pushBattleLog(battle, '⚑ ' + caster.name + ' завдав Пекельного розрубу, відновивши броню кров\'ю!');
      checkBattleEnd(state, battle);
      return true;
    }

    // 23. Проклятий Лицар: Жах Проклятих Лат (миттєва аура)
    if (sk === 'dread_aura') {
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      caster.dreadAuraTurns = 1;
      battle.selectedSkillKey = null;
      (battle.units || []).forEach(function (en) {
        if (en.alive && !en.fled && en.isPlayerSide !== caster.isPlayerSide && !en.isZombie && en.specialClass !== 'dhampir' && hexDistance(caster.col, caster.row, en.col, en.row) <= 2) {
          shiftMorale(battle, en, -1, 'Жах Проклятих Лат');
        }
      });
      addFloatText(caster.col, caster.row, 'ЖАХ ЛАТ! +15 Зах', '#ff5438');
      pushBattleLog(battle, '⚑ ' + caster.name + ' пробудив Жах Проклятих Лат (+15 Захисту, страх ворогів)!');
      return true;
    }

    // 24. Лісовик: Панцир Кори (лікування + обмежена бонусна броня + шипи)
    if (sk === 'bark_shield') {
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      setSkillCooldown(caster, sk);
      if (caster._baseMaxBodyArmor == null) caster._baseMaxBodyArmor = caster.maxBodyArmor || 45;
      var barkCap = caster._baseMaxBodyArmor + 90;
      caster.hp = Math.min(caster.maxHp, caster.hp + 15);
      caster.bodyArmor = Math.min(barkCap, (caster.bodyArmor || 0) + 45);
      caster.maxBodyArmor = Math.min(barkCap, Math.max(caster.maxBodyArmor || 45, caster.bodyArmor));
      caster.barkThornsTurns = 2;
      battle.selectedSkillKey = null;
      addFloatText(caster.col, caster.row, '+15 HP +45 КОРА', '#73db7c');
      pushBattleLog(battle, '❧ ' + caster.name + ' вкрився Панциром Кори (+15 HP, до +45 Броні та шипи на 2 ходи)!');
      return true;
    }

    // 25. Лісовик: Залп колючок (пробивний дальній удар по 2 цілях)
    if (sk === 'thorn_volley') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 1 || dist > 4 || !hasLineOfSight(battle, caster.col, caster.row, target.col, target.row, true)) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      var tvList = [target];
      var tvAdj = hexNeighbors(target.col, target.row).map(function (nb) { return getUnitAt(battle, nb.col, nb.row); }).find(function (u2) {
        return u2 && u2.alive && u2.isPlayerSide !== caster.isPlayerSide && u2.uid !== target.uid;
      });
      if (tvAdj) tvList.push(tvAdj);
      tvList.forEach(function (vt) {
        if (!rollSpecialHit(battle, caster, vt, sk)) {
          addFloatText(vt.col, vt.row, 'Промах!', '#a8a298');
          return;
        }
        applyDamageToTarget(state, battle, caster, vt, {
          isRanged: true,
          skillKey: 'thorn_volley',
          ignoreArmorPct: 0.45,
          minDmg: Math.round(16 * lvlScale),
          maxDmg: Math.round(24 * lvlScale),
          weapon: { weaponClass: 'polearm', armorMult: 0.55, pierce: 0.5 }
        }, false);
        if (vt.alive && !vt.isUndead) vt.bleedTurns = Math.max(vt.bleedTurns || 0, 2);
      });
      pushBattleLog(battle, '❧ ' + caster.name + ' випустив Залп колючок по ворогах!');
      checkBattleEnd(state, battle);
      return true;
    }

    // 26. Ульфхеднар: Наскок Вовка (стрибок до ворога, збиває щити, +2 AP за вбивство)
    if (sk === 'wolf_frenzy_charge') {
      if (!target || !target.alive || target.isPlayerSide === caster.isPlayerSide || dist < 2 || dist > 3 || crossesClosedSiegeWall(battle, caster.col, target.col)) return false;
      var landHex = hexNeighbors(target.col, target.row).find(function (nb) {
        return canTeleportOrLeapTo(battle, caster, nb.col, nb.row) && canMeleeReach(battle, { col: nb.col, row: nb.row }, target, 1);
      });
      if (!landHex) return false;
      caster.ap -= apCost;
      caster.fatigue = Math.min(caster.maxFatigue, (caster.fatigue || 0) + fatCost);
      battle.selectedSkillKey = null;
      caster.col = landHex.col;
      caster.row = landHex.row;
      caster.x = landHex.col;
      caster.y = landHex.row;
      if (!rollSpecialHit(battle, caster, target, sk)) {
        addFloatText(target.col, target.row, 'Ухилився!', '#a8a298');
        pushBattleLog(battle, '♞ ' + target.name + ' ухилився від Наскоку Вовка ' + caster.name + '.');
        return true;
      }
      target.shieldwall = false;
      var wpU = getUnitWeapon(caster);
      applyDamageToTarget(state, battle, caster, target, {
        isRanged: false,
        skillKey: 'wolf_frenzy_charge',
        minDmg: Math.round((wpU.minDmg || 20) * 1.30),
        maxDmg: Math.round((wpU.maxDmg || 34) * 1.30),
        weapon: wpU
      }, false);
      if (!target.alive) {
        caster.ap = Math.min(caster.apMax, caster.ap + 2);
        addFloatText(caster.col, caster.row, '+2 AP', '#ffd466');
      }
      checkBattleEnd(state, battle);
      return true;
    }

    return false;
  }

  function reloadWeapon(battle, unit) {
    if (!battle || !unit || !unit.alive) return false;
    var weapon = DG.Data.ITEMS[unit.weaponId];
    if (!weapon || !weapon.needsReload || unit.loaded) return false;
    var apCost = weapon.reloadAp || 4;
    var fatCost = weapon.reloadFat || 14;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    unit.ap -= apCost;
    unit.fatigue += fatCost;
    unit.loaded = true;
    addFloatText(unit.col, unit.row, 'Перезаряджено!', '#9cd0f5');
    pushBattleLog(battle, unit.name + ' перезарядив «' + weapon.name + '».');
    return true;
  }

  function activateShieldwall(battle, unit) {
    if (!battle || !unit || !unit.shieldId || unit.shieldwall) return false;
    var apCost = 4;
    var fatCost = 14;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    unit.ap -= apCost;
    unit.fatigue += fatCost;
    unit.shieldwall = true;
    if (DG.Audio) DG.Audio.playSfx('shield');
    addFloatText(unit.col, unit.row, 'Стіна щитів!', '#7fb4e8');
    pushBattleLog(battle, unit.name + ' підняв щит у захисну стійку.');
    return true;
  }

  function activateSpearwall(battle, unit) {
    if (!battle || !unit || !unit.alive || unit.spearwall) return false;
    var wp = getUnitWeapon(unit);
    if (!wp || (wp.weaponClass !== 'spear' && wp.id !== 'pike_lance' && wp.visual !== 'spear')) return false;
    var apCost = 4;
    var fatCost = 16;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    unit.ap -= apCost;
    unit.fatigue += fatCost;
    unit.spearwall = true;
    if (DG.Audio) DG.Audio.playSfx('shield');
    addFloatText(unit.col, unit.row, 'Стіна списів!', '#ffd466');
    pushBattleLog(battle, unit.name + ' виставив Стіну списів на всі сусідні клітинки.');
    return true;
  }

  function executeRoundSwing(state, battle, attacker) {
    if (!battle || !attacker || !attacker.alive) return false;
    var wp = getUnitWeapon(attacker);
    if (!wp || (wp.weaponClass !== 'greatsword' && wp.weaponClass !== 'greataxe')) return false;
    var apCost = 6;
    var fatCost = 26;
    if (attacker.ap < apCost || (attacker.fatigue + fatCost > attacker.maxFatigue)) return false;

    attacker.ap -= apCost;
    attacker.fatigue += fatCost;
    battle.selectedSkillKey = null;

    var center = hexToPixel(attacker.col, attacker.row);
    swingArcs.push({ x: center.x, y: center.y - 6, r: HEX_R * 1.38, life: 0.36, maxLife: 0.36 });
    if (DG.Audio) DG.Audio.playSfx('sword');
    addFloatText(attacker.col, attacker.row, 'ВИХОР!', '#ffd466');

    var safeAllies = hasUnitPerk(attacker, 'weapon_mastery');
    var adj = hexNeighbors(attacker.col, attacker.row);
    var hits = 0;
    adj.forEach(function (hx) {
      var u = getUnitAt(battle, hx.col, hx.row);
      if (!u || !u.alive || u.fled) return;
      if (u.isPlayerSide === attacker.isPlayerSide) {
        if (safeAllies) return;
        var aPreview = {
          isRanged: false,
          skillKey: 'round_swing',
          minDmg: Math.round((wp.minDmg || 24) * 0.6),
          maxDmg: Math.round((wp.maxDmg || 38) * 0.6),
          weapon: wp
        };
        if (Math.random() * 100 <= 55) {
          applyDamageToTarget(state || null, battle, attacker, u, aPreview, false);
          hits += 1;
        }
        return;
      }
      var ePrev = getMeleePreview(battle, attacker, u, 'attack');
      if (!ePrev) return;
      var hc = Math.max(15, ePrev.hitChance - 5);
      var sPreview = {
        isRanged: false,
        skillKey: 'round_swing',
        minDmg: Math.round((wp.minDmg || 30) * 0.92),
        maxDmg: Math.round((wp.maxDmg || 48) * 0.92),
        weapon: wp
      };
      if (Math.random() * 100 <= hc) {
        applyDamageToTarget(state || null, battle, attacker, u, sPreview, false);
        hits += 1;
      } else {
        addFloatText(u.col, u.row, 'Ухилився', '#a8a298');
      }
    });
    pushBattleLog(battle, attacker.name + ' розкрутив «Вихор» (влучань: ' + hits + ')!');
    checkBattleEnd(state || null, battle);
    return true;
  }

  function activateRallyBanner(battle, unit) {
    if (!battle || !unit || !unit.alive) return false;
    var sh = unit.shieldId && DG.Data.ITEMS[unit.shieldId];
    if (!sh || !sh.isBanner) return false;
    var apCost = 5;
    var fatCost = 22;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    unit.ap -= apCost;
    unit.fatigue += fatCost;
    var radius = sh.bannerRadius || 4;
    var rallied = 0;
    battle.units.forEach(function (u) {
      if (!u.alive || u.fled || u.isPlayerSide !== unit.isPlayerSide) return;
      if (hexDistance(unit.col, unit.row, u.col, u.row) <= radius) {
        var nextMorale = u.moraleLevel === 0 ? 2 : Math.min(4, u.moraleLevel + 1);
        if (nextMorale !== u.moraleLevel) {
          u.moraleLevel = nextMorale;
          addFloatText(u.col, u.row, MORALE_LABELS[u.moraleLevel] + '!', '#69b870');
          rallied += 1;
        }
      }
    });
    if (DG.Audio) DG.Audio.playSfx('coins');
    addFloatText(unit.col, unit.row, 'За Прапор Роду!', '#f0d48f');
    pushBattleLog(battle, unit.name + ' високо підняв Бойовий прапор (підбадьорено бійців: ' + rallied + ')!');
    return true;
  }

  function activateRecover(battle, unit) {
    if (!battle || !unit || !hasUnitPerk(unit, 'recover')) return false;
    if (unit.ap < 9 || unit.fatigue <= 0) return false;
    unit.ap = 0;
    var healedFat = Math.max(10, Math.round(unit.fatigue * 0.5));
    unit.fatigue = Math.max(0, unit.fatigue - healedFat);
    addFloatText(unit.col, unit.row, '-' + healedFat + ' Втоми', '#74d6cf');
    pushBattleLog(battle, unit.name + ' перевів подих (-' + healedFat + ' Втоми).');
    return true;
  }

  function swapBagItem(battle, unit, bagSlot) {
    if (!battle || !unit || !unit.equipment) return false;
    if (bagSlot !== 'bag1' && bagSlot !== 'bag2' && bagSlot !== 'bag3' && bagSlot !== 'bag4') return false;
    var bagItemId = unit.equipment[bagSlot];
    if (!bagItemId || !DG.Data.ITEMS[bagItemId]) return false;

    var apCost = hasUnitPerk(unit, 'fast_hands') ? 0 : 4;
    if (unit.ap < apCost) return false;

    var item = DG.Data.ITEMS[bagItemId];
    if (item.slot === 'weapon') {
      var bags = ['bag1', 'bag2', 'bag3', 'bag4'];
      if (item.twoHanded && unit.shieldId) {
        var freeForShield = bags.find(function (b) { return b !== bagSlot && !unit.equipment[b]; });
        if (!freeForShield) return false;
      }
      unit._bagLoaded = unit._bagLoaded || {};
      var prevW = unit.weaponId;
      if (prevW) unit._bagLoaded[prevW] = Boolean(unit.loaded);
      unit.weaponId = bagItemId;
      unit.equipment.weapon = bagItemId;
      unit.equipment[bagSlot] = prevW;
      unit.loaded = (bagItemId in unit._bagLoaded) ? Boolean(unit._bagLoaded[bagItemId]) : true;
      if (item.twoHanded && unit.shieldId) {
        var freeSlot = bags.find(function (b) { return !unit.equipment[b]; });
        if (freeSlot) {
          unit.equipment[freeSlot] = unit.shieldId;
        }
        var sh = DG.Data.ITEMS[unit.shieldId];
        if (sh) {
          var sDef = hasUnitPerk(unit, 'shield_expert') ? Math.round(sh.defBonus * 1.25) : sh.defBonus;
          unit.meleeDef = Math.max(0, unit.meleeDef - sDef);
          unit.rangedDef = Math.max(0, unit.rangedDef - sDef);
        }
        unit.shieldId = null;
        unit.equipment.shield = null;
      }
    } else if (item.slot === 'shield') {
      var curW = DG.Data.ITEMS[unit.weaponId];
      if (curW && curW.twoHanded) return false;
      var prevS = unit.shieldId;
      if (prevS && DG.Data.ITEMS[prevS]) {
        var oldDef = hasUnitPerk(unit, 'shield_expert') ? Math.round(DG.Data.ITEMS[prevS].defBonus * 1.25) : DG.Data.ITEMS[prevS].defBonus;
        unit.meleeDef = Math.max(0, unit.meleeDef - oldDef);
        unit.rangedDef = Math.max(0, unit.rangedDef - oldDef);
      }
      unit.shieldId = bagItemId;
      unit.equipment.shield = bagItemId;
      unit.equipment[bagSlot] = prevS;
      var newDef = hasUnitPerk(unit, 'shield_expert') ? Math.round(item.defBonus * 1.25) : item.defBonus;
      unit.meleeDef += newDef;
      unit.rangedDef += newDef;
    } else {
      return false;
    }

    unit.ap -= apCost;
    addFloatText(unit.col, unit.row, item.name, '#e5c37b');
    pushBattleLog(battle, unit.name + ' дістав «' + item.name + '» (' + apCost + ' AP).');
    return true;
  }

  function executeRotationSwap(state, battle, unit, targetAlly) {
    if (!battle || !unit || !targetAlly || !unit.alive || !targetAlly.alive) return false;
    if (!hasUnitPerk(unit, 'rotation')) return false;
    if (unit.uid === targetAlly.uid || unit.isPlayerSide !== targetAlly.isPlayerSide) return false;
    if ((unit.nettedTurns || 0) > 0 || (targetAlly.nettedTurns || 0) > 0) return false;
    if (hexDistance(unit.col, unit.row, targetAlly.col, targetAlly.row) !== 1) return false;
    var apCost = 3;
    var fatCost = 15;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;

    unit.ap -= apCost;
    unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
    var uc = unit.col;
    var ur = unit.row;
    unit.col = targetAlly.col;
    unit.row = targetAlly.row;
    unit.x = unit.col;
    unit.y = unit.row;
    targetAlly.col = uc;
    targetAlly.row = ur;
    targetAlly.x = uc;
    targetAlly.y = ur;
    battle.selectedSkillKey = null;

    if (DG.Audio) DG.Audio.playSfx('shield');
    addFloatText(unit.col, unit.row, 'Ротація!', '#7be0f5');
    addFloatText(targetAlly.col, targetAlly.row, 'Ротація!', '#7be0f5');
    pushBattleLog(battle, '↻ ' + unit.name + ' та ' + targetAlly.name + ' помінялися позиціями без перехоплення (Ротація).');

    if (state && DG.Roster && DG.Roster.addBondProgress && unit.sourceId && targetAlly.sourceId) {
      DG.Roster.addBondProgress(state, unit.sourceId, targetAlly.sourceId, 2);
    }
    return true;
  }

  function useConsumableOnHex(state, battle, unit, bagSlot, col, row) {
    if (!battle || !unit || !unit.alive || !unit.equipment) return false;
    var itemId = unit.equipment[bagSlot];
    var bItem = itemId && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
    if (!bItem || !bItem.isConsumable) return false;
    var apCost = bItem.apCost || 4;
    var fatCost = bItem.fatCost || 12;
    if (unit.ap < apCost || (unit.fatigue + fatCost > unit.maxFatigue)) return false;
    var dist = hexDistance(unit.col, unit.row, col, row);
    if (dist > (bItem.range || 1)) return false;
    if (bItem.consumableKind !== 'bandage' && bItem.consumableKind !== 'witch_elixir' && bItem.consumableKind !== 'alchemical_stim' && dist < 1) return false;

    var kind = bItem.consumableKind;
    if (kind !== 'bandage' && kind !== 'witch_elixir' && kind !== 'alchemical_stim' && dist > 1 && !hasLineOfSight(battle, unit.col, unit.row, col, row, true)) {
      return false;
    }
    var pdBoost = (state && state.originId === 'plague_doctor') ? 1.25 : 1.0;
    if (kind === 'net') {
      var tgt = getUnitAt(battle, col, row);
      if (!tgt || !tgt.alive || tgt.isPlayerSide === unit.isPlayerSide) return false;
      unit.ap -= apCost;
      unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;
      tgt.nettedTurns = pdBoost > 1 ? 3 : 2;
      if (DG.Audio) DG.Audio.playSfx('shield');
      addFloatText(tgt.col, tgt.row, 'У СІТЦІ!', '#f2c063');
      pushBattleLog(battle, '✧ ' + unit.name + ' обплутав ' + tgt.name + ' ловчою сіткою (знерухомлений, -20 Захисту)!');
      return true;
    }

    if (kind === 'bandage') {
      var ally = getUnitAt(battle, col, row);
      if (!ally || !ally.alive || ally.isPlayerSide !== unit.isPlayerSide) return false;
      unit.ap -= apCost;
      unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;
      var hadBleed = (ally.bleedTurns || 0) > 0;
      ally.bleedTurns = 0;
      var healed = Math.min(ally.maxHp - ally.hp, Math.round(6 * pdBoost));
      ally.hp += healed;
      if (DG.Audio) DG.Audio.playSfx('click');
      addFloatText(ally.col, ally.row, (hadBleed ? 'Перев\'язано +' : '+') + healed + ' HP', '#79db94');
      pushBattleLog(battle, '✚ ' + unit.name + ' використав бинти на ' + ally.name + ' (знято кровотечу, +' + healed + ' HP).');
      if (state && DG.Roster && DG.Roster.addBondProgress && unit.sourceId && ally.sourceId && unit.sourceId !== ally.sourceId) {
        DG.Roster.addBondProgress(state, unit.sourceId, ally.sourceId, 2);
      }
      return true;
    }

    if (kind === 'witch_elixir') {
      var elixTgt = getUnitAt(battle, col, row);
      if (!elixTgt || !elixTgt.alive || elixTgt.isPlayerSide !== unit.isPlayerSide) return false;
      unit.ap -= apCost;
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;
      elixTgt.bleedTurns = 0;
      elixTgt.poisonTurns = 0;
      var healElix = Math.min(elixTgt.maxHp - elixTgt.hp, Math.round(18 * pdBoost));
      elixTgt.hp += healElix;
      elixTgt.fatigue = Math.max(0, (elixTgt.fatigue || 0) - 15);
      addFloatText(elixTgt.col, elixTgt.row, 'Еліксир +' + healElix + ' HP', '#b868e8');
      pushBattleLog(battle, '✧ ' + unit.name + ' застосував Відьомський еліксир на ' + elixTgt.name + ' (+' + healElix + ' HP, -15 Втоми).');
      return true;
    }

    if (kind === 'alchemical_stim') {
      var stTgt = getUnitAt(battle, col, row);
      if (!stTgt || !stTgt.alive || stTgt.isPlayerSide !== unit.isPlayerSide) return false;
      unit.ap -= apCost;
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;
      stTgt.ap = Math.min(12, stTgt.ap + Math.round(3 * pdBoost));
      stTgt.frenzyTurns = Math.max(stTgt.frenzyTurns || 0, 2);
      addFloatText(stTgt.col, stTgt.row, 'МУТАГЕН (+AP / ШАЛ)!', '#58c98f');
      pushBattleLog(battle, '✧ ' + unit.name + ' ввів Алхімічний стимулятор ' + stTgt.name + ' (+AP, +25% шкоди на 2 ходи).');
      return true;
    }

    if (kind === 'cursed_poison_vial' || kind === 'plague_vial') {
      var pTgt = getUnitAt(battle, col, row);
      if (!pTgt || !pTgt.alive || pTgt.isPlayerSide === unit.isPlayerSide) return false;
      unit.ap -= apCost;
      unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;
      var pTurns = pdBoost > 1 ? 4 : 3;
      var vialPotent = hasUnitPerk(unit, 'pd_potent_toxin');
      var applyPoisonToVialTgt = function (pt) {
        if (!pt || !pt.alive || pt.isUndead || pt.isZombie) return;
        if (pt.specialClass === 'plague_doctor' && hasUnitPerk(pt, 'pd_masked_resilience')) {
          addFloatText(pt.col, pt.row, 'МАСКА (ІМУНІТЕТ)', '#58c98f');
          return;
        }
        pt.poisonTurns = Math.max(pt.poisonTurns || 0, pTurns);
        if (vialPotent) {
          pt._potentPoison = true;
          pt.bodyArmor = Math.max(0, (pt.bodyArmor || 0) - 10);
        }
      };
      applyPoisonToVialTgt(pTgt);
      if (kind === 'cursed_poison_vial') {
        pTgt.fragilityTurns = Math.max(pTgt.fragilityTurns || 0, 2);
        addFloatText(pTgt.col, pTgt.row, 'ОТРУТА + КРИХКІСТЬ!', '#b868e8');
        pushBattleLog(battle, '† ' + unit.name + ' вразив ' + pTgt.name + ' Проклятою отрутою (-50% броні, отрута)!');
      } else {
        hexNeighbors(col, row).forEach(function (nb) {
          var adjU = getUnitAt(battle, nb.col, nb.row);
          if (adjU && adjU.alive && adjU.isPlayerSide !== unit.isPlayerSide) {
            applyPoisonToVialTgt(adjU);
            addFloatText(adjU.col, adjU.row, 'Чума!', '#58c98f');
          }
        });
        addFloatText(pTgt.col, pTgt.row, 'ЧУМНА СКЛЯНКА!', '#58c98f');
        pushBattleLog(battle, '◆ ' + unit.name + ' розбив Чумну склянку — вороги охоплені чумною отрутою!');
      }
      return true;
    }

    if (bItem.isCompanionItem || kind === 'war_hound') {
      return releaseCompanionOnHex(state, battle, unit, bagSlot, col, row);
    }

    if (kind === 'fire_pot' || kind === 'smoke_bomb') {
      if (!isPassableHex(battle, col, row)) return false;
      unit.ap -= apCost;
      unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
      unit.equipment[bagSlot] = null;
      battle.selectedSkillKey = null;

      var affected = [{ col: col, row: row }];
      var neigh = hexNeighbors(col, row).filter(function (nb) { return isPassableHex(battle, nb.col, nb.row); });
      for (var i = 0; i < Math.min(2, neigh.length); i++) affected.push(neigh[i]);

      if (kind === 'fire_pot') {
        var fBurn = Math.round(8 * pdBoost);
        affected.forEach(function (hx) {
          addHexEffect(battle, hx.col, hx.row, 'fire', pdBoost > 1 ? 4 : 3);
          spawnSmokeBlast(hx.col, hx.row, 6, 'rgba(255, 130, 42, 0.85)');
          var uOn = getUnitAt(battle, hx.col, hx.row);
          if (uOn) applyFireBurnToUnit(state, battle, uOn, fBurn);
        });
        if (DG.Audio) DG.Audio.playSfx('hurt');
        addFloatText(col, row, 'ПОЛУМ\'Я!', '#ff7a32');
        pushBattleLog(battle, '⚑ ' + unit.name + ' кинув Вогняний горщик — полум\'я охопило 3 гекси!');
        checkBattleEnd(state, battle);
        return true;
      } else {
        affected.forEach(function (hx) {
          addHexEffect(battle, hx.col, hx.row, 'smoke', pdBoost > 1 ? 3 : 2);
          spawnSmokeBlast(hx.col, hx.row, 7, 'rgba(180, 186, 196, 0.78)');
        });
        if (DG.Audio) DG.Audio.playSfx('arrow');
        addFloatText(col, row, 'ДИМОВА ЗАВІСА!', '#cfd6e0');
        pushBattleLog(battle, '✧ ' + unit.name + ' кинув Димову бомбу (-35% стрільбі, безпечний відхід з-під ворога)!');
        return true;
      }
    }
    return false;
  }

  function findCompanionSlotForUnit(unit, explicitSlot) {
    if (!unit || !unit.equipment) return null;
    if (explicitSlot && explicitSlot.indexOf('release_companion:') === 0) {
      explicitSlot = explicitSlot.split(':')[1];
    }
    if (explicitSlot && explicitSlot !== 'release_companion') {
      var exId = unit.equipment[explicitSlot];
      var exIt = exId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[exId] : null;
      if (exIt && exIt.isCompanionItem && !(unit._releasedCompanionSlots && unit._releasedCompanionSlots[explicitSlot])) {
        return explicitSlot;
      }
    }
    var slots = ['accessory', 'bag1', 'bag2', 'bag3', 'bag4'];
    for (var i = 0; i < slots.length; i++) {
      var sl = slots[i];
      if (unit._releasedCompanionSlots && unit._releasedCompanionSlots[sl]) continue;
      var id = unit.equipment[sl];
      var it = id && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[id] : null;
      if (it && it.isCompanionItem) return sl;
    }
    return null;
  }

  function releaseCompanionOnHex(state, battle, unit, slotOrCol, colOrRow, maybeRow) {
    if (!battle || !unit || !unit.alive || battle.status !== 'active' || !unit.equipment) return false;
    var slotName = (typeof slotOrCol === 'number') ? null : slotOrCol;
    var col = (typeof slotOrCol === 'number') ? slotOrCol : colOrRow;
    var row = (typeof slotOrCol === 'number') ? colOrRow : maybeRow;

    var resolvedSlot = findCompanionSlotForUnit(unit, slotName);
    if (!resolvedSlot) return false;
    var itemId = unit.equipment[resolvedSlot];
    var bItem = DG.Data.ITEMS[itemId];
    if (!bItem || !bItem.isCompanionItem) return false;

    var apCost = bItem.apCost || 3;
    var fatCost = bItem.fatCost != null ? bItem.fatCost : 10;
    if (unit.ap < apCost || (unit.fatigue || 0) + fatCost > unit.maxFatigue) return false;
    if (typeof col !== 'number' || typeof row !== 'number') return false;
    if (hexDistance(unit.col, unit.row, col, row) !== 1) return false;
    if (!isPassableHex(battle, col, row) || getUnitAt(battle, col, row)) return false;
    if (crossesClosedSiegeWall(battle, unit.col, col)) return false;

    var compType = bItem.companionType || bItem.id;
    var tpl = (DG.Data.COMPANION_TEMPLATES && DG.Data.COMPANION_TEMPLATES[compType]) ||
      (DG.Data.COMPANION_TEMPLATES && DG.Data.COMPANION_TEMPLATES.war_hound);
    if (!tpl) return false;

    unit.ap -= apCost;
    unit.fatigue = Math.min(unit.maxFatigue, (unit.fatigue || 0) + fatCost);
    unit._releasedCompanionSlots = unit._releasedCompanionSlots || {};
    unit._releasedCompanionSlots[resolvedSlot] = true;
    unit._releasedInCombatBySlot = unit._releasedInCombatBySlot || {};
    unit._releasedInCombatBySlot[resolvedSlot] = true;
    unit.releasedInCombat = true;
    battle.selectedSkillKey = null;

    var natWeapon = {
      id: 'comp_natural_' + compType,
      name: tpl.name,
      slot: 'weapon',
      weaponClass: tpl.isRanged ? 'bow' : 'dagger',
      minDmg: tpl.minDmg || 14,
      maxDmg: tpl.maxDmg || 22,
      armorMult: tpl.armorMult || 0.70,
      pierce: tpl.pierce || 0.35,
      apCost: tpl.attackAp || 4,
      fatCost: tpl.attackFat || 10,
      isRanged: Boolean(tpl.isRanged),
      allowInMelee: Boolean(tpl.isRanged),
      range: tpl.range || 1,
      projectileKind: tpl.poisonTurns ? 'poison' : null,
      isSilver: Boolean(tpl.isSilver),
      hitBonus: 6,
      isNatural: true
    };

    var compUid = 'comp_' + compType + '_' + Date.now() + '_' + battle.units.length;
    var compUnit = {
      uid: compUid,
      id: compUid,
      sourceId: null,
      ownerUnitId: unit.sourceId || unit.uid,
      ownerUid: unit.uid,
      ownerSlot: resolvedSlot,
      ownerName: unit.name,
      isPlayerSide: true,
      isCompanion: true,
      isBeast: true,
      isSummoned: true,
      isUndead: Boolean(tpl.isUndead),
      isVampire: Boolean(tpl.isVampire),
      isFlying: Boolean(tpl.isFlying),
      isSilver: Boolean(tpl.isSilver),
      vsSupernaturalMult: tpl.vsSupernaturalMult || 1.0,
      companionType: compType,
      companionItemId: itemId,
      releasedInCombat: true,
      name: tpl.name + ' (' + unit.name.split(' ')[0] + ')',
      role: tpl.role || 'Бойовий супутник',
      rank: bItem.tier >= 3 ? 'veteran' : 'fighter',
      col: col,
      row: row,
      x: col,
      y: row,
      hp: tpl.hp,
      maxHp: tpl.hp,
      headArmor: tpl.headArmor || 0,
      maxHeadArmor: tpl.headArmor || 0,
      bodyArmor: tpl.bodyArmor || 0,
      maxBodyArmor: tpl.bodyArmor || 0,
      ap: tpl.apMax || 9,
      apMax: tpl.apMax || 9,
      fatigue: 0,
      maxFatigue: tpl.maxFatigue || 95,
      initiative: tpl.initiative || 130,
      meleeSkill: tpl.meleeSkill || 66,
      rangedSkill: tpl.rangedSkill || 20,
      meleeDef: tpl.meleeDef || 14,
      rangedDef: tpl.rangedDef || tpl.meleeDef || 14,
      resolve: tpl.resolve || 75,
      moraleLevel: tpl.isUndead ? 2 : 3,
      weaponId: null,
      shieldId: null,
      _naturalWeapon: natWeapon,
      _companionBleed: tpl.bleedTurns || 0,
      _companionPoison: tpl.poisonTurns || 0,
      _companionPotentPoison: Boolean(tpl.potentPoison),
      _companionHarass: tpl.harassTurns || 0,
      _companionLifesteal: tpl.lifestealPct || 0,
      _companionKnockback: Boolean(tpl.knockback),
      equipment: { weapon: null, shield: null, armor: null, helmet: null },
      perks: [],
      injuries: [],
      alive: true,
      fled: false,
      shakeTime: 0,
      lungeX: 0,
      lungeY: 0,
      knockbackX: 0,
      knockbackY: 0,
      heraldryColor: unit.heraldryColor || '#2b476b'
    };

    battle.units.push(compUnit);
    if (Array.isArray(battle.turnOrder)) {
      var insAt = Math.min(battle.turnOrder.length, (battle.turnIndex || 0) + 1);
      battle.turnOrder.splice(insAt, 0, compUnit.uid);
    }
    battle.releasedCompanions = battle.releasedCompanions || [];
    battle.releasedCompanions.push({
      compUid: compUid,
      compType: compType,
      itemId: itemId,
      itemName: bItem.name,
      ownerSourceId: unit.sourceId || null,
      ownerUid: unit.uid,
      ownerSlot: resolvedSlot,
      releasedInCombat: true,
      survived: true
    });

    spawnSmokeBlast(col, row, 7, 'rgba(214, 178, 98, 0.72)');
    if (DG.Audio) DG.Audio.playSfx('shield');
    addFloatText(col, row, 'У БІЙ: ' + tpl.name.toUpperCase() + '!', '#f2c063');
    pushBattleLog(battle, '◆ ' + unit.name + ' випустив супутника: ' + tpl.name + '!');
    if (unit.isPlayerSide && DG.Meta && typeof DG.Meta.unlock === 'function') {
      DG.Meta.unlock('beastmaster', state);
    }
    return true;
  }

  function waitUnitTurn(state, battle, renderFn) {
    if (!battle || battle.status !== 'active') return false;
    var active = getActiveTurnUnit(battle);
    if (!active || active.waitedRound === battle.round) return false;
    active.waitedRound = battle.round;
    battle.turnOrder.splice(battle.turnIndex, 1);
    battle.turnOrder.push(active.uid);
    // Новий активний юніт тепер за тим самим turnIndex
    startCurrentQueueUnit(state, battle, renderFn, false);
    return true;
  }

  function advanceTurn(state, battle, renderFn, syncAi) {
    if (!battle || battle.status !== 'active') return;
    var ending = getActiveTurnUnit(battle);
    if (ending && ending.alive && ending.dyingFuryActive) {
      ending.dyingFuryActive = false;
      addFloatText(ending.col, ending.row, 'Кінець люті!', '#d93838');
      pushBattleLog(battle, '† ' + ending.name + ' вичерпав передсмертну лють і впав на землю!');
      handleUnitDeath(state || null, battle, null, ending);
      checkBattleEnd(state || null, battle);
      if (battle.status !== 'active') {
        if (renderFn) renderFn();
        return;
      }
    }
    battle.turnIndex += 1;
    startCurrentQueueUnit(state, battle, renderFn, syncAi);
  }

  function startCurrentQueueUnit(state, battle, renderFn, syncAi) {
    if (!battle || battle.status !== 'active') return;

    while (true) {
      if (battle.turnIndex >= battle.turnOrder.length) {
        battle.round += 1;
        tickHexEffects(battle);
        buildRoundTurnOrder(battle);
      }
      if (battle.turnOrder.length === 0) {
        checkBattleEnd(state, battle);
        if (renderFn) renderFn();
        return;
      }
      var cur = getActiveTurnUnit(battle);
      if (!cur) {
        battle.turnIndex += 1;
        continue;
      }

      if (cur._beganInitRound === battle.round) {
        cur._beganInitRound = 0;
      } else {
        beginUnitTurn(state, battle, cur);
      }
      if (battle.status !== 'active') {
        if (renderFn) renderFn();
        return;
      }
      if (!cur.alive || cur.fled) {
        battle.turnIndex += 1;
        continue;
      }

      battle.selectedUid = cur.uid;
      battle.targetMode = 'auto';
      var isAutoControlledPlayer = Boolean(cur.isPlayerSide && !cur.isCompanion && battle.autoBattle);
      battle.turnOwner = (cur.isPlayerSide && !cur.isCompanion && !isAutoControlledPlayer) ? 'player' : 'enemy';

      if (cur.isPlayerSide && !cur.isCompanion && !isAutoControlledPlayer) {
        if (renderFn) renderFn();
        return;
      }

      var aiExecutor = (cur.isPlayerSide && (cur.isCompanion || isAutoControlledPlayer)) ? executeAllyCompanionAi : executeEnemyAiAction;

      // Автоматичний хід (ворожий, союзний звір або режим Авто-бою загону)
      if (syncAi) {
        aiExecutor(state, battle, cur);
        if (battle.status !== 'active') {
          if (renderFn) renderFn();
          return;
        }
        battle.turnIndex += 1;
        continue;
      } else {
        if (renderFn) renderFn();
        if (aiTimer) {
          clearTimeout(aiTimer);
          aiTimer = null;
        }
        aiTimer = setTimeout(function () {
          if (!battle || battle.status !== 'active') return;
          var aiStep = null;
          try {
            aiStep = aiExecutor(state, battle, cur, { stopAfterMove: true });
          } catch (err) {
            if (typeof console !== 'undefined' && console.error) console.error('[DG AI step error]', err);
          }
          if (renderFn) renderFn();
          if (aiStep && aiStep.pausedAfterMove && battle.status === 'active' && cur.alive) {
            var walkMs = cur.moveAnim && Array.isArray(cur.moveAnim.waypoints)
              ? Math.max(getEffectiveAiActionDelay(), Math.round((cur.moveAnim.waypoints.length - 1) * getEffectiveMoveStepDuration() * 1000) + Math.round(120 / combatSpeed))
              : getEffectiveAiActionDelay();
            aiTimer = setTimeout(function () {
              if (!battle || battle.status !== 'active') return;
              try {
                aiExecutor(state, battle, cur, { skipMove: true });
              } catch (err2) {
                if (typeof console !== 'undefined' && console.error) console.error('[DG AI follow-up error]', err2);
              }
              if (renderFn) renderFn();
              if (battle.status === 'active') {
                aiTimer = setTimeout(function () {
                  advanceTurn(state, battle, renderFn, false);
                }, getEffectiveAiActionDelay());
              }
            }, walkMs);
            return;
          }
          if (battle.status === 'active') {
            aiTimer = setTimeout(function () {
              advanceTurn(state, battle, renderFn, false);
            }, getEffectiveAiActionDelay());
          }
        }, getEffectiveAiTurnDelay());
        return;
      }
    }
  }

  function executeAllyCompanionAi(state, battle, companion, stepOpts) {
    if (!companion || !companion.alive || companion.fled || companion.ap <= 0) return null;
    if (companion.moraleLevel === 0 && !companion.isUndead) return null;

    var targets = battle.units.filter(function (u) { return !u.isPlayerSide && u.alive && !u.fled; });
    if (!targets.length) {
      checkBattleEnd(state, battle);
      return null;
    }

    var weapon = getUnitWeapon(companion);
    var skipMove = Boolean(stepOpts && stepOpts.skipMove);
    var stopAfterMove = Boolean(stepOpts && stepOpts.stopAfterMove);
    var cType = companion.companionType || 'war_hound';

    targets.sort(function (a, b) {
      var da = hexDistance(a.col, a.row, companion.col, companion.row);
      var db = hexDistance(b.col, b.row, companion.col, companion.row);
      var scoreA = da * 10 - (1 - a.hp / Math.max(1, a.maxHp)) * 22;
      var scoreB = db * 10 - (1 - b.hp / Math.max(1, b.maxHp)) * 22;
      if (cType === 'war_falcon') {
        var aR = (getUnitWeapon(a).isRanged || a.isWitch || a.isNecromancer) ? 35 : 0;
        var bR = (getUnitWeapon(b).isRanged || b.isWitch || b.isNecromancer) ? 35 : 0;
        scoreA -= aR;
        scoreB -= bR;
      } else if (cType === 'silver_hound') {
        var aS = (a.isUndead || a.isZombie || a.isVampire || a.isWerewolf || a.curse === 'vampire' || a.curse === 'werewolf') ? 35 : 0;
        var bS = (b.isUndead || b.isZombie || b.isVampire || b.isWerewolf || b.curse === 'vampire' || b.curse === 'werewolf') ? 35 : 0;
        scoreA -= aS;
        scoreB -= bS;
      }
      return scoreA - scoreB;
    });

    // 1. Дальня атака супутника (Болотна жаба-плювака)
    if (weapon.isRanged) {
      for (var rShot = 0; rShot < 2; rShot++) {
        if (!companion.alive || battle.status !== 'active') break;
        var rBest = null;
        var rBestScore = -999;
        targets.forEach(function (t) {
          if (!t.alive || t.fled) return;
          var pv = getRangedPreview(battle, companion, t);
          if (pv && pv.canAttack) {
            var sc = pv.hitChance + (100 - (t.hp / Math.max(1, t.maxHp)) * 40);
            if (sc > rBestScore) {
              rBestScore = sc;
              rBest = t;
            }
          }
        });
        if (rBest && performAttack(state, battle, companion, rBest, 'attack')) continue;
        break;
      }
      var hasInRangeAfter = targets.some(function (t) {
        if (!t.alive || t.fled) return false;
        var pv2 = getRangedPreview(battle, companion, t);
        return pv2 && pv2.canAttack;
      });
      if (hasInRangeAfter || companion.ap < 2) return null;
    }

    var primary = targets[0];
    var dist = hexDistance(primary.col, primary.row, companion.col, companion.row);
    var desiredDist = weapon.isRanged ? Math.max(2, (weapon.range || 3) - 1) : 1;

    if (!skipMove && dist > desiredDist) {
      var reach = getReachableHexes(battle, companion);
      var bestHex = null;
      var bestScore = Infinity;
      Object.keys(reach).forEach(function (k) {
        var rh = reach[k];
        var dGoal = hexDistance(primary.col, primary.row, rh.col, rh.row);
        var scHex = weapon.isRanged ? (Math.abs(dGoal - desiredDist) * 14 + dGoal * 3) : (dGoal * 14);
        if (scHex < bestScore) {
          bestScore = scHex;
          bestHex = rh;
        }
      });
      if (bestHex) {
        var movedComp = moveUnitToHex(battle, companion, bestHex.col, bestHex.row, state);
        if (movedComp && stopAfterMove) {
          return { pausedAfterMove: true };
        }
      }
    }

    // 2. Атака після переміщення
    for (var atk = 0; atk < 3; atk++) {
      if (battle.status !== 'active' || !companion.alive || companion.ap < (weapon.apCost || 3)) break;
      var hitList = targets.filter(function (t) {
        if (!t.alive || t.fled) return false;
        if (weapon.isRanged) {
          var rpv = getRangedPreview(battle, companion, t);
          return rpv && rpv.canAttack;
        }
        return canMeleeReach(battle, companion, t, weapon.range || 1);
      });
      if (!hitList.length) break;
      if (!performAttack(state, battle, companion, hitList[0], 'attack')) break;
    }

    // 3. Для бійців у режимі Авто-бою: якщо залишились AP і є щит — підняти Стіну щитів
    if (!companion.isCompanion && battle.status === 'active' && companion.alive && !companion.shieldwall && companion.shieldId && companion.ap >= 4) {
      var shItem = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[companion.shieldId] : null;
      if (shItem && !shItem.isBanner && typeof activateShieldwall === 'function') {
        activateShieldwall(state, battle, companion);
      }
    }
    return null;
  }

  function setAutoBattle(state, battle, enabled, renderFn, syncAi) {
    if (!battle) return false;
    if (battle.status !== 'active') {
      battle.autoBattle = false;
      return false;
    }
    battle.autoBattle = Boolean(enabled);
    var cur = getActiveTurnUnit(battle);
    if (battle.autoBattle) {
      battle.selectedSkillKey = null;
      pushBattleLog(battle, '▸ Увімкнено Авто-бій загону.');
      if (cur && cur.alive && !cur.fled && ((cur.isPlayerSide && !cur.isCompanion) || syncAi)) {
        cur._beganInitRound = battle.round;
        startCurrentQueueUnit(state, battle, renderFn, Boolean(syncAi));
      } else if (renderFn) {
        renderFn();
      }
    } else {
      pushBattleLog(battle, '‖ Авто-бій вимкнено: повернуто ручне командування.');
      if (cur && cur.isPlayerSide && !cur.isCompanion && cur.alive && !cur.fled) {
        if (aiTimer) {
          clearTimeout(aiTimer);
          aiTimer = null;
        }
        battle.turnOwner = 'player';
      }
      if (renderFn) renderFn();
    }
    return battle.autoBattle;
  }

  function toggleAutoBattle(state, battle, renderFn, syncAi) {
    if (!battle) return false;
    return setAutoBattle(state, battle, !battle.autoBattle, renderFn, syncAi);
  }

  function executeEnemyAiAction(state, battle, enemy, stepOpts) {
    if (!enemy || !enemy.alive || enemy.fled || enemy.moraleLevel === 0 || enemy.ap <= 0) return null;

    var targets = battle.units.filter(function (u) { return u.isPlayerSide && u.alive && !u.fled; });
    if (!targets.length) {
      checkBattleEnd(state, battle);
      return null;
    }

    var weapon = DG.Data.ITEMS[enemy.weaponId] || DG.Data.ITEMS.wood_axe;
    var rankInfo = DG.Data.RANKS[enemy.rank] || DG.Data.RANKS.novice;
    var style = rankInfo.aiStyle; // 'reckless' | 'tactical' | 'elite'
    var skipMove = Boolean(stepOpts && stepOpts.skipMove);
    var stopAfterMove = Boolean(stepOpts && stepOpts.stopAfterMove);
    var adjCount = countAdjacentOpponents(battle, enemy);

    if (!skipMove) {
    // 0a. Некромант: Поклик Могил (піднімає труп зі спорядженням) + Висмоктування душі
    if (enemy.isNecromancer && (enemy.silencedTurns || 0) <= 0) {
      if ((enemy.raiseCd || 0) <= 0 && enemy.ap >= 5 && Array.isArray(battle.decals)) {
        var cDec = battle.decals.find(function (dc) {
          var cdx = hexDistance(enemy.col, enemy.row, dc.col, dc.row);
          return dc.kind === 'corpse' && cdx >= 1 && cdx <= 4 && isPassableHex(battle, dc.col, dc.row) && !getUnitAt(battle, dc.col, dc.row);
        });
        if (cDec) {
          enemy.specialClass = enemy.specialClass || 'necromancer';
          if (executeSpecialSkill(state, battle, enemy, 'raise_corpse', cDec.col, cDec.row)) {
            enemy.raiseCd = 2;
            if (enemy.ap < 4) return;
          }
        }
      }
      if (enemy.ap >= 5 && battle.status === 'active') {
        var sTgt = targets.find(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) <= 3; });
        if (sTgt && executeSpecialSkill(state, battle, enemy, 'soul_drain', sTgt.col, sTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b-extra. Ворожий Вовкулака: Хижий стрибок / Розмах пазурами / Укус у горло
    if (enemy.isWerewolf && (enemy.silencedTurns || 0) <= 0 && battle.status === 'active') {
      var nearWolf = targets.slice().sort(function (a, b) {
        return hexDistance(a.col, a.row, enemy.col, enemy.row) - hexDistance(b.col, b.row, enemy.col, enemy.row);
      })[0];
      if (nearWolf) {
        var wDist = hexDistance(nearWolf.col, nearWolf.row, enemy.col, enemy.row);
        if (wDist >= 2 && wDist <= 3 && enemy.ap >= 5 && executeSpecialSkill(state, battle, enemy, 'predator_leap', nearWolf.col, nearWolf.row)) {
          if (enemy.ap < 4) return;
        }
        var adjWolfTargets = targets.filter(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) === 1; });
        if (adjWolfTargets.length >= 2 && enemy.ap >= 5 && executeSpecialSkill(state, battle, enemy, 'claw_swipe', adjWolfTargets[0].col, adjWolfTargets[0].row)) {
          if (enemy.ap < 4) return;
        }
        var weakArmorTgt = adjWolfTargets.find(function (t) { return (t.headArmor || 0) <= 10 || (t.bodyArmor || 0) < (t.maxBodyArmor || 1) * 0.6; });
        if (weakArmorTgt && enemy.ap >= 5 && executeSpecialSkill(state, battle, enemy, 'throat_bite', weakArmorTgt.col, weakArmorTgt.row)) {
          if (enemy.ap < 4) return;
        }
      }
    }

    // 0c-extra. Ворожий Вампір: Укус вампіра / Гіпнотичний погляд / Зграя тіней
    if (enemy.isVampire && (enemy.silencedTurns || 0) <= 0 && battle.status === 'active') {
      var adjVamp = targets.find(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) === 1; });
      if (adjVamp && enemy.ap >= 3 && (adjVamp.bodyArmor || 0) < (adjVamp.maxBodyArmor || 1) * 0.65) {
        if (executeSpecialSkill(state, battle, enemy, 'vampire_bite', adjVamp.col, adjVamp.row) && enemy.ap < 3) return;
      }
      var hypTgt = targets.find(function (t) { return (t.stunnedTurns || 0) <= 0 && t.specialClass !== 'dhampir' && hexDistance(t.col, t.row, enemy.col, enemy.row) <= 2; });
      if (hypTgt && enemy.ap >= 4 && Math.random() < 0.45) {
        if (executeSpecialSkill(state, battle, enemy, 'hypnotic_gaze', hypTgt.col, hypTgt.row) && enemy.ap < 4) return;
      }
    }

    // 0b. Болотна відьма: Одурманення -> Прокляття крихкості -> Трясовина
    if (enemy.hasCharm && (enemy.charmCd || 0) <= 0 && enemy.ap >= 5 && targets.length >= 2 && (enemy.silencedTurns || 0) <= 0) {
      var charmPool = targets.filter(function (t) {
        return (t.charmedTurns || 0) <= 0 && t.specialClass !== 'dhampir' && !t.isZombie && !t.isUndead &&
          hexDistance(t.col, t.row, enemy.col, enemy.row) <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
      });
      if (charmPool.length) {
        charmPool.sort(function (a, b) {
          return ((b.meleeSkill || 50) + (b.hp || 50)) - ((a.meleeSkill || 50) + (a.hp || 50));
        });
        enemy.specialClass = enemy.specialClass || 'witch';
        if (executeSpecialSkill(state, battle, enemy, 'witch_charm', charmPool[0].col, charmPool[0].row)) {
          enemy.charmCd = 3;
          if (enemy.ap < 3) return;
        }
      }
    }
    if ((enemy.isWitch || enemy.hasCharm || enemy.specialClass === 'witch') && (enemy.silencedTurns || 0) <= 0) {
      if (enemy.ap >= 3) {
        var fragTgt = targets.find(function (t) {
          return (t.fragilityTurns || 0) <= 0 && (t.bodyArmor || 0) >= 35 &&
            hexDistance(t.col, t.row, enemy.col, enemy.row) <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (fragTgt && executeSpecialSkill(state, battle, enemy, 'curse_fragility', fragTgt.col, fragTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if ((enemy.mireCd || 0) <= 0 && enemy.ap >= 4) {
        var mireTgt = targets.find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          var terM = getHexTerrain(battle, t.col, t.row);
          return hd >= 2 && hd <= 4 && terM && terM.id === 'flat' && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (mireTgt && executeSpecialSkill(state, battle, enemy, 'create_mire', mireTgt.col, mireTgt.row)) {
          enemy.mireCd = 3;
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b2. Ворожий Лісовик: Панцир Кори -> Коріння-пастки -> Залп колючок
    if (enemy.specialClass === 'leshy' && (enemy.silencedTurns || 0) <= 0 && battle.status === 'active') {
      if (enemy.hp < enemy.maxHp * 0.75 && (enemy.barkThornsTurns || 0) <= 0 && enemy.ap >= 3) {
        if (executeSpecialSkill(state, battle, enemy, 'bark_shield', enemy.col, enemy.row) && enemy.ap < 3) return;
      }
      if (enemy.ap >= 4 && targets.length) {
        var rTgt = targets.find(function (t) {
          return (t.nettedTurns || 0) <= 0 && hexDistance(t.col, t.row, enemy.col, enemy.row) <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (rTgt && executeSpecialSkill(state, battle, enemy, 'root_snare', rTgt.col, rTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 4 && targets.length && battle.status === 'active') {
        var tvTgt = targets.find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return hd >= 1 && hd <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (tvTgt && executeSpecialSkill(state, battle, enemy, 'thorn_volley', tvTgt.col, tvTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b3. Ворожий Інквізитор / Дампір: Залізний ланцюг -> Освячене лезо -> Срібний постріл
    if ((enemy.isInquisitor || enemy.specialClass === 'dhampir') && battle.status === 'active') {
      var superTargets = targets.filter(function (t) {
        return t.isVampire || t.isWerewolf || t.isUndead || t.curse === 'vampire' || t.curse === 'werewolf' || t.specialClass === 'witch' || t.specialClass === 'necromancer';
      });
      var inqPool = superTargets.length ? superTargets : targets;
      if (enemy.ap >= 3) {
        var icTgt = inqPool.slice().sort(function (a, b) {
          return ((b.meleeSkill || 50) + (b.initiative || 80)) - ((a.meleeSkill || 50) + (a.initiative || 80));
        }).find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return (t.nettedTurns || 0) <= 0 && hd >= 1 && hd <= 3 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (icTgt && executeSpecialSkill(state, battle, enemy, 'iron_chain', icTgt.col, icTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 4 && battle.status === 'active') {
        var cStrikeRange = Math.max(1, weapon.range || 1);
        var csTgt = inqPool.find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return weapon.isRanged ? (hd >= 1 && hd <= cStrikeRange && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true)) : canMeleeReach(battle, enemy, t, cStrikeRange);
        });
        if (csTgt && executeSpecialSkill(state, battle, enemy, 'consecrated_strike', csTgt.col, csTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 3 && battle.status === 'active') {
        var sbTgt = inqPool.find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return hd >= 1 && hd <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        });
        if (sbTgt && executeSpecialSkill(state, battle, enemy, 'silver_bolt_snap', sbTgt.col, sbTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b4. Ворожий Чумний Лікар: Польова хірургія -> Ін'єкція сказу -> Чумна бомба
    if (enemy.specialClass === 'plague_doctor' && battle.status === 'active') {
      var pdAllies = battle.units.filter(function (u) {
        return u.isPlayerSide === enemy.isPlayerSide && u.alive && !u.fled;
      });
      if (enemy.ap >= 4) {
        var hurtAlly = pdAllies.find(function (al) {
          return al.hp < al.maxHp * 0.65 && hexDistance(al.col, al.row, enemy.col, enemy.row) <= 1;
        });
        if (hurtAlly && executeSpecialSkill(state, battle, enemy, 'field_surgery', hurtAlly.col, hurtAlly.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 3 && battle.status === 'active') {
        var buffAlly = pdAllies.find(function (al) {
          return al.uid !== enemy.uid && (al.rageInjectionTurns || 0) <= 0 && hexDistance(al.col, al.row, enemy.col, enemy.row) <= 2;
        });
        if (buffAlly && executeSpecialSkill(state, battle, enemy, 'rage_injection', buffAlly.col, buffAlly.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 4 && battle.status === 'active') {
        var livingTargets = targets.filter(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return !t.isUndead && !t.isZombie && hd >= 1 && hd <= 4 && hasLineOfSight(battle, enemy.col, enemy.row, t.col, t.row, true);
        }).sort(function (a, b) {
          return countAdjacentOpponents(battle, b) - countAdjacentOpponents(battle, a);
        });
        if (livingTargets.length && executeSpecialSkill(state, battle, enemy, 'plague_bomb', livingTargets[0].col, livingTargets[0].row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b5. Ворожий Проклятий Лицар: Жах Проклятих Лат -> Пекельний розруб
    if (enemy.specialClass === 'cursed_knight' && battle.status === 'active') {
      if ((enemy.dreadAuraTurns || 0) <= 0 && enemy.ap >= 3) {
        var hasFearTarget = targets.some(function (t) {
          return !t.isZombie && t.specialClass !== 'dhampir' && hexDistance(t.col, t.row, enemy.col, enemy.row) <= 2;
        });
        if (hasFearTarget && executeSpecialSkill(state, battle, enemy, 'dread_aura', enemy.col, enemy.row)) {
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 5 && battle.status === 'active') {
        var ckAdj = targets.find(function (t) { return canMeleeReach(battle, enemy, t, 1); });
        if (ckAdj && executeSpecialSkill(state, battle, enemy, 'hellfire_cleave', ckAdj.col, ckAdj.row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0b6. Ворожий Ульфхеднар: Бойовий клич -> Наскок Вовка
    if (enemy.specialClass === 'ulfhednar' && battle.status === 'active') {
      if (!enemy._warCryUsed && enemy.ap >= 3 && targets.some(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) <= 3; })) {
        if (executeSpecialSkill(state, battle, enemy, 'war_cry', enemy.col, enemy.row)) {
          enemy._warCryUsed = true;
          if (enemy.ap < 3) return;
        }
      }
      if (enemy.ap >= 4 && battle.status === 'active') {
        var chargeTgt = targets.find(function (t) {
          var hd = hexDistance(t.col, t.row, enemy.col, enemy.row);
          return hd >= 2 && hd <= 3 && !crossesClosedSiegeWall(battle, enemy.col, t.col);
        });
        if (chargeTgt && executeSpecialSkill(state, battle, enemy, 'wolf_frenzy_charge', chargeTgt.col, chargeTgt.row)) {
          if (enemy.ap < 3) return;
        }
      }
    }

    // 0c. Універсальні витратники ШІ (fire_pot, throwing_net, smoke_bomb з bag1/bag2)
    if (enemy.equipment && battle.status === 'active') {
      var bagSlots = ['bag1', 'bag2'];
      for (var bsi = 0; bsi < bagSlots.length; bsi++) {
        var bSlot = bagSlots[bsi];
        var bItemId = enemy.equipment[bSlot];
        if (!bItemId) continue;
        if (bItemId === 'fire_pot' && enemy.ap >= 5) {
          var fireTgt = targets.find(function (t) {
            return hexDistance(t.col, t.row, enemy.col, enemy.row) <= 3 && (t.curse === 'werewolf' || t.curse === 'vampire' || targets.length >= 2);
          });
          if (fireTgt && useConsumableOnHex(state, battle, enemy, bSlot, fireTgt.col, fireTgt.row)) {
            if (enemy.ap < 4) return;
          }
        } else if (bItemId === 'throwing_net' && enemy.ap >= 4) {
          var netPool = targets.filter(function (t) {
            return (t.nettedTurns || 0) <= 0 && hexDistance(t.col, t.row, enemy.col, enemy.row) <= 2;
          }).sort(function (a, b) { return (b.meleeSkill || 0) - (a.meleeSkill || 0); });
          if (netPool.length && useConsumableOnHex(state, battle, enemy, bSlot, netPool[0].col, netPool[0].row)) {
            if (enemy.ap < 4) return;
          }
        } else if (bItemId === 'smoke_bomb' && enemy.ap >= 4) {
          var needSmoke = (enemy.hp < enemy.maxHp * 0.65) || ((weapon.isRanged || enemy.isWitch || enemy.isNecromancer) && countAdjacentOpponents(battle, enemy) > 0);
          if (needSmoke) {
            var smHex = hexNeighbors(enemy.col, enemy.row).find(function (nb) {
              return isPassableHex(battle, nb.col, nb.row) && !getHexEffect(battle, nb.col, nb.row, 'smoke');
            });
            if (smHex && useConsumableOnHex(state, battle, enemy, bSlot, smHex.col, smHex.row)) {
              if (enemy.ap < 3) return;
            }
          }
        }
      }
    }

    // 0d. Вищий вампір: Крок Тіні за спину стрільців / вразливого тилу (не для Патріарха — у нього власний Бенкет)
    if (enemy.hasShadowStep && !enemy.isBloodPatriarch && (enemy.shadowStepCd || 0) <= 0 && enemy.ap >= 7 && countAdjacentOpponents(battle, enemy) === 0 && targets.length) {
      var backPool = targets.slice().sort(function (a, b) {
        var aW = DG.Data.ITEMS[a.weaponId];
        var bW = DG.Data.ITEMS[b.weaponId];
        var aScore = (aW && aW.isRanged ? -100 : 0) + (a.bodyArmor || 0) + a.col * 8;
        var bScore = (bW && bW.isRanged ? -100 : 0) + (b.bodyArmor || 0) + b.col * 8;
        return aScore - bScore;
      });
      var stepTarget = backPool[0];
      var landHex = null;
      if (stepTarget) {
        var nbs = hexNeighbors(stepTarget.col, stepTarget.row).filter(function (nb) {
          return canTeleportOrLeapTo(battle, enemy, nb.col, nb.row) && !crossesClosedSiegeWall(battle, enemy.col, nb.col);
        });
        if (nbs.length) {
          nbs.sort(function (a, b) { return a.col - b.col; }); // за спину (менша колонка)
          landHex = nbs[0];
        }
      }
      if (landHex) {
        spawnSmokeBlast(enemy.col, enemy.row, 6, 'rgba(92, 18, 28, 0.85)');
        enemy.col = landHex.col;
        enemy.row = landHex.row;
        enemy.x = landHex.col;
        enemy.y = landHex.row;
        enemy.shadowStepCd = 3;
        enemy.ap -= 3;
        spawnSmokeBlast(enemy.col, enemy.row, 7, 'rgba(182, 24, 48, 0.85)');
        addFloatText(enemy.col, enemy.row, 'КРОК ТІНІ!', '#e03e52');
        pushBattleLog(battle, '◆ Вищий вампір ' + enemy.name + ' телепортувався за спину (' + stepTarget.name + ')!');
      }
    }

    // 0e. Легендарні боси: унікальні ультимативні здібності
    if (enemy.isBoss) {
      if (enemy.isArchlich && (enemy.summonCd || 0) <= 0 && enemy.ap >= 4) {
        var freeNb = hexNeighbors(enemy.col, enemy.row).find(function (nb) {
          return isPassableHex(battle, nb.col, nb.row) && !getUnitAt(battle, nb.col, nb.row);
        });
        var skArch = DG.Data.ENEMY_ARCHETYPES && DG.Data.ENEMY_ARCHETYPES.skeleton_warrior;
        if (freeNb && skArch) {
          var skUnit = buildEnemyUnitFromArch(skArch, 'boss_sk_' + battle.units.length + '_' + battle.round, false, battle.encounter || {});
          skUnit.col = freeNb.col;
          skUnit.row = freeNb.row;
          skUnit.x = freeNb.col;
          skUnit.y = freeNb.row;
          battle.units.push(skUnit);
          battle.turnOrder.push(skUnit.uid);
          enemy.summonCd = 2;
          enemy.ap -= 4;
          spawnSmokeBlast(freeNb.col, freeNb.row, 9, 'rgba(92, 168, 224, 0.78)');
          addFloatText(enemy.col, enemy.row, 'ВЕЛИКЕ ВОСКРЕСІННЯ!', '#7ad8ff');
          pushBattleLog(battle, '† Архіліч ' + enemy.name + ' викликав кістяного стража з праху!');
        }
      } else if (enemy.isOrcTitan && (enemy.cleaveCd || 0) <= 0 && enemy.ap >= 5) {
        var titanAdj = targets.filter(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) <= 1; });
        if (titanAdj.length >= 2) {
          enemy.cleaveCd = 2;
          enemy.ap -= 5;
          addFloatText(enemy.col, enemy.row, 'СОКИРА ТИТАНА!', '#ff8438');
          pushBattleLog(battle, '† Вождь-Титан ' + enemy.name + ' завдав нищівного кругового удару!');
          titanAdj.forEach(function (t) {
            applyDamageToTarget(state, battle, enemy, t, {
              isRanged: false,
              skillKey: 'round_swing',
              minDmg: Math.round((weapon.minDmg || 28) * 0.9),
              maxDmg: Math.round((weapon.maxDmg || 44) * 0.9),
              weapon: weapon
            }, false);
          });
          checkBattleEnd(state, battle);
          return;
        }
      } else if (enemy.isCursedKing && (enemy.fearAuraCd || 0) <= 0) {
        var nearPlayers = targets.filter(function (t) { return hexDistance(t.col, t.row, enemy.col, enemy.row) <= 2; });
        if (nearPlayers.length > 0) {
          enemy.fearAuraCd = 2;
          nearPlayers.forEach(function (np) {
            shiftMorale(battle, np, -1, 'Жах Проклятого Короля');
            addFloatText(np.col, np.row, 'Жах Короля!', '#b876ff');
          });
          pushBattleLog(battle, '♛ Проклятий Король випромінює крижаний жах — бойовий дух поруч впав!');
        }
      } else if (enemy.isBloodPatriarch && (enemy.shadowStepCd || 0) <= 0 && enemy.ap >= 6 && targets.length > 0) {
        var bTarget = targets[0];
        var bLand = hexNeighbors(bTarget.col, bTarget.row).find(function (nb) {
          return canTeleportOrLeapTo(battle, enemy, nb.col, nb.row);
        });
        if (bLand && hexDistance(enemy.col, enemy.row, bTarget.col, bTarget.row) > 1) {
          enemy.col = bLand.col;
          enemy.row = bLand.row;
          enemy.x = bLand.col;
          enemy.y = bLand.row;
          enemy.shadowStepCd = 2;
          enemy.ap -= 2;
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + 18);
          addFloatText(enemy.col, enemy.row, 'КРОВАВИЙ БЕНКЕТ!', '#ff3858');
          pushBattleLog(battle, '◆ Князь-Патріарх миттєво опинився поруч та відновив +18 HP!');
        }
      }
    }

    // 1. Дальній бій ШІ
    if (weapon.isRanged) {
      if (weapon.needsReload && !enemy.loaded) {
        reloadWeapon(battle, enemy);
      }

      adjCount = countAdjacentOpponents(battle, enemy);
      // Якщо ворог зайшов упритул до стрільця — або стріляє з ручниці, або дістає зброю ближнього бою із сумки
      if (adjCount > 0 && !weapon.isFirearm && enemy.equipment) {
        var meleeBagSlot = ['bag1', 'bag2', 'bag3', 'bag4'].find(function (bs) {
          var id = enemy.equipment[bs];
          var it = id && DG.Data.ITEMS ? DG.Data.ITEMS[id] : null;
          return it && it.slot === 'weapon' && !it.isRanged;
        });
        if (meleeBagSlot && swapBagItem(battle, enemy, meleeBagSlot)) {
          weapon = DG.Data.ITEMS[enemy.weaponId] || weapon;
        }
      }

      for (var shot = 0; shot < 2; shot++) {
        if (!weapon.isRanged || !enemy.alive || battle.status !== 'active') break;
        if (weapon.needsReload && !enemy.loaded) {
          if (enemy.ap >= (weapon.reloadAp || 4)) reloadWeapon(battle, enemy);
          else break;
        }
        if (weapon.needsReload && !enemy.loaded) break;

        var bestTgt = null;
        var bestScore = -999;
        targets.forEach(function (t) {
          var pv = getRangedPreview(battle, enemy, t);
          if (pv && pv.canAttack) {
            var sc = pv.hitChance + (100 - (t.hp / t.maxHp) * 40);
            if (sc > bestScore) {
              bestScore = sc;
              bestTgt = t;
            }
          }
        });

        if (bestTgt) {
          var rangedSkillKey = 'attack';
          if (style !== 'reckless' && !weapon.isFirearm && enemy.ap >= 6 && bestScore < 65 + 60) {
            var pvBest = getRangedPreview(battle, enemy, bestTgt);
            var pvAimed = getRangedPreview(battle, enemy, bestTgt, 'aimed_shot');
            if (pvBest && pvBest.hitChance < 65 && pvAimed && pvAimed.canAttack) {
              rangedSkillKey = 'aimed_shot';
            }
          }
          performAttack(state, battle, enemy, bestTgt, rangedSkillKey);
          if (weapon.needsReload && !enemy.loaded && enemy.ap >= (weapon.reloadAp || 4)) {
            reloadWeapon(battle, enemy);
          }
        } else {
          break;
        }
      }
      if (weapon.isRanged && (enemy.prefersBackline || (battle.isCastleSiege && getHexTerrain(battle, enemy.col, enemy.row).isFortification))) {
        return;
      }
    }
    } // end !skipMove

    // 2. Ближній бій / переміщення з урахуванням рангу
    targets.sort(function (a, b) {
      var da = hexDistance(a.col, a.row, enemy.col, enemy.row);
      var db = hexDistance(b.col, b.row, enemy.col, enemy.row);
      if (style === 'elite') {
        var scoreA = da * 12 - (1 - a.hp / a.maxHp) * 25 - (DG.Data.ITEMS[a.weaponId] && DG.Data.ITEMS[a.weaponId].isRanged ? 15 : 0);
        var scoreB = db * 12 - (1 - b.hp / b.maxHp) * 25 - (DG.Data.ITEMS[b.weaponId] && DG.Data.ITEMS[b.weaponId].isRanged ? 15 : 0);
        return scoreA - scoreB;
      }
      return da - db;
    });

    var primary = targets[0];
    var dist = hexDistance(primary.col, primary.row, enemy.col, enemy.row);
    var reachRange = (weapon && !weapon.isRanged ? (weapon.range || 1) : 1);

    // Облоговий ШІ: удар по брамі або рух через пролом брами
    var moveGoalCol = primary.col;
    var moveGoalRow = primary.row;
    if (battle.isCastleSiege && battle.siegeGate) {
      var sg = battle.siegeGate;
      if (!sg.breached) {
        if ((enemy.isPlayerSide || enemy.col < sg.col) && hexDistance(enemy.col, enemy.row, sg.col, sg.row) === 1 && countAdjacentOpponents(battle, enemy) === 0 && !weapon.isRanged) {
          if (attackSiegeGate(state, battle, enemy) && enemy.ap < 4) return;
        }
        var separatedByWall = (enemy.col > sg.col && primary.col < sg.col) || (enemy.col < sg.col && primary.col > sg.col);
        if (separatedByWall && dist > reachRange) {
          moveGoalCol = enemy.col >= sg.col ? sg.col + 1 : sg.col - 1;
          moveGoalRow = sg.row;
        }
      } else {
        var acrossBreach = (enemy.col > sg.col && primary.col < sg.col) || (enemy.col < sg.col && primary.col > sg.col);
        if (acrossBreach && hexDistance(enemy.col, enemy.row, sg.col, sg.row) > 0) {
          moveGoalCol = sg.col;
          moveGoalRow = sg.row;
        }
      }
    }

    if (!skipMove && dist > reachRange && !(enemy.prefersBackline && adjCount === 0)) {
      var reach = getReachableHexes(battle, enemy);
      var bestHex = null;
      var bestHexScore = Infinity;
      Object.keys(reach).forEach(function (k) {
        var rh = reach[k];
        var d = hexDistance(moveGoalCol, moveGoalRow, rh.col, rh.row);
        var ter = getHexTerrain(battle, rh.col, rh.row);
        var terMod = 0;
        if (style !== 'reckless') {
          if (ter.id === 'mud') terMod += 18;
          if (ter.id === 'hill') terMod -= (style === 'elite' ? 14 : 8);
        }
        var sc = d * 15 + terMod;
        if (sc < bestHexScore) {
          bestHexScore = sc;
          bestHex = rh;
        }
      });

      if (bestHex) {
        var movedOk = moveUnitToHex(battle, enemy, bestHex.col, bestHex.row, state);
        if (movedOk && stopAfterMove) {
          return { pausedAfterMove: true };
        }
      }
    }

    // Якщо після переміщення спеціалісти опинилися в зоні спецнавички — застосовують її
    if (battle.status === 'active' && enemy.alive && enemy.isVampire && (enemy.silencedTurns || 0) <= 0 && enemy.ap >= 3) {
      var adjVPost = targets.find(function (t) { return t.alive && !t.fled && canMeleeReach(battle, enemy, t, 1); });
      if (adjVPost && (enemy.hp < enemy.maxHp * 0.8 || (adjVPost.bodyArmor || 0) < (adjVPost.maxBodyArmor || 1) * 0.5)) {
        executeSpecialSkill(state, battle, enemy, 'vampire_bite', adjVPost.col, adjVPost.row);
      }
    }
    if (battle.status === 'active' && enemy.alive && enemy.isWerewolf && (enemy.silencedTurns || 0) <= 0 && enemy.ap >= 5) {
      var adjWPost = targets.filter(function (t) { return t.alive && !t.fled && canMeleeReach(battle, enemy, t, 1); });
      if (adjWPost.length >= 2) {
        executeSpecialSkill(state, battle, enemy, 'claw_swipe', adjWPost[0].col, adjWPost[0].row);
      } else if (adjWPost.length === 1 && ((adjWPost[0].headArmor || 0) <= 10 || (adjWPost[0].bodyArmor || 0) < (adjWPost[0].maxBodyArmor || 1) * 0.6)) {
        executeSpecialSkill(state, battle, enemy, 'throat_bite', adjWPost[0].col, adjWPost[0].row);
      }
    }
    if (battle.status === 'active' && enemy.alive && enemy.specialClass === 'cursed_knight' && enemy.ap >= 5) {
      var adjCkPost = targets.find(function (t) { return t.alive && !t.fled && canMeleeReach(battle, enemy, t, 1); });
      if (adjCkPost) executeSpecialSkill(state, battle, enemy, 'hellfire_cleave', adjCkPost.col, adjCkPost.row);
    }

    // Повторна перевірка атаки після руху (пробує всі досяжні цілі)
    for (var atk = 0; atk < 2; atk++) {
      if (battle.status !== 'active' || !enemy.alive) break;
      var adjTargets = targets.filter(function (t) {
        return t.alive && !t.fled && canMeleeReach(battle, enemy, t, reachRange);
      });
      if (!adjTargets.length) break;
      if ((weapon.weaponClass === 'greatsword' || weapon.weaponClass === 'greataxe') && adjTargets.length >= 2 && enemy.ap >= 6) {
        if (executeRoundSwing(state, battle, enemy)) break;
      }
      var attackedOne = false;
      for (var ti = 0; ti < adjTargets.length; ti++) {
        var atkTgt = adjTargets[ti];
        var meleeSkillKey = 'attack';
        if (style !== 'reckless') {
          if (enemy.shieldId && atkTgt.shieldwall && enemy.ap >= 4 && hexDistance(enemy.col, enemy.row, atkTgt.col, atkTgt.row) === 1) {
            var pvBash = getMeleePreview(battle, enemy, atkTgt, 'shield_bash');
            if (pvBash && pvBash.canAttack) meleeSkillKey = 'shield_bash';
          } else if ((atkTgt.bodyArmor || 0) >= 60 && enemy.ap >= 5) {
            var pvHeavy = getMeleePreview(battle, enemy, atkTgt, 'heavy_strike');
            if (pvHeavy && pvHeavy.canAttack && pvHeavy.hitChance >= 45) meleeSkillKey = 'heavy_strike';
          }
        }
        if (performAttack(state, battle, enemy, atkTgt, meleeSkillKey)) {
          attackedOne = true;
          break;
        }
      }
      if (!attackedOne) break;
    }

    // Ветеран/Боєць може поставити Стіну списів або Стіну щитів на залишок AP
    if (battle.status === 'active' && enemy.alive && style !== 'reckless' && enemy.ap >= 4) {
      if ((weapon.weaponClass === 'spear' || weapon.id === 'pike_lance') && !enemy.spearwall && countAdjacentOpponents(battle, enemy) === 0 && dist <= 3) {
        activateSpearwall(battle, enemy);
      } else if (enemy.shieldId && !enemy.shieldwall && countAdjacentOpponents(battle, enemy) > 0) {
        activateShieldwall(battle, enemy);
      }
    }
  }

  function endPlayerTurn(state, battle, renderFn, syncAi) {
    if (!battle || battle.status !== 'active') return;
    advanceTurn(state, battle, renderFn, Boolean(syncAi));
  }

  function checkBattleEnd(state, battle) {
    if (!battle || battle.status !== 'active') return;
    var playerAlive = battle.units.filter(function (u) { return u.isPlayerSide && !u.isBatteringRam && u.alive && !u.fled; });
    var enemyAlive = battle.units.filter(function (u) { return !u.isPlayerSide && u.alive && !u.fled; });

    if (enemyAlive.length === 0) {
      battle.status = 'victory';
      finalizeBattleState(state, battle);
    } else if (playerAlive.length === 0) {
      battle.status = 'defeat';
      finalizeBattleState(state, battle);
    }
  }

  function retreatFromBattle(state, battle) {
    if (!battle || battle.status !== 'active') return;
    battle.status = 'retreat';
    pushBattleLog(battle, 'Загін організовано відступив з поля бою!');
    finalizeBattleState(state, battle);
  }

  function finalizeBattleState(state, battle) {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    if (!state || !battle) return;

    var enc = battle.encounter || {};
    var isTournament = enc.kind === 'tournament_duel';
    var isNonLethalDuel = isTournament || enc.kind === 'wandering_hero_duel' || Boolean(enc.nonLethal);
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    battle.fallenHeroDetails = [];
    var survivedMercs = [];
    var unitBySource = {};
    battle.units.forEach(function (u) {
      if (u.isPlayerSide && u.sourceId) unitBySource[u.sourceId] = u;
    });

    (state.roster || []).forEach(function (rf) {
      var u = unitBySource[rf.id];
      if (!u) {
        survivedMercs.push(rf);
        return;
      }

      if (u.isLord) {
        if (u.equipment && rf.equipment) {
          if (u.werewolfBeastMode && u._beastSavedGear) {
            u.equipment.weapon = u._beastSavedGear.weaponId || null;
            u.equipment.shield = u._beastSavedGear.shieldId || null;
          }
          ['weapon', 'shield', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (bs) {
            rf.equipment[bs] = u.equipment[bs] || null;
          });
        }
        if (isNonLethalDuel) {
          battle.lordDiedInBattle = false;
          if (lord) lord.health = Math.max(15, u.hp > 0 ? u.hp : 25);
          if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
          if (battle.status === 'victory' && DG.Roster && DG.Roster.grantXpAndLevelUp) {
            DG.Roster.grantXpAndLevelUp(state, rf, Math.round(battle.xpEarned * 0.45));
          }
          survivedMercs.push(rf);
        } else if (u.alive && !battle.lordDiedInBattle) {
          if (lord) lord.health = Math.max(5, u.hp);
          if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
          if (battle.status === 'victory' && DG.Roster && DG.Roster.grantXpAndLevelUp) {
            DG.Roster.grantXpAndLevelUp(state, rf, Math.round(battle.xpEarned * 0.45));
          }
          if (battle.status === 'victory' && DG.Roster && DG.Roster.recordWeaponBattleHistory) {
            DG.Roster.recordWeaponBattleHistory(state, rf, { kills: u._killsThisBattle || 0, lordOrBossKills: u._lordOrBossKillsThisBattle || 0 });
          }
          survivedMercs.push(rf);
        } else {
          // Смерть лорда в бою: рятуємо іменні/реліквійні/легендарні предмети для передачі спадкоємцю
          if (rf.equipment && state.dynasty) {
            state.dynasty._pendingHeirlooms = state.dynasty._pendingHeirlooms || [];
            ['weapon', 'armor'].forEach(function (hsl) {
              var hid = rf.equipment[hsl];
              var hDef = hid && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[hid] : null;
              if (hDef && (hDef.isNamed || hDef.isRelic || hDef.isFamed)) {
                if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, hid, { forceKeep: true, silent: true });
                else if (Array.isArray(state.armory)) state.armory.push(hid);
                state.dynasty._pendingHeirlooms.push({ slot: hsl, id: hid });
                rf.equipment[hsl] = null;
              }
            });
          }
        }
        return;
      }

      if (u.alive || isTournament) {
        if (u.equipment && rf.equipment) {
          if (u.werewolfBeastMode && u._beastSavedGear) {
            u.equipment.weapon = u._beastSavedGear.weaponId || null;
            u.equipment.shield = u._beastSavedGear.shieldId || null;
          }
          ['weapon', 'shield', 'accessory', 'bag1', 'bag2', 'bag3', 'bag4'].forEach(function (bs) {
            rf.equipment[bs] = u.equipment[bs] || null;
          });
        }
        rf.hp = Math.max(isTournament ? 12 : 5, u.hp);
        if (u.isHeir && u.charId && state.characters[u.charId]) {
          state.characters[u.charId].health = rf.hp;
        }
        if (battle.status === 'victory' && DG.Roster && DG.Roster.grantXpAndLevelUp) {
          DG.Roster.grantXpAndLevelUp(state, rf, Math.round(battle.xpEarned * 0.4));
        }
        if (battle.status === 'victory' && DG.Roster && DG.Roster.recordWeaponBattleHistory) {
          DG.Roster.recordWeaponBattleHistory(state, rf, { kills: u._killsThisBattle || 0, lordOrBossKills: u._lordOrBossKillsThisBattle || 0 });
        }
        survivedMercs.push(rf);
      } else {
        if (battle.status === 'victory' && Math.random() < 0.5) {
          if (u.equipment && rf.equipment) {
            ['bag1', 'bag2', 'bag3', 'bag4'].forEach(function (bs) {
              rf.equipment[bs] = u.equipment[bs] || null;
            });
          }
          rf.hp = Math.max(8, Math.round(rf.maxHp * 0.25));
          var keys = Object.keys(DG.Data.PERMANENT_INJURIES).filter(function (ik) {
            return !Array.isArray(rf.injuries) || rf.injuries.indexOf(ik) === -1;
          });
          var pickInj = DG.Utils.pick(keys);
          if (pickInj) {
            DG.Roster.applyPermanentInjury(state, rf, pickInj);
            battle.newInjuries.push({ name: rf.name, injury: DG.Data.PERMANENT_INJURIES[pickInj].name });
          }
          survivedMercs.push(rf);
        } else {
          battle.fallenMercs.push(rf.name);
          battle.fallenHeroDetails.push({ name: rf.name, role: rf.role || 'Боєць', isLord: false });
        }
      }
    });

    state.roster = survivedMercs;
    state.reserve = state.reserve || [];

    // Звірі-супутники: повернення в інвентар власника або безповоротна втрата при загибелі
    if (Array.isArray(battle.releasedCompanions) && battle.releasedCompanions.length) {
      var rosterById = {};
      (state.roster || []).forEach(function (rf2) {
        rosterById[rf2.id] = rf2;
      });
      battle.releasedCompanions.forEach(function (entry) {
        var ownerUnit = unitBySource[entry.ownerSourceId] || battle.units.find(function (bu) { return bu.uid === entry.ownerUid; });
        if (ownerUnit) {
          ownerUnit.releasedInCombat = false;
          if (ownerUnit._releasedInCombatBySlot) ownerUnit._releasedInCombatBySlot[entry.ownerSlot] = false;
        }
        var compEntity = battle.units.find(function (bu) { return bu.uid === entry.compUid; });
        var compSurvived = Boolean(isTournament || (entry.survived && compEntity && compEntity.alive));
        entry.releasedInCombat = false;
        var ownerFighter = entry.ownerSourceId ? rosterById[entry.ownerSourceId] : null;
        if (compSurvived) {
          if (ownerFighter && ownerFighter.equipment) {
            ownerFighter.equipment[entry.ownerSlot] = entry.itemId;
          } else if (Array.isArray(state.armory) && entry.itemId) {
            if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, entry.itemId, { forceKeep: true, silent: true });
            else state.armory.push(entry.itemId);
            if (DG.Dynasty && DG.Dynasty.addEventLog) {
              DG.Dynasty.addEventLog(state, '◆ Вцілілий супутник «' + entry.itemName + '» повернувся в обоз після загибелі господаря.', 'normal');
            }
          }
        } else {
          if (ownerFighter && ownerFighter.equipment) {
            ownerFighter.equipment[entry.ownerSlot] = null;
            if (DG.Roster && DG.Roster.computeFighterCombatStats) {
              var chRef = ownerFighter.isLord
                ? (state.characters && state.dynasty && state.characters[state.dynasty.currentLordId])
                : (ownerFighter.charId && state.characters ? state.characters[ownerFighter.charId] : null);
              DG.Roster.computeFighterCombatStats(ownerFighter, chRef || null);
            }
          }
          pushBattleLog(battle, '✕ Предмет «' + entry.itemName + '» втрачено — супутник загинув у бою.');
          if (DG.Dynasty && DG.Dynasty.addEventLog) {
            DG.Dynasty.addEventLog(state, '◆ Супутник «' + entry.itemName + '» загинув у бою та назавжди втрачений.', 'bad');
          }
        }
      });
    }
    if (state.party) state.party.daysSinceBattle = 0;
    if (lord && lord.bloodHungerPenalty && battle.status === 'victory') {
      lord.bloodHungerPenalty = 0;
      if (DG.Roster && DG.Roster.syncLordFighter) DG.Roster.syncLordFighter(state);
    }

    if (battle.status === 'victory' && isTournament) {
      var rNumT = enc.tournamentRound || 1;
      if (state.tournament) {
        state.tournament.playerRound = Math.max(state.tournament.playerRound || 1, rNumT + 1);
        if (rNumT >= 3) state.tournament.completed = true;
      }
      battle.lootGold = rNumT >= 3 ? 450 : 120;
      battle.lootFood = 0;
      state.resources.gold += battle.lootGold;
      state.resources.fame += rNumT >= 3 ? 75 : 25;
      if (rNumT >= 3 && DG.Data.ITEMS && DG.Data.ITEMS.tournament_blade) {
        if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, 'tournament_blade', { forceKeep: true });
        else state.armory.push('tournament_blade');
        battle.lootItems.push(DG.Data.ITEMS.tournament_blade.name);
        if (DG.Stronghold && DG.Stronghold.awakenRelicEpithet) {
          DG.Stronghold.awakenRelicEpithet(state, null, 'tourney_champion', 'Перемога на Королівському Турнірі');
        }
        DG.Dynasty.addEventLog(state, '★ ТРІУМФ НА ТУРНІРІ! Здобуто +' + battle.lootGold + ' зол., +75 Слави та «Турнірний клинок чемпіона»!', 'dynasty');
      } else {
        DG.Dynasty.addEventLog(state, '★ Перемога у ' + rNumT + '-му раунді Королівського Турніру (+' + battle.lootGold + ' зол.).', 'good');
      }
      if (onBattleFinishCallback) onBattleFinishCallback(battle);
      return;
    }
    if (battle.status !== 'victory' && isTournament) {
      DG.Dynasty.addEventLog(state, '◈ Поразка на турнірній арені (' + (enc.title || 'Турнір') + ') — боєць відбувся синцями.', 'normal');
      if (onBattleFinishCallback) onBattleFinishCallback(battle);
      return;
    }

    if (battle.status === 'victory') {
      if (DG.Roster && DG.Roster.addBondProgress && battle.adjacentPairs) {
        Object.keys(battle.adjacentPairs).forEach(function (pk) {
          var parts = pk.split('|');
          if (parts.length === 2) {
            DG.Roster.addBondProgress(state, parts[0], parts[1], 1);
          }
        });
      }
      if (lord && lord.achievements) {
        lord.achievements.battlesWon = (lord.achievements.battlesWon || 0) + 1;
        var enemyKills = battle.units.filter(function (u) { return !u.isPlayerSide && !u.alive; }).length;
        lord.achievements.enemiesKilled = (lord.achievements.enemiesKilled || 0) + enemyKills;
      }
      if (DG.Roster && DG.Roster.adjustSatisfaction) {
        DG.Roster.adjustSatisfaction(state, 8, 'перемога в бою');
      }

      // Підняті некромантом зомбі, що вижили в бою, приєднуються до загону (за наявності слотів)
      if (DG.Roster && DG.Roster.createRisenZombieFighter) {
        var necrosAlive = battle.units.filter(function (u) {
          return u.isPlayerSide && u.alive && u.specialClass === 'necromancer';
        });
        var zombieCap = DG.Roster.getZombieCap ? DG.Roster.getZombieCap(state, necrosAlive) : (necrosAlive.length * 3);
        var currentZombies = DG.Roster.countWarbandZombies
          ? DG.Roster.countWarbandZombies(state)
          : (state.roster || []).concat(state.reserve || []).filter(function (f) { return f.isZombie; }).length;
        var risenSurvivors = battle.units.filter(function (u) {
          return u.isPlayerSide && u.isZombie && u.alive && !u.sourceId && u.summonedByPlayer;
        });
        risenSurvivors.forEach(function (rz) {
          if (currentZombies >= zombieCap) return;
          var maxActZ = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
          var maxResZ = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
          var canPutActive = state.roster.length < maxActZ;
          var canPutReserve = (state.reserve || []).length < maxResZ;
          if (!canPutActive && !canPutReserve) return;
          var newZ = DG.Roster.createRisenZombieFighter(state, rz.corpseMeta || { name: rz.name, maxHp: rz.maxHp, melee: rz.meleeSkill, def: rz.meleeDef, weaponId: rz.weaponId, armorId: rz.equipment && rz.equipment.armor, helmetId: rz.equipment && rz.equipment.helmet }, necrosAlive[0]);
          newZ.hp = Math.max(5, Math.min(newZ.maxHp, rz.hp));
          if (canPutActive) state.roster.push(newZ);
          else state.reserve.push(newZ);
          currentZombies += 1;
          DG.Dynasty.addEventLog(state, '† Піднятий зомбі «' + newZ.name + '» приєднався до армії некроманта (0 їжі, 0 зол./д).', 'good');
        });
      }

      // Обернуті Укусом вампіра вороги поповнюють загін новонаверненими вампірами
      if (DG.Roster && DG.Data.RECRUIT_ARCHETYPES && DG.Data.RECRUIT_ARCHETYPES.cursed) {
        var vampArch = DG.Data.RECRUIT_ARCHETYPES.cursed.find(function (a) { return a.specialClass === 'vampire'; });
        battle.units.forEach(function (tu) {
          if (tu.isPlayerSide || tu.fled || !tu.vampireTurned || !vampArch) return;
          var maxActV = DG.Roster.getMaxLivingActiveSize ? DG.Roster.getMaxLivingActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
          var maxResV = DG.Roster.getMaxLivingReserveSize ? DG.Roster.getMaxLivingReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
          var livAct = state.roster.filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
          var livRes = (state.reserve || []).filter(function (x) { return !x.isZombie && !x.isUndead; }).length;
          var canVAct = livAct < maxActV && state.roster.length < (DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : maxActV);
          var canVRes = livRes < maxResV && (state.reserve || []).length < (DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : maxResV);
          if (!canVAct && !canVRes) return;
          var turnedF = DG.Roster.createMercenaryFromArch(vampArch, Math.random);
          turnedF.name = tu.name;
          turnedF.role = 'Новонавернений Вампір';
          if (canVAct) state.roster.push(turnedF);
          else state.reserve.push(turnedF);
          DG.Dynasty.addEventLog(state, '◆ Обернутий ' + turnedF.name + ' став Вампіром і присягнув вашому Клану!', 'dynasty');
        });
      }

      // Трофеї монстрів, нежиті й орків
      if (DG.Stronghold && DG.Stronghold.addTrophy) {
        var trophyCounts = { wolf_pelt: 0, cursed_bone: 0, monster_fang: 0 };
        battle.units.forEach(function (u) {
          if (u.isPlayerSide || u.alive) return;
          if (u.isBeast) {
            trophyCounts.wolf_pelt += 1;
            if (u.isCommander || (enc.tier || 1) >= 2) trophyCounts.monster_fang += 1;
          } else if (u.isUndead) {
            trophyCounts.cursed_bone += 1;
          } else if (u.isOrc) {
            trophyCounts.monster_fang += 1;
          }
        });
        Object.keys(trophyCounts).forEach(function (tId) {
          if (trophyCounts[tId] > 0) {
            DG.Stronghold.addTrophy(state, tId, trophyCounts[tId]);
            var tInfo = DG.Data.TROPHIES && DG.Data.TROPHIES[tId];
            if (tInfo) battle.lootItems.push(tInfo.name + ' x' + trophyCounts[tId]);
          }
        });
      }

      // Віварій Чумного Лікаря: захоплення переможеного монстра на мутагени
      if (state.originId === 'plague_doctor') {
        if (!Array.isArray(state.vivarium)) state.vivarium = [];
        if (state.vivarium.length < 6) {
          var capMon = battle.units.find(function (u) {
            return !u.isPlayerSide && !u.alive && (u.isWerewolf || u.isVampire || u.isUndead || u.isBeast);
          });
          if (capMon) {
            var specEntry = {
              id: DG.Utils.nextId('viv'),
              name: capMon.name,
              kind: capMon.isVampire ? 'vampire' : (capMon.isUndead ? 'undead' : 'beast'),
              year: state.date ? state.date.year : 1142
            };
            state.vivarium.push(specEntry);
            battle.lootItems.push('✧ У Віварій: ' + capMon.name);
            DG.Dynasty.addEventLog(state, '✧ Чумний Лікар захопив істоту «' + capMon.name + '» до Віварію для дослідів!', 'good');
          }
        }
      }

      if (enc.kind === 'wandering_hero_duel') {
        var whRes = (DG.WorldSim && typeof DG.WorldSim.applyHeroDuelOutcome === 'function')
          ? DG.WorldSim.applyHeroDuelOutcome(state, enc.duelHeroId, true)
          : null;
        battle.lootGold = (whRes && whRes.goldReward) ? whRes.goldReward : 55;
        battle.lootFood = 0;
        battle.duelSummaryText = (whRes && whRes.msg) ? whRes.msg : 'Поєдинок честі виграно!';
        if (onBattleFinishCallback) onBattleFinishCallback(battle);
        return;
      }
      if (enc.kind === 'trial_by_combat') {
        battle.lootGold = 150;
        battle.lootFood = 10;
        state.resources.gold += battle.lootGold;
        state.resources.fame += 45;
        var fHouse = enc.enemyHouseId ? state.houses.find(function (h) { return h.id === enc.enemyHouseId; }) : null;
        if (fHouse) {
          fHouse.isFeud = false;
          fHouse.relation = DG.Utils.clamp((fHouse.relation || -50) + 55, -20, 40);
          DG.Dynasty.addEventLog(state, '§ БОЖИЙ СУД ВИГРАНО! Ворогування з Домом «' + fHouse.name + '» завершено (+150 зол., +45 Слави).', 'dynasty');
        }
        if (onBattleFinishCallback) onBattleFinishCallback(battle);
        return;
      }
      var tier = enc.tier || 1;
      var curTotalDay = (state.day || 1);
      state.lastBattleWonDay = curTotalDay;
      if (tier >= 3 || enc.isBoss || enc.kind === 'castle_siege') {
        state.lastMajorVictoryDay = curTotalDay;
      }
      if (enc.kind === 'graveyard' || enc.kind === 'crimson_crypt' || enc.kind === 'legendary_lair' || enc.kind === 'lair') {
        state.lastRuinClearedDay = curTotalDay;
      }
      battle.lootGold = (enc.rewardGold || (40 + tier * 35)) + (enc.cargoGold || 0) + DG.Utils.randInt(10, 35);
      battle.lootFood = (enc.rewardFood || (12 + tier * 10)) + (enc.cargoFood || 0);
      state.resources.gold += battle.lootGold;
      DG.World.addFood(state, battle.lootFood);
      state.resources.fame += 15 + tier * 8;

      if (Math.random() < 0.72) {
        var tierItems = Object.keys(DG.Data.ITEMS).filter(function (k) {
          var it = DG.Data.ITEMS[k];
          return it && it.tier <= Math.min(3, tier + 1) && !it.hiddenFromShop && !it.isSiegeRam && !it.isNatural && !it.isRelic && !it.isFamed && k !== 'tournament_blade';
        });
        var itemId = DG.Utils.pick(tierItems);
        if (itemId) {
          if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, itemId);
          else state.armory.push(itemId);
          battle.lootItems.push(DG.Data.ITEMS[itemId].name);
        }
      }

      var destroyedHostilePoi = null;
      if (enc.poiId && Array.isArray(state.world.pois)) {
        var poiIdx = state.world.pois.findIndex(function (p) { return p.id === enc.poiId; });
        if (poiIdx !== -1) {
          var poi = state.world.pois[poiIdx];
          if (poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' ||
              poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || poi.type === 'black_mire') {
            destroyedHostilePoi = poi;
            var localH = state.houses.find(function (h) { return h.id === poi.houseId; });
            if (localH && !localH.isPlayer) {
              localH.relation = DG.Utils.clamp(localH.relation + 12, -100, 100);
            }
            state.world.pois.splice(poiIdx, 1);
            // Знищення лігва робить сусідні села багатшими й безпечнішими
            state.world.pois.forEach(function (v) {
              if (v.type === 'village' && DG.Utils.dist(v.x, v.y, poi.x, poi.y) <= 45) {
                v.prosperity = Math.min(100, (v.prosperity || 60) + 10);
                v.underThreat = false;
              }
            });
          } else if (poi.type === 'village' && enc.kind === 'village_raid') {
            poi.raidedMonths = 4;
            poi.prosperity = Math.max(15, (poi.prosperity || 60) - 22);
            var ownerH = state.houses.find(function (h) { return h.id === poi.houseId; });
            if (ownerH && !ownerH.isPlayer) {
              ownerH.relation = DG.Utils.clamp(ownerH.relation - 45, -100, 100);
              ownerH.raidedByPlayerCount = (ownerH.raidedByPlayerCount || 0) + 1;
              if (ownerH.relation < -50) ownerH.isFeud = true;
              if (ownerH.raidedByPlayerCount >= 2) {
                ownerH.bloodVendetta = true;
                if (DG.WorldSim && DG.WorldSim.trySpawnBountyHunter) {
                  DG.WorldSim.trySpawnBountyHunter(state, ownerH);
                }
              }
            }
          } else if (poi.type === 'village' && enc.kind === 'village_defense') {
            poi.underThreat = false;
            poi.threatMonthsLeft = 0;
            poi.prosperity = Math.min(100, (poi.prosperity || 60) + 8);
            var dHouse = state.houses.find(function (h) { return h.id === poi.houseId; });
            if (dHouse && !dHouse.isPlayer) {
              dHouse.relation = DG.Utils.clamp(dHouse.relation + 12, -100, 100);
            }
          } else if (poi.type === 'orc_stronghold' && enc.kind === 'orc_chieftain_duel') {
            poi.orcDuelWon = true;
            if (!state.factionRelations) state.factionRelations = {};
            state.factionRelations.orc = Math.max(25, (state.factionRelations.orc || 0) + 45);
            state.resources.gold = (state.resources.gold || 0) + 60;
            state.resources.fame = (state.resources.fame || 0) + 40;
            DG.Dynasty.addEventLog(state, '† Поєдинок честі виграно! Клан «' + poi.name + '» визнав вашу силу й відкрив торгівлю (+60 зол., +40 Слави)!', 'dynasty');
          } else if (poi.type === 'cursed_haven' && enc.kind === 'cursed_haven_raid') {
            poi.defeated = true;
            state.resources.gold = (state.resources.gold || 0) + 260;
            state.resources.fame = (state.resources.fame || 0) + 55;
            (state.houses || []).forEach(function (h) {
              if (!h.isPlayer) h.relation = DG.Utils.clamp((h.relation || 0) + 12, -100, 100);
            });
            DG.Dynasty.addEventLog(state, '☩ «' + poi.name + '» розгромлено! Орден виплатив нагороду +260 золота й +55 Слави!', 'dynasty');
          } else if ((poi.type === 'orc_stronghold' || poi.type === 'elven_sanctuary' || poi.type === 'dwarf_citadel') && enc.kind === 'faction_storm') {
            poi.defeated = true;
            state.resources.gold = (state.resources.gold || 0) + 220;
            state.resources.fame = (state.resources.fame || 0) + 45;
            DG.Dynasty.addEventLog(state, '‡ Штурм «' + poi.name + '» завершено перемогою (+220 зол., +45 Слави)!', 'dynasty');
          }
        }
      }

      if (enc.roamingId && Array.isArray(state.world.roamingParties)) {
        state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== enc.roamingId; });
      }

      if (DG.LivingStory) {
        if (enc.commander && DG.LivingStory.captureCommander) {
          DG.LivingStory.captureCommander(state, enc.commander);
        }
        if (enc.isStoryBattle && DG.LivingStory.onStoryBattleVictory) {
          DG.LivingStory.onStoryBattleVictory(state, enc);
        }
        if (DG.LivingStory.progressSquadGoalsOnVictory) {
          DG.LivingStory.progressSquadGoalsOnVictory(state);
        }
      }

      // Погіршення стосунків при нападі на каравани / ополчення / селян Дому
      if (enc.enemyHouseId && (enc.kind === 'trade_caravan' || enc.kind === 'supply_caravan' || enc.kind === 'militia' || enc.kind === 'peasants')) {
        var victimHouse = state.houses.find(function (h) { return h.id === enc.enemyHouseId; });
        if (victimHouse && !victimHouse.isPlayer) {
          victimHouse.relation = DG.Utils.clamp(victimHouse.relation - 30, -100, 100);
          if (victimHouse.relation < -50 && !victimHouse.isKing) victimHouse.isFeud = true;
        }
      }

      // Прогрес глобальної кризи
      if (enc.kind === 'crisis_final_battle' && state.crisis && state.crisis.active) {
        state.resources.gold += 600;
        state.resources.fame += 180;
        battle.lootGold += 600;
        if (DG.World && DG.World.resolveCrisis) {
          DG.World.resolveCrisis(state);
        }
        DG.Dynasty.addEventLog(state, '‡ ФІНАЛЬНУ БИТВУ КРИЗИ ВИГРАНО! Край урятовано (+600 зол., +180 Слави, Золотий Вік)!', 'dynasty');
      } else if (state.crisis && state.crisis.active) {
        var cId = state.crisis.active;
        var countsTowardCrisis = enc.isCrisis ||
          (cId === 'greenskin_invasion' && (enc.kind === 'orc_camp' || enc.kind === 'orc_raider' || enc.kind === 'crisis_orc')) ||
          (cId === 'undead_scourge' && (enc.kind === 'graveyard' || enc.kind === 'undead_horde' || enc.kind === 'crisis_undead')) ||
          (cId === 'noble_war' && enc.kind === 'crisis_noble') ||
          (cId === 'world_war' && enc.kind === 'crisis_world_war') ||
          (cId === 'peasant_revolution' && enc.kind === 'crisis_revolution') ||
          (cId === 'barons_schism' && enc.kind === 'crisis_schism') ||
          (cId === 'fanatic_crusade' && enc.kind === 'crisis_crusade') ||
          (cId === 'eclipse_invasion' && (enc.kind === 'crisis_eclipse' || enc.kind === 'crisis_crusade')) ||
          (cId === 'northern_horde' && enc.kind === 'crisis_horde') ||
          (cId === 'great_plague' && enc.kind === 'crisis_plague') ||
          (cId === 'inquisition_hunt' && enc.kind === 'crisis_inquisition') ||
          (cId === 'blood_moon' && enc.kind === 'crisis_blood_moon');
        if (countsTowardCrisis) {
          var step = destroyedHostilePoi ? 2 : 1;
          state.crisis.threatRemaining = Math.max(0, (state.crisis.threatRemaining || 1) - step);
          state.crisis.playerContribution = (state.crisis.playerContribution || 0) + step;
          state.crisis.worldDefense = DG.Utils.clamp((state.crisis.worldDefense || 50) + step * 18, 0, 100);
          if ((state.crisis.threatRemaining <= 0 || state.crisis.worldDefense >= 100) && DG.World.resolveCrisis) {
            DG.World.resolveCrisis(state, { outcome: 'player_victory' });
          }
        }
      }

      // Порятунок власного торгового каравану
      if (enc.isCaravanRescue && enc.rescueCaravanId && state.world && Array.isArray(state.world.roamingParties)) {
        var rescuedPc = state.world.roamingParties.find(function (rp) { return rp.id === enc.rescueCaravanId; });
        if (rescuedPc) {
          if (rescuedPc.attackerInfo && rescuedPc.attackerInfo.roamingId) {
            state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== rescuedPc.attackerInfo.roamingId; });
          }
          rescuedPc.underAttack = false;
          rescuedPc.rescueDaysLeft = 0;
          rescuedPc.attackerInfo = null;
        }
        if (state.pendingCaravanAlert && state.pendingCaravanAlert.caravanId === enc.rescueCaravanId) {
          state.pendingCaravanAlert = null;
        }
        state.resources.gold += 40;
        battle.lootGold += 40;
        state.resources.fame += 15;
        DG.Dynasty.addEventLog(state, '▸ Власний торговий караван врятовано! (+40 зол., +15 Слави)', 'good');
      }

      if (enc.kind === 'inquisitor_squad' && state.crusade && state.crusade.active) {
        state.crusade.squadsDefeated = (state.crusade.squadsDefeated || 0) + 1;
        if (state.crusade.squadsDefeated >= (state.crusade.targetDefeats || 3)) {
          state.crusade.active = false;
          state.resources.fame = (state.resources.fame || 0) + 120;
          DG.Dynasty.addEventLog(state, '◆ ХРЕСТОВИЙ ПОХІД РОЗГРОМЛЕНО! Армії Інквізиції відступили перед вашою міццю (+120 Слави)!', 'dynasty');
          if (DG.WorldSim && DG.WorldSim.pushWorldNews) {
            DG.WorldSim.pushWorldNews(state, '● Хрестовий похід проти Дому «' + state.dynasty.houseName + '» захлинувся у крові!', 'Континент', 'dynasty', true);
          }
        }
      }

      // Перемога над Мисливцями за Головами (Немезида): Іменна зброя Tier 3 + мир + КД 25 днів
      if (enc.kind === 'bounty_hunter') {
        if (!state.bountySystem || typeof state.bountySystem !== 'object') {
          state.bountySystem = { cooldownDays: 25, activePartyId: null, totalDefeated: 0 };
        }
        state.bountySystem.cooldownDays = 25;
        state.bountySystem.activePartyId = null;
        state.bountySystem.totalDefeated = (state.bountySystem.totalDefeated || 0) + 1;

        var bContractHouseId = enc.bountyContractHouseId || enc.enemyHouseId;
        var bHouse = bContractHouseId ? state.houses.find(function (h) { return h.id === bContractHouseId; }) : null;
        if (bHouse) {
          bHouse.bloodVendetta = false;
          bHouse.isFeud = false;
          bHouse.permanentFeud = false;
          bHouse.relation = Math.max(bHouse.relation || -50, -10);
        }
        if (DG.Stronghold && DG.Stronghold.generateFamedItem) {
          var bFamed = DG.Stronghold.generateFamedItem(state, 'boss_blood_patriarch') || DG.Stronghold.generateFamedItem(state);
          if (bFamed) battle.lootItems.push('★ ' + bFamed.name + ' (Нагорода Немезиди Tier 3)');
        }
        DG.Dynasty.addEventLog(
          state,
          '‡ Капітана Мисливців за Головами подолано!' + (bHouse ? (' Дім «' + bHouse.name + '» уклав мир та скасував Кровну Помсту.') : ''),
          'dynasty'
        );
      }

      if (state.activeContract && (enc.isContractEventCombat || (state.activeContract.targetPoiId && state.activeContract.targetPoiId === enc.poiId) || (state.activeContract.targetRoamingId && state.activeContract.targetRoamingId === enc.roamingId))) {
        var employer = state.houses.find(function (h) { return h.id === state.activeContract.employerHouseId; });
        var bonusGold = state.activeContract.rewardGold || 90;
        state.resources.gold += bonusGold;
        battle.lootGold += bonusGold;
        if (employer) employer.relation = DG.Utils.clamp(employer.relation + 16, -100, 100);
        DG.Dynasty.addEventLog(state, 'Контракт виконано! Отримано нагороду +' + bonusGold + ' золота.', 'dynasty');
        if (DG.World && DG.World.markContractCompleted) DG.World.markContractCompleted(state, state.activeContract);
        state.activeContract = null;
      }

      if (enc.kind === 'castle_siege' && enc.castleId && DG.World && typeof DG.World.transferCastleOwnership === 'function') {
        var siegeCastle = (state.world && state.world.castles) ? state.world.castles.find(function (c) { return c.id === enc.castleId; }) : null;
        var prevHouse = enc.enemyHouseId ? state.houses.find(function (h) { return h.id === enc.enemyHouseId; }) : null;
        var wasCapital = Boolean((siegeCastle && siegeCastle.isCapital) || (prevHouse && prevHouse.isKing) || enc.isCrownWar);
        DG.World.transferCastleOwnership(state, enc.castleId, state.dynasty.playerHouseId);
        if (state.claims && enc.enemyHouseId) delete state.claims[enc.enemyHouseId];
        state.resources.fame += 60;
        if (wasCapital && state.crownFaction && state.crownFaction.activeWar && DG.Dynasty && DG.Dynasty.crownPlayerKing) {
          DG.Dynasty.crownPlayerKing(state, siegeCastle ? siegeCastle.kingdomId : state.crownFaction.targetKingdomId);
        }
        if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
      }

      // Легендарні лігва та іменні артефакти
      if (enc.kind === 'legendary_lair' && enc.poiId && state.world && Array.isArray(state.world.pois)) {
        var legPoi = state.world.pois.find(function (p) { return p.id === enc.poiId; });
        if (legPoi) legPoi.defeated = true;
        var bossKeyFin = enc.bossId || (legPoi && legPoi.bossId);
        if (DG.Stronghold && DG.Stronghold.generateFamedItem) {
          var famedDrop = DG.Stronghold.generateFamedItem(state, bossKeyFin);
          if (famedDrop) {
            battle.lootItems.push('★ ' + famedDrop.name + ' (Іменний артефакт)');
          }
        }
        if (DG.Stronghold && DG.Stronghold.awakenRelicEpithet) {
          var epKey = bossKeyFin === 'boss_orc_titan' ? 'titan_slayer' : 'undead_bane';
          DG.Stronghold.awakenRelicEpithet(state, null, epKey, 'Перемога над босом: ' + (enc.title || 'Легендарне лігво'));
        }
        if (DG.World && DG.World.checkEndgameCrisisTrigger) {
          DG.World.checkEndgameCrisisTrigger(state);
        }
      } else if ((enc.tier || 1) >= 3 && Math.random() < 0.28 && DG.Stronghold && DG.Stronghold.generateFamedItem) {
        var bonusFamed = DG.Stronghold.generateFamedItem(state);
        if (bonusFamed) {
          battle.lootItems.push('★ ' + bonusFamed.name);
        }
      }

      // Трофеї Прапора: бонус до здобичі золота в бою
      var finTrophyBon = (DG.LivingStory && DG.LivingStory.getBannerTrophyBonuses) ? DG.LivingStory.getBannerTrophyBonuses(state) : null;
      if (finTrophyBon && finTrophyBon.goldPct > 0 && battle.lootGold > 0) {
        var extraTrophyGold = Math.round(battle.lootGold * finTrophyBon.goldPct);
        state.resources.gold += extraTrophyGold;
        battle.lootGold += extraTrophyGold;
      }

      // Полювання на іменних чудовиськ (трофей прапора + нагорода + слава)
      if (enc.isMonsterHunt && enc.monsterHuntId && DG.LivingStory && DG.LivingStory.completeMonsterHunt) {
        var mhRes = DG.LivingStory.completeMonsterHunt(state, enc.monsterHuntId);
        if (mhRes && mhRes.hunt) {
          battle.lootGold += (mhRes.hunt.rewardGold || 0);
          if (mhRes.trophy) {
            battle.lootItems.push('⚑ Трофей Прапора: ' + mhRes.trophy.name + ' (' + mhRes.trophy.bonusText + ')');
          }
        }
      }

      // Вдячний селянин-доброволець після порятунку хутора (точка знахідки)
      if (enc.recruitAfterWin && DG.Roster && DG.Roster.createRecruit && Array.isArray(state.roster)) {
        var maxCapFin = DG.Roster.getMaxWarbandSize ? DG.Roster.getMaxWarbandSize(state) : 12;
        if (state.roster.length < maxCapFin) {
          var gratefulRec = DG.Roster.createRecruit(Math.random, 'novice');
          gratefulRec.role = 'Вдячний ополченець';
          gratefulRec.wage = Math.max(2, (gratefulRec.wage || 4) - 2);
          state.roster.push(gratefulRec);
          battle.lootItems.push('★ Доброволець приєднався: ' + gratefulRec.name);
        }
      }

      if (DG.LivingStory && DG.LivingStory.evaluateAmbitionProgress) {
        DG.LivingStory.evaluateAmbitionProgress(state);
      }

      if (enc.enemyHouseId) {
        var eHouse = state.houses.find(function (h) { return h.id === enc.enemyHouseId; });
        var cmdUnit = battle.units.find(function (u) { return !u.isPlayerSide && u.isCommander && !u.fled; });
        if (eHouse && cmdUnit && (cmdUnit.surrendered || cmdUnit.alive || Math.random() < 0.65)) {
          var lordChar = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
          var rMult = 1 + ((lordChar && lordChar.ransomBonus) || 0);
          battle.prisoner = {
            name: cmdUnit.name,
            dna: cmdUnit.dna,
            age: cmdUnit.age,
            houseId: eHouse.id,
            houseName: eHouse.name,
            heraldryColor: eHouse.heraldry.primary,
            ransomGold: Math.round((eHouse.isKing ? 300 : 185) * rMult)
          };
        }
      }

      // Захоплення пересічних ворогів-людей у полон для подальшого вербування
      if (!battle.isSandArena && DG.Roster && typeof DG.Roster.addCaptive === 'function') {
        var humanFoes = battle.units.filter(function (u) {
          return !u.isPlayerSide && !u.fled && !u.vampireTurned && !u.isCommander && !u.isBeast && !u.isOrc && !u.isUndead;
        });
        var capCount = Math.min(2, humanFoes.length);
        for (var ci = 0; ci < capCount; ci++) {
          if (Math.random() < 0.65) {
            var cUnit = humanFoes[ci];
            var added = DG.Roster.addCaptive(state, {
              name: cUnit.name,
              role: 'Полонений ' + (cUnit.role || 'воїн'),
              weaponId: cUnit.weaponId,
              shieldId: cUnit.shieldId,
              dna: cUnit.dna
            });
            if (added) {
              battle.capturedSoldiers = battle.capturedSoldiers || [];
              battle.capturedSoldiers.push(added.name);
            }
          }
        }
      }

      DG.Dynasty.addEventLog(state, 'Перемога в бою (' + enc.title + ')! Здобич: +' + battle.lootGold + ' зол., +' + battle.lootFood + ' їжі.', 'good');
      if (DG.Meta) {
        if (typeof DG.Meta.unlock === 'function') {
          DG.Meta.unlock('first_blood', state);
          if (enc.kind === 'legendary_lair') DG.Meta.unlock('slayer_of_legends', state);
        }
        if (typeof DG.Meta.checkStateMilestones === 'function') {
          DG.Meta.checkStateMilestones(state);
        }
      }
    } else if (battle.status === 'retreat') {
      state.resources.fame = Math.max(0, state.resources.fame - 10);
      if (DG.Roster && DG.Roster.adjustSatisfaction) {
        DG.Roster.adjustSatisfaction(state, -12, 'відступ з бою');
      }
      DG.Dynasty.addEventLog(state, 'Загін відступив з поля бою (' + enc.title + ').', 'normal');
    } else {
      state.resources.fame = Math.max(0, state.resources.fame - 20);
      state.resources.gold = Math.max(0, state.resources.gold - 40);
      if (DG.Roster && DG.Roster.adjustSatisfaction) {
        DG.Roster.adjustSatisfaction(state, -15, 'поразка');
      }
      DG.Dynasty.addEventLog(state, 'Нищівна поразка у бою (' + enc.title + ')!', 'danger');
    }

    if (battle.lordDiedInBattle || battle.status === 'defeat') {
      if (lord && lord.isAlive) {
        lord.health = battle.status === 'defeat' && !battle.lordDiedInBattle ? 15 : 0;
      }
      if (battle.lordDiedInBattle && lord && lord.isAlive) {
        battle.fallenHeroDetails.unshift({ name: lord.name, role: 'Голова Дому', isLord: true });
        DG.Dynasty.triggerLordDeath(state, lord, 'Загинув у бою');
      }
    }

    if (battle.status === 'defeat' && state.roster.length === 0 && (!state.reserve || state.reserve.length === 0)) {
      if (DG.Meta && typeof DG.Meta.recordHallOfFame === 'function') {
        DG.Meta.recordHallOfFame(state, 'Поліг у бою проти «' + (enc.title || 'ворогів') + '»', { isVictory: false });
      } else if (DG.Storage && typeof DG.Storage.recordHallOfFame === 'function') {
        DG.Storage.recordHallOfFame(state, 'Поліг у бою проти «' + (enc.title || 'ворогів') + '»', { isVictory: false });
      }
    }

    if (state && state.ironman && DG.Storage && typeof DG.Storage.saveAuto === 'function') {
      var reasonTag = (battle.lordDiedInBattle || (battle.fallenMercs && battle.fallenMercs.length > 0)) ? 'ironman_death' : 'ironman_post_combat';
      DG.Storage.saveAuto(state, reasonTag);
    }

    // Підсумок Кровної Помсти (якщо бій був за Кровну Помсту або проти Мисливців за Головами / ворожого Дому)
    var vendettaHouseId = enc.bountyContractHouseId || enc.enemyHouseId || null;
    var vendettaHouse = vendettaHouseId && state.houses ? state.houses.find(function (h) { return h.id === vendettaHouseId; }) : null;
    if (enc.kind === 'bounty_hunter' || (vendettaHouse && (vendettaHouse.bloodVendetta || vendettaHouse.isFeud))) {
      var vWon = battle.status === 'victory';
      var vHonorDelta = enc.kind === 'bounty_hunter' ? (vWon ? 35 : -20) : (vWon ? 25 : -15);
      state.resources.fame = Math.max(0, (state.resources.fame || 0) + vHonorDelta);
      var vHouseName = vendettaHouse ? vendettaHouse.name : (enc.title || 'Ворожий Дім');
      var vReconciled = Boolean(enc.kind === 'bounty_hunter' && vWon && vendettaHouse && !vendettaHouse.bloodVendetta);
      var vReport = {
        kind: enc.kind || 'blood_vendetta',
        title: enc.kind === 'bounty_hunter' ? 'Сутичка за Кровною Помстою' : ('Зіткнення Кровної Помсти: ' + vHouseName),
        winnerLabel: vWon ? ('Перемога Дому «' + (state.dynasty ? state.dynasty.houseName : 'Гравець') + '»') : (battle.status === 'retreat' ? 'Вимушений відступ' : ('Поразка від сил Дому «' + vHouseName + '»')),
        outcomeType: vReconciled ? 'reconciled' : (vWon ? 'victory_feud' : 'escalated'),
        houseName: vHouseName,
        honorDelta: vHonorDelta,
        relationAfter: vendettaHouse ? vendettaHouse.relation : null,
        rewardsText: (vWon && battle.lootItems && battle.lootItems.length)
          ? ('Трофеї: ' + battle.lootItems.join(', ') + (battle.lootGold ? (', +' + battle.lootGold + ' зол.') : ''))
          : (vWon ? ('+' + (battle.lootGold || 0) + ' зол., +' + battle.xpEarned + ' XP') : 'Без здобичі'),
        consequencesText: vReconciled
          ? ('Після розгрому загону Немезиди Дім «' + vHouseName + '» визнав безсилля своїх найманців і погодився припинити Кровну Помсту.')
          : (vWon
              ? ('Честь вашого роду зросла, проте ворожнеча з Домом «' + vHouseName + '» усе ще тліє на сталі мечів.')
              : ('Невдача в бою заплямувала честь роду; ворожнеча з Домом «' + vHouseName + '» лише загострилася!'))
      };
      battle.vendettaReport = vReport;
      state.pendingVendettaSummary = vReport;
      DG.Dynasty.addEventLog(state, '◆ Підсумок Кровної Помсти (' + vHouseName + '): ' + vReport.winnerLabel + ' (' + (vHonorDelta >= 0 ? '+' : '') + vHonorDelta + ' Слави).', vWon ? 'dynasty' : 'danger');
    }

    // Пам'ятне місце битви на карті світу з деталями загиблих героїв та командира ворога
    if (DG.World && typeof DG.World.recordBattleMarker === 'function') {
      var enemyDead = battle.units.filter(function (u) { return !u.isPlayerSide && !u.alive; }).length;
      var deadTotal = battle.units.filter(function (u) { return !u.alive; }).length;
      var cmdEnemy = battle.units.find(function (u) { return !u.isPlayerSide && (u.isCommander || u.isBoss); }) ||
        battle.units.find(function (u) { return !u.isPlayerSide && u.rank === 'veteran'; });
      var enemyCommanderName = enc.commanderName || (cmdEnemy ? cmdEnemy.name : '');
      var enemyForceName = enc.title || 'Ворожий загін';
      var fallenList = battle.fallenHeroDetails || [];
      var summaryTxt = '';
      if (fallenList.length > 0) {
        var fallenStr = fallenList.map(function (fh) {
          return fh.name + (fh.role ? ' (' + fh.role + ')' : '');
        }).join(', ');
        summaryTxt = 'Тут полягли ' + fallenStr + ' у кривавій січі проти «' + enemyForceName + '»' +
          (enemyCommanderName ? (' (ватажок ворога: ' + enemyCommanderName + ')') : '') + '.';
      } else {
        summaryTxt = 'У запеклій битві проти «' + enemyForceName + '»' +
          (enemyCommanderName ? (' під проводом ' + enemyCommanderName) : '') +
          ' загін зафіксував ' + (battle.status === 'victory' ? 'перемогу' : (battle.status === 'retreat' ? 'відхід' : 'поразку')) +
          ' (знищено ворогів: ' + enemyDead + ').';
      }
      if (fallenList.length > 0 || battle.lordDiedInBattle || battle.units.length >= 8 || enc.kind === 'castle_siege' || enc.kind === 'legendary_lair' || enc.kind === 'bounty_hunter' || deadTotal >= 4) {
        DG.World.recordBattleMarker(state, {
          title: enc.title || 'Велика битва',
          x: enc.worldX || (state.party && state.party.tileX),
          y: enc.worldY || (state.party && state.party.tileY),
          casualties: deadTotal + (battle.fallenMercs ? battle.fallenMercs.length : 0),
          enemiesKilled: enemyDead,
          fallenHeroes: fallenList,
          enemyCommander: enemyCommanderName,
          enemyForce: enemyForceName,
          lordDied: Boolean(battle.lordDiedInBattle),
          isSiege: enc.kind === 'castle_siege',
          isLegendary: enc.kind === 'legendary_lair',
          victor: battle.status === 'victory' ? 'Перемога' : (battle.status === 'retreat' ? 'Відступ' : 'Поразка'),
          summary: summaryTxt
        });
      }
    }

    if (enc.kind === 'wandering_hero_duel' && battle.status !== 'victory' && DG.WorldSim && typeof DG.WorldSim.applyHeroDuelOutcome === 'function') {
      var whLoss = DG.WorldSim.applyHeroDuelOutcome(state, enc.duelHeroId, false);
      battle.duelSummaryText = (whLoss && whLoss.msg) ? whLoss.msg : 'Поєдинок честі програно, але ваше життя збережене.';
    }

    if (onBattleFinishCallback) onBattleFinishCallback(battle);
  }

  function resolvePrisonerChoice(state, battle, choice) {
    if (!battle || !battle.prisoner) return '';
    var p = battle.prisoner;
    var house = state.houses.find(function (h) { return h.id === p.houseId; });
    battle.prisoner = null;

    if (choice === 'imprison' && DG.Stronghold && DG.Stronghold.imprisonNoble) {
      DG.Stronghold.imprisonNoble(state, p);
      return 'Полоненого ' + p.name + ' доправлено в Темницю Родового Замку!';
    }
    if (choice === 'ransom') {
      state.resources.gold += p.ransomGold;
      var m1 = 'Ворожого командира ' + p.name + ' викуплено домом «' + p.houseName + '» за ' + p.ransomGold + ' золота.';
      DG.Dynasty.addEventLog(state, m1, 'good');
      return m1;
    }
    if (choice === 'release') {
      state.resources.fame += 18;
      if (house) house.relation = DG.Utils.clamp(house.relation + 15, -100, 100);
      var m2 = 'Ви шляхетно відпустили ' + p.name + ' без викупу (+18 Слави, +15 стосунків із Домом «' + p.houseName + '»).';
      DG.Dynasty.addEventLog(state, m2, 'dynasty');
      return m2;
    }
    state.resources.fame += 12;
    state.armory.push('arming_sword');
    if (house && !house.isKing) {
      house.isFeud = true;
      house.bloodVendetta = true;
      house.executedByPlayerCount = (house.executedByPlayerCount || 0) + 1;
      house.isAlly = false;
      house.relation = -95;
    } else if (house) {
      house.bloodVendetta = true;
      house.executedByPlayerCount = (house.executedByPlayerCount || 0) + 1;
      house.relation = -100;
    }
    if (house && DG.WorldSim && DG.WorldSim.trySpawnBountyHunter) {
      DG.WorldSim.trySpawnBountyHunter(state, house);
    }
    var m3 = 'Ви стратили полоненого ' + p.name + ' (здобуто Лицарський меч)! Дім «' + p.houseName + '» оголосив вам Кровну Помсту!';
    DG.Dynasty.addEventLog(state, m3, 'danger');
    return m3;
  }

  // ===== РЕНДЕР СПРАЙТІВ І ГЕКСАГОНАЛЬНОЇ КАРТИ БОЮ =====
  function getFallbackBadgeText(unit) {
    if (DG.Assets && typeof DG.Assets.getUnitFallbackBadge === 'function') {
      return DG.Assets.getUnitFallbackBadge(unit);
    }
    if (!unit) return '‡';
    if (unit.isOrc) return '†';
    if (unit.isUndead) return '†';
    if (unit.isBeast) return '♞';
    return unit.isPlayerSide === false ? '†' : '‡';
  }

  function drawUnitMedallionPlaceholder(ctx, cx, cy, unit) {
    ctx.save();
    ctx.fillStyle = unit.isPlayerSide !== false ? '#1e2733' : '#2e1b1b';
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = unit.isPlayerSide !== false ? '#7ea2c9' : '#c45a5a';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f0d8a0';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getFallbackBadgeText(unit), cx, cy - 11);
    ctx.restore();
  }

  function renderUnitBustToCanvas(targetCanvas, fighter, heraldryColor) {
    if (!targetCanvas || !fighter) return;
    var ctx = targetCanvas.getContext('2d');
    var w = targetCanvas.width || 64;
    var h = targetCanvas.height || 64;
    ctx.clearRect(0, 0, w, h);

    if (DG.Assets && DG.Assets.drawLayeredFighter && DG.Assets.drawLayeredFighter(ctx, fighter, 0, 0, w, h, false)) {
      return;
    }

    var spriteImg = DG.Assets ? DG.Assets.getUnitImage(fighter) : null;
    if (spriteImg) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      var scale = Math.min(w / (spriteImg.width || w), h / (spriteImg.height || h));
      var dw = Math.round((spriteImg.width || w) * scale);
      var dh = Math.round((spriteImg.height || h) * scale);
      ctx.drawImage(spriteImg, Math.round((w - dw) * 0.5), h - dh, dw, dh);
      ctx.restore();
      return;
    }

    drawUnitMedallionPlaceholder(ctx, w * 0.5, h * 0.5 + 12, fighter);
  }

  function traceHexPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var ang = (Math.PI / 180) * (60 * i - 30);
      var vx = cx + r * Math.cos(ang);
      var vy = cy + r * Math.sin(ang);
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
  }

  function tileTextureAcrossCanvas(ctx, img, width, height) {
    var tileSize = 256;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (var ty = 0; ty < height; ty += tileSize) {
      for (var tx = 0; tx < width; tx += tileSize) {
        ctx.drawImage(img, tx, ty, tileSize, tileSize);
      }
    }
    ctx.restore();
  }

  function buildTerrainCanvas(battle) {
    if (typeof document === 'undefined') return null;
    var tCan = document.createElement('canvas');
    tCan.width = CANVAS_W;
    tCan.height = CANVAS_H;
    var tctx = tCan.getContext('2d');
    var rng = DG.Utils.createRng((battle.encounter && battle.encounter.tier ? battle.encounter.tier * 97 : 12345) + 777);
    var grassImg = DG.Assets ? DG.Assets.getImage('ground_grass') : null;

    // 1. Фон ґрунту: піщана арена або текстура assets/ground_grass.png
    if (battle.isSandArena) {
      battle._terrainHasGrassTex = true;
      tctx.fillStyle = '#c4a66a';
      tctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      for (var sp = 0; sp < 90; sp++) {
        tctx.fillStyle = sp % 2 === 0 ? 'rgba(170, 138, 78, 0.24)' : 'rgba(222, 198, 136, 0.22)';
        tctx.beginPath();
        tctx.ellipse(rng() * CANVAS_W, rng() * CANVAS_H, 24 + rng() * 48, 16 + rng() * 28, rng() * Math.PI, 0, Math.PI * 2);
        tctx.fill();
      }
      tctx.save();
      tctx.strokeStyle = 'rgba(116, 78, 36, 0.48)';
      tctx.lineWidth = 4;
      tctx.beginPath();
      tctx.ellipse(CANVAS_W * 0.5, CANVAS_H * 0.5, 360, 210, 0, 0, Math.PI * 2);
      tctx.stroke();
      tctx.restore();
    } else if (grassImg) {
      tileTextureAcrossCanvas(tctx, grassImg, CANVAS_W, CANVAS_H);
      battle._terrainHasGrassTex = true;
      var biomeTint = battle.biome === 'swamp'
        ? 'rgba(18, 34, 24, 0.34)'
        : (battle.biome === 'north'
          ? 'rgba(182, 198, 214, 0.14)'
          : (battle.biome === 'south' ? 'rgba(166, 128, 62, 0.20)' : null));
      if (biomeTint) {
        tctx.fillStyle = biomeTint;
        tctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }
      var patchKey = battle.biome === 'swamp' ? 'ground_swamp' : (battle.biome === 'north' ? 'ground_north' : (battle.biome === 'south' ? 'ground_south' : null));
      var patchImg = (patchKey && DG.Assets && typeof DG.Assets.getBattleImage === 'function')
        ? DG.Assets.getBattleImage(patchKey)
        : null;
      if (patchImg) {
        tctx.save();
        tctx.globalAlpha = 0.42;
        for (var bp = 0; bp < 14; bp++) {
          var pxPatch = rng() * (CANVAS_W - 180) + 40;
          var pyPatch = rng() * (CANVAS_H - 140) + 30;
          tctx.drawImage(patchImg, pxPatch, pyPatch, 130 + rng() * 60, 88 + rng() * 40);
        }
        tctx.restore();
      }
    } else {
      battle._terrainHasGrassTex = false;
      if (typeof tctx.createLinearGradient === 'function') {
        var bgGrad = tctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
        bgGrad.addColorStop(0, '#4f4e2b');
        bgGrad.addColorStop(0.5, '#474726');
        bgGrad.addColorStop(1, '#3f3f21');
        tctx.fillStyle = bgGrad;
      } else {
        tctx.fillStyle = '#474726';
      }
      tctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      for (var p = 0; p < 120; p++) {
        var px0 = rng() * CANVAS_W;
        var py0 = rng() * CANVAS_H;
        var rad = 26 + rng() * 54;
        tctx.fillStyle = p % 2 === 0 ? 'rgba(98, 95, 52, 0.18)' : 'rgba(54, 52, 28, 0.22)';
        tctx.beginPath();
        tctx.ellipse(px0, py0, rad, rad * 0.65, rng() * Math.PI, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    // Природні переходи доріг, багнюки й тіні під лісом
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var t = battle.grid[r * COLS + c] || 'flat';
        var pt = hexToPixel(c, r);
        if (t === 'road') {
          tctx.fillStyle = 'rgba(116, 94, 58, 0.52)';
          tctx.beginPath();
          tctx.ellipse(pt.x, pt.y, HEX_R * 0.92, HEX_R * 0.66, 0, 0, Math.PI * 2);
          tctx.fill();
        } else if (t === 'mud') {
          var bogImg = (DG.Assets && typeof DG.Assets.getBattleImage === 'function') ? DG.Assets.getBattleImage('obs_bog') : null;
          if (bogImg) {
            tctx.save();
            tctx.globalAlpha = 0.85;
            tctx.drawImage(bogImg, pt.x - 30, pt.y - 18, 60, 42);
            tctx.restore();
          } else {
            tctx.fillStyle = 'rgba(42, 32, 23, 0.72)';
            tctx.beginPath();
            tctx.ellipse(pt.x - 4, pt.y + 2, 23, 13, 0.2, 0, Math.PI * 2);
            tctx.fill();
            tctx.fillStyle = 'rgba(26, 20, 14, 0.6)';
            tctx.beginPath();
            tctx.ellipse(pt.x + 6, pt.y - 3, 13, 8, -0.3, 0, Math.PI * 2);
            tctx.fill();
          }
        } else if (t === 'forest') {
          tctx.fillStyle = 'rgba(22, 32, 16, 0.45)';
          tctx.beginPath();
          tctx.ellipse(pt.x, pt.y + 5, HEX_R * 0.85, HEX_R * 0.58, 0, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    }

    // 2. Об'ємні пагорби зі схилами-скелями та тінями
    for (var hr = 0; hr < ROWS; hr++) {
      for (var hc = 0; hc < COLS; hc++) {
        if (battle.grid[hr * COLS + hc] !== 'hill') continue;
        var hpt = hexToPixel(hc, hr);
        var lift = 8;

        tctx.fillStyle = 'rgba(10, 8, 6, 0.42)';
        traceHexPath(tctx, hpt.x + 2, hpt.y + 5, HEX_R);
        tctx.fill();

        tctx.fillStyle = '#332b20';
        traceHexPath(tctx, hpt.x, hpt.y + 1, HEX_R - 0.5);
        tctx.fill();
        tctx.fillStyle = '#241e16';
        for (var cl = -22; cl <= 22; cl += 9) {
          tctx.fillRect(hpt.x + cl, hpt.y + 12, 3, 10);
        }

        traceHexPath(tctx, hpt.x, hpt.y - lift, HEX_R - 1);
        tctx.fillStyle = grassImg ? 'rgba(136, 132, 82, 0.45)' : '#68643a';
        tctx.fill();
        tctx.strokeStyle = 'rgba(224, 212, 152, 0.42)';
        tctx.lineWidth = 1.4;
        tctx.stroke();
      }
    }

    // 2b. Снігове покриття взимку та мури замку при облозі
    if (battle.season && battle.season.id === 'winter' && !battle.isSandArena) {
      tctx.fillStyle = 'rgba(224, 236, 248, 0.34)';
      tctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    if (battle.isCastleSiege) {
      for (var wr = 0; wr < ROWS; wr++) {
        for (var wc = 0; wc < COLS; wc++) {
          var wt = battle.grid[wr * COLS + wc];
          if (wt !== 'wall' && wt !== 'tower') continue;
          var wpt = hexToPixel(wc, wr);
          var wLift = wt === 'tower' ? 14 : 9;
          tctx.fillStyle = 'rgba(12, 10, 14, 0.48)';
          traceHexPath(tctx, wpt.x + 2, wpt.y + 4, HEX_R);
          tctx.fill();
          traceHexPath(tctx, wpt.x, wpt.y - wLift, HEX_R - 0.5);
          tctx.fillStyle = wt === 'tower' ? '#585c66' : '#464a52';
          tctx.fill();
          tctx.strokeStyle = '#9aa0ae';
          tctx.lineWidth = 1.8;
          tctx.stroke();
          tctx.fillStyle = '#2d3138';
          tctx.fillRect(wpt.x - 16, wpt.y - wLift - 12, 8, 6);
          tctx.fillRect(wpt.x + 8, wpt.y - wLift - 12, 8, 6);
        }
      }
    }

    // Ледь помітна гексагональна розмітка (11% прозорості)
    tctx.strokeStyle = 'rgba(16, 14, 10, 0.11)';
    tctx.lineWidth = 1;
    for (var sr = 0; sr < ROWS; sr++) {
      for (var sc = 0; sc < COLS; sc++) {
        var spt = hexToPixel(sc, sr);
        traceHexPath(tctx, spt.x, spt.y, HEX_R - 0.5);
        tctx.stroke();
      }
    }

    battle._terrainCanvas = tCan;
    return tCan;
  }

  function renderBattleCanvas(canvas, battle) {
    if (!canvas || !battle) return;
    activeCanvasRef = canvas;
    var ctx = canvas.getContext('2d');
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    var rawW = (rect && rect.width > 120) ? rect.width : (canvas.clientWidth > 120 ? canvas.clientWidth : ((typeof window !== 'undefined' && window.innerWidth > 120) ? window.innerWidth : WORLD_W));
    var rawH = (rect && rect.height > 120) ? rect.height : (canvas.clientHeight > 120 ? canvas.clientHeight : ((typeof window !== 'undefined' && window.innerHeight > 120) ? window.innerHeight : WORLD_H));
    var vw = Math.max(160, Math.round(rawW));
    var vh = Math.max(160, Math.round(rawH));
    if (canvas.width !== vw || canvas.height !== vh) {
      canvas.width = vw;
      canvas.height = vh;
    }
    if (!battle.camera || !battle.camera.initialized || Math.abs((battle.camera._viewW || 0) - vw) > 20 || Math.abs((battle.camera._viewH || 0) - vh) > 20) {
      resetBattleCamera(battle, vw, vh);
      if (battle.camera) {
        battle.camera._viewW = vw;
        battle.camera._viewH = vh;
      }
    }
    var cam = battle.camera;

    if (battle._terrainCanvas && !battle._terrainHasGrassTex && DG.Assets && DG.Assets.getImage('ground_grass')) {
      battle._terrainCanvas = null;
    }

    ctx.clearRect(0, 0, vw, vh);
    ctx.fillStyle = '#18150f';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    var cShakeMag = (battle.camShake || 0) > 0 ? Math.min(7, battle.camShake * 26) : 0;
    var cShakeX = cShakeMag > 0 ? Math.sin(performance.now() * 0.085) * cShakeMag : 0;
    var cShakeY = cShakeMag > 0 ? Math.cos(performance.now() * 0.11) * cShakeMag * 0.7 : 0;
    ctx.translate(cam.x + cShakeX, cam.y + cShakeY);
    ctx.scale(cam.zoom, cam.zoom);

    var tCan = battle._terrainCanvas || buildTerrainCanvas(battle);
    if (tCan) {
      ctx.drawImage(tCan, 0, 0);
    } else {
      ctx.fillStyle = '#474726';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    var selected = battle.units.find(function (u) { return u.uid === battle.selectedUid && u.alive && !u.fled; });
    var activeUnit = getActiveTurnUnit(battle);
    var controlUnit = (selected && selected.isPlayerSide && activeUnit && selected.uid === activeUnit.uid) ? selected : null;
    var reachable = controlUnit ? getReachableHexes(battle, controlUnit) : {};
    var activeSkill = battle.selectedSkillKey || 'attack';
    var hoveredUnit = hoverHex ? getUnitAt(battle, hoverHex.col, hoverHex.row) : null;
    var showAttackRange = Boolean(controlUnit && (battle.selectedSkillKey || (hoveredUnit && !hoveredUnit.isPlayerSide)));
    var rangeHexes = showAttackRange ? getSkillRangeHexes(battle, controlUnit, activeSkill) : {};

    // Попередній розрахунок конуса ручниці при наведенні
    var coneMap = {};
    if (controlUnit && hoverHex) {
      var wp = getUnitWeapon(controlUnit);
      if (wp && wp.isConeAoe && controlUnit.loaded && hexDistance(controlUnit.col, controlUnit.row, hoverHex.col, hoverHex.row) <= (wp.range || 3)) {
        var coneList = getConeHexes(controlUnit, hoverHex);
        coneList.forEach(function (ch) { coneMap[ch.col + ',' + ch.row] = true; });
      }
    }

    // 1. Підсвітка доступного руху, дальності атаки і наведення
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var pt = hexToPixel(c, r);
        var htId = battle.grid[r * COLS + c];
        var elevOffset = htId === 'tower' ? -14 : (htId === 'wall' ? -9 : (htId === 'hill' ? -8 : 0));
        var key = c + ',' + r;

        if (reachable[key] && !battle.selectedSkillKey) {
          var triggersZoC = controlUnit ? doesMoveTriggerZoC(battle, controlUnit, c, r) : false;
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 3);
          ctx.fillStyle = triggersZoC ? 'rgba(228, 136, 44, 0.26)' : 'rgba(132, 194, 118, 0.16)';
          ctx.fill();
          ctx.strokeStyle = triggersZoC ? 'rgba(246, 168, 62, 0.84)' : 'rgba(178, 224, 134, 0.58)';
          ctx.lineWidth = triggersZoC ? 1.9 : 1.5;
          ctx.stroke();
        }
        if (rangeHexes[key]) {
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 3.5);
          if (activeSkill === 'footwork_step' || activeSkill === 'rotation_swap') {
            ctx.fillStyle = 'rgba(84, 202, 228, 0.28)';
            ctx.strokeStyle = 'rgba(128, 226, 248, 0.90)';
          } else if (activeSkill.indexOf('consumable:') === 0) {
            ctx.fillStyle = activeSkill.indexOf('bandage') !== -1 ? 'rgba(90, 214, 130, 0.25)' : 'rgba(242, 162, 68, 0.24)';
            ctx.strokeStyle = activeSkill.indexOf('bandage') !== -1 ? 'rgba(126, 236, 160, 0.90)' : 'rgba(255, 192, 92, 0.88)';
          } else {
            ctx.fillStyle = rangeHexes[key].blocked ? 'rgba(90, 62, 62, 0.16)' : 'rgba(220, 74, 58, 0.15)';
            ctx.strokeStyle = rangeHexes[key].blocked ? 'rgba(148, 92, 92, 0.42)' : 'rgba(235, 118, 92, 0.54)';
          }
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        var fireFx = getHexEffect(battle, c, r, 'fire');
        if (fireFx) {
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 3);
          ctx.fillStyle = 'rgba(242, 102, 28, 0.34)';
          ctx.fill();
          ctx.strokeStyle = '#ff9838';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
        var smokeFx = getHexEffect(battle, c, r, 'smoke');
        if (smokeFx) {
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 2);
          ctx.fillStyle = 'rgba(168, 174, 184, 0.42)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(215, 222, 232, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (coneMap[key]) {
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 2.5);
          ctx.fillStyle = 'rgba(220, 82, 46, 0.34)';
          ctx.fill();
          ctx.strokeStyle = '#ff8a48';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        if (hoverHex && hoverHex.col === c && hoverHex.row === r) {
          traceHexPath(ctx, pt.x, pt.y + elevOffset, HEX_R - 2);
          ctx.strokeStyle = battle.selectedSkillKey ? 'rgba(235, 92, 76, 0.92)' : 'rgba(244, 214, 132, 0.9)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }

    // 1b. Тактичний маршрут руху та бейдж вартості (AP / Втома / ЗоК) при наведенні на доступний гекс
    if (controlUnit && hoverHex && !battle.selectedSkillKey) {
      var mPrev = getMovePathPreview(battle, controlUnit, hoverHex.col, hoverHex.row, reachable);
      if (mPrev && mPrev.path.length > 0) {
        var pathPts = [];
        var startPt = hexToPixel(controlUnit.col, controlUnit.row);
        pathPts.push({ x: startPt.x, y: startPt.y + getUnitElevationY(battle, controlUnit.col, controlUnit.row) });
        for (var mpi = 0; mpi < mPrev.path.length; mpi++) {
          var stp = mPrev.path[mpi];
          var spt = hexToPixel(stp.col, stp.row);
          pathPts.push({ x: spt.x, y: spt.y + getUnitElevationY(battle, stp.col, stp.row) });
        }
        ctx.save();
        ctx.strokeStyle = mPrev.triggersZoC ? 'rgba(255, 164, 66, 0.92)' : 'rgba(244, 214, 132, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pathPts[0].x, pathPts[0].y);
        for (var lpi = 1; lpi < pathPts.length; lpi++) {
          ctx.lineTo(pathPts[lpi].x, pathPts[lpi].y);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        for (var dpi = 1; dpi < pathPts.length; dpi++) {
          ctx.fillStyle = mPrev.triggersZoC ? '#ffa442' : '#f4d684';
          ctx.beginPath();
          ctx.arc(pathPts[dpi].x, pathPts[dpi].y, dpi === pathPts.length - 1 ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
        }
        var endPt = pathPts[pathPts.length - 1];
        var pillTxt = (mPrev.triggersZoC ? '◆ ЗоК • ' : '') + mPrev.apCost + ' AP • +' + mPrev.fatCost + ' Вт.';
        ctx.font = 'bold 11px Tahoma, sans-serif';
        var tw = ctx.measureText(pillTxt).width;
        var pw = tw + 14;
        var ph = 20;
        var px = Math.round(endPt.x - pw / 2);
        var py = Math.round(endPt.y - HEX_R - 14);
        ctx.fillStyle = 'rgba(18, 14, 11, 0.92)';
        ctx.strokeStyle = mPrev.triggersZoC ? '#ff9438' : '#c9a662';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(px, py, pw, ph, 4);
        } else {
          ctx.rect(px, py, pw, ph);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = mPrev.triggersZoC ? '#ffb86c' : '#f4e3be';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillTxt, endPt.x, py + ph / 2);
        ctx.restore();
      }
    }

    // 2. Підсвітка доступних цілей атаки
    if (controlUnit) {
      battle.units.forEach(function (u) {
        if (u.isPlayerSide || !u.alive || u.fled) return;
        var pv = getAttackPreview(battle, controlUnit, u, activeSkill);
        if (pv && pv.canAttack) {
          var upt = hexToPixel(u.col, u.row);
          var uHtId = battle.grid[u.row * COLS + u.col];
          var uElev = uHtId === 'tower' ? -14 : (uHtId === 'wall' ? -9 : (uHtId === 'hill' ? -8 : 0));
          traceHexPath(ctx, upt.x, upt.y + uElev, HEX_R - 2.5);
          ctx.strokeStyle = 'rgba(224, 64, 64, 0.92)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      });

      if (hoverHex) {
        var hTarget = getUnitAt(battle, hoverHex.col, hoverHex.row);
        var ctrlW = getUnitWeapon(controlUnit);
        if (hTarget && !hTarget.isPlayerSide && ctrlW && ctrlW.isRanged && activeSkill !== 'shield_bash') {
          var ap = hexToPixel(controlUnit.col, controlUnit.row);
          var tp = hexToPixel(hTarget.col, hTarget.row);
          var rpv = getRangedPreview(battle, controlUnit, hTarget, activeSkill);
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = (rpv && !rpv.blocked && rpv.canAttack) ? 'rgba(244, 208, 100, 0.9)' : 'rgba(218, 68, 68, 0.8)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ap.x, ap.y - 10);
          ctx.lineTo(tp.x, tp.y - 10);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 3. Декалі на землі (бризки крові)
    (battle.decals || []).forEach(function (dc) {
      var dpt = hexToPixel(dc.col, dc.row);
      var dHtId = battle.grid[dc.row * COLS + dc.col];
      var dElev = dHtId === 'tower' ? -14 : (dHtId === 'wall' ? -9 : (dHtId === 'hill' ? -8 : 0));
      var dx = dpt.x + (dc.seed - 0.5) * 18;
      var dy = dpt.y + dElev + 6 + (dc.seed * 10 - 5);
      if (dc.kind === 'blood') {
        ctx.fillStyle = 'rgba(116, 16, 16, 0.72)';
        ctx.beginPath();
        ctx.ellipse(dx, dy, 9, 5, dc.seed * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(148, 22, 22, 0.6)';
        ctx.beginPath();
        ctx.arc(dx + 6, dy - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(84, 14, 14, 0.75)';
        ctx.beginPath();
        ctx.ellipse(dpt.x, dpt.y + dElev + 6, 15, 7, 0.4, 0, Math.PI * 2);
        ctx.fill();
        if (activeSkill === 'raise_corpse' && (!dc.corpseData || !dc.corpseData.raised) && !getUnitAt(battle, dc.col, dc.row)) {
          var corpsePulse = 0.55 + 0.45 * Math.sin(performance.now() * 0.008);
          traceHexPath(ctx, dpt.x, dpt.y + dElev, HEX_R - 4);
          ctx.fillStyle = 'rgba(155, 110, 230, ' + (0.16 * corpsePulse).toFixed(3) + ')';
          ctx.fill();
          ctx.strokeStyle = 'rgba(196, 150, 255, ' + (0.7 + 0.25 * corpsePulse).toFixed(3) + ')';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    });

    // 3b. Брама замку під час облоги
    if (battle.siegeGate) {
      var sg = battle.siegeGate;
      var gpt = hexToPixel(sg.col, sg.row);
      ctx.save();
      traceHexPath(ctx, gpt.x, gpt.y, HEX_R - 1);
      if (sg.breached) {
        ctx.fillStyle = 'rgba(72, 52, 34, 0.42)';
        ctx.fill();
        ctx.strokeStyle = '#a48358';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#d6b684';
        ctx.font = 'bold 11px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('ПРОЛОМ', gpt.x, gpt.y + 4);
      } else {
        ctx.fillStyle = 'rgba(82, 46, 22, 0.88)';
        ctx.fill();
        ctx.strokeStyle = '#d4a65a';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#382210';
        ctx.fillRect(gpt.x - 14, gpt.y - 18, 28, 28);
        ctx.strokeStyle = '#7c828e';
        ctx.lineWidth = 2;
        ctx.strokeRect(gpt.x - 14, gpt.y - 18, 28, 28);
        // Полоска міцності брами
        var gpPct = Math.max(0, sg.hp / Math.max(1, sg.maxHp));
        ctx.fillStyle = 'rgba(10, 10, 12, 0.85)';
        ctx.fillRect(gpt.x - 22, gpt.y + 14, 44, 6);
        ctx.fillStyle = '#e09e3e';
        ctx.fillRect(gpt.x - 21, gpt.y + 15, Math.round(42 * gpPct), 4);
        ctx.fillStyle = '#f5e2ba';
        ctx.font = 'bold 10px Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Брама ' + sg.hp, gpt.x, gpt.y - 23);
      }
      ctx.restore();
    }

    // 4. Сортуємо юнітів і спрайти оточення по Y (painter's order)
    var drawItems = [];
    for (var dr = 0; dr < ROWS; dr++) {
      for (var dc2 = 0; dc2 < COLS; dc2++) {
        var dt = battle.grid[dr * COLS + dc2];
        if (dt === 'forest' || dt === 'rock') {
          drawItems.push({ kind: dt, col: dc2, row: dr, sortY: dr * 10 + 1 });
        }
      }
    }
    battle.units.forEach(function (u) {
      if (u.alive && !u.fled) {
        var vSort = getUnitVisualPos(battle, u);
        drawItems.push({ kind: 'unit', unit: u, visualPos: vSort, sortY: vSort.sortRow * 10 + 4 });
      }
    });
    drawItems.sort(function (a, b) { return a.sortY - b.sortY; });

    var treeImg = DG.Assets ? DG.Assets.getImage('prop_tree') : null;
    var rockImg = DG.Assets ? DG.Assets.getImage('prop_rock') : null;
    var obsBarricade = (DG.Assets && DG.Assets.getBattleImage) ? DG.Assets.getBattleImage('obs_barricade') : null;
    var obsRuin = (DG.Assets && DG.Assets.getBattleImage) ? DG.Assets.getBattleImage('obs_ruin_wall') : null;
    var obsLog = (DG.Assets && DG.Assets.getBattleImage) ? DG.Assets.getBattleImage('obs_fallen_log') : null;
    var obsGraves = (DG.Assets && DG.Assets.getBattleImage) ? DG.Assets.getBattleImage('obs_gravestones') : null;
    var obsBrambles = (DG.Assets && DG.Assets.getBattleImage) ? DG.Assets.getBattleImage('obs_brambles') : null;
    var encK = (battle.encounter && battle.encounter.kind) || '';

    drawItems.forEach(function (item) {
      if (item.kind === 'forest') {
        var fpt = hexToPixel(item.col, item.row);
        ctx.fillStyle = 'rgba(10, 14, 8, 0.44)';
        ctx.beginPath();
        ctx.ellipse(fpt.x + 6, fpt.y + 12, 24, 9, 0.15, 0, Math.PI * 2);
        ctx.fill();
        var useAltTree = ((item.col * 7 + item.row * 11) % 5);
        var drawnFImg = (useAltTree === 0 && obsBrambles)
          ? obsBrambles
          : ((useAltTree === 1 && obsLog && battle.biome !== 'north') ? obsLog : treeImg);
        if (drawnFImg) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          if (drawnFImg === treeImg) {
            ctx.drawImage(drawnFImg, Math.round(fpt.x - 39), Math.round(fpt.y - 68), 78, 86);
          } else {
            ctx.drawImage(drawnFImg, Math.round(fpt.x - 34), Math.round(fpt.y - 36), 68, 56);
          }
          ctx.restore();
        } else {
          // Живописне темно-фентезійне дерево / чагарник на гексі поля бою
          ctx.save();
          ctx.translate(fpt.x, fpt.y);
          if (useAltTree === 0) {
            // Густий колючий терен
            ctx.fillStyle = '#1b2b16';
            ctx.beginPath(); ctx.ellipse(0, 2, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2d4723';
            ctx.beginPath(); ctx.arc(-9, -2, 10, 0, Math.PI * 2); ctx.arc(8, -1, 10, 0, Math.PI * 2); ctx.arc(0, -8, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#4c6d36';
            ctx.beginPath(); ctx.arc(-4, -9, 6, 0, Math.PI * 2); ctx.arc(5, -6, 5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#3d2a1a';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(-14, 4); ctx.quadraticCurveTo(0, -10, 14, 2); ctx.stroke();
          } else {
            // Могутній дуб або сосна з фактурою кори та крони
            ctx.fillStyle = '#3c2818';
            ctx.fillRect(-4.5, -18, 9, 26);
            ctx.fillStyle = '#573c25';
            ctx.fillRect(-4.5, -18, 4, 26);
            // Коріння
            ctx.strokeStyle = '#3c2818';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-3, 5); ctx.lineTo(-10, 10);
            ctx.moveTo(3, 5); ctx.lineTo(10, 9);
            ctx.stroke();
            if (battle.biome === 'north') {
              var pTiers = [{ y: -12, w: 22, h: 16 }, { y: -23, w: 17, h: 15 }, { y: -33, w: 12, h: 14 }];
              for (var ptIdx = 0; ptIdx < pTiers.length; ptIdx++) {
                var pTr = pTiers[ptIdx];
                ctx.fillStyle = '#172b1c';
                ctx.beginPath(); ctx.moveTo(0, pTr.y - pTr.h); ctx.lineTo(pTr.w, pTr.y); ctx.lineTo(-pTr.w, pTr.y); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#2d4e31';
                ctx.beginPath(); ctx.moveTo(0, pTr.y - pTr.h); ctx.lineTo(pTr.w * 0.25, pTr.y); ctx.lineTo(-pTr.w * 0.9, pTr.y); ctx.closePath(); ctx.fill();
              }
            } else {
              ctx.fillStyle = '#182c16';
              ctx.beginPath(); ctx.arc(10, -20, 14, 0, Math.PI * 2); ctx.arc(-11, -21, 14, 0, Math.PI * 2); ctx.arc(0, -32, 16, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#2f5126';
              ctx.beginPath(); ctx.arc(-8, -24, 12, 0, Math.PI * 2); ctx.arc(6, -24, 12, 0, Math.PI * 2); ctx.arc(-2, -34, 13, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#537939';
              ctx.beginPath(); ctx.arc(-7, -33, 7.5, 0, Math.PI * 2); ctx.arc(1, -38, 6.5, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        }
        return;
      }
      if (item.kind === 'rock') {
        var rpt = hexToPixel(item.col, item.row);
        ctx.fillStyle = 'rgba(10, 10, 12, 0.45)';
        ctx.beginPath();
        ctx.ellipse(rpt.x + 3, rpt.y + 12, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        var chosenRock = rockImg;
        if ((battle.isCastleSiege || encK === 'bandit_camp' || encK === 'orc_camp') && obsBarricade) {
          chosenRock = ((item.col + item.row) % 2 === 0 || !obsRuin) ? obsBarricade : obsRuin;
        } else if ((encK === 'graveyard' || encK === 'crimson_crypt' || encK === 'undead_horde') && obsGraves) {
          chosenRock = obsGraves;
        } else if (encK === 'ruins' && obsRuin) {
          chosenRock = obsRuin;
        } else if (battle.biome === 'swamp' && obsLog && ((item.col + item.row) % 2 === 0)) {
          chosenRock = obsLog;
        }
        if (chosenRock) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(chosenRock, Math.round(rpt.x - 34), Math.round(rpt.y - 44), 68, 62);
          ctx.restore();
        } else {
          // Живописні об'ємні перешкоди бою (барикади / надгробки / руїни / мохові валуни)
          ctx.save();
          ctx.translate(rpt.x, rpt.y);
          if (battle.isCastleSiege || encK === 'bandit_camp' || encK === 'orc_camp') {
            // Облогова дерев'яна барикада з шипами
            ctx.fillStyle = '#4e3520';
            ctx.fillRect(-20, -6, 40, 14);
            ctx.fillStyle = '#6e4c2f';
            ctx.fillRect(-19, -5, 38, 6);
            ctx.strokeStyle = '#9c8360';
            ctx.lineWidth = 2.6;
            for (var spk = -15; spk <= 15; spk += 10) {
              ctx.beginPath(); ctx.moveTo(spk, 4); ctx.lineTo(spk + 4, -18); ctx.stroke();
            }
          } else if (encK === 'graveyard' || encK === 'crimson_crypt' || encK === 'undead_horde') {
            // Похилені готичні надгробки
            ctx.fillStyle = '#53515c';
            ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(-12, -16); ctx.arc(-6, -16, 6, Math.PI, 0); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#6c6a75';
            ctx.fillRect(6, -10, 10, 20);
            ctx.strokeStyle = '#25232b';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(6, -10, 10, 20);
          } else {
            // Гранітний валун із освітленою гранню та плямами моху
            ctx.fillStyle = '#48454b';
            ctx.beginPath();
            ctx.moveTo(-21, 9); ctx.lineTo(-16, -9); ctx.lineTo(-2, -19); ctx.lineTo(15, -10); ctx.lineTo(22, 8); ctx.quadraticCurveTo(0, 14, -21, 9);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#736e70';
            ctx.beginPath();
            ctx.moveTo(-21, 9); ctx.lineTo(-16, -9); ctx.lineTo(-2, -19); ctx.lineTo(2, -4); ctx.lineTo(-5, 10);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#968f88';
            ctx.beginPath();
            ctx.moveTo(-14, -8); ctx.lineTo(-2, -18); ctx.lineTo(1, -9); ctx.closePath(); ctx.fill();
            // Мох
            ctx.fillStyle = 'rgba(72, 106, 52, 0.72)';
            ctx.beginPath(); ctx.ellipse(-7, 2, 7, 3.5, -0.3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
        return;
      }

      var u = item.unit;
      var vPos = item.visualPos || getUnitVisualPos(battle, u);
      var pt = hexToPixel(u.col, u.row);
      var elevY = getUnitElevationY(battle, u.col, u.row);
      var shakeX = u.shakeTime > 0 ? Math.sin(u.shakeTime * 58) * 5 : 0;
      var cx = vPos.x + shakeX + (u.lungeX || 0) + (u.knockbackX || 0);
      var cy = vPos.y + (u.lungeY || 0) + (u.knockbackY || 0);
      var isAct = activeUnit && activeUnit.uid === u.uid;

      if (isAct) {
        traceHexPath(ctx, pt.x, pt.y + elevY, HEX_R - 2);
        ctx.strokeStyle = '#f0cf70';
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      // Індикатор оточення ворога (золоті тактичні дуги фланкування, якщо поруч 2+ союзників)
      if (!u.isPlayerSide) {
        var surrounders = countAdjacentOpponents(battle, u);
        if (surrounders >= 2) {
          ctx.save();
          ctx.strokeStyle = 'rgba(242, 194, 78, 0.72)';
          ctx.lineWidth = 2.1;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.ellipse(cx, cy + 13, 24, 11.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      }

      // Темна об'ємна кругла підставка-база (фішка Battle Brothers)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, cy + 16, 22, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = u.isPlayerSide ? '#232830' : '#2e1d1d';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 13, 19, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isAct ? '#f0cf70' : (u.isPlayerSide ? '#6f8fb3' : '#9c4c4c');
      ctx.lineWidth = isAct ? 2 : 1.4;
      ctx.stroke();

      // Позначка переваги висоти (▲), якщо воїн стоїть на пагорбі або мурі
      var unitTer = getHexTerrain(battle, u.col, u.row);
      if (unitTer && (unitTer.elevation || 0) >= 1) {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 22, 14, 0.86)';
        ctx.strokeStyle = '#d4b572';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx + 21, cy - 30, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9cf09c';
        ctx.font = 'bold 9px Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('▲', cx + 21, cy - 30);
        ctx.restore();
      }

      // Малюємо єдину стоячу фігурку бійця на підставці (жодних круглих медальйонів у бою)
      var mScale = (DG.Storage && typeof DG.Storage.getModelScale === 'function') ? DG.Storage.getModelScale() : 1;
      var sw = Math.round(68 * mScale);
      var sh = Math.round(68 * mScale);
      var flipUnit = (u.facing != null) ? (u.facing < 0) : !u.isPlayerSide;
      u._isActiveTurn = isAct;
      var drawX = Math.round(cx - sw * 0.5);
      var drawY = Math.round(cy - sh + 18);
      var drewLayered = (DG.Assets && DG.Assets.drawLayeredFighter)
        ? DG.Assets.drawLayeredFighter(ctx, u, drawX, drawY, sw, sh, flipUnit)
        : false;
      if (!drewLayered) {
        var unitFigImg = (DG.Assets && DG.Assets.getUnitImage) ? DG.Assets.getUnitImage(u) : null;
        if (unitFigImg) {
          var isNecro = Boolean(u.isZombie && u.raisedFrom);
          var finalTokImg = (isNecro && DG.Assets && DG.Assets.getZombieSpriteCanvas)
            ? (DG.Assets.getZombieSpriteCanvas(unitFigImg, u.uid || u.name) || unitFigImg)
            : unitFigImg;
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          if (flipUnit) {
            ctx.translate(cx, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(finalTokImg, Math.round(-sw * 0.5), drawY, sw, sh);
          } else {
            ctx.drawImage(finalTokImg, drawX, drawY, sw, sh);
          }
          ctx.restore();
        } else {
          drawUnitMedallionPlaceholder(ctx, cx, cy, u);
        }
      }

      // Бойовий прапор над прапороносцем
      var uShield = u.shieldId && DG.Data.ITEMS[u.shieldId];
      if (uShield && uShield.isBanner) {
        ctx.save();
        ctx.strokeStyle = '#6e4d29';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy + 12);
        ctx.lineTo(cx - 20, cy - 42);
        ctx.stroke();
        ctx.fillStyle = u.heraldryColor || '#8f2424';
        ctx.beginPath();
        ctx.moveTo(cx - 19, cy - 41);
        ctx.lineTo(cx - 4, cy - 36);
        ctx.lineTo(cx - 7, cy - 29);
        ctx.lineTo(cx - 4, cy - 22);
        ctx.lineTo(cx - 19, cy - 24);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e5c37b';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();
      }

      // Візуальні значки статусів біля основи (Стіна щитів, Кровотеча, Отрута, Оглушення, Сітка)
      var badgeX = cx - 22;
      var badgeY = cy + 6;
      var getStImg = (DG.Assets && typeof DG.Assets.getUiIconImage === 'function') ? DG.Assets.getUiIconImage : null;
      if (u.shieldwall) {
        var stSh = getStImg ? getStImg('status_shield') : null;
        if (stSh) {
          ctx.drawImage(stSh, badgeX - 1, badgeY - 6, 13, 13);
        } else {
          ctx.save();
          ctx.fillStyle = '#488cd8';
          ctx.strokeStyle = '#d6eaff';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(badgeX, badgeY - 4);
          ctx.lineTo(badgeX + 8, badgeY - 4);
          ctx.lineTo(badgeX + 8, badgeY + 2);
          ctx.lineTo(badgeX + 4, badgeY + 6);
          ctx.lineTo(badgeX, badgeY + 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        badgeX += 12;
      }
      if (u.spearwall) {
        ctx.save();
        var dirSign = u.isPlayerSide ? 1 : -1;
        ctx.strokeStyle = 'rgba(255, 212, 102, 0.78)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy + 2, HEX_R * 0.72, dirSign > 0 ? -Math.PI * 0.42 : Math.PI * 0.58, dirSign > 0 ? Math.PI * 0.42 : Math.PI * 1.42);
        ctx.stroke();
        ctx.strokeStyle = '#ffd466';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(badgeX + 2, badgeY + 5);
        ctx.lineTo(badgeX + 7, badgeY - 6);
        ctx.stroke();
        ctx.fillStyle = '#fff0b3';
        ctx.beginPath();
        ctx.arc(badgeX + 7, badgeY - 6, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        badgeX += 11;
      }
      if ((u.bleedTurns || 0) > 0) {
        var stBl = getStImg ? getStImg('status_bleed') : null;
        if (stBl) {
          ctx.drawImage(stBl, badgeX - 1, badgeY - 6, 13, 13);
        } else {
          ctx.save();
          ctx.fillStyle = '#d93838';
          ctx.beginPath();
          ctx.arc(badgeX + 4, badgeY + 2, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(badgeX + 4, badgeY - 4);
          ctx.lineTo(badgeX + 8, badgeY + 1);
          ctx.lineTo(badgeX, badgeY + 1);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        badgeX += 12;
      }
      if ((u.poisonTurns || 0) > 0) {
        var stPo = getStImg ? getStImg('status_poison') : null;
        if (stPo) {
          ctx.drawImage(stPo, badgeX - 1, badgeY - 6, 13, 13);
        } else {
          ctx.save();
          ctx.fillStyle = '#52cf68';
          ctx.beginPath();
          ctx.arc(badgeX + 4, badgeY + 1, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        badgeX += 12;
      }
      if ((u.stunnedTurns || 0) > 0) {
        var stSt = getStImg ? getStImg('status_stun') : null;
        if (stSt) {
          ctx.drawImage(stSt, badgeX - 1, badgeY - 6, 13, 13);
        } else {
          ctx.save();
          ctx.fillStyle = '#f2d45a';
          ctx.font = 'bold 11px Tahoma, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('✦', badgeX, badgeY + 5);
          ctx.restore();
        }
        badgeX += 12;
      }
      if ((u.nettedTurns || 0) > 0) {
        var stNet = getStImg ? getStImg('status_net') : null;
        if (stNet) {
          ctx.drawImage(stNet, cx - 12, cy - 12, 24, 22);
        } else {
          ctx.save();
          ctx.strokeStyle = '#f2c063';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - 10, cy - 12, 20, 18);
          ctx.restore();
        }
      }
      if ((u.charmedTurns || 0) > 0) {
        ctx.save();
        ctx.strokeStyle = '#d27df2';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 22, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (hasAdjacentShieldbrother(battle, u)) {
        ctx.save();
        ctx.fillStyle = '#e5c37b';
        ctx.font = 'bold 10px Tahoma, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('◈+', cx + 22, badgeY + 5);
        ctx.restore();
      }

      // Іконка паніки (білий прапор над головою)
      if (u.moraleLevel <= 1) {
        ctx.fillStyle = u.moraleLevel === 0 ? '#f2f0eb' : '#e69850';
        ctx.fillRect(cx + 12, cy - 36, 2, 14);
        ctx.fillRect(cx + 14, cy - 36, 9, 6);
      }

      // Мікро-смужки Броні (верх) та HP (низ)
      var showBars = battle.showAllBars || isAct || u.hp < u.maxHp || u.headArmor < u.maxHeadArmor || u.bodyArmor < u.maxBodyArmor || (hoverHex && hoverHex.col === u.col && hoverHex.row === u.row);
      if (showBars) {
        var barW = 40;
        var barX = Math.round(cx - barW * 0.5);
        var barY = Math.round(cy + 16);
        var maxArm = Math.max(1, u.maxHeadArmor + u.maxBodyArmor);
        var curArm = u.headArmor + u.bodyArmor;
        if (u.maxHeadArmor + u.maxBodyArmor > 0) {
          ctx.fillStyle = '#0c0c10';
          ctx.fillRect(barX, barY, barW, 4);
          ctx.fillStyle = '#97b0c9';
          ctx.fillRect(barX, barY, Math.round(barW * (curArm / maxArm)), 4);
        }
        ctx.fillStyle = '#0c0c10';
        ctx.fillRect(barX, barY + 5, barW, 4);
        ctx.fillStyle = u.isPlayerSide ? '#58ad60' : '#cc4242';
        ctx.fillRect(barX, barY + 5, Math.round(barW * (u.hp / u.maxHp)), 4);

        var rankInfo = DG.Data.RANKS[u.rank];
        if (rankInfo) {
          ctx.fillStyle = rankInfo.color;
          ctx.font = 'bold 9px Tahoma, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(rankInfo.badge, barX + barW + 2, barY + 8);
        }
      }
    });

    // 5. Снаряди й спалахи
    for (var pi = projectiles.length - 1; pi >= 0; pi--) {
      var pr = projectiles[pi];
      var tprog = 1 - (pr.life / pr.maxLife);
      ctx.save();
      if (pr.kind === 'firearm') {
        ctx.strokeStyle = 'rgba(255, 200, 95, 0.9)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(pr.x0, pr.y0);
        ctx.lineTo(pr.x1, pr.y1);
        ctx.stroke();
      } else {
        var pxCur = pr.x0 + (pr.x1 - pr.x0) * tprog;
        var pyCur = pr.y0 + (pr.y1 - pr.y0) * tprog;
        var pxTail = pr.x0 + (pr.x1 - pr.x0) * Math.max(0, tprog - 0.25);
        var pyTail = pr.y0 + (pr.y1 - pr.y0) * Math.max(0, tprog - 0.25);
        ctx.strokeStyle = pr.kind === 'poison' ? '#62e088' : (pr.kind === 'crossbow' ? '#dfe6f0' : '#d6b67c');
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(pxTail, pyTail);
        ctx.lineTo(pxCur, pyCur);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Частинки диму/іскор та кругові дуги розмаху
    for (var sai = swingArcs.length - 1; sai >= 0; sai--) {
      var sa = swingArcs[sai];
      var saProg = 1 - (sa.life / sa.maxLife);
      ctx.save();
      ctx.globalAlpha = DG.Utils.clamp(sa.life / sa.maxLife, 0, 1);
      ctx.strokeStyle = '#f6e7c1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sa.x, sa.y, sa.r, -Math.PI * 0.4 + saProg * 4.5, Math.PI * 1.1 + saProg * 4.5);
      ctx.stroke();
      ctx.restore();
    }
    for (var qi = particles.length - 1; qi >= 0; qi--) {
      var ptc = particles[qi];
      ctx.save();
      ctx.globalAlpha = DG.Utils.clamp(ptc.life / ptc.maxLife, 0, 1);
      ctx.fillStyle = ptc.color;
      ctx.beginPath();
      ctx.arc(ptc.x, ptc.y, ptc.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Нічні факели союзників у світових координатах
    if (battle.weather && battle.weather.id === 'night' && typeof ctx.createRadialGradient === 'function') {
      ctx.save();
      battle.units.forEach(function (u) {
        if (!u.alive || u.fled || !u.isPlayerSide) return;
        var pt = hexToPixel(u.col, u.row);
        var g = ctx.createRadialGradient(pt.x, pt.y - 10, 6, pt.x, pt.y - 10, 88);
        g.addColorStop(0, 'rgba(255, 178, 80, 0.22)');
        g.addColorStop(1, 'rgba(255, 178, 80, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y - 10, 88, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // 8. Плаваючий текст у світових координатах камери
    for (var fi = floatTexts.length - 1; fi >= 0; fi--) {
      var ft = floatTexts[fi];
      ctx.save();
      ctx.globalAlpha = DG.Utils.clamp(ft.life, 0, 1);
      ctx.font = 'bold 13px Tahoma, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#09080b';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore(); // Завершення трансформації бойової камери

    // 7. Атмосферний ефект погоди та часу доби на весь в'юпорт
    if (battle.weather && battle.weather.id !== 'clear_day') {
      ctx.save();
      if (battle.weather.nightTint) {
        ctx.fillStyle = battle.weather.nightTint;
        ctx.fillRect(0, 0, vw, vh);
      }
      if (battle.weather.id === 'rain_fog') {
        var rPhase = (Date.now() * 0.45) % 80;
        ctx.strokeStyle = 'rgba(182, 206, 224, 0.26)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (var rx = -40; rx < vw + 40; rx += 38) {
          for (var ry = -40; ry < vh; ry += 64) {
            var sx = rx + ((ry % 2 === 0) ? 12 : 0) - rPhase * 0.35;
            var sy = ry + rPhase;
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - 9, sy + 20);
          }
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    if (battle.season && battle.season.id === 'winter' && !battle.isSandArena) {
      ctx.save();
      var snPhase = (Date.now() * 0.08) % 90;
      ctx.fillStyle = 'rgba(242, 248, 255, 0.45)';
      for (var snx = 12; snx < vw; snx += 54) {
        for (var sny = 8; sny < vh; sny += 68) {
          ctx.beginPath();
          ctx.arc((snx + Math.sin((sny + snPhase) * 0.05) * 14) % vw, (sny + snPhase) % vh, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function tickVisuals(dt) {
    if (!activeBattle) return;
    for (var i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].y -= 26 * dt;
      floatTexts[i].life -= dt;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
    for (var j = projectiles.length - 1; j >= 0; j--) {
      projectiles[j].life -= dt;
      if (projectiles[j].life <= 0) projectiles.splice(j, 1);
    }
    for (var k = particles.length - 1; k >= 0; k--) {
      var p = particles[k];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 4 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(k, 1);
    }
    if (activeBattle.camShake > 0) {
      activeBattle.camShake = Math.max(0, activeBattle.camShake - dt);
    }
    if (activeBattle.hitstopTimer > 0) {
      activeBattle.hitstopTimer = Math.max(0, activeBattle.hitstopTimer - dt);
      return;
    }
    for (var sIdx = swingArcs.length - 1; sIdx >= 0; sIdx--) {
      swingArcs[sIdx].life -= dt;
      if (swingArcs[sIdx].life <= 0) swingArcs.splice(sIdx, 1);
    }
    activeBattle.units.forEach(function (u) {
      if (u.moveAnim && Array.isArray(u.moveAnim.waypoints) && u.moveAnim.waypoints.length >= 2) {
        var ma = u.moveAnim;
        ma.segProgress += dt / Math.max(0.04, ma.segDuration || getEffectiveMoveStepDuration());
        while (ma.segProgress >= 1 && ma.segIndex < ma.waypoints.length - 2) {
          ma.segProgress -= 1;
          ma.segIndex += 1;
        }
        if (ma.segIndex >= ma.waypoints.length - 2 && ma.segProgress >= 1) {
          u.moveAnim = null;
        }
      }
      if (u.shakeTime > 0) u.shakeTime = Math.max(0, u.shakeTime - dt);
      if (u.lungeX) {
        u.lungeX *= Math.max(0, 1 - dt * 5.5);
        if (Math.abs(u.lungeX) < 0.2) u.lungeX = 0;
      }
      if (u.lungeY) {
        u.lungeY *= Math.max(0, 1 - dt * 5.5);
        if (Math.abs(u.lungeY) < 0.2) u.lungeY = 0;
      }
      if (u.knockbackX) {
        u.knockbackX *= Math.max(0, 1 - dt * 5.0);
        if (Math.abs(u.knockbackX) < 0.2) u.knockbackX = 0;
      }
      if (u.knockbackY) {
        u.knockbackY *= Math.max(0, 1 - dt * 5.0);
        if (Math.abs(u.knockbackY) < 0.2) u.knockbackY = 0;
      }
    });
  }

  function renderActiveBattle() {
    if (activeBattle && activeCanvasRef) {
      renderBattleCanvas(activeCanvasRef, activeBattle);
    }
  }

  function startBattle(state, encounter, finishCb, hudRenderCb) {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    floatTexts = [];
    projectiles = [];
    particles = [];
    swingArcs = [];
    hoverHex = null;
    onBattleFinishCallback = finishCb;
    activeRenderHudCb = hudRenderCb || null;
    activeBattleStateRef = state || null;
    activeBattle = createBattleSession(state, encounter);
    if (DG.Audio && DG.Audio.sync) {
      DG.Audio.sync(state, 'combat');
    }

    // Якщо перший у черзі ініціативи — ворог, запускаємо ШІ
    var first = getActiveTurnUnit(activeBattle);
    if (first && !first.isPlayerSide) {
      startCurrentQueueUnit(state, activeBattle, activeRenderHudCb, false);
    }
    return activeBattle;
  }

  function clearActiveBattle() {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    var prevBattleState = activeBattleStateRef;
    activeBattle = null;
    activeBattleStateRef = null;
    activeCanvasRef = null;
    activeRenderHudCb = null;
    if (DG.Audio && DG.Audio.sync) {
      DG.Audio.sync(prevBattleState, 'map');
    }
  }

  function estimatePartyPower(state) {
    if (!state || !Array.isArray(state.roster) || state.roster.length === 0) return 0;
    var items = (DG.Data && DG.Data.ITEMS) || {};
    var sum = 0;
    state.roster.forEach(function (f) {
      if (!f || (f.hp != null && f.hp <= 0)) return;
      var eq = f.equipment || {};
      var armorItem = eq.armor && items[eq.armor] ? items[eq.armor] : null;
      var helmItem = eq.helmet && items[eq.helmet] ? items[eq.helmet] : null;
      var weapItem = eq.weapon && items[eq.weapon] ? items[eq.weapon] : null;
      var armorVal = ((f.bodyArmor != null ? f.bodyArmor : (armorItem ? armorItem.armor : 0)) || 0) +
        ((f.headArmor != null ? f.headArmor : (helmItem ? helmItem.armor : 0)) || 0);
      var weaponTier = (weapItem && weapItem.tier) ? weapItem.tier : 1;
      var maxHp = Math.max(20, f.maxHp || 60);
      var curHp = f.hp != null ? f.hp : maxHp;
      var hpRatio = Math.max(0.25, Math.min(1, curHp / maxHp));
      var baseScore = 18 + (f.level || 1) * 8 + (f.meleeSkill || 45) * 0.35 + maxHp * 0.2 + armorVal * 0.15 + weaponTier * 14;
      sum += baseScore * hpRatio;
    });
    return Math.round(sum);
  }

  function estimateEncounterPower(encounter) {
    if (!encounter) return 9999;
    var tier = Math.max(1, Number(encounter.tier) || 1);
    var kind = String(encounter.kind || '');
    var baseUnits = encounter.enemyCount || (2 + Math.min(6, tier * 2));
    var perUnit = 26 + tier * 22;
    var mult = 1.0;
    if (kind === 'peasants' || kind === 'bandit_scout') mult = 0.75;
    else if (kind === 'orc_camp' || kind === 'orc_raider' || kind === 'graveyard' || kind === 'undead_horde' || kind === 'house_patrol' || kind === 'noble_patrol' || kind === 'crimson_crypt') mult = 1.35;
    else if (kind === 'bounty_hunter' || kind === 'inquisitor_squad' || kind.indexOf('crisis_') === 0) mult = 1.85;
    return Math.round(baseUnits * perUnit * mult);
  }

  function canAutoResolve(state, encounter) {
    if (!state || !encounter || !Array.isArray(state.roster) || state.roster.length === 0) return false;
    var k = String(encounter.kind || '');
    if (k === 'legendary_lair' || k === 'castle_siege' || k === 'crisis_final_battle' || k === 'mercenary_duel' || k === 'trial_by_combat' || encounter.isSandArena || encounter.isTournament) {
      return false;
    }
    var pPower = estimatePartyPower(state);
    var ePower = estimateEncounterPower(encounter);
    return ePower > 0 && pPower >= ePower * 3;
  }

  function autoResolveEncounter(state, encounter) {
    if (!state || !encounter) return { ok: false, reason: 'Немає цілі для автобою.' };
    if (!canAutoResolve(state, encounter)) {
      return { ok: false, reason: 'Перевага загону менша ніж 3× або бій особливий (бос/облога).' };
    }

    var pPower = estimatePartyPower(state);
    var ePower = estimateEncounterPower(encounter);
    var tier = Math.max(1, Number(encounter.tier) || 1);
    var enemyApprox = encounter.enemyCount || (2 + Math.min(6, tier * 2));
    var lord = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var scratches = [];

    (state.roster || []).forEach(function (f) {
      if (!f || (f.hp != null && f.hp <= 0)) return;
      var maxHp = Math.max(20, f.maxHp || 60);
      var curHp = f.hp != null ? f.hp : maxHp;
      var lossPct = 0.03 + Math.random() * 0.07;
      var hpLoss = Math.min(Math.max(1, Math.round(curHp * lossPct)), Math.max(0, curHp - Math.max(10, Math.round(maxHp * 0.35))));
      f.hp = Math.max(10, curHp - hpLoss);
      var armorScratch = 5 + Math.floor(Math.random() * 14);
      if (f.bodyArmor != null && f.bodyArmor > 0) {
        f.bodyArmor = Math.max(0, f.bodyArmor - armorScratch);
      }
      if (f.headArmor != null && f.headArmor > 0) {
        f.headArmor = Math.max(0, f.headArmor - Math.floor(armorScratch * 0.6));
      }
      if (hpLoss > 0) {
        scratches.push({ name: f.name, hpLoss: hpLoss, armorWear: armorScratch });
      }
    });

    if (lord && lord.achievements) {
      lord.achievements.battlesWon = (lord.achievements.battlesWon || 0) + 1;
      lord.achievements.enemiesKilled = (lord.achievements.enemiesKilled || 0) + enemyApprox;
    }

    var lootGold = (encounter.cargoGold || 0) + (encounter.rewardGold || (25 + tier * 28 + Math.floor(Math.random() * 21)));
    var lootFood = (encounter.cargoFood || 0) + (encounter.rewardFood || (8 + tier * 6));
    var fameGain = Math.max(4, tier * 6);
    var xpEach = Math.max(18, Math.round((45 + tier * 35) / Math.max(1, state.roster.length)) + 15);

    state.resources.gold = (state.resources.gold || 0) + lootGold;
    if (DG.World && DG.World.addFood) lootFood = DG.World.addFood(state, lootFood);
    else state.resources.food = Math.min(state.resources.maxFood || 300, (state.resources.food || 0) + lootFood);
    state.resources.fame = (state.resources.fame || 0) + fameGain;

    (state.roster || []).forEach(function (f) {
      if (DG.Roster && typeof DG.Roster.grantXpAndLevelUp === 'function') {
        DG.Roster.grantXpAndLevelUp(state, f, xpEach);
      } else {
        f.xp = (f.xp || 0) + xpEach;
      }
    });

    if (encounter.roamingId && state.world && Array.isArray(state.world.roamingParties)) {
      state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== encounter.roamingId; });
    }

    if (encounter.poiId && state.world && Array.isArray(state.world.pois)) {
      var pIdx = state.world.pois.findIndex(function (p) { return p.id === encounter.poiId; });
      if (pIdx !== -1) {
        var poi = state.world.pois[pIdx];
        if (poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' ||
            poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || poi.type === 'black_mire') {
          state.world.pois.splice(pIdx, 1);
        }
      }
    }

    if (encounter.enemyHouseId && (encounter.kind === 'trade_caravan' || encounter.kind === 'supply_caravan' || encounter.kind === 'militia' || encounter.kind === 'peasants')) {
      var victimH = (state.houses || []).find(function (h) { return h.id === encounter.enemyHouseId; });
      if (victimH && !victimH.isPlayer) {
        victimH.relation = DG.Utils.clamp((victimH.relation || 0) - 30, -100, 100);
        if (victimH.relation < -50 && !victimH.isKing) victimH.isFeud = true;
      }
    }

    var contractCompleted = false;
    var contractBonusGold = 0;
    if (state.activeContract && (encounter.isContractEventCombat || (state.activeContract.targetPoiId && state.activeContract.targetPoiId === encounter.poiId) || (state.activeContract.targetRoamingId && state.activeContract.targetRoamingId === encounter.roamingId))) {
      var emp = (state.houses || []).find(function (h) { return h.id === state.activeContract.employerHouseId; });
      contractBonusGold = state.activeContract.rewardGold || 90;
      state.resources.gold += contractBonusGold;
      if (emp) emp.relation = DG.Utils.clamp((emp.relation || 0) + 16, -100, 100);
      if (DG.World && DG.World.markContractCompleted) DG.World.markContractCompleted(state, state.activeContract);
      state.activeContract = null;
      contractCompleted = true;
    }

    if (state.crisis && state.crisis.active) {
      var cId = state.crisis.active;
      var countsC = encounter.isCrisis ||
        (cId === 'greenskin_invasion' && (encounter.kind === 'orc_camp' || encounter.kind === 'orc_raider' || encounter.kind === 'crisis_orc')) ||
        (cId === 'undead_scourge' && (encounter.kind === 'graveyard' || encounter.kind === 'undead_horde' || encounter.kind === 'crisis_undead')) ||
        (cId === 'noble_war' && encounter.kind === 'crisis_noble') ||
        (cId === 'world_war' && encounter.kind === 'crisis_world_war') ||
        (cId === 'peasant_revolution' && encounter.kind === 'crisis_revolution') ||
        (cId === 'barons_schism' && encounter.kind === 'crisis_schism') ||
        (cId === 'fanatic_crusade' && encounter.kind === 'crisis_crusade');
      if (countsC) {
        state.crisis.threatRemaining = Math.max(0, (state.crisis.threatRemaining || 1) - 1);
        state.crisis.playerContribution = (state.crisis.playerContribution || 0) + 1;
        state.crisis.worldDefense = DG.Utils.clamp((state.crisis.worldDefense || 50) + 18, 0, 100);
        if ((state.crisis.threatRemaining <= 0 || state.crisis.worldDefense >= 100) && DG.World && DG.World.resolveCrisis) {
          DG.World.resolveCrisis(state, { outcome: 'player_victory' });
        }
      }
    }

    if (state.party) {
      state.party.encounterCooldown = 8;
      state.party.daysSinceBattle = 0;
    }

    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, '✦ Швидка розправа (' + (encounter.title || 'Вороги') + '): +' + lootGold + ' зол., +' + lootFood + ' їжі, +' + xpEach + ' XP кожному.', 'good');
    }
    if (DG.Meta) {
      if (typeof DG.Meta.unlock === 'function') {
        DG.Meta.unlock('first_blood', state);
        DG.Meta.unlock('swift_justice', state);
      }
      if (typeof DG.Meta.checkStateMilestones === 'function') {
        DG.Meta.checkStateMilestones(state);
      }
    }
    if (DG.Storage && typeof DG.Storage.saveAuto === 'function') {
      DG.Storage.saveAuto(state, 'post_autoresolve');
    }

    return {
      ok: true,
      title: encounter.title || 'Швидка розправа',
      playerPower: pPower,
      enemyPower: ePower,
      ratio: Number((pPower / Math.max(1, ePower)).toFixed(1)),
      lootGold: lootGold,
      lootFood: lootFood,
      fameGain: fameGain,
      xpEach: xpEach,
      contractCompleted: contractCompleted,
      contractBonusGold: contractBonusGold,
      casualties: [],
      scratches: scratches
    };
  }

  initCombatSpeedFromSettings();

  DG.Combat = {
    COLS: COLS,
    ROWS: ROWS,
    GRID_W: COLS,
    GRID_H: ROWS,
    HEX_R: HEX_R,
    MOVE_STEP_DURATION: MOVE_STEP_DURATION,
    AI_TURN_DELAY_MS: AI_TURN_DELAY_MS,
    AI_ACTION_DELAY_MS: AI_ACTION_DELAY_MS,
    setCombatSpeed: setCombatSpeed,
    getCombatSpeed: getCombatSpeed,
    getEffectiveMoveStepDuration: getEffectiveMoveStepDuration,
    getEffectiveAiTurnDelay: getEffectiveAiTurnDelay,
    getEffectiveAiActionDelay: getEffectiveAiActionDelay,
    estimatePartyPower: estimatePartyPower,
    estimateEncounterPower: estimateEncounterPower,
    canAutoResolve: canAutoResolve,
    autoResolveEncounter: autoResolveEncounter,
    CANVAS_W: CANVAS_W,
    CANVAS_H: CANVAS_H,
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    MORALE_LABELS: MORALE_LABELS,
    MORALE_COLORS: MORALE_COLORS,
    WEATHERS: WEATHERS,
    offsetToCube: offsetToCube,
    cubeToOffset: cubeToOffset,
    hexDistance: hexDistance,
    hexDist: hexDistance,
    hexNeighbors: hexNeighbors,
    hexToPixel: hexToPixel,
    pixelToHex: pixelToHex,
    panBattleCamera: panBattleCamera,
    zoomBattleCamera: zoomBattleCamera,
    resetBattleCamera: resetBattleCamera,
    focusCameraOnUnit: focusCameraOnUnit,
    screenToWorld: screenToWorld,
    hexLine: hexLine,
    getConeHexes: getConeHexes,
    getHexTerrain: getHexTerrain,
    createBattleSession: createBattleSession,
    startBattle: startBattle,
    getActiveBattle: function () { return activeBattle; },
    clearActiveBattle: clearActiveBattle,
    getActiveTurnUnit: getActiveTurnUnit,
    getUnitAt: getUnitAt,
    getAdjacentOpponents: getAdjacentOpponents,
    doesMoveTriggerZoC: doesMoveTriggerZoC,
    activateFootwork: activateFootwork,
    getReachableHexes: getReachableHexes,
    getReachableTiles: getReachableHexes,
    getMovePathPreview: getMovePathPreview,
    moveUnitToHex: moveUnitToHex,
    getMeleePreview: getMeleePreview,
    getLeaderAuraBonus: getLeaderAuraBonus,
    getRangedPreview: getRangedPreview,
    getSpecialSkillPreview: getSpecialSkillPreview,
    getAttackPreview: getAttackPreview,
    getSkillRangeHexes: getSkillRangeHexes,
    getAllAttackPreviewsForTarget: getAllAttackPreviewsForTarget,
    getUnitSkills: getUnitSkills,
    getSkillInfo: getSkillInfo,
    activateSkillSlot: activateSkillSlot,
    executeSpecialSkill: executeSpecialSkill,
    isSpecialSkill: isSpecialSkill,
    SPECIAL_SKILL_KEYS: SPECIAL_SKILL_KEYS,
    performAttack: performAttack,
    attackSiegeGate: attackSiegeGate,
    reloadWeapon: reloadWeapon,
    activateShieldwall: activateShieldwall,
    activateSpearwall: activateSpearwall,
    executeRoundSwing: executeRoundSwing,
    executeRotationSwap: executeRotationSwap,
    useConsumableOnHex: useConsumableOnHex,
    releaseCompanionOnHex: releaseCompanionOnHex,
    executeAllyCompanionAi: executeAllyCompanionAi,
    getHexEffect: getHexEffect,
    activateRecover: activateRecover,
    swapBagItem: swapBagItem,
    waitUnitTurn: waitUnitTurn,
    endPlayerTurn: endPlayerTurn,
    shiftMorale: shiftMorale,
    executeEnemyAiAction: executeEnemyAiAction,
    setAutoBattle: setAutoBattle,
    toggleAutoBattle: toggleAutoBattle,
    checkBattleEnd: checkBattleEnd,
    retreatFromBattle: retreatFromBattle,
    resolvePrisonerChoice: resolvePrisonerChoice,
    renderUnitBustToCanvas: renderUnitBustToCanvas,
    renderBattleCanvas: renderBattleCanvas,
    renderActiveBattle: renderActiveBattle,
    tickVisuals: tickVisuals,
    updateFloatTexts: tickVisuals,
    setHoverHex: function (h) { hoverHex = h; },
    setHoverTile: function (h) { hoverHex = h; },
    getHoverHex: function () { return hoverHex; },
    setActiveCanvas: function (c) { activeCanvasRef = c; }
  };

  if (DG.Assets && typeof DG.Assets.onLoad === 'function') {
    DG.Assets.onLoad(function (key) {
      if (!activeBattle) return;
      if (key === 'ground_grass') activeBattle._terrainCanvas = null;
      renderActiveBattle();
    });
  }
  if (DG.Avatar && typeof DG.Avatar.onLoad === 'function') {
    DG.Avatar.onLoad(function () {
      if (activeBattle) renderActiveBattle();
    });
  }
})(window.DG = window.DG || {});
