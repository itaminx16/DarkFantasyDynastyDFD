(function (DG) {
  'use strict';

  var svgCache = {};
  var imgCache = {};
  var onLoadHooks = [];

  function svgToDataUrl(inner, bgDefs) {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">' +
      '<defs>' +
      '<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#dfe6ee"/><stop offset="48%" stop-color="#8c96a4"/><stop offset="100%" stop-color="#484e58"/></linearGradient>' +
      '<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5da7d"/><stop offset="55%" stop-color="#c99c3c"/><stop offset="100%" stop-color="#6e4e18"/></linearGradient>' +
      '<linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#8a5e36"/><stop offset="100%" stop-color="#452b14"/></linearGradient>' +
      '<linearGradient id="leather" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7d5939"/><stop offset="100%" stop-color="#3c2614"/></linearGradient>' +
      '<linearGradient id="crimson" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d44238"/><stop offset="100%" stop-color="#5e1414"/></linearGradient>' +
      (bgDefs || '') +
      '</defs>' +
      inner +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function medalFrame(bgInner, accentColor) {
    return '<rect width="128" height="128" rx="14" fill="#17120e"/>' +
      '<rect x="3" y="3" width="122" height="122" rx="12" fill="none" stroke="' + (accentColor || '#6e5534') + '" stroke-width="3"/>' +
      bgInner;
  }

  function renderEquipmentSvg(visual, tier) {
    var outline = '#120e0c';
    var hi = tier >= 3 ? '#f4d97c' : (tier >= 2 ? '#c4cdd9' : '#8b929c');

    if (visual === 'sword' || visual === 'greatsword') {
      var longB = visual === 'greatsword';
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
          '<path d="M ' + (longB ? '106 16 L 114 14 L 112 22 L 48 86 L 42 80 Z' : '100 22 L 108 20 L 106 28 L 50 84 L 44 78 Z') + '" fill="url(#steel)"/>' +
          '<path d="M 48 82 L 104 26" stroke="#eef4fa" stroke-width="1.6" opacity="0.7"/>' +
          '<path d="M 32 70 L 58 96 L 54 100 L 28 74 Z" fill="url(#gold)"/>' +
          '<path d="M 42 84 L 24 102 L 28 106 L 46 88 Z" fill="url(#leather)"/>' +
          '<circle cx="22" cy="106" r="7" fill="url(#gold)"/>' +
        '</g>'
      );
    }
    if (visual === 'axe') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 24 108 L 92 26 L 98 31 L 30 113 Z" fill="url(#wood)"/>' +
          '<path d="M 76 28 Q 108 16 112 58 Q 88 68 72 48 Z" fill="url(#steel)"/>' +
          '<path d="M 103 28 Q 112 42 108 57" stroke="#f0f6fc" stroke-width="2" fill="none"/>' +
          '<circle cx="26" cy="110" r="5" fill="url(#gold)"/>' +
        '</g>'
      );
    }
    if (visual === 'spear') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 18 110 L 88 40 L 92 44 L 22 114 Z" fill="url(#wood)"/>' +
          '<path d="M 80 40 L 112 16 L 96 52 L 86 48 Z" fill="url(#steel)"/>' +
          '<rect x="78" y="42" width="10" height="8" rx="2" transform="rotate(-45 83 46)" fill="url(#gold)"/>' +
        '</g>'
      );
    }
    if (visual === 'hammer') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 24 108 L 88 34 L 94 39 L 30 113 Z" fill="url(#wood)"/>' +
          '<path d="M 64 24 L 96 52 L 108 38 L 76 10 Z" fill="url(#steel)"/>' +
          '<path d="M 96 52 L 110 42 L 102 60 Z" fill="url(#gold)"/>' +
          '<path d="M 72 16 L 60 30 L 54 14 Z" fill="url(#steel)"/>' +
        '</g>'
      );
    }
    if (visual === 'bow') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' +
          '<path d="M 52 16 C 98 30 98 98 52 112" fill="none" stroke="url(#wood)" stroke-width="9"/>' +
          '<line x1="52" y1="16" x2="52" y2="112" stroke="#d8ccb4" stroke-width="2.2"/>' +
          '<line x1="28" y1="64" x2="104" y2="64" stroke="url(#wood)" stroke-width="3.5"/>' +
          '<polygon points="104,57 118,64 104,71" fill="url(#steel)"/>' +
          '<path d="M 24 60 L 36 60 L 32 64 L 36 68 L 24 68 Z" fill="#b83838"/>' +
        '</g>'
      );
    }
    if (visual === 'crossbow') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 20 88 L 92 42 L 98 50 L 28 98 Z" fill="url(#wood)"/>' +
          '<path d="M 54 22 Q 94 42 104 82" fill="none" stroke="url(#steel)" stroke-width="7"/>' +
          '<line x1="54" y1="22" x2="104" y2="82" stroke="#dfd4ba" stroke-width="2"/>' +
          '<line x1="48" y1="72" x2="108" y2="32" stroke="#d8c390" stroke-width="3"/>' +
        '</g>'
      );
    }
    if (visual === 'handgonne') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 18 92 L 56 68 L 62 78 L 26 104 Z" fill="url(#wood)"/>' +
          '<path d="M 48 64 L 106 28 L 114 40 L 56 76 Z" fill="url(#steel)"/>' +
          '<circle cx="109" cy="34" r="6" fill="#f08230"/>' +
          '<circle cx="109" cy="34" r="3" fill="#ffe28a"/>' +
        '</g>'
      );
    }
    if (visual === 'banner') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="3.6" stroke-linejoin="round">' +
          '<line x1="34" y1="16" x2="34" y2="114" stroke="url(#wood)" stroke-width="7" stroke-linecap="round"/>' +
          '<polygon points="34,12 28,22 40,22" fill="url(#gold)"/>' +
          '<path d="M 38 22 L 106 32 L 94 54 L 106 76 L 38 72 Z" fill="url(#crimson)"/>' +
          '<polygon points="68,36 78,48 68,62 58,48" fill="url(#gold)"/>' +
          '<line x1="34" y1="22" x2="106" y2="32" stroke="url(#gold)" stroke-width="3"/>' +
        '</g>'
      );
    }
    if (visual === 'buckler' || visual === 'kite' || visual === 'tower') {
      var shape = visual === 'buckler'
        ? '<circle cx="64" cy="64" r="44" fill="url(#crimson)"/><circle cx="64" cy="64" r="44" fill="none" stroke="url(#steel)" stroke-width="8"/><circle cx="64" cy="64" r="14" fill="url(#steel)"/>'
        : (visual === 'tower'
          ? '<path d="M 26 18 L 102 18 L 102 82 Q 64 118 26 82 Z" fill="url(#crimson)" stroke="url(#steel)" stroke-width="8"/><path d="M 64 26 L 64 102 M 34 56 L 94 56" stroke="url(#gold)" stroke-width="7"/>'
          : '<path d="M 28 24 Q 64 14 100 24 L 92 74 Q 64 114 36 74 Z" fill="#2b4a6e" stroke="url(#steel)" stroke-width="7"/><path d="M 64 32 L 76 56 L 64 84 L 52 56 Z" fill="url(#gold)"/>');
      return svgToDataUrl('<g stroke="' + outline + '" stroke-width="3.5" stroke-linejoin="round">' + shape + '</g>');
    }
    if (visual === 'cap' || visual === 'kettle' || visual === 'greathelm') {
      var helmSvg = visual === 'cap'
        ? '<path d="M 32 76 Q 34 30 64 28 Q 94 30 96 76 Q 64 88 32 76 Z" fill="url(#leather)"/><path d="M 28 72 Q 64 86 100 72 L 98 86 Q 64 98 30 86 Z" fill="#4f3722"/>'
        : (visual === 'kettle'
          ? '<path d="M 34 64 Q 36 24 64 22 Q 92 24 94 64 Z" fill="url(#steel)"/><ellipse cx="64" cy="68" rx="48" ry="14" fill="url(#steel)"/><line x1="64" y1="22" x2="64" y2="66" stroke="#f0f6fc" stroke-width="2.5"/>'
          : '<path d="M 34 26 Q 64 16 94 26 L 98 98 Q 64 112 30 98 Z" fill="url(#steel)"/><rect x="38" y="48" width="52" height="8" rx="2" fill="#120e0c"/><path d="M 64 22 L 64 102 M 36 52 L 92 52" stroke="url(#gold)" stroke-width="5"/>');
      return svgToDataUrl('<g stroke="' + outline + '" stroke-width="3.8" stroke-linejoin="round">' + helmSvg + '</g>');
    }
    if (visual === 'gambeson' || visual === 'leather_lamellar' || visual === 'chainmail' || visual === 'plate') {
      var fillCol = visual === 'plate' ? 'url(#steel)' : (visual === 'chainmail' ? '#626975' : (visual === 'leather_lamellar' ? '#6b4728' : 'url(#leather)'));
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="3.8" stroke-linejoin="round">' +
          '<path d="M 26 30 L 48 20 Q 64 32 80 20 L 102 30 L 112 58 L 94 66 L 90 106 Q 64 114 38 106 L 34 66 L 16 58 Z" fill="' + fillCol + '"/>' +
          (visual === 'plate'
            ? '<path d="M 64 34 L 64 104 M 38 78 Q 64 88 90 78" stroke="url(#gold)" stroke-width="3.5" fill="none"/><path d="M 20 34 Q 36 22 46 38 M 108 34 Q 92 22 82 38" stroke="#f0f6fc" stroke-width="2" fill="none"/>'
            : (visual === 'leather_lamellar'
              ? '<path d="M 40 46 H 88 M 40 60 H 88 M 40 74 H 88" stroke="#9e6d3b" stroke-width="2.6"/><rect x="38" y="82" width="52" height="10" rx="2" fill="#3a2414"/><rect x="58" y="80" width="12" height="14" rx="2" fill="url(#gold)"/>'
              : '<rect x="38" y="76" width="52" height="10" rx="2" fill="#3a2414"/><rect x="58" y="74" width="12" height="14" rx="2" fill="url(#gold)"/>')) +
          '<circle cx="44" cy="40" r="2.5" fill="' + hi + '"/><circle cx="84" cy="40" r="2.5" fill="' + hi + '"/>' +
        '</g>'
      );
    }
    if (visual === 'horn') {
      return svgToDataUrl(
        '<g stroke="' + outline + '" stroke-width="4" stroke-linejoin="round">' +
          '<path d="M 26 84 Q 58 98 98 30 L 108 38 Q 74 112 22 94 Z" fill="#dfd2b0"/>' +
          '<rect x="64" y="62" width="14" height="18" transform="rotate(-35 71 71)" fill="url(#gold)"/>' +
        '</g>'
      );
    }
    return svgToDataUrl(
      '<g stroke="' + outline + '" stroke-width="3.8" stroke-linejoin="round">' +
        '<circle cx="64" cy="30" r="10" fill="none" stroke="url(#gold)" stroke-width="5"/>' +
        '<polygon points="64,34 94,64 64,106 34,64" fill="url(#gold)"/>' +
        '<polygon points="64,46 80,64 64,90 48,64" fill="' + (visual === 'talisman' ? '#c93838' : '#3a8fc4') + '"/>' +
      '</g>'
    );
  }

  function renderSkillSvg(skillKey, weaponVisual) {
    var outline = '#120e0c';

    // Базова атака залежно від конкретної зброї у руках
    if (skillKey === 'attack') {
      var wv = weaponVisual || 'sword';
      if (wv === 'spear' || wv === 'halberd') {
        return svgToDataUrl(medalFrame(
          '<line x1="20" y1="106" x2="88" y2="38" stroke="url(#wood)" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M 78 36 L 112 16 L 94 52 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3"/>' +
          '<path d="M 30 74 L 68 36 M 52 96 L 92 56" stroke="#d8e6f2" stroke-width="2.5" stroke-dasharray="6 5" opacity="0.65"/>',
          '#a88c52'
        ));
      }
      if (wv === 'axe' || wv === 'greataxe') {
        return svgToDataUrl(medalFrame(
          '<path d="M 22 104 Q 68 18 106 34" fill="none" stroke="#e06040" stroke-width="10" stroke-linecap="round" opacity="0.5"/>' +
          '<line x1="28" y1="102" x2="90" y2="30" stroke="url(#wood)" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M 72 30 Q 108 18 110 62 Q 84 68 68 48 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>',
          '#b8583c'
        ));
      }
      if (wv === 'hammer' || wv === 'mace') {
        return svgToDataUrl(medalFrame(
          '<line x1="28" y1="102" x2="86" y2="36" stroke="url(#wood)" stroke-width="8" stroke-linecap="round"/>' +
          '<path d="M 60 22 L 96 52 L 108 38 L 72 8 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.2"/>' +
          '<circle cx="96" cy="48" r="10" fill="#f5b84c" opacity="0.4"/>',
          '#b8823c'
        ));
      }
      if (wv === 'dagger') {
        return svgToDataUrl(medalFrame(
          '<path d="M 28 96 L 46 78 L 52 84 L 34 102 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3"/>' +
          '<path d="M 46 78 L 102 22 L 90 54 L 52 84 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3"/>' +
          '<circle cx="98" cy="26" r="5" fill="#d94848"/>',
          '#8e6aa8'
        ));
      }
      if (wv === 'fists') {
        return svgToDataUrl(medalFrame(
          '<rect x="38" y="42" width="52" height="44" rx="10" fill="url(#leather)" stroke="' + outline + '" stroke-width="4"/>' +
          '<line x1="50" y1="42" x2="50" y2="62" stroke="' + outline + '" stroke-width="3"/>' +
          '<line x1="64" y1="42" x2="64" y2="62" stroke="' + outline + '" stroke-width="3"/>' +
          '<line x1="78" y1="42" x2="78" y2="62" stroke="' + outline + '" stroke-width="3"/>',
          '#9e734c'
        ));
      }
      if (wv === 'bow' || wv === 'crossbow' || wv === 'handgonne') {
        return svgToDataUrl(medalFrame(
          '<circle cx="64" cy="64" r="34" fill="none" stroke="#c8a256" stroke-width="3.5" stroke-dasharray="9 6"/>' +
          '<line x1="24" y1="90" x2="96" y2="32" stroke="url(#wood)" stroke-width="5.5" stroke-linecap="round"/>' +
          '<polygon points="86,26 106,24 100,42" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>' +
          (wv === 'handgonne' ? '<circle cx="98" cy="30" r="10" fill="#ff9438" opacity="0.8"/>' : ''),
          '#7d9c52'
        ));
      }
    }

    // Спецприйоми зброї й захисту
    if (skillKey === 'spearwall') {
      return svgToDataUrl(medalFrame(
        '<path d="M 22 44 Q 64 16 106 44" fill="none" stroke="#ffd25a" stroke-width="6" stroke-linecap="round"/>' +
        '<line x1="20" y1="108" x2="52" y2="48" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="44,48 60,24 58,54" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<line x1="48" y1="110" x2="66" y2="40" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="58,42 70,16 74,44" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<line x1="74" y1="108" x2="90" y2="48" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="82,48 98,24 96,54" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>',
        '#e5b84b'
      ));
    }
    if (skillKey === 'round_swing') {
      return svgToDataUrl(medalFrame(
        '<path d="M 28 84 A 40 40 0 1 1 94 92" fill="none" stroke="#e04838" stroke-width="11" stroke-linecap="round" opacity="0.8"/>' +
        '<polygon points="88,80 108,96 84,104" fill="#ffb868"/>' +
        '<rect x="58" y="42" width="12" height="44" rx="2" fill="url(#steel)" stroke="' + outline + '" stroke-width="3" transform="rotate(-35 64 64)"/>',
        '#c94438'
      ));
    }
    if (skillKey === 'puncture_stab') {
      return svgToDataUrl(medalFrame(
        '<path d="M 60 32 L 96 42 L 88 94 L 54 94 Z" fill="#525a66" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 18 76 L 98 44 L 88 58 L 24 84 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="88" cy="48" r="7" fill="#f04a4a"/>',
        '#a858c9'
      ));
    }
    if (skillKey === 'crush_stun') {
      return svgToDataUrl(medalFrame(
        '<path d="M 38 92 Q 38 56 64 54 Q 90 56 90 92 Z" fill="#5d6572" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 28 50 L 72 18 L 86 32 L 42 64 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<polygon points="88,24 94,36 106,36 96,44 100,56 88,48 76,56 80,44 70,36 82,36" fill="#ffd94a"/>',
        '#d99838'
      ));
    }
    if (skillKey === 'heavy_strike') {
      return svgToDataUrl(medalFrame(
        '<path d="M 18 104 Q 64 16 110 38" fill="none" stroke="#ff6e42" stroke-width="14" stroke-linecap="round" opacity="0.65"/>' +
        '<path d="M 28 98 L 96 24 L 106 34 L 38 108 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="96" cy="36" r="10" fill="#ffbe55" opacity="0.85"/>',
        '#c24234'
      ));
    }
    if (skillKey === 'aimed_shot' || (skillKey === 'attack' && (weaponVisual === 'bow' || weaponVisual === 'crossbow' || weaponVisual === 'handgonne'))) {
      return svgToDataUrl(medalFrame(
        '<circle cx="64" cy="64" r="36" fill="none" stroke="#c8a256" stroke-width="4" stroke-dasharray="10 6"/>' +
        '<line x1="22" y1="92" x2="98" y2="30" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<polygon points="88,24 108,22 102,42" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>' +
        '<circle cx="64" cy="64" r="9" fill="#e64848" stroke="#f0d48f" stroke-width="2"/>',
        '#7d9c52'
      ));
    }
    if (skillKey === 'rally_banner') {
      return svgToDataUrl(medalFrame(
        '<line x1="36" y1="22" x2="36" y2="104" stroke="url(#wood)" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M 39 24 L 98 34 L 88 52 L 98 70 L 39 66 Z" fill="url(#crimson)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<polygon points="66,36 75,47 66,58 57,47" fill="url(#gold)"/>' +
        '<path d="M 52 84 Q 76 74 96 90" fill="none" stroke="#ffdf78" stroke-width="4" stroke-linecap="round"/>',
        '#d4af37'
      ));
    }
    if (skillKey === 'shieldwall') {
      return svgToDataUrl(medalFrame(
        '<path d="M 20 34 Q 44 26 68 34 L 64 84 Q 44 108 24 84 Z" fill="#2d4c70" stroke="#9aa6b5" stroke-width="5"/>' +
        '<path d="M 58 28 Q 84 20 110 28 L 104 82 Q 84 108 62 82 Z" fill="#6b2222" stroke="url(#steel)" stroke-width="5"/>' +
        '<path d="M 84 38 L 84 88 M 68 58 L 100 58" stroke="url(#gold)" stroke-width="5"/>',
        '#698eb8'
      ));
    }
    if (skillKey === 'shield_bash') {
      return svgToDataUrl(medalFrame(
        '<path d="M 24 28 Q 56 18 86 28 L 80 82 Q 56 108 30 82 Z" fill="#2b4a6e" stroke="url(#steel)" stroke-width="5"/>' +
        '<path d="M 88 46 L 112 46 M 92 64 L 116 64 M 88 82 L 110 82" stroke="#f5be4f" stroke-width="5" stroke-linecap="round"/>',
        '#d4943a'
      ));
    }
    if (skillKey === 'reload') {
      return svgToDataUrl(medalFrame(
        '<path d="M 94 50 A 34 34 0 1 0 94 78" fill="none" stroke="#74bfe8" stroke-width="8" stroke-linecap="round"/>' +
        '<polygon points="84,36 106,52 80,58" fill="#bfe8ff"/>' +
        '<circle cx="64" cy="64" r="10" fill="url(#gold)"/>',
        '#5a9ec4'
      ));
    }
    if (skillKey === 'recover') {
      return svgToDataUrl(medalFrame(
        '<path d="M 24 52 Q 58 30 96 52" fill="none" stroke="#7ae0d6" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M 32 76 Q 64 56 102 74" fill="none" stroke="#5ec2b8" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="64" cy="96" r="8" fill="#aef5ed"/>',
        '#54aba3'
      ));
    }
    if (skillKey === 'footwork' || skillKey === 'footwork_step') {
      return svgToDataUrl(medalFrame(
        '<path d="M 28 84 L 46 34 L 62 38 L 54 74 L 84 78 L 86 92 L 26 92 Z" fill="url(#leather)" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 70 46 Q 94 42 104 60" fill="none" stroke="#78c4f0" stroke-width="5" stroke-linecap="round"/>' +
        '<polygon points="98,52 112,62 94,66" fill="#a8deff"/>',
        '#5c9cd4'
      ));
    }
    if (skillKey === 'rotation_swap' || skillKey === 'rotation') {
      return svgToDataUrl(medalFrame(
        '<path d="M 34 48 Q 64 18 94 48" fill="none" stroke="#f0c048" stroke-width="7" stroke-linecap="round"/>' +
        '<polygon points="88,36 104,50 82,56" fill="#ffe288"/>' +
        '<path d="M 94 80 Q 64 110 34 80" fill="none" stroke="#6aaee8" stroke-width="7" stroke-linecap="round"/>' +
        '<polygon points="40,92 24,78 46,72" fill="#9cd4ff"/>',
        '#c4a24c'
      ));
    }

    // Унікальні класові здібності
    if (skillKey === 'claw_swipe') {
      return svgToDataUrl(medalFrame(
        '<path d="M 24 30 Q 62 56 96 96 M 44 22 Q 74 48 106 82 M 18 54 Q 48 76 74 106" fill="none" stroke="#e63e38" stroke-width="9" stroke-linecap="round"/>',
        '#c23434'
      ));
    }
    if (skillKey === 'throat_bite' || skillKey === 'vampire_bite') {
      var fangCol = skillKey === 'vampire_bite' ? '#f5efe6' : '#e2d6bc';
      return svgToDataUrl(medalFrame(
        '<polygon points="34,26 48,78 60,34" fill="' + fangCol + '" stroke="' + outline + '" stroke-width="3"/>' +
        '<polygon points="68,34 80,78 94,26" fill="' + fangCol + '" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 64 68 C 56 80 54 96 64 104 C 74 96 72 80 64 68 Z" fill="#d92838"/>',
        '#a82434'
      ));
    }
    if (skillKey === 'predator_leap' || skillKey === 'wolf_frenzy_charge') {
      return svgToDataUrl(medalFrame(
        '<path d="M 22 92 Q 52 24 104 44" fill="none" stroke="#f09840" stroke-width="7" stroke-dasharray="10 6" stroke-linecap="round"/>' +
        '<path d="M 74 34 L 108 38 L 96 66 L 78 54 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3"/>',
        '#d47a32'
      ));
    }
    if (skillKey === 'beast_fury' || skillKey === 'war_cry') {
      return svgToDataUrl(medalFrame(
        '<circle cx="64" cy="62" r="34" fill="' + (skillKey === 'beast_fury' ? '#8c1c1c' : '#3d4c66') + '" opacity="0.8"/>' +
        '<path d="M 38 78 L 42 36 L 56 50 L 72 50 L 86 36 L 90 78 Q 64 96 38 78 Z" fill="#6b5e54" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="54" cy="60" r="4" fill="#ffcf44"/><circle cx="74" cy="60" r="4" fill="#ffcf44"/>',
        '#c46e38'
      ));
    }
    if (skillKey === 'raise_corpse') {
      return svgToDataUrl(medalFrame(
        '<rect x="20" y="92" width="88" height="14" rx="4" fill="#3a2c22"/>' +
        '<path d="M 52 94 L 52 48 L 42 32 M 64 94 L 64 36 M 76 94 L 76 48 L 86 30" fill="none" stroke="#dcd6c4" stroke-width="6" stroke-linecap="round"/>' +
        '<circle cx="64" cy="52" r="24" fill="#5ce88c" opacity="0.22"/>',
        '#55b878'
      ));
    }
    if (skillKey === 'dark_transfusion') {
      return svgToDataUrl(medalFrame(
        '<circle cx="34" cy="84" r="14" fill="#5ee08c" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="94" cy="40" r="16" fill="#d93242" stroke="' + outline + '" stroke-width="3"/>' +
        '<path d="M 44 74 Q 64 56 82 48" fill="none" stroke="#c85ce6" stroke-width="7" stroke-linecap="round"/>',
        '#9c4cc8'
      ));
    }
    if (skillKey === 'soul_drain') {
      return svgToDataUrl(medalFrame(
        '<line x1="22" y1="102" x2="96" y2="28" stroke="#4ae88c" stroke-width="8" stroke-linecap="round"/>' +
        '<polygon points="82,22 108,18 104,44" fill="#d8f5e0" stroke="' + outline + '" stroke-width="3"/>',
        '#3eb876'
      ));
    }
    if (skillKey === 'bat_swarm') {
      return svgToDataUrl(medalFrame(
        '<path d="M 24 44 Q 40 30 48 44 Q 56 30 72 44 Q 56 50 48 56 Q 40 50 24 44 Z" fill="#2c2432" stroke="#e04858" stroke-width="2"/>' +
        '<path d="M 52 74 Q 70 58 80 74 Q 90 58 108 74 Q 90 80 80 88 Q 70 80 52 74 Z" fill="#1e1824" stroke="#e04858" stroke-width="2"/>',
        '#7c3c6a'
      ));
    }
    if (skillKey === 'hypnotic_gaze') {
      return svgToDataUrl(medalFrame(
        '<path d="M 20 64 Q 64 26 108 64 Q 64 102 20 64 Z" fill="#2a1018" stroke="#d95868" stroke-width="4"/>' +
        '<circle cx="64" cy="64" r="16" fill="#e62838"/>' +
        '<circle cx="64" cy="64" r="6" fill="#12080a"/>',
        '#b83854'
      ));
    }
    if (skillKey === 'witch_charm' || skillKey === 'curse_fragility') {
      return svgToDataUrl(medalFrame(
        skillKey === 'curse_fragility'
          ? '<path d="M 32 30 L 96 30 L 88 86 L 64 102 L 40 86 Z" fill="#4f5662" stroke="' + outline + '" stroke-width="3.5"/><path d="M 52 34 L 68 62 L 54 88" fill="none" stroke="#c868ff" stroke-width="5"/>'
          : '<circle cx="64" cy="64" r="32" fill="none" stroke="#c478f5" stroke-width="5"/><circle cx="64" cy="64" r="16" fill="none" stroke="#f0a8ff" stroke-width="4"/><circle cx="64" cy="64" r="6" fill="#ffffff"/>',
        '#9c58c4'
      ));
    }
    if (skillKey === 'create_mire') {
      return svgToDataUrl(medalFrame(
        '<ellipse cx="64" cy="78" rx="42" ry="18" fill="#3a6342" stroke="#76b868" stroke-width="3"/>' +
        '<circle cx="48" cy="72" r="6" fill="#8ae070"/><circle cx="76" cy="76" r="8" fill="#8ae070"/><circle cx="64" cy="54" r="5" fill="#8ae070"/>',
        '#4c8244'
      ));
    }
    if (skillKey === 'consecrated_strike' || skillKey === 'silver_bolt_snap') {
      return svgToDataUrl(medalFrame(
        '<line x1="64" y1="18" x2="64" y2="108" stroke="#eef6ff" stroke-width="9" stroke-linecap="round"/>' +
        '<line x1="34" y1="48" x2="94" y2="48" stroke="#ffd86e" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="64" cy="48" r="10" fill="#fff6c4" opacity="0.8"/>',
        '#98bce0'
      ));
    }
    if (skillKey === 'iron_chain') {
      return svgToDataUrl(medalFrame(
        '<rect x="26" y="54" width="28" height="18" rx="8" fill="none" stroke="url(#steel)" stroke-width="6" transform="rotate(-35 40 63)"/>' +
        '<rect x="50" y="54" width="28" height="18" rx="8" fill="none" stroke="url(#steel)" stroke-width="6" transform="rotate(-35 64 63)"/>' +
        '<rect x="74" y="54" width="28" height="18" rx="8" fill="none" stroke="url(#steel)" stroke-width="6" transform="rotate(-35 88 63)"/>',
        '#7e94ad'
      ));
    }
    if (skillKey === 'hellfire_cleave' || skillKey === 'dread_aura') {
      return svgToDataUrl(medalFrame(
        skillKey === 'hellfire_cleave'
          ? '<path d="M 24 96 Q 44 26 98 30" fill="none" stroke="#ff5e28" stroke-width="14" stroke-linecap="round" opacity="0.8"/><path d="M 32 96 L 94 26 L 102 34 L 40 104 Z" fill="#2b262c" stroke="#ff9c42" stroke-width="3"/>'
          : '<circle cx="64" cy="64" r="34" fill="none" stroke="#d93828" stroke-width="6" stroke-dasharray="10 6"/><path d="M 44 74 L 44 46 L 64 36 L 84 46 L 84 74 L 64 88 Z" fill="#2c262a" stroke="#ff6e42" stroke-width="3"/>',
        '#d44228'
      ));
    }
    if (skillKey === 'root_snare' || skillKey === 'bark_shield' || skillKey === 'thorn_volley') {
      return svgToDataUrl(medalFrame(
        skillKey === 'bark_shield'
          ? '<path d="M 30 28 L 98 28 L 90 82 L 64 106 L 38 82 Z" fill="#5e4326" stroke="#6ee078" stroke-width="5"/><path d="M 48 44 L 80 44 M 50 64 L 78 64" stroke="#8cf094" stroke-width="4"/>'
          : (skillKey === 'thorn_volley'
            ? '<polygon points="24,88 52,32 56,56" fill="#70d868" stroke="' + outline + '" stroke-width="2.5"/><polygon points="56,92 64,22 72,92" fill="#70d868" stroke="' + outline + '" stroke-width="2.5"/><polygon points="74,56 104,32 82,88" fill="#70d868" stroke="' + outline + '" stroke-width="2.5"/>'
            : '<path d="M 26 96 Q 48 44 96 36 M 32 38 Q 64 70 98 92 M 58 24 Q 68 64 50 102" fill="none" stroke="#629e44" stroke-width="7" stroke-linecap="round"/>'),
        '#4c8e42'
      ));
    }
    if (skillKey === 'rage_injection' || skillKey === 'plague_bomb' || skillKey === 'field_surgery') {
      if (skillKey === 'field_surgery') {
        return svgToDataUrl(medalFrame(
          '<rect x="54" y="28" width="20" height="72" rx="4" fill="#6ae094" stroke="' + outline + '" stroke-width="3"/>' +
          '<rect x="28" y="54" width="72" height="20" rx="4" fill="#6ae094" stroke="' + outline + '" stroke-width="3"/>',
          '#4ea870'
        ));
      }
      var flaskCol = skillKey === 'rage_injection' ? '#e88234' : '#58d978';
      return svgToDataUrl(medalFrame(
        '<rect x="56" y="24" width="16" height="18" fill="#8c6c4a" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="64" cy="74" r="28" fill="' + flaskCol + '" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="56" cy="66" r="6" fill="#ffffff" opacity="0.45"/>',
        flaskCol
      ));
    }

    return svgToDataUrl(medalFrame(
      '<path d="M 22 94 Q 64 26 104 34" fill="none" stroke="#d9e4f0" stroke-width="9" stroke-linecap="round" opacity="0.5"/>' +
      '<path d="M 34 94 L 94 28 L 102 36 L 42 102 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
      '<path d="M 26 78 L 48 100" stroke="url(#gold)" stroke-width="7" stroke-linecap="round"/>',
      '#a8874e'
    ));
  }

  function renderPerkSvg(perkKey) {
    var outline = '#120e0c';
    var inner = '';
    if (perkKey === 'perk_colossus') {
      inner = '<circle cx="64" cy="64" r="58" fill="#291516" stroke="#9c483c" stroke-width="4"/>' +
        '<path d="M 30 42 L 64 24 L 98 42 L 90 100 L 38 100 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 64 52 C 56 42 42 48 44 62 C 46 74 64 86 64 86 C 64 86 82 74 84 62 C 86 48 72 42 64 52 Z" fill="url(#crimson)" stroke="#f5ba8c" stroke-width="2"/>';
    } else if (perkKey === 'perk_dodge') {
      inner = '<circle cx="64" cy="64" r="58" fill="#141e2e" stroke="#6290c4" stroke-width="4"/>' +
        '<path d="M 20 86 Q 52 54 90 44" fill="none" stroke="#8cbbe8" stroke-width="5" stroke-dasharray="10 6"/>' +
        '<path d="M 48 98 L 62 46 Q 68 32 82 36 L 74 62 L 92 98 Z" fill="#2a3545" stroke="#d8e6f5" stroke-width="3"/>' +
        '<line x1="26" y1="30" x2="102" y2="86" stroke="url(#steel)" stroke-width="6" stroke-linecap="round"/>';
    } else if (perkKey === 'perk_berserk') {
      inner = '<circle cx="64" cy="64" r="58" fill="#2b1010" stroke="#d44a38" stroke-width="4"/>' +
        '<path d="M 32 94 Q 24 52 46 28 Q 64 52 72 22 Q 102 48 94 94 Z" fill="#d94e26" opacity="0.85"/>' +
        '<path d="M 42 94 L 46 42 Q 64 30 82 42 L 86 94 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="54" cy="60" r="4" fill="#ffcf54"/><circle cx="74" cy="60" r="4" fill="#ffcf54"/>';
    } else if (perkKey === 'perk_leader') {
      inner = '<circle cx="64" cy="64" r="58" fill="#261c10" stroke="#d4af37" stroke-width="4"/>' +
        '<line x1="28" y1="98" x2="100" y2="32" stroke="url(#steel)" stroke-width="6"/>' +
        '<line x1="100" y1="98" x2="28" y2="32" stroke="url(#steel)" stroke-width="6"/>' +
        '<path d="M 30 78 L 24 40 L 48 56 L 64 30 L 80 56 L 104 40 L 98 78 Z" fill="url(#gold)" stroke="' + outline + '" stroke-width="3.5"/>';
    } else if (perkKey === 'perk_student') {
      inner = '<circle cx="64" cy="64" r="58" fill="#241b12" stroke="#b89254" stroke-width="4"/>' +
        '<rect x="30" y="34" width="54" height="62" rx="6" fill="#dfd0ad" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<line x1="40" y1="48" x2="72" y2="48" stroke="#5a432a" stroke-width="3"/>' +
        '<line x1="40" y1="60" x2="74" y2="60" stroke="#5a432a" stroke-width="3"/>' +
        '<line x1="40" y1="72" x2="66" y2="72" stroke="#5a432a" stroke-width="3"/>' +
        '<path d="M 64 88 L 104 28 L 96 54 Z" fill="#f2ead8" stroke="' + outline + '" stroke-width="2.5"/>';
    } else if (perkKey === 'perk_shield') {
      inner = '<circle cx="64" cy="64" r="58" fill="#18222e" stroke="#7c98b6" stroke-width="4"/>' +
        '<path d="M 32 28 L 96 28 L 96 76 Q 64 108 32 76 Z" fill="#2c4a6b" stroke="url(#steel)" stroke-width="6"/>' +
        '<path d="M 64 34 L 64 96 M 40 58 L 88 58" stroke="url(#gold)" stroke-width="7"/>';
    } else if (perkKey === 'perk_archer') {
      inner = '<circle cx="64" cy="64" r="58" fill="#1a2417" stroke="#7ca658" stroke-width="4"/>' +
        '<path d="M 22 50 Q 64 20 106 50 Q 64 80 22 50 Z" fill="#d9ccb0" stroke="' + outline + '" stroke-width="3"/>' +
        '<circle cx="64" cy="50" r="11" fill="#c94238"/><circle cx="64" cy="50" r="5" fill="#120e0c"/>' +
        '<line x1="24" y1="90" x2="96" y2="90" stroke="url(#wood)" stroke-width="5"/>' +
        '<polygon points="94,82 112,90 94,98" fill="url(#steel)" stroke="' + outline + '" stroke-width="2.5"/>';
    } else if (perkKey === 'perk_armor') {
      inner = '<circle cx="64" cy="64" r="58" fill="#241c19" stroke="#9ea6b3" stroke-width="4"/>' +
        '<path d="M 26 76 L 102 76 L 92 98 L 36 98 Z" fill="#464b54" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<path d="M 34 34 L 52 26 L 76 26 L 94 34 L 84 74 L 44 74 Z" fill="url(#steel)" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="88" cy="40" r="4" fill="#ffbe55"/><circle cx="96" cy="52" r="3" fill="#ff8a48"/>';
    } else {
      inner = '<circle cx="64" cy="64" r="58" fill="#1d1624" stroke="#8a6eb5" stroke-width="4"/>' +
        '<path d="M 38 56 Q 38 26 64 26 Q 90 26 90 56 Q 90 74 78 80 L 76 96 L 52 96 L 50 80 Q 38 74 38 56 Z" fill="#d8d0be" stroke="' + outline + '" stroke-width="3.5"/>' +
        '<circle cx="53" cy="56" r="7" fill="#18121c"/><circle cx="75" cy="56" r="7" fill="#18121c"/>' +
        '<circle cx="53" cy="56" r="2.5" fill="#7ce89e"/><circle cx="75" cy="56" r="2.5" fill="#7ce89e"/>';
    }
    return svgToDataUrl(inner);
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
      svgCache[key] = renderEquipmentSvg(it.visual || it.slot, it.tier || 1);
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
