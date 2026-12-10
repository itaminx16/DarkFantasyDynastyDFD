(function (DG) {
  'use strict';

  var activeCastleTab = 'court';
  var selectedMarriageTargetId = null;

  function byId(id) {
    return document.getElementById(id);
  }

  var UI_SPRITE_ICONS = {
    // sheet_trade.png (3x3)
    furs: { sheet: 'assets/ui/sheet_trade.png', col: 0, row: 0 },
    iron: { sheet: 'assets/ui/sheet_trade.png', col: 1, row: 0 },
    iron_ore: { sheet: 'assets/ui/sheet_trade.png', col: 1, row: 0 },
    timber: { sheet: 'assets/ui/sheet_trade.png', col: 2, row: 0 },
    amber: { sheet: 'assets/ui/sheet_trade.png', col: 0, row: 1 },
    grain: { sheet: 'assets/ui/sheet_trade.png', col: 1, row: 1 },
    ale: { sheet: 'assets/ui/sheet_trade.png', col: 2, row: 1 },
    wool: { sheet: 'assets/ui/sheet_trade.png', col: 0, row: 2 },
    silk: { sheet: 'assets/ui/sheet_trade.png', col: 0, row: 2 },
    wine: { sheet: 'assets/ui/sheet_trade.png', col: 1, row: 2 },
    spices: { sheet: 'assets/ui/sheet_trade.png', col: 2, row: 2 },
    salt: { sheet: 'assets/ui/sheet_trade.png', col: 2, row: 2 },
    // sheet_council.png (3x3)
    chancellor: { sheet: 'assets/ui/sheet_council.png', col: 0, row: 0 },
    marshal: { sheet: 'assets/ui/sheet_council.png', col: 1, row: 0 },
    treasurer: { sheet: 'assets/ui/sheet_council.png', col: 2, row: 0 },
    spymaster: { sheet: 'assets/ui/sheet_council.png', col: 0, row: 1 },
    maester: { sheet: 'assets/ui/sheet_council.png', col: 1, row: 1 },
    talent_search: { sheet: 'assets/ui/sheet_council.png', col: 2, row: 1 },
    diplomacy: { sheet: 'assets/ui/sheet_council.png', col: 0, row: 2 },
    scouting: { sheet: 'assets/ui/sheet_council.png', col: 1, row: 2 },
    taxes: { sheet: 'assets/ui/sheet_council.png', col: 2, row: 2 },
    // sheet_ui.png (3x3)
    outpost: { sheet: 'assets/ui/sheet_ui.png', col: 0, row: 0 },
    castle: { sheet: 'assets/ui/sheet_ui.png', col: 1, row: 0 },
    codex: { sheet: 'assets/ui/sheet_ui.png', col: 2, row: 0 },
    bestiary: { sheet: 'assets/ui/sheet_ui.png', col: 0, row: 1 },
    lore: { sheet: 'assets/ui/sheet_ui.png', col: 1, row: 1 },
    help: { sheet: 'assets/ui/sheet_ui.png', col: 2, row: 1 },
    combat: { sheet: 'assets/ui/sheet_ui.png', col: 0, row: 2 },
    forged_arms: { sheet: 'assets/ui/sheet_ui.png', col: 0, row: 2 },
    caravan: { sheet: 'assets/ui/sheet_ui.png', col: 1, row: 2 },
    camp: { sheet: 'assets/ui/sheet_ui.png', col: 2, row: 2 }
  };

  var UI_SPRITE_FALLBACKS = {
    furs: '♞', iron: '◈', iron_ore: '◈', timber: '◈', amber: '◆', grain: '❧',
    ale: '❖', wool: '◈', silk: '◈', wine: '❖', spices: '◈', salt: '◈',
    chancellor: '§', marshal: '‡', treasurer: '◈', spymaster: '◆', maester: '§',
    talent_search: '◎', diplomacy: '✦', scouting: '◎', taxes: '§',
    outpost: '▲', castle: '♜', codex: '§', bestiary: '♛', lore: '§',
    help: '?', combat: '‡', forged_arms: '◈', caravan: '♞', camp: '⚑'
  };

  function icon(key, sizeClass) {
    var def = UI_SPRITE_ICONS[key];
    if (!def) return '';
    var resolved = (DG.Assets && typeof DG.Assets.resolveAssetSrc === 'function')
      ? DG.Assets.resolveAssetSrc(def.sheet)
      : def.sheet;
    var hasLocalSheet = resolved && resolved !== def.sheet;
    if (!hasLocalSheet) {
      var glyph = UI_SPRITE_FALLBACKS[key];
      return glyph ? '<span class="dg-glyph-icon" style="margin-right:4px;display:inline-block;">' + glyph + '</span>' : '';
    }
    var cls = 'dg-sprite-icon' + (sizeClass ? (' ' + sizeClass) : '');
    return '<span class="' + cls + '" style="background-image:url(\'' + resolved + '\');background-position:' + (def.col * 50) + '% ' + (def.row * 50) + '%"></span>';
  }

  function uiIconHtml(assetPath, glyph, cls) {
    var resolved = (assetPath && DG.Assets && typeof DG.Assets.resolveAssetSrc === 'function')
      ? DG.Assets.resolveAssetSrc(assetPath)
      : assetPath;
    if (resolved && DG.Assets && typeof DG.Assets.isShippedOrMountedImg === 'function' && DG.Assets.isShippedOrMountedImg(resolved)) {
      return '<img class="' + (cls || 'ui-inline-icon') + '" src="' + resolved + '" alt="" />';
    }
    var gCls = cls === 'ui-btn-icon' ? 'ui-btn-glyph' : 'ui-inline-glyph';
    return glyph ? '<span class="' + gCls + '" aria-hidden="true">' + glyph + '</span>' : '';
  }

  function renderEventBannerHtml(kind, seed) {
    if (!DG.Assets || typeof DG.Assets.getEventBannerSrc !== 'function') return '';
    var src = DG.Assets.getEventBannerSrc(kind, seed);
    if (!src) return '';
    return '<img class="event-art-banner" src="' + src + '" alt="" />';
  }

  function renderBuildingIconHtml(bKey, fallbackGlyph) {
    var uiKey = 'bld_' + bKey;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="stronghold-bld-icon" src="' + src + '" alt="" />';
    }
    return fallbackGlyph ? (fallbackGlyph + ' ') : '';
  }

  function renderInjuryIconHtml(injId) {
    var mappedId = injId === 'lame' ? 'crushed_knee' : injId;
    var uiKey = 'inj_' + mappedId;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="injury-mini-icon" src="' + src + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'inline\';" /><span class="bb-status-fallback" style="display:none;">✚</span>';
    }
    return '<span class="bb-status-fallback">✚</span>';
  }

  function renderTraitIconHtml(traitId) {
    var uiKey = 'trait_' + traitId;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="trait-mini-icon" src="' + src + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'inline\';" /><span class="bb-status-fallback" style="display:none;">✦</span>';
    }
    return '<span class="bb-status-fallback">✦</span>';
  }

  function openModal(id) {
    var el = byId(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    if (id === 'settings-modal' && DG.Audio && DG.Audio.stopPreview) {
      DG.Audio.stopPreview();
    }
    var el = byId(id);
    if (el) el.classList.add('hidden');
  }

  function closeAllModals() {
    [
      'castle-modal', 'council-modal', 'chronicle-modal', 'story-modal', 'family-modal',
      'event-modal', 'new-game-modal', 'roster-modal', 'perk-confirm-modal',
      'combat-modal', 'codex-modal', 'save-manager-modal', 'settings-modal',
      'help-modal', 'hall-of-fame-modal', 'onboarding-modal', 'pwa-ios-modal'
    ].forEach(closeModal);
  }

  function flashSaved(savedOk) {
    var el = byId('save-indicator');
    if (!el) return;
    el.textContent = savedOk === false ? 'Помилка збереження' : 'Збережено';
    el.classList.add('flash');
    setTimeout(function () {
      el.classList.remove('flash');
    }, 900);
  }

  function renderRegionalTradeCard(state, locId, locX, locY, isPartyHere, isBlocked) {
    if (!DG.WorldSim || !DG.WorldSim.getGoodPrice || !DG.Data || !DG.Data.TRADE_GOODS || isBlocked) return '';
    DG.WorldSim.ensureEconomySchema(state);
    var loc = (state.world.castles || []).find(function (c) { return c.id === locId; })
      || (state.world.pois || []).find(function (p) { return p.id === locId; });
    if (!loc) return '';
    var regionId = DG.WorldSim.getLocationRegion(state.world, loc.x, loc.y);
    var regionLbl = DG.WorldSim.getRegionLabel(regionId);
    var cargoUsed = DG.WorldSim.getCargoUsed(state);
    var cargoMax = DG.WorldSim.getCargoCapacity(state);
    var cargoMap = state.cargo || {};

    var rows = Object.keys(DG.Data.TRADE_GOODS).map(function (gid) {
      var gDef = DG.Data.TRADE_GOODS[gid];
      var buyPrice = DG.WorldSim.getGoodPrice(state, loc, gid, false);
      var sellPrice = DG.WorldSim.getGoodPrice(state, loc, gid, true);
      var stock = (loc.marketStock && typeof loc.marketStock[gid] === 'number') ? loc.marketStock[gid] : 0;
      var ownedQty = cargoMap[gid] || 0;
      var scarcity = (DG.WorldSim.getScarcityMultiplier) ? DG.WorldSim.getScarcityMultiplier(state, loc, gid) : 1.0;
      var shock = (DG.WorldSim.getActiveEconomyShock) ? DG.WorldSim.getActiveEconomyShock(state, loc, gid) : null;
      var tagHtml = '';
      if (scarcity > 1) {
        tagHtml = '<span class="trade-bargain-sell" style="background:#8a1c1c;color:#fff;padding:1px 5px;border-radius:4px;">⚑ Дефіцит ×' + scarcity.toFixed(1) + '!</span>';
      } else if (shock && shock.mode === 'deficit') {
        tagHtml = '<span class="trade-bargain-sell" style="background:#9a3b18;color:#fff;padding:1px 5px;border-radius:4px;">' + (shock.icon || '⚑') + ' Попит ×' + (shock.priceMult || 1.7).toFixed(1) + '!</span>';
      } else if (shock && shock.mode === 'surplus') {
        tagHtml = '<span class="trade-bargain-buy" style="background:#2d6a44;color:#fff;padding:1px 5px;border-radius:4px;">◈ Надлишок -35%!</span>';
      } else if (gDef.region === regionId) {
        tagHtml = '<span class="trade-bargain-buy">▼ Дешево (' + DG.Utils.escapeHtml(regionLbl) + ')</span>';
      } else if (buyPrice >= Math.round(gDef.basePrice * 1.35)) {
        tagHtml = '<span class="trade-bargain-sell">▲ Попит!</span>';
      }
      var canBuy = isPartyHere && stock > 0 && state.resources.gold >= buyPrice && cargoUsed < cargoMax;
      var canSell = isPartyHere && ownedQty > 0;
      return '<div class="smithy-recipe-row">' +
        '<span>' + (icon(gid) || gDef.icon) + '<strong>' + DG.Utils.escapeHtml(gDef.name) + '</strong> <small>(Запас: ' + stock + ', у возі: ' + ownedQty + ')</small> ' + tagHtml + '</span>' +
        '<span style="display:flex;gap:4px;">' +
          '<button class="btn-tiny btn-trade-buy" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-gid="' + gid + '" ' + (canBuy ? '' : 'disabled') + '>Куп. ' + buyPrice + '</button>' +
          '<button class="btn-tiny btn-trade-sell" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-gid="' + gid + '" ' + (canSell ? '' : 'disabled') + '>Прод. ' + sellPrice + '</button>' +
        '</span>' +
      '</div>';
    }).join('');

    var locShock = (DG.WorldSim.getActiveEconomyShock) ? DG.WorldSim.getActiveEconomyShock(state, loc, null) : null;
    var locShockBanner = locShock
      ? '<div class="world-event-banner" style="margin:0 0 8px;">' + (locShock.icon || '❖') + ' <strong>' + DG.Utils.escapeHtml(locShock.title) + ':</strong> ' + DG.Utils.escapeHtml(locShock.rumor) + '</div>'
      : '';

    return '<div class="parchment-card" style="margin-top:10px;">' +
      '<h3>' + icon('caravan', 'dg-sprite-lg') + 'Регіональний Ринок (' + DG.Utils.escapeHtml(regionLbl) + ') • Обоз: ' + cargoUsed + '/' + cargoMax + '</h3>' +
      locShockBanner +
      '<p style="font-size:11.5px;margin-bottom:6px;">Купуйте місцеві товари дешевше в регіоні походження та везіть на продаж у віддалені землі або замки з дефіцитом.</p>' +
      '<div class="smithy-recipes-grid">' + rows + '</div>' +
    '</div>';
  }

  function renderPlayerCaravanGuildBlock(state) {
    if (!DG.WorldSim || !DG.WorldSim.canDispatchPlayerCaravan || !DG.WorldSim.createPlayerCaravan) return '';
    var cChk = DG.WorldSim.canDispatchPlayerCaravan(state);
    var allCastles = (state.world && state.world.castles) || [];
    if (allCastles.length < 2) return '';
    var activeCaravans = (state.world && state.world.roamingParties || []).filter(function (rp) { return rp.kind === 'player_caravan'; });
    var cSelectOpts = allCastles.map(function (c) {
      return '<option value="' + DG.Utils.escapeHtml(c.id) + '">' + DG.Utils.escapeHtml(c.name) + '</option>';
    }).join('');
    var cSelectOptsRev = allCastles.slice().reverse().map(function (c) {
      return '<option value="' + DG.Utils.escapeHtml(c.id) + '">' + DG.Utils.escapeHtml(c.name) + '</option>';
    }).join('');
    var availRes = (state.reserve || []).filter(function (rf) { return rf && !rf.caravanEscortId && (rf.hp == null || rf.hp > 0); });
    var escBox = availRes.length
      ? '<div style="margin:6px 0;font-size:11px;"><strong>◈ Охорона з резерву (до 3):</strong> ' +
          availRes.map(function (rf) {
            return '<label style="margin-right:8px;cursor:pointer;"><input type="checkbox" class="chk-caravan-escort" value="' + DG.Utils.escapeHtml(rf.id) + '" /> ' + DG.Utils.escapeHtml(rf.name) + ' (' + (rf.level || 1) + 'р.)</label>';
          }).join('') +
        '</div>'
      : '<div style="margin:4px 0;font-size:11px;color:#5c462e;">У резерві немає вільних бійців для супроводу (за наймом — у гвардію).</div>';
    return '<div style="margin-top:10px;padding-top:8px;border-top:1px dashed #8a7352;">' +
      '<strong>' + icon('caravan') + 'Гільдія Купців Дому (Каравани: ' + cChk.activeCount + '/' + (cChk.maxCount || 1) + ')</strong>' +
      '<div style="font-size:11.5px;color:#4f3c28;margin:3px 0 6px;">Потрібно: власна майстерня + Скарбник ≥ 10 (зараз ' + cChk.treasurerSkill + ') + 350 зол. • +45–80 зол./10 дн.</div>' +
      (activeCaravans.length
        ? '<div style="font-size:11.5px;margin-bottom:6px;">' + activeCaravans.map(function (pc) {
            var escC = (pc.escortIds && pc.escortIds.length) ? (' • <span style="color:#2b6e3f;">◈ Охорона: ' + pc.escortIds.length + '</span>') : '';
            return '<div>• <strong>' + DG.Utils.escapeHtml(pc.name) + '</strong>' + escC + ' — ' + (pc.underAttack ? '<span style="color:#b52b2b;font-weight:700;">⚑ ПІД НАПАДОМ (' + (pc.rescueDaysLeft || 0) + ' дн.)!</span>' : ('прибуток через ' + (pc.daysUntilPayout || 10) + ' дн.')) + '</div>';
          }).join('') + '</div>'
        : '') +
      escBox +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
        '<select id="caravan-src-sel" style="padding:4px 6px;">' + cSelectOpts + '</select>' +
        '<span>→</span>' +
        '<select id="caravan-dest-sel" style="padding:4px 6px;">' + cSelectOptsRev + '</select>' +
        '<button id="btn-dispatch-caravan" class="btn-parchment" ' + (cChk.ok ? '' : 'disabled') + '>Спорядити караван (350 зол.)</button>' +
      '</div>' +
      (!cChk.ok && cChk.reason ? '<div style="font-size:11px;color:#7a2e2e;margin-top:4px;">' + DG.Utils.escapeHtml(cChk.reason) + '</div>' : '') +
    '</div>';
  }

  function renderWorkshopsCard(state, locId, locName, isPlayerOwned) {
    if (!isPlayerOwned || !DG.WorldSim || !DG.WorldSim.buildWorkshop || !DG.Data || !DG.Data.WORKSHOP_TYPES) return '';
    if (state && state.originId === 'leshy') {
      return '<div class="parchment-card" style="margin-top:10px;">' +
        '<h3>❧ Священні Гаї Древньої Пущі</h3>' +
        '<p class="muted-note">Лісовик не зводить людських майстерень у містах — станьте на лісовому тайлі та натисніть «❧ Пробудити гай» (+28 зол. і +12 їжі/тиж.).</p>' +
      '</div>';
    }
    DG.WorldSim.ensureEconomySchema(state);
    var built = (state.workshops || []).find(function (w) { return w.locId === locId; });
    if (built) {
      var wDefB = DG.Data.WORKSHOP_TYPES[built.typeId];
      return '<div class="parchment-card" style="margin-top:10px;">' +
        '<h3>◈ Власна майстерня у «' + DG.Utils.escapeHtml(locName) + '»</h3>' +
        '<p>' + (wDefB ? wDefB.icon + ' <strong>' + DG.Utils.escapeHtml(wDefB.name) + '</strong>' : 'Майстерня') + ' працює та приносить <strong>~+' + (wDefB ? wDefB.weeklyBaseGold : 32) + ' зол./тиждень</strong>.</p>' +
        renderPlayerCaravanGuildBlock(state) +
      '</div>';
    }
    var btns = Object.keys(DG.Data.WORKSHOP_TYPES).map(function (wtId) {
      var wDef = DG.Data.WORKSHOP_TYPES[wtId];
      var canBuild = state.resources.gold >= wDef.cost;
      return '<div class="smithy-recipe-row">' +
        '<span>' + wDef.icon + ' <strong>' + DG.Utils.escapeHtml(wDef.name) + '</strong> <small>(~+' + wDef.weeklyBaseGold + ' зол./тиж.)</small></span>' +
        '<button class="btn-tiny btn-build-workshop" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-wtype="' + wtId + '" ' + (canBuild ? '' : 'disabled') + '>Збудувати (' + wDef.cost + ' зол.)</button>' +
      '</div>';
    }).join('');
    return '<div class="parchment-card" style="margin-top:10px;">' +
      '<h3>◈ Заснувати власну майстерню</h3>' +
      '<p style="font-size:11.5px;margin-bottom:6px;">Приватне підприємство у вашому володінні даватиме стабільний щотижневий прибуток.</p>' +
      '<div class="smithy-recipes-grid">' + btns + '</div>' +
      renderPlayerCaravanGuildBlock(state) +
    '</div>';
  }

  function bindEconomyHandlers(container, state, renderCb) {
    function findEcoLoc(locId) {
      return (state.world.castles || []).find(function (c) { return c.id === locId; })
        || (state.world.pois || []).find(function (p) { return p.id === locId; })
        || null;
    }
    container.querySelectorAll('.btn-trade-buy').forEach(function (btn) {
      btn.onclick = function () {
        var loc = findEcoLoc(btn.getAttribute('data-loc-id'));
        var res = DG.WorldSim.buyTradeGood(state, loc, btn.getAttribute('data-gid'), 1);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCb();
        }
      };
    });
    container.querySelectorAll('.btn-trade-sell').forEach(function (btn) {
      btn.onclick = function () {
        var loc = findEcoLoc(btn.getAttribute('data-loc-id'));
        var res = DG.WorldSim.sellTradeGood(state, loc, btn.getAttribute('data-gid'), 1);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCb();
        }
      };
    });
    container.querySelectorAll('.btn-build-workshop').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.WorldSim.buildWorkshop(state, btn.getAttribute('data-loc-id'), btn.getAttribute('data-wtype'));
        DG.Utils.showToast(res.message);
        if (res.ok) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCb();
        }
      };
    });
    var bCaravan = byId('btn-dispatch-caravan');
    if (bCaravan && DG.WorldSim && DG.WorldSim.createPlayerCaravan) {
      bCaravan.onclick = function () {
        var sSel = byId('caravan-src-sel');
        var dSel = byId('caravan-dest-sel');
        var escIds = [];
        container.querySelectorAll('.chk-caravan-escort:checked').forEach(function (cb) {
          if (escIds.length < 3) escIds.push(cb.value);
        });
        var res = DG.WorldSim.createPlayerCaravan(state, sSel ? sSel.value : null, dSel ? dSel.value : null, escIds);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCb();
        }
      };
    }
  }

  function renderAll(state) {
    if (!state) return;
    renderTopBar(state);
    renderLeftPanel(state);
    renderEventLog(state);
    renderNearbyHud(state);
  }

  function renderTopBar(state) {
    var crestCanvas = byId('top-crest-canvas');
    if (crestCanvas && state.dynasty.heraldry) {
      var ctx = crestCanvas.getContext('2d');
      ctx.clearRect(0, 0, crestCanvas.width, crestCanvas.height);
      DG.Heraldry.drawShield(ctx, 18, 2, 30, state.dynasty.heraldry);
    }

    byId('top-house-name').textContent = 'Дім «' + state.dynasty.houseName + '»';
    byId('top-house-motto').textContent = state.dynasty.motto;
    var imBadge = byId('ironman-top-badge');
    if (imBadge) imBadge.classList.toggle('hidden', !state.ironman);

    var income = DG.Dynasty.getPlayerMonthlyIncome(state);
    var wages = DG.Roster ? DG.Roster.getDailyWages(state) : 0;
    var passiveDaily = 0;
    if (Array.isArray(state.workshops) && DG.Data && DG.Data.WORKSHOP_TYPES) {
      state.workshops.forEach(function (w) {
        var wt = DG.Data.WORKSHOP_TYPES[w.typeId];
        if (wt && wt.weeklyBaseGold) passiveDaily += wt.weeklyBaseGold / 7;
      });
    }
    if (state.originId === 'leshy' && Array.isArray(state.awakenedGroves)) {
      passiveDaily += (state.awakenedGroves.length * 28) / 7;
    }
    if (DG.Stronghold && DG.Stronghold.getCampTavernWeeklyGold) {
      passiveDaily += DG.Stronghold.getCampTavernWeeklyGold(state) / 7;
    }
    var caravanSum = (DG.WorldSim && DG.WorldSim.getPlayerCaravanSummary)
      ? DG.WorldSim.getPlayerCaravanSummary(state)
      : { count: 0, maxCount: 1, underAttackCount: 0, totalExpectedDailyGold: 0, goldenAgeMult: 1 };
    passiveDaily += caravanSum.totalExpectedDailyGold || 0;
    var dailyNet = (income.netGold / 30) + passiveDaily - wages;
    var goldEl = byId('res-gold');
    var goldPill = byId('pill-gold');
    var goldVal = Math.floor(state.resources.gold);
    var goldMetaStr = '';
    var goldDanger = false;

    if (dailyNet < -0.05) {
      var burnDays = Math.max(0, Math.floor(goldVal / Math.abs(dailyNet)));
      goldDanger = burnDays < 3;
      goldMetaStr = ' <small>(' + Math.round(dailyNet) + '/д, на ' + burnDays + ' дн.)</small>';
    } else {
      goldMetaStr = ' <small style="color:#8fd19a;">(+' + Math.max(0, Math.round(dailyNet)) + '/д)</small>';
    }
    if (goldEl) {
      goldEl.innerHTML = goldVal + goldMetaStr;
      if (goldEl.parentElement && goldEl.parentElement.parentElement) {
        goldEl.parentElement.parentElement.title =
          'Скарбниця • Спад. дохід: +' + income.netGold + '/міс., Пасив: +' + passiveDaily.toFixed(1) + '/д, Платня: -' + wages + '/д (Разом: ' + (dailyNet >= 0 ? '+' : '') + dailyNet.toFixed(1) + '/д)';
      }
    }
    if (goldPill) goldPill.classList.toggle('res-danger', goldDanger);

    var food = Math.floor(state.resources.food);
    var maxFood = state.resources.maxFood || DG.World.DEFAULT_MAX_FOOD;
    var sModsTop = (DG.World && DG.World.getSeasonModifiers) ? DG.World.getSeasonModifiers(state) : { foodMult: 1, id: 'spring', name: 'Весна', icon: '❧', desc: '' };
    var foodPill = byId('pill-food');
    var foodLabelEl = foodPill ? foodPill.querySelector('.res-label') : null;
    var foodIconEl = foodPill ? foodPill.querySelector('.res-icon') : null;
    if (state.originId === 'vampire') {
      var bloodVal = Math.floor(state.resources.blood || 0);
      var maxBloodVal = state.resources.maxBlood || 200;
      var vampCountTop = (state.roster || []).filter(function (f) { return f && (f.isVampire || f.curse === 'vampire'); }).length;
      var livingCountTop = (state.roster || []).filter(function (f) { return f && !f.isVampire && f.curse !== 'vampire' && !f.isUndead; }).length;
      var bloodDailyRate = Math.max(1, vampCountTop * 2 + livingCountTop * 0.5);
      var bloodDays = Math.floor(bloodVal / bloodDailyRate);
      var dayPhaseTop = (DG.World && DG.World.getDayPhaseInfo) ? DG.World.getDayPhaseInfo(state) : null;
      var sunTag = (dayPhaseTop && !dayPhaseTop.isNight) ? ' ☼' : '';
      if (foodLabelEl) foodLabelEl.textContent = 'Кров';
      if (foodIconEl) foodIconEl.textContent = '◆';
      byId('res-food').innerHTML = bloodVal + '/' + maxBloodVal + ' <small>(~' + bloodDays + ' дн.' + sunTag + ')</small>';
      if (foodPill) {
        foodPill.classList.add('pill-blood');
        foodPill.classList.toggle('res-danger', bloodVal < 20 || bloodDays < 3);
        foodPill.title = 'Запас Крові зграї вампірів (~' + bloodDailyRate.toFixed(1) + '/день • вистачить на ~' + bloodDays + ' дн.; вдень сонце послаблює вампірів, добувайте кров укусами або в Темниці)';
      }
    } else {
      if (foodLabelEl) foodLabelEl.textContent = 'Їжа';
      if (foodIconEl) foodIconEl.textContent = '❧';
      var baseUpkeep = DG.Roster ? DG.Roster.getDailyFoodUpkeep(state) : DG.World.FOOD_PER_TRAVEL_DAY;
      var upkeep = baseUpkeep * (sModsTop.foodMult || 1);
      var foodDays = Math.floor(food / Math.max(0.15, upkeep));
      var ckHungerWarn = (state.originId === 'cursed_knight' && (state.daysSinceBattle || 0) >= 5)
        ? ' <small style="color:#ff8470;">⚑ Лати (' + state.daysSinceBattle + 'д)</small>'
        : '';
      byId('res-food').innerHTML = food + '/' + maxFood + ' <small>(~' + foodDays + ' дн.)</small>' + ckHungerWarn;
      if (foodPill) {
        foodPill.classList.remove('pill-blood');
        foodPill.classList.toggle('res-danger', foodDays < 3 || (state.originId === 'cursed_knight' && (state.daysSinceBattle || 0) >= 7));
        foodPill.title = 'Провіант загону (витрачається під час походів та очікування)' + (ckHungerWarn ? ' • Прокляті Лати жадають битви (' + state.daysSinceBattle + ' дн. без бою)!' : '');
      }
    }

    var rosterBtn = byId('btn-roster');
    if (rosterBtn && Array.isArray(state.roster)) {
      var resCnt = Array.isArray(state.reserve) ? state.reserve.length : 0;
      var maxActTop = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
      rosterBtn.innerHTML = uiIconHtml('assets/ui/ui_roster_emblem.png', '‡', 'ui-btn-icon') + 'Гвардія (' + state.roster.length + '/' + maxActTop + (resCnt ? ' +' + resCnt : '') + ') <kbd class="map-kbd">R</kbd>';
    }

    var strongholdBtn = byId('btn-stronghold');
    if (strongholdBtn && DG.Stronghold && DG.Stronghold.getActiveBaseInfo) {
      var bInfo = DG.Stronghold.getActiveBaseInfo(state);
      var bArtMap = (DG.Assets && DG.Assets.BASE_ART_SLOTS) || {};
      var shOv = (DG.Stronghold && DG.Stronghold.getStrongholdOverview) ? DG.Stronghold.getStrongholdOverview(state) : null;
      if (bInfo) {
        var bImgSrc = bArtMap[bInfo.type] || null;
        strongholdBtn.innerHTML = uiIconHtml(bImgSrc, '♜', 'ui-btn-icon') + DG.Utils.escapeHtml(bInfo.type === 'castle' ? 'Замок' : bInfo.name.split(' ')[0]) + ' <kbd class="map-kbd">B</kbd>';
        strongholdBtn.title = bInfo.name + ' — ' + bInfo.subtitle + (shOv ? (' • Споруди: ' + shOv.totalUpgradeLevels + '/' + shOv.maxUpgradeLevels + (shOv.weeklyPassiveGold ? (' • +' + shOv.weeklyPassiveGold + ' зол./тиж.') : '') + (shOv.prisonerCount ? (' • В\'язні: ' + shOv.prisonerCount) : '')) : '') + ' [B]';
      } else {
        var futProf = DG.Stronghold.getBaseProfile ? DG.Stronghold.getBaseProfile(state) : { id: 'castle', icon: '♜', name: 'База' };
        var fImgSrc = bArtMap[futProf.id] || null;
        var baseCostTop = (DG.Stronghold && DG.Stronghold.CASTLE_FOUND_COST) ? DG.Stronghold.CASTLE_FOUND_COST : 7500;
        strongholdBtn.innerHTML = uiIconHtml(fImgSrc, futProf.icon || '♜', 'ui-btn-icon') + 'База (0/1) <kbd class="map-kbd">B</kbd>';
        strongholdBtn.title = 'Зведення Аванпосту (1 500 зол.) або бази («' + futProf.name + '» за ' + baseCostTop + ' зол.) [B]';
      }
    }

    var mapDisgBtn = byId('btn-map-disguise');
    if (mapDisgBtn && DG.Roster && DG.Roster.hasCursedInParty) {
      var cMapChk = DG.Roster.hasCursedInParty(state);
      if (cMapChk.hasCursed) {
        mapDisgBtn.classList.remove('hidden', 'disguise-on', 'disguise-off');
        mapDisgBtn.classList.add(cMapChk.disguised ? 'disguise-on' : 'disguise-off');
        mapDisgBtn.innerHTML = uiIconHtml(cMapChk.disguised ? 'assets/item_padded_surcoat.png' : 'assets/units/vamp_01.png', cMapChk.disguised ? '◆' : '✦', 'ui-btn-icon') + (cMapChk.disguised ? 'Маскування: УВІМК' : 'Маскування: ВИМК') + ' <kbd class="map-kbd">P</kbd>';
      } else {
        mapDisgBtn.classList.add('hidden');
      }
    }

    renderContractTracker(state);
    byId('res-fame').textContent = String(Math.floor(state.resources.fame));
    var sInfo = DG.Utils.getSeasonInfo ? DG.Utils.getSeasonInfo(state.date.month) : { id: 'spring', icon: '❧', name: DG.Utils.getSeasonName(state.date.month), desc: '' };
    var sEl = byId('res-season');
    if (sEl) {
      sEl.textContent = (sInfo.icon ? sInfo.icon + ' ' : '') + sInfo.name;
      sEl.classList.remove('season-winter', 'season-autumn');
      if (sInfo.id === 'winter') sEl.classList.add('season-winter');
      else if (sInfo.id === 'autumn') sEl.classList.add('season-autumn');
      sEl.title = sInfo.desc || sInfo.name;
      if (sEl.parentElement) sEl.parentElement.title = sInfo.desc || sInfo.name;
    }
    var fullDateStr = DG.Utils.formatDateWithSeason
      ? DG.Utils.formatDateWithSeason(state.date)
      : DG.Utils.formatDate(state.date);
    var dateEl = byId('res-date');
    if (dateEl) {
      var isNarrowTop = typeof window !== 'undefined' && window.innerWidth <= 900;
      if (isNarrowTop && state.date) {
        var shortMonths = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
        var mShort = shortMonths[Math.max(0, Math.min(11, (state.date.month || 1) - 1))] || '';
        var sShortMap = { spring: 'Вес', summer: 'Літ', autumn: 'Осі', winter: 'Зим' };
        var sShort = sShortMap[sInfo.id] || (sInfo.name ? sInfo.name.slice(0, 3) : '');
        dateEl.textContent = (state.date.day || 1) + ' ' + mShort + ' • ' + sShort;
      } else {
        dateEl.textContent = fullDateStr;
      }
      if (dateEl.parentElement && dateEl.parentElement.parentElement) {
        dateEl.parentElement.parentElement.title = fullDateStr + (sInfo.desc ? (' — ' + sInfo.desc) : '');
        dateEl.parentElement.parentElement.setAttribute('data-tap-tip', fullDateStr + (sInfo.desc ? (' • ' + sInfo.desc) : ''));
      }
    }

    var rd = state.realmDiplomacy || { status: 'PEACE' };
    var pill = byId('realm-status-pill');
    var pillTxt = byId('realm-status-text');
    if (pill && pillTxt) {
      pill.classList.remove('peace', 'war', 'truce');
      if (state.crisis && state.crisis.active && DG.Data.CRISES[state.crisis.active]) {
        var cDef = DG.Data.CRISES[state.crisis.active];
        var dLeft = typeof state.crisis.daysLeft === 'number' ? state.crisis.daysLeft : (cDef.durationDays || 30);
        var wDef = typeof state.crisis.worldDefense === 'number' ? Math.round(state.crisis.worldDefense) : 50;
        pill.classList.add('war');
        pill.style.cursor = 'pointer';
        pill.title = cDef.desc + ' (Залишилось ' + dLeft + ' дн., Спротив світу: ' + wDef + '% — натисніть, щоб відкрити Штаб Кризи)';
        pillTxt.textContent = '⚑ ' + cDef.shortName + ' • ' + dLeft + ' дн. (' + wDef + '%)';
        pill.onclick = function () { openCrisisWarRoomModal(state); };
      } else if (caravanSum && caravanSum.underAttackCount > 0) {
        pill.classList.add('war');
        pill.style.cursor = 'pointer';
        pill.title = 'На ваш торговий караван напали! Поспішіть на виручку на карті.';
        pillTxt.textContent = '◆ Караван у біді (' + caravanSum.underAttackCount + ')';
        pill.onclick = function () {
          var attacked = (state.world && state.world.roamingParties || []).find(function (rp) { return rp.kind === 'player_caravan' && rp.underAttack; });
          if (attacked && DG.Main && DG.Main.focusTile) DG.Main.focusTile(attacked.x, attacked.y);
        };
      } else if (state.darkEra && state.darkEra.active && rd.status !== 'WAR') {
        pill.classList.add('war');
        pill.style.cursor = 'pointer';
        pill.title = 'Світ оговтується після падіння в кризі «' + (state.darkEra.name || '') + '» (залишилось ~' + (state.darkEra.yearsLeft || 1) + ' р.)';
        pillTxt.textContent = '† Темна Доба: ' + (state.darkEra.name || 'Руїна');
        pill.onclick = function () { openChronicleModal(state); };
      } else if (state.goldenAge && state.goldenAge.active && rd.status !== 'WAR') {
        pill.classList.add('peace');
        pill.style.cursor = 'default';
        pill.onclick = null;
        pill.title = 'Золотий Вік Династії (+15% до прибутку караванів і майстерень, рахунок: ' + (state.goldenAge.finalScore || 0) + ')';
        pillTxt.textContent = '♛ Золотий Вік';
      } else {
        pill.style.cursor = 'default';
        pill.onclick = null;
        if (rd.status === 'WAR') {
          pill.classList.add('war');
          pillTxt.textContent = '‡ Війна Півночі й Півдня';
        } else if (rd.status === 'TRUCE') {
          pill.classList.add('truce');
          pillTxt.textContent = '✦ Перемир\'я Королівств';
        } else {
          pill.classList.add('peace');
          pillTxt.textContent = '♛ Мир у краї';
        }
      }
    }

    var pauseBtn = byId('btn-pause');
    if (pauseBtn) {
      pauseBtn.classList.toggle('paused', Boolean(state.paused));
      pauseBtn.textContent = state.paused ? '▸' : '‖';
    }

    var speedBtns = document.querySelectorAll('.speed-btn');
    speedBtns.forEach(function (btn) {
      var sp = Number(btn.getAttribute('data-speed'));
      btn.classList.toggle('active', !state.paused && sp === state.speed);
    });
    var speedCycleEl = byId('btn-speed-cycle');
    if (speedCycleEl) {
      var curSpd = Number(state.speed) || 1;
      speedCycleEl.textContent = curSpd + 'x';
      speedCycleEl.classList.toggle('active', !state.paused);
    }

    syncMusicToggleButton(state);
    updateHistoricalClock(state);
    renderCrisisHudBanner(state);
  }

  function renderCrisisHudBanner(state) {
    var banner = byId('crisis-hud-banner');
    var vp = byId('map-viewport');
    if (!banner || !state) return;
    if (!state.crisis || !state.crisis.active || !DG.Data || !DG.Data.CRISES || !DG.Data.CRISES[state.crisis.active]) {
      banner.classList.add('hidden');
      if (vp) vp.classList.remove('has-active-crisis');
      banner.onclick = null;
      banner.onkeydown = null;
      return;
    }
    var cId = state.crisis.active;
    var cDef = DG.Data.CRISES[cId];
    var dLeft = typeof state.crisis.daysLeft === 'number' ? state.crisis.daysLeft : (cDef.durationDays || 30);
    var wDef = typeof state.crisis.worldDefense === 'number' ? Math.max(0, Math.min(100, Math.round(state.crisis.worldDefense))) : 50;
    var threatPct = 100 - wDef;
    var hint = 'Бийте кризові загони на карті або збирайте коаліцію в Штабі';
    if (cId === 'great_plague') {
      var infectedCnt = (state.world && Array.isArray(state.world.castles))
        ? state.world.castles.filter(function (c) { return (c.plagueDays || 0) > 0; }).length
        : 0;
      hint = infectedCnt > 0
        ? ('Заражених замків: ' + infectedCnt + ' — розгортайте лазарети або бийте вісників мору')
        : 'Добийте вісників мору та втримайте опір світу до завершення епідемії';
    } else if (cId === 'eclipse_invasion') {
      hint = 'Об\'єднайте Доми у Штабі Кризи та розбийте сили вторгнення';
    } else if (cId === 'inquisition_hunt') {
      hint = 'Ухиляйтеся від мисливців або розгроміть каральні загони';
    } else if (cId === 'world_war' || cId === 'barons_schism') {
      hint = 'Допоможіть союзникам у боях або скористайтеся розбратом Домів';
    }

    banner.innerHTML =
      '<div class="crisis-hud-head">' +
        '<span class="crisis-hud-title">⚑ ' + DG.Utils.escapeHtml(cDef.name) + '</span>' +
        '<span class="crisis-hud-days">Залиш. ' + dLeft + ' дн.</span>' +
      '</div>' +
      '<div class="crisis-hud-bar-track" aria-label="Спротив світу проти загрози кризи">' +
        '<div class="crisis-hud-bar-fill" style="width:' + wDef + '%;"></div>' +
      '</div>' +
      '<div class="crisis-hud-meta">' +
        '<span>Спротив світу: <strong>' + wDef + '%</strong></span>' +
        '<span>Натиск кризи: <strong>' + threatPct + '%</strong></span>' +
      '</div>' +
      '<div class="crisis-hud-hint">' + DG.Utils.escapeHtml(hint) + ' ▸ Штаб</div>';

    banner.classList.remove('hidden');
    if (vp) vp.classList.add('has-active-crisis');
    banner.title = 'Натисніть, щоб відкрити Штаб Кризи «' + cDef.name + '»';
    banner.onclick = function () { openCrisisWarRoomModal(state); };
    banner.onkeydown = function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        openCrisisWarRoomModal(state);
      }
    };
  }

  function updateHistoricalClock(state) {
    var clockEl = byId('historical-clock');
    if (!clockEl || !state) return;
    var info = (DG.World && typeof DG.World.getDayPhaseInfo === 'function')
      ? DG.World.getDayPhaseInfo(state)
      : { id: 'morning', name: 'Ранок', icon: '☼', progress: 0.25, angleDeg: 90, isNight: false };
    var iconEl = byId('clock-phase-icon');
    var nameEl = byId('clock-phase-name');
    var needleEl = byId('clock-dial-needle');
    var fillEl = byId('clock-day-fill');
    if (iconEl && iconEl.textContent !== info.icon) iconEl.textContent = info.icon;
    if (nameEl && nameEl.textContent !== info.name) nameEl.textContent = info.name;
    if (needleEl) needleEl.style.transform = 'rotate(' + info.angleDeg + 'deg)';
    if (fillEl) fillEl.style.width = Math.round(Math.max(0, Math.min(1, info.progress)) * 100) + '%';
    var nextClass = 'historical-clock phase-' + info.id;
    if (clockEl.className !== nextClass) clockEl.className = nextClass;
    var dayNum = state.day || 1;
    clockEl.title = info.icon + ' ' + info.name + ' (День ' + dayNum + (info.isNight ? ' — ніч, підвищений ризик темряви' : ' — світлий час доби') + ')';
  }

  function syncMusicToggleButton(state) {
    var musicBtn = byId('btn-music-toggle');
    if (!musicBtn || !DG.Audio) return;
    if (!musicBtn.dataset.bound) {
      musicBtn.dataset.bound = '1';
      musicBtn.addEventListener('click', function () {
        DG.Audio.toggleMusicMute();
        var curSt = (DG.Main && DG.Main.getState && DG.Main.getState()) || state;
        if (curSt) DG.Audio.sync(curSt);
        syncMusicToggleButton(curSt);
        var muteBtn = byId('btn-audio-mute');
        if (muteBtn) muteBtn.textContent = (DG.Audio.isMuted() || DG.Audio.getVolume() <= 0) ? '✕' : '♪';
      });
    }
    var off = (DG.Audio.isMusicMuted && DG.Audio.isMusicMuted()) || (DG.Audio.getVolume && DG.Audio.getVolume() <= 0);
    musicBtn.textContent = off ? '✕' : '♪';
    musicBtn.classList.toggle('is-muted', off);
    musicBtn.setAttribute('aria-pressed', off ? 'false' : 'true');
    var info = (DG.Audio.getBackendState) ? DG.Audio.getBackendState() : null;
    var seasonNames = { spring: 'Весна', summer: 'Літо', autumn: 'Осінь', winter: 'Зима' };
    var branchLabel = info && info.activeBranch === 'dark' ? 'Темна гілка' : 'Звичайна гілка';
    var ctxLabel = info && info.activeMode === 'battle'
      ? ('Бій • ' + branchLabel)
      : (branchLabel + ' • ' + (seasonNames[info && info.activeSeason] || 'Весна'));
    musicBtn.title = off ? 'Музика вимкнена — натисніть, щоб увімкнути' : ('Музика увімкнена (' + ctxLabel + ') — натисніть, щоб вимкнути');
  }

  function renderContractTracker(state) {
    var box = byId('contract-tracker');
    var body = byId('contract-tracker-body');
    var legacyPill = byId('active-contract-pill');
    if (legacyPill) legacyPill.classList.add('hidden');
    if (!box || !body || !state) return;

    var tracked = (DG.LivingStory && DG.LivingStory.getTrackedObjective)
      ? DG.LivingStory.getTrackedObjective(state)
      : null;

    if (!tracked) {
      if (state.activeAmbition && DG.LivingStory && Array.isArray(DG.LivingStory.DYNASTY_AMBITIONS)) {
        var ambDef = DG.LivingStory.DYNASTY_AMBITIONS.find(function (a) { return a.id === state.activeAmbition.id; });
        if (ambDef) {
          var ambProg = ambDef.check(state);
          var ambPct = Math.min(100, Math.round(((ambProg.current || 0) / Math.max(1, ambProg.target || 1)) * 100));
          body.innerHTML =
            '<div class="contract-tracker-tabs">' +
              '<span style="font-size:11px;font-weight:700;color:#f0cf70;">♛ АМБІЦІЯ ДИНАСТІЇ</span>' +
              '<button id="btn-tracker-amb-open" class="tracker-collapse-btn" title="Відкрити журнал [J]">§</button>' +
            '</div>' +
            '<div class="contract-tracker-title" style="margin-bottom:4px;">' + DG.Utils.escapeHtml(ambDef.title) + '</div>' +
            '<div style="font-size:11.5px;color:#d6c7a9;margin-bottom:5px;">' + DG.Utils.escapeHtml(ambProg.label) + '</div>' +
            '<div class="contract-progress-track"><div class="contract-progress-fill" style="width:' + ambPct + '%;"></div></div>';
          box.classList.remove('hidden');
          var bAmbO = byId('btn-tracker-amb-open');
          if (bAmbO) bAmbO.onclick = function () { openLivingStoryModal(state, 'stories'); };
          return;
        }
      }
      box.classList.add('hidden');
      return;
    }

    var collapsed = Boolean(state.trackerCollapsed);
    box.classList.toggle('is-collapsed', collapsed);

    if (collapsed) {
      var shortLbl = tracked.kind === 'quest' ? ('§ ' + tracked.title) : tracked.title;
      body.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
          '<span style="font-size:11.5px;font-weight:700;color:#f0cf70;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px;">' + DG.Utils.escapeHtml(shortLbl) + '</span>' +
          '<span class="tracker-compass-chip">' + tracked.compass + ' ' + tracked.distance + ' кл.</span>' +
          '<button id="btn-tracker-collapse" class="tracker-collapse-btn" title="Розгорнути трекер">▾</button>' +
        '</div>';
      box.classList.remove('hidden');
      var bExp = byId('btn-tracker-collapse');
      if (bExp) bExp.onclick = function () {
        state.trackerCollapsed = false;
        renderContractTracker(state);
      };
      return;
    }

    var tabsHtml =
      '<div class="contract-tracker-tabs">' +
        '<div style="display:flex;gap:8px;align-items:center;">' +
          (tracked.hasQuestToo
            ? '<button id="btn-trk-mode-quest" class="tracker-tab-link ' + (tracked.kind === 'quest' ? 'active' : '') + '">§ Сюжет</button>'
            : '') +
          (tracked.hasContractToo
            ? '<button id="btn-trk-mode-contract" class="tracker-tab-link ' + (tracked.kind === 'contract' ? 'active' : '') + '">◈ Контракт</button>'
            : '') +
        '</div>' +
        '<button id="btn-tracker-collapse" class="tracker-collapse-btn" title="Згорнути трекер">▴</button>' +
      '</div>';

    if (tracked.kind === 'quest') {
      var qObj = tracked.raw;
      var readyBadge = tracked.isReady
        ? '<span style="color:#8fd19a;font-weight:700;">◎ На місці!</span>'
        : ('<span class="tracker-compass-chip">' + tracked.compass + ' ' + tracked.distance + ' кл.</span>');

      body.innerHTML =
        tabsHtml +
        '<div class="contract-tracker-head">' +
          '<div class="contract-tracker-title">§ ' + DG.Utils.escapeHtml(tracked.title) + '</div>' +
          readyBadge +
        '</div>' +
        '<div class="contract-tracker-meta">' +
          '<span>' + DG.Utils.escapeHtml(tracked.stageLabel) + ' · ' + DG.Utils.escapeHtml(tracked.targetName) + '</span>' +
        '</div>' +
        '<div style="font-size:11.5px;color:#d6c7a9;margin-bottom:5px;line-height:1.35;">' + DG.Utils.escapeHtml(tracked.objective) + '</div>' +
        (tracked.twistNote
          ? '<div class="tracker-twist-note">✦ ' + DG.Utils.escapeHtml(tracked.twistNote) + '</div>'
          : '') +
        (tracked.requiresBattle
          ? '<div style="font-size:11px;color:#e89b9b;margin-bottom:6px;">‡ Очікує тактичний бій на місці</div>'
          : '') +
        '<div class="contract-tracker-actions">' +
          (tracked.isReady
            ? '<button id="btn-tracker-march" class="btn-tiny" style="flex:1.2;background:#593d1c;border-color:#b38840;color:#fae6b6;">§ Відкрити</button>'
            : '') +
          '<button id="btn-tracker-focus" class="btn-tiny" style="flex:1;">◎ Фокус</button>' +
          '<button id="btn-tracker-journal" class="btn-tiny">§ Журнал</button>' +
        '</div>';

      box.classList.remove('hidden');

      var bMarchQ = byId('btn-tracker-march');
      if (bMarchQ) bMarchQ.onclick = function () {
        if (tracked.isReady && qObj) {
          openStoryStageModal(state, qObj);
        }
      };
      var bFocusQ = byId('btn-tracker-focus');
      if (bFocusQ) bFocusQ.onclick = function () {
        if (DG.Main && DG.Main.focusTile && typeof tracked.targetX === 'number') {
          DG.Main.focusTile(tracked.targetX, tracked.targetY);
        }
      };
      var bJourQ = byId('btn-tracker-journal');
      if (bJourQ) bJourQ.onclick = function () {
        openLivingStoryModal(state, 'stories');
      };
    } else {
      var ctr = tracked.raw;
      var pct = tracked.progress;
      var daysTxt = typeof ctr.daysLeft === 'number' ? (ctr.daysLeft + ' дн.') : '—';
      var objTxt = ctr.objective || ctr.desc || ctr.title;
      var escortNote = state.party && state.party.escortRoamingId === ctr.escortRoamingId && (ctr.kind === 'escort_caravan' || ctr.kind === 'escort_envoy')
        ? ' · <span style="color:#8fd19a;">Автосупровід</span>'
        : '';

      body.innerHTML =
        tabsHtml +
        '<div class="contract-tracker-head">' +
          '<div class="contract-tracker-title">' + uiIconHtml('assets/ui/ui_scroll.png', '§', 'ui-inline-icon') + DG.Utils.escapeHtml(ctr.title) + '</div>' +
          '<span style="font-size:11px;color:#f0c048;white-space:nowrap;">+' + (ctr.rewardGold || 0) + ' зол.</span>' +
        '</div>' +
        '<div style="font-size:11.5px;color:#d6c7a9;margin-bottom:5px;line-height:1.35;">' + DG.Utils.escapeHtml(objTxt) + escortNote + '</div>' +
        '<div class="contract-tracker-meta">' +
          '<span>' + DG.Utils.escapeHtml(ctr.employerName || 'Дім') + ' · <strong>' + daysTxt + '</strong></span>' +
          '<span class="tracker-compass-chip">' + tracked.compass + ' ' + tracked.distance + ' кл.</span>' +
        '</div>' +
        '<div class="contract-progress-track"><div class="contract-progress-fill" style="width:' + pct + '%;"></div></div>' +
        '<div class="contract-tracker-actions">' +
          '<button id="btn-tracker-march-ctr" class="btn-tiny" style="flex:1;background:#593d1c;border-color:#b38840;color:#fae6b6;">▸ Йти</button>' +
          '<button id="btn-tracker-focus" class="btn-tiny" style="flex:1;">◎ Фокус</button>' +
          '<button id="btn-tracker-break" class="btn-tiny" style="background:#5c2020;border-color:#9e3c3c;color:#ffdada;" title="Розірвати контракт">✕</button>' +
        '</div>';

      box.classList.remove('hidden');

      var bMarchC = byId('btn-tracker-march-ctr');
      if (bMarchC) bMarchC.onclick = function () {
        if (DG.Main && DG.Main.marchToTile && typeof ctr.targetX === 'number' && typeof ctr.targetY === 'number') {
          DG.Main.marchToTile(ctr.targetX, ctr.targetY, ctr.destCastleId || null, ctr.targetPoiId || null, ctr.targetRoamingId || null);
        }
      };
      var bFocus = byId('btn-tracker-focus');
      if (bFocus) bFocus.onclick = function () {
        if (DG.Main && DG.Main.focusTile && typeof ctr.targetX === 'number') {
          DG.Main.focusTile(ctr.targetX, ctr.targetY);
        }
      };
      var bBreak = byId('btn-tracker-break');
      if (bBreak) bBreak.onclick = function () {
        var res = DG.World.breakActiveContract(state, false);
        if (res && res.message) DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
      };
    }

    var bCol = byId('btn-tracker-collapse');
    if (bCol) bCol.onclick = function () {
      state.trackerCollapsed = true;
      renderContractTracker(state);
    };
    var bModeQ = byId('btn-trk-mode-quest');
    if (bModeQ) bModeQ.onclick = function () {
      if (DG.LivingStory && DG.LivingStory.setPinnedObjective) DG.LivingStory.setPinnedObjective(state, 'quest');
      renderContractTracker(state);
    };
    var bModeC = byId('btn-trk-mode-contract');
    if (bModeC) bModeC.onclick = function () {
      if (DG.LivingStory && DG.LivingStory.setPinnedObjective) DG.LivingStory.setPinnedObjective(state, 'contract');
      renderContractTracker(state);
    };
  }

  function openCouncilModal(state) {
    if (!state || !DG.Council) return;
    DG.Council.ensureCouncilSchema(state);
    var container = byId('council-modal-content');
    if (!container) return;

    var renderCouncil = function () {
      var mods = DG.Council.getModifiers(state);
      var searchCost = DG.Council.getSearchCost(state);
      var plot = state.council.activePlot;

      var seatsHtml = DG.Council.ROLE_ORDER.map(function (rk) {
        var rDef = DG.Council.ROLES[rk];
        var m = state.council.members[rk];
        if (!m) {
          return '<div class="council-seat-card vacant">' +
            '<div class="council-seat-head">' +
              '<strong>' + (icon(rk) || rDef.icon) + DG.Utils.escapeHtml(rDef.title) + '</strong>' +
              '<span class="council-skill-badge">Вільно</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(rDef.desc) + '</div>' +
            '<div class="muted-note">Призначте кандидата знизу зі списку двору.</div>' +
          '</div>';
        }
        var opPct = DG.Utils.clamp(Math.round(((m.opinion + 100) / 200) * 100), 4, 100);
        var opColor = m.opinion >= 20 ? '#5c9c4a' : (m.opinion <= -25 ? '#c73a3a' : '#c99b3b');
        var warnHtml = m.opinion <= -35 ? '<div style="color:#8f1818;font-size:11px;font-weight:700;">◆ Ризик зради (&lt; -50)!</div>' : '';
        var sickHtml = m.sickMonths > 0 ? '<span class="pill-dark bad">Хворий (-50%)</span>' : '';

        return '<div class="council-seat-card">' +
          '<div class="council-seat-head">' +
            '<strong>' + (icon(rk) || rDef.icon) + DG.Utils.escapeHtml(rDef.title) + '</strong>' +
            '<span class="council-skill-badge">' + DG.Utils.escapeHtml(rDef.statName) + ': ' + m.skill + '/20</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<canvas id="council-seat-canvas-' + rk + '" width="80" height="80" style="width:54px;height:54px;border:1.5px solid #725634;border-radius:4px;background:#141216;image-rendering:auto;box-shadow:0 2px 6px rgba(0,0,0,0.45);flex-shrink:0;"></canvas>' +
            '<div style="flex:1;min-width:0;">' +
              '<div><strong>' + DG.Utils.escapeHtml(m.name) + '</strong> (' + m.age + ' р.)</div>' +
              '<div style="font-size:11px;color:#4f3c28;">' + DG.Utils.escapeHtml(m.traitName || (m.gender === 'female' ? 'Дворянка' : 'Дворянин')) + ' ' + sickHtml + '</div>' +
              '<div style="font-size:11px;">Ставлення: <strong>' + (m.opinion > 0 ? '+' : '') + m.opinion + '</strong></div>' +
              '<div class="council-opinion-bar"><div class="council-opinion-fill" style="width:' + opPct + '%;background:' + opColor + ';"></div></div>' +
              warnHtml +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="btn-parchment btn-council-gift" data-role="' + rk + '" style="flex:1;padding:4px 6px;font-size:11.5px;" ' + (state.resources.gold < 35 ? 'disabled' : '') + '>◈ Дар (35 зол.)</button>' +
            '<button class="btn-iron btn-council-dismiss" data-role="' + rk + '" style="padding:4px 8px;font-size:11.5px;">Звільнити</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var plotHtml = '';
      if (plot) {
        var pPct = DG.Utils.clamp(Math.round((plot.progressDays / Math.max(1, plot.daysTotal)) * 100), 0, 100);
        var pDefInfo = (DG.Council && DG.Council.PLOT_TYPES && DG.Council.PLOT_TYPES[plot.type]) || null;
        plotHtml =
          '<div class="plot-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong>† Активна змова: ' + DG.Utils.escapeHtml(plot.typeName) + ' проти «' + DG.Utils.escapeHtml(plot.targetHouseName) + '»</strong>' +
              '<button id="btn-cancel-plot" class="btn-tiny">Згорнути змову</button>' +
            '</div>' +
            '<div class="plot-progress-bar"><div class="plot-progress-fill" style="width:' + pPct + '%;"></div></div>' +
            '<div style="font-size:12px;">Прогрес: <strong>' + plot.progressDays + '/' + plot.daysTotal + ' дн.</strong> • Шанс успіху: <strong>' + plot.successChance + '%</strong></div>' +
            (pDefInfo && pDefInfo.effectSummary ? '<div style="font-size:11.5px;color:#2e4a2b;margin-top:4px;"><strong>Ефект успіху:</strong> ' + DG.Utils.escapeHtml(pDefInfo.effectSummary) + '</div>' : '') +
            (pDefInfo && pDefInfo.riskSummary ? '<div style="font-size:11px;color:#7a2620;margin-top:2px;"><strong>Ризик:</strong> ' + DG.Utils.escapeHtml(pDefInfo.riskSummary) + '</div>' : '') +
          '</div>';
      }

      var candsHtml = (state.council.candidates || []).map(function (c, idx) {
        var rDef = DG.Council.ROLES[c.role] || DG.Council.ROLES.chancellor;
        return '<div class="candidate-card">' +
          '<canvas id="council-cand-canvas-' + idx + '" width="80" height="80"></canvas>' +
          '<div style="flex:1;">' +
            '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(c.name) + ' (' + c.age + ' р.)</h4>' +
            '<div style="font-size:11.5px;">Профіль: <strong>' + (icon(c.role) || rDef.icon) + DG.Utils.escapeHtml(rDef.title) + '</strong> (' + DG.Utils.escapeHtml(rDef.statName) + ' <strong>' + c.skill + '/20</strong>)</div>' +
            '<div style="font-size:11px;color:#4f3c28;margin:2px 0 5px;">Риса: ' + DG.Utils.escapeHtml(c.traitName || '—') + ' • Вартість: ' + c.hireCost + ' зол.</div>' +
            '<button class="btn-parchment btn-appoint-cand" data-cid="' + c.id + '" data-role="' + c.role + '" ' + (state.resources.gold < c.hireCost ? 'disabled' : '') + '>Призначити (' + c.hireCost + ' зол.)</button>' +
          '</div>' +
        '</div>';
      }).join('');

      container.innerHTML =
        '<div class="parchment-header">' +
          '<div style="flex:1;">' +
            '<h2>' + icon('diplomacy', 'dg-sprite-lg') + 'Таємна Рада Двору</h2>' +
            '<div class="parchment-subtitle">' +
              icon('diplomacy') + 'Контракти +' + Math.round((mods.contractPayMult - 1) * 100) + '% • ' +
              'Платня -' + Math.round((1 - mods.wageMult) * 100) + '% • ' +
              icon('taxes') + 'Податки +' + Math.round((mods.taxMult - 1) * 100) + '% • ' +
              icon('scouting') + 'Розвідка ' + mods.intelRadius + ' • Вдача +' + mods.eventLuckBonus +
            '</div>' +
          '</div>' +
          '<button id="btn-search-talents" class="btn-parchment" ' + (state.resources.gold < searchCost ? 'disabled' : '') + '>' + icon('talent_search') + 'Пошук талантів (' + searchCost + ' зол.)</button>' +
        '</div>' +
        plotHtml +
        '<div class="council-grid">' + seatsHtml + '</div>' +
        '<h3 style="margin:6px 0 8px;">Придворні кандидати (' + (state.council.candidates || []).length + ')</h3>' +
        '<div class="parchment-grid">' + (candsHtml || '<p class="muted-note">Зараз немає претендентів — відправте гінців на пошук талантів.</p>') + '</div>';

      DG.Council.ROLE_ORDER.forEach(function (rk) {
        var m = state.council.members[rk];
        if (!m) return;
        var cnv = byId('council-seat-canvas-' + rk);
        if (cnv && DG.Portrait) DG.Portrait.drawPortrait(cnv, m, state.dynasty.heraldry.primary);
      });
      (state.council.candidates || []).forEach(function (c, idx) {
        var cnv = byId('council-cand-canvas-' + idx);
        if (cnv && DG.Portrait) DG.Portrait.drawPortrait(cnv, c, '#2b241d');
      });

      var bSearch = byId('btn-search-talents');
      if (bSearch) bSearch.onclick = function () {
        var res = DG.Council.searchCourtTalents(state);
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCouncil(); }
      };
      var bCancelPlot = byId('btn-cancel-plot');
      if (bCancelPlot) bCancelPlot.onclick = function () {
        var res = DG.Council.cancelPlot(state);
        DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        renderAll(state);
        renderCouncil();
      };
      container.querySelectorAll('.btn-council-gift').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Council.giftCouncilor(state, btn.getAttribute('data-role'));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCouncil(); }
        };
      });
      container.querySelectorAll('.btn-council-dismiss').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Council.dismissCouncilor(state, btn.getAttribute('data-role'));
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          renderAll(state);
          renderCouncil();
        };
      });
      container.querySelectorAll('.btn-appoint-cand').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Council.appointCouncilor(state, btn.getAttribute('data-role'), btn.getAttribute('data-cid'));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCouncil(); }
        };
      });
    };

    renderCouncil();
    openModal('council-modal');
  }

  function renderLeftPanel(state) {
    var lord = state.characters[state.dynasty.currentLordId];
    if (!lord) return;

    var portraitCanvas = byId('lord-portrait');
    DG.Portrait.drawPortrait(portraitCanvas, lord, state.dynasty.heraldry.primary, { originId: state.originId });

    byId('lord-age-badge').textContent = lord.age + ' р.';
    byId('lord-name').textContent = lord.name;
    var pHouse = state.houses.find(function (h) { return h.isPlayer; });
    var roleEl = byId('lord-role-label');
    if (roleEl) {
      if (state.dynasty.regent) {
        roleEl.textContent = 'Регентство (' + state.dynasty.regent.name + ')';
      } else {
        roleEl.textContent = (pHouse && pHouse.isLandless) ? 'Вільний капітан Дому' : 'Голова Дому';
      }
    }
    byId('lord-stage').textContent = DG.Utils.getLifeStageLabel(lord.age);

    var hp = Math.max(0, Math.round(lord.health));
    var maxHp = Math.max(1, Math.round(lord.maxHealth));
    byId('lord-health-text').textContent = hp + '/' + maxHp;
    byId('lord-health-fill').style.width = Math.round((hp / maxHp) * 100) + '%';

    // Дружина / Чоловік + Банер регентства
    var spouseBox = byId('lord-spouse-box');
    spouseBox.innerHTML = '';
    if (state.dynasty.regent) {
      var rBanner = document.createElement('div');
      rBanner.className = 'regency-banner';
      rBanner.innerHTML = '♛ <strong>Регент:</strong> ' + DG.Utils.escapeHtml(state.dynasty.regent.name) +
        ' (' + DG.Utils.escapeHtml(state.dynasty.regent.roleName || 'Регент') + ') • Лояльність: <strong>' +
        (state.dynasty.regent.opinion > 0 ? '+' : '') + (state.dynasty.regent.opinion || 0) + '</strong>';
      spouseBox.appendChild(rBanner);
    }
    if (lord.spouseId && state.characters[lord.spouseId] && state.characters[lord.spouseId].isAlive) {
      var sp = state.characters[lord.spouseId];
      var spCanvas = document.createElement('canvas');
      spCanvas.width = 72;
      spCanvas.height = 72;
      DG.Portrait.drawPortrait(spCanvas, sp);
      spouseBox.appendChild(spCanvas);

      var infoDiv = document.createElement('div');
      var originText = sp.originHouseName ? ' (Дім «' + sp.originHouseName + '»)' : '';
      var spRoleTxt = (DG.Portrait && DG.Portrait.normalizeGender(sp) === 'female') ? 'Дружина' : 'Чоловік';
      infoDiv.innerHTML = '<strong>' + DG.Utils.escapeHtml(sp.name) + '</strong>, ' + sp.age + ' р.' +
        '<div class="muted-note">' + spRoleTxt + DG.Utils.escapeHtml(originText) + '</div>';
      spouseBox.appendChild(infoDiv);
    } else if (!state.dynasty.regent) {
      spouseBox.innerHTML = '<span class="muted-note">Шлюб не укладено — завітайте до замків інших Домів, щоб продовжити рід.</span>';
    }

    // Характеристики
    var eff = DG.Dynasty.getEffectiveStats(lord);
    var statDefs = [
      { key: 'combat', label: 'Бій', base: lord.baseStats.combat, val: eff.combat },
      { key: 'defense', label: 'Захист', base: lord.baseStats.defense, val: eff.defense },
      { key: 'leadership', label: 'Лідерство', base: lord.baseStats.leadership, val: eff.leadership },
      { key: 'intrigue', label: 'Інтрига', base: lord.baseStats.intrigue, val: eff.intrigue }
    ];
    var statsGrid = byId('lord-stats-grid');
    statsGrid.innerHTML = statDefs.map(function (s) {
      var diff = s.val - s.base;
      var diffTxt = diff === 0 ? '' : (diff > 0 ? ' (+' + diff + ')' : ' (' + diff + ')');
      return '<div class="stat-cell" title="База: ' + s.base + diffTxt + '">' +
        '<span class="stat-name">' + s.label + '</span>' +
        '<span class="stat-val">' + s.val + '</span>' +
        '</div>';
    }).join('');

    // Риси та бойові травми
    var traitsEl = byId('lord-traits');
    var traitBadges = (lord.traits || []).map(function (tid) {
      var t = DG.Data.TRAITS[tid];
      if (!t) return '';
      return '<span class="trait-badge ' + t.polarity + '" title="' + DG.Utils.escapeHtml(t.desc) + '">' +
        renderTraitIconHtml(tid) + DG.Utils.escapeHtml(t.name) + '</span>';
    });
    var injBadges = (lord.injuries || []).map(function (iid) {
      var inj = DG.Data.PERMANENT_INJURIES[iid];
      if (!inj) return '';
      return '<span class="trait-badge negative" title="' + DG.Utils.escapeHtml(inj.desc) + '">' + renderInjuryIconHtml(iid) +
        DG.Utils.escapeHtml(inj.name) + '</span>';
    });
    var allBadges = traitBadges.concat(injBadges).join('');
    traitsEl.innerHTML = allBadges || '<span class="muted-note">Особливих рис не виявлено.</span>';

    // Спадкоємці
    var kids = DG.Dynasty.getLivingChildren(state, lord.id);
    var heirsList = byId('heirs-list');
    if (kids.length === 0) {
      heirsList.innerHTML = '<div class="empty-hint">Дім ще не має прямих спадкоємців.</div>';
    } else {
      heirsList.innerHTML = '';
      kids.forEach(function (child) {
        var isSelected = state.dynasty.designatedHeirId === child.id;
        var row = document.createElement('div');
        row.className = 'heir-row' + (isSelected ? ' selected-heir' : '');

        var cCanvas = document.createElement('canvas');
        cCanvas.width = 72;
        cCanvas.height = 72;
        DG.Portrait.drawPortrait(cCanvas, child, state.dynasty.heraldry.primary);
        row.appendChild(cCanvas);

        var traitNames = (child.traits || []).map(function (tid) {
          return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : tid;
        }).join(', ');
        var childIsFem = DG.Portrait ? DG.Portrait.normalizeGender(child) === 'female' : (child.gender === 'female');
        var stageStr = child.age < 6 ? 'Немовля' : (child.age < 16 ? (childIsFem ? 'Дівчинка' : 'Отрок') : (childIsFem ? 'Повнолітня' : 'Повнолітній'));
        var gBadge = child.guardian ? (' • ' + (child.guardian.type === 'warrior' ? '‡ Меч' : (child.guardian.type === 'schemer' ? '† Тінь' : '♛ Корона'))) : '';

        var info = document.createElement('div');
        info.className = 'heir-info';
        info.innerHTML =
          '<div class="heir-name">' + DG.Utils.escapeHtml(child.name) + (isSelected ? ' ★' : '') + '</div>' +
          '<div class="heir-sub">' + child.age + ' р. (' + stageStr + ')' + DG.Utils.escapeHtml(gBadge) + '</div>' +
          (traitNames ? '<div class="heir-traits-mini">' + DG.Utils.escapeHtml(traitNames) + '</div>' : '');
        row.appendChild(info);

        var actBox = document.createElement('div');
        actBox.style.cssText = 'display:flex;flex-direction:column;gap:3px;align-items:flex-end;';

        var btn = document.createElement('button');
        btn.className = 'btn-tiny';
        btn.textContent = isSelected ? (childIsFem ? 'Обрана' : 'Обраний') : 'Обрати';
        btn.disabled = isSelected;
        btn.title = 'Призначити головним спадкоємцем';
        btn.addEventListener('click', function () {
          state.dynasty.designatedHeirId = child.id;
          DG.Storage.saveGame(state);
          flashSaved();
          renderLeftPanel(state);
          DG.Utils.showToast(child.name + ' призначено головним спадкоємцем.');
        });
        actBox.appendChild(btn);

        if (child.age >= 6 && child.age < 16) {
          var eduBtn = document.createElement('button');
          eduBtn.className = 'btn-tiny';
          eduBtn.textContent = child.guardian ? 'Опікун' : 'Виховання!';
          eduBtn.title = 'Обрати шлях виховання та опікуна';
          eduBtn.onclick = function () {
            openChildLifecycleModal(state, { kind: 'choose_path', childId: child.id });
          };
          actBox.appendChild(eduBtn);
        } else if (child.age >= 16) {
          var alreadyInWarband = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).some(function (f) { return f.charId === child.id; });
          if (!alreadyInWarband && DG.Roster && DG.Roster.enlistRelativeToDynasty) {
            var warBtn = document.createElement('button');
            warBtn.className = 'btn-tiny';
            warBtn.textContent = '‡ У стрій';
            warBtn.title = 'Прийняти спадкоємця в бойовий склад гвардії';
            warBtn.onclick = function () {
              var rRes = DG.Roster.enlistRelativeToDynasty(state, child.id);
              DG.Utils.showToast(rRes.message);
              if (rRes.ok) { DG.Storage.saveGame(state); renderAll(state); }
            };
            actBox.appendChild(warBtn);
          }
          if (DG.Council && DG.Council.addDynastyCandidate) {
            var cBtn = document.createElement('button');
            cBtn.className = 'btn-tiny';
            cBtn.textContent = '♜ У Раду';
            cBtn.title = 'Висунути кандидата в Таємну Раду двору';
            cBtn.onclick = function () {
              var cRes = DG.Council.addDynastyCandidate(state, child);
              DG.Utils.showToast(cRes.message);
              if (cRes.ok) { DG.Storage.saveGame(state); renderAll(state); }
            };
            actBox.appendChild(cBtn);
          }
        }
        row.appendChild(actBox);

        heirsList.appendChild(row);
      });
    }

    // Феодальна ієрархія по Королівствах
    var housesBox = byId('houses-sidebar-list');
    housesBox.innerHTML = '';
    (state.kingdoms || []).forEach(function (kingdom) {
      var kh = document.createElement('div');
      kh.className = 'kingdom-group-header';
      kh.textContent = kingdom.name;
      housesBox.appendChild(kh);

      state.houses.filter(function (h) {
        return !h.isPlayer && h.kingdomId === kingdom.id;
      }).forEach(function (house) {
        var row = document.createElement('div');
        row.className = 'house-mini-row';
        row.title = 'Клік — перевести камеру на твердиню «' + house.castleName + '»';

        var relClass = house.relation >= 20 ? 'rel-good' : (house.relation <= -20 ? 'rel-bad' : 'rel-neutral');
        var relSign = house.relation > 0 ? '+' + house.relation : String(house.relation);
        var shieldUrl = DG.Heraldry.renderShieldToDataURL(house.heraldry, 22);
        var badges = (house.isKing ? '<span class="tag-badge tag-king">Король</span>' : '') +
          (house.isAlly ? '<span class="tag-badge tag-ally">Союз</span>' : '') +
          (house.isFeud ? '<span class="tag-badge tag-feud">Помста</span>' : '');

        row.innerHTML =
          '<div class="house-mini-left">' +
            '<img src="' + shieldUrl + '" alt="" />' +
            '<div>' +
              '<div class="house-mini-name">Дім «' + DG.Utils.escapeHtml(house.name) + '»' + badges + '</div>' +
              '<div class="heir-sub">' + DG.Utils.escapeHtml(house.castleName) + '</div>' +
            '</div>' +
          '</div>' +
          '<span class="relation-pill ' + relClass + '">' + relSign + '</span>';

        row.addEventListener('click', function () {
          var castle = state.world.castles.find(function (c) { return c.houseId === house.id; });
          if (castle && DG.Main && DG.Main.focusCastle) {
            DG.Main.focusCastle(castle);
          }
        });

        housesBox.appendChild(row);
      });
    });
  }

  function renderEventLog(state) {
    var list = byId('event-log-list');
    if (!list) return;
    var entries = state.eventLog || [];
    list.innerHTML = entries.map(function (item) {
      return '<div class="log-entry ' + (item.type || 'normal') + '">' +
        '<span class="log-date">[' + DG.Utils.escapeHtml(item.date) + ']</span>' +
        DG.Utils.escapeHtml(item.text) +
        '</div>';
    }).join('');
    var drawer = byId('event-log-drawer');
    var badge = byId('mobile-log-badge');
    if (drawer && badge) {
      var seenAttr = drawer.getAttribute('data-seen-count');
      if (seenAttr === null) {
        drawer.setAttribute('data-seen-count', String(entries.length));
      } else if (drawer.classList.contains('mobile-open')) {
        drawer.setAttribute('data-seen-count', String(entries.length));
        badge.classList.add('hidden');
      } else {
        var unread = Math.max(0, entries.length - Number(seenAttr || 0));
        if (unread > 0) {
          badge.textContent = unread > 9 ? '9+' : String(unread);
          badge.classList.remove('hidden');
        } else {
          badge.classList.add('hidden');
        }
      }
    }
  }

  function renderNearbyHud(state) {
    var nearbyCastle = DG.World.getCastleAtTile(state.world, state.party.tileX, state.party.tileY);
    var nearbyPoi = !nearbyCastle ? DG.World.getPoiAtTile(state.world, state.party.tileX, state.party.tileY) : null;
    var domainHouse = DG.World.getHouseForTile(state, state.party.tileX, state.party.tileY);
    var domainKingdom = DG.World.getKingdomForTile(state, state.party.tileX, state.party.tileY);
    var domainTag = domainKingdom
      ? ' • ' + domainKingdom.shortName + (domainHouse ? ' (Дім «' + domainHouse.name + '»)' : '')
      : '';
    var btnOpen = byId('btn-open-nearby-castle');
    var statusText = byId('party-status-text');

    var btnCamp = byId('btn-toggle-camp');
    var isCamping = Boolean(state.party && state.party.camping);
    if (btnCamp) {
      btnCamp.classList.toggle('camping-active', isCamping);
      btnCamp.innerHTML = uiIconHtml(isCamping ? 'assets/item_fire_pot.png' : 'assets/ui/ui_camp_tent.png', isCamping ? '✦' : '▲', 'ui-btn-icon') + (isCamping ? 'Згорнути табір' : 'Табір / Полювання') + ' <kbd class="map-kbd">C</kbd>';
      btnCamp.disabled = Boolean(state.party && state.party.escortRoamingId);
    }
    var mnavCamp = byId('mnav-camp');
    if (mnavCamp) {
      mnavCamp.classList.toggle('active', isCamping);
      var mnavLbl = mnavCamp.querySelector('.mnav-label');
      if (mnavLbl) mnavLbl.textContent = isCamping ? 'У таборі' : 'Табір';
    }

    var btnWildHunt = byId('btn-wild-hunt');
    if (btnWildHunt) {
      var showHunt = state.originId === 'werewolf' && !(state.party && state.party.escortRoamingId);
      btnWildHunt.classList.toggle('hidden', !showHunt);
    }
    var btnWitchBrew = byId('btn-witch-brew');
    if (btnWitchBrew) {
      btnWitchBrew.classList.toggle('hidden', state.originId !== 'witch');
    }
    var btnAwakenGrove = byId('btn-awaken-grove');
    if (btnAwakenGrove) {
      var curTileG = DG.World.getTile(state.world, state.party.tileX, state.party.tileY);
      var showGrove = state.originId === 'leshy' && curTileG === 'FOREST';
      btnAwakenGrove.classList.toggle('hidden', !showGrove);
    }

    if (state.party.pursuitTargetId) {
      var pTarget = (state.world.roamingParties || []).find(function (rp) { return rp.id === state.party.pursuitTargetId; });
      if (pTarget) {
        statusText.textContent = '◎ Переслідування: ' + pTarget.name + domainTag;
        btnOpen.classList.add('hidden');
        return;
      }
    }

    if (state.party.path && state.party.path.length > 0) {
      var est = DG.World.estimateTrip(state.world, [{ x: state.party.tileX, y: state.party.tileY }].concat(state.party.path));
      statusText.textContent = 'Загін у поході — залишилося ~' + est.days + ' дн. (-' + est.food + ' їжі)' + domainTag;
      btnOpen.classList.add('hidden');
    } else if (nearbyCastle) {
      statusText.textContent = nearbyCastle.isPlayer
        ? 'Загін у Родовому Замку (' + nearbyCastle.name + ')'
        : 'Загін біля: ' + nearbyCastle.name + domainTag;
      btnOpen.textContent = 'Увійти: ' + nearbyCastle.name;
      btnOpen.classList.remove('hidden');
    } else if (nearbyPoi) {
      var pType = DG.Data.POI_TYPES[nearbyPoi.type] || { label: 'Локація' };
      statusText.textContent = 'Локація: ' + nearbyPoi.name + ' (' + pType.label + ')' + domainTag;
      btnOpen.textContent = 'Увійти: ' + nearbyPoi.name;
      btnOpen.classList.remove('hidden');
    } else {
      var tId = DG.World.getTile(state.world, state.party.tileX, state.party.tileY);
      var tInfo = DG.Data.TERRAIN[tId] || DG.Data.TERRAIN.PLAINS;
      if (isCamping) {
        var goodH = DG.World.isGoodHuntingTile && DG.World.isGoodHuntingTile(state.world, state.party.tileX, state.party.tileY);
        var isForestL = state.originId === 'leshy' && tId === 'FOREST';
        var campGainStr = state.originId === 'vampire'
          ? (goodH ? 'Нічне полювання: +4–7 Крові/д, лікування x2' : 'Полювання: +2–4 Крові/д, лікування x2')
          : (isForestL ? '❧ Лісовий привал: 0 витрат їжі, лікування x2' : (goodH ? 'Полювання: +3–5 їжі/д, лікування x2' : 'Фураж: +1–2 їжі/д, лікування x2'));
        statusText.textContent = '⚑ Табір (' + tInfo.name + ') • ' + campGainStr + domainTag;
      } else {
        var extraStatus = '';
        if (state.party.forestStealthed) extraStatus += ' • ❧ Невидимість у лісі';
        if (state.originId === 'cursed_knight' && (state.party.daysSinceBattle || 0) >= 5) {
          extraStatus += ' • ⚑ Голод лат (' + state.party.daysSinceBattle + '/7 дн.)';
        }
        statusText.textContent = 'Стоянка: ' + tInfo.name + extraStatus + domainTag;
      }
      btnOpen.classList.add('hidden');
    }
  }

  function renderOriginBaseBody(state) {
    if (!DG.Stronghold) return '';
    var bOrder = ['smithy', 'training', 'maester', 'crypt'];
    var usesBlood = state.originId === 'vampire';
    var baseType = DG.Stronghold.getBaseType ? DG.Stronghold.getBaseType(state) : 'castle';

    var cardsHtml = bOrder.map(function (bKey) {
      var bDef = (DG.Stronghold.getBuildingDef ? DG.Stronghold.getBuildingDef(state, bKey) : null) || DG.Stronghold.BUILDINGS[bKey];
      var curLvl = DG.Stronghold.getBuildingLevel(state, bKey);
      var nextCost = curLvl < 3 ? bDef.costs[curLvl + 1] : null;
      var goldNeed = nextCost ? DG.Stronghold.getDiscountedGoldCost(state, nextCost.gold) : 0;
      var canUpg = nextCost && state.resources.gold >= goldNeed && (usesBlood || state.resources.food >= nextCost.food);
      return '<div class="building-card">' +
        '<div>' +
          '<div class="building-head">' +
            '<h3 style="margin:0;font-size:15px;">' + renderBuildingIconHtml(bKey, bDef.icon) + DG.Utils.escapeHtml(bDef.name) + '</h3>' +
            '<span class="building-lvl-badge">Рівень ' + curLvl + '/3</span>' +
          '</div>' +
          '<p style="font-size:12px;margin:5px 0;">' + DG.Utils.escapeHtml(bDef.desc) + '</p>' +
          '<div style="font-size:11.5px;color:#4f3c28;font-weight:700;">' + DG.Utils.escapeHtml(bDef.levels[curLvl - 1]) + '</div>' +
        '</div>' +
        (nextCost
          ? '<button class="btn-parchment btn-upgrade-building" data-bkey="' + bKey + '" ' + (canUpg ? '' : 'disabled') + '>Покращити до ' + (curLvl + 1) + ' рів. (' + goldNeed + ' зол.' + (usesBlood ? '' : (', ' + nextCost.food + ' їжі')) + ')</button>'
          : '<div class="pill-dark good" style="text-align:center;">✓ Максимальний рівень</div>') +
      '</div>';
    }).join('');

    var originBannerHtml = '';
    if (baseType === 'mercenary_camp') {
      var wg = DG.Stronghold.getCampTavernWeeklyGold ? DG.Stronghold.getCampTavernWeeklyGold(state) : 45;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #b58932;">' +
        '<strong>▲ Бонус Табору Вільних Мечів:</strong> Польова корчма приносить <strong>+' + wg + ' золота щотижня</strong>, найм рекрутів дешевший на <strong>-20%</strong>, а Побратими мають <strong>+50%</strong> бойового бонусу поруч.' +
      '</div>';
    } else if (baseType === 'necropolis') {
      var fCost = DG.Stronghold.getDiscountedGoldCost(state, 95);
      var canFlesh = state.resources.gold >= fCost;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #7f52c4;">' +
        '<h3 style="margin-top:0;">† Яма Плоті Некрополя</h3>' +
        '<p style="font-size:12px;margin-bottom:8px;">Зшивайте нових покірних мерців із трупів та чорного металу (' + fCost + ' зол., 0 утримання). Ліміт строю: <strong>14</strong>, резерву: <strong>12</strong>.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn-iron btn-stitch-zombie" data-zrole="sword" ' + (canFlesh ? '' : 'disabled') + '>‡ Зшити Зомбі-мечника (' + fCost + ' зол.)</button>' +
          '<button class="btn-iron btn-stitch-zombie" data-zrole="archer" ' + (canFlesh ? '' : 'disabled') + '>† Зшити Зомбі-лучника (' + fCost + ' зол.)</button>' +
          '<button class="btn-parchment btn-stitch-zombie" data-zrole="knight" ' + (canFlesh ? '' : 'disabled') + '>◈ Зшити Лицаря-Мерця (' + fCost + ' зол.)</button>' +
        '</div>' +
      '</div>';
    } else if (baseType === 'crimson_manor') {
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #a82034;">' +
        '<strong>◆ Привілеї Багряного Маєтку:</strong> +6 до Інтриг у Таємній Раді, а в Темниці з\'явилась дія «Випити кров бранця» для миттєвого поповнення Крові.' +
      '</div>';
    } else if (baseType === 'wolf_sanctuary') {
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #598245;">' +
        '<strong>♞ Тотем Первісного Вовка:</strong> Древнє Капище в Хащах приховує слід Зграї від Інквізиції, а швидкість у лісах і горах вища на <strong>+35%</strong>.' +
      '</div>';
    } else if (baseType === 'swamp_hut') {
      var wBrewCnt = (state.resources && state.resources.witchBrew) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #b868e8;">' +
        '<h3 style="margin-top:0;">✧ Котли Зіллєваріння Трясовини</h3>' +
        '<p style="font-size:12px;margin-bottom:8px;">Переробляйте інгредієнти («Відьомське вариво»: <strong>' + wBrewCnt + '</strong>) або трофеї монстрів на потужні еліксири й прокляті отрути!</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn-parchment btn-witch-brew-action" data-bmode="elixir">✧ Зварити Відьомський еліксир</button>' +
          '<button class="btn-crimson btn-witch-brew-action" data-bmode="poison">† Зварити Прокляту отруту</button>' +
        '</div>' +
      '</div>';
    } else if (baseType === 'dawn_bastion') {
      var relPct = DG.Stronghold.getReliquaryUndeadBonus ? Math.round(DG.Stronghold.getReliquaryUndeadBonus(state) * 100) : 10;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #88c4f0;">' +
        '<strong>☩ Релікварій Святих і Срібна Майстерня:</strong> Загін завдає <strong>+' + relPct + '%</strong> шкоди нежиті, вампірам і вовкулакам, Інквізиція ніколи не атакує вас, а срібна зброя у кузні дешевша на <strong>-35%</strong>.' +
      '</div>';
    } else if (baseType === 'black_citadel') {
      var dHunger = (state.party && state.party.daysSinceBattle) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #d9534f;">' +
        '<strong>⚑ Арена Кривавих Жертв Чорної Цитаделі:</strong> Без бою понад 7 днів прокляті лати пожирають здоров\'я (зараз: <strong>' + dHunger + '/7 дн.</strong>). Страта полоненого лорда в Темниці назавжди підсилює вашого Лицаря!' +
      '</div>';
    } else if (baseType === 'sacred_grove') {
      var groves = state.awakenedGroves || [];
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #5eb868;">' +
        '<h3 style="margin-top:0;">❧ Священні Гаї Пущі (' + groves.length + '/6)</h3>' +
        '<p style="font-size:12px;margin-bottom:6px;">Кожен пробуджений гай приносить <strong>+28 золота</strong> і <strong>+12 їжі</strong> щотижня. На лісовому привалі витрата їжі = 0.</p>' +
        '<button id="btn-base-awaken-grove" class="btn-parchment" ' + (state.resources.gold < 120 ? 'disabled' : '') + '>❧ Пробудити гай на поточній клітинці (120 зол.)</button>' +
      '</div>';
    } else if (baseType === 'plague_tower') {
      var vivList = state.vivarium || [];
      var vivHtml = vivList.length
        ? '<select id="vivarium-spec-select" style="padding:4px 6px;margin-right:6px;">' +
            vivList.map(function (sp) { return '<option value="' + sp.id + '">' + DG.Utils.escapeHtml(sp.name) + ' (' + sp.kind + ')</option>'; }).join('') +
          '</select>' +
          '<select id="vivarium-fighter-select" style="padding:4px 6px;margin-right:6px;">' +
            (state.roster || []).map(function (ft) { return '<option value="' + ft.id + '">' + DG.Utils.escapeHtml(ft.name) + '</option>'; }).join('') +
          '</select>' +
          '<button id="btn-extract-mutagen" class="btn-parchment">✧ Видобути постійний мутаген</button>'
        : '<span class="muted-note">Віварій порожній — перемагайте нежить і монстрів для захоплення піддослідних.</span>';
      var stimCost = DG.Stronghold.getDiscountedGoldCost(state, 30);
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #58c98f;">' +
        '<h3 style="margin-top:0;">✧ Алхімічний Цех і Віварій Мутагенів</h3>' +
        '<p style="font-size:12px;margin-bottom:6px;">Витратники коштують <strong>-50%</strong> і сильніші на <strong>+25%</strong>; травми лікуються у 3x швидше й дешевше.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<button class="btn-iron btn-craft-alch" data-aid="alchemical_stim" ' + (state.resources.gold < stimCost ? 'disabled' : '') + '>✧ Зварити Алхімічний стимулятор (' + stimCost + ' зол.)</button>' +
          '<button class="btn-iron btn-craft-alch" data-aid="plague_vial" ' + (state.resources.gold < stimCost ? 'disabled' : '') + '>◆ Зварити Чумну склянку (' + stimCost + ' зол.)</button>' +
        '</div>' +
        '<div>' + vivHtml + '</div>' +
      '</div>';
    } else if (baseType === 'longhouse') {
      var meadCnt = (state.resources && state.resources.mead) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #e69848;">' +
        '<strong>† Зала Воїнів і Вогнище Скальдів:</strong> Імунітет до зимових штрафів швидкості й втоми, бонус моралі й криту проти переважаючого ворога, <strong>-25%</strong> до найму воїнів. Медовухи в обозі: <strong>' + meadCnt + '</strong>.' +
      '</div>';
    }

    var smithyLvl = DG.Stronghold.getBuildingLevel(state, 'smithy');
    var killPct = DG.Stronghold.getRelicBonusPercent(state);
    var hasRelicSword = (state.dynasty.relics || []).some(function (r) { return r.kind === 'sword'; });
    var hasRelicArmor = (state.dynasty.relics || []).some(function (r) { return r.kind === 'armor'; });

    var recipesHtml = DG.Stronghold.SMITHY_RECIPES.map(function (rec) {
      var it = DG.Data.ITEMS[rec.itemId];
      if (!it) return '';
      var locked = smithyLvl < rec.reqLevel;
      var gC = DG.Stronghold.getDiscountedGoldCost(state, rec.gold);
      if (baseType === 'dawn_bastion' && (rec.itemId === 'silver_sword' || rec.itemId === 'silver_crossbow')) {
        gC = Math.max(40, Math.round(gC * 0.65));
      }
      var canCraft = !locked && state.resources.gold >= gC && (usesBlood || state.resources.food >= rec.food);
      return '<div class="smithy-recipe-row">' +
        '<span><strong>' + DG.Utils.escapeHtml(it.name) + '</strong> <small>(T' + it.tier + ')</small></span>' +
        '<button class="btn-tiny btn-craft-smithy" data-item-id="' + rec.itemId + '" ' + (canCraft ? '' : 'disabled') + '>' +
          (locked ? ('Кузня ' + rec.reqLevel + 'р.') : (gC + ' зол.' + (usesBlood ? '' : (', ' + rec.food + ' їжі')))) +
        '</button>' +
      '</div>';
    }).join('');

    var temperList = DG.Stronghold.getTemperableArmoryItems(state).slice(0, 6);
    var temperHtml = temperList.length
      ? temperList.map(function (tp) {
          var tG = DG.Stronghold.getDiscountedGoldCost(state, tp.gold);
          return '<div class="smithy-recipe-row">' +
            '<span>' + DG.Utils.escapeHtml(tp.source.name) + ' → <strong>' + DG.Utils.escapeHtml(tp.target.name) + '</strong></span>' +
            '<button class="btn-tiny btn-temper-item" data-arm-idx="' + tp.idx + '" ' + (state.resources.gold >= tG ? '' : 'disabled') + '>Покращити (' + tG + ' зол.)</button>' +
          '</div>';
        }).join('')
      : '<p class="muted-note">В обозі немає спорядження для гартування.</p>';

    var trophies = state.trophies || {};
    var attachDefs = DG.Data.ARMOR_ATTACHMENTS || {};
    var trophyDefs = DG.Data.TROPHIES || {};
    var trophyStockTxt = Object.keys(trophyDefs).map(function (tid) {
      return trophyDefs[tid].name + ': <strong>' + (trophies[tid] || 0) + '</strong>';
    }).join(' • ');
    var attachHtml =
      '<div style="font-size:11.5px;margin-bottom:6px;">Трофеї чудовиськ: ' + trophyStockTxt + '</div>' +
      '<select id="trophy-fighter-select" style="width:100%;padding:4px 6px;margin-bottom:6px;">' +
        (state.roster || []).map(function (ft) {
          var curA = ft.armorAttachment && attachDefs[ft.armorAttachment] ? (' [' + attachDefs[ft.armorAttachment].name + ']') : '';
          return '<option value="' + ft.id + '">' + DG.Utils.escapeHtml(ft.name + curA) + '</option>';
        }).join('') +
      '</select>' +
      Object.keys(attachDefs).map(function (aid) {
        var at = attachDefs[aid];
        var aG = DG.Stronghold.getDiscountedGoldCost(state, at.gold);
        var hasTrophy = (trophies[at.trophyId] || 0) >= 1 && state.resources.gold >= aG;
        var tName = trophyDefs[at.trophyId] ? trophyDefs[at.trophyId].name : at.trophyId;
        return '<div class="smithy-recipe-row">' +
          '<span><strong>' + DG.Utils.escapeHtml(at.name) + '</strong> <small>(' + DG.Utils.escapeHtml(at.desc) + ')</small></span>' +
          '<button class="btn-tiny btn-attach-trophy" data-attach-id="' + aid + '" ' + (hasTrophy ? '' : 'disabled') + '>' + DG.Utils.escapeHtml(tName) + ' + ' + aG + ' зол.</button>' +
        '</div>';
      }).join('');

    var injuredFighters = [];
    (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).forEach(function (ft) {
      (ft.injuries || []).forEach(function (iid) {
        var injDef = DG.Data.PERMANENT_INJURIES[iid];
        if (injDef) injuredFighters.push({ fighter: ft, injury: injDef });
      });
    });
    var healableInfected = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).filter(function (ft) {
      return ft && ft.infection && ft.infection.type;
    });
    var cureCost = DG.Stronghold.getInjuryCureCost(state);
    var curseCost = DG.Stronghold.getCurseCureCost ? DG.Stronghold.getCurseCureCost(state) : { gold: 150, food: 10 };
    var curseCureHtml = healableInfected.length
      ? '<div style="margin-top:8px;padding-top:6px;border-top:1px dashed #6b4e24;">' +
          '<div style="font-size:12px;font-weight:700;color:#821c1c;margin-bottom:4px;">◆ Очищення крові (Лікування зараження до перетворення):</div>' +
          healableInfected.map(function (ft) {
            var dName = ft.infection.type === 'sanguis_noctis' ? 'Багряна Чума' : 'Звірина Кров';
            var canCC = state.resources.gold >= curseCost.gold && (usesBlood || state.resources.food >= curseCost.food);
            return '<div class="smithy-recipe-row">' +
              '<span><strong>' + DG.Utils.escapeHtml(ft.name) + '</strong>: ' + dName + ' (залиш. ' + ft.infection.daysLeft + ' дн.)</span>' +
              '<button class="btn-tiny btn-cure-curse" data-fid="' + ft.id + '" ' + (canCC ? '' : 'disabled') + '>Очистити (' + curseCost.gold + ' зол.' + (usesBlood ? '' : (', ' + curseCost.food + ' їжі')) + ')</button>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';
    var maesterHtml = (injuredFighters.length
      ? injuredFighters.map(function (entry) {
          var canC = state.resources.gold >= cureCost.gold && (usesBlood || state.resources.food >= cureCost.food);
          return '<div class="smithy-recipe-row">' +
            '<span><strong>' + DG.Utils.escapeHtml(entry.fighter.name) + '</strong>: ✚ ' + DG.Utils.escapeHtml(entry.injury.name) + '</span>' +
            '<button class="btn-tiny btn-cure-injury" data-fid="' + entry.fighter.id + '" data-iid="' + entry.injury.id + '" ' + (canC ? '' : 'disabled') + '>Зцілити (' + cureCost.gold + ' зол.)</button>' +
          '</div>';
        }).join('')
      : '<p class="muted-note">Усі воїни загону здорові й не мають важких травм.</p>') + curseCureHtml;

    var cryptInfo = DG.Stronghold.getCryptMoraleBonus(state);
    var cryptRowsHtml = (state.chronicle && state.chronicle.length)
      ? state.chronicle.map(function (c, idx) {
          return '<div class="crypt-ancestor-row">' +
            '<canvas class="crypt-shield-canvas" data-idx="' + idx + '" width="28" height="32"></canvas>' +
            '<div style="flex:1;"><strong>' + DG.Utils.escapeHtml(c.name) + '</strong> (' + c.reignStart + '–' + c.reignEnd + ' рр.) • Слава: <strong>' + (c.fameAtDeath || 0) + '</strong></div>' +
          '</div>';
        }).join('')
      : '<p class="muted-note">У склепі ще немає поховань правителів. Слава майбутніх поколінь наповнить Залу Слави.</p>';

    var smithyName = (DG.Stronghold.getBuildingDef ? DG.Stronghold.getBuildingDef(state, 'smithy') : DG.Stronghold.BUILDINGS.smithy).name;
    var maesterName = (DG.Stronghold.getBuildingDef ? DG.Stronghold.getBuildingDef(state, 'maester') : DG.Stronghold.BUILDINGS.maester).name;
    var cryptName = (DG.Stronghold.getBuildingDef ? DG.Stronghold.getBuildingDef(state, 'crypt') : DG.Stronghold.BUILDINGS.crypt).name;

    var crusadeHtml = (state.crusade && state.crusade.active)
      ? '<div class="church-ban-banner" style="margin-bottom:10px;"><strong>☩ ХРЕСТОВИЙ ПОХІД ІНКВІЗИЦІЇ!</strong> Викрито темну природу — каральні загони переслідують вас (Розбито загонів: <strong>' + (state.crusade.squadsDefeated || 0) + '/' + (state.crusade.targetDefeats || 3) + '</strong>).</div>'
      : '';
    var darkVisHtml = (Array.isArray(state.darkVisitors) && state.darkVisitors.length)
      ? '<div class="parchment-card" style="margin-top:10px;border-color:#5b2e8a;">' +
          '<h3>● Темні союзники біля воріт (' + state.darkVisitors.length + ')</h3>' +
          '<p style="font-size:11.5px;">Ваша слава в світі темряви привабила вигнанців і хижаків ночі.</p>' +
          state.darkVisitors.map(function (vis) {
            return '<div class="smithy-recipe-row">' +
              '<span><strong>' + DG.Utils.escapeHtml(vis.name) + '</strong> <small>(' + DG.Utils.escapeHtml(vis.kindLabel || vis.role) + ', рів. ' + (vis.level || 2) + ')</small></span>' +
              '<button class="btn-tiny btn-recruit-dark-visitor" data-vid="' + DG.Utils.escapeHtml(vis.id) + '" ' + ((state.resources.gold || 0) < (vis.cost || 0) ? 'disabled' : '') + '>' + (vis.cost > 0 ? ('Прийняти (' + vis.cost + ' зол.)') : 'Прийняти безкоштовно') + '</button>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';

    return crusadeHtml + originBannerHtml +
      '<div class="stronghold-grid">' + cardsHtml + '</div>' +
      darkVisHtml +
      '<div class="parchment-grid">' +
        '<div class="parchment-card">' +
          '<h3>◈ ' + DG.Utils.escapeHtml(smithyName) + ' (Крафт і Реліквії)</h3>' +
          '<div style="font-size:12px;margin-bottom:6px;">Вбито ворогів в історії роду: <strong>' + (state.dynasty.totalKills || 0) + '</strong> (бонус Реліквій: <strong style="color:#6b1818;">+' + killPct + '%</strong>)</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<button id="btn-forge-relic-sword" class="btn-parchment" ' + (smithyLvl < 3 || hasRelicSword || state.resources.gold < 350 || (!usesBlood && state.resources.food < 40) ? 'disabled' : '') + '>' +
              (hasRelicSword ? '✓ Спадковий Меч викувано' : 'Викувати Спадковий Меч (Кузня 3р., 350 зол.)') +
            '</button>' +
            '<button id="btn-forge-relic-armor" class="btn-parchment" ' + (smithyLvl < 3 || hasRelicArmor || state.resources.gold < 350 || (!usesBlood && state.resources.food < 40) ? 'disabled' : '') + '>' +
              (hasRelicArmor ? '✓ Родові Лати викувано' : 'Викувати Родові Лати (Кузня 3р., 350 зол.)') +
            '</button>' +
          '</div>' +
          '<div class="smithy-recipes-grid">' + recipesHtml + '</div>' +
          '<h4 style="margin:10px 0 4px;">Гартування предметів в обозі</h4>' +
          temperHtml +
          '<h4 style="margin:10px 0 4px;">♞ Підшивки до броні з трофеїв</h4>' +
          attachHtml +
        '</div>' +
        '<div class="parchment-card">' +
          '<h3>✧ ' + DG.Utils.escapeHtml(maesterName) + '</h3>' +
          '<p>Щоденне загоювання бійців у таборі й резерві посилено на <strong>+' + DG.Stronghold.getMaesterDailyHealBonus(state) + ' HP/день</strong>.</p>' +
          maesterHtml +
          '<h3 style="margin-top:12px;">◈ ' + DG.Utils.escapeHtml(cryptName) + '</h3>' +
          '<p>Предків у склепі: <strong>' + cryptInfo.ancestorCount + '</strong> (заг. Слава: <strong>' + cryptInfo.totalAncestorFame + '</strong>) → Бонус бойового духу в бою: <strong>+' + cryptInfo.resolveBonus + ' Рішучості</strong>' + (cryptInfo.startingMoraleLevel === 4 ? ' <span class="pill-dark good">Стартова Мораль: Впевнений!</span>' : '') + '</p>' +
          '<div class="crypt-ancestor-list">' + cryptRowsHtml + '</div>' +
        '</div>' +
      '</div>';
  }

  function renderOriginDungeonBody(state) {
    var lord = state.characters[state.dynasty.currentLordId];
    var prisList = state.dungeon || [];
    var isVampManor = (DG.Stronghold && DG.Stronghold.getBaseType && DG.Stronghold.getBaseType(state) === 'crimson_manor');
    return '<div class="parchment-card">' +
      '<h3>' + (isVampManor ? '◆ Багряна Темниця' : '◆ Темниця') + ' (' + prisList.length + ')</h3>' +
      '<p>Захоплені в боях ворожі лорди й командири чекають вашого вироку.' + (isVampManor ? ' У Багряному Маєтку ви можете висушити бранця заради +Крові!' : ' За викуп можна виторгувати золото або ціле село!') + '</p>' +
      (prisList.length === 0
        ? '<p class="muted-note">Темниця порожня. Беріть ворожих командирів у полон після перемог над арміями Домів.</p>'
        : prisList.map(function (pr) {
            var lordBon = Math.round(((lord && lord.ransomBonus) || 0) * 100);
            var ransomEst = Math.round((pr.ransomGold || 160) * 1.35 * (1 + ((lord && lord.ransomBonus) || 0)));
            var hasVillage = (state.world.pois || []).some(function (v) { return v.type === 'village' && v.houseId === pr.houseId; });
            return '<div class="dungeon-card">' +
              '<div><strong>' + DG.Utils.escapeHtml(pr.name) + '</strong> • Дім «' + DG.Utils.escapeHtml(pr.houseName) + '» (у полоні з ' + (pr.capturedYear || state.date.year) + ' р.)</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                '<button class="btn-parchment btn-dungeon-act" data-pid="' + pr.id + '" data-act="ransom">Викуп (+' + ransomEst + ' зол.' + (lordBon ? ', +' + lordBon + '%' : '') + ')</button>' +
                '<button class="btn-parchment btn-dungeon-act" data-pid="' + pr.id + '" data-act="peace_treaty">✦ Мирний договір</button>' +
                (isVampManor ? '<button class="btn-crimson btn-dungeon-act" data-pid="' + pr.id + '" data-act="drain_blood">◆ Випити кров (+Кров)</button>' : '') +
                '<button class="btn-iron btn-dungeon-act" data-pid="' + pr.id + '" data-act="demand_village">' + (hasVillage ? 'Забрати село' : 'Зректися претензій (+35 Слави)') + '</button>' +
                '<button class="btn-crimson btn-dungeon-act" data-pid="' + pr.id + '" data-act="execute">Стратити (+45 Слави)</button>' +
              '</div>' +
            '</div>';
          }).join('')) +
    '</div>';
  }

  function bindOriginBaseHandlers(container, state, refreshFn) {
    container.querySelectorAll('.crypt-shield-canvas').forEach(function (cnv) {
      var cctx = cnv.getContext('2d');
      cctx.clearRect(0, 0, cnv.width, cnv.height);
      if (state.dynasty && state.dynasty.heraldry) {
        DG.Heraldry.drawShield(cctx, 14, 2, 24, state.dynasty.heraldry);
      }
    });
    container.querySelectorAll('.btn-upgrade-building').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.upgradeBuilding(state, btn.getAttribute('data-bkey'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-stitch-zombie').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.stitchFleshZombie(state, btn.getAttribute('data-zrole'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-craft-smithy').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.craftSmithyItem(state, btn.getAttribute('data-item-id'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-temper-item').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.temperArmoryItem(state, Number(btn.getAttribute('data-arm-idx')));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    var bRelSw = byId('btn-forge-relic-sword');
    if (bRelSw) bRelSw.onclick = function () {
      var res = DG.Stronghold.forgeDynastyRelic(state, 'sword');
      DG.Utils.showToast(res.message);
      if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
    };
    var bRelAr = byId('btn-forge-relic-armor');
    if (bRelAr) bRelAr.onclick = function () {
      var res = DG.Stronghold.forgeDynastyRelic(state, 'armor');
      DG.Utils.showToast(res.message);
      if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
    };
    container.querySelectorAll('.btn-cure-injury').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.healPermanentInjury(state, btn.getAttribute('data-fid'), btn.getAttribute('data-iid'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-cure-curse').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.cureCurse(state, btn.getAttribute('data-fid'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-dungeon-act').forEach(function (btn) {
      btn.onclick = function () {
        var pid = btn.getAttribute('data-pid');
        var act = btn.getAttribute('data-act');
        var res = act === 'drain_blood'
          ? DG.Stronghold.drainPrisonerBlood(state, pid)
          : DG.Stronghold.resolveDungeonPrisoner(state, pid, act);
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-recruit-dark-visitor').forEach(function (btn) {
      btn.onclick = function () {
        if (!DG.Stronghold || !DG.Stronghold.recruitDarkVisitor) return;
        var res = DG.Stronghold.recruitDarkVisitor(state, btn.getAttribute('data-vid'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    container.querySelectorAll('.btn-attach-trophy').forEach(function (btn) {
      btn.onclick = function () {
        var selF = byId('trophy-fighter-select');
        var fid = selF ? selF.value : (state.roster[0] && state.roster[0].id);
        if (!fid) return;
        var res = DG.Stronghold.attachTrophyToFighterArmor(state, fid, btn.getAttribute('data-attach-id'));
        DG.Utils.showToast(res.message);
        if (res.ok) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn();
        }
      };
    });
    container.querySelectorAll('.btn-witch-brew-action').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.brewWitchConcoction(state, btn.getAttribute('data-bmode'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    var bBaseGrove = byId('btn-base-awaken-grove');
    if (bBaseGrove) bBaseGrove.onclick = function () {
      var res = DG.Stronghold.awakenForestGrove(state);
      DG.Utils.showToast(res.message);
      if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
    };
    container.querySelectorAll('.btn-craft-alch').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.craftAlchemicalStim(state, btn.getAttribute('data-aid'));
        DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
    });
    var bExtractMut = byId('btn-extract-mutagen');
    if (bExtractMut) bExtractMut.onclick = function () {
      var sSel = byId('vivarium-spec-select');
      var fSel = byId('vivarium-fighter-select');
      if (!sSel || !fSel) return;
      var res = DG.Stronghold.extractVivariumMutagen(state, sSel.value, fSel.value);
      DG.Utils.showToast(res.message);
      if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
    };
  }

  function openCastleModal(state, castle, defaultTab) {
    var house = state.houses.find(function (h) { return h.id === castle.houseId; });
    if (!house) return;
    if (state.party && Math.abs(state.party.tileX - castle.x) <= 2 && Math.abs(state.party.tileY - castle.y) <= 2) {
      if (DG.Storage && typeof DG.Storage.saveAuto === 'function') {
        DG.Storage.saveAuto(state, 'enter_castle');
      }
    }
    activeCastleTab = defaultTab || (house.isPlayer ? 'court' : 'court');

    var container = byId('castle-modal-content');
    var shieldUrl = DG.Heraldry.renderShieldToDataURL(house.heraldry, 52);
    var kingdom = (state.kingdoms || []).find(function (k) { return k.id === house.kingdomId; });
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var castleRecPool = [];
    var castleSlavePool = [];

    var renderBody = function () {
      castleRecPool = [];
      castleSlavePool = [];
      var lord = state.characters[state.dynasty.currentLordId];
      var isPartyHere = Math.abs(state.party.tileX - castle.x) <= 2 && Math.abs(state.party.tileY - castle.y) <= 2;
      var tripEst = isPartyHere
        ? null
        : DG.World.estimateTrip(state.world, DG.World.findPath(state.world, { x: state.party.tileX, y: state.party.tileY }, { x: castle.x, y: castle.y }));

      var statusBadges = (house.isKing ? '<span class="pill-dark" style="background:rgba(182,140,56,0.28);">♛ Король</span>' : '') +
        (house.isAlly && !house.isPlayer ? '<span class="pill-dark good">Союз</span>' : '') +
        (house.isFeud ? '<span class="pill-dark bad">Кровна помста</span>' : '');

      var marchBtnHtml = !isPartyHere
        ? '<button id="act-march-here" class="btn-parchment" style="margin-left:auto;">Вирушити сюди (~' + (tripEst ? tripEst.days : '?') + ' дн.)</button>'
        : '';

      var headerHtml =
        renderEventBannerHtml('castle', castle.id || house.id) +
        '<div class="parchment-header">' +
          '<img src="' + shieldUrl + '" alt="Герб" style="width:52px;height:60px;" />' +
          '<div style="flex:1;">' +
            '<h2>' + DG.Utils.escapeHtml(castle.name) + ' ' + statusBadges + '</h2>' +
            '<div class="parchment-subtitle">' +
              DG.Utils.escapeHtml((house.titleType || 'Дім') + ' «' + house.name + '»') +
              (kingdom ? ' • ' + DG.Utils.escapeHtml(kingdom.name) : '') +
              ' • ' + DG.Utils.escapeHtml(house.motto) +
            '</div>' +
          '</div>' +
          marchBtnHtml +
        '</div>';

      function renderQuickSupplyBar(blocked) {
        if (!isPartyHere || blocked || castle.fallenToCrisis || house.isFeud) return '';
        if (!DG.Roster || typeof DG.Roster.getQuickSupplySummary !== 'function') return '';
        var qs = DG.Roster.getQuickSupplySummary(state, castle, house);
        if (!qs) return '';
        return '<div class="castle-quick-supply-bar" role="region" aria-label="Швидке постачання">' +
          '<div class="quick-supply-title">◈ Швидке постачання загону</div>' +
          '<div class="quick-supply-actions">' +
            '<button id="btn-qs-food" class="btn-tiny quick-supply-btn" ' + (qs.canBuyFood ? '' : 'disabled') + ' title="Поповнити провіант до повного 30-денного запасу">' +
              (qs.missingFood > 0 ? ('❧ Їжа +' + qs.missingFood + ' (' + qs.foodCost + ' зол.)') : ('✓ Їжа на ' + qs.currentFoodDays + ' дн.')) +
            '</button>' +
            '<button id="btn-qs-heal" class="btn-tiny quick-supply-btn" ' + (qs.canHeal ? '' : 'disabled') + ' title="Вилікувати всіх поранених бійців у замковому лазареті">' +
              (qs.woundedCount > 0 ? ('☩ Лазарет: ' + qs.woundedCount + ' бійц. (' + qs.healCost + ' зол.)') : '✓ Загін здоровий') +
            '</button>' +
            '<button id="btn-qs-junk" class="btn-tiny quick-supply-btn" ' + (qs.canSellJunk ? '' : 'disabled') + ' title="Продати всю здобич і мотлох зі зброярні одним кліком">' +
              (qs.junkCount > 0 ? ('◆ Продати трофеї ×' + qs.junkCount + ' (+' + qs.junkGold + ' зол.)') : '✓ Трофеїв немає') +
            '</button>' +
          '</div>' +
        '</div>';
      }

      function bindQuickSupplyHandlers() {
        var bQsFood = byId('btn-qs-food');
        if (bQsFood) bQsFood.onclick = function () {
          var res = DG.Roster.quickResupplyFood(state, castle, house);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };
        var bQsHeal = byId('btn-qs-heal');
        if (bQsHeal) bQsHeal.onclick = function () {
          var res = DG.Roster.quickHealWarband(state, castle, house);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };
        var bQsJunk = byId('btn-qs-junk');
        if (bQsJunk) bQsJunk.onclick = function () {
          var res = DG.Roster.sellJunkItems ? DG.Roster.sellJunkItems(state) : { ok: false, message: 'Немає трофеїв.' };
          if (res && res.message) DG.Utils.showToast(res.message);
          if (res && (res.ok || res.count > 0)) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };
      }

      if (house.isPlayer) {
        if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
        if (activeCastleTab !== 'court' && activeCastleTab !== 'stronghold' && activeCastleTab !== 'dungeon') {
          activeCastleTab = 'court';
        }
        var pTabsHtml =
          '<div class="parchment-tabs">' +
            '<button class="tab-btn ' + (activeCastleTab === 'court' ? 'active' : '') + '" data-tab="court">Двір і володіння</button>' +
            '<button class="tab-btn ' + (activeCastleTab === 'stronghold' ? 'active' : '') + '" data-tab="stronghold">♜ Родовий Замок</button>' +
            '<button class="tab-btn ' + (activeCastleTab === 'dungeon' ? 'active' : '') + '" data-tab="dungeon">◆ Темниця (' + ((state.dungeon || []).length) + ')</button>' +
          '</div>';

        var pBodyHtml = '';
        if (activeCastleTab === 'stronghold' && DG.Stronghold) {
          pBodyHtml = renderOriginBaseBody(state);
        } else if (activeCastleTab === 'dungeon') {
          pBodyHtml = renderOriginDungeonBody(state);
        } else {
          var kids = DG.Dynasty.getLivingChildren(state, lord.id);
          var trainableKids = kids.filter(function (c) { return c.age >= 6 && c.age <= 24; });
          var canTrain = state.dynasty.lastTrainYear !== state.date.year && trainableKids.length > 0 && state.resources.gold >= 60;
          var income = DG.Dynasty.getPlayerMonthlyIncome(state);
          var myVillages = (state.world.pois || []).filter(function (p) {
            return p.type === 'village' && p.houseId === house.id;
          });

          var villagesHtml = myVillages.map(function (v) {
            var vStat = v.underThreat
              ? '<span class="pill-dark bad">◆ Під загрозою набігу (' + v.threatMonthsLeft + ' міс.)</span>'
              : (v.raidedMonths > 0
                ? '<span class="pill-dark bad">Розграбовано (ще ' + v.raidedMonths + ' міс.)</span>'
                : '<span class="pill-dark good">+12 зол. / +6 їжі на міс.</span>');
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(72,56,37,0.2);">' +
              '<span><strong>' + DG.Utils.escapeHtml(v.name) + '</strong> ' + vStat + '</span>' +
              '<button class="btn-tiny btn-go-village" data-vx="' + v.x + '" data-vy="' + v.y + '" data-vid="' + v.id + '">' + (v.underThreat ? 'Захистити' : 'Вирушити') + '</button>' +
            '</div>';
          }).join('');

          var myCastles = (state.world.castles || []).filter(function (c) { return c.isPlayer; });
          var grantableFiefs = myVillages.map(function (v) { return { kind: 'village', id: v.id, label: 'Село: ' + v.name }; });
          if (myCastles.length > 1) {
            myCastles.forEach(function (mc) {
              if (mc.id !== castle.id) grantableFiefs.unshift({ kind: 'castle', id: mc.id, label: 'Замок: ' + mc.name });
            });
          }
          var vassalCands = DG.Dynasty.getLivingChildren(state, lord.id).filter(function (c) { return c.age >= 16; }).map(function (c) {
            return { kind: 'relative', id: c.id, label: c.name + ' (Родич, ' + c.age + ' р.)' };
          }).concat((state.roster || []).filter(function (f) { return !f.isLord; }).map(function (f) {
            return { kind: 'fighter', id: f.id, label: f.name + ' (Ветеран загону)' };
          }));
          var fiefCardHtml = (grantableFiefs.length && vassalCands.length)
            ? '<div class="parchment-card" style="margin-top:10px;">' +
                '<h3>§ Пожалувати фьєф васалу</h3>' +
                '<p style="font-size:11.5px;">Віддайте зайвий замок або село родичу чи заслуженому бійцю — постане васальний Дім (+22 зол./міс.).</p>' +
                '<select id="fief-target-select" style="width:100%;padding:4px;margin-bottom:5px;">' +
                  grantableFiefs.map(function (gf) { return '<option value="' + gf.kind + ':' + gf.id + '">' + DG.Utils.escapeHtml(gf.label) + '</option>'; }).join('') +
                '</select>' +
                '<select id="fief-cand-select" style="width:100%;padding:4px;margin-bottom:6px;">' +
                  vassalCands.map(function (vc) { return '<option value="' + vc.kind + ':' + vc.id + '">' + DG.Utils.escapeHtml(vc.label) + '</option>'; }).join('') +
                '</select>' +
                '<button id="act-grant-fief" class="btn-parchment">Пожалувати землю та створити васала</button>' +
              '</div>'
            : '';

          var isOwnFacActive = Boolean(state.playerFaction && state.playerFaction.active);
          var vassalList = (state.houses || []).filter(function (vh) { return vh.vassalToPlayer && !vh.isPlayer; });
          var vassalsCardHtml = (isOwnFacActive || house.isKing || vassalList.length)
            ? '<div class="parchment-card" style="margin-top:10px;">' +
                '<h3>♛ Управління Васалами Дому (' + vassalList.length + ')</h3>' +
                (vassalList.length === 0
                  ? '<p class="muted-note">У вас ще немає васалів. Відвідайте замок союзного чи ослабленого лорда в Дипломатії, щоб схилити його до васальної присяги, або пожалуйте фьєф нижче.</p>'
                  : vassalList.map(function (vh) {
                      var loy = vh.vassalLoyalty != null ? vh.vassalLoyalty : 70;
                      var dem = vh.vassalDemand ? ('<div style="color:#a32424;font-size:11px;">◆ ' + DG.Utils.escapeHtml(vh.vassalDemand.desc) + '</div>') : '';
                      return '<div style="padding:6px 0;border-bottom:1px solid rgba(72,56,37,0.2);">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                          '<span><strong>Дім «' + DG.Utils.escapeHtml(vh.name) + '»</strong> <span class="pill-dark ' + (loy <= 25 ? 'bad' : (loy >= 60 ? 'good' : '')) + '">Вірність: ' + loy + '/100</span></span>' +
                          '<span style="display:flex;gap:4px;">' +
                            '<button class="btn-tiny btn-pacify-vassal" data-hid="' + vh.id + '" data-act="gold_gift" ' + (state.resources.gold < 120 ? 'disabled' : '') + '>◈ Субсидія (120 зол.)</button>' +
                            '<button class="btn-tiny btn-pacify-vassal" data-hid="' + vh.id + '" data-act="grant_village" ' + (myVillages.length ? '' : 'disabled') + '>♜ Дати село</button>' +
                          '</span>' +
                        '</div>' + dem +
                      '</div>';
                    }).join('')) +
              '</div>'
            : '';

          var homeFoodQ = DG.Economy && DG.Economy.getSupplyFoodQuote ? DG.Economy.getSupplyFoodQuote(state, castle, 'home_castle', house) : { cost: 25, amount: 45, ok: isPartyHere && state.resources.gold >= 25, note: '' };
          pBodyHtml =
            '<div class="parchment-grid">' +
              '<div class="parchment-card">' +
                '<h3>Комори та скарбниця</h3>' +
                '<p>Щомісячний баланс: <strong>+' + income.netGold + ' зол.</strong> (замок +' + income.castleGold + ', села +' + income.villageGold +
                  (income.vassalTaxGold ? ', васали +' + income.vassalTaxGold : '') +
                  (income.crownTaxGold ? ', Корона +' + income.crownTaxGold : '') +
                  ', десятина -' + income.titheGold + '), їжа з сіл: <strong>+' + income.villageFood + '</strong>.</p>' +
                '<button id="act-buy-home-food" class="btn-parchment" ' + (!isPartyHere || !homeFoodQ.ok ? 'disabled' : '') + '>Купити ' + homeFoodQ.amount + ' їжі (' + homeFoodQ.cost + ' зол.' + (homeFoodQ.note || '') + ')</button>' +
                '<button id="act-levy-tax" class="btn-iron" style="margin-top:8px;">Надзвичайний податок (+65 зол., -10 Слави)</button>' +
                (!isOwnFacActive ? '<button id="act-proclaim-own-faction" class="btn-parchment" style="margin-top:8px;">♛ Проголосити власну Фракцію (+50 Слави)</button>' : '<div class="pill-dark good" style="margin-top:8px;display:inline-block;">♛ Незалежна Фракція «' + DG.Utils.escapeHtml(state.playerFaction.name || house.name) + '»</div>') +
                ((house.isKing || isOwnFacActive) ? '<button id="act-call-vassals" class="btn-parchment" style="margin-top:8px;" ' + (state.resources.gold < 45 ? 'disabled' : '') + '>⚑ Скликати знамена васалів (45 зол.)</button>' : '') +
              '</div>' +
              '<div class="parchment-card">' +
                '<h3>Володіння Дому (Села)</h3>' +
                '<p>Підвладні села приносять золото й провіант, але під час загроз потребують вашого захисту.</p>' +
                (villagesHtml || '<p class="muted-note">Немає підвладних сіл.</p>') +
              '</div>' +
              '<div class="parchment-card">' +
                '<h3>Бенкет і виховання</h3>' +
                '<p>Бенкет зміцнює здоров\'я та підвищує шанс народження спадкоємців на 6 міс. Для призначення опікуна дитині (6–16 р.) відкрийте також «Родовід».</p>' +
                (function () {
                  var usesBloodF = state.originId === 'vampire';
                  var feastDisabled = state.resources.gold < 70 || (!usesBloodF && state.resources.food < 15);
                  return '<button id="act-host-feast" class="btn-parchment" ' + (feastDisabled ? 'disabled' : '') + '>Влаштувати бенкет (70 зол.' + (usesBloodF ? ')' : ', 15 їжі)') + '</button>';
                })() +
                '<div style="display:flex;gap:8px;margin:8px 0;">' +
                  '<button id="act-rest-1m" class="btn-iron">Чекати 1 міс.</button>' +
                  '<button id="act-rest-6m" class="btn-iron">Чекати 6 міс.</button>' +
                '</div>' +
                (trainableKids.length === 0
                  ? '<p class="muted-note" style="color:#5c462e;">Немає дітей 6–24 р. для навчання.</p>'
                  : '<select id="train-heir-select" style="width:100%;padding:5px;margin-bottom:6px;">' +
                      trainableKids.map(function (k) {
                        return '<option value="' + k.id + '">' + DG.Utils.escapeHtml(k.name) + ' (' + k.age + ' р.)</option>';
                      }).join('') +
                    '</select>' +
                    '<button id="act-train-heir" class="btn-iron" ' + (canTrain ? '' : 'disabled') + '>Навчати дитину (60 зол.)</button>') +
              '</div>' +
            '</div>' +
            vassalsCardHtml +
            renderWorkshopsCard(state, castle.id, castle.name, true) +
            fiefCardHtml;
        }

        container.innerHTML = headerHtml + renderQuickSupplyBar(false) + pTabsHtml + pBodyHtml;
        bindQuickSupplyHandlers();

        container.querySelectorAll('.tab-btn').forEach(function (btn) {
          btn.addEventListener('click', function () {
            activeCastleTab = btn.getAttribute('data-tab');
            renderBody();
          });
        });

        bindOriginBaseHandlers(container, state, renderBody);

        var bMarchHome = byId('act-march-here');
        if (bMarchHome) bMarchHome.onclick = function () {
          closeModal('castle-modal');
          DG.Main.marchToTile(castle.x, castle.y, castle.id, null);
        };

        container.querySelectorAll('.btn-go-village').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var vx = Number(btn.getAttribute('data-vx'));
            var vy = Number(btn.getAttribute('data-vy'));
            var vid = btn.getAttribute('data-vid');
            closeModal('castle-modal');
            DG.Main.marchToTile(vx, vy, null, vid);
          });
        });

        var bFood = byId('act-buy-home-food');
        if (bFood) bFood.onclick = function () {
          var res = DG.Economy && DG.Economy.buySupplies ? DG.Economy.buySupplies(state, castle, 'home_castle', house) : { ok: false };
          if (res.message) DG.Utils.showToast(res.message);
          if (!res.ok) return;
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bLevy = byId('act-levy-tax');
        if (bLevy) bLevy.onclick = function () {
          var lvRes = DG.Dynasty.levyEmergencyTax(state);
          if (lvRes && lvRes.message) DG.Utils.showToast(lvRes.message);
          if (!lvRes || !lvRes.ok) return;
          flashSaved(DG.Storage.saveGame(state));
          renderAll(state);
          renderBody();
        };

        var bCallVas = byId('act-call-vassals');
        if (bCallVas) bCallVas.onclick = function () {
          var vRes = DG.Dynasty.callVassalBanners(state, castle.id);
          DG.Utils.showToast(vRes.msg);
          if (vRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        var bProclaimFac = byId('act-proclaim-own-faction');
        if (bProclaimFac && DG.Dynasty.proclaimOwnFaction) bProclaimFac.onclick = function () {
          var fRes = DG.Dynasty.proclaimOwnFaction(state);
          DG.Utils.showToast(fRes.message);
          if (fRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        container.querySelectorAll('.btn-pacify-vassal').forEach(function (btn) {
          btn.onclick = function () {
            if (!DG.Dynasty.pacifyVassal) return;
            var pRes = DG.Dynasty.pacifyVassal(state, btn.getAttribute('data-hid'), btn.getAttribute('data-act'));
            DG.Utils.showToast(pRes.message);
            if (pRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        var bGrantFief = byId('act-grant-fief');
        if (bGrantFief) bGrantFief.onclick = function () {
          var fVal = byId('fief-target-select') ? byId('fief-target-select').value : '';
          var cVal = byId('fief-cand-select') ? byId('fief-cand-select').value : '';
          var fp = fVal.split(':');
          var cp = cVal.split(':');
          if (fp.length < 2 || cp.length < 2) return;
          var gRes = DG.Dynasty.grantFiefToVassal(state, fp[0], fp[1], cp[1], cp[0]);
          DG.Utils.showToast(gRes.msg);
          if (gRes.ok) {
            if (DG.Renderer && DG.Renderer.invalidateBuffers) DG.Renderer.invalidateBuffers();
            DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody();
          }
        };

        bindEconomyHandlers(container, state, renderBody);

        var bFeast = byId('act-host-feast');
        if (bFeast) bFeast.onclick = function () {
          var fRes = DG.Dynasty.hostFeast(state, castle.name);
          if (fRes && fRes.message) DG.Utils.showToast(fRes.message);
          if (!fRes || !fRes.ok) return;
          flashSaved(DG.Storage.saveGame(state));
          renderAll(state);
          renderBody();
        };

        var bR1 = byId('act-rest-1m');
        if (bR1) bR1.onclick = function () {
          closeModal('castle-modal');
          DG.Main.advanceMonthsAndCheck(1);
        };
        var bR6 = byId('act-rest-6m');
        if (bR6) bR6.onclick = function () {
          closeModal('castle-modal');
          DG.Main.advanceMonthsAndCheck(6);
        };

        var bTrain = byId('act-train-heir');
        if (bTrain) bTrain.onclick = function () {
          var sel = byId('train-heir-select');
          var tRes = DG.Dynasty.trainHeirAtCourt(state, sel ? sel.value : null);
          if (tRes && tRes.message) DG.Utils.showToast(tRes.message);
          if (!tRes || !tRes.ok) return;
          flashSaved(DG.Storage.saveGame(state));
          renderAll(state);
          renderBody();
        };

        return;
      }

      // Іноземний Замок або Столиця Королівства
      var relLabel = DG.Utils.getRelationLabel(house.relation);
      var relSign = (house.relation > 0 ? '+' : '') + house.relation;
      var lordStats = DG.Dynasty.getEffectiveStats(lord);
      var houseHeirs = DG.Dynasty.getHouseHeirs(house);
      var houseVillages = (state.world.pois || []).filter(function (p) {
        return p.type === 'village' && p.houseId === house.id;
      });
      var curseCheck = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      var churchExposed = Boolean(isPartyHere && curseCheck.hasCursed && !curseCheck.disguised);
      if (churchExposed) {
        var todayCode = (state.date.year * 400) + (state.date.month * 31) + state.date.day;
        if (castle._lastChurchExposedDay !== todayCode) {
          castle._lastChurchExposedDay = todayCode;
          house.relation = DG.Utils.clamp((house.relation || 0) - 18, -100, 100);
          if (DG.World && DG.World.spawnInquisitorHunt) DG.World.spawnInquisitorHunt(state, castle);
          DG.Dynasty.addEventLog(state, '☩ Сторожа замку «' + castle.name + '» викрила проклятих у вашому загоні (-18 стос., вислано Інквізицію)!', 'danger');
        }
      }
      var churchBanBanner = churchExposed
        ? '<div class="church-ban-banner"><strong>☩ ЦЕРКВА ВИКРИЛА ПРОКЛЯТИХ У ВАШОМУ ЗАГОНІ!</strong><br/>Торгівля та найм у замку заблоковані, на полювання вислано Загін Інквізиції. Увімкніть <em>Плащ-маскування</em> [P] або тікайте!<br/><button class="btn-parchment btn-quick-disguise" style="margin-top:6px;">◈ Одягти Плащ-маскування зараз</button></div>'
        : '';
      var fallenBanner = castle.fallenToCrisis
        ? '<div class="church-ban-banner" style="margin-bottom:8px;"><strong>♜ ЦЯ ТВЕРДИНЯ ПАЛА ПІД НАТИСКОМ ГЛОБАЛЬНОЇ КРИЗИ!</strong><br/>Міські суди й шлюбні переговори призупинено, а на ринку панує воєнний дефіцит. Об\'єднайте краян і дайте Фінальний Бій у Штабі Кризи!<br/><button id="btn-fallen-open-warroom" class="btn-crimson" style="margin-top:6px;">⚑ Відкрити Штаб Кризи</button></div>'
        : '';

      var plagueBanner = (castle.plagueDays || 0) > 0
        ? (function () {
            var hasDisc = Boolean(state.originId === 'plague_doctor' || (state.council && state.council.maester) || (state.armory || []).indexOf('plague_mask_helm') !== -1 || (state.roster || []).some(function (f) { return f && f.helmetId === 'plague_mask_helm'; }));
            var healGold = hasDisc ? 45 : 90;
            var healFood = hasDisc ? 10 : 20;
            return '<div class="church-ban-banner" style="margin-bottom:8px;border-color:#5a7d3a;background:rgba(46,74,34,0.12);">' +
              '<strong>◆ СПАЛАХ ЧУМИ У ТВЕРДИНІ «' + DG.Utils.escapeHtml(castle.name) + '» (залиш. ' + castle.plagueDays + ' дн.)!</strong><br/>' +
              '<span style="font-size:12px;">Ліквідуйте вогнище хвороби, щоб захистити місцеву економіку та підвищити Спротив Світу проти Великої Чуми (+11..+15%).</span>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:7px;">' +
                '<button id="btn-castle-cure-healers" class="btn-parchment" ' + (state.resources.gold < healGold || (state.originId !== 'vampire' && state.resources.food < healFood) ? 'disabled' : '') + '>' +
                  '◈ Спорядити лазарет і трави (' + healGold + ' зол.' + (state.originId !== 'vampire' ? ', ' + healFood + ' їжі' : '') + (hasDisc ? ' • -50% знавець' : '') + ')' +
                '</button>' +
                '<button id="btn-castle-cure-quarantine" class="btn-iron">⚑ Запровадити суворий карантин (безкоштовно, +11% спротиву)</button>' +
              '</div>' +
            '</div>';
          })()
        : '';

      var castleMkt = (DG.WorldSim && DG.WorldSim.getCastleMarketStock)
        ? DG.WorldSim.getCastleMarketStock(state, castle)
        : null;

      function formatItemSpecLine(it) {
        if (!it) return '';
        var parts = [];
        if (it.minDmg && it.maxDmg) parts.push('Урон ' + it.minDmg + '-' + it.maxDmg);
        if (it.armor) parts.push('Броня ' + it.armor);
        if (it.defBonus) parts.push('+' + it.defBonus + ' Зах.');
        if (it.bleedChance) parts.push('Кровотеча ' + Math.round(it.bleedChance * 100) + '%');
        if (it.stunChance) parts.push('Оглуш. ' + Math.round(it.stunChance * 100) + '%');
        if (it.ignoreShieldBonus) parts.push('Ігнор щита +' + it.ignoreShieldBonus);
        if (it.shieldBreak) parts.push('Ломає щити');
        if (it.antiUndead) parts.push('+20% проти нежиті');
        if (it.dodgeBonus) parts.push('+' + it.dodgeBonus + ' Ухил');
        if (it.stunResist) parts.push('Стійк. оглуш. ' + Math.round(it.stunResist * 100) + '%');
        if (it.plagueResist) parts.push('Захист від чуми й отрут');
        if (it.maxFatPenalty) parts.push('-' + it.maxFatPenalty + ' Вт.');
        return parts.length ? parts.join(' • ') : (it.desc || '');
      }

      function renderDynamicMarketRows(entries) {
        return (entries || []).map(function (entry) {
          var it = entry.item;
          if (!it) return '';
          var itId = entry.itemId;
          var iconSrc = (DG.Assets && DG.Assets.getItemIconSrc) ? DG.Assets.getItemIconSrc(itId) : null;
          var iconImg = iconSrc
            ? '<img src="' + iconSrc + '" alt="" style="width:36px;height:36px;border-radius:4px;border:1px solid #725634;background:#191512;object-fit:cover;flex-shrink:0;" />'
            : '<span style="width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border:1px solid #725634;border-radius:4px;background:#241d17;color:#d4af37;flex-shrink:0;">◈</span>';
          var inStock = entry.stock > 0;
          var canBuyIt = isPartyHere && inStock && state.resources.gold >= entry.price && (state.armory || []).length < 48;
          var specTag = entry.specialtyTag ? (' <span class="pill-dark good" style="font-size:10px;">★ ' + DG.Utils.escapeHtml(entry.specialtyTag) + '</span>') : '';
          var stockTag = inStock
            ? (' <span class="pill-dark" style="font-size:10px;">В наявн.: ×' + entry.stock + '</span>')
            : (' <span class="pill-dark bad" style="font-size:10px;">' + DG.Utils.escapeHtml(entry.shortageNote || 'Розкуплено') + '</span>');
          var summary = formatItemSpecLine(it);
          return '<div class="smithy-recipe-row" style="align-items:center;gap:8px;' + (inStock ? '' : 'opacity:0.65;') + '">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">' +
              iconImg +
              '<div style="min-width:0;">' +
                '<div><strong>' + DG.Utils.escapeHtml(it.name) + '</strong>' + specTag + stockTag + '</div>' +
                '<div style="font-size:11px;color:#4f3c28;line-height:1.25;">' + DG.Utils.escapeHtml(summary) + '</div>' +
              '</div>' +
            '</div>' +
            '<button class="btn-tiny btn-buy-market-item" data-item-id="' + itId + '" data-dyn-stock="1" ' + (canBuyIt ? '' : 'disabled') + '>' + (inStock ? (entry.price + ' зол.') : 'Немає') + '</button>' +
          '</div>';
        }).join('');
      }

      var specialCompanions = ['silver_sword', 'silver_crossbow', 'bandage', 'war_hound', 'war_mastiff', 'war_falcon', 'war_boar'];
      if (castle.isCapital) specialCompanions.push('silver_hound');
      if (DG.WorldSim && DG.WorldSim.canAccessBlackMarket && DG.WorldSim.canAccessBlackMarket(state)) {
        specialCompanions.push('death_hound', 'vampire_bat', 'swamp_toad');
      }
      var renderShopRows = function (ids) {
        return ids.map(function (itId) {
          var it = DG.Data.ITEMS[itId];
          if (!it) return '';
          var iconSrc = (DG.Assets && DG.Assets.getItemIconSrc) ? DG.Assets.getItemIconSrc(itId) : null;
          var iconImg = iconSrc ? '<img src="' + iconSrc + '" alt="" style="width:28px;height:28px;border-radius:3px;border:1px solid #725634;background:#191512;object-fit:cover;flex-shrink:0;" />' : '';
          var itPrice = (DG.Economy && DG.Economy.getMarketItemPrice) ? DG.Economy.getMarketItemPrice(state, itId, { loc: castle }) : it.price;
          var scMult = (DG.WorldSim && DG.WorldSim.getScarcityMultiplier) ? DG.WorldSim.getScarcityMultiplier(state, castle, it) : 1.0;
          var scTag = scMult > 1 ? (' <span class="pill-dark bad" style="font-size:10px;">⚑ ×' + scMult.toFixed(1) + '</span>') : '';
          var canBuyIt = isPartyHere && state.resources.gold >= itPrice && (state.armory || []).length < 48;
          var summary = formatItemSpecLine(it);
          return '<div class="smithy-recipe-row" style="align-items:center;gap:8px;">' +
            '<span style="display:flex;align-items:center;gap:7px;min-width:0;flex:1;">' + iconImg + '<span><strong>' + DG.Utils.escapeHtml(it.name) + '</strong> <small>(' + DG.Utils.escapeHtml(summary) + ')</small>' + scTag + '</span></span>' +
            '<button class="btn-tiny btn-buy-market-item" data-item-id="' + itId + '" ' + (canBuyIt ? '' : 'disabled') + '>' + itPrice + ' зол.</button>' +
          '</div>';
        }).join('');
      };
      var blackMarketHtml = '';
      if (DG.WorldSim && DG.WorldSim.canAccessBlackMarket && DG.WorldSim.canAccessBlackMarket(state)) {
        DG.WorldSim.ensureEconomySchema(state);
        var bmStall = state.blackMarkets && state.blackMarkets[castle.id];
        var bmRiskPct = Math.round((DG.WorldSim.getBlackMarketRaidRisk ? DG.WorldSim.getBlackMarketRaidRisk(state, castle.id) : 0.2) * 100);
        var bmGoods = DG.WorldSim.BLACK_MARKET_GOODS || {};
        blackMarketHtml = '<div class="parchment-card" style="margin-top:10px;border-color:#5a2648;">' +
          '<h3>◎ Чорний ринок (Контрабанда)</h3>' +
          (!bmStall
            ? '<p style="font-size:11.5px;">Підпільні торговці готові збувати кров, отрути та прокляті трофеї поза законом. Ризик облави варти ~' + bmRiskPct + '%.</p>' +
              '<button id="btn-open-black-market" class="btn-crimson" ' + (!isPartyHere || state.resources.gold < 180 ? 'disabled' : '') + '>Відкрити підпільну ятку (180 зол.)</button>'
            : '<p style="font-size:11.5px;">Ятка активна • Ризик облави варти: <strong>' + bmRiskPct + '%</strong> (Тайний Радник / Плащ зменшують ризик)</p>' +
              '<div class="smithy-recipes-grid">' +
                Object.keys(bmGoods).map(function (bgId) {
                  var bg = bmGoods[bgId];
                  var ownedBm = (state.contraband && state.contraband[bgId]) || 0;
                  return '<div class="smithy-recipe-row">' +
                    '<span>' + bg.icon + ' <strong>' + DG.Utils.escapeHtml(bg.name) + '</strong> <small>(У схованці: ' + ownedBm + ')</small></span>' +
                    '<span style="display:flex;gap:4px;">' +
                      '<button class="btn-tiny btn-bm-trade" data-bgid="' + bgId + '" data-mode="buy" ' + (!isPartyHere || state.resources.gold < bg.basePrice ? 'disabled' : '') + '>Куп. ' + bg.basePrice + '</button>' +
                      '<button class="btn-tiny btn-bm-trade" data-bgid="' + bgId + '" data-mode="sell" ' + (!isPartyHere ? 'disabled' : '') + '>Прод. ' + bg.sellPrice + '</button>' +
                    '</span>' +
                  '</div>';
                }).join('') +
              '</div>') +
        '</div>';
      }
      var castleShopHtml = churchExposed
        ? ''
        : '<div class="parchment-card" style="margin-top:10px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
              '<div>' +
                '<h3 style="margin:0;">' + uiIconHtml('assets/ui/ui_roster_emblem.png', '‡', 'ui-inline-icon') + 'Арсенал та ремісничий ринок: ' + DG.Utils.escapeHtml(castleMkt ? castleMkt.regionName : 'Місцева кузня') + '</h3>' +
                '<div style="font-size:11.5px;color:#4f3c28;margin-top:2px;">' + DG.Utils.escapeHtml(castleMkt ? castleMkt.economyNote : '') + '</div>' +
              '</div>' +
              (castleMkt
                ? '<div style="font-size:11px;text-align:right;color:#4f3c28;">' +
                    '<div>Процвітання: <strong>' + castleMkt.prosperity + '% (' + DG.Utils.escapeHtml(castleMkt.prosperityLabel) + ')</strong> • Комори: <strong>' + castleMkt.foodStock + '</strong></div>' +
                    '<div>Оновлення прилавків через <strong>' + castleMkt.refreshInDays + ' дн.</strong></div>' +
                  '</div>'
                : '') +
            '</div>' +
            '<h4 style="margin:6px 0 6px;color:#4a351d;">‡ Зброя місцевих кузень (регіональна ротація)</h4>' +
            '<div class="smithy-recipes-grid">' + renderDynamicMarketRows(castleMkt ? castleMkt.weapons : []) + '</div>' +
            '<h4 style="margin:10px 0 6px;color:#4a351d;">' + uiIconHtml('assets/item_armor.png', '◈', 'ui-inline-icon') + 'Обладунки, шоломи та щити</h4>' +
            '<div class="smithy-recipes-grid">' + renderDynamicMarketRows(castleMkt ? castleMkt.armors : []) + '</div>' +
            '<h4 style="margin:10px 0 6px;color:#4a351d;">◈ Витратники, срібло й бойові звірі</h4>' +
            '<div class="smithy-recipes-grid">' + renderDynamicMarketRows(castleMkt ? castleMkt.supplies : []) + renderShopRows(specialCompanions) + '</div>' +
          '</div>' + blackMarketHtml;

      var castleHeroesHere = (DG.WorldSim && DG.WorldSim.getWanderingHeroesAtCastle)
        ? DG.WorldSim.getWanderingHeroesAtCastle(state, castle.id)
        : [];

      var tabsHtml =
        '<div class="parchment-tabs">' +
          '<button class="tab-btn ' + (activeCastleTab === 'court' ? 'active' : '') + '" data-tab="court">Двір і спадкоємці</button>' +
          '<button class="tab-btn ' + (activeCastleTab === 'hire' ? 'active' : '') + '" data-tab="hire">❖ Таверна, найм і контракти' + (castleHeroesHere.length ? ' (★' + castleHeroesHere.length + ')' : '') + '</button>' +
          '<button class="tab-btn ' + (activeCastleTab === 'diplomacy' ? 'active' : '') + '" data-tab="diplomacy">Дипломатія та інтриги</button>' +
          (house.isKing ? '<button class="tab-btn ' + (activeCastleTab === 'throne' ? 'active' : '') + '" data-tab="throne">♛ Тронна зала</button>' : '') +
          '<button class="tab-btn ' + (activeCastleTab === 'marriage' ? 'active' : '') + '" data-tab="marriage">Династичний шлюб (' + houseHeirs.length + ')</button>' +
        '</div>';

      var bodyHtml = '';
      if (activeCastleTab === 'court') {
        var npcLord = house.lord;
        var npcEff = DG.Dynasty.getEffectiveStats(npcLord);
        var npcTraits = (npcLord.traits || []).map(function (tid) {
          var t = DG.Data.TRAITS[tid];
          return t ? '<span class="pill-dark">' + DG.Utils.escapeHtml(t.name) + '</span>' : '';
        }).join('');

        var heirsHtml = houseHeirs.length
          ? houseHeirs.map(function (h, idx) {
              var hTraits = (h.traits || []).map(function (tid) {
                var t = DG.Data.TRAITS[tid];
                return t ? '<span class="pill-dark">' + DG.Utils.escapeHtml(t.name) + '</span>' : '';
              }).join('');
              return '<div style="display:flex;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid rgba(72,56,37,0.18);">' +
                '<canvas id="court-heir-canvas-' + idx + '" width="72" height="72" style="width:44px;height:44px;border:1.5px solid #725634;border-radius:4px;background:#141216;image-rendering:auto;flex-shrink:0;"></canvas>' +
                '<div>' +
                  '<strong>' + DG.Utils.escapeHtml(h.name) + '</strong> (' + h.age + ' р., ' + (h.gender === 'male' ? 'Спадкоємець' : 'Спадкоємиця') + ')' +
                  '<div>' + (hTraits || '<span class="pill-dark">Звичайна вдача</span>') + '</div>' +
                '</div>' +
              '</div>';
            }).join('')
          : '<p class="muted-note">У цьому Домі поки що немає прямих спадкоємців.</p>';

        var npcFoodQ = (DG.Economy && DG.Economy.getSupplyFoodQuote)
          ? DG.Economy.getSupplyFoodQuote(state, castle, 'npc_castle', house)
          : { cost: 30, amount: 45, note: '', ok: state.originId !== 'vampire' && house.relation >= -50 && house.foodStock >= 15 && state.resources.gold >= 30 };
        var castleFoodCost = npcFoodQ.cost;
        var castleFoodNote = npcFoodQ.note || '';
        var npcIsFem = DG.Portrait ? DG.Portrait.normalizeGender(npcLord) === 'female' : (npcLord.gender === 'female');
        var npcTitle = house.isKing ? (npcIsFem ? 'Королева ' : 'Король ') : (npcIsFem ? 'Леді ' : 'Лорд ');
        var localWorldEvts = (state.worldEvents || []).filter(function (we) { return we && we.castleId === castle.id; });
        var localEvtHtml = localWorldEvts.map(function (we) {
          return '<div class="world-event-banner">✦ <strong>' + DG.Utils.escapeHtml(we.title) + '</strong> — ' +
            DG.Utils.escapeHtml(we.desc) + ' <span style="opacity:0.78;">(ще ' + (we.monthsLeft || 1) + ' міс.)</span></div>';
        }).join('');

        var houseDipWeb = (DG.WorldSim && DG.WorldSim.getHouseDiplomaticWeb) ? DG.WorldSim.getHouseDiplomaticWeb(state, house.id) : { bloodTies: [], vendettas: [], coalitions: [] };
        var dipWebLines = [];
        houseDipWeb.bloodTies.forEach(function (bt) {
          dipWebLines.push('<div style="font-size:11.5px;color:#355d35;margin-top:3px;">❖ Кровний шлюб із Домом <strong>«' + DG.Utils.escapeHtml(bt.otherHouse.name) + '»</strong> (' + DG.Utils.escapeHtml(bt.spouseA) + ' & ' + DG.Utils.escapeHtml(bt.spouseB) + ')</div>');
        });
        houseDipWeb.coalitions.forEach(function (col) {
          dipWebLines.push('<div style="font-size:11.5px;color:#7a4b14;margin-top:3px;">◈ ' + (col.isTarget ? 'Ціль коаліції' : 'Учасник коаліції') + ' <strong>«' + DG.Utils.escapeHtml(col.name) + '»</strong> (ще ' + col.monthsLeft + ' міс.)</div>');
        });
        houseDipWeb.vendettas.forEach(function (v) {
          dipWebLines.push('<div style="font-size:11.5px;color:#8c2222;margin-top:3px;">† Кровна ворожнеча з Домом <strong>«' + DG.Utils.escapeHtml(v.otherHouse.name) + '»</strong> — ' + DG.Utils.escapeHtml(v.reason) + '</div>');
        });
        var dipWebHtml = dipWebLines.length
          ? '<div style="margin-top:8px;padding-top:6px;border-top:1px dashed rgba(72,56,37,0.28);"><strong style="font-size:11.5px;">Кровні зв\'язки та суперництво Домів:</strong>' + dipWebLines.join('') + '</div>'
          : '';

        bodyHtml =
          localEvtHtml +
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px;">' +
                '<canvas id="npc-lord-canvas" width="96" height="96" style="width:72px;height:72px;border:2px solid #725634;border-radius:4px;background:#141216;image-rendering:auto;box-shadow:0 3px 8px rgba(0,0,0,0.45);"></canvas>' +
                '<div>' +
                  '<h3>' + npcTitle + DG.Utils.escapeHtml(npcLord.name) + '</h3>' +
                  '<div class="parchment-subtitle">' + npcLord.age + ' р. • ' + DG.Utils.escapeHtml(relLabel) + ' (<strong>' + relSign + '</strong>)</div>' +
                  '<div style="font-size:11.5px;margin:3px 0;">Бій ' + npcEff.combat + ' • Зах ' + npcEff.defense + ' • Лід ' + npcEff.leadership + ' • Інт ' + npcEff.intrigue + '</div>' +
                  '<div>' + npcTraits + '</div>' +
                '</div>' +
              '</div>' +
              '<p>Підвладні села: <strong>' + (houseVillages.length ? houseVillages.map(function (v) { return v.name; }).join(', ') : 'немає') + '</strong>.</p>' +
              '<button id="act-buy-npc-food" class="btn-iron" ' + (state.originId === 'vampire' || !isPartyHere || house.relation < -50 || house.foodStock < 15 || state.resources.gold < castleFoodCost || state.resources.food >= (state.resources.maxFood || 300) ? 'disabled' : '') + '>' +
                (state.originId === 'vampire'
                  ? '◆ Вампіри не їдять хліб — полюйте за Кров\'ю'
                  : (isPartyHere ? 'Купити припаси (' + castleFoodCost + ' зол. → +45 їжі' + castleFoodNote + ', запас: ' + house.foodStock + ')' : 'Торгівля припасами (підведіть загін до мурів)')) +
              '</button>' +
              ((state.fog && state.fog.enabled)
                ? '<button id="act-buy-castle-map" class="btn-iron" style="margin-top:6px;" ' + (!isPartyHere || castle.mapBought || state.resources.gold < 45 ? 'disabled' : '') + '>' +
                    (castle.mapBought ? '✓ Карту регіону вже куплено' : '◎ Купити карту регіону (45 зол.)') +
                  '</button>'
                : '') +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Спадкоємці та рід</h3>' +
              heirsHtml +
              dipWebHtml +
            '</div>' +
          '</div>' +
          fallenBanner +
          plagueBanner +
          churchBanBanner +
          castleShopHtml +
          renderRegionalTradeCard(state, castle.id, castle.x, castle.y, isPartyHere, churchExposed) +
          ((state.tournament && state.tournament.castleId === castle.id && !state.tournament.completed && !castle.fallenToCrisis)
            ? '<div class="parchment-card throne-card" style="margin-top:10px;">' +
                '<h3>★ Королівський Турнір — Раунд ' + (state.tournament.playerRound || 1) + ' з 3 (залиш. ' + state.tournament.daysLeft + ' дн.)</h3>' +
                '<p>Переможіть трьох чемпіонів на піщаній арені 1 на 1! Головний приз: <strong>450 золота</strong>, <strong>+75 Слави</strong> та <strong>Турнірний клинок</strong>. Дуелі на турнірі без смертей.</p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<select id="tourney-champ-select" style="padding:5px 8px;">' +
                    (state.roster || []).map(function (rf) { return '<option value="' + rf.id + '">' + DG.Utils.escapeHtml(rf.name) + ' (Бій ' + rf.meleeSkill + ')</option>'; }).join('') +
                  '</select>' +
                  '<button id="act-enter-tournament" class="btn-parchment" ' + (!isPartyHere ? 'disabled' : '') + '>' +
                    (isPartyHere ? '‡ Вийти на турнірну арену 1 на 1' : 'Підведіть загін до столиці') +
                  '</button>' +
                '</div>' +
              '</div>'
            : '');
      } else if (activeCastleTab === 'hire') {
        var locTier = house.isKing ? 'capital' : 'castle';
        var castleRegion = (DG.WorldSim && DG.WorldSim.getLocationRegion) ? DG.WorldSim.getLocationRegion(state.world, castle.x, castle.y) : 'west';
        var recSeed = state.date.year * 97 + state.date.month * 13 + house.index * 7;
        var recruits = churchExposed
          ? []
          : (DG.Roster.getLocationRecruits
              ? DG.Roster.getLocationRecruits(state, house, 'main', locTier, recSeed, 4, { region: castleRegion })
              : DG.Roster.generateRecruitsForLocation(locTier, recSeed, 4, { region: castleRegion, state: state }));
        castleRecPool = recruits;
        var slaveSeed = state.date.year * 31 + state.date.month * 9 + house.index;
        var slavePool = (house.kingdomIndex === 1)
          ? (DG.Roster.getLocationRecruits
              ? DG.Roster.getLocationRecruits(state, house, 'slave', 'slave', slaveSeed, 2)
              : (DG.Roster.generateSlavesForLocation ? DG.Roster.generateSlavesForLocation(slaveSeed, 2) : []))
          : [];
        castleSlavePool = slavePool;
        var contractPool = !state.activeContract
          ? (DG.World.generateContractPoolForHouse ? DG.World.generateContractPoolForHouse(state, house) : [DG.World.generateContractForHouse(state, house)].filter(Boolean))
          : [];

        var discMultC = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
        var maxActC = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
        var maxResC = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
        var partyFullC = state.roster.length >= maxActC && (state.reserve || []).length >= maxResC;
        var recHtml = recruits.length
          ? recruits.map(function (rec, idx) {
              var wp = DG.Data.ITEMS[rec.equipment.weapon];
              var affLbl = rec.weaponAffinity && DG.Data.WEAPON_CLASSES ? DG.Data.WEAPON_CLASSES[rec.weaponAffinity] : '';
              var cHireCost = Math.max(15, Math.round((rec.hireCost || 50) * discMultC));
              return '<div class="candidate-card">' +
                '<canvas id="castle-rec-canvas-' + idx + '" width="64" height="64"></canvas>' +
                '<div style="flex:1;">' +
                  '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(rec.name) + ' — ' + DG.Utils.escapeHtml(rec.role) + '</h4>' +
                  '<div style="font-size:11.5px;">HP ' + rec.maxHp + ' • Бій ' + rec.meleeSkill + ' • Зах ' + rec.meleeDef + ' • Платня ' + rec.dailyWage + ' зол./день</div>' +
                  '<div style="font-size:11px;color:#4f3c28;margin:2px 0;">Зброя: ' + DG.Utils.escapeHtml(wp ? wp.name : '—') + (affLbl ? ' • <b>Хист: ' + DG.Utils.escapeHtml(affLbl) + '</b>' : '') + '</div>' +
                  (rec.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(rec.bio) + '</div>' : '') +
                  '<button class="btn-parchment btn-hire-castle" data-idx="' + idx + '" ' + (!isPartyHere || partyFullC || state.resources.gold < cHireCost ? 'disabled' : '') + '>' +
                    (isPartyHere ? 'Найняти (' + cHireCost + ' зол.' + (discMultC < 1 ? ' -' + Math.round((1 - discMultC) * 100) + '%' : '') + ')' : 'Підведіть загін до замку') +
                  '</button>' +
                '</div>' +
              '</div>';
            }).join('')
          : (churchExposed ? '' : '<p class="muted-note">Усіх доступних добровольців цього місяця вже найнято.</p>');

        var slaveHtml = slavePool.length
          ? '<h3 style="margin:12px 0 6px;color:#5c2020;">◆ Ринок невільників Півдня (0 зол./день, лише їжа)</h3><div class="parchment-grid">' +
              slavePool.map(function (sl, sIdx) {
                var swp = DG.Data.ITEMS[sl.equipment.weapon];
                var sHireCost = Math.max(15, Math.round((sl.hireCost || 50) * discMultC));
                return '<div class="candidate-card">' +
                  '<canvas id="castle-slave-canvas-' + sIdx + '" width="64" height="64"></canvas>' +
                  '<div style="flex:1;">' +
                    '<h4 style="margin:0 0 2px;">◆ ' + DG.Utils.escapeHtml(sl.name) + ' — ' + DG.Utils.escapeHtml(sl.role) + '</h4>' +
                    '<div style="font-size:11.5px;">HP ' + sl.maxHp + ' • Бій ' + sl.meleeSkill + ' • Платня: <strong>0 зол./д</strong></div>' +
                    '<div style="font-size:11px;color:#4f3c28;margin:2px 0;">Зброя: ' + DG.Utils.escapeHtml(swp ? swp.name : '—') + '</div>' +
                    (sl.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(sl.bio) + '</div>' : '') +
                    '<button class="btn-iron btn-hire-castle-slave" data-idx="' + sIdx + '" ' + (!isPartyHere || partyFullC || state.resources.gold < sHireCost ? 'disabled' : '') + '>' +
                      (isPartyHere ? 'Купити раба (' + sHireCost + ' зол.)' : 'Підведіть загін до замку') +
                    '</button>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>'
          : '';

        var kindIcons = {
          escort_caravan: uiIconHtml('assets/ui/ui_wagon.png', '♞') + 'Караван',
          escort_envoy: uiIconHtml('assets/ui/ui_dispatch.png', '§') + 'Посольство',
          clear_lair: uiIconHtml('assets/loc_lair.png', '†') + 'Зачистка',
          beast_hunt: uiIconHtml('assets/loc_lair.png', '◆') + 'Лови на звіра',
          hunt_party: uiIconHtml('assets/ui/ui_roster_emblem.png', '‡') + 'Полювання',
          intercept_courier: uiIconHtml('assets/ui/ui_roster_emblem.png', '‡') + 'Перехоплення',
          crisis_vanguard: uiIconHtml('assets/ui/ui_roster_emblem.png', '⚑') + 'Авангард Кризи',
          deliver_supplies: uiIconHtml('assets/ui/ui_wagon.png', '◈') + 'Провіант',
          border_patrol: uiIconHtml('assets/ui/ui_scroll.png', '§') + 'Патруль',
          court_intrigue: uiIconHtml('assets/ui/ui_dispatch.png', '❖') + 'Інтрига Двору',
          recover_heirloom: uiIconHtml('assets/ui/ui_scroll.png', '✦') + 'Реліквія',
          expedition_rescue: uiIconHtml('assets/ui/ui_scroll.png', '◎') + 'Порятунок',
          deliver_dispatch: uiIconHtml('assets/ui/ui_dispatch.png', '§') + 'Депеша'
        };
        var offersHtml = contractPool.length
          ? contractPool.map(function (off, oIdx) {
              var badgeTxt = kindIcons[off.kind] || (uiIconHtml('assets/ui/ui_scroll.png', '§') + DG.Utils.escapeHtml(off.categoryLabel || 'Завдання'));
              return '<div style="border-top:1px solid rgba(72,56,37,0.22);padding:8px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">' +
                '<div style="flex:1;">' +
                  '<div><strong>[' + badgeTxt + '] ' + DG.Utils.escapeHtml(off.title) + '</strong></div>' +
                  (off.needReason ? '<div style="font-size:11.5px;color:#7a3e1a;margin:2px 0;"><em>Причина потреби:</em> ' + DG.Utils.escapeHtml(off.needReason) + '</div>' : '') +
                  '<div style="font-size:12px;color:#4f3c28;">' + DG.Utils.escapeHtml(off.desc) + ' · ◈ ' + (off.daysLimit || 20) + ' дн.</div>' +
                '</div>' +
                '<button class="btn-parchment btn-accept-contract-offer" data-cidx="' + oIdx + '" style="flex-shrink:0;">Прийняти (+' + off.rewardGold + ' зол.)</button>' +
              '</div>';
            }).join('')
          : '<p class="muted-note">Зараз навколо цих земель спокійно — нових нагальних контрактів немає (перевірте через кілька днів або в іншому місті).</p>';

        var ctrBonusMult = (DG.WorldSim && DG.WorldSim.getCastleContractBonusMult) ? DG.WorldSim.getCastleContractBonusMult(state, castle) : 1.0;
        var ctrBonusNote = ctrBonusMult > 1 ? (' <span style="font-size:11.5px;color:#2c6b32;font-weight:700;">· +' + Math.round((ctrBonusMult - 1) * 100) + '% нагороди через тривогу!</span>') : '';
        var ctrHtml = '<div class="parchment-card" style="margin-bottom:12px;">' +
          '<h3>' + uiIconHtml('assets/ui/ui_scroll.png', '§') + 'Дошка Контрактів Міста' + ctrBonusNote + '</h3>' +
          (state.activeContract
            ? '<p>Ви вже виконуєте контракт: <strong>' + DG.Utils.escapeHtml(state.activeContract.title) + '</strong> (+' + state.activeContract.rewardGold + ' зол. · ' + (state.activeContract.daysLeft || 0) + ' дн.).</p>'
            : offersHtml) +
          '</div>';

        var tavernHeroesHtml = castleHeroesHere.length
          ? '<div class="parchment-card" style="margin-bottom:12px;border-color:#9e7d3c;">' +
              '<h3>★ Мандрівні герої в цій таверні (' + castleHeroesHere.length + ')</h3>' +
              '<div style="font-size:11.5px;color:#5a432b;margin:-2px 0 8px;">' +
                '<strong>Пригостити (15 зол.)</strong> — +18 прихильності, -18% ціни найму, знімає суперництво та дає чутку. ' +
                '<strong>Поєдинок честі</strong> — чесний бій 1 на 1 на арені (без смерті): перемога дає +55 зол., +25 Слави, +18 прихильності й -25% найму.' +
              '</div>' +
              '<div class="parchment-grid">' +
                castleHeroesHere.map(function (hero, hIdx) {
                  var isFemH = hero.gender === 'female';
                  var relVal = Number(hero.relation || 0);
                  var relSign = relVal > 0 ? ('+' + relVal) : String(relVal);
                  var relBadge = hero.isRival
                    ? '<span class="pill-dark bad">† ' + (isFemH ? 'Суперниця' : 'Суперник') + ' (' + relSign + ')</span>'
                    : (relVal >= 20
                        ? '<span class="pill-dark good">Повага (' + relSign + ')</span>'
                        : '<span class="pill-dark">' + (isFemH ? 'Вільна героїня' : 'Вільний герой') + ' (' + relSign + ')</span>');
                  var latestDeed = (hero.deeds && hero.deeds[0]) ? hero.deeds[0] : '';
                  var baseHire = 140 + (hero.level || 2) * 45;
                  var discPct = hero.hireCost < baseHire ? Math.round((1 - hero.hireCost / baseHire) * 100) : 0;
                  return '<div class="candidate-card">' +
                    '<canvas id="castle-hero-canvas-' + hIdx + '" width="72" height="72" style="width:64px;height:64px;border:2px solid #9c7a3c;border-radius:4px;background:#141216;flex-shrink:0;"></canvas>' +
                    '<div style="flex:1;">' +
                      '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(hero.name) + ' ' + relBadge + '</h4>' +
                      '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(hero.role) + ' • ' + hero.age + ' р. • Рів. ' + hero.level + ' • Слава ' + hero.fame + ' • ★ ' + (hero.tournamentWins || 0) + '</div>' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + hero.hp + ' • Бій ' + hero.meleeSkill + ' • Зах ' + hero.meleeDef + ' • Платня ' + hero.dailyWage + ' зол./д' + (discPct > 0 ? (' • <span style="color:#2c6b32;font-weight:700;">Знижка -' + discPct + '%</span>') : '') + '</div>' +
                      (latestDeed ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(latestDeed) + '</div>' : '') +
                      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">' +
                        '<button class="btn-tiny btn-treat-hero" data-hid="' + hero.id + '" title="+18 прихильності, -18% ціни найму, знімає суперництво" ' + (!isPartyHere || state.resources.gold < 15 ? 'disabled' : '') + '>❖ Пригостити (15 зол.)</button>' +
                        '<button class="btn-tiny btn-duel-hero" data-hid="' + hero.id + '" title="Реальний нелетальний бій 1 на 1 на арені (+55 зол., +25 Слави, -25% найму)" ' + (!isPartyHere ? 'disabled' : '') + '>‡ Поєдинок честі (1 на 1)</button>' +
                        '<button class="btn-parchment btn-recruit-hero" data-hid="' + hero.id + '" ' + (!isPartyHere || partyFullC || state.resources.gold < hero.hireCost ? 'disabled' : '') + '>★ Запросити (' + hero.hireCost + ' зол.)</button>' +
                      '</div>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        var tavernRumors = (DG.WorldSim && DG.WorldSim.getTavernRumors) ? DG.WorldSim.getTavernRumors(state, castle.id) : [];
        var curDayTav = (state.date && state.date.dayCount) || 1;
        var lastLeadDay = (state.tavernLeadCooldowns && state.tavernLeadCooldowns[String(castle.id)]) || -999;
        var leadOnCd = (curDayTav - lastLeadDay) < 25;
        var tavernLeadBoxHtml =
          '<div class="parchment-card" style="margin-bottom:12px;border-left:4px solid #b88b3b;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<div style="flex:1;min-width:210px;">' +
                '<h3 style="margin:0 0 3px;">❖ Справжня наводка за кухлик елю</h3>' +
                '<div style="font-size:12px;color:#4a3723;">Пригостіть завсідників — отримаєте реальні координати схованого скарбу, лігва іменного чудовиська або сюжетної таємниці на карті.</div>' +
              '</div>' +
              '<button id="btn-castle-tavern-lead" class="btn-parchment" ' + (!isPartyHere || leadOnCd || (state.resources.gold || 0) < 12 ? 'disabled' : '') + '>' +
                (leadOnCd ? ('✓ Наводку вже отримано (' + (25 - (curDayTav - lastLeadDay)) + ' дн.)') : '❖ Кухлик елю та наводка (12 зол.)') +
              '</button>' +
            '</div>' +
            '<div id="castle-tavern-lead-result" style="margin-top:6px;"></div>' +
          '</div>';
        var tavernRumorsHtml = tavernLeadBoxHtml + (tavernRumors.length
          ? '<div class="parchment-card" style="margin-bottom:12px;">' +
              '<h3>❖ Чутки таверни та жива економіка континенту</h3>' +
              tavernRumors.slice(0, 6).map(function (rm) {
                var jumpBtn = (typeof rm.x === 'number' && typeof rm.y === 'number')
                  ? '<button class="btn-tiny btn-rumor-jump" data-rx="' + rm.x + '" data-ry="' + rm.y + '">◎ Показати</button>'
                  : '';
                return '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px solid rgba(72,56,37,0.18);">' +
                  '<div style="flex:1;font-size:12px;"><strong>' + (rm.icon || '❖') + ' ' + DG.Utils.escapeHtml(rm.title) + '</strong>' + (rm.isLocal ? ' <span class="pill-dark good">Тут!</span>' : '') + '<div style="color:#4a3723;margin-top:1px;">' + DG.Utils.escapeHtml(rm.text) + '</div></div>' +
                  jumpBtn +
                '</div>';
              }).join('') +
            '</div>'
          : '');

        var castleNpcGivers = (!castle.fallenToCrisis && DG.LivingStory && DG.LivingStory.getAvailableQuestGiversAtLocation)
          ? DG.LivingStory.getAvailableQuestGiversAtLocation(state, Object.assign({}, castle, { type: 'castle' }))
          : [];
        var castleNpcQuestsHtml = castleNpcGivers.length
          ? '<div class="npc-quest-banner">' +
              '<h3 style="margin:0 0 6px;color:#5c2612;"><span class="npc-quest-exclaim">!</span>Подорожні та особи з особистим дорученням</h3>' +
              castleNpcGivers.map(function (g, gIdx) {
                return '<div class="npc-quest-row">' +
                  '<canvas id="castle-qgiver-canvas-' + gIdx + '" width="56" height="56" style="width:52px;height:52px;border:1.5px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
                  '<div style="flex:1;min-width:0;">' +
                    '<div style="font-weight:700;color:#23180e;font-size:13px;">' + DG.Utils.escapeHtml(g.name) + ' · <span style="font-weight:400;color:#5a432b;">' + DG.Utils.escapeHtml(g.title) + '</span></div>' +
                    '<div style="font-size:11.5px;color:#6e2c18;margin-top:2px;">' + DG.Utils.escapeHtml(g.hookBadge) + '</div>' +
                  '</div>' +
                  '<button class="btn-crimson btn-talk-castle-qgiver" data-gidx="' + gIdx + '" ' + (!isPartyHere ? 'disabled' : '') + '>' + (isPartyHere ? '§ Поговорити' : 'Підведіть загін') + '</button>' +
                '</div>';
              }).join('') +
            '</div>'
          : '';

        bodyHtml = churchBanBanner + castleNpcQuestsHtml + tavernHeroesHtml + tavernRumorsHtml + ctrHtml + '<div class="parchment-grid">' + recHtml + '</div>' + slaveHtml;
      } else if (activeCastleTab === 'diplomacy') {
        var giftCost = house.isKing ? 80 : 55;
        var isLiegeKing = house.isKing && playerHouse && (playerHouse.isLandless || house.kingdomId === playerHouse.kingdomId);
        var isWar = state.realmDiplomacy && state.realmDiplomacy.status === 'WAR';

        var petitionHtml = '';
        if (isLiegeKing) {
          var petDisabled = house.lastPetitionYear === state.date.year;
          petitionHtml =
            '<div class="parchment-card">' +
              '<h3>Петиція Королю-сеньйору</h3>' +
              '<p>Король розглядає одне прохання на рік. Високі стосунки та Слава відкривають шлях до землі й золота.</p>' +
              '<div style="display:flex;flex-direction:column;gap:7px;">' +
                '<button id="act-pet-gold" class="btn-parchment" ' + (petDisabled || house.relation < 25 ? 'disabled' : '') + '>Просити золото зі скарбниці (+95 зол., потр. +25 стос.)</button>' +
                '<button id="act-pet-village" class="btn-parchment" ' + (petDisabled || house.relation < 45 || state.resources.fame < 40 ? 'disabled' : '') + '>Просити права на спірне село (потр. +45 стос., 40 Слави)</button>' +
                (isWar ? '<button id="act-pet-war" class="btn-iron" ' + (petDisabled || state.resources.gold < 45 ? 'disabled' : '') + '>Підтримати корону у війні (-45 зол. → +18 стос., +18 Слави)</button>' : '') +
              '</div>' +
            '</div>';
        } else if (!house.isKing) {
          petitionHtml =
            '<div class="parchment-card">' +
              '<h3>Ворожнеча та Кровна помста</h3>' +
              '<p>При ворожих стосунках нижче -50 можна оголосити Кровну помсту та здійснювати набіги на володіння Дому.</p>' +
              (!house.isFeud
                ? '<button id="act-declare-feud" class="btn-crimson" ' + (house.relation >= -50 ? 'disabled' : '') + '>Оголосити Кровну помсту (потр. стос. &lt; -50)</button>'
                : '<button id="act-feud-raid" class="btn-crimson" ' + (house.lastRaidYear === state.date.year ? 'disabled' : '') + '>Набіг / Диверсія проти Дому (Бій ' + lordStats.combat + ' / Інт ' + lordStats.intrigue + ')</button>') +
              '<button id="act-trial-combat" class="btn-parchment" style="margin-top:8px;" ' + (!isPartyHere || (!house.isFeud && house.relation > -20) ? 'disabled' : '') + '>§ Божий Суд (Дуель 1 на 1)</button>' +
              '<div style="font-size:11px;color:#5c462e;margin-top:4px;">При ворожнечі (стос. &lt;= -20) можна викликати чемпіона Дому на смертельну дуель біля стін замку.</div>' +
            '</div>';
        }

        var claimObj = state.claims && state.claims[house.id];
        var claimCost = DG.Dynasty.getClaimCost ? DG.Dynasty.getClaimCost(state) : 85;
        var isCrownTarget = Boolean(state.crownFaction && state.crownFaction.activeWar && house.isKing && state.crownFaction.targetKingdomId === house.kingdomId);
        var activeSiege = state.activeSiege && state.activeSiege.castleId === castle.id ? state.activeSiege : null;
        var canSiegeHere = Boolean((isPartyHere || activeSiege) && (house.isFeud || claimObj || isCrownTarget));
        var siegeCardHtml = canSiegeHere
          ? '<div class="parchment-card" style="border-color:#7d1a1a;">' +
              '<h3>♜ Облога та штурм замку</h3>' +
              (activeSiege
                ? (function () {
                    var sMaxF = activeSiege.maxGarrisonFood != null ? activeSiege.maxGarrisonFood : (activeSiege.maxFood || 100);
                    var sDays = activeSiege.days != null ? activeSiege.days : (activeSiege.daysActive || 0);
                    var sPct = DG.Utils.clamp(Math.round(((activeSiege.garrisonFood || 0) / Math.max(1, sMaxF)) * 100), 0, 100);
                    return '<p>Облоговий табір триває <strong>' + sDays + ' дн.</strong> Провіант гарнізону: <strong>' + Math.max(0, Math.round(activeSiege.garrisonFood || 0)) + '/' + sMaxF + '</strong>.</p>' +
                      '<div class="siege-progress-bar"><div class="siege-progress-fill" style="width:' + sPct + '%;"></div></div>' +
                      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                        '<button id="act-storm-siege" class="btn-crimson">‡ Штурмувати мури (з тараном)</button>' +
                        '<button id="act-lift-siege" class="btn-iron">Зняти облогу</button>' +
                      '</div>';
                  })()
                : '<p>Оточіть твердиню, щоб виморити гарнізон голодом, або ведіть штурмовий таран на браму просто зараз.</p>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                    '<button id="act-start-starve-siege" class="btn-parchment">▲ Розбити облоговий табір (голод)</button>' +
                    '<button id="act-storm-siege" class="btn-crimson">‡ Негайний штурм стін</button>' +
                  '</div>') +
            '</div>'
          : '';
        var hasSecretPactHere = (state.secretPacts || []).some(function (sp) { return sp.houseId === house.id; });
        var claimHtml =
          '<div class="parchment-card">' +
            '<h3>' + uiIconHtml('assets/ui/ui_scroll.png', '§') + 'Змови, Пакти та Клейми (CK3)</h3>' +
            '<p>Шпигуни можуть підробити давні родові права на замок «' + DG.Utils.escapeHtml(house.castleName) + '» або підкупити канцлера для Таємного Пакту.</p>' +
            (claimObj
              ? '<div class="pill-dark good" style="margin-bottom:8px;display:inline-block;">✓ Сфабрикована претензія (' + claimObj.fabricatedYear + ' р.)</div><br/>' +
                '<button id="act-declare-claim-war" class="btn-crimson">‡ Оголосити війну за захоплення замку!</button>'
              : '<button id="act-fabricate-claim" class="btn-parchment" ' + (state.resources.gold < claimCost ? 'disabled' : '') + '>Сфабрикувати претензію (' + claimCost + ' зол., Інт ' + lordStats.intrigue + ')</button>') +
            '<div style="margin-top:8px;">' +
              (hasSecretPactHere
                ? '<span class="pill-dark good">❖ Активний Таємний Пакт (керуйте в «Сюжети [J]»)</span>'
                : '<button id="act-sign-secret-pact" class="btn-iron" ' + (state.resources.gold < 80 ? 'disabled' : '') + '>❖ Підписати Таємний Пакт (80 зол.)</button>') +
            '</div>' +
          '</div>' +
          siegeCardHtml;

        var hasMarPact = DG.Dynasty.hasMarriagePact && DG.Dynasty.hasMarriagePact(state, house.id);
        var allyCampaignHtml = '';
        if ((house.isAlly || hasMarPact) && !house.isKing) {
          var foeHouses = state.houses.filter(function (h) { return !h.isPlayer && !h.isKing && h.id !== house.id; });
          var rawCampCost = house.relation >= 60 ? 0 : 60;
          var campCost = hasMarPact ? Math.round(rawCampCost * 0.5) : rawCampCost;
          var eliteRecruits = (hasMarPact && DG.Dynasty.getMarriageEliteRecruits) ? DG.Dynasty.getMarriageEliteRecruits(state, house.id) : [];
          var eliteHtml = eliteRecruits.length
            ? '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #8a7352;">' +
                '<strong>❖ Пакт про ненапад і Фракційна еліта:</strong>' +
                eliteRecruits.map(function (er, erIdx) {
                  return '<div class="smithy-recipe-row" style="margin-top:4px;">' +
                    '<span><strong>' + DG.Utils.escapeHtml(er.name) + '</strong> <small>(Рів. ' + er.level + ', ' + er.dailyWage + ' зол./д)</small></span>' +
                    '<button class="btn-tiny btn-hire-marriage-elite" data-idx="' + erIdx + '" ' + (state.resources.gold < er.hireCost ? 'disabled' : '') + '>Найняти (' + er.hireCost + ' зол.)</button>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '';
          allyCampaignHtml =
            '<div class="parchment-card throne-card">' +
              '<h3>‡ Спільний похід союзника</h3>' +
              '<p>Як шлюбні союзники, Дім «' + DG.Utils.escapeHtml(house.name) + '» може вислати свою дружину атакувати ворожі землі' + (hasMarPact ? ' (знижка 50% за шлюбним пактом!)' : '') + '.</p>' +
              '<select id="ally-target-select" style="width:100%;padding:5px;margin-bottom:7px;">' +
                foeHouses.map(function (fh) { return '<option value="' + fh.id + '">Дім «' + DG.Utils.escapeHtml(fh.name) + '» (стос. ' + fh.relation + ')</option>'; }).join('') +
              '</select>' +
              '<button id="act-ally-campaign" class="btn-parchment" ' + (house.lastAllyCampaignYear === state.date.year ? 'disabled' : '') + '>Закликати в похід (' + (campCost === 0 ? 'безкоштовно' : (campCost + ' зол.')) + ')</button>' +
              eliteHtml +
            '</div>';
        }

        var canVassalizeThis = Boolean(playerHouse && (playerHouse.isKing || (state.playerFaction && state.playerFaction.active)) && !house.isKing && !house.vassalToPlayer);
        var vassalizeHtml = canVassalizeThis
          ? '<div class="parchment-card">' +
              '<h3>♛ Васалітет Дому</h3>' +
              '<p>Схиліть Дім «' + DG.Utils.escapeHtml(house.name) + '» під власну корону або суверенну фракцію для збору десятини й патрулів.</p>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button class="btn-parchment btn-vassalize-house" data-mode="diplomacy">Залучити дипломатією (' + (hasMarPact ? 120 : 250) + ' зол.)</button>' +
                '<button class="btn-crimson btn-vassalize-house" data-mode="intimidation" ' + ((state.resources.fame || 0) < 80 ? 'disabled' : '') + '>Примусити славою (80 Слави)</button>' +
              '</div>' +
            '</div>'
          : (house.vassalToPlayer ? '<div class="parchment-card"><h3>♛ Ваш Васал</h3><p>Дім «' + DG.Utils.escapeHtml(house.name) + '» присягнув вам. Вірність: <strong>' + (house.vassalLoyalty != null ? house.vassalLoyalty : 70) + '/100</strong>.</p></div>' : '');

        var plotsHtml = '';
        if (DG.Council) {
          DG.Council.ensureCouncilSchema(state);
          var actPlot = state.council && state.council.activePlot;
          var spLvl = DG.Council.getModifiers(state).spymasterSkill || 0;
          plotsHtml =
            '<div class="parchment-card">' +
              '<h3>† Таємні змови й диверсії (Інтрига ' + lordStats.intrigue + ' + Таємний Радник ' + spLvl + ')</h3>' +
              '<p style="font-size:11.5px;color:#4f3c28;margin-bottom:8px;">Змови реально послаблюють ворожі замки перед штурмом, рвуть чужі союзи, підривають династії або спалюють гарнізон. Перебіг видно у вікні «Рада» [V].</p>' +
              (actPlot
                ? '<p class="muted-note">Вже готується змова: <strong>' + DG.Utils.escapeHtml(actPlot.typeName) + '</strong> (' + actPlot.progressDays + '/' + actPlot.daysTotal + ' дн.).</p>'
                : Object.keys(DG.Council.PLOT_TYPES).map(function (pk) {
                    var pDef = DG.Council.PLOT_TYPES[pk];
                    var pCost = DG.Council.getPlotCost(state, pk);
                    var pChance = DG.Council.getPlotSuccessChance(state, house, pk);
                    return '<div style="margin-bottom:8px;padding:7px 8px;border:1px solid rgba(90,68,42,0.28);border-radius:4px;background:rgba(122,38,32,0.05);">' +
                      '<button class="btn-crimson btn-start-plot" data-ptype="' + pk + '" style="width:100%;text-align:left;font-size:12px;" ' + (state.resources.gold < pCost ? 'disabled' : '') + '>' +
                        DG.Utils.escapeHtml(pDef.name) + ' • ' + pCost + ' зол. • ' + (pDef.days || 15) + ' дн. • шанс ' + pChance + '%' +
                      '</button>' +
                      (pDef.effectSummary ? '<div style="font-size:11px;color:#2b4a28;margin-top:4px;"><strong>Ефект:</strong> ' + DG.Utils.escapeHtml(pDef.effectSummary) + '</div>' : '') +
                      (pDef.riskSummary ? '<div style="font-size:10.5px;color:#7a2620;margin-top:2px;"><strong>Ризик:</strong> ' + DG.Utils.escapeHtml(pDef.riskSummary) + '</div>' : '') +
                    '</div>';
                  }).join('')) +
            '</div>';
        }

        bodyHtml =
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<h3>Офіційна дипломатія</h3>' +
              '<p>Аудієнції й щедрі дари формують репутацію вашого Дому при дворі.</p>' +
              '<div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">' +
                '<button id="act-send-gift" class="btn-parchment" ' + (state.resources.gold < giftCost ? 'disabled' : '') + '>Подарувати золото (' + giftCost + ' зол. → +18 стосунків)</button>' +
                '<button id="act-audience" class="btn-iron" ' + (house.lastAudienceYear === state.date.year ? 'disabled' : '') + '>Попросити аудієнцію (Лід ' + lordStats.leadership + ' / Інт ' + lordStats.intrigue + ')</button>' +
              '</div>' +
            '</div>' +
            petitionHtml +
            claimHtml +
            plotsHtml +
            allyCampaignHtml +
            vassalizeHtml +
          '</div>';
      } else if (activeCastleTab === 'throne' && house.isKing) {
        var realmNobles = state.houses.filter(function (h) { return !h.isPlayer && !h.isKing; });
        var curTitleId = state.dynasty.royalTitle || null;
        var titlesHtml = Object.keys(DG.Dynasty.ROYAL_TITLES || {}).map(function (tKey) {
          var tDef = DG.Dynasty.ROYAL_TITLES[tKey];
          var owned = curTitleId === tKey;
          var canClaim = !owned && state.resources.fame >= tDef.fameReq && state.resources.gold >= tDef.goldCost && house.relation >= 20;
          return '<div class="smithy-recipe-row">' +
            '<span><strong>' + DG.Utils.escapeHtml(tDef.name) + '</strong> (+' + tDef.bonusRoster + ' стрій, +' + Math.round(tDef.taxBonus * 100) + '% податки)</span>' +
            '<button class="btn-tiny btn-claim-title" data-tid="' + tKey + '" ' + (canClaim ? '' : 'disabled') + '>' +
              (owned ? '✓ Надано' : (tDef.fameReq + ' Сл., ' + tDef.goldCost + ' зол.')) +
            '</button>' +
          '</div>';
        }).join('');

        bodyHtml =
          '<div class="parchment-grid">' +
            '<div class="parchment-card throne-card">' +
              '<h3>♛ Тронна зала: Вплив на Раду</h3>' +
              '<p>Підкупіть королівських радників або очорніть сусіднього князя перед троном.</p>' +
              '<button id="act-bribe-council" class="btn-parchment" ' + (state.resources.gold < 120 ? 'disabled' : '') + '>Підкупити радників (120 зол. → +22 стос.)</button>' +
              '<div style="margin-top:10px;">' +
                '<select id="slander-target-select" style="width:100%;padding:5px;margin-bottom:6px;">' +
                  realmNobles.map(function (nh) {
                    return '<option value="' + nh.id + '">Дім «' + DG.Utils.escapeHtml(nh.name) + '» (прихильність Короля: ' + (nh.kingRelation != null ? nh.kingRelation : 35) + ')</option>';
                  }).join('') +
                '</select>' +
                '<button id="act-slander-noble" class="btn-iron" ' + (house.lastSlanderYear === state.date.year || state.resources.gold < 75 ? 'disabled' : '') + '>Обмовити Князя (75 зол., Інт ' + lordStats.intrigue + ')</button>' +
              '</div>' +
            '</div>' +
            '<div class="parchment-card throne-card">' +
              '<h3>§ Дворянські титули Корони</h3>' +
              '<p>За високу Славу династії та стосунки (+20+) Король жалує вищі титули, що розширюють гвардію.</p>' +
              titlesHtml +
            '</div>' +
            (function () {
              var cf = DG.Dynasty.ensureCrownFactionSchema ? DG.Dynasty.ensureCrownFactionSchema(state) : null;
              if (!cf || (playerHouse && playerHouse.isKing)) return '';
              var cStr = DG.Dynasty.getCrownFactionStrength ? DG.Dynasty.getCrownFactionStrength(state, house.kingdomId) : { totalPower: 30, crownPower: 80, readyForWar: false };
              var kLords = state.houses.filter(function (h) { return h.kingdomId === house.kingdomId && !h.isKing && !h.isPlayer; });
              return '<div class="parchment-card throne-card" style="grid-column:1 / -1;">' +
                '<h3>♛ Боротьба за Корону (Фракція претендента)</h3>' +
                (!cf.active || cf.targetKingdomId !== house.kingdomId
                  ? '<p>Об\'єднайте незадоволених лордів королівства, щоб скинути Монарха та проголосити власну династію Королями.</p>' +
                    '<button id="act-create-crown-faction" class="btn-crimson">♛ Заснувати Фракцію Претендентів</button>'
                  : '<p>Сила вашої фракції: <strong>' + cStr.totalPower + '</strong> проти лоялістів Корони: <strong>' + cStr.crownPower + '</strong> (' +
                      (cf.activeWar ? '<span style="color:#8a1c1c;font-weight:700;">‡ ЙДЕ ВІЙНА ЗА КОРОНУ!</span>' : (cStr.readyForWar ? 'Можна виступати!' : 'Залучіть більше лордів')) + ').</p>' +
                    '<div class="smithy-recipes-grid" style="margin-bottom:8px;">' +
                      kLords.map(function (kl) {
                        var joined = cf.members.indexOf(kl.id) !== -1;
                        return '<div class="smithy-recipe-row">' +
                          '<span><strong>Дім «' + DG.Utils.escapeHtml(kl.name) + '»</strong> (стос. ' + kl.relation + ')</span>' +
                          (joined
                            ? '<span class="pill-dark good">✓ У фракції</span>'
                            : '<span style="display:flex;gap:4px;">' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="gold">Золото</button>' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="marriage" ' + (!kl.isAlly && kl.relation < 30 ? 'disabled' : '') + '>Союз</button>' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="intrigue">Інтрига</button>' +
                              '</span>') +
                        '</div>';
                      }).join('') +
                    '</div>' +
                    (cf.activeWar
                      ? '<button id="act-storm-crown-capital" class="btn-crimson" ' + (!isPartyHere ? 'disabled' : '') + '>' + (isPartyHere ? '‡ Штурмувати Столицю за Корону!' : 'Підведіть загін до столиці для штурму') + '</button>'
                      : '<button id="act-declare-crown-war" class="btn-crimson">‡ Оголосити Війну за Корону!</button>')) +
              '</div>';
            })() +
          '</div>';
      } else {
        var unmarriedMembers = [lord].concat(
          DG.Dynasty.getLivingChildren(state, lord.id).filter(function (c) {
            return c.age >= 16 && !c.spouseId;
          })
        ).filter(function (m) { return !m.spouseId && m.age >= 16; });

        if (!selectedMarriageTargetId || !unmarriedMembers.some(function (m) { return m.id === selectedMarriageTargetId; })) {
          selectedMarriageTargetId = unmarriedMembers.length ? unmarriedMembers[0].id : lord.id;
        }
        var targetMember = state.characters[selectedMarriageTargetId] || lord;

        var selectorHtml = unmarriedMembers.length > 0
          ? '<div style="margin-bottom:12px;"><strong>Кого видаємо / одружуємо: </strong>' +
              '<select id="marriage-target-select" style="padding:4px 8px;">' +
                unmarriedMembers.map(function (m) {
                  var role = m.id === lord.id ? 'Голова Дому' : (m.gender === 'male' ? 'Син' : 'Дочка');
                  return '<option value="' + m.id + '" ' + (m.id === targetMember.id ? 'selected' : '') + '>' +
                    DG.Utils.escapeHtml(m.name) + ' (' + role + ', ' + m.age + ' р.)</option>';
                }).join('') +
              '</select>' +
            '</div>'
          : '<p class="pill-dark bad" style="padding:8px;display:block;margin-bottom:12px;">У вашому Домі зараз немає неодружених повнолітніх членів (від 16 років).</p>';

        var cardsHtml = '<div class="parchment-grid">' +
          houseHeirs.map(function (cand, idx) {
            var assess = DG.Dynasty.getMarriageAssessment(state, house, cand, targetMember);
            var st = DG.Dynasty.getEffectiveStats(cand);
            var cTraits = (cand.traits || []).map(function (tid) {
              var t = DG.Data.TRAITS[tid];
              if (!t) return '';
              var cls = t.polarity === 'positive' ? 'good' : (t.polarity === 'negative' ? 'bad' : '');
              return '<span class="pill-dark ' + cls + '" title="' + DG.Utils.escapeHtml(t.desc) + '">' + DG.Utils.escapeHtml(t.name) + '</span>';
            }).join('');

            return '<div class="candidate-card">' +
              '<canvas id="cand-canvas-' + idx + '" width="72" height="72"></canvas>' +
              '<div style="flex:1;">' +
                '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(cand.name) + '</h4>' +
                '<div class="parchment-subtitle">' + cand.age + ' р. • ' + (cand.gender === 'female' ? 'Шляхтянка' : 'Шляхтич') + '</div>' +
                '<div style="font-size:11.5px;margin:4px 0;">Бій ' + st.combat + ' • Зах ' + st.defense + ' • Лід ' + st.leadership + ' • Інт ' + st.intrigue + '</div>' +
                '<div style="margin-bottom:6px;">' + (cTraits || '<span class="pill-dark">Без особливих рис</span>') + '</div>' +
                (assess.allowed && !castle.fallenToCrisis
                  ? '<button class="btn-parchment marry-btn" data-cand-id="' + cand.id + '">Укласти шлюб і союз (' + assess.dowryCost + ' зол.)</button>'
                  : '<div style="font-size:11.5px;color:#6b1818;font-style:italic;">' + DG.Utils.escapeHtml(castle.fallenToCrisis ? 'Місто захоплене кризою — шлюбні переговори неможливі.' : assess.reason) + '</div>') +
              '</div>' +
            '</div>';
          }).join('') +
          '</div>';

        bodyHtml = selectorHtml + cardsHtml;
      }

      container.innerHTML = headerHtml + renderQuickSupplyBar(churchExposed) + tabsHtml + bodyHtml;
      bindQuickSupplyHandlers();

      var bMarch = byId('act-march-here');
      if (bMarch) bMarch.onclick = function () {
        closeModal('castle-modal');
        DG.Main.marchToTile(castle.x, castle.y, castle.id, null);
      };

      container.querySelectorAll('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeCastleTab = btn.getAttribute('data-tab');
          renderBody();
        });
      });

      container.querySelectorAll('.btn-quick-disguise').forEach(function (qdBtn) {
        qdBtn.onclick = function () {
          if (DG.Roster && DG.Roster.toggleCurseDisguise) {
            DG.Roster.toggleCurseDisguise(state);
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody();
          }
        };
      });

      var bFallenWr = byId('btn-fallen-open-warroom');
      if (bFallenWr) bFallenWr.onclick = function () {
        openCrisisWarRoomModal(state);
      };

      if (activeCastleTab === 'court') {
        var npcCanvas = byId('npc-lord-canvas');
        if (npcCanvas) DG.Portrait.drawPortrait(npcCanvas, house.lord, house.heraldry.primary);
        houseHeirs.forEach(function (h, idx) {
          var hc = byId('court-heir-canvas-' + idx);
          if (hc) DG.Portrait.drawPortrait(hc, h, house.heraldry.primary);
        });

        var bBuyFood = byId('act-buy-npc-food');
        if (bBuyFood) bBuyFood.onclick = function () {
          if (!isPartyHere) return;
          var res = DG.Economy && DG.Economy.buySupplies ? DG.Economy.buySupplies(state, castle, 'npc_castle', house) : { ok: false };
          if (res.message) DG.Utils.showToast(res.message);
          if (!res.ok) return;
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bCastleMap = byId('act-buy-castle-map');
        if (bCastleMap) bCastleMap.onclick = function () {
          if (!isPartyHere || !DG.World.buyRegionalMap) return;
          var mRes = DG.World.buyRegionalMap(state, castle.x, castle.y, 45, castle);
          DG.Utils.showToast(mRes.message);
          if (mRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        bindEconomyHandlers(container, state, renderBody);

        var bCureHeal = byId('btn-castle-cure-healers');
        if (bCureHeal && DG.World && DG.World.cureCastlePlague) {
          bCureHeal.onclick = function () {
            var cRes = DG.World.cureCastlePlague(state, castle.id, 'healers');
            if (cRes.message) DG.Utils.showToast(cRes.message);
            if (cRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        }
        var bCureQuar = byId('btn-castle-cure-quarantine');
        if (bCureQuar && DG.World && DG.World.cureCastlePlague) {
          bCureQuar.onclick = function () {
            var cRes = DG.World.cureCastlePlague(state, castle.id, 'quarantine');
            if (cRes.message) DG.Utils.showToast(cRes.message);
            if (cRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        }

        container.querySelectorAll('.btn-buy-market-item').forEach(function (btn) {
          btn.onclick = function () {
            var itId = btn.getAttribute('data-item-id');
            var useDynStock = btn.getAttribute('data-dyn-stock') === '1';
            var mRes = DG.Economy && DG.Economy.buyMarketItem
              ? DG.Economy.buyMarketItem(state, itId, { loc: castle, checkCastleStock: useDynStock })
              : { ok: false };
            if (mRes.message) DG.Utils.showToast(mRes.message);
            if (!mRes.ok) return;
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody();
          };
        });

        var bOpenBm = byId('btn-open-black-market');
        if (bOpenBm && DG.WorldSim && DG.WorldSim.openBlackMarketStall) {
          bOpenBm.onclick = function () {
            var bmRes = DG.WorldSim.openBlackMarketStall(state, castle.id);
            DG.Utils.showToast(bmRes.message);
            if (bmRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        }
        container.querySelectorAll('.btn-bm-trade').forEach(function (btn) {
          btn.onclick = function () {
            if (!DG.WorldSim || !DG.WorldSim.tradeBlackMarket) return;
            var tRes = DG.WorldSim.tradeBlackMarket(state, castle.id, btn.getAttribute('data-bgid'), btn.getAttribute('data-mode'), 1);
            DG.Utils.showToast(tRes.message);
            if (tRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        var bTourney = byId('act-enter-tournament');
        if (bTourney) bTourney.onclick = function () {
          if (!state.tournament || !isPartyHere) return;
          var chSel = byId('tourney-champ-select');
          var champId = chSel ? chSel.value : (state.roster[0] && state.roster[0].id);
          var rNum = state.tournament.playerRound || 1;
          closeModal('castle-modal');
          DG.Main.launchCombat({
            kind: 'tournament_duel',
            title: 'Королівський Турнір — Раунд ' + rNum,
            tier: rNum,
            tournamentRound: rNum,
            championId: champId,
            isArena: true,
            weather: 'clear_day',
            heraldryColor: house.heraldry.primary
          });
        };
      } else if (activeCastleTab === 'hire') {
        castleHeroesHere.forEach(function (hero, hIdx) {
          var hc = byId('castle-hero-canvas-' + hIdx);
          if (hc && DG.Portrait) DG.Portrait.drawPortrait(hc, hero, hero.isRival ? '#8b2626' : '#c9a24b');
        });
        container.querySelectorAll('.btn-treat-hero').forEach(function (btn) {
          btn.onclick = function () {
            var hid = btn.getAttribute('data-hid');
            var res = DG.WorldSim && DG.WorldSim.treatWanderingHero ? DG.WorldSim.treatWanderingHero(state, hid) : { ok: false };
            if (res.message) DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });
        container.querySelectorAll('.btn-duel-hero').forEach(function (btn) {
          btn.onclick = function () {
            var hid = btn.getAttribute('data-hid');
            var prep = (DG.WorldSim && typeof DG.WorldSim.createHeroDuelEncounter === 'function')
              ? DG.WorldSim.createHeroDuelEncounter(state, hid)
              : null;
            if (prep && prep.ok && prep.encounter && DG.Main && typeof DG.Main.startCombat === 'function') {
              closeModal('castle-modal');
              DG.Main.startCombat(prep.encounter);
              return;
            }
            if (prep && prep.message) {
              DG.Utils.showToast(prep.message, 'danger');
              return;
            }
            var res = DG.WorldSim && DG.WorldSim.duelWanderingHero ? DG.WorldSim.duelWanderingHero(state, hid) : { ok: false };
            if (res.message) DG.Utils.showToast(res.message, res.won === false ? 'danger' : undefined);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });
        container.querySelectorAll('.btn-recruit-hero').forEach(function (btn) {
          btn.onclick = function () {
            var hid = btn.getAttribute('data-hid');
            var res = DG.WorldSim && DG.WorldSim.recruitWanderingHero ? DG.WorldSim.recruitWanderingHero(state, hid) : { ok: false };
            if (res.message) DG.Utils.showToast(res.message, res.ok ? undefined : 'danger');
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });
        var bCastLead = byId('btn-castle-tavern-lead');
        if (bCastLead) {
          bCastLead.onclick = function () {
            if (!DG.LivingStory || !DG.LivingStory.buyTavernLead) return;
            var res = DG.LivingStory.buyTavernLead(state, castle.id, castle.name);
            if (!res.ok) {
              DG.Utils.showToast(res.message, 'danger');
              return;
            }
            if (DG.Audio) DG.Audio.playSfx('coins');
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            var outEl = byId('castle-tavern-lead-result');
            if (outEl) {
              outEl.innerHTML =
                '<div style="padding:8px 10px;background:rgba(166,118,38,0.12);border:1px solid #9e7226;border-radius:4px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                  '<div style="flex:1;font-size:12px;color:#2b1f14;"><strong>✦ ' + DG.Utils.escapeHtml(res.title) + '</strong><div>' + DG.Utils.escapeHtml(res.text) + '</div></div>' +
                  '<button id="btn-jump-new-lead" class="btn-tiny">◎ Показати на карті</button>' +
                '</div>';
              var bJumpL = byId('btn-jump-new-lead');
              if (bJumpL) bJumpL.onclick = function () {
                closeModal('castle-modal');
                if (DG.Main && DG.Main.focusTile && typeof res.x === 'number') DG.Main.focusTile(res.x, res.y);
              };
            }
            bCastLead.disabled = true;
            bCastLead.textContent = '✓ Наводку позначено на карті';
            DG.Utils.showToast('❖ ' + res.title);
          };
        }
        container.querySelectorAll('.btn-rumor-jump').forEach(function (btn) {
          btn.onclick = function () {
            var rx = Number(btn.getAttribute('data-rx'));
            var ry = Number(btn.getAttribute('data-ry'));
            closeModal('castle-modal');
            if (DG.Main && DG.Main.focusTile && !isNaN(rx) && !isNaN(ry)) DG.Main.focusTile(rx, ry);
          };
        });

        var castleNpcGiversBind = (!castle.fallenToCrisis && DG.LivingStory && DG.LivingStory.getAvailableQuestGiversAtLocation)
          ? DG.LivingStory.getAvailableQuestGiversAtLocation(state, Object.assign({}, castle, { type: 'castle' }))
          : [];
        castleNpcGiversBind.forEach(function (g, gIdx) {
          var gc = byId('castle-qgiver-canvas-' + gIdx);
          if (gc && DG.Portrait) DG.Portrait.drawPortrait(gc, g, '#8a6228');
        });
        container.querySelectorAll('.btn-talk-castle-qgiver').forEach(function (btn) {
          btn.onclick = function () {
            var gObj = castleNpcGiversBind[Number(btn.getAttribute('data-gidx'))];
            if (!gObj) return;
            openNpcQuestDialogueModal(state, gObj, function () {
              renderBody();
            });
          };
        });

        var recPool = castleRecPool;
        recPool.forEach(function (rec, idx) {
          var rc = byId('castle-rec-canvas-' + idx);
          if (rc) DG.Portrait.drawPortrait(rc, rec, house.heraldry.primary);
        });
        container.querySelectorAll('.btn-hire-castle').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var rec = recPool[Number(btn.getAttribute('data-idx'))];
            if (!rec) return;
            var res = DG.Roster.hireFighter(state, rec, { location: house, poolKey: 'main' });
            DG.Utils.showToast(res.message);
            if (res.ok) {
              if (DG.Audio) DG.Audio.playSfx('coins');
              DG.Storage.saveGame(state);
              flashSaved();
              renderAll(state);
              renderBody();
            }
          });
        });

        var slPoolBind = castleSlavePool;
        slPoolBind.forEach(function (sl, sIdx) {
          var sc = byId('castle-slave-canvas-' + sIdx);
          if (sc) DG.Portrait.drawPortrait(sc, sl, '#4a2e20');
        });
        container.querySelectorAll('.btn-hire-castle-slave').forEach(function (btn) {
          btn.onclick = function () {
            var sl = slPoolBind[Number(btn.getAttribute('data-idx'))];
            if (!sl) return;
            var res = DG.Roster.hireFighter(state, sl, { location: house, poolKey: 'slave' });
            DG.Utils.showToast(res.message);
            if (res.ok) {
              if (DG.Audio) DG.Audio.playSfx('coins');
              DG.Storage.saveGame(state);
              flashSaved();
              renderAll(state);
              renderBody();
            }
          };
        });

        var offerList = DG.World.generateContractPoolForHouse
          ? DG.World.generateContractPoolForHouse(state, house)
          : [DG.World.generateContractForHouse(state, house)].filter(Boolean);
        container.querySelectorAll('.btn-accept-contract-offer').forEach(function (btn) {
          btn.onclick = function () {
            var idx = Number(btn.getAttribute('data-cidx'));
            var offer = offerList[idx];
            if (!offer) return;
            var aRes = DG.World.acceptContract
              ? DG.World.acceptContract(state, offer)
              : (function () { state.activeContract = offer; return { ok: true }; })();
            if (!aRes.ok) {
              DG.Utils.showToast(aRes.message || 'Не вдалося прийняти контракт.');
              return;
            }
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            if (offer.kind === 'escort_caravan' || offer.kind === 'escort_envoy') {
              closeModal('castle-modal');
              DG.Utils.showToast('▸ ' + (offer.kind === 'escort_envoy' ? 'Карета посланця вирушила' : 'Караван вирушив') + ' дорогами до «' + (offer.destCastleName || 'замку') + '»! Автосупровід увімкнено.');
            } else {
              DG.Utils.showToast('Контракт прийнято — ціль позначено на трекері!');
              renderBody();
            }
          };
        });
      } else if (activeCastleTab === 'diplomacy') {
        var bGift = byId('act-send-gift');
        if (bGift) bGift.onclick = function () {
          var res = DG.Dynasty.sendGift(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bAud = byId('act-audience');
        if (bAud) bAud.onclick = function () {
          var res = DG.Dynasty.requestAudience(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bSecretPact = byId('act-sign-secret-pact');
        if (bSecretPact) bSecretPact.onclick = function () {
          if (!DG.LivingStory || !DG.LivingStory.signSecretPact) return;
          var res = DG.LivingStory.signSecretPact(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bPetGold = byId('act-pet-gold');
        if (bPetGold) bPetGold.onclick = function () {
          var res = DG.Dynasty.submitKingPetition(state, house.id, 'gold');
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bPetVillage = byId('act-pet-village');
        if (bPetVillage) bPetVillage.onclick = function () {
          var res = DG.Dynasty.submitKingPetition(state, house.id, 'village');
          DG.Utils.showToast(res.message);
          if (res.territoryChanged) DG.Renderer.invalidateBuffers();
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bPetWar = byId('act-pet-war');
        if (bPetWar) bPetWar.onclick = function () {
          var res = DG.Dynasty.submitKingPetition(state, house.id, 'war_support');
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bFeud = byId('act-declare-feud');
        if (bFeud) bFeud.onclick = function () {
          var res = DG.Dynasty.declareBloodFeud(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bRaid = byId('act-feud-raid');
        if (bRaid) bRaid.onclick = function () {
          var res = DG.Dynasty.executeFeudRaid(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bTrial = byId('act-trial-combat');
        if (bTrial) bTrial.onclick = function () {
          if (!isPartyHere || (!house.isFeud && house.relation > -20)) return;
          closeModal('castle-modal');
          DG.Main.launchCombat({
            kind: 'trial_by_combat',
            title: 'Божий Суд проти Дому «' + house.name + '»',
            enemyHouseId: house.id,
            tier: 2,
            isArena: true,
            weather: 'clear_day',
            heraldryColor: house.heraldry.primary
          });
        };

        var bFabClaim = byId('act-fabricate-claim');
        if (bFabClaim) bFabClaim.onclick = function () {
          var res = DG.Dynasty.fabricateClaim(state, house.id);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };

        var bDeclClaim = byId('act-declare-claim-war');
        if (bDeclClaim) bDeclClaim.onclick = function () {
          var res = DG.Dynasty.declareClaimWar(state, house.id);
          if (res && (res.message || res.msg)) DG.Utils.showToast(res.message || res.msg);
          if (res.ok && res.encounter) {
            closeModal('castle-modal');
            DG.Main.launchCombat(res.encounter);
          }
        };

        var bStartStarve = byId('act-start-starve-siege');
        if (bStartStarve) bStartStarve.onclick = function () {
          if (!DG.World || !DG.World.startStarveSiege) return;
          var sRes = DG.World.startStarveSiege(state, castle.id);
          DG.Utils.showToast(sRes.message || sRes.msg);
          if (sRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        var bLiftSiege = byId('act-lift-siege');
        if (bLiftSiege) bLiftSiege.onclick = function () {
          if (DG.World && DG.World.liftStarveSiege) DG.World.liftStarveSiege(state);
          DG.Utils.showToast('Облогу замку «' + castle.name + '» знято.');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody();
        };

        var bStormSiege = byId('act-storm-siege');
        if (bStormSiege) bStormSiege.onclick = function () {
          var curS = state.activeSiege && state.activeSiege.castleId === castle.id ? state.activeSiege : null;
          var stPen = curS ? DG.Utils.clamp(1 - (curS.garrisonFood / Math.max(1, curS.maxGarrisonFood)), 0, 0.65) : 0;
          closeModal('castle-modal');
          DG.Main.launchCombat({
            kind: 'castle_siege',
            castleId: castle.id,
            enemyHouseId: house.id,
            title: 'Штурм замку «' + castle.name + '»',
            tier: house.isKing ? 3 : 2,
            starvePenalty: stPen,
            isCrownWar: Boolean(state.crownFaction && state.crownFaction.activeWar && house.isKing && state.crownFaction.targetKingdomId === house.kingdomId),
            worldX: castle.x,
            worldY: castle.y,
            heraldryColor: house.heraldry.primary
          });
        };

        var bAllyCamp = byId('act-ally-campaign');
        if (bAllyCamp) bAllyCamp.onclick = function () {
          var tSel = byId('ally-target-select');
          var res = DG.Dynasty.callAllyCampaign(state, house.id, tSel ? tSel.value : null);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        container.querySelectorAll('.btn-hire-marriage-elite').forEach(function (btn) {
          btn.onclick = function () {
            if (!DG.Dynasty.recruitMarriageElite) return;
            var res = DG.Dynasty.recruitMarriageElite(state, house.id, Number(btn.getAttribute('data-idx')));
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        container.querySelectorAll('.btn-vassalize-house').forEach(function (btn) {
          btn.onclick = function () {
            if (!DG.Dynasty.vassalizeHouse) return;
            var res = DG.Dynasty.vassalizeHouse(state, house.id, btn.getAttribute('data-mode'));
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        container.querySelectorAll('.btn-start-plot').forEach(function (btn) {
          btn.onclick = function () {
            if (!DG.Council) return;
            var res = DG.Council.startPlot(state, house.id, btn.getAttribute('data-ptype'));
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });
      } else if (activeCastleTab === 'throne' && house.isKing) {
        var bBribeC = byId('act-bribe-council');
        if (bBribeC) bBribeC.onclick = function () {
          var res = DG.Dynasty.bribeRoyalCouncil(state, house.id);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };
        var bSlan = byId('act-slander-noble');
        if (bSlan) bSlan.onclick = function () {
          var sSel = byId('slander-target-select');
          var res = DG.Dynasty.slanderNobleHouse(state, house.id, sSel ? sSel.value : null);
          DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderBody();
        };
        container.querySelectorAll('.btn-claim-title').forEach(function (btn) {
          btn.onclick = function () {
            var res = DG.Dynasty.claimRoyalTitle(state, house.id, btn.getAttribute('data-tid'));
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        var bCreateFac = byId('act-create-crown-faction');
        if (bCreateFac) bCreateFac.onclick = function () {
          var fRes = DG.Dynasty.createCrownFaction(state, house.kingdomId);
          DG.Utils.showToast(fRes.msg);
          if (fRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        container.querySelectorAll('.btn-recruit-fac').forEach(function (btn) {
          btn.onclick = function () {
            var rRes = DG.Dynasty.recruitLordToFaction(state, btn.getAttribute('data-hid'), btn.getAttribute('data-m'));
            DG.Utils.showToast(rRes.msg);
            if (rRes.ok || rRes.msg) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
          };
        });

        var bDeclCrownWar = byId('act-declare-crown-war');
        if (bDeclCrownWar) bDeclCrownWar.onclick = function () {
          var wRes = DG.Dynasty.declareCrownWar(state, house.kingdomId);
          DG.Utils.showToast(wRes.msg);
          if (wRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(); }
        };

        var bStormCap = byId('act-storm-crown-capital');
        if (bStormCap) bStormCap.onclick = function () {
          if (!isPartyHere) return;
          closeModal('castle-modal');
          DG.Main.launchCombat({
            kind: 'castle_siege',
            castleId: castle.id,
            enemyHouseId: house.id,
            title: 'Війна за Корону: Штурм «' + castle.name + '»',
            tier: 3,
            isCrownWar: true,
            worldX: castle.x,
            worldY: castle.y,
            heraldryColor: house.heraldry.primary
          });
        };
      } else {
        houseHeirs.forEach(function (cand, idx) {
          var cnv = byId('cand-canvas-' + idx);
          if (cnv) DG.Portrait.drawPortrait(cnv, cand, house.heraldry.primary);
        });

        var sel = byId('marriage-target-select');
        if (sel) {
          sel.addEventListener('change', function () {
            selectedMarriageTargetId = sel.value;
            renderBody();
          });
        }

        container.querySelectorAll('.marry-btn').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var candId = btn.getAttribute('data-cand-id');
            var res = DG.Dynasty.performMarriage(state, house.id, candId, selectedMarriageTargetId);
            DG.Utils.showToast(res.message);
            if (res.ok) {
              DG.Storage.saveGame(state);
              flashSaved();
              renderAll(state);
              renderBody();
            }
          });
        });
      }
    };

    renderBody();
    openModal('castle-modal');
  }

  function openChronicleModal(state) {
    var content = byId('chronicle-modal-content');
    var closeBtn = byId('chronicle-close-btn');
    var pending = state.pendingSuccession;

    // Якщо активне спадкування — забороняємо закрити вікно до обрання спадкоємця
    if (pending) {
      closeBtn.classList.add('hidden');
    } else {
      closeBtn.classList.remove('hidden');
    }

    var html =
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>Літопис Династії «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '»</h2>' +
          '<div class="parchment-subtitle">' + (pending ? 'Упокійся з миром, правителю. Настав час передати владу.' : 'Діяння, війни та спадок минулих поколінь') + '</div>' +
        '</div>' +
      '</div>';

    if (state.goldenAge && state.goldenAge.active) {
      var ga = state.goldenAge;
      html +=
        '<div class="parchment-card throne-card" style="margin-bottom:12px;">' +
          '<h3>♛ ЗОЛОТИЙ ВІК ДИНАСТІЇ (Рік ' + (ga.achievedYear || state.date.year) + ')</h3>' +
          '<p>Ви здолали фінальне Випробування Корони! Підсумковий рахунок династії: <strong>' + (ga.finalScore || 0) + ' очок</strong>.</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button id="btn-golden-continue" class="btn-iron">Продовжити вільну гру</button>' +
            '<button id="btn-golden-record" class="btn-parchment" ' + (ga.scoreRecorded ? 'disabled' : '') + '>' + (ga.scoreRecorded ? '✓ Зафіксовано в Літописі' : '§ Зафіксувати рахунок у Літописі') + '</button>' +
          '</div>' +
        '</div>';
    }

    if (DG.World && typeof DG.World.getCampaignSummary === 'function') {
      var cSum = DG.World.getCampaignSummary(state);
      html +=
        '<div class="campaign-summary-ledger" id="campaign-summary-ledger">' +
          '<div class="campaign-ledger-top">' +
            '<h3 class="campaign-ledger-title">§ Підсумки кампанії та оцінка династії</h3>' +
            '<div class="campaign-ledger-badges">' +
              '<span class="pill-dark">' + DG.Utils.escapeHtml(cSum.difficultyIcon + ' ' + cSum.difficultyName + ' (' + cSum.difficultyTag + ')') + '</span>' +
              '<span class="campaign-rank-badge">♛ ' + DG.Utils.escapeHtml(cSum.rankTitle) + ' • ' + cSum.dynastyScore + ' очок</span>' +
            '</div>' +
          '</div>' +
          '<div class="campaign-ledger-grid">' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.daysSurvived + ' дн.</div><div class="campaign-ledger-stat-lbl">Пережито (' + cSum.yearsSurvived + ' р., пок. ' + cSum.generations + ')</div></div>' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.battlesWon + '</div><div class="campaign-ledger-stat-lbl">Перемог у боях (' + cSum.enemiesKilled + ' ворогів)</div></div>' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.castlesControlled + '</div><div class="campaign-ledger-stat-lbl">Замків під стягом Дому</div></div>' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.livingHeirs + '</div><div class="campaign-ledger-stat-lbl">Живих родичів і спадкоємців</div></div>' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.crisesOvercome + '</div><div class="campaign-ledger-stat-lbl">Подоланих світових криз</div></div>' +
            '<div class="campaign-ledger-stat"><div class="campaign-ledger-stat-val">' + cSum.fame + '</div><div class="campaign-ledger-stat-lbl">Слава та престиж роду</div></div>' +
          '</div>' +
        '</div>';
    }

    if (pending) {
      var deceased = state.characters[pending.deceasedId];
      var ach = (deceased && deceased.achievements) || {};
      var yearsRuled = Math.max(1, state.date.year - ((deceased && deceased.reignStartYear) || state.date.year));
      var bBuilt = 0;
      if (state.castleUpgrades) {
        Object.keys(state.castleUpgrades).forEach(function (bk) { bBuilt += Math.max(0, (state.castleUpgrades[bk] || 1) - 1); });
      }
      var kids = deceased ? DG.Dynasty.getLivingChildren(state, deceased.id).slice().sort(function (a, b) { return (b.age || 0) - (a.age || 0); }) : [];

      html +=
        '<div class="chronicle-death-banner">' +
          '<canvas id="deceased-lord-canvas" width="96" height="96"></canvas>' +
          '<div style="flex:1;">' +
            '<h3 style="margin:0 0 4px;color:#4f1010;">✦ ' + DG.Utils.escapeHtml(deceased ? deceased.name : 'Правитель') + ' відійшов у вічність</h3>' +
            '<div style="font-size:13px;margin-bottom:6px;">Прожив <strong>' + (deceased ? deceased.age : '?') + ' р.</strong> • Правив <strong>' + yearsRuled + ' р.</strong> • Причина: <em>' + DG.Utils.escapeHtml(pending.causeOfDeath) + '</em></div>' +
            '<div style="font-size:12.5px;">Перемог у боях: <strong>' + (ach.battlesWon || 0) + '</strong> • Ворогів знищено: <strong>' + (ach.enemiesKilled || 0) + '</strong> • Споруд замку: <strong>+' + bBuilt + ' рів.</strong> • Слава: <strong>' + Math.floor(state.resources.fame) + '</strong></div>' +
            '<div style="font-size:11.5px;color:#4f3c28;margin-top:3px;">Шлюбів: ' + (ach.marriages || 0) + ' • Дітей: ' + (ach.childrenBorn || 0) + ' • Замків відвідано: ' + (ach.castlesVisited || 0) + ' • Подій: ' + (ach.eventsResolved || 0) + '</div>' +
          '</div>' +
        '</div>';

      html += '<h3 style="margin:0 0 10px;">Передача влади та Закон Спадкування (реакція світу -6..-14 стос.):</h3>';

      var adultKids = kids.filter(function (k) { return (k.age || 0) >= 16; });
      var rosterSuccessors = (DG.Dynasty.getEligibleRosterSuccessors) ? DG.Dynasty.getEligibleRosterSuccessors(state) : [];

      if (kids.length > 0) {
        var eldestId = kids[0].id;
        html += '<div class="parchment-grid" style="margin-bottom:16px;">' +
          kids.map(function (kid, idx) {
            var st = DG.Dynasty.getEffectiveStats(kid);
            var isRec = state.dynasty.designatedHeirId === kid.id;
            var isMinor = (kid.age || 0) < 16;
            var isBypass = kid.id !== eldestId;
            var tHtml = (kid.traits || []).map(function (tid) {
              var t = DG.Data.TRAITS[tid];
              return t ? '<span class="pill-dark">' + DG.Utils.escapeHtml(t.name) + '</span>' : '';
            }).join('');
            return '<div class="candidate-card">' +
              '<canvas id="succ-heir-canvas-' + idx + '" width="72" height="72"></canvas>' +
              '<div style="flex:1;">' +
                '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(kid.name) + (kid.id === eldestId ? ' (Старший)' : '') + (isRec ? ' ★' : '') + '</h4>' +
                '<div class="parchment-subtitle">' + kid.age + ' р. • ' + (kid.gender === 'male' ? 'Син' : 'Дочка') + (isMinor ? ' • <b>Регентство до 16 р.</b>' : '') + '</div>' +
                '<div style="font-size:11.5px;margin:4px 0;">Бій ' + st.combat + ' • Зах ' + st.defense + ' • Лід ' + st.leadership + ' • Інт ' + st.intrigue + '</div>' +
                '<div style="margin-bottom:8px;">' + (tHtml || '<span class="pill-dark">Звичайна вдача</span>') + '</div>' +
                (isBypass ? '<div style="font-size:10.5px;color:#8a2020;margin-bottom:4px;">◆ Обхід старшого викличе образу (-12 Слави)</div>' : '') +
                '<button class="btn-parchment btn-crown-heir" data-heir-id="' + kid.id + '">Прийняти владу</button>' +
              '</div>' +
            '</div>';
          }).join('') +
          '</div>';
      }

      if (adultKids.length === 0) {
        var loyalVet = DG.Dynasty.getMostLoyalVeteran ? DG.Dynasty.getMostLoyalVeteran(state) : null;
        var suggestedPool = (DG.Data && Array.isArray(DG.Data.HOUSE_NAMES)) ? DG.Data.HOUSE_NAMES.filter(function (hn) { return hn !== state.dynasty.houseName; }) : [];
        var suggestedHouse = suggestedPool.length ? suggestedPool[Math.floor(Math.random() * suggestedPool.length)] : 'Нової Зорі';
        html +=
          '<div class="parchment-card" style="margin-bottom:16px;border-color:#7d1a1a;">' +
            '<h4 style="margin:0 0 6px;color:#5c1616;">‡ Дорослі спадкоємці в Домі «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» відсутні</h4>' +
            '<p style="margin:0 0 10px;">Ви можете завершити літопис згаслої династії або передати командування живому бійцю загону — він стане новим Лордом і заснує власний Дім, зберігши військо та скарбницю.</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
              '<button id="btn-end-dynasty-chronicle" class="btn-crimson">✦ Завершити літопис династії</button>' +
              (kids.length === 0 ? '<button id="btn-accept-cousin" class="btn-parchment">Передати владу далекому родичу (-40% Слави)</button>' : '') +
              (kids.length === 0 && loyalVet ? '<button id="btn-accept-veteran" class="btn-iron">Назвати ветерана спадкоємцем роду (' + DG.Utils.escapeHtml(loyalVet.name) + ')</button>' : '') +
            '</div>' +
            (rosterSuccessors.length
              ? '<div style="border-top:1px solid rgba(72,56,37,0.28);padding-top:10px;">' +
                  '<h4 style="margin:0 0 6px;">♛ Обрати наступника із загону (Нова династія)</h4>' +
                  '<div style="margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                    '<label for="new-dynasty-name-input" style="font-size:12px;font-weight:700;">Назва нового Дому:</label>' +
                    '<input id="new-dynasty-name-input" type="text" value="' + DG.Utils.escapeHtml(suggestedHouse) + '" maxlength="32" style="padding:4px 8px;border:1px solid #7d623b;background:#f7eed9;color:#2b1f14;font-weight:700;min-width:210px;" />' +
                  '</div>' +
                  '<div class="parchment-grid">' +
                    rosterSuccessors.map(function (rf, rIdx) {
                      return '<div class="candidate-card">' +
                        '<canvas id="succ-roster-canvas-' + rIdx + '" width="64" height="64"></canvas>' +
                        '<div style="flex:1;">' +
                          '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(rf.name) + '</h4>' +
                          '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(rf.role || 'Найманець') + ' • Рів. ' + (rf.level || 1) + '</div>' +
                          '<div style="font-size:11.5px;margin:4px 0;">HP ' + (rf.hp || rf.maxHp) + '/' + rf.maxHp + ' • Бій ' + rf.meleeSkill + ' • Зах ' + rf.meleeDef + '</div>' +
                          '<button class="btn-parchment btn-promote-roster-successor" data-fighter-id="' + rf.id + '">Обрати наступника і заснувати Дім</button>' +
                        '</div>' +
                      '</div>';
                    }).join('') +
                  '</div>' +
                '</div>'
              : '<p class="muted-note">У загоні не лишилося живих бійців, здатних продовжити похід.</p>') +
          '</div>';
      }
    }

    var activeWanderingHeroes = (state.wanderingHeroes || []).filter(function (h) { return h && h.status === 'wandering'; });
    html += '<div class="parchment-tabs" style="margin-top:8px;">' +
      '<button id="chr-tab-dynasty" class="tab-btn active">Літопис правителів (' + ((state.chronicle || []).length) + ')</button>' +
      '<button id="chr-tab-world" class="tab-btn">§ Хроніка Континенту (' + ((state.worldChronicle || []).length) + ')</button>' +
      '<button id="chr-tab-heroes" class="tab-btn">★ Мандрівні герої (' + activeWanderingHeroes.length + ')</button>' +
    '</div>';

    html += '<div id="chr-pane-dynasty">';
    html += '<h3 style="margin:8px 0;">Хроніка минулих правителів</h3>';
    if (!state.chronicle || state.chronicle.length === 0) {
      html += '<p class="parchment-subtitle">Поки що жоден правитель Дому не завершив свій земний шлях.</p>';
    } else {
      html += state.chronicle.map(function (entry) {
        var traitsTxt = (entry.traits || []).map(function (tid) {
          return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : tid;
        }).join(', ');
        return '<div class="chronicle-entry">' +
          '<h4>' + DG.Utils.escapeHtml(entry.name) + ' (' + entry.reignStart + '–' + entry.reignEnd + ' рр., прожив ' + entry.ageAtDeath + ' р.)</h4>' +
          '<div style="font-size:12.5px;">Причина смерті: ' + DG.Utils.escapeHtml(entry.causeOfDeath) + '</div>' +
          '<div style="font-size:12px;color:#4f3c28;margin-top:2px;">Риси: ' + DG.Utils.escapeHtml(traitsTxt || '—') + ' • Дітей: ' + entry.achievements.childrenBorn + ' • Шлюбів: ' + entry.achievements.marriages + ' • Слава на час смерті: ' + entry.fameAtDeath + '</div>' +
          '</div>';
      }).join('');
    }
    html += '</div>';

    html += '<div id="chr-pane-world" class="hidden">';
    var activeWorldEvts = state.worldEvents || [];
    if (activeWorldEvts.length > 0) {
      html += '<h3 style="margin:8px 0 6px;">Живі події краю зараз</h3>';
      html += activeWorldEvts.map(function (we) {
        return '<div class="world-event-banner">✦ <strong>' + DG.Utils.escapeHtml(we.title) + '</strong> (' +
          DG.Utils.escapeHtml(we.castleName || we.houseName || 'Край') + ') — ' +
          DG.Utils.escapeHtml(we.desc) + ' <em>(ще ' + (we.monthsLeft || 1) + ' міс.)</em></div>';
      }).join('');
    }

    var dipObj = state.aiDiplomacy || {};
    var houseNameById = function (hid) {
      var hh = (state.houses || []).find(function (x) { return x.id === hid; });
      return hh ? ('«' + hh.name + '»') : 'невідомий Дім';
    };
    var webItems = [];
    (dipObj.coalitions || []).forEach(function (col) {
      webItems.push('<div>◈ <strong>Коаліція «' + DG.Utils.escapeHtml(col.name) + '»</strong> проти Дому ' + DG.Utils.escapeHtml(houseNameById(col.targetHouseId)) + ' <em>(ще ' + (col.monthsLeft || 1) + ' міс.)</em></div>');
    });
    (dipObj.vendettas || []).forEach(function (v) {
      webItems.push('<div>† Кровна ворожнеча: ' + DG.Utils.escapeHtml(houseNameById(v.houseA)) + ' ‡ ' + DG.Utils.escapeHtml(houseNameById(v.houseB)) + ' — ' + DG.Utils.escapeHtml(v.reason) + '</div>');
    });
    (dipObj.bloodTies || []).slice(0, 4).forEach(function (bt) {
      webItems.push('<div>❖ Кровний союз: ' + DG.Utils.escapeHtml(houseNameById(bt.houseA)) + ' та ' + DG.Utils.escapeHtml(houseNameById(bt.houseB)) + ' (з ' + bt.sinceYear + ' р.)</div>');
    });
    if (webItems.length > 0) {
      html += '<div class="parchment-card" style="margin:8px 0;"><h3>♛ Кровні зв\'язки, коаліції та суперництво Домів</h3><div style="font-size:12px;display:flex;flex-direction:column;gap:4px;">' + webItems.join('') + '</div></div>';
    }

    var activeShocks = state.economyShocks || [];
    if (activeShocks.length > 0) {
      html += '<div class="parchment-card" style="margin:8px 0;"><h3>❖ Живі ринкові чутки континенту</h3>' +
        activeShocks.map(function (sh) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(72,56,37,0.16);font-size:12px;">' +
            '<span>' + (sh.icon || '◈') + ' <strong>' + DG.Utils.escapeHtml(sh.title) + ':</strong> ' + DG.Utils.escapeHtml(sh.rumor) + '</span>' +
            '<button class="btn-tiny btn-chr-jump" data-cx="' + sh.x + '" data-cy="' + sh.y + '">◎</button>' +
          '</div>';
        }).join('') +
      '</div>';
    }

    var crisisLog = (state.crisis && Array.isArray(state.crisis.historyLog)) ? state.crisis.historyLog : [];
    if (crisisLog.length > 0) {
      html += '<div class="parchment-card" style="margin:8px 0;"><h3>⚑ Літопис Континентальних Криз</h3>' +
        crisisLog.slice(0, 6).map(function (cl) {
          var badge = cl.outcome === 'crisis_victory'
            ? '<span class="pill-dark bad">† Світ упав</span>'
            : (cl.outcome === 'world_victory'
              ? '<span class="pill-dark good">★ Світ вистояв сам</span>'
              : '<span class="pill-dark good">♛ Перемога Династії</span>');
          return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(72,56,37,0.16);font-size:12px;">' +
            '<span><strong>' + DG.Utils.escapeHtml(cl.name) + '</strong> (' + cl.year + ' р., ' + (cl.daysElapsed || 30) + ' дн., спротив ' + (cl.worldDefense || 0) + '%)</span>' +
            badge +
          '</div>';
        }).join('') +
      '</div>';
    }

    html += '<h3 style="margin:8px 0;">Хроніка Домів та Континенту</h3>';
    var wChr = state.worldChronicle || [];
    if (wChr.length === 0) {
      html += '<p class="parchment-subtitle">На континенті поки панує затишшя — новин із далеких замків ще не надходило.</p>';
    } else {
      html += wChr.map(function (wn) {
        return '<div class="chronicle-entry">' +
          '<div style="font-size:11px;color:#6b4e2d;font-weight:700;">[' + DG.Utils.escapeHtml(wn.date) + ' • ' + DG.Utils.escapeHtml(wn.region || 'Континент') + ']</div>' +
          '<div style="font-size:13px;">' + DG.Utils.escapeHtml(wn.headline) + '</div>' +
        '</div>';
      }).join('');
    }
    html += '</div>';

    html += '<div id="chr-pane-heroes" class="hidden">';
    html += '<h3 style="margin:8px 0;">Вільні авантюристи та мандрівні герої континенту</h3>';
    html += '<p class="parchment-subtitle" style="margin-bottom:8px;">Іменні герої самостійно подорожують між замками, змагаються на турнірах і старіють. Завітайте до таверни їхнього замку, щоб пригостити, викликати на поєдинок або запросити до Гвардії.</p>';
    if (activeWanderingHeroes.length === 0) {
      html += '<p class="parchment-subtitle">Зараз усі знамениті шукачі пригод у далеких походах.</p>';
    } else {
      html += '<div class="parchment-grid">' +
        activeWanderingHeroes.map(function (hero, idx) {
          var badge = hero.isRival
            ? '<span class="pill-dark bad">† Суперник</span>'
            : ((hero.relation || 0) >= 20 ? '<span class="pill-dark good">Прихильний</span>' : '<span class="pill-dark">Вільний</span>');
          var locText = hero.traveling ? ('У дорозі до «' + hero.castleName + '»') : ('Таверна «' + hero.castleName + '»');
          return '<div class="candidate-card">' +
            '<canvas id="chronicle-hero-canvas-' + idx + '" width="72" height="72" style="width:60px;height:60px;border:2px solid #9c7a3c;border-radius:4px;background:#141216;flex-shrink:0;"></canvas>' +
            '<div style="flex:1;">' +
              '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(hero.name) + ' ' + badge + '</h4>' +
              '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(hero.role) + ' • ' + hero.age + ' р. • Слава ' + hero.fame + ' • ★ ' + (hero.tournamentWins || 0) + '</div>' +
              '<div style="font-size:11.5px;margin:2px 0;">◎ ' + DG.Utils.escapeHtml(locText) + '</div>' +
              (hero.deeds && hero.deeds[0] ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(hero.deeds[0]) + '</div>' : '') +
              '<button class="btn-tiny btn-chr-jump" style="margin-top:4px;" data-cx="' + hero.x + '" data-cy="' + hero.y + '">◎ Показати на карті</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
    }
    html += '</div>';

    content.innerHTML = html;

    activeWanderingHeroes.forEach(function (hero, idx) {
      var hc = byId('chronicle-hero-canvas-' + idx);
      if (hc && DG.Portrait) DG.Portrait.drawPortrait(hc, hero, hero.isRival ? '#8b2626' : '#c9a24b');
    });
    content.querySelectorAll('.btn-chr-jump').forEach(function (btn) {
      btn.onclick = function () {
        var cx = Number(btn.getAttribute('data-cx'));
        var cy = Number(btn.getAttribute('data-cy'));
        closeModal('chronicle-modal');
        if (DG.Main && DG.Main.focusTile && !isNaN(cx) && !isNaN(cy)) DG.Main.focusTile(cx, cy);
      };
    });

    var tDynBtn = byId('chr-tab-dynasty');
    var tWorBtn = byId('chr-tab-world');
    var tHerBtn = byId('chr-tab-heroes');
    var pDyn = byId('chr-pane-dynasty');
    var pWor = byId('chr-pane-world');
    var pHer = byId('chr-pane-heroes');
    var switchChrTab = function (active) {
      if (tDynBtn) tDynBtn.classList.toggle('active', active === 'dynasty');
      if (tWorBtn) tWorBtn.classList.toggle('active', active === 'world');
      if (tHerBtn) tHerBtn.classList.toggle('active', active === 'heroes');
      if (pDyn) pDyn.classList.toggle('hidden', active !== 'dynasty');
      if (pWor) pWor.classList.toggle('hidden', active !== 'world');
      if (pHer) pHer.classList.toggle('hidden', active !== 'heroes');
    };
    if (tDynBtn) tDynBtn.onclick = function () { switchChrTab('dynasty'); };
    if (tWorBtn) tWorBtn.onclick = function () { switchChrTab('world'); };
    if (tHerBtn) tHerBtn.onclick = function () { switchChrTab('heroes'); };

    if (pending) {
      var deceasedChar = state.characters[pending.deceasedId];
      var decCanvas = byId('deceased-lord-canvas');
      if (decCanvas && deceasedChar) {
        DG.Portrait.drawPortrait(decCanvas, deceasedChar, state.dynasty.heraldry.primary);
      }

      var kidsList = deceasedChar ? DG.Dynasty.getLivingChildren(state, deceasedChar.id).slice().sort(function (a, b) { return (b.age || 0) - (a.age || 0); }) : [];
      kidsList.forEach(function (kid, idx) {
        var kc = byId('succ-heir-canvas-' + idx);
        if (kc) DG.Portrait.drawPortrait(kc, kid, state.dynasty.heraldry.primary);
      });

      content.querySelectorAll('.btn-crown-heir').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var hid = btn.getAttribute('data-heir-id');
          DG.Dynasty.applySuccession(state, hid);
          DG.Storage.saveGame(state);
          flashSaved();
          closeModal('chronicle-modal');
          renderAll(state);
          if (DG.Main && DG.Main.centerOnParty) DG.Main.centerOnParty();
          DG.Utils.showToast('Влада перейшла до нового Голови Дому!');
        });
      });

      var bCousin = byId('btn-accept-cousin');
      if (bCousin) {
        bCousin.addEventListener('click', function () {
          DG.Dynasty.applySuccession(state, null);
          DG.Storage.saveGame(state);
          flashSaved();
          closeModal('chronicle-modal');
          renderAll(state);
          if (DG.Main && DG.Main.centerOnParty) DG.Main.centerOnParty();
        });
      }

      var bVet = byId('btn-accept-veteran');
      if (bVet) {
        bVet.addEventListener('click', function () {
          DG.Dynasty.applySuccession(state, null, { mode: 'veteran' });
          DG.Storage.saveGame(state);
          flashSaved();
          closeModal('chronicle-modal');
          renderAll(state);
          if (DG.Main && DG.Main.centerOnParty) DG.Main.centerOnParty();
          DG.Utils.showToast('Вірний ветеран прийняв прапор династії!');
        });
      }

      var succRosterBind = (DG.Dynasty.getEligibleRosterSuccessors) ? DG.Dynasty.getEligibleRosterSuccessors(state) : [];
      succRosterBind.forEach(function (rf, rIdx) {
        var rc = byId('succ-roster-canvas-' + rIdx);
        if (rc) DG.Portrait.drawPortrait(rc, rf, state.dynasty.heraldry.primary);
      });
      content.querySelectorAll('.btn-promote-roster-successor').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var fid = btn.getAttribute('data-fighter-id');
          var nameInp = byId('new-dynasty-name-input');
          var customHouseName = nameInp ? nameInp.value.trim() : '';
          var pRes = DG.Dynasty.promoteRosterSuccessor(state, fid, { newHouseName: customHouseName });
          if (!pRes || !pRes.ok) {
            DG.Utils.showToast((pRes && pRes.message) || 'Не вдалося обрати наступника.');
            return;
          }
          DG.Storage.saveGame(state);
          flashSaved();
          closeModal('chronicle-modal');
          renderAll(state);
          if (DG.Main && DG.Main.centerOnParty) DG.Main.centerOnParty();
          DG.Utils.showToast('♛ Засновано нову династію «' + pRes.houseName + '» на чолі з ' + pRes.newLord.name + '!');
        });
      });

      var bEndChronicle = byId('btn-end-dynasty-chronicle');
      if (bEndChronicle) {
        bEndChronicle.addEventListener('click', function () {
          state.chronicleEnded = true;
          if (DG.Storage && typeof DG.Storage.recordHallOfFame === 'function') {
            DG.Storage.recordHallOfFame(state, 'Династія згасла без дорослого спадкоємця', { isVictory: false });
          }
          if (DG.Storage && typeof DG.Storage.saveAuto === 'function') {
            DG.Storage.saveAuto(state, 'dynasty_ended');
          }
          var entries = state.chronicle || [];
          content.innerHTML =
            '<div class="parchment-header">' +
              '<div>' +
                '<h2>✦ Літопис Дому «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» Завершено</h2>' +
                '<div class="parchment-subtitle">Рік завершення: ' + (state.date ? state.date.year : 1142) + ' • Поколінь правителів: ' + entries.length + ' • Підсумкова Слава: ' + Math.floor(state.resources.fame || 0) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="parchment-card" style="margin-bottom:14px;">' +
              '<p>Прапор роду «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» опущено назавжди. Усі звитяги й падіння вписано золотом і кров\'ю до Залу Слави та сторінок історії краю.</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                '<button id="btn-start-fresh-dynasty" class="btn-crimson">♛ Започаткувати нову династію</button>' +
                '<button id="btn-open-hof-after-end" class="btn-parchment">★ Відкрити Зал Слави</button>' +
              '</div>' +
            '</div>' +
            (entries.length
              ? entries.map(function (entry) {
                  return '<div class="chronicle-entry">' +
                    '<h4>' + DG.Utils.escapeHtml(entry.name) + ' (' + entry.reignStart + '–' + entry.reignEnd + ' рр., прожив ' + entry.ageAtDeath + ' р.)</h4>' +
                    '<div style="font-size:12px;">' + DG.Utils.escapeHtml(entry.causeOfDeath) + ' • Слава: ' + entry.fameAtDeath + '</div>' +
                  '</div>';
                }).join('')
              : '');
          var bFresh = byId('btn-start-fresh-dynasty');
          if (bFresh) {
            bFresh.onclick = function () {
              closeModal('chronicle-modal');
              var bNew = byId('btn-new-game');
              if (bNew) bNew.click();
            };
          }
          var bHofEnd = byId('btn-open-hof-after-end');
          if (bHofEnd) {
            bHofEnd.onclick = function () {
              openHallOfFameModal();
            };
          }
        });
      }
    }

    var bGoldCont = byId('btn-golden-continue');
    if (bGoldCont) bGoldCont.onclick = function () { closeModal('chronicle-modal'); };
    var bGoldRec = byId('btn-golden-record');
    if (bGoldRec && state.goldenAge && !state.goldenAge.scoreRecorded) {
      bGoldRec.onclick = function () {
        state.goldenAge.scoreRecorded = true;
        var lordNow = state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
        state.worldChronicle = state.worldChronicle || [];
        state.worldChronicle.unshift({
          date: DG.Utils.formatDate(state.date),
          year: state.date ? state.date.year : 1142,
          region: 'Континент',
          kind: 'dynasty',
          headline: '♛ ЗОЛОТИЙ ВІК: Правитель ' + (lordNow ? lordNow.name : 'Династія') + ' зафіксував історичний тріумф (' + (state.goldenAge.finalScore || 0) + ' очок)!'
        });
        if (DG.Storage && typeof DG.Storage.recordHallOfFame === 'function') {
          DG.Storage.recordHallOfFame(state, 'Золотий Вік — Перемога над фінальною кризою', { isVictory: true, force: true });
        }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        openChronicleModal(state);
      };
    }

    openModal('chronicle-modal');
  }

  function openChildLifecycleModal(state, pendingEvt) {
    if (!state || !pendingEvt) return;
    var content = byId('event-modal-content');
    if (!content) return;

    if (pendingEvt.kind === 'regent_usurp') {
      var reg = state.dynasty.regent || { name: 'Регент', opinion: -30 };
      content.innerHTML =
        '<div class="parchment-header"><div><h2>♛ Змова регента при дворі!</h2><div class="parchment-subtitle">Регентство загрожує владі спадкоємця</div></div></div>' +
        '<p style="font-size:14.5px;line-height:1.5;margin-bottom:14px;">Регент <strong>' + DG.Utils.escapeHtml(reg.name) + '</strong> (' + DG.Utils.escapeHtml(reg.roleName || 'Регент') + ') через низьку лояльність (' + (reg.opinion || 0) + ') намагається узурпувати печатку Дому!</p>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<button class="btn-parchment btn-regent-act" data-ract="bribe">Підкупити регента й заспокоїти амбіції (75 зол.)</button>' +
          '<button class="btn-iron btn-regent-act" data-ract="intrigue">Притиснути компроматом Таємного Радника (Інтрига)</button>' +
          '<button class="btn-crimson btn-regent-act" data-ract="purge">Арештувати регента силою гвардії (-10 Слави)</button>' +
        '</div>';
      content.querySelectorAll('.btn-regent-act').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Dynasty.resolveRegentUsurp(state, btn.getAttribute('data-ract'));
          DG.Utils.showToast(res.message);
          closeModal('event-modal');
          DG.Storage.saveGame(state);
          renderAll(state);
        };
      });
      openModal('event-modal');
      return;
    }

    var child = state.characters[pendingEvt.childId];
    if (!child) {
      state.pendingChildEvent = null;
      return;
    }

    if (pendingEvt.kind === 'choose_path') {
      var mentors = [];
      if (state.council && state.council.members) {
        Object.keys(state.council.members).forEach(function (rk) {
          var m = state.council.members[rk];
          if (m) mentors.push({ id: m.id, label: m.name + ' (' + DG.Council.ROLES[rk].title + ', навик ' + m.skill + ')' });
        });
      }
      (state.roster || []).concat(state.reserve || []).forEach(function (f) {
        if (!f.isLord && !f.isHeir) mentors.push({ id: f.id, label: f.name + ' (' + f.role + ', Рів. ' + (f.level || 1) + ')' });
      });

      var mentorSelHtml = mentors.length
        ? '<div style="margin:10px 0;"><strong>Наставник / Опікун: </strong><select id="child-mentor-sel" style="padding:4px 8px;max-width:100%;">' +
            '<option value="">Традиційне двірське навчання</option>' +
            mentors.map(function (mn) { return '<option value="' + mn.id + '">' + DG.Utils.escapeHtml(mn.label) + '</option>'; }).join('') +
          '</select></div>'
        : '';

      content.innerHTML =
        '<div class="parchment-header">' +
          '<canvas id="child-evt-portrait" width="96" height="96" style="width:72px;height:72px;border:2px solid #725634;border-radius:4px;background:#141216;image-rendering:auto;"></canvas>' +
          '<div><h2>§ Виховання: ' + DG.Utils.escapeHtml(child.name) + ' (' + child.age + ' р.)</h2>' +
          '<div class="parchment-subtitle">Оберіть життєвий шлях та опікуна до 16-річчя</div></div>' +
        '</div>' +
        mentorSelHtml +
        '<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">' +
          Object.keys(DG.Dynasty.GUARDIAN_TYPES).map(function (gk) {
            var gd = DG.Dynasty.GUARDIAN_TYPES[gk];
            return '<button class="btn-parchment btn-pick-child-path" data-gtype="' + gk + '" style="text-align:left;">' +
              '<strong>' + DG.Utils.escapeHtml(gd.name) + '</strong><br/><span style="font-size:11.5px;font-weight:400;">' + DG.Utils.escapeHtml(gd.desc) + '</span>' +
            '</button>';
          }).join('') +
        '</div>';

      var pCan = byId('child-evt-portrait');
      if (pCan) DG.Portrait.drawPortrait(pCan, child, state.dynasty.heraldry.primary);

      content.querySelectorAll('.btn-pick-child-path').forEach(function (btn) {
        btn.onclick = function () {
          var selEl = byId('child-mentor-sel');
          var res = DG.Dynasty.assignGuardian(state, child.id, btn.getAttribute('data-gtype'), selEl ? selEl.value : null);
          state.pendingChildEvent = null;
          DG.Utils.showToast(res.message);
          closeModal('event-modal');
          DG.Storage.saveGame(state);
          renderAll(state);
        };
      });
      openModal('event-modal');
      return;
    }

    // upbringing event
    var evt = (DG.Dynasty.CHILD_UPBRINGING_EVENTS || []).find(function (e) { return e.id === pendingEvt.eventId; });
    if (!evt) {
      state.pendingChildEvent = null;
      return;
    }
    content.innerHTML =
      renderEventBannerHtml('castle', child.id || child.name) +
      '<div class="parchment-header">' +
        '<canvas id="child-evt-portrait" width="96" height="96" style="width:72px;height:72px;border:2px solid #725634;border-radius:4px;background:#141216;image-rendering:auto;"></canvas>' +
        '<div><h2>§ Юність ' + DG.Utils.escapeHtml(child.name) + ': ' + DG.Utils.escapeHtml(evt.title) + '</h2>' +
        '<div class="parchment-subtitle">' + child.age + ' років • Формування характеру спадкоємця</div></div>' +
      '</div>' +
      '<p style="font-size:14.5px;line-height:1.5;margin-bottom:14px;">' + DG.Utils.escapeHtml(evt.text) + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        evt.choices.map(function (c, idx) {
          return '<button class="btn-parchment btn-child-upbring" data-cidx="' + idx + '" style="text-align:left;">' + DG.Utils.escapeHtml(c.label) + '</button>';
        }).join('') +
      '</div>';
    var pCan2 = byId('child-evt-portrait');
    if (pCan2) DG.Portrait.drawPortrait(pCan2, child, state.dynasty.heraldry.primary);

    content.querySelectorAll('.btn-child-upbring').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Dynasty.resolveChildUpbringingChoice(state, child.id, evt.id, Number(btn.getAttribute('data-cidx')));
        DG.Utils.showToast(res.message);
        closeModal('event-modal');
        DG.Storage.saveGame(state);
        renderAll(state);
      };
    });
    openModal('event-modal');
  }

  function openFamilyModal(state) {
    var content = byId('family-modal-content');
    var lord = state.characters[state.dynasty.currentLordId];
    var spouse = lord && lord.spouseId ? state.characters[lord.spouseId] : null;
    var kids = lord ? DG.Dynasty.getLivingChildren(state, lord.id) : [];
    var ancestors = (state.chronicle || []).map(function (c) { return state.characters[c.charId]; }).filter(Boolean);

    var makeCard = function (ch, tag, isRuler) {
      var chFem = DG.Portrait ? DG.Portrait.normalizeGender(ch) === 'female' : (ch.gender === 'female');
      return '<div class="tree-node ' + (isRuler ? 'ruler-node' : '') + '">' +
        '<canvas data-char-id="' + ch.id + '" width="80" height="80"></canvas>' +
        '<div>' +
          '<div style="font-weight:700;font-size:13.5px;">' + DG.Utils.escapeHtml(ch.name) + '</div>' +
          '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(tag) + ' • ' + ch.age + ' р.' + (ch.isAlive ? '' : (chFem ? ' (померла)' : ' (помер)')) + '</div>' +
        '</div>' +
      '</div>';
    };

    var html =
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>Родовід Дому «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '»</h2>' +
          '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(state.dynasty.motto) + '</div>' +
        '</div>' +
      '</div>';

    if (ancestors.length > 0) {
      html += '<div class="tree-tier"><div class="tree-tier-title">Спочилі предки</div><div class="tree-row">' +
        ancestors.map(function (a) { return makeCard(a, 'Колишній правитель', false); }).join('') +
        '</div></div>';
    }

    var spLabel = spouse ? ((DG.Portrait && DG.Portrait.normalizeGender(spouse) === 'female') ? 'Дружина' : 'Чоловік') : '';
    html += '<div class="tree-tier"><div class="tree-tier-title">Нинішній правитель та шлюбний союз</div><div class="tree-row">' +
      makeCard(lord, 'Голова Дому', true) +
      (spouse ? makeCard(spouse, spLabel, false) : '') +
      '</div></div>';

    html += '<div class="tree-tier"><div class="tree-tier-title">Діти, опікуни та спадкоємці</div><div class="tree-row">' +
      (kids.length
        ? kids.map(function (k) {
            var isDes = state.dynasty.designatedHeirId === k.id;
            var kFem = DG.Portrait ? DG.Portrait.normalizeGender(k) === 'female' : (k.gender === 'female');
            var gTxt = k.guardian ? ('<div style="font-size:11px;color:#3d5c2e;">Опікун: <strong>' + DG.Utils.escapeHtml(k.guardian.mentorName) + '</strong></div>') : '';
            var gCtrl = (k.age >= 6 && k.age <= 16)
              ? '<div class="guardian-controls">' +
                  '<select class="guardian-type-sel" data-cid="' + k.id + '" style="font-size:11px;padding:2px 4px;">' +
                    '<option value="warrior"' + (k.guardian && k.guardian.type === 'warrior' ? ' selected' : '') + '>Наставник-воїн (перки)</option>' +
                    '<option value="schemer"' + (k.guardian && k.guardian.type === 'schemer' ? ' selected' : '') + '>Інтриган (дипл./викуп)</option>' +
                    '<option value="maester"' + (k.guardian && k.guardian.type === 'maester' ? ' selected' : '') + '>Мейстер (Геній/навчання)</option>' +
                  '</select>' +
                  '<button class="btn-tiny btn-assign-guardian" data-cid="' + k.id + '">' + (k.guardian ? 'Змінити' : 'Призначити') + '</button>' +
                '</div>'
              : '';
            return '<div class="tree-node" style="flex-direction:column;align-items:flex-start;">' +
              '<div style="display:flex;align-items:center;gap:8px;">' +
                '<canvas data-char-id="' + k.id + '" width="80" height="80"></canvas>' +
                '<div>' +
                  '<div style="font-weight:700;font-size:13.5px;">' + DG.Utils.escapeHtml(k.name) + '</div>' +
                  '<div style="font-size:11.5px;color:#4f3c28;">' + (isDes ? (kFem ? 'Головна спадкоємиця ★' : 'Головний спадкоємець ★') : (kFem ? 'Дочка' : 'Син')) + ' • ' + k.age + ' р.</div>' +
                  gTxt +
                '</div>' +
              '</div>' +
              gCtrl +
            '</div>';
          }).join('')
        : '<span class="parchment-subtitle">Поки що немає живих дітей.</span>') +
      '</div></div>';

    content.innerHTML = html;

    content.querySelectorAll('.btn-assign-guardian').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-cid');
        var selEl = content.querySelector('.guardian-type-sel[data-cid="' + cid + '"]');
        var gType = selEl ? selEl.value : 'warrior';
        var res = DG.Dynasty.assignGuardian(state, cid, gType);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          renderAll(state);
          openFamilyModal(state);
        }
      };
    });

    content.querySelectorAll('canvas[data-char-id]').forEach(function (cnv) {
      var ch = state.characters[cnv.getAttribute('data-char-id')];
      if (ch) DG.Portrait.drawPortrait(cnv, ch, state.dynasty.heraldry.primary);
    });

    openModal('family-modal');
  }

  function openRoadEventModal(state, eventId) {
    var evt = DG.Data.ROAD_EVENTS.find(function (e) { return e.id === eventId; });
    if (!evt) {
      state.pendingRoadEvent = null;
      return;
    }

    var lord = state.characters[state.dynasty.currentLordId];
    var eff = DG.Dynasty.getEffectiveStats(lord);
    var statNames = { combat: 'Бій', defense: 'Захист', leadership: 'Лідерство', intrigue: 'Інтрига' };
    var content = byId('event-modal-content');

    var renderChoices = function () {
      content.innerHTML =
        renderEventBannerHtml('road', evt.id || evt.title) +
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>' + DG.Utils.escapeHtml(evt.title) + '</h2>' +
            '<div class="parchment-subtitle">Випадок на великому тракті • ' + DG.Utils.formatDate(state.date) + '</div>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:14.5px;line-height:1.5;margin-bottom:16px;">' + DG.Utils.escapeHtml(evt.text) + '</p>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          evt.choices.map(function (ch, idx) {
            var unlocked = DG.Events && DG.Events.isChoiceUnlocked ? DG.Events.isChoiceUnlocked(state, ch) : true;
            var cantPay = !unlocked;
            if (ch.cost && ch.cost.gold && state.resources.gold < ch.cost.gold) cantPay = true;
            if (ch.cost && ch.cost.food && state.resources.food < ch.cost.food) cantPay = true;
            var traitTag = '';
            if (ch.reqTrait && DG.Data.TRAITS[ch.reqTrait]) {
              traitTag = '<span class="trait-choice-badge">Риса: ' + DG.Utils.escapeHtml(DG.Data.TRAITS[ch.reqTrait].name) + '</span>';
            } else if (ch.reqStat && ch.reqStat.stat) {
              traitTag = '<span class="trait-choice-badge">' + (statNames[ch.reqStat.stat] || ch.reqStat.stat) + ' ' + (ch.reqStat.min || 0) + '+</span>';
            } else if (ch.reqRoster) {
              traitTag = '<span class="trait-choice-badge">' + (ch.reqRoster === 'veteran' ? 'Потрібен Ветеран' : 'Особливий загін') + '</span>';
            } else if (ch.reqBackground && Array.isArray(DG.Data.MERC_BACKGROUNDS)) {
              var reqBg = DG.Data.MERC_BACKGROUNDS.find(function (b) { return b.id === ch.reqBackground; });
              if (reqBg) traitTag = '<span class="trait-choice-badge">Передісторія: ' + DG.Utils.escapeHtml(reqBg.name) + '</span>';
            }
            var maesterLuck = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).eventLuckBonus || 0) : 0;
            var checkNote = ch.stat
              ? ' [' + statNames[ch.stat] + ' ' + eff[ch.stat] + (maesterLuck > 0 ? ' +' + maesterLuck + ' Мейстер' : '') + ' / складність ' + ch.dc + ']'
              : '';
            return '<button class="btn-parchment event-choice-btn" data-idx="' + idx + '" ' + (cantPay ? 'disabled' : '') + ' style="text-align:left;">' +
              traitTag + DG.Utils.escapeHtml(ch.label + checkNote) + (unlocked ? '' : ' (Недоступно)') +
              '</button>';
          }).join('') +
        '</div>';

      content.querySelectorAll('.event-choice-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ch = evt.choices[Number(btn.getAttribute('data-idx'))];
          if (ch.combatEncounter) {
            state.pendingRoadEvent = null;
            if (lord.achievements) lord.achievements.eventsResolved += 1;
            closeModal('event-modal');
            DG.Main.launchCombat(ch.combatEncounter);
            return;
          }

          if (ch.cost) {
            if (ch.cost.gold) state.resources.gold -= ch.cost.gold;
            if (ch.cost.food) state.resources.food -= ch.cost.food;
          }

          var success = true;
          if (ch.stat) {
            var mLuck = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).eventLuckBonus || 0) : 0;
            var roll = eff[ch.stat] + mLuck + Math.random() * 5;
            success = roll >= ch.dc;
          }

          if (!success && ch.failCombatEncounter) {
            state.pendingRoadEvent = null;
            if (lord.achievements) lord.achievements.eventsResolved += 1;
            DG.Dynasty.addEventLog(state, evt.title + ': ' + ch.failText, 'danger');
            content.innerHTML =
              '<div class="parchment-header"><div><h2>' + DG.Utils.escapeHtml(evt.title) + '</h2></div></div>' +
              '<p style="font-size:15px;line-height:1.5;margin-bottom:18px;color:#7a1818;font-weight:700;">' + DG.Utils.escapeHtml(ch.failText) + '</p>' +
              '<button id="btn-event-start-combat" class="btn-crimson">До зброї! (Тактичний бій)</button>';
            byId('btn-event-start-combat').addEventListener('click', function () {
              closeModal('event-modal');
              DG.Main.launchCombat(ch.failCombatEncounter);
            });
            return;
          }

          var outcome = success ? ch.success : ch.fail;
          var text = success ? ch.successText : ch.failText;
          if (outcome) {
            if (outcome.gold) state.resources.gold = Math.max(0, state.resources.gold + outcome.gold);
            if (outcome.food) DG.World.addFood(state, outcome.food);
            if (outcome.fame) state.resources.fame = Math.max(0, state.resources.fame + outcome.fame);
            if (outcome.health) lord.health = DG.Utils.clamp(lord.health + outcome.health, 0, lord.maxHealth);
            if (outcome.xp && DG.Roster) {
              (state.roster || []).forEach(function (f) { DG.Roster.grantXpAndLevelUp(state, f, outcome.xp); });
            }
            if (outcome.item && DG.Data.ITEMS[outcome.item] && Array.isArray(state.armory)) {
              if (DG.Roster && DG.Roster.addItemToArmory) DG.Roster.addItemToArmory(state, outcome.item);
              else state.armory.push(outcome.item);
            }
            if (outcome.traitChance && Math.random() < 0.35) {
              if (DG.Dynasty.addTraitSafe(lord, outcome.traitChance)) {
                text += ' Набуто нову рису: ' + DG.Data.TRAITS[outcome.traitChance].name + '!';
              }
            }
          }

          if (lord.achievements) lord.achievements.eventsResolved += 1;
          DG.Dynasty.addEventLog(state, evt.title + ': ' + text, success ? 'good' : 'danger');
          state.pendingRoadEvent = null;

          if (lord.health <= 0) {
            DG.Dynasty.triggerLordDeath(state, lord, 'Загинув від поранень на дорозі');
            closeModal('event-modal');
            renderAll(state);
            openChronicleModal(state);
            return;
          }

          content.innerHTML =
            '<div class="parchment-header"><div><h2>' + DG.Utils.escapeHtml(evt.title) + '</h2></div></div>' +
            '<p style="font-size:15px;line-height:1.5;margin-bottom:18px;">' + DG.Utils.escapeHtml(text) + '</p>' +
            '<button id="btn-event-continue" class="btn-parchment">Рушити далі</button>';

          byId('btn-event-continue').addEventListener('click', function () {
            closeModal('event-modal');
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
          });
        });
      });
    };

    renderChoices();
    openModal('event-modal');
  }

  var ORIGIN_THUMB_PATHS = (DG.Assets && DG.Assets.ORIGIN_THUMB_PATHS) || {};

  function resolveOriginPreviewArtSrc(pu, idx, usedSrcs) {
    if (DG.Assets && typeof DG.Assets.resolveOriginPreviewArtSrc === 'function') {
      return DG.Assets.resolveOriginPreviewArtSrc(pu, idx, usedSrcs);
    }
    return 'assets/portraits/warrior_footman.png';
  }

  function openNewGameModal(allowCancel, onStartCallback) {
    var content = byId('new-game-modal-content');
    var closeBtn = byId('new-game-close-btn');
    closeBtn.classList.toggle('hidden', !allowCancel);

    var origins = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) || {};
    var originOrder = ['noble', 'deserters', 'necromancer', 'vampire', 'werewolf', 'witch', 'dhampir', 'cursed_knight', 'leshy', 'plague_doctor', 'ulfhednar'].filter(function (k) { return Boolean(origins[k]); });

    var draft = {
      originId: originOrder[0] || 'noble',
      difficulty: 'voivode',
      founderName: DG.Utils.pick(DG.Data.MALE_NAMES),
      houseName: 'Чорного Ворона',
      castleName: 'Вороняча Твердиня',
      motto: DG.Utils.pick(DG.Data.MOTTOS),
      heraldry: DG.Heraldry.generateCoatOfArms(Math.random, []),
      traits: ['strong', 'noble'],
      fogOfWar: true,
      ironman: false
    };

    var rerollTraits = function () {
      var pool = DG.Data.CONGENITAL_TRAIT_IDS.slice();
      var chosen = [];
      for (var i = 0; i < 8 && chosen.length < 2; i++) {
        var t = DG.Utils.pick(pool);
        var opp = (DG.Data.TRAITS[t] && DG.Data.TRAITS[t].opposite) || [];
        var conflict = chosen.some(function (x) { return x === t || opp.indexOf(x) !== -1; });
        if (!conflict) chosen.push(t);
      }
      draft.traits = chosen;
    };

    var renderDraft = function () {
      var curOrigin = origins[draft.originId] || {
        id: 'noble',
        name: 'Безземельний Аристократ',
        subtitle: 'Класика',
        icon: '‡',
        baseName: 'Родовий Замок',
        startGold: 1500,
        startFood: 210,
        lore: '',
        pros: [],
        cons: [],
        previewUnits: []
      };
      var traitHtml = draft.traits.map(function (tid) {
        var t = DG.Data.TRAITS[tid];
        return '<span class="pill-dark">' + DG.Utils.escapeHtml(t.name) + '</span>';
      }).join('');

      var originCardsHtml = originOrder.map(function (oid) {
        var o = origins[oid];
        var isSel = oid === draft.originId;
        var rawThumb = ORIGIN_THUMB_PATHS[oid];
        var thumbSrc = rawThumb && DG.Assets && DG.Assets.resolveAssetSrc
          ? DG.Assets.resolveAssetSrc(rawThumb)
          : rawThumb;
        var iconHtml = thumbSrc
          ? '<img class="origin-card-thumb" src="' + thumbSrc + '" alt="" />'
          : '<span class="origin-card-icon">' + o.icon + '</span>';
        return '<button type="button" class="origin-card ' + (isSel ? 'active' : '') + '" data-origin-id="' + oid + '">' +
          iconHtml +
          '<div>' +
            '<div style="font-family:var(--font-serif);font-weight:700;font-size:13.5px;color:#2b1e12;">' + DG.Utils.escapeHtml(o.name) + '</div>' +
            '<div style="font-size:11px;color:#5c4428;">' + DG.Utils.escapeHtml(o.subtitle) + '</div>' +
          '</div>' +
        '</button>';
      }).join('');

      var usedPreviewSrcs = {};
      var previewUnitsHtml = (curOrigin.previewUnits || []).map(function (pu, idx) {
        var artSrc = resolveOriginPreviewArtSrc(pu, idx, usedPreviewSrcs);
        var uHtml = artSrc
          ? '<div class="bb-sprite-frame bb-layered-frame bb-sprite-sm"><img class="origin-preview-art" src="' + artSrc + '" alt="" /></div>'
          : ((DG.Assets && DG.Assets.buildLayeredUnitHtml) ? DG.Assets.buildLayeredUnitHtml(pu, 'bb-sprite-sm', false) : '');
        return '<div class="origin-preview-chip">' + uHtml + '<div style="margin-top:3px;">' + DG.Utils.escapeHtml(pu.role || 'Боєць') + '</div></div>';
      }).join('');

      var diffModes = (DG.Data && DG.Data.DIFFICULTY_MODES) || {};
      var diffOrder = ['chronicle', 'voivode', 'blood_iron'].filter(function (k) { return Boolean(diffModes[k]); });
      var activeDiff = diffModes[draft.difficulty] || { id: 'voivode', name: 'Воєвода', tag: 'Стандарт', goldMult: 1, foodMult: 1 };
      var scaledGold = Math.round((curOrigin.startGold || 750) * (activeDiff.goldMult || 1));
      var scaledFood = Math.round((curOrigin.startFood || 210) * (activeDiff.foodMult || 1));
      var scaledBlood = Math.round((curOrigin.startBlood || 150) * (activeDiff.foodMult || 1));
      var resBadge = curOrigin.id === 'vampire'
        ? ('Золото: ' + scaledGold + ' • ◆ Кров: ' + scaledBlood)
        : ('Золото: ' + scaledGold + ' • ❧ Їжа: ' + scaledFood);

      var difficultyCardsHtml = diffOrder.map(function (did) {
        var dm = diffModes[did];
        var isSel = did === draft.difficulty;
        return '<button type="button" class="difficulty-card ' + (isSel ? 'active' : '') + '" data-difficulty-id="' + did + '" aria-pressed="' + (isSel ? 'true' : 'false') + '">' +
          '<div class="difficulty-card-head">' +
            '<span>' + DG.Utils.escapeHtml((dm.icon || '‡') + ' ' + dm.name) + '</span>' +
            '<span class="difficulty-card-tag">' + DG.Utils.escapeHtml(dm.tag) + '</span>' +
          '</div>' +
          '<div class="difficulty-card-desc">' + DG.Utils.escapeHtml(dm.desc) + '</div>' +
        '</button>';
      }).join('');

      var curOriginIdx = Math.max(0, originOrder.indexOf(draft.originId));
      content.innerHTML =
        '<div class="parchment-header ng-modal-header">' +
          '<canvas id="draft-shield-canvas" width="54" height="60"></canvas>' +
          '<div style="flex:1;min-width:0;">' +
            '<h2>Започаткувати Династію — Вибір Походження</h2>' +
            '<div class="parchment-subtitle">Оберіть історію вашого загону, стартову базу та засновника роду (20 років)</div>' +
          '</div>' +
          '<div class="ng-header-actions">' +
            (!(DG.Main && DG.Main.getPwaInstallState && DG.Main.getPwaInstallState().isInstalled)
              ? '<button id="btn-ng-pwa-install" type="button" class="btn-parchment" title="Встановити гру на Windows або смартфон для гри без інтернету">↓ Встановити офлайн</button>'
              : '') +
            '<button id="btn-ng-open-hof" type="button" class="btn-iron" title="Зал Слави та Досягнення">★ Зал Слави</button>' +
            '<button id="btn-ng-open-saves" type="button" class="btn-iron" title="Відкрити менеджер збережень / імпорт .json">§ Збереження</button>' +
          '</div>' +
        '</div>' +
        '<div class="origin-mobile-nav">' +
          '<button id="btn-origin-prev" type="button" class="btn-iron origin-nav-arrow" aria-label="Попереднє походження">‹</button>' +
          '<span class="origin-nav-counter">Походження <strong>' + (curOriginIdx + 1) + ' / ' + originOrder.length + '</strong> • ' + DG.Utils.escapeHtml(curOrigin.name) + '</span>' +
          '<button id="btn-origin-next" type="button" class="btn-iron origin-nav-arrow" aria-label="Наступне походження">›</button>' +
        '</div>' +
        '<div class="origin-picker-layout">' +
          '<div class="origin-list-col" role="tablist" aria-label="Походження династії">' + originCardsHtml + '</div>' +
          '<div class="origin-detail-col">' +
            '<div class="origin-detail-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<h3 style="margin:0;color:#4a1a1a;">' + curOrigin.icon + ' ' + DG.Utils.escapeHtml(curOrigin.name) + '</h3>' +
                '<span class="origin-base-badge">♜ База: ' + DG.Utils.escapeHtml(curOrigin.baseName || 'Родовий Замок') + '</span>' +
              '</div>' +
              '<p style="font-size:12.5px;line-height:1.45;margin:4px 0 8px;">' + DG.Utils.escapeHtml(curOrigin.lore || '') + '</p>' +
              '<div style="font-size:11.5px;font-weight:700;color:#4f3c28;margin-bottom:4px;">Стартові ресурси: ' + resBadge + '</div>' +
              (previewUnitsHtml ? '<div class="origin-preview-units">' + previewUnitsHtml + '</div>' : '') +
              '<div style="font-size:11.5px;color:#1f5e2c;">' + (curOrigin.pros || []).map(function (p) { return '<div>✓ ' + DG.Utils.escapeHtml(p) + '</div>'; }).join('') + '</div>' +
              '<div style="font-size:11.5px;color:#822020;margin-top:4px;">' + (curOrigin.cons || []).map(function (c) { return '<div>✕ ' + DG.Utils.escapeHtml(c) + '</div>'; }).join('') + '</div>' +
            '</div>' +
            '<div class="parchment-grid" style="gap:8px;">' +
              '<div class="form-row"><label>Ім\'я Голови Дому</label><input id="inp-founder" type="text" value="' + DG.Utils.escapeHtml(draft.founderName) + '" maxlength="28" /></div>' +
              '<div class="form-row"><label>Назва Дому / Загону</label><input id="inp-house" type="text" value="' + DG.Utils.escapeHtml(draft.houseName) + '" maxlength="32" /></div>' +
              '<div class="form-row"><label>Назва Бази / Твердині</label><input id="inp-castle" type="text" value="' + DG.Utils.escapeHtml(draft.castleName) + '" maxlength="32" /></div>' +
              '<div class="form-row"><label>Девіз Дому</label><input id="inp-motto" type="text" value="' + DG.Utils.escapeHtml(draft.motto) + '" maxlength="56" /></div>' +
            '</div>' +
            (difficultyCardsHtml
              ? '<div class="difficulty-picker-section">' +
                  '<div class="difficulty-picker-label">Рівень складності кампанії</div>' +
                  '<div class="difficulty-picker-grid" role="radiogroup" aria-label="Рівень складності кампанії">' + difficultyCardsHtml + '</div>' +
                '</div>'
              : '') +
            '<label class="form-check-row" for="inp-fog-of-war">' +
              '<input id="inp-fog-of-war" type="checkbox" ' + (draft.fogOfWar ? 'checked' : '') + ' />' +
              '<span>Туман війни (дослідження карти світу й відкриття тавернами)</span>' +
            '</label>' +
            '<label class="form-check-row form-check-ironman" for="inp-ironman">' +
              '<input id="inp-ironman" type="checkbox" ' + (draft.ironman ? 'checked' : '') + ' />' +
              '<span><strong>‡ Залізна воля (Ironman)</strong> — блокує ручні слоти, 1 авто-слот при виході, після боїв і смертей</span>' +
            '</label>' +
            '<div class="ng-traits-row" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<div><strong>Вроджені риси:</strong> ' + traitHtml + '</div>' +
              '<div style="display:flex;gap:6px;">' +
                '<button id="btn-reroll-traits" class="btn-iron" type="button">Інші риси</button>' +
                '<button id="btn-reroll-shield" class="btn-iron" type="button">Інший герб</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ng-sticky-cta-wrap">' +
          '<button id="btn-confirm-new-dynasty" class="btn-parchment ng-sticky-cta" type="button">' + curOrigin.icon + ' Почати гру — «' + DG.Utils.escapeHtml(curOrigin.name) + '»</button>' +
        '</div>';

      var sc = byId('draft-shield-canvas');
      if (sc) {
        var ctx = sc.getContext('2d');
        ctx.clearRect(0, 0, sc.width, sc.height);
        DG.Heraldry.drawShield(ctx, 27, 3, 44, draft.heraldry);
      }

      var syncInputs = function () {
        draft.founderName = byId('inp-founder').value.trim() || 'Святослав';
        draft.houseName = byId('inp-house').value.trim() || 'Чорного Ворона';
        draft.castleName = byId('inp-castle').value.trim() || 'Вороняча Твердиня';
        draft.motto = byId('inp-motto').value.trim() || '«Кров пам\'ятає»';
        var fogEl = byId('inp-fog-of-war');
        draft.fogOfWar = fogEl ? Boolean(fogEl.checked) : true;
        var imEl = byId('inp-ironman');
        draft.ironman = imEl ? Boolean(imEl.checked) : false;
      };

      var bNgSaves = byId('btn-ng-open-saves');
      if (bNgSaves) {
        bNgSaves.onclick = function () {
          closeModal('new-game-modal');
          openSaveManagerModal(DG.Main && DG.Main.getState ? DG.Main.getState() : null, function (loaded) {
            if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(loaded);
          });
        };
      }
      var bNgHof = byId('btn-ng-open-hof');
      if (bNgHof) {
        bNgHof.onclick = function () {
          openHallOfFameModal('hof');
        };
      }
      var bNgPwa = byId('btn-ng-pwa-install');
      if (bNgPwa) {
        bNgPwa.onclick = function () {
          if (DG.Main && typeof DG.Main.triggerPwaInstall === 'function') {
            DG.Main.triggerPwaInstall();
          }
        };
      }

      content.querySelectorAll('.origin-card[data-origin-id]').forEach(function (cardBtn) {
        cardBtn.onclick = function () {
          syncInputs();
          draft.originId = cardBtn.getAttribute('data-origin-id');
          renderDraft();
        };
      });
      content.querySelectorAll('.difficulty-card[data-difficulty-id]').forEach(function (diffBtn) {
        diffBtn.onclick = function () {
          syncInputs();
          draft.difficulty = diffBtn.getAttribute('data-difficulty-id') || 'voivode';
          renderDraft();
        };
      });
      var bOrigPrev = byId('btn-origin-prev');
      var bOrigNext = byId('btn-origin-next');
      if (bOrigPrev) {
        bOrigPrev.onclick = function () {
          syncInputs();
          var nextIdx = (curOriginIdx - 1 + originOrder.length) % originOrder.length;
          draft.originId = originOrder[nextIdx];
          renderDraft();
        };
      }
      if (bOrigNext) {
        bOrigNext.onclick = function () {
          syncInputs();
          var nextIdx = (curOriginIdx + 1) % originOrder.length;
          draft.originId = originOrder[nextIdx];
          renderDraft();
        };
      }
      var activeCardEl = content.querySelector('.origin-card.active');
      if (activeCardEl && typeof activeCardEl.scrollIntoView === 'function' && typeof window !== 'undefined' && window.innerWidth <= 900) {
        try { activeCardEl.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' }); } catch (ignore) {}
      }

      byId('btn-reroll-traits').onclick = function () {
        syncInputs();
        rerollTraits();
        renderDraft();
      };
      byId('btn-reroll-shield').onclick = function () {
        syncInputs();
        draft.heraldry = DG.Heraldry.generateCoatOfArms(Math.random, []);
        renderDraft();
      };
      byId('btn-confirm-new-dynasty').onclick = function () {
        syncInputs();
        closeModal('new-game-modal');
        if (onStartCallback) onStartCallback(draft);
        if (DG.Audio && typeof DG.Audio.forcePlayNow === 'function' && (!DG.Audio.isMuted || !DG.Audio.isMuted())) {
          DG.Audio.forcePlayNow();
        }
      };
    };

    renderDraft();
    openModal('new-game-modal');
  }

  function generateTavernRumor(state) {
    var npcHouses = state.houses.filter(function (h) { return !h.isPlayer; });
    var h = DG.Utils.pick(npcHouses);
    var heirs = DG.Dynasty.getHouseHeirs(h);
    var unexploredRuins = (state.world.pois || []).filter(function (p) {
      return p.type === 'ruins' && p.exploredYear !== state.date.year;
    });
    var roll = Math.random();
    if (roll < 0.4 && h && heirs.length > 0) {
      var cand = DG.Utils.pick(heirs);
      var tNames = (cand.traits || []).map(function (tid) {
        return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : tid;
      }).join(', ');
      return 'У замку «' + h.castleName + '» (Дім «' + h.name + '») шукають пару для ' + cand.name +
        ' (' + cand.age + ' р.' + (tNames ? ', риси: ' + tNames : '') + ').';
    }
    if (roll < 0.72 && unexploredRuins.length > 0) {
      var r = DG.Utils.pick(unexploredRuins);
      return 'Подорожні бачили блукаючі вогні біля руїн «' + r.name + '». Кажуть, там досі лежить старе срібло.';
    }
    if (h) {
      return 'Купці шепочуться, що ' + (h.isKing ? 'Король ' : 'Лорд ') + h.lord.name + ' з Дому «' + h.name + '» має настрій: ' +
        DG.Utils.getRelationLabel(h.relation).toLowerCase() + ' (' + (h.relation > 0 ? '+' : '') + h.relation + ').';
    }
    return 'На трактах неспокійно — варто тримати повні мішки з харчами.';
  }

  function openPoiModal(state, poi) {
    if (!poi) return;
    var container = byId('castle-modal-content');
    var house = state.houses.find(function (h) { return h.id === poi.houseId; });
    var pType = DG.Data.POI_TYPES[poi.type] || { label: 'Локація', desc: '' };
    var lord = state.characters[state.dynasty.currentLordId];
    var eff = DG.Dynasty.getEffectiveStats(lord);
    var shieldUrl = house ? DG.Heraldry.renderShieldToDataURL(house.heraldry, 46) : '';

    var poiDarkPool = [];
    var poiVilPool = [];
    var poiSlavePool = [];
    var poiRacePool = [];
    var factionTab = 'court';
    var forgeFighterId = (state.roster && state.roster[0]) ? state.roster[0].id : null;
    var poiRegion = (DG.WorldSim && DG.WorldSim.getLocationRegion) ? DG.WorldSim.getLocationRegion(state.world, poi.x, poi.y) : 'west';
    var isEastUnderground = poiRegion === 'east';
    var isFactionSettlement = poi.type === 'dwarf_citadel' || poi.type === 'elven_sanctuary' || poi.type === 'orc_stronghold' || poi.type === 'cursed_haven';
    var poiNpcKey = poi.type === 'dwarf_citadel'
      ? 'npc_dwarf_king'
      : (poi.type === 'elven_sanctuary'
        ? 'npc_elf_lord'
        : (poi.type === 'orc_stronghold'
          ? 'npc_orc_warchief'
          : (poi.type === 'cursed_haven'
            ? 'npc_cursed_regent'
            : (poi.type === 'crossroads' ? 'npc_innkeeper' : null))));
    var renderBody = function (customResultText) {
      poiDarkPool = []; poiVilPool = []; poiSlavePool = []; poiRacePool = [];
      var maxFood = state.resources.maxFood || DG.World.DEFAULT_MAX_FOOD;
      var headerHtml =
        '<div class="parchment-header">' +
          (poiNpcKey ? '<canvas id="poi-npc-ruler-canvas" class="npc-ruler-portrait" width="68" height="68"></canvas>' : '') +
          (shieldUrl ? '<img src="' + shieldUrl + '" alt="" style="width:46px;height:54px;" />' : '') +
          '<div>' +
            '<h2>' + DG.Utils.escapeHtml(poi.name) + '</h2>' +
            '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(pType.label) +
              (house ? ' • Володіння Дому «' + DG.Utils.escapeHtml(house.name) + '»' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<p style="font-size:13.5px;margin-bottom:12px;">' + DG.Utils.escapeHtml(pType.desc) + '</p>' +
        (customResultText ? '<div class="parchment-card" style="margin-bottom:12px;border-color:#6b4e24;background:rgba(255,248,215,0.62);"><strong>Вісті:</strong> ' + DG.Utils.escapeHtml(customResultText) + '</div>' : '');

      var threatBanner = '';
      if (poi.type === 'village' && poi.underThreat) {
        threatBanner =
          '<div class="parchment-card" style="margin-bottom:12px;border-color:#7d1a1a;background:rgba(145,35,35,0.16);">' +
            '<h3>◆ Село під загрозою набігу!</h3>' +
            '<p>Мародери обклали околиці «' + DG.Utils.escapeHtml(poi.name) + '». Відженіть їх (Бій ' + eff.combat + ' / Лідерство ' + eff.leadership + '), щоб врятувати податки!</p>' +
            '<button id="poi-defend-village" class="btn-crimson">Відбити набіг і захистити село</button>' +
          '</div>';
      }

      var curseCheckPoi = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      var poiExposed = Boolean((poi.type === 'village' || poi.type === 'crossroads') && !isEastUnderground && curseCheckPoi.hasCursed && !curseCheckPoi.disguised);
      var eastMarketBanner = ((poi.type === 'village' || poi.type === 'crossroads') && isEastUnderground)
        ? '<div class="parchment-card" style="margin-bottom:10px;border-color:#6b4e24;background:rgba(215,195,140,0.22);"><strong>⚑ Східний підпільний ринок:</strong> Вільні міста Сходу торгують без запитань — навіть темні фракції можуть вільно купувати припаси.</div>'
        : '';
      var poiBanHtml = poiExposed
        ? '<div class="church-ban-banner"><strong>☩ Селяни впізнали проклятих і сповістили Інквізицію!</strong> Торгівля зачинена — одягніть <em>Плащ-маскування</em> [P].<br/><button class="btn-parchment btn-quick-disguise" style="margin-top:6px;">◈ Одягти Плащ-маскування зараз</button></div>'
        : eastMarketBanner;

      var cardsHtml = '';
      if (isFactionSettlement) {
        var fAccess = (DG.Roster && DG.Roster.getFactionAccess)
          ? DG.Roster.getFactionAccess(state, poi)
          : { access: 'open', reason: '', canTrade: true, canRecruit: true, canDuel: false, canStorm: false };
        var facPoolKey = poi.type === 'dwarf_citadel' ? 'dwarf' : (poi.type === 'elven_sanctuary' ? 'elf' : (poi.type === 'orc_stronghold' ? 'orc' : 'cursed'));
        var facSeed = (state.date.year * 71) + (state.date.month * 13) + poi.x + poi.y;
        poiRacePool = fAccess.canRecruit
          ? (DG.Roster.getLocationRecruits
              ? DG.Roster.getLocationRecruits(state, poi, 'race', facPoolKey, facSeed, 4)
              : DG.Roster.generateRecruitsForLocation(facPoolKey, facSeed, 4, { state: state }))
          : [];
        var tabsHtml =
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">' +
            '<button class="' + (factionTab === 'court' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="court">♜ Двір / Взаємодія</button>' +
            '<button class="' + (factionTab === 'recruits' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="recruits">‡ Рекрути раси</button>' +
            '<button class="' + (factionTab === 'special' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="special">◈ Унікальна майстерня / Ринок</button>' +
          '</div>';

        var tabBodyHtml = '';
        if (factionTab === 'court') {
          tabBodyHtml =
            '<div class="parchment-card" style="margin-bottom:10px;">' +
              '<h3>Ставлення фракції</h3>' +
              '<p>' + DG.Utils.escapeHtml(fAccess.reason) + '</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                (fAccess.canDuel ? '<button id="btn-orc-duel" class="btn-crimson">† Викликати Вождя на ритуальний поєдинок</button>' : '') +
                (fAccess.canStorm ? '<button id="btn-faction-storm" class="btn-crimson">‡ ' + (poi.type === 'cursed_haven' ? 'Штурмувати Тіньовий Притулок (нагорода Ордену)' : 'Взяти фортецю штурмом') + '</button>' : '') +
                (fAccess.canTrade && state.originId !== 'vampire' ? '<button id="btn-faction-food" class="btn-parchment" ' + ((state.resources.gold || 0) < 28 ? 'disabled' : '') + '>❧ Поповнити провіант (+45 їжі за 28 зол.)</button>' : '') +
              '</div>' +
            '</div>';
        } else if (factionTab === 'recruits') {
          if (!fAccess.canRecruit) {
            tabBodyHtml = '<div class="parchment-card"><p>◆ ' + DG.Utils.escapeHtml(fAccess.reason) + '</p></div>';
          } else if (!poiRacePool.length) {
            tabBodyHtml = '<div class="parchment-card"><p class="muted-note">Усіх доступних добровольців цього місяця вже найнято.</p></div>';
          } else {
            tabBodyHtml = '<div class="parchment-grid">' +
              poiRacePool.map(function (rc, rIdx) {
                var orcFoodCost = Math.max(25, Math.round((rc.hireCost || 100) * 0.65));
                var hasCap = Array.isArray(state.captives) && state.captives.length > 0;
                var traitNote = rc.race === 'dwarf' ? 'AP 8 • імунітет до паніки та поштовхів' :
                  (rc.race === 'elf' ? 'Ініц. ' + rc.initiative + ' • майстер лісу' :
                  (rc.race === 'orc' ? 'x2 їжа • +20% дворуч. сокира' :
                  (rc.race === 'goblin' ? '1 зол./д • отруйний кинджал' : 'Темний союзник')));
                return '<div class="candidate-card">' +
                  '<canvas id="poi-race-canvas-' + rIdx + '" width="56" height="56"></canvas>' +
                  '<div style="flex:1;">' +
                    '<strong>' + DG.Utils.escapeHtml(rc.name) + '</strong> (' + DG.Utils.escapeHtml(rc.role) + ')' +
                    '<div style="font-size:11.5px;margin:2px 0;">HP ' + rc.maxHp + ' • Бій ' + rc.meleeSkill + ' • Стр. ' + rc.rangedSkill + ' • Платня ' + rc.dailyWage + ' зол./д</div>' +
                    '<div style="font-size:11px;color:#5a4326;margin-bottom:4px;">' + DG.Utils.escapeHtml(traitNote) + '</div>' +
                    '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
                      (poi.type === 'orc_stronghold'
                        ? ('<button class="btn-crimson btn-hire-orc" data-idx="' + rIdx + '" data-pay="gold" ' + (state.resources.gold < rc.hireCost ? 'disabled' : '') + '>' + rc.hireCost + ' зол.</button>' +
                           '<button class="btn-parchment btn-hire-orc" data-idx="' + rIdx + '" data-pay="food" ' + ((state.resources.food || 0) < orcFoodCost ? 'disabled' : '') + '>' + orcFoodCost + ' їжі</button>' +
                           '<button class="btn-parchment btn-hire-orc" data-idx="' + rIdx + '" data-pay="captive" ' + (!hasCap ? 'disabled' : '') + '>◆ За бранця</button>')
                        : ('<button class="btn-crimson btn-hire-race" data-idx="' + rIdx + '" ' + (state.resources.gold < rc.hireCost ? 'disabled' : '') + '>Найняти (' + rc.hireCost + ' зол.)</button>')) +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>';
          }
        } else {
          if (!fAccess.canTrade) {
            tabBodyHtml = '<div class="parchment-card"><p>◆ Доступ до ринку/майстерні закрито: ' + DG.Utils.escapeHtml(fAccess.reason) + '</p></div>';
          } else if (poi.type === 'dwarf_citadel') {
            var trp = state.trophies || { wolf_pelt: 0, monster_fang: 0 };
            var fOpts = (state.roster || []).map(function (f) {
              return '<option value="' + f.id + '" ' + (f.id === forgeFighterId ? 'selected' : '') + '>' + DG.Utils.escapeHtml(f.name) + ' (' + DG.Utils.escapeHtml(f.role) + ')</option>';
            }).join('');
            tabBodyHtml =
              '<div class="parchment-card">' +
                '<h3>◈ Рунна кузня Карак-Думу</h3>' +
                '<p>Трофеї в наявності: † Ікла монстрів: <strong>' + (trp.monster_fang || 0) + '</strong> • ♞ Шкури: <strong>' + (trp.wolf_pelt || 0) + '</strong> (потрібно 2 трофеї).</p>' +
                '<div style="margin:8px 0;"><select id="sel-runic-fighter" style="width:100%;padding:6px;">' + fOpts + '</select></div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<button id="btn-forge-weapon" class="btn-crimson">‡ Загартувати зброю (+15% шкоди: 160 зол. + 2 троф.)</button>' +
                  '<button id="btn-forge-armor" class="btn-parchment">◈ Укріпити лати (+25 броні: 140 зол. + 2 троф.)</button>' +
                '</div>' +
              '</div>';
          } else if (poi.type === 'elven_sanctuary') {
            var spCost = (state.originId === 'leshy' || state.originId === 'werewolf' || state.originId === 'witch' || ((state.factionRelations && state.factionRelations.elf) || 0) >= 30) ? 0 : 35;
            tabBodyHtml =
              '<div class="parchment-card">' +
                '<h3>❧ Джерело Вічного Листя</h3>' +
                '<p>Священна вода миттєво зцілює рани всього загону, знімає втому й очищує свіжі бойові травми.</p>' +
                '<button id="btn-elven-spring" class="btn-parchment" ' + (state.resources.gold < spCost ? 'disabled' : '') + '>✧ Омитися у Джерелі (' + (spCost === 0 ? 'Безкоштовно союзникам' : spCost + ' зол.') + ')</button>' +
              '</div>';
          } else if (poi.type === 'orc_stronghold') {
            var orcShop = ['greataxe', 'throwing_net', 'cursed_poison_vial', 'bandage', 'war_boar'];
            tabBodyHtml =
              '<div class="parchment-card">' +
                '<h3>† Бартер-лава Клану Орків</h3>' +
                '<div class="smithy-recipes-grid">' +
                  orcShop.map(function (itId) {
                    var it = DG.Data.ITEMS[itId];
                    if (!it) return '';
                    var gc = Math.max(15, Math.round((it.price || 50) * 0.9));
                    return '<div class="smithy-recipe-row"><span><strong>' + DG.Utils.escapeHtml(it.name) + '</strong></span>' +
                      '<button class="btn-tiny btn-buy-poi-item" data-item-id="' + itId + '" ' + (state.resources.gold < gc ? 'disabled' : '') + '>' + gc + ' зол.</button></div>';
                  }).join('') +
                '</div>' +
              '</div>';
          } else {
            var havenItems = ['witch_elixir', 'cursed_poison_vial', 'alchemical_stim', 'plague_vial', 'silver_sword', 'death_hound', 'vampire_bat', 'swamp_toad'];
            var capList = state.captives || [];
            var dunList = state.dungeon || [];
            tabBodyHtml =
              '<div class="parchment-grid">' +
                '<div class="parchment-card">' +
                  '<h3>◆ Кривавий та Алхімічний ринок</h3>' +
                  (state.originId === 'vampire' ? '<button id="btn-haven-blood" class="btn-crimson" style="margin-bottom:8px;" ' + (state.resources.gold < 65 ? 'disabled' : '') + '>◆ Купити флакони Крові (+45 Крові за 65 зол.)</button>' : '') +
                  '<div class="smithy-recipes-grid">' +
                    havenItems.map(function (itId) {
                      var it = DG.Data.ITEMS[itId];
                      if (!it) return '';
                      var ic = DG.Economy ? DG.Economy.getMarketItemPrice(state, itId) : it.price;
                      return '<div class="smithy-recipe-row"><span><strong>' + DG.Utils.escapeHtml(it.name) + '</strong></span>' +
                        '<button class="btn-tiny btn-buy-poi-item" data-item-id="' + itId + '" ' + (state.resources.gold < ic ? 'disabled' : '') + '>' + ic + ' зол.</button></div>';
                    }).join('') +
                  '</div>' +
                '</div>' +
                '<div class="parchment-card">' +
                  '<h3>◆ Аукціон невільників</h3>' +
                  (capList.length === 0 && dunList.length === 0
                    ? '<p>У вас немає захоплених бранців чи полонених лордів для миттєвого продажу.</p>'
                    : (capList.map(function (c) {
                        return '<div class="smithy-recipe-row"><span>' + DG.Utils.escapeHtml(c.name || 'Полонений') + '</span><button class="btn-tiny btn-haven-auction" data-src="captive" data-id="' + c.id + '">+95 зол.</button></div>';
                      }).join('') +
                      dunList.map(function (d) {
                        var sumD = Math.max(120, Math.round((d.ransomGold || 180) * 1.15));
                        return '<div class="smithy-recipe-row"><span>♛ ' + DG.Utils.escapeHtml(d.name) + '</span><button class="btn-tiny btn-haven-auction" data-src="dungeon" data-id="' + d.id + '">+' + sumD + ' зол.</button></div>';
                      }).join(''))) +
                '</div>' +
              '</div>';
          }
        }
        cardsHtml = tabsHtml + tabBodyHtml;
      } else if (poi.type === 'black_mire' && state.originId === 'witch') {
        var mireSeed = state.date.year * 61 + state.date.month * 9 + poi.x;
        var mireRecs = DG.Roster.getLocationRecruits
          ? DG.Roster.getLocationRecruits(state, poi, 'mire', 'cursed', mireSeed, 3)
          : ((DG.Roster && DG.Roster.generateCursedRecruits) ? DG.Roster.generateCursedRecruits(mireSeed, 3, { state: state }) : []);
        poiDarkPool = mireRecs;
        var canBuyBrew = state.resources.gold >= 60;
        cardsHtml =
          '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #b868e8;">' +
            '<h3>✧ Союз із Ковеном Чорної Трясовини</h3>' +
            '<p>Духи багна й місцеві відьми вітають вас як сестру по темному ремеслу. Тут можна поповнити загін та закупити рідкісні болотні інгредієнти.</p>' +
            '<button id="poi-buy-witch-brew" class="btn-parchment" ' + (canBuyBrew ? '' : 'disabled') + '>✧ Купити +2 «Відьомське вариво» (60 зол.)</button>' +
          '</div>' +
          (mireRecs.length
            ? '<h3 style="margin:10px 0 8px;">Союзні духи, відьми та вигнанці багна</h3><div class="parchment-grid">' +
                mireRecs.map(function (mr, mIdx) {
                  return '<div class="candidate-card">' +
                    '<canvas id="poi-dark-canvas-' + mIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong>' + DG.Utils.escapeHtml(mr.name) + '</strong> (' + DG.Utils.escapeHtml(mr.role) + ')' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + mr.maxHp + ' • Бій ' + mr.meleeSkill + ' • Платня ' + mr.dailyWage + ' зол./д</div>' +
                      '<button class="btn-crimson btn-hire-poi-dark" data-idx="' + mIdx + '" ' + (state.resources.gold < mr.hireCost ? 'disabled' : '') + '>Залучити (' + mr.hireCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '');
      } else if (poi.type === 'village' || poi.type === 'crossroads') {
        var poiKindEco = poi.type === 'village' ? 'village' : 'crossroads';
        var witchTaxMult = (state.originId === 'witch' && poi.type === 'village') ? 1.15 : 1.0;
        var poiFoodQ = (DG.Economy && DG.Economy.getSupplyFoodQuote)
          ? DG.Economy.getSupplyFoodQuote(state, poi, poiKindEco, house)
          : { amount: 35, cost: 20, note: '', ok: state.originId !== 'vampire' && (poi.foodStock || 0) >= 15 && state.resources.gold >= 20 && state.resources.food < maxFood };
        var foodAmount = poiFoodQ.amount;
        var foodCost = poiFoodQ.cost;
        var foodSaleNote = poiFoodQ.note || '';
        var canBuy = !poiExposed && poiFoodQ.ok;
        var canRumor = poi.lastRumorYear !== state.date.year && state.resources.gold >= 5;
        var isForeignVillage = poi.type === 'village' && poi.houseId !== state.dynasty.playerHouseId && (poi.raidedMonths || 0) === 0;
        var vilSeed = state.date.year * 53 + state.date.month * 7 + poi.x;
        var vRecruits = (!poiExposed && poi.type === 'village')
          ? (DG.Roster.getLocationRecruits
              ? DG.Roster.getLocationRecruits(state, poi, 'main', 'village', vilSeed, 3, { region: poiRegion })
              : DG.Roster.generateRecruitsForLocation('village', vilSeed, 3, { region: poiRegion, state: state }))
          : [];
        poiVilPool = vRecruits;
        var vilSlSeed = state.date.year * 17 + state.date.month * 5 + poi.x;
        var poiSlaves = (!poiExposed && (house && house.kingdomIndex === 1))
          ? (DG.Roster.getLocationRecruits
              ? DG.Roster.getLocationRecruits(state, poi, 'slave', 'slave', vilSlSeed, 2)
              : (DG.Roster.generateSlavesForLocation ? DG.Roster.generateSlavesForLocation(vilSlSeed, 2) : []))
          : [];
        poiSlavePool = poiSlaves;
        var darkRecs = [];
        poiDarkPool = darkRecs;
        var poiSupplyItems = ['throwing_net', 'bandage', 'fire_pot', 'smoke_bomb', 'silver_sword', 'war_hound', 'war_boar'];
        var poiShopHtml = (!poiExposed && poi.type === 'village')
          ? '<div class="parchment-card" style="margin-top:10px;">' +
              '<h3>' + icon('caravan', 'dg-sprite-lg') + 'Крамниця мисливця та витратників</h3>' +
              '<div class="smithy-recipes-grid">' +
                poiSupplyItems.map(function (itId) {
                  var it = DG.Data.ITEMS[itId];
                  if (!it) return '';
                  var pItCost = (DG.Economy && DG.Economy.getMarketItemPrice)
                    ? DG.Economy.getMarketItemPrice(state, itId, { taxMult: witchTaxMult })
                    : Math.max(5, Math.round(it.price * witchTaxMult));
                  var okBuy = state.resources.gold >= pItCost && (state.armory || []).length < 48;
                  return '<div class="smithy-recipe-row">' +
                    '<span><strong>' + DG.Utils.escapeHtml(it.name) + '</strong></span>' +
                    '<button class="btn-tiny btn-buy-poi-item" data-item-id="' + itId + '" ' + (okBuy ? '' : 'disabled') + '>' + pItCost + ' зол.</button>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '';

        var poiNpcGivers = (DG.LivingStory && DG.LivingStory.getAvailableQuestGiversAtLocation)
          ? DG.LivingStory.getAvailableQuestGiversAtLocation(state, poi)
          : [];
        var poiNpcQuestsHtml = poiNpcGivers.length
          ? '<div class="npc-quest-banner">' +
              '<h3 style="margin:0 0 6px;color:#5c2612;"><span class="npc-quest-exclaim">!</span>Подорожні з дорученнями в «' + DG.Utils.escapeHtml(poi.name) + '»</h3>' +
              poiNpcGivers.map(function (g, gIdx) {
                return '<div class="npc-quest-row">' +
                  '<canvas id="poi-qgiver-canvas-' + gIdx + '" width="56" height="56" style="width:52px;height:52px;border:1.5px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
                  '<div style="flex:1;min-width:0;">' +
                    '<div style="font-weight:700;color:#23180e;font-size:13px;">' + DG.Utils.escapeHtml(g.name) + ' · <span style="font-weight:400;color:#5a432b;">' + DG.Utils.escapeHtml(g.title) + '</span></div>' +
                    '<div style="font-size:11.5px;color:#6e2c18;margin-top:2px;">' + DG.Utils.escapeHtml(g.hookBadge) + '</div>' +
                  '</div>' +
                  '<button class="btn-crimson btn-talk-poi-qgiver" data-gidx="' + gIdx + '">§ Поговорити</button>' +
                '</div>';
              }).join('') +
            '</div>'
          : '';

        cardsHtml =
          poiBanHtml +
          poiNpcQuestsHtml +
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<h3>Припаси та торгівля</h3>' +
              '<p>Місцеві селяни та корчмарі готові продати хліб, сушене м\'ясо та зерно дешевше, ніж у замках. (У коморі: ' + (poi.foodStock || 0) + ')</p>' +
              '<button id="poi-buy-food" class="btn-parchment" ' + (state.originId === 'vampire' || !canBuy ? 'disabled' : '') + '>' +
                (state.originId === 'vampire' ? '◆ Вампіри не їдять хліб' : ('Купити ' + foodAmount + ' їжі (' + foodCost + ' зол.' + foodSaleNote + ')')) +
              '</button>' +
              ((state.originId === 'vampire' && isEastUnderground)
                ? '<button id="poi-buy-blood-east" class="btn-crimson" style="margin-top:6px;" ' + (state.resources.gold < 45 ? 'disabled' : '') + '>◆ Купити флягу темної крові (+30 Крові за 45 зол.)</button>'
                : '') +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Відпочинок і знахар</h3>' +
              '<p>Тепла нічліжка, перев\'язка ран та відвар із лісових трав повернуть сили правителю.</p>' +
              '<button id="poi-heal" class="btn-iron" ' + (state.resources.gold < 15 || lord.health >= lord.maxHealth ? 'disabled' : '') + '>Переночувати й підлікуватися (+14 здоров\'я, 15 зол.)</button>' +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Корчма й справжні наводки</h3>' +
              '<p>Пригостіть завсідників кухликом елю, щоб дізнатися точні координати скарбу, лігва рідкісного чудовиська або сюжетної зачіпки.</p>' +
              '<div style="display:flex;flex-direction:column;gap:6px;">' +
                '<button id="poi-tavern-lead" class="btn-parchment" ' + ((state.resources.gold || 0) < 12 ? 'disabled' : '') + '>❖ Кухлик елю та реальна наводка (12 зол.)</button>' +
                '<button id="poi-rumor" class="btn-iron" ' + (canRumor ? '' : 'disabled') + '>Розпитати загальні новини (5 зол.)</button>' +
                ((state.fog && state.fog.enabled)
                  ? '<button id="poi-buy-map" class="btn-parchment" ' + (poi.mapBought || state.resources.gold < 45 ? 'disabled' : '') + '>' +
                      (poi.mapBought ? '✓ Карту околиць уже куплено' : '◎ Купити карту регіону (45 зол.)') +
                    '</button>'
                  : '') +
                (isForeignVillage ? '<button id="poi-raid-village" class="btn-crimson">Пограбувати село (Набіг — бій!)</button>' : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          (vRecruits.length
            ? '<h3 style="margin:12px 0 8px;">Добровольці та рекрути села</h3><div class="parchment-grid">' +
                vRecruits.map(function (rec, idx) {
                  var vWp = DG.Data.ITEMS[rec.equipment.weapon];
                  var vAff = rec.weaponAffinity && DG.Data.WEAPON_CLASSES ? DG.Data.WEAPON_CLASSES[rec.weaponAffinity] : '';
                  var pDisc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
                  var vMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
                  var vMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
                  var vCost = Math.max(15, Math.round((rec.hireCost || 50) * pDisc));
                  return '<div class="candidate-card">' +
                    '<canvas id="vil-rec-canvas-' + idx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong>' + DG.Utils.escapeHtml(rec.name) + '</strong> (' + DG.Utils.escapeHtml(rec.role) + ')' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + rec.maxHp + ' • Бій ' + rec.meleeSkill + ' • Платня ' + rec.dailyWage + ' зол./д</div>' +
                      '<div style="font-size:11px;color:#4f3c28;">Зброя: ' + DG.Utils.escapeHtml(vWp ? vWp.name : '—') + (vAff ? ' • <b>Хист: ' + DG.Utils.escapeHtml(vAff) + '</b>' : '') + '</div>' +
                      (rec.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(rec.bio) + '</div>' : '') +
                      '<button class="btn-parchment btn-hire-village" data-idx="' + idx + '" ' + ((state.roster.length >= vMaxA && (state.reserve || []).length >= vMaxR) || state.resources.gold < vCost ? 'disabled' : '') + '>Найняти (' + vCost + ' зол.' + (pDisc < 1 ? ' -' + Math.round((1 - pDisc) * 100) + '%' : '') + ')</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
          (poiSlaves.length
            ? '<h3 style="margin:12px 0 8px;color:#5c2020;">◆ Торгівля невільниками Півдня (0 зол./день)</h3><div class="parchment-grid">' +
                poiSlaves.map(function (sl, sIdx) {
                  var sDisc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
                  var sMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
                  var sMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
                  var sCost = Math.max(15, Math.round((sl.hireCost || 50) * sDisc));
                  return '<div class="candidate-card">' +
                    '<canvas id="vil-slave-canvas-' + sIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong>◆ ' + DG.Utils.escapeHtml(sl.name) + '</strong> (' + DG.Utils.escapeHtml(sl.role) + ')' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + sl.maxHp + ' • Бій ' + sl.meleeSkill + ' • <strong>0 зол./д</strong></div>' +
                      (sl.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(sl.bio) + '</div>' : '') +
                      '<button class="btn-iron btn-hire-poi-slave" data-idx="' + sIdx + '" ' + ((state.roster.length >= sMaxA && (state.reserve || []).length >= sMaxR) || state.resources.gold < sCost ? 'disabled' : '') + '>Купити раба (' + sCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
          (darkRecs.length
            ? '<h3 style="margin:12px 0 8px;color:#5c1a2e;">◆ Темні рекрути (Культисти та Некроманти)</h3><div class="parchment-grid">' +
                darkRecs.map(function (dr, dIdx) {
                  var dDisc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
                  var dMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
                  var dMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
                  var dCost = Math.max(15, Math.round((dr.hireCost || 50) * dDisc));
                  return '<div class="candidate-card">' +
                    '<canvas id="poi-dark-canvas-' + dIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong>◆ ' + DG.Utils.escapeHtml(dr.name) + '</strong> (' + DG.Utils.escapeHtml(dr.role) + ')' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + dr.maxHp + ' • Бій ' + dr.meleeSkill + ' • Платня ' + dr.dailyWage + ' зол./д</div>' +
                      '<button class="btn-crimson btn-hire-poi-dark" data-idx="' + dIdx + '" ' + ((state.roster.length >= dMaxA && (state.reserve || []).length >= dMaxR) || state.resources.gold < dCost ? 'disabled' : '') + '>Найняти (' + dCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
          poiShopHtml +
          renderRegionalTradeCard(state, poi.id, poi.x, poi.y, true, poiExposed) +
          renderWorkshopsCard(state, poi.id, poi.name, poi.type === 'village' && poi.houseId === state.dynasty.playerHouseId);
      } else if (poi.type === 'camp') {
        var campFoodQ = (DG.Economy && DG.Economy.getSupplyFoodQuote)
          ? DG.Economy.getSupplyFoodQuote(state, poi, 'camp', house)
          : { amount: 30, cost: 22, note: '', ok: state.resources.gold >= 22 && (poi.foodStock || 0) >= 15 && state.resources.food < maxFood };
        var canCampBuy = campFoodQ.ok;
        var canRaid = poi.exploredYear !== state.date.year;
        cardsHtml =
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<h3>Мисливська здобич</h3>' +
              '<p>Лісові слідопити готові обміняти в\'ялену дичину на срібло. (Запас табору: ' + (poi.foodStock || 0) + ')</p>' +
              '<button id="poi-camp-food" class="btn-parchment" ' + (canCampBuy ? '' : 'disabled') + '>Купити ' + campFoodQ.amount + ' їжі (' + campFoodQ.cost + ' зол.' + (campFoodQ.note || '') + ')</button>' +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Перепочинок біля вогнища</h3>' +
              '<p>Загоїти дрібні подряпини біля багаття та оглянути спорядження.</p>' +
              '<button id="poi-camp-rest" class="btn-iron" ' + (lord.health >= lord.maxHealth ? 'disabled' : '') + '>Спочити 5 днів (+8 здоров\'я)</button>' +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Сумнівні постояльці</h3>' +
              '<p>Серед мисливців ховаються дезертири з чужим сріблом. Можна спробувати роззброїти їх (Бій ' + eff.combat + ' / складність 7).</p>' +
              '<button id="poi-camp-raid" class="btn-iron" ' + (canRaid ? '' : 'disabled') + '>Зажадати податок сталлю</button>' +
            '</div>' +
          '</div>';
      } else {
        var canExplore = poi.exploredYear !== state.date.year;
        var ruinSeed = state.date.year * 73 + poi.x;
        var isDarkCrisisRuins = Boolean((state.crisis && state.crisis.active === 'undead_scourge') || poi.darkControlled);
        if (!poi.occupantKind) {
          var occRoll = Math.abs((poi.x || 1) * 31 + (poi.y || 1) * 17) % 3;
          poi.occupantKind = occRoll === 0 ? 'dark' : (occRoll === 1 ? 'deserters' : 'marauders');
        }
        var effectiveRuinOccupant = isDarkCrisisRuins ? 'dark' : poi.occupantKind;
        poi._effectiveRuinOccupant = effectiveRuinOccupant;
        var ruinTierKey = effectiveRuinOccupant === 'dark' ? 'cursed' : (effectiveRuinOccupant === 'deserters' ? 'ruin_deserters' : 'ruin_marauders');
        var ruinDark = DG.Roster.getLocationRecruits
          ? DG.Roster.getLocationRecruits(state, poi, 'dark', ruinTierKey, ruinSeed, 2)
          : ((DG.Roster && DG.Roster.generateCursedRecruits && effectiveRuinOccupant === 'dark') ? DG.Roster.generateCursedRecruits(ruinSeed, 2, { state: state }) : []);
        poiDarkPool = ruinDark;
        var maxActRuin = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
        var maxResRuin = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
        var ruinPartyFull = state.roster.length >= maxActRuin && (state.reserve || []).length >= maxResRuin;
        var ruinCombatDesc = effectiveRuinOccupant === 'dark'
          ? 'Пробитись у підземелля зі зброєю та вигнати нечисть і темних сектантів.'
          : (effectiveRuinOccupant === 'deserters'
            ? 'Пробитись у завалені каземати та розігнати озброєних дезертирів.'
            : 'Пробитись у старі підвали та вибити банду мародерів.');
        var ruinRecruitHeading = effectiveRuinOccupant === 'dark'
          ? '<h3 style="margin:12px 0 8px;color:#5c1a2e;">◆ Темні вигнанці серед руїн (Культисти й Некроманти)</h3>'
          : (effectiveRuinOccupant === 'deserters'
            ? '<h3 style="margin:12px 0 8px;color:#6e4a22;">‡ Прихисток дезертирів (Втікачі з війська)</h3>'
            : '<h3 style="margin:12px 0 8px;color:#6b2a1e;">† Лігво мародерів (Розбійники та Слідопити)</h3>');
        var ruinRecruitPrefix = effectiveRuinOccupant === 'dark' ? '◆ ' : (effectiveRuinOccupant === 'deserters' ? '‡ ' : '† ');
        cardsHtml =
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<h3>Обшук руїн зі зброєю</h3>' +
              '<p>' + ruinCombatDesc + ' (Бій ' + eff.combat + ' / складність 7)</p>' +
              '<button id="poi-ruin-combat" class="btn-parchment" ' + (canExplore ? '' : 'disabled') + '>Увійти з мечем</button>' +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Обережна розвідка</h3>' +
              '<p>Оглянути стародавні тайники та написи без зайвого шуму. (Інтрига ' + eff.intrigue + ' / складність 7)</p>' +
              '<button id="poi-ruin-intrigue" class="btn-iron" ' + (canExplore ? '' : 'disabled') + '>Шукати потайні сховки</button>' +
            '</div>' +
          '</div>' +
          (ruinDark.length
            ? ruinRecruitHeading + '<div class="parchment-grid">' +
                ruinDark.map(function (dr, dIdx) {
                  var rBtnCls = effectiveRuinOccupant === 'dark' ? 'btn-crimson' : 'btn-iron';
                  return '<div class="candidate-card">' +
                    '<canvas id="poi-dark-canvas-' + dIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong>' + ruinRecruitPrefix + DG.Utils.escapeHtml(dr.name) + '</strong> (' + DG.Utils.escapeHtml(dr.role) + ')' +
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + dr.maxHp + ' • Бій ' + dr.meleeSkill + ' • Платня ' + dr.dailyWage + ' зол./д</div>' +
                      '<button class="' + rBtnCls + ' btn-hire-poi-dark" data-idx="' + dIdx + '" ' + (ruinPartyFull || state.resources.gold < dr.hireCost ? 'disabled' : '') + '>Залучити до загону (' + dr.hireCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '');
      }

      container.innerHTML = headerHtml + threatBanner + cardsHtml;
      var poiNpcCnv = byId('poi-npc-ruler-canvas');
      if (poiNpcCnv && poiNpcKey && DG.Portrait) {
        DG.Portrait.drawPortrait(poiNpcCnv, {
          id: (poi.id || poi.type) + '_npc',
          npcPortraitKey: poiNpcKey,
          isRuler: isFactionSettlement,
          traits: []
        }, house && house.heraldry ? house.heraldry.primary : '#785a32');
      }

      if ((poi.type === 'village' || poi.type === 'crossroads') && DG.LivingStory && DG.LivingStory.getAvailableQuestGiversAtLocation) {
        var poiGiversBind = DG.LivingStory.getAvailableQuestGiversAtLocation(state, poi);
        poiGiversBind.forEach(function (g, gIdx) {
          var pc = byId('poi-qgiver-canvas-' + gIdx);
          if (pc && DG.Portrait) DG.Portrait.drawPortrait(pc, g, '#8a6228');
        });
        container.querySelectorAll('.btn-talk-poi-qgiver').forEach(function (btn) {
          btn.onclick = function () {
            var gObj = poiGiversBind[Number(btn.getAttribute('data-gidx'))];
            if (!gObj) return;
            openNpcQuestDialogueModal(state, gObj, function () {
              renderBody('Нове сюжетне завдання занесено до журналу й закріплено на трекері!');
            });
          };
        });
      }

      var bDefend = byId('poi-defend-village');
      if (bDefend) bDefend.onclick = function () {
        closeModal('castle-modal');
        DG.Main.launchCombat({
          kind: 'village_defense',
          title: 'Оборона села «' + poi.name + '»',
          tier: 1,
          poiId: poi.id,
          heraldryColor: '#692222'
        });
      };

      var bFood = byId('poi-buy-food');
      if (bFood) bFood.onclick = function () {
        var pKindEco = poi.type === 'village' ? 'village' : 'crossroads';
        var res = DG.Economy && DG.Economy.buySupplies ? DG.Economy.buySupplies(state, poi, pKindEco, house) : { ok: false };
        if (!res.ok) { if (res.message) DG.Utils.showToast(res.message); return; }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(res.message);
      };

      var bEastBlood = byId('poi-buy-blood-east');
      if (bEastBlood) bEastBlood.onclick = function () {
        if ((state.resources.gold || 0) < 45) return;
        state.resources.gold -= 45;
        var gainedB = (DG.World && DG.World.addBlood) ? DG.World.addBlood(state, 30) : 30;
        if (DG.Audio) DG.Audio.playSfx('coins');
        var bMsg = 'Придбано флягу темної крові (+' + gainedB + ' Крові за 45 зол.).';
        DG.Dynasty.addEventLog(state, '◆ ' + bMsg, 'good');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(bMsg);
      };

      var bHeal = byId('poi-heal');
      if (bHeal) bHeal.onclick = function () {
        if (state.resources.gold < 15) return;
        state.resources.gold -= 15;
        lord.health = Math.min(lord.maxHealth, lord.health + 14);
        DG.Dynasty.addEventLog(state, lord.name + ' перепочив у «' + poi.name + '» та відновив сили.', 'good');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody('Сили частково відновлено (+14 здоров\'я).');
      };

      var bPoiLead = byId('poi-tavern-lead');
      if (bPoiLead) bPoiLead.onclick = function () {
        if (!DG.LivingStory || !DG.LivingStory.buyTavernLead) return;
        var res = DG.LivingStory.buyTavernLead(state, poi.id, poi.name);
        if (!res.ok) {
          DG.Utils.showToast(res.message, 'danger');
          return;
        }
        if (DG.Audio) DG.Audio.playSfx('coins');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        DG.Utils.showToast('❖ ' + res.title + ' — позначено на карті!');
        renderBody('✦ ' + res.title + ': ' + res.text);
      };

      var bRumor = byId('poi-rumor');
      if (bRumor) bRumor.onclick = function () {
        if (state.resources.gold < 5 || poi.lastRumorYear === state.date.year) return;
        state.resources.gold -= 5;
        poi.lastRumorYear = state.date.year;
        var rumor = generateTavernRumor(state);
        DG.Dynasty.addEventLog(state, 'Чутка з «' + poi.name + '»: ' + rumor, 'normal');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(rumor);
      };

      var bCampFood = byId('poi-camp-food');
      if (bCampFood) bCampFood.onclick = function () {
        var res = DG.Economy && DG.Economy.buySupplies ? DG.Economy.buySupplies(state, poi, 'camp', house) : { ok: false };
        if (!res.ok) { if (res.message) DG.Utils.showToast(res.message); return; }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(res.message);
      };

      var bCampRest = byId('poi-camp-rest');
      if (bCampRest) bCampRest.onclick = function () {
        for (var i = 0; i < 5; i++) DG.World.advanceDay(state, false);
        lord.health = Math.min(lord.maxHealth, lord.health + 8);
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (state.pendingSuccession) {
          closeModal('castle-modal');
          openChronicleModal(state);
          return;
        }
        renderBody('П\'ятиденний перепочинок біля багаття додав +8 здоров\'я.');
      };

      var bCampRaid = byId('poi-camp-raid');
      if (bCampRaid) bCampRaid.onclick = function () {
        poi.exploredYear = state.date.year;
        var ok = eff.combat + Math.random() * 5 >= 7;
        var msg;
        if (ok) {
          state.resources.gold += 45;
          state.resources.fame += 8;
          msg = 'Дезертири склали зброю й відкупилися (+45 золота, +8 Слави).';
          DG.Dynasty.addEventLog(state, 'У таборі «' + poi.name + '» ' + msg, 'good');
        } else {
          lord.health = Math.max(1, lord.health - 12);
          msg = 'У лісовій сутичці ви змусили їх відступити, але зазнали поранень (-12 здоров\'я).';
          DG.Dynasty.addEventLog(state, 'Сутичка у «' + poi.name + '»: ' + msg, 'danger');
        }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(msg);
      };

      var handleRuin = function (statKey) {
        poi.exploredYear = state.date.year;
        var occ = poi._effectiveRuinOccupant || poi.occupantKind || 'dark';
        var ok = eff[statKey] + Math.random() * 5 >= 7;
        var msg;
        if (ok) {
          var goldFound = 55 + Math.floor(Math.random() * 40);
          state.resources.gold += goldFound;
          state.resources.fame += 14;
          var winFlav = statKey === 'combat'
            ? (occ === 'dark' ? 'Ви розігнали сектантів і нечисть та відкрили схованку' : (occ === 'deserters' ? 'Ви обеззброїли дезертирів у підземеллі та забрали їхню касу' : 'Ви вибили зграю мародерів і знайшли накрадене'))
            : 'Серед стародавніх плит знайдено забутий скарб';
          msg = winFlav + ' (+' + goldFound + ' золота, +14 Слави)!';
          if (Math.random() < 0.3 && DG.Dynasty.addTraitSafe(lord, 'veteran')) {
            msg += ' ' + lord.name + ' набуває риси «Загартований»!';
          }
          DG.Dynasty.addEventLog(state, 'Руїни «' + poi.name + '»: ' + msg, 'dynasty');
        } else {
          lord.health = Math.max(1, lord.health - 14);
          var failFlav = statKey === 'combat'
            ? (occ === 'dark' ? 'Чорнокнижні пастки й засідка поранили вас (-14 здоров\'я).' : (occ === 'deserters' ? 'Арбалетний болт дезертирів із темряви поранив вас (-14 здоров\'я).' : 'Засідка мародерів та обвал у підвалі поранили вас (-14 здоров\'я).'))
            : 'Обвал і давня пастка поранили вас (-14 здоров\'я). Скарб не знайдено.';
          msg = failFlav;
          DG.Dynasty.addEventLog(state, 'Руїни «' + poi.name + '»: ' + msg, 'danger');
        }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        renderBody(msg);
      };

      var bRuinC = byId('poi-ruin-combat');
      if (bRuinC) bRuinC.onclick = function () { handleRuin('combat'); };
      var bRuinI = byId('poi-ruin-intrigue');
      if (bRuinI) bRuinI.onclick = function () { handleRuin('intrigue'); };

      var bRaidVil = byId('poi-raid-village');
      if (bRaidVil) bRaidVil.onclick = function () {
        closeModal('castle-modal');
        DG.Main.launchCombat({
          kind: 'village_raid',
          title: 'Набіг на село «' + poi.name + '»',
          tier: 1,
          poiId: poi.id,
          enemyHouseId: poi.houseId,
          heraldryColor: house ? house.heraldry.primary : '#6e2323'
        });
      };

      if (poi.type === 'village' || poi.type === 'crossroads' || isFactionSettlement) {
        container.querySelectorAll('.btn-faction-tab').forEach(function (btn) {
          btn.onclick = function () {
            factionTab = btn.getAttribute('data-ftab') || 'court';
            renderBody('');
          };
        });
        poiRacePool.forEach(function (rc, rIdx) {
          var pc = byId('poi-race-canvas-' + rIdx);
          if (pc) DG.Portrait.drawPortrait(pc, rc, '#3a2b1d');
        });
        container.querySelectorAll('.btn-hire-race').forEach(function (btn) {
          btn.onclick = function () {
            var rc = poiRacePool[Number(btn.getAttribute('data-idx'))];
            if (!rc) return;
            var res = DG.Roster.hireFighter(state, rc, { location: poi, poolKey: 'race' });
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
          };
        });
        container.querySelectorAll('.btn-hire-orc').forEach(function (btn) {
          btn.onclick = function () {
            var rc = poiRacePool[Number(btn.getAttribute('data-idx'))];
            if (!rc) return;
            var mode = btn.getAttribute('data-pay') || 'gold';
            var res = DG.Roster.hireOrcWithBarter(state, rc, mode, { location: poi, poolKey: 'race' });
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
          };
        });
        var selRunic = byId('sel-runic-fighter');
        if (selRunic) selRunic.onchange = function () { forgeFighterId = selRunic.value; };
        var bForgeW = byId('btn-forge-weapon');
        if (bForgeW) bForgeW.onclick = function () {
          var fid = (selRunic && selRunic.value) || forgeFighterId;
          var res = DG.Roster.applyRunicForge(state, fid, 'weapon');
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
        };
        var bForgeA = byId('btn-forge-armor');
        if (bForgeA) bForgeA.onclick = function () {
          var fid = (selRunic && selRunic.value) || forgeFighterId;
          var res = DG.Roster.applyRunicForge(state, fid, 'armor');
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
        };
        var bSpring = byId('btn-elven-spring');
        if (bSpring) bSpring.onclick = function () {
          var res = DG.Roster.useElvenSpring(state);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
        };
        var bFacFood = byId('btn-faction-food');
        if (bFacFood) bFacFood.onclick = function () {
          if ((state.resources.gold || 0) < 28) return;
          state.resources.gold -= 28;
          var gFood = DG.World.addFood ? DG.World.addFood(state, 45) : 45;
          DG.Utils.showToast('Отримано +' + gFood + ' провіанту.');
          DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody('Куплено +' + gFood + ' їжі.');
        };
        var bOrcDuel = byId('btn-orc-duel');
        if (bOrcDuel) bOrcDuel.onclick = function () {
          closeModal('castle-modal');
          DG.Main.launchCombat({
            kind: 'orc_chieftain_duel',
            title: 'Ритуальний поєдинок: ' + poi.name,
            poiId: poi.id,
            tier: 3,
            enemyComposition: ['orc_chieftain', 'orc_warrior'],
            heraldryColor: '#e06438'
          });
        };
        var bFacStorm = byId('btn-faction-storm');
        if (bFacStorm) bFacStorm.onclick = function () {
          closeModal('castle-modal');
          var isHaven = poi.type === 'cursed_haven';
          DG.Main.launchCombat({
            kind: isHaven ? 'cursed_haven_raid' : 'faction_storm',
            title: 'Штурм: ' + poi.name,
            poiId: poi.id,
            tier: 3,
            enemyComposition: isHaven
              ? ['elder_vampire', 'necromancer', 'skeleton_warrior', 'ghoul']
              : (poi.type === 'orc_stronghold' ? ['orc_chieftain', 'orc_warrior', 'orc_warrior', 'orc_young'] : ['house_knight', 'house_footman', 'enemy_swordmaster']),
            heraldryColor: isHaven ? '#c956e8' : '#7d1a1a'
          });
        };
        var bHavenBlood = byId('btn-haven-blood');
        if (bHavenBlood) bHavenBlood.onclick = function () {
          var res = DG.Roster.buyCursedHavenBlood(state);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
        };
        container.querySelectorAll('.btn-haven-auction').forEach(function (btn) {
          btn.onclick = function () {
            var res = DG.Roster.auctionPrisonerAtHaven(state, btn.getAttribute('data-src'), btn.getAttribute('data-id'));
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
          };
        });
        var bPoiMap = byId('poi-buy-map');
        if (bPoiMap) bPoiMap.onclick = function () {
          if (!DG.World.buyRegionalMap) return;
          var mRes = DG.World.buyRegionalMap(state, poi.x, poi.y, 45, poi);
          DG.Utils.showToast(mRes.message);
          if (mRes.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(mRes.message); }
        };
        container.querySelectorAll('.btn-buy-poi-item').forEach(function (btn) {
          btn.onclick = function () {
            var itId = btn.getAttribute('data-item-id');
            var taxM = (state.originId === 'witch' && poi.type === 'village') ? 1.15 : 1.0;
            var res = DG.Economy && DG.Economy.buyMarketItem ? DG.Economy.buyMarketItem(state, itId, { taxMult: taxM }) : { ok: false };
            if (!res.ok) { if (res.message) DG.Utils.showToast(res.message); return; }
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody(res.message);
          };
        });
        bindEconomyHandlers(container, state, function () { renderBody(); });
      }
      var bBuyBrewPoi = byId('poi-buy-witch-brew');
      if (bBuyBrewPoi) bBuyBrewPoi.onclick = function () {
        if (state.resources.gold < 60) return;
        state.resources.gold -= 60;
        state.resources.witchBrew = (state.resources.witchBrew || 0) + 2;
        if (DG.Audio) DG.Audio.playSfx('coins');
        DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody('Придбано +2 «Відьомське вариво»!');
      };
      container.querySelectorAll('.btn-quick-disguise').forEach(function (qdBtn) {
        qdBtn.onclick = function () {
          if (DG.Roster && DG.Roster.toggleCurseDisguise) {
            DG.Roster.toggleCurseDisguise(state);
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody();
          }
        };
      });

      var darkPoolBind = poiDarkPool;
      var darkPoolKey = poi.type === 'black_mire' ? 'mire' : 'dark';
      darkPoolBind.forEach(function (dr, dIdx) {
        var dc = byId('poi-dark-canvas-' + dIdx);
        if (dc) DG.Portrait.drawPortrait(dc, dr, '#4d1a26');
      });
      container.querySelectorAll('.btn-hire-poi-dark').forEach(function (btn) {
        btn.onclick = function () {
          var dr = darkPoolBind[Number(btn.getAttribute('data-idx'))];
          if (!dr) return;
          var hRes = DG.Roster.hireFighter(state, dr, { location: poi, poolKey: darkPoolKey });
          DG.Utils.showToast(hRes.message);
          if (hRes.ok) {
            if (DG.Audio) DG.Audio.playSfx('coins');
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody(hRes.message);
          }
        };
      });

      if (poi.type === 'village') {
        var vPool = poiVilPool;
        vPool.forEach(function (rec, idx) {
          var rc = byId('vil-rec-canvas-' + idx);
          if (rc) DG.Portrait.drawPortrait(rc, rec);
        });
        container.querySelectorAll('.btn-hire-village').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var rec = vPool[Number(btn.getAttribute('data-idx'))];
            if (!rec) return;
            var res = DG.Roster.hireFighter(state, rec, { location: poi, poolKey: 'main' });
            DG.Utils.showToast(res.message);
            if (res.ok) {
              if (DG.Audio) DG.Audio.playSfx('coins');
              DG.Storage.saveGame(state);
              flashSaved();
              renderAll(state);
              renderBody(res.message);
            }
          });
        });
        var poiSlBind = poiSlavePool;
        poiSlBind.forEach(function (sl, sIdx) {
          var sc = byId('vil-slave-canvas-' + sIdx);
          if (sc) DG.Portrait.drawPortrait(sc, sl, '#4a2e20');
        });
        container.querySelectorAll('.btn-hire-poi-slave').forEach(function (btn) {
          btn.onclick = function () {
            var sl = poiSlBind[Number(btn.getAttribute('data-idx'))];
            if (!sl) return;
            var res = DG.Roster.hireFighter(state, sl, { location: poi, poolKey: 'slave' });
            DG.Utils.showToast(res.message);
            if (res.ok) {
              if (DG.Audio) DG.Audio.playSfx('coins');
              DG.Storage.saveGame(state);
              flashSaved();
              renderAll(state);
              renderBody(res.message);
            }
          };
        });
      }
    };

    (function applyPoiExposure() {
      if (isEastUnderground) return;
      var cc = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      if (!((poi.type === 'village' || poi.type === 'crossroads') && cc.hasCursed && !cc.disguised)) return;
      var poiDay = (state.date.year * 400) + (state.date.month * 31) + state.date.day;
      if (poi._lastChurchExposedDay !== poiDay) {
        poi._lastChurchExposedDay = poiDay;
        if (house && !house.isPlayer) house.relation = DG.Utils.clamp((house.relation || 0) - 15, -100, 100);
        if (DG.World && DG.World.spawnInquisitorHunt) DG.World.spawnInquisitorHunt(state, null);
      }
    })();
    renderBody('');
    openModal('castle-modal');
  }

  function renderTalentStars(count) {
    if (!count) return '';
    var starSrc = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc('ui_talent_star') : null;
    var s = '';
    for (var i = 0; i < count; i++) {
      s += starSrc ? ('<img class="talent-star-img" src="' + starSrc + '" alt="★" />') : '★';
    }
    return '<span class="talent-stars" title="Природний хист (' + count + ' з 3) прискорює ріст на рівнях">' + s + '</span>';
  }

  function formatItemSummary(it) {
    if (!it) return '';
    var epNote = (Array.isArray(it.epithets) && it.epithets.length)
      ? (' • ✦ Епітети: ' + it.epithets.map(function (e) { return '«' + e.name + '»'; }).join(', '))
      : '';
    if (it.isCompanionItem) {
      return '◆ Супутник • Випуск: ' + (it.apCost || 3) + ' AP' + epNote;
    }
    if (it.slot === 'weapon') {
      return it.minDmg + '–' + it.maxDmg + ' ур.' + (it.isRanged ? ' • Дал.' + (it.range || 5) : '') + (it.isConeAoe ? ' • Конус' : '') + epNote;
    }
    if (it.slot === 'shield') return '+' + it.defBonus + ' зах.' + epNote;
    if (it.slot === 'helmet' || it.slot === 'armor') return it.armor + ' броні (-' + (it.maxFatPenalty || 0) + ' Вт.)' + epNote;
    if (it.slot === 'accessory') {
      var parts = [];
      if (it.resolveBonus) parts.push('+' + it.resolveBonus + ' Мор.');
      if (it.initBonus) parts.push('+' + it.initBonus + ' Ініц.');
      if (it.defBonus) parts.push('+' + it.defBonus + ' Зах.');
      if (it.fatBonus) parts.push('+' + it.fatBonus + ' Вт.');
      return parts.join(' ');
    }
    return '';
  }

  function openRosterModal(state) {
    var content = byId('roster-modal-content');
    DG.Roster.ensureWarbandSchema(state);
    var selectedFighterId = state.roster[0] ? state.roster[0].id : (state.reserve[0] ? state.reserve[0].id : null);
    var activeRightTab = 'stash'; // 'stash' | 'perks'
    var activeMobileRosterTab = 'fighter'; // 'fighter' | 'stash' | 'formation' | 'perks'
    var selectedStashIdx = null;
    var swapSourceFighterId = null;
    var stashSortMode = 'value'; // 'value' | 'tier' | 'slot'
    var perkSubTab = 'auto'; // 'auto' | 'special' | 'general'
    var stashFilter = 'all'; // 'all' | 'weapon' | 'armor' | 'accessory'
    var dragPayload = null; // { type: 'fighter', fid, pool, idx } | { type: 'stash', idx, itemId }
    var isTouchRoster = function () {
      return typeof window !== 'undefined' && (window.innerWidth <= 900 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
    };

    function iconImgHtml(itemId, titleAttr) {
      var src = (DG.Assets && DG.Assets.getItemIconSrc)
        ? DG.Assets.getItemIconSrc(itemId)
        : (DG.ItemIcons ? DG.ItemIcons.getItemIconDataURL(itemId) : '');
      var fallbackSrc = DG.ItemIcons ? DG.ItemIcons.getItemIconDataURL(itemId) : '';
      return src
        ? '<img src="' + src + '" alt="" title="' + DG.Utils.escapeHtml(titleAttr || '') + '" onerror="if(this.dataset.fb!==\'1\'){this.dataset.fb=\'1\';this.src=\'' + fallbackSrc + '\';}" />'
        : '';
    }

    function unitSpriteHtml(unit, sizeClass) {
      if (DG.Assets && typeof DG.Assets.buildLayeredUnitHtml === 'function') {
        return DG.Assets.buildLayeredUnitHtml(unit, sizeClass, false);
      }
      var src = DG.Assets ? DG.Assets.getUnitSpritePath(unit) : 'assets/portraits/warrior_footman.png';
      var badge = DG.Assets ? DG.Assets.getUnitFallbackBadge(unit) : '◈';
      return '<div class="bb-sprite-frame ' + (sizeClass || '') + '">' +
        '<img class="bb-sprite-img" src="' + src + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'flex\';" />' +
        '<span class="bb-sprite-fallback" style="display:none;">' + badge + '</span>' +
      '</div>';
    }

    var render = function () {
      DG.Roster.ensureWarbandSchema(state);
      var allFighters = state.roster.concat(state.reserve || []).concat(state.dynastyPool || []);
      var ref = DG.Roster.findFighterInWarband(state, selectedFighterId);
      if (!ref && allFighters.length) {
        selectedFighterId = allFighters[0].id;
        ref = DG.Roster.findFighterInWarband(state, selectedFighterId);
      }

      var wages = DG.Roster.getDailyWages(state);
      var upkeep = DG.Roster.getDailyFoodUpkeep(state).toFixed(2);
      var eligibleHeirs = DG.Roster.getEligibleRelativesForDynasty(state);
      var f = ref ? ref.fighter : null;

      // 1. ЛІВА КОЛОНКА: КАРТКА БІЙЦЯ, МАНЕКЕН (PAPER DOLL), СТАТУСИ ТА 12 СМУЖОК
      var leftHtml = '<div class="bb-panel-box"><p class="muted-note">Немає бійців у загоні.</p></div>';
      if (f) {
        var totals = DG.Roster.getArmorTotals(f, state);
        var rankInfo = DG.Data.RANKS[f.rank] || DG.Data.RANKS.novice;
        var eq = f.equipment || {};
        var tl = f.talents || {};
        var maxXp = (f.level || 1) * 100;
        var xpPct = DG.Utils.clamp(Math.round(((f.xp || 0) / maxXp) * 100), 0, 100);

        function dollSlotHtml(slotKey, placeholder, extraClass) {
          var itemId = eq[slotKey];
          var item = itemId ? DG.Data.ITEMS[itemId] : null;
          var isArmorLocked = slotKey === 'armor' && (f.armorLocked || f.specialClass === 'cursed_knight');
          var lockNote = isArmorLocked ? ' • ◆ Зрослися з плоттю' : '';
          var isSpecialItem = Boolean(item && (item.isNamed || item.isHeirloom || item.isRelic || item.isFamed));
          var namedNote = (item && item.isNamed) ? (' • ✦ ' + (item.namedBonusDesc || 'Іменна зброя') + (item.isHeirloom ? ' • ♛ Спадщина (+12 Ріш.)' : '')) : (item && item.isHeirloom ? ' • ♛ Спадщина Роду' : '');
          var summary = item ? (item.name + ' (' + formatItemSummary(item) + ')' + namedNote + (isArmorLocked ? lockNote : ' — клік зняти')) : ('Порожній слот: ' + placeholder);
          return '<div class="bb-doll-slot ' + (extraClass || '') + (isArmorLocked ? ' locked-armor' : '') + (isSpecialItem ? ' famed-item-slot' : '') + '" data-drop-slot="' + slotKey + '" data-unequip-slot="' + (item && !isArmorLocked ? slotKey : '') + '" title="' + DG.Utils.escapeHtml(summary) + '">' +
            (item ? iconImgHtml(itemId, summary) : '<span class="bb-doll-placeholder">' + placeholder + '</span>') +
            (isSpecialItem ? '<span class="famed-badge-star">★</span>' : '') +
            (isArmorLocked ? '<span style="position:absolute;right:2px;bottom:2px;font-size:10px;">◆</span>' : '') +
          '</div>';
        }

        function bagSlotHtml(bagKey) {
          var itemId = eq[bagKey];
          var item = itemId ? DG.Data.ITEMS[itemId] : null;
          var summary = item ? (item.name + ' (' + formatItemSummary(item) + ') — тапніть, щоб зняти') : 'Сумка (' + bagKey.replace('bag', '#') + ')';
          return '<div class="bb-bag-slot" data-drop-slot="' + bagKey + '" data-unequip-slot="' + (item ? bagKey : '') + '" title="' + DG.Utils.escapeHtml(summary) + '">' +
            (item ? iconImgHtml(itemId, summary) : '<span class="bb-slot-placeholder-glyph" aria-hidden="true">❖</span>') +
          '</div>';
        }

        var statusHtml = '';
        (f.traits || []).forEach(function (tid) {
          var tr = DG.Data.TRAITS[tid];
          if (tr) {
            var polCls = tr.polarity === 'negative' ? 'bad' : (tr.polarity === 'mixed' ? 'mixed' : 'good');
            var tip = tr.name + ': ' + tr.desc;
            statusHtml += '<button type="button" class="bb-status-badge ' + polCls + '" title="' + DG.Utils.escapeHtml(tip) + '" data-tap-tip="' + DG.Utils.escapeHtml(tip) + '">' + renderTraitIconHtml(tid).trim() + '</button>';
          }
        });
        (f.injuries || []).forEach(function (iid) {
          var inj = DG.Data.PERMANENT_INJURIES[iid];
          if (inj) {
            var tipI = inj.name + ': ' + inj.desc;
            statusHtml += '<button type="button" class="bb-status-badge bad" title="' + DG.Utils.escapeHtml(tipI) + '" data-tap-tip="' + DG.Utils.escapeHtml(tipI) + '">' + renderInjuryIconHtml(iid).trim() + '</button>';
          }
        });
        (f.perks || []).slice(0, 6).forEach(function (pid) {
          var pk = (DG.Roster && DG.Roster.getPerkDef) ? DG.Roster.getPerkDef(pid) : DG.Data.PERKS[pid];
          if (pk) {
            var pkSrc = (DG.Assets && typeof DG.Assets.getPerkIconSrc === 'function') ? DG.Assets.getPerkIconSrc(pid) : null;
            var pkInner = pkSrc
              ? ('<img class="status-circle-icon" src="' + pkSrc + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'inline\';" /><span class="bb-status-fallback" style="display:none;">★</span>')
              : '<span class="bb-status-fallback">★</span>';
            var tipP = pk.name + ': ' + pk.desc;
            statusHtml += '<button type="button" class="bb-status-badge" title="' + DG.Utils.escapeHtml(tipP) + '" data-tap-tip="' + DG.Utils.escapeHtml(tipP) + '">' + pkInner + '</button>';
          }
        });

        function statBarCell(icon, label, val, maxVal, color, stars) {
          var pct = DG.Utils.clamp(Math.round((val / Math.max(1, maxVal)) * 100), 6, 100);
          var starHtml = stars ? renderTalentStars(stars) : '';
          return '<div class="bb-stat-bar-cell">' +
            '<div class="bb-stat-top"><span>' + icon + ' ' + label + '</span>' + starHtml + '</div>' +
            '<div class="bb-stat-track"><div class="bb-stat-fill" style="width:' + pct + '%;background:' + color + ';"></div><div class="bb-stat-val">' + val + (maxVal && label.indexOf('Броня') !== -1 || label === 'Здоров\'я' || label === 'AP' || label === 'Втома' ? '/' + maxVal : '') + '</div></div>' +
          '</div>';
        }

        var headMax = totals.head;
        var bodyMax = totals.body;
        var isRel = DG.Roster.isDynastyMember(f);
        var moveLabel = ref.pool === 'active' ? (isRel ? 'У Династію' : 'У резерв') : 'У стрій';
        var maxActiveRoster = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
        var maxReserveRoster = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
        var canMovePool = ref.pool === 'active'
          ? (!f.isLord && state.roster.length > 1 && (isRel ? (state.dynastyPool || []).length < DG.Roster.MAX_DYNASTY_SIZE : (state.reserve || []).length < maxReserveRoster))
          : ((!f.isHeir || f.age >= 16) && state.roster.length < maxActiveRoster);

        var bgDef = f.background
          ? (typeof f.background === 'object' ? f.background : (Array.isArray(DG.Data.MERC_BACKGROUNDS) ? DG.Data.MERC_BACKGROUNDS.find(function (b) { return b.id === f.background; }) : null))
          : null;
        var attDef = f.armorAttachment && DG.Data.ARMOR_ATTACHMENTS ? DG.Data.ARMOR_ATTACHMENTS[f.armorAttachment] : null;
        var eqWpItem = eq.weapon ? DG.Data.ITEMS[eq.weapon] : null;
        var wpHistObj = (eq.weapon && f.weaponHistory && f.weaponHistory[eq.weapon]) ? f.weaponHistory[eq.weapon] : null;
        var namedWpBadge = (eqWpItem && eqWpItem.isNamed)
          ? '<span class="pill-dark good" title="' + DG.Utils.escapeHtml(eqWpItem.namedBonusDesc || '') + '">✦ ' + DG.Utils.escapeHtml(eqWpItem.name) + ' (' + (eqWpItem.namedBonusName || 'Іменна') + ')</span>'
          : (wpHistObj && wpHistObj.battles > 0 ? '<span class="pill-dark" title="Після 15 битв і вбивства лорда/боса зброя стане Іменною!">‡ Битв зброї: ' + wpHistObj.battles + '/15</span>' : '');
        var heirloomBadge = (f.heirloomMoraleBonus || (eqWpItem && eqWpItem.isHeirloom))
          ? '<span class="pill-dark good" title="+12 Рішучості та підвищений стартовий бойовий дух у бою">♛ Родинна спадщина (+12 Ріш.)</span>'
          : '';
        var affLabel = f.weaponAffinity && DG.Data.WEAPON_CLASSES ? DG.Data.WEAPON_CLASSES[f.weaponAffinity] : '';
        var infBadge = (f.infection && f.infection.type)
          ? '<span class="infection-badge">◆ ' + (f.infection.type === 'sanguis_noctis' ? 'Багряна чума' : 'Звірина кров') + ': ' + f.infection.daysLeft + ' дн.</span>'
          : '';
        var curseBadge = f.curse
          ? '<span class="curse-badge">' + (f.curse === 'vampire' ? '◆ Вампір' : '♞ Вовкулака') + '</span>'
          : '';
        var bondNames = (Array.isArray(f.bondIds) && f.bondIds.length)
          ? f.bondIds.map(function (bid) {
              var bRef = DG.Roster.findFighterInWarband(state, bid);
              return bRef && bRef.fighter ? bRef.fighter.name : null;
            }).filter(Boolean)
          : [];
        var bondBadge = bondNames.length
          ? '<span class="bond-badge" title="+6 Захисту та +10 Рішучості поруч у бою">◈ Побратими: ' + DG.Utils.escapeHtml(bondNames.join(', ')) + '</span>'
          : '';
        var rowBadge = ref.pool === 'active'
          ? ('<button id="btn-swap-row" class="bb-icon-btn" style="padding:2px 6px;font-size:10.5px;">' + (f.formationRow === 'back' ? '◈ У передній ряд' : '† У задній ряд') + '</button>')
          : '';

        var fRaceDef = (DG.Roster && DG.Roster.getFighterRaceDef) ? DG.Roster.getFighterRaceDef(f) : null;
        var racePassiveTitle = (fRaceDef && fRaceDef.passiveTitle) ? String(fRaceDef.passiveTitle).trim() : '';
        var raceTipText = fRaceDef ? (fRaceDef.name + (racePassiveTitle ? (' — ' + racePassiveTitle) : '') + (fRaceDef.passiveDesc ? (': ' + fRaceDef.passiveDesc) : '')) : '';
        var raceBadge = fRaceDef
          ? '<span class="pill-dark race-badge" style="border-color:#9e814d;color:#f0d8a8;" title="' + DG.Utils.escapeHtml(raceTipText) + '" data-tap-tip="' + DG.Utils.escapeHtml(raceTipText) + '">◈ ' + DG.Utils.escapeHtml(fRaceDef.name) + (racePassiveTitle ? (' • ' + DG.Utils.escapeHtml(racePassiveTitle)) : '') + '</span>'
          : '';
        leftHtml =
          '<div class="bb-panel-box bb-mobile-panel-fighter">' +
            '<div class="bb-fighter-header">' +
              unitSpriteHtml(f, 'bb-sprite-lg') +
              '<div class="bb-fighter-header-meta">' +
                '<div class="bb-name-frame">' + DG.Utils.escapeHtml(f.name) + (f.isLord ? ' ♛' : (isRel ? ' <span style="font-size:10px;color:#f0c048;">★ Дин. +40% XP</span>' : '')) + (f.isSlave ? ' <span style="font-size:10px;color:#e08c68;">◆ Раб</span>' : '') + '</div>' +
                '<div class="bb-fighter-subrow">' +
                  '<span>' + DG.Utils.escapeHtml(f.role) + ' • <strong style="color:' + rankInfo.color + ';">Рів. ' + (f.level || 1) + '</strong></span>' +
                  '<span class="bb-fighter-wage">' + ((isRel || f.isSlave || f.isZombie || f.isUndead || f.isThrall) ? '0' : f.dailyWage) + ' зол./д</span>' +
                '</div>' +
                ((raceBadge || bgDef || attDef || affLabel || infBadge || curseBadge || bondBadge || namedWpBadge || heirloomBadge)
                  ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;font-size:10px;">' +
                      raceBadge + curseBadge + infBadge + bondBadge + namedWpBadge + heirloomBadge +
                      (affLabel ? '<span class="pill-dark good" title="Природжений хист до цього класу зброї (+8% влучності, +10% урону, -2 Втоми)">‡ Хист: ' + DG.Utils.escapeHtml(affLabel) + '</span>' : '') +
                      (bgDef ? '<span class="pill-dark" title="' + DG.Utils.escapeHtml(bgDef.desc) + '">◈ ' + DG.Utils.escapeHtml(bgDef.name) + '</span>' : '') +
                      (attDef ? '<span class="pill-dark good" title="' + DG.Utils.escapeHtml(attDef.desc) + '">♞ ' + DG.Utils.escapeHtml(attDef.name) + '</span>' : '') +
                    '</div>'
                  : '') +
                (f.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(f.bio) + '</div>' : '') +
                '<div class="bb-xp-track"><div class="bb-xp-fill" style="width:' + xpPct + '%;"></div><div class="bb-xp-label">' + (f.xp || 0) + ' / ' + maxXp + ' XP</div></div>' +
                '<div class="bb-fighter-actions">' +
                  ((f.perkPoints || 0) > 0 ? '<button id="btn-jump-perks" class="btn-parchment" style="padding:2px 7px;font-size:10.5px;">★ Перки (+' + f.perkPoints + ')</button>' : '') +
                  rowBadge +
                  '<button id="btn-move-pool" class="bb-icon-btn" style="padding:2px 6px;font-size:10.5px;" ' + (canMovePool ? '' : 'disabled') + '>' + moveLabel + '</button>' +
                  '<button id="btn-start-swap-fighter" class="bb-icon-btn ' + (swapSourceFighterId === f.id ? 'active-skill' : '') + '" style="padding:2px 6px;font-size:10.5px;">⇄ Переставити</button>' +
                  (!f.isLord ? '<button class="bb-icon-btn btn-dismiss-f" data-fid="' + f.id + '" style="padding:2px 6px;font-size:10.5px;color:#f09c9c;">Звільнити</button>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="bb-paperdoll">' +
              '<div class="bb-doll-grid">' +
                dollSlotHtml('accessory', 'Аксес.', '') +
                dollSlotHtml('helmet', 'Шолом', '') +
                '<div></div>' +
                dollSlotHtml('weapon', 'Зброя', 'tall') +
                dollSlotHtml('armor', 'Броня', 'tall') +
                dollSlotHtml('shield', 'Щит', 'tall') +
              '</div>' +
              '<div class="bb-doll-bags">' +
                bagSlotHtml('bag1') + bagSlotHtml('bag2') + bagSlotHtml('bag3') + bagSlotHtml('bag4') +
              '</div>' +
            '</div>' +

            '<div class="bb-status-circles">' + (statusHtml || '<span style="font-size:10.5px;color:#78644c;">Немає травм та особливих рис</span>') + '</div>' +

            '<div class="bb-stats-2col">' +
              statBarCell('◈', 'Броня гол.', headMax, Math.max(30, headMax), '#6c849c', 0) +
              statBarCell('‡', 'Ближній бій', f.meleeSkill, 100, '#9c4c34', tl.melee) +
              statBarCell('◈', 'Броня тіла', bodyMax, Math.max(40, bodyMax), '#6c849c', 0) +
              statBarCell('†', 'Дальній бій', f.rangedSkill || 40, 100, '#8f6928', tl.ranged) +
              statBarCell('◆', 'Здоров\'я', Math.round(f.hp), f.maxHp, '#a83636', tl.hp) +
              statBarCell('◈', 'Захист Бл.', f.meleeDef + totals.shieldDef, 50, '#3e6d8f', tl.mdef) +
              statBarCell('✦', 'Очки дії', f.apMax || 9, 10, '#c27b25', 0) +
              statBarCell('◎', 'Захист Дал.', (f.rangedDef || f.meleeDef) + totals.shieldDef, 50, '#3e6d8f', 0) +
              statBarCell('❖', 'Втома', f.maxFatigue || 90, 140, '#2c76a3', tl.fatigue) +
              statBarCell('✦', 'Ініціатива', f.initiative || 100, 140, '#785ca3', tl.init) +
              statBarCell('⚑', 'Мораль', 100, 100, '#3c8546', 0) +
              statBarCell('♛', 'Рішучість', f.resolve, 100, '#508256', tl.resolve) +
            '</div>' +
          '</div>';
      }

      // 2. ПРАВА ВЕРХНЯ ПАНЕЛЬ: ВКЛАДКИ "ОБОЗ (8x6)" АБО "ПЕРКИ (7 РІВНІВ)"
      var rightTopContent = '';
      if (activeRightTab === 'stash') {
        var filteredPairs = [];
        state.armory.forEach(function (itemId, origIdx) {
          var it = DG.Data.ITEMS[itemId];
          if (!it) return;
          if (stashFilter === 'weapon' && it.slot !== 'weapon') return;
          if (stashFilter === 'armor' && it.slot !== 'armor' && it.slot !== 'helmet' && it.slot !== 'shield') return;
          if (stashFilter === 'accessory' && it.slot !== 'accessory' && it.slot !== 'consumable') return;
          if (stashFilter === 'famed' && !(it.isFamed || it.isRelic || it.isNamed || it.isHeirloom)) return;
          filteredPairs.push({ itemId: itemId, item: it, origIdx: origIdx });
        });

        var stashSlotsHtml = '';
        if (selectedStashIdx !== null && !state.armory[selectedStashIdx]) {
          selectedStashIdx = null;
        }
        for (var si = 0; si < 48; si++) {
          var pair = filteredPairs[si];
          if (!pair) {
            stashSlotsHtml += '<div class="bb-stash-slot"></div>';
          } else {
            var sellP = (DG.Roster && DG.Roster.getArmorySellPrice)
              ? DG.Roster.getArmorySellPrice(pair.item)
              : Math.max(5, Math.round(pair.item.price * 0.42));
            var isFamed = Boolean(pair.item.isFamed || pair.item.isRelic || pair.item.isNamed || pair.item.isHeirloom);
            var isSelStash = selectedStashIdx === pair.origIdx;
            var tipTxt = (isFamed ? (pair.item.isNamed ? '✦ ІМЕННА ЗБРОЯ: ' : '★ ІМЕННИЙ АРТЕФАКТ: ') : '') + pair.item.name + ' (' + formatItemSummary(pair.item) + (pair.item.namedBonusDesc ? ' • ' + pair.item.namedBonusDesc : '') + (pair.item.lore ? ' • ' + pair.item.lore : '') + ')';
            stashSlotsHtml += '<div class="bb-stash-slot' + (isFamed ? ' famed-item-slot' : '') + (isSelStash ? ' stash-selected' : '') + '" draggable="true" data-stash-idx="' + pair.origIdx + '" data-item-id="' + pair.itemId + '" title="' + DG.Utils.escapeHtml(tipTxt) + '">' +
              iconImgHtml(pair.itemId, tipTxt) +
              (isFamed ? '<span class="famed-badge-star">★</span>' : '') +
              '<span class="bb-stash-tier">' + (pair.item.tier === 3 ? 'III' : (pair.item.tier === 2 ? 'II' : 'I')) + '</span>' +
              (!isFamed ? '<button class="bb-stash-sell-btn" data-sell-idx="' + pair.origIdx + '" title="Продати (+' + sellP + ' зол.)">+' + sellP + '</button>' : '') +
            '</div>';
          }
        }

        var sortLabels = { value: 'Ціна', tier: 'Рівень', slot: 'Тип' };
        var junkCount = state.armory.filter(function (id) {
          var it = DG.Data.ITEMS[id];
          return Boolean(it && (it.slot === 'weapon' || it.slot === 'armor' || it.slot === 'helmet' || it.slot === 'shield') && (it.tier || 1) <= 1 && !(it.isRelic || it.isFamed || it.isNamed || it.isHeirloom) && !it.isConsumable && !it.isCompanionItem);
        }).length;

        var selectedStashCardHtml = '';
        if (selectedStashIdx !== null && state.armory[selectedStashIdx]) {
          var selItId = state.armory[selectedStashIdx];
          var selIt = DG.Data.ITEMS[selItId];
          if (selIt) {
            var selSellP = (DG.Roster && DG.Roster.getArmorySellPrice) ? DG.Roster.getArmorySellPrice(selIt) : Math.max(5, Math.round(selIt.price * 0.42));
            var selIsFamed = Boolean(selIt.isFamed || selIt.isRelic || selIt.isNamed || selIt.isHeirloom);
            var selCmp = (f && DG.Roster.compareArmoryItemWithEquipped) ? DG.Roster.compareArmoryItemWithEquipped(f, selItId) : null;
            var selChips = (selCmp && selCmp.diffs) ? selCmp.diffs.map(function (d) {
              var sign = d.delta > 0 ? '+' : '';
              return '<span class="bb-cmp-chip ' + (d.good ? 'good' : 'bad') + '">' + DG.Utils.escapeHtml(d.label) + ' ' + sign + d.delta + DG.Utils.escapeHtml(d.unit) + '</span>';
            }).join('') : '';
            var selVs = (selCmp && selCmp.curItem) ? (' <span style="color:#9e8e74;">vs ' + DG.Utils.escapeHtml(selCmp.curItem.name) + '</span>') : ' <span style="color:#8fc990;">(вільний слот)</span>';
            selectedStashCardHtml =
              '<div class="bb-stash-preview-card">' +
                '<div class="bb-stash-preview-head">' +
                  '<div><strong>' + DG.Utils.escapeHtml(selIt.name) + '</strong>' + selVs + '</div>' +
                  '<button type="button" id="btn-stash-close-preview" class="bb-icon-btn" style="min-width:30px;min-height:28px;padding:2px 6px;">✕</button>' +
                '</div>' +
                '<div class="bb-stash-preview-stats">' + DG.Utils.escapeHtml(formatItemSummary(selIt)) + (selIt.namedBonusDesc ? (' • ' + DG.Utils.escapeHtml(selIt.namedBonusDesc)) : '') + '</div>' +
                (selChips ? ('<div class="bb-stash-preview-chips">' + selChips + '</div>') : '') +
                '<div class="bb-stash-preview-actions">' +
                  '<button type="button" id="btn-stash-equip-selected" class="btn-parchment">✓ Одягти</button>' +
                  '<button type="button" id="btn-stash-bag-selected" class="btn-iron">❖ У сумку</button>' +
                  (!selIsFamed ? '<button type="button" id="btn-stash-sell-selected" class="btn-iron" style="color:#f0c048;">Продати (+' + selSellP + ' зол.)</button>' : '') +
                '</div>' +
              '</div>';
          }
        }

        rightTopContent =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap;">' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'all' ? 'active-skill' : '') + '" data-filter="all">Усе</button>' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'weapon' ? 'active-skill' : '') + '" data-filter="weapon">‡ Зброя</button>' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'armor' ? 'active-skill' : '') + '" data-filter="armor">◈ Броня</button>' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'accessory' ? 'active-skill' : '') + '" data-filter="accessory">✧ Витрат.</button>' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'famed' ? 'active-skill' : '') + '" data-filter="famed">★ Іменне</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">' +
              '<button id="btn-sort-stash" class="bb-icon-btn" title="Відсортувати предмети в обозі">⇅ ' + (sortLabels[stashSortMode] || 'Ціна') + '</button>' +
              '<button id="btn-sell-junk-stash" class="bb-icon-btn" ' + (junkCount > 0 ? '' : 'disabled') + ' title="Продати всю звичайну зброю й броню I рівня (іменні, витратники й аксесуари не чіпаються)">◈ Т1 (' + junkCount + ')</button>' +
              '<span style="font-size:11.5px;color:#b59d70;">Обоз: ' + state.armory.length + '/48</span>' +
            '</div>' +
          '</div>' +
          selectedStashCardHtml +
          '<div class="bb-stash-grid">' + stashSlotsHtml + '</div>' +
          '<div id="bb-stash-compare-bar" class="bb-stash-compare-bar">' + (isTouchRoster() ? 'Тапніть на предмет в обозі, щоб порівняти зі спорядженням бійця та одягти, покласти в сумку або продати.' : ('Наведіть на предмет в обозі, щоб порівняти його зі спорядженням бійця ' + (f ? ('«' + DG.Utils.escapeHtml(f.name) + '»') : '') + '.')) + '</div>';
      } else {
        // УНІКАЛЬНІ КЛАСИ МАЮТЬ ЛИШЕ ВЛАСНУ УНІКАЛЬНУ ШКОЛУ ТА ОПИС УНІКАЛЬНОЇ ТАКТИКИ
        var hasClassTree = Boolean(f && f.specialClass && DG.Data.SPECIAL_PERK_TREES && DG.Data.SPECIAL_PERK_TREES[f.specialClass]);
        var treeBodyHtml = '';
        if (hasClassTree && f) {
          var sTree = DG.Data.SPECIAL_PERK_TREES[f.specialClass];
          var tacticsMap = {
            necromancer: 'Тактика: тримайтесь позаду, піднімайте полеглих ворогів саме в їхніх обладунках [Підняти труп], пробивайте броню [Кістяним списом] і лікуйте себе жертвою зомбі.',
            vampire: 'Тактика: агресивний фланг і телепорт [Зграя тіней] в тил стрільців, відновлення HP/втоми [Укусом вампіра] та параліч небезпечних бійців [Гіпнозом].',
            werewolf: 'Тактика: прорив у ближньому бою, вночі або нижче 60% HP вмикайте [Звірину лють] для 11 AP, пазурів і регенерації.',
            witch: 'Тактика: контроль поля бою з дистанції — перетворюйте ворогів на союзників [Одурманенням], ріжте броню прокляттям і блокуйте проходи [Трясовиною].',
            dhampir: 'Тактика: винищувач нечисті — приковуйте швидких монстрів [Залізним ланцюгом], бийте [+40% Освяченим лезом] та зрізайте їх [Срібним пострілом].',
            cursed_knight: 'Тактика: живий танк у незнімних латах — тримайте передову, ламайте мораль [Жахом Лат], бийте по 2 ворогах [Пекельним розрубом] та ремонтуйте броню вбивствами.',
            leshy: 'Тактика: засідка в лісі, прикриття союзників [Корінням-пастками], нарощування [Панциру Кори] із шипами та дистанційний [Залп колючок].',
            plague_doctor: 'Тактика: бойова алхімія — підсилюйте воїнів [Ін\'єкцією сказу], травіть броньованих [Чумною бомбою] та знімайте травми [Польовою хірургією].',
            ulfhednar: 'Тактика: легка броня (гамбезон/ламеляр + стьобаний підшоломник) для +12 Зах/Ініц, ламайте ворожу мораль [Бойовим кличем] і проривайте стіну щитів [Наскоком Вовка].'
          };
          var tierNames = { 1: 'Рівень I', 2: 'Рівень II', 3: 'Рівень III', 4: 'Вершина IV' };
          var tierRows = [1, 2, 3, 4].map(function (tLvl) {
            var rowList = sTree.perks.filter(function (sp) { return sp.tier === tLvl; });
            if (!rowList.length) return '';
            var meds = rowList.map(function (sp) {
              var sUnl = DG.Roster.hasPerk(f, sp.id);
              var sChk = DG.Roster.canUnlockPerk(f, sp.id);
              var sCls = sUnl ? 'unlocked' : (sChk.ok ? 'available' : 'locked');
              var sHover = sp.name + ' (' + (tierNames[tLvl] || ('Рів. ' + tLvl)) + '): ' + sp.desc + (sChk.reason && !sUnl ? ' [' + sChk.reason + ']' : '');
              var sSrc = (DG.Assets && DG.Assets.getPerkIconSrc)
                ? DG.Assets.getPerkIconSrc(sp.id)
                : (DG.ItemIcons ? DG.ItemIcons.getPerkIconDataURL('perk_leader') : '');
              return '<div style="display:flex;align-items:center;gap:6px;">' +
                '<button class="bb-perk-medallion ' + sCls + '" data-perk="' + sp.id + '" data-perk-tip="' + DG.Utils.escapeHtml(sHover) + '" title="' + DG.Utils.escapeHtml(sHover) + '">' +
                  (sSrc ? '<img class="bb-perk-img" src="' + sSrc + '" alt="" />' : sp.icon) +
                '</button>' +
                '<span style="font-size:11px;color:' + (sUnl ? '#f0d48f' : '#c6b497') + ';max-width:136px;line-height:1.2;">' + DG.Utils.escapeHtml(sp.name) + '</span>' +
              '</div>';
            }).join('');
            return '<div class="bb-class-tier-row"><span class="bb-class-tier-badge">' + (tierNames[tLvl] || ('Рів. ' + tLvl)) + '</span><div class="bb-class-tier-medallions">' + meds + '</div></div>';
          }).join('');
          treeBodyHtml =
            '<div class="bb-class-tactics-note" style="font-size:11.5px;color:#e5d2aa;background:rgba(20,16,12,0.85);border:1px solid #6b5235;border-radius:4px;padding:6px 8px;margin-bottom:6px;">' +
              '<strong>' + sTree.icon + ' Роль класу «' + DG.Utils.escapeHtml(sTree.className) + '»:</strong> ' + DG.Utils.escapeHtml(tacticsMap[f.specialClass] || '') +
            '</div>' +
            '<div class="bb-class-tree-grid" style="border-color:' + (sTree.color || '#754958') + ';">' +
              '<div class="bb-special-perk-title" style="color:' + (sTree.color || '#f0cf88') + ';">' + sTree.icon + ' Унікальні перки класу (7)</div>' +
              tierRows +
            '</div>';
        } else {
          var perkList = Object.keys(DG.Data.PERKS).map(function (k) { return DG.Data.PERKS[k]; });
          var tiersHtml = '';
          if (f) {
            for (var tNum = 1; tNum <= 7; tNum++) {
              var rowPerks = perkList.filter(function (p) { return p.tier === tNum; });
              var medallions = rowPerks.map(function (p) {
                var unlocked = DG.Roster.hasPerk(f, p.id);
                var chk = DG.Roster.canUnlockPerk(f, p.id);
                var cls = unlocked ? 'unlocked' : (chk.ok ? 'available' : 'locked');
                var hoverTxt = p.name + ' (Рів. ' + p.tier + '): ' + p.desc + (chk.reason && !unlocked ? ' [' + chk.reason + ']' : '');
                var perkSrc = (DG.Assets && DG.Assets.getPerkIconSrc)
                  ? DG.Assets.getPerkIconSrc(p.id)
                  : (DG.ItemIcons ? DG.ItemIcons.getPerkIconDataURL('perk_leader') : '');
                return '<button class="bb-perk-medallion ' + cls + '" data-perk="' + p.id + '" data-perk-tip="' + DG.Utils.escapeHtml(hoverTxt) + '" title="' + DG.Utils.escapeHtml(hoverTxt) + '">' +
                  (perkSrc ? '<img class="bb-perk-img" src="' + perkSrc + '" alt="" />' : p.icon) +
                '</button>';
              }).join('');
              tiersHtml += '<div class="bb-perk-tier-row"><span class="bb-perk-tier-num">' + tNum + '</span>' + medallions + '</div>';
            }
          }
          treeBodyHtml = '<div class="bb-perk-pyramid">' + tiersHtml + '</div>';
        }

        rightTopContent =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">' +
            '<span style="font-size:12px;color:#cbb894;">Вивчено перків: <strong>' + (f ? (f.perks || []).length : 0) + '</strong></span>' +
            '<span style="font-size:12px;color:#f0d48f;">Доступно очок перків: <strong>' + (f ? (f.perkPoints || 0) : 0) + '</strong></span>' +
          '</div>' +
          treeBodyHtml +
          '<div id="bb-perk-tooltip" class="bb-perk-tooltip-bar">Наведіть на медальйон перку, щоб прочитати його опис, або клікніть зелене сяйво для вивчення.</div>';
      }

      // 3. ПРАВА НИЖНЯ ПАНЕЛЬ: БОЙОВА ФОРМАЦІЯ (5 Передній + 5 Задній) + РЕЗЕРВ + ДИНАСТІЯ
      if (DG.Roster && DG.Roster.ensureFormationSlots) DG.Roster.ensureFormationSlots(state);
      function buildSlotHtml(poolName, idx, fighter, fRow) {
        var emptyCls = poolName === 'reserve' ? 'reserve-empty' : (poolName === 'dynasty' ? 'dynasty-empty' : '');
        var rowAttr = fRow ? (' data-row="' + fRow + '"') : '';
        var swapTargetCls = swapSourceFighterId ? ' swap-target' : '';
        if (!fighter) {
          var emptyGlyph = poolName === 'reserve' ? '⚑' : (poolName === 'dynasty' ? '♛' : (fRow === 'back' ? '†' : '‡'));
          return '<div class="warband-slot empty ' + emptyCls + swapTargetCls + '" data-pool="' + poolName + '" data-slot-idx="' + idx + '"' + rowAttr + '>' +
            '<span class="bb-slot-placeholder-glyph" aria-hidden="true">' + emptyGlyph + '</span>' +
          '</div>';
        }
        var rInfo = DG.Data.RANKS[fighter.rank] || DG.Data.RANKS.novice;
        var hpP = Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100);
        var isSel = fighter.id === selectedFighterId;
        var isSwapSrc = swapSourceFighterId && fighter.id === swapSourceFighterId;
        var isDyn = DG.Roster.isDynastyMember(fighter);
        var dynCls = (poolName === 'dynasty' || isDyn) ? 'dynasty-slot' : '';
        return '<div class="warband-slot ' + dynCls + ' ' + (isSel ? 'selected' : '') + (isSwapSrc ? ' swap-source' : swapTargetCls) + '" draggable="true" data-fid="' + fighter.id + '" data-pool="' + poolName + '" data-slot-idx="' + idx + '"' + rowAttr + ' title="' + DG.Utils.escapeHtml(fighter.name + ' (' + fighter.role + ')' + (isDyn ? ' • Родич (+40% XP)' : (fighter.isSlave ? ' • Раб (0 зол./д)' : ''))) + '">' +
          '<span class="slot-rank-pip" style="color:' + (isDyn ? '#f0c048' : (fighter.isSlave ? '#e08c68' : rInfo.color)) + ';">' + (fighter.isLord ? '♛' : (isDyn ? '★' : (fighter.isSlave ? '◆' : rInfo.badge))) + '</span>' +
          unitSpriteHtml(fighter, 'bb-sprite-sm') +
          '<div class="warband-slot-name">' + DG.Utils.escapeHtml(fighter.name) + '</div>' +
          '<div class="warband-slot-hp"><div style="width:' + hpP + '%;background:' + (hpP < 45 ? '#d9534f' : '#58ad60') + ';"></div></div>' +
        '</div>';
      }

      var frontSlotsHtml = '';
      var backSlotsHtml = '';
      var rowSizeUi = DG.Roster.getFormationRowSize ? DG.Roster.getFormationRowSize(state) : Math.ceil((DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE) / 2);
      for (var fi = 0; fi < rowSizeUi; fi++) {
        var fFront = state.roster.find(function (u) { return u.formationRow === 'front' && u.formationSlot === fi; }) || null;
        var fBack = state.roster.find(function (u) { return u.formationRow === 'back' && u.formationSlot === fi; }) || null;
        frontSlotsHtml += buildSlotHtml('active', fi, fFront, 'front');
        backSlotsHtml += buildSlotHtml('active', fi, fBack, 'back');
      }
      var maxResLoop = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
      var maxActLoop = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
      var reserveSlotsHtml = '';
      for (var ri = 0; ri < maxResLoop; ri++) {
        reserveSlotsHtml += buildSlotHtml('reserve', ri, (state.reserve && state.reserve[ri]) || null, null);
      }
      var dynastySlotsHtml = '';
      for (var di = 0; di < DG.Roster.MAX_DYNASTY_SIZE; di++) {
        dynastySlotsHtml += buildSlotHtml('dynasty', di, (state.dynastyPool && state.dynastyPool[di]) || null, null);
      }
      var captivesList = state.captives || [];
      var captivesHtml = captivesList.length
        ? '<div class="formation-row-wrap" style="margin-top:4px;flex-direction:column;align-items:stretch;gap:4px;">' +
            '<div class="formation-row-badge">◆ Полонені в обозі (' + captivesList.length + '/5)</div>' +
            captivesList.map(function (cp) {
              var readyPct = (cp.daysHeld || 0) >= (cp.daysNeeded || 3);
              return '<div class="captive-row">' +
                '<span><strong>' + DG.Utils.escapeHtml(cp.name) + '</strong> (' + DG.Utils.escapeHtml(cp.role) + ' • ' + (cp.daysHeld || 0) + '/' + (cp.daysNeeded || 3) + ' дн.)</span>' +
                '<div style="display:flex;gap:4px;">' +
                  '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="persuade">' + (readyPct ? 'Вмовити вступити' : 'Підкупити (25 зол.)') + '</button>' +
                  '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="enslave">У раби</button>' +
                  '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="release">Відпустити</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>'
        : '';

      var heirEnlistHtml = eligibleHeirs.length
        ? '<div style="display:flex;align-items:center;gap:6px;margin-top:4px;">' +
            '<select id="heir-enlist-select" style="padding:3px 6px;font-size:11px;background:#14100d;color:#e6dac3;border:1px solid #59452d;">' +
              eligibleHeirs.map(function (ch) { return '<option value="' + ch.id + '">' + DG.Utils.escapeHtml(ch.name) + ' (' + ch.age + ' р.)</option>'; }).join('') +
            '</select>' +
            '<button id="btn-enlist-heir" class="bb-icon-btn">+ Додати родича в Династію</button>' +
          '</div>'
        : '';

      var satVal = (state.party && typeof state.party.satisfaction === 'number') ? state.party.satisfaction : 80;
      var satCol = satVal >= 65 ? '#72c276' : (satVal >= 35 ? '#e2b955' : '#e05858');

      var curseRoster = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      var disguiseBtnHtml = curseRoster.hasCursed
        ? '<button id="btn-toggle-disguise" class="bb-icon-btn ' + (curseRoster.disguised ? 'active-skill' : '') + '" style="font-size:11px;margin-right:8px;" title="Дозволяє заходити у людські міста без викриття Церквою (-15% швидкості маршу)">' +
            (curseRoster.disguised ? '◈ Плащ-маскування: УВІМК.' : '◆ Плащ-маскування: ВИМК.') +
          '</button>'
        : '';

      var mobileCarouselHtml =
        '<div class="bb-mobile-fighter-carousel" role="listbox" aria-label="Вибір бійця">' +
          allFighters.map(function (mf) {
            var mHp = Math.round((mf.hp / Math.max(1, mf.maxHp)) * 100);
            var isMSel = mf.id === selectedFighterId;
            return '<button type="button" class="bb-mfc-chip ' + (isMSel ? 'active' : '') + '" data-mfc-fid="' + mf.id + '">' +
              unitSpriteHtml(mf, 'bb-sprite-xs') +
              '<span class="bb-mfc-name">' + DG.Utils.escapeHtml(mf.name.split(' ')[0]) + '</span>' +
              ((mf.perkPoints || 0) > 0 ? '<span class="bb-mfc-perk">★</span>' : '') +
              '<span class="bb-mfc-hp"><span style="width:' + mHp + '%;background:' + (mHp < 45 ? '#d9534f' : '#58ad60') + ';"></span></span>' +
            '</button>';
          }).join('') +
        '</div>';

      var mobileRosterTabsHtml =
        '<div class="bb-mobile-roster-tabs" role="tablist">' +
          '<button type="button" class="bb-mob-tab-btn ' + (activeMobileRosterTab === 'fighter' ? 'active' : '') + '" data-mob-tab="fighter">Боєць</button>' +
          '<button type="button" class="bb-mob-tab-btn ' + (activeMobileRosterTab === 'stash' ? 'active' : '') + '" data-mob-tab="stash">Обіз (' + state.armory.length + ')</button>' +
          '<button type="button" class="bb-mob-tab-btn ' + (activeMobileRosterTab === 'formation' ? 'active' : '') + '" data-mob-tab="formation">Стрій</button>' +
          '<button type="button" class="bb-mob-tab-btn ' + (activeMobileRosterTab === 'perks' ? 'active' : '') + '" data-mob-tab="perks">Перки' + (f && (f.perkPoints || 0) > 0 ? ' ★' : '') + '</button>' +
        '</div>';

      var swapSourceFighter = swapSourceFighterId ? allFighters.find(function (u) { return u.id === swapSourceFighterId; }) : null;
      var swapBannerHtml = swapSourceFighter
        ? '<div class="bb-swap-banner">' +
            '<span>⇄ Оберіть слот, куди переставити <strong>«' + DG.Utils.escapeHtml(swapSourceFighter.name) + '»</strong></span>' +
            '<button type="button" id="btn-cancel-swap-fighter" class="bb-icon-btn">Скасувати</button>' +
          '</div>'
        : '';

      content.innerHTML =
        '<div class="bb-roster-topbar">' +
          '<div class="bb-roster-title">‡ Гвардія Дому «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '»</div>' +
          '<div class="bb-roster-meta-row">' +
            disguiseBtnHtml +
            '<div class="bb-roster-summary-line">У строю: <strong>' + state.roster.length + '/' + maxActLoop + '</strong> • Резерв: <strong>' + (state.reserve || []).length + '/' + maxResLoop + '</strong> • Династія: <strong>' + (state.dynastyPool || []).length + '/' + DG.Roster.MAX_DYNASTY_SIZE + '</strong> • Настрій: <strong style="color:' + satCol + ';">' + satVal + '%</strong> • Платня: <strong>' + wages + ' зол./д</strong> • ' + (state.originId === 'vampire' ? '◆ Кров: ' + Math.floor(state.resources.blood || 0) : ('Харчі: ~' + upkeep + '/д')) + '</div>' +
          '</div>' +
        '</div>' +
        mobileCarouselHtml +
        mobileRosterTabsHtml +
        '<div class="bb-roster-layout" data-mobile-tab="' + activeMobileRosterTab + '">' +
          leftHtml +
          '<div class="bb-right-col">' +
            '<div class="bb-panel-box bb-mobile-panel-right-top">' +
              '<div class="bb-tabs-header">' +
                '<div style="display:flex;gap:6px;">' +
                  '<button id="tab-bb-stash" class="bb-tab-btn ' + (activeRightTab === 'stash' ? 'active' : '') + '">❖ Предмети (Обоз)</button>' +
                  '<button id="tab-bb-perks" class="bb-tab-btn ' + (activeRightTab === 'perks' ? 'active' : '') + '">★ Навички (Перки)' + (f && (f.perkPoints || 0) > 0 ? ' (+' + f.perkPoints + ')' : '') + '</button>' +
                '</div>' +
                '<span style="font-size:11px;color:#b8a586;">Золото: <strong style="color:#f0c048;">' + Math.floor(state.resources.gold) + '</strong></span>' +
              '</div>' +
              rightTopContent +
            '</div>' +
            '<div class="bb-formation-tray bb-mobile-panel-formation">' +
              swapBannerHtml +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label">‡ Передній ряд (' + rowSizeUi + ')<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">Авангард бою</div></div>' +
                '<div class="formation-slots">' + frontSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label">† Задній ряд (' + rowSizeUi + ')<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">Стрільці й піки</div></div>' +
                '<div class="formation-slots">' + backSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label">⚑ Резерв (' + (state.reserve || []).length + '/' + maxResLoop + ')<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">+4 HP/день</div></div>' +
                '<div class="formation-slots">' + reserveSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label" style="color:#f0cf70;">♛ Династія (' + (state.dynastyPool || []).length + '/' + DG.Roster.MAX_DYNASTY_SIZE + ')<div style="font-weight:400;font-size:9.5px;color:#b89c5a;">Тільки родичі (+40% XP)</div></div>' +
                '<div class="formation-slots">' + dynastySlotsHtml + '</div>' +
              '</div>' +
              heirEnlistHtml +
              captivesHtml +
            '</div>' +
          '</div>' +
        '</div>';

      // Мобільна карусель бійців та 4 вкладки
      content.querySelectorAll('.bb-mfc-chip[data-mfc-fid]').forEach(function (btn) {
        btn.onclick = function () {
          selectedFighterId = btn.getAttribute('data-mfc-fid');
          render();
        };
      });
      content.querySelectorAll('.bb-mob-tab-btn[data-mob-tab]').forEach(function (btn) {
        btn.onclick = function () {
          var nextTab = btn.getAttribute('data-mob-tab');
          activeMobileRosterTab = nextTab;
          if (nextTab === 'stash') activeRightTab = 'stash';
          else if (nextTab === 'perks') activeRightTab = 'perks';
          render();
        };
      });

      // Вкладки Обоз / Перки
      var bDisguise = byId('btn-toggle-disguise');
      if (bDisguise && DG.Roster.toggleCurseDisguise) bDisguise.onclick = function () {
        DG.Roster.toggleCurseDisguise(state);
        DG.Storage.saveGame(state);
        renderAll(state);
        render();
      };
      var tabStash = byId('tab-bb-stash');
      var tabPerks = byId('tab-bb-perks');
      if (tabStash) tabStash.onclick = function () { activeRightTab = 'stash'; activeMobileRosterTab = 'stash'; render(); };
      if (tabPerks) tabPerks.onclick = function () { activeRightTab = 'perks'; activeMobileRosterTab = 'perks'; render(); };
      var jumpPerks = byId('btn-jump-perks');
      if (jumpPerks) jumpPerks.onclick = function () { activeRightTab = 'perks'; activeMobileRosterTab = 'perks'; render(); };

      var startSwapBtn = byId('btn-start-swap-fighter');
      if (startSwapBtn && f) {
        startSwapBtn.onclick = function () {
          if (swapSourceFighterId === f.id) {
            swapSourceFighterId = null;
          } else {
            swapSourceFighterId = f.id;
            activeMobileRosterTab = 'formation';
          }
          render();
        };
      }
      var cancelSwapBtn = byId('btn-cancel-swap-fighter');
      if (cancelSwapBtn) {
        cancelSwapBtn.onclick = function () {
          swapSourceFighterId = null;
          render();
        };
      }

      content.querySelectorAll('.filter-stash-btn').forEach(function (b) {
        b.onclick = function () { stashFilter = b.getAttribute('data-filter'); render(); };
      });

      var bSortStash = byId('btn-sort-stash');
      if (bSortStash && DG.Roster.sortArmory) {
        bSortStash.onclick = function () {
          var nextMap = { value: 'tier', tier: 'slot', slot: 'value' };
          stashSortMode = nextMap[stashSortMode] || 'value';
          DG.Roster.sortArmory(state, stashSortMode);
          DG.Storage.saveGame(state);
          render();
        };
      }

      var bSellJunk = byId('btn-sell-junk-stash');
      if (bSellJunk && DG.Roster.sellJunkItems) {
        bSellJunk.onclick = function () {
          var res = DG.Roster.sellJunkItems(state);
          if (res.count > 0) {
            if (DG.Audio) DG.Audio.playSfx('coins');
            DG.Utils.showToast('Продано ' + res.count + ' предметів I рів. за +' + res.gold + ' зол.');
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        };
      }

      // Клік, порівняння при наведенні і перетягування по Обозу
      var cmpBar = byId('bb-stash-compare-bar');
      content.querySelectorAll('.bb-stash-slot[data-stash-idx]').forEach(function (el) {
        var idx = Number(el.getAttribute('data-stash-idx'));
        var itemId = el.getAttribute('data-item-id');
        el.addEventListener('mouseenter', function () {
          if (!cmpBar || !DG.Roster.compareArmoryItemWithEquipped) return;
          var cmp = DG.Roster.compareArmoryItemWithEquipped(f, itemId);
          if (!cmp || !cmp.newItem) return;
          var chips = cmp.diffs.map(function (d) {
            var sign = d.delta > 0 ? '+' : '';
            var cls = d.good ? 'good' : 'bad';
            return '<span class="bb-cmp-chip ' + cls + '">' + DG.Utils.escapeHtml(d.label) + ' ' + sign + d.delta + DG.Utils.escapeHtml(d.unit) + '</span>';
          }).join('');
          var vsTxt = cmp.curItem ? (' <span style="color:#9e8e74;">vs ' + DG.Utils.escapeHtml(cmp.curItem.name) + '</span>') : ' <span style="color:#8fc990;">(вільний слот)</span>';
          cmpBar.innerHTML = '<strong>' + DG.Utils.escapeHtml(cmp.newItem.name) + '</strong> (' + DG.Utils.escapeHtml(formatItemSummary(cmp.newItem)) + ')' + vsTxt + (chips ? (' ' + chips) : '');
        });
        el.addEventListener('click', function (ev) {
          if (ev.target && ev.target.classList.contains('bb-stash-sell-btn')) return;
          if (isTouchRoster()) {
            selectedStashIdx = (selectedStashIdx === idx) ? null : idx;
            render();
            return;
          }
          if (f && DG.Roster.equipItem(state, f.id, idx)) {
            selectedStashIdx = null;
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        });
        el.addEventListener('dragstart', function (ev) {
          dragPayload = { type: 'stash', idx: idx, itemId: itemId };
          if (ev.dataTransfer) ev.dataTransfer.setData('text/plain', itemId);
        });
      });

      var closePrevBtn = byId('btn-stash-close-preview');
      if (closePrevBtn) closePrevBtn.onclick = function () { selectedStashIdx = null; render(); };
      var equipSelBtn = byId('btn-stash-equip-selected');
      if (equipSelBtn) equipSelBtn.onclick = function () {
        if (f && selectedStashIdx !== null && DG.Roster.equipItem(state, f.id, selectedStashIdx)) {
          selectedStashIdx = null;
          DG.Storage.saveGame(state);
          renderAll(state);
          render();
        }
      };
      var bagSelBtn = byId('btn-stash-bag-selected');
      if (bagSelBtn) bagSelBtn.onclick = function () {
        if (!f || selectedStashIdx === null) return;
        var eqObj = f.equipment || {};
        var freeBag = ['bag1', 'bag2', 'bag3', 'bag4'].find(function (bk) { return !eqObj[bk]; }) || 'bag1';
        if (DG.Roster.equipItem(state, f.id, selectedStashIdx, freeBag)) {
          selectedStashIdx = null;
          DG.Utils.showToast('Предмет перекладено у сумку бійця.');
          DG.Storage.saveGame(state);
          renderAll(state);
          render();
        }
      };
      var sellSelBtn = byId('btn-stash-sell-selected');
      if (sellSelBtn) sellSelBtn.onclick = function () {
        if (selectedStashIdx === null) return;
        var gSold = DG.Roster.sellArmoryItem(state, selectedStashIdx);
        selectedStashIdx = null;
        if (gSold > 0) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Utils.showToast('Продано предмет за +' + gSold + ' зол.');
          DG.Storage.saveGame(state);
          renderAll(state);
          render();
        }
      };

      content.querySelectorAll('.bb-stash-sell-btn').forEach(function (btn) {
        btn.onclick = function (ev) {
          ev.stopPropagation();
          var g = DG.Roster.sellArmoryItem(state, Number(btn.getAttribute('data-sell-idx')));
          selectedStashIdx = null;
          if (g > 0) {
            if (DG.Audio) DG.Audio.playSfx('coins');
            DG.Utils.showToast('Продано предмет за +' + g + ' зол.');
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        };
      });

      // Манекен і сумки: клік для зняття, drop для одягання з Обозу
      content.querySelectorAll('[data-drop-slot]').forEach(function (slotEl) {
        var slotKey = slotEl.getAttribute('data-drop-slot');
        var uSlot = slotEl.getAttribute('data-unequip-slot');
        if (uSlot && f) {
          slotEl.onclick = function () {
            if (DG.Roster.unequipItem(state, f.id, uSlot)) {
              DG.Storage.saveGame(state);
              render();
            }
          };
        }
        slotEl.addEventListener('dragover', function (ev) { ev.preventDefault(); slotEl.classList.add('drag-over'); });
        slotEl.addEventListener('dragleave', function () { slotEl.classList.remove('drag-over'); });
        slotEl.addEventListener('drop', function (ev) {
          ev.preventDefault();
          slotEl.classList.remove('drag-over');
          if (!f || !dragPayload || dragPayload.type !== 'stash') return;
          if (DG.Roster.equipItem(state, f.id, dragPayload.idx, slotKey)) {
            dragPayload = null;
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        });
      });

      // Перки: наведення для опису + вікно підтвердження перед прокачкою
      var perkTipBox = byId('bb-perk-tooltip');
      content.querySelectorAll('.bb-perk-medallion').forEach(function (btn) {
        btn.onmouseenter = function () {
          if (perkTipBox) perkTipBox.textContent = btn.getAttribute('data-perk-tip');
        };
        btn.onclick = function () {
          if (!f) return;
          var perkId = btn.getAttribute('data-perk');
          var perk = (DG.Roster && DG.Roster.getPerkDef) ? DG.Roster.getPerkDef(perkId) : DG.Data.PERKS[perkId];
          if (!perk) return;
          if (DG.Roster.hasPerk(f, perkId)) {
            DG.Utils.showToast('Цей перк уже вивчено.');
            return;
          }
          var chk = DG.Roster.canUnlockPerk(f, perkId);
          if (!chk.ok) {
            DG.Utils.showToast(chk.reason || 'Недоступно для вивчення.');
            return;
          }
          openPerkConfirmModal(state, f, perk, function () {
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          });
        };
      });

      // Слоти загону 10+6 (клік, тап-перестановка і Drag-and-Drop)
      content.querySelectorAll('.warband-slot').forEach(function (slotEl) {
        var fid = slotEl.getAttribute('data-fid');
        var pool = slotEl.getAttribute('data-pool');
        var slotIdx = Number(slotEl.getAttribute('data-slot-idx'));
        var targetRow = slotEl.getAttribute('data-row');

        slotEl.onclick = function () {
          if (swapSourceFighterId) {
            if (fid && fid === swapSourceFighterId) {
              swapSourceFighterId = null;
              render();
              return;
            }
            var mvRes = (pool === 'active' && targetRow && DG.Roster.setFighterFormationSlot)
              ? DG.Roster.setFighterFormationSlot(state, swapSourceFighterId, targetRow, slotIdx)
              : DG.Roster.moveFighter(state, swapSourceFighterId, pool, slotIdx);
            swapSourceFighterId = null;
            if (mvRes && mvRes.message) DG.Utils.showToast(mvRes.message);
            if (mvRes && mvRes.ok) {
              DG.Storage.saveGame(state);
              renderAll(state);
            }
            render();
            return;
          }
          if (fid) {
            selectedFighterId = fid;
            render();
          }
        };
        if (fid) {
          slotEl.addEventListener('dragstart', function (ev) {
            dragPayload = { type: 'fighter', fid: fid, pool: pool, idx: slotIdx };
            if (ev.dataTransfer) ev.dataTransfer.setData('text/plain', fid);
          });
        }
        slotEl.addEventListener('dragover', function (ev) { ev.preventDefault(); slotEl.classList.add('drag-over'); });
        slotEl.addEventListener('dragleave', function () { slotEl.classList.remove('drag-over'); });
        slotEl.addEventListener('drop', function (ev) {
          ev.preventDefault();
          slotEl.classList.remove('drag-over');
          if (!dragPayload || dragPayload.type !== 'fighter') return;
          var res = (pool === 'active' && targetRow && DG.Roster.setFighterFormationSlot)
            ? DG.Roster.setFighterFormationSlot(state, dragPayload.fid, targetRow, slotIdx)
            : DG.Roster.moveFighter(state, dragPayload.fid, pool, slotIdx);
          dragPayload = null;
          if (res.message) DG.Utils.showToast(res.message);
          if (res.ok) {
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        });
      });

      var swapRowBtn = byId('btn-swap-row');
      if (swapRowBtn && ref && ref.pool === 'active' && DG.Roster.toggleFighterFormationRow) {
        swapRowBtn.onclick = function () {
          var res = DG.Roster.toggleFighterFormationRow(state, ref.fighter.id);
          if (res.message) DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); renderAll(state); render(); }
        };
      }

      content.querySelectorAll('.btn-captive-act').forEach(function (btn) {
        btn.onclick = function () {
          if (!DG.Roster.recruitCaptive) return;
          var res = DG.Roster.recruitCaptive(state, btn.getAttribute('data-cid'), btn.getAttribute('data-mode'));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); renderAll(state); render(); }
        };
      });

      var moveBtn = byId('btn-move-pool');
      if (moveBtn && ref) {
        moveBtn.onclick = function () {
          var isDyn = DG.Roster.isDynastyMember(ref.fighter);
          var tgtPool = ref.pool === 'active'
            ? (isDyn && (state.dynastyPool || []).length < DG.Roster.MAX_DYNASTY_SIZE ? 'dynasty' : 'reserve')
            : 'active';
          var res = DG.Roster.moveFighter(state, ref.fighter.id, tgtPool, null);
          if (res.message) DG.Utils.showToast(res.message);
          if (res.ok) {
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        };
      }

      var enlistBtn = byId('btn-enlist-heir');
      var enlistSel = byId('heir-enlist-select');
      if (enlistBtn && enlistSel) {
        enlistBtn.onclick = function () {
          var res = DG.Roster.enlistRelativeToDynasty(state, enlistSel.value);
          DG.Utils.showToast(res.message);
          if (res.ok) {
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        };
      }

      content.querySelectorAll('.btn-dismiss-f').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Roster.dismissFighter(state, btn.getAttribute('data-fid'));
          DG.Utils.showToast(res.message);
          if (res.ok) {
            DG.Storage.saveGame(state);
            renderAll(state);
            render();
          }
        };
      });
    };

    render();
    openModal('roster-modal');
  }

  function getPerkBonusDetails(perkId, fighter) {
    var hp = fighter ? (fighter.maxHp || 65) : 65;
    var init = fighter ? (fighter.initiative || 100) : 100;
    var res = fighter ? (fighter.resolve || 50) : 50;
    var map = {
      colossus: 'Макс. Здоров\'я зросте на +25%: ' + hp + ' → ' + Math.round(hp * 1.25) + ' HP.',
      fast_hands: 'Заміна зброї або щита зі слотів сумки (bag1–bag4) коштуватиме 0 AP замість 4 AP.',
      student: 'Усі перемоги приноситимуть +25% бонусного досвіду (XP) для швидшого росту рівнів.',
      pathfinder: 'Крок по лісу, багнюці та пагорбах коштує на 1 AP менше (мінімум 1 AP).',
      nine_lives: 'Один раз за бій рятує бійця від смертельного удару, залишаючи 10 HP.',
      dodge: 'Додає +15% від Ініціативи (+' + Math.round(init * 0.15) + ') до Захисту в ближньому й дальньому бою.',
      fortified_mind: 'Рішучість (Мораль) зросте на +25%: ' + res + ' → ' + Math.round(res * 1.25) + '.',
      resilient_body: 'Шанс отримати постійну травму в бою зменшується з 45% до 22%.',
      gifted: 'Миттєвий приріст характеристик: +4 Ближній бій, +4 Дальній бій, +3 Захист та +6 макс. HP.',
      shield_expert: 'Пасивний захист від щита зростає на +25%, а «Стіна щитів» дає +25 Захисту замість +18.',
      brawny: 'Зменшує штраф до макс. Втоми від шолома та нагрудника на 35%.',
      recover: 'Додає в бій активну навичку «Перепочинок» (9 AP), що знімає 50% Втоми.',
      anticipation: 'Постійний бонус +10 до Захисту від ворожих луків, арбалетів та ручниць.',
      sharpshooter: '+12 до навички Дальнього бою; штраф влучності за ворожі укриття зменшується вдвічі.',
      backstabber: 'Кожен додатковий союзник поруч із ціллю дає +16% влучності замість +8%.',
      steel_brow: 'Зменшує вхідний урон при влучанні в голову/шолом на 35%.',
      rotation: 'Кожен крок по гексах витрачає на 2 Втоми менше (мінімум 1).',
      underdog: 'Вороги повністю втрачають бонус за оточення цього бійця.',
      weapon_mastery: 'Зменшує витрату Втоми на всі удари, постріли та спецприйоми на 25%.',
      lone_wolf: 'Коли поруч немає союзників на сусідніх гексах: +10% до влучності й +6 до Захисту.',
      footwork: 'Після переміщення в межах ходу боєць отримує +5 до Захисту до наступного ходу.',
      nimble: 'Коли сумарний штраф броні ≤ 16 Втоми, увесь урон по HP зменшується на 30%.',
      battle_forged: 'Якщо сумарна броня шолома й тіла ≥ 120, вхідний урон по броні зменшується на 25%.',
      berserk: 'Кожне вбивство ворога миттєво відновлює +4 AP (спрацьовує раз на хід).',
      fearsome: 'Будь-яке влучання по HP ворога примушує його пройти перевірку Моралі.',
      killing_frenzy: 'Після знищення ворога боєць завдає на +25% більше урону протягом 2 ходів.',
      dynasty_leader: 'Союзники в радіусі 3 гексів отримують ауру: +10 до Моралі та +5% до влучності.',
      indomitable: 'Постійно зменшує увесь вхідний урон по броні й HP на 15%.'
    };
    var defP = (DG.Roster && DG.Roster.getPerkDef) ? DG.Roster.getPerkDef(perkId) : DG.Data.PERKS[perkId];
    return map[perkId] || (defP ? defP.desc : '');
  }

  function openPerkConfirmModal(state, fighter, perk, onConfirm) {
    var content = byId('perk-confirm-content');
    if (!content) return;
    var perkSrc = (DG.Assets && DG.Assets.getPerkIconSrc)
      ? DG.Assets.getPerkIconSrc(perk.id)
      : (DG.ItemIcons ? DG.ItemIcons.getPerkIconDataURL('perk_leader') : '');
    var details = getPerkBonusDetails(perk.id, fighter);

    content.innerHTML =
      '<div class="bb-perk-confirm-head">' +
        '<div class="bb-perk-confirm-icon">' +
          (perkSrc ? '<img src="' + perkSrc + '" alt="" />' : '<span style="font-size:34px;">' + perk.icon + '</span>') +
        '</div>' +
        '<div>' +
          '<div style="font-size:11px;text-transform:uppercase;letter-spacing:0.7px;color:#b8a586;">Рівень ' + perk.tier + ' • Боєць: ' + DG.Utils.escapeHtml(fighter.name) + '</div>' +
          '<h3 style="margin:3px 0 4px;font-family:var(--font-serif);font-size:20px;color:#f0d48f;">' + DG.Utils.escapeHtml(perk.name) + '</h3>' +
          '<div style="font-size:12.5px;color:#dcd0b8;">' + DG.Utils.escapeHtml(perk.desc) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="bb-perk-confirm-bonuses">' +
        '<strong style="color:#a8e08e;">Конкретний ефект для бійця:</strong><br/>' +
        DG.Utils.escapeHtml(details) +
      '</div>' +
      '<p style="margin:8px 0 0;font-size:13px;color:#e8d3a8;font-style:italic;">Ви впевнені, що хочете вивчити цей перк? Цю дію неможливо скасувати.</p>' +
      '<div class="bb-perk-confirm-actions">' +
        '<button id="btn-cancel-perk" class="btn-iron">Скасувати</button>' +
        '<button id="btn-confirm-perk" class="btn-confirm-perk">✓ Прокачати перк</button>' +
      '</div>';

    openModal('perk-confirm-modal');

    var btnCancel = byId('btn-cancel-perk');
    var btnConfirm = byId('btn-confirm-perk');
    if (btnCancel) btnCancel.onclick = function () { closeModal('perk-confirm-modal'); };
    if (btnConfirm) btnConfirm.onclick = function () {
      var res = DG.Roster.unlockPerk(state, fighter.id, perk.id);
      closeModal('perk-confirm-modal');
      DG.Utils.showToast(res.message);
      if (res.ok) {
        if (DG.Audio) DG.Audio.playSfx('coins');
        if (typeof onConfirm === 'function') onConfirm();
      }
    };
  }

  var activeCombatRenderFn = null;
  var activeCombatStateRef = null;

  function openCombatPauseMenu(st, btl, rerenderFn) {
    if (!btl || btl.status !== 'active') return;
    var modal = byId('combat-modal');
    if (!modal) return;
    var oldOv = byId('combat-pause-overlay');
    if (oldOv) oldOv.remove();

    var ov = document.createElement('div');
    ov.id = 'combat-pause-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2600;background:rgba(10,8,7,0.78);display:flex;align-items:center;justify-content:center;padding:16px;';
    ov.innerHTML =
      '<div style="width:100%;max-width:410px;background:#1c1713;border:2px solid #8a6c3e;border-radius:6px;padding:20px;box-shadow:0 16px 40px rgba(0,0,0,0.75);color:#ece1cb;">' +
        '<h3 style="margin:0 0 6px;color:#e5c37b;font-family:var(--font-display,Georgia,serif);letter-spacing:0.03em;">⚑ Меню бою та відступу</h3>' +
        '<p style="margin:0 0 14px;font-size:12.5px;color:#bfb095;">Ви можете продовжити сутичку, відступити на стратегічну карту, завантажити збереження або вийти у головне меню.</p>' +
        '<div style="display:flex;flex-direction:column;gap:9px;">' +
          '<button id="btn-cpm-resume" class="btn-parchment" style="width:100%;">▸ Продовжити бій</button>' +
          '<button id="btn-cpm-retreat" class="btn-crimson" style="width:100%;">⚑ Тактичний відступ на карту світу</button>' +
          (!st.ironman ? '<button id="btn-cpm-save" class="btn-iron" style="width:100%;">§ Збереження / Завантаження</button>' : '') +
          '<button id="btn-cpm-mainmenu" class="btn-iron" style="width:100%;border-color:#9e4747;color:#f4c0c0;">⌂ Вийти в головне меню</button>' +
        '</div>' +
      '</div>';
    modal.appendChild(ov);

    var bRes = byId('btn-cpm-resume');
    if (bRes) bRes.onclick = function () { ov.remove(); };

    var bRet = byId('btn-cpm-retreat');
    if (bRet) bRet.onclick = function () {
      ov.remove();
      DG.Combat.retreatFromBattle(st, btl);
      if (rerenderFn) rerenderFn();
    };

    var bSv = byId('btn-cpm-save');
    if (bSv) bSv.onclick = function () {
      ov.remove();
      openSaveManagerModal(st, function (loaded) {
        DG.Combat.clearActiveBattle();
        if (DG.Audio) {
          if (DG.Audio.sync) DG.Audio.sync(st, 'map');
          else DG.Audio.setMusicMode('map');
        }
        closeModal('combat-modal');
        if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(loaded);
      });
    };

    var bMm = byId('btn-cpm-mainmenu');
    if (bMm) bMm.onclick = function () {
      ov.remove();
      btl.status = 'aborted';
      activeCombatRenderFn = null;
      if (DG.Main && DG.Main.returnToMainMenu) {
        DG.Main.returnToMainMenu();
      }
    };
  }

  function handleCombatKeydown(e) {
    var battle = DG.Combat ? DG.Combat.getActiveBattle() : null;
    if (!battle || battle.status !== 'active') return false;
    var activeUnit = DG.Combat.getActiveTurnUnit(battle);
    var isPlayerTurn = Boolean(activeUnit && activeUnit.isPlayerSide);
    var code = e.code;

    if (code === 'Tab' || code === 'AltLeft' || code === 'AltRight') {
      e.preventDefault();
      battle.showAllBars = !battle.showAllBars;
      DG.Combat.renderActiveBattle();
      if (activeCombatRenderFn) activeCombatRenderFn();
      return true;
    }

    if (code === 'Escape') {
      e.preventDefault();
      var existingMenu = byId('combat-pause-overlay');
      if (existingMenu) {
        existingMenu.remove();
        return true;
      }
      if (battle.selectedSkillKey) {
        battle.selectedSkillKey = null;
        DG.Combat.renderActiveBattle();
        if (activeCombatRenderFn) activeCombatRenderFn();
      } else {
        openCombatPauseMenu(activeCombatStateRef, battle, activeCombatRenderFn);
      }
      return true;
    }

    if (code === 'Equal' || code === 'NumpadAdd') {
      e.preventDefault();
      var zInCan = byId('combat-canvas');
      if (DG.Combat.zoomBattleCamera) {
        DG.Combat.zoomBattleCamera(battle, 1.15, null, null, zInCan && zInCan.width, zInCan && zInCan.height);
        DG.Combat.renderActiveBattle();
        var rBtnIn = byId('btn-c-cam-reset');
        if (rBtnIn && battle.camera) rBtnIn.textContent = Math.round(battle.camera.zoom * 100) + '%';
      }
      return true;
    }

    if (code === 'Minus' || code === 'NumpadSubtract') {
      e.preventDefault();
      var zOutCan = byId('combat-canvas');
      if (DG.Combat.zoomBattleCamera) {
        DG.Combat.zoomBattleCamera(battle, 0.87, null, null, zOutCan && zOutCan.width, zOutCan && zOutCan.height);
        DG.Combat.renderActiveBattle();
        var rBtnOut = byId('btn-c-cam-reset');
        if (rBtnOut && battle.camera) rBtnOut.textContent = Math.round(battle.camera.zoom * 100) + '%';
      }
      return true;
    }

    if (code === 'Digit0' || code === 'Numpad0' || code === 'Home') {
      e.preventDefault();
      var rstCan = byId('combat-canvas');
      if (DG.Combat.resetBattleCamera) {
        DG.Combat.resetBattleCamera(battle, rstCan && rstCan.width, rstCan && rstCan.height);
        DG.Combat.renderActiveBattle();
        var rBtn0 = byId('btn-c-cam-reset');
        if (rBtn0 && battle.camera) rBtn0.textContent = Math.round(battle.camera.zoom * 100) + '%';
      }
      return true;
    }

    if (code === 'KeyR') {
      e.preventDefault();
      battle.selectedSkillKey = null;
      openCombatPauseMenu(activeCombatStateRef, battle, activeCombatRenderFn);
      return true;
    }

    if (!isPlayerTurn || !activeUnit) return false;

    if (code === 'Space' || code === 'Enter') {
      e.preventDefault();
      battle.selectedSkillKey = null;
      DG.Combat.endPlayerTurn(activeCombatStateRef, battle, activeCombatRenderFn);
      return true;
    }

    if (code === 'KeyW' || code === 'End') {
      e.preventDefault();
      battle.selectedSkillKey = null;
      DG.Combat.waitUnitTurn(activeCombatStateRef, battle, activeCombatRenderFn);
      if (activeCombatRenderFn) activeCombatRenderFn();
      return true;
    }

    var digitMatch = code.match(/^(?:Digit|Numpad)([1-9])$/);
    if (digitMatch) {
      e.preventDefault();
      var slotNum = Number(digitMatch[1]);
      var res = DG.Combat.activateSkillSlot(activeCombatStateRef, battle, activeUnit, slotNum);
      if (res && !res.ok && res.reason) {
        DG.Utils.showToast(res.reason);
      }
      if (activeCombatRenderFn) activeCombatRenderFn();
      return true;
    }
    return false;
  }

  function openCombatModal(state, encounter) {
    var content = byId('combat-modal-content');
    var battle = null;
    activeCombatStateRef = state;

    var renderCombatUI = function () {
      if (!battle) return;

      if (battle.status !== 'active') {
        activeCombatRenderFn = null;
        var title = battle.status === 'victory' ? 'ПЕРЕМОГА В БОЮ!' : (battle.status === 'retreat' ? 'ВІДСТУП' : 'ПОРАЗКА В БОЮ');
        var injHtml = battle.newInjuries.length
          ? '<p style="color:#f0a8a8;">Отримані постійні травми: ' + battle.newInjuries.map(function (x) { return DG.Utils.escapeHtml(x.name + ' (' + x.injury + ')'); }).join(', ') + '</p>'
          : '';
        var deadHtml = battle.fallenMercs.length
          ? '<p style="color:#e67878;">Полеглі найманці: ' + battle.fallenMercs.map(DG.Utils.escapeHtml).join(', ') + '</p>'
          : '';
        var compDeadHtml = (battle.fallenCompanions && battle.fallenCompanions.length)
          ? '<p style="color:#e69c78;">◆ Загиблі супутники: ' + battle.fallenCompanions.map(function (fc) { return DG.Utils.escapeHtml(fc.name); }).join(', ') + '</p>'
          : '';
        var lordDeathHtml = battle.lordDiedInBattle
          ? '<p style="color:#ff8080;font-weight:700;">‡ Голова Дому загинув у бою! Його ім\'я буде занесено до Літопису Династії.</p>'
          : '';
        var captivesGotHtml = (battle.capturedSoldiers && battle.capturedSoldiers.length)
          ? '<p style="color:#d4b572;">◆ Захоплено в полон (' + battle.capturedSoldiers.length + '): <strong>' + battle.capturedSoldiers.map(DG.Utils.escapeHtml).join(', ') + '</strong> (відкрийте «Гвардія», щоб завербувати або поневолити).</p>'
          : '';
        var vendettaHtml = '';
        if (battle.vendettaReport) {
          var vr = battle.vendettaReport;
          vendettaHtml =
            '<div class="combat-box" style="border-color:#a83c3c;margin:10px 0;padding:10px;background:rgba(68,18,18,0.55);">' +
              '<h4 style="margin:0 0 4px;color:#ff9b9b;">◆ ' + DG.Utils.escapeHtml(vr.title) + '</h4>' +
              '<div style="font-size:12.5px;">' + DG.Utils.escapeHtml(vr.winnerLabel) + ' • Честь/Слава: <strong>' + (vr.honorDelta >= 0 ? '+' : '') + vr.honorDelta + '</strong></div>' +
              '<div style="font-size:12px;color:#dfd2b8;margin-top:3px;">' + DG.Utils.escapeHtml(vr.consequencesText) + '</div>' +
            '</div>';
        }

        var prisonerHtml = '';
        if (battle.prisoner) {
          var pr = battle.prisoner;
          prisonerHtml =
            '<div class="combat-box" style="border-color:#c8a256;margin:10px 0;padding:10px;background:#1a1410;">' +
              '<h4 style="margin:0 0 6px;color:#e5c37b;">Ворожий командир у полоні: ' + DG.Utils.escapeHtml(pr.name) + ' (Дім «' + DG.Utils.escapeHtml(pr.houseName) + '»)</h4>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                '<button id="btn-prisoner-imprison" class="btn-parchment">◆ Кинути в Темницю</button>' +
                '<button id="btn-prisoner-ransom" class="btn-parchment">Викуп на місці (+' + pr.ransomGold + ' зол.)</button>' +
                '<button id="btn-prisoner-release" class="btn-iron">Відпустити з честю (+18 Слави, +15 стос.)</button>' +
                '<button id="btn-prisoner-execute" class="btn-crimson">Стратити (+меч, Кровна Помста!)</button>' +
              '</div>' +
            '</div>';
        }

        var canCombatLoadSave = (battle.status === 'retreat' || battle.status === 'defeat') && !state.ironman;
        content.innerHTML =
          '<div style="padding:24px;max-width:680px;margin:0 auto;color:#e6dac3;">' +
            renderEventBannerHtml('battle', (battle.encounter && (battle.encounter.kind || battle.encounter.title)) || 'battle') +
            '<h2 style="margin:0 0 8px;color:#e5c37b;">' + title + '</h2>' +
            '<p style="margin:4px 0;">Отримано досвіду: <strong>+' + battle.xpEarned + ' XP</strong> • Здобич: <strong>+' + battle.lootGold + ' зол.</strong>, <strong>+' + battle.lootFood + ' їжі</strong>' +
              (battle.lootItems.length ? ' • Трофеї: <strong>' + DG.Utils.escapeHtml(battle.lootItems.join(', ')) + '</strong>' : '') +
            '</p>' +
            injHtml + deadHtml + compDeadHtml + lordDeathHtml + captivesGotHtml + vendettaHtml + prisonerHtml +
            '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;">' +
              '<button id="btn-combat-done" class="btn-parchment" ' + (battle.prisoner ? 'disabled' : '') + '>' +
                (battle.prisoner ? 'Оберіть долю полоненого...' : 'Повернутися на карту світу') +
              '</button>' +
              (canCombatLoadSave ? '<button id="btn-combat-load-save" class="btn-iron" ' + (battle.prisoner ? 'disabled' : '') + '>§ Завантажити збереження</button>' : '') +
              '<button id="btn-combat-main-menu" class="btn-iron" ' + (battle.prisoner ? 'disabled' : '') + '>⌂ Вийти в головне меню</button>' +
            '</div>' +
          '</div>';

        ['imprison', 'ransom', 'release', 'execute'].forEach(function (act) {
          var b = byId('btn-prisoner-' + act);
          if (b) b.onclick = function () {
            var msg = DG.Combat.resolvePrisonerChoice(state, battle, act);
            if (act === 'ransom' && DG.Audio) DG.Audio.playSfx('coins');
            DG.Utils.showToast(msg);
            DG.Storage.saveGame(state);
            renderAll(state);
            renderCombatUI();
          };
        });

        var doneBtn = byId('btn-combat-done');
        if (doneBtn) doneBtn.onclick = function () {
          var vReport = battle.vendettaReport || state.pendingVendettaSummary || null;
          DG.Combat.clearActiveBattle();
          if (DG.Audio) {
            if (DG.Audio.sync) DG.Audio.sync(state, 'map');
            else DG.Audio.setMusicMode('map');
          }
          closeModal('combat-modal');
          DG.Storage.saveGame(state);
          renderAll(state);
          if (vReport) {
            openVendettaSummaryModal(state, vReport);
          } else if (state.pendingSuccession) {
            openChronicleModal(state);
          }
        };

        var combatLoadBtn = byId('btn-combat-load-save');
        if (combatLoadBtn) combatLoadBtn.onclick = function () {
          openSaveManagerModal(state, function (loaded) {
            DG.Combat.clearActiveBattle();
            if (DG.Audio) {
              if (DG.Audio.sync) DG.Audio.sync(state, 'map');
              else DG.Audio.setMusicMode('map');
            }
            closeModal('combat-modal');
            if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(loaded);
          });
        };

        var combatMenuBtn = byId('btn-combat-main-menu');
        if (combatMenuBtn) combatMenuBtn.onclick = function () {
          if (DG.Main && DG.Main.returnToMainMenu) {
            DG.Main.returnToMainMenu();
          }
        };
        return;
      }

      var activeUnit = DG.Combat.getActiveTurnUnit(battle);
      var sel = activeUnit || battle.units.find(function (u) { return u.uid === battle.selectedUid && u.alive && !u.fled; });
      var isPlayerTurn = Boolean(activeUnit && activeUnit.isPlayerSide && !activeUnit.isCompanion);
      var allyAlive = battle.units.filter(function (u) { return u.isPlayerSide && u.alive && !u.fled; }).length;
      var enemyAlive = battle.units.filter(function (u) { return !u.isPlayerSide && u.alive && !u.fled; }).length;

      function hudBar(shortLabel, label, cur, max, color, textOverride) {
        var pct = DG.Utils.clamp(Math.round((cur / Math.max(1, max)) * 100), 0, 100);
        return '<div class="bb-stat-bar-cell" title="' + DG.Utils.escapeHtml(label) + '" data-tap-tip="' + DG.Utils.escapeHtml(label + ': ' + (textOverride || (cur + ' / ' + max))) + '">' +
          '<div class="bb-stat-track"><div class="bb-stat-fill" style="width:' + pct + '%;background:' + color + ';"></div><div class="bb-stat-val"><span class="bb-stat-lbl">' + shortLabel + '</span><span>' + (textOverride || (cur + '/' + max)) + '</span></div></div>' +
        '</div>';
      }

      function hudUnitSpriteHtml(unit, sizeClass, flipEnemy) {
        if (DG.Assets && typeof DG.Assets.buildLayeredUnitHtml === 'function') {
          return DG.Assets.buildLayeredUnitHtml(unit, sizeClass, flipEnemy);
        }
        var src = DG.Assets ? DG.Assets.getUnitSpritePath(unit) : 'assets/portraits/warrior_footman.png';
        var badge = DG.Assets ? DG.Assets.getUnitFallbackBadge(unit) : '◈';
        var flipCls = (flipEnemy && unit && !unit.isPlayerSide) ? ' flip-x' : '';
        return '<div class="bb-sprite-frame ' + (sizeClass || '') + '">' +
          '<img class="bb-sprite-img' + flipCls + '" src="' + src + '" alt="" onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'flex\';" />' +
          '<span class="bb-sprite-fallback" style="display:none;">' + badge + '</span>' +
        '</div>';
      }

      var skills = sel && isPlayerTurn ? DG.Combat.getUnitSkills(battle, sel) : [];
      var skillButtonsHtml = skills.map(function (sk) {
        var iconSrc = (DG.Assets && DG.Assets.getSkillIconSrc)
          ? (sk.itemId ? DG.Assets.getItemIconSrc(sk.itemId) : DG.Assets.getSkillIconSrc(sk.iconKey, sk.weaponVisual))
          : (DG.ItemIcons ? (sk.itemId ? DG.ItemIcons.getItemIconDataURL(sk.itemId) : DG.ItemIcons.getSkillIconDataURL(sk.iconKey, sk.weaponVisual)) : '');
        var fallbackSkill = DG.ItemIcons
          ? (sk.itemId ? DG.ItemIcons.getItemIconDataURL(sk.itemId) : DG.ItemIcons.getSkillIconDataURL(sk.iconKey, sk.weaponVisual))
          : '';
        var isSelSkill = battle.selectedSkillKey === sk.key;
        var hasCd = (sk.cdLeft || 0) > 0;
        return '<button class="bb-sq-skill ' + (isSelSkill ? 'active-skill' : '') + (hasCd ? ' on-cooldown' : '') + '" data-hotkey="' + sk.hotkey + '" ' + (sk.disabled ? 'disabled' : '') + ' title="' + DG.Utils.escapeHtml(sk.name + ' [' + sk.hotkey + '] — ' + sk.desc) + '">' +
          (iconSrc ? '<img src="' + iconSrc + '" alt="" onerror="if(this.dataset.fb!==\'1\'){this.dataset.fb=\'1\';this.src=\'' + fallbackSkill + '\';}" />' : '<span>‡</span>') +
          (hasCd ? '<span class="bb-cd-badge" title="Перезарядка: ' + sk.cdLeft + ' х.">' + sk.cdLeft + 'х</span>' : '') +
          '<span class="hotkey-badge bb-hotkey-badge">' + sk.hotkey + '</span>' +
        '</button>';
      }).join('');

      var ribbonHtml = (battle.turnOrder || []).map(function (uid, idx) {
        if (idx < battle.turnIndex) return '';
        var u = battle.units.find(function (x) { return x.uid === uid && x.alive && !x.fled; });
        if (!u) return '';
        var isCur = idx === battle.turnIndex;
        return '<div class="bb-init-card ' + (u.isPlayerSide ? 'player' : 'enemy') + ' ' + (isCur ? 'current' : '') + '" title="' + DG.Utils.escapeHtml(u.name + ' (Ініц. ' + u.initiative + ')') + '">' +
          hudUnitSpriteHtml(u, 'bb-sprite-init', true) +
          '<span style="max-width:44px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + DG.Utils.escapeHtml(u.name.split(' ')[0]) + '</span>' +
        '</div>';
      }).join('');

      var stanceTags = [];
      if (sel && sel.spearwall) stanceTags.push('<span class="pill-dark good">‡ Стіна списів</span>');
      if (sel && sel.shieldwall) stanceTags.push('<span class="pill-dark good">◈ Стіна щитів</span>');
      if (sel && (sel.barkThornsTurns || 0) > 0) stanceTags.push('<span class="pill-dark good">❧ Панцир кори (' + sel.barkThornsTurns + ')</span>');
      if (sel && (sel.dreadAuraTurns || 0) > 0) stanceTags.push('<span class="pill-dark good">⚑ Жах лат (' + sel.dreadAuraTurns + ')</span>');
      if (sel && (sel.rageTurns || 0) > 0) stanceTags.push('<span class="pill-dark good">✧ Сказ (' + sel.rageTurns + ')</span>');
      if (sel && (sel.harassedTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">♞ Осліплений (-25%)</span>');
      if (sel && (sel.mesmerizeDefPenTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">◎ Гіпноз -10 Зах. (' + sel.mesmerizeDefPenTurns + ')</span>');
      if (sel && (sel.rootSnareTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">❧ Опутаний (' + sel.rootSnareTurns + ')</span>');
      if (sel && (sel.poisonTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">† Отрута (' + sel.poisonTurns + ')</span>');
      if (sel && (sel.bleedTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">◆ Кровотеча (' + sel.bleedTurns + ')</span>');
      var isCompactCombat = (typeof window !== 'undefined' && (window.innerWidth <= 900 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)));
      var baseHudHint = isCompactCombat
        ? '1 тап — перегляд шляху / удару • 2 тап або «Підтвердити» — дія • 2 пальці — масштаб'
        : 'Камера: <b>перетягування / Колесо</b> або <b>←↑↓→</b> • <b>+/−</b> масштаб • <b>1–9</b> навичка • <b>W</b> чекати • <b>SPC</b> кінець ходу';
      var armedSkInfo = (sel && isPlayerTurn && battle.selectedSkillKey && DG.Combat.getSkillInfo)
        ? DG.Combat.getSkillInfo(battle, sel, battle.selectedSkillKey)
        : null;
      var defaultHudHint = armedSkInfo
        ? ('<b>Приціл: ' + DG.Utils.escapeHtml(armedSkInfo.name) + '</b> • Вартість: <b>' + armedSkInfo.apCost + ' AP • +' + armedSkInfo.fatCost + ' Втоми</b>' + (armedSkInfo.desc ? ' • ' + DG.Utils.escapeHtml(armedSkInfo.desc) : ''))
        : baseHudHint;
      var camPct = (battle.camera && battle.camera.zoom) ? Math.round(battle.camera.zoom * 100) : 100;

      var liveStage = content.querySelector('.bb-arena-stage[data-battle-live="1"]');
      if (!liveStage) {
        content.innerHTML =
          '<div class="bb-arena-stage" data-battle-live="1">' +
            '<canvas id="combat-canvas" width="' + DG.Combat.CANVAS_W + '" height="' + DG.Combat.CANVAS_H + '"></canvas>' +
            '<div id="combat-enemy-tooltip" class="bb-enemy-tooltip hidden"></div>' +
            '<div id="bb-combat-log" class="bb-float-log"></div>' +
            '<div id="bb-combat-round" class="bb-round-banner"></div>' +
            '<div class="bb-top-initiative-wrap">' +
              '<div id="bb-combat-ribbon" class="bb-initiative-ribbon"></div>' +
            '</div>' +
            '<div id="bb-combat-top-right" class="bb-float-top-right"></div>' +
            '<div id="combat-touch-confirm-bar" class="combat-touch-confirm-bar hidden" role="region" aria-label="Підтвердження дії"></div>' +
          '</div>' +
          '<div id="bb-combat-bottom-hud" class="bb-bottom-hud"></div>';
      }

      var logEl = byId('bb-combat-log');
      if (logEl) {
        logEl.innerHTML = battle.log.slice(0, 4).map(function (l) { return '<div>• ' + DG.Utils.escapeHtml(l) + '</div>'; }).join('');
      }
      var roundEl = byId('bb-combat-round');
      if (roundEl) {
        roundEl.innerHTML =
          '<span style="color:#78aee8;">⚑ ' + allyAlive + '</span>' +
          '<span class="bb-round-shield" title="Поточний раунд">' + battle.round + '</span>' +
          '<span style="color:#e06868;">' + enemyAlive + ' †</span>';
      }
      var ribbonEl = byId('bb-combat-ribbon');
      if (ribbonEl) ribbonEl.innerHTML = ribbonHtml;

      var topRightEl = byId('bb-combat-top-right');
      if (topRightEl) {
        var toolsOpenCls = battle._mobileToolsOpen ? ' open' : '';
        topRightEl.innerHTML =
          '<div class="bb-mobile-top-actions">' +
            '<button id="btn-c-mobile-auto" class="bb-icon-btn bb-mobile-only-btn ' + (battle.autoBattle ? 'active-skill' : '') + '" title="Увімкнути / вимкнути Авто-бій">' + (battle.autoBattle ? '‖' : '▸') + '</button>' +
            '<button id="btn-c-mobile-tools" class="bb-icon-btn bb-mobile-only-btn ' + (battle._mobileToolsOpen ? 'active-skill' : '') + '" title="Панель темпу, масштабу та погоди">☰</button>' +
            '<button id="btn-c-mobile-retreat" class="bb-icon-btn bb-mobile-only-btn" style="color:#f09c9c;" title="Меню бою та відступ">⚑</button>' +
          '</div>' +
          '<div id="bb-combat-tools-drawer" class="bb-combat-tools-drawer' + toolsOpenCls + '">' +
            (battle.weather ? '<span class="bb-icon-btn bb-weather-chip" style="cursor:default;pointer-events:none;" title="' + DG.Utils.escapeHtml(battle.weather.name + (battle.weather.rangedHitDelta ? ' (' + battle.weather.rangedHitDelta + '% стрільба)' : '')) + '">' + battle.weather.icon + ' ' + DG.Utils.escapeHtml(battle.weather.name) + '</span>' : '') +
            '<button id="btn-c-auto" class="bb-icon-btn ' + (battle.autoBattle ? 'active-skill' : '') + '" title="Автоматичне ведення бою вашим загоном (можна вимкнути у будь-яку мить)">' + (battle.autoBattle ? '‖ Авто-бій' : '▸ Авто-бій') + '</button>' +
            '<span class="bb-speed-group" role="group" aria-label="Темп бою">' +
              [1, 2, 3].map(function (spd) {
                var curSpd = (DG.Combat && DG.Combat.getCombatSpeed) ? DG.Combat.getCombatSpeed() : 1;
                return '<button class="bb-icon-btn bb-c-speed-btn ' + (curSpd === spd ? 'active-skill' : '') + '" data-cspeed="' + spd + '" title="Швидкість анімацій та ходу ворогів ' + spd + 'x">' + spd + 'x</button>';
              }).join('') +
            '</span>' +
            '<button id="btn-c-zoom-out" class="bb-icon-btn" title="Віддалити поле бою [−]">−</button>' +
            '<button id="btn-c-cam-reset" class="bb-icon-btn" title="Скинути камеру та масштаб [0 / Home]">' + camPct + '%</button>' +
            '<button id="btn-c-zoom-in" class="bb-icon-btn" title="Наблизити поле бою [+]">+</button>' +
            '<button id="btn-c-cam-focus" class="bb-icon-btn" title="Центрувати камеру на активному бійці">⌖</button>' +
            '<button id="btn-c-bars" class="bb-icon-btn ' + (battle.showAllBars ? 'active-skill' : '') + '" title="Показати/сховати всі смужки здоров\'я [TAB / ALT]">HP [TAB]</button>' +
            '<button id="btn-c-retreat" class="bb-icon-btn" style="color:#f09c9c;" title="Відкрити Меню бою: відступ, збереження або вихід у головне меню [R / ESC]">⚑ Меню / Відступ [R]</button>' +
          '</div>';
      }

      var bottomHudEl = byId('bb-combat-bottom-hud');
      if (bottomHudEl) {
        bottomHudEl.className = 'bb-bottom-hud ' + (battle.compactHud ? 'compact' : '');
        bottomHudEl.innerHTML =
          '<div class="bb-hud-unit-card">' +
            (sel
              ? '<div class="bb-hud-unit-body">' +
                  hudUnitSpriteHtml(sel, 'bb-sprite-hud', true) +
                  '<div style="flex:1;min-width:0;">' +
                    '<div class="bb-hud-unit-title">' +
                      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + DG.Utils.escapeHtml(sel.name) + (stanceTags.length ? ' ' + stanceTags.join(' ') : '') + '</span>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                        '<span style="font-size:11px;color:#b8a586;">' + (isPlayerTurn ? 'Ваш хід' : 'Хід ворога') + '</span>' +
                        '<button id="btn-c-hud-toggle" class="bb-hud-toggle-btn" title="Згорнути / розгорнути картку бійця">' + (battle.compactHud ? '▴' : '▾') + '</button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="bb-hud-bars-2col">' +
                      hudBar('✦ ОД', 'Очки дії (AP)', sel.ap, sel.apMax, '#c97b1e') +
                      hudBar('◈ Шол', 'Шолом', sel.headArmor, Math.max(1, sel.maxHeadArmor), '#7892ad') +
                      hudBar('❖ Втом', 'Втома', sel.fatigue || 0, sel.maxFatigue, '#2c76a3') +
                      hudBar('◆ Тіло', 'Броня тіла', sel.bodyArmor, Math.max(1, sel.maxBodyArmor), '#7892ad') +
                      hudBar('⚑ Дух', 'Мораль', sel.moraleLevel + 1, 5, DG.Combat.MORALE_COLORS[sel.moraleLevel], DG.Combat.MORALE_LABELS[sel.moraleLevel]) +
                      hudBar('✚ ОЗ', 'Здоров\'я (HP)', sel.hp, sel.maxHp, '#b83737') +
                    '</div>' +
                  '</div>' +
                '</div>'
              : '<span>Оберіть бійця</span>') +
          '</div>' +
          '<div class="bb-skills-strip">' +
            skillButtonsHtml +
            '<button id="btn-c-wait" class="bb-sq-skill" ' + (!isPlayerTurn || sel.waitedRound === battle.round ? 'disabled' : '') + ' title="Почекати до кінця раунду [W]">' +
              (DG.ItemIcons ? '<img src="' + DG.ItemIcons.getSkillIconDataURL('action_wait') + '" alt="" />' : '<span>W</span>') +
              '<span class="hotkey-badge bb-hotkey-badge">W</span>' +
            '</button>' +
            '<button id="btn-c-endturn" class="bb-sq-skill bb-endturn-btn" ' + (!isPlayerTurn ? 'disabled' : '') + ' title="Завершити хід бійця [Space / Enter]">' +
              (DG.ItemIcons ? '<img src="' + DG.ItemIcons.getSkillIconDataURL('action_endturn') + '" alt="" />' : '<span>✓</span>') +
              '<span class="hotkey-badge bb-hotkey-badge">SPC</span>' +
            '</button>' +
            '<button id="btn-c-toggle-bars" class="bb-util-btn ' + (battle.showAllBars ? 'active-skill' : '') + '" title="Підсвітити HP та броню всіх воїнів [ALT]">HP / Броня<span class="hotkey-badge">ALT</span></button>' +
            '<button id="btn-c-cancel-skill" class="bb-util-btn" title="Скасувати обрану навичку [ESC]">Скасувати<span class="hotkey-badge">ESC</span></button>' +
          '</div>' +
          '<div id="combat-hover-preview" class="bb-hud-forecast">' + defaultHudHint + '</div>';
      }

      var cCanvas = byId('combat-canvas');
      DG.Combat.renderBattleCanvas(cCanvas, battle);
      var camPctRefresh = byId('btn-c-cam-reset');
      if (camPctRefresh && battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';

      function eventToHex(e) {
        if (DG.Combat.screenToWorld) {
          var wPt = DG.Combat.screenToWorld(cCanvas, battle, e.clientX, e.clientY);
          return DG.Combat.pixelToHex(wPt.x, wPt.y);
        }
        var rect = cCanvas.getBoundingClientRect();
        var px = ((e.clientX - rect.left) / rect.width) * cCanvas.width;
        var py = ((e.clientY - rect.top) / rect.height) * cCanvas.height;
        return DG.Combat.pixelToHex(px, py);
      }

      function updateCombatHexPreview(hx, clientX, clientY, isTouch) {
        var prevBox = byId('combat-hover-preview');
        var tipBox = byId('combat-enemy-tooltip');
        if (!hx) {
          if (tipBox) tipBox.classList.add('hidden');
          return;
        }

        var tgt = DG.Combat.getUnitAt(battle, hx.col, hx.row);
        if (tgt && !tgt.isPlayerSide && sel && sel.isPlayerSide) {
          var armedKey = battle.selectedSkillKey || 'attack';
          var allPreviews = DG.Combat.getAllAttackPreviewsForTarget(battle, sel, tgt);
          var pv = DG.Combat.getAttackPreview(battle, sel, tgt, armedKey);
          if (prevBox) {
            if (pv && pv.hitChance != null) {
              var extras = [];
              if (pv.affinityBonus) extras.push('хист +8%');
              if (pv.isThroughAllies) extras.push('через стрій');
              if (pv.surroundBonus) extras.push('оточення +' + pv.surroundBonus + '%');
              if (pv.coverPenalty) extras.push('укриття -' + pv.coverPenalty + '%');
              if (pv.weapon && pv.weapon.isConeAoe) extras.push('конус до 3 гексів');
              if (pv.skillKey === 'shield_bash') extras.push('відштовхування');
              if (pv.effectLabel && !pv.maxDmg) extras.push(pv.effectLabel);
              if (isTouch) extras.push('тапніть ще раз для удару');
              var dmgPreviewStr = pv.maxDmg > 0
                ? ('Шкода: <strong>' + pv.minDmg + '–' + pv.maxDmg + '</strong>')
                : ('Ефект: <strong>' + DG.Utils.escapeHtml(pv.effectLabel || 'Дія') + '</strong>');
              prevBox.innerHTML = 'Ціль: <strong>' + DG.Utils.escapeHtml(tgt.name) + '</strong> • Шанс: <strong>' + pv.hitChance + '%</strong> • ' + dmgPreviewStr + ' • Вартість: <strong>' + pv.apCost + ' AP • +' + pv.fatCost + ' Втоми</strong>' + (extras.length ? ' [' + extras.join(', ') + ']' : '');
            } else if (pv && pv.reason) {
              prevBox.innerHTML = '<span style="color:#e68a7c;">' + DG.Utils.escapeHtml(tgt.name) + ': ' + DG.Utils.escapeHtml(pv.reason) + '</span>';
            } else {
              prevBox.innerHTML = DG.Utils.escapeHtml(tgt.name) + ' — HP ' + tgt.hp + '/' + tgt.maxHp + ' (підійдіть ближче).';
            }
          }

          if (tipBox) {
            var surTag = (pv && pv.surroundBonus) ? '<span class="surround-pill">Оточення +' + pv.surroundBonus + '%</span>' : '';
            var rowsHtml = allPreviews.map(function (apv) {
              var isArmed = armedKey === apv.key;
              var cls = 'bb-atk-row' + (isArmed ? ' armed' : '') + (apv.canAttack ? '' : ' cant');
              var hitTxt = apv.hitChance != null ? (apv.hitChance + '%') : '—';
              var dmgTxt = (apv.maxDmg > 0) ? (apv.minDmg + '–' + apv.maxDmg) : (apv.effectLabel ? DG.Utils.escapeHtml(apv.effectLabel) : 'Дія');
              var warnTxt = (!apv.canAttack && apv.reason) ? (' <span style="color:#e68a7c;font-size:11px;">[' + DG.Utils.escapeHtml(apv.reason) + ']</span>') : '';
              var statStr =
                '<div style="text-align:right;line-height:1.25;">' +
                  '<div><span style="color:#9cf09c;font-weight:700;">' + hitTxt + '</span> • <span style="color:#f0c048;font-weight:700;">' + dmgTxt + '</span></div>' +
                  '<div class="bb-atk-sub">' + apv.apCost + ' AP • +' + apv.fatCost + ' Вт.' + warnTxt + '</div>' +
                '</div>';
              return '<div class="' + cls + '">' +
                '<span><b style="color:#f0d48f;">[' + apv.hotkey + ']</b> ' + DG.Utils.escapeHtml(apv.name) + '</span>' +
                statStr +
              '</div>';
            }).join('');

            var hexD = DG.Combat.hexDistance(sel.col, sel.row, tgt.col, tgt.row);
            var touchPromptHtml = isTouch
              ? '<div style="font-size:11px;color:#9cf09c;margin-top:4px;text-align:center;">Тапніть по ворогу ще раз, щоб атакувати</div>'
              : '';
            tipBox.innerHTML =
              '<div class="bb-enemy-tooltip-head">' +
                '<span>' + DG.Utils.escapeHtml(tgt.name) + '</span>' +
                '<span style="color:#d9534f;">◆ ' + tgt.hp + '/' + tgt.maxHp + '</span>' +
              '</div>' +
              '<div class="bb-enemy-tooltip-sub">' + uiIconHtml('assets/item_helmet.png', '◈') + 'Шолом ' + tgt.headArmor + ' • ' + uiIconHtml('assets/item_armor.png', '❖') + 'Броня ' + tgt.bodyArmor + ' • Зах. ' + (tgt.meleeDef || 0) + ' • Відст. ' + hexD + ' ' + surTag + '</div>' +
              rowsHtml + touchPromptHtml;
            var stageEl = tipBox.parentElement;
            var stRect = stageEl ? stageEl.getBoundingClientRect() : null;
            if (stRect) {
              var tx = Math.min(Math.max(12, clientX - stRect.left + 18), Math.max(12, stRect.width - 280));
              var ty = Math.min(Math.max(54, clientY - stRect.top - 10), Math.max(54, stRect.height - 170));
              tipBox.style.left = tx + 'px';
              tipBox.style.top = ty + 'px';
            }
            tipBox.classList.remove('hidden');
          }
        } else if (battle.siegeGate && !battle.siegeGate.breached && hx.col === battle.siegeGate.col && hx.row === battle.siegeGate.row) {
          if (tipBox) tipBox.classList.add('hidden');
          if (prevBox) {
            prevBox.innerHTML = '▸ <strong>Брама замку</strong> (' + battle.siegeGate.hp + '/' + battle.siegeGate.maxHp + ' міцн.) • Підведіть Таран або воїна з сокирою/молотом і <strong>клікніть по брамі</strong> для прориву!';
          }
        } else {
          var selSkInfo = (sel && battle.selectedSkillKey && DG.Combat.getSkillInfo)
            ? DG.Combat.getSkillInfo(battle, sel, battle.selectedSkillKey)
            : null;
          var spPreview = (sel && battle.selectedSkillKey && DG.Combat.getSpecialSkillPreview)
            ? DG.Combat.getSpecialSkillPreview(battle, sel, tgt || { col: hx.col, row: hx.row }, battle.selectedSkillKey)
            : null;
          if (tipBox && selSkInfo && spPreview && ((tgt && tgt.isPlayerSide) || battle.selectedSkillKey.indexOf('consumable:') === 0 || battle.selectedSkillKey === 'release_companion' || battle.selectedSkillKey.indexOf('release_companion:') === 0 || battle.selectedSkillKey === 'create_mire' || battle.selectedSkillKey === 'bat_swarm' || battle.selectedSkillKey === 'raise_corpse')) {
            var spDmgTxt = spPreview.maxDmg > 0 ? (spPreview.minDmg + '–' + spPreview.maxDmg) : (spPreview.effectLabel || selSkInfo.desc || 'Дія');
            tipBox.innerHTML =
              '<div class="bb-enemy-tooltip-head"><span>' + DG.Utils.escapeHtml(selSkInfo.name) + '</span>' +
                '<span style="color:#9cf09c;">' + spPreview.hitChance + '%</span></div>' +
              '<div class="bb-enemy-tooltip-sub">Вартість: ' + spPreview.apCost + ' AP • +' + spPreview.fatCost + ' Втоми</div>' +
              '<div class="bb-atk-row armed"><span>Очікуваний ефект</span><span style="color:#f0c048;font-weight:700;">' + DG.Utils.escapeHtml(spDmgTxt) + '</span></div>' +
              (!spPreview.canAttack && spPreview.reason ? '<div style="color:#e68a7c;font-size:11px;margin-top:3px;">' + DG.Utils.escapeHtml(spPreview.reason) + '</div>' : '');
            var stageElSp = tipBox.parentElement;
            var stRectSp = stageElSp ? stageElSp.getBoundingClientRect() : null;
            if (stRectSp) {
              tipBox.style.left = Math.min(Math.max(12, clientX - stRectSp.left + 18), Math.max(12, stRectSp.width - 310)) + 'px';
              tipBox.style.top = Math.min(Math.max(54, clientY - stRectSp.top - 10), Math.max(54, stRectSp.height - 170)) + 'px';
            }
            tipBox.classList.remove('hidden');
          } else if (tipBox) {
            tipBox.classList.add('hidden');
          }
          if (prevBox) {
            var ter = DG.Combat.getHexTerrain(battle, hx.col, hx.row);
            var zocWarn = (sel && sel.isPlayerSide && !battle.selectedSkillKey && DG.Combat.doesMoveTriggerZoC && DG.Combat.doesMoveTriggerZoC(battle, sel, hx.col, hx.row))
              ? '<span style="color:#ff9b42;font-weight:700;">◆ Зона контролю! Відхід спричинить атаку перехоплення (70%)</span> • '
              : '';
            prevBox.innerHTML = zocWarn +
              (selSkInfo ? ('<b>Приціл: ' + DG.Utils.escapeHtml(selSkInfo.name) + '</b> • Вартість: <b>' + selSkInfo.apCost + ' AP • +' + selSkInfo.fatCost + ' Втоми</b>' + (spPreview && spPreview.hitChance != null ? (' • Шанс: <b>' + spPreview.hitChance + '%</b>') : '') + (spPreview && spPreview.maxDmg > 0 ? (' • Шкода: <b>' + spPreview.minDmg + '–' + spPreview.maxDmg + '</b>') : '') + ' — клік на порожній гекс скасовує • ') : '') +
              'Гекс: <strong>' + DG.Utils.escapeHtml(ter.name) + '</strong> • Крок: ' + (ter.passable ? (ter.apCost + ' AP, +' + ter.fatCost + ' Втоми') : 'Непрохідно') + ' | [1–6] • [SPC]';
          }
        }
      }

      function executeCombatHexAction(hx) {
        if (!hx || !isPlayerTurn || battle.status !== 'active' || !sel) return;
        var clickedUnit = DG.Combat.getUnitAt(battle, hx.col, hx.row);
        if (battle.selectedSkillKey === 'rotation_swap') {
          if (clickedUnit && clickedUnit.isPlayerSide && clickedUnit.uid !== sel.uid && DG.Combat.executeRotationSwap && DG.Combat.executeRotationSwap(state, battle, sel, clickedUnit)) {
            renderCombatUI();
          } else {
            battle.selectedSkillKey = null;
            DG.Utils.showToast('Оберіть сусіднього союзника для Ротації (або клікніть порожній гекс для скасування).');
            renderCombatUI();
          }
          return;
        }

        if (battle.selectedSkillKey && (battle.selectedSkillKey === 'release_companion' || battle.selectedSkillKey.indexOf('release_companion:') === 0)) {
          if (DG.Combat.releaseCompanionOnHex && DG.Combat.releaseCompanionOnHex(state, battle, sel, battle.selectedSkillKey, hx.col, hx.row)) {
            renderCombatUI();
          } else {
            battle.selectedSkillKey = null;
            DG.Utils.showToast('Оберіть вільний сусідній гекс для випуску супутника.');
            renderCombatUI();
          }
          return;
        }

        if (battle.selectedSkillKey && battle.selectedSkillKey.indexOf('consumable:') === 0) {
          var bagSlot = battle.selectedSkillKey.split(':')[1];
          if (DG.Combat.useConsumableOnHex && DG.Combat.useConsumableOnHex(state, battle, sel, bagSlot, hx.col, hx.row)) {
            renderCombatUI();
          } else {
            battle.selectedSkillKey = null;
            DG.Utils.showToast('Застосування витратника скасовано.');
            renderCombatUI();
          }
          return;
        }

        if (battle.selectedSkillKey && DG.Combat.isSpecialSkill && DG.Combat.isSpecialSkill(battle.selectedSkillKey)) {
          if (DG.Combat.executeSpecialSkill && DG.Combat.executeSpecialSkill(state, battle, sel, battle.selectedSkillKey, hx.col, hx.row)) {
            renderCombatUI();
          } else {
            battle.selectedSkillKey = null;
            DG.Utils.showToast('Неможливо застосувати навичку на цей гекс — вибір скасовано.');
            renderCombatUI();
          }
          return;
        }

        if (clickedUnit && !clickedUnit.isPlayerSide) {
          if (DG.Combat.performAttack(state, battle, sel, clickedUnit, battle.selectedSkillKey || 'attack')) {
            renderCombatUI();
          }
          return;
        }

        if (battle.siegeGate && !battle.siegeGate.breached && hx.col === battle.siegeGate.col && hx.row === battle.siegeGate.row) {
          if (DG.Combat.attackSiegeGate && DG.Combat.attackSiegeGate(state, battle, sel)) {
            renderCombatUI();
          } else {
            DG.Utils.showToast('Підведіть Штурмовий таран або бійця впритул до брами!');
          }
          return;
        }

        if (!clickedUnit && battle.selectedSkillKey === 'footwork_step') {
          if (DG.Combat.activateFootwork && DG.Combat.activateFootwork(battle, sel, hx.col, hx.row)) {
            renderCombatUI();
          } else {
            battle.selectedSkillKey = null;
            DG.Utils.showToast('Оберіть вільний сусідній гекс для Легкої ходи.');
            renderCombatUI();
          }
          return;
        }

        if (!clickedUnit && battle.selectedSkillKey) {
          battle.selectedSkillKey = null;
          DG.Utils.showToast('Атаку скасовано.');
          renderCombatUI();
          return;
        }

        if (!clickedUnit && DG.Combat.moveUnitToHex(battle, sel, hx.col, hx.row, state)) {
          battle.selectedSkillKey = null;
          renderCombatUI();
        }
      }

      function clearTouchPendingAction() {
        battle._touchPendingHex = null;
        battle._touchPreviewUid = null;
        var bar = byId('combat-touch-confirm-bar');
        if (bar) bar.classList.add('hidden');
        var tip = byId('combat-enemy-tooltip');
        if (tip) tip.classList.add('hidden');
      }

      function showTouchConfirmBar(hx) {
        var bar = byId('combat-touch-confirm-bar');
        if (!bar || !hx || !sel || !isPlayerTurn || battle.status !== 'active') return;
        var tappedUnit = DG.Combat.getUnitAt(battle, hx.col, hx.row);
        var labelHtml = '';
        var confirmText = '✓ Підтвердити';
        var canDo = true;
        if (tappedUnit && !tappedUnit.isPlayerSide) {
          var armedKey = battle.selectedSkillKey || 'attack';
          var pv = DG.Combat.getAttackPreview ? DG.Combat.getAttackPreview(battle, sel, tappedUnit, armedKey) : null;
          if (pv && pv.canAttack) {
            var dmgStr = pv.maxDmg > 0 ? (pv.minDmg + '–' + pv.maxDmg + ' шк.') : (pv.effectLabel || 'Дія');
            labelHtml = '<strong>' + DG.Utils.escapeHtml(tappedUnit.name) + '</strong> • <span style="color:#9cf09c;">' + pv.hitChance + '%</span> • <span style="color:#f0c048;">' + DG.Utils.escapeHtml(dmgStr) + '</span> (' + pv.apCost + ' AP)';
            confirmText = '‡ Атакувати';
          } else {
            labelHtml = '<strong>' + DG.Utils.escapeHtml(tappedUnit.name) + '</strong>: <span style="color:#e68a7c;">' + DG.Utils.escapeHtml((pv && pv.reason) || 'Поза досяжністю') + '</span>';
            canDo = false;
          }
        } else if (battle.siegeGate && !battle.siegeGate.breached && hx.col === battle.siegeGate.col && hx.row === battle.siegeGate.row) {
          labelHtml = '<strong>Брама замку</strong> (' + battle.siegeGate.hp + '/' + battle.siegeGate.maxHp + ') — Штурм';
          confirmText = '‡ Бити браму';
        } else if (battle.selectedSkillKey) {
          var skInf = DG.Combat.getSkillInfo ? DG.Combat.getSkillInfo(battle, sel, battle.selectedSkillKey) : null;
          labelHtml = '<strong>' + DG.Utils.escapeHtml((skInf && skInf.name) || 'Навичка') + '</strong> на обраний гекс';
          confirmText = '✓ Застосувати';
        } else if (!tappedUnit) {
          var reach = DG.Combat.getReachableHexes ? DG.Combat.getReachableHexes(battle, sel) : null;
          var rKey = hx.col + ',' + hx.row;
          var rInfo = reach && reach[rKey];
          if (rInfo) {
            var zocTxt = (DG.Combat.doesMoveTriggerZoC && DG.Combat.doesMoveTriggerZoC(battle, sel, hx.col, hx.row))
              ? ' • <span style="color:#ff9b42;">◆ ЗоК!</span>'
              : '';
            labelHtml = 'Переміщення: <strong>' + rInfo.apCost + ' AP</strong> • +' + rInfo.fatCost + ' Вт.' + zocTxt;
            confirmText = '✓ Іти сюди';
          } else {
            var ter = DG.Combat.getHexTerrain ? DG.Combat.getHexTerrain(battle, hx.col, hx.row) : { name: 'Гекс', passable: false };
            labelHtml = DG.Utils.escapeHtml(ter.name) + ' — <span style="color:#e68a7c;">недосяжно за цей хід</span>';
            canDo = false;
          }
        } else {
          clearTouchPendingAction();
          return;
        }
        battle._touchPendingHex = { col: hx.col, row: hx.row };
        bar.innerHTML =
          '<div class="ctcb-info">' + labelHtml + '</div>' +
          '<div class="ctcb-actions">' +
            (canDo ? '<button id="btn-touch-confirm-action" class="btn-parchment ctcb-confirm" type="button">' + confirmText + '</button>' : '') +
            '<button id="btn-touch-cancel-action" class="btn-iron ctcb-cancel" type="button" title="Скасувати вибір">✕</button>' +
          '</div>';
        bar.classList.remove('hidden');
        var bConf = byId('btn-touch-confirm-action');
        if (bConf) bConf.onclick = function () {
          var pending = battle._touchPendingHex;
          clearTouchPendingAction();
          if (pending) executeCombatHexAction(pending);
        };
        var bCanc = byId('btn-touch-cancel-action');
        if (bCanc) bCanc.onclick = function () {
          clearTouchPendingAction();
          DG.Combat.setHoverHex(null);
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        };
      }

      if (!battle._touchPendingHex) {
        var existingConfirmBar = byId('combat-touch-confirm-bar');
        if (existingConfirmBar) existingConfirmBar.classList.add('hidden');
      }

      cCanvas._combatCtx = {
        sel: sel,
        isPlayerTurn: isPlayerTurn,
        eventToHex: eventToHex,
        updatePreview: updateCombatHexPreview,
        executeAction: executeCombatHexAction,
        showTouchConfirm: showTouchConfirmBar,
        clearTouchConfirm: clearTouchPendingAction
      };

      if (!cCanvas._combatBound) {
        cCanvas._combatBound = true;
        var camDrag = { down: false, dragged: false, startX: 0, startY: 0, lastX: 0, lastY: 0 };
        var lastCombatTouchMs = 0;
        var combatTouch = { mode: null, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: false, pinchDist: 0, pinchMidX: 0, pinchMidY: 0 };

        cCanvas.onmousedown = function (e) {
          if (Date.now() - lastCombatTouchMs < 450) return;
          if (e.button === 0 || e.button === 1 || e.button === 2) {
            camDrag = { down: true, dragged: false, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY };
          }
        };
        cCanvas.onmouseup = function () {
          camDrag.down = false;
          cCanvas.classList.remove('dragging');
        };
        cCanvas.addEventListener('wheel', function (e) {
          e.preventDefault();
          if (!DG.Combat.zoomBattleCamera || !DG.Combat.screenToWorld) return;
          var wPt = DG.Combat.screenToWorld(cCanvas, battle, e.clientX, e.clientY);
          DG.Combat.zoomBattleCamera(battle, e.deltaY < 0 ? 1.12 : 0.89, wPt.screenX, wPt.screenY, cCanvas.width, cCanvas.height);
          var cBtn = byId('btn-c-cam-reset');
          if (cBtn && battle.camera) cBtn.textContent = Math.round(battle.camera.zoom * 100) + '%';
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        }, { passive: false });

        cCanvas.onmousemove = function (e) {
          if (camDrag.down && (e.buttons & 7) === 0) {
            camDrag.down = false;
            cCanvas.classList.remove('dragging');
          }
          if (camDrag.down) {
            var movedD = Math.hypot(e.clientX - camDrag.startX, e.clientY - camDrag.startY);
            if (movedD > 6) camDrag.dragged = true;
            if (camDrag.dragged && DG.Combat.panBattleCamera) {
              cCanvas.classList.add('dragging');
              var rectD = cCanvas.getBoundingClientRect();
              var sx = (e.clientX - camDrag.lastX) * (cCanvas.width / Math.max(1, rectD.width));
              var sy = (e.clientY - camDrag.lastY) * (cCanvas.height / Math.max(1, rectD.height));
              camDrag.lastX = e.clientX;
              camDrag.lastY = e.clientY;
              DG.Combat.panBattleCamera(battle, sx, sy, cCanvas.width, cCanvas.height);
              DG.Combat.renderBattleCanvas(cCanvas, battle);
              var tipHide = byId('combat-enemy-tooltip');
              if (tipHide) tipHide.classList.add('hidden');
              return;
            }
          }
          var cRef = cCanvas._combatCtx;
          if (!cRef) return;
          var hx = cRef.eventToHex(e);
          DG.Combat.setHoverHex(hx);
          DG.Combat.renderBattleCanvas(cCanvas, battle);
          cRef.updatePreview(hx, e.clientX, e.clientY, false);
        };

        cCanvas.onmouseleave = function () {
          camDrag.down = false;
          cCanvas.classList.remove('dragging');
          DG.Combat.setHoverHex(null);
          var tipBox = byId('combat-enemy-tooltip');
          if (tipBox) tipBox.classList.add('hidden');
        };

        cCanvas.oncontextmenu = function (e) {
          e.preventDefault();
          if (camDrag.dragged) {
            camDrag.dragged = false;
            return;
          }
          if (battle && battle.selectedSkillKey) {
            battle.selectedSkillKey = null;
            renderCombatUI();
          }
        };

        cCanvas.onclick = function (e) {
          if (Date.now() - lastCombatTouchMs < 450) return;
          if (camDrag.dragged) {
            camDrag.dragged = false;
            return;
          }
          var cRef = cCanvas._combatCtx;
          if (!cRef || !cRef.isPlayerTurn || battle.status !== 'active' || !cRef.sel) return;
          cRef.executeAction(cRef.eventToHex(e));
        };

        cCanvas.addEventListener('touchstart', function (e) {
          if (e.cancelable) e.preventDefault();
          if (e.touches.length === 1) {
            var t = e.touches[0];
            combatTouch = {
              mode: 'pan',
              startX: t.clientX,
              startY: t.clientY,
              lastX: t.clientX,
              lastY: t.clientY,
              moved: false,
              pinchDist: 0,
              pinchMidX: 0,
              pinchMidY: 0
            };
          } else if (e.touches.length >= 2) {
            var t0 = e.touches[0];
            var t1 = e.touches[1];
            combatTouch = {
              mode: 'pinch',
              startX: 0,
              startY: 0,
              lastX: 0,
              lastY: 0,
              moved: true,
              pinchDist: Math.max(1, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)),
              pinchMidX: (t0.clientX + t1.clientX) * 0.5,
              pinchMidY: (t0.clientY + t1.clientY) * 0.5
            };
          }
        }, { passive: false });

        cCanvas.addEventListener('touchmove', function (e) {
          if (!combatTouch.mode) return;
          if (e.cancelable) e.preventDefault();
          var rectT = cCanvas.getBoundingClientRect();
          if (combatTouch.mode === 'pinch' && e.touches.length >= 2) {
            var t0 = e.touches[0];
            var t1 = e.touches[1];
            var newDist = Math.max(1, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
            var midX = (t0.clientX + t1.clientX) * 0.5;
            var midY = (t0.clientY + t1.clientY) * 0.5;
            if (DG.Combat.panBattleCamera) {
              var psx = (midX - combatTouch.pinchMidX) * (cCanvas.width / Math.max(1, rectT.width));
              var psy = (midY - combatTouch.pinchMidY) * (cCanvas.height / Math.max(1, rectT.height));
              DG.Combat.panBattleCamera(battle, psx, psy, cCanvas.width, cCanvas.height);
            }
            if (DG.Combat.zoomBattleCamera && DG.Combat.screenToWorld) {
              var wPt = DG.Combat.screenToWorld(cCanvas, battle, midX, midY);
              DG.Combat.zoomBattleCamera(battle, newDist / Math.max(1, combatTouch.pinchDist), wPt.screenX, wPt.screenY, cCanvas.width, cCanvas.height);
              var cBtnP = byId('btn-c-cam-reset');
              if (cBtnP && battle.camera) cBtnP.textContent = Math.round(battle.camera.zoom * 100) + '%';
            }
            combatTouch.pinchDist = newDist;
            combatTouch.pinchMidX = midX;
            combatTouch.pinchMidY = midY;
            DG.Combat.renderBattleCanvas(cCanvas, battle);
            var tipHideP = byId('combat-enemy-tooltip');
            if (tipHideP) tipHideP.classList.add('hidden');
            return;
          }
          if (combatTouch.mode === 'pan' && e.touches.length === 1) {
            var t = e.touches[0];
            if (Math.hypot(t.clientX - combatTouch.startX, t.clientY - combatTouch.startY) > 8) {
              combatTouch.moved = true;
            }
            if (combatTouch.moved && DG.Combat.panBattleCamera) {
              var sx = (t.clientX - combatTouch.lastX) * (cCanvas.width / Math.max(1, rectT.width));
              var sy = (t.clientY - combatTouch.lastY) * (cCanvas.height / Math.max(1, rectT.height));
              combatTouch.lastX = t.clientX;
              combatTouch.lastY = t.clientY;
              DG.Combat.panBattleCamera(battle, sx, sy, cCanvas.width, cCanvas.height);
              DG.Combat.renderBattleCanvas(cCanvas, battle);
              var tipHideT = byId('combat-enemy-tooltip');
              if (tipHideT) tipHideT.classList.add('hidden');
            }
          }
        }, { passive: false });

        cCanvas.addEventListener('touchend', function (e) {
          lastCombatTouchMs = Date.now();
          var cRef = cCanvas._combatCtx;
          if (e.touches.length === 0) {
            if (cRef && combatTouch.mode === 'pan' && !combatTouch.moved && cRef.isPlayerTurn && battle.status === 'active' && cRef.sel) {
              var t = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : { clientX: combatTouch.startX, clientY: combatTouch.startY };
              var hx = cRef.eventToHex(t);
              if (hx) {
                DG.Combat.setHoverHex(hx);
                DG.Combat.renderBattleCanvas(cCanvas, battle);
                var samePending = battle._touchPendingHex && battle._touchPendingHex.col === hx.col && battle._touchPendingHex.row === hx.row;
                if (samePending) {
                  if (cRef.clearTouchConfirm) cRef.clearTouchConfirm();
                  cRef.executeAction(hx);
                } else {
                  cRef.updatePreview(hx, t.clientX, t.clientY, true);
                  if (cRef.showTouchConfirm) cRef.showTouchConfirm(hx);
                }
              }
            }
            combatTouch.mode = null;
            combatTouch.moved = false;
          } else if (e.touches.length === 1) {
            var tRem = e.touches[0];
            combatTouch = {
              mode: 'pan',
              startX: tRem.clientX,
              startY: tRem.clientY,
              lastX: tRem.clientX,
              lastY: tRem.clientY,
              moved: true,
              pinchDist: 0,
              pinchMidX: 0,
              pinchMidY: 0
            };
          }
        }, { passive: false });

        cCanvas.addEventListener('touchcancel', function () {
          combatTouch.mode = null;
          combatTouch.moved = false;
        }, { passive: false });
      }

      content.querySelectorAll('.bb-sq-skill[data-hotkey]').forEach(function (btn) {
        var hk = Number(btn.getAttribute('data-hotkey'));
        var skMeta = skills.find(function (s) { return s.hotkey === hk; });
        btn.onmouseenter = function () {
          var pv = byId('combat-hover-preview');
          if (pv && skMeta) {
            pv.innerHTML = '<b>[' + skMeta.hotkey + '] ' + DG.Utils.escapeHtml(skMeta.name) + '</b> • Вартість: <b>' + skMeta.apCost + ' AP • +' + skMeta.fatCost + ' Втоми</b> — ' + DG.Utils.escapeHtml(skMeta.desc);
          }
        };
        btn.onmouseleave = function () {
          var pv = byId('combat-hover-preview');
          if (pv) pv.innerHTML = defaultHudHint;
        };
        btn.onclick = function () {
          if (!sel || !isPlayerTurn) return;
          DG.Combat.activateSkillSlot(state, battle, sel, hk);
          renderCombatUI();
        };
      });

      [['btn-c-wait', '[W] Почекати — відкласти хід бійця на кінець раунду'],
       ['btn-c-endturn', '[SPC] Завершити хід — передати хід наступному бійцю'],
       ['btn-c-toggle-bars', '[ALT / TAB] Показати або сховати HP та броню всіх бійців'],
       ['btn-c-cancel-skill', '[ESC] Скасувати обрану навичку'],
       ['btn-c-retreat', '[R] Відступити з бою']].forEach(function (pair) {
        var el = byId(pair[0]);
        if (!el) return;
        el.onmouseenter = function () {
          var pv = byId('combat-hover-preview');
          if (pv) pv.textContent = pair[1];
        };
        el.onmouseleave = function () {
          var pv = byId('combat-hover-preview');
          if (pv) pv.innerHTML = defaultHudHint;
        };
      });

      var bBars = byId('btn-c-bars');
      if (bBars) bBars.onclick = function () {
        battle.showAllBars = !battle.showAllBars;
        renderCombatUI();
      };

      content.querySelectorAll('.bb-c-speed-btn[data-cspeed]').forEach(function (sBtn) {
        sBtn.onclick = function () {
          var mult = Number(sBtn.getAttribute('data-cspeed')) || 1;
          if (DG.Combat && DG.Combat.setCombatSpeed) DG.Combat.setCombatSpeed(mult);
          renderCombatUI();
        };
      });

      var bZoomIn = byId('btn-c-zoom-in');
      if (bZoomIn) bZoomIn.onclick = function () {
        if (DG.Combat.zoomBattleCamera) {
          DG.Combat.zoomBattleCamera(battle, 1.15, null, null, cCanvas.width, cCanvas.height);
          if (camPctRefresh && battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        }
      };
      var bZoomOut = byId('btn-c-zoom-out');
      if (bZoomOut) bZoomOut.onclick = function () {
        if (DG.Combat.zoomBattleCamera) {
          DG.Combat.zoomBattleCamera(battle, 0.87, null, null, cCanvas.width, cCanvas.height);
          if (camPctRefresh && battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        }
      };
      if (camPctRefresh) camPctRefresh.onclick = function () {
        if (DG.Combat.resetBattleCamera) {
          DG.Combat.resetBattleCamera(battle, cCanvas.width, cCanvas.height);
          if (battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        }
      };
      var bCamFocus = byId('btn-c-cam-focus');
      if (bCamFocus) bCamFocus.onclick = function () {
        if (sel && DG.Combat.focusCameraOnUnit) {
          DG.Combat.focusCameraOnUnit(battle, sel, cCanvas.width, cCanvas.height);
          DG.Combat.renderBattleCanvas(cCanvas, battle);
        }
      };
      var bHudToggle = byId('btn-c-hud-toggle');
      if (bHudToggle) bHudToggle.onclick = function () {
        battle.compactHud = !battle.compactHud;
        renderCombatUI();
      };

      var bAltBars = byId('btn-c-toggle-bars');
      if (bAltBars) bAltBars.onclick = function () {
        battle.showAllBars = !battle.showAllBars;
        renderCombatUI();
      };

      var bEscCancel = byId('btn-c-cancel-skill');
      if (bEscCancel) bEscCancel.onclick = function () {
        if (battle.selectedSkillKey) {
          battle.selectedSkillKey = null;
          DG.Utils.showToast('Атаку скасовано.');
        }
        renderCombatUI();
      };

      var bWait = byId('btn-c-wait');
      if (bWait) bWait.onclick = function () {
        battle.selectedSkillKey = null;
        DG.Combat.waitUnitTurn(state, battle, renderCombatUI);
        renderCombatUI();
      };

      var bEnd = byId('btn-c-endturn');
      if (bEnd) bEnd.onclick = function () {
        battle.selectedSkillKey = null;
        DG.Combat.endPlayerTurn(state, battle, renderCombatUI);
      };

      var bAuto = byId('btn-c-auto');
      if (bAuto) bAuto.onclick = function () {
        if (DG.Combat && DG.Combat.toggleAutoBattle) {
          var isOn = DG.Combat.toggleAutoBattle(state, battle, renderCombatUI, false);
          DG.Utils.showToast(isOn ? 'Авто-бій увімкнено. Натисніть ще раз, щоб повернути керування.' : 'Авто-бій вимкнено.');
        }
      };
      var bMobileAuto = byId('btn-c-mobile-auto');
      if (bMobileAuto) bMobileAuto.onclick = function () {
        if (DG.Combat && DG.Combat.toggleAutoBattle) {
          var isOn = DG.Combat.toggleAutoBattle(state, battle, renderCombatUI, false);
          DG.Utils.showToast(isOn ? 'Авто-бій увімкнено.' : 'Авто-бій вимкнено.');
        }
      };

      var bMobileTools = byId('btn-c-mobile-tools');
      if (bMobileTools) bMobileTools.onclick = function () {
        battle._mobileToolsOpen = !battle._mobileToolsOpen;
        var dr = byId('bb-combat-tools-drawer');
        if (dr) dr.classList.toggle('open', battle._mobileToolsOpen);
        bMobileTools.classList.toggle('active-skill', battle._mobileToolsOpen);
      };

      var bMobileRetreat = byId('btn-c-mobile-retreat');
      if (bMobileRetreat) bMobileRetreat.onclick = function () {
        battle._mobileToolsOpen = false;
        openCombatPauseMenu(state, battle, renderCombatUI);
      };

      var bRetreat = byId('btn-c-retreat');
      if (bRetreat) bRetreat.onclick = function () {
        battle._mobileToolsOpen = false;
        openCombatPauseMenu(state, battle, renderCombatUI);
      };
    };

    activeCombatRenderFn = renderCombatUI;
    if (DG.Audio) {
      if (DG.Audio.sync) DG.Audio.sync(state, 'combat');
      else DG.Audio.setMusicMode('battle');
    }
    battle = DG.Combat.startBattle(state, encounter, function () {
      DG.Storage.saveGame(state);
      renderAll(state);
      renderCombatUI();
    }, renderCombatUI);

    openModal('combat-modal');
    renderCombatUI();
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(function () {
        var cc = byId('combat-canvas');
        var ab = DG.Combat && DG.Combat.getActiveBattle ? DG.Combat.getActiveBattle() : battle;
        if (cc && ab) DG.Combat.renderBattleCanvas(cc, ab);
      });
    }
    if (typeof window !== 'undefined' && !openCombatModal._resizeBound) {
      openCombatModal._resizeBound = true;
      var syncCombatViewport = function () {
        var cm = byId('combat-modal');
        if (!cm || cm.classList.contains('hidden')) return;
        var cc = byId('combat-canvas');
        var ab = DG.Combat && DG.Combat.getActiveBattle ? DG.Combat.getActiveBattle() : null;
        if (cc && ab && DG.Combat.renderBattleCanvas) {
          DG.Combat.renderBattleCanvas(cc, ab);
        }
      };
      window.addEventListener('resize', syncCombatViewport);
      window.addEventListener('orientationchange', function () {
        setTimeout(syncCombatViewport, 80);
      });
    }
  }

  function getEncounterEscapeChance(state, target) {
    var avgInit = 100;
    if (state && Array.isArray(state.roster) && state.roster.length) {
      var sum = state.roster.reduce(function (acc, f) { return acc + (f.initiative || 95); }, 0);
      avgInit = sum / state.roster.length;
    }
    var tierPen = ((target && target.tier) || 1) * 9;
    return DG.Utils.clamp(Math.round(58 + (avgInit - 95) * 1.1 - tierPen), 35, 92);
  }

  function openEncounterModal(state, target) {
    if (!state || !target) return;
    var content = byId('event-modal-content');
    var lord = state.characters[state.dynasty.currentLordId];
    var eff = DG.Dynasty.getEffectiveStats(lord);
    var house = target.houseId ? state.houses.find(function (h) { return h.id === target.houseId; }) : null;
    var shieldUrl = house ? DG.Heraldry.renderShieldToDataURL(house.heraldry, 48) : '';

    var playerPower = Math.max(1, Math.floor((state.roster || []).length / 2));
    var tTier = target.tier || 1;
    var diffLabel = tTier > playerPower + 1 ? 'Смертельна загроза' : (tTier > playerPower ? 'Небезпечний ворог' : (tTier === playerPower ? 'Рівні сили' : 'Слабкіший загін'));

    var isHuman = target.category === 'human' && !target.isCrisis && target.kind !== 'orc_camp' && target.kind !== 'graveyard' && target.kind !== 'lair';
    var isBanditHuman = isHuman && (target.kind === 'bandit_scout' || target.kind === 'bandit_raider' || target.kind === 'bandit_patrol' || target.kind === 'bandit_camp');
    var isFeudOrWar = house && (house.isFeud || house.relation < -35 || (state.realmDiplomacy && state.realmDiplomacy.status === 'WAR' && state.houses.find(function (h) { return h.isPlayer; }).kingdomId && state.houses.find(function (h) { return h.isPlayer; }).kingdomId !== house.kingdomId));

    var launchPayload = {
      kind: target.kind === 'noble_patrol' ? 'house_patrol' : (target.crisisKind || target.kind),
      title: target.name,
      tier: tTier,
      roamingId: target.isPoi ? null : target.id,
      poiId: target.poiId || (target.isPoi ? target.id : null),
      enemyHouseId: target.houseId || null,
      bountyContractHouseId: target.bountyContractHouseId || null,
      captainLevel: target.captainLevel || null,
      uniquePerk: target.uniquePerk || null,
      commanderName: target.commanderName,
      heraldryColor: target.heraldryColor || '#5e1f1f',
      cargoGold: target.cargoGold || 0,
      cargoFood: target.cargoFood || 0,
      isCrisis: Boolean(target.isCrisis)
    };

    var dlg = (DG.Events && DG.Events.buildEncounterDialogue) ? DG.Events.buildEncounterDialogue(state, target) : null;
    var desc = dlg ? dlg.greeting : '';
    var buttonsHtml = '';

    if (isHuman && dlg && dlg.options && dlg.options.length) {
      buttonsHtml = dlg.options.map(function (opt) {
        return '<button class="' + (opt.btnClass || 'btn-iron') + ' enc-dlg-opt" data-opt-kind="' + DG.Utils.escapeHtml(opt.kind) + '" data-opt-cost="' + (opt.goldCost || 0) + '" ' + (opt.disabled ? 'disabled' : '') + ' style="text-align:left;">' +
          DG.Utils.escapeHtml(opt.label) +
        '</button>';
      }).join('');
    } else if (isHuman) {
      var canTrade = !target.hostile && !isBanditHuman && !isFeudOrWar && (target.kind === 'trade_caravan' || target.kind === 'supply_caravan' || target.kind === 'peasants' || target.kind === 'mercenaries');
      var maxActHire = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
      var maxResHire = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
      var canHire = target.kind === 'mercenaries' && !isFeudOrWar && (state.roster.length < maxActHire || (state.reserve || []).length < maxResHire);
      var bribeCost = 30 + tTier * 20;
      buttonsHtml =
        (canTrade ? '<button id="enc-trade-food" class="btn-parchment" ' + (state.resources.gold < 20 ? 'disabled' : '') + '>Купити провіант у дорозі (20 зол. → +40 їжі)</button>' : '') +
        (canHire ? '<button id="enc-hire-merc" class="btn-iron" ' + (state.resources.gold < 95 ? 'disabled' : '') + '>Найняти бійця з роти (95 зол.)</button>' : '') +
        (!isBanditHuman ? '<button id="enc-tribute" class="btn-iron">Вимагати данину / Погрожувати (Лідерство + Бій)</button>' : '') +
        ((isBanditHuman || isFeudOrWar) ? '<button id="enc-bribe" class="btn-iron" ' + (state.resources.gold < bribeCost ? 'disabled' : '') + '>Відкупитися золотом (' + bribeCost + ' зол.)</button>' : '') +
        (!isBanditHuman && !isFeudOrWar ? '<button id="enc-leave" class="btn-iron">Мирно розійтися</button>' : '') +
        (state.originId === 'cursed_knight' && tTier <= playerPower && !target.isCrisis ? '<button id="enc-terrify-surrender" class="btn-parchment">⚑ Внушити жах Проклятих Лат — здатися без бою!</button>' : '') +
        '<button id="enc-fight" class="btn-crimson">‡ Напасти! (Тактичний бій на гексах)</button>';
    } else {
      var escPct = getEncounterEscapeChance(state, target);
      buttonsHtml =
        (state.originId === 'cursed_knight' && tTier <= playerPower && !target.isCrisis ? '<button id="enc-terrify-surrender" class="btn-parchment">⚑ Внушити жах Проклятих Лат — змусити втекти!</button>' : '') +
        '<button id="enc-fight" class="btn-crimson">‡ Вступити в тактичний бій на гексах!</button>' +
        '<button id="enc-escape" class="btn-iron">▸ Спробувати відступити / втекти (Шанс: ' + escPct + '%)</button>';
    }

    var canAutoEnc = Boolean(DG.Combat && DG.Combat.canAutoResolve && DG.Combat.canAutoResolve(state, launchPayload));
    var autoBtnHtml = '';
    if (canAutoEnc) {
      var pPow = DG.Combat.estimatePartyPower(state);
      var ePow = Math.max(1, DG.Combat.estimateEncounterPower(launchPayload));
      var autoRatio = (pPow / ePow).toFixed(1);
      autoBtnHtml = '<button id="enc-auto-resolve" class="btn-parchment" style="border-color:#c99a3a;">✦ Швидка розправа (Автобій — перевага ×' + autoRatio + ')</button>';
    }

    var loadSaveBtnHtml = !state.ironman
      ? '<button id="enc-load-save" class="btn-iron" style="border-color:#8a7248;">§ Завантажити попереднє збереження</button>'
      : '';

    content.innerHTML =
      renderEventBannerHtml('road', target.id || target.kind || target.name) +
      '<div class="parchment-header">' +
        (shieldUrl ? '<img src="' + shieldUrl + '" alt="" style="width:48px;height:56px;" />' : '') +
        '<div>' +
          '<h2>Зустріч: ' + DG.Utils.escapeHtml(target.name) + '</h2>' +
          '<div class="parchment-subtitle">Оцінка сили: <strong>' + diffLabel + '</strong> (Рівень ' + tTier + ')</div>' +
        '</div>' +
      '</div>' +
      '<p style="font-size:14.5px;line-height:1.5;margin-bottom:14px;">' + DG.Utils.escapeHtml(desc) + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + autoBtnHtml + buttonsHtml + loadSaveBtnHtml + '</div>';

    var postEncCd = (DG.World && DG.World.AMBUSH_TUNING && DG.World.AMBUSH_TUNING.postEncounterCooldownSec) || 10;
    var postIgnSec = (DG.World && DG.World.AMBUSH_TUNING && DG.World.AMBUSH_TUNING.postEncounterIgnoreSec) || 28;
    content.querySelectorAll('.enc-dlg-opt').forEach(function (btn) {
      btn.onclick = function () {
        var oKind = btn.getAttribute('data-opt-kind');
        var oCost = Number(btn.getAttribute('data-opt-cost') || 0);
        if (oKind === 'fight') {
          closeModal('event-modal');
          DG.Main.launchCombat(launchPayload);
        } else if (oKind === 'duel') {
          closeModal('event-modal');
          DG.Main.launchCombat({
            kind: 'mercenary_duel',
            title: 'Дуель честі: ' + target.name,
            tier: Math.max(2, tTier),
            roamingId: target.isPoi ? null : target.id,
            rewardGold: 110,
            rewardFood: 15
          });
        } else if (oKind === 'leave') {
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          closeModal('event-modal');
          DG.Utils.showToast('Ви обмінялися вітаннями та рушили далі.');
        } else if (oKind === 'trade') {
          if (state.resources.gold < 20) return;
          state.resources.gold -= 20;
          var gained = DG.World.addFood(state, 40);
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Dynasty.addEventLog(state, 'Придбано +' + gained + ' їжі у «' + target.name + '».', 'good');
          closeModal('event-modal');
          renderAll(state);
          DG.Utils.showToast('Куплено +' + gained + ' їжі за 20 золота!');
        } else if (oKind === 'escort') {
          var pay = 25 + tTier * 15;
          state.resources.gold += pay;
          state.resources.fame += 6;
          if (house && !house.isPlayer) house.relation = DG.Utils.clamp(house.relation + 4, -100, 100);
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Dynasty.addEventLog(state, 'Супроводили караван «' + target.name + '» (+' + pay + ' зол., +6 Слави).', 'good');
          closeModal('event-modal');
          renderAll(state);
          DG.Utils.showToast('Плата за охорону: +' + pay + ' зол.');
        } else if (oKind === 'contraband') {
          var fine = 35 + tTier * 15;
          state.resources.gold += fine;
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Dynasty.addEventLog(state, 'Хитрощами викрито контрабанду в обозі (+' + fine + ' зол. штрафу)!', 'dynasty');
          closeModal('event-modal');
          renderAll(state);
          DG.Utils.showToast('Штраф стягнено: +' + fine + ' зол.');
        } else if (oKind === 'rumors') {
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          var hideout = (state.world.pois || []).find(function (p) { return p.type === 'lair' || p.type === 'orc_camp' || p.type === 'bandit_camp'; });
          var activeWar = state.aiDiplomacy && state.aiDiplomacy.wars && state.aiDiplomacy.wars[0];
          var msgR = hideout
            ? ('Найманці вказали лігво: «' + hideout.name + '» (коорд. ' + hideout.x + ', ' + hideout.y + ').')
            : (activeWar ? 'На півдні чи півночі триває феодальна війна за села!' : 'Навколо спокійно, окрім дрібних розбійників.');
          DG.Dynasty.addEventLog(state, 'Чутка від найманців: ' + msgR, 'normal');
          if (hideout && DG.Main && DG.Main.focusTile) DG.Main.focusTile(hideout.x, hideout.y);
          closeModal('event-modal');
          DG.Utils.showToast(msgR);
        } else if (oKind === 'hire') {
          var mCost = oCost > 0 ? oCost : 95;
          if (state.resources.gold < mCost) return;
          var mPool = DG.Roster.generateRecruitsForLocation('castle', Date.now(), 1);
          if (mPool.length) {
            mPool[0].hireCost = mCost;
            var hRes = DG.Roster.hireFighter(state, mPool[0]);
            DG.Utils.showToast(hRes.message);
            if (hRes.ok) {
              if (DG.Audio) DG.Audio.playSfx('coins');
              target.ignorePlayerTimer = postIgnSec;
              state.party.encounterCooldown = postEncCd;
              closeModal('event-modal');
              renderAll(state);
            }
          }
        } else if (oKind === 'aid') {
          var aidFood = DG.World.addFood(state, 14);
          if (house && !house.isPlayer) house.relation = DG.Utils.clamp(house.relation + 2, -100, 100);
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          DG.Dynasty.addEventLog(state, 'Союзна варта («' + target.name + '») поділилася припасами (+' + aidFood + ' їжі).', 'good');
          closeModal('event-modal');
          renderAll(state);
          DG.Utils.showToast('Отримано +' + aidFood + ' їжі від союзників!');
        } else if (oKind === 'talk_out') {
          var trBonus = (lord && lord.traits && (lord.traits.indexOf('eloquent') !== -1 || lord.traits.indexOf('cunning') !== -1)) ? 3 : 0;
          if (eff.intrigue + trBonus + Math.random() * 5 >= 8 + tTier) {
            target.ignorePlayerTimer = postIgnSec;
            state.party.encounterCooldown = postEncCd;
            DG.Dynasty.addEventLog(state, 'Ви переконливо забалакали варту («' + target.name + '») і уникли бою.', 'dynasty');
            closeModal('event-modal');
            DG.Utils.showToast('Дипломатичний маневр вдався!');
          } else {
            closeModal('event-modal');
            DG.Utils.showToast('Варта розкусила ваш обман — до бою!');
            DG.Main.launchCombat(launchPayload);
          }
        } else if (oKind === 'forged_writ') {
          var spSkill = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).spymasterSkill || 0) : 0;
          var trBonusW = (lord && lord.traits && (lord.traits.indexOf('eloquent') !== -1 || lord.traits.indexOf('cunning') !== -1)) ? 3 : 0;
          if (eff.intrigue + Math.floor(spSkill / 2) + trBonusW + Math.random() * 5 >= 10 + tTier * 2) {
            target.ignorePlayerTimer = postIgnSec;
            state.party.encounterCooldown = postEncCd;
            DG.Dynasty.addEventLog(state, '§ Підроблена охоронна грамота Ордену переконала Інквізицію («' + target.name + '»).', 'dynasty');
            closeModal('event-modal');
            renderAll(state);
            DG.Utils.showToast('Інквізиція пропустила загін за підробленою грамотою!');
          } else {
            closeModal('event-modal');
            DG.Utils.showToast('Мисливці розпізнали підробку печатки — до бою!');
            DG.Main.launchCombat(launchPayload);
          }
        } else if (oKind === 'hand_over_heretic') {
          var sacrificedName = null;
          if (Array.isArray(state.captives) && state.captives.length > 0) {
            var cap = state.captives.shift();
            sacrificedName = cap ? cap.name : 'полоненого';
          } else {
            var slaveTarget = (state.roster || []).concat(state.reserve || []).find(function (f) { return f && f.isSlave; });
            if (slaveTarget && DG.Roster && DG.Roster.dismissFighter) {
              sacrificedName = slaveTarget.name;
              DG.Roster.dismissFighter(state, slaveTarget.id);
            }
          }
          if (!sacrificedName) {
            DG.Utils.showToast('В обозі немає нікого, кого можна видати.');
            return;
          }
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          DG.Dynasty.addEventLog(state, '◆ Ви видали «' + sacrificedName + '» Інквізиції як єретика — погоня («' + target.name + '») відступила.', 'normal');
          closeModal('event-modal');
          renderAll(state);
          DG.Utils.showToast('Видано «' + sacrificedName + '» — Інквізиція вдоволена!');
        } else if (oKind === 'bribe') {
          if (state.resources.gold < oCost) return;
          state.resources.gold -= oCost;
          target.ignorePlayerTimer = postIgnSec;
          state.party.encounterCooldown = postEncCd;
          if (DG.Audio) DG.Audio.playSfx('coins');
          DG.Dynasty.addEventLog(state, 'Сплачено відкуп ' + oCost + ' золота (' + target.name + ').', 'normal');
          closeModal('event-modal');
          renderAll(state);
          if (target.kind === 'bounty_hunter') {
            var vBribeReport = {
              kind: 'bounty_hunter_bribe',
              title: 'Відкуп від Мисливців за Головами',
              winnerLabel: 'Золото замість крові',
              outcomeType: 'escalated',
              houseName: house ? house.name : 'Ворожий Дім',
              honorDelta: -5,
              relationAfter: house ? house.relation : null,
              rewardsText: 'Сплачено відкуп ' + oCost + ' золота',
              consequencesText: 'Найманці тимчасово відступили, однак Кровна Помста з Домом «' + (house ? house.name : 'Замовник') + '» не знята.'
            };
            state.resources.fame = Math.max(0, (state.resources.fame || 0) - 5);
            renderAll(state);
            openVendettaSummaryModal(state, vBribeReport);
          } else {
            DG.Utils.showToast('Ви відкупилися й уникнули крові.');
          }
        } else if (oKind === 'toll') {
          var intimBonus = (lord && lord.traits && (lord.traits.indexOf('cruel') !== -1 || lord.traits.indexOf('strong') !== -1 || lord.traits.indexOf('giant') !== -1)) ? 3 : 0;
          var check = eff.leadership + eff.combat * 0.6 + intimBonus + (state.resources.fame || 0) * 0.03 + Math.random() * 5;
          if (house && !house.isPlayer) {
            house.relation = DG.Utils.clamp(house.relation - 20, -100, 100);
            if (house.relation < -55 && !house.isKing) house.isFeud = true;
          }
          if (check >= 9 + tTier * 2) {
            var trib = 35 + tTier * 20;
            state.resources.gold += trib;
            state.resources.fame = Math.max(0, state.resources.fame - 5);
            target.ignorePlayerTimer = postIgnSec;
            state.party.encounterCooldown = postEncCd;
            if (DG.Audio) DG.Audio.playSfx('coins');
            DG.Dynasty.addEventLog(state, 'Ви силою змусили «' + target.name + '» сплатити ' + trib + ' золота мита!', 'normal');
            closeModal('event-modal');
            renderAll(state);
            DG.Utils.showToast('Отримано +' + trib + ' золота!');
          } else {
            closeModal('event-modal');
            DG.Utils.showToast('Вони відмовилися платити й оголили мечі!');
            DG.Main.launchCombat(launchPayload);
          }
        } else if (oKind === 'escape') {
          var chanceE = getEncounterEscapeChance(state, target);
          closeModal('event-modal');
          if (Math.random() * 100 < chanceE) {
            target.ignorePlayerTimer = postIgnSec;
            state.party.encounterCooldown = postEncCd;
            DG.Utils.showToast('Загін відірвався від погоні (' + chanceE + '%)!');
            DG.Dynasty.addEventLog(state, 'Вдалося відірватися від «' + target.name + '».', 'normal');
          } else {
            DG.Utils.showToast('Не вдалося втекти — до бою!');
            DG.Main.launchCombat(launchPayload);
          }
        }
      };
    });

    var bFight = byId('enc-fight');
    if (bFight) bFight.onclick = function () {
      closeModal('event-modal');
      DG.Main.launchCombat(launchPayload);
    };

    var bAutoRes = byId('enc-auto-resolve');
    if (bAutoRes) bAutoRes.onclick = function () {
      if (!DG.Combat || !DG.Combat.autoResolveEncounter) return;
      var sum = DG.Combat.autoResolveEncounter(state, launchPayload);
      if (!sum || !sum.ok) {
        DG.Utils.showToast((sum && sum.reason) || 'Автобій недоступний.');
        return;
      }
      if (DG.Audio) DG.Audio.playSfx('sword');
      closeModal('event-modal');
      renderAll(state);
      flashSaved();
      openAutoResolveSummaryModal(state, sum);
    };

    var bEncLoadSave = byId('enc-load-save');
    if (bEncLoadSave) bEncLoadSave.onclick = function () {
      openSaveManagerModal(state, function (loaded) {
        closeModal('event-modal');
        if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(loaded);
      });
    };

    var bTerrify = byId('enc-terrify-surrender');
    if (bTerrify) bTerrify.onclick = function () {
      var terrGold = 35 + tTier * 20;
      state.resources.gold += terrGold;
      state.resources.fame += 10;
      if (!target.isPoi && state.world && Array.isArray(state.world.roamingParties)) {
        state.world.roamingParties = state.world.roamingParties.filter(function (rp) { return rp.id !== target.id; });
      } else {
        target.ignorePlayerTimer = 25;
      }
      if (!target.isPoi && state.activeContract && state.activeContract.kind === 'hunt_party' && state.activeContract.targetRoamingId === target.id) {
        var ctrT = state.activeContract;
        state.resources.gold += ctrT.rewardGold || 95;
        state.resources.fame += 6;
        var empT = (state.houses || []).find(function (h) { return h.id === ctrT.employerHouseId; });
        if (empT && !empT.isPlayer) empT.relation = DG.Utils.clamp((empT.relation || 0) + 10, -100, 100);
        DG.Dynasty.addEventLog(state, '§ Контракт «' + ctrT.title + '» виконано (ворог розбігся у жаху): +' + (ctrT.rewardGold || 95) + ' зол.!', 'dynasty');
        if (DG.World && DG.World.markContractCompleted) DG.World.markContractCompleted(state, ctrT);
        state.activeContract = null;
      }
      state.party.encounterCooldown = 4;
      if (DG.Audio) DG.Audio.playSfx('coins');
      DG.Dynasty.addEventLog(state, '⚑ Вороги («' + target.name + '») жахнулися Проклятих Лат і втекли без бою, кинувши +' + terrGold + ' зол.!', 'good');
      closeModal('event-modal');
      renderAll(state);
      DG.Utils.showToast('Ворог утік від жаху (+' + terrGold + ' зол.)!');
    };

    var bLeave = byId('enc-leave');
    if (bLeave) bLeave.onclick = function () {
      target.ignorePlayerTimer = 18;
      state.party.encounterCooldown = 4;
      closeModal('event-modal');
      DG.Utils.showToast('Ви обмінялися вітаннями та рушили далі.');
    };

    var bBribe = byId('enc-bribe');
    if (bBribe) bBribe.onclick = function () {
      var bribeCost = 30 + tTier * 20;
      if (state.resources.gold < bribeCost) return;
      state.resources.gold -= bribeCost;
      target.ignorePlayerTimer = 20;
      state.party.encounterCooldown = 5;
      if (DG.Audio) DG.Audio.playSfx('coins');
      DG.Dynasty.addEventLog(state, 'Сплачено відкуп ' + bribeCost + ' золота (' + target.name + ').', 'normal');
      closeModal('event-modal');
      renderAll(state);
      DG.Utils.showToast('Ви відкупилися й уникнули крові.');
    };

    var bTrade = byId('enc-trade-food');
    if (bTrade) bTrade.onclick = function () {
      if (state.resources.gold < 20) return;
      state.resources.gold -= 20;
      var gained = DG.World.addFood(state, 40);
      target.ignorePlayerTimer = 18;
      state.party.encounterCooldown = 4;
      if (DG.Audio) DG.Audio.playSfx('coins');
      DG.Dynasty.addEventLog(state, 'Придбано +' + gained + ' їжі у «' + target.name + '».', 'good');
      closeModal('event-modal');
      renderAll(state);
      DG.Utils.showToast('Куплено +' + gained + ' їжі за 20 золота!');
    };

    var bHire = byId('enc-hire-merc');
    if (bHire) bHire.onclick = function () {
      if (state.resources.gold < 95) return;
      var pool = DG.Roster.generateRecruitsForLocation('castle', Date.now(), 1);
      if (pool.length) {
        pool[0].hireCost = 95;
        var res = DG.Roster.hireFighter(state, pool[0]);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          if (DG.Audio) DG.Audio.playSfx('coins');
          target.ignorePlayerTimer = 18;
          state.party.encounterCooldown = 4;
          closeModal('event-modal');
          renderAll(state);
        }
      }
    };

    var bTribute = byId('enc-tribute');
    if (bTribute) bTribute.onclick = function () {
      var check = eff.leadership + eff.combat * 0.6 + (state.resources.fame || 0) * 0.03 + Math.random() * 5;
      if (house && !house.isPlayer) {
        house.relation = DG.Utils.clamp(house.relation - 20, -100, 100);
        if (house.relation < -55 && !house.isKing) house.isFeud = true;
      }
      if (check >= 9 + tTier * 2) {
        var trib = 35 + tTier * 20;
        state.resources.gold += trib;
        state.resources.fame = Math.max(0, state.resources.fame - 5);
        target.ignorePlayerTimer = 20;
        state.party.encounterCooldown = 5;
        if (DG.Audio) DG.Audio.playSfx('coins');
        DG.Dynasty.addEventLog(state, 'Ви силою змусили «' + target.name + '» сплатити ' + trib + ' золота данини!', 'normal');
        closeModal('event-modal');
        renderAll(state);
        DG.Utils.showToast('Отримано +' + trib + ' золота данини!');
      } else {
        closeModal('event-modal');
        DG.Utils.showToast('Вони відмовилися платити й оголили мечі!');
        DG.Main.launchCombat(launchPayload);
      }
    };

    var bEscape = byId('enc-escape');
    if (bEscape) bEscape.onclick = function () {
      var pct = getEncounterEscapeChance(state, target);
      if (Math.random() * 100 <= pct) {
        target.ignorePlayerTimer = 18;
        state.party.encounterCooldown = 5;
        closeModal('event-modal');
        DG.Dynasty.addEventLog(state, 'Загін майстерно відірвався від ворога («' + target.name + '»).', 'normal');
        DG.Utils.showToast('Вам вдалося успішно відступити!');
      } else {
        closeModal('event-modal');
        DG.Utils.showToast('Ворог наздогнав ар\'єргард — до бою!');
        DG.Main.launchCombat(launchPayload);
      }
    };

    openModal('event-modal');
  }

  function openStrongholdModal(state, activeBaseTab) {
    if (!state) return;
    if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
    var home = DG.Stronghold && DG.Stronghold.getPlayerHomeCastle ? DG.Stronghold.getPlayerHomeCastle(state) : null;
    if (home) {
      openCastleModal(state, home, 'stronghold');
      return;
    }

    var container = byId('castle-modal-content');
    var lord = state.characters[state.dynasty.currentLordId];
    var prisList = state.dungeon || [];
    var outpost = DG.Stronghold && DG.Stronghold.getPlayerOutpost ? DG.Stronghold.getPlayerOutpost(state) : null;
    var buildCost = (DG.Stronghold && DG.Stronghold.CASTLE_FOUND_COST) || 10000;
    var outpostCost = (DG.Stronghold && DG.Stronghold.OUTPOST_FOUND_COST) || 1500;
    var outpostFood = (DG.Stronghold && DG.Stronghold.OUTPOST_FOUND_FOOD) || 60;
    var upgCost = (DG.Stronghold && DG.Stronghold.OUTPOST_UPGRADE_TO_CASTLE_COST) || 7500;
    var stashCap = (DG.Stronghold && DG.Stronghold.OUTPOST_STASH_CAPACITY) || 24;
    var canFound = (state.resources.gold || 0) >= buildCost;
    var futProf = (DG.Stronghold && DG.Stronghold.getBaseProfile) ? DG.Stronghold.getBaseProfile(state) : { id: 'castle', icon: '♜', name: 'Родовий Замок', subtitle: 'Твердиня роду' };
    var baseArtSrc = (DG.Assets && typeof DG.Assets.getBaseArtSrc === 'function') ? DG.Assets.getBaseArtSrc(futProf.id) : null;
    var baseHeaderArtHtml = baseArtSrc
      ? '<img src="' + baseArtSrc + '" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:6px;background:rgba(15,12,10,0.6);padding:4px;" />'
      : '<div class="stronghold-glyph-emblem" aria-hidden="true">' + (futProf.icon || '♜') + '</div>';

    var prisonHtml = prisList.length
      ? '<div class="parchment-card" style="margin-top:12px;"><h3>◆ Полонені під охороною загону (' + prisList.length + ')</h3>' +
          prisList.map(function (pr) {
            var ransomEst = Math.round((pr.ransomGold || 160) * 1.35 * (1 + ((lord && lord.ransomBonus) || 0)));
            return '<div class="dungeon-card">' +
              '<div><strong>' + DG.Utils.escapeHtml(pr.name) + '</strong> • Дім «' + DG.Utils.escapeHtml(pr.houseName) + '»</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
                '<button class="btn-parchment btn-camp-pris" data-pid="' + pr.id + '" data-act="ransom">Викуп (+' + ransomEst + ' зол.)</button>' +
                '<button class="btn-parchment btn-camp-pris" data-pid="' + pr.id + '" data-act="peace_treaty">✦ Мирний договір</button>' +
                '<button class="btn-iron btn-camp-pris" data-pid="' + pr.id + '" data-act="demand_village">Вимагати село / мир</button>' +
                '<button class="btn-crimson btn-camp-pris" data-pid="' + pr.id + '" data-act="execute">Стратити</button>' +
                (state.originId === 'vampire' ? '<button class="btn-crimson btn-camp-drain" data-pid="' + pr.id + '">◆ Випити кров</button>' : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';

    var defaultName = futProf.id === 'castle' ? ('Твердиня «' + state.dynasty.houseName + '»') : (futProf.name + ' «' + state.dynasty.houseName + '»');
    var darkVisOutHtml = (Array.isArray(state.darkVisitors) && state.darkVisitors.length)
      ? '<div class="parchment-card" style="margin-top:10px;border-color:#5b2e8a;">' +
          '<h3>● Темні союзники біля воріт (' + state.darkVisitors.length + ')</h3>' +
          state.darkVisitors.map(function (vis) {
            return '<div class="smithy-recipe-row">' +
              '<span><strong>' + DG.Utils.escapeHtml(vis.name) + '</strong> <small>(' + DG.Utils.escapeHtml(vis.kindLabel || vis.role) + ', рів. ' + (vis.level || 2) + ')</small></span>' +
              '<button class="btn-tiny btn-recruit-dark-visitor" data-vid="' + DG.Utils.escapeHtml(vis.id) + '" ' + ((state.resources.gold || 0) < (vis.cost || 0) ? 'disabled' : '') + '>' + (vis.cost > 0 ? ('Прийняти (' + vis.cost + ' зол.)') : 'Прийняти безкоштовно') + '</button>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';
    var goldNow = Math.floor(state.resources.gold || 0);
    var usesBlood = state.originId === 'vampire';

    if (outpost) {
      var canUpg = goldNow >= upgCost;
      var facActionHtml = '';
      if (state.originId === 'necromancer') {
        facActionHtml = '<button class="btn-parchment btn-stitch-zombie" data-zrole="sword">† Зшити мерця (95 зол.)</button> ' +
          '<button class="btn-iron btn-stitch-zombie" data-zrole="archer">† Зшити стрільця (95 зол.)</button>';
      } else if (state.originId === 'witch') {
        facActionHtml = '<button class="btn-parchment btn-witch-brew-action" data-bmode="elixir">✧ Зварити Еліксир</button> ' +
          '<button class="btn-iron btn-witch-brew-action" data-bmode="poison">† Зварити Отруту</button>';
      } else if (state.originId === 'plague_doctor') {
        facActionHtml = '<button class="btn-parchment btn-craft-alch" data-aid="alchemical_stim">✧ Синтезувати Стимулятор</button> ' +
          '<button class="btn-iron btn-craft-alch" data-aid="plague_vial">◆ Чумна склянка</button>';
      } else if (state.originId === 'vampire') {
        facActionHtml = '<span class="muted-note">◆ Багряна Темниця 1 рів. активна (+Інтрига; кнопкою «Випити кров» нижче живіть зграю з полонених, або полюйте в Таборі [C]).</span>';
      } else if (state.originId === 'werewolf') {
        facActionHtml = '<button id="btn-outpost-hunt" class="btn-crimson">♞ Полювання на звірів</button> <span class="muted-note">Тотем Капища 1 рів. активний!</span>';
      } else if (state.originId === 'cursed_knight') {
        facActionHtml = '<span class="muted-note">⚑ Арена Жертв 1 рів. активна — страчуйте полонених лордів нижче для зростання сили!</span>';
      } else {
        facActionHtml = '<span class="muted-note">Класова польова споруда 1 рів. активна! Доступні Скриня, бонуси походження та перехід до Твердині.</span>';
      }

      var stashListHtml = (outpost.stash || []).map(function (itemId, sIdx) {
        var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
        return '<div class="smithy-recipe-row"><span>' + DG.Utils.escapeHtml(it ? it.name : itemId) + '</span>' +
          '<button class="btn-tiny btn-outpost-withdraw" data-sidx="' + sIdx + '">В обоз</button></div>';
      }).join('');
      var armoryListHtml = (state.armory || []).slice(0, 12).map(function (itemId, aIdx) {
        var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itemId] : null;
        return '<div class="smithy-recipe-row"><span>' + DG.Utils.escapeHtml(it ? it.name : itemId) + '</span>' +
          '<button class="btn-tiny btn-outpost-deposit" data-aidx="' + aIdx + '" ' + ((outpost.stash || []).length >= stashCap ? 'disabled' : '') + '>У скриню</button></div>';
      }).join('');

      container.innerHTML =
        '<div class="parchment-header">' +
          baseHeaderArtHtml +
          '<div>' +
            '<h2>▲ ' + DG.Utils.escapeHtml(outpost.name) + '</h2>' +
            '<div class="parchment-subtitle">Польовий Аванпост 1-го рів. (коорд. ' + outpost.x + ', ' + outpost.y + ') • ' + DG.Utils.escapeHtml(futProf.name) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card">' +
            '<h3>' + futProf.icon + ' Класова польова споруда: ' + DG.Utils.escapeHtml(outpost.classBuildingName || 'Табір') + ' (Рів. 1)</h3>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + facActionHtml + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>♜ Розбудувати у Твердиню (7 500 зол.)</h3>' +
            '<p>Перетворить Аванпост на повноцінний Родовий Замок («' + DG.Utils.escapeHtml(futProf.name) + '») із переносом споруд та скрині! (Є: ' + goldNow + ' / ' + upgCost + ' зол.)</p>' +
            '<button id="btn-upgrade-outpost" class="btn-parchment" ' + (canUpg ? '' : 'disabled') + '>♜ Розбудувати до Твердині (7 500 зол.)</button>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid" style="margin-top:10px;">' +
          '<div class="parchment-card">' +
            '<h3>' + uiIconHtml('assets/ui/ui_chest.png', '◈') + 'Скриня Аванпосту (' + (outpost.stash || []).length + ' / ' + stashCap + ')</h3>' +
            '<div class="smithy-recipes-grid">' + (stashListHtml || '<p class="muted-note">Скриня порожня.</p>') + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>' + uiIconHtml('assets/ui/ui_wagon.png', '♞') + 'Покласти з обозу (' + (state.armory || []).length + '/48)</h3>' +
            '<div class="smithy-recipes-grid">' + (armoryListHtml || '<p class="muted-note">В обозі порожньо.</p>') + '</div>' +
          '</div>' +
        '</div>' +
        darkVisOutHtml +
        prisonHtml;

      bindOriginBaseHandlers(container, state, function () { openStrongholdModal(state); });

      var bUpgOut = byId('btn-upgrade-outpost');
      if (bUpgOut) bUpgOut.onclick = function () {
        var res = DG.Stronghold.upgradeOutpostToStronghold(state);
        DG.Utils.showToast(res.message);
        if (res.ok && res.castle) {
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          openCastleModal(state, res.castle, 'stronghold');
        }
      };
      container.querySelectorAll('.btn-outpost-deposit').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Stronghold.depositToOutpostStash(state, Number(btn.getAttribute('data-aidx')));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); openStrongholdModal(state); }
        };
      });
      container.querySelectorAll('.btn-outpost-withdraw').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.Stronghold.withdrawFromOutpostStash(state, Number(btn.getAttribute('data-sidx')));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); openStrongholdModal(state); }
        };
      });
    } else {
      var spotChk = (DG.Stronghold && DG.Stronghold.canFoundOutpostAt)
        ? DG.Stronghold.canFoundOutpostAt(state, state.party.tileX, state.party.tileY)
        : { ok: true };
      var canFoundOutpost = spotChk.ok && goldNow >= outpostCost && (usesBlood || (state.resources.food || 0) >= outpostFood);
      var defOutName = 'Аванпост «' + state.dynasty.houseName + '»';

      container.innerHTML =
        '<div class="parchment-header">' +
          baseHeaderArtHtml +
          '<div>' +
            '<h2>' + futProf.icon + ' Зведення власної бази: ' + DG.Utils.escapeHtml(futProf.name) + '</h2>' +
            '<div class="parchment-subtitle">На старті кожен загін кочує без власної твердині. Почніть із Польового Аванпосту (1 500 зол.) або збудуйте Твердиню (10 000 зол.).</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card">' +
            '<h3>' + icon('outpost', 'dg-sprite-lg') + 'Польовий Аванпост Династії (1 500 зол.' + (usesBlood ? '' : ' + 60 їжі') + ')</h3>' +
            '<p>Проміжна база 1-го рівня на прохідному тайлі (&gt;10 тайлів від міст): дає класову споруду 1 рів. та скриню на 24 слоти. Пізніше розбудовується до Твердині за <strong>7 500 зол.</strong></p>' +
            (!spotChk.ok ? '<p style="color:#a82e2e;font-size:12px;">◆ ' + DG.Utils.escapeHtml(spotChk.message) + '</p>' : '') +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<input id="inp-new-outpost-name" type="text" placeholder="Назва Аванпосту..." value="' + DG.Utils.escapeHtml(defOutName) + '" style="padding:6px 9px;min-width:210px;" maxlength="36" />' +
              '<button id="btn-found-outpost" class="btn-parchment" ' + (canFoundOutpost ? '' : 'disabled') + '>' + icon('outpost') + 'Звести Аванпост (1 500 зол.)</button>' +
            '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>' + icon('castle', 'dg-sprite-lg') + 'Повноцінна Твердиня з нуля (10 000 зол.)</h3>' +
            '<p><strong>База походження:</strong> <strong>' + DG.Utils.escapeHtml(futProf.name) + '</strong> — ' + DG.Utils.escapeHtml(futProf.subtitle) + '. (Накопичено: <strong>' + goldNow + ' / ' + buildCost + ' зол.</strong>)</p>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<input id="inp-new-castle-name" type="text" placeholder="Назва бази..." value="' + DG.Utils.escapeHtml(defaultName) + '" style="padding:6px 9px;min-width:210px;" maxlength="36" />' +
              '<button id="btn-found-home-castle" class="btn-parchment" ' + (canFound ? '' : 'disabled') + '>' + icon('castle') + 'Збудувати базу (10 000 зол.)</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        prisonHtml;

      var bOut = byId('btn-found-outpost');
      if (bOut) bOut.onclick = function () {
        var oInp = byId('inp-new-outpost-name');
        var res = DG.Stronghold.foundOutpost(state, oInp ? oInp.value : '');
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          openStrongholdModal(state);
        }
      };

      var bFound = byId('btn-found-home-castle');
      if (bFound) bFound.onclick = function () {
        var nameInp = byId('inp-new-castle-name');
        var res = DG.Stronghold.foundHomeCastle(state, nameInp ? nameInp.value : '');
        DG.Utils.showToast(res.message);
        if (res.ok && res.castle) {
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          openCastleModal(state, res.castle, 'stronghold');
        }
      };
    }

    container.querySelectorAll('.btn-camp-pris').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.resolveDungeonPrisoner(state, btn.getAttribute('data-pid'), btn.getAttribute('data-act'));
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          renderAll(state);
          openStrongholdModal(state);
        }
      };
    });
    container.querySelectorAll('.btn-camp-drain').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.Stronghold.drainPrisonerBlood(state, btn.getAttribute('data-pid'));
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          renderAll(state);
          openStrongholdModal(state);
        }
      };
    });
    var bOutHunt = byId('btn-outpost-hunt');
    if (bOutHunt) {
      bOutHunt.onclick = function () {
        if (!DG.World || !DG.World.launchWildBeastHunt) return;
        var enc = DG.World.launchWildBeastHunt(state);
        if (enc) {
          closeModal('castle-modal');
          DG.Main.launchCombat(enc);
        }
      };
    }

    openModal('castle-modal');
  }

  function openCrisisAlertModal(state, crisisId) {
    if (!state) return;
    state.pendingCrisisAlert = null;
    var cDef = DG.Data.CRISES && DG.Data.CRISES[crisisId];
    if (!cDef) return;
    var content = byId('event-modal-content');
    if (!content) return;

    var durDays = (state.crisis && state.crisis.durationDays) || cDef.durationDays || 30;
    content.innerHTML =
      '<div class="crisis-alert-banner">' +
        '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#8a1f1f;font-weight:700;">⚑ Континентальна Криза • ' + durDays + ' днів</div>' +
        '<h2 style="margin:4px 0 8px;color:#521010;">' + DG.Utils.escapeHtml(cDef.name) + '</h2>' +
        '<p style="font-size:14.5px;line-height:1.5;margin-bottom:0;">' + DG.Utils.escapeHtml(cDef.desc) + '</p>' +
      '</div>' +
      '<p style="font-size:13px;color:#4f3c28;">Світ сам веде боротьбу протягом <strong>' + durDays + ' днів</strong>: Доми й мандрівні герої можуть самостійно відбити загрозу або впасти під нею. Ви можете втрутитися й схилити шальки терезів на користь Дому «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» — або перечекати бурю й скористатися її наслідками.</p>' +
      '<button id="btn-crisis-ack" class="btn-crimson" style="width:100%;padding:9px;">Прийняти вість</button>';

    var bAck = byId('btn-crisis-ack');
    if (bAck) bAck.onclick = function () {
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      renderAll(state);
    };
    openModal('event-modal');
  }

  function countCampItem(state, itemId) {
    var count = 0;
    if (state && Array.isArray(state.armory)) {
      for (var i = 0; i < state.armory.length; i++) {
        if (state.armory[i] === itemId) count += 1;
      }
    }
    var list = (state && Array.isArray(state.roster)) ? state.roster : [];
    for (var r = 0; r < list.length; r++) {
      var eq = list[r] && list[r].equipment;
      if (!eq) continue;
      ['bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
        if (eq[sl] === itemId) count += 1;
      });
    }
    return count;
  }

  function openCampConflictModal(state, conflict) {
    if (!state || !conflict) return;
    var content = byId('event-modal-content');
    if (!content) return;
    state.paused = true;

    var cleanTitle = String(conflict.title || 'Подія у таборі')
      .replace(/^(?:Конфлікт у таборі|Подія в таборі)\s*:\s*/i, '')
      .trim();
    var subtitleHtml = '';
    if (conflict.fighterAName && conflict.fighterBName) {
      subtitleHtml = '<div class="parchment-subtitle">Суперечка між бійцями: <strong>' + DG.Utils.escapeHtml(conflict.fighterAName) + '</strong> та <strong>' + DG.Utils.escapeHtml(conflict.fighterBName) + '</strong></div>';
    } else if (conflict.categoryLabel) {
      subtitleHtml = '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(conflict.categoryLabel) + '</div>';
    }
    var bodyText = conflict.desc || conflict.text || '';

    content.innerHTML =
      renderEventBannerHtml('camp', conflict.id || cleanTitle) +
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>▲ Подія в таборі: ' + DG.Utils.escapeHtml(cleanTitle) + '</h2>' +
          subtitleHtml +
        '</div>' +
      '</div>' +
      '<p style="font-size:14.5px;line-height:1.5;margin-bottom:14px;">' + DG.Utils.escapeHtml(bodyText) + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        conflict.choices.map(function (ch, idx) {
          var noGold = ch.goldCost && (state.resources.gold || 0) < ch.goldCost;
          var noFood = ch.foodCost && (state.resources.food || 0) < ch.foodCost;
          var noItem = ch.requiresItem && countCampItem(state, ch.requiresItem) < (ch.requiresItemCount || 1);
          var disabled = Boolean(ch.disabled || noGold || noFood || noItem);
          return '<button class="btn-parchment btn-camp-conflict-choice" data-idx="' + idx + '" ' + (disabled ? 'disabled' : '') + ' style="text-align:left;">' +
            DG.Utils.escapeHtml(ch.label) +
          '</button>';
        }).join('') +
      '</div>';

    content.querySelectorAll('.btn-camp-conflict-choice').forEach(function (btn) {
      btn.onclick = function () {
        var idx = Number(btn.getAttribute('data-idx'));
        var res = DG.Events.resolveCampConflict(state, conflict, idx);
        DG.Utils.showToast(res.message);
        if (res.ok) {
          closeModal('event-modal');
          DG.Storage.saveGame(state);
          renderAll(state);
          if (res.triggerBattle && typeof openCombatModal === 'function') {
            openCombatModal(state, res.triggerBattle);
          }
        }
      };
    });
    openModal('event-modal');
  }

  var newsBannerTimer = null;
  function openCodexModal(state, initialTab) {
    var content = byId('codex-modal-content');
    if (!content) return;
    var codex = (DG.Data && DG.Data.CODEX) || { worldLore: null, tutorial: [], factions: [], bestiaryMeta: {} };
    var activeTab = initialTab || 'lore';
    var bestiaryCat = 'Усі';
    var bestiaryQuery = '';

    function buildBestiaryEntries() {
      var archMap = (DG.Data && DG.Data.ENEMY_ARCHETYPES) || {};
      var metaMap = codex.bestiaryMeta || {};
      var skipAliases = { bandit_thug: true, bandit_raider: true };
      var entries = [];
      Object.keys(archMap).forEach(function (key) {
        if (skipAliases[key]) return;
        var a = archMap[key];
        if (!a) return;
        var m = metaMap[key] || {
          category: a.isBoss ? 'Боси' : (a.isUndead || a.isVampire || a.isWitch ? 'Нежить і Вампіри' : (a.isOrc ? 'Орки' : (a.isBeast || a.specialClass === 'leshy' ? 'Звірі' : 'Люди й Інквізиція'))),
          danger: a.isBoss ? 5 : (a.rank === 'veteran' ? 3 : (a.rank === 'fighter' ? 2 : 1)),
          specialAttacks: 'Тактичний удар зброєю та маневр',
          weaknesses: 'Флангове оточення та втрата моралі',
          loot: 'Спорядження й трофейне срібло'
        };
        entries.push({ key: key, arch: a, meta: m });
      });
      entries.sort(function (x, y) {
        return (y.meta.danger - x.meta.danger) || (x.arch.name || '').localeCompare(y.arch.name || '');
      });
      return entries;
    }

    var allBestiary = buildBestiaryEntries();

    function renderMonsterSprite(a) {
      var mockUnit = Object.assign({}, a, {
        isPlayerSide: false,
        weaponId: a.weapon || null,
        shieldId: a.shield || null,
        equipment: {
          weapon: a.weapon || null,
          shield: a.shield || null,
          armor: a.armorVisual === 'plate' ? 'half_plate' : (a.armorVisual === 'chainmail' ? 'chainmail' : (a.armorVisual === 'gambeson' ? 'gambeson' : null)),
          helmet: a.helmVisual === 'greathelm' ? 'great_helm' : (a.helmVisual === 'kettle' ? 'kettle_helm' : (a.helmVisual === 'cap' ? 'padded_cap' : null))
        }
      });
      if (DG.Assets && typeof DG.Assets.buildLayeredUnitHtml === 'function') {
        return DG.Assets.buildLayeredUnitHtml(mockUnit, 'codex-monster-sprite', false);
      }
      var src = (DG.Assets && DG.Assets.getUnitSpritePath) ? DG.Assets.getUnitSpritePath(mockUnit) : 'assets/portraits/warrior_bandit.png';
      return '<div class="bb-sprite-frame codex-monster-sprite"><img class="bb-sprite-img" src="' + src + '" alt="" /></div>';
    }

    function renderCodexBody() {
      var headerHtml =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>' + icon('codex', 'dg-sprite-lg') + 'Кодекс Валдорії: Історія, Політика та Посібник</h2>' +
            '<div class="parchment-subtitle">Хроніка континенту, логіка держав і дипломатії, навчання тактиці та Бестіарій</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-tabs codex-tabs">' +
          '<button class="tab-btn ' + (activeTab === 'lore' ? 'active' : '') + '" data-ctab="lore">' + icon('lore') + 'Історія та Політика</button>' +
          '<button class="tab-btn ' + (activeTab === 'tutorial' ? 'active' : '') + '" data-ctab="tutorial">' + icon('combat') + 'Навчання (Основи гри)</button>' +
          '<button class="tab-btn ' + (activeTab === 'factions' ? 'active' : '') + '" data-ctab="factions">' + icon('crown') + 'Народи та Фракції (' + (codex.factions || []).length + ')</button>' +
          '<button class="tab-btn ' + (activeTab === 'bestiary' ? 'active' : '') + '" data-ctab="bestiary">' + icon('bestiary') + 'Бестіарій (' + allBestiary.length + ')</button>' +
        '</div>';

      var bodyHtml = '';
      if (activeTab === 'lore') {
        var wl = codex.worldLore || { continentName: 'Континент Валдорія', intro: '', eras: [], powers: [], politicsLogic: [] };
        var curYear = (state && state.date && state.date.year) || 1142;
        var liveKingdomsHtml = '';
        if (state && Array.isArray(state.kingdoms) && state.kingdoms.length) {
          var kCards = state.kingdoms.map(function (k) {
            var royalHouse = (state.houses || []).find(function (h) { return h.kingdomId === k.id && h.isKing; })
              || (state.houses || []).find(function (h) { return h.id === k.royalHouseId; })
              || (state.houses || []).find(function (h) { return h.kingdomId === k.id && !h.isPlayer; });
            var vassals = (state.houses || []).filter(function (h) { return h.kingdomId === k.id && !h.isPlayer; }).length;
            var kingName = (royalHouse && royalHouse.lord && royalHouse.lord.name) ? royalHouse.lord.name : 'Регентська Рада';
            var castleCount = (state.world && Array.isArray(state.world.castles))
              ? state.world.castles.filter(function (c) { return c.kingdomId === k.id && !c.fallenToCrisis; }).length
              : vassals;
            return '<div style="padding:10px 12px;background:rgba(43,31,20,0.06);border:1px solid rgba(122,90,46,0.35);border-left:4px solid ' + DG.Utils.escapeHtml(k.color || '#8a6228') + ';border-radius:4px;">' +
              '<div style="font-weight:700;color:#23180e;font-size:13.5px;">♛ ' + DG.Utils.escapeHtml(k.name) + '</div>' +
              '<div style="font-size:12px;color:#4a3520;margin-top:2px;">Монарх: <strong>' + DG.Utils.escapeHtml(kingName) + '</strong> • Дім «' + DG.Utils.escapeHtml(royalHouse ? royalHouse.name : '—') + '»</div>' +
              '<div style="font-size:11.5px;color:#664c30;margin-top:2px;">Твердинь під стягом: <strong>' + castleCount + '</strong> • Знаних Домів: <strong>' + vassals + '</strong></div>' +
            '</div>';
          }).join('');
          var warsCount = (state.aiDiplomacy && Array.isArray(state.aiDiplomacy.vendettas)) ? state.aiDiplomacy.vendettas.length : 0;
          var coalCount = (state.aiDiplomacy && Array.isArray(state.aiDiplomacy.coalitions)) ? state.aiDiplomacy.coalitions.length : 0;
          var curNature = (DG.LivingStory && DG.LivingStory.getLordSupernaturalNature) ? DG.LivingStory.getLordSupernaturalNature(state) : null;
          var natureLabel = (curNature && DG.LivingStory.NATURE_META && DG.LivingStory.NATURE_META[curNature])
            ? DG.LivingStory.NATURE_META[curNature].label
            : 'Смертний Правитель';
          liveKingdomsHtml =
            '<div class="parchment-card" style="margin-bottom:12px;border-color:#9e7226;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                '<h3 style="margin:0;">◎ Політичний стан Валдорії сьогодні (' + curYear + ' р.)</h3>' +
                '<span class="pill-dark">Ваш Дім: «' + DG.Utils.escapeHtml((state.dynasty && state.dynasty.houseName) || '') + '» • ' + DG.Utils.escapeHtml(natureLabel) + '</span>' +
              '</div>' +
              '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:8px;margin-bottom:8px;">' + kCards + '</div>' +
              '<div style="font-size:12px;color:#4a3520;">Активних кровних воєн між Домами: <strong>' + warsCount + '</strong> • Політичних коаліцій: <strong>' + coalCount + '</strong> • Глобальна криза: <strong>' + ((state.crisis && state.crisis.active) ? 'Триває!' : 'Затишшя перед бурею') + '</strong></div>' +
            '</div>';
        }

        var erasHtml = (wl.eras || []).map(function (era) {
          return '<div style="padding:10px 12px;border-left:3px solid #8a6228;background:rgba(43,31,20,0.05);border-radius:0 4px 4px 0;margin-bottom:8px;">' +
            '<div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#7a4b1e;">' + DG.Utils.escapeHtml(era.period) + '</div>' +
            '<div style="font-weight:700;font-size:13.5px;color:#23180e;margin:2px 0 4px;">' + DG.Utils.escapeHtml(era.title) + '</div>' +
            '<p style="margin:0;font-size:12.5px;color:#2e2014;line-height:1.48;">' + DG.Utils.escapeHtml(era.text) + '</p>' +
          '</div>';
        }).join('');

        var powersHtml = (wl.powers || []).map(function (pw) {
          return '<div class="parchment-card" style="margin-bottom:0;">' +
            '<h4 style="margin:0 0 4px;color:#23180e;">' + DG.Utils.escapeHtml((pw.icon || '◈') + ' ' + pw.name) + '</h4>' +
            '<div style="font-size:11.5px;font-style:italic;color:#6e441c;margin-bottom:6px;">' + DG.Utils.escapeHtml(pw.ruler) + '</div>' +
            '<p style="margin:0 0 5px;font-size:12px;color:#2e2014;"><strong>Економіка та військо:</strong> ' + DG.Utils.escapeHtml(pw.economy) + '</p>' +
            '<p style="margin:0;font-size:12px;color:#3d2b1b;line-height:1.45;"><strong>Політична роль:</strong> ' + DG.Utils.escapeHtml(pw.politics) + '</p>' +
          '</div>';
        }).join('');

        var logicHtml = (wl.politicsLogic || []).map(function (lg) {
          return '<div style="padding:10px 12px;background:rgba(43,31,20,0.05);border:1px solid rgba(110,80,44,0.28);border-radius:4px;">' +
            '<div style="font-weight:700;font-size:13px;color:#23180e;margin-bottom:4px;">§ ' + DG.Utils.escapeHtml(lg.title) + '</div>' +
            '<p style="margin:0;font-size:12.5px;color:#2e2014;line-height:1.48;">' + DG.Utils.escapeHtml(lg.text) + '</p>' +
          '</div>';
        }).join('');

        bodyHtml =
          '<div class="parchment-card" style="margin-bottom:12px;">' +
            '<h3 style="margin-top:0;">§ ' + DG.Utils.escapeHtml(wl.continentName) + '</h3>' +
            '<div style="font-size:12px;font-weight:700;color:#7a4b1e;margin-bottom:6px;">' + DG.Utils.escapeHtml(wl.currentYearLabel || '') + '</div>' +
            '<p style="margin:0;color:#2b1f14;line-height:1.52;font-size:13px;">' + DG.Utils.escapeHtml(wl.intro) + '</p>' +
          '</div>' +
          liveKingdomsHtml +
          '<div class="parchment-card" style="margin-bottom:12px;">' +
            '<h3 style="margin-top:0;">‡ Літопис Епох: Як сформувався світ</h3>' +
            erasHtml +
          '</div>' +
          '<div class="parchment-card" style="margin-bottom:12px;">' +
            '<h3 style="margin-top:0;">♛ Держави, Регіони та Сили Континенту</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px;">' + powersHtml + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3 style="margin-top:0;">❖ Логіка Політики, Династій та Темного Права</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(310px,1fr));gap:10px;">' + logicHtml + '</div>' +
          '</div>';
      } else if (activeTab === 'tutorial') {
        bodyHtml = '<div class="codex-tutorial-list">' +
          (codex.tutorial || []).map(function (sec) {
            return '<div class="parchment-card codex-section-card">' +
              '<h3>' + DG.Utils.escapeHtml((sec.icon || '§') + ' ' + sec.title) + '</h3>' +
              '<ul class="codex-bullet-list">' +
                (sec.points || []).map(function (pt) {
                  return '<li>' + DG.Utils.escapeHtml(pt) + '</li>';
                }).join('') +
              '</ul>' +
            '</div>';
          }).join('') +
        '</div>';
      } else if (activeTab === 'factions') {
        bodyHtml = '<div class="codex-faction-grid">' +
          (codex.factions || []).map(function (fac) {
            return '<div class="parchment-card codex-faction-card">' +
              '<div class="codex-faction-head">' +
                '<span class="codex-faction-icon">' + DG.Utils.escapeHtml(fac.icon || '♛') + '</span>' +
                '<div>' +
                  '<h3 style="margin:0;">' + DG.Utils.escapeHtml(fac.name) + '</h3>' +
                  '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(fac.subtitle || '') + '</div>' +
                '</div>' +
              '</div>' +
              '<p><strong>Походження:</strong> ' + DG.Utils.escapeHtml(fac.origin || '') + '</p>' +
              '<p><strong>Вірування й мета:</strong> ' + DG.Utils.escapeHtml(fac.beliefs || '') + '</p>' +
              '<p><strong>Вороги:</strong> ' + DG.Utils.escapeHtml(fac.enemies || '') + ' • <strong>Союзники:</strong> ' + DG.Utils.escapeHtml(fac.allies || '') + '</p>' +
              '<p style="color:#4f3518;margin-bottom:0;"><strong>У бою та світі:</strong> ' + DG.Utils.escapeHtml(fac.gameplayNotes || '') + '</p>' +
            '</div>';
          }).join('') +
        '</div>';
      } else {
        var cats = ['Усі', 'Боси', 'Нежить і Вампіри', 'Звірі', 'Орки', 'Люди й Інквізиція'];
        var qLower = bestiaryQuery.trim().toLowerCase();
        var filtered = allBestiary.filter(function (it) {
          if (bestiaryCat !== 'Усі' && it.meta.category !== bestiaryCat) return false;
          if (qLower) {
            var hay = ((it.arch.name || '') + ' ' + (it.meta.habitat || '') + ' ' + (it.meta.specialAttacks || '') + ' ' + (it.meta.weaknesses || '')).toLowerCase();
            if (hay.indexOf(qLower) === -1) return false;
          }
          return true;
        });

        bodyHtml =
          '<div class="codex-filter-bar">' +
            '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
              cats.map(function (cat) {
                return '<button class="' + (bestiaryCat === cat ? 'btn-crimson' : 'btn-parchment') + ' btn-codex-cat" data-cat="' + DG.Utils.escapeHtml(cat) + '">' + DG.Utils.escapeHtml(cat) + '</button>';
              }).join('') +
            '</div>' +
            '<input id="codex-bestiary-search" type="text" placeholder="Пошук ворога, регіону чи слабкості..." value="' + DG.Utils.escapeHtml(bestiaryQuery) + '" class="codex-search-input" />' +
          '</div>' +
          '<div class="codex-bestiary-grid">' +
            (filtered.length
              ? filtered.map(function (it) {
                  var a = it.arch;
                  var m = it.meta;
                  var skulls = '';
                  for (var si = 0; si < (m.danger || 1); si++) skulls += '†';
                  return '<div class="parchment-card codex-monster-card">' +
                    renderMonsterSprite(a) +
                    '<div style="flex:1;min-width:0;">' +
                      '<div class="codex-monster-head">' +
                        '<h4 style="margin:0;">' + DG.Utils.escapeHtml(a.name || it.key) + '</h4>' +
                        '<span class="codex-danger-badge" title="Небезпека: ' + m.danger + '/5">' + skulls + '</span>' +
                      '</div>' +
                      '<div class="parchment-subtitle" style="font-variant-numeric:tabular-nums;">' +
                        DG.Utils.escapeHtml(m.category) +
                        ' · HP ' + (a.hp || 50) +
                        ' · Броня ' + (a.headArmor || 0) + '/' + (a.bodyArmor || 0) +
                        ' · Бій ' + (a.melee || 45) + (a.ranged ? (' / Стр. ' + a.ranged) : '') +
                        ' · Зах. ' + (a.def || 0) +
                        ' · Ріш. ' + (a.resolve || 45) +
                        ' · Ініц. ' + (a.initiative || a.init || 95) +
                      '</div>' +
                      (m.habitat ? '<div class="codex-monster-line"><strong>Де зустріти:</strong> ' + DG.Utils.escapeHtml(m.habitat) + '</div>' : '') +
                      '<div class="codex-monster-line"><strong>Особливі атаки:</strong> ' + DG.Utils.escapeHtml(m.specialAttacks) + '</div>' +
                      '<div class="codex-monster-line"><strong>Вразливості:</strong> ' + DG.Utils.escapeHtml(m.weaknesses) + '</div>' +
                      '<div class="codex-monster-line"><strong>Трофеї:</strong> ' + DG.Utils.escapeHtml(m.loot) + '</div>' +
                    '</div>' +
                  '</div>';
                }).join('')
              : '<p class="muted-note">За вашим запитом ворогів у Бестіарії не знайдено.</p>') +
          '</div>';
      }

      content.innerHTML = headerHtml + bodyHtml;

      content.querySelectorAll('[data-ctab]').forEach(function (btn) {
        btn.onclick = function () {
          activeTab = btn.getAttribute('data-ctab') || 'tutorial';
          renderCodexBody();
        };
      });
      content.querySelectorAll('.btn-codex-cat').forEach(function (btn) {
        btn.onclick = function () {
          bestiaryCat = btn.getAttribute('data-cat') || 'Усі';
          renderCodexBody();
        };
      });
      var sInp = byId('codex-bestiary-search');
      if (sInp) {
        sInp.oninput = function () {
          bestiaryQuery = sInp.value || '';
          var selPos = sInp.selectionStart;
          renderCodexBody();
          var nextInp = byId('codex-bestiary-search');
          if (nextInp) {
            nextInp.focus();
            if (selPos != null && nextInp.setSelectionRange) nextInp.setSelectionRange(selPos, selPos);
          }
        };
      }
    }

    renderCodexBody();
    openModal('codex-modal');
  }

  function openVendettaSummaryModal(state, report) {
    if (!state || !report) return;
    var content = byId('event-modal-content');
    if (!content) return;
    var isGood = report.outcomeType === 'reconciled' || report.outcomeType === 'victory_feud';
    var badgeColor = report.outcomeType === 'reconciled' ? '#2c6b3f' : (isGood ? '#8c6220' : '#7d1a1a');
    var relLine = report.relationAfter != null
      ? (' • Поточні стосунки з Домом «' + DG.Utils.escapeHtml(report.houseName) + '»: <strong>' + (report.relationAfter > 0 ? '+' : '') + report.relationAfter + '</strong>')
      : '';
    content.innerHTML =
      renderEventBannerHtml('battle', report.title || 'vendetta') +
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>◆ Підсумок Кровної Помсти</h2>' +
          '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(report.title || 'Дуель честі й помсти') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:12px;border-left:4px solid ' + badgeColor + ';">' +
        '<h3 style="margin:0 0 6px;">' + DG.Utils.escapeHtml(report.winnerLabel || '') + '</h3>' +
        '<p style="margin:4px 0;"><strong>Честь і репутація:</strong> Слава ' + (report.honorDelta >= 0 ? '+' : '') + (report.honorDelta || 0) + relLine + '</p>' +
        '<p style="margin:4px 0;"><strong>Нагороди / витрати:</strong> ' + DG.Utils.escapeHtml(report.rewardsText || '—') + '</p>' +
        '<p style="margin:6px 0 0;"><strong>Наслідки:</strong> ' + DG.Utils.escapeHtml(report.consequencesText || '') + '</p>' +
      '</div>' +
      '<button id="btn-vendetta-summary-ok" class="btn-parchment">Прийняти до відома</button>';

    var bOk = byId('btn-vendetta-summary-ok');
    if (bOk) bOk.onclick = function () {
      state.pendingVendettaSummary = null;
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      renderAll(state);
      if (state.pendingSuccession) openChronicleModal(state);
    };
    openModal('event-modal');
  }

  function showWorldNewsBanner(newsObj) {
    if (!newsObj) return;
    var el = byId('world-news-banner');
    if (!el) return;
    el.className = 'world-news-banner ' + (newsObj.kind === 'danger' ? 'danger' : 'dynasty');
    el.innerHTML =
      '<div class="world-news-tag">§ Світові Новини • ' + DG.Utils.escapeHtml(newsObj.region || 'Континент') + ' (' + DG.Utils.escapeHtml(newsObj.date || '') + ')</div>' +
      '<div style="font-size:13px;line-height:1.35;">' + DG.Utils.escapeHtml(newsObj.headline || '') + '</div>';
    el.classList.remove('hidden');
    el.onclick = function () { el.classList.add('hidden'); };
    if (newsBannerTimer) clearTimeout(newsBannerTimer);
    newsBannerTimer = setTimeout(function () {
      el.classList.add('hidden');
    }, 6500);
  }

  function openCrisisWarRoomModal(state) {
    if (!state || !state.crisis || !state.crisis.active) return;
    var cDef = DG.Data.CRISES[state.crisis.active];
    if (!cDef) return;
    var container = byId('castle-modal-content');
    if (!container) return;

    function renderCrisisRoom() {
      var fallenIds = Array.isArray(state.crisis.fallenCastles) ? state.crisis.fallenCastles : [];
      var fallenNames = fallenIds.map(function (cid) {
        var cObj = (state.world && state.world.castles || []).find(function (c) { return c.id === cid; });
        return cObj ? cObj.name : cid;
      });
      var coalIds = Array.isArray(state.crisis.coalitionHouses) ? state.crisis.coalitionHouses : [];
      var otherHouses = (state.houses || []).filter(function (h) { return !h.isPlayer; });
      var daysFall = typeof state.crisis.daysUntilNextFall === 'number' ? state.crisis.daysUntilNextFall : 10;
      var durDays = state.crisis.durationDays || cDef.durationDays || 30;
      var daysLeft = typeof state.crisis.daysLeft === 'number' ? state.crisis.daysLeft : durDays;
      var wDef = typeof state.crisis.worldDefense === 'number' ? Math.round(state.crisis.worldDefense) : 50;
      var cMom = Math.max(0, 100 - wDef);
      var battlesWon = state.crisis.worldBattlesWon || 0;
      var battlesLost = state.crisis.worldBattlesLost || 0;
      var pContrib = Math.round((state.crisis.playerContribution || 0) * 10) / 10;
      var reportTxt = state.crisis.lastDailyReport || 'Доми континенту тримають оборону.';

      var housesHtml = otherHouses.map(function (h) {
        var inCoal = coalIds.indexOf(h.id) !== -1;
        return '<div class="smithy-recipe-row">' +
          '<span><strong>Дім «' + DG.Utils.escapeHtml(h.name) + '»</strong> <small>(стос. ' + h.relation + (h.vassalToPlayer ? ', Васал' : '') + ')</small></span>' +
          (inCoal
            ? '<span class="pill-dark good">✓ У Коаліції</span>'
            : '<span style="display:flex;gap:4px;">' +
                '<button class="btn-tiny btn-unite-crisis" data-hid="' + h.id + '" data-m="diplomacy">Дипломатія (' + ((h.vassalToPlayer || h.isAlly) ? '0' : '100') + ' зол.)</button>' +
                '<button class="btn-tiny btn-unite-crisis" data-hid="' + h.id + '" data-m="force">Примусити</button>' +
              '</span>') +
        '</div>';
      }).join('');

      var isPlagueCrisis = state.crisis.active === 'great_plague';
      var infectedCastles = (state.world && state.world.castles || []).filter(function (c) { return (c.plagueDays || 0) > 0; });
      var plagueGuideHtml = isPlagueCrisis
        ? '<div class="parchment-card" style="margin-bottom:10px;border-color:#4b7335;background:rgba(62,99,42,0.08);">' +
            '<h3 style="margin-top:0;color:#2c5220;">◆ Як перемогти Велику Чуму (Покроково)</h3>' +
            '<ol style="margin:4px 0 8px 18px;font-size:12px;line-height:1.45;color:#2b1f14;">' +
              '<li><strong>Лікуйте заражені замки:</strong> натисніть «Лазарет» (+15% до Спротиву Світу) або «Карантин» (+11% без витрат золота) просто тут або всередині замку.</li>' +
              '<li><strong>Зменште ціну лікування вдвічі:</strong> призначте <em>Мейстера</em> у Раду [V] або придбайте <em>Маску Чумного Лікаря</em> на ринку.</li>' +
              '<li><strong>Об\'єднуйте Доми у Коаліцію</strong> (+8% Спротиву за кожен Дім) або прийміть Фінальний Бій проти Чумного Пророка.</li>' +
              '<li><strong>Умова перемоги:</strong> доведіть Спротив Світу до 80–100% без заражених замків або втримайте ≥50% до кінця 30-денного строку.</li>' +
            '</ol>' +
            (infectedCastles.length
              ? '<div class="smithy-recipes-grid">' +
                  infectedCastles.map(function (ic) {
                    return '<div class="smithy-recipe-row">' +
                      '<span>◆ <strong>«' + DG.Utils.escapeHtml(ic.name) + '»</strong> <small>(чума ще ' + ic.plagueDays + ' дн.)</small></span>' +
                      '<span style="display:flex;gap:4px;">' +
                        '<button class="btn-tiny btn-warroom-cure" data-cid="' + ic.id + '" data-mode="healers">Лазарет</button>' +
                        '<button class="btn-tiny btn-warroom-cure" data-cid="' + ic.id + '" data-mode="quarantine">Карантин</button>' +
                      '</span>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '<div style="font-size:12px;color:#2b6136;"><strong>✓ Усі замки очищено від спалахів!</strong> Зміцніть коаліцію або дочекайтеся завершення строку.</div>') +
          '</div>'
        : '';

      container.innerHTML =
        '<div class="parchment-header">' +
          '<div style="flex:1;">' +
            '<h2>⚑ Штаб Континентальної Кризи: ' + DG.Utils.escapeHtml(cDef.name) + '</h2>' +
            '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(cDef.desc) + '</div>' +
          '</div>' +
        '</div>' +
        plagueGuideHtml +
        '<div class="parchment-card" style="margin-bottom:10px;border-color:#7a2620;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:13px;">' +
            '<strong>◈ Залишилось до розв\'язки: ' + daysLeft + ' / ' + durDays + ' дн.</strong>' +
            '<span>' + (wDef >= 50 ? '<strong style="color:#2b6136;">Світ тримає перевагу</strong>' : '<strong style="color:#8a1c1c;">Криза бере гору!</strong>') + '</span>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">' +
            '<span>Спротив Світу (Доми й Герої): <strong>' + wDef + '%</strong></span>' +
            '<span>Натиск Кризи: <strong>' + cMom + '%</strong></span>' +
          '</div>' +
          '<div style="width:100%;height:14px;background:#6d1d1d;border:1px solid #4a3724;border-radius:3px;overflow:hidden;margin-bottom:6px;">' +
            '<div style="width:' + wDef + '%;height:100%;background:linear-gradient(90deg,#3b7847,#5da168);transition:width 0.3s;"></div>' +
          '</div>' +
          '<div style="font-size:12px;color:#4f3c28;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">' +
            '<span>Автономні битви світу: <strong>' + battlesWon + ' перемог</strong> / <strong>' + battlesLost + ' поразок</strong></span>' +
            '<span>Ваш внесок: <strong>' + pContrib + '</strong> (необов\'язково)</span>' +
          '</div>' +
          '<div style="margin-top:6px;padding:6px 9px;background:rgba(122,38,32,0.08);border-left:3px solid #7a2620;font-size:12px;color:#2b1f14;"><strong>Зведення з фронтів:</strong> ' + DG.Utils.escapeHtml(reportTxt) + '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card" style="border-color:#8a1c1c;">' +
            '<h3>◈ Стан Континенту</h3>' +
            '<p>Наступний штурм твердині через: <strong>' + daysFall + ' дн.</strong> (якщо спротив нижчий за 56%)</p>' +
            '<p>Захоплені / Полеглі міста (<strong>' + fallenNames.length + '</strong>): ' + (fallenNames.length ? DG.Utils.escapeHtml(fallenNames.join(', ')) : 'усі фортеці тримаються') + '</p>' +
            '<p>Союзники Коаліції: <strong>' + coalIds.length + '</strong> (кожен Дім дає +8% спротиву й підкріплення!)</p>' +
            '<p style="font-size:11.5px;color:#5a4630;">Якщо не втручатися, континент сам вирішить свою долю за 30 днів. Після завершення кризи наступна спалахне орієнтовно за пів року (180 днів).</p>' +
            '<button id="btn-launch-crisis-final" class="btn-crimson" style="margin-top:8px;">‡ ВТРУТИТИСЯ: ПРИЙНЯТИ ФІНАЛЬНУ БИТВУ</button>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>❖ Підсилити Коаліцію Домів</h3>' +
            '<div class="smithy-recipes-grid">' + housesHtml + '</div>' +
          '</div>' +
        '</div>';

      container.querySelectorAll('.btn-warroom-cure').forEach(function (btn) {
        btn.onclick = function () {
          if (!DG.World || !DG.World.cureCastlePlague) return;
          var res = DG.World.cureCastlePlague(state, btn.getAttribute('data-cid'), btn.getAttribute('data-mode'));
          if (res.message) DG.Utils.showToast(res.message);
          if (res.ok) {
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            if (res.crisisResolved) closeModal('castle-modal');
            else renderCrisisRoom();
          }
        };
      });

      container.querySelectorAll('.btn-unite-crisis').forEach(function (btn) {
        btn.onclick = function () {
          if (!DG.World || !DG.World.uniteLordAgainstCrisis) return;
          var res = DG.World.uniteLordAgainstCrisis(state, btn.getAttribute('data-hid'), btn.getAttribute('data-m'));
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderCrisisRoom(); }
        };
      });

      var bFinal = byId('btn-launch-crisis-final');
      if (bFinal && DG.World && DG.World.getCrisisFinalBattleEncounter) {
        bFinal.onclick = function () {
          var enc = DG.World.getCrisisFinalBattleEncounter(state);
          if (!enc) return;
          closeModal('castle-modal');
          DG.Main.launchCombat(enc);
        };
      }
    }

    renderCrisisRoom();
    openModal('castle-modal');
  }

  function openAutoResolveSummaryModal(state, summary) {
    var content = byId('event-modal-content');
    if (!content || !summary) return;
    var scratchHtml = (summary.scratches && summary.scratches.length)
      ? summary.scratches.slice(0, 6).map(function (sc) {
          return '<div>• ' + DG.Utils.escapeHtml(sc.name) + ': -' + sc.hpLoss + ' HP, знос броні -' + sc.armorWear + '</div>';
        }).join('')
      : '<div>Усі бійці вийшли з сутички без жодної подряпини!</div>';

    content.innerHTML =
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>✦ Швидка розправа: ' + DG.Utils.escapeHtml(summary.title) + '</h2>' +
          '<div class="parchment-subtitle">Перевага загону ×' + summary.ratio + ' (' + summary.playerPower + ' проти ' + summary.enemyPower + ')</div>' +
        '</div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:10px;">' +
        '<h3 style="margin-top:0;">Трофеї та здобич</h3>' +
        '<div>◈ Золото: <strong>+' + summary.lootGold + '</strong>' + (summary.contractCompleted ? (' <span style="color:#1f5e2c;">(+' + summary.contractBonusGold + ' за контракт!)</span>') : '') + '</div>' +
        '<div>❧ Провіант: <strong>+' + summary.lootFood + '</strong> • ♛ Слава: <strong>+' + summary.fameGain + '</strong> • ✦ Досвід: <strong>+' + summary.xpEach + ' XP кожному</strong></div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:12px;">' +
        '<h3 style="margin-top:0;">Стан загону (легкі подряпини)</h3>' +
        '<div style="font-size:12.5px;line-height:1.45;">' + scratchHtml + '</div>' +
      '</div>' +
      '<button id="btn-autores-ok" class="btn-parchment" style="width:100%;padding:9px;">Продовжити похід</button>';

    var okBtn = byId('btn-autores-ok');
    if (okBtn) okBtn.onclick = function () { closeModal('event-modal'); };
    openModal('event-modal');
  }

  function formatSaveTimestamp(ts) {
    if (!ts) return '—';
    try {
      var d = new Date(ts);
      var dd = String(d.getDate()).padStart(2, '0');
      var mm = String(d.getMonth() + 1).padStart(2, '0');
      var hh = String(d.getHours()).padStart(2, '0');
      var mi = String(d.getMinutes()).padStart(2, '0');
      return dd + '.' + mm + ' о ' + hh + ':' + mi;
    } catch (_e) {
      return '—';
    }
  }

  function openSaveManagerModal(state, onLoadCallback) {
    var content = byId('save-manager-content');
    if (!content || !DG.Storage) return;

    function renderManager() {
      var isIronman = Boolean(state && state.ironman);
      var slots = DG.Storage.listSaveSlots ? DG.Storage.listSaveSlots() : [];
      var cardsHtml = slots.map(function (sl) {
        var meta = sl.meta;
        var blockedManual = isIronman && !sl.isAuto;
        var previewHtml = (sl.exists && meta)
          ? ('<div class="save-slot-meta">' +
              '<div><strong>Дім «' + DG.Utils.escapeHtml(meta.houseName) + '»</strong>' + (meta.ironman ? ' <span class="ironman-badge">Ironman</span>' : '') + '</div>' +
              '<div>' + DG.Utils.escapeHtml(meta.originName) + ' • День ' + meta.dayCount + ' (' + DG.Utils.escapeHtml(meta.dateText) + ')</div>' +
              '<div>◈ ' + meta.gold + ' зол. • ‡ ' + meta.rosterCount + ' бійців • ◈ ' + formatSaveTimestamp(meta.savedAt) + '</div>' +
            '</div>')
          : '<div class="save-slot-empty">Порожній слот</div>';

        var saveBtnHtml = !sl.isAuto
          ? ('<button class="btn-parchment btn-sm-save" data-slot="' + sl.id + '" ' + ((!state || blockedManual) ? 'disabled' : '') + ' title="' + (blockedManual ? 'Заблоковано в режимі Залізної волі (Ironman)' : 'Зберегти поточну гру в цей слот') + '">§ Зберегти</button>')
          : '';

        return '<div class="parchment-card save-slot-card ' + (sl.isIronman ? 'ironman-slot' : '') + '">' +
          '<div class="save-slot-head">' +
            '<strong>' + (sl.isIronman ? '‡ ' : (sl.isAuto ? '⟳ ' : '§ ')) + DG.Utils.escapeHtml(sl.label) + '</strong>' +
            '<small style="color:#6b573b;">' + DG.Utils.escapeHtml(sl.key) + '</small>' +
          '</div>' +
          previewHtml +
          '<div class="save-slot-actions">' +
            saveBtnHtml +
            '<button class="btn-iron btn-sm-load" data-slot="' + sl.id + '" ' + (!sl.exists ? 'disabled' : '') + '>§ Завантажити</button>' +
            '<button class="btn-crimson btn-sm-del" data-slot="' + sl.id + '" ' + (!sl.exists ? 'disabled' : '') + ' title="Видалити слот">✕</button>' +
          '</div>' +
        '</div>';
      }).join('');

      content.innerHTML =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>§ Менеджер збережень</h2>' +
            '<div class="parchment-subtitle">Автозбереження перед боєм та при вході в замок, 3 ручні слоти й перенесення файлів</div>' +
          '</div>' +
        '</div>' +
        (isIronman
          ? '<div class="parchment-card" style="border-color:#8a1c1c;background:rgba(145,28,28,0.12);margin-bottom:10px;">' +
              '<strong>‡ Активний режим «Залізна воля (Ironman)»:</strong> ручні слоти заблоковані. Прогрес автоматично перезаписується в <code>dynasty_save_ironman</code> при виході, після боїв і при смертях.' +
            '</div>'
          : '') +
        '<div class="save-slot-grid">' + cardsHtml + '</div>' +
        '<div class="parchment-card save-transfer-bar">' +
          '<div style="font-size:12.5px;"><strong>Резервна копія:</strong> перенесіть династію між пристроями або браузерами через файл <code>Dynasty_Save.json</code>.</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button id="btn-export-save-json" class="btn-parchment" ' + (!state ? 'disabled' : '') + '>↓ Експорт у .json</button>' +
            '<button id="btn-import-save-json" class="btn-iron">↑ Імпорт з .json</button>' +
            '<input id="inp-import-save-file" type="file" accept=".json,application/json" style="display:none;" />' +
          '</div>' +
        '</div>';

      content.querySelectorAll('.btn-sm-save[data-slot]').forEach(function (btn) {
        btn.onclick = function () {
          var sid = btn.getAttribute('data-slot');
          var res = DG.Storage.saveToSlot(state, sid, 'manual');
          if (res && res.ok) {
            flashSaved();
            DG.Utils.showToast('Збережено в ' + sid + '.');
            renderManager();
          } else {
            DG.Utils.showToast((res && res.reason) || 'Не вдалося зберегти.');
          }
        };
      });

      content.querySelectorAll('.btn-sm-load[data-slot]').forEach(function (btn) {
        btn.onclick = function () {
          var sid = btn.getAttribute('data-slot');
          var loaded = DG.Storage.loadFromSlot(sid);
          if (!loaded) {
            DG.Utils.showToast('Слот порожній або пошкоджений.');
            return;
          }
          closeModal('save-manager-modal');
          if (typeof onLoadCallback === 'function') onLoadCallback(loaded);
          else if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(loaded);
        };
      });

      content.querySelectorAll('.btn-sm-del[data-slot]').forEach(function (btn) {
        btn.onclick = function () {
          var sid = btn.getAttribute('data-slot');
          DG.Storage.deleteSlot(sid);
          DG.Utils.showToast('Слот очищено.');
          renderManager();
        };
      });

      var expBtn = byId('btn-export-save-json');
      if (expBtn) {
        expBtn.onclick = function () {
          if (state && DG.Storage.downloadSaveFile(state)) {
            DG.Utils.showToast('Експортовано Dynasty_Save.json');
          } else {
            DG.Utils.showToast('Немає активного стану для експорту.');
          }
        };
      }

      var impBtn = byId('btn-import-save-json');
      var impInput = byId('inp-import-save-file');
      if (impBtn && impInput) {
        impBtn.onclick = function () { impInput.click(); };
        impInput.onchange = function (ev) {
          var file = ev.target && ev.target.files && ev.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            var res = DG.Storage.importSaveJson(String(reader.result || ''));
            if (!res || !res.ok || !res.state) {
              DG.Utils.showToast((res && res.error) || 'Помилка імпорту збереження.');
              return;
            }
            closeModal('save-manager-modal');
            if (typeof onLoadCallback === 'function') onLoadCallback(res.state);
            else if (DG.Main && DG.Main.loadExternalState) DG.Main.loadExternalState(res.state);
            DG.Utils.showToast('Імпортовано династію «' + (res.meta ? res.meta.houseName : 'Збереження') + '»!');
          };
          reader.readAsText(file);
        };
      }
    }

    renderManager();
    openModal('save-manager-modal');
  }

  function openSettingsModal(state) {
    var content = byId('settings-modal-content');
    if (!content) return;

    function renderSettings() {
      var s = DG.Storage ? DG.Storage.getSettings() : { combatSpeed: 1, modelScale: 1, textScale: 1 };
      var mVol = DG.Audio && DG.Audio.getMusicVolume ? Math.round(DG.Audio.getMusicVolume() * 100) : 55;
      var sVol = DG.Audio && DG.Audio.getSfxVolume ? Math.round(DG.Audio.getSfxVolume() * 100) : 70;
      var isMutedAll = DG.Audio && DG.Audio.isMuted ? DG.Audio.isMuted() : false;
      var curSpd = (DG.Combat && DG.Combat.getCombatSpeed) ? DG.Combat.getCombatSpeed() : s.combatSpeed;
      var mPct = Math.round(s.modelScale * 100);
      var tPct = Math.round(s.textScale * 100);

      content.innerHTML =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>⌘ Налаштування гри</h2>' +
            '<div class="parchment-subtitle">Аудіо-мікшер, темп тактичних боїв і м\'який масштаб моделей та тексту</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>♪ Аудіо-мікшер та оригінальна музика</h3>' +
          '<div class="settings-slider-row">' +
            '<label for="set-music-vol">Музика: <strong id="lbl-music-vol">' + mVol + '%</strong></label>' +
            '<input id="set-music-vol" type="range" min="0" max="100" step="5" value="' + mVol + '" />' +
          '</div>' +
          '<div class="settings-slider-row">' +
            '<label for="set-sfx-vol">Звукові ефекти (SFX): <strong id="lbl-sfx-vol">' + sVol + '%</strong></label>' +
            '<input id="set-sfx-vol" type="range" min="0" max="100" step="5" value="' + sVol + '" />' +
          '</div>' +
          (function () {
            var audSt = (DG.Audio && DG.Audio.getLocalAudioStatus)
              ? DG.Audio.getLocalAudioStatus()
              : { mounted: false, matchedCount: 0, totalTracks: 0, totalRegistered: 17, tracks: [], disableSynth: false };
            var nowPlaying = (DG.Audio && DG.Audio.getNowPlayingInfo)
              ? DG.Audio.getNowPlayingInfo()
              : { label: 'Вбудований синтезатор', source: 'synth', previewTrackId: null };
            var slotDefs = (DG.Audio && DG.Audio.SLOT_DEFS) ? DG.Audio.SLOT_DEFS : [];
            var totalTracks = audSt.totalTracks || (audSt.tracks ? audSt.tracks.length : 0);
            var audInfo = audSt.mounted
              ? '<span style="color:#2d6a36;font-weight:700;">✓ Підключено ваших треків: ' + totalTracks + ' — ваша музика має пріоритет на всіх картах, сезонах, темних походженнях і в кожному бою (' + (audSt.coveredSlots || audSt.matchedCount) + ' / ' + audSt.totalRegistered + ' слотів)</span>'
              : '<span style="color:#6d5a42;">Зараз звучить вбудований авторський саундтрек: окрема музика для кожного з 4 сезонів (звичайне і темне проходження) та унікальні треки звичайних і темних битв + SFX. За бажанням можете підключити додаткові файли <b>.mp3 / .ogg / .wav / .m4a</b>.</span>';
            var nowBadgeColor = nowPlaying.source === 'custom' ? '#2d6a36' : (nowPlaying.source === 'preview' ? '#8c4b14' : (nowPlaying.source === 'silent' ? '#8a2020' : '#5e4b34'));
            var tracksHtml = '';
            if (audSt.tracks && audSt.tracks.length) {
              tracksHtml =
                '<div class="soundtrack-manager-list">' +
                  audSt.tracks.map(function (tr) {
                    var isPrev = nowPlaying.previewTrackId === tr.id;
                    var opts = slotDefs.map(function (sd) {
                      var selectedAttr = (tr.manualSlot ? tr.manualSlot === sd.key : sd.key === 'auto') ? ' selected' : '';
                      return '<option value="' + sd.key + '"' + selectedAttr + '>' + DG.Utils.escapeHtml(sd.label) + '</option>';
                    }).join('');
                    return '<div class="soundtrack-track-row">' +
                      '<div class="soundtrack-track-info">' +
                        '<div class="soundtrack-track-name" title="' + DG.Utils.escapeHtml(tr.origName || tr.name || tr.id) + '">♪ ' + DG.Utils.escapeHtml(tr.origName || tr.name || tr.id) + '</div>' +
                        '<div class="soundtrack-track-meta">Слот: <strong>' + DG.Utils.escapeHtml(tr.effectiveLabel || tr.effectiveSlot || 'Авто') + '</strong></div>' +
                      '</div>' +
                      '<div class="soundtrack-track-controls">' +
                        '<select class="soundtrack-slot-select" data-track-id="' + DG.Utils.escapeHtml(tr.id) + '" aria-label="Призначення треку">' + opts + '</select>' +
                        '<button type="button" class="btn-iron btn-track-preview ' + (isPrev ? 'active' : '') + '" data-track-id="' + DG.Utils.escapeHtml(tr.id) + '">' + (isPrev ? '■ Стоп' : '▸ Тест') + '</button>' +
                      '</div>' +
                    '</div>';
                  }).join('') +
                '</div>';
            }
            var statePill = nowPlaying.isPlaying
              ? '<span style="margin-left:8px;color:#2d6a36;font-size:11px;font-weight:700;">▸ Грає</span>'
              : '<button type="button" id="btn-audio-force-play" class="btn-parchment" style="margin-left:8px;padding:3px 10px;font-size:12px;">▸ Запустити музику</button>';
            var errHtml = nowPlaying.lastError
              ? '<div style="margin-top:4px;font-size:11.5px;color:#8a2020;font-weight:600;">' + DG.Utils.escapeHtml(nowPlaying.lastError) + '</div>'
              : '';
            return '<div class="soundtrack-now-playing" id="settings-now-playing">' +
                '<span class="soundtrack-np-kicker">Зараз грає:</span> ' +
                '<strong style="color:' + nowBadgeColor + ';">' + DG.Utils.escapeHtml(nowPlaying.label || 'Вбудований саундтрек') + '</strong>' +
                statePill + errHtml +
              '</div>' +
              '<div id="settings-local-audio-status" style="font-size:12px;margin:6px 0 8px;">' + audInfo + '</div>' +
              '<div class="soundtrack-btn-row">' +
                '<input id="input-local-audio-files" type="file" accept=".mp3,.ogg,.wav,.m4a,.flac,.aac,.opus,.webm,audio/*" multiple style="display:none;" />' +
                '<input id="input-local-audio-dir" type="file" webkitdirectory directory multiple style="display:none;" />' +
                '<button id="btn-pick-local-audio-files" class="btn-parchment">♪ Вибрати аудіофайли (.mp3/.ogg/.wav/.m4a)</button>' +
                '<button id="btn-pick-local-audio-dir" class="btn-iron btn-audio-dir-secondary">♪ Папка музики (ПК)</button>' +
                '<button id="btn-set-mute-all" class="btn-iron">' + (isMutedAll ? '✕ Звук вимкнено (Увімкнути)' : '♪ Звук увімкнено (Вимкнути все)') + '</button>' +
              '</div>' +
              '<label class="settings-check-row" for="chk-disable-synth" style="margin-top:8px;">' +
                '<input id="chk-disable-synth" type="checkbox"' + (audSt.disableSynth ? ' checked' : '') + ' />' +
                '<span><strong>Вимкнути вбудовану музику та синтезатор (грати лише мої треки)</strong> — без підключених ваших файлів буде тиша.</span>' +
              '</label>' +
              tracksHtml;
          })() +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>‡ Темп тактичного бою та автопауза</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">' +
            [1, 2, 3].map(function (spd) {
              return '<button class="' + (curSpd === spd ? 'btn-parchment' : 'btn-iron') + ' btn-set-cspeed" data-spd="' + spd + '">' + spd + 'x' + (spd === 1 ? ' (Норма)' : (spd === 2 ? ' (Швидко)' : ' (Блискавично)')) + '</button>';
            }).join('') +
          '</div>' +
          '<label class="settings-check-row" for="chk-smart-autopause">' +
            '<input id="chk-smart-autopause" type="checkbox"' + (s.smartAutoPause !== false ? ' checked' : '') + ' />' +
            '<span><strong>Розумна автопауза на карті</strong> — автоматично ставить паузу під час походу, коли поруч ворожий загін або лишилось їжі менш ніж на 3 дні.</span>' +
          '</label>' +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>◎ Масштаб моделей і тексту</h3>' +
          '<div class="settings-slider-row">' +
            '<label for="set-model-scale">Розмір моделей (карта + бій): <strong id="lbl-model-scale">' + mPct + '%</strong></label>' +
            '<input id="set-model-scale" type="range" min="85" max="125" step="5" value="' + mPct + '" />' +
          '</div>' +
          '<div class="settings-slider-row">' +
            '<label for="set-text-scale">Розмір тексту та інтерфейсу: <strong id="lbl-text-scale">' + tPct + '%</strong></label>' +
            '<input id="set-text-scale" type="range" min="90" max="120" step="5" value="' + tPct + '" />' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
            '<button id="btn-reset-visual-scale" class="btn-iron">↺ Скинути масштаб до 100%</button>' +
          '</div>' +
        '</div>' +
        (function () {
          var packSt = (DG.Assets && DG.Assets.getLocalPackStatus) ? DG.Assets.getLocalPackStatus() : { mounted: false, matchedCount: 0, registeredTotal: 301, audioMatchedCount: 0 };
          var hasAnyCached = Boolean(packSt.mounted || (packSt.audioMatchedCount || 0) > 0);
          var pwaSt = (DG.Main && typeof DG.Main.getPwaInstallState === 'function')
            ? DG.Main.getPwaInstallState()
            : { isInstalled: false, isInstallable: false, isIOS: false, isOnline: true };
          var pwaStatusLine = pwaSt.isInstalled
            ? '<span style="color:#2d6a36;font-weight:700;">✓ Гра працює як встановлений додаток (автономний режим активний).</span>'
            : (pwaSt.isInstallable || pwaSt.isIOS
              ? '<span style="color:#4a3520;">Встановіть гру на головний екран телефону або ПК — вона запускатиметься на весь екран і працюватиме без інтернету.</span>'
              : '<span style="color:#5c4832;">Гра підтримує офлайн-кешування та збереження у браузері. Для встановлення на головний екран використайте меню браузера.</span>');
          return '<div class="parchment-card settings-section">' +
            '<h3>❖ Пакет скінів і музики (папка assets)</h3>' +
            '<div id="settings-local-assets-status" style="font-size:12px;margin-bottom:8px;">' + formatLocalPackStatusHtml(packSt) + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<input id="input-local-assets" type="file" webkitdirectory directory multiple style="display:none;" />' +
              '<button id="btn-pick-local-assets" class="btn-parchment">§ Підключити папку assets</button>' +
              (hasAnyCached ? '<button id="btn-clear-local-assets" class="btn-iron">✕ Очистити кеш активів</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="parchment-card settings-section">' +
            '<h3>↓ Додаток на пристрій (PWA) та офлайн</h3>' +
            '<div style="font-size:12px;margin-bottom:8px;">' + pwaStatusLine + '</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              (!pwaSt.isInstalled ? '<button id="btn-settings-pwa-install" type="button" class="btn-parchment">↓ Встановити додаток на пристрій</button>' : '') +
              '<span style="font-size:11.5px;color:' + (pwaSt.isOnline ? '#2d6a36' : '#8a2020') + ';font-weight:700;">' + (pwaSt.isOnline ? '● Мережа підключена' : '◆ Офлайн-режим активний') + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="parchment-card settings-section">' +
            '<h3>§ Резервна копія збереження</h3>' +
            '<div style="font-size:12px;margin-bottom:8px;">Збережіть файл кампанії (.json) на комп\'ютер або відновіть раніше збережену династію.</div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              '<button id="btn-export-save-json" class="btn-parchment">↓ Експорт JSON</button>' +
              '<input id="input-import-save-json" type="file" accept=".json,application/json" style="display:none;" />' +
              '<button id="btn-import-save-json" class="btn-iron">↑ Імпорт JSON</button>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:12px;">' +
            '<button id="btn-close-settings-done" class="btn-parchment">✓ Готово — повернутися до гри</button>' +
          '</div>';
        })() + '';

      var mSlider = byId('set-music-vol');
      var sSlider = byId('set-sfx-vol');
      if (mSlider && DG.Audio) {
        mSlider.oninput = function () {
          var v = Number(mSlider.value) / 100;
          if (DG.Audio.setMusicVolume) DG.Audio.setMusicVolume(v);
          else DG.Audio.setVolume(v);
          var lbl = byId('lbl-music-vol');
          if (lbl) lbl.textContent = mSlider.value + '%';
          if (state) renderTopBar(state);
        };
      }
      if (sSlider && DG.Audio) {
        sSlider.oninput = function () {
          var v = Number(sSlider.value) / 100;
          if (DG.Audio.setSfxVolume) DG.Audio.setSfxVolume(v);
          var lbl = byId('lbl-sfx-vol');
          if (lbl) lbl.textContent = sSlider.value + '%';
        };
      }
      var mAllBtn = byId('btn-set-mute-all');
      if (mAllBtn && DG.Audio) {
        mAllBtn.onclick = function () {
          DG.Audio.toggleMute();
          renderSettings();
          if (state) renderTopBar(state);
        };
      }

      content.querySelectorAll('.btn-set-cspeed[data-spd]').forEach(function (sb) {
        sb.onclick = function () {
          var spd = Number(sb.getAttribute('data-spd')) || 1;
          if (DG.Combat && DG.Combat.setCombatSpeed) DG.Combat.setCombatSpeed(spd);
          renderSettings();
        };
      });

      var sapChk = byId('chk-smart-autopause');
      if (sapChk && DG.Storage && DG.Storage.setSmartAutoPause) {
        sapChk.onchange = function () {
          DG.Storage.setSmartAutoPause(Boolean(sapChk.checked));
          DG.Utils.showToast(sapChk.checked ? 'Розумну автопаузу увімкнено.' : 'Розумну автопаузу вимкнено.');
        };
      }

      var modSlider = byId('set-model-scale');
      var txtSlider = byId('set-text-scale');
      if (modSlider && DG.Storage) {
        modSlider.oninput = function () {
          var sc = Number(modSlider.value) / 100;
          DG.Storage.setSettings({ modelScale: sc });
          var lbl = byId('lbl-model-scale');
          if (lbl) lbl.textContent = Math.round(DG.Storage.getModelScale() * 100) + '%';
          if (DG.Combat && DG.Combat.renderActiveBattle) DG.Combat.renderActiveBattle();
        };
      }
      if (txtSlider && DG.Storage) {
        txtSlider.oninput = function () {
          var sc = Number(txtSlider.value) / 100;
          DG.Storage.setSettings({ textScale: sc });
          var lbl = byId('lbl-text-scale');
          if (lbl) lbl.textContent = Math.round(DG.Storage.getTextScale() * 100) + '%';
        };
      }
      var rstScaleBtn = byId('btn-reset-visual-scale');
      if (rstScaleBtn && DG.Storage) {
        rstScaleBtn.onclick = function () {
          DG.Storage.setSettings({ modelScale: 1.0, textScale: 1.0 });
          if (DG.Combat && DG.Combat.renderActiveBattle) DG.Combat.renderActiveBattle();
          renderSettings();
        };
      }

      var forcePlayBtn = byId('btn-audio-force-play');
      if (forcePlayBtn && DG.Audio && DG.Audio.forcePlayNow) {
        forcePlayBtn.onclick = function () {
          DG.Audio.forcePlayNow();
          if (state) renderTopBar(state);
          renderSettings();
        };
      }
      var pickAudioDirBtn = byId('btn-pick-local-audio-dir');
      var audioDirInput = byId('input-local-audio-dir');
      var pickAudioFilesBtn = byId('btn-pick-local-audio-files');
      var audioFilesInput = byId('input-local-audio-files');
      function handleAudioSelection(fileList) {
        if (!fileList || !fileList.length || !DG.Assets || !DG.Assets.loadLocalAudioFiles) return;
        var aRes = DG.Assets.loadLocalAudioFiles(fileList);
        if (aRes.audioMatchedCount > 0) {
          DG.Utils.showToast('Підключено ' + aRes.audioMatchedCount + ' аудіо-треків! Ваша музика активована та збережена.');
          if (DG.Audio) {
            if (DG.Audio.sync) {
              var curMode = (DG.Combat && DG.Combat.getActiveBattle && DG.Combat.getActiveBattle()) ? 'combat' : 'map';
              DG.Audio.sync(state || null, curMode);
            }
            if (DG.Audio.forcePlayNow && !DG.Audio.isMuted()) {
              DG.Audio.forcePlayNow();
            }
          }
        } else {
          DG.Utils.showToast('Не знайдено підтримуваних аудіо-файлів (.mp3, .ogg, .wav, .m4a).', 'danger');
        }
        renderSettings();
      }
      if (pickAudioDirBtn && audioDirInput) {
        pickAudioDirBtn.onclick = function () {
          if (DG.Audio && DG.Audio.prepareForUserUpload) DG.Audio.prepareForUserUpload();
          audioDirInput.click();
        };
        audioDirInput.onchange = function () { handleAudioSelection(audioDirInput.files); };
      }
      if (pickAudioFilesBtn && audioFilesInput) {
        pickAudioFilesBtn.onclick = function () {
          if (DG.Audio && DG.Audio.prepareForUserUpload) DG.Audio.prepareForUserUpload();
          audioFilesInput.click();
        };
        audioFilesInput.onchange = function () { handleAudioSelection(audioFilesInput.files); };
      }
      var disableSynthChk = byId('chk-disable-synth');
      if (disableSynthChk && DG.Audio && DG.Audio.setDisableSynth) {
        disableSynthChk.onchange = function () {
          DG.Audio.setDisableSynth(Boolean(disableSynthChk.checked));
          if (DG.Audio.sync) {
            var cm = (DG.Combat && DG.Combat.getActiveBattle && DG.Combat.getActiveBattle()) ? 'combat' : 'map';
            DG.Audio.sync(state || null, cm);
          }
          renderSettings();
        };
      }
      content.querySelectorAll('.soundtrack-slot-select[data-track-id]').forEach(function (selEl) {
        selEl.onchange = function () {
          var tid = selEl.getAttribute('data-track-id');
          var slotVal = selEl.value;
          if (DG.Audio && DG.Audio.assignTrackToSlot) {
            DG.Audio.assignTrackToSlot(tid, slotVal);
            if (DG.Audio.sync) {
              var cm = (DG.Combat && DG.Combat.getActiveBattle && DG.Combat.getActiveBattle()) ? 'combat' : 'map';
              DG.Audio.sync(state || null, cm);
            }
            DG.Utils.showToast('Призначення треку оновлено.');
            renderSettings();
          }
        };
      });
      content.querySelectorAll('.btn-track-preview[data-track-id]').forEach(function (btnEl) {
        btnEl.onclick = function () {
          var tid = btnEl.getAttribute('data-track-id');
          if (!DG.Audio || !DG.Audio.previewLocalTrack) return;
          var np = DG.Audio.getNowPlayingInfo ? DG.Audio.getNowPlayingInfo() : null;
          if (np && np.previewTrackId === tid) {
            DG.Audio.stopPreview();
          } else {
            DG.Audio.previewLocalTrack(tid);
          }
          renderSettings();
        };
      });

      var pickAssetsBtn = byId('btn-pick-local-assets');
      var localAssetsInput = byId('input-local-assets');
      if (pickAssetsBtn && localAssetsInput && DG.Assets && DG.Assets.loadLocalAssetFiles) {
        pickAssetsBtn.onclick = function () {
          if (DG.Audio && DG.Audio.prepareForUserUpload) DG.Audio.prepareForUserUpload();
          localAssetsInput.click();
        };
        localAssetsInput.onchange = function () {
          if (!localAssetsInput.files || !localAssetsInput.files.length) return;
          var res = DG.Assets.loadLocalAssetFiles(localAssetsInput.files);
          var hasImg = res.matchedCount > 0;
          var hasAud = (res.audioMatchedCount || 0) > 0;
          if (hasImg || hasAud) {
            var parts = [];
            if (hasImg) parts.push(res.matchedCount + ' PNG');
            if (hasAud) parts.push(res.audioMatchedCount + ' аудіо-треків');
            DG.Utils.showToast('Підключено ' + parts.join(' та ') + '! Зберігаємо у кеш браузера…');
            if (state) renderAll(state);
            if (DG.Combat && DG.Combat.renderActiveBattle) DG.Combat.renderActiveBattle();
            if (hasAud && DG.Audio) {
              if (DG.Audio.sync) {
                var activeMode = (DG.Combat && DG.Combat.getActiveBattle && DG.Combat.getActiveBattle()) ? 'combat' : 'map';
                DG.Audio.sync(state || null, activeMode);
              }
              if (DG.Audio.forcePlayNow && !DG.Audio.isMuted()) {
                DG.Audio.forcePlayNow();
              }
            }
          } else {
            DG.Utils.showToast('Не знайдено сумісних PNG або аудіо-файлів у вибраній папці.', 'danger');
          }
          renderSettings();
        };
      }
      var clearAssetsBtn = byId('btn-clear-local-assets');
      if (clearAssetsBtn && DG.Assets && DG.Assets.clearLocalAssetCache) {
        clearAssetsBtn.onclick = function () {
          DG.Assets.clearLocalAssetCache().then(function () {
            DG.Utils.showToast('Кеш локальних PNG та аудіо очищено.');
            renderSettings();
          });
        };
      }
      var settingsPwaInstallBtn = byId('btn-settings-pwa-install');
      if (settingsPwaInstallBtn && DG.Main && typeof DG.Main.triggerPwaInstall === 'function') {
        settingsPwaInstallBtn.onclick = function () {
          DG.Main.triggerPwaInstall();
        };
      }
      var doneSettingsBtn = byId('btn-close-settings-done');
      if (doneSettingsBtn) {
        doneSettingsBtn.onclick = function () { closeAllModals(); };
      }
      if (DG.Assets && DG.Assets.onPackStatusChange && !openSettingsModal._packListenerBound) {
        openSettingsModal._packListenerBound = true;
        DG.Assets.onPackStatusChange(function (st) {
          var stEl = byId('settings-local-assets-status');
          if (stEl) {
            stEl.innerHTML = formatLocalPackStatusHtml(st);
          }
          var audEl = byId('settings-local-audio-status');
          if (audEl && DG.Audio && DG.Audio.getLocalAudioStatus) {
            var aSt = DG.Audio.getLocalAudioStatus();
            var tCount = aSt.totalTracks || (aSt.tracks ? aSt.tracks.length : 0);
            audEl.innerHTML = aSt.mounted
              ? '<span style="color:#2d6a36;font-weight:700;">✓ Підключено ваших треків: ' + tCount + ' — ваша музика має пріоритет на всіх картах, сезонах, темних походженнях і в кожному бою (' + (aSt.coveredSlots || aSt.matchedCount) + ' / ' + aSt.totalRegistered + ' слотів)</span>'
              : '<span style="color:#6d5a42;">Зараз звучить вбудований середньовічний саундтрек (17 треків, працює офлайн). Оберіть ваші файли <b>.mp3 / .ogg / .wav / .m4a</b> — вони автоматично замінять музику для всіх походжень, сезонів та боїв і збережуться у браузері.</span>';
          }
        });
      }
      if (DG.Audio && DG.Audio.onAudioChange && !openSettingsModal._audioListenerBound) {
        openSettingsModal._audioListenerBound = true;
        DG.Audio.onAudioChange(function () {
          var modalEl = byId('settings-modal');
          if (!modalEl || modalEl.classList.contains('hidden')) return;
          var npEl = byId('settings-now-playing');
          if (!npEl || !DG.Audio.getNowPlayingInfo) return;
          var np = DG.Audio.getNowPlayingInfo();
          var col = np.source === 'custom' ? '#2d6a36' : (np.source === 'preview' ? '#8c4b14' : (np.source === 'silent' ? '#8a2020' : '#5e4b34'));
          var pill = np.isPlaying
            ? '<span style="margin-left:8px;color:#2d6a36;font-size:11px;font-weight:700;">▸ Грає</span>'
            : '<button type="button" id="btn-audio-force-play" class="btn-parchment" style="margin-left:8px;padding:3px 10px;font-size:12px;">▸ Запустити музику</button>';
          var errLine = np.lastError
            ? '<div style="margin-top:4px;font-size:11.5px;color:#8a2020;font-weight:600;">' + DG.Utils.escapeHtml(np.lastError) + '</div>'
            : '';
          npEl.innerHTML = '<span class="soundtrack-np-kicker">Зараз грає:</span> <strong style="color:' + col + ';">' + DG.Utils.escapeHtml(np.label || '') + '</strong>' + pill + errLine;
          var fp = byId('btn-audio-force-play');
          if (fp && DG.Audio.forcePlayNow) {
            fp.onclick = function () { DG.Audio.forcePlayNow(); };
          }
        });
      }

      var exportSaveBtn = byId('btn-export-save-json');
      if (exportSaveBtn && DG.Storage && DG.Storage.downloadSaveFile) {
        exportSaveBtn.onclick = function () {
          if (state && DG.Storage.downloadSaveFile(state)) {
            DG.Utils.showToast('Резервну копію збереження завантажено (Dynasty_Save.json).');
          }
        };
      }
      var importSaveBtn = byId('btn-import-save-json');
      var importSaveInput = byId('input-import-save-json');
      if (importSaveBtn && importSaveInput && DG.Storage && DG.Storage.importSaveJson) {
        importSaveBtn.onclick = function () { importSaveInput.click(); };
        importSaveInput.onchange = function () {
          var file = importSaveInput.files && importSaveInput.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function () {
            var res = DG.Storage.importSaveJson(String(reader.result || ''));
            if (!res.ok || !res.state) {
              DG.Utils.showToast(res.error || 'Помилка імпорту збереження.', 'danger');
              return;
            }
            if (DG.Main && typeof DG.Main.loadExternalState === 'function') {
              DG.Main.loadExternalState(res.state);
              closeAllModals();
              DG.Utils.showToast('Династію «' + (res.state.dynasty && res.state.dynasty.houseName || '') + '» відновлено з файлу!');
            }
          };
          reader.readAsText(file);
        };
      }
    }

    function formatLocalPackStatusHtml(packSt) {
      if (!packSt) return '';
      var audCount = packSt.audioMatchedCount || 0;
      var audSuffix = audCount > 0 ? (' • ♪ Аудіо: ' + audCount + ' треків') : '';
      var hasAny = Boolean(packSt.mounted || audCount > 0);
      if (packSt.restoring) {
        return '<span style="color:#a06b1e;font-weight:700;">◈ Відновлення збережених PNG та аудіо з кешу браузера…</span>';
      }
      if (hasAny && packSt.saving) {
        var prog = packSt.saveTotal > 0 ? (' (' + (packSt.savedCount || 0) + ' / ' + packSt.saveTotal + ')') : '';
        return '<span style="color:#3e7a46;font-weight:700;">✓ Підключено: ' + packSt.matchedCount + ' / ' + packSt.registeredTotal + ' PNG' + audSuffix + '</span>' +
          '<div style="font-size:11px;color:#8a6a2a;margin-top:2px;">◈ Збереження у постійний кеш браузера' + prog + '…</div>';
      }
      if (hasAny && packSt.cachedInBrowser) {
        return '<span style="color:#3e7a46;font-weight:700;">✓ Підключено і збережено в браузері: ' + packSt.matchedCount + ' / ' + packSt.registeredTotal + ' PNG' + audSuffix + '</span>' +
          '<div style="font-size:11px;color:#556b46;margin-top:2px;">Усе готово — можна закривати налаштування! Скіни й музика зберігаються автоматично.</div>';
      }
      if (hasAny && packSt.cacheError) {
        return '<span style="color:#3e7a46;font-weight:700;">✓ Підключено: ' + packSt.matchedCount + ' / ' + packSt.registeredTotal + ' PNG' + audSuffix + '</span>' +
          '<div style="font-size:11px;color:#9e3c2c;margin-top:2px;">Працює в поточній сесії (кеш браузера недоступний: ' + esc(packSt.cacheError) + ').</div>';
      }
      if (hasAny) {
        return '<span style="color:#3e7a46;font-weight:700;">✓ Підключено: ' + packSt.matchedCount + ' / ' + packSt.registeredTotal + ' PNG' + audSuffix + '</span>' +
          '<div style="font-size:11px;color:#556b46;margin-top:2px;">Усе готово — можна закривати налаштування.</div>';
      }
      return '<span>Стандартні вбудовані іконки • Доступно слотів арту: ' + packSt.registeredTotal + '</span>' +
        '<div style="font-size:11px;color:#8a7e68;margin-top:2px;">Оберіть папку <b>assets</b> один раз — усі PNG і ваші аудіо-треки (<b>assets/audio/*.mp3</b>) збережуться в браузері автоматично.</div>';
    }

    renderSettings();
    openModal('settings-modal');
  }

  function openHelpModal(state) {
    var content = byId('help-modal-content');
    if (!content) return;

    content.innerHTML =
      '<div class="parchment-header">' +
        '<div>' +
          '<h2>' + icon('help', 'dg-sprite-lg') + 'Довідка та керування</h2>' +
          '<div class="parchment-subtitle">Повний перелік гарячих клавіш на ПК та сенсорних жестів на смартфоні</div>' +
        '</div>' +
      '</div>' +
      '<div class="help-grid">' +
        '<div class="parchment-card">' +
          '<h3>◈ Керування на ПК (Клавіатура та Миша)</h3>' +
          '<ul class="help-list">' +
            '<li><b>Клік по карті</b> — маршрут загону, подвійний клік — переслідування</li>' +
            '<li><b>Колесо миші / WASD / Стрілки</b> — наближення та пересування камери</li>' +
            '<li><b>Space / 1 / 2 / 3</b> — пауза і швидкість часу (1x, 2x, 4x)</li>' +
            '<li><b>C</b> — розбити / згорнути привал, <b>P</b> — маскування (для проклятих)</li>' +
            '<li><b>M</b> — політичний / ландшафтний шар, <b>H</b> — центр на загоні</li>' +
            '<li><b>R</b> — гвардія, <b>B</b> — твердиня, <b>V</b> — рада, <b>T</b> — древо, <b>L</b> — літопис, <b>K</b> — кодекс, <b>F1</b> — довідка</li>' +
            '<li><b>У бою:</b> <b>1–9</b> вибір навички, <b>W</b> почекати, <b>Space</b> кінець ходу, <b>Tab / Alt</b> смужки HP, <b>R</b> відступ, <b>+/−</b> масштаб</li>' +
          '</ul>' +
        '</div>' +
        '<div class="parchment-card">' +
          '<h3>◈ Керування на смартфоні (Сенсор)</h3>' +
          '<ul class="help-list">' +
            '<li><b>Один тап по карті</b> — прокласти маршрут або відкрити замок / локацію поруч</li>' +
            '<li><b>Проведення одним пальцем</b> — вільне перетягування карти світу чи поля бою</li>' +
            '<li><b>Зведення двома пальцями (Pinch)</b> — плавне наближення та віддалення камери</li>' +
            '<li><b>Подвійний тап по ворогу</b> — переслідування патруля</li>' +
            '<li><b>У бою:</b> тап по зеленому гексу — рух, тап по ворогу (1-й тап — прогноз удару, 2-й тап — удар), <b>» 1x/2x/3x</b> у правому верхньому куті</li>' +
            '<li><b>Швидкі кнопки внизу/згори</b> — панель династії згортається тапом по гербу Дому</li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">' +
        '<button id="btn-help-replay-onboarding" class="btn-parchment">' + icon('camp') + 'Пройти коротке навчання (3 кроки)</button>' +
        '<button id="btn-help-open-codex" class="btn-iron">' + icon('codex') + 'Відкрити Кодекс Світу</button>' +
      '</div>';

    var bOnb = byId('btn-help-replay-onboarding');
    if (bOnb) bOnb.onclick = function () {
      closeModal('help-modal');
      openOnboardingModal(state, true);
    };
    var bCod = byId('btn-help-open-codex');
    if (bCod) bCod.onclick = function () {
      closeModal('help-modal');
      if (state) openCodexModal(state);
    };
    openModal('help-modal');
  }

  function openOnboardingModal(state, forceShow) {
    if (!forceShow && DG.Storage && DG.Storage.isOnboardingDone && DG.Storage.isOnboardingDone()) return;
    var content = byId('onboarding-modal-content');
    if (!content) return;
    var step = 0;
    var steps = [
      {
        title: '1/3 • Карта світу, провіант і маскування [P]',
        icon: '◎',
        body: 'Рухайтесь по трактах (тап або клік), стежте за запасом <b>Їжі</b> (або <b>Крові</b> для Вампірів) і <b>Золота</b>. Натискайте <b>[C]</b> для привалу і відновлення сил. Якщо ваше походження «темне», перемикайте <b>Маскування [P]</b> перед входом у міста.'
      },
      {
        title: '2/3 • Поселення, найм і контракти',
        icon: '♜',
        body: 'Заходьте у замки та села для торгівлі, найму воїнів, пошуку шлюбних союзів і контрактів у тавернах. Виконуйте контракти лордів, будуйте майстерні та розбудовуйте власну <b>Твердиню [B]</b>.'
      },
      {
        title: '3/3 • Тактичний бій на гексах та супутники',
        icon: '‡',
        body: 'Стежте за <b>Очками дії (AP)</b>, <b>Втомою</b>, бонусом висоти пагорбів і фланговим оточенням. Звірів-супутників (сокіл, вовкодав, вепр) можна випускати в бій на 3 AP. В правому верхньому куті бою є перемикач темпу <b>1x / 2x / 3x</b>, а слабких ворогів (3× перевага) можна розгромити миттєвим автобоєм.'
      }
    ];

    function renderStep() {
      var st = steps[step];
      var dots = steps.map(function (_s, idx) {
        return '<span class="onboarding-dot ' + (idx === step ? 'active' : '') + '"></span>';
      }).join('');
      content.innerHTML =
        '<div class="parchment-header">' +
          '<div style="font-size:32px;line-height:1;">' + st.icon + '</div>' +
          '<div>' +
            '<h2>' + DG.Utils.escapeHtml(st.title) + '</h2>' +
            '<div class="parchment-subtitle">Короткий вступ у «Кров і Залізо»</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-card" style="font-size:14px;line-height:1.55;margin-bottom:12px;">' + st.body + '</div>' +
        '<div class="onboarding-step-dots">' + dots + '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;">' +
          '<button id="btn-onb-skip" class="btn-iron">Пропустити навчання</button>' +
          '<div style="display:flex;gap:8px;">' +
            (step > 0 ? '<button id="btn-onb-prev" class="btn-iron">← Назад</button>' : '') +
            '<button id="btn-onb-next" class="btn-parchment">' + (step < steps.length - 1 ? 'Далі →' : '‡ У похід!') + '</button>' +
          '</div>' +
        '</div>';

      var finishOnb = function () {
        if (DG.Storage && DG.Storage.setOnboardingDone) DG.Storage.setOnboardingDone(true);
        closeModal('onboarding-modal');
      };
      var bSkip = byId('btn-onb-skip');
      if (bSkip) bSkip.onclick = finishOnb;
      var bPrev = byId('btn-onb-prev');
      if (bPrev) bPrev.onclick = function () { if (step > 0) { step -= 1; renderStep(); } };
      var bNext = byId('btn-onb-next');
      if (bNext) bNext.onclick = function () {
        if (step < steps.length - 1) { step += 1; renderStep(); }
        else finishOnb();
      };
    }

    renderStep();
    openModal('onboarding-modal');
  }

  function showAchievementBanner(achievement) {
    if (!achievement) return;
    var container = byId('achievement-banner-container');
    if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') {
      if (DG.Utils && DG.Utils.showToast) {
        DG.Utils.showToast('★ Досягнення розблоковано: ' + achievement.title);
      }
      return;
    }
    var card = document.createElement('div');
    card.className = 'achievement-toast';
    card.innerHTML =
      '<div class="ach-toast-icon">' + DG.Utils.escapeHtml(achievement.icon || '★') + '</div>' +
      '<div class="ach-toast-body">' +
        '<div class="ach-toast-kicker">ДОСЯГНЕННЯ РОЗБЛОКОВАНО</div>' +
        '<div class="ach-toast-title">' + DG.Utils.escapeHtml(achievement.title) + '</div>' +
        '<div class="ach-toast-desc">' + DG.Utils.escapeHtml(achievement.desc) + '</div>' +
      '</div>';
    container.appendChild(card);
    setTimeout(function () {
      if (card.classList) card.classList.add('fade-out');
      setTimeout(function () {
        if (card.parentNode) card.parentNode.removeChild(card);
      }, 400);
    }, 4200);
  }

  function openHallOfFameModal(initialTab) {
    var content = byId('hall-of-fame-content');
    if (!content) return;
    var activeTab = initialTab === 'achievements' ? 'achievements' : 'hof';

    function renderModal() {
      var list = (DG.Meta && DG.Meta.getHallOfFame)
        ? DG.Meta.getHallOfFame()
        : ((DG.Storage && DG.Storage.getHallOfFame) ? DG.Storage.getHallOfFame() : []);
      var achProg = (DG.Meta && DG.Meta.getProgress)
        ? DG.Meta.getProgress()
        : { unlockedCount: 0, totalCount: 18, percent: 0, list: [] };

      var listHtml = list.length
        ? list.map(function (entry, idx) {
            var relicsN = typeof entry.awakenedRelics === 'number' ? entry.awakenedRelics : 0;
            var epText = entry.epitaph || entry.endingReason || '—';
            var titleTxt = entry.highestTitle || entry.title || 'Голова Дому';
            return '<div class="parchment-card hof-card">' +
              '<canvas id="hof-shield-' + idx + '" class="hof-shield" width="44" height="50"></canvas>' +
              '<div style="flex:1;min-width:0;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                  '<strong>' + (entry.isVictory ? '♛ ' : '✦ ') + 'Дім «' + DG.Utils.escapeHtml(entry.houseName) + '»</strong>' +
                  '<span class="pill-dark">' + (entry.ironman ? '‡ Ironman • ' : '') + 'Рахунок: ' + (entry.score || 0) + '</span>' +
                '</div>' +
                '<div style="font-size:12px;color:#4f3c28;margin-top:2px;">' +
                  'Титул: <b>' + DG.Utils.escapeHtml(titleTxt) + '</b> • Засновник: <b>' + DG.Utils.escapeHtml(entry.founderName) + '</b> • ' + DG.Utils.escapeHtml(entry.originName || entry.originId) +
                '</div>' +
                '<div style="font-size:11.5px;margin-top:3px;">' +
                  'Прожито: <b>' + (entry.daysSurvived || 1) + ' дн.</b> • Поколінь: <b>' + (entry.generations || 1) + '</b> • Реліквій пробуджено: <b>' + relicsN + '</b> • Перемог: <b>' + (entry.battlesWon || 0) + '</b>' +
                '</div>' +
                '<div class="hof-epitaph" style="color:' + (entry.isVictory ? '#1f5e2c' : '#7a2020') + ';">«' + DG.Utils.escapeHtml(epText) + '»</div>' +
              '</div>' +
            '</div>';
          }).join('')
        : '<div class="parchment-card"><p>Зал Слави поки що порожній. Переможіть фінальну кризу або завершіть літопис династії, щоб увіковічнити свій Дім.</p></div>';

      var achCardsHtml = (achProg.list || []).map(function (a) {
        return '<div class="parchment-card ach-card ' + (a.unlocked ? 'unlocked' : 'locked') + '">' +
          '<div class="ach-card-icon">' + DG.Utils.escapeHtml(a.icon || '★') + '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong>' + DG.Utils.escapeHtml(a.title) + '</strong>' +
              '<span class="pill-dark">' + (a.unlocked ? '✓ Відкрито' : '◆ Закрито') + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#4f3c28;margin-top:2px;">' + DG.Utils.escapeHtml(a.desc) + '</div>' +
            (a.unlocked && a.houseName
              ? '<div style="font-size:10.5px;color:#1f5e2c;margin-top:3px;">Дім «' + DG.Utils.escapeHtml(a.houseName) + '»' + (a.dayCount ? (' • ' + a.dayCount + '-й день') : '') + '</div>'
              : '') +
          '</div>' +
        '</div>';
      }).join('');

      content.innerHTML =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>★ Зал Слави та Досягнення</h2>' +
            '<div class="parchment-subtitle">Мета-прогресія династій і хроніка великих звершень (' + achProg.unlockedCount + '/' + achProg.totalCount + ' досягнень)</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-tabs" style="margin-bottom:10px;">' +
          '<button id="hof-tab-fame" class="tab-btn ' + (activeTab === 'hof' ? 'active' : '') + '">★ Зал Слави (' + list.length + ')</button>' +
          '<button id="hof-tab-ach" class="tab-btn ' + (activeTab === 'achievements' ? 'active' : '') + '">★ Досягнення (' + achProg.unlockedCount + '/' + achProg.totalCount + ')</button>' +
        '</div>' +
        (activeTab === 'hof'
          ? ('<div class="hof-list">' + listHtml + '</div>')
          : ('<div class="ach-progress-wrap">' +
               '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:4px;">' +
                 '<span>Загальний прогрес досягнень</span><span>' + achProg.unlockedCount + ' / ' + achProg.totalCount + ' (' + achProg.percent + '%)</span>' +
               '</div>' +
               '<div class="ach-progress-bar"><div class="ach-progress-fill" style="width:' + achProg.percent + '%;"></div></div>' +
             '</div>' +
             '<div class="ach-grid">' + achCardsHtml + '</div>'));

      var tFame = byId('hof-tab-fame');
      var tAch = byId('hof-tab-ach');
      if (tFame) tFame.onclick = function () { activeTab = 'hof'; renderModal(); };
      if (tAch) tAch.onclick = function () { activeTab = 'achievements'; renderModal(); };

      if (activeTab === 'hof') {
        list.forEach(function (entry, idx) {
          var c = byId('hof-shield-' + idx);
          if (c && entry.heraldry && DG.Heraldry && DG.Heraldry.drawShield) {
            var ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);
            DG.Heraldry.drawShield(ctx, 22, 2, 38, entry.heraldry);
          }
        });
      }
    }

    renderModal();
    openModal('hall-of-fame-modal');
  }

  /* ================= ЖИВІ СЮЖЕТИ, ПЕРЕРОДЖЕННЯ, ПОЛОНЕНІ, СЕЙМ ТА ТУРНІР ================= */
  function openLivingStoryModal(state, initialTab) {
    if (!state || !DG.LivingStory) return;
    DG.LivingStory.ensureSchema(state);
    var container = byId('story-modal-content');
    if (!container) return;

    var activeTab = initialTab || 'stories';
    var selectedBet = 50;

    function renderStoryModal() {
      DG.LivingStory.ensureSchema(state);
      var quests = state.storyQuests || [];
      var completed = state.completedStories || [];
      var prisoners = state.prisoners || [];
      var pacts = state.secretPacts || [];
      var fieldCmds = DG.LivingStory.getActiveFieldCommanders ? DG.LivingStory.getActiveFieldCommanders(state) : [];
      var sejm = state.pendingSejm;
      var trn = state.activeTournament;
      var bonds = state.squadBonds || [];

      var tabContent = '';

      if (activeTab === 'stories') {
        var curNature = DG.LivingStory.getLordSupernaturalNature ? DG.LivingStory.getLordSupernaturalNature(state) : null;
        var natureMeta = (curNature && DG.LivingStory.NATURE_META) ? DG.LivingStory.NATURE_META[curNature] : null;
        var natureCardHtml = natureMeta
          ? '<div class="parchment-card" style="margin-bottom:12px;border-color:' + natureMeta.color + ';border-left:5px solid ' + natureMeta.color + ';">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px;">' +
                '<h3 style="margin:0;color:#23180e;">' + DG.Utils.escapeHtml(natureMeta.badge) + '</h3>' +
                '<span class="pill-dark">Виняткова сутність закріплена</span>' +
              '</div>' +
              '<p style="margin:0 0 4px;font-size:12.5px;color:#2b1f14;"><strong>У тактичному бою:</strong> ' + DG.Utils.escapeHtml(natureMeta.combatSummary) + '</p>' +
              '<p style="margin:0;font-size:12px;color:#5a3b22;"><strong>Реакція світу:</strong> ' + DG.Utils.escapeHtml(natureMeta.worldSummary) + '</p>' +
            '</div>'
          : '<div class="parchment-card" style="margin-bottom:12px;border-left:5px solid #8a6228;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
                '<h3 style="margin:0;color:#23180e;">◈ Природа Правителя: Смертний</h3>' +
                '<span class="pill-dark">Усі шляхи долі відкриті</span>' +
              '</div>' +
              '<p style="margin:0;font-size:12px;color:#4a3723;">Виняткові переродження (Вампір, Вовкулака, Архінекромант, Паладин, Хранитель Пралісу) не вмикаються з меню — вони трапляються під час подорожей картою континенту, вимагають походів, діалогів і боїв та є взаємовиключними.</p>' +
            '</div>';

        var activeHtml = quests.length
          ? quests.map(function (q) {
              var def = DG.LivingStory.STORY_CHAINS[q.chainId];
              if (!def || !def.stages[q.stage]) return '';
              var stg = def.stages[q.stage];
              var catBadge = q.category === 'transformation' ? 'Переродження' : (q.category === 'intrigue' ? 'Інтрига' : 'Реліквія');
              var distTiles = (state.party && typeof q.targetX === 'number')
                ? Math.round(DG.Utils.dist(state.party.tileX, state.party.tileY, q.targetX, q.targetY))
                : 0;
              var isAtTarget = distTiles <= 2;
              var needsBattleNow = Boolean(q.requiresBattle && !q.battleWon);
              var isPinned = state.pinnedQuestId === q.id;
              var stepsHtml = Array.isArray(q.journalSteps) && q.journalSteps.length
                ? '<div style="margin:6px 0 9px;padding:7px 9px;background:rgba(43,31,20,0.04);border-top:1px dashed rgba(122,88,42,0.35);">' +
                    q.journalSteps.map(function (st) {
                      var mark = st.done ? (st.isTwist ? '✦' : '✓') : '▸';
                      var col = st.done ? (st.isTwist ? '#7a4f1b' : '#4f5a3e') : '#23180e';
                      return '<div style="font-size:11.5px;color:' + col + ';padding:2px 0;line-height:1.35;' + (st.done && !st.isTwist ? 'opacity:0.85;' : 'font-weight:600;') + '">' +
                        mark + ' ' + DG.Utils.escapeHtml(st.text) +
                      '</div>';
                    }).join('') +
                  '</div>'
                : '';
              var pinBtn = '<button class="btn-tiny pin-story-btn" data-qid="' + DG.Utils.escapeHtml(q.id) + '" style="padding:6px 10px;">' + (isPinned ? '✓ На трекері' : '◎ Відстежувати') + '</button>';
              var actionBar = '';
              if (q.stageReady) {
                actionBar = '<button class="btn-crimson open-story-stage-btn" data-qid="' + DG.Utils.escapeHtml(q.id) + '" style="padding:8px 14px;">§ Відкрити діалог події та зробити вибір</button>' + pinBtn;
              } else if (isAtTarget) {
                actionBar = '<button class="btn-crimson open-story-stage-btn" data-qid="' + DG.Utils.escapeHtml(q.id) + '" style="padding:8px 14px;">' + (needsBattleNow ? '‡ Розпочати сюжетний бій на місці!' : '§ Почати зустріч на місці події') + '</button>' + pinBtn;
              } else {
                actionBar =
                  '<button class="btn-iron focus-story-btn" data-x="' + q.targetX + '" data-y="' + q.targetY + '" style="padding:7px 12px;">◎ Показати орієнтир на карті (' + distTiles + ' кл.)</button>' +
                  pinBtn;
              }
              return '<div class="parchment-card" style="margin-bottom:12px;border-color:' + (isPinned ? '#b07d2b' : '#8a6228') + ';">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                  '<h3 style="margin:0;color:#2b1b0e;">§ ' + DG.Utils.escapeHtml(def.title) + '</h3>' +
                  '<span style="font-size:11.5px;color:#5a432b;font-weight:700;">' + catBadge + ' · Етап ' + (q.stage + 1) + ' / ' + def.totalStages + (isPinned ? ' · Активний трекер' : '') + '</span>' +
                '</div>' +
                (q.giverName ? '<div style="font-size:11.5px;color:#6e4a22;margin-bottom:3px;">Доручення від: <strong>' + DG.Utils.escapeHtml(q.giverName) + '</strong>' + (q.giverLocation ? (' (' + DG.Utils.escapeHtml(q.giverLocation) + ')') : '') + '</div>' : '') +
                '<div style="font-size:12.5px;font-weight:700;color:#6e3a16;margin-bottom:4px;">' + DG.Utils.escapeHtml(stg.title) + '</div>' +
                '<div style="padding:8px 10px;background:rgba(43,31,20,0.06);border:1px solid rgba(122,88,42,0.3);border-radius:4px;margin-bottom:7px;font-size:12.5px;color:#2b1f14;">' +
                  '<div><strong>Орієнтир на карті:</strong> ' + DG.Utils.escapeHtml(q.targetName || 'Незвідане місце') + ' (' + q.targetX + ', ' + q.targetY + ') · ' + (isAtTarget ? '<strong style="color:#2b6e35;">Загін на місці!</strong>' : ('відстань ~' + distTiles + ' кл.')) + '</div>' +
                  '<div style="margin-top:3px;color:#4a3520;">' + DG.Utils.escapeHtml(q.objectiveLabel || stg.objectiveLabel || '') + '</div>' +
                  (needsBattleNow ? '<div style="margin-top:3px;color:#8f1d2c;font-weight:700;">‡ Потрібна перемога в тактичному бою на місці події!</div>' : '') +
                '</div>' +
                stepsHtml +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' + actionBar + '</div>' +
              '</div>';
            }).join('')
          : '<div class="parchment-card" style="margin-bottom:12px;"><p style="margin:0;color:#4a3723;">Зараз немає активних сюжетних походів. Завітайте до замків, сіл і постоялих дворів — шукайте персонажів із міткою [!] або мандруйте картою.</p></div>';

        var allChainIds = Object.keys(DG.LivingStory.STORY_CHAINS || {});
        var legendsHtml = allChainIds.map(function (cid) {
          var def = DG.LivingStory.STORY_CHAINS[cid];
          var isActive = quests.some(function (q) { return q.chainId === cid; });
          var isDone = completed.some(function (c) { return c.chainId === cid; });
          var check = DG.LivingStory.canStartStoryChain ? DG.LivingStory.canStartStoryChain(state, cid) : { ok: true };
          var statusBadge = isActive
            ? '<span class="pill-dark good" style="white-space:nowrap;">◎ На карті</span>'
            : (isDone
              ? '<span class="pill-dark" style="white-space:nowrap;">✓ Завершено</span>'
              : (!check.ok && check.lockedByNature
                ? '<span class="pill-dark" style="background:#3b1a1e;color:#f2a6ad;white-space:nowrap;">† Запечатано</span>'
                : '<span class="pill-dark" style="opacity:0.85;white-space:nowrap;">✦ Шукайте у світі</span>'));
          return '<div style="padding:9px 11px;background:rgba(43,31,20,0.05);border:1px solid rgba(90,65,38,0.28);border-radius:4px;display:flex;flex-direction:column;justify-content:space-between;gap:5px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">' +
              '<div style="font-weight:700;font-size:12.5px;color:#2b1f14;">' + DG.Utils.escapeHtml(def.title) + '</div>' +
              '<div style="flex-shrink:0;">' + statusBadge + '</div>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#5a432b;">' + DG.Utils.escapeHtml(def.discoveryHint || def.subtitle) + '</div>' +
            (!check.ok && check.lockedByNature ? '<div style="font-size:11px;color:#8f1d2c;">' + DG.Utils.escapeHtml(check.reason) + '</div>' : '') +
          '</div>';
        }).join('');

        var doneHtml = completed.length
          ? '<div class="parchment-card" style="margin-top:12px;">' +
              '<h3 style="margin-top:0;">✓ Завершені глави історії (' + completed.length + ')</h3>' +
              completed.map(function (c) {
                return '<div style="font-size:12px;color:#3d2b1b;padding:3px 0;border-bottom:1px dashed rgba(90,65,38,0.2);">' +
                  '<strong>' + DG.Utils.escapeHtml(c.title) + '</strong> — ' + c.year + ' р. (' + DG.Utils.escapeHtml(c.outcome) + ')' +
                '</div>';
              }).join('') +
            '</div>'
          : '';

        // Особиста Амбіція Династії (гравець сам обирає мету на покоління!)
        var allAmbs = DG.LivingStory.DYNASTY_AMBITIONS || [];
        var compAmbs = state.completedAmbitions || [];
        var earnedTitles = state.earnedTitles || [];
        var curAmbObj = state.activeAmbition ? allAmbs.find(function (a) { return a.id === state.activeAmbition.id; }) : null;
        var ambSectionHtml =
          '<div class="parchment-card" style="margin-bottom:12px;border-left:5px solid #c9993a;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<h3 style="margin:0;color:#23180e;">♛ Особиста Амбіція Династії</h3>' +
              '<span class="pill-dark">' + (curAmbObj ? 'Мета обрана' : 'Оберіть власну мету') + '</span>' +
            '</div>' +
            (earnedTitles.length
              ? '<div style="font-size:12px;color:#5a3b14;margin-bottom:6px;"><strong>Здобуті титули роду:</strong> ' + earnedTitles.map(function (t) { return '♛ ' + DG.Utils.escapeHtml(t); }).join(' · ') + '</div>'
              : '') +
            (curAmbObj
              ? (function () {
                  var pr = curAmbObj.check(state);
                  var pctA = Math.min(100, Math.round(((pr.current || 0) / Math.max(1, pr.target || 1)) * 100));
                  return '<div style="padding:9px 11px;background:rgba(166,118,38,0.12);border:1px solid #9e7226;border-radius:4px;margin-bottom:8px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                      '<strong style="font-size:13.5px;color:#2b1b0e;">♛ ' + DG.Utils.escapeHtml(curAmbObj.title) + '</strong>' +
                      '<span style="font-size:11.5px;color:#6e4a16;font-weight:700;">Нагорода: «' + DG.Utils.escapeHtml(curAmbObj.rewardTitle) + '», +' + curAmbObj.rewardGold + ' зол., +' + curAmbObj.rewardFame + ' Слави</span>' +
                    '</div>' +
                    '<div style="font-size:12px;color:#4a3723;margin:3px 0 6px;">' + DG.Utils.escapeHtml(curAmbObj.desc) + '</div>' +
                    '<div style="font-size:11.5px;color:#2b1f14;font-weight:700;margin-bottom:4px;">Прогрес: ' + DG.Utils.escapeHtml(pr.label) + '</div>' +
                    '<div style="height:8px;background:rgba(43,31,20,0.16);border-radius:3px;overflow:hidden;"><div style="height:100%;width:' + pctA + '%;background:#b8862b;"></div></div>' +
                  '</div>';
                })()
              : '<p style="margin:0 0 8px;font-size:12px;color:#4a3723;">Замість нав\'язаного сюжету оберіть власну мету на покоління — за виконання ви отримаєте родовий титул, золото й Славу.</p>') +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:7px;">' +
              allAmbs.map(function (amb) {
                var isDoneA = compAmbs.indexOf(amb.id) !== -1;
                var isCurA = Boolean(curAmbObj && curAmbObj.id === amb.id);
                return '<div style="padding:7px 9px;background:rgba(43,31,20,0.05);border:1px solid ' + (isCurA ? '#b07d2b' : 'rgba(90,65,38,0.28)') + ';border-radius:4px;display:flex;flex-direction:column;justify-content:space-between;gap:5px;">' +
                  '<div>' +
                    '<div style="font-weight:700;font-size:12px;color:#2b1f14;">' + (isDoneA ? '✓ ' : (isCurA ? '♛ ' : '◈ ')) + DG.Utils.escapeHtml(amb.title) + '</div>' +
                    '<div style="font-size:11px;color:#5a432b;margin-top:2px;">Титул «' + DG.Utils.escapeHtml(amb.rewardTitle) + '» · +' + amb.rewardGold + ' зол. · +' + amb.rewardFame + ' Слави</div>' +
                  '</div>' +
                  (isDoneA
                    ? '<span class="pill-dark good" style="align-self:flex-start;">✓ Виконано</span>'
                    : (isCurA
                      ? '<span class="pill-dark" style="align-self:flex-start;">◎ Активна мета</span>'
                      : '<button class="btn-tiny btn-pick-ambition" data-amb="' + amb.id + '" style="align-self:flex-start;">Обрати цю амбіцію</button>')) +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>';

        // Трофеї прапора та виявлені іменні чудовиська
        var trophies = state.bannerTrophies || [];
        var revealedHunts = (state.monsterHunts || []).filter(function (mh) { return mh && !mh.slain && mh.revealed; });
        var tBon = DG.LivingStory.getBannerTrophyBonuses ? DG.LivingStory.getBannerTrophyBonuses(state) : null;
        var trophiesHtml =
          '<div class="parchment-card" style="margin-bottom:12px;border-left:5px solid #8f2424;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<h3 style="margin:0;color:#23180e;">⚑ Трофеї Прапора та Полювання на Чудовиськ (' + trophies.length + '/6)</h3>' +
              (tBon && (tBon.melee || tBon.defense || tBon.maxHp || tBon.resolve || tBon.initiative || tBon.goldPct)
                ? '<span class="pill-dark good">Бонуси активні в бою!</span>'
                : '<span class="pill-dark">Шукайте сліди в тавернах</span>') +
            '</div>' +
            (trophies.length
              ? '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
                  trophies.map(function (tr) {
                    return '<div style="padding:5px 9px;background:rgba(138,34,34,0.10);border:1px solid rgba(138,34,34,0.35);border-radius:4px;font-size:11.5px;color:#2b1f14;">' +
                      '<strong>⚑ ' + DG.Utils.escapeHtml(tr.name) + '</strong> <span style="color:#5a3b22;">(' + DG.Utils.escapeHtml(tr.bonusText) + ')</span>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '<p style="margin:0 0 8px;font-size:12px;color:#4a3723;">Здолайте іменних чудовиськ (Кривавий Вепр, Старший Упир, Отаман Залізний Зуб та ін.), щоб повісити їхній трофей на прапор Гвардії й отримати постійні бойові бонуси.</p>') +
            (revealedHunts.length
              ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));gap:7px;">' +
                  revealedHunts.map(function (mh) {
                    return '<div style="padding:8px 10px;background:rgba(138,34,34,0.06);border:1px solid rgba(138,34,34,0.35);border-radius:4px;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                      '<div>' +
                        '<div style="font-weight:700;font-size:12.5px;color:#5c1616;">† ' + DG.Utils.escapeHtml(mh.name) + '</div>' +
                        '<div style="font-size:11px;color:#4a3723;">' + (mh.rewardGold || 250) + ' зол. · Трофей: ' + DG.Utils.escapeHtml(mh.trophy ? mh.trophy.name : 'Реліквія') + '</div>' +
                      '</div>' +
                      '<button class="btn-tiny focus-hunt-btn" data-hx="' + mh.x + '" data-hy="' + mh.y + '">◎ На карті</button>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '<div style="font-size:11.5px;color:#6e5034;">Підказка: купуйте кухлик елю за 12 золотих у тавернах замків і сіл або мандруйте дикими краями, щоб вистежити іменних чудовиськ.</div>') +
          '</div>';

        tabContent =
          ambSectionHtml +
          trophiesHtml +
          natureCardHtml +
          activeHtml +
          '<div class="parchment-card">' +
            '<h3 style="margin:0 0 6px;">✦ Легенди та Знамення Валдорії</h3>' +
            '<p style="font-size:12px;color:#4a3723;margin-top:0;">Ці виняткові історії НЕ нав\'язуються з першого дня — ви знаходите їх самі через органічні точки знахідок на карті, наводки в тавернах та мандри світом.</p>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:8px;">' + legendsHtml + '</div>' +
          '</div>' +
          doneHtml;
      } else if (activeTab === 'prisoners') {
        if (!prisoners.length) {
          tabContent =
            '<div class="parchment-card">' +
              '<h3>‡ Темниця порожня</h3>' +
              '<p style="color:#3d2b1b;">Зустрічайте іменних Лордів та Спадкоємців у полі на карті континенту й перемагайте їх у бою або захоплюйте під час засідок послів — вони потраплять сюди як цінні заручники.</p>' +
              '<p style="font-size:12px;color:#5a432b;margin-bottom:0;">За полонених можна вимагати золото викупу, змусити ворожий Дім до миру й союзу, примусити до васалітету або прилюдно стратити, запустивши зміну влади в Домі.</p>' +
            '</div>';
        } else {
          tabContent = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:10px;">' +
            prisoners.map(function (p, idx) {
              return '<div class="parchment-card" style="border-color:#6e2424;">' +
                '<div style="display:flex;gap:12px;align-items:center;margin-bottom:10px;">' +
                  '<canvas id="prisoner-portrait-' + idx + '" width="64" height="64" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;"></canvas>' +
                  '<div>' +
                    '<div style="font-size:11px;text-transform:uppercase;letter-spacing:0.5px;color:#7a2626;font-weight:700;">' + DG.Utils.escapeHtml(p.title) + ' • Дім «' + DG.Utils.escapeHtml(p.houseName) + '»</div>' +
                    '<div style="font-size:15px;font-weight:700;color:#23180e;">' + DG.Utils.escapeHtml(p.name) + ' (' + p.age + ' р.)</div>' +
                    '<div style="font-size:12px;color:#5a432b;">Викуп: <strong>' + p.ransomGold + ' зол.</strong> • Полонено у ' + p.capturedYear + ' р.</div>' +
                  '</div>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
                  '<button class="btn-parchment prisoner-act-btn" data-pid="' + p.id + '" data-act="ransom">◈ Викуп (+' + p.ransomGold + ' зол.)</button>' +
                  '<button class="btn-iron prisoner-act-btn" data-pid="' + p.id + '" data-act="force_peace">❖ Мир і Союз</button>' +
                  '<button class="btn-iron prisoner-act-btn" data-pid="' + p.id + '" data-act="force_vassal">♛ Васалітет</button>' +
                  '<button class="btn-crimson prisoner-act-btn" data-pid="' + p.id + '" data-act="execute">† Стратити</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>';
        }
      } else if (activeTab === 'diplomacy') {
        var sejmHtml = '';
        if (sejm) {
          var maxVotes = Math.max(6, sejm.candidates.reduce(function (m, c) { return Math.max(m, c.votes || 0); }, 1));
          var candRows = sejm.candidates.map(function (c) {
            var pct = Math.min(100, Math.round(((c.votes || 0) / maxVotes) * 100));
            return '<div style="margin-bottom:8px;">' +
              '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:#2b1f14;margin-bottom:3px;">' +
                '<strong>' + (c.isPlayer ? '♛ ' : '◆ ') + DG.Utils.escapeHtml(c.name) + ' (Дім «' + DG.Utils.escapeHtml(c.houseName) + '»)</strong>' +
                '<span><strong>' + c.votes + '</strong> гол.</span>' +
              '</div>' +
              '<div style="height:10px;background:rgba(43,31,20,0.16);border-radius:3px;overflow:hidden;">' +
                '<div style="height:100%;width:' + pct + '%;background:' + (c.isPlayer ? '#a67626' : '#5c4632') + ';"></div>' +
              '</div>' +
              (!c.isPlayer
                ? '<div style="margin-top:4px;"><button class="btn-iron sejm-act-btn" data-act="endorse" data-hid="' + c.houseId + '" style="font-size:11px;padding:3px 8px;">❖ Підтримати «' + DG.Utils.escapeHtml(c.houseName) + '» (+220 зол., союз)</button></div>'
                : '') +
            '</div>';
          }).join('');
          sejmHtml =
            '<div class="parchment-card" style="margin-bottom:12px;border-color:#9e7226;">' +
              '<h3 style="margin-top:0;">♛ ' + DG.Utils.escapeHtml(sejm.title) + ' (' + sejm.year + ' р.)</h3>' +
              '<p style="font-size:12px;color:#4a3723;">Переможець виборів отримає Корону мирним шляхом без кровопролитної війни. Впливайте на виборців перед фінальним голосуванням:</p>' +
              candRows +
              '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:10px;">' +
                '<button class="btn-parchment sejm-act-btn" data-act="bribe" ' + (sejm.bribed || (state.resources.gold || 0) < 180 ? 'disabled' : '') + '>◈ Підкуп баронів (180 зол., +2 гол.)</button>' +
                '<button class="btn-iron sejm-act-btn" data-act="blackmail" ' + (sejm.blackmailed ? 'disabled' : '') + '>† Компромат (-2 конкуренту, +1 вам)</button>' +
                '<button class="btn-iron sejm-act-btn" data-act="speech" ' + (sejm.speechGiven ? 'disabled' : '') + '>★ Тронна промова (+1–2 гол.)</button>' +
                '<button class="btn-crimson sejm-act-btn" data-act="vote">♛ Провести фінальне голосування!</button>' +
              '</div>' +
            '</div>';
        } else {
          sejmHtml =
            '<div class="parchment-card" style="margin-bottom:12px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<div>' +
                  '<h3 style="margin:0 0 4px;">♛ Королівський Сейм Лордів</h3>' +
                  '<p style="margin:0;font-size:12px;color:#4a3723;">Великий Сейм скликається кожні кілька років або за вашою ініціативою для мирного обрання Короля.</p>' +
                '</div>' +
                '<button id="btn-convene-sejm" class="btn-parchment" ' + ((state.resources.gold || 0) < 150 ? 'disabled' : '') + '>♛ Скликати Сейм (150 зол.)</button>' +
              '</div>' +
            '</div>';
        }

        var pactsHtml =
          '<div class="parchment-card" style="margin-bottom:12px;">' +
            '<h3 style="margin-top:0;">❖ Таємні Пакти та Зради (' + pacts.length + ')</h3>' +
            (pacts.length
              ? pacts.map(function (sp) {
                  return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 9px;margin-bottom:6px;background:rgba(43,31,20,0.06);border:1px solid rgba(90,65,38,0.28);border-radius:4px;">' +
                    '<div style="color:#2b1f14;"><strong>Дім «' + DG.Utils.escapeHtml(sp.houseName) + '»</strong> <span style="font-size:11.5px;color:#5a432b;">(укладено ' + sp.signedYear + ' р.)</span></div>' +
                    '<button class="btn-crimson trigger-betrayal-btn" data-pact="' + sp.id + '" style="font-size:11.5px;padding:4px 10px;">† Запустити Зраду (+380 зол.)</button>' +
                  '</div>';
                }).join('')
              : '<p style="margin:0;font-size:12px;color:#5a432b;">Немає активних таємних пактів. Підписуйте їх у вкладці «Дипломатія та інтриги» будь-якого замку або через нічних послів.</p>') +
          '</div>';

        var fieldHtml =
          '<div class="parchment-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
              '<h3 style="margin:0;">◆ Іменні Лорди та Спадкоємці в поході на карті (' + fieldCmds.length + ')</h3>' +
              '<button id="btn-scout-nobles" class="btn-iron" style="font-size:11.5px;">◎ Розіслати розвідку</button>' +
            '</div>' +
            (fieldCmds.length
              ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(285px,1fr));gap:8px;">' +
                  fieldCmds.map(function (rp, idx) {
                    var c = rp.commander;
                    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px;background:rgba(43,31,20,0.06);border:1px solid rgba(90,65,38,0.3);border-radius:4px;">' +
                      '<div style="display:flex;align-items:center;gap:9px;">' +
                        '<canvas id="field-cmd-portrait-' + idx + '" width="48" height="48" style="border:1.5px solid #8a6228;border-radius:4px;background:#1b1510;"></canvas>' +
                        '<div>' +
                          '<div style="font-weight:700;font-size:12.5px;color:#2b1f14;">' + (c.isKing ? '♛ ' : '◆ ') + DG.Utils.escapeHtml(c.title + ' ' + c.name) + '</div>' +
                          '<div style="font-size:11px;color:#5a432b;">Дім «' + DG.Utils.escapeHtml(c.houseName) + '» • Бій ' + c.combat + ' / Зах ' + c.defense + '</div>' +
                        '</div>' +
                      '</div>' +
                      '<button class="btn-parchment focus-cmd-btn" data-x="' + rp.x + '" data-y="' + rp.y + '" style="font-size:11.5px;padding:4px 9px;">◎ Карта</button>' +
                    '</div>';
                  }).join('') +
                '</div>'
              : '<p style="margin:0;font-size:12px;color:#5a432b;">Зараз усі знатні лорди перебувають у своїх твердинях. Натисніть «Розіслати розвідку» або зачекайте виїзду на полювання.</p>') +
          '</div>';

        tabContent = sejmHtml + pactsHtml + fieldHtml;
      } else {
        // Вкладка Турніру та Гвардії
        var trnHtml = '';
        if (trn) {
          var roundNames = ['Раунд 1: Чвертьфінал', 'Раунд 2: Півфінал', 'Раунд 3: Гранд-Фінал'];
          var curOpp = (!trn.finished && trn.opponents && trn.opponents[trn.round]) ? trn.opponents[trn.round] : null;
          var logHtml = (trn.log || []).map(function (line) {
            return '<div style="font-size:12px;color:#2b1f14;padding:3px 0;border-bottom:1px dashed rgba(90,65,38,0.2);">' + DG.Utils.escapeHtml(line) + '</div>';
          }).join('');

          trnHtml =
            '<div class="parchment-card" style="margin-bottom:12px;border-color:#9e7226;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                '<h3 style="margin:0;">★ ' + DG.Utils.escapeHtml(trn.title) + '</h3>' +
                '<span class="pill-dark">' + (trn.finished ? (trn.won ? '★ Чемпіон!' : 'Завершено') : (roundNames[trn.round] || 'Арена')) + '</span>' +
              '</div>' +
              (curOpp
                ? ('<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:10px;background:rgba(43,31,20,0.06);border:1px solid rgba(90,65,38,0.3);border-radius:4px;margin-bottom:10px;">' +
                    '<canvas id="trn-opp-portrait" width="68" height="68" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;"></canvas>' +
                    '<div style="flex:1;min-width:190px;">' +
                      '<div style="font-size:11px;color:#7a4f1b;font-weight:700;text-transform:uppercase;">Наступний суперник на арені</div>' +
                      '<div style="font-size:16px;font-weight:700;color:#23180e;">' + DG.Utils.escapeHtml(curOpp.name) + '</div>' +
                      '<div style="font-size:12px;color:#5a432b;">' + DG.Utils.escapeHtml(curOpp.title) + ' • Сила поєдинку: <strong>' + curOpp.power + '</strong> • Головний приз: <strong>' + trn.prizeGold + ' зол. + Турнірний Клинок</strong></div>' +
                    '</div>' +
                  '</div>' +
                  (trn.round === 0
                    ? '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;font-size:12px;color:#2b1f14;">' +
                        '<strong>Ставка на перемогу (x3):</strong>' +
                        [0, 50, 120, 250].map(function (b) {
                          return '<button class="' + (selectedBet === b ? 'btn-parchment' : 'btn-iron') + ' trn-bet-btn" data-bet="' + b + '" style="font-size:11.5px;padding:3px 9px;">' + (b === 0 ? 'Без ставки' : (b + ' зол.')) + '</button>';
                        }).join('') +
                      '</div>'
                    : '<div style="font-size:12px;color:#5a432b;margin-bottom:8px;">Активна ставка на турнір: <strong>' + (trn.betGold || 0) + ' зол.</strong></div>') +
                  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;">' +
                    '<button class="btn-crimson trn-stance-btn" data-stance="aggressive">‡ Агресивний натиск<div style="font-size:10.5px;opacity:0.88;">Високий ризик, потужний удар</div></button>' +
                    '<button class="btn-parchment trn-stance-btn" data-stance="counter">◈ Контратакуючий стрій<div style="font-size:10.5px;opacity:0.88;">Надійна перевага від Захисту</div></button>' +
                    '<button class="btn-iron trn-stance-btn" data-stance="feint">❖ Хитрий фінт<div style="font-size:10.5px;opacity:0.88;">Перевага від Інтриги правителя</div></button>' +
                  '</div>')
                : '<div style="margin-bottom:10px;"><button id="btn-new-tournament" class="btn-parchment">★ Оголосити новий Королівський Турнір</button></div>') +
              (logHtml ? '<div style="margin-top:10px;">' + logHtml + '</div>' : '') +
            '</div>';
        }

        var goalsHtml = (state.roster || []).filter(function (f) { return f && f.personalGoal; }).map(function (f) {
          var g = f.personalGoal;
          var pct = Math.min(100, Math.round(((g.progress || 0) / Math.max(1, g.target || 3)) * 100));
          return '<div style="padding:8px 10px;background:rgba(43,31,20,0.06);border:1px solid rgba(90,65,38,0.28);border-radius:4px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:#2b1f14;">' +
              '<strong>' + DG.Utils.escapeHtml(f.name) + '</strong>' +
              '<span style="font-size:11.5px;color:' + (g.completed ? '#28642b' : '#6e4e26') + ';font-weight:700;">' + (g.completed ? ('✓ ' + g.rewardTitle) : ((g.progress || 0) + ' / ' + (g.target || 3) + ' битв')) + '</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#5a432b;margin:2px 0 5px;">Мрія: ' + DG.Utils.escapeHtml(g.label) + '</div>' +
            '<div style="height:7px;background:rgba(43,31,20,0.15);border-radius:3px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + (g.completed ? '#2f7a34' : '#a67626') + ';"></div></div>' +
          '</div>';
        }).join('');

        var bondsHtml = bonds.length
          ? bonds.map(function (bd) {
              var lbl = bd.type === 'brotherhood' ? '❖ Побратимство (+6 Рішучості)' : (bd.type === 'romance' ? '❖ Роман у таборі (+6 Рішучості)' : '† Суперництво (+3 Бою)');
              return '<div style="font-size:12px;color:#2b1f14;padding:4px 0;border-bottom:1px dashed rgba(90,65,38,0.22);">' +
                '<strong>' + DG.Utils.escapeHtml(bd.aName) + '</strong> &amp; <strong>' + DG.Utils.escapeHtml(bd.bName) + '</strong> — ' + lbl + ' (' + bd.year + ' р.)' +
              '</div>';
            }).join('')
          : '<p style="margin:0;font-size:12px;color:#5a432b;">У походах між бійцями Гвардії поступово зароджується побратимство, романтика або бойове суперництво.</p>';

        tabContent = trnHtml +
          '<div class="parchment-card" style="margin-bottom:12px;">' +
            '<h3 style="margin-top:0;">★ Особисті мрії бійців Гвардії</h3>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:8px;">' + (goalsHtml || '<p style="margin:0;font-size:12px;color:#5a432b;">Найміть бійців у тавернах, щоб розкрити їхні особисті цілі.</p>') + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3 style="margin-top:0;">❖ Зв\'язки та драма всередині загону (' + bonds.length + ')</h3>' +
            bondsHtml +
          '</div>';
      }

      container.innerHTML =
        '<div class="modal-header-block">' +
          '<h2>§ Живий Світ: Сюжети, Дипломатія та Арена</h2>' +
          '<div class="modal-subtitle">Переродження правителя, полонені лорди, вибори на Королівському Сеймі та Великі Турніри</div>' +
        '</div>' +
        '<div class="parchment-tabs" style="margin-bottom:12px;">' +
          '<button class="tab-btn story-tab-btn ' + (activeTab === 'stories' ? 'active' : '') + '" data-tab="stories">§ Сюжети й Переродження (' + quests.length + ')</button>' +
          '<button class="tab-btn story-tab-btn ' + (activeTab === 'prisoners' ? 'active' : '') + '" data-tab="prisoners">‡ Полонені (' + prisoners.length + ')</button>' +
          '<button class="tab-btn story-tab-btn ' + (activeTab === 'diplomacy' ? 'active' : '') + '" data-tab="diplomacy">♛ Сейм, Пакти й Лорди (' + fieldCmds.length + ')</button>' +
          '<button class="tab-btn story-tab-btn ' + (activeTab === 'tournament' ? 'active' : '') + '" data-tab="tournament">★ Турнір та Гвардія</button>' +
        '</div>' +
        tabContent;

      container.querySelectorAll('.story-tab-btn').forEach(function (btn) {
        btn.onclick = function () {
          activeTab = btn.getAttribute('data-tab');
          renderStoryModal();
        };
      });

      // Прибрано автохід із вкладки «Сюжети» — гравець самостійно прокладає маршрут картою

      container.querySelectorAll('.focus-story-btn').forEach(function (btn) {
        btn.onclick = function () {
          var sx = Number(btn.getAttribute('data-x'));
          var sy = Number(btn.getAttribute('data-y'));
          closeModal('story-modal');
          if (DG.Main && DG.Main.focusTile && !isNaN(sx) && !isNaN(sy)) {
            DG.Main.focusTile(sx, sy);
          }
        };
      });

      container.querySelectorAll('.btn-pick-ambition').forEach(function (btn) {
        btn.onclick = function () {
          var aid = btn.getAttribute('data-amb');
          if (!DG.LivingStory || !DG.LivingStory.setActiveAmbition) return;
          var res = DG.LivingStory.setActiveAmbition(state, aid);
          if (res && res.ok) {
            DG.Utils.showToast('♛ Обрано Амбіцію Династії: «' + res.ambition.title + '»!');
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderStoryModal();
          } else if (res && res.message) {
            DG.Utils.showToast(res.message, 'danger');
          }
        };
      });

      container.querySelectorAll('.focus-hunt-btn').forEach(function (btn) {
        btn.onclick = function () {
          var hx = Number(btn.getAttribute('data-hx'));
          var hy = Number(btn.getAttribute('data-hy'));
          closeModal('story-modal');
          if (DG.Main && DG.Main.focusTile && !isNaN(hx) && !isNaN(hy)) {
            DG.Main.focusTile(hx, hy);
          }
        };
      });

      container.querySelectorAll('.pin-story-btn').forEach(function (btn) {
        btn.onclick = function () {
          var qid = btn.getAttribute('data-qid');
          if (DG.LivingStory && DG.LivingStory.setPinnedObjective) {
            DG.LivingStory.setPinnedObjective(state, 'quest', qid);
          }
          renderContractTracker(state);
          renderStoryModal();
          DG.Utils.showToast('◎ Завдання закріплено на трекері карти.');
        };
      });

      container.querySelectorAll('.open-story-stage-btn').forEach(function (btn) {
        btn.onclick = function () {
          var qid = btn.getAttribute('data-qid');
          var qObj = (state.storyQuests || []).find(function (x) { return x && x.id === qid; });
          if (!qObj) return;
          closeModal('story-modal');
          if (DG.LivingStory && DG.LivingStory.checkStoryObjectiveArrival) {
            DG.LivingStory.checkStoryObjectiveArrival(state, state.party.tileX, state.party.tileY);
          }
          openStoryStageModal(state, qObj);
        };
      });

      container.querySelectorAll('.prisoner-act-btn').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.LivingStory.resolvePrisonerAction(state, btn.getAttribute('data-pid'), btn.getAttribute('data-act'));
          if (res && res.message) DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderStoryModal();
        };
      });

      var btnConvSejm = byId('btn-convene-sejm');
      if (btnConvSejm) {
        btnConvSejm.onclick = function () {
          if ((state.resources.gold || 0) < 150) {
            DG.Utils.showToast('Для скликання Сейму потрібно 150 золота.');
            return;
          }
          state.resources.gold -= 150;
          DG.LivingStory.conveneRoyalSejm(state, Math.random);
          DG.Utils.showToast('♛ Королівський Сейм скликано! Переконайте виборців і заберіть Корону!');
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderStoryModal();
        };
      }

      container.querySelectorAll('.sejm-act-btn').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.LivingStory.performSejmAction(state, btn.getAttribute('data-act'), btn.getAttribute('data-hid'));
          if (res && res.message) DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderStoryModal();
        };
      });

      container.querySelectorAll('.trigger-betrayal-btn').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.LivingStory.triggerSecretBetrayal(state, btn.getAttribute('data-pact'));
          if (res && res.message) DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderStoryModal();
        };
      });

      var btnScoutNobles = byId('btn-scout-nobles');
      if (btnScoutNobles) {
        btnScoutNobles.onclick = function () {
          var spawned = DG.LivingStory.spawnNobleFieldParty(state, Math.random);
          DG.Utils.showToast(spawned ? ('◎ Розвідка виявила в полі: ' + spawned.name) : 'Усі сусідні знатні загони вже позначені на карті.');
          DG.Storage.saveGame(state);
          renderStoryModal();
        };
      }

      container.querySelectorAll('.focus-cmd-btn').forEach(function (btn) {
        btn.onclick = function () {
          var cx = Number(btn.getAttribute('data-x'));
          var cy = Number(btn.getAttribute('data-y'));
          closeModal('story-modal');
          if (DG.Main && DG.Main.focusTile && !isNaN(cx) && !isNaN(cy)) {
            DG.Main.focusTile(cx, cy);
          }
        };
      });

      container.querySelectorAll('.trn-bet-btn').forEach(function (btn) {
        btn.onclick = function () {
          selectedBet = Number(btn.getAttribute('data-bet')) || 0;
          renderStoryModal();
        };
      });

      container.querySelectorAll('.trn-stance-btn').forEach(function (btn) {
        btn.onclick = function () {
          var res = DG.LivingStory.fightTournamentRound(state, btn.getAttribute('data-stance'), selectedBet, Math.random);
          if (res && res.message) DG.Utils.showToast(res.message);
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          renderStoryModal();
        };
      });

      var btnNewTrn = byId('btn-new-tournament');
      if (btnNewTrn) {
        btnNewTrn.onclick = function () {
          DG.LivingStory.createGrandTournament(state, Math.random);
          DG.Utils.showToast('★ Оголошено новий Великий Королівський Турнір!');
          DG.Storage.saveGame(state);
          renderStoryModal();
        };
      }

      // Відмальовуємо живі портрети полонених, польових лордів та суперника на турнірі
      if (activeTab === 'prisoners' && DG.Portrait) {
        prisoners.forEach(function (p, idx) {
          var pc = byId('prisoner-portrait-' + idx);
          if (pc) DG.Portrait.drawPortrait(pc, p, p.heraldryColor || '#6e2424');
        });
      }
      if (activeTab === 'diplomacy' && DG.Portrait) {
        fieldCmds.forEach(function (rp, idx) {
          var fc = byId('field-cmd-portrait-' + idx);
          if (fc && rp.commander) DG.Portrait.drawPortrait(fc, rp.commander, rp.commander.heraldryColor || '#8a5a2b');
        });
      }
      if (activeTab === 'tournament' && trn && !trn.finished && trn.opponents && trn.opponents[trn.round] && DG.Portrait) {
        var tc = byId('trn-opp-portrait');
        var opp = trn.opponents[trn.round];
        if (tc) DG.Portrait.drawPortrait(tc, opp, opp.color || '#c9a24b');
      }
    }

    renderStoryModal();
    openModal('story-modal');
  }

  function openFieldNobleModal(state, rp) {
    if (!state || !rp || !rp.commander) return;
    var container = byId('event-modal-content');
    if (!container) return;
    var cmd = rp.commander;
    var house = (state.houses || []).find(function (h) { return h.id === cmd.houseId; });
    var rel = house ? (house.relation || 0) : 0;

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>' + (cmd.isKing ? '♛ ' : '◆ ') + 'Зустріч у полі: ' + DG.Utils.escapeHtml(cmd.title + ' ' + cmd.name) + '</h2>' +
        '<div class="modal-subtitle">Дім «' + DG.Utils.escapeHtml(cmd.houseName) + '» • Стосунки: ' + (rel >= 0 ? '+' : '') + rel + '</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:center;margin-bottom:12px;">' +
        '<canvas id="field-noble-portrait" width="88" height="88" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;"></canvas>' +
        '<div>' +
          '<p style="margin:0 0 6px;color:#2b1f14;">На тракті ви натрапили на особистий загін, який очолює <strong>' + DG.Utils.escapeHtml(cmd.title + ' ' + cmd.name) + '</strong> (' + cmd.age + ' р.). Це не безликий патруль — ви можете порозумітися дипломатією або атакувати й узяти знатну особу в полон!</p>' +
          '<div style="font-size:12px;color:#5a432b;">Бій: <strong>' + cmd.combat + '</strong> • Захист: <strong>' + cmd.defense + '</strong> • Лідерство: <strong>' + cmd.leadership + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button id="fn-greet" class="btn-parchment">❖ Привітати шляхту й обмінятися вістями (+6 стосунків)</button>' +
        '<button id="fn-hunt" class="btn-iron" ' + ((state.resources.gold || 0) < 35 ? 'disabled' : '') + '>◈ Спільне полювання та похідний бенкет (-35 зол., +16 стос., +12 Слави)</button>' +
        '<button id="fn-attack" class="btn-crimson">‡ Напасти на загін і спробувати взяти ' + DG.Utils.escapeHtml(cmd.name) + ' у полон!</button>' +
        '<button id="fn-leave" class="btn-iron">Розійтися миром</button>' +
      '</div>';

    var cnv = byId('field-noble-portrait');
    if (cnv && DG.Portrait) DG.Portrait.drawPortrait(cnv, cmd, cmd.heraldryColor || '#8a5a2b');

    byId('fn-greet').onclick = function () {
      if (house) house.relation = DG.Utils.clamp((house.relation || 0) + 6, -100, 100);
      DG.Utils.showToast('❖ Ви ввічливо привітали ' + cmd.name + ' (+6 стосунків із Домом «' + cmd.houseName + '»).');
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      renderAll(state);
    };
    byId('fn-hunt').onclick = function () {
      if ((state.resources.gold || 0) < 35) return;
      state.resources.gold -= 35;
      state.resources.fame = (state.resources.fame || 0) + 12;
      if (house) house.relation = DG.Utils.clamp((house.relation || 0) + 16, -100, 100);
      DG.Utils.showToast('◈ Спільне полювання з ' + cmd.name + ' зміцнило повагу (+16 стос., +12 Слави)!');
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      renderAll(state);
    };
    byId('fn-attack').onclick = function () {
      if (house) {
        house.relation = DG.Utils.clamp((house.relation || 0) - 35, -100, 100);
        if (house.relation <= -40) house.isFeud = true;
      }
      closeModal('event-modal');
      openCombatModal(state, {
        roamingId: rp.id,
        kind: rp.kind,
        category: 'human',
        hostile: true,
        tier: rp.tier || 3,
        name: rp.name,
        title: 'Бій проти загону ' + cmd.title + ' ' + cmd.name,
        enemyHouseId: cmd.houseId,
        heraldryColor: cmd.heraldryColor || '#8a5a2b',
        commander: cmd
      });
    };
    byId('fn-leave').onclick = function () { closeModal('event-modal'); };

    openModal('event-modal');
  }

  function openEnvoyModal(state) {
    if (!state || !state.pendingEnvoy || !DG.LivingStory) return;
    var env = state.pendingEnvoy;
    var container = byId('event-modal-content');
    if (!container) return;

    var choicesHtml = (env.choices || []).map(function (ch) {
      return '<button class="btn-parchment envoy-choice-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:9px 12px;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</button>';
    }).join('');

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>§ ' + DG.Utils.escapeHtml(env.title) + '</h2>' +
        '<div class="modal-subtitle">Терміновий посланець від Дому «' + DG.Utils.escapeHtml(env.senderName) + '»</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:center;margin-bottom:12px;">' +
        '<canvas id="envoy-lord-portrait" width="76" height="76" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;"></canvas>' +
        '<p style="margin:0;color:#2b1f14;line-height:1.45;">' + DG.Utils.escapeHtml(env.desc) + '</p>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + choicesHtml + '</div>';

    var cnv = byId('envoy-lord-portrait');
    var portraitTarget = env.heirRef || env.senderLord;
    if (cnv && portraitTarget && DG.Portrait) {
      DG.Portrait.drawPortrait(cnv, portraitTarget, '#8a5a2b');
    }

    container.querySelectorAll('.envoy-choice-btn').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.LivingStory.resolveDiplomaticEnvoy(state, btn.getAttribute('data-cid'));
        if (res && res.message) DG.Utils.showToast(res.message);
        closeModal('event-modal');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
      };
    });

    openModal('event-modal');
  }

  function openStoryDiscoveryModal(state) {
    if (!state || !state.pendingStoryDiscovery || !DG.LivingStory) return;
    var disc = state.pendingStoryDiscovery;
    var container = byId('event-modal-content');
    if (!container) return;

    var catLabel = disc.category === 'transformation' ? 'Виняткове Переродження' : (disc.category === 'intrigue' ? 'Велика Інтрига' : 'Легендарна Реліквія');
    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>✦ Виняткова Зустріч у Дорозі: ' + DG.Utils.escapeHtml(disc.title) + '</h2>' +
        '<div class="modal-subtitle">' + catLabel + ' • Подія на великій карті Валдорії</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:center;margin-bottom:12px;border-color:#9e7226;">' +
        '<canvas id="story-disc-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
        '<div>' +
          (disc.npc ? '<div style="font-size:11.5px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(disc.npc.name + ' • ' + disc.npc.title) + '</div>' : '') +
          '<p style="margin:0;color:#2b1f14;line-height:1.5;">' + DG.Utils.escapeHtml(disc.prompt) + '</p>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button id="btn-sdisc-accept" class="btn-crimson" style="text-align:left;padding:10px 14px;">▸ Зупинити загін, підійти ближче й вступити в діалог</button>' +
        '<button id="btn-sdisc-decline" class="btn-iron" style="text-align:left;padding:9px 14px;">Обійти стороною й не втручатися</button>' +
      '</div>';

    var cnv = byId('story-disc-portrait');
    if (cnv && disc.npc && DG.Portrait) {
      DG.Portrait.drawPortrait(cnv, disc.npc, '#8a6228');
    }

    byId('btn-sdisc-accept').onclick = function () {
      var res = DG.LivingStory.acceptPendingStoryDiscovery(state);
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      flashSaved();
      renderAll(state);
      if (res && res.ok && res.quest) {
        if (res.openStageNow && res.quest.stageReady) {
          openStoryStageModal(state, res.quest);
        } else {
          DG.Utils.showToast('§ Орієнтир «' + res.quest.title + '» позначено на карті біля «' + res.quest.targetName + '»!');
        }
      }
    };
    byId('btn-sdisc-decline').onclick = function () {
      DG.LivingStory.declinePendingStoryDiscovery(state);
      closeModal('event-modal');
      DG.Storage.saveGame(state);
      renderAll(state);
    };

    openModal('event-modal');
  }

  function openStoryStageModal(state, quest) {
    if (!state || !quest || !DG.LivingStory) return;
    var def = DG.LivingStory.STORY_CHAINS[quest.chainId];
    var stg = def && def.stages[quest.stage];
    if (!def || !stg) return;
    var container = byId('event-modal-content');
    if (!container) return;

    var needsBattleNow = Boolean(quest.requiresBattle && !quest.battleWon);
    var actionsHtml = '';

    if (needsBattleNow) {
      var bEnc = DG.LivingStory.getStoryBattleEncounter(state, quest.id);
      actionsHtml =
        '<div class="parchment-card" style="background:rgba(138,24,38,0.08);border-color:#8f1d2c;margin-bottom:10px;">' +
          '<div style="font-weight:700;color:#7a1824;margin-bottom:4px;">‡ На вашому шляху — ворог!</div>' +
          '<div style="font-size:12.5px;color:#2b1f14;">' + DG.Utils.escapeHtml(quest.objectiveLabel || stg.objectiveLabel) + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<button id="btn-story-launch-battle" class="btn-crimson" style="padding:10px 14px;">‡ Вступити в тактичний бій: ' + DG.Utils.escapeHtml((bEnc && bEnc.title) || stg.title) + '</button>' +
          '<button id="btn-story-stage-close" class="btn-iron">Відступити й підготувати Гвардію</button>' +
        '</div>';
    } else if (!quest.stageReady) {
      actionsHtml =
        '<p style="color:#5a432b;font-size:12.5px;">Дістаньтеся місця події «' + DG.Utils.escapeHtml(quest.targetName || '') + '» власним маршрутом на карті.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button id="btn-story-stage-focus" class="btn-parchment">◎ Показати орієнтир на карті</button>' +
          '<button id="btn-story-stage-close" class="btn-iron">Закрити</button>' +
        '</div>';
    } else {
      actionsHtml = '<div style="display:flex;flex-direction:column;gap:8px;">' +
        stg.choices.map(function (ch) {
          return '<button class="btn-parchment story-stage-choice-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:10px 13px;width:100%;display:block;">' +
            '<div style="font-weight:700;color:#23180e;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</div>' +
            (ch.hint ? '<div style="font-size:11.5px;color:#5a432b;margin-top:3px;">' + DG.Utils.escapeHtml(ch.hint) + '</div>' : '') +
          '</button>';
        }).join('') +
      '</div>';
    }

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>§ ' + DG.Utils.escapeHtml(def.title) + '</h2>' +
        '<div class="modal-subtitle">' + DG.Utils.escapeHtml(stg.title) + ' • Етап ' + (quest.stage + 1) + ' / ' + def.totalStages + ' • ' + DG.Utils.escapeHtml(quest.targetName || '') + '</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;">' +
        '<canvas id="story-stage-npc-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
        '<div>' +
          (stg.npc ? '<div style="font-size:12px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(stg.npc.name + ' — ' + stg.npc.title) + '</div>' : '') +
          '<p style="margin:0;color:#2b1f14;line-height:1.5;">' + DG.Utils.escapeHtml(needsBattleNow ? (quest.objectiveLabel || stg.desc) : stg.desc) + '</p>' +
        '</div>' +
      '</div>' +
      actionsHtml;

    var cnv = byId('story-stage-npc-portrait');
    if (cnv && stg.npc && DG.Portrait) {
      DG.Portrait.drawPortrait(cnv, stg.npc, '#8a6228');
    }

    var battleBtn = byId('btn-story-launch-battle');
    if (battleBtn) {
      battleBtn.onclick = function () {
        var enc = DG.LivingStory.getStoryBattleEncounter(state, quest.id);
        closeModal('event-modal');
        if (enc && DG.Main && DG.Main.launchCombat) {
          DG.Main.launchCombat(enc);
        }
      };
    }
    var closeBtn = byId('btn-story-stage-close');
    if (closeBtn) {
      closeBtn.onclick = function () { closeModal('event-modal'); };
    }
    var focusStageBtn = byId('btn-story-stage-focus');
    if (focusStageBtn) {
      focusStageBtn.onclick = function () {
        closeModal('event-modal');
        if (DG.Main && DG.Main.focusTile && typeof quest.targetX === 'number') {
          DG.Main.focusTile(quest.targetX, quest.targetY);
        }
      };
    }

    container.querySelectorAll('.story-stage-choice-btn').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.LivingStory.advanceStoryChoice(state, quest.id, btn.getAttribute('data-cid'));
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        if (res && res.nextTarget && DG.Main && DG.Main.focusTile) {
          DG.Utils.showToast('§ Наступний орієнтир на карті: «' + res.nextTarget.name + '»!');
        }
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
      };
    });

    openModal('event-modal');
  }

  function openNpcQuestDialogueModal(state, giver, onAccepted) {
    if (!state || !giver || !DG.LivingStory) return;
    var container = byId('event-modal-content');
    if (!container) return;
    var def = DG.LivingStory.STORY_CHAINS && DG.LivingStory.STORY_CHAINS[giver.chainId];
    var askedMap = {};
    var currentReply = giver.greeting;

    function renderDialogue() {
      var qaHtml = (giver.dialogueQA || []).map(function (qa, qIdx) {
        var asked = Boolean(askedMap[qIdx]);
        return '<button class="btn-parchment npc-qa-btn" data-qidx="' + qIdx + '" style="text-align:left;padding:8px 12px;width:100%;opacity:' + (asked ? '0.72' : '1') + ';">' +
          (asked ? '✓ ' : '? ') + DG.Utils.escapeHtml(qa.q) +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="modal-header-block">' +
          '<h2>§ Розмова: ' + DG.Utils.escapeHtml(giver.name) + '</h2>' +
          '<div class="modal-subtitle">' + DG.Utils.escapeHtml(giver.title) + ' · ' + DG.Utils.escapeHtml(giver.locationName || 'Валдорія') + '</div>' +
        '</div>' +
        '<div class="parchment-card" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;border-color:#966c28;">' +
          '<canvas id="npc-dlg-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
          '<div style="flex:1;">' +
            '<div style="font-size:12px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(def ? def.title : giver.hookBadge) + '</div>' +
            '<p style="margin:0;color:#2b1f14;line-height:1.5;font-size:13.5px;">' + DG.Utils.escapeHtml(currentReply) + '</p>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px;">' + qaHtml + '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          (!giver.isLocalInformant && giver.chainId
            ? '<button id="btn-npc-accept-quest" class="btn-crimson" style="flex:1;padding:10px 14px;">▸ Прийняти завдання («' + DG.Utils.escapeHtml(def ? def.title : 'Похід') + '»)</button>' +
              '<button id="btn-npc-decline-quest" class="btn-iron" style="padding:10px 14px;">Не зараз</button>'
            : '<button id="btn-npc-decline-quest" class="btn-parchment" style="flex:1;padding:10px 14px;">Подякувати за відомості й повернутися</button>') +
        '</div>';

      var cnv = byId('npc-dlg-portrait');
      if (cnv && DG.Portrait) DG.Portrait.drawPortrait(cnv, giver, '#8a6228');

      container.querySelectorAll('.npc-qa-btn').forEach(function (btn) {
        btn.onclick = function () {
          var qIdx = Number(btn.getAttribute('data-qidx'));
          var qa = giver.dialogueQA && giver.dialogueQA[qIdx];
          if (!qa) return;
          askedMap[qIdx] = true;
          currentReply = qa.a;
          renderDialogue();
        };
      });

      var bAcc = byId('btn-npc-accept-quest');
      if (bAcc) bAcc.onclick = function () {
        var res = DG.LivingStory.acceptNpcQuest(state, giver.chainId, giver);
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        if (res && res.ok) {
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          if (typeof onAccepted === 'function') onAccepted(res.quest);
        }
      };

      var bDec = byId('btn-npc-decline-quest');
      if (bDec) bDec.onclick = function () {
        closeModal('event-modal');
      };
    }

    renderDialogue();
    openModal('event-modal');
  }

  function openQuestRoadTwistModal(state) {
    if (!state || !state.pendingQuestTwist || !DG.LivingStory) return;
    var tw = state.pendingQuestTwist;
    var container = byId('event-modal-content');
    if (!container) return;

    var choicesHtml = (tw.choices || []).map(function (ch) {
      return '<button class="btn-parchment qtwist-choice-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:10px 13px;width:100%;display:block;">' +
        '<div style="font-weight:700;color:#23180e;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</div>' +
        (ch.hint ? '<div style="font-size:11.5px;color:#5a432b;margin-top:3px;">' + DG.Utils.escapeHtml(ch.hint) + '</div>' : '') +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>✦ Несподіваний Поворот у Дорозі: ' + DG.Utils.escapeHtml(tw.title) + '</h2>' +
        '<div class="modal-subtitle">Завдання «' + DG.Utils.escapeHtml(tw.questTitle) + '» · На шляху до «' + DG.Utils.escapeHtml(tw.targetName) + '»</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;border-color:#9e7226;">' +
        '<canvas id="qtwist-npc-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
        '<div>' +
          (tw.npc ? '<div style="font-size:12px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(tw.npc.name + ' — ' + tw.npc.title) + '</div>' : '') +
          '<p style="margin:0;color:#2b1f14;line-height:1.5;">' + DG.Utils.escapeHtml(tw.desc) + '</p>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + choicesHtml + '</div>';

    var cnv = byId('qtwist-npc-portrait');
    if (cnv && tw.npc && DG.Portrait) DG.Portrait.drawPortrait(cnv, tw.npc, '#8a6228');

    container.querySelectorAll('.qtwist-choice-btn').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.LivingStory.resolveQuestRoadTwist(state, btn.getAttribute('data-cid'));
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
      };
    });

    openModal('event-modal');
  }

  function openEscortDilemmaModal(state, dilemma, onStartCombat) {
    if (!state || !dilemma || !DG.World) return;
    var container = byId('event-modal-content');
    if (!container) return;

    var choicesHtml = (dilemma.choices || []).map(function (ch) {
      return '<button class="btn-parchment escort-dil-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:10px 13px;width:100%;display:block;">' +
        '<div style="font-weight:700;color:#23180e;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</div>' +
        (ch.hint ? '<div style="font-size:11.5px;color:#5a432b;margin-top:3px;">' + DG.Utils.escapeHtml(ch.hint) + '</div>' : '') +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>◈ Подія на Тракті: ' + DG.Utils.escapeHtml(dilemma.title) + '</h2>' +
        '<div class="modal-subtitle">Супровід каравану · Неочікувана зустріч без обов\'язкового бою</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;border-color:#966c28;">' +
        '<canvas id="escort-dil-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
        '<div>' +
          (dilemma.npc ? '<div style="font-size:12px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(dilemma.npc.name + ' — ' + dilemma.npc.title) + '</div>' : '') +
          '<p style="margin:0;color:#2b1f14;line-height:1.5;">' + DG.Utils.escapeHtml(dilemma.desc) + '</p>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + choicesHtml + '</div>';

    var cnv = byId('escort-dil-portrait');
    if (cnv && dilemma.npc && DG.Portrait) DG.Portrait.drawPortrait(cnv, dilemma.npc, '#8a6228');

    container.querySelectorAll('.escort-dil-btn').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.World.resolveEscortDilemma(state, dilemma, btn.getAttribute('data-cid'));
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (res && res.startCombat && typeof onStartCombat === 'function') {
          onStartCombat(res.startCombat);
        } else {
          state.paused = false;
        }
      };
    });

    openModal('event-modal');
  }

  function openContractEventModal(state, ev, onStartCombat) {
    if (!state || !ev || !DG.World) return;
    var container = byId('event-modal-content');
    if (!container) return;

    var choicesHtml = (ev.choices || []).map(function (ch) {
      return '<button class="btn-parchment ctr-ev-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:10px 13px;width:100%;display:block;">' +
        '<div style="font-weight:700;color:#23180e;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</div>' +
        (ch.hint ? '<div style="font-size:11.5px;color:#5a432b;margin-top:3px;">' + DG.Utils.escapeHtml(ch.hint) + '</div>' : '') +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>§ Контракт: ' + DG.Utils.escapeHtml(ev.title) + '</h2>' +
        '<div class="modal-subtitle">Вирішальний вибір на місці виконання контракту</div>' +
      '</div>' +
      '<div class="parchment-card" style="display:flex;gap:14px;align-items:flex-start;margin-bottom:12px;border-color:#966c28;">' +
        '<canvas id="ctrev-npc-portrait" width="84" height="84" style="border:2px solid #8a6228;border-radius:4px;background:#1b1510;flex-shrink:0;"></canvas>' +
        '<div>' +
          (ev.npc ? '<div style="font-size:12px;font-weight:700;color:#7a3e1a;margin-bottom:4px;">' + DG.Utils.escapeHtml(ev.npc.name + ' — ' + ev.npc.title) + '</div>' : '') +
          '<p style="margin:0;color:#2b1f14;line-height:1.5;">' + DG.Utils.escapeHtml(ev.desc) + '</p>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' + choicesHtml + '</div>';

    var cnv = byId('ctrev-npc-portrait');
    if (cnv && ev.npc && DG.Portrait) DG.Portrait.drawPortrait(cnv, ev.npc, '#8a6228');

    container.querySelectorAll('.ctr-ev-btn').forEach(function (btn) {
      btn.onclick = function () {
        var res = DG.World.resolveContractEvent(state, ev, btn.getAttribute('data-cid'));
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        if (res && res.completed && DG.Audio) DG.Audio.playSfx('coins');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (res && res.startCombat && typeof onStartCombat === 'function') {
          onStartCombat(res.startCombat);
        }
      };
    });

    openModal('event-modal');
  }

  function openWorldDiscoveryModal(state, disc) {
    if (!state || !disc || !DG.LivingStory) return;
    var tpl = (DG.LivingStory.WORLD_DISCOVERY_TEMPLATES || []).find(function (t) { return t.id === disc.templateId; });
    if (!tpl) return;
    var container = byId('event-modal-content');
    if (!container) return;
    state.paused = true;

    var choicesHtml = (tpl.choices || []).map(function (ch) {
      var noGold = ch.costGold && (state.resources.gold || 0) < ch.costGold;
      var noFood = ch.costFood && (state.resources.food || 0) < ch.costFood;
      return '<button class="btn-parchment wdisc-choice-btn" data-cid="' + DG.Utils.escapeHtml(ch.id) + '" style="text-align:left;padding:10px 12px;" ' + (noGold || noFood ? 'disabled' : '') + '>' +
        '<div style="font-weight:700;font-size:13px;">▸ ' + DG.Utils.escapeHtml(ch.label) + '</div>' +
        (ch.hint ? '<div style="font-size:11.5px;opacity:0.84;margin-top:2px;">' + DG.Utils.escapeHtml(ch.hint) + '</div>' : '') +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>' + DG.Utils.escapeHtml(tpl.glyph || '✦') + ' ' + DG.Utils.escapeHtml(tpl.title) + '</h2>' +
        '<div class="modal-subtitle">Випадкова знахідка на карті світу (' + disc.x + ', ' + disc.y + ')</div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:12px;">' +
        '<p style="margin:0;font-size:13.5px;line-height:1.5;color:#2b1f14;">' + DG.Utils.escapeHtml(tpl.desc) + '</p>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        choicesHtml +
        '<button id="wdisc-leave-btn" class="btn-iron" style="margin-top:4px;">Відступити й оглянути пізніше</button>' +
      '</div>';

    container.querySelectorAll('.wdisc-choice-btn').forEach(function (btn) {
      btn.onclick = function () {
        var cid = btn.getAttribute('data-cid');
        var res = DG.LivingStory.resolveWorldDiscoveryChoice(state, disc.id, cid);
        closeModal('event-modal');
        if (res && res.message) DG.Utils.showToast(res.message);
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (res && res.combatEncounter && DG.Main && DG.Main.launchCombat) {
          DG.Main.launchCombat(res.combatEncounter);
        } else if (res && res.revealedLead && DG.Main && DG.Main.focusTile && typeof res.revealedLead.x === 'number') {
          DG.Main.focusTile(res.revealedLead.x, res.revealedLead.y);
        } else if (res && res.startedQuest && DG.Main && DG.Main.focusTile && typeof res.startedQuest.targetX === 'number') {
          DG.Main.focusTile(res.startedQuest.targetX, res.startedQuest.targetY);
        }
      };
    });

    var bLeave = byId('wdisc-leave-btn');
    if (bLeave) bLeave.onclick = function () { closeModal('event-modal'); };

    openModal('event-modal');
  }

  function openMonsterHuntModal(state, hunt) {
    if (!state || !hunt || !DG.LivingStory) return;
    var container = byId('event-modal-content');
    if (!container) return;
    state.paused = true;

    container.innerHTML =
      '<div class="modal-header-block">' +
        '<h2>† Полювання на чудовисько: ' + DG.Utils.escapeHtml(hunt.name) + '</h2>' +
        '<div class="modal-subtitle">Іменна загроза краю • Рівень небезпеки: ' + (hunt.tier || 2) + '</div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:12px;border-left:4px solid #8f2424;">' +
        '<p style="margin:0 0 8px;font-size:13.5px;line-height:1.5;color:#2b1f14;">' + DG.Utils.escapeHtml(hunt.desc || '') + '</p>' +
        '<div style="font-size:12.5px;color:#4a3723;"><strong>Нагорода за голову:</strong> +' + (hunt.rewardGold || 250) + ' золота, +' + (hunt.rewardFame || 50) + ' Слави, +12 стосунків із місцевим Домом.</div>' +
        (hunt.trophy
          ? '<div style="margin-top:6px;padding:7px 9px;background:rgba(138,34,34,0.08);border:1px solid rgba(138,34,34,0.3);border-radius:4px;font-size:12px;color:#3d1818;">' +
              '<strong>⚑ Трофей для Прапора Гвардії:</strong> ' + DG.Utils.escapeHtml(hunt.trophy.name) + ' — ' + DG.Utils.escapeHtml(hunt.trophy.bonusText) +
            '</div>'
          : '') +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
        '<button id="mhunt-fight-btn" class="btn-crimson" style="padding:10px 14px;">‡ Вийти на бій із «' + DG.Utils.escapeHtml(hunt.name) + '»!</button>' +
        '<button id="mhunt-leave-btn" class="btn-iron">Відступити та підготувати загін</button>' +
      '</div>';

    var bFight = byId('mhunt-fight-btn');
    if (bFight) {
      bFight.onclick = function () {
        closeModal('event-modal');
        var enc = DG.LivingStory.getMonsterHuntEncounter(state, hunt);
        if (enc && DG.Main && DG.Main.launchCombat) {
          DG.Main.launchCombat(enc);
        }
      };
    }
    var bLeave = byId('mhunt-leave-btn');
    if (bLeave) bLeave.onclick = function () { closeModal('event-modal'); };

    openModal('event-modal');
  }

  DG.UI = {
    UI_SPRITE_ICONS: UI_SPRITE_ICONS,
    icon: icon,
    openModal: openModal,
    closeModal: closeModal,
    closeAllModals: closeAllModals,
    flashSaved: flashSaved,
    showWorldNewsBanner: showWorldNewsBanner,
    renderAll: renderAll,
    renderTopBar: renderTopBar,
    updateHistoricalClock: updateHistoricalClock,
    renderContractTracker: renderContractTracker,
    openCouncilModal: openCouncilModal,
    renderLeftPanel: renderLeftPanel,
    renderEventLog: renderEventLog,
    renderNearbyHud: renderNearbyHud,
    openCastleModal: openCastleModal,
    openStrongholdModal: openStrongholdModal,
    openCrisisAlertModal: openCrisisAlertModal,
    openCrisisWarRoomModal: openCrisisWarRoomModal,
    openPoiModal: openPoiModal,
    openCampConflictModal: openCampConflictModal,
    openVendettaSummaryModal: openVendettaSummaryModal,
    openRosterModal: openRosterModal,
    openCombatModal: openCombatModal,
    handleCombatKeydown: handleCombatKeydown,
    openEncounterModal: openEncounterModal,
    getEncounterEscapeChance: getEncounterEscapeChance,
    openChronicleModal: openChronicleModal,
    openLivingStoryModal: openLivingStoryModal,
    openStoryDiscoveryModal: openStoryDiscoveryModal,
    openStoryStageModal: openStoryStageModal,
    openNpcQuestDialogueModal: openNpcQuestDialogueModal,
    openQuestRoadTwistModal: openQuestRoadTwistModal,
    openWorldDiscoveryModal: openWorldDiscoveryModal,
    openMonsterHuntModal: openMonsterHuntModal,
    openEscortDilemmaModal: openEscortDilemmaModal,
    openContractEventModal: openContractEventModal,
    openFieldNobleModal: openFieldNobleModal,
    openEnvoyModal: openEnvoyModal,
    openCodexModal: openCodexModal,
    openChildLifecycleModal: openChildLifecycleModal,
    openFamilyModal: openFamilyModal,
    openRoadEventModal: openRoadEventModal,
    openNewGameModal: openNewGameModal,
    openSaveManagerModal: openSaveManagerModal,
    openSettingsModal: openSettingsModal,
    openHelpModal: openHelpModal,
    openOnboardingModal: openOnboardingModal,
    openHallOfFameModal: openHallOfFameModal,
    showAchievementBanner: showAchievementBanner,
    ORIGIN_THUMB_PATHS: ORIGIN_THUMB_PATHS,
    resolveOriginPreviewArtSrc: resolveOriginPreviewArtSrc,
    openAutoResolveSummaryModal: openAutoResolveSummaryModal
  };
})(window.DG = window.DG || {});
