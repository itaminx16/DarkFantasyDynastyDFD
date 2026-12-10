(function (DG) {
  'use strict';

  var svgCache = {};
  var imgCache = {};
  var onLoadHooks = [];

  var BASE_DEFS =
    '<filter id="ds" x="-18%" y="-18%" width="136%" height="136%">' +
      '<feDropShadow dx="0" dy="2.5" stdDeviation="2.2" flood-color="#050403" flood-opacity="0.82"/>' +
    '</filter>' +
    '<filter id="glow" x="-25%" y="-25%" width="150%" height="150%">' +
      '<feGaussianBlur stdDeviation="2.4" result="b"/>' +
      '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>' +
    '</filter>' +
    '<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#f0f4f8"/><stop offset="32%" stop-color="#b2bcc8"/>' +
      '<stop offset="72%" stop-color="#687280"/><stop offset="100%" stop-color="#2e333b"/>' +
    '</linearGradient>' +
    '<linearGradient id="darkiron" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#6c737d"/><stop offset="50%" stop-color="#3c4048"/>' +
      '<stop offset="100%" stop-color="#191b1f"/>' +
    '</linearGradient>' +
    '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#fae49e"/><stop offset="40%" stop-color="#d4a442"/>' +
      '<stop offset="78%" stop-color="#875d1e"/><stop offset="100%" stop-color="#452d0d"/>' +
    '</linearGradient>' +
    '<linearGradient id="bronze" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#d9aa73"/><stop offset="55%" stop-color="#8a5d32"/>' +
      '<stop offset="100%" stop-color="#3d2612"/>' +
    '</linearGradient>' +
    '<linearGradient id="wood" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#96683c"/><stop offset="55%" stop-color="#5c3b1e"/>' +
      '<stop offset="100%" stop-color="#2c1a0c"/>' +
    '</linearGradient>' +
    '<linearGradient id="leather" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#875b38"/><stop offset="55%" stop-color="#52321b"/>' +
      '<stop offset="100%" stop-color="#29160b"/>' +
    '</linearGradient>' +
    '<linearGradient id="crimson" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#d94438"/><stop offset="52%" stop-color="#8c1c1c"/>' +
      '<stop offset="100%" stop-color="#3d090a"/>' +
    '</linearGradient>' +
    '<linearGradient id="coven" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#d59cf7"/><stop offset="48%" stop-color="#823eb8"/>' +
      '<stop offset="100%" stop-color="#361454"/>' +
    '</linearGradient>' +
    '<linearGradient id="mire" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#9ec464"/><stop offset="50%" stop-color="#4f7836"/>' +
      '<stop offset="100%" stop-color="#1d3014"/>' +
    '</linearGradient>' +
    '<linearGradient id="necro" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#94f2b8"/><stop offset="52%" stop-color="#32945e"/>' +
      '<stop offset="100%" stop-color="#113823"/>' +
    '</linearGradient>' +
    '<linearGradient id="ember" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#ffe07a"/><stop offset="48%" stop-color="#eb6824"/>' +
      '<stop offset="100%" stop-color="#781d0a"/>' +
    '</linearGradient>' +
    '<linearGradient id="bone" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#f2ead6"/><stop offset="55%" stop-color="#bfb297"/>' +
      '<stop offset="100%" stop-color="#6b604b"/>' +
    '</linearGradient>' +
    '<linearGradient id="cobalt" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#7ca4cc"/><stop offset="52%" stop-color="#35557a"/>' +
      '<stop offset="100%" stop-color="#162638"/>' +
    '</linearGradient>' +
    '<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#cbd8e6"/>' +
      '<stop offset="100%" stop-color="#687c94"/>' +
    '</linearGradient>' +
    '<linearGradient id="plateSheen" x1="0" y1="0" x2="0.8" y2="1">' +
      '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.12"/>' +
      '<stop offset="45%" stop-color="#ffffff" stop-opacity="0.02"/>' +
      '<stop offset="100%" stop-color="#000000" stop-opacity="0.34"/>' +
    '</linearGradient>' +
    '<radialGradient id="bg-crimson" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#4d1d18"/><stop offset="70%" stop-color="#21100e"/><stop offset="100%" stop-color="#110a09"/></radialGradient>' +
    '<radialGradient id="bg-steel" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#2c3540"/><stop offset="70%" stop-color="#181c22"/><stop offset="100%" stop-color="#0e1014"/></radialGradient>' +
    '<radialGradient id="bg-gold" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#4a371b"/><stop offset="70%" stop-color="#241a0f"/><stop offset="100%" stop-color="#120d09"/></radialGradient>' +
    '<radialGradient id="bg-coven" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#3d2052"/><stop offset="70%" stop-color="#1d1129"/><stop offset="100%" stop-color="#100a17"/></radialGradient>' +
    '<radialGradient id="bg-mire" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#263d22"/><stop offset="70%" stop-color="#142113"/><stop offset="100%" stop-color="#0b120b"/></radialGradient>' +
    '<radialGradient id="bg-necro" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#1a3d2f"/><stop offset="70%" stop-color="#10211a"/><stop offset="100%" stop-color="#09120e"/></radialGradient>' +
    '<radialGradient id="bg-ember" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#542412"/><stop offset="70%" stop-color="#26110b"/><stop offset="100%" stop-color="#120907"/></radialGradient>' +
    '<radialGradient id="bg-cobalt" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#1f344d"/><stop offset="70%" stop-color="#121d2b"/><stop offset="100%" stop-color="#0a1017"/></radialGradient>' +
    '<radialGradient id="bg-leather" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#3b291b"/><stop offset="70%" stop-color="#1f160f"/><stop offset="100%" stop-color="#110c09"/></radialGradient>';

  function svgToDataUrl(inner, bgDefs) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">' +
      '<defs>' + BASE_DEFS + (bgDefs || '') + '</defs>' +
      inner +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function medalFrame(bgInner, accentColor, bgGradId) {
    var grad = bgGradId || 'bg-leather';
    var rim = accentColor || '#8a6b3e';
    return (
      '<rect x="1" y="1" width="126" height="126" rx="12" fill="url(#' + grad + ')"/>' +
      '<rect x="1" y="1" width="126" height="126" rx="12" fill="url(#plateSheen)"/>' +
      '<rect x="3" y="3" width="122" height="122" rx="10" fill="none" stroke="' + rim + '" stroke-width="2.6" opacity="0.82"/>' +
      '<rect x="7" y="7" width="114" height="114" rx="7" fill="none" stroke="#080605" stroke-width="2" opacity="0.72"/>' +
      '<rect x="9" y="9" width="110" height="110" rx="6" fill="none" stroke="' + rim + '" stroke-width="1" opacity="0.32"/>' +
      '<circle cx="13" cy="13" r="2.2" fill="' + rim + '" opacity="0.75"/>' +
      '<circle cx="115" cy="13" r="2.2" fill="' + rim + '" opacity="0.75"/>' +
      '<circle cx="13" cy="115" r="2.2" fill="' + rim + '" opacity="0.75"/>' +
      '<circle cx="115" cy="115" r="2.2" fill="' + rim + '" opacity="0.75"/>' +
      '<g filter="url(#ds)">' + bgInner + '</g>'
    );
  }

  function renderConsumableOrCompanionSvg(id, visual, kind) {
    var outline = '#0e0a08';
    var k = String(id || kind || visual || '').toLowerCase();

    if (k === 'witch_elixir') {
      return svgToDataUrl(medalFrame(
        '<path d="M 52 24 H 76 L 73 42 C 92 48 98 70 92 92 C 88 104 76 110 64 110 C 52 110 40 104 36 92 C 30 70 36 48 55 42 Z" fill="#1e2d24" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 40 70 Q 64 62 88 70 C 90 88 82 104 64 104 C 46 104 38 88 40 70 Z" fill="url(#mire)"/>' +
        '<path d="M 46 72 Q 64 66 82 72" fill="none" stroke="#d9f2a0" stroke-width="2" opacity="0.75"/>' +
        '<rect x="54" y="16" width="20" height="11" rx="3" fill="url(#wood)" stroke="' + outline + '" stroke-width="2.6"/>' +
        '<path d="M 50 40 Q 64 46 78 40" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M 62 78 A 9 9 0 1 0 70 92 A 7 7 0 1 1 62 78 Z" fill="url(#gold)"/>' +
        '<path d="M 46 56 Q 43 72 47 88" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.45"/>',
        '#7aa856', 'bg-mire'
      ));
    }
    if (k === 'cursed_poison_vial') {
      return svgToDataUrl(medalFrame(
        '<path d="M 54 22 H 74 L 72 42 L 92 78 C 96 94 84 108 64 108 C 44 108 32 94 36 78 L 56 42 Z" fill="#21162c" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 41 78 Q 64 70 87 78 C 90 92 80 103 64 103 C 48 103 38 92 41 78 Z" fill="url(#coven)"/>' +
        '<rect x="56" y="15" width="16" height="9" rx="2" fill="url(#leather)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<path d="M 54 84 C 54 76 74 76 74 84 C 74 90 70 93 69 97 H 59 C 58 93 54 90 54 84 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="2"/>' +
        '<circle cx="60" cy="84" r="2.2" fill="#180a24"/><circle cx="68" cy="84" r="2.2" fill="#180a24"/>' +
        '<path d="M 80 46 C 88 38 94 28 86 20" fill="none" stroke="#c078f0" stroke-width="3" stroke-linecap="round" opacity="0.7"/>' +
        '<circle cx="88" cy="54" r="4" fill="#a85ae0"/>',
        '#9856c2', 'bg-coven'
      ));
    }
    if (k === 'alchemical_stim') {
      return svgToDataUrl(medalFrame(
        '<path d="M 30 98 L 46 82 L 84 44 L 96 56 L 58 94 L 42 110 Z" fill="#261614" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 44 84 L 74 54 L 84 64 L 54 94 Z" fill="url(#ember)"/>' +
        '<line x1="84" y1="44" x2="106" y2="22" stroke="url(#steel)" stroke-width="4.5" stroke-linecap="round"/>' +
        '<rect x="74" y="42" width="16" height="6" rx="2" transform="rotate(45 82 45)" fill="url(#gold)" stroke="' + outline + '" stroke-width="2"/>' +
        '<line x1="22" y1="106" x2="38" y2="90" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="18" y1="98" x2="30" y2="110" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="56" y1="74" x2="62" y2="80" stroke="#ffe7a3" stroke-width="2"/>' +
        '<line x1="64" y1="66" x2="70" y2="72" stroke="#ffe7a3" stroke-width="2"/>',
        '#c97836', 'bg-ember'
      ));
    }
    if (k === 'plague_vial') {
      return svgToDataUrl(medalFrame(
        '<path d="M 48 44 Q 64 26 80 44 L 94 74 Q 94 106 64 106 Q 34 106 34 74 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="64" cy="76" r="22" fill="url(#necro)" opacity="0.88" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<path d="M 52 72 L 64 60 L 76 72 L 64 90 Z" fill="#10291c"/>' +
        '<path d="M 64 36 C 54 22 74 16 62 12 M 76 38 C 86 24 98 28 96 18" fill="none" stroke="#7de8a6" stroke-width="3.5" stroke-linecap="round" opacity="0.75"/>' +
        '<rect x="55" y="24" width="18" height="12" rx="3" fill="url(#bronze)" stroke="' + outline + '" stroke-width="2.5"/>',
        '#4ea873', 'bg-necro'
      ));
    }
    if (k === 'bandage' || visual === 'bandage') {
      return svgToDataUrl(medalFrame(
        '<path d="M 28 48 C 28 32 54 28 70 36 L 94 52 C 102 64 94 90 76 96 L 44 96 C 30 92 26 70 28 48 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<ellipse cx="48" cy="52" rx="16" ry="11" fill="#d9ceb4" stroke="' + outline + '" stroke-width="2.6"/>' +
        '<ellipse cx="48" cy="52" rx="7" ry="4.5" fill="#70624c"/>' +
        '<path d="M 34 70 Q 64 78 92 66 M 36 82 Q 66 88 88 78" fill="none" stroke="#998b70" stroke-width="2.4"/>' +
        '<path d="M 70 64 H 82 V 56 H 88 V 64 H 96 V 70 H 88 V 80 H 82 V 70 H 70 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="2"/>',
        '#b89c70', 'bg-leather'
      ));
    }
    if (k === 'throwing_net' || visual === 'net') {
      return svgToDataUrl(medalFrame(
        '<g stroke="#c4a674" stroke-width="3.2" fill="none">' +
          '<path d="M 26 36 Q 64 20 102 36 Q 92 78 64 104 Q 36 78 26 36 Z"/>' +
          '<path d="M 38 30 L 82 88 M 56 26 L 94 64 M 28 52 L 68 100"/>' +
          '<path d="M 90 30 L 46 88 M 72 26 L 34 64 M 100 52 L 60 100"/>' +
        '</g>' +
        '<circle cx="26" cy="36" r="5" fill="url(#steel)" stroke="' + outline + '" stroke-width="2"/>' +
        '<circle cx="102" cy="36" r="5" fill="url(#steel)" stroke="' + outline + '" stroke-width="2"/>' +
        '<circle cx="64" cy="104" r="6" fill="url(#steel)" stroke="' + outline + '" stroke-width="2"/>' +
        '<circle cx="34" cy="70" r="4.5" fill="url(#steel)" stroke="' + outline + '" stroke-width="2"/>' +
        '<circle cx="94" cy="70" r="4.5" fill="url(#steel)" stroke="' + outline + '" stroke-width="2"/>',
        '#9c8256', 'bg-leather'
      ));
    }
    if (k === 'fire_pot' || visual === 'fire_pot') {
      return svgToDataUrl(medalFrame(
        '<path d="M 60 44 C 52 24 72 16 68 10 C 82 20 88 32 76 46 Z" fill="url(#ember)" filter="url(#glow)"/>' +
        '<path d="M 64 42 C 60 30 70 24 68 18 C 74 26 76 34 68 42 Z" fill="#fff0a8"/>' +
        '<path d="M 48 48 H 80 L 76 58 C 94 66 96 92 84 104 C 76 110 52 110 44 104 C 32 92 34 66 52 58 Z" fill="url(#wood)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 38 78 Q 64 88 90 78" fill="none" stroke="url(#ember)" stroke-width="4" opacity="0.85"/>' +
        '<path d="M 46 58 Q 64 64 82 58" fill="none" stroke="url(#bronze)" stroke-width="4"/>',
        '#d96c2c', 'bg-ember'
      ));
    }
    if (k === 'smoke_bomb' || visual === 'smoke_bomb') {
      return svgToDataUrl(medalFrame(
        '<path d="M 30 56 C 20 42 36 24 54 30 C 64 16 90 20 94 38 C 108 42 108 62 94 68 Z" fill="#8b949e" opacity="0.52"/>' +
        '<circle cx="64" cy="78" r="28" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.8"/>' +
        '<path d="M 40 78 H 88" stroke="#808994" stroke-width="3"/>' +
        '<rect x="56" y="42" width="16" height="12" rx="3" fill="url(#bronze)" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<path d="M 64 42 Q 72 28 84 30" fill="none" stroke="#d4c096" stroke-width="3.2" stroke-linecap="round"/>' +
        '<circle cx="86" cy="30" r="4.5" fill="#ffb84d"/>',
        '#7b8896', 'bg-steel'
      ));
    }
    if (visual === 'wolf' || visual === 'silver' || visual === 'skull' || visual === 'falcon' || visual === 'boar' || visual === 'bat' || visual === 'toad') {
      var beastBg = visual === 'bat' ? 'bg-crimson' : (visual === 'toad' ? 'bg-mire' : (visual === 'skull' ? 'bg-necro' : (visual === 'silver' ? 'bg-cobalt' : 'bg-leather')));
      var beastRim = visual === 'bat' ? '#b83c48' : (visual === 'toad' ? '#6ca84c' : (visual === 'skull' ? '#52b87c' : (visual === 'silver' ? '#9bc2e6' : '#b88e52')));
      var beastFill = visual === 'silver' ? 'url(#silver)' : (visual === 'skull' ? 'url(#bone)' : (visual === 'toad' ? 'url(#mire)' : 'url(#steel)'));
      if (visual === 'falcon') {
        return svgToDataUrl(medalFrame(
          '<path d="M 20 56 Q 42 30 64 44 Q 86 30 108 56 Q 88 64 74 62 L 64 98 L 54 62 Q 40 64 20 56 Z" fill="url(#bronze)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<path d="M 56 44 L 64 24 L 72 44 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.4"/>' +
          '<circle cx="64" cy="40" r="3" fill="#120c08"/>',
          '#c99d4a', 'bg-gold'
        ));
      }
      if (visual === 'bat') {
        return svgToDataUrl(medalFrame(
          '<path d="M 16 54 Q 36 28 54 48 L 64 34 L 74 48 Q 92 28 112 54 Q 94 64 84 82 Q 74 68 64 78 Q 54 68 44 82 Q 34 64 16 54 Z" fill="url(#darkiron)" stroke="#c83848" stroke-width="2.8"/>' +
          '<circle cx="58" cy="54" r="3" fill="#ff424e"/><circle cx="70" cy="54" r="3" fill="#ff424e"/>',
          beastRim, beastBg
        ));
      }
      return svgToDataUrl(medalFrame(
        '<path d="M 32 82 L 28 42 L 46 24 L 56 42 H 72 L 82 24 L 100 42 L 96 82 L 64 106 Z" fill="' + beastFill + '" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<polygon points="48,58 58,64 46,66" fill="#e65038"/><polygon points="80,58 70,64 82,66" fill="#e65038"/>' +
        '<path d="M 50 82 L 56 92 L 64 84 L 72 92 L 78 82" fill="none" stroke="' + outline + '" stroke-width="3"/>',
        beastRim, beastBg
      ));
    }
    return null;
  }

  function renderEquipmentSvg(visual, tier, itemId, consumableKind) {
    var special = renderConsumableOrCompanionSvg(itemId, visual, consumableKind);
    if (special) return special;

    var outline = '#0e0a08';
    var hi = tier >= 3 ? '#f5dc82' : (tier >= 2 ? '#ccd6e0' : '#9aa3ad');
    var bgByTier = tier >= 3 ? 'bg-gold' : 'bg-leather';
    var rimByTier = tier >= 3 ? '#c99c42' : '#7d623c';

    if (visual === 'sword' || visual === 'greatsword') {
      var longB = visual === 'greatsword';
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">' +
          '<path d="M ' + (longB ? '106 18 L 112 16 L 110 24 L 48 86 L 40 78 Z' : '98 24 L 106 22 L 104 30 L 50 84 L 42 76 Z') + '" fill="url(#steel)"/>' +
          '<path d="M 48 80 L 102 26" stroke="#f5f9fc" stroke-width="1.8" opacity="0.78"/>' +
          '<path d="M 30 68 L 60 98 L 54 103 L 25 74 Z" fill="url(#gold)"/>' +
          '<path d="M 40 82 L 24 98 L 30 104 L 46 88 Z" fill="url(#leather)"/>' +
          '<circle cx="23" cy="105" r="7" fill="url(#gold)"/>' +
        '</g>',
        rimByTier, bgByTier
      ));
    }
    if (visual === 'dagger') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 28 96 L 46 78 L 52 84 L 34 102 Z" fill="url(#leather)"/>' +
          '<path d="M 40 72 L 58 90 L 53 95 L 35 77 Z" fill="url(#gold)"/>' +
          '<path d="M 48 76 L 102 22 L 88 56 L 54 82 Z" fill="url(#steel)"/>' +
          '<path d="M 54 74 L 96 30" stroke="#ffffff" stroke-width="1.6" opacity="0.7"/>' +
        '</g>',
        rimByTier, 'bg-steel'
      ));
    }
    if (visual === 'axe' || visual === 'greataxe') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 24 106 L 90 26 L 96 31 L 30 111 Z" fill="url(#wood)"/>' +
          '<path d="M 74 28 Q 108 16 112 60 Q 86 70 70 48 Z" fill="url(#steel)"/>' +
          '<path d="M 102 28 Q 112 44 108 58" stroke="#f5f9fc" stroke-width="2.2" fill="none"/>' +
          '<circle cx="26" cy="108" r="5" fill="url(#gold)"/>' +
        '</g>',
        rimByTier, 'bg-crimson'
      ));
    }
    if (visual === 'spear' || visual === 'halberd') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 18 108 L 86 40 L 90 44 L 22 112 Z" fill="url(#wood)"/>' +
          '<path d="M 78 40 L 110 18 L 94 52 L 84 48 Z" fill="url(#steel)"/>' +
          (visual === 'halberd' ? '<path d="M 68 48 Q 92 46 98 72 Q 78 74 64 58 Z" fill="url(#steel)"/>' : '') +
          '<rect x="76" y="42" width="10" height="8" rx="2" transform="rotate(-45 81 46)" fill="url(#gold)"/>' +
        '</g>',
        rimByTier, bgByTier
      ));
    }
    if (visual === 'hammer' || visual === 'mace') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 24 106 L 86 34 L 92 39 L 30 111 Z" fill="url(#wood)"/>' +
          '<path d="M 62 24 L 94 52 L 106 38 L 74 10 Z" fill="url(#steel)"/>' +
          '<path d="M 94 52 L 108 42 L 100 60 Z" fill="url(#gold)"/>' +
          '<path d="M 70 16 L 58 30 L 52 14 Z" fill="url(#steel)"/>' +
        '</g>',
        rimByTier, bgByTier
      ));
    }
    if (visual === 'bow') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">' +
          '<path d="M 52 18 C 96 32 96 96 52 110" fill="none" stroke="url(#wood)" stroke-width="9"/>' +
          '<line x1="52" y1="18" x2="52" y2="110" stroke="#dfd2b4" stroke-width="2.2"/>' +
          '<line x1="28" y1="64" x2="102" y2="64" stroke="url(#wood)" stroke-width="3.5"/>' +
          '<polygon points="102,57 116,64 102,71" fill="url(#steel)"/>' +
          '<path d="M 24 60 L 36 60 L 32 64 L 36 68 L 24 68 Z" fill="url(#crimson)"/>' +
        '</g>',
        rimByTier, 'bg-mire'
      ));
    }
    if (visual === 'crossbow') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 20 88 L 90 42 L 96 50 L 28 98 Z" fill="url(#wood)"/>' +
          '<path d="M 54 22 Q 92 42 102 82" fill="none" stroke="url(#steel)" stroke-width="7"/>' +
          '<line x1="54" y1="22" x2="102" y2="82" stroke="#dfd4ba" stroke-width="2"/>' +
          '<line x1="48" y1="72" x2="106" y2="32" stroke="#e2cf9e" stroke-width="3.2"/>' +
        '</g>',
        rimByTier, 'bg-steel'
      ));
    }
    if (visual === 'handgonne') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' +
          '<path d="M 18 92 L 56 68 L 62 78 L 26 104 Z" fill="url(#wood)"/>' +
          '<path d="M 48 64 L 104 28 L 112 40 L 56 76 Z" fill="url(#darkiron)"/>' +
          '<circle cx="107" cy="34" r="7" fill="url(#ember)"/>' +
          '<circle cx="107" cy="34" r="3" fill="#fff2ad"/>' +
        '</g>',
        '#c97c38', 'bg-ember'
      ));
    }
    if (visual === 'banner') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.2" stroke-linejoin="round">' +
          '<line x1="34" y1="18" x2="34" y2="112" stroke="url(#wood)" stroke-width="7" stroke-linecap="round"/>' +
          '<polygon points="34,12 28,22 40,22" fill="url(#gold)"/>' +
          '<path d="M 38 22 L 104 32 L 92 54 L 104 76 L 38 72 Z" fill="url(#crimson)"/>' +
          '<polygon points="68,36 78,48 68,62 58,48" fill="url(#gold)"/>' +
          '<line x1="34" y1="22" x2="104" y2="32" stroke="url(#gold)" stroke-width="3"/>' +
        '</g>',
        '#d4a842', 'bg-crimson'
      ));
    }
    if (visual === 'buckler' || visual === 'kite' || visual === 'kite_shield' || visual === 'tower' || visual === 'tower_shield') {
      var shape = visual === 'buckler'
        ? '<circle cx="64" cy="64" r="40" fill="url(#crimson)"/><circle cx="64" cy="64" r="40" fill="none" stroke="url(#steel)" stroke-width="7"/><circle cx="64" cy="64" r="13" fill="url(#steel)"/>'
        : ((visual === 'tower' || visual === 'tower_shield')
          ? '<path d="M 28 20 L 100 20 L 100 80 Q 64 114 28 80 Z" fill="url(#crimson)" stroke="url(#steel)" stroke-width="7"/><path d="M 64 28 L 64 100 M 36 56 L 92 56" stroke="url(#gold)" stroke-width="6"/>'
          : '<path d="M 30 24 Q 64 16 98 24 L 90 74 Q 64 112 38 74 Z" fill="url(#cobalt)" stroke="url(#steel)" stroke-width="6.5"/><path d="M 64 32 L 76 56 L 64 84 L 52 56 Z" fill="url(#gold)"/>');
      return svgToDataUrl(medalFrame('<g stroke="' + outline + '" stroke-width="3" stroke-linejoin="round">' + shape + '</g>', '#7696b8', 'bg-cobalt'));
    }
    if (visual === 'cap' || visual === 'kettle' || visual === 'greathelm') {
      var helmSvg = visual === 'cap'
        ? '<path d="M 32 76 Q 34 32 64 30 Q 94 32 96 76 Q 64 88 32 76 Z" fill="url(#leather)"/><path d="M 28 72 Q 64 86 100 72 L 98 86 Q 64 98 30 86 Z" fill="#4f3722"/>'
        : (visual === 'kettle'
          ? '<path d="M 34 64 Q 36 26 64 24 Q 92 26 94 64 Z" fill="url(#steel)"/><ellipse cx="64" cy="68" rx="46" ry="13" fill="url(#steel)"/><line x1="64" y1="24" x2="64" y2="66" stroke="#f0f6fc" stroke-width="2.5"/>'
          : '<path d="M 34 26 Q 64 18 94 26 L 98 96 Q 64 110 30 96 Z" fill="url(#steel)"/><rect x="38" y="48" width="52" height="8" rx="2" fill="#120e0c"/><path d="M 64 24 L 64 100 M 36 52 L 92 52" stroke="url(#gold)" stroke-width="5"/>');
      return svgToDataUrl(medalFrame('<g stroke="' + outline + '" stroke-width="3.4" stroke-linejoin="round">' + helmSvg + '</g>', '#949fa8', 'bg-steel'));
    }
    if (visual === 'gambeson' || visual === 'leather_lamellar' || visual === 'chainmail' || visual === 'plate') {
      var fillCol = visual === 'plate' ? 'url(#steel)' : (visual === 'chainmail' ? 'url(#darkiron)' : (visual === 'leather_lamellar' ? 'url(#bronze)' : 'url(#leather)'));
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.4" stroke-linejoin="round">' +
          '<path d="M 28 32 L 48 22 Q 64 34 80 22 L 100 32 L 110 58 L 92 66 L 88 104 Q 64 112 40 104 L 36 66 L 18 58 Z" fill="' + fillCol + '"/>' +
          (visual === 'plate'
            ? '<path d="M 64 34 L 64 102 M 40 76 Q 64 86 88 76" stroke="url(#gold)" stroke-width="3.2" fill="none"/>'
            : '<rect x="40" y="76" width="48" height="9" rx="2" fill="#2c1a0e"/><rect x="58" y="74" width="12" height="13" rx="2" fill="url(#gold)"/>') +
          '<circle cx="46" cy="40" r="2.4" fill="' + hi + '"/><circle cx="82" cy="40" r="2.4" fill="' + hi + '"/>' +
        '</g>',
        rimByTier, 'bg-steel'
      ));
    }
    if (visual === 'horn') {
      return svgToDataUrl(medalFrame(
        '<g stroke="' + outline + '" stroke-width="3.4" stroke-linejoin="round">' +
          '<path d="M 24 84 Q 58 98 96 30 L 106 38 Q 74 110 20 94 Z" fill="url(#bone)"/>' +
          '<rect x="62" y="60" width="14" height="18" transform="rotate(-35 69 69)" fill="url(#gold)"/>' +
          '<ellipse cx="101" cy="34" rx="5" ry="9" transform="rotate(-48 101 34)" fill="#2a1a10"/>' +
        '</g>',
        '#c49a4c', 'bg-gold'
      ));
    }
    // Шляхетний медальйон / амулет / реліквія (замість старого плаского блакитного ромба)
    var gemFill = visual === 'talisman' ? 'url(#crimson)' : (visual === 'medallion' ? 'url(#steel)' : 'url(#gold)');
    return svgToDataUrl(medalFrame(
      '<g stroke="' + outline + '" stroke-width="3.2" stroke-linejoin="round">' +
        '<path d="M 46 22 Q 64 12 82 22" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="64" cy="30" r="7" fill="none" stroke="url(#gold)" stroke-width="4"/>' +
        '<circle cx="64" cy="70" r="32" fill="url(#darkiron)" stroke="url(#gold)" stroke-width="4.5"/>' +
        '<circle cx="64" cy="70" r="24" fill="none" stroke="url(#bronze)" stroke-width="2" stroke-dasharray="5 3"/>' +
        '<polygon points="64,48 78,70 64,92 50,70" fill="' + gemFill + '"/>' +
        '<path d="M 64 52 L 71 70 L 64 78 L 57 70 Z" fill="#ffffff" opacity="0.28" stroke="none"/>' +
      '</g>',
      '#b89246', 'bg-gold'
    ));
  }

  function renderSkillSvg(skillKey, weaponVisual) {
    var outline = '#0d0a08';

    // Службові бойові дії панелі (Чекати [W] / Кінець ходу [SPC])
    if (skillKey === 'action_wait') {
      return svgToDataUrl(medalFrame(
        '<path d="M 38 24 H 90 M 38 104 H 90" stroke="url(#gold)" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M 44 28 V 44 C 44 56 60 62 64 64 C 68 62 84 56 84 44 V 28 Z" fill="#261f18" stroke="url(#bronze)" stroke-width="3.2"/>' +
        '<path d="M 44 100 V 84 C 44 72 60 66 64 64 C 68 66 84 72 84 84 V 100 Z" fill="#261f18" stroke="url(#bronze)" stroke-width="3.2"/>' +
        '<path d="M 50 42 H 78 C 76 52 66 58 64 60 C 62 58 52 52 50 42 Z" fill="url(#gold)"/>' +
        '<path d="M 48 98 C 52 86 60 80 64 80 C 68 80 76 86 80 98 Z" fill="url(#gold)"/>' +
        '<line x1="64" y1="62" x2="64" y2="80" stroke="#fae49e" stroke-width="2.2" stroke-dasharray="3 3"/>',
        '#c2994a', 'bg-gold'
      ));
    }
    if (skillKey === 'action_endturn') {
      return svgToDataUrl(medalFrame(
        '<path d="M 30 28 L 64 20 L 98 28 V 68 C 98 90 64 108 64 108 C 64 108 30 90 30 68 Z" fill="url(#darkiron)" stroke="url(#gold)" stroke-width="3.6"/>' +
        '<path d="M 44 64 L 58 78 L 86 46" fill="none" stroke="' + outline + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M 44 64 L 58 78 L 86 46" fill="none" stroke="url(#gold)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M 44 63 L 58 76 L 85 45" fill="none" stroke="#fff4cc" stroke-width="1.6" stroke-linecap="round" opacity="0.65"/>',
        '#d4af37', 'bg-gold'
      ));
    }

    // Базова атака залежно від конкретної зброї у руках
    if (skillKey === 'attack') {
      var wv = weaponVisual || 'sword';
      if (wv === 'spear' || wv === 'halberd') {
        return svgToDataUrl(medalFrame(
          '<path d="M 22 92 Q 52 56 96 28" fill="none" stroke="#dce7f2" stroke-width="4" stroke-dasharray="10 6" opacity="0.45"/>' +
          '<path d="M 20 106 L 84 42 L 89 47 L 25 111 Z" fill="url(#wood)" stroke="' + outline + '" stroke-width="3"/>' +
          '<path d="M 74 40 L 112 16 L 92 54 L 82 48 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<line x1="84" y1="42" x2="108" y2="20" stroke="#ffffff" stroke-width="1.6" opacity="0.75"/>' +
          '<rect x="74" y="42" width="11" height="7" rx="2" transform="rotate(-45 79 45)" fill="url(#gold)" stroke="' + outline + '" stroke-width="2"/>',
          '#b89450', 'bg-steel'
        ));
      }
      if (wv === 'axe' || wv === 'greataxe') {
        return svgToDataUrl(medalFrame(
          '<path d="M 20 96 C 34 40 72 20 108 32" fill="none" stroke="url(#crimson)" stroke-width="12" stroke-linecap="round" opacity="0.65"/>' +
          '<path d="M 24 104 L 88 28 L 94 33 L 30 109 Z" fill="url(#wood)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<path d="M 70 28 C 96 18 112 36 108 66 C 88 68 72 58 66 44 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.4"/>' +
          '<path d="M 98 28 C 109 39 110 53 105 64" fill="none" stroke="#ffffff" stroke-width="2.2" opacity="0.8"/>' +
          '<rect x="72" y="34" width="10" height="12" rx="2" transform="rotate(38 77 40)" fill="url(#bronze)" stroke="' + outline + '" stroke-width="2"/>',
          '#c2563c', 'bg-crimson'
        ));
      }
      if (wv === 'hammer' || wv === 'mace') {
        return svgToDataUrl(medalFrame(
          '<path d="M 24 102 L 84 36 L 90 41 L 30 107 Z" fill="url(#wood)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<path d="M 60 22 L 96 52 L 108 38 L 72 8 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.4"/>' +
          '<path d="M 94 50 L 110 42 L 101 60 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.4"/>' +
          '<path d="M 70 16 L 56 30 L 50 14 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="2.4"/>' +
          '<path d="M 96 58 L 112 68 M 102 48 L 114 52" stroke="#f5c258" stroke-width="3" stroke-linecap="round" opacity="0.78"/>',
          '#bf8840', 'bg-gold'
        ));
      }
      if (wv === 'dagger') {
        return svgToDataUrl(medalFrame(
          '<path d="M 26 98 L 44 80 L 50 86 L 32 104 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3"/>' +
          '<path d="M 38 74 L 56 92 L 51 96 L 33 78 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.5"/>' +
          '<path d="M 46 78 L 104 20 L 90 54 L 52 84 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<path d="M 54 74 L 96 30" stroke="#ffffff" stroke-width="1.6" opacity="0.78"/>' +
          '<path d="M 102 36 C 98 44 98 52 103 55 C 108 52 108 44 102 36 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="1.8"/>',
          '#9e5aa8', 'bg-crimson'
        ));
      }
      if (wv === 'fists') {
        return svgToDataUrl(medalFrame(
          '<path d="M 34 52 C 34 38 48 34 56 38 C 60 32 72 32 76 38 C 84 34 94 40 94 52 V 78 C 94 92 80 98 64 98 C 46 98 34 90 34 76 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3.6"/>' +
          '<path d="M 48 38 V 62 M 64 36 V 62 M 80 38 V 62" stroke="' + outline + '" stroke-width="3"/>' +
          '<rect x="42" y="76" width="44" height="12" rx="3" fill="url(#bronze)" stroke="' + outline + '" stroke-width="2.4"/>',
          '#a6774c', 'bg-leather'
        ));
      }
      if (wv === 'bow' || wv === 'crossbow' || wv === 'handgonne') {
        return svgToDataUrl(medalFrame(
          '<circle cx="64" cy="64" r="34" fill="none" stroke="url(#gold)" stroke-width="2.6" stroke-dasharray="10 6" opacity="0.75"/>' +
          '<line x1="22" y1="92" x2="96" y2="32" stroke="url(#wood)" stroke-width="5.5" stroke-linecap="round"/>' +
          '<polygon points="84,26 108,22 98,44" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.8"/>' +
          '<path d="M 18 86 L 34 84 L 26 94 L 36 100 L 20 96 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="2"/>' +
          (wv === 'handgonne' ? '<circle cx="96" cy="30" r="12" fill="url(#ember)" opacity="0.85"/>' : ''),
          '#7fa152', 'bg-mire'
        ));
      }
      // Меч / клінок за замовчуванням
      return svgToDataUrl(medalFrame(
        '<path d="M 18 92 C 36 38 74 20 108 32" fill="none" stroke="#dce7f2" stroke-width="9" stroke-linecap="round" opacity="0.38"/>' +
        '<path d="M 42 78 L 102 18 L 108 24 L 48 84 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.4"/>' +
        '<line x1="50" y1="76" x2="100" y2="26" stroke="#ffffff" stroke-width="1.8" opacity="0.78"/>' +
        '<path d="M 30 68 L 58 96 L 52 102 L 24 74 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 38 82 L 22 98 L 28 104 L 44 88 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="22" cy="104" r="6" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.6"/>',
        '#b89252', 'bg-steel'
      ));
    }

    // Спецприйоми зброї й захисту
    if (skillKey === 'spearwall') {
      return svgToDataUrl(medalFrame(
        '<path d="M 20 44 Q 64 14 108 44" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round" opacity="0.8"/>' +
        '<line x1="20" y1="108" x2="50" y2="48" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="42,48 58,24 56,54" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.6"/>' +
        '<line x1="48" y1="110" x2="66" y2="38" stroke="url(#wood)" stroke-width="6.5" stroke-linecap="round"/>' +
        '<polygon points="56,42 70,16 74,44" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.8"/>' +
        '<line x1="76" y1="108" x2="92" y2="48" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="84,48 100,24 98,54" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.6"/>',
        '#d9ae4e', 'bg-gold'
      ));
    }
    if (skillKey === 'round_swing') {
      return svgToDataUrl(medalFrame(
        '<path d="M 26 84 A 40 40 0 1 1 96 90" fill="none" stroke="url(#crimson)" stroke-width="11" stroke-linecap="round"/>' +
        '<path d="M 32 82 A 34 34 0 1 1 92 86" fill="none" stroke="#ffd294" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>' +
        '<polygon points="86,78 108,96 82,104" fill="url(#ember)" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<path d="M 46 82 L 82 40 L 90 48 L 54 90 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>',
        '#c94838', 'bg-crimson'
      ));
    }
    if (skillKey === 'puncture_stab') {
      return svgToDataUrl(medalFrame(
        '<path d="M 58 28 L 98 38 L 90 94 L 54 98 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 18 76 L 100 42 L 86 58 L 24 84 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 88 42 L 102 36 L 94 52 Z" fill="url(#crimson)"/>' +
        '<path d="M 84 54 C 78 66 78 76 86 80 C 94 76 94 66 84 54 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="2"/>',
        '#b84862', 'bg-crimson'
      ));
    }
    if (skillKey === 'crush_stun') {
      return svgToDataUrl(medalFrame(
        '<path d="M 36 94 Q 36 54 64 52 Q 92 54 92 94 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 52 54 L 64 72 L 74 56" fill="none" stroke="#120c0a" stroke-width="3"/>' +
        '<path d="M 26 48 L 72 18 L 86 32 L 40 62 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.4"/>' +
        '<polygon points="88,22 93,34 106,34 95,42 99,54 88,46 77,54 81,42 70,34 83,34" fill="url(#gold)" stroke="' + outline + '" stroke-width="2"/>',
        '#d4983a', 'bg-gold'
      ));
    }
    if (skillKey === 'heavy_strike') {
      return svgToDataUrl(medalFrame(
        '<path d="M 18 102 C 34 34 74 16 110 38" fill="none" stroke="url(#ember)" stroke-width="13" stroke-linecap="round" opacity="0.72"/>' +
        '<path d="M 28 96 L 94 24 L 104 34 L 38 106 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<line x1="38" y1="92" x2="94" y2="32" stroke="#ffffff" stroke-width="2" opacity="0.75"/>' +
        '<path d="M 84 22 L 106 20 L 108 42" fill="none" stroke="#ffdf80" stroke-width="3.2" stroke-linecap="round"/>',
        '#cf4e34', 'bg-crimson'
      ));
    }
    if (skillKey === 'aimed_shot') {
      return svgToDataUrl(medalFrame(
        '<circle cx="64" cy="64" r="36" fill="none" stroke="url(#gold)" stroke-width="3.2" stroke-dasharray="10 6"/>' +
        '<line x1="64" y1="20" x2="64" y2="36" stroke="url(#gold)" stroke-width="3"/>' +
        '<line x1="64" y1="92" x2="64" y2="108" stroke="url(#gold)" stroke-width="3"/>' +
        '<line x1="20" y1="64" x2="36" y2="64" stroke="url(#gold)" stroke-width="3"/>' +
        '<line x1="92" y1="64" x2="108" y2="64" stroke="url(#gold)" stroke-width="3"/>' +
        '<circle cx="64" cy="64" r="10" fill="url(#crimson)" stroke="url(#gold)" stroke-width="2.5"/>' +
        '<line x1="22" y1="98" x2="96" y2="32" stroke="url(#wood)" stroke-width="5.5" stroke-linecap="round"/>' +
        '<polygon points="86,26 108,22 100,44" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.6"/>',
        '#86a856', 'bg-mire'
      ));
    }
    if (skillKey === 'rally_banner') {
      return svgToDataUrl(medalFrame(
        '<line x1="34" y1="20" x2="34" y2="106" stroke="url(#wood)" stroke-width="6.5" stroke-linecap="round"/>' +
        '<polygon points="34,12 28,22 40,22" fill="url(#gold)" stroke="' + outline + '" stroke-width="2"/>' +
        '<path d="M 38 24 L 100 34 L 88 52 L 100 72 L 38 68 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<polygon points="66,36 76,48 66,60 56,48" fill="url(#gold)"/>' +
        '<path d="M 48 86 Q 74 74 98 90" fill="none" stroke="url(#gold)" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M 54 96 Q 74 88 92 98" fill="none" stroke="url(#gold)" stroke-width="2.6" stroke-linecap="round" opacity="0.7"/>',
        '#d4af37', 'bg-crimson'
      ));
    }
    if (skillKey === 'shieldwall') {
      // Дві ковані бойові павези плечем до плеча, заклепки, металевий умбон і схрещені списи
      return svgToDataUrl(medalFrame(
        '<line x1="32" y1="18" x2="54" y2="108" stroke="url(#wood)" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="96" y1="18" x2="74" y2="108" stroke="url(#wood)" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M 18 32 Q 44 22 68 32 L 64 82 Q 44 108 22 82 Z" fill="url(#cobalt)" stroke="url(#steel)" stroke-width="5"/>' +
        '<path d="M 24 38 Q 44 30 62 38 L 59 79 Q 44 100 28 79 Z" fill="none" stroke="#162230" stroke-width="2"/>' +
        '<circle cx="43" cy="60" r="8" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<path d="M 58 26 Q 86 16 110 26 L 104 82 Q 84 110 62 82 Z" fill="url(#crimson)" stroke="url(#steel)" stroke-width="5.2"/>' +
        '<path d="M 84 32 V 92 M 66 56 H 102" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="84" cy="56" r="8.5" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<circle cx="67" cy="36" r="2" fill="#e6ecf2"/><circle cx="101" cy="36" r="2" fill="#e6ecf2"/>',
        '#7296bd', 'bg-cobalt'
      ));
    }
    if (skillKey === 'shield_bash') {
      // Важкий таранний удар щитом із металевим умбоном та ударною дугою
      return svgToDataUrl(medalFrame(
        '<path d="M 86 30 Q 108 62 86 96" fill="none" stroke="url(#ember)" stroke-width="6" stroke-linecap="round" opacity="0.82"/>' +
        '<path d="M 96 42 Q 114 62 96 84" fill="none" stroke="#ffe18a" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>' +
        '<path d="M 22 30 Q 54 18 82 28 L 76 82 Q 52 108 26 84 Z" fill="url(#cobalt)" stroke="url(#steel)" stroke-width="5.4"/>' +
        '<path d="M 30 38 Q 52 28 74 36 L 70 78 Q 52 98 32 78 Z" fill="none" stroke="#0f1824" stroke-width="2"/>' +
        '<path d="M 52 34 V 90 M 32 58 H 72" stroke="url(#bronze)" stroke-width="4"/>' +
        '<circle cx="52" cy="58" r="11" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.8"/>' +
        '<circle cx="52" cy="58" r="4" fill="url(#gold)"/>',
        '#d4943a', 'bg-gold'
      ));
    }
    if (skillKey === 'reload') {
      return svgToDataUrl(medalFrame(
        '<path d="M 94 48 A 34 34 0 1 0 94 80" fill="none" stroke="url(#cobalt)" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M 94 48 A 34 34 0 1 0 94 80" fill="none" stroke="#a6d4f5" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>' +
        '<polygon points="82,34 106,50 80,58" fill="url(#silver)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<circle cx="64" cy="64" r="12" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.6"/>' +
        '<circle cx="64" cy="64" r="4.5" fill="#2b1e0e"/>',
        '#6ba3c9', 'bg-cobalt'
      ));
    }
    if (skillKey === 'recover') {
      return svgToDataUrl(medalFrame(
        '<path d="M 64 26 C 50 42 36 58 36 74 C 36 90 48 102 64 102 C 80 102 92 90 92 74 C 92 58 78 42 64 26 Z" fill="url(#cobalt)" stroke="url(#silver)" stroke-width="3.2"/>' +
        '<path d="M 28 56 Q 62 38 98 56" fill="none" stroke="#9beae2" stroke-width="5" stroke-linecap="round" opacity="0.88"/>' +
        '<path d="M 36 76 Q 64 60 94 76" fill="none" stroke="#72d1c8" stroke-width="4.2" stroke-linecap="round" opacity="0.82"/>',
        '#5fb5ad', 'bg-cobalt'
      ));
    }
    if (skillKey === 'footwork' || skillKey === 'footwork_step') {
      return svgToDataUrl(medalFrame(
        '<path d="M 30 88 L 46 34 L 64 38 L 56 72 L 88 76 L 90 94 L 28 94 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3.4"/>' +
        '<path d="M 44 48 H 60 M 40 62 H 56" stroke="url(#gold)" stroke-width="2.6"/>' +
        '<path d="M 70 46 Q 94 40 104 58" fill="none" stroke="#8ad0f5" stroke-width="5" stroke-linecap="round"/>' +
        '<polygon points="96,50 112,60 92,66" fill="url(#silver)" stroke="' + outline + '" stroke-width="2"/>',
        '#64a2d4', 'bg-cobalt'
      ));
    }
    if (skillKey === 'rotation_swap' || skillKey === 'rotation') {
      return svgToDataUrl(medalFrame(
        '<path d="M 32 48 Q 64 16 96 48" fill="none" stroke="url(#gold)" stroke-width="7" stroke-linecap="round"/>' +
        '<polygon points="86,34 106,50 82,56" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<path d="M 96 80 Q 64 112 32 80" fill="none" stroke="url(#cobalt)" stroke-width="7" stroke-linecap="round"/>' +
        '<polygon points="42,94 22,78 46,72" fill="#9cd4ff" stroke="' + outline + '" stroke-width="2.4"/>',
        '#c4a24c', 'bg-gold'
      ));
    }

    // Унікальні класові здібності
    if (skillKey === 'claw_swipe') {
      return svgToDataUrl(medalFrame(
        '<path d="M 22 30 Q 60 54 96 98" fill="none" stroke="url(#crimson)" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M 42 20 Q 76 46 108 82" fill="none" stroke="url(#crimson)" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M 18 56 Q 48 78 76 106" fill="none" stroke="url(#crimson)" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M 24 30 Q 60 54 94 96 M 44 21 Q 76 46 106 80" fill="none" stroke="#ffaea0" stroke-width="2" stroke-linecap="round" opacity="0.65"/>',
        '#c43838', 'bg-crimson'
      ));
    }
    if (skillKey === 'throat_bite' || skillKey === 'vampire_bite') {
      return svgToDataUrl(medalFrame(
        '<path d="M 32 24 L 46 82 L 58 32 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 70 32 L 82 82 L 96 24 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 52 24 L 58 46 L 64 26 L 70 46 L 76 24" fill="url(#bone)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<path d="M 64 66 C 54 80 52 96 64 106 C 76 96 74 80 64 66 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<path d="M 60 80 C 59 88 61 94 64 98" fill="none" stroke="#ff9c9c" stroke-width="2" stroke-linecap="round" opacity="0.6"/>',
        '#b82838', 'bg-crimson'
      ));
    }
    if (skillKey === 'predator_leap' || skillKey === 'wolf_frenzy_charge') {
      return svgToDataUrl(medalFrame(
        '<path d="M 20 96 C 36 38 66 24 104 42" fill="none" stroke="url(#ember)" stroke-width="7" stroke-dasharray="10 6" stroke-linecap="round"/>' +
        '<path d="M 62 42 L 82 24 L 106 38 L 94 68 L 76 58 L 62 72 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<circle cx="88" cy="42" r="3.5" fill="#ffcf44"/>' +
        '<path d="M 26 98 L 44 82 L 38 102 Z" fill="url(#crimson)"/>',
        '#d47a32', 'bg-ember'
      ));
    }
    if (skillKey === 'beast_fury' || skillKey === 'war_cry') {
      var bgW = skillKey === 'beast_fury' ? 'bg-crimson' : 'bg-cobalt';
      return svgToDataUrl(medalFrame(
        '<circle cx="64" cy="64" r="40" fill="none" stroke="' + (skillKey === 'beast_fury' ? '#d94832' : '#7ea8d4') + '" stroke-width="3" stroke-dasharray="8 5" opacity="0.7"/>' +
        '<path d="M 36 82 L 40 34 L 54 48 H 74 L 88 34 L 92 82 L 64 100 Z" fill="url(#darkiron)" stroke="url(#bronze)" stroke-width="3.4"/>' +
        '<polygon points="48,58 58,63 46,65" fill="#ffd24c"/><polygon points="80,58 70,63 82,65" fill="#ffd24c"/>' +
        '<path d="M 50 78 L 56 88 L 64 80 L 72 88 L 78 78" fill="none" stroke="url(#bone)" stroke-width="3"/>',
        '#c96f38', bgW
      ));
    }
    if (skillKey === 'raise_corpse') {
      return svgToDataUrl(medalFrame(
        '<circle cx="64" cy="58" r="34" fill="url(#necro)" opacity="0.22"/>' +
        '<path d="M 18 96 Q 64 84 110 96 L 106 108 H 22 Z" fill="#2c221b" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 50 96 L 48 54 L 36 38 M 64 96 L 64 30 M 78 96 L 80 54 L 92 36 M 48 64 L 78 60" fill="none" stroke="url(#bone)" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="36" cy="36" r="4" fill="#82f2b0"/><circle cx="64" cy="28" r="4.5" fill="#82f2b0"/><circle cx="92" cy="34" r="4" fill="#82f2b0"/>',
        '#4eb878', 'bg-necro'
      ));
    }
    if (skillKey === 'dark_transfusion') {
      return svgToDataUrl(medalFrame(
        '<path d="M 34 86 C 54 64 70 52 94 40" fill="none" stroke="url(#coven)" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="34" cy="86" r="16" fill="url(#necro)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<circle cx="94" cy="40" r="18" fill="url(#crimson)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<circle cx="30" cy="82" r="4" fill="#d8ffe6" opacity="0.65"/>' +
        '<circle cx="89" cy="35" r="4.5" fill="#ffb8b8" opacity="0.55"/>',
        '#9c52c8', 'bg-coven'
      ));
    }
    if (skillKey === 'soul_drain') {
      return svgToDataUrl(medalFrame(
        '<path d="M 22 100 Q 52 72 96 28" fill="none" stroke="url(#necro)" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M 22 100 Q 52 72 96 28" fill="none" stroke="#d8ffe6" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M 76 26 C 84 18 100 18 106 28 C 106 42 96 48 86 44 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="92" cy="32" r="3" fill="#122e1d"/>',
        '#42b876', 'bg-necro'
      ));
    }
    if (skillKey === 'bat_swarm') {
      return svgToDataUrl(medalFrame(
        '<path d="M 20 46 Q 38 26 52 44 L 58 36 L 64 44 Q 78 26 96 46 Q 78 52 64 62 Q 50 52 20 46 Z" fill="url(#darkiron)" stroke="#d94252" stroke-width="2.4"/>' +
        '<path d="M 40 78 Q 58 58 72 76 L 78 68 L 84 76 Q 98 58 114 78 Q 96 84 82 94 Q 68 84 40 78 Z" fill="#1b1521" stroke="#d94252" stroke-width="2.4"/>' +
        '<circle cx="54" cy="46" r="2.2" fill="#ff4858"/><circle cx="62" cy="46" r="2.2" fill="#ff4858"/>',
        '#8c3c68', 'bg-crimson'
      ));
    }
    if (skillKey === 'hypnotic_gaze') {
      return svgToDataUrl(medalFrame(
        '<path d="M 18 64 Q 64 24 110 64 Q 64 104 18 64 Z" fill="#240d14" stroke="url(#crimson)" stroke-width="4"/>' +
        '<circle cx="64" cy="64" r="19" fill="url(#crimson)" stroke="' + outline + '" stroke-width="2.4"/>' +
        '<ellipse cx="64" cy="64" rx="5.5" ry="15" fill="#0d0507"/>' +
        '<circle cx="58" cy="58" r="3" fill="#ffcccc" opacity="0.78"/>',
        '#c23c58', 'bg-crimson'
      ));
    }
    if (skillKey === 'witch_charm') {
      // Темно-фентезійне Відьомське Око Чару з рогами півмісяця й рунічними променями
      return svgToDataUrl(medalFrame(
        '<path d="M 32 32 A 38 38 0 1 0 96 32 A 28 28 0 1 1 32 32 Z" fill="url(#bronze)" stroke="' + outline + '" stroke-width="2.6" opacity="0.88"/>' +
        '<path d="M 64 16 V 26 M 64 102 V 112 M 16 64 H 26 M 102 64 H 112" stroke="#c88cf5" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>' +
        '<path d="M 24 64 Q 64 30 104 64 Q 64 98 24 64 Z" fill="#20102e" stroke="url(#coven)" stroke-width="3.6"/>' +
        '<circle cx="64" cy="64" r="16" fill="url(#coven)" stroke="' + outline + '" stroke-width="2.2"/>' +
        '<ellipse cx="64" cy="64" rx="4.5" ry="13" fill="#12071c"/>' +
        '<circle cx="59" cy="58" r="3" fill="#f7e8ff" opacity="0.88"/>',
        '#a562d4', 'bg-coven'
      ));
    }
    if (skillKey === 'curse_fragility') {
      // Розколотий прокляттям кований нагрудник із сяючою аметистовою тріщиною та уламками
      return svgToDataUrl(medalFrame(
        '<path d="M 28 28 L 58 24 L 50 56 L 62 72 L 46 102 L 32 82 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 68 24 L 100 28 L 96 82 L 74 104 L 68 72 L 58 56 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.2"/>' +
        '<path d="M 63 20 L 53 56 L 67 72 L 57 108" fill="none" stroke="#e4a8ff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>' +
        '<path d="M 63 20 L 53 56 L 67 72 L 57 108" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>' +
        '<polygon points="36,46 42,42 44,50" fill="#d894ff"/><polygon points="86,62 94,58 92,68" fill="#d894ff"/>',
        '#a562d4', 'bg-coven'
      ));
    }
    if (skillKey === 'create_mire') {
      // Похмура затягуюча трясовина: темне болото, очерет, отруйні пари й кістяна рука, що тягне вниз
      return svgToDataUrl(medalFrame(
        '<ellipse cx="64" cy="88" rx="46" ry="20" fill="#1c2e19" stroke="url(#mire)" stroke-width="3.2"/>' +
        '<ellipse cx="64" cy="88" rx="31" ry="12" fill="url(#mire)" opacity="0.85"/>' +
        '<path d="M 30 82 Q 24 54 34 36 M 98 82 Q 104 56 92 38" fill="none" stroke="#5c7d42" stroke-width="3.5" stroke-linecap="round"/>' +
        '<path d="M 52 86 L 50 52 L 42 40 M 62 86 L 62 34 M 72 86 L 74 48 L 84 40" fill="none" stroke="url(#bone)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="42" cy="88" r="4.5" fill="#b4e070" stroke="#182b14" stroke-width="1.5"/>' +
        '<circle cx="82" cy="90" r="5.5" fill="#b4e070" stroke="#182b14" stroke-width="1.5"/>' +
        '<path d="M 48 28 Q 54 20 48 14 M 78 28 Q 84 20 78 14" fill="none" stroke="#96cf68" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>',
        '#5d9448', 'bg-mire'
      ));
    }
    if (skillKey === 'consecrated_strike' || skillKey === 'silver_bolt_snap') {
      return svgToDataUrl(medalFrame(
        '<path d="M 64 16 L 72 48 L 104 54 L 72 60 L 64 112 L 56 60 L 24 54 L 56 48 Z" fill="url(#silver)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="64" cy="54" r="10" fill="url(#gold)" stroke="' + outline + '" stroke-width="2.2"/>' +
        '<circle cx="64" cy="54" r="4" fill="#fffbe6"/>',
        '#a8c4e0', 'bg-cobalt'
      ));
    }
    if (skillKey === 'iron_chain') {
      return svgToDataUrl(medalFrame(
        '<rect x="22" y="54" width="32" height="20" rx="9" fill="none" stroke="url(#steel)" stroke-width="6.5" transform="rotate(-38 38 64)"/>' +
        '<rect x="48" y="54" width="32" height="20" rx="9" fill="none" stroke="url(#darkiron)" stroke-width="6.5" transform="rotate(-38 64 64)"/>' +
        '<rect x="48" y="54" width="32" height="20" rx="9" fill="none" stroke="url(#steel)" stroke-width="3" transform="rotate(-38 64 64)"/>' +
        '<rect x="74" y="54" width="32" height="20" rx="9" fill="none" stroke="url(#steel)" stroke-width="6.5" transform="rotate(-38 90 64)"/>',
        '#889eb5', 'bg-steel'
      ));
    }
    if (skillKey === 'hellfire_cleave' || skillKey === 'dread_aura') {
      return svgToDataUrl(medalFrame(
        skillKey === 'hellfire_cleave'
          ? '<path d="M 20 96 C 36 30 74 18 106 32" fill="none" stroke="url(#ember)" stroke-width="14" stroke-linecap="round"/>' +
            '<path d="M 30 96 L 94 24 L 104 34 L 40 106 Z" fill="url(#darkiron)" stroke="url(#ember)" stroke-width="3"/>' +
            '<line x1="40" y1="92" x2="94" y2="32" stroke="#ffe07a" stroke-width="2"/>'
          : '<circle cx="64" cy="64" r="36" fill="none" stroke="url(#ember)" stroke-width="4" stroke-dasharray="10 6"/>' +
            '<path d="M 42 78 L 42 42 L 64 30 L 86 42 L 86 78 L 64 94 Z" fill="url(#darkiron)" stroke="url(#ember)" stroke-width="3.2"/>' +
            '<polygon points="50,56 60,60 50,64" fill="#ff9438"/><polygon points="78,56 68,60 78,64" fill="#ff9438"/>',
        '#d44828', 'bg-ember'
      ));
    }
    if (skillKey === 'root_snare' || skillKey === 'bark_shield' || skillKey === 'thorn_volley') {
      return svgToDataUrl(medalFrame(
        skillKey === 'bark_shield'
          ? '<path d="M 30 26 Q 64 18 98 26 L 90 82 Q 64 108 38 82 Z" fill="url(#wood)" stroke="url(#mire)" stroke-width="5"/>' +
            '<path d="M 48 40 L 64 56 L 80 40 M 46 66 Q 64 76 82 66" fill="none" stroke="#9ee884" stroke-width="3.6" stroke-linecap="round"/>'
          : (skillKey === 'thorn_volley'
            ? '<polygon points="22,90 52,32 56,56" fill="url(#mire)" stroke="' + outline + '" stroke-width="2.8"/>' +
              '<polygon points="56,96 64,20 72,96" fill="url(#mire)" stroke="' + outline + '" stroke-width="2.8"/>' +
              '<polygon points="72,56 106,32 82,90" fill="url(#mire)" stroke="' + outline + '" stroke-width="2.8"/>'
            : '<path d="M 24 96 Q 48 44 98 34 M 30 36 Q 64 70 100 92 M 58 22 Q 70 64 50 104" fill="none" stroke="url(#wood)" stroke-width="8" stroke-linecap="round"/>' +
              '<path d="M 24 96 Q 48 44 98 34 M 30 36 Q 64 70 100 92" fill="none" stroke="#8ad468" stroke-width="2.5" stroke-linecap="round"/>'),
        '#569448', 'bg-mire'
      ));
    }
    if (skillKey === 'rage_injection' || skillKey === 'plague_bomb' || skillKey === 'field_surgery') {
      if (skillKey === 'field_surgery') {
        return svgToDataUrl(medalFrame(
          '<rect x="53" y="24" width="22" height="80" rx="4" fill="url(#necro)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<rect x="24" y="53" width="80" height="22" rx="4" fill="url(#necro)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<rect x="57" y="28" width="14" height="72" rx="2" fill="none" stroke="#d8ffe6" stroke-width="1.5" opacity="0.55"/>',
          '#4ea870', 'bg-necro'
        ));
      }
      var flaskGrad = skillKey === 'rage_injection' ? 'url(#ember)' : 'url(#necro)';
      var flaskBg = skillKey === 'rage_injection' ? 'bg-ember' : 'bg-necro';
      var flaskRim = skillKey === 'rage_injection' ? '#d97c34' : '#4eb878';
      return svgToDataUrl(medalFrame(
        '<rect x="55" y="22" width="18" height="18" rx="3" fill="url(#bronze)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="64" cy="74" r="30" fill="#1d1a18" stroke="' + outline + '" stroke-width="3.6"/>' +
        '<path d="M 38 72 Q 64 64 90 72 A 26 26 0 1 1 38 72 Z" fill="' + flaskGrad + '"/>' +
        '<circle cx="54" cy="64" r="6" fill="#ffffff" opacity="0.32"/>',
        flaskRim, flaskBg
      ));
    }

    return svgToDataUrl(medalFrame(
      '<path d="M 20 94 Q 62 24 106 34" fill="none" stroke="#dce7f2" stroke-width="8" stroke-linecap="round" opacity="0.45"/>' +
      '<path d="M 34 94 L 94 28 L 102 36 L 42 102 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.4"/>' +
      '<path d="M 26 78 L 48 100" stroke="url(#gold)" stroke-width="7" stroke-linecap="round"/>',
      '#b5904e', 'bg-steel'
    ));
  }

  function renderPerkSvg(perkKey) {
    var outline = '#0e0a08';
    var inner = '';
    if (perkKey === 'perk_colossus') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-crimson)" stroke="#a85042" stroke-width="4"/>' +
        '<path d="M 30 42 L 64 24 L 98 42 L 90 100 L 38 100 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 64 52 C 56 42 42 48 44 62 C 46 74 64 86 64 86 C 64 86 82 74 84 62 C 86 48 72 42 64 52 Z" fill="url(#crimson)" stroke="#f5ba8c" stroke-width="2"/>';
    } else if (perkKey === 'perk_dodge') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-cobalt)" stroke="#6290c4" stroke-width="4"/>' +
        '<path d="M 20 86 Q 52 54 90 44" fill="none" stroke="#8cbbe8" stroke-width="5" stroke-dasharray="10 6"/>' +
        '<path d="M 48 98 L 62 46 Q 68 32 82 36 L 74 62 L 92 98 Z" fill="url(#darkiron)" stroke="#d8e6f5" stroke-width="3"/>' +
        '<line x1="26" y1="30" x2="102" y2="86" stroke="url(#steel)" stroke-width="6" stroke-linecap="round"/>';
    } else if (perkKey === 'perk_berserk') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-ember)" stroke="#d44a38" stroke-width="4"/>' +
        '<path d="M 32 94 Q 24 52 46 28 Q 64 52 72 22 Q 102 48 94 94 Z" fill="url(#ember)" opacity="0.88"/>' +
        '<path d="M 42 94 L 46 42 Q 64 30 82 42 L 86 94 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="54" cy="60" r="4" fill="#ffcf54"/><circle cx="74" cy="60" r="4" fill="#ffcf54"/>';
    } else if (perkKey === 'perk_leader') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-gold)" stroke="#d4af37" stroke-width="4"/>' +
        '<line x1="28" y1="98" x2="100" y2="32" stroke="url(#steel)" stroke-width="6"/>' +
        '<line x1="100" y1="98" x2="28" y2="32" stroke="url(#steel)" stroke-width="6"/>' +
        '<path d="M 30 78 L 24 40 L 48 56 L 64 30 L 80 56 L 104 40 L 98 78 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="3.5"/>';
    } else if (perkKey === 'perk_student') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-leather)" stroke="#b89254" stroke-width="4"/>' +
        '<rect x="30" y="34" width="54" height="62" rx="6" fill="url(#bone)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<line x1="40" y1="48" x2="72" y2="48" stroke="#5a432a" stroke-width="3"/>' +
        '<line x1="40" y1="60" x2="74" y2="60" stroke="#5a432a" stroke-width="3"/>' +
        '<line x1="40" y1="72" x2="66" y2="72" stroke="#5a432a" stroke-width="3"/>' +
        '<path d="M 64 88 L 104 28 L 96 54 Z" fill="#f2ead8" stroke="' + outline + '" stroke-width="2.5"/>';
    } else if (perkKey === 'perk_shield') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-cobalt)" stroke="#7c98b6" stroke-width="4"/>' +
        '<path d="M 32 28 L 96 28 L 96 76 Q 64 108 32 76 Z" fill="url(#cobalt)" stroke="url(#steel)" stroke-width="6"/>' +
        '<path d="M 64 34 L 64 96 M 40 58 L 88 58" stroke="url(#gold)" stroke-width="7"/>';
    } else if (perkKey === 'perk_archer') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-mire)" stroke="#7ca658" stroke-width="4"/>' +
        '<path d="M 22 50 Q 64 20 106 50 Q 64 80 22 50 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="64" cy="50" r="11" fill="url(#crimson)"/><circle cx="64" cy="50" r="5" fill="#120e0c"/>' +
        '<line x1="24" y1="90" x2="96" y2="90" stroke="url(#wood)" stroke-width="5"/>' +
        '<polygon points="94,82 112,90 94,98" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>';
    } else if (perkKey === 'perk_armor') {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-steel)" stroke="#9ea6b3" stroke-width="4"/>' +
        '<path d="M 26 76 L 102 76 L 92 98 L 36 98 Z" fill="url(#darkiron)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 34 34 L 52 26 L 76 26 L 94 34 L 84 74 L 44 74 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="88" cy="40" r="4" fill="#ffbe55"/><circle cx="96" cy="52" r="3" fill="#ff8a48"/>';
    } else {
      inner = '<circle cx="64" cy="64" r="58" fill="url(#bg-coven)" stroke="#8a6eb5" stroke-width="4"/>' +
        '<path d="M 38 56 Q 38 26 64 26 Q 90 26 90 56 Q 90 74 78 80 L 76 96 L 52 96 L 50 80 Q 38 74 38 56 Z" fill="url(#bone)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="53" cy="56" r="7" fill="#18121c"/><circle cx="75" cy="56" r="7" fill="#18121c"/>' +
        '<circle cx="53" cy="56" r="2.5" fill="#7ce89e"/><circle cx="75" cy="56" r="2.5" fill="#7ce89e"/>';
    }
    return svgToDataUrl('<g filter="url(#ds)">' + inner + '</g>');
  }

  function renderMapMiniSvg(key) {
    var outline = '#120e0c';
    if (key === 'loc_capital') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="3" stroke-linejoin="round">' +
          '<rect x="16" y="66" width="96" height="44" fill="#5e5a63"/>' +
          '<rect x="20" y="34" width="22" height="76" fill="#736e7a"/><polygon points="18,34 31,14 44,34" fill="#324e73"/>' +
          '<rect x="86" y="34" width="22" height="76" fill="#736e7a"/><polygon points="84,34 97,14 110,34" fill="#324e73"/>' +
          '<rect x="44" y="24" width="40" height="86" fill="#88828e"/><path d="M 44 26 Q 64 4 84 26 Z" fill="url(#gold)"/>' +
          '<path d="M 52 110 L 52 82 Q 64 72 76 82 L 76 110 Z" fill="#1e1512"/>' +
        '</g>'
      );
    }
    if (key === 'loc_castle') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="3.2" stroke-linejoin="round">' +
          '<rect x="24" y="56" width="80" height="52" fill="#5d5861"/>' +
          '<rect x="20" y="42" width="18" height="66" fill="#726c78"/><rect x="90" y="42" width="18" height="66" fill="#726c78"/>' +
          '<rect x="46" y="28" width="36" height="80" fill="#837c88"/>' +
          '<path d="M 46 28 L 54 28 L 54 22 L 62 22 L 62 28 L 68 28 L 68 22 L 76 22 L 76 28 L 82 28" fill="none" stroke="' + outline + '" stroke-width="3"/>' +
          '<path d="M 56 108 L 56 84 Q 64 76 72 84 L 72 108 Z" fill="#1e1512"/>' +
        '</g>'
      );
    }
    if (key === 'loc_village') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="3" stroke-linejoin="round">' +
          '<rect x="18" y="68" width="36" height="32" fill="#68523c"/><polygon points="12,70 36,44 60,70" fill="#a1824f"/>' +
          '<rect x="64" y="58" width="44" height="42" fill="#755c42"/><polygon points="58,60 86,32 114,60" fill="#b39157"/>' +
          '<rect x="44" y="76" width="36" height="28" fill="#5c4734"/><polygon points="38,78 62,54 86,78" fill="#997947"/>' +
          '<rect x="57" y="88" width="10" height="16" fill="#241810"/>' +
        '</g>'
      );
    }
    return svgToDataUrl(
      '<g stroke="' + outline + '" stroke-width="3.2" stroke-linejoin="round">' +
        '<rect x="34" y="54" width="64" height="34" fill="url(#wood)"/>' +
        '<path d="M 36 54 Q 66 20 96 54 Z" fill="#d9cbb0"/>' +
        '<circle cx="46" cy="92" r="14" fill="#3a2514" stroke="#8a6842" stroke-width="4"/>' +
        '<circle cx="86" cy="92" r="14" fill="#3a2514" stroke="#8a6842" stroke-width="4"/>' +
      '</g>'
    );
  }

  function getItemIconDataURL(itemId) {
    var it = itemId && DG.Data && DG.Data.ITEMS[itemId];
    if (!it) return '';
    var key = 'item_' + it.id;
    if (!svgCache[key]) {
      svgCache[key] = renderEquipmentSvg(it.visual || it.slot, it.tier || 1, it.id, it.consumableKind);
    }
    return svgCache[key];
  }

  function getSkillIconDataURL(skillKey, weaponVisual) {
    var key = 'skill_' + skillKey + '_' + (weaponVisual || 'sword');
    if (!svgCache[key]) {
      svgCache[key] = renderSkillSvg(skillKey, weaponVisual);
    }
    return svgCache[key];
  }

  function getPerkIconDataURL(perkKey) {
    var key = 'perk_' + perkKey;
    if (!svgCache[key]) {
      svgCache[key] = renderPerkSvg(perkKey);
    }
    return svgCache[key];
  }

  function getMapSpriteDataURL(mapKey) {
    var key = 'map_' + mapKey;
    if (!svgCache[key]) {
      svgCache[key] = renderMapMiniSvg(mapKey);
    }
    return svgCache[key];
  }

  function getFallbackImage(mapKey) {
    if (typeof Image === 'undefined') return null;
    if (!imgCache[mapKey]) {
      var img = new Image();
      img.onload = function () {
        for (var i = 0; i < onLoadHooks.length; i++) {
          try { onLoadHooks[i](mapKey); } catch (_e) {}
        }
      };
      img.src = getMapSpriteDataURL(mapKey);
      imgCache[mapKey] = img;
    }
    var entry = imgCache[mapKey];
    if (entry && entry.complete && (entry.naturalWidth === undefined || entry.naturalWidth > 0)) {
      return entry;
    }
    return null;
  }

  function renderItemIcon(targetCanvas, itemId) {
    if (!targetCanvas || !itemId) return;
    var url = getItemIconDataURL(itemId);
    if (!url || typeof Image === 'undefined') return;
    var img = new Image();
    img.onload = function () {
      var ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(img, 0, 0, targetCanvas.width, targetCanvas.height);
    };
    img.src = url;
  }

  DG.ItemIcons = {
    getItemIconDataURL: getItemIconDataURL,
    getSkillIconDataURL: getSkillIconDataURL,
    getPerkIconDataURL: getPerkIconDataURL,
    getMapSpriteDataURL: getMapSpriteDataURL,
    getFallbackImage: getFallbackImage,
    onLoad: function (cb) { if (typeof cb === 'function') onLoadHooks.push(cb); },
    renderItemIcon: renderItemIcon
  };
})(window.DG = window.DG || {});
