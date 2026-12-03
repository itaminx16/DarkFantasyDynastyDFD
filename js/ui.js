(function (DG) {
  'use strict';

  var activeCastleTab = 'court';
  var selectedMarriageTargetId = null;
  var activeShopSubTab = 'buy';
  var shopCompareFighterId = null;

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

  var UI_SPRITE_ALIASES = {
    crown: 'chancellor',
    dynasty: 'chancellor',
    king: 'chancellor',
    fame: 'chancellor',
    trophy: 'talent_search',
    achievement: 'talent_search',
    sword: 'combat',
    arms: 'combat',
    weapon: 'combat',
    axe: 'combat',
    bow: 'marshal',
    armor: 'forged_arms',
    shield: 'marshal',
    smithy: 'forged_arms',
    anvil: 'forged_arms',
    hammer: 'forged_arms',
    food: 'grain',
    meat: 'grain',
    harvest: 'grain',
    blood: 'wine',
    wine_cup: 'wine',
    potion: 'maester',
    alchemy: 'maester',
    poison: 'spices',
    herb: 'spices',
    heal: 'maester',
    medicine: 'maester',
    skull: 'bestiary',
    undead: 'bestiary',
    beast: 'bestiary',
    wolf: 'bestiary',
    bat: 'bestiary',
    monster: 'bestiary',
    scroll: 'diplomacy',
    contract: 'diplomacy',
    treaty: 'diplomacy',
    gold: 'taxes',
    coin: 'taxes',
    trade: 'caravan',
    market: 'caravan',
    workshop: 'caravan',
    book: 'codex',
    learn: 'codex',
    education: 'codex',
    candle: 'lore',
    ritual: 'lore',
    eye: 'spymaster',
    stealth: 'spymaster',
    cloak: 'spymaster',
    prison: 'iron',
    chains: 'iron',
    key: 'spymaster',
    map: 'scouting',
    scout: 'scouting',
    weather: 'scouting',
    sun: 'amber',
    fire: 'amber',
    torch: 'amber',
    moon: 'lore',
    night: 'lore',
    forest: 'timber',
    tree: 'timber',
    spring: 'timber',
    autumn: 'grain',
    winter: 'iron',
    settings: 'help',
    time: 'help',
    calendar: 'help',
    warning: 'help',
    village: 'outpost',
    stronghold: 'castle'
  };

  function resolveSpriteIconKey(key) {
    if (!key) return null;
    var k = String(key).trim();
    if (UI_SPRITE_ICONS[k]) return k;
    if (UI_SPRITE_ALIASES[k] && UI_SPRITE_ICONS[UI_SPRITE_ALIASES[k]]) return UI_SPRITE_ALIASES[k];
    return null;
  }

  function icon(key, sizeClass) {
    var resolved = resolveSpriteIconKey(key);
    var def = resolved ? UI_SPRITE_ICONS[resolved] : null;
    if (!def) return '';
    var cls = 'dg-sprite-icon' + (sizeClass ? (' ' + sizeClass) : '');
    return '<span class="' + cls + '" style="background-image:url(\'' + def.sheet + '\');background-position:' + (def.col * 50) + '% ' + (def.row * 50) + '%"></span>';
  }

  function renderIconToken(tok, sizeClass) {
    if (!tok) return '';
    if (resolveSpriteIconKey(tok)) return icon(tok, sizeClass);
    return '';
  }

  function renderEventBannerHtml(kind, seed) {
    if (!DG.Assets || typeof DG.Assets.getEventBannerSrc !== 'function') return '';
    var src = DG.Assets.getEventBannerSrc(kind, seed);
    if (!src) return '';
    return '<img class="event-art-banner" src="' + src + '" alt="" />';
  }

  function renderBuildingIconHtml(bKey, fallbackKey) {
    var uiKey = 'bld_' + bKey;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="stronghold-bld-icon" src="' + src + '" alt="" />';
    }
    return renderIconToken(fallbackKey || 'castle');
  }

  function renderInjuryIconHtml(injId) {
    var mappedId = injId === 'lame' ? 'crushed_knee' : injId;
    var uiKey = 'inj_' + mappedId;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="injury-mini-icon" src="' + src + '" alt="" />';
    }
    return icon('maester', 'dg-sprite-sm');
  }

  function renderTraitIconHtml(traitId) {
    var uiKey = 'trait_' + traitId;
    var src = (DG.Assets && typeof DG.Assets.getUiIconSrc === 'function') ? DG.Assets.getUiIconSrc(uiKey) : null;
    if (src) {
      return '<img class="trait-mini-icon" src="' + src + '" alt="" />';
    }
    return '✦ ';
  }

  function openModal(id) {
    var el = byId(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    var el = byId(id);
    if (el) el.classList.add('hidden');
  }

  function closeAllModals() {
    [
      'castle-modal', 'council-modal', 'chronicle-modal', 'family-modal',
      'event-modal', 'new-game-modal', 'roster-modal', 'perk-confirm-modal',
      'combat-modal', 'codex-modal', 'save-manager-modal', 'settings-modal',
      'help-modal', 'hall-of-fame-modal', 'onboarding-modal'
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

  function getItemSlotBadgeLabel(it) {
    if (!it) return 'Предмет';
    if (it.isCompanionItem) return 'Звір-супутник';
    if (it.isConsumable || it.slot === 'consumable') return 'Витратник';
    if (it.slot === 'weapon') return it.isRanged ? 'Дальня зброя' : 'Зброя';
    if (it.slot === 'shield') return it.isBanner ? 'Прапор' : 'Щит';
    if (it.slot === 'helmet') return 'Шолом';
    if (it.slot === 'armor') return 'Панцир';
    if (it.slot === 'accessory') return 'Аксесуар';
    return 'Спорядження';
  }

  function getItemTradeIconHtml(itemId, titleAttr) {
    var src = (DG.Assets && DG.Assets.getItemIconSrc)
      ? DG.Assets.getItemIconSrc(itemId)
      : (DG.ItemIcons ? DG.ItemIcons.getItemIconDataURL(itemId) : '');
    var fallbackSrc = DG.ItemIcons ? DG.ItemIcons.getItemIconDataURL(itemId) : '';
    return src
      ? '<img class="shop-item-icon" src="' + src + '" alt="" title="' + DG.Utils.escapeHtml(titleAttr || '') + '" onerror="if(this.dataset.fb!==\'1\'){this.dataset.fb=\'1\';this.src=\'' + fallbackSrc + '\';}" />'
      : '';
  }

  function buildItemCompareDiffHtml(it, fighter) {
    if (!it || !fighter || !fighter.equipment) return '';
    if (it.isConsumable || it.slot === 'consumable') {
      return '<div class="shop-diff-line muted-note">Споряджається у сумку бійця (1–4)</div>';
    }
    var slotKey = it.slot;
    if (!slotKey || ['weapon', 'shield', 'helmet', 'armor', 'accessory'].indexOf(slotKey) === -1) return '';
    var eqId = fighter.equipment[slotKey];
    var eqIt = eqId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[eqId] : null;
    if (!eqIt) {
      return '<div class="shop-diff-line"><span style="color:#6d5638;">Порівн.:</span> <span class="diff-pos">Порожній слот (пряме підсилення)</span></div>';
    }
    var deltas = [];
    if (slotKey === 'weapon') {
      var avgNew = ((it.minDmg || 0) + (it.maxDmg || 0)) / 2;
      var avgOld = ((eqIt.minDmg || 0) + (eqIt.maxDmg || 0)) / 2;
      var dDmg = Math.round(avgNew - avgOld);
      if (dDmg !== 0) deltas.push('<span class="' + (dDmg > 0 ? 'diff-pos' : 'diff-neg') + '">' + (dDmg > 0 ? '+' : '') + dDmg + ' сер. шкоди</span>');
      var dFatW = (it.fatCost || 0) - (eqIt.fatCost || 0);
      if (dFatW !== 0) deltas.push('<span class="' + (dFatW < 0 ? 'diff-pos' : 'diff-neg') + '">' + (dFatW > 0 ? '+' : '') + dFatW + ' Вт. уд.</span>');
    } else if (slotKey === 'armor' || slotKey === 'helmet') {
      var dArm = (it.armor || 0) - (eqIt.armor || 0);
      if (dArm !== 0) deltas.push('<span class="' + (dArm > 0 ? 'diff-pos' : 'diff-neg') + '">' + (dArm > 0 ? '+' : '') + dArm + ' броні</span>');
      var dFatP = (it.maxFatPenalty || 0) - (eqIt.maxFatPenalty || 0);
      if (dFatP !== 0) deltas.push('<span class="' + (dFatP < 0 ? 'diff-pos' : 'diff-neg') + '">' + (dFatP > 0 ? '+' : '') + dFatP + ' штр. Вт.</span>');
    } else if (slotKey === 'shield') {
      var dDef = (it.defBonus || 0) - (eqIt.defBonus || 0);
      if (dDef !== 0) deltas.push('<span class="' + (dDef > 0 ? 'diff-pos' : 'diff-neg') + '">' + (dDef > 0 ? '+' : '') + dDef + ' Зах.</span>');
    } else if (slotKey === 'accessory') {
      if (it.isCompanionItem) {
        var cTpl = DG.Data.COMPANION_TEMPLATES && DG.Data.COMPANION_TEMPLATES[it.companionType || it.id];
        if (cTpl) deltas.push('<span class="diff-pos">HP ' + cTpl.hp + ' • ' + cTpl.minDmg + '–' + cTpl.maxDmg + ' шк.</span>');
      }
    }
    return '<div class="shop-diff-line"><span style="color:#6d5638;">Зараз: ' + DG.Utils.escapeHtml(eqIt.name) + '</span>' +
      (deltas.length ? (' • ' + deltas.join(', ')) : ' • <span style="color:#6d5638;">Рівноцінно</span>') + '</div>';
  }

  function renderEquipmentTradePanel(state, opts) {
    var o = opts || {};
    var isHere = o.isHere !== false;
    var loc = o.loc || null;
    var taxMult = o.taxMult || 1.0;
    var sections = Array.isArray(o.sections) ? o.sections : [];
    var armory = state.armory || [];
    var allFighters = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
    if (!shopCompareFighterId || !allFighters.some(function (f) { return f && f.id === shopCompareFighterId; })) {
      shopCompareFighterId = allFighters[0] ? allFighters[0].id : null;
    }
    var cmpFighter = allFighters.find(function (f) { return f && f.id === shopCompareFighterId; }) || null;

    var tabsHtml =
      '<div class="shop-tabs">' +
        '<button class="tab-btn btn-shop-subtab ' + (activeShopSubTab === 'buy' ? 'active' : '') + '" data-shoptab="buy">' + icon('caravan') + 'Асортимент крамниці (Купити)</button>' +
        '<button class="tab-btn btn-shop-subtab ' + (activeShopSubTab === 'sell' ? 'active' : '') + '" data-shoptab="sell">' + icon('taxes') + 'Мій Обоз (Продати • ' + armory.length + '/48)</button>' +
      '</div>';

    var panelBody = '';
    if (activeShopSubTab === 'buy') {
      var compareBar = allFighters.length
        ? '<div class="shop-compare-bar">' +
            '<label for="shop-compare-select">Порівняти спорядження з бійцем:</label>' +
            '<select id="shop-compare-select" class="shop-compare-fighter-select">' +
              allFighters.map(function (f) {
                return '<option value="' + f.id + '" ' + (f.id === shopCompareFighterId ? 'selected' : '') + '>' + DG.Utils.escapeHtml(f.name) + ' (' + DG.Utils.escapeHtml(f.role || 'Боєць') + ')</option>';
              }).join('') +
            '</select>' +
          '</div>'
        : '';

      var sectionsHtml = sections.map(function (sec) {
        var ids = sec.items || [];
        if (!ids.length) return '';
        var cards = ids.map(function (itId) {
          var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itId] : null;
          if (!it) return '';
          var itPrice = (DG.Economy && DG.Economy.getMarketItemPrice)
            ? DG.Economy.getMarketItemPrice(state, itId, { loc: loc, taxMult: taxMult })
            : Math.max(5, Math.round((it.price || 50) * taxMult));
          var scMult = (loc && DG.WorldSim && DG.WorldSim.getScarcityMultiplier)
            ? DG.WorldSim.getScarcityMultiplier(state, loc, it)
            : 1.0;
          var scTag = scMult > 1 ? '<span class="pill-dark bad" style="font-size:10px;">Дефіцит ×' + scMult.toFixed(1) + '</span>' : '';
          var canBuyIt = isHere && (state.resources.gold || 0) >= itPrice && armory.length < 48;
          var statTxt = formatItemSummary(it) || it.desc || '';
          var descTxt = (it.desc && it.desc !== statTxt) ? it.desc : '';
          var diffHtml = buildItemCompareDiffHtml(it, cmpFighter);
          return '<div class="shop-item-card">' +
            '<div class="shop-item-head">' +
              getItemTradeIconHtml(itId, it.name) +
              '<div class="shop-item-meta">' +
                '<div class="shop-item-title-row"><strong>' + DG.Utils.escapeHtml(it.name) + '</strong><span class="shop-slot-badge">' + getItemSlotBadgeLabel(it) + '</span>' + scTag + '</div>' +
                (statTxt ? '<div class="shop-item-stats">' + DG.Utils.escapeHtml(statTxt) + '</div>' : '') +
                (descTxt ? '<div class="shop-item-desc">' + DG.Utils.escapeHtml(descTxt) + '</div>' : '') +
                diffHtml +
              '</div>' +
            '</div>' +
            '<div class="shop-item-actions">' +
              '<button class="btn-parchment btn-tiny btn-trade-buy-item" data-item-id="' + itId + '" ' + (canBuyIt ? '' : 'disabled') + '>Купити • ' + itPrice + ' зол.</button>' +
            '</div>' +
          '</div>';
        }).join('');
        return '<div class="shop-section-block">' +
          (sec.title ? '<h4 class="shop-section-title">' + (sec.iconHtml || '') + DG.Utils.escapeHtml(sec.title) + '</h4>' : '') +
          '<div class="shop-items-grid">' + cards + '</div>' +
        '</div>';
      }).join('');

      panelBody = compareBar + (sectionsHtml || '<p class="muted-note">Товарів немає в наявності.</p>');
    } else {
      if (!armory.length) {
        panelBody = '<p class="muted-note">У вашому обозі зараз немає жодного предмета на продаж.</p>';
      } else {
        panelBody = '<div class="shop-items-grid">' +
          armory.map(function (itId, idx) {
            var it = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[itId] : null;
            if (!it) return '';
            var isLocked = Boolean(it.isRelic || it.isFamed || it.isNamed || it.isHeirloom);
            var sellP = (DG.Roster && DG.Roster.getItemSellPrice) ? DG.Roster.getItemSellPrice(it) : Math.max(5, Math.round((it.price || 20) * 0.4));
            var statTxt = formatItemSummary(it) || it.desc || '';
            return '<div class="shop-item-card' + (isLocked ? ' shop-item-locked' : '') + '">' +
              '<div class="shop-item-head">' +
                getItemTradeIconHtml(itId, it.name) +
                '<div class="shop-item-meta">' +
                  '<div class="shop-item-title-row"><strong>' + DG.Utils.escapeHtml(it.name) + '</strong><span class="shop-slot-badge">' + getItemSlotBadgeLabel(it) + '</span></div>' +
                  (statTxt ? '<div class="shop-item-stats">' + DG.Utils.escapeHtml(statTxt) + '</div>' : '') +
                '</div>' +
              '</div>' +
              '<div class="shop-item-actions">' +
                (isLocked
                  ? '<span class="pill-dark">Реліквія (не продається)</span>'
                  : '<button class="btn-iron btn-tiny btn-trade-sell-item" data-arm-idx="' + idx + '" ' + (isHere ? '' : 'disabled') + '>Продати (+' + sellP + ' зол.)</button>') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      }
    }

    return '<div class="parchment-card shop-trade-card" style="margin-top:10px;">' +
      (o.headerHtml || '') +
      tabsHtml +
      (!isHere ? '<p class="muted-note" style="margin-bottom:6px;">Підведіть загін до мурів, щоб купувати або продавати спорядження.</p>' : '') +
      panelBody +
    '</div>';
  }

  function bindEquipmentTradeHandlers(container, state, opts, rerenderFn) {
    if (!container) return;
    var o = opts || {};
    container.querySelectorAll('.btn-shop-subtab').forEach(function (btn) {
      btn.onclick = function () {
        activeShopSubTab = btn.getAttribute('data-shoptab') || 'buy';
        if (rerenderFn) rerenderFn('');
      };
    });
    var cmpSel = container.querySelector('.shop-compare-fighter-select');
    if (cmpSel) {
      cmpSel.onchange = function () {
        shopCompareFighterId = cmpSel.value;
        if (rerenderFn) rerenderFn('');
      };
    }
    container.querySelectorAll('.btn-trade-buy-item').forEach(function (btn) {
      btn.onclick = function () {
        var itId = btn.getAttribute('data-item-id');
        var mRes = DG.Economy && DG.Economy.buyMarketItem
          ? DG.Economy.buyMarketItem(state, itId, { loc: o.loc || null, taxMult: o.taxMult || 1.0 })
          : { ok: false };
        if (mRes.message) DG.Utils.showToast(mRes.message);
        if (!mRes.ok) return;
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (rerenderFn) rerenderFn(mRes.message);
      };
    });
    container.querySelectorAll('.btn-trade-sell-item').forEach(function (btn) {
      btn.onclick = function () {
        var idx = Number(btn.getAttribute('data-arm-idx'));
        var gold = DG.Roster && DG.Roster.sellArmoryItem ? DG.Roster.sellArmoryItem(state, idx) : 0;
        if (!gold) return;
        if (DG.Audio) DG.Audio.playSfx('coins');
        var msg = 'Продано предмет з обозу за +' + gold + ' зол.';
        DG.Utils.showToast(msg, 'good');
        DG.Storage.saveGame(state);
        flashSaved();
        renderAll(state);
        if (rerenderFn) rerenderFn(msg);
      };
    });
  }

  function isSlaveMarketLocation(state, loc, house) {
    if (!state || !loc) return false;
    if (loc.type === 'cursed_haven' || loc.type === 'orc_stronghold') return true;
    if (house && house.kingdomIndex === 1) return true;
    if (state.blackMarkets && loc.id && state.blackMarkets[loc.id]) return true;
    return false;
  }

  function isRansomLocation(loc, house) {
    if (!loc) return false;
    if (loc.type === 'village' || loc.type === 'crossroads') return true;
    if (loc.isCapital || loc.houseId || (house && !house.isPlayer)) return true;
    return false;
  }

  function findNearbyTradeContext(state) {
    if (!state || !state.world || !state.party) return { slaveMarket: false, ransomTown: false };
    var px = state.party.tileX;
    var py = state.party.tileY;
    var nearCastle = (state.world.castles || []).find(function (c) {
      return Math.abs(c.x - px) <= 2 && Math.abs(c.y - py) <= 2;
    });
    if (nearCastle) {
      var ch = (state.houses || []).find(function (h) { return h.id === nearCastle.houseId; });
      return {
        slaveMarket: isSlaveMarketLocation(state, nearCastle, ch),
        ransomTown: Boolean(ch && !ch.isPlayer && ch.relation >= -40)
      };
    }
    var nearPoi = (state.world.pois || []).find(function (p) {
      return !p.defeated && Math.abs(p.x - px) <= 2 && Math.abs(p.y - py) <= 2;
    });
    if (nearPoi) {
      var ph = (state.houses || []).find(function (h) { return h.id === nearPoi.houseId; });
      return {
        slaveMarket: isSlaveMarketLocation(state, nearPoi, ph),
        ransomTown: isRansomLocation(nearPoi, ph)
      };
    }
    return { slaveMarket: false, ransomTown: false };
  }

  function renderCaptiveMarketCard(state, title, isHere) {
    var caps = state.captives || [];
    if (!caps.length) return '';
    return '<div class="parchment-card" style="margin-top:10px;border-color:#5c2020;">' +
      '<h3>' + icon('spymaster') + DG.Utils.escapeHtml(title || 'Торгівля полоненими (Колодки)') + '</h3>' +
      '<p style="font-size:11.5px;">Місцеві наглядачі та работорговці готові викупити бранців із ваших колодок (ціна залежить від рівня й рідкісності).</p>' +
      '<div class="smithy-recipes-grid">' +
        caps.map(function (c) {
          var p = (DG.Roster && DG.Roster.getCaptiveSellPrice) ? DG.Roster.getCaptiveSellPrice(state, c) : 70;
          return '<div class="smithy-recipe-row">' +
            '<span><strong>' + DG.Utils.escapeHtml(c.name || 'Полонений') + '</strong> <small>(Рів. ' + (c.level || 1) + ' • ' + DG.Utils.escapeHtml(c.role || '') + ')</small></span>' +
            '<button class="btn-tiny btn-sell-captive-town" data-cid="' + c.id + '" ' + (isHere === false ? 'disabled' : '') + '>Продати (+' + p + ' зол.)</button>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function bindCaptiveMarketHandlers(container, state, rerenderFn) {
    if (!container) return;
    container.querySelectorAll('.btn-sell-captive-town').forEach(function (btn) {
      btn.onclick = function () {
        if (!DG.Roster || !DG.Roster.performCaptiveAction) return;
        var res = DG.Roster.performCaptiveAction(state, btn.getAttribute('data-cid'), 'sell_slave');
        DG.Utils.showToast(res.message);
        if (res.ok) {
          DG.Storage.saveGame(state);
          flashSaved();
          renderAll(state);
          if (rerenderFn) rerenderFn(res.message);
        }
      };
    });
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
      var tagHtml = '';
      if (scarcity > 1) {
        tagHtml = '<span class="trade-bargain-sell" style="background:#8a1c1c;color:#fff;padding:1px 5px;border-radius:4px;">'+ icon('camp', 'dg-sprite-sm') + 'Дефіцит ×'+ scarcity.toFixed(1) + '!</span>';
      } else if (gDef.region === regionId) {
        tagHtml = '<span class="trade-bargain-buy">▼ Дешево (' + DG.Utils.escapeHtml(regionLbl) + ')</span>';
      } else if (buyPrice >= Math.round(gDef.basePrice * 1.35)) {
        tagHtml = '<span class="trade-bargain-sell">▲ Попит!</span>';
      }
      var canBuy = isPartyHere && stock > 0 && state.resources.gold >= buyPrice && cargoUsed < cargoMax;
      var canSell = isPartyHere && ownedQty > 0;
      return '<div class="smithy-recipe-row">' +
        '<span>' + (renderIconToken(gid) || renderIconToken(gDef.icon)) + '<strong>' + DG.Utils.escapeHtml(gDef.name) + '</strong> <small>(Запас: ' + stock + ', у возі: ' + ownedQty + ')</small> ' + tagHtml + '</span>' +
        '<span style="display:flex;gap:4px;">' +
          '<button class="btn-tiny btn-trade-buy" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-gid="' + gid + '" ' + (canBuy ? '' : 'disabled') + '>Куп. ' + buyPrice + '</button>' +
          '<button class="btn-tiny btn-trade-sell" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-gid="' + gid + '" ' + (canSell ? '' : 'disabled') + '>Прод. ' + sellPrice + '</button>' +
        '</span>' +
      '</div>';
    }).join('');

    return '<div class="parchment-card" style="margin-top:10px;">' +
      '<h3>' + icon('caravan', 'dg-sprite-lg') + 'Регіональний Ринок (' + DG.Utils.escapeHtml(regionLbl) + ') • Обоз: ' + cargoUsed + '/' + cargoMax + '</h3>' +
      '<p style="font-size:11.5px;margin-bottom:6px;">Купуйте місцеві товари дешевше в регіоні походження та везіть на продаж у віддалені землі.</p>' +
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
      ? '<div style="margin:6px 0;font-size:11px;"><strong>'+ icon('marshal', 'dg-sprite-sm') + 'Охорона з резерву (до 3):</strong> '+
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
            var escC = (pc.escortIds && pc.escortIds.length) ? (' • <span style="color:#2b6e3f;">'+ icon('marshal', 'dg-sprite-sm') + 'Охорона: '+ pc.escortIds.length + '</span>') : '';
            return '<div>• <strong>'+ DG.Utils.escapeHtml(pc.name) + '</strong>'+ escC + ' — '+ (pc.underAttack ? '<span style="color:#b52b2b;font-weight:700;"> ПІД НАПАДОМ ('+ (pc.rescueDaysLeft || 0) + ' дн.)!</span>' : ('прибуток через '+ (pc.daysUntilPayout || 10) + ' дн.')) + '</div>';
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
        '<h3>'+ icon('timber') + 'Священні Гаї Древньої Пущі</h3>'+
        '<p class="muted-note">Лісовик не зводить людських майстерень у містах — станьте на лісовому тайлі та натисніть « Пробудити гай» (+28 зол. і +12 їжі/тиж.).</p>'+
      '</div>';
    }
    DG.WorldSim.ensureEconomySchema(state);
    var built = (state.workshops || []).find(function (w) { return w.locId === locId; });
    if (built) {
      var wDefB = DG.Data.WORKSHOP_TYPES[built.typeId];
      return '<div class="parchment-card" style="margin-top:10px;">' +
        '<h3>' + icon('caravan') + 'Власна майстерня у «' + DG.Utils.escapeHtml(locName) + '»</h3>' +
        '<p>' + (wDefB ? (renderIconToken(wDefB.icon, 'dg-sprite-sm') + '<strong>' + DG.Utils.escapeHtml(wDefB.name) + '</strong>') : 'Майстерня') + ' працює та приносить <strong>~+' + (wDefB ? wDefB.weeklyBaseGold : 32) + ' зол./тиждень</strong>.</p>' +
        renderPlayerCaravanGuildBlock(state) +
      '</div>';
    }
    var btns = Object.keys(DG.Data.WORKSHOP_TYPES).map(function (wtId) {
      var wDef = DG.Data.WORKSHOP_TYPES[wtId];
      var canBuild = state.resources.gold >= wDef.cost;
      return '<div class="smithy-recipe-row">' +
        '<span>' + renderIconToken(wDef.icon, 'dg-sprite-sm') + '<strong>' + DG.Utils.escapeHtml(wDef.name) + '</strong> <small>(~+' + wDef.weeklyBaseGold + ' зол./тиж.)</small></span>' +
        '<button class="btn-tiny btn-build-workshop" data-loc-id="' + DG.Utils.escapeHtml(locId) + '" data-wtype="' + wtId + '" ' + (canBuild ? '' : 'disabled') + '>Збудувати (' + wDef.cost + ' зол.)</button>' +
      '</div>';
    }).join('');
    return '<div class="parchment-card" style="margin-top:10px;">' +
      '<h3>' + icon('caravan') + 'Заснувати власну майстерню</h3>' +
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
    if (state.world && Array.isArray(state.world.roamingParties)) {
      var pCaravans = state.world.roamingParties.filter(function (rp) { return rp.kind === 'player_caravan'; }).length;
      passiveDaily += Math.round(pCaravans * 6.25);
    }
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
    var sModsTop = (DG.World && DG.World.getSeasonModifiers) ? DG.World.getSeasonModifiers(state) : { foodMult: 1, id: 'spring', name: 'Весна', icon: 'timber', desc: '' };
    var foodPill = byId('pill-food');
    var foodLabelEl = foodPill ? foodPill.querySelector('.res-label') : null;
    var foodIconEl = foodPill ? foodPill.querySelector('.res-icon') : null;
    if (state.originId === 'vampire') {
      var bloodVal = Math.floor(state.resources.blood || 0);
      var maxBloodVal = state.resources.maxBlood || 200;
      if (foodLabelEl) foodLabelEl.textContent = 'Кров';
      if (foodIconEl) foodIconEl.innerHTML = icon('blood', 'dg-sprite-sm');
      byId('res-food').innerHTML = bloodVal + '/' + maxBloodVal + ' <small>(Спрага)</small>';
      if (foodPill) {
        foodPill.classList.add('pill-blood');
        foodPill.classList.toggle('res-danger', bloodVal < 20);
        foodPill.title = 'Запас Крові зграї вампірів (добувається укусами в бою та з полонених у Темниці)';
      }
    } else {
      if (foodLabelEl) foodLabelEl.textContent = 'Їжа';
      if (foodIconEl) foodIconEl.textContent = '❧';
      var baseUpkeep = DG.Roster ? DG.Roster.getDailyFoodUpkeep(state) : DG.World.FOOD_PER_TRAVEL_DAY;
      var upkeep = baseUpkeep * (sModsTop.foodMult || 1);
      var foodDays = Math.floor(food / Math.max(0.15, upkeep));
      byId('res-food').innerHTML = food + '/' + maxFood + ' <small>(~' + foodDays + ' дн.)</small>';
      if (foodPill) {
        foodPill.classList.remove('pill-blood');
        foodPill.classList.toggle('res-danger', foodDays < 3);
        foodPill.title = 'Провіант загону (витрачається під час походів та очікування)';
      }
    }

    var rosterBtn = byId('btn-roster');
    if (rosterBtn && Array.isArray(state.roster)) {
      var resCnt = Array.isArray(state.reserve) ? state.reserve.length : 0;
      var maxActTop = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
      rosterBtn.innerHTML = '<img class="ui-btn-icon" src="assets/ui/ui_roster_emblem.png" alt="" />Гвардія (' + state.roster.length + '/' + maxActTop + (resCnt ? ' +' + resCnt : '') + ') <kbd class="map-kbd">R</kbd>';
    }

    var strongholdBtn = byId('btn-stronghold');
    if (strongholdBtn && DG.Stronghold && DG.Stronghold.getActiveBaseInfo) {
      var bInfo = DG.Stronghold.getActiveBaseInfo(state);
      var bArtMap = (DG.Assets && DG.Assets.BASE_ART_SLOTS) || {};
      if (bInfo) {
        var bImgSrc = bArtMap[bInfo.type] || 'assets/base_castle.png';
        strongholdBtn.innerHTML = '<img class="ui-btn-icon" src="' + bImgSrc + '" alt="" />' + DG.Utils.escapeHtml(bInfo.type === 'castle' ? 'Замок' : bInfo.name.split(' ')[0]) + ' <kbd class="map-kbd">B</kbd>';
        strongholdBtn.title = bInfo.name + ' — ' + bInfo.subtitle + ' [B]';
      } else {
        var futProf = DG.Stronghold.getBaseProfile ? DG.Stronghold.getBaseProfile(state) : { id: 'castle', icon: 'castle', name: 'База' };
        var fImgSrc = bArtMap[futProf.id] || 'assets/base_castle.png';
        strongholdBtn.innerHTML = '<img class="ui-btn-icon" src="' + fImgSrc + '" alt="" />База (0/1) <kbd class="map-kbd">B</kbd>';
        strongholdBtn.title = 'Зведення Аванпосту (1 500 зол.) або бази («' + futProf.name + '» за 10 000 зол.) [B]';
      }
    }

    var mapDisgBtn = byId('btn-map-disguise');
    if (mapDisgBtn && DG.Roster && DG.Roster.hasCursedInParty) {
      var cMapChk = DG.Roster.hasCursedInParty(state);
      if (cMapChk.hasCursed) {
        mapDisgBtn.classList.remove('hidden', 'disguise-on', 'disguise-off');
        mapDisgBtn.classList.add(cMapChk.disguised ? 'disguise-on' : 'disguise-off');
        mapDisgBtn.innerHTML = '<img class="ui-btn-icon" src="' + (cMapChk.disguised ? 'assets/item_padded_surcoat.png' : 'assets/units/vamp_01.png') + '" alt="" />' + (cMapChk.disguised ? 'Маскування: УВІМК' : 'Маскування: ВИМК') + ' <kbd class="map-kbd">P</kbd>';
      } else {
        mapDisgBtn.classList.add('hidden');
      }
    }

    renderContractTracker(state);
    byId('res-fame').textContent = String(Math.floor(state.resources.fame));
    var sInfo = DG.Utils.getSeasonInfo ? DG.Utils.getSeasonInfo(state.date.month) : { id: 'spring', icon: 'timber', name: DG.Utils.getSeasonName(state.date.month), desc: '' };
    var sEl = byId('res-season');
    if (sEl) {
      var sIconHtml = renderIconToken(sInfo.icon, 'dg-sprite-sm');
      sEl.innerHTML = sIconHtml + DG.Utils.escapeHtml(sInfo.name);
      sEl.classList.remove('season-winter', 'season-autumn');
      if (sInfo.id === 'winter') sEl.classList.add('season-winter');
      else if (sInfo.id === 'autumn') sEl.classList.add('season-autumn');
      sEl.title = sInfo.desc || sInfo.name;
      if (sEl.parentElement) sEl.parentElement.title = sInfo.desc || sInfo.name;
    }
    byId('res-date').textContent = DG.Utils.formatDateWithSeason
      ? DG.Utils.formatDateWithSeason(state.date)
      : DG.Utils.formatDate(state.date);

    var rd = state.realmDiplomacy || { status: 'PEACE' };
    var pill = byId('realm-status-pill');
    var pillTxt = byId('realm-status-text');
    if (pill && pillTxt) {
      pill.classList.remove('peace', 'war', 'truce');
      if (state.crisis && state.crisis.active && DG.Data.CRISES[state.crisis.active]) {
        var cDef = DG.Data.CRISES[state.crisis.active];
        pill.classList.add('war');
        pill.style.cursor = 'pointer';
        pill.title = cDef.desc + ' (Натисніть, щоб відкрити Штаб Кризи)';
        pillTxt.textContent = ' '+ cDef.shortName + '(Загроза: '+ state.crisis.threatRemaining + ')';
        pill.onclick = function () { openCrisisWarRoomModal(state); };
      } else {
        pill.style.cursor = 'default';
        pill.onclick = null;
        if (rd.status === 'WAR') {
          pill.classList.add('war');
          pillTxt.textContent = 'Війна Півночі й Півдня';
        } else if (rd.status === 'TRUCE') {
          pill.classList.add('truce');
          pillTxt.textContent = 'Перемир\'я Королівств';
        } else {
          pill.classList.add('peace');
          pillTxt.textContent = '⚜ Мир у краї';
        }
      }
    }

    var pauseBtn = byId('btn-pause');
    if (pauseBtn) {
      pauseBtn.classList.toggle('paused', Boolean(state.paused));
      pauseBtn.textContent = state.paused ? '▶' : '||';
    }

    var speedBtns = document.querySelectorAll('.speed-btn');
    speedBtns.forEach(function (btn) {
      var sp = Number(btn.getAttribute('data-speed'));
      btn.classList.toggle('active', !state.paused && sp === state.speed);
    });

    syncMusicToggleButton(state);
    updateHistoricalClock(state);
  }

  function updateHistoricalClock(state) {
    var clockEl = byId('historical-clock');
    if (!clockEl || !state) return;
    var info = (DG.World && typeof DG.World.getDayPhaseInfo === 'function')
      ? DG.World.getDayPhaseInfo(state)
      : { id: 'morning', name: 'Ранок', icon: 'sun', progress: 0.25, angleDeg: 90, isNight: false };
    var iconEl = byId('clock-phase-icon');
    var nameEl = byId('clock-phase-name');
    var needleEl = byId('clock-dial-needle');
    var fillEl = byId('clock-day-fill');
    var clockIconHtml = renderIconToken(info.icon, 'dg-sprite-sm');
    if (iconEl && iconEl.innerHTML !== clockIconHtml) iconEl.innerHTML = clockIconHtml;
    if (nameEl && nameEl.textContent !== info.name) nameEl.textContent = info.name;
    if (needleEl) needleEl.style.transform = 'rotate(' + info.angleDeg + 'deg)';
    if (fillEl) fillEl.style.width = Math.round(Math.max(0, Math.min(1, info.progress)) * 100) + '%';
    var nextClass = 'historical-clock phase-' + info.id;
    if (clockEl.className !== nextClass) clockEl.className = nextClass;
    var dayNum = state.day || 1;
    clockEl.title = info.name + ' (День ' + dayNum + (info.isNight ? ' — ніч, підвищений ризик темряви' : ' — світлий час доби') + ')';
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
        if (muteBtn) muteBtn.classList.toggle('is-muted', Boolean(DG.Audio.isMuted() || DG.Audio.getVolume() <= 0));
      });
    }
    var off = (DG.Audio.isMusicMuted && DG.Audio.isMusicMuted()) || (DG.Audio.getVolume && DG.Audio.getVolume() <= 0);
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

    var ctr = state.activeContract;
    if (!ctr) {
      box.classList.add('hidden');
      return;
    }

    var pct = DG.Utils.clamp(Number(ctr.progress || 0), 0, 100);
    var daysTxt = typeof ctr.daysLeft === 'number' ? (ctr.daysLeft + ' дн.') : '—';
    var objTxt = ctr.objective || ctr.desc || ctr.title;
    var escortNote = state.party && state.party.escortRoamingId === ctr.escortRoamingId && ctr.kind === 'escort_caravan'
      ? ' • <span style="color:#8fd19a;">Автосупровід дорогами</span>'
      : '';

    body.innerHTML =
      '<div class="contract-tracker-head">' +
        '<div class="contract-tracker-title"><img class="ui-inline-icon" src="assets/ui/ui_scroll.png" alt="" />' + DG.Utils.escapeHtml(ctr.title) + '</div>' +
        '<span style="font-size:11px;color:#f0c048;white-space:nowrap;">+' + (ctr.rewardGold || 0) + ' зол.</span>' +
      '</div>' +
      '<div style="font-size:11.5px;color:#d6c7a9;margin-bottom:5px;">' + DG.Utils.escapeHtml(objTxt) + escortNote + '</div>' +
      '<div class="contract-tracker-meta">' +
        '<span>Наймач: ' + DG.Utils.escapeHtml(ctr.employerName || 'Дім') + '</span>' +
        '<span>' + icon('help', 'dg-sprite-sm') + 'Лишилось: <strong>' + daysTxt + '</strong></span>' +
      '</div>' +
      '<div class="contract-progress-track"><div class="contract-progress-fill" style="width:' + pct + '%;"></div></div>' +
      '<div class="contract-tracker-actions">' +
        '<button id="btn-tracker-focus" class="btn-tiny" style="flex:1;">' + icon('scouting', 'dg-sprite-sm') + 'На ціль</button>' +
        '<button id="btn-tracker-break" class="btn-tiny" style="background:#5c2020;border-color:#9e3c3c;color:#ffdada;">✕ Розірвати</button>' +
      '</div>';

    box.classList.remove('hidden');

    var bFocus = byId('btn-tracker-focus');
    if (bFocus) bFocus.onclick = function () {
      if (DG.Main && DG.Main.focusTile) DG.Main.focusTile(ctr.targetX, ctr.targetY);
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
              '<strong>' + (icon(rk) || renderIconToken(rDef.icon)) + DG.Utils.escapeHtml(rDef.title) + '</strong>' +
              '<span class="council-skill-badge">Вільно</span>' +
            '</div>' +
            '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(rDef.desc) + '</div>' +
            '<div class="muted-note">Призначте кандидата знизу зі списку двору.</div>' +
          '</div>';
        }
        var opPct = DG.Utils.clamp(Math.round(((m.opinion + 100) / 200) * 100), 4, 100);
        var opColor = m.opinion >= 20 ? '#5c9c4a' : (m.opinion <= -25 ? '#c73a3a' : '#c99b3b');
        var warnHtml = m.opinion <= -35 ? '<div style="color:#8f1818;font-size:11px;font-weight:700;">Ризик зради (&lt; -50)!</div>' : '';
        var sickHtml = m.sickMonths > 0 ? '<span class="pill-dark bad">Хворий (-50%)</span>' : '';

        return '<div class="council-seat-card">' +
          '<div class="council-seat-head">' +
            '<strong>' + (icon(rk) || renderIconToken(rDef.icon)) + DG.Utils.escapeHtml(rDef.title) + '</strong>' +
            '<span class="council-skill-badge">' + DG.Utils.escapeHtml(rDef.statName) + ': ' + m.skill + '/20</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<canvas id="council-seat-canvas-' + rk + '" width="56" height="56" style="width:52px;height:52px;border:1px solid #59442a;background:#141216;image-rendering:pixelated;flex-shrink:0;"></canvas>' +
            '<div style="flex:1;min-width:0;">' +
              '<div><strong>' + DG.Utils.escapeHtml(m.name) + '</strong> (' + m.age + ' р.)</div>' +
              '<div style="font-size:11px;color:#4f3c28;">' + DG.Utils.escapeHtml(m.traitName || 'Дворянин') + ' ' + sickHtml + '</div>' +
              '<div style="font-size:11px;">Ставлення: <strong>' + (m.opinion > 0 ? '+' : '') + m.opinion + '</strong></div>' +
              '<div class="council-opinion-bar"><div class="council-opinion-fill" style="width:' + opPct + '%;background:' + opColor + ';"></div></div>' +
              warnHtml +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="btn-parchment btn-council-gift" data-role="' + rk + '" style="flex:1;padding:4px 6px;font-size:11.5px;" ' + (state.resources.gold < 35 ? 'disabled' : '') + '>' + icon('chancellor', 'dg-sprite-sm') + 'Дар (35 зол.)</button>' +
            '<button class="btn-iron btn-council-dismiss" data-role="' + rk + '" style="padding:4px 8px;font-size:11.5px;">Звільнити</button>' +
          '</div>' +
        '</div>';
      }).join('');

      var plotHtml = '';
      if (plot) {
        var pPct = DG.Utils.clamp(Math.round((plot.progressDays / Math.max(1, plot.daysTotal)) * 100), 0, 100);
        plotHtml =
          '<div class="plot-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<strong>' + icon('spymaster', 'dg-sprite-sm') + 'Активна змова: ' + DG.Utils.escapeHtml(plot.typeName) + ' проти «' + DG.Utils.escapeHtml(plot.targetHouseName) + '»</strong>' +
              '<button id="btn-cancel-plot" class="btn-tiny">Згорнути змову</button>' +
            '</div>' +
            '<div class="plot-progress-bar"><div class="plot-progress-fill" style="width:' + pPct + '%;"></div></div>' +
            '<div style="font-size:12px;">Прогрес: <strong>' + plot.progressDays + '/' + plot.daysTotal + ' дн.</strong> • Шанс успіху: <strong>' + plot.successChance + '%</strong></div>' +
          '</div>';
      }

      var candsHtml = (state.council.candidates || []).map(function (c, idx) {
        var rDef = DG.Council.ROLES[c.role] || DG.Council.ROLES.chancellor;
        return '<div class="candidate-card">' +
          '<canvas id="council-cand-canvas-' + idx + '" width="56" height="56"></canvas>' +
          '<div style="flex:1;">' +
            '<h4 style="margin:0 0 2px;">' + DG.Utils.escapeHtml(c.name) + ' (' + c.age + ' р.)</h4>' +
            '<div style="font-size:11.5px;">Профіль: <strong>' + (icon(c.role) || renderIconToken(rDef.icon)) + DG.Utils.escapeHtml(rDef.title) + '</strong> (' + DG.Utils.escapeHtml(rDef.statName) + ' <strong>' + c.skill + '/20</strong>)</div>' +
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
      rBanner.innerHTML = ' <strong>Регент:</strong> '+ DG.Utils.escapeHtml(state.dynasty.regent.name) +
        ' (' + DG.Utils.escapeHtml(state.dynasty.regent.roleName || 'Регент') + ') • Лояльність: <strong>' +
        (state.dynasty.regent.opinion > 0 ? '+' : '') + (state.dynasty.regent.opinion || 0) + '</strong>';
      spouseBox.appendChild(rBanner);
    }
    if (lord.spouseId && state.characters[lord.spouseId] && state.characters[lord.spouseId].isAlive) {
      var sp = state.characters[lord.spouseId];
      var spCanvas = document.createElement('canvas');
      spCanvas.width = 48;
      spCanvas.height = 48;
      DG.Portrait.drawPortrait(spCanvas, sp);
      spouseBox.appendChild(spCanvas);

      var infoDiv = document.createElement('div');
      var originText = sp.originHouseName ? ' (Дім «' + sp.originHouseName + '»)' : '';
      infoDiv.innerHTML = '<strong>' + DG.Utils.escapeHtml(sp.name) + '</strong>, ' + sp.age + ' р.' +
        '<div class="muted-note">Шлюбний союз' + DG.Utils.escapeHtml(originText) + '</div>';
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
        cCanvas.width = 48;
        cCanvas.height = 48;
        DG.Portrait.drawPortrait(cCanvas, child, state.dynasty.heraldry.primary);
        row.appendChild(cCanvas);

        var traitNames = (child.traits || []).map(function (tid) {
          return DG.Data.TRAITS[tid] ? DG.Data.TRAITS[tid].name : tid;
        }).join(', ');
        var stageStr = child.age < 6 ? 'Немовля' : (child.age < 16 ? 'Отрок' : 'Повнолітній');
        var gBadge = child.guardian ? (' • '+ (child.guardian.type === 'warrior' ? 'Меч' : (child.guardian.type === 'schemer' ? 'Тінь' : 'Корона'))) : '';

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
        btn.textContent = isSelected ? 'Обраний' : 'Обрати';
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
            warBtn.textContent = 'У стрій';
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
            cBtn.textContent = 'У Раду';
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
    list.innerHTML = (state.eventLog || []).map(function (item) {
      return '<div class="log-entry ' + (item.type || 'normal') + '">' +
        '<span class="log-date">[' + DG.Utils.escapeHtml(item.date) + ']</span>' +
        DG.Utils.escapeHtml(item.text) +
        '</div>';
    }).join('');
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
      btnCamp.innerHTML = '<img class="ui-btn-icon" src="' + (isCamping ? 'assets/item_fire_pot.png' : 'assets/ui/ui_camp_tent.png') + '" alt="" />' + (isCamping ? 'Згорнути табір' : 'Табір / Полювання') + ' <kbd class="map-kbd">C</kbd>';
      btnCamp.disabled = Boolean(state.party && state.party.escortRoamingId);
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
        statusText.textContent = 'Переслідування: '+ pTarget.name + domainTag;
        btnOpen.classList.add('hidden');
        return;
      }
    }

    if (state.party.path && state.party.path.length > 0) {
      var est = DG.World.estimateTrip(state.world, [{ x: state.party.tileX, y: state.party.tileY }].concat(state.party.path), state);
      var noFoodTrip = est.food <= 0 || (DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state));
      var tripCostStr = state.originId === 'vampire'
        ? (' (-' + Math.max(1, est.days * 3) + ' Крові)')
        : (noFoodTrip ? '' : (' (-' + est.food + ' їжі)'));
      statusText.textContent = 'Загін у поході — залишилося ~' + est.days + ' дн.' + tripCostStr + domainTag;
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
        var noFoodCamp = DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state);
        var campGainStr = state.originId === 'vampire'
          ? (goodH ? 'Нічне полювання: +3–6 Крові/д, прискорене лікування' : 'Нічний табір: +1–3 Крові/д, прискорене лікування')
          : (noFoodCamp
              ? 'Відпочинок загону: 0 витрат їжі, прискорене лікування'
              : (isForestL
                  ? 'Лісовий привал: 0 витрат їжі, прискорене лікування'
                  : (goodH ? 'Полювання: +2–4 їжі/д, прискорене лікування' : 'Фураж: +1–2 їжі/д, прискорене лікування')));
        statusText.textContent = 'Табір (' + tInfo.name + ') • ' + campGainStr + domainTag;
      } else {
        var extraStatus = '';
        if (state.party.forestStealthed) extraStatus += ' • Невидимість у лісі';
        if (state.originId === 'cursed_knight' && (state.party.daysSinceBattle || 0) >= 5) {
          extraStatus += ' • Голод лат ('+ state.party.daysSinceBattle + '/7 дн.)';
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
          : '<div class="pill-dark good" style="text-align:center;">✔ Максимальний рівень</div>') +
      '</div>';
    }).join('');

    var originBannerHtml = '';
    if (baseType === 'mercenary_camp') {
      var wg = DG.Stronghold.getCampTavernWeeklyGold ? DG.Stronghold.getCampTavernWeeklyGold(state) : 45;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #b58932;">' +
        '<strong>'+ icon('camp', 'dg-sprite-sm') + 'Бонус Табору Вільних Мечів:</strong> Польова корчма приносить <strong>+'+ wg + ' золота щотижня</strong>, найм рекрутів дешевший на <strong>-20%</strong>, а Побратими мають <strong>+50%</strong> бойового бонусу поруч.'+
      '</div>';
    } else if (baseType === 'necropolis') {
      var fCost = DG.Stronghold.getDiscountedGoldCost(state, 95);
      var canFlesh = state.resources.gold >= fCost;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #7f52c4;">' +
        '<h3 style="margin-top:0;">'+ icon('bestiary') + 'Яма Плоті Некрополя</h3>'+
        '<p style="font-size:12px;margin-bottom:8px;">Зшивайте нових покірних мерців із трупів та чорного металу (' + fCost + ' зол., 0 утримання). Ліміт строю: <strong>14</strong>, резерву: <strong>12</strong>.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn-iron btn-stitch-zombie" data-zrole="sword" '+ (canFlesh ? '' : 'disabled') + '>'+ icon('combat', 'dg-sprite-sm') + 'Зшити Зомбі-мечника ('+ fCost + ' зол.)</button>'+
          '<button class="btn-iron btn-stitch-zombie" data-zrole="archer" '+ (canFlesh ? '' : 'disabled') + '>'+ icon('combat', 'dg-sprite-sm') + 'Зшити Зомбі-лучника ('+ fCost + ' зол.)</button>'+
          '<button class="btn-parchment btn-stitch-zombie" data-zrole="knight" '+ (canFlesh ? '' : 'disabled') + '>'+ icon('marshal', 'dg-sprite-sm') + 'Зшити Лицаря-Мерця ('+ fCost + ' зол.)</button>'+
        '</div>' +
      '</div>';
    } else if (baseType === 'crimson_manor') {
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #a82034;">' +
        '<strong>'+ icon('bestiary', 'dg-sprite-sm') + 'Привілеї Багряного Маєтку:</strong> +6 до Інтриг у Таємній Раді, а в Темниці з\'явилась дія «Випити кров бранця» для миттєвого поповнення Крові.'+
      '</div>';
    } else if (baseType === 'wolf_sanctuary') {
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #598245;">' +
        '<strong>'+ icon('bestiary', 'dg-sprite-sm') + 'Тотем Первісного Вовка:</strong> Древнє Капище в Хащах приховує слід Зграї від Інквізиції, а швидкість у лісах і горах вища на <strong>+35%</strong>.'+
      '</div>';
    } else if (baseType === 'swamp_hut') {
      var wBrewCnt = (state.resources && state.resources.witchBrew) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #b868e8;">' +
        '<h3 style="margin-top:0;">'+ icon('maester') + 'Котли Зіллєваріння Трясовини</h3>'+
        '<p style="font-size:12px;margin-bottom:8px;">Переробляйте інгредієнти («Відьомське вариво»: <strong>' + wBrewCnt + '</strong>) або трофеї монстрів на потужні еліксири й прокляті отрути!</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn-parchment btn-witch-brew-action" data-bmode="elixir">'+ icon('maester', 'dg-sprite-sm') + 'Зварити Відьомський еліксир</button>'+
          '<button class="btn-crimson btn-witch-brew-action" data-bmode="poison">'+ icon('bestiary', 'dg-sprite-sm') + 'Зварити Прокляту отруту</button>'+
        '</div>' +
      '</div>';
    } else if (baseType === 'dawn_bastion') {
      var relPct = DG.Stronghold.getReliquaryUndeadBonus ? Math.round(DG.Stronghold.getReliquaryUndeadBonus(state) * 100) : 10;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #88c4f0;">' +
        '<strong>'+ icon('combat', 'dg-sprite-sm') + 'Релікварій Святих і Срібна Майстерня:</strong> Загін завдає <strong>+'+ relPct + '%</strong> шкоди нежиті, вампірам і вовкулакам, Інквізиція ніколи не атакує вас, а срібна зброя у кузні дешевша на <strong>-35%</strong>.'+
      '</div>';
    } else if (baseType === 'black_citadel') {
      var dHunger = (state.party && state.party.daysSinceBattle) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #d9534f;">' +
        '<strong>'+ icon('camp', 'dg-sprite-sm') + 'Арена Кривавих Жертв Чорної Цитаделі:</strong> Без бою понад 7 днів прокляті лати пожирають здоров\'я (зараз: <strong>'+ dHunger + '/7 дн.</strong>). Страта полоненого лорда в Темниці назавжди підсилює вашого Лицаря!'+
      '</div>';
    } else if (baseType === 'sacred_grove') {
      var groves = state.awakenedGroves || [];
      var groveCost = 120 + groves.length * 100;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #5eb868;">' +
        '<h3 style="margin-top:0;">Священні Гаї Пущі (' + groves.length + '/6)</h3>' +
        '<p style="font-size:12px;margin-bottom:6px;">Кожен пробуджений гай приносить <strong>+28 золота</strong> і <strong>+12 їжі</strong> щотижня. На лісовому привалі витрата їжі = 0.</p>' +
        '<button id="btn-base-awaken-grove" class="btn-parchment" ' + (state.resources.gold < groveCost ? 'disabled' : '') + '>Пробудити гай на поточній клітинці (' + groveCost + ' зол.)</button>' +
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
          '<button id="btn-extract-mutagen" class="btn-parchment">'+ icon('maester', 'dg-sprite-sm') + 'Видобути постійний мутаген</button>'
        : '<span class="muted-note">Віварій порожній — перемагайте нежить і монстрів для захоплення піддослідних.</span>';
      var stimCost = DG.Stronghold.getDiscountedGoldCost(state, 38);
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #58c98f;">' +
        '<h3 style="margin-top:0;">'+ icon('maester') + 'Алхімічний Цех і Віварій Мутагенів</h3>'+
        '<p style="font-size:12px;margin-bottom:6px;">Витратники коштують <strong>-50%</strong> і сильніші на <strong>+25%</strong>; травми лікуються у 3x швидше й дешевше.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<button class="btn-iron btn-craft-alch" data-aid="alchemical_stim" '+ (state.resources.gold < stimCost ? 'disabled' : '') + '>'+ icon('maester', 'dg-sprite-sm') + 'Зварити Алхімічний стимулятор ('+ stimCost + ' зол.)</button>'+
          '<button class="btn-iron btn-craft-alch" data-aid="plague_vial" '+ (state.resources.gold < stimCost ? 'disabled' : '') + '>'+ icon('maester', 'dg-sprite-sm') + 'Зварити Чумну склянку ('+ stimCost + ' зол.)</button>'+
        '</div>' +
        '<div>' + vivHtml + '</div>' +
      '</div>';
    } else if (baseType === 'longhouse') {
      var meadCnt = (state.resources && state.resources.mead) || 0;
      originBannerHtml = '<div class="parchment-card" style="margin-bottom:10px;border-left:4px solid #e69848;">' +
        '<strong>'+ icon('combat', 'dg-sprite-sm') + 'Зала Воїнів і Вогнище Скальдів:</strong> Імунітет до зимових штрафів швидкості й втоми, бонус моралі й криту проти переважаючого ворога, <strong>-25%</strong> до найму воїнів. Медовухи в обозі: <strong>'+ meadCnt + '</strong>.'+
      '</div>';
    }

    var smithyLvl = DG.Stronghold.getBuildingLevel(state, 'smithy');
    var baseBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
      ? DG.WorldSim.getRegionalBeastsForLocation(state, state.party || {}, { locType: 'base', baseType: baseType })
      : [];
    var baseBeastHtml = baseBeasts.length
      ? '<div class="parchment-card" style="margin-bottom:10px;">' +
          '<h3 style="margin-top:0;">' + icon('bestiary') + 'Звіринець бази (Бойові звірі фракції)</h3>' +
          '<div class="smithy-recipes-grid">' +
            baseBeasts.map(function (bId) {
              var bIt = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[bId] : null;
              if (!bIt) return '';
              var bPrice = (DG.Economy && DG.Economy.getMarketItemPrice) ? DG.Economy.getMarketItemPrice(state, bId) : (bIt.price || 100);
              var okBeast = (state.resources.gold || 0) >= bPrice && (state.armory || []).length < 48;
              return '<div class="smithy-recipe-row">' +
                '<span style="display:flex;align-items:center;gap:6px;">' + getItemTradeIconHtml(bId, bIt.name) + '<span><strong>' + DG.Utils.escapeHtml(bIt.name) + '</strong><br/><small>' + DG.Utils.escapeHtml(bIt.desc || '') + '</small></span></span>' +
                '<button class="btn-tiny btn-buy-base-beast" data-item-id="' + bId + '" ' + (okBeast ? '' : 'disabled') + '>' + bPrice + ' зол.</button>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';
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
          '<div style="font-size:12px;font-weight:700;color:#821c1c;margin-bottom:4px;">'+ icon('blood', 'dg-sprite-sm') + 'Очищення крові (Лікування зараження до перетворення):</div>'+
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
            '<span><strong>'+ DG.Utils.escapeHtml(entry.fighter.name) + '</strong>: '+ DG.Utils.escapeHtml(entry.injury.name) + '</span>'+
            '<button class="btn-tiny btn-cure-injury" data-fid="' + entry.fighter.id + '" data-iid="' + entry.injury.id + '" ' + (canC ? '' : 'disabled') + '>Зцілити (' + cureCost.gold + ' зол.' + (!usesBlood && cureCost.food ? (', ' + cureCost.food + ' їжі') : '') + ')</button>' +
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
      ? '<div class="church-ban-banner" style="margin-bottom:10px;"><strong>'+ icon('combat', 'dg-sprite-sm') + 'ХРЕСТОВИЙ ПОХІД ІНКВІЗИЦІЇ!</strong> Викрито темну природу — каральні загони переслідують вас (Розбито загонів: <strong>'+ (state.crusade.squadsDefeated || 0) + '/'+ (state.crusade.targetDefeats || 3) + '</strong>).</div>'
      : '';
    var darkVisHtml = (Array.isArray(state.darkVisitors) && state.darkVisitors.length)
      ? '<div class="parchment-card" style="margin-top:10px;border-color:#5b2e8a;">' +
          '<h3>'+ icon('lore') + 'Темні союзники біля воріт ('+ state.darkVisitors.length + ')</h3>'+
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
      baseBeastHtml +
      '<div class="stronghold-grid">' + cardsHtml + '</div>' +
      darkVisHtml +
      '<div class="parchment-grid">' +
        '<div class="parchment-card">' +
          '<h3> '+ DG.Utils.escapeHtml(smithyName) + '(Крафт і Реліквії)</h3>'+
          '<div style="font-size:12px;margin-bottom:6px;">Вбито ворогів в історії роду: <strong>' + (state.dynasty.totalKills || 0) + '</strong> (бонус Реліквій: <strong style="color:#6b1818;">+' + killPct + '%</strong>)</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<button id="btn-forge-relic-sword" class="btn-parchment" ' + (smithyLvl < 3 || hasRelicSword || state.resources.gold < 350 || (!usesBlood && state.resources.food < 40) ? 'disabled' : '') + '>' +
              (hasRelicSword ? '✔ Спадковий Меч викувано' : 'Викувати Спадковий Меч (Кузня 3р., 350 зол.' + (usesBlood ? '' : ', 40 їжі') + ')') +
            '</button>' +
            '<button id="btn-forge-relic-armor" class="btn-parchment" ' + (smithyLvl < 3 || hasRelicArmor || state.resources.gold < 350 || (!usesBlood && state.resources.food < 40) ? 'disabled' : '') + '>' +
              (hasRelicArmor ? '✔ Родові Лати викувано' : 'Викувати Родові Лати (Кузня 3р., 350 зол.' + (usesBlood ? '' : ', 40 їжі') + ')') +
            '</button>' +
          '</div>' +
          '<div class="smithy-recipes-grid">' + recipesHtml + '</div>' +
          '<h4 style="margin:10px 0 4px;">Гартування предметів в обозі</h4>' +
          temperHtml +
          '<h4 style="margin:10px 0 4px;">'+ icon('bestiary', 'dg-sprite-sm') + 'Підшивки до броні з трофеїв</h4>'+
          attachHtml +
        '</div>' +
        '<div class="parchment-card">' +
          '<h3> '+ DG.Utils.escapeHtml(maesterName) + '</h3>'+
          '<p>Щоденне загоювання бійців у таборі й резерві посилено на <strong>+' + DG.Stronghold.getMaesterDailyHealBonus(state) + ' HP/день</strong>.</p>' +
          maesterHtml +
          '<h3 style="margin-top:12px;"> '+ DG.Utils.escapeHtml(cryptName) + '</h3>'+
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
      '<h3>'+ (isVampManor ? 'Багряна Темниця' : 'Темниця') + '('+ prisList.length + ')</h3>'+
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
                '<button class="btn-parchment btn-dungeon-act" data-pid="'+ pr.id + '" data-act="peace_treaty">'+ icon('diplomacy', 'dg-sprite-sm') + 'Мирний договір</button>'+
                (isVampManor ? '<button class="btn-crimson btn-dungeon-act" data-pid="'+ pr.id + '" data-act="drain_blood">'+ icon('blood', 'dg-sprite-sm') + 'Випити кров (+Кров)</button>' : '') +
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
    container.querySelectorAll('.btn-buy-base-beast').forEach(function (btn) {
      btn.onclick = function () {
        var itId = btn.getAttribute('data-item-id');
        var res = DG.Economy && DG.Economy.buyMarketItem ? DG.Economy.buyMarketItem(state, itId) : { ok: false };
        if (res.message) DG.Utils.showToast(res.message);
        if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); refreshFn(); }
      };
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
        : DG.World.estimateTrip(state.world, DG.World.findPath(state.world, { x: state.party.tileX, y: state.party.tileY }, { x: castle.x, y: castle.y }), state);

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

      if (house.isPlayer) {
        if (DG.Stronghold && DG.Stronghold.ensureStrongholdSchema) DG.Stronghold.ensureStrongholdSchema(state);
        if (activeCastleTab !== 'court' && activeCastleTab !== 'stronghold' && activeCastleTab !== 'dungeon') {
          activeCastleTab = 'court';
        }
        var pTabsHtml =
          '<div class="parchment-tabs">' +
            '<button class="tab-btn ' + (activeCastleTab === 'court' ? 'active' : '') + '" data-tab="court">Двір і володіння</button>' +
            '<button class="tab-btn '+ (activeCastleTab === 'stronghold' ? 'active' : '') + '" data-tab="stronghold">'+ icon('castle', 'dg-sprite-sm') + 'Родовий Замок</button>'+
            '<button class="tab-btn '+ (activeCastleTab === 'dungeon' ? 'active' : '') + '" data-tab="dungeon">'+ icon('spymaster', 'dg-sprite-sm') + 'Темниця ('+ ((state.dungeon || []).length) + ')</button>'+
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

          var zeroFoodCastle = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || state.originId === 'vampire');
          var villagesHtml = myVillages.map(function (v) {
            var vStat = v.underThreat
              ? '<span class="pill-dark bad">Під загрозою набігу (' + v.threatMonthsLeft + ' міс.)</span>'
              : (v.raidedMonths > 0
                ? '<span class="pill-dark bad">Розграбовано (ще ' + v.raidedMonths + ' міс.)</span>'
                : '<span class="pill-dark good">15–33 зол.' + (zeroFoodCastle ? '' : ' / +12 їжі') + ' на міс.</span>');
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
                '<h3>'+ icon('diplomacy') + 'Пожалувати фьєф васалу</h3>'+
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
                '<h3>⚜ Управління Васалами Дому (' + vassalList.length + ')</h3>' +
                (vassalList.length === 0
                  ? '<p class="muted-note">У вас ще немає васалів. Відвідайте замок союзного чи ослабленого лорда в Дипломатії, щоб схилити його до васальної присяги, або пожалуйте фьєф нижче.</p>'
                  : vassalList.map(function (vh) {
                      var loy = vh.vassalLoyalty != null ? vh.vassalLoyalty : 70;
                      var dem = vh.vassalDemand ? ('<div style="color:#a32424;font-size:11px;"> '+ DG.Utils.escapeHtml(vh.vassalDemand.desc) + '</div>') : '';
                      return '<div style="padding:6px 0;border-bottom:1px solid rgba(72,56,37,0.2);">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                          '<span><strong>Дім «' + DG.Utils.escapeHtml(vh.name) + '»</strong> <span class="pill-dark ' + (loy <= 25 ? 'bad' : (loy >= 60 ? 'good' : '')) + '">Вірність: ' + loy + '/100</span></span>' +
                          '<span style="display:flex;gap:4px;">' +
                            '<button class="btn-tiny btn-pacify-vassal" data-hid="'+ vh.id + '" data-act="gold_gift" '+ (state.resources.gold < 120 ? 'disabled' : '') + '>'+ icon('taxes', 'dg-sprite-sm') + 'Субсидія (120 зол.)</button>'+
                            '<button class="btn-tiny btn-pacify-vassal" data-hid="'+ vh.id + '" data-act="grant_village" '+ (myVillages.length ? '' : 'disabled') + '>'+ icon('outpost', 'dg-sprite-sm') + 'Дати село</button>'+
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
                  ', десятина -' + income.titheGold + ')' + (zeroFoodCastle ? '.' : (', їжа з сіл: <strong>+' + income.villageFood + '</strong>.')) + '</p>' +
                (zeroFoodCastle ? '' : '<button id="act-buy-home-food" class="btn-parchment" ' + (!isPartyHere || !homeFoodQ.ok ? 'disabled' : '') + '>Купити ' + homeFoodQ.amount + ' їжі (' + homeFoodQ.cost + ' зол.' + (homeFoodQ.note || '') + ')</button>') +
                '<button id="act-levy-tax" class="btn-iron" style="margin-top:8px;">Надзвичайний податок (+65 зол., -10 Слави)</button>' +
                (!isOwnFacActive ? '<button id="act-proclaim-own-faction" class="btn-parchment" style="margin-top:8px;"> Проголосити власну Фракцію (+50 Слави)</button>' : '<div class="pill-dark good" style="margin-top:8px;display:inline-block;"> Незалежна Фракція «'+ DG.Utils.escapeHtml(state.playerFaction.name || house.name) + '»</div>') +
                ((house.isKing || isOwnFacActive) ? '<button id="act-call-vassals" class="btn-parchment" style="margin-top:8px;" '+ (state.resources.gold < 45 ? 'disabled' : '') + '>'+ icon('diplomacy', 'dg-sprite-sm') + 'Скликати знамена васалів (45 зол.)</button>' : '') +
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

        container.innerHTML = headerHtml + pTabsHtml + pBodyHtml;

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
          DG.Dynasty.addEventLog(state, 'Сторожа замку «'+ castle.name + '» викрила проклятих у вашому загоні (-18 стос., вислано Інквізицію)!', 'danger');
        }
      }
      var churchBanBanner = churchExposed
        ? '<div class="church-ban-banner"><strong>'+ icon('castle', 'dg-sprite-sm') + 'ЦЕРКВА ВИКРИЛА ПРОКЛЯТИХ У ВАШОМУ ЗАГОНІ!</strong><br/>Торгівля та найм у замку заблоковані, на полювання вислано Загін Інквізиції. Увімкніть <em>Плащ-маскування</em> [P] або тікайте!<br/><button class="btn-parchment btn-quick-disguise" style="margin-top:6px;">'+ icon('spymaster', 'dg-sprite-sm') + 'Одягти Плащ-маскування зараз</button></div>'
        : '';
      var fallenBanner = castle.fallenToCrisis
        ? '<div class="church-ban-banner" style="margin-bottom:8px;"><strong>'+ icon('outpost', 'dg-sprite-sm') + 'ЦЯ ТВЕРДИНЯ ПАЛА ПІД НАТИСКОМ ГЛОБАЛЬНОЇ КРИЗИ!</strong><br/>Міські суди й шлюбні переговори призупинено, а на ринку панує воєнний дефіцит. Об\'єднайте краян і дайте Фінальний Бій у Штабі Кризи!<br/><button id="btn-fallen-open-warroom" class="btn-crimson" style="margin-top:6px;">'+ icon('camp', 'dg-sprite-sm') + 'Відкрити Штаб Кризи</button></div>'
        : '';

      var regionalBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
        ? DG.WorldSim.getRegionalBeastsForLocation(state, castle, { locType: 'castle' })
        : ['war_hound', 'war_mastiff'];
      var marketGear = ['silver_sword', 'silver_crossbow', 'throwing_net', 'bandage', 'fire_pot', 'smoke_bomb'];
      var armorCatalog = ['padded_surcoat', 'iron_nasal_helm', 'leather_lamellar', 'kettle_helm', 'chainmail', 'barbute_helm', 'brigandine', 'scale_hauberk', 'sallet_helm', 'half_plate', 'great_helm'];
      if (castle.isCapital) armorCatalog.push('full_plate');
      var blackMarketHtml = '';
      if (DG.WorldSim && DG.WorldSim.canAccessBlackMarket && DG.WorldSim.canAccessBlackMarket(state)) {
        DG.WorldSim.ensureEconomySchema(state);
        var bmStall = state.blackMarkets && state.blackMarkets[castle.id];
        var bmRiskPct = Math.round((DG.WorldSim.getBlackMarketRaidRisk ? DG.WorldSim.getBlackMarketRaidRisk(state, castle.id) : 0.2) * 100);
        var bmGoods = DG.WorldSim.BLACK_MARKET_GOODS || {};
        var bmBeasts = (DG.WorldSim.getRegionalBeastsForLocation)
          ? DG.WorldSim.getRegionalBeastsForLocation(state, castle, { locType: 'black_market' })
          : ['swamp_toad', 'death_hound'];
        blackMarketHtml = '<div class="parchment-card" style="margin-top:10px;border-color:#5a2648;">' +
          '<h3>' + icon('spymaster') + 'Чорний ринок (Контрабанда та темні звірі)</h3>' +
          (!bmStall
            ? '<p style="font-size:11.5px;">Підпільні торговці готові збувати кров, отрути, прокляті трофеї та хижаків ночі поза законом. Ризик облави варти ~' + bmRiskPct + '%.</p>' +
              '<button id="btn-open-black-market" class="btn-crimson" ' + (!isPartyHere || state.resources.gold < 180 ? 'disabled' : '') + '>Відкрити підпільну ятку (180 зол.)</button>'
            : '<p style="font-size:11.5px;">Ятка активна • Ризик облави варти: <strong>' + bmRiskPct + '%</strong> (Тайний Радник / Плащ зменшують ризик)</p>' +
              '<div class="smithy-recipes-grid">' +
                Object.keys(bmGoods).map(function (bgId) {
                  var bg = bmGoods[bgId];
                  var ownedBm = (state.contraband && state.contraband[bgId]) || 0;
                  return '<div class="smithy-recipe-row">' +
                    '<span>' + icon(bg.iconKey || 'spymaster') + '<strong>' + DG.Utils.escapeHtml(bg.name) + '</strong> <small>(У схованці: ' + ownedBm + ')</small></span>' +
                    '<span style="display:flex;gap:4px;">' +
                      '<button class="btn-tiny btn-bm-trade" data-bgid="' + bgId + '" data-mode="buy" ' + (!isPartyHere || state.resources.gold < bg.basePrice ? 'disabled' : '') + '>Куп. ' + bg.basePrice + '</button>' +
                      '<button class="btn-tiny btn-bm-trade" data-bgid="' + bgId + '" data-mode="sell" ' + (!isPartyHere ? 'disabled' : '') + '>Прод. ' + bg.sellPrice + '</button>' +
                    '</span>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<h4 style="margin:10px 0 4px;color:#5a2648;">' + icon('bestiary') + 'Підпільна клітка звірів</h4>' +
              '<div class="smithy-recipes-grid">' +
                bmBeasts.map(function (bId) {
                  var bIt = DG.Data.ITEMS[bId];
                  if (!bIt) return '';
                  var bPr = (DG.Economy && DG.Economy.getMarketItemPrice) ? DG.Economy.getMarketItemPrice(state, bId, { loc: castle }) : bIt.price;
                  var okB = isPartyHere && state.resources.gold >= bPr && (state.armory || []).length < 48;
                  return '<div class="smithy-recipe-row">' +
                    '<span style="display:flex;align-items:center;gap:6px;">' + getItemTradeIconHtml(bId, bIt.name) + '<span><strong>' + DG.Utils.escapeHtml(bIt.name) + '</strong><br/><small>' + DG.Utils.escapeHtml(bIt.desc || '') + '</small></span></span>' +
                    '<button class="btn-tiny btn-buy-market-item" data-item-id="' + bId + '" ' + (okB ? '' : 'disabled') + '>' + bPr + ' зол.</button>' +
                  '</div>';
                }).join('') +
              '</div>') +
        '</div>';
      }
      var castleCaptiveMarketHtml = (!churchExposed && (house.kingdomIndex === 1 || (state.blackMarkets && state.blackMarkets[castle.id])))
        ? renderCaptiveMarketCard(state, house.kingdomIndex === 1 ? 'Ринок рабів і колодок' : 'Підпільний продаж полонених', isPartyHere)
        : '';
      var castleShopHtml = churchExposed
        ? ''
        : renderEquipmentTradePanel(state, {
            isHere: isPartyHere,
            loc: castle,
            headerHtml: '<h3 style="margin-bottom:8px;">' + icon('combat', 'dg-sprite-lg') + 'Міська крамниця: зброя, броня, звірі та викуп з обозу</h3>',
            sections: [
              { title: 'Зброя проти нежиті й витратники', iconHtml: icon('forged_arms'), items: marketGear },
              { title: 'Бойові звірі краю', iconHtml: icon('bestiary'), items: regionalBeasts },
              { title: 'Зброярня й Обладунки (Шоломи та Панцирі)', iconHtml: icon('marshal'), items: armorCatalog }
            ]
          }) + blackMarketHtml + castleCaptiveMarketHtml;

      var tabsHtml =
        '<div class="parchment-tabs">' +
          '<button class="tab-btn ' + (activeCastleTab === 'court' ? 'active' : '') + '" data-tab="court">Двір і спадкоємці</button>' +
          '<button class="tab-btn ' + (activeCastleTab === 'hire' ? 'active' : '') + '" data-tab="hire">Найм і контракти</button>' +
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
                '<canvas id="court-heir-canvas-' + idx + '" width="44" height="44" style="width:40px;height:40px;border:1px solid #59442a;background:#141216;image-rendering:pixelated;flex-shrink:0;"></canvas>' +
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

        bodyHtml =
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px;">' +
                '<canvas id="npc-lord-canvas" width="72" height="72" style="width:68px;height:68px;border:2px solid #59442a;background:#141216;image-rendering:pixelated;"></canvas>' +
                '<div>' +
                  '<h3>' + (house.isKing ? 'Король ' : 'Лорд ') + DG.Utils.escapeHtml(npcLord.name) + '</h3>' +
                  '<div class="parchment-subtitle">' + npcLord.age + ' р. • ' + DG.Utils.escapeHtml(relLabel) + ' (<strong>' + relSign + '</strong>)</div>' +
                  '<div style="font-size:11.5px;margin:3px 0;">Бій ' + npcEff.combat + ' • Зах ' + npcEff.defense + ' • Лід ' + npcEff.leadership + ' • Інт ' + npcEff.intrigue + '</div>' +
                  '<div>' + npcTraits + '</div>' +
                '</div>' +
              '</div>' +
              '<p>Підвладні села: <strong>' + (houseVillages.length ? houseVillages.map(function (v) { return v.name; }).join(', ') : 'немає') + '</strong>.</p>' +
              '<button id="act-buy-npc-food" class="btn-iron" ' + (state.originId === 'vampire' || !isPartyHere || house.relation < -50 || house.foodStock < 15 || state.resources.gold < castleFoodCost || state.resources.food >= (state.resources.maxFood || 300) ? 'disabled' : '') + '>' +
                (state.originId === 'vampire'
                  ? 'Вампіри не їдять хліб — полюйте за Кров\'ю'
                  : (isPartyHere ? 'Купити припаси (' + castleFoodCost + ' зол. → +45 їжі' + castleFoodNote + ', запас: ' + house.foodStock + ')' : 'Торгівля припасами (підведіть загін до мурів)')) +
              '</button>' +
              ((state.fog && state.fog.enabled)
                ? '<button id="act-buy-castle-map" class="btn-iron" style="margin-top:6px;" ' + (!isPartyHere || castle.mapBought || state.resources.gold < 45 ? 'disabled' : '') + '>' +
                    (castle.mapBought ? '✔ Карту регіону вже куплено' : 'Купити карту регіону (45 зол.)') +
                  '</button>'
                : '') +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Спадкоємці та рід</h3>' +
              heirsHtml +
            '</div>' +
          '</div>' +
          fallenBanner +
          churchBanBanner +
          castleShopHtml +
          renderRegionalTradeCard(state, castle.id, castle.x, castle.y, isPartyHere, churchExposed) +
          ((state.tournament && state.tournament.castleId === castle.id && !state.tournament.completed && !castle.fallenToCrisis)
            ? '<div class="parchment-card throne-card" style="margin-top:10px;">' +
                '<h3>'+ icon('talent_search') + 'Королівський Турнір — Раунд '+ (state.tournament.playerRound || 1) + ' з 3 (залиш. '+ state.tournament.daysLeft + ' дн.)</h3>'+
                '<p>Переможіть трьох чемпіонів на піщаній арені 1 на 1! Головний приз: <strong>450 золота</strong>, <strong>+75 Слави</strong> та <strong>Турнірний клинок</strong>. Дуелі на турнірі без смертей.</p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<select id="tourney-champ-select" style="padding:5px 8px;">' +
                    (state.roster || []).map(function (rf) { return '<option value="' + rf.id + '">' + DG.Utils.escapeHtml(rf.name) + ' (Бій ' + rf.meleeSkill + ')</option>'; }).join('') +
                  '</select>' +
                  '<button id="act-enter-tournament" class="btn-parchment" ' + (!isPartyHere ? 'disabled' : '') + '>' +
                    (isPartyHere ? 'Вийти на турнірну арену 1 на 1' : 'Підведіть загін до столиці') +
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
          ? '<h3 style="margin:12px 0 6px;color:#5c2020;">'+ icon('spymaster') + 'Ринок невільників Півдня (0 зол./день, лише їжа)</h3><div class="parchment-grid">'+
              slavePool.map(function (sl, sIdx) {
                var swp = DG.Data.ITEMS[sl.equipment.weapon];
                var sHireCost = Math.max(15, Math.round((sl.hireCost || 50) * discMultC));
                return '<div class="candidate-card">' +
                  '<canvas id="castle-slave-canvas-' + sIdx + '" width="64" height="64"></canvas>' +
                  '<div style="flex:1;">' +
                    '<h4 style="margin:0 0 2px;"> '+ DG.Utils.escapeHtml(sl.name) + ' — '+ DG.Utils.escapeHtml(sl.role) + '</h4>'+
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
          escort_caravan: '<img class="ui-inline-icon" src="assets/ui/ui_wagon.png" alt="" />Караван',
          clear_lair: '<img class="ui-inline-icon" src="assets/loc_lair.png" alt="" />Зачистка',
          hunt_party: '<img class="ui-inline-icon" src="assets/ui/ui_roster_emblem.png" alt="" />Полювання',
          deliver_dispatch: '<img class="ui-inline-icon" src="assets/ui/ui_dispatch.png" alt="" />Депеша'
        };
        var offersHtml = contractPool.length
          ? contractPool.map(function (off, oIdx) {
              return '<div style="border-top:1px solid rgba(72,56,37,0.22);padding:7px 0;display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
                '<div style="flex:1;">' +
                  '<div><strong>[' + (kindIcons[off.kind] || '<img class="ui-inline-icon" src="assets/ui/ui_scroll.png" alt="" />Завдання') + '] ' + DG.Utils.escapeHtml(off.title) + '</strong></div>' +
                  '<div style="font-size:12px;color:#4f3c28;">'+ DG.Utils.escapeHtml(off.desc) + '( '+ (off.daysLimit || 20) + ' дн.)</div>'+
                '</div>' +
                '<button class="btn-parchment btn-accept-contract-offer" data-cidx="' + oIdx + '">Прийняти (+' + off.rewardGold + ' зол.)</button>' +
              '</div>';
            }).join('')
          : '<p class="muted-note">Зараз навколо цих земель спокійно — нових нагальних контрактів немає (перевірте через кілька днів або в іншому місті).</p>';

        var ctrHtml = '<div class="parchment-card" style="margin-bottom:12px;">' +
          '<h3><img class="ui-inline-icon" src="assets/ui/ui_scroll.png" alt="" />Дошка Військових Контрактів</h3>' +
          (state.activeContract
            ? '<p>Ви вже виконуєте контракт: <strong>' + DG.Utils.escapeHtml(state.activeContract.title) + '</strong> (+' + state.activeContract.rewardGold + ' зол., ' + (state.activeContract.daysLeft || 0) + ' дн.).</p>'
            : offersHtml) +
          '</div>';

        bodyHtml = churchBanBanner + ctrHtml + '<div class="parchment-grid">' + recHtml + '</div>' + slaveHtml;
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
              '<button id="act-trial-combat" class="btn-parchment" style="margin-top:8px;" '+ (!isPartyHere || (!house.isFeud && house.relation > -20) ? 'disabled' : '') + '>'+ icon('diplomacy', 'dg-sprite-sm') + 'Божий Суд (Дуель 1 на 1)</button>'+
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
              '<h3>'+ icon('castle') + 'Облога та штурм замку</h3>'+
              (activeSiege
                ? (function () {
                    var sMaxF = activeSiege.maxGarrisonFood != null ? activeSiege.maxGarrisonFood : (activeSiege.maxFood || 100);
                    var sDays = activeSiege.days != null ? activeSiege.days : (activeSiege.daysActive || 0);
                    var sPct = DG.Utils.clamp(Math.round(((activeSiege.garrisonFood || 0) / Math.max(1, sMaxF)) * 100), 0, 100);
                    return '<p>Облоговий табір триває <strong>' + sDays + ' дн.</strong> Провіант гарнізону: <strong>' + Math.max(0, Math.round(activeSiege.garrisonFood || 0)) + '/' + sMaxF + '</strong>.</p>' +
                      '<div class="siege-progress-bar"><div class="siege-progress-fill" style="width:' + sPct + '%;"></div></div>' +
                      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                        '<button id="act-storm-siege" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Штурмувати мури (з тараном)</button>'+
                        '<button id="act-lift-siege" class="btn-iron">Зняти облогу</button>' +
                      '</div>';
                  })()
                : '<p>Оточіть твердиню, щоб виморити гарнізон голодом, або ведіть штурмовий таран на браму просто зараз.</p>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                    '<button id="act-start-starve-siege" class="btn-parchment">'+ icon('camp', 'dg-sprite-sm') + 'Розбити облоговий табір (голод)</button>'+
                    '<button id="act-storm-siege" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Негайний штурм стін</button>'+
                  '</div>') +
            '</div>'
          : '';
        var claimHtml =
          '<div class="parchment-card">' +
            '<h3><img class="ui-inline-icon" src="assets/ui/ui_scroll.png" alt="" />Змови та Клейми (CK3)</h3>' +
            '<p>Шпигуни можуть підробити давні родові права на замок «' + DG.Utils.escapeHtml(house.castleName) + '», щоб законно захопити його в бою.</p>' +
            (claimObj
              ? '<div class="pill-dark good" style="margin-bottom:8px;display:inline-block;">✔ Сфабрикована претензія (' + claimObj.fabricatedYear + ' р.)</div><br/>' +
                '<button id="act-declare-claim-war" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Оголосити війну за захоплення замку!</button>'
              : '<button id="act-fabricate-claim" class="btn-parchment" ' + (state.resources.gold < claimCost ? 'disabled' : '') + '>Сфабрикувати претензію (' + claimCost + ' зол., Інт ' + lordStats.intrigue + ')</button>') +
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
                '<strong>'+ icon('diplomacy', 'dg-sprite-sm') + 'Пакт про ненапад і Фракційна еліта:</strong>'+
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
              '<h3>'+ icon('combat') + 'Спільний похід союзника</h3>'+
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
              '<h3>⚜ Васалітет Дому</h3>' +
              '<p>Схиліть Дім «' + DG.Utils.escapeHtml(house.name) + '» під власну корону або суверенну фракцію для збору десятини й патрулів.</p>' +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                '<button class="btn-parchment btn-vassalize-house" data-mode="diplomacy">Залучити дипломатією (' + (hasMarPact ? 120 : 250) + ' зол.)</button>' +
                '<button class="btn-crimson btn-vassalize-house" data-mode="intimidation" ' + ((state.resources.fame || 0) < 80 ? 'disabled' : '') + '>Примусити славою (80 Слави)</button>' +
              '</div>' +
            '</div>'
          : (house.vassalToPlayer ? '<div class="parchment-card"><h3>⚜ Ваш Васал</h3><p>Дім «' + DG.Utils.escapeHtml(house.name) + '» присягнув вам. Вірність: <strong>' + (house.vassalLoyalty != null ? house.vassalLoyalty : 70) + '/100</strong>.</p></div>' : '');

        var plotsHtml = '';
        if (DG.Council) {
          DG.Council.ensureCouncilSchema(state);
          var actPlot = state.council && state.council.activePlot;
          var spLvl = DG.Council.getModifiers(state).spymasterSkill || 0;
          plotsHtml =
            '<div class="parchment-card">' +
              '<h3>'+ icon('combat') + 'Плести змову (Інтрига '+ lordStats.intrigue + '+ Таємний Радник '+ spLvl + ')</h3>'+
              (actPlot
                ? '<p class="muted-note">Вже готується змова: <strong>' + DG.Utils.escapeHtml(actPlot.typeName) + '</strong> (' + actPlot.progressDays + '/' + actPlot.daysTotal + ' дн.).</p>'
                : Object.keys(DG.Council.PLOT_TYPES).map(function (pk) {
                    var pDef = DG.Council.PLOT_TYPES[pk];
                    var pCost = DG.Council.getPlotCost(state, pk);
                    var pChance = DG.Council.getPlotSuccessChance(state, house, pk);
                    return '<div style="margin-bottom:6px;">' +
                      '<button class="btn-crimson btn-start-plot" data-ptype="' + pk + '" style="width:100%;text-align:left;font-size:12px;" ' + (state.resources.gold < pCost ? 'disabled' : '') + '>' +
                        DG.Utils.escapeHtml(pDef.name) + ' (' + pCost + ' зол., шанс ' + pChance + '%)' +
                      '</button>' +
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
              (owned ? '✔ Надано' : (tDef.fameReq + ' Сл., ' + tDef.goldCost + ' зол.')) +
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
              '<h3>'+ icon('diplomacy') + 'Дворянські титули Корони</h3>'+
              '<p>За високу Славу династії та стосунки (+20+) Король жалує вищі титули, що розширюють гвардію.</p>' +
              titlesHtml +
            '</div>' +
            (function () {
              var cf = DG.Dynasty.ensureCrownFactionSchema ? DG.Dynasty.ensureCrownFactionSchema(state) : null;
              if (!cf || (playerHouse && playerHouse.isKing)) return '';
              var cStr = DG.Dynasty.getCrownFactionStrength ? DG.Dynasty.getCrownFactionStrength(state, house.kingdomId) : { totalPower: 30, crownPower: 80, readyForWar: false };
              var kLords = state.houses.filter(function (h) { return h.kingdomId === house.kingdomId && !h.isKing && !h.isPlayer; });
              return '<div class="parchment-card throne-card" style="grid-column:1 / -1;">' +
                '<h3>'+ icon('chancellor') + 'Боротьба за Корону (Фракція претендента)</h3>'+
                (!cf.active || cf.targetKingdomId !== house.kingdomId
                  ? '<p>Об\'єднайте незадоволених лордів королівства, щоб скинути Монарха та проголосити власну династію Королями.</p>' +
                    '<button id="act-create-crown-faction" class="btn-crimson">'+ icon('chancellor', 'dg-sprite-sm') + 'Заснувати Фракцію Претендентів</button>'
                  : '<p>Сила вашої фракції: <strong>' + cStr.totalPower + '</strong> проти лоялістів Корони: <strong>' + cStr.crownPower + '</strong> (' +
                      (cf.activeWar ? '<span style="color:#8a1c1c;font-weight:700;">'+ icon('combat', 'dg-sprite-sm') + 'ЙДЕ ВІЙНА ЗА КОРОНУ!</span>' : (cStr.readyForWar ? 'Можна виступати!' : 'Залучіть більше лордів')) + ').</p>'+
                    '<div class="smithy-recipes-grid" style="margin-bottom:8px;">' +
                      kLords.map(function (kl) {
                        var joined = cf.members.indexOf(kl.id) !== -1;
                        return '<div class="smithy-recipe-row">' +
                          '<span><strong>Дім «' + DG.Utils.escapeHtml(kl.name) + '»</strong> (стос. ' + kl.relation + ')</span>' +
                          (joined
                            ? '<span class="pill-dark good">✔ У фракції</span>'
                            : '<span style="display:flex;gap:4px;">' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="gold">Золото</button>' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="marriage" ' + (!kl.isAlly && kl.relation < 30 ? 'disabled' : '') + '>Союз</button>' +
                                '<button class="btn-tiny btn-recruit-fac" data-hid="' + kl.id + '" data-m="intrigue">Інтрига</button>' +
                              '</span>') +
                        '</div>';
                      }).join('') +
                    '</div>' +
                    (cf.activeWar
                      ? '<button id="act-storm-crown-capital" class="btn-crimson" '+ (!isPartyHere ? 'disabled' : '') + '>'+ (isPartyHere ? 'Штурмувати Столицю за Корону!' : 'Підведіть загін до столиці для штурму') + '</button>'
                      : '<button id="act-declare-crown-war" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Оголосити Війну за Корону!</button>')) +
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

      container.innerHTML = headerHtml + tabsHtml + bodyHtml;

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
        bindEquipmentTradeHandlers(container, state, { loc: castle }, renderBody);
        bindCaptiveMarketHandlers(container, state, renderBody);

        container.querySelectorAll('.btn-buy-market-item').forEach(function (btn) {
          btn.onclick = function () {
            var itId = btn.getAttribute('data-item-id');
            var mRes = DG.Economy && DG.Economy.buyMarketItem ? DG.Economy.buyMarketItem(state, itId, { loc: castle }) : { ok: false };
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
            if (offer.kind === 'escort_caravan') {
              closeModal('castle-modal');
              DG.Utils.showToast('Караван вирушив дорогами до «'+ (offer.destCastleName || 'замку') + '»! Автосупровід увімкнено.');
            } else {
              DG.Utils.showToast('Контракт прийнято!');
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
          '<h3>'+ icon('chancellor') + 'ЗОЛОТИЙ ВІК ДИНАСТІЇ (Рік '+ (ga.achievedYear || state.date.year) + ')</h3>'+
          '<p>Ви здолали фінальне Випробування Корони! Підсумковий рахунок династії: <strong>' + (ga.finalScore || 0) + ' очок</strong>.</p>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button id="btn-golden-continue" class="btn-iron">Продовжити вільну гру</button>' +
            '<button id="btn-golden-record" class="btn-parchment" '+ (ga.scoreRecorded ? 'disabled' : '') + '>'+ (ga.scoreRecorded ? '✔ Зафіксовано в Літописі' : 'Зафіксувати рахунок у Літописі') + '</button>'+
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
            '<h3 style="margin:0 0 4px;color:#4f1010;"> '+ DG.Utils.escapeHtml(deceased ? deceased.name : 'Правитель') + ' відійшов у вічність</h3>'+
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
                (isBypass ? '<div style="font-size:10.5px;color:#8a2020;margin-bottom:4px;">'+ icon('help', 'dg-sprite-sm') + 'Обхід старшого викличе образу (-12 Слави)</div>' : '') +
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
            '<h4 style="margin:0 0 6px;color:#5c1616;"> Дорослі спадкоємці в Домі «'+ DG.Utils.escapeHtml(state.dynasty.houseName) + '» відсутні</h4>'+
            '<p style="margin:0 0 10px;">Ви можете завершити літопис згаслої династії або передати командування живому бійцю загону — він стане новим Лордом і заснує власний Дім, зберігши військо та скарбницю.</p>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
              '<button id="btn-end-dynasty-chronicle" class="btn-crimson">'+ icon('lore', 'dg-sprite-sm') + 'Завершити літопис династії</button>'+
              (kids.length === 0 ? '<button id="btn-accept-cousin" class="btn-parchment">Передати владу далекому родичу (-40% Слави)</button>' : '') +
              (kids.length === 0 && loyalVet ? '<button id="btn-accept-veteran" class="btn-iron">Назвати ветерана спадкоємцем роду (' + DG.Utils.escapeHtml(loyalVet.name) + ')</button>' : '') +
            '</div>' +
            (rosterSuccessors.length
              ? '<div style="border-top:1px solid rgba(72,56,37,0.28);padding-top:10px;">' +
                  '<h4 style="margin:0 0 6px;">'+ icon('chancellor', 'dg-sprite-sm') + 'Обрати наступника із загону (Нова династія)</h4>'+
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

    html += '<div class="parchment-tabs" style="margin-top:8px;">' +
      '<button id="chr-tab-dynasty" class="tab-btn active">Літопис правителів (' + ((state.chronicle || []).length) + ')</button>' +
      '<button id="chr-tab-world" class="tab-btn">'+ icon('diplomacy', 'dg-sprite-sm') + 'Хроніка Континенту ('+ ((state.worldChronicle || []).length) + ')</button>'+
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
    html += '<h3 style="margin:8px 0;">Події та війни континенту (CK3)</h3>';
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

    content.innerHTML = html;

    var tDynBtn = byId('chr-tab-dynasty');
    var tWorBtn = byId('chr-tab-world');
    var pDyn = byId('chr-pane-dynasty');
    var pWor = byId('chr-pane-world');
    if (tDynBtn && tWorBtn && pDyn && pWor) {
      tDynBtn.onclick = function () {
        tDynBtn.classList.add('active'); tWorBtn.classList.remove('active');
        pDyn.classList.remove('hidden'); pWor.classList.add('hidden');
      };
      tWorBtn.onclick = function () {
        tWorBtn.classList.add('active'); tDynBtn.classList.remove('active');
        pWor.classList.remove('hidden'); pDyn.classList.add('hidden');
      };
    }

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
          DG.Utils.showToast('⚜ Засновано нову династію «' + pRes.houseName + '» на чолі з ' + pRes.newLord.name + '!');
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
                '<h2> Літопис Дому «'+ DG.Utils.escapeHtml(state.dynasty.houseName) + '» Завершено</h2>'+
                '<div class="parchment-subtitle">Рік завершення: ' + (state.date ? state.date.year : 1142) + ' • Поколінь правителів: ' + entries.length + ' • Підсумкова Слава: ' + Math.floor(state.resources.fame || 0) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="parchment-card" style="margin-bottom:14px;">' +
              '<p>Прапор роду «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» опущено назавжди. Усі звитяги й падіння вписано золотом і кров\'ю до Залу Слави та сторінок історії краю.</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                '<button id="btn-start-fresh-dynasty" class="btn-crimson">⚜ Започаткувати нову династію</button>' +
                '<button id="btn-open-hof-after-end" class="btn-parchment">'+ icon('talent_search', 'dg-sprite-sm') + 'Відкрити Зал Слави</button>'+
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
          headline: 'ЗОЛОТИЙ ВІК: Правитель '+ (lordNow ? lordNow.name : 'Династія') + ' зафіксував історичний тріумф ('+ (state.goldenAge.finalScore || 0) + ' очок)!'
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
        '<div class="parchment-header"><div><h2>'+ icon('chancellor') + 'Змова регента при дворі!</h2><div class="parchment-subtitle">Регентство загрожує владі спадкоємця</div></div></div>'+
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
          '<canvas id="child-evt-portrait" width="68" height="68" style="border:2px solid #59442a;background:#141216;image-rendering:pixelated;"></canvas>' +
          '<div><h2> Виховання: '+ DG.Utils.escapeHtml(child.name) + '('+ child.age + ' р.)</h2>'+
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
        '<canvas id="child-evt-portrait" width="68" height="68" style="border:2px solid #59442a;background:#141216;image-rendering:pixelated;"></canvas>' +
        '<div><h2> Юність '+ DG.Utils.escapeHtml(child.name) + ': '+ DG.Utils.escapeHtml(evt.title) + '</h2>'+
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
      return '<div class="tree-node ' + (isRuler ? 'ruler-node' : '') + '">' +
        '<canvas data-char-id="' + ch.id + '" width="48" height="48"></canvas>' +
        '<div>' +
          '<div style="font-weight:700;font-size:13.5px;">' + DG.Utils.escapeHtml(ch.name) + '</div>' +
          '<div style="font-size:11.5px;color:#4f3c28;">' + DG.Utils.escapeHtml(tag) + ' • ' + ch.age + ' р.' + (ch.isAlive ? '' : ' (помер)') + '</div>' +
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

    html += '<div class="tree-tier"><div class="tree-tier-title">Нинішній правитель та шлюбний союз</div><div class="tree-row">' +
      makeCard(lord, 'Голова Дому', true) +
      (spouse ? makeCard(spouse, 'Дружина / Чоловік', false) : '') +
      '</div></div>';

    html += '<div class="tree-tier"><div class="tree-tier-title">Діти, опікуни та спадкоємці</div><div class="tree-row">' +
      (kids.length
        ? kids.map(function (k) {
            var isDes = state.dynasty.designatedHeirId === k.id;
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
                '<canvas data-char-id="' + k.id + '" width="48" height="48"></canvas>' +
                '<div>' +
                  '<div style="font-weight:700;font-size:13.5px;">' + DG.Utils.escapeHtml(k.name) + '</div>' +
                  '<div style="font-size:11.5px;color:#4f3c28;">' + (isDes ? 'Головний спадкоємець ★' : (k.gender === 'male' ? 'Син' : 'Дочка')) + ' • ' + k.age + ' р.</div>' +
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
            var zeroFoodEv = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || state.originId === 'vampire');
            var unlocked = DG.Events && DG.Events.isChoiceUnlocked ? DG.Events.isChoiceUnlocked(state, ch) : true;
            var cantPay = !unlocked;
            if (ch.cost && ch.cost.gold && state.resources.gold < ch.cost.gold) cantPay = true;
            if (!zeroFoodEv && ch.cost && ch.cost.food && state.resources.food < ch.cost.food) cantPay = true;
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

          var zeroFoodEvRes = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || state.originId === 'vampire');
          if (ch.cost) {
            if (ch.cost.gold) state.resources.gold -= ch.cost.gold;
            if (!zeroFoodEvRes && ch.cost.food) state.resources.food -= ch.cost.food;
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
            if (!zeroFoodEvRes && outcome.food) DG.World.addFood(state, outcome.food);
            if (outcome.fame) state.resources.fame = Math.max(0, state.resources.fame + outcome.fame);
            if (outcome.health) lord.health = DG.Utils.clamp(lord.health + outcome.health, 0, lord.maxHealth);
            if (outcome.xp && DG.Roster) {
              (state.roster || []).forEach(function (f) { DG.Roster.grantXpAndLevelUp(state, f, outcome.xp); });
            }
            if (outcome.item && DG.Data.ITEMS[outcome.item] && Array.isArray(state.armory)) {
              state.armory.push(outcome.item);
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

  function openNewGameModal(allowCancel, onStartCallback) {
    var content = byId('new-game-modal-content');
    var closeBtn = byId('new-game-close-btn');
    closeBtn.classList.toggle('hidden', !allowCancel);

    var origins = (DG.Data && DG.Data.CAMPAIGN_ORIGINS) || {};
    var originOrder = ['noble', 'deserters', 'necromancer', 'vampire', 'werewolf', 'witch', 'dhampir', 'cursed_knight', 'leshy', 'plague_doctor', 'ulfhednar'].filter(function (k) { return Boolean(origins[k]); });

    var draft = {
      originId: originOrder[0] || 'noble',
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
        icon: 'combat',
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

      var ORIGIN_THUMB_PATHS = {
        noble: 'assets/portraits/m_base_12.png',
        deserters: 'assets/units/knight_01.png',
        necromancer: 'assets/portraits/orig_necromancer.png',
        vampire: 'assets/portraits/orig_vampire.png',
        werewolf: 'assets/portraits/orig_werewolf_beast.png',
        witch: 'assets/portraits/orig_witch_elder.png',
        dhampir: 'assets/portraits/orig_dhampir.png',
        cursed_knight: 'assets/portraits/orig_cursed_knight.png',
        leshy: 'assets/portraits/orig_leshy.png',
        plague_doctor: 'assets/portraits/orig_plague_doctor.png',
        ulfhednar: 'assets/portraits/orig_ulfhednar.png'
      };

      function resolveOriginPreviewArtSrc(pu, idx) {
        if (!pu || !DG.Assets) return '';
        var vp = DG.Assets.UNIT_VARIANT_PATHS || {};
        var roleL = String(pu.role || '').toLowerCase();
        var probe = Object.assign({ id: 'prev_' + idx, isPlayerSide: false }, pu);
        if (roleL.indexOf('інквізитор') !== -1 && vp.dhampir_02) return vp.dhampir_02;
        if (roleL.indexOf('нальотчик') !== -1 && vp.huskarl_01) return vp.huskarl_01;
        if (roleL.indexOf('шляхтич') !== -1 && vp.knight_01) return vp.knight_01;
        if (roleL.indexOf('мечник') !== -1 && vp.knight_01) return vp.knight_01;
        if (roleL.indexOf('латник') !== -1 && vp.knight_02) return vp.knight_02;
        if ((roleL.indexOf('списонос') !== -1 || roleL.indexOf('стражник') !== -1 || roleL.indexOf('послушник') !== -1) && vp.militia_01) return vp.militia_01;
        var vk = DG.Assets.getUnitVariantKey ? DG.Assets.getUnitVariantKey(probe) : null;
        if (vk && vp[vk]) return vp[vk];
        if (pu.specialClass && DG.Assets.CLASS_ART_SLOTS && DG.Assets.CLASS_ART_SLOTS[pu.specialClass]) {
          return DG.Assets.CLASS_ART_SLOTS[pu.specialClass];
        }
        return '';
      }

      var originCardsHtml = originOrder.map(function (oid) {
        var o = origins[oid];
        var isSel = oid === draft.originId;
        var thumbSrc = ORIGIN_THUMB_PATHS[oid];
        var iconHtml = thumbSrc
          ? '<img class="origin-card-thumb" src="' + thumbSrc + '" alt="" />'
          : '<span class="origin-card-icon">' + (renderIconToken(o.icon) || '⚜') + '</span>';
        return '<button type="button" class="origin-card ' + (isSel ? 'active' : '') + '" data-origin-id="' + oid + '">' +
          iconHtml +
          '<div>' +
            '<div style="font-family:var(--font-serif);font-weight:700;font-size:13.5px;color:#2b1e12;">' + DG.Utils.escapeHtml(o.name) + '</div>' +
            '<div style="font-size:11px;color:#5c4428;">' + DG.Utils.escapeHtml(o.subtitle) + '</div>' +
          '</div>' +
        '</button>';
      }).join('');

      var previewUnitsHtml = (curOrigin.previewUnits || []).map(function (pu, idx) {
        var artSrc = resolveOriginPreviewArtSrc(pu, idx);
        var uHtml = artSrc
          ? '<div class="bb-sprite-frame bb-layered-frame bb-sprite-sm"><img class="origin-preview-art" src="' + artSrc + '" alt="" /></div>'
          : ((DG.Assets && DG.Assets.buildLayeredUnitHtml) ? DG.Assets.buildLayeredUnitHtml(pu, 'bb-sprite-sm', false) : '');
        return '<div class="origin-preview-chip">' + uHtml + '<div style="margin-top:3px;">' + DG.Utils.escapeHtml(pu.role || 'Боєць') + '</div></div>';
      }).join('');

      var resBadge = curOrigin.id === 'vampire'
        ? ('Золото: ' + curOrigin.startGold + ' • ' + icon('blood', 'dg-sprite-sm') + 'Кров: ' + (curOrigin.startBlood || 150))
        : ('Золото: ' + curOrigin.startGold + ' • ❧ Їжа: ' + curOrigin.startFood);

      content.innerHTML =
        '<div class="parchment-header">' +
          '<canvas id="draft-shield-canvas" width="54" height="60"></canvas>' +
          '<div style="flex:1;">' +
            '<h2>Започаткувати Династію — Вибір Походження</h2>' +
            '<div class="parchment-subtitle">Оберіть історію вашого загону, стартову базу та засновника роду (20 років)</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button id="btn-ng-open-hof" type="button" class="btn-iron" title="Зал Слави та Досягнення">' + icon('chancellor', 'dg-sprite-sm') + 'Зал Слави</button>' +
            '<button id="btn-ng-open-saves" type="button" class="btn-iron" title="Відкрити менеджер збережень / імпорт .json">' + icon('codex', 'dg-sprite-sm') + 'Збереження</button>' +
          '</div>' +
        '</div>' +
        '<div class="origin-picker-layout">' +
          '<div class="origin-list-col">' + originCardsHtml + '</div>' +
          '<div class="origin-detail-col">' +
            '<div class="origin-detail-card">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                '<h3 style="margin:0;color:#4a1a1a;">' + renderIconToken(curOrigin.icon) + DG.Utils.escapeHtml(curOrigin.name) + '</h3>' +
                '<span class="origin-base-badge">' + icon('castle', 'dg-sprite-sm') + 'База: ' + DG.Utils.escapeHtml(curOrigin.baseName || 'Родовий Замок') + '</span>' +
              '</div>' +
              '<p style="font-size:12.5px;line-height:1.45;margin:4px 0 8px;">' + DG.Utils.escapeHtml(curOrigin.lore || '') + '</p>' +
              '<div style="font-size:11.5px;font-weight:700;color:#4f3c28;margin-bottom:4px;">Стартові ресурси: ' + resBadge + '</div>' +
              (previewUnitsHtml ? '<div class="origin-preview-units">' + previewUnitsHtml + '</div>' : '') +
              '<div style="font-size:11.5px;color:#1f5e2c;">' + (curOrigin.pros || []).map(function (p) { return '<div>✔ ' + DG.Utils.escapeHtml(p) + '</div>'; }).join('') + '</div>' +
              '<div style="font-size:11.5px;color:#822020;margin-top:4px;">' + (curOrigin.cons || []).map(function (c) { return '<div>✖ ' + DG.Utils.escapeHtml(c) + '</div>'; }).join('') + '</div>' +
            '</div>' +
            '<div class="parchment-grid" style="gap:8px;">' +
              '<div class="form-row"><label>Ім\'я Голови Дому</label><input id="inp-founder" type="text" value="' + DG.Utils.escapeHtml(draft.founderName) + '" maxlength="28" /></div>' +
              '<div class="form-row"><label>Назва Дому / Загону</label><input id="inp-house" type="text" value="' + DG.Utils.escapeHtml(draft.houseName) + '" maxlength="32" /></div>' +
              '<div class="form-row"><label>Назва Бази / Твердині</label><input id="inp-castle" type="text" value="' + DG.Utils.escapeHtml(draft.castleName) + '" maxlength="32" /></div>' +
              '<div class="form-row"><label>Девіз Дому</label><input id="inp-motto" type="text" value="' + DG.Utils.escapeHtml(draft.motto) + '" maxlength="56" /></div>' +
            '</div>' +
            '<div class="form-row" style="flex-direction:row;align-items:center;gap:8px;margin-top:2px;">' +
              '<input id="inp-fog-of-war" type="checkbox" ' + (draft.fogOfWar ? 'checked' : '') + ' style="width:auto;cursor:pointer;" />' +
              '<label for="inp-fog-of-war" style="margin:0;cursor:pointer;">Туман війни (дослідження карти світу й відкриття тавернами)</label>' +
            '</div>' +
            '<div class="form-row" style="flex-direction:row;align-items:center;gap:8px;margin-top:2px;background:rgba(138,28,28,0.12);padding:5px 8px;border-radius:4px;border:1px solid rgba(138,28,28,0.3);">' +
              '<input id="inp-ironman" type="checkbox" ' + (draft.ironman ? 'checked' : '') + ' style="width:auto;cursor:pointer;" />' +
              '<label for="inp-ironman" style="margin:0;cursor:pointer;color:#6e1414;"><strong>' + icon('combat', 'dg-sprite-sm') + 'Залізна воля (Ironman)</strong> — блокує ручні слоти, 1 авто-слот при виході, після боїв і смертей</label>' +
            '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
              '<div><strong>Вроджені риси:</strong> ' + traitHtml + '</div>' +
              '<div style="display:flex;gap:6px;">' +
                '<button id="btn-reroll-traits" class="btn-iron" type="button">Інші риси</button>' +
                '<button id="btn-reroll-shield" class="btn-iron" type="button">Інший герб</button>' +
              '</div>' +
            '</div>' +
            '<button id="btn-confirm-new-dynasty" class="btn-parchment" style="width:100%;padding:10px;font-size:15px;">' + renderIconToken(curOrigin.icon) + 'Увійти в темні часи («' + DG.Utils.escapeHtml(curOrigin.name) + '»)</button>' +
          '</div>' +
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

      content.querySelectorAll('.origin-card[data-origin-id]').forEach(function (cardBtn) {
        cardBtn.onclick = function () {
          syncInputs();
          draft.originId = cardBtn.getAttribute('data-origin-id');
          renderDraft();
        };
      });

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
    var isTrainingCenter = poi.type === 'royal_academy' || poi.type === 'kennel_falconry' || poi.type === 'ranger_camp';
    var trainingCenterPool = [];
    var trainingTab = 'recruits'; // 'recruits' | 'shop'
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
            '<h3>'+ icon('help') + 'Село під загрозою набігу!</h3>'+
            '<p>Мародери обклали околиці «' + DG.Utils.escapeHtml(poi.name) + '». Відженіть їх (Бій ' + eff.combat + ' / Лідерство ' + eff.leadership + '), щоб врятувати податки!</p>' +
            '<button id="poi-defend-village" class="btn-crimson">Відбити набіг і захистити село</button>' +
          '</div>';
      }

      var curseCheckPoi = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      var poiExposed = Boolean((poi.type === 'village' || poi.type === 'crossroads') && !isEastUnderground && curseCheckPoi.hasCursed && !curseCheckPoi.disguised);
      var eastMarketBanner = ((poi.type === 'village' || poi.type === 'crossroads') && isEastUnderground)
        ? '<div class="parchment-card" style="margin-bottom:10px;border-color:#6b4e24;background:rgba(215,195,140,0.22);"><strong>'+ icon('spymaster', 'dg-sprite-sm') + 'Східний підпільний ринок:</strong> Вільні міста Сходу торгують без запитань — навіть темні фракції можуть вільно купувати припаси.</div>'
        : '';
      var poiBanHtml = poiExposed
        ? '<div class="church-ban-banner"><strong>'+ icon('castle', 'dg-sprite-sm') + 'Селяни впізнали проклятих і сповістили Інквізицію!</strong> Торгівля зачинена — одягніть <em>Плащ-маскування</em> [P].<br/><button class="btn-parchment btn-quick-disguise" style="margin-top:6px;">'+ icon('spymaster', 'dg-sprite-sm') + 'Одягти Плащ-маскування зараз</button></div>'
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
            '<button class="'+ (factionTab === 'court' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="court">'+ icon('castle', 'dg-sprite-sm') + 'Двір / Взаємодія</button>'+
            '<button class="'+ (factionTab === 'recruits' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="recruits">'+ icon('combat', 'dg-sprite-sm') + 'Рекрути раси</button>'+
            '<button class="'+ (factionTab === 'special' ? 'btn-crimson' : 'btn-parchment') + ' btn-faction-tab" data-ftab="special">'+ icon('forged_arms', 'dg-sprite-sm') + 'Унікальна майстерня / Ринок</button>'+
          '</div>';

        var tabBodyHtml = '';
        if (factionTab === 'court') {
          tabBodyHtml =
            '<div class="parchment-card" style="margin-bottom:10px;">' +
              '<h3>Ставлення фракції</h3>' +
              '<p>' + DG.Utils.escapeHtml(fAccess.reason) + '</p>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                (fAccess.canDuel ? '<button id="btn-orc-duel" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Викликати Вождя на ритуальний поєдинок</button>' : '') +
                (fAccess.canStorm ? '<button id="btn-faction-storm" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + ''+ (poi.type === 'cursed_haven' ? 'Штурмувати Тіньовий Притулок (нагорода Ордену)' : 'Взяти фортецю штурмом') + '</button>' : '') +
                (fAccess.canTrade && state.originId !== 'vampire' ? '<button id="btn-faction-food" class="btn-parchment" '+ ((state.resources.gold || 0) < 28 ? 'disabled' : '') + '>'+ icon('grain', 'dg-sprite-sm') + 'Поповнити провіант (+45 їжі за 28 зол.)</button>' : '') +
              '</div>' +
            '</div>';
        } else if (factionTab === 'recruits') {
          if (!fAccess.canRecruit) {
            tabBodyHtml = '<div class="parchment-card"><p> '+ DG.Utils.escapeHtml(fAccess.reason) + '</p></div>';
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
                           '<button class="btn-parchment btn-hire-orc" data-idx="'+ rIdx + '" data-pay="captive" '+ (!hasCap ? 'disabled' : '') + '>'+ icon('spymaster', 'dg-sprite-sm') + 'За бранця</button>')
                        : ('<button class="btn-crimson btn-hire-race" data-idx="' + rIdx + '" ' + (state.resources.gold < rc.hireCost ? 'disabled' : '') + '>Найняти (' + rc.hireCost + ' зол.)</button>')) +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>';
          }
        } else {
          if (!fAccess.canTrade) {
            tabBodyHtml = '<div class="parchment-card"><p> Доступ до ринку/майстерні закрито: '+ DG.Utils.escapeHtml(fAccess.reason) + '</p></div>';
          } else if (poi.type === 'dwarf_citadel') {
            var trp = state.trophies || { wolf_pelt: 0, monster_fang: 0 };
            var fOpts = (state.roster || []).map(function (f) {
              return '<option value="' + f.id + '" ' + (f.id === forgeFighterId ? 'selected' : '') + '>' + DG.Utils.escapeHtml(f.name) + ' (' + DG.Utils.escapeHtml(f.role) + ')</option>';
            }).join('');
            tabBodyHtml =
              '<div class="parchment-card">' +
                '<h3>'+ icon('forged_arms') + 'Рунна кузня Карак-Думу</h3>'+
                '<p>Трофеї в наявності: Ікла монстрів: <strong>'+ (trp.monster_fang || 0) + '</strong> • Шкури: <strong>'+ (trp.wolf_pelt || 0) + '</strong> (потрібно 2 трофеї).</p>'+
                '<div style="margin:8px 0;"><select id="sel-runic-fighter" style="width:100%;padding:6px;">' + fOpts + '</select></div>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                  '<button id="btn-forge-weapon" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Загартувати зброю (+15% шкоди: 160 зол. + 2 троф.)</button>'+
                  '<button id="btn-forge-armor" class="btn-parchment">'+ icon('marshal', 'dg-sprite-sm') + 'Укріпити лати (+25 броні: 140 зол. + 2 троф.)</button>'+
                '</div>' +
              '</div>';
          } else if (poi.type === 'elven_sanctuary') {
            var spCost = (state.originId === 'leshy' || state.originId === 'werewolf' || state.originId === 'witch' || ((state.factionRelations && state.factionRelations.elf) || 0) >= 30) ? 0 : 35;
            tabBodyHtml =
              '<div class="parchment-card">' +
                '<h3>'+ icon('timber') + 'Джерело Вічного Листя</h3>'+
                '<p>Священна вода миттєво зцілює рани всього загону, знімає втому й очищує свіжі бойові травми.</p>' +
                '<button id="btn-elven-spring" class="btn-parchment" '+ (state.resources.gold < spCost ? 'disabled' : '') + '>'+ icon('maester', 'dg-sprite-sm') + 'Омитися у Джерелі ('+ (spCost === 0 ? 'Безкоштовно союзникам' : spCost + ' зол.') + ')</button>'+
              '</div>';
          } else if (poi.type === 'orc_stronghold') {
            var orcBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
              ? DG.WorldSim.getRegionalBeastsForLocation(state, poi, { locType: 'orc_stronghold' })
              : ['war_boar'];
            var orcShop = ['greataxe', 'throwing_net', 'cursed_poison_vial', 'bandage'].concat(orcBeasts);
            tabBodyHtml = renderEquipmentTradePanel(state, {
              isHere: true,
              loc: poi,
              taxMult: 0.9,
              headerHtml: '<h3>' + icon('combat') + 'Бартер-лава Клану Орків (знижка 10%)</h3>',
              sections: [{ title: 'Зброя, трофеї та бойові вепри', items: orcShop }]
            }) + renderCaptiveMarketCard(state, 'Невільники на оркські роботи', true);
          } else {
            var havenBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
              ? DG.WorldSim.getRegionalBeastsForLocation(state, poi, { locType: 'cursed_haven' })
              : ['death_hound', 'vampire_bat', 'swamp_toad'];
            var havenGear = ['witch_elixir', 'cursed_poison_vial', 'alchemical_stim', 'plague_vial', 'silver_sword'];
            var capList = state.captives || [];
            var dunList = state.dungeon || [];
            tabBodyHtml =
              (state.originId === 'vampire' ? '<div class="parchment-card" style="margin-bottom:10px;"><button id="btn-haven-blood" class="btn-crimson" ' + (state.resources.gold < 65 ? 'disabled' : '') + '>' + icon('maester') + 'Купити флакони Крові (+45 Крові за 65 зол.)</button></div>' : '') +
              renderEquipmentTradePanel(state, {
                isHere: true,
                loc: poi,
                headerHtml: '<h3>' + icon('maester') + 'Кривавий та Алхімічний ринок</h3>',
                sections: [
                  { title: 'Зілля, отрути та зброя', items: havenGear },
                  { title: 'Темні звірі Притулку', iconHtml: icon('bestiary'), items: havenBeasts }
                ]
              }) +
              '<div class="parchment-card" style="margin-top:10px;">' +
                '<h3>' + icon('spymaster') + 'Аукціон невільників</h3>' +
                (capList.length === 0 && dunList.length === 0
                  ? '<p>У вас немає захоплених бранців чи полонених лордів для миттєвого продажу.</p>'
                  : (capList.map(function (c) {
                      var baseCapP = (DG.Roster && DG.Roster.getCaptiveSellPrice) ? DG.Roster.getCaptiveSellPrice(state, c) : 95;
                      var havenCapP = Math.round(baseCapP * 1.15);
                      return '<div class="smithy-recipe-row"><span>' + DG.Utils.escapeHtml(c.name || 'Полонений') + ' <small>(' + DG.Utils.escapeHtml(c.role || '') + ')</small></span><button class="btn-tiny btn-haven-auction" data-src="captive" data-id="' + c.id + '">+' + havenCapP + ' зол.</button></div>';
                    }).join('') +
                    dunList.map(function (d) {
                      var sumD = Math.max(120, Math.round((d.ransomGold || 180) * 1.15));
                      return '<div class="smithy-recipe-row"><span>' + icon('chancellor') + DG.Utils.escapeHtml(d.name) + '</span><button class="btn-tiny btn-haven-auction" data-src="dungeon" data-id="' + d.id + '">+' + sumD + ' зол.</button></div>';
                    }).join(''))) +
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
            '<h3>'+ icon('maester') + 'Союз із Ковеном Чорної Трясовини</h3>'+
            '<p>Духи багна й місцеві відьми вітають вас як сестру по темному ремеслу. Тут можна поповнити загін та закупити рідкісні болотні інгредієнти.</p>' +
            '<button id="poi-buy-witch-brew" class="btn-parchment" '+ (canBuyBrew ? '' : 'disabled') + '>'+ icon('maester', 'dg-sprite-sm') + 'Купити +2 «Відьомське вариво» (60 зол.)</button>'+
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
        var vilBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
          ? DG.WorldSim.getRegionalBeastsForLocation(state, poi, { locType: 'village' })
          : ['war_hound'];
        var poiSupplyItems = ['throwing_net', 'bandage', 'fire_pot', 'smoke_bomb', 'silver_sword'];
        var poiShopHtml = (!poiExposed && poi.type === 'village')
          ? renderEquipmentTradePanel(state, {
              isHere: true,
              loc: poi,
              taxMult: witchTaxMult,
              headerHtml: '<h3>' + icon('caravan', 'dg-sprite-lg') + 'Крамниця мисливця та витратників</h3>',
              sections: [
                { title: 'Витратники та зброя', items: poiSupplyItems },
                { title: 'Мисливські звірі околиць', iconHtml: icon('bestiary'), items: vilBeasts }
              ]
            })
          : '';

        cardsHtml =
          poiBanHtml +
          '<div class="parchment-grid">' +
            '<div class="parchment-card">' +
              '<h3>Припаси та торгівля</h3>' +
              '<p>Місцеві селяни та корчмарі готові продати хліб, сушене м\'ясо та зерно дешевше, ніж у замках. (У коморі: ' + (poi.foodStock || 0) + ')</p>' +
              '<button id="poi-buy-food" class="btn-parchment" ' + (state.originId === 'vampire' || !canBuy ? 'disabled' : '') + '>' +
                (state.originId === 'vampire' ? 'Вампіри не їдять хліб' : ('Купити '+ foodAmount + ' їжі ('+ foodCost + ' зол.'+ foodSaleNote + ')')) +
              '</button>' +
              ((state.originId === 'vampire' && isEastUnderground)
                ? '<button id="poi-buy-blood-east" class="btn-crimson" style="margin-top:6px;" '+ (state.resources.gold < 45 ? 'disabled' : '') + '>'+ icon('blood', 'dg-sprite-sm') + 'Купити флягу темної крові (+30 Крові за 45 зол.)</button>'
                : '') +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Відпочинок і знахар</h3>' +
              '<p>Тепла нічліжка, перев\'язка ран та відвар із лісових трав повернуть сили правителю.</p>' +
              '<button id="poi-heal" class="btn-iron" ' + (state.resources.gold < 15 || lord.health >= lord.maxHealth ? 'disabled' : '') + '>Переночувати й підлікуватися (+14 здоров\'я, 15 зол.)</button>' +
            '</div>' +
            '<div class="parchment-card">' +
              '<h3>Корчма й чутки краю</h3>' +
              '<p>Підслухайте розмови купців і подорожніх про лордів, вільних наречених, дороги та руїни.</p>' +
              '<div style="display:flex;flex-direction:column;gap:6px;">' +
                '<button id="poi-rumor" class="btn-iron" ' + (canRumor ? '' : 'disabled') + '>Розпитати новини (5 зол.)</button>' +
                ((state.fog && state.fog.enabled)
                  ? '<button id="poi-buy-map" class="btn-parchment" ' + (poi.mapBought || state.resources.gold < 45 ? 'disabled' : '') + '>' +
                      (poi.mapBought ? '✔ Карту околиць уже куплено' : 'Купити карту регіону (45 зол.)') +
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
            ? '<h3 style="margin:12px 0 8px;color:#5c2020;">'+ icon('spymaster') + 'Торгівля невільниками Півдня (0 зол./день)</h3><div class="parchment-grid">'+
                poiSlaves.map(function (sl, sIdx) {
                  var sDisc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
                  var sMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
                  var sMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
                  var sCost = Math.max(15, Math.round((sl.hireCost || 50) * sDisc));
                  return '<div class="candidate-card">' +
                    '<canvas id="vil-slave-canvas-' + sIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong> '+ DG.Utils.escapeHtml(sl.name) + '</strong> ('+ DG.Utils.escapeHtml(sl.role) + ')'+
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + sl.maxHp + ' • Бій ' + sl.meleeSkill + ' • <strong>0 зол./д</strong></div>' +
                      (sl.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(sl.bio) + '</div>' : '') +
                      '<button class="btn-iron btn-hire-poi-slave" data-idx="' + sIdx + '" ' + ((state.roster.length >= sMaxA && (state.reserve || []).length >= sMaxR) || state.resources.gold < sCost ? 'disabled' : '') + '>Купити раба (' + sCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
          (darkRecs.length
            ? '<h3 style="margin:12px 0 8px;color:#5c1a2e;">'+ icon('bestiary') + 'Темні рекрути (Культисти та Некроманти)</h3><div class="parchment-grid">'+
                darkRecs.map(function (dr, dIdx) {
                  var dDisc = (DG.Stronghold && DG.Stronghold.getOriginRecruitDiscount) ? DG.Stronghold.getOriginRecruitDiscount(state) : 1.0;
                  var dMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
                  var dMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
                  var dCost = Math.max(15, Math.round((dr.hireCost || 50) * dDisc));
                  return '<div class="candidate-card">' +
                    '<canvas id="poi-dark-canvas-' + dIdx + '" width="56" height="56"></canvas>' +
                    '<div style="flex:1;">' +
                      '<strong> '+ DG.Utils.escapeHtml(dr.name) + '</strong> ('+ DG.Utils.escapeHtml(dr.role) + ')'+
                      '<div style="font-size:11.5px;margin:2px 0;">HP ' + dr.maxHp + ' • Бій ' + dr.meleeSkill + ' • Платня ' + dr.dailyWage + ' зол./д</div>' +
                      '<button class="btn-crimson btn-hire-poi-dark" data-idx="' + dIdx + '" ' + ((state.roster.length >= dMaxA && (state.reserve || []).length >= dMaxR) || state.resources.gold < dCost ? 'disabled' : '') + '>Найняти (' + dCost + ' зол.)</button>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +
          poiShopHtml +
          ((!poiExposed && house && house.kingdomIndex === 1) ? renderCaptiveMarketCard(state, 'Торговці каторги Півдня (Продаж бранців)', true) : '') +
          renderRegionalTradeCard(state, poi.id, poi.x, poi.y, true, poiExposed) +
          renderWorkshopsCard(state, poi.id, poi.name, poi.type === 'village' && poi.houseId === state.dynasty.playerHouseId);
      } else if (isTrainingCenter) {
        var tcCurse = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
        var tcExposed = Boolean(poi.type === 'royal_academy' && tcCurse.hasCursed && !tcCurse.disguised);
        trainingCenterPool = (!tcExposed && DG.Roster && DG.Roster.getTrainingCenterRecruits)
          ? DG.Roster.getTrainingCenterRecruits(state, poi)
          : [];
        var tcBeasts = (DG.WorldSim && DG.WorldSim.getRegionalBeastsForLocation)
          ? DG.WorldSim.getRegionalBeastsForLocation(state, poi, { locType: poi.type })
          : [];
        var tcGearByType = {
          royal_academy: ['silver_sword', 'silver_crossbow', 'arming_sword', 'pike_lance', 'kite_shield', 'half_plate', 'great_helm'],
          kennel_falconry: ['throwing_net', 'bandage', 'war_spear', 'padded_surcoat', 'leather_lamellar'],
          ranger_camp: ['war_bow', 'throwing_net', 'bandage', 'smoke_bomb', 'leather_lamellar', 'padded_cap']
        };
        var tcGear = tcGearByType[poi.type] || [];
        var tcTabs =
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
            '<button class="' + (trainingTab === 'recruits' ? 'btn-crimson' : 'btn-parchment') + ' btn-tc-tab" data-tctab="recruits">' + icon('combat') + 'Елітний найм і вишкіл</button>' +
            '<button class="' + (trainingTab === 'shop' ? 'btn-crimson' : 'btn-parchment') + ' btn-tc-tab" data-tctab="shop">' + icon('bestiary') + 'Звірі та спорядження</button>' +
          '</div>';
        var tcBody = '';
        if (tcExposed) {
          tcBody = '<div class="church-ban-banner"><strong>' + icon('spymaster') + 'Гарнізон упізнав прокляту кров у загоні!</strong> Одягніть <em>Плащ-маскування</em> [P], щоб увійти до Королівської Академії.<br/><button class="btn-parchment btn-quick-disguise" style="margin-top:6px;">Одягти Плащ-маскування</button></div>';
        } else if (trainingTab === 'recruits') {
          var tMaxA = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
          var tMaxR = DG.Roster.getMaxReserveSize ? DG.Roster.getMaxReserveSize(state) : DG.Roster.MAX_RESERVE_SIZE;
          var tFull = (state.roster || []).length >= tMaxA && (state.reserve || []).length >= tMaxR;
          var curFame = (state.resources && state.resources.fame) || 0;
          var drillHtml = poi.type === 'royal_academy'
            ? '<div class="parchment-card" style="margin-bottom:10px;">' +
                '<h3>' + icon('marshal') + 'Офіцерський стройовий вишкіл (+125 XP)</h3>' +
                '<p>Інструктори Академії можуть провести інтенсивне тренування одного живого бійця раз на місяць за <strong>90 зол.</strong></p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
                  '<select id="tc-drill-fighter" style="padding:5px 8px;flex:1;min-width:180px;">' +
                    (state.roster || []).concat(state.reserve || []).filter(function (f) { return !f.isZombie && !f.isUndead; }).map(function (f) {
                      return '<option value="' + f.id + '">' + DG.Utils.escapeHtml(f.name) + ' (Рів. ' + (f.level || 1) + ' • ' + DG.Utils.escapeHtml(f.role || '') + ')</option>';
                    }).join('') +
                  '</select>' +
                  '<button id="btn-tc-drill" class="btn-parchment" ' + (state.resources.gold < 90 ? 'disabled' : '') + '>Тренувати (90 зол.)</button>' +
                '</div>' +
              '</div>'
            : '';
          tcBody = drillHtml +
            (trainingCenterPool.length === 0
              ? '<div class="parchment-card"><p class="muted-note">Усі випускники цього місяця вже найняті.</p></div>'
              : '<div class="parchment-grid">' +
                  trainingCenterPool.map(function (rc, idx) {
                    var reqF = rc.reqFame || 0;
                    var hasRep = curFame >= reqF;
                    var perkNames = (rc.perks || []).map(function (pkId) {
                      var pk = DG.Data.PERKS && DG.Data.PERKS[pkId];
                      return pk ? pk.name : pkId;
                    });
                    var beastNote = (rc.equipment && rc.equipment.accessory && DG.Data.ITEMS[rc.equipment.accessory])
                      ? (' • Звір: ' + DG.Data.ITEMS[rc.equipment.accessory].name)
                      : '';
                    return '<div class="candidate-card">' +
                      '<canvas id="tc-rec-canvas-' + idx + '" width="56" height="56"></canvas>' +
                      '<div style="flex:1;">' +
                        '<strong>' + DG.Utils.escapeHtml(rc.name) + '</strong> <span class="pill-dark">Рів. ' + (rc.level || 2) + '</span>' +
                        '<div style="font-size:11.5px;margin:2px 0;">' + DG.Utils.escapeHtml(rc.role) + ' • HP ' + rc.maxHp + ' • Бій ' + rc.meleeSkill + ' • Стр. ' + rc.rangedSkill + ' • ' + rc.dailyWage + ' зол./д</div>' +
                        '<div style="font-size:11px;color:#4a351d;margin-bottom:3px;"><strong>Перки:</strong> ' + DG.Utils.escapeHtml(perkNames.join(', ') || '—') + DG.Utils.escapeHtml(beastNote) + '</div>' +
                        '<div style="font-size:11px;color:' + (hasRep ? '#2e6b38' : '#8f2525') + ';margin-bottom:4px;">Вимога Слави: <strong>' + curFame + ' / ' + reqF + '</strong></div>' +
                        '<button class="btn-crimson btn-hire-tc" data-idx="' + idx + '" ' + (tFull || !hasRep || state.resources.gold < rc.hireCost ? 'disabled' : '') + '>Найняти (' + rc.hireCost + ' зол.)</button>' +
                      '</div>' +
                    '</div>';
                  }).join('') +
                '</div>');
        } else {
          tcBody = renderEquipmentTradePanel(state, {
            isHere: true,
            loc: poi,
            headerHtml: '<h3>' + icon('bestiary') + 'Розплідник звірів та зброярня центру</h3>',
            sections: [
              { title: 'Дресировані бойові звірі', iconHtml: icon('bestiary'), items: tcBeasts },
              { title: 'Спорядження та мисливські припаси', iconHtml: icon('combat'), items: tcGear }
            ]
          });
        }
        cardsHtml = tcTabs + tcBody;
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
          ? '<h3 style="margin:12px 0 8px;color:#5c1a2e;">'+ icon('bestiary') + 'Темні вигнанці серед руїн (Культисти й Некроманти)</h3>'
          : (effectiveRuinOccupant === 'deserters'
            ? '<h3 style="margin:12px 0 8px;color:#6e4a22;">'+ icon('combat') + 'Прихисток дезертирів (Втікачі з війська)</h3>'
            : '<h3 style="margin:12px 0 8px;color:#6b2a1e;">'+ icon('combat') + 'Лігво мародерів (Розбійники та Слідопити)</h3>');
        var ruinRecruitPrefix = effectiveRuinOccupant === 'dark' ? ' ' : (effectiveRuinOccupant === 'deserters' ? ' ' : ' ');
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
        DG.Dynasty.addEventLog(state, ' '+ bMsg, 'good');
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
            var taxM = (state.originId === 'witch' && poi.type === 'village') ? 1.15 : (poi.type === 'orc_stronghold' ? 0.9 : 1.0);
            var res = DG.Economy && DG.Economy.buyMarketItem ? DG.Economy.buyMarketItem(state, itId, { taxMult: taxM }) : { ok: false };
            if (!res.ok) { if (res.message) DG.Utils.showToast(res.message); return; }
            DG.Storage.saveGame(state);
            flashSaved();
            renderAll(state);
            renderBody(res.message);
          };
        });
        bindEconomyHandlers(container, state, function () { renderBody(); });
        bindEquipmentTradeHandlers(container, state, {
          loc: poi,
          taxMult: (state.originId === 'witch' && poi.type === 'village') ? 1.15 : (poi.type === 'orc_stronghold' ? 0.9 : 1.0)
        }, renderBody);
        bindCaptiveMarketHandlers(container, state, renderBody);
      }
      if (isTrainingCenter) {
        container.querySelectorAll('.btn-tc-tab').forEach(function (btn) {
          btn.onclick = function () {
            trainingTab = btn.getAttribute('data-tctab') || 'recruits';
            renderBody('');
          };
        });
        trainingCenterPool.forEach(function (rc, idx) {
          var tcCnv = byId('tc-rec-canvas-' + idx);
          if (tcCnv) DG.Portrait.drawPortrait(tcCnv, rc, '#3a2b1d');
        });
        container.querySelectorAll('.btn-hire-tc').forEach(function (btn) {
          btn.onclick = function () {
            var rc = trainingCenterPool[Number(btn.getAttribute('data-idx'))];
            if (!rc) return;
            var res = DG.Roster.hireFighter(state, rc, { location: poi, poolKey: 'training' });
            DG.Utils.showToast(res.message);
            if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
          };
        });
        var bDrill = byId('btn-tc-drill');
        if (bDrill) bDrill.onclick = function () {
          var dSel = byId('tc-drill-fighter');
          var fid = dSel ? dSel.value : null;
          var res = DG.Roster.trainFighterAtAcademy(state, fid, poi);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); flashSaved(); renderAll(state); renderBody(res.message); }
        };
        bindEquipmentTradeHandlers(container, state, { loc: poi }, renderBody);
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
      return 'Супутник • Випуск: '+ (it.apCost || 3) + 'AP'+ epNote;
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
    var perkSubTab = 'auto'; // 'auto' | 'special' | 'general'
    var stashFilter = 'all'; // 'all' | 'weapon' | 'armor' | 'accessory'
    var dragPayload = null; // { type: 'fighter', fid, pool, idx } | { type: 'stash', idx, itemId }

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
      var src = DG.Assets ? DG.Assets.getUnitSpritePath(unit) : 'assets/hero_militia.png';
      var badge = DG.Assets ? DG.Assets.getUnitFallbackBadge(unit) : 'ГВ';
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
          var lockNote = isArmorLocked ? ' • Зрослися з плоттю' : '';
          var isSpecialItem = Boolean(item && (item.isNamed || item.isHeirloom || item.isRelic || item.isFamed));
          var namedNote = (item && item.isNamed) ? (' • '+ (item.namedBonusDesc || 'Іменна зброя') + (item.isHeirloom ? ' • Спадщина (+12 Ріш.)' : '')) : (item && item.isHeirloom ? ' • Спадщина Роду' : '');
          var summary = item ? (item.name + ' (' + formatItemSummary(item) + ')' + namedNote + (isArmorLocked ? lockNote : ' — клік зняти')) : ('Порожній слот: ' + placeholder);
          return '<div class="bb-doll-slot ' + (extraClass || '') + (isArmorLocked ? ' locked-armor' : '') + (isSpecialItem ? ' famed-item-slot' : '') + '" data-drop-slot="' + slotKey + '" data-unequip-slot="' + (item && !isArmorLocked ? slotKey : '') + '" title="' + DG.Utils.escapeHtml(summary) + '">' +
            (item ? iconImgHtml(itemId, summary) : '<span class="bb-doll-placeholder">' + placeholder + '</span>') +
            (isSpecialItem ? '<span class="famed-badge-star">★</span>' : '') +
            (isArmorLocked ? '<span style="position:absolute;right:2px;bottom:2px;font-size:10px;">'+ icon('iron', 'dg-sprite-sm') + '</span>' : '') +
          '</div>';
        }

        function bagSlotHtml(bagKey) {
          var itemId = eq[bagKey];
          var item = itemId ? DG.Data.ITEMS[itemId] : null;
          var summary = item ? (item.name + ' (' + formatItemSummary(item) + ') — клік зняти') : 'Сумка (' + bagKey.replace('bag', '#') + ')';
          var emptyBagImg = '<img class="bb-slot-placeholder-img bb-empty-bag-img" src="assets/ui/ui_pouch.png" alt="" />';
          return '<div class="bb-bag-slot" data-drop-slot="' + bagKey + '" data-unequip-slot="' + (item ? bagKey : '') + '" title="' + DG.Utils.escapeHtml(summary) + '">' +
            (item ? iconImgHtml(itemId, summary) : emptyBagImg) +
          '</div>';
        }

        var statusHtml = '';
        (f.traits || []).forEach(function (tid) {
          var tr = DG.Data.TRAITS[tid];
          if (tr) {
            var polCls = tr.polarity === 'negative' ? 'bad' : (tr.polarity === 'mixed' ? 'mixed' : 'good');
            statusHtml += '<span class="bb-status-badge ' + polCls + '" title="' + DG.Utils.escapeHtml(tr.name + ': ' + tr.desc) + '">' + renderTraitIconHtml(tid).trim() + '</span>';
          }
        });
        (f.injuries || []).forEach(function (iid) {
          var inj = DG.Data.PERMANENT_INJURIES[iid];
          if (inj) statusHtml += '<span class="bb-status-badge bad" title="' + DG.Utils.escapeHtml(inj.name + ': ' + inj.desc) + '">' + renderInjuryIconHtml(iid).trim() + '</span>';
        });
        (f.perks || []).slice(0, 6).forEach(function (pid) {
          var pk = (DG.Roster && DG.Roster.getPerkDef) ? DG.Roster.getPerkDef(pid) : DG.Data.PERKS[pid];
          if (pk) {
            var pkSrc = (DG.Assets && typeof DG.Assets.getPerkIconSrc === 'function') ? DG.Assets.getPerkIconSrc(pid) : null;
            var pkInner = pkSrc ? ('<img class="status-circle-icon" src="' + pkSrc + '" alt="" />') : (renderIconToken(pk.icon, 'dg-sprite-sm') || '✦');
            statusHtml += '<span class="bb-status-badge" title="' + DG.Utils.escapeHtml(pk.name + ': ' + pk.desc) + '">' + pkInner + '</span>';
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
          ? '<span class="pill-dark good" title="'+ DG.Utils.escapeHtml(eqWpItem.namedBonusDesc || '') + '"> '+ DG.Utils.escapeHtml(eqWpItem.name) + '('+ (eqWpItem.namedBonusName || 'Іменна') + ')</span>'
          : (wpHistObj && wpHistObj.battles > 0 ? '<span class="pill-dark" title="Після 15 битв і вбивства лорда/боса зброя стане Іменною!">'+ icon('combat', 'dg-sprite-sm') + 'Битв зброї: '+ wpHistObj.battles + '/15</span>' : '');
        var heirloomBadge = (f.heirloomMoraleBonus || (eqWpItem && eqWpItem.isHeirloom))
          ? '<span class="pill-dark good" title="+12 Рішучості та підвищений стартовий бойовий дух у бою">'+ icon('chancellor', 'dg-sprite-sm') + 'Родинна спадщина (+12 Ріш.)</span>'
          : '';
        var affLabel = f.weaponAffinity && DG.Data.WEAPON_CLASSES ? DG.Data.WEAPON_CLASSES[f.weaponAffinity] : '';
        var infBadge = (f.infection && f.infection.type)
          ? '<span class="infection-badge">'+ icon('blood', 'dg-sprite-sm') + ''+ (f.infection.type === 'sanguis_noctis' ? 'Багряна чума' : 'Звірина кров') + ': '+ f.infection.daysLeft + ' дн.</span>'
          : '';
        var curseBadge = f.curse
          ? '<span class="curse-badge">'+ (f.curse === 'vampire' ? 'Вампір' : 'Вовкулака') + '</span>'
          : '';
        var bondNames = (Array.isArray(f.bondIds) && f.bondIds.length)
          ? f.bondIds.map(function (bid) {
              var bRef = DG.Roster.findFighterInWarband(state, bid);
              return bRef && bRef.fighter ? bRef.fighter.name : null;
            }).filter(Boolean)
          : [];
        var bondBadge = bondNames.length
          ? '<span class="bond-badge" title="+6 Захисту та +10 Рішучості поруч у бою"> Побратими: '+ DG.Utils.escapeHtml(bondNames.join(', ')) + '</span>'
          : '';
        var rowBadge = ref.pool === 'active'
          ? ('<button id="btn-swap-row" class="bb-icon-btn" style="padding:2px 6px;font-size:10.5px;">'+ (f.formationRow === 'back' ? 'У передній ряд' : 'У задній ряд') + '</button>')
          : '';

        leftHtml =
          '<div class="bb-panel-box">' +
            '<div class="bb-fighter-header">' +
              unitSpriteHtml(f, 'bb-sprite-lg') +
              '<div style="flex:1;min-width:0;">' +
                '<div class="bb-name-frame">'+ DG.Utils.escapeHtml(f.name) + (f.isLord ? ' ♛' : (isRel ? ' <span style="font-size:10px;color:#f0c048;">★ Дин. +40% XP</span>' : '')) + (f.isSlave ? ' <span style="font-size:10px;color:#e08c68;"> Раб</span>' : '') + '</div>'+
                '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#b8a586;margin-top:3px;">' +
                  '<span>' + DG.Utils.escapeHtml(f.role) + ' • <strong style="color:' + rankInfo.color + ';">Рів. ' + (f.level || 1) + '</strong></span>' +
                  '<span>' + ((isRel || f.isSlave || f.isZombie || f.isUndead || f.isThrall) ? '0' : f.dailyWage) + ' зол./д</span>' +
                '</div>' +
                ((bgDef || attDef || affLabel || infBadge || curseBadge || bondBadge || namedWpBadge || heirloomBadge)
                  ? '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;font-size:10px;">' +
                      curseBadge + infBadge + bondBadge + namedWpBadge + heirloomBadge +
                      (affLabel ? '<span class="pill-dark good" title="Природжений хист до цього класу зброї (+8% влучності, +10% урону, -2 Втоми)"> Хист: '+ DG.Utils.escapeHtml(affLabel) + '</span>' : '') +
                      (bgDef ? '<span class="pill-dark" title="'+ DG.Utils.escapeHtml(bgDef.desc) + '"> '+ DG.Utils.escapeHtml(bgDef.name) + '</span>' : '') +
                      (attDef ? '<span class="pill-dark good" title="'+ DG.Utils.escapeHtml(attDef.desc) + '"> '+ DG.Utils.escapeHtml(attDef.name) + '</span>' : '') +
                    '</div>'
                  : '') +
                (f.bio ? '<div class="bio-lore-box">' + DG.Utils.escapeHtml(f.bio) + '</div>' : '') +
                '<div class="bb-xp-track"><div class="bb-xp-fill" style="width:' + xpPct + '%;"></div><div class="bb-xp-label">' + (f.xp || 0) + ' / ' + maxXp + ' XP</div></div>' +
                '<div style="display:flex;gap:4px;margin-top:5px;">' +
                  ((f.perkPoints || 0) > 0 ? '<button id="btn-jump-perks" class="btn-parchment" style="padding:2px 7px;font-size:10.5px;">★ Перки (+' + f.perkPoints + ')</button>' : '') +
                  rowBadge +
                  '<button id="btn-move-pool" class="bb-icon-btn" style="padding:2px 6px;font-size:10.5px;" ' + (canMovePool ? '' : 'disabled') + '>' + moveLabel + '</button>' +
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
              statBarCell('<img class="ui-inline-icon" src="assets/item_helmet.png" alt="" />', 'Броня гол.', headMax, Math.max(30, headMax), '#6c849c', 0) +
              statBarCell('<img class="ui-inline-icon" src="assets/ui/ui_roster_emblem.png" alt="" />', 'Ближній бій', f.meleeSkill, 100, '#9c4c34', tl.melee) +
              statBarCell('<img class="ui-inline-icon" src="assets/item_armor.png" alt="" />', 'Броня тіла', bodyMax, Math.max(40, bodyMax), '#6c849c', 0) +
              statBarCell('<img class="ui-inline-icon" src="assets/item_war_bow.png" alt="" />', 'Дальній бій', f.rangedSkill || 40, 100, '#8f6928', tl.ranged) +
              statBarCell('<img class="ui-inline-icon" src="assets/item_witch_elixir.png" alt="" />', 'Здоров\'я', Math.round(f.hp), f.maxHp, '#a83636', tl.hp) +
              statBarCell('<img class="ui-inline-icon" src="assets/ui/status_shield.png" alt="" />', 'Захист Бл.', f.meleeDef + totals.shieldDef, 50, '#3e6d8f', tl.mdef) +
              statBarCell('<img class="ui-inline-icon" src="assets/ui/ui_astrolabe.png" alt="" />', 'Очки дії', f.apMax || 9, 10, '#c27b25', 0) +
              statBarCell('<img class="ui-inline-icon" src="assets/perk_archer.png" alt="" />', 'Захист Дал.', (f.rangedDef || f.meleeDef) + totals.shieldDef, 50, '#3e6d8f', 0) +
              statBarCell('<img class="ui-inline-icon" src="assets/item_alchemical_stim.png" alt="" />', 'Втома', f.maxFatigue || 90, 140, '#2c76a3', tl.fatigue) +
              statBarCell('<img class="ui-inline-icon" src="assets/perk_dodge.png" alt="" />', 'Ініціатива', f.initiative || 100, 140, '#785ca3', tl.init) +
              statBarCell('<img class="ui-inline-icon" src="assets/ui/status_morale_high.png" alt="" />', 'Мораль', 100, 100, '#3c8546', 0) +
              statBarCell('<img class="ui-inline-icon" src="assets/ui/ui_crown.png" alt="" />', 'Рішучість', f.resolve, 100, '#508256', tl.resolve) +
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
          filteredPairs.push({ itemId: itemId, item: it, origIdx: origIdx });
        });

        var stashSlotsHtml = '';
        for (var si = 0; si < 48; si++) {
          var pair = filteredPairs[si];
          if (!pair) {
            stashSlotsHtml += '<div class="bb-stash-slot"></div>';
          } else {
            var sellP = (DG.Roster && DG.Roster.getItemSellPrice) ? DG.Roster.getItemSellPrice(pair.item) : Math.max(5, Math.round(pair.item.price * 0.4));
            var isFamed = Boolean(pair.item.isFamed || pair.item.isRelic || pair.item.isNamed || pair.item.isHeirloom);
            var tipTxt = (isFamed ? (pair.item.isNamed ? 'ІМЕННА ЗБРОЯ: ' : '★ ІМЕННИЙ АРТЕФАКТ: ') : '') + pair.item.name + '('+ formatItemSummary(pair.item) + (pair.item.namedBonusDesc ? ' • '+ pair.item.namedBonusDesc : '') + (pair.item.lore ? ' • '+ pair.item.lore : '') + ') — клік одягти, або перетягніть у слот/сумку';
            stashSlotsHtml += '<div class="bb-stash-slot' + (isFamed ? ' famed-item-slot' : '') + '" draggable="true" data-stash-idx="' + pair.origIdx + '" data-item-id="' + pair.itemId + '" title="' + DG.Utils.escapeHtml(tipTxt) + '">' +
              iconImgHtml(pair.itemId, tipTxt) +
              (isFamed ? '<span class="famed-badge-star">★</span>' : '') +
              '<span class="bb-stash-tier">' + (pair.item.tier === 3 ? 'III' : (pair.item.tier === 2 ? 'II' : 'I')) + '</span>' +
              '<button class="bb-stash-sell-btn" data-sell-idx="' + pair.origIdx + '" title="Продати (+' + sellP + ' зол.)">+' + sellP + '</button>' +
            '</div>';
          }
        }

        rightTopContent =
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap;">' +
            '<div style="display:flex;gap:4px;">' +
              '<button class="bb-icon-btn filter-stash-btn ' + (stashFilter === 'all' ? 'active-skill' : '') + '" data-filter="all">Усе</button>' +
              '<button class="bb-icon-btn filter-stash-btn '+ (stashFilter === 'weapon' ? 'active-skill' : '') + '" data-filter="weapon">'+ icon('combat', 'dg-sprite-sm') + 'Зброя</button>'+
              '<button class="bb-icon-btn filter-stash-btn '+ (stashFilter === 'armor' ? 'active-skill' : '') + '" data-filter="armor">'+ icon('marshal', 'dg-sprite-sm') + 'Обладунки</button>'+
              '<button class="bb-icon-btn filter-stash-btn '+ (stashFilter === 'accessory' ? 'active-skill' : '') + '" data-filter="accessory">'+ icon('maester', 'dg-sprite-sm') + 'Витрат. / Релік.</button>'+
            '</div>' +
            '<span style="font-size:11px;color:#b59d70;">Обоз: ' + state.armory.length + '/48 • Клік — одягти / Перетягування — у сумку</span>' +
          '</div>' +
          '<div class="bb-stash-grid">' + stashSlotsHtml + '</div>';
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
                  (sSrc ? '<img class="bb-perk-img" src="' + sSrc + '" alt="" />' : (renderIconToken(sp.icon) || '✦')) +
                '</button>' +
                '<span style="font-size:11px;color:' + (sUnl ? '#f0d48f' : '#c6b497') + ';max-width:136px;line-height:1.2;">' + DG.Utils.escapeHtml(sp.name) + '</span>' +
              '</div>';
            }).join('');
            return '<div class="bb-class-tier-row"><span class="bb-class-tier-badge">' + (tierNames[tLvl] || ('Рів. ' + tLvl)) + '</span><div class="bb-class-tier-medallions">' + meds + '</div></div>';
          }).join('');
          treeBodyHtml =
            '<div class="bb-class-tactics-note" style="font-size:11.5px;color:#e5d2aa;background:rgba(20,16,12,0.85);border:1px solid #6b5235;border-radius:4px;padding:6px 8px;margin-bottom:6px;">' +
              '<strong>' + renderIconToken(sTree.icon) + 'Роль класу «' + DG.Utils.escapeHtml(sTree.className) + '»:</strong> ' + DG.Utils.escapeHtml(tacticsMap[f.specialClass] || '') +
            '</div>' +
            '<div class="bb-class-tree-grid" style="border-color:' + (sTree.color || '#754958') + ';">' +
              '<div class="bb-special-perk-title" style="color:' + (sTree.color || '#f0cf88') + ';">' + renderIconToken(sTree.icon) + 'Унікальні перки класу (7)</div>' +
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
                  (perkSrc ? '<img class="bb-perk-img" src="' + perkSrc + '" alt="" />' : (renderIconToken(p.icon) || '✦')) +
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
        if (!fighter) {
          var emptySrc = poolName === 'reserve'
            ? 'assets/ui/ui_camp_tent.png'
            : (poolName === 'dynasty'
              ? 'assets/ui/ui_crown.png'
              : (fRow === 'back' ? 'assets/item_war_bow.png' : 'assets/ui/ui_roster_emblem.png'));
          return '<div class="warband-slot empty ' + emptyCls + '" data-pool="' + poolName + '" data-slot-idx="' + idx + '"' + rowAttr + '>' +
            '<img class="bb-slot-placeholder-img" src="' + emptySrc + '" alt="" />' +
          '</div>';
        }
        var rInfo = DG.Data.RANKS[fighter.rank] || DG.Data.RANKS.novice;
        var hpP = Math.round((fighter.hp / Math.max(1, fighter.maxHp)) * 100);
        var isSel = fighter.id === selectedFighterId;
        var isDyn = DG.Roster.isDynastyMember(fighter);
        var dynCls = (poolName === 'dynasty' || isDyn) ? 'dynasty-slot' : '';
        return '<div class="warband-slot ' + dynCls + ' ' + (isSel ? 'selected' : '') + '" draggable="true" data-fid="' + fighter.id + '" data-pool="' + poolName + '" data-slot-idx="' + idx + '"' + rowAttr + ' title="' + DG.Utils.escapeHtml(fighter.name + ' (' + fighter.role + ')' + (isDyn ? ' • Родич (+40% XP)' : (fighter.isSlave ? ' • Раб (0 зол./д)' : ''))) + '">' +
          '<span class="slot-rank-pip" style="color:'+ (isDyn ? '#f0c048' : (fighter.isSlave ? '#e08c68' : rInfo.color)) + ';">'+ (fighter.isLord ? '♛' : (isDyn ? '★' : (fighter.isSlave ? '' : rInfo.badge))) + '</span>'+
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
      var maxCaptivesCap = (DG.Roster && DG.Roster.getMaxCaptives) ? DG.Roster.getMaxCaptives(state) : 2;
      var wagonLvl = Math.min(2, Math.max(0, Number(state.wagonCagesLevel) || 0));
      var nextCageCost = wagonLvl === 0 ? 160 : 320;
      var tradeCtx = findNearbyTradeContext(state);
      var hasVampInParty = (state.originId === 'vampire') || (state.roster || []).concat(state.reserve || []).some(function (u) {
        return u && (u.isVampire || u.curse === 'vampire' || u.specialClass === 'vampire');
      });
      var canAltarSacrifice = state.originId === 'necromancer' || state.originId === 'cursed_knight' || state.originId === 'witch';
      var altarLabel = state.originId === 'necromancer' ? 'У Яму Плоті' : (state.originId === 'cursed_knight' ? 'На Вівтар Лат' : 'На Болотний Вівтар');

      var captivesHtml =
        '<div class="formation-row-wrap" style="margin-top:6px;flex-direction:column;align-items:stretch;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
            '<div class="formation-row-badge">' + icon('spymaster', 'dg-sprite-sm') + 'Полонені / Колодки (' + captivesList.length + '/' + maxCaptivesCap + ')</div>' +
            (wagonLvl < 2
              ? '<button id="btn-upgrade-wagon-cages" class="bb-icon-btn" ' + ((state.resources.gold || 0) < nextCageCost ? 'disabled' : '') + '>+ Клітки обозу (+1 слот • ' + nextCageCost + ' зол.)</button>'
              : '<span style="font-size:10.5px;color:#9bb88c;">Клітки обозу: макс. (+2 слоти)</span>') +
          '</div>' +
          (captivesList.length === 0
            ? '<div style="font-size:11px;color:#8e7d64;padding:2px 4px;">Колодки порожні. Перемагайте ворогів у боях, щоб брати бранців (місткість збільшують Клітки обозу, Темниця бази та перки лідера).</div>'
            : captivesList.map(function (cp) {
                var tpl = cp.fighterTemplate || {};
                var lordF = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []).find(function (x) { return x && x.isLord; });
                var needD = Math.max(1, (cp.daysNeeded || 3) - (lordF && DG.Roster.hasPerk && DG.Roster.hasPerk(lordF, 'slaver_chains') ? 1 : 0));
                var readyPct = (cp.daysHeld || 0) >= needD;
                var sellP = (DG.Roster && DG.Roster.getCaptiveSellPrice) ? DG.Roster.getCaptiveSellPrice(state, cp) : 70;
                var ransomP = Math.max(40, Math.round(sellP * 0.75));
                var isMonster = Boolean(tpl.isUndead || tpl.isWerewolf || tpl.isVampire || tpl.isLeshy || tpl.isOrc);
                var bgName = (tpl.background && tpl.background.name) ? tpl.background.name : (cp.role || 'Полонений');
                return '<div class="captive-row captive-card">' +
                  '<div class="captive-card-info">' +
                    unitSpriteHtml(tpl, 'bb-sprite-sm') +
                    '<div style="min-width:0;flex:1;">' +
                      '<div><strong>' + DG.Utils.escapeHtml(cp.name) + '</strong> <span class="pill-dark" style="background:rgba(212,175,55,0.16);color:#f0cf70;border-color:#7d623b;">' + DG.Utils.escapeHtml(bgName) + '</span> <small style="color:#a89a82;">Рів. ' + (cp.level || tpl.level || 1) + ' • ' + (cp.daysHeld || 0) + '/' + needD + ' дн.</small></div>' +
                      (tpl.bio ? '<div style="font-size:10.5px;color:#a89b84;margin-top:2px;line-height:1.25;">' + DG.Utils.escapeHtml(tpl.bio) + '</div>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="captive-card-actions">' +
                    '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="persuade">' + (readyPct ? 'Завербувати' : 'Підкупити (25 зол.)') + '</button>' +
                    '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="enslave">В раби</button>' +
                    (tradeCtx.slaveMarket ? '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="sell_slave">Продати (+' + sellP + ' зол.)</button>' : '') +
                    ((hasVampInParty && !tpl.isUndead) ? '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="drink_blood">Випити кров</button>' : '') +
                    (canAltarSacrifice ? '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="flesh_pit_altar">' + altarLabel + '</button>' : '') +
                    ((tradeCtx.ransomTown && !isMonster) ? '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="ransom">Викуп (+' + ransomP + ')</button>' : '') +
                    '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="release">Відпустити (+5 Слави)</button>' +
                    '<button class="btn-tiny btn-captive-act" data-cid="' + cp.id + '" data-mode="execute" style="border-color:#7d2929;color:#f0a8a8;">Стратити</button>' +
                  '</div>' +
                '</div>';
              }).join('')) +
        '</div>';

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
            (curseRoster.disguised ? 'Плащ-маскування: УВІМК.' : 'Плащ-маскування: ВИМК.') +
          '</button>'
        : '';

      content.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-right:34px;flex-wrap:wrap;gap:6px;">' +
          '<div style="font-family:var(--font-serif);font-size:16px;font-weight:700;color:#f0d48f;"> Гвардія Дому «'+ DG.Utils.escapeHtml(state.dynasty.houseName) + '»</div>'+
          '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;">' +
            disguiseBtnHtml +
            '<div style="font-size:11.5px;color:#b8a586;">У строю: <strong>'+ state.roster.length + '/'+ maxActLoop + '</strong> • Резерв: <strong>'+ (state.reserve || []).length + '/'+ maxResLoop + '</strong> • Династія: <strong>'+ (state.dynastyPool || []).length + '/'+ DG.Roster.MAX_DYNASTY_SIZE + '</strong> • Настрій: <strong style="color:'+ satCol + ';">'+ satVal + '%</strong> • Платня: <strong>'+ wages + ' зол./д</strong> • '+ (state.originId === 'vampire' ? 'Кров: '+ Math.floor(state.resources.blood || 0) : ('Харчі: ~'+ upkeep + '/д')) + '</div>'+
          '</div>' +
        '</div>' +
        '<div class="bb-roster-layout">' +
          leftHtml +
          '<div class="bb-right-col">' +
            '<div class="bb-panel-box">' +
              '<div class="bb-tabs-header">' +
                '<div style="display:flex;gap:6px;">' +
                  '<button id="tab-bb-stash" class="bb-tab-btn ' + (activeRightTab === 'stash' ? 'active' : '') + '"><img class="ui-inline-icon" src="assets/ui/ui_chest.png" alt="" />Предмети (Обоз)</button>' +
                  '<button id="tab-bb-perks" class="bb-tab-btn ' + (activeRightTab === 'perks' ? 'active' : '') + '">Навички (Перки)' + (f && (f.perkPoints || 0) > 0 ? ' ★' : '') + '</button>' +
                '</div>' +
                '<span style="font-size:11px;color:#b8a586;">Золото: <strong style="color:#f0c048;">' + Math.floor(state.resources.gold) + '</strong></span>' +
              '</div>' +
              rightTopContent +
            '</div>' +
            '<div class="bb-formation-tray">' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label"><img class="ui-inline-icon" src="assets/ui/ui_roster_emblem.png" alt="" />Передній ряд (5)<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">Авангард бою</div></div>' +
                '<div class="formation-slots">' + frontSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label"><img class="ui-inline-icon" src="assets/item_war_bow.png" alt="" />Задній ряд (5)<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">Стрільці й піки</div></div>' +
                '<div class="formation-slots">' + backSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label"><img class="ui-inline-icon" src="assets/ui/ui_camp_tent.png" alt="" />Резерв (' + (state.reserve || []).length + '/' + maxResLoop + ')<div style="font-weight:400;font-size:9.5px;color:#8e7d64;">+4–6 HP/день</div></div>' +
                '<div class="formation-slots">' + reserveSlotsHtml + '</div>' +
              '</div>' +
              '<div class="formation-row-wrap">' +
                '<div class="formation-row-label" style="color:#f0cf70;"><img class="ui-inline-icon" src="assets/ui/ui_crown.png" alt="" />Династія (' + (state.dynastyPool || []).length + '/' + DG.Roster.MAX_DYNASTY_SIZE + ')<div style="font-weight:400;font-size:9.5px;color:#b89c5a;">Тільки родичі (+40% XP)</div></div>' +
                '<div class="formation-slots">' + dynastySlotsHtml + '</div>' +
              '</div>' +
              heirEnlistHtml +
              captivesHtml +
            '</div>' +
          '</div>' +
        '</div>';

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
      if (tabStash) tabStash.onclick = function () { activeRightTab = 'stash'; render(); };
      if (tabPerks) tabPerks.onclick = function () { activeRightTab = 'perks'; render(); };
      var jumpPerks = byId('btn-jump-perks');
      if (jumpPerks) jumpPerks.onclick = function () { activeRightTab = 'perks'; render(); };

      content.querySelectorAll('.filter-stash-btn').forEach(function (b) {
        b.onclick = function () { stashFilter = b.getAttribute('data-filter'); render(); };
      });

      // Клік і перетягування по Обозу
      content.querySelectorAll('.bb-stash-slot[data-stash-idx]').forEach(function (el) {
        var idx = Number(el.getAttribute('data-stash-idx'));
        var itemId = el.getAttribute('data-item-id');
        el.addEventListener('click', function (ev) {
          if (ev.target && ev.target.classList.contains('bb-stash-sell-btn')) return;
          if (f && DG.Roster.equipItem(state, f.id, idx)) {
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

      content.querySelectorAll('.bb-stash-sell-btn').forEach(function (btn) {
        btn.onclick = function (ev) {
          ev.stopPropagation();
          var g = DG.Roster.sellArmoryItem(state, Number(btn.getAttribute('data-sell-idx')));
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

      // Слоти загону 10+6 (клік і Drag-and-Drop)
      content.querySelectorAll('.warband-slot').forEach(function (slotEl) {
        var fid = slotEl.getAttribute('data-fid');
        var pool = slotEl.getAttribute('data-pool');
        var slotIdx = Number(slotEl.getAttribute('data-slot-idx'));

        if (fid) {
          slotEl.onclick = function () { selectedFighterId = fid; render(); };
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
          var targetRow = slotEl.getAttribute('data-row');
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
      if (swapRowBtn && ref && ref.pool === 'active' && DG.Roster.setFighterFormationSlot) {
        swapRowBtn.onclick = function () {
          var nextRow = ref.fighter.formationRow === 'back' ? 'front' : 'back';
          var freeIdx = [2, 1, 3, 0, 4].find(function (si) {
            return !state.roster.some(function (o) { return o.formationRow === nextRow && o.formationSlot === si; });
          });
          var res = DG.Roster.setFighterFormationSlot(state, ref.fighter.id, nextRow, freeIdx !== undefined ? freeIdx : 0);
          if (res.message) DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); renderAll(state); render(); }
        };
      }

      var bUpgradeCages = byId('btn-upgrade-wagon-cages');
      if (bUpgradeCages && DG.Roster && DG.Roster.upgradeWagonCages) {
        bUpgradeCages.onclick = function () {
          var res = DG.Roster.upgradeWagonCages(state);
          DG.Utils.showToast(res.message);
          if (res.ok) { DG.Storage.saveGame(state); renderAll(state); render(); }
        };
      }

      content.querySelectorAll('.btn-captive-act').forEach(function (btn) {
        btn.onclick = function () {
          var actFn = DG.Roster.performCaptiveAction || DG.Roster.recruitCaptive;
          if (!actFn) return;
          var res = actFn(state, btn.getAttribute('data-cid'), btn.getAttribute('data-mode'));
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
      dodge: 'Додає +15% від Ініціативи (+' + Math.floor(init * 0.15) + ') до Захисту в ближньому й дальньому бою.',
      fortified_mind: 'Рішучість (Мораль) зросте на +25%: ' + res + ' → ' + Math.round(res * 1.25) + '.',
      resilient_body: 'Шанс отримати постійну травму в бою зменшується з 45% до 22%.',
      slaver_chains: 'Розширює місткість колодок в обозі на +2 слоти для полонених і дає +15% золота від продажу чи викупу бранців.',
      gifted: 'Миттєвий приріст характеристик: +4 Ближній бій, +4 Дальній бій, +3 Захист та +6 макс. HP.',
      shield_expert: 'Пасивний захист від щита зростає на +25%, а «Стіна щитів» дає +25 Захисту замість +18.',
      brawny: 'Зменшує штраф до макс. Втоми від шолома та нагрудника на 35%.',
      recover: 'Додає в бій активну навичку «Перепочинок» (9 AP), що знімає 50% Втоми.',
      anticipation: 'Постійний бонус +10 до Захисту від ворожих луків, арбалетів та ручниць.',
      sharpshooter: '+12 до навички Дальнього бою; штраф влучності за ворожі укриття зменшується вдвічі.',
      backstabber: 'Кожен додатковий союзник поруч із ціллю дає +10% влучності замість +5%.',
      steel_brow: 'Зменшує вхідний урон при влучанні в голову/шолом на 35%.',
      rotation: 'Відкриває активну навичку «Ротація» (3 AP, 15 Втоми): обмін місцями із сусіднім союзником без перехоплення (ZoC).',
      underdog: 'Вороги повністю втрачають бонус за оточення цього бійця.',
      weapon_mastery: 'Зменшує витрату Втоми на всі удари, постріли та спецприйоми на 25%.',
      lone_wolf: 'Коли поруч немає союзників на сусідніх гексах: +10% до влучності й +6 до Захисту.',
      footwork: 'Відкриває активну навичку «Спритний крок» (3 AP, 12 Втоми): безпечний вихід із зони контролю ворога без перехоплення (ZoC).',
      nimble: 'Коли сумарний штраф броні ≤ 16 Втоми, увесь урон по HP зменшується на 30%.',
      battle_forged: 'Якщо сумарна броня шолома й тіла ≥ 120, вхідний урон по броні зменшується на 25%.',
      berserk: 'Кожне вбивство ворога миттєво відновлює +4 AP (спрацьовує раз на хід).',
      fearsome: 'Будь-яке влучання по HP ворога примушує його пройти перевірку Моралі.',
      killing_frenzy: 'Після знищення ворога боєць завдає на +25% більше урону протягом 2 ходів.',
      dynasty_leader: 'Союзники в радіусі 3 гексів отримують ауру: +10 до Моралі та +5% до влучності, а також +2 слоти полонених в обозі.',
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
          (perkSrc ? '<img src="' + perkSrc + '" alt="" />' : (renderIconToken(perk.icon, 'dg-sprite-lg') || '✦')) +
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
        '<button id="btn-confirm-perk" class="btn-confirm-perk">✔ Прокачати перк</button>' +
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
      if (battle.selectedSkillKey) {
        battle.selectedSkillKey = null;
        DG.Combat.renderActiveBattle();
        if (activeCombatRenderFn) activeCombatRenderFn();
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

    if (code === 'KeyR') {
      e.preventDefault();
      battle.selectedSkillKey = null;
      DG.Combat.retreatFromBattle(activeCombatStateRef, battle);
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
          ? '<p style="color:#e69c78;"> Загиблі супутники: '+ battle.fallenCompanions.map(function (fc) { return DG.Utils.escapeHtml(fc.name); }).join(', ') + '</p>'
          : '';
        var lordDeathHtml = battle.lordDiedInBattle
          ? '<p style="color:#ff8080;font-weight:700;">'+ icon('combat', 'dg-sprite-sm') + 'Голова Дому загинув у бою! Його ім\'я буде занесено до Літопису Династії.</p>'
          : '';
        var captivesGotHtml = (battle.capturedSoldiers && battle.capturedSoldiers.length)
          ? '<p style="color:#d4b572;">'+ icon('spymaster', 'dg-sprite-sm') + 'Захоплено в полон ('+ battle.capturedSoldiers.length + '): <strong>'+ battle.capturedSoldiers.map(DG.Utils.escapeHtml).join(', ') + '</strong> (відкрийте «Гвардія», щоб завербувати або поневолити).</p>'
          : '';
        var vendettaHtml = '';
        if (battle.vendettaReport) {
          var vr = battle.vendettaReport;
          vendettaHtml =
            '<div class="combat-box" style="border-color:#a83c3c;margin:10px 0;padding:10px;background:rgba(68,18,18,0.55);">' +
              '<h4 style="margin:0 0 4px;color:#ff9b9b;"> '+ DG.Utils.escapeHtml(vr.title) + '</h4>'+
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
                '<button id="btn-prisoner-imprison" class="btn-parchment">'+ icon('spymaster', 'dg-sprite-sm') + 'Кинути в Темницю</button>'+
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
              (canCombatLoadSave ? '<button id="btn-combat-load-save" class="btn-iron" '+ (battle.prisoner ? 'disabled' : '') + '>'+ icon('codex', 'dg-sprite-sm') + 'Завантажити збереження</button>' : '') +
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
        return;
      }

      var activeUnit = DG.Combat.getActiveTurnUnit(battle);
      var sel = activeUnit || battle.units.find(function (u) { return u.uid === battle.selectedUid && u.alive && !u.fled; });
      var isPlayerTurn = Boolean(activeUnit && activeUnit.isPlayerSide && !activeUnit.isCompanion);
      var allyAlive = battle.units.filter(function (u) { return u.isPlayerSide && u.alive && !u.fled; }).length;
      var enemyAlive = battle.units.filter(function (u) { return !u.isPlayerSide && u.alive && !u.fled; }).length;

      function hudBar(icon, label, cur, max, color, textOverride) {
        var pct = DG.Utils.clamp(Math.round((cur / Math.max(1, max)) * 100), 0, 100);
        return '<div class="bb-stat-bar-cell" title="' + label + '">' +
          '<div class="bb-stat-track"><div class="bb-stat-fill" style="width:' + pct + '%;background:' + color + ';"></div><div class="bb-stat-val">' + icon + ' ' + (textOverride || (cur + ' / ' + max)) + '</div></div>' +
        '</div>';
      }

      function hudUnitSpriteHtml(unit, sizeClass, flipEnemy) {
        if (DG.Assets && typeof DG.Assets.buildLayeredUnitHtml === 'function') {
          return DG.Assets.buildLayeredUnitHtml(unit, sizeClass, flipEnemy);
        }
        var src = DG.Assets ? DG.Assets.getUnitSpritePath(unit) : 'assets/hero_militia.png';
        var badge = DG.Assets ? DG.Assets.getUnitFallbackBadge(unit) : 'ГВ';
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
        return '<button class="bb-sq-skill ' + (isSelSkill ? 'active-skill' : '') + '" data-hotkey="' + sk.hotkey + '" ' + (sk.disabled ? 'disabled' : '') + ' title="' + DG.Utils.escapeHtml(sk.name + ' [' + sk.hotkey + '] — ' + sk.desc) + '">' +
          (iconSrc ? '<img src="' + iconSrc + '" alt="" onerror="if(this.dataset.fb!==\'1\'){this.dataset.fb=\'1\';this.src=\'' + fallbackSkill + '\';}" />' : '<span>✦</span>') +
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
      if (sel && sel.spearwall) stanceTags.push('<span class="pill-dark good">'+ icon('combat', 'dg-sprite-sm') + 'Стіна списів</span>');
      if (sel && sel.shieldwall) stanceTags.push('<span class="pill-dark good">'+ icon('marshal', 'dg-sprite-sm') + 'Стіна щитів</span>');
      if (sel && (sel.barkThornsTurns || 0) > 0) stanceTags.push('<span class="pill-dark good">'+ icon('timber', 'dg-sprite-sm') + 'Панцир кори</span>');
      if (sel && (sel.dreadAuraTurns || 0) > 0) stanceTags.push('<span class="pill-dark good">'+ icon('camp', 'dg-sprite-sm') + 'Жах лат</span>');
      if (sel && (sel.harassedTurns || 0) > 0) stanceTags.push('<span class="pill-dark bad">'+ icon('bestiary', 'dg-sprite-sm') + 'Осліплений (-25%)</span>');
      var baseHudHint = 'Камера: <b>перетягування / Колесо</b> або <b>←↑↓→</b> • <b>+/−</b> масштаб • <b>1–9</b> навичка • <b>W</b> чекати • <b>SPC</b> кінець ходу';
      var armedSkInfo = (sel && isPlayerTurn && battle.selectedSkillKey && DG.Combat.getSkillInfo)
        ? DG.Combat.getSkillInfo(battle, sel, battle.selectedSkillKey)
        : null;
      var defaultHudHint = armedSkInfo
        ? ('<b>Приціл: ' + DG.Utils.escapeHtml(armedSkInfo.name) + '</b> • Вартість: <b>' + armedSkInfo.apCost + ' AP • +' + armedSkInfo.fatCost + ' Втоми</b>' + (armedSkInfo.desc ? ' • ' + DG.Utils.escapeHtml(armedSkInfo.desc) : ''))
        : baseHudHint;
      var camPct = (battle.camera && battle.camera.zoom) ? Math.round(battle.camera.zoom * 100) : 100;

      content.innerHTML =
        '<div class="bb-arena-stage">' +
          '<canvas id="combat-canvas" width="' + DG.Combat.CANVAS_W + '" height="' + DG.Combat.CANVAS_H + '"></canvas>' +
          '<div id="combat-enemy-tooltip" class="bb-enemy-tooltip hidden"></div>' +
          '<div class="bb-float-log">' +
            battle.log.slice(0, 4).map(function (l) { return '<div>• ' + DG.Utils.escapeHtml(l) + '</div>'; }).join('') +
          '</div>' +
          '<div class="bb-round-banner">' +
            '<span style="color:#78aee8;">'+ icon('combat', 'dg-sprite-sm') + ''+ allyAlive + '</span>'+
            '<span class="bb-round-shield" title="Поточний раунд">' + battle.round + '</span>' +
            '<span style="color:#e06868;">' + enemyAlive + ' ✕</span>' +
          '</div>' +
          '<div class="bb-top-initiative-wrap">' +
            '<div class="bb-initiative-ribbon">' + ribbonHtml + '</div>' +
          '</div>' +
          '<div class="bb-float-top-right">' +
            (battle.weather ? '<span class="bb-icon-btn" style="cursor:default;pointer-events:none;" title="' + DG.Utils.escapeHtml(battle.weather.name + (battle.weather.rangedHitDelta ? ' (' + battle.weather.rangedHitDelta + '% стрільба)' : '')) + '">' + renderIconToken(battle.weather.icon, 'dg-sprite-sm') + DG.Utils.escapeHtml(battle.weather.name) + '</span>' : '') +
            '<span class="bb-speed-group" role="group" aria-label="Темп бою">' +
              [1, 2, 3].map(function (spd) {
                var curSpd = (DG.Combat && DG.Combat.getCombatSpeed) ? DG.Combat.getCombatSpeed() : 1;
                return '<button class="bb-icon-btn bb-c-speed-btn ' + (curSpd === spd ? 'active-skill' : '') + '" data-cspeed="' + spd + '" title="Швидкість анімацій та ходу ШІ ' + spd + 'x">' + spd + 'x</button>';
              }).join('') +
            '</span>' +
            '<button id="btn-c-zoom-out" class="bb-icon-btn" title="Віддалити поле бою [−]">−</button>' +
            '<button id="btn-c-cam-reset" class="bb-icon-btn" title="Скинути камеру та масштаб [0 / Home]">' + camPct + '%</button>' +
            '<button id="btn-c-zoom-in" class="bb-icon-btn" title="Наблизити поле бою [+]">+</button>' +
            '<button id="btn-c-cam-focus" class="bb-icon-btn" title="Центрувати камеру на активному бійці">⌖</button>' +
            '<button id="btn-c-bars" class="bb-icon-btn ' + (battle.showAllBars ? 'active-skill' : '') + '" title="Показати/сховати всі смужки здоров\'я [TAB / ALT]">HP [TAB]</button>' +
            '<button id="btn-c-retreat" class="bb-icon-btn" style="color:#f09c9c;" '+ (!isPlayerTurn ? 'disabled' : '') + ' title="Організовано відступити з бою [R]">'+ icon('diplomacy', 'dg-sprite-sm') + 'Відступ [R]</button>'+
          '</div>' +
        '</div>' +
        '<div class="bb-bottom-hud ' + (battle.compactHud ? 'compact' : '') + '">' +
          '<div class="bb-hud-unit-card">' +
            (sel
              ? '<div class="bb-hud-unit-body">' +
                  hudUnitSpriteHtml(sel, 'bb-sprite-hud', true) +
                  '<div style="flex:1;min-width:0;">' +
                    '<div class="bb-hud-unit-title">' +
                      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + DG.Utils.escapeHtml(sel.name) + (stanceTags.length ? ' ' + stanceTags.join(' ') : '') + '</span>' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                        '<span style="font-size:10px;color:#b8a586;">' + (isPlayerTurn ? 'Ваш хід' : 'Хід ворога') + '</span>' +
                        '<button id="btn-c-hud-toggle" class="bb-hud-toggle-btn" title="Згорнути / розгорнути картку бійця">' + (battle.compactHud ? '▴' : '▾') + '</button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="bb-hud-bars-2col">' +
                      hudBar('<img class="ui-inline-icon" src="assets/ui/ui_astrolabe.png" alt="" />', 'Очки дії (AP)', sel.ap, sel.apMax, '#c97b1e') +
                      hudBar('<img class="ui-inline-icon" src="assets/item_helmet.png" alt="" />', 'Шолом', sel.headArmor, Math.max(1, sel.maxHeadArmor), '#7892ad') +
                      hudBar('<img class="ui-inline-icon" src="assets/item_alchemical_stim.png" alt="" />', 'Втома', sel.fatigue || 0, sel.maxFatigue, '#2c76a3') +
                      hudBar('<img class="ui-inline-icon" src="assets/item_armor.png" alt="" />', 'Броня тіла', sel.bodyArmor, Math.max(1, sel.maxBodyArmor), '#7892ad') +
                      hudBar('<img class="ui-inline-icon" src="assets/ui/status_morale_high.png" alt="" />', 'Мораль', sel.moraleLevel + 1, 5, DG.Combat.MORALE_COLORS[sel.moraleLevel], DG.Combat.MORALE_LABELS[sel.moraleLevel]) +
                      hudBar('<img class="ui-inline-icon" src="assets/item_witch_elixir.png" alt="" />', 'Здоров\'я (HP)', sel.hp, sel.maxHp, '#b83737') +
                    '</div>' +
                  '</div>' +
                '</div>'
              : '<span>Оберіть бійця</span>') +
          '</div>' +
          '<div class="bb-skills-strip">' +
            skillButtonsHtml +
            '<button id="btn-c-wait" class="bb-sq-skill" ' + (!isPlayerTurn || sel.waitedRound === battle.round ? 'disabled' : '') + ' title="Почекати до кінця раунду [W]"><img class="ui-btn-icon" style="margin:0;width:22px;height:22px;" src="assets/ui/ui_astrolabe.png" alt="" /><span class="hotkey-badge bb-hotkey-badge">W</span></button>' +
            '<button id="btn-c-endturn" class="bb-sq-skill" style="border-color:#d4af37;color:#9cf09c;" ' + (!isPlayerTurn ? 'disabled' : '') + ' title="Завершити хід бійця [Space / Enter]">✔<span class="hotkey-badge bb-hotkey-badge">SPC</span></button>' +
            '<button id="btn-c-toggle-bars" class="bb-util-btn ' + (battle.showAllBars ? 'active-skill' : '') + '" title="Підсвітити HP та броню всіх воїнів [ALT]">HP / Броня<span class="hotkey-badge">ALT</span></button>' +
            '<button id="btn-c-cancel-skill" class="bb-util-btn" title="Скасувати обрану навичку [ESC]">Скасувати<span class="hotkey-badge">ESC</span></button>' +
          '</div>' +
          '<div id="combat-hover-preview" class="bb-hud-forecast">' + defaultHudHint + '</div>' +
        '</div>';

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

      function positionCombatTooltip(tipBox, clientX, clientY) {
        if (!tipBox) return;
        var stageEl = tipBox.parentElement;
        var stRect = stageEl ? stageEl.getBoundingClientRect() : null;
        tipBox.style.visibility = 'hidden';
        tipBox.classList.remove('hidden');
        if (stRect) {
          var tipW = tipBox.offsetWidth || 350;
          var tipH = tipBox.offsetHeight || 220;
          var relX = clientX - stRect.left;
          var relY = clientY - stRect.top;
          var tx = relX + 18;
          if (tx + tipW > stRect.width - 12) {
            tx = relX - tipW - 18;
          }
          tx = Math.min(Math.max(12, tx), Math.max(12, stRect.width - tipW - 12));
          var ty = relY - 10;
          if (ty + tipH > stRect.height - 12) {
            ty = stRect.height - tipH - 12;
          }
          ty = Math.min(Math.max(54, ty), Math.max(54, stRect.height - tipH - 12));
          tipBox.style.left = Math.round(tx) + 'px';
          tipBox.style.top = Math.round(ty) + 'px';
        }
        tipBox.style.visibility = 'visible';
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
              var warnTxt = (!apv.canAttack && apv.reason) ? (' <span class="bb-atk-reason">[' + DG.Utils.escapeHtml(apv.reason) + ']</span>') : '';
              var statStr =
                '<div class="bb-atk-row-stat">' +
                  '<div class="bb-atk-main"><span style="color:#9cf09c;font-weight:700;">' + hitTxt + '</span> • <span style="color:#f0c048;font-weight:700;">' + dmgTxt + '</span></div>' +
                  '<div class="bb-atk-sub">' + apv.apCost + ' AP • +' + apv.fatCost + ' Втоми' + warnTxt + '</div>' +
                '</div>';
              return '<div class="' + cls + '">' +
                '<span class="bb-atk-row-name"><b class="bb-atk-hk">[' + apv.hotkey + ']</b> ' + DG.Utils.escapeHtml(apv.name) + '</span>' +
                statStr +
              '</div>';
            }).join('');

            var hexD = DG.Combat.hexDistance(sel.col, sel.row, tgt.col, tgt.row);
            var offensiveInstant = { round_swing: true, war_cry: true, dread_aura: true };
            var tacticalStances = (DG.Combat.getUnitSkills ? DG.Combat.getUnitSkills(battle, sel) : []).filter(function (sk) {
              return ((sk.mode === 'instant' && !offensiveInstant[sk.key] && sk.key.indexOf('bag') !== 0 && sk.key.indexOf('consumable:') !== 0) ||
                sk.key === 'rotation_swap' || sk.key === 'footwork_step');
            });
            var stancesFooterHtml = tacticalStances.length
              ? '<div class="bb-atk-stances-footer">' +
                  '<span style="color:#d4b572;font-weight:700;">Стійки та маневри:</span> ' +
                  tacticalStances.map(function (st) {
                    return '<span style="' + (st.disabled ? 'opacity:0.45;color:#9c9282;' : 'color:#e6dac3;') + '">[' + st.hotkey + '] ' + DG.Utils.escapeHtml(st.name) + ' (' + st.apCost + ' AP)</span>';
                  }).join(' • ') +
                '</div>'
              : '';
            var touchPromptHtml = isTouch
              ? '<div style="font-size:10.5px;color:#9cf09c;margin-top:4px;text-align:center;">Тапніть по ворогу ще раз, щоб атакувати</div>'
              : '';
            tipBox.innerHTML =
              '<div class="bb-enemy-tooltip-head">' +
                '<span>' + DG.Utils.escapeHtml(tgt.name) + '</span>' +
                '<span style="color:#d9534f;flex-shrink:0;">♥ ' + tgt.hp + '/' + tgt.maxHp + '</span>' +
              '</div>' +
              '<div class="bb-enemy-tooltip-sub"><img class="ui-inline-icon" src="assets/item_helmet.png" alt="" />' + tgt.headArmor + ' • <img class="ui-inline-icon" src="assets/item_armor.png" alt="" />' + tgt.bodyArmor + ' • Захист ' + (tgt.meleeDef || 0) + ' • Відст. ' + hexD + ' ' + surTag + '</div>' +
              rowsHtml + stancesFooterHtml + touchPromptHtml;
            positionCombatTooltip(tipBox, clientX, clientY);
          }
        } else if (battle.siegeGate && !battle.siegeGate.breached && hx.col === battle.siegeGate.col && hx.row === battle.siegeGate.row) {
          if (tipBox) tipBox.classList.add('hidden');
          if (prevBox) {
            prevBox.innerHTML = icon('castle') + '<strong>Брама замку</strong> (' + battle.siegeGate.hp + '/' + battle.siegeGate.maxHp + ' міцн.) • Підведіть Таран або воїна з сокирою/молотом і <strong>клікніть по брамі</strong> для прориву!';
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
                '<span style="color:#9cf09c;flex-shrink:0;">' + spPreview.hitChance + '%</span></div>' +
              '<div class="bb-enemy-tooltip-sub">Вартість: ' + spPreview.apCost + ' AP • +' + spPreview.fatCost + ' Втоми</div>' +
              '<div class="bb-atk-row armed"><span class="bb-atk-row-name">Очікуваний ефект</span><span class="bb-atk-row-stat" style="color:#f0c048;font-weight:700;">' + DG.Utils.escapeHtml(spDmgTxt) + '</span></div>' +
              (!spPreview.canAttack && spPreview.reason ? '<div style="color:#e68a7c;font-size:10.5px;margin-top:3px;">[' + DG.Utils.escapeHtml(spPreview.reason) + ']</div>' : '');
            positionCombatTooltip(tipBox, clientX, clientY);
          } else if (tipBox) {
            tipBox.classList.add('hidden');
          }
          if (prevBox) {
            var ter = DG.Combat.getHexTerrain(battle, hx.col, hx.row);
            var zocWarn = (sel && sel.isPlayerSide && !battle.selectedSkillKey && DG.Combat.doesMoveTriggerZoC && DG.Combat.doesMoveTriggerZoC(battle, sel, hx.col, hx.row))
              ? '<span style="color:#ff9b42;font-weight:700;">[!] Зона контролю! Відхід спричинить атаку перехоплення (100%)</span> • '
              : '';
            prevBox.innerHTML = zocWarn +
              (selSkInfo ? ('<b>Приціл: ' + DG.Utils.escapeHtml(selSkInfo.name) + '</b> • Вартість: <b>' + selSkInfo.apCost + ' AP • +' + selSkInfo.fatCost + ' Втоми</b>' + (spPreview && spPreview.hitChance != null ? (' • Шанс: <b>' + spPreview.hitChance + '%</b>') : '') + (spPreview && spPreview.maxDmg > 0 ? (' • Шкода: <b>' + spPreview.minDmg + '–' + spPreview.maxDmg + '</b>') : '') + ' — клік на порожній гекс скасовує • ') : '') +
              'Гекс: <strong>' + DG.Utils.escapeHtml(ter.name) + '</strong> • Крок: ' + (ter.passable ? (ter.apCost + ' AP, +' + ter.fatCost + ' Втоми') : 'Непрохідно') + ' | [1–9] • [SPC]';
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
        if (camPctRefresh && battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';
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
        var hx = eventToHex(e);
        DG.Combat.setHoverHex(hx);
        DG.Combat.renderBattleCanvas(cCanvas, battle);
        updateCombatHexPreview(hx, e.clientX, e.clientY, false);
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
        if (!isPlayerTurn || battle.status !== 'active' || !sel) return;
        executeCombatHexAction(eventToHex(e));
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
            if (camPctRefresh && battle.camera) camPctRefresh.textContent = Math.round(battle.camera.zoom * 100) + '%';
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
        if (e.touches.length === 0) {
          if (combatTouch.mode === 'pan' && !combatTouch.moved && isPlayerTurn && battle.status === 'active' && sel) {
            var t = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : { clientX: combatTouch.startX, clientY: combatTouch.startY };
            var hx = eventToHex(t);
            if (hx) {
              DG.Combat.setHoverHex(hx);
              DG.Combat.renderBattleCanvas(cCanvas, battle);
              var tappedUnit = DG.Combat.getUnitAt(battle, hx.col, hx.row);
              if (tappedUnit && !tappedUnit.isPlayerSide && battle._touchPreviewUid !== tappedUnit.uid && !(battle.selectedSkillKey && (battle.selectedSkillKey.indexOf('consumable:') === 0 || battle.selectedSkillKey.indexOf('release_companion') === 0))) {
                battle._touchPreviewUid = tappedUnit.uid;
                updateCombatHexPreview(hx, t.clientX, t.clientY, true);
              } else {
                battle._touchPreviewUid = null;
                executeCombatHexAction(hx);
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

      var bRetreat = byId('btn-c-retreat');
      if (bRetreat) bRetreat.onclick = function () {
        DG.Combat.retreatFromBattle(state, battle);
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

    renderCombatUI();
    openModal('combat-modal');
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
      var zeroFoodEnc = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || state.originId === 'vampire');
      var canTrade = !zeroFoodEnc && !target.hostile && !isBanditHuman && !isFeudOrWar && (target.kind === 'trade_caravan' || target.kind === 'supply_caravan' || target.kind === 'peasants' || target.kind === 'mercenaries');
      var maxActHire = DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(state) : DG.Roster.MAX_ACTIVE_SIZE;
      var canHire = target.kind === 'mercenaries' && !isFeudOrWar && (state.roster.length < maxActHire || (state.reserve || []).length < DG.Roster.MAX_RESERVE_SIZE);
      var bribeCost = 30 + tTier * 20;
      buttonsHtml =
        (canTrade ? '<button id="enc-trade-food" class="btn-parchment" ' + (state.resources.gold < 20 ? 'disabled' : '') + '>Купити провіант у дорозі (20 зол. → +40 їжі)</button>' : '') +
        (canHire ? '<button id="enc-hire-merc" class="btn-iron" ' + (state.resources.gold < 95 ? 'disabled' : '') + '>Найняти бійця з роти (95 зол.)</button>' : '') +
        (!isBanditHuman ? '<button id="enc-tribute" class="btn-iron">Вимагати данину / Погрожувати (Лідерство + Бій)</button>' : '') +
        ((isBanditHuman || isFeudOrWar) ? '<button id="enc-bribe" class="btn-iron" ' + (state.resources.gold < bribeCost ? 'disabled' : '') + '>Відкупитися золотом (' + bribeCost + ' зол.)</button>' : '') +
        (!isBanditHuman && !isFeudOrWar ? '<button id="enc-leave" class="btn-iron">Мирно розійтися</button>' : '') +
        (state.originId === 'cursed_knight' && tTier <= playerPower && !target.isCrisis ? '<button id="enc-terrify-surrender" class="btn-parchment">'+ icon('camp', 'dg-sprite-sm') + 'Внушити жах Проклятих Лат — здатися без бою!</button>' : '') +
        '<button id="enc-fight" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Напасти! (Тактичний бій на гексах)</button>';
    } else {
      var escPct = getEncounterEscapeChance(state, target);
      buttonsHtml =
        (state.originId === 'cursed_knight' && tTier <= playerPower && !target.isCrisis ? '<button id="enc-terrify-surrender" class="btn-parchment">'+ icon('camp', 'dg-sprite-sm') + 'Внушити жах Проклятих Лат — змусити втекти!</button>' : '') +
        '<button id="enc-fight" class="btn-crimson">'+ icon('combat', 'dg-sprite-sm') + 'Вступити в тактичний бій на гексах!</button>'+
        '<button id="enc-escape" class="btn-iron">'+ icon('scouting', 'dg-sprite-sm') + 'Спробувати відступити / втекти (Шанс: '+ escPct + '%)</button>';
    }

    var canAutoEnc = Boolean(DG.Combat && DG.Combat.canAutoResolve && DG.Combat.canAutoResolve(state, launchPayload));
    var autoBtnHtml = '';
    if (canAutoEnc) {
      var pPow = DG.Combat.estimatePartyPower(state);
      var ePow = Math.max(1, DG.Combat.estimateEncounterPower(launchPayload));
      var autoRatio = (pPow / ePow).toFixed(1);
      autoBtnHtml = '<button id="enc-auto-resolve" class="btn-parchment" style="border-color:#c99a3a;">'+ icon('combat', 'dg-sprite-sm') + 'Швидка розправа (Автобій — перевага ×'+ autoRatio + ')</button>';
    }

    var loadSaveBtnHtml = !state.ironman
      ? '<button id="enc-load-save" class="btn-iron" style="border-color:#8a7248;">'+ icon('codex', 'dg-sprite-sm') + 'Завантажити попереднє збереження</button>'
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
            DG.Dynasty.addEventLog(state, 'Підроблена охоронна грамота Ордену переконала Інквізицію («'+ target.name + '»).', 'dynasty');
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
          DG.Dynasty.addEventLog(state, 'Ви видали «'+ sacrificedName + '» Інквізиції як єретика — погоня («'+ target.name + '») відступила.', 'normal');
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
        DG.Dynasty.addEventLog(state, 'Контракт «'+ ctrT.title + '» виконано (ворог розбігся у жаху): +'+ (ctrT.rewardGold || 95) + ' зол.!', 'dynasty');
        if (DG.World && DG.World.markContractCompleted) DG.World.markContractCompleted(state, ctrT);
        state.activeContract = null;
      }
      state.party.encounterCooldown = 4;
      if (DG.Audio) DG.Audio.playSfx('coins');
      DG.Dynasty.addEventLog(state, 'Вороги («'+ target.name + '») жахнулися Проклятих Лат і втекли без бою, кинувши +'+ terrGold + ' зол.!', 'good');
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
    var futProf = (DG.Stronghold && DG.Stronghold.getBaseProfile) ? DG.Stronghold.getBaseProfile(state) : { id: 'castle', icon: 'castle', name: 'Родовий Замок', subtitle: 'Твердиня роду' };
    var baseArtSrc = (DG.Assets && DG.Assets.BASE_ART_SLOTS && DG.Assets.BASE_ART_SLOTS[futProf.id]) || 'assets/loc_castle.png';

    var prisonHtml = prisList.length
      ? '<div class="parchment-card" style="margin-top:12px;"><h3>'+ icon('spymaster') + 'Полонені під охороною загону ('+ prisList.length + ')</h3>'+
          prisList.map(function (pr) {
            var ransomEst = Math.round((pr.ransomGold || 160) * 1.35 * (1 + ((lord && lord.ransomBonus) || 0)));
            return '<div class="dungeon-card">' +
              '<div><strong>' + DG.Utils.escapeHtml(pr.name) + '</strong> • Дім «' + DG.Utils.escapeHtml(pr.houseName) + '»</div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
                '<button class="btn-parchment btn-camp-pris" data-pid="' + pr.id + '" data-act="ransom">Викуп (+' + ransomEst + ' зол.)</button>' +
                '<button class="btn-parchment btn-camp-pris" data-pid="'+ pr.id + '" data-act="peace_treaty">'+ icon('diplomacy', 'dg-sprite-sm') + 'Мирний договір</button>'+
                '<button class="btn-iron btn-camp-pris" data-pid="' + pr.id + '" data-act="demand_village">Вимагати село / мир</button>' +
                '<button class="btn-crimson btn-camp-pris" data-pid="' + pr.id + '" data-act="execute">Стратити</button>' +
                (state.originId === 'vampire' ? '<button class="btn-crimson btn-camp-drain" data-pid="'+ pr.id + '">'+ icon('blood', 'dg-sprite-sm') + 'Випити кров</button>' : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';

    var defaultName = futProf.id === 'castle' ? ('Твердиня «' + state.dynasty.houseName + '»') : (futProf.name + ' «' + state.dynasty.houseName + '»');
    var darkVisOutHtml = (Array.isArray(state.darkVisitors) && state.darkVisitors.length)
      ? '<div class="parchment-card" style="margin-top:10px;border-color:#5b2e8a;">' +
          '<h3>'+ icon('lore') + 'Темні союзники біля воріт ('+ state.darkVisitors.length + ')</h3>'+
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
        var stZCost = (DG.Stronghold && DG.Stronghold.getDiscountedGoldCost) ? DG.Stronghold.getDiscountedGoldCost(state, 95) : 95;
        facActionHtml = '<button class="btn-parchment btn-stitch-zombie" data-zrole="sword">Зшити мерця (' + stZCost + ' зол.)</button> ' +
          '<button class="btn-iron btn-stitch-zombie" data-zrole="archer">Зшити стрільця (' + stZCost + ' зол.)</button>';
      } else if (state.originId === 'witch') {
        facActionHtml = '<button class="btn-parchment btn-witch-brew-action" data-bmode="elixir">'+ icon('maester', 'dg-sprite-sm') + 'Зварити Еліксир</button> '+
          '<button class="btn-iron btn-witch-brew-action" data-bmode="poison">'+ icon('bestiary', 'dg-sprite-sm') + 'Зварити Отруту</button>';
      } else if (state.originId === 'plague_doctor') {
        facActionHtml = '<button class="btn-parchment btn-craft-alch" data-aid="alchemical_stim">'+ icon('maester', 'dg-sprite-sm') + 'Синтезувати Стимулятор</button> '+
          '<button class="btn-iron btn-craft-alch" data-aid="plague_vial">'+ icon('maester', 'dg-sprite-sm') + 'Чумна склянка</button>';
      } else if (state.originId === 'vampire') {
        facActionHtml = '<span class="muted-note">'+ icon('blood', 'dg-sprite-sm') + 'Багряна Темниця 1 рів. активна (+Інтрига; кнопкою «Випити кров» нижче живіть зграю з полонених, або полюйте в Таборі [C]).</span>';
      } else if (state.originId === 'werewolf') {
        facActionHtml = '<button id="btn-outpost-hunt" class="btn-crimson">'+ icon('bestiary', 'dg-sprite-sm') + 'Полювання на звірів</button> <span class="muted-note">Тотем Капища 1 рів. активний!</span>';
      } else if (state.originId === 'cursed_knight') {
        facActionHtml = '<span class="muted-note">'+ icon('camp', 'dg-sprite-sm') + 'Арена Жертв 1 рів. активна — страчуйте полонених лордів нижче для зростання сили!</span>';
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
          '<img src="' + baseArtSrc + '" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:6px;background:rgba(15,12,10,0.6);padding:4px;" />' +
          '<div>' +
            '<h2> '+ DG.Utils.escapeHtml(outpost.name) + '</h2>'+
            '<div class="parchment-subtitle">Польовий Аванпост 1-го рів. (коорд. ' + outpost.x + ', ' + outpost.y + ') • ' + DG.Utils.escapeHtml(futProf.name) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card">' +
            '<h3>' + renderIconToken(futProf.icon) + 'Класова польова споруда: ' + DG.Utils.escapeHtml(outpost.classBuildingName || 'Табір') + ' (Рів. 1)</h3>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' + facActionHtml + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>' + icon('castle') + 'Розбудувати у Твердиню (7 500 зол.)</h3>' +
            '<p>Перетворить Аванпост на повноцінний Родовий Замок («' + DG.Utils.escapeHtml(futProf.name) + '») із переносом споруд та скрині! (Є: ' + goldNow + ' / ' + upgCost + ' зол.)</p>' +
            '<button id="btn-upgrade-outpost" class="btn-parchment" ' + (canUpg ? '' : 'disabled') + '>' + icon('castle', 'dg-sprite-sm') + 'Розбудувати до Твердині (7 500 зол.)</button>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid" style="margin-top:10px;">' +
          '<div class="parchment-card">' +
            '<h3><img class="ui-inline-icon" src="assets/ui/ui_chest.png" alt="" />Скриня Аванпосту (' + (outpost.stash || []).length + ' / ' + stashCap + ')</h3>' +
            '<div class="smithy-recipes-grid">' + (stashListHtml || '<p class="muted-note">Скриня порожня.</p>') + '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3><img class="ui-inline-icon" src="assets/ui/ui_wagon.png" alt="" />Покласти з обозу (' + (state.armory || []).length + '/48)</h3>' +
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
          '<img src="' + baseArtSrc + '" alt="" style="width:64px;height:64px;object-fit:contain;border-radius:6px;background:rgba(15,12,10,0.6);padding:4px;" />' +
          '<div>' +
            '<h2>' + renderIconToken(futProf.icon, 'dg-sprite-lg') + 'Зведення власної бази: ' + DG.Utils.escapeHtml(futProf.name) + '</h2>' +
            '<div class="parchment-subtitle">На старті кожен загін кочує без власної твердині. Почніть із Польового Аванпосту (1 500 зол.) або збудуйте Твердиню (10 000 зол.).</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card">' +
            '<h3>' + icon('outpost', 'dg-sprite-lg') + 'Польовий Аванпост Династії (1 500 зол.' + (usesBlood ? '' : ' + 60 їжі') + ')</h3>' +
            '<p>Проміжна база 1-го рівня на прохідному тайлі (&gt;10 тайлів від міст): дає класову споруду 1 рів. та скриню на 24 слоти. Пізніше розбудовується до Твердині за <strong>7 500 зол.</strong></p>' +
            (!spotChk.ok ? '<p style="color:#a82e2e;font-size:12px;"> '+ DG.Utils.escapeHtml(spotChk.message) + '</p>' : '') +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<input id="inp-new-outpost-name" type="text" placeholder="Назва Аванпосту..." value="' + DG.Utils.escapeHtml(defOutName) + '" style="padding:6px 9px;min-width:0;width:100%;max-width:100%;flex:1 1 180px;" maxlength="36" />' +
              '<button id="btn-found-outpost" class="btn-parchment" ' + (canFoundOutpost ? '' : 'disabled') + '>' + icon('outpost') + 'Звести Аванпост (1 500 зол.)</button>' +
            '</div>' +
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>' + icon('castle', 'dg-sprite-lg') + 'Повноцінна Твердиня з нуля (10 000 зол.)</h3>' +
            '<p><strong>База походження:</strong> <strong>' + DG.Utils.escapeHtml(futProf.name) + '</strong> — ' + DG.Utils.escapeHtml(futProf.subtitle) + '. (Накопичено: <strong>' + goldNow + ' / ' + buildCost + ' зол.</strong>)</p>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
              '<input id="inp-new-castle-name" type="text" placeholder="Назва бази..." value="' + DG.Utils.escapeHtml(defaultName) + '" style="padding:6px 9px;min-width:0;width:100%;max-width:100%;flex:1 1 180px;" maxlength="36" />' +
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

    content.innerHTML =
      '<div class="crisis-alert-banner">' +
        '<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#8a1f1f;font-weight:700;">'+ icon('camp', 'dg-sprite-sm') + 'Глобальна Криза Епохи</div>'+
        '<h2 style="margin:4px 0 8px;color:#521010;">' + DG.Utils.escapeHtml(cDef.name) + '</h2>' +
        '<p style="font-size:14.5px;line-height:1.5;margin-bottom:0;">' + DG.Utils.escapeHtml(cDef.desc) + '</p>' +
      '</div>' +
      '<p style="font-size:13px;color:#4f3c28;">Розбивайте армії кризи на глобальній карті та виконуйте королівські контракти, щоб врятувати край і принести Дому «' + DG.Utils.escapeHtml(state.dynasty.houseName) + '» титули й славу.</p>' +
      '<button id="btn-crisis-ack" class="btn-crimson" style="width:100%;padding:9px;">До зброї!</button>';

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
          '<h2> Подія в таборі: '+ DG.Utils.escapeHtml(cleanTitle) + '</h2>'+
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
    var codex = (DG.Data && DG.Data.CODEX) || { tutorial: [], factions: [], bestiaryMeta: {} };
    var activeTab = initialTab || 'tutorial';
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
      var src = (DG.Assets && DG.Assets.getUnitSpritePath) ? DG.Assets.getUnitSpritePath(mockUnit) : 'assets/enemy_bandit.png';
      return '<div class="bb-sprite-frame codex-monster-sprite"><img class="bb-sprite-img" src="' + src + '" alt="" /></div>';
    }

    function renderCodexBody() {
      var headerHtml =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>' + icon('codex', 'dg-sprite-lg') + 'Кодекс Світу та Посібник Воєводи</h2>' +
            '<div class="parchment-subtitle">Навчання тактиці, хроніки народів і світогляду та ілюстрований Бестіарій Континенту</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-tabs codex-tabs">' +
          '<button class="tab-btn ' + (activeTab === 'tutorial' ? 'active' : '') + '" data-ctab="tutorial">' + icon('combat') + 'Навчання (Основи гри)</button>' +
          '<button class="tab-btn ' + (activeTab === 'factions' ? 'active' : '') + '" data-ctab="factions">' + icon('lore') + 'Народи та Світогляд (' + (codex.factions || []).length + ')</button>' +
          '<button class="tab-btn ' + (activeTab === 'bestiary' ? 'active' : '') + '" data-ctab="bestiary">' + icon('bestiary') + 'Бестіарій (' + allBestiary.length + ')</button>' +
        '</div>';

      var bodyHtml = '';
      if (activeTab === 'tutorial') {
        bodyHtml = '<div class="codex-tutorial-list">' +
          (codex.tutorial || []).map(function (sec) {
            return '<div class="parchment-card codex-section-card">' +
              '<h3>' + (renderIconToken(sec.icon) || icon('diplomacy')) + DG.Utils.escapeHtml(sec.title) + '</h3>' +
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
                '<span class="codex-faction-icon">' + (renderIconToken(fac.icon, 'dg-sprite-lg') || '⚜') + '</span>' +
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
            var hay = ((it.arch.name || '') + ' ' + (it.meta.specialAttacks || '') + ' ' + (it.meta.weaknesses || '')).toLowerCase();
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
            '<input id="codex-bestiary-search" type="text" placeholder="Пошук ворога чи слабкості..." value="' + DG.Utils.escapeHtml(bestiaryQuery) + '" class="codex-search-input" />' +
          '</div>' +
          '<div class="codex-bestiary-grid">' +
            (filtered.length
              ? filtered.map(function (it) {
                  var a = it.arch;
                  var m = it.meta;
                  var skulls = '';
                  for (var si = 0; si < (m.danger || 1); si++) skulls += icon('bestiary', 'dg-sprite-sm');
                  return '<div class="parchment-card codex-monster-card">' +
                    renderMonsterSprite(a) +
                    '<div style="flex:1;min-width:0;">' +
                      '<div class="codex-monster-head">' +
                        '<h4 style="margin:0;">' + DG.Utils.escapeHtml(a.name || it.key) + '</h4>' +
                        '<span class="codex-danger-badge" title="Небезпека: ' + m.danger + '/5">' + skulls + '</span>' +
                      '</div>' +
                      '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(m.category) + ' • HP ' + (a.hp || 50) + ' • Броня ' + (a.headArmor || 0) + '/' + (a.bodyArmor || 0) + ' • Бій ' + (a.melee || 45) + (a.ranged ? (' / Стр. ' + a.ranged) : '') + ' • Ініц. ' + (a.initiative || a.init || 95) + '</div>' +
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
          '<h2>'+ icon('blood') + 'Підсумок Кровної Помсти</h2>'+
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
      '<div class="world-news-tag"> Світові Новини • '+ DG.Utils.escapeHtml(newsObj.region || 'Континент') + '('+ DG.Utils.escapeHtml(newsObj.date || '') + ')</div>'+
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
      var daysFall = typeof state.crisis.daysUntilNextFall === 'number' ? state.crisis.daysUntilNextFall : 15;

      var housesHtml = otherHouses.map(function (h) {
        var inCoal = coalIds.indexOf(h.id) !== -1;
        return '<div class="smithy-recipe-row">' +
          '<span><strong>Дім «' + DG.Utils.escapeHtml(h.name) + '»</strong> <small>(стос. ' + h.relation + (h.vassalToPlayer ? ', Васал' : '') + ')</small></span>' +
          (inCoal
            ? '<span class="pill-dark good">✔ У Коаліції</span>'
            : '<span style="display:flex;gap:4px;">' +
                '<button class="btn-tiny btn-unite-crisis" data-hid="' + h.id + '" data-m="diplomacy">Дипломатія (' + ((h.vassalToPlayer || h.isAlly) ? '0' : '100') + ' зол.)</button>' +
                '<button class="btn-tiny btn-unite-crisis" data-hid="' + h.id + '" data-m="force">Примусити</button>' +
              '</span>') +
        '</div>';
      }).join('');

      container.innerHTML =
        '<div class="parchment-header">' +
          '<div style="flex:1;">' +
            '<h2> Штаб Глобальної Кризи: '+ DG.Utils.escapeHtml(cDef.name) + '</h2>'+
            '<div class="parchment-subtitle">' + DG.Utils.escapeHtml(cDef.desc) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-grid">' +
          '<div class="parchment-card" style="border-color:#8a1c1c;">' +
            '<h3>'+ icon('help') + 'Стан Континенту</h3>'+
            '<p>Падіння наступної твердині через: <strong>' + daysFall + ' дн.</strong></p>' +
            '<p>Зруйновані / Захоплені міста (<strong>' + fallenNames.length + '</strong>): ' + (fallenNames.length ? DG.Utils.escapeHtml(fallenNames.join(', ')) : 'ще жодне місто не впало') + '</p>' +
            '<p>Союзники Коаліції в бою: <strong>' + coalIds.length + '</strong> (до +3 лицарів Коаліції на вашому боці!)</p>' +
            '<button id="btn-launch-crisis-final" class="btn-crimson" style="margin-top:8px;">'+ icon('combat', 'dg-sprite-sm') + 'ПРИЙНЯТИ ФІНАЛЬНУ БИТВУ</button>'+
          '</div>' +
          '<div class="parchment-card">' +
            '<h3>'+ icon('diplomacy') + 'Об\'єднати Лордів проти Загрози</h3>'+
            '<div class="smithy-recipes-grid">' + housesHtml + '</div>' +
          '</div>' +
        '</div>';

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
          '<h2> Швидка розправа: '+ DG.Utils.escapeHtml(summary.title) + '</h2>'+
          '<div class="parchment-subtitle">Перевага загону ×' + summary.ratio + ' (' + summary.playerPower + ' проти ' + summary.enemyPower + ')</div>' +
        '</div>' +
      '</div>' +
      '<div class="parchment-card" style="margin-bottom:10px;">' +
        '<h3 style="margin-top:0;">Трофеї та здобич</h3>' +
        '<div>Золото: <strong>+' + summary.lootGold + '</strong>' + (summary.contractCompleted ? (' <span style="color:#1f5e2c;">(+' + summary.contractBonusGold + ' за контракт!)</span>') : '') + '</div>' +
        '<div>' + ((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) ? '' : ('❧ Провіант: <strong>+' + summary.lootFood + '</strong> • ')) + '⚜ Слава: <strong>+' + summary.fameGain + '</strong> • Досвід: <strong>+' + summary.xpEach + ' XP кожному</strong></div>' +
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
              '<div>'+ icon('taxes', 'dg-sprite-sm') + ''+ meta.gold + ' зол. • '+ meta.rosterCount + ' бійців • '+ formatSaveTimestamp(meta.savedAt) + '</div>'+
            '</div>')
          : '<div class="save-slot-empty">Порожній слот</div>';

        var saveBtnHtml = !sl.isAuto
          ? ('<button class="btn-parchment btn-sm-save" data-slot="'+ sl.id + '" '+ ((!state || blockedManual) ? 'disabled' : '') + ' title="'+ (blockedManual ? 'Заблоковано в режимі Залізної волі (Ironman)' : 'Зберегти поточну гру в цей слот') + '">'+ icon('diplomacy', 'dg-sprite-sm') + 'Зберегти</button>')
          : '';

        return '<div class="parchment-card save-slot-card ' + (sl.isIronman ? 'ironman-slot' : '') + '">' +
          '<div class="save-slot-head">' +
            '<strong>'+ (sl.isIronman ? ' ' : (sl.isAuto ? '⟳ ' : ' ')) + DG.Utils.escapeHtml(sl.label) + '</strong>'+
            '<small style="color:#6b573b;">' + DG.Utils.escapeHtml(sl.key) + '</small>' +
          '</div>' +
          previewHtml +
          '<div class="save-slot-actions">' +
            saveBtnHtml +
            '<button class="btn-iron btn-sm-load" data-slot="'+ sl.id + '" '+ (!sl.exists ? 'disabled' : '') + '>'+ icon('codex', 'dg-sprite-sm') + 'Завантажити</button>'+
            '<button class="btn-crimson btn-sm-del" data-slot="'+ sl.id + '" '+ (!sl.exists ? 'disabled' : '') + ' title="Видалити слот">'+ icon('iron', 'dg-sprite-sm') + '</button>'+
          '</div>' +
        '</div>';
      }).join('');

      content.innerHTML =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>'+ icon('diplomacy') + 'Менеджер збережень</h2>'+
            '<div class="parchment-subtitle">Автозбереження перед боєм та при вході в замок, 3 ручні слоти й перенесення файлів</div>' +
          '</div>' +
        '</div>' +
        (isIronman
          ? '<div class="parchment-card" style="border-color:#8a1c1c;background:rgba(145,28,28,0.12);margin-bottom:10px;">' +
              '<strong>'+ icon('combat', 'dg-sprite-sm') + 'Активний режим «Залізна воля (Ironman)»:</strong> ручні слоти заблоковані. Прогрес автоматично перезаписується в <code>dynasty_save_ironman</code> при виході, після боїв і при смертях.'+
            '</div>'
          : '') +
        '<div class="save-slot-grid">' + cardsHtml + '</div>' +
        '<div class="parchment-card save-transfer-bar">' +
          '<div style="font-size:12.5px;"><strong>Резервна копія:</strong> перенесіть династію між пристроями або браузерами через файл <code>Dynasty_Save.json</code>.</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button id="btn-export-save-json" class="btn-parchment" '+ (!state ? 'disabled' : '') + '>'+ icon('codex', 'dg-sprite-sm') + 'Експорт у .json</button>'+
            '<button id="btn-import-save-json" class="btn-iron">'+ icon('codex', 'dg-sprite-sm') + 'Імпорт з .json</button>'+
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
      var s = DG.Storage ? DG.Storage.getSettings() : { combatSpeed: 1, modelScale: 1, textScale: 1, uiScale: 1 };
      var mVol = DG.Audio && DG.Audio.getMusicVolume ? Math.round(DG.Audio.getMusicVolume() * 100) : 55;
      var sVol = DG.Audio && DG.Audio.getSfxVolume ? Math.round(DG.Audio.getSfxVolume() * 100) : 70;
      var isMutedAll = DG.Audio && DG.Audio.isMuted ? DG.Audio.isMuted() : false;
      var curSpd = (DG.Combat && DG.Combat.getCombatSpeed) ? DG.Combat.getCombatSpeed() : s.combatSpeed;
      var mPct = Math.round(s.modelScale * 100);
      var tPct = Math.round(s.textScale * 100);
      var uiPct = Math.round((s.uiScale || 1.0) * 100);
      var uiPresets = [0.85, 1.0, 1.15, 1.30];

      content.innerHTML =
        '<div class="parchment-header">' +
          '<div>' +
            '<h2>' + icon('help', 'dg-sprite-lg') + 'Налаштування гри</h2>' +
            '<div class="parchment-subtitle">Аудіо-мікшер, темп тактичних боїв, масштаб інтерфейсу (UI Scale) та моделей</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>' + icon('lore') + 'Аудіо-мікшер</h3>' +
          '<div class="settings-slider-row">' +
            '<label for="set-music-vol">Музика: <strong id="lbl-music-vol">' + mVol + '%</strong></label>' +
            '<input id="set-music-vol" type="range" min="0" max="100" step="5" value="' + mVol + '" />' +
          '</div>' +
          '<div class="settings-slider-row">' +
            '<label for="set-sfx-vol">Звукові ефекти (SFX): <strong id="lbl-sfx-vol">' + sVol + '%</strong></label>' +
            '<input id="set-sfx-vol" type="range" min="0" max="100" step="5" value="' + sVol + '" />' +
          '</div>' +
          '<div style="margin-top:6px;">' +
            '<button id="btn-set-mute-all" class="btn-iron">' + (isMutedAll ? 'Звук вимкнено (Увімкнути)' : 'Звук увімкнено (Вимкнути все)') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>' + icon('combat') + 'Темп тактичного бою</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
            [1, 2, 3].map(function (spd) {
              return '<button class="' + (curSpd === spd ? 'btn-parchment' : 'btn-iron') + ' btn-set-cspeed" data-spd="' + spd + '">' + spd + 'x' + (spd === 1 ? ' (Норма)' : (spd === 2 ? ' (Швидко)' : ' (Блискавично)')) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="parchment-card settings-section">' +
          '<h3>' + icon('scouting') + 'Масштаб інтерфейсу (UI Scale) та моделей</h3>' +
          '<div class="settings-slider-row" style="align-items:flex-start;flex-direction:column;gap:6px;">' +
            '<label>Масштаб інтерфейсу (UI Scale): <strong id="lbl-ui-scale">' + uiPct + '%</strong></label>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
              uiPresets.map(function (uVal) {
                var p = Math.round(uVal * 100);
                var isAct = Math.abs((s.uiScale || 1.0) - uVal) < 0.02;
                return '<button class="' + (isAct ? 'btn-parchment' : 'btn-iron') + ' btn-set-uiscale" data-uiscale="' + uVal + '">' + p + '%</button>';
              }).join('') +
            '</div>' +
            '<small style="color:var(--ink-muted);">Пропорційно масштабує вікна (Гвардія, Торгівля, Поселення, Кодекс, Навчання, Тултипи бою) без зсуву координат карти.</small>' +
          '</div>' +
          '<div class="settings-slider-row">' +
            '<label for="set-model-scale">Розмір моделей (карта + бій): <strong id="lbl-model-scale">' + mPct + '%</strong></label>' +
            '<input id="set-model-scale" type="range" min="85" max="125" step="5" value="' + mPct + '" />' +
          '</div>' +
          '<div class="settings-slider-row">' +
            '<label for="set-text-scale">Додатковий масштаб тексту: <strong id="lbl-text-scale">' + tPct + '%</strong></label>' +
            '<input id="set-text-scale" type="range" min="90" max="120" step="5" value="' + tPct + '" />' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
            '<button id="btn-reset-visual-scale" class="btn-iron">↺ Скинути всі масштаби до 100%</button>' +
          '</div>' +
        '</div>';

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

      content.querySelectorAll('.btn-set-uiscale[data-uiscale]').forEach(function (ub) {
        ub.onclick = function () {
          var uVal = Number(ub.getAttribute('data-uiscale')) || 1.0;
          if (DG.Storage) DG.Storage.setSettings({ uiScale: uVal });
          if (typeof window !== 'undefined' && typeof Event === 'function') {
            window.dispatchEvent(new Event('resize'));
          }
          renderSettings();
        };
      });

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
          DG.Storage.setSettings({ modelScale: 1.0, textScale: 1.0, uiScale: 1.0 });
          if (typeof window !== 'undefined' && typeof Event === 'function') {
            window.dispatchEvent(new Event('resize'));
          }
          if (DG.Combat && DG.Combat.renderActiveBattle) DG.Combat.renderActiveBattle();
          renderSettings();
        };
      }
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
          '<h3>' + icon('combat') + 'Керування на ПК (Клавіатура та Миша)</h3>' +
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
          '<h3>' + icon('scouting') + 'Керування на смартфоні (Сенсор)</h3>' +
          '<ul class="help-list">' +
            '<li><b>Один тап по карті</b> — прокласти маршрут або відкрити замок / локацію поруч</li>' +
            '<li><b>Проведення одним пальцем</b> — вільне перетягування карти світу чи поля бою</li>' +
            '<li><b>Зведення двома пальцями (Pinch)</b> — плавне наближення та віддалення камери</li>' +
            '<li><b>Подвійний тап по ворогу</b> — переслідування патруля</li>' +
            '<li><b>У бою:</b> тап по зеленому гексу — рух, тап по ворогу (1-й тап — прогноз удару, 2-й тап — удар), <b>▶ 1x/2x/3x</b> у правому верхньому куті</li>' +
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
        icon: 'scouting',
        body: 'Рухайтесь по трактах (тап або клік), стежте за запасом <b>Їжі</b> (або <b>Крові</b> для Вампірів) і <b>Золота</b>. Натискайте <b>[C]</b> для привалу і відновлення сил. Якщо ваше походження «темне», перемикайте <b>Маскування [P]</b> перед входом у міста.'
      },
      {
        title: '2/3 • Поселення, найм і контракти',
        icon: 'castle',
        body: 'Заходьте у замки та села для торгівлі, найму воїнів, пошуку шлюбних союзів і контрактів у тавернах. Виконуйте контракти лордів, будуйте майстерні та розбудовуйте власну <b>Твердиню [B]</b>.'
      },
      {
        title: '3/3 • Тактичний бій на гексах та супутники',
        icon: 'combat',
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
          '<div style="line-height:1;">' + (renderIconToken(st.icon, 'dg-sprite-lg') || icon('codex', 'dg-sprite-lg')) + '</div>' +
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
            '<button id="btn-onb-next" class="btn-parchment">' + (step < steps.length - 1 ? 'Далі →' : (icon('combat', 'dg-sprite-sm') + 'У похід!')) + '</button>' +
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
        DG.Utils.showToast('Досягнення розблоковано: ' + achievement.title);
      }
      return;
    }
    var card = document.createElement('div');
    card.className = 'achievement-toast';
    card.innerHTML =
      '<div class="ach-toast-icon">' + (renderIconToken(achievement.icon) || icon('talent_search')) + '</div>' +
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
                  '<strong>' + (entry.isVictory ? icon('chancellor', 'dg-sprite-sm') : icon('lore', 'dg-sprite-sm')) + 'Дім «' + DG.Utils.escapeHtml(entry.houseName) + '»</strong>' +
                  '<span class="pill-dark">' + (entry.ironman ? (icon('combat', 'dg-sprite-sm') + 'Ironman • ') : '') + 'Рахунок: ' + (entry.score || 0) + '</span>' +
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
          '<div class="ach-card-icon">' + (renderIconToken(a.icon) || icon('talent_search')) + '</div>' +
          '<div style="flex:1;min-width:0;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
              '<strong>' + DG.Utils.escapeHtml(a.title) + '</strong>' +
              '<span class="pill-dark">' + (a.unlocked ? '✔ Відкрито' : (icon('iron', 'dg-sprite-sm') + 'Закрито')) + '</span>' +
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
            '<h2>' + icon('chancellor', 'dg-sprite-lg') + 'Зал Слави та Досягнення</h2>' +
            '<div class="parchment-subtitle">Мета-прогресія династій і хроніка великих звершень (' + achProg.unlockedCount + '/' + achProg.totalCount + ' досягнень)</div>' +
          '</div>' +
        '</div>' +
        '<div class="parchment-tabs" style="margin-bottom:10px;">' +
          '<button id="hof-tab-fame" class="tab-btn ' + (activeTab === 'hof' ? 'active' : '') + '">' + icon('chancellor') + 'Зал Слави (' + list.length + ')</button>' +
          '<button id="hof-tab-ach" class="tab-btn ' + (activeTab === 'achievements' ? 'active' : '') + '">' + icon('talent_search') + 'Досягнення (' + achProg.unlockedCount + '/' + achProg.totalCount + ')</button>' +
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
    openAutoResolveSummaryModal: openAutoResolveSummaryModal
  };
})(window.DG = window.DG || {});
