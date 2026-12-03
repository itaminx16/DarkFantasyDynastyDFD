(function (DG) {
  'use strict';

  var state = null;
  var camera = { x: 2000, y: 2000, zoom: 1.05 };
  var cameraTarget = null;
  var mapMode = 'auto';
  var hoverWorldPos = null;
  var keysDown = {};
  var isDragging = false;
  var dragMoved = false;
  var dragStart = { x: 0, y: 0, camX: 0, camY: 0 };
  var touchState = { mode: null, startX: 0, startY: 0, lastX: 0, lastY: 0, camX: 0, camY: 0, moved: false, pinchDist: 0, pinchMidX: 0, pinchMidY: 0 };
  var lastTouchEndMs = 0;
  var lastTimeMs = 0;
  var autosaveAccumulator = 0;

  var MIN_ZOOM = 0.05;
  var MAX_ZOOM = 2.85;

  function hasOpenModal() {
    var ids = [
      'castle-modal', 'council-modal', 'chronicle-modal', 'family-modal',
      'event-modal', 'new-game-modal', 'roster-modal', 'perk-confirm-modal',
      'combat-modal', 'codex-modal', 'save-manager-modal', 'settings-modal',
      'help-modal', 'hall-of-fame-modal', 'onboarding-modal'
    ];
    return ids.some(function (id) {
      var el = document.getElementById(id);
      return el && !el.classList.contains('hidden');
    });
  }

  function centerOnParty(instant) {
    if (!state) return;
    if (instant) {
      cameraTarget = null;
      DG.Renderer.centerOn(camera, state.party.px, state.party.py, state.world);
    } else {
      cameraTarget = { x: state.party.px, y: state.party.py };
    }
  }

  function focusCastle(castle) {
    if (!state || !castle) return;
    var ts = state.world.tileSize;
    cameraTarget = { x: castle.x * ts + ts * 0.5, y: castle.y * ts + ts * 0.5 };
  }

  function focusTile(tx, ty) {
    if (!state) return;
    var ts = state.world.tileSize;
    cameraTarget = { x: tx * ts + ts * 0.5, y: ty * ts + ts * 0.5 };
  }

  function marchToTile(tx, ty, castleId, poiId, roamingId) {
    if (!state || state.pendingSuccession || state.pendingRoadEvent) return false;
    if (state.activeSiege && DG.World && typeof DG.World.liftStarveSiege === 'function') {
      DG.World.liftStarveSiege(state);
    }
    state.party.camping = false;
    state.party.pursuitTargetId = null;
    var path = DG.World.findPath(state.world, { x: state.party.tileX, y: state.party.tileY }, { x: tx, y: ty });
    if (path.length > 1) {
      path.shift();
      state.party.path = path;
      state.party.pendingCastleId = castleId || null;
      state.party.pendingPoiId = poiId || null;
      state.party.pendingRoamingId = roamingId || null;
      if (state.paused) state.paused = false;
      DG.UI.renderAll(state);
      return true;
    }
    return false;
  }

  function launchCombat(encounter) {
    if (!state) return;
    if (DG.Storage && typeof DG.Storage.saveAuto === 'function') {
      DG.Storage.saveAuto(state, 'pre_combat');
    }
    state.party.path = [];
    state.party.pendingCastleId = null;
    state.party.pendingPoiId = null;
    state.party.pendingRoamingId = null;
    DG.UI.closeAllModals();
    DG.UI.openCombatModal(state, encounter);
  }

  function engageRoamingParty(rp) {
    if (!rp || !state) return;
    state.party.path = [];
    state.party.pursuitTargetId = null;
    state.party.pendingRoamingId = null;
    if (rp.kind === 'player_caravan') {
      if (rp.underAttack && rp.attackerInfo) {
        launchCombat({
          kind: rp.attackerInfo.kind || 'bandit_raider',
          category: rp.attackerInfo.category || 'human',
          title: 'Порятунок каравану: ' + (rp.attackerInfo.name || 'Розбійники'),
          tier: rp.attackerInfo.tier || 2,
          isCaravanRescue: true,
          rescueCaravanId: rp.id,
          enemyHouseId: rp.attackerInfo.houseId || null,
          heraldryColor: '#7a2525'
        });
      } else {
        DG.Utils.showToast('Караван Дому курсує маршрутом (прибуток через '+ (rp.daysUntilPayout || 10) + ' дн.).');
      }
      return;
    }
    DG.UI.openEncounterModal(state, rp);
  }

  function startPursuit(rp) {
    if (!rp || !state || state.pendingSuccession || state.pendingRoadEvent) return;
    if (DG.Utils.dist(state.party.tileX, state.party.tileY, rp.x, rp.y) <= 2.2) {
      engageRoamingParty(rp);
      return;
    }
    state.party.camping = false;
    state.party.pursuitTargetId = rp.id;
    state.party.pursuitRepathAccum = 0;
    state.party.pendingCastleId = null;
    state.party.pendingPoiId = null;
    state.party.pendingRoamingId = rp.id;
    var path = DG.World.findPath(state.world, { x: state.party.tileX, y: state.party.tileY }, { x: rp.x, y: rp.y });
    if (path.length > 1) {
      path.shift();
      state.party.path = path;
    }
    if (state.paused) state.paused = false;
    DG.Utils.showToast('Переслідування: ' + rp.name);
    DG.UI.renderAll(state);
  }

  function updateMapModeHud() {
    var btn = document.getElementById('btn-map-mode');
    if (!btn) return;
    if (mapMode === 'political') {
      btn.textContent = 'Шар: Політична (CK3)';
    } else {
      var blend = DG.Renderer.getPoliticalBlend(camera.zoom, 'auto');
      btn.textContent = blend >= 0.5 ? 'Шар: Авто (Політична)' : 'Шар: Авто (Ландшафт)';
    }
  }

  function adjustZoom(factor, screenAnchorX, screenAnchorY) {
    var canvas = document.getElementById('world-canvas');
    if (!canvas) return;
    var cssW = canvas.clientWidth || 800;
    var cssH = canvas.clientHeight || 600;
    var sx = screenAnchorX != null ? screenAnchorX : cssW * 0.5;
    var sy = screenAnchorY != null ? screenAnchorY : cssH * 0.5;

    var beforeWorld = DG.Renderer.screenToWorld(canvas, camera, sx, sy);
    camera.zoom = DG.Utils.clamp(camera.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    var afterWorld = DG.Renderer.screenToWorld(canvas, camera, sx, sy);

    camera.x += beforeWorld.x - afterWorld.x;
    camera.y += beforeWorld.y - afterWorld.y;
    cameraTarget = null;
    if (state) DG.Renderer.centerOn(camera, camera.x, camera.y, state.world);
    updateMapModeHud();
  }

  function loadExternalState(newState) {
    if (!newState) return false;
    state = newState;
    if (DG.Roster && DG.Roster.ensureWarbandSchema) DG.Roster.ensureWarbandSchema(state);
    if (DG.World && DG.World.ensureLivingWorldSchema) DG.World.ensureLivingWorldSchema(state);
    if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
    if (DG.Council && DG.Council.ensureCouncilSchema) DG.Council.ensureCouncilSchema(state);
    if (DG.WorldSim && DG.WorldSim.ensureSimSchema) DG.WorldSim.ensureSimSchema(state);
    DG.Renderer.invalidateBuffers();
    DG.UI.closeAllModals();
    DG.Storage.saveGame(state);
    DG.UI.flashSaved();
    camera.zoom = 1.05;
    centerOnParty(true);
    updateMapModeHud();
    DG.UI.renderAll(state);
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state, 'map');
    DG.Utils.showToast('Завантажено династію «' + state.dynasty.houseName + '».');
    return true;
  }

  function startNewDynasty(config) {
    DG.Renderer.invalidateBuffers();
    state = DG.World.createNewGameState(config);
    if (DG.Council && DG.Council.ensureCouncilSchema) DG.Council.ensureCouncilSchema(state);
    DG.Storage.saveAuto(state, 'new_game');
    DG.UI.flashSaved();
    camera.zoom = 1.05;
    centerOnParty(true);
    updateMapModeHud();
    DG.UI.renderAll(state);
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state, 'map');
    if (DG.UI && DG.UI.openOnboardingModal && DG.Storage && !DG.Storage.isOnboardingDone()) {
      DG.UI.openOnboardingModal(state, false);
    }
  }

  function advanceMonthsAndCheck(months) {
    if (!state || state.pendingSuccession) return;
    DG.World.skipMonths(state, months);
    DG.Storage.saveGame(state);
    DG.UI.flashSaved();
    DG.UI.renderAll(state);
    if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state, 'map');
    if (state.pendingSuccession) {
      DG.UI.openChronicleModal(state);
    } else {
      DG.Utils.showToast('Минуло ' + months + ' міс.');
    }
  }

  function setSpeed(speedVal) {
    if (!state) return;
    state.speed = speedVal;
    state.paused = false;
    DG.UI.renderTopBar(state);
  }

  function togglePause() {
    if (!state) return;
    state.paused = !state.paused;
    DG.UI.renderTopBar(state);
    DG.Utils.showToast(state.paused ? 'Час зупинено (Пауза)' : 'Час відновлено (' + state.speed + 'x)');
  }

  function handleCanvasMouseDown(e) {
    if (Date.now() - lastTouchEndMs < 450) return;
    var canvas = document.getElementById('world-canvas');
    var rect = canvas.getBoundingClientRect();
    var sx = e.clientX - rect.left;
    var sy = e.clientY - rect.top;

    isDragging = true;
    dragMoved = false;
    dragStart = {
      x: sx,
      y: sy,
      camX: camera.x,
      camY: camera.y,
      button: e.button
    };
    if (e.button === 2 || e.button === 1) {
      canvas.classList.add('dragging');
    }
  }

  function handleCanvasMouseMove(e) {
    var canvas = document.getElementById('world-canvas');
    var rect = canvas.getBoundingClientRect();
    var sx = e.clientX - rect.left;
    var sy = e.clientY - rect.top;

    if (isDragging) {
      var dx = sx - dragStart.x;
      var dy = sy - dragStart.y;
      if (Math.hypot(dx, dy) > 5) {
        dragMoved = true;
        canvas.classList.add('dragging');
        cameraTarget = null;
      }
      if (dragMoved) {
        camera.x = dragStart.camX - dx / camera.zoom;
        camera.y = dragStart.camY - dy / camera.zoom;
        if (state) DG.Renderer.centerOn(camera, camera.x, camera.y, state.world);
      }
    }

    if (!state) return;
    hoverWorldPos = DG.Renderer.screenToWorld(canvas, camera, sx, sy);
    updateTooltip(sx, sy);
  }

  function handleCanvasMouseUp(e) {
    if (Date.now() - lastTouchEndMs < 450) {
      isDragging = false;
      dragMoved = false;
      return;
    }
    if (!isDragging) return;
    var canvas = document.getElementById('world-canvas');
    canvas.classList.remove('dragging');
    var wasDrag = dragMoved;
    var btn = dragStart.button;
    isDragging = false;
    dragMoved = false;

    if (!wasDrag && btn === 0 && state && !state.pendingSuccession && !state.pendingRoadEvent) {
      var rect = canvas.getBoundingClientRect();
      var sx = e.clientX - rect.left;
      var sy = e.clientY - rect.top;
      var wp = DG.Renderer.screenToWorld(canvas, camera, sx, sy);
      handleMapClick(wp.x, wp.y);
    }
  }

  function handleCanvasTouchStart(e) {
    if (e.cancelable) e.preventDefault();
    if (DG.Audio && DG.Audio.unlock) DG.Audio.unlock();
    var canvas = document.getElementById('world-canvas');
    var rect = canvas.getBoundingClientRect();
    if (e.touches.length === 1) {
      var t = e.touches[0];
      touchState = {
        mode: 'pan',
        startX: t.clientX - rect.left,
        startY: t.clientY - rect.top,
        lastX: t.clientX - rect.left,
        lastY: t.clientY - rect.top,
        camX: camera.x,
        camY: camera.y,
        moved: false,
        pinchDist: 0,
        pinchMidX: 0,
        pinchMidY: 0
      };
    } else if (e.touches.length >= 2) {
      var t0 = e.touches[0];
      var t1 = e.touches[1];
      var dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      touchState = {
        mode: 'pinch',
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        camX: camera.x,
        camY: camera.y,
        moved: true,
        pinchDist: Math.max(1, dist),
        pinchMidX: ((t0.clientX + t1.clientX) * 0.5) - rect.left,
        pinchMidY: ((t0.clientY + t1.clientY) * 0.5) - rect.top
      };
    }
  }

  function handleCanvasTouchMove(e) {
    if (!touchState.mode) return;
    if (e.cancelable) e.preventDefault();
    var canvas = document.getElementById('world-canvas');
    var rect = canvas.getBoundingClientRect();
    if (touchState.mode === 'pinch' && e.touches.length >= 2) {
      var t0 = e.touches[0];
      var t1 = e.touches[1];
      var newDist = Math.max(1, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
      var midX = ((t0.clientX + t1.clientX) * 0.5) - rect.left;
      var midY = ((t0.clientY + t1.clientY) * 0.5) - rect.top;
      cameraTarget = null;
      if (touchState.pinchMidX || touchState.pinchMidY) {
        camera.x -= (midX - touchState.pinchMidX) / camera.zoom;
        camera.y -= (midY - touchState.pinchMidY) / camera.zoom;
      }
      var factor = newDist / Math.max(1, touchState.pinchDist);
      adjustZoom(factor, midX, midY);
      touchState.pinchDist = newDist;
      touchState.pinchMidX = midX;
      touchState.pinchMidY = midY;
      return;
    }
    if (touchState.mode === 'pan' && e.touches.length === 1) {
      var t = e.touches[0];
      var sx = t.clientX - rect.left;
      var sy = t.clientY - rect.top;
      var dx = sx - touchState.startX;
      var dy = sy - touchState.startY;
      if (Math.hypot(dx, dy) > 8) {
        touchState.moved = true;
        cameraTarget = null;
      }
      if (touchState.moved) {
        camera.x = touchState.camX - dx / camera.zoom;
        camera.y = touchState.camY - dy / camera.zoom;
        if (state) DG.Renderer.centerOn(camera, camera.x, camera.y, state.world);
      }
      touchState.lastX = sx;
      touchState.lastY = sy;
    }
  }

  function handleCanvasTouchEnd(e) {
    lastTouchEndMs = Date.now();
    var canvas = document.getElementById('world-canvas');
    if (e.touches.length === 0) {
      if (touchState.mode === 'pan' && !touchState.moved && state && !state.pendingSuccession && !state.pendingRoadEvent) {
        var rect = canvas.getBoundingClientRect();
        var t = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
        var sx = t ? (t.clientX - rect.left) : touchState.startX;
        var sy = t ? (t.clientY - rect.top) : touchState.startY;
        var wp = DG.Renderer.screenToWorld(canvas, camera, sx, sy);
        handleMapClick(wp.x, wp.y);
      }
      touchState.mode = null;
      touchState.moved = false;
    } else if (e.touches.length === 1) {
      var tRem = e.touches[0];
      var rectRem = canvas.getBoundingClientRect();
      touchState = {
        mode: 'pan',
        startX: tRem.clientX - rectRem.left,
        startY: tRem.clientY - rectRem.top,
        lastX: tRem.clientX - rectRem.left,
        lastY: tRem.clientY - rectRem.top,
        camX: camera.x,
        camY: camera.y,
        moved: true,
        pinchDist: 0,
        pinchMidX: 0,
        pinchMidY: 0
      };
    }
  }

  function handleMapClick(wx, wy) {
    var ts = state.world.tileSize;
    var tx = Math.floor(wx / ts);
    var ty = Math.floor(wy / ts);
    if (tx < 0 || ty < 0 || tx >= state.world.width || ty >= state.world.height) return;

    var isExplored = DG.World && DG.World.isTileExplored ? DG.World.isTileExplored(state, tx, ty) : true;
    var isFogged = Boolean(state.fog && state.fog.enabled);

    // 1. Клік на Замок або Столицю — вхід дозволений лише коли загін поруч (<= 2 кліт.)
    var clickedCastle = DG.Renderer.getCastleAtWorld(state.world, wx, wy);
    if (clickedCastle && (!isFogged || clickedCastle.isPlayer || DG.World.isTileExplored(state, clickedCastle.x, clickedCastle.y))) {
      var nearCastle = Math.abs(state.party.tileX - clickedCastle.x) <= 2 && Math.abs(state.party.tileY - clickedCastle.y) <= 2;
      if (nearCastle) {
        state.party.path = [];
        state.party.pendingCastleId = null;
        DG.UI.openCastleModal(state, clickedCastle);
      } else {
        if (!marchToTile(clickedCastle.x, clickedCastle.y, clickedCastle.id, null, null)) {
          DG.Utils.showToast('Сюди неможливо прокласти шлях.');
        } else {
          DG.Utils.showToast('Загін вирушив до «' + clickedCastle.name + '» (взаємодія доступна лише поруч).');
        }
      }
      return;
    }

    if (state.party && state.party.escortRoamingId) {
      DG.Utils.showToast('Триває автосупровід каравану! Натисніть «Розірвати» у трекері контракту, щоб зійти з маршруту.');
      return;
    }

    var clickedOutpost = (DG.Renderer && DG.Renderer.getOutpostAtWorld) ? DG.Renderer.getOutpostAtWorld(state.world, wx, wy) : null;
    if (clickedOutpost) {
      var nearOutpost = Math.abs(state.party.tileX - clickedOutpost.x) <= 2 && Math.abs(state.party.tileY - clickedOutpost.y) <= 2;
      if (nearOutpost) {
        state.party.path = [];
        DG.UI.openStrongholdModal(state);
      } else if (!marchToTile(clickedOutpost.x, clickedOutpost.y, null, null, null)) {
        DG.Utils.showToast('Сюди неможливо прокласти шлях.');
      } else {
        DG.Utils.showToast('Загін вирушив до «' + clickedOutpost.name + '».');
      }
      return;
    }

    // 2. Клік на рухомий патруль, караван, орків, нежить або ватагу
    var clickedRoam = DG.Renderer.getRoamingPartyAtWorld(state.world, wx, wy);
    if (clickedRoam && (!isFogged || DG.World.isTileExplored(state, clickedRoam.x, clickedRoam.y))) {
      startPursuit(clickedRoam);
      return;
    }

    // 3. Клік на другорядну локацію (вхід лише поруч, інакше — марш до локації)
    var clickedPoi = DG.Renderer.getPoiAtWorld(state.world, wx, wy);
    if (clickedPoi && (!isFogged || DG.World.isTileExplored(state, clickedPoi.x, clickedPoi.y))) {
      if (Math.abs(state.party.tileX - clickedPoi.x) <= 1 && Math.abs(state.party.tileY - clickedPoi.y) <= 1) {
        state.party.path = [];
        state.party.pursuitTargetId = null;
        state.party.pendingCastleId = null;
        state.party.pendingPoiId = null;
        state.party.pendingRoamingId = null;
        var isDangerPoiClick = clickedPoi.type === 'lair' || clickedPoi.type === 'bandit_camp' || clickedPoi.type === 'orc_camp' || clickedPoi.type === 'graveyard' ||
          clickedPoi.type === 'wolf_shrine' || clickedPoi.type === 'crimson_crypt' || (clickedPoi.type === 'black_mire' && state.originId !== 'witch') || (clickedPoi.type === 'legendary_lair' && !clickedPoi.defeated);
        if (isDangerPoiClick) {
          if (clickedPoi.type === 'legendary_lair') {
            launchCombat({
              isPoi: true,
              poiId: clickedPoi.id,
              kind: 'legendary_lair',
              bossId: clickedPoi.bossId,
              category: 'undead',
              hostile: true,
              title: clickedPoi.name,
              name: clickedPoi.name,
              tier: 3,
              rewardGold: 420,
              worldX: clickedPoi.x,
              worldY: clickedPoi.y,
              heraldryColor: '#b58a2c'
            });
            return;
          }
          var pCatClick = clickedPoi.type === 'orc_camp' ? 'orc' : ((clickedPoi.type === 'graveyard' || clickedPoi.type === 'crimson_crypt' || clickedPoi.type === 'black_mire') ? 'undead' : ((clickedPoi.type === 'lair' || clickedPoi.type === 'wolf_shrine') ? 'beast' : 'human'));
          var pColClick = clickedPoi.type === 'orc_camp' ? '#3d7a36' : (clickedPoi.type === 'crimson_crypt' ? '#8f1d2c' : (clickedPoi.type === 'wolf_shrine' ? '#6b3e26' : (clickedPoi.type === 'black_mire' ? '#2c6b53' : (clickedPoi.type === 'graveyard' ? '#664599' : '#5c2020'))));
          DG.UI.openEncounterModal(state, {
            isPoi: true,
            poiId: clickedPoi.id,
            kind: clickedPoi.type,
            bossId: clickedPoi.bossId || null,
            category: pCatClick,
            hostile: true,
            name: clickedPoi.name,
            tier: clickedPoi.tier || 1,
            houseId: clickedPoi.houseId,
            heraldryColor: pColClick
          });
        } else {
          DG.UI.openPoiModal(state, clickedPoi);
        }
        return;
      }
      if (!marchToTile(clickedPoi.x, clickedPoi.y, null, clickedPoi.id, null)) {
        DG.Utils.showToast('Сюди неможливо прокласти шлях.');
      }
      return;
    }

    if (!marchToTile(tx, ty, null, null, null)) {
      DG.Utils.showToast('Сюди неможливо прокласти шлях.');
    }
  }

  function getDangerAssessment(state, enemyTier, estCount) {
    var activeLen = Math.max(1, (state.roster || []).length);
    var avgLvl = (state.roster || []).reduce(function (s, f) { return s + (f.level || 1); }, 0) / activeLen;
    var playerScore = activeLen * (1 + avgLvl * 0.22);
    var enemyScore = (estCount || (3 + (enemyTier || 1))) * (1 + (enemyTier || 1) * 0.45);
    var ratio = enemyScore / Math.max(1, playerScore);
    if (ratio >= 1.45) return { label: 'Смертельно небезпечно', color: '#ff6e6e' };
    if (ratio >= 1.12) return { label: 'Небезпечний', color: '#f0a65b' };
    if (ratio >= 0.78) return { label: 'Рівний', color: '#e6d396' };
    return { label: 'Слабший', color: '#8fd19a' };
  }

  function positionTooltip(tip, sx, sy) {
    var vp = document.getElementById('map-viewport');
    var maxW = vp ? vp.clientWidth : 900;
    var maxH = vp ? vp.clientHeight : 600;
    tip.style.visibility = 'hidden';
    tip.classList.remove('hidden');
    var tipW = tip.offsetWidth || 260;
    var tipH = tip.offsetHeight || 130;
    var left = sx + 16;
    if (left + tipW > maxW - 8) left = sx - tipW - 14;
    left = Math.min(Math.max(8, left), Math.max(8, maxW - tipW - 8));
    var top = sy + 16;
    if (top + tipH > maxH - 8) top = sy - tipH - 12;
    top = Math.min(Math.max(8, top), Math.max(8, maxH - tipH - 8));
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
    tip.style.visibility = 'visible';
  }

  function updateTooltip(sx, sy) {
    var tip = document.getElementById('map-tooltip');
    if (!tip || !state || !hoverWorldPos) return;

    var tsFog = state.world.tileSize;
    var ftx = Math.floor(hoverWorldPos.x / tsFog);
    var fty = Math.floor(hoverWorldPos.y / tsFog);
    if (state.fog && state.fog.enabled && DG.World && DG.World.isTileExplored && !DG.World.isTileExplored(state, ftx, fty)) {
      tip.innerHTML = '<strong>Незвідані землі</strong><div style="color:#a39783;">Вкрито туманом війни — відправте загін на розвідку або купіть карту в таверні.</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var castle = DG.Renderer.getCastleAtWorld(state.world, hoverWorldPos.x, hoverWorldPos.y);
    if (castle) {
      var house = state.houses.find(function (h) { return h.id === castle.houseId; });
      var kingdom = state.kingdoms.find(function (k) { return k.id === castle.kingdomId; });
      var relText = (house.isKing ? 'Король ' + house.lord.name : house.titleType + ' «' + house.name + '»') +
        ' • Стос.: ' + (house.relation > 0 ? '+' : '') + house.relation;
      var spyIntelHtml = '';
      if (!house.isPlayer && DG.Council && DG.Council.getModifiers) {
        var spMods = DG.Council.getModifiers(state);
        if ((spMods.intelRadius || 0) > 0 && DG.Utils.dist(state.party.tileX, state.party.tileY, castle.x, castle.y) <= spMods.intelRadius) {
          var lInt = (house.lord && house.lord.baseStats && house.lord.baseStats.intrigue) || 6;
          spyIntelHtml = '<div style="color:#a7d3f5;font-size:11px;margin-top:2px;">' + (DG.UI && DG.UI.icon ? DG.UI.icon('spymaster', 'dg-sprite-sm') : '') + 'Розвідка: Інт. ' + lInt + ' • Їжа ' + (house.foodStock || 0) + ' • Процв. ' + (castle.prosperity || 65) + '%</div>';
        }
      }
      var cDanger = !house.isPlayer ? getDangerAssessment(state, house.isKing ? 3 : 2, 6) : null;
      tip.innerHTML = '<strong>' + DG.Utils.escapeHtml(castle.name) + '</strong>' +
        '<div style="color:#d4b572;">' + DG.Utils.escapeHtml(kingdom ? kingdom.name : '') + '</div>' +
        '<div>' + DG.Utils.escapeHtml(relText) + '</div>' +
        (cDanger ? '<div style="font-size:11px;">Гарнізон ~6–8 • <span style="color:' + cDanger.color + ';font-weight:700;">' + cDanger.label + '</span></div>' : '') +
        spyIntelHtml +
        '<div style="color:#a39783;margin-top:2px;">Клік — підійти / відкрити (поруч)</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var outpost = (DG.Renderer && DG.Renderer.getOutpostAtWorld) ? DG.Renderer.getOutpostAtWorld(state.world, hoverWorldPos.x, hoverWorldPos.y) : null;
    if (outpost) {
      tip.innerHTML = '<strong>' + (DG.UI && DG.UI.icon ? DG.UI.icon('camp', 'dg-sprite-sm') : '') + DG.Utils.escapeHtml(outpost.name) + '</strong>' +
        '<div style="color:#d4b572;">Польовий Аванпост 1-го рів. • ' + DG.Utils.escapeHtml(outpost.classBuildingName || 'Споруда') + '</div>' +
        '<div>Скриня: ' + ((outpost.stash && outpost.stash.length) || 0) + ' / 24 слоти</div>' +
        '<div style="color:#a39783;margin-top:2px;">Клік — підійти / відкрити (поруч)</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var rp = DG.Renderer.getRoamingPartyAtWorld(state.world, hoverWorldPos.x, hoverWorldPos.y);
    var rpVisible = rp && (!DG.World.isTileVisibleNow || DG.World.isTileVisibleNow(state, rp.x, rp.y));
    if (rp && rpVisible) {
      var meta = (DG.World.ROAMING_META && DG.World.ROAMING_META[rp.kind]) || { label: 'Загін' };
      var rpHouse = rp.houseId ? state.houses.find(function (h) { return h.id === rp.houseId; }) : null;
      var factionLabel = rpHouse ? ('Дім «' + rpHouse.name + '»') : meta.label;
      var estCount = 3 + (rp.tier || 1) * 2;
      var dng = getDangerAssessment(state, rp.tier || 1, estCount);
      tip.innerHTML = '<strong>' + DG.Utils.escapeHtml(rp.name) + '</strong>' +
        '<div style="color:' + (rp.hostile ? '#f08888' : '#8fd19a') + ';">' + DG.Utils.escapeHtml(factionLabel) + ' • ~' + estCount + ' бійців</div>' +
        '<div style="font-size:11px;">Сила (Рів. ' + (rp.tier || 1) + '): <span style="color:' + dng.color + ';font-weight:700;">' + dng.label + '</span> • ' + DG.Utils.escapeHtml(rp.commanderName) + '</div>' +
        '<div style="color:#a39783;">Клік / подвійний клік — переслідувати</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var poi = DG.Renderer.getPoiAtWorld(state.world, hoverWorldPos.x, hoverWorldPos.y);
    if (poi) {
      var pType = DG.Data.POI_TYPES[poi.type] || { label: 'Локація', desc: '' };
      var pHouse = state.houses.find(function (h) { return h.id === poi.houseId; });
      var isDangerPoi = poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' ||
        poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || (poi.type === 'black_mire' && state.originId !== 'witch') || (poi.type === 'legendary_lair' && !poi.defeated);
      var poiCount = isDangerPoi ? (3 + (poi.tier || 1) * 2) : 4;
      var poiDanger = isDangerPoi ? getDangerAssessment(state, poi.tier || 1, poiCount) : null;
      var extraPoiHtml = '';
      if (poi.type === 'village') {
        extraPoiHtml = '<div style="font-size:11px;color:#c8d1b8;">Процвітання: ' + (poi.prosperity || 60) + '% • Товари: ' + (poi.goods || 0) + ' • Гарнізон: ~4 ополч.</div>';
        if ((poi.raidedMonths || 0) > 0) {
          extraPoiHtml += '<div style="color:#ff9478;font-weight:700;">Розграбовано (каравани зупинено на ' + poi.raidedMonths + ' міс.)</div>';
        }
      } else if (poi.type === 'legendary_lair') {
        extraPoiHtml = poi.defeated
          ? '<div style="color:#9cf09c;font-weight:700;">✔ Чудовисько знищено • Іменний артефакт здобуто</div>'
          : '<div style="color:#f5cf70;font-weight:700;">' + (DG.UI && DG.UI.icon ? DG.UI.icon('chancellor', 'dg-sprite-sm') : '') + 'Легендарний Бос • Гарантований Іменний Артефакт!</div>';
      } else if (isDangerPoi) {
        extraPoiHtml = '<div style="font-size:11px;">Оцінка: ~' + poiCount + ' ворогів • <span style="color:' + poiDanger.color + ';font-weight:700;">' + poiDanger.label + '</span> (Рів. ' + (poi.tier || 1) + ')</div>';
      }
      tip.innerHTML = '<strong>' + DG.Utils.escapeHtml(poi.name) + '</strong>' +
        '<div style="color:#d4b572;">' + DG.Utils.escapeHtml(pType.label) + (pHouse ? ' • Дім «' + DG.Utils.escapeHtml(pHouse.name) + '»' : '') + '</div>' +
        extraPoiHtml +
        (poi.underThreat ? '<div style="color:#f08888;font-weight:700;">Село під загрозою набігу!</div>' : '') +
        '<div style="margin-top:2px;">' + DG.Utils.escapeHtml(pType.desc) + '</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var bm = DG.Renderer.getBattleMarkerAtWorld ? DG.Renderer.getBattleMarkerAtWorld(state.world, hoverWorldPos.x, hoverWorldPos.y) : null;
    if (bm) {
      var fallenBmHtml = (Array.isArray(bm.fallenHeroes) && bm.fallenHeroes.length)
        ? ('<div style="color:#f09090;font-size:11.5px;margin-top:2px;">Полеглі герої: ' +
            bm.fallenHeroes.map(function (h) {
              return DG.Utils.escapeHtml(h.name + (h.role ? ' (' + h.role + ')' : ''));
            }).join(', ') +
          '</div>')
        : '';
      var cmdBmHtml = bm.enemyCommander
        ? '<div style="font-size:11.5px;color:#d6cbb5;">Ворожий командир: <strong>' + DG.Utils.escapeHtml(bm.enemyCommander) + '</strong></div>'
        : '';
      tip.innerHTML = '<strong>' + (DG.UI && DG.UI.icon ? DG.UI.icon('combat', 'dg-sprite-sm') : '') + DG.Utils.escapeHtml(bm.title || 'Пам\'ятне місце битви') + '</strong>' +
        '<div style="color:#d4b572;">Рік ' + (bm.year || '?') + ' • ' + DG.Utils.escapeHtml(bm.victor || '') + ' • Загинуло: ' + (bm.casualties || 0) + '</div>' +
        cmdBmHtml +
        fallenBmHtml +
        '<div style="font-size:11px;color:#cfc4ae;margin-top:3px;">' + DG.Utils.escapeHtml(bm.summary || 'На цьому полі колись гриміла велика січа.') + '</div>';
      positionTooltip(tip, sx, sy);
      return;
    }

    var ts = state.world.tileSize;
    var tx = Math.floor(hoverWorldPos.x / ts);
    var ty = Math.floor(hoverWorldPos.y / ts);
    if (tx >= 0 && ty >= 0 && tx < state.world.width && ty < state.world.height) {
      var tid = DG.World.getTile(state.world, tx, ty);
      var tInfo = DG.Data.TERRAIN[tid];
      var domainHouse = DG.World.getHouseForTile(state, tx, ty);
      var domainKingdom = DG.World.getKingdomForTile(state, tx, ty);
      if (tInfo) {
        tip.innerHTML = '<strong>' + DG.Utils.escapeHtml(tInfo.name) + '</strong>' +
          '<div>' + (tInfo.passable ? 'Швидкість: ' + Math.round(tInfo.speedMult * 100) + '% • Їжа: ' + Math.round((tInfo.foodMult || 1) * 100) + '%' : 'Непрохідна місцевість') + '</div>' +
          (domainKingdom ? '<div style="color:#d4b572;">' + DG.Utils.escapeHtml(domainKingdom.name) + (domainHouse ? ' • Дім «' + DG.Utils.escapeHtml(domainHouse.name) + '»' : '') + '</div>' : '');
        positionTooltip(tip, sx, sy);
        return;
      }
    }

    tip.classList.add('hidden');
  }

  function bindEvents() {
    var canvas = document.getElementById('world-canvas');
    canvas.addEventListener('mousedown', handleCanvasMouseDown);
    canvas.addEventListener('touchstart', handleCanvasTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleCanvasTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleCanvasTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', function () {
      touchState.mode = null;
      touchState.moved = false;
    }, { passive: false });
    canvas.addEventListener('dblclick', function (e) {
      if (!state || state.pendingSuccession || state.pendingRoadEvent) return;
      var rect = canvas.getBoundingClientRect();
      var wp = DG.Renderer.screenToWorld(canvas, camera, e.clientX - rect.left, e.clientY - rect.top);
      var rp = DG.Renderer.getRoamingPartyAtWorld(state.world, wp.x, wp.y);
      if (rp) startPursuit(rp);
    });
    window.addEventListener('mousemove', handleCanvasMouseMove);
    window.addEventListener('mouseup', handleCanvasMouseUp);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('mouseleave', function () {
      var tip = document.getElementById('map-tooltip');
      if (tip) tip.classList.add('hidden');
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = canvas.getBoundingClientRect();
      var factor = e.deltaY < 0 ? 1.14 : 0.88;
      adjustZoom(factor, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;

      var combatModal = document.getElementById('combat-modal');
      if (combatModal && !combatModal.classList.contains('hidden')) {
        keysDown[e.code] = true;
        if (DG.UI && DG.UI.handleCombatKeydown && DG.UI.handleCombatKeydown(e)) {
          return;
        }
        return;
      }

      keysDown[e.code] = true;

      if (e.code === 'F1') {
        e.preventDefault();
        if (DG.UI && DG.UI.openHelpModal) DG.UI.openHelpModal(state);
        return;
      }

      if (e.code === 'Escape') {
        [
          'perk-confirm-modal', 'roster-modal', 'castle-modal', 'council-modal',
          'chronicle-modal', 'family-modal', 'event-modal', 'codex-modal',
          'save-manager-modal', 'settings-modal', 'help-modal', 'hall-of-fame-modal', 'onboarding-modal'
        ].forEach(function (mid) {
          var m = document.getElementById(mid);
          if (!m || m.classList.contains('hidden')) return;
          if (mid === 'chronicle-modal' && state && state.pendingSuccession) return;
          if (mid === 'event-modal' && state && (state.pendingEvent || state.pendingEncounter || state.pendingRoadEvent || state.pendingCrisisAlert)) return;
          DG.UI.closeModal(mid);
        });
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!hasOpenModal()) togglePause();
      } else if (e.code === 'Digit1' || e.code === 'Numpad1') {
        if (!hasOpenModal()) setSpeed(1);
      } else if (e.code === 'Digit2' || e.code === 'Numpad2') {
        if (!hasOpenModal()) setSpeed(2);
      } else if (e.code === 'Digit3' || e.code === 'Numpad3') {
        if (!hasOpenModal()) setSpeed(4);
      } else if (!hasOpenModal() && state) {
        if (e.code === 'KeyC') {
          var bCamp = document.getElementById('btn-toggle-camp');
          if (bCamp) bCamp.click();
        } else if (e.code === 'KeyP') {
          var bDisg = document.getElementById('btn-map-disguise');
          if (bDisg && !bDisg.classList.contains('hidden')) bDisg.click();
        } else if (e.code === 'KeyM') {
          var bMap = document.getElementById('btn-map-mode');
          if (bMap) bMap.click();
        } else if (e.code === 'KeyH') {
          centerOnParty(false);
        } else if (e.code === 'KeyR') {
          DG.UI.openRosterModal(state);
        } else if (e.code === 'KeyB') {
          DG.UI.openStrongholdModal(state);
        } else if (e.code === 'KeyV') {
          DG.UI.openCouncilModal(state);
        } else if (e.code === 'KeyT') {
          DG.UI.openFamilyModal(state);
        } else if (e.code === 'KeyL') {
          DG.UI.openChronicleModal(state);
        } else if (e.code === 'KeyK') {
          if (DG.UI && DG.UI.openCodexModal) DG.UI.openCodexModal(state);
        }
      } else if (e.code === 'KeyK') {
        var codexM = document.getElementById('codex-modal');
        if (codexM && !codexM.classList.contains('hidden')) {
          DG.UI.closeModal('codex-modal');
        }
      }
    });
    window.addEventListener('keyup', function (e) {
      keysDown[e.code] = false;
    });

    document.getElementById('btn-pause').addEventListener('click', togglePause);

    document.querySelectorAll('.speed-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSpeed(Number(btn.getAttribute('data-speed')) || 1);
      });
    });

    document.getElementById('btn-map-mode').addEventListener('click', function () {
      mapMode = mapMode === 'auto' ? 'political' : 'auto';
      updateMapModeHud();
    });

    document.getElementById('btn-center-party').addEventListener('click', function () {
      centerOnParty(false);
    });
    document.getElementById('btn-zoom-in').addEventListener('click', function () {
      adjustZoom(1.25);
    });
    document.getElementById('btn-zoom-out').addEventListener('click', function () {
      adjustZoom(0.78);
    });

    document.getElementById('active-contract-pill').addEventListener('click', function () {
      if (state && state.activeContract) {
        focusTile(state.activeContract.targetX, state.activeContract.targetY);
      }
    });

    document.getElementById('btn-open-nearby-castle').addEventListener('click', function () {
      if (!state) return;
      var nearbyCastle = DG.World.getCastleAtTile(state.world, state.party.tileX, state.party.tileY);
      if (nearbyCastle) {
        DG.UI.openCastleModal(state, nearbyCastle);
        return;
      }
      var nearbyPoi = DG.World.getPoiAtTile(state.world, state.party.tileX, state.party.tileY);
      if (nearbyPoi) {
        var isDangerNear = nearbyPoi.type === 'lair' || nearbyPoi.type === 'bandit_camp' || nearbyPoi.type === 'orc_camp' || nearbyPoi.type === 'graveyard' ||
          nearbyPoi.type === 'wolf_shrine' || nearbyPoi.type === 'crimson_crypt' || (nearbyPoi.type === 'black_mire' && state.originId !== 'witch') || (nearbyPoi.type === 'legendary_lair' && !nearbyPoi.defeated);
        if (isDangerNear) {
          if (nearbyPoi.type === 'legendary_lair') {
            launchCombat({
              isPoi: true,
              poiId: nearbyPoi.id,
              kind: 'legendary_lair',
              bossId: nearbyPoi.bossId,
              category: 'undead',
              hostile: true,
              title: nearbyPoi.name,
              name: nearbyPoi.name,
              tier: 3,
              rewardGold: 420,
              worldX: nearbyPoi.x,
              worldY: nearbyPoi.y,
              heraldryColor: '#b58a2c'
            });
            return;
          }
          var pCatNear = nearbyPoi.type === 'orc_camp' ? 'orc' : ((nearbyPoi.type === 'graveyard' || nearbyPoi.type === 'crimson_crypt' || nearbyPoi.type === 'black_mire') ? 'undead' : ((nearbyPoi.type === 'lair' || nearbyPoi.type === 'wolf_shrine') ? 'beast' : 'human'));
          var pColNear = nearbyPoi.type === 'orc_camp' ? '#3d7a36' : (nearbyPoi.type === 'crimson_crypt' ? '#8f1d2c' : (nearbyPoi.type === 'wolf_shrine' ? '#6b3e26' : (nearbyPoi.type === 'black_mire' ? '#2c6b53' : (nearbyPoi.type === 'graveyard' ? '#664599' : '#5c2020'))));
          DG.UI.openEncounterModal(state, {
            isPoi: true,
            poiId: nearbyPoi.id,
            kind: nearbyPoi.type,
            category: pCatNear,
            hostile: true,
            name: nearbyPoi.name,
            tier: nearbyPoi.tier || 1,
            houseId: nearbyPoi.houseId,
            heraldryColor: pColNear
          });
        } else {
          DG.UI.openPoiModal(state, nearbyPoi);
        }
      }
    });

    document.getElementById('btn-wait-month').addEventListener('click', function () { advanceMonthsAndCheck(1); });
    document.getElementById('btn-wait-halfyear').addEventListener('click', function () { advanceMonthsAndCheck(6); });

    document.getElementById('btn-roster').addEventListener('click', function () {
      if (state) DG.UI.openRosterModal(state);
    });
    var toggleSidebarBtn = document.getElementById('btn-toggle-sidebar');
    var wsEl = document.getElementById('workspace');
    var arrowEl = document.getElementById('sidebar-collapse-arrow');
    var applySidebarState = function (collapsed) {
      if (wsEl) wsEl.classList.toggle('sidebar-collapsed', collapsed);
      if (arrowEl) arrowEl.textContent = collapsed ? '▶' : '▼';
    };
    try {
      var savedCollapsed = localStorage.getItem('dg_sidebar_collapsed');
      if (savedCollapsed === '1' || (savedCollapsed !== '0' && typeof window !== 'undefined' && window.innerWidth <= 900)) {
        applySidebarState(true);
      }
    } catch (ignore) {}
    if (toggleSidebarBtn) {
      var doToggleSidebar = function () {
        var next = wsEl ? !wsEl.classList.contains('sidebar-collapsed') : false;
        applySidebarState(next);
        try { localStorage.setItem('dg_sidebar_collapsed', next ? '1' : '0'); } catch (ignore) {}
      };
      toggleSidebarBtn.addEventListener('click', doToggleSidebar);
      toggleSidebarBtn.addEventListener('keydown', function (e) {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); doToggleSidebar(); }
      });
    }

    var mapDisguiseBtn = document.getElementById('btn-map-disguise');
    if (mapDisguiseBtn) {
      mapDisguiseBtn.addEventListener('click', function () {
        if (!state || !DG.Roster || !DG.Roster.toggleCurseDisguise) return;
        DG.Roster.toggleCurseDisguise(state);
        DG.Storage.saveGame(state);
        DG.UI.flashSaved();
        DG.UI.renderAll(state);
      });
    }

    ['top-bar', 'map-status-bar', 'map-hud-top-right', 'ck3-right-rail', 'contract-tracker', 'event-log-drawer'].forEach(function (hid) {
      var hel = document.getElementById(hid);
      if (hel) {
        hel.addEventListener('mouseenter', function () {
          var tip = document.getElementById('map-tooltip');
          if (tip) tip.classList.add('hidden');
        });
      }
    });

    var campBtn = document.getElementById('btn-toggle-camp');
    if (campBtn) {
      campBtn.addEventListener('click', function () {
        if (!state || !DG.World.toggleCampMode) return;
        var res = DG.World.toggleCampMode(state);
        if (res && res.message) DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        DG.UI.renderAll(state);
      });
    }

    var wildHuntBtn = document.getElementById('btn-wild-hunt');
    if (wildHuntBtn) {
      wildHuntBtn.addEventListener('click', function () {
        if (!state || !DG.World.launchWildBeastHunt) return;
        var enc = DG.World.launchWildBeastHunt(state);
        if (enc) {
          DG.Utils.showToast('Зграя бере слід дикого звіра!');
          launchCombat(enc);
        }
      });
    }

    var witchBrewBtn = document.getElementById('btn-witch-brew');
    if (witchBrewBtn) {
      witchBrewBtn.addEventListener('click', function () {
        if (state && DG.UI && DG.UI.openStrongholdModal) {
          DG.UI.openStrongholdModal(state, 'base');
        }
      });
    }

    var awakenGroveBtn = document.getElementById('btn-awaken-grove');
    if (awakenGroveBtn) {
      awakenGroveBtn.addEventListener('click', function () {
        if (!state || !DG.Stronghold || !DG.Stronghold.awakenForestGrove) return;
        var res = DG.Stronghold.awakenForestGrove(state);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          DG.UI.flashSaved();
          DG.UI.renderAll(state);
        }
      });
    }

    var strongholdBtn = document.getElementById('btn-stronghold');
    if (strongholdBtn) {
      strongholdBtn.addEventListener('click', function () {
        if (state && DG.UI.openStrongholdModal) DG.UI.openStrongholdModal(state);
      });
    }
    var councilBtn = document.getElementById('btn-council');
    if (councilBtn) {
      councilBtn.addEventListener('click', function () {
        if (state && DG.UI.openCouncilModal) DG.UI.openCouncilModal(state);
      });
    }
    document.getElementById('btn-chronicle').addEventListener('click', function () {
      if (state) DG.UI.openChronicleModal(state);
    });
    document.getElementById('btn-family-tree').addEventListener('click', function () {
      if (state) DG.UI.openFamilyModal(state);
    });
    var codexBtn = document.getElementById('btn-codex');
    if (codexBtn) {
      codexBtn.addEventListener('click', function () {
        if (state && DG.UI && DG.UI.openCodexModal) DG.UI.openCodexModal(state);
      });
    }
    document.getElementById('btn-save-now').addEventListener('click', function () {
      if (state && DG.Storage.saveGame(state)) {
        DG.UI.flashSaved();
        DG.Utils.showToast('Прогрес збережено в localStorage.');
      }
    });
    document.getElementById('btn-new-game').addEventListener('click', function () {
      DG.UI.openNewGameModal(Boolean(state), function (cfg) {
        startNewDynasty(cfg);
      });
    });

    var gearBtn = document.getElementById('btn-settings-menu');
    var gearMenu = document.getElementById('settings-dropdown');
    if (gearBtn && gearMenu) {
      gearBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        gearMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', function (ev) {
        if (!gearMenu.classList.contains('hidden') && !gearMenu.contains(ev.target) && ev.target !== gearBtn) {
          gearMenu.classList.add('hidden');
        }
      });
    }

    var helpTopBtn = document.getElementById('btn-help');
    if (helpTopBtn) {
      helpTopBtn.addEventListener('click', function () {
        if (DG.UI && DG.UI.openHelpModal) DG.UI.openHelpModal(state);
      });
    }
    var closeGear = function () { if (gearMenu) gearMenu.classList.add('hidden'); };
    var openSaveMgrBtn = document.getElementById('btn-open-save-manager');
    if (openSaveMgrBtn) {
      openSaveMgrBtn.addEventListener('click', function () {
        closeGear();
        if (DG.UI && DG.UI.openSaveManagerModal) DG.UI.openSaveManagerModal(state, loadExternalState);
      });
    }
    var openSetModalBtn = document.getElementById('btn-open-settings-modal');
    if (openSetModalBtn) {
      openSetModalBtn.addEventListener('click', function () {
        closeGear();
        if (DG.UI && DG.UI.openSettingsModal) DG.UI.openSettingsModal(state);
      });
    }
    var openHofBtn = document.getElementById('btn-open-hall-of-fame');
    if (openHofBtn) {
      openHofBtn.addEventListener('click', function () {
        closeGear();
        if (DG.UI && DG.UI.openHallOfFameModal) DG.UI.openHallOfFameModal();
      });
    }
    var openHelpMenuBtn = document.getElementById('btn-open-help-menu');
    if (openHelpMenuBtn) {
      openHelpMenuBtn.addEventListener('click', function () {
        closeGear();
        if (DG.UI && DG.UI.openHelpModal) DG.UI.openHelpModal(state);
      });
    }

    var muteBtn = document.getElementById('btn-audio-mute');
    var volSlider = document.getElementById('audio-volume-slider');
    if (muteBtn && DG.Audio) {
      muteBtn.addEventListener('click', function () {
        var isMuted = DG.Audio.toggleMute();
        muteBtn.classList.toggle('is-muted', isMuted);
        if (state && DG.UI && DG.UI.renderTopBar) DG.UI.renderTopBar(state);
      });
    }
    if (volSlider && DG.Audio) {
      volSlider.addEventListener('input', function () {
        var v = Number(volSlider.value) / 100;
        DG.Audio.setVolume(v);
        if (muteBtn) muteBtn.classList.toggle('is-muted', Boolean(DG.Audio.isMuted() || v <= 0));
        if (state && DG.UI && DG.UI.renderTopBar) DG.UI.renderTopBar(state);
      });
    }

    var logDrawerEl = document.getElementById('event-log-drawer');
    var logToggleBtn = document.getElementById('btn-toggle-log');
    if (logDrawerEl && logToggleBtn && typeof window !== 'undefined' && window.innerWidth <= 900) {
      logDrawerEl.classList.add('collapsed');
      logToggleBtn.textContent = 'Розгорнути';
    }
    if (logToggleBtn) logToggleBtn.addEventListener('click', function () {
      var drawer = document.getElementById('event-log-drawer');
      var btn = document.getElementById('btn-toggle-log');
      drawer.classList.toggle('collapsed');
      btn.textContent = drawer.classList.contains('collapsed') ? 'Розгорнути' : 'Згорнути';
    });

    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        DG.UI.closeModal(btn.getAttribute('data-close-modal'));
      });
    });

    window.addEventListener('beforeunload', function () {
      if (state) DG.Storage.saveGame(state);
    });
  }

  function tick(nowMs) {
    if (!lastTimeMs) lastTimeMs = nowMs;
    var dt = Math.min(0.05, (nowMs - lastTimeMs) / 1000);
    lastTimeMs = nowMs;

    try {
      var battle = DG.Combat ? DG.Combat.getActiveBattle() : null;
      if (battle) {
        DG.Combat.tickVisuals(dt);
        var cCanvas = document.getElementById('combat-canvas');
        if (cCanvas && DG.Combat.panBattleCamera) {
          var cPan = 540 * dt;
          var cdx = (keysDown.ArrowLeft ? cPan : 0) - (keysDown.ArrowRight ? cPan : 0);
          var cdy = (keysDown.ArrowUp ? cPan : 0) - (keysDown.ArrowDown ? cPan : 0);
          if (cdx !== 0 || cdy !== 0) {
            DG.Combat.panBattleCamera(battle, cdx, cdy, cCanvas.width, cCanvas.height);
          }
        }
        if (cCanvas) DG.Combat.renderBattleCanvas(cCanvas, battle);
      }

      var panSpeed = 580 / camera.zoom;
      if (!hasOpenModal()) {
        if (keysDown.KeyW || keysDown.ArrowUp) { camera.y -= panSpeed * dt; cameraTarget = null; }
        if (keysDown.KeyS || keysDown.ArrowDown) { camera.y += panSpeed * dt; cameraTarget = null; }
        if (keysDown.KeyA || keysDown.ArrowLeft) { camera.x -= panSpeed * dt; cameraTarget = null; }
        if (keysDown.KeyD || keysDown.ArrowRight) { camera.x += panSpeed * dt; cameraTarget = null; }
      }

      if (cameraTarget && state) {
        var factor = 1 - Math.exp(-9 * dt);
        camera.x += (cameraTarget.x - camera.x) * factor;
        camera.y += (cameraTarget.y - camera.y) * factor;
        if (Math.hypot(cameraTarget.x - camera.x, cameraTarget.y - camera.y) < 1.5) {
          camera.x = cameraTarget.x;
          camera.y = cameraTarget.y;
          cameraTarget = null;
        }
      }

      if (state) DG.Renderer.centerOn(camera, camera.x, camera.y, state.world);

      if (state) {
        if (!hasOpenModal()) {
          DG.World.updateSimulation(state, dt, {
            onTimeChange: function () {
              DG.UI.renderAll(state);
            },
            onCastleArrive: function (castle) {
              if (DG.World.completeDeliverDispatch) {
                var dispRes = DG.World.completeDeliverDispatch(state, castle);
                if (dispRes && dispRes.completed) {
                  if (DG.Audio) DG.Audio.playSfx('coins');
                  DG.Utils.showToast(dispRes.message);
                }
              }
              DG.UI.flashSaved(DG.Storage.saveGame(state));
              DG.UI.renderAll(state);
              DG.UI.openCastleModal(state, castle);
            },
            onEscortAmbush: function (ambushEnc) {
              DG.Storage.saveGame(state);
              DG.UI.renderAll(state);
              DG.Utils.showToast(ambushEnc.ambushWarned ? 'Таємний Радник попередив про засідку на караван!' : 'На ваш караван напали розбійники!');
              launchCombat(ambushEnc);
            },
            onContractComplete: function (doneCtr) {
              DG.UI.flashSaved(DG.Storage.saveGame(state));
              DG.UI.renderAll(state);
              DG.Utils.showToast('Контракт виконано: +'+ (doneCtr ? doneCtr.rewardGold : 0) + ' золота!');
            },
            onPoiArrive: function (poi) {
              DG.UI.flashSaved(DG.Storage.saveGame(state));
              DG.UI.renderAll(state);
              var isDangerArr = poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' ||
                poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || (poi.type === 'black_mire' && state.originId !== 'witch') || (poi.type === 'legendary_lair' && !poi.defeated);
              if (isDangerArr) {
                if (poi.type === 'legendary_lair') {
                  launchCombat({
                    isPoi: true,
                    poiId: poi.id,
                    kind: 'legendary_lair',
                    bossId: poi.bossId,
                    category: 'undead',
                    hostile: true,
                    title: poi.name,
                    name: poi.name,
                    tier: 3,
                    rewardGold: 420,
                    worldX: poi.x,
                    worldY: poi.y,
                    heraldryColor: '#b58a2c'
                  });
                  return;
                }
                var pCatArr = poi.type === 'orc_camp' ? 'orc' : ((poi.type === 'graveyard' || poi.type === 'crimson_crypt' || poi.type === 'black_mire') ? 'undead' : ((poi.type === 'lair' || poi.type === 'wolf_shrine') ? 'beast' : 'human'));
                var pColArr = poi.type === 'orc_camp' ? '#3d7a36' : (poi.type === 'crimson_crypt' ? '#8f1d2c' : (poi.type === 'wolf_shrine' ? '#6b3e26' : (poi.type === 'black_mire' ? '#2c6b53' : (poi.type === 'graveyard' ? '#664599' : '#5c2020'))));
                DG.UI.openEncounterModal(state, {
                  isPoi: true,
                  poiId: poi.id,
                  kind: poi.type,
                  category: pCatArr,
                  hostile: true,
                  name: poi.name,
                  tier: poi.tier || 1,
                  houseId: poi.houseId,
                  heraldryColor: pColArr
                });
              } else {
                DG.UI.openPoiModal(state, poi);
              }
            },
            onRoamingIntercept: function (rp) {
              DG.Storage.saveGame(state);
              DG.UI.renderAll(state);
              engageRoamingParty(rp);
            },
            onPathComplete: function () {
              DG.UI.flashSaved(DG.Storage.saveGame(state));
              DG.UI.renderAll(state);
            },
            onRoadEvent: function (eventId) {
              DG.UI.renderAll(state);
              DG.UI.openRoadEventModal(state, eventId);
            },
            onSuccession: function () {
              DG.Storage.saveGame(state);
              DG.UI.renderAll(state);
              DG.UI.openChronicleModal(state);
            }
          });
        }

        if (state.pendingCampAmbush && !hasOpenModal() && DG.UI && DG.UI.openCombatModal) {
          var campAmb = state.pendingCampAmbush;
          state.pendingCampAmbush = null;
          state.paused = true;
          DG.Utils.showToast('Нічний напад на табір!');
          DG.UI.openCombatModal(state, campAmb);
        }
        if (state.pendingCrisisAlert && !hasOpenModal() && DG.UI && DG.UI.openCrisisAlertModal) {
          DG.UI.openCrisisAlertModal(state, state.pendingCrisisAlert);
        }
        if (state.pendingCampConflict && !hasOpenModal() && DG.UI && DG.UI.openCampConflictModal) {
          DG.UI.openCampConflictModal(state, state.pendingCampConflict);
        }
        if (state.pendingChildEvent && !hasOpenModal() && DG.UI && DG.UI.openChildLifecycleModal) {
          DG.UI.openChildLifecycleModal(state, state.pendingChildEvent);
        }
        if (state.pendingNewsBanner && DG.UI && DG.UI.showWorldNewsBanner) {
          var bn = state.pendingNewsBanner;
          state.pendingNewsBanner = null;
          DG.UI.showWorldNewsBanner(bn);
        }
        if (state.pendingCaravanAlert) {
          var cAlert = state.pendingCaravanAlert;
          state.pendingCaravanAlert = null;
          DG.Utils.showToast(typeof cAlert === 'string' ? cAlert : (cAlert.message || 'Караван прибув!'));
        }

        autosaveAccumulator += dt;
        if (autosaveAccumulator >= 12) {
          autosaveAccumulator = 0;
          DG.Storage.saveGame(state);
        }

        var canvas = document.getElementById('world-canvas');
        DG.Renderer.renderWorld(canvas, state, camera, hoverWorldPos, nowMs / 1000, mapMode);
        if (DG.UI && DG.UI.updateHistoricalClock) {
          DG.UI.updateHistoricalClock(state);
        }
      }
    } catch (err) {
      if (typeof console !== 'undefined' && console.error) console.error('[DG tick error]', err);
    }

    requestAnimationFrame(tick);
  }

  function init() {
    if (DG.Storage && typeof DG.Storage.applyVisualSettings === 'function') {
      DG.Storage.applyVisualSettings();
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }
    bindEvents();
    var assetRefreshTimer = null;
    if (DG.Assets && typeof DG.Assets.onLoad === 'function') {
      DG.Assets.onLoad(function (assetKey) {
        if (!assetKey || (assetKey.indexOf('portrait_') !== 0 && assetKey.indexOf('herald_') !== 0 && assetKey.indexOf('ui_') !== 0)) return;
        if (assetRefreshTimer) clearTimeout(assetRefreshTimer);
        assetRefreshTimer = setTimeout(function () {
          assetRefreshTimer = null;
          if (state && DG.UI && DG.UI.renderAll) DG.UI.renderAll(state);
        }, 140);
      });
    }
    if (DG.Audio) {
      DG.Audio.init();
      DG.Audio.setMusicMode('map');
      var mBtn = document.getElementById('btn-audio-mute');
      var vSlider = document.getElementById('audio-volume-slider');
      if (mBtn) mBtn.classList.toggle('is-muted', Boolean(DG.Audio.isMuted() || DG.Audio.getVolume() <= 0));
      if (vSlider) vSlider.value = String(Math.round(DG.Audio.getVolume() * 100));
    }
    var saved = DG.Storage.loadGame();
    if (saved) {
      state = saved;
      DG.Roster.ensureWarbandSchema(state);
      DG.World.ensureLivingWorldSchema(state);
      if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
      if (DG.Council && DG.Council.ensureCouncilSchema) DG.Council.ensureCouncilSchema(state);
      if (DG.WorldSim && DG.WorldSim.ensureSimSchema) DG.WorldSim.ensureSimSchema(state);
      centerOnParty(true);
      updateMapModeHud();
      DG.UI.renderAll(state);
      if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state, 'map');
      if (state.pendingSuccession) {
        DG.UI.openChronicleModal(state);
      } else if (state.pendingRoadEvent) {
        DG.UI.openRoadEventModal(state, state.pendingRoadEvent);
      }
      DG.Utils.showToast('Завантажено династію «' + state.dynasty.houseName + '».');
    } else {
      state = DG.World.createNewGameState();
      DG.Storage.saveGame(state);
      centerOnParty(true);
      updateMapModeHud();
      DG.UI.renderAll(state);
      if (DG.Audio && DG.Audio.sync) DG.Audio.sync(state, 'map');
      DG.UI.openNewGameModal(true, function (cfg) {
        startNewDynasty(cfg);
      });
    }

    requestAnimationFrame(tick);
  }

  DG.Main = {
    init: init,
    centerOnParty: centerOnParty,
    focusCastle: focusCastle,
    focusTile: focusTile,
    marchToTile: marchToTile,
    launchCombat: launchCombat,
    loadExternalState: loadExternalState,
    adjustZoom: adjustZoom,
    advanceMonthsAndCheck: advanceMonthsAndCheck,
    getState: function () { return state; }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', init);
  }
})(window.DG = window.DG || {});
