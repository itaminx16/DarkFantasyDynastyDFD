(function (DG) {
  'use strict';

  var svgCache = {};
  var imgCache = {};
  var listeners = [];
  // Спосіб А: екіпірування впливає лише на бойові характеристики, спрайт персонажа не перемальовується
  var STATIC_EQUIPMENT_ART = true;

  var SKIN_TONES = [
    { base: '#d9b194', shadow: '#a97a5e', chest: '#c99b7d' },
    { base: '#c79676', shadow: '#946649', chest: '#b58464' },
    { base: '#e2c2a8', shadow: '#b58d70', chest: '#d4af92' },
    { base: '#b07f60', shadow: '#80553a', chest: '#9e6d4e' }
  ];

  var HAIR_TONES = ['#281c16', '#4a2f1d', '#6f4527', '#8a6638', '#171419', '#6e281b'];

  function computeSignature(unit, heraldryColor) {
    var eq = (unit && unit.equipment) || {};
    var wpId = eq.weapon !== undefined ? eq.weapon : (unit && unit.weaponId) || null;
    var shId = eq.shield !== undefined ? eq.shield : (unit && unit.shieldId) || null;
    var hlId = eq.helmet !== undefined ? eq.helmet : null;
    var arId = eq.armor !== undefined ? eq.armor : null;
    var acId = eq.accessory !== undefined ? eq.accessory : null;
    var dna = (unit && unit.dna) || {};
    var inj = (unit && Array.isArray(unit.injuries)) ? unit.injuries.slice().sort().join(',') : '';

    return [
      dna.skinIdx || 0,
      dna.hairIdx || 0,
      dna.hairStyle || 0,
      dna.beardStyle || 0,
      (unit && (unit.age || 25) >= 55) ? 'old' : 'yg',
      (unit && unit.gender) || 'male',
      (unit && unit.isLord) ? 'L' : ((unit && (unit.isRelative || unit.isHeir)) ? 'R' : 'M'),
      (unit && unit.hasCrown) ? 'C' : '',
      STATIC_EQUIPMENT_ART ? 'static_gear' : ((unit && unit.shieldwall) ? 'SW' : ''),
      STATIC_EQUIPMENT_ART ? 'static_wp' : (wpId || 'fists'),
      STATIC_EQUIPMENT_ART ? 'static_sh' : (shId || 'noshield'),
      STATIC_EQUIPMENT_ART ? 'static_hl' : (hlId || 'nohelm'),
      STATIC_EQUIPMENT_ART ? 'static_ar' : (arId || 'naked'),
      STATIC_EQUIPMENT_ART ? 'static_ac' : (acId || 'noacc'),
      inj,
      heraldryColor || (unit && unit.heraldryColor) || '#2b476b'
    ].join('|');
  }

  function buildWeaponLayer(wpId) {
    if (!wpId || wpId === 'fists') {
      // Голі кулаки
      return '<g stroke="#14100d" stroke-width="2.5">' +
        '<circle cx="101" cy="86" r="6" fill="#c99b7d"/>' +
        '<circle cx="29" cy="92" r="6" fill="#c99b7d"/>' +
      '</g>';
    }
    var wp = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[wpId] : null;
    var vis = (wp && wp.visual) || 'sword';
    var tier = (wp && wp.tier) || 1;
    var steel = tier >= 3 ? '#d8e2ee' : (tier >= 2 ? '#a2acb8' : '#7b8087');

    if (vis === 'greatsword' || vis === 'sword') {
      var len = vis === 'greatsword' ? 66 : 48;
      var topY = 82 - len;
      return '<g stroke="#120e0c" stroke-width="2.5" stroke-linejoin="round">' +
        '<polygon points="99,' + (topY + 4) + ' 103,' + topY + ' 107,' + (topY + 4) + ' 107,80 99,80" fill="' + steel + '"/>' +
        '<line x1="102" y1="' + (topY + 6) + '" x2="102" y2="78" stroke="#f5f9fc" stroke-width="1.2"/>' +
        '<rect x="92" y="79" width="22" height="5" rx="1.5" fill="#d4af37"/>' +
        '<rect x="100" y="84" width="6" height="12" fill="#4f331c"/>' +
        '<circle cx="103" cy="98" r="4" fill="#d4af37"/>' +
      '</g>';
    }
    if (vis === 'axe') {
      return '<g stroke="#120e0c" stroke-width="2.5" stroke-linejoin="round">' +
        '<rect x="100" y="26" width="6" height="70" rx="2" fill="#5e3e22"/>' +
        '<path d="M 103 28 Q 124 22 123 50 Q 108 55 102 44 Z" fill="' + steel + '"/>' +
        '<path d="M 119 29 Q 124 39 120 49" fill="none" stroke="#eef4fa" stroke-width="1.5"/>' +
      '</g>';
    }
    if (vis === 'spear') {
      return '<g stroke="#120e0c" stroke-width="2.4" stroke-linejoin="round">' +
        '<rect x="101" y="22" width="5" height="86" fill="#694626"/>' +
        '<polygon points="103.5,4 97,24 110,24" fill="' + steel + '"/>' +
      '</g>';
    }
    if (vis === 'hammer') {
      return '<g stroke="#120e0c" stroke-width="2.5" stroke-linejoin="round">' +
        '<rect x="100" y="34" width="6" height="62" fill="#5c3b1e"/>' +
        '<rect x="90" y="28" width="26" height="13" rx="2" fill="' + steel + '"/>' +
        '<rect x="100" y="29" width="6" height="11" fill="#d4af37"/>' +
      '</g>';
    }
    if (vis === 'bow') {
      return '<g stroke="#120e0c" stroke-width="2.5" stroke-linecap="round">' +
        '<path d="M 96 18 C 122 36 122 92 96 110" fill="none" stroke="#6e4823" stroke-width="6"/>' +
        '<line x1="96" y1="18" x2="96" y2="110" stroke="#dfd4bc" stroke-width="1.8"/>' +
        '<line x1="74" y1="64" x2="122" y2="64" stroke="#855a30" stroke-width="2.5"/>' +
        '<polygon points="118,59 126,64 118,69" fill="' + steel + '"/>' +
      '</g>';
    }
    if (vis === 'crossbow') {
      return '<g stroke="#120e0c" stroke-width="2.4" stroke-linejoin="round">' +
        '<rect x="86" y="74" width="32" height="8" rx="2" fill="#5e3c20"/>' +
        '<path d="M 108 50 Q 124 78 108 106" fill="none" stroke="' + steel + '" stroke-width="5"/>' +
        '<line x1="108" y1="50" x2="108" y2="106" stroke="#dfd4bc" stroke-width="1.6"/>' +
      '</g>';
    }
    // handgonne
    return '<g stroke="#120e0c" stroke-width="2.4" stroke-linejoin="round">' +
      '<rect x="82" y="76" width="20" height="8" rx="2" fill="#5c3c20"/>' +
      '<rect x="96" y="68" width="28" height="10" rx="2" fill="#424750"/>' +
      '<circle cx="122" cy="67" r="4" fill="#f08230"/>' +
    '</g>';
  }

  function buildShieldLayer(shId, cloak, inWall) {
    if (!shId) return '';
    var sh = DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[shId] : null;
    var vis = (sh && sh.visual) || 'buckler';
    var dy = inWall ? -12 : 0;

    if (vis === 'tower') {
      return '<g transform="translate(0,' + dy + ')" stroke="#120e0c" stroke-width="2.8" stroke-linejoin="round">' +
        '<path d="M 8 54 L 40 54 L 40 104 Q 24 122 8 104 Z" fill="' + cloak + '" stroke="#7d8694" stroke-width="4"/>' +
        '<path d="M 24 60 L 24 108 M 13 78 L 35 78" stroke="#d4af37" stroke-width="4"/>' +
      '</g>';
    }
    if (vis === 'kite') {
      return '<g transform="translate(0,' + dy + ')" stroke="#120e0c" stroke-width="2.6" stroke-linejoin="round">' +
        '<path d="M 10 62 Q 25 56 40 62 L 36 96 Q 25 118 14 96 Z" fill="' + cloak + '" stroke="#6b4b2b" stroke-width="3.5"/>' +
        '<polygon points="25,70 31,82 25,96 19,82" fill="#d4af37"/>' +
      '</g>';
    }
    return '<g transform="translate(0,' + dy + ')" stroke="#120e0c" stroke-width="2.6">' +
      '<circle cx="24" cy="86" r="16" fill="' + cloak + '" stroke="#6b4b2b" stroke-width="3.5"/>' +
      '<circle cx="24" cy="86" r="5" fill="#9ea7b4"/>' +
    '</g>';
  }

  function buildAvatarSvg(unit, heraldryColor) {
    var dna = (unit && unit.dna) || { skinIdx: 0, hairIdx: 1, hairStyle: 1, beardStyle: 1 };
    var skin = SKIN_TONES[(dna.skinIdx || 0) % SKIN_TONES.length];
    var hair = HAIR_TONES[(dna.hairIdx || 0) % HAIR_TONES.length];
    if (unit && (unit.age || 25) >= 55) hair = '#c7cbd1';

    var cloak = heraldryColor || (unit && unit.heraldryColor) || '#2b476b';
    var eq = (unit && unit.equipment) || {};
    var wpId = eq.weapon !== undefined ? eq.weapon : (unit && unit.weaponId) || null;
    var shId = eq.shield !== undefined ? eq.shield : (unit && unit.shieldId) || null;
    var hlId = eq.helmet !== undefined ? eq.helmet : null;
    var arId = eq.armor !== undefined ? eq.armor : null;
    var acId = eq.accessory !== undefined ? eq.accessory : null;

    var wp = wpId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[wpId] : null;
    var hl = hlId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[hlId] : null;
    var ar = arId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[arId] : null;
    var ac = acId && DG.Data && DG.Data.ITEMS ? DG.Data.ITEMS[acId] : null;

    var armorVis = STATIC_EQUIPMENT_ART ? 'gambeson' : ((ar && ar.visual) || (eq.armor === null ? 'naked' : (unit && unit.armorVisual) || 'naked'));
    var helmVis = STATIC_EQUIPMENT_ART ? null : (hl ? hl.visual : (eq.helmet === null ? null : (unit && unit.helmVisual) || null));
    var injuries = (unit && unit.injuries) || [];
    var isNoble = Boolean(unit && (unit.isLord || unit.isRelative || unit.isHeir));

    var layers = [];

    // 1. За спиною: сагайдак (лише при старому модульному режимі) або край плаща (для знаті / династії)
    if (!STATIC_EQUIPMENT_ART && wp && (wp.visual === 'bow' || wp.visual === 'crossbow')) {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2">' +
          '<rect x="30" y="34" width="10" height="32" rx="2" transform="rotate(-24 35 50)" fill="#5c3d22"/>' +
          '<line x1="25" y1="26" x2="32" y2="40" stroke="#c94238" stroke-width="2.5"/>' +
          '<line x1="30" y1="24" x2="36" y2="38" stroke="#e2d9c5" stroke-width="2.5"/>' +
        '</g>'
      );
    }
    if (isNoble || (unit && unit.hasCrown)) {
      layers.push('<path d="M 24 68 L 16 116 L 112 116 L 104 68 Z" fill="' + cloak + '" stroke="#120e0c" stroke-width="2.8" opacity="0.88"/>');
    }

    // 2. Унікальний торс і шия (повністю голий торс, якщо armor === null!)
    layers.push(
      '<g stroke="#14100d" stroke-width="2.8" stroke-linejoin="round">' +
        '<rect x="55" y="54" width="18" height="20" fill="' + skin.shadow + '"/>' +
        '<path d="M 32 76 Q 64 64 96 76 L 98 118 L 30 118 Z" fill="' + skin.chest + '"/>' +
        '<path d="M 46 86 Q 64 94 82 86" fill="none" stroke="' + skin.shadow + '" stroke-width="2"/>' +
        '<line x1="64" y1="88" x2="64" y2="112" stroke="' + skin.shadow + '" stroke-width="2"/>' +
        '<path d="M 28 84 L 40 74 L 44 106 L 26 108 Z" fill="' + skin.base + '"/>' +
        '<path d="M 100 84 L 88 74 L 84 106 L 102 108 Z" fill="' + skin.base + '"/>' +
        // Проста пов'язка-ремінь по поясу
        '<rect x="30" y="109" width="68" height="9" fill="#3a2819"/>' +
      '</g>'
    );

    // 3. Одягнена броня (лише якщо в слоті є предмет!)
    if (armorVis === 'plate') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.8" stroke-linejoin="round">' +
          '<path d="M 30 74 Q 64 62 98 74 L 94 116 L 34 116 Z" fill="#8b94a1"/>' +
          '<path d="M 38 76 L 64 88 L 90 76" fill="none" stroke="#c8d2de" stroke-width="2.2"/>' +
          '<rect x="57" y="76" width="14" height="36" fill="' + cloak + '"/>' +
          '<rect x="32" y="105" width="64" height="8" fill="#3b2615"/>' +
          '<rect x="59" y="104" width="10" height="10" fill="#d4af37"/>' +
          '<ellipse cx="30" cy="79" rx="14" ry="10" fill="#9aa4b2"/>' +
          '<ellipse cx="98" cy="79" rx="14" ry="10" fill="#9aa4b2"/>' +
        '</g>'
      );
    } else if (armorVis === 'chainmail') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.6" stroke-linejoin="round">' +
          '<path d="M 31 75 Q 64 64 97 75 L 94 116 L 34 116 Z" fill="#636973"/>' +
          '<path d="M 40 82 L 88 82 M 38 90 L 90 90 M 36 98 L 92 98" stroke="#9aa2ae" stroke-width="2" stroke-dasharray="3 4"/>' +
          '<rect x="56" y="75" width="16" height="38" fill="' + cloak + '"/>' +
          '<rect x="33" y="105" width="62" height="7" fill="#452d1a"/>' +
        '</g>'
      );
    } else if (armorVis === 'gambeson') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.6" stroke-linejoin="round">' +
          '<path d="M 32 75 Q 64 64 96 75 L 93 116 L 35 116 Z" fill="#68523b"/>' +
          '<line x1="48" y1="74" x2="48" y2="112" stroke="#453322" stroke-width="2"/>' +
          '<line x1="64" y1="74" x2="64" y2="112" stroke="#453322" stroke-width="2"/>' +
          '<line x1="80" y1="74" x2="80" y2="112" stroke="#453322" stroke-width="2"/>' +
          '<rect x="34" y="105" width="60" height="7" fill="#3a2514"/>' +
        '</g>'
      );
    }

    // 4. Аксесуар (вимкнено у режимі статичних спрайтів)
    if (!STATIC_EQUIPMENT_ART && ac) {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2">' +
          '<path d="M 48 70 Q 64 88 80 70" fill="none" stroke="#c8a256" stroke-width="2.2"/>' +
          '<circle cx="64" cy="84" r="5.5" fill="' + (ac.visual === 'talisman' ? '#c93838' : '#d4af37') + '"/>' +
        '</g>'
      );
    }

    // 5. Унікальна голова, обличчя, шрами, волосся й борода
    var hairSvg = '';
    if (!helmVis || helmVis === 'cap') {
      var hStyle = dna.hairStyle || 0;
      if (hStyle % 3 === 0) {
        hairSvg = '<path d="M 44 40 Q 44 18 64 18 Q 84 18 84 40 Q 74 30 64 32 Q 54 30 44 40 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
      } else if (hStyle % 3 === 1) {
        hairSvg = '<path d="M 43 44 Q 42 16 64 16 Q 86 16 85 44 L 82 54 L 78 36 Q 64 28 50 36 L 46 54 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
      } else {
        hairSvg = '<path d="M 46 34 Q 64 16 82 34 L 78 26 Q 64 20 50 26 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
      }
    }

    var beardSvg = '';
    if (dna.beardStyle && helmVis !== 'greathelm') {
      if (dna.beardStyle >= 3) {
        beardSvg = '<path d="M 47 48 Q 48 70 64 73 Q 80 70 81 48 Q 72 56 64 56 Q 56 56 47 48 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.8"/>';
      } else if (dna.beardStyle >= 1) {
        beardSvg = '<path d="M 49 52 Q 64 68 79 52 Q 72 58 64 58 Q 56 58 49 52 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>';
      }
    }

    var eyeSvg =
      '<ellipse cx="56" cy="43" rx="3.2" ry="2.2" fill="#efe6d6"/><circle cx="56.5" cy="43" r="1.4" fill="#18151a"/>' +
      (injuries.indexOf('missing_eye') !== -1
        ? '<line x1="47" y1="36" x2="81" y2="48" stroke="#181418" stroke-width="2.5"/><rect x="68" y="40" width="8" height="6" rx="2" fill="#141115"/>'
        : '<ellipse cx="72" cy="43" rx="3.2" ry="2.2" fill="#efe6d6"/><circle cx="72.5" cy="43" r="1.4" fill="#18151a"/>');

    var scarSvg = injuries.indexOf('deep_scar') !== -1
      ? '<path d="M 52 36 L 56 48 L 59 56" fill="none" stroke="#9e2828" stroke-width="2.2" stroke-linecap="round"/>'
      : '';

    layers.push(
      '<g>' +
        '<path d="M 47 36 Q 47 20 64 20 Q 81 20 81 36 L 79 56 Q 64 66 49 56 Z" fill="' + skin.base + '" stroke="#14100d" stroke-width="2.6"/>' +
        '<path d="M 59 44 L 64 50 L 67 49" fill="none" stroke="' + skin.shadow + '" stroke-width="1.8"/>' +
        '<path d="M 58 55 Q 64 53 70 55" fill="none" stroke="#4d2c20" stroke-width="2"/>' +
        eyeSvg +
        scarSvg +
        beardSvg +
        hairSvg +
      '</g>'
    );

    // 6. Шолом / Корона (лише якщо одягнутий!)
    if (helmVis === 'greathelm') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.6" stroke-linejoin="round">' +
          '<path d="M 44 24 Q 64 14 84 24 L 86 64 Q 64 70 42 64 Z" fill="#858e9c"/>' +
          '<rect x="47" y="40" width="34" height="5" fill="#151418"/>' +
          '<path d="M 64 19 L 64 63 M 46 42.5 L 82 42.5" stroke="#d4af37" stroke-width="3.2"/>' +
          (isNoble ? '<path d="M 60 18 Q 52 4 38 14 Q 52 16 62 20 Z" fill="' + cloak + '"/>' : '') +
        '</g>'
      );
    } else if (helmVis === 'kettle') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.5" stroke-linejoin="round">' +
          '<path d="M 44 36 Q 46 16 64 15 Q 82 16 84 36 Z" fill="#828b99"/>' +
          '<ellipse cx="64" cy="37" rx="28" ry="6" fill="#9ea8b5"/>' +
        '</g>'
      );
    } else if (helmVis === 'cap') {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2.4">' +
          '<path d="M 45 36 Q 46 17 64 16 Q 82 17 83 36 Q 64 31 45 36 Z" fill="#6b553b"/>' +
        '</g>'
      );
    }

    if (unit && unit.hasCrown && helmVis !== 'greathelm') {
      layers.push(
        '<path d="M 48 24 L 46 10 L 56 18 L 64 8 L 72 18 L 82 10 L 80 24 Z" fill="#ebc55b" stroke="#120e0c" stroke-width="2"/>'
      );
    }

    if (!STATIC_EQUIPMENT_ART) {
      // 7. Права рука — Зброя / Кулаки
      layers.push(buildWeaponLayer(wpId));

      // 8. Ліва рука — Щит (якщо одягнутий)
      layers.push(buildShieldLayer(shId, cloak, Boolean(unit && unit.shieldwall)));
    }

    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">' + layers.join('') + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function getAvatarDataURL(unit, heraldryColor) {
    var sig = computeSignature(unit, heraldryColor);
    if (!svgCache[sig]) {
      svgCache[sig] = buildAvatarSvg(unit, heraldryColor);
    }
    return svgCache[sig];
  }

  function getAvatarImage(unit, heraldryColor) {
    if (STATIC_EQUIPMENT_ART && DG.Assets && typeof DG.Assets.getLoadedClassArtwork === 'function') {
      var artEntry = DG.Assets.getLoadedClassArtwork(unit);
      if (artEntry && artEntry.img) return artEntry.img;
    }
    if (typeof Image === 'undefined') return null;
    var sig = computeSignature(unit, heraldryColor);
    if (!imgCache[sig]) {
      var img = new Image();
      img.onload = function () {
        for (var i = 0; i < listeners.length; i++) {
          try { listeners[i](sig); } catch (_e) {}
        }
      };
      img.src = getAvatarDataURL(unit, heraldryColor);
      imgCache[sig] = img;
    }
    var entry = imgCache[sig];
    if (entry && entry.complete && (entry.naturalWidth === undefined || entry.naturalWidth > 0)) {
      return entry;
    }
    return null;
  }

  DG.Avatar = {
    getAvatarDataURL: getAvatarDataURL,
    getAvatarImage: getAvatarImage,
    onLoad: function (cb) { if (typeof cb === 'function') listeners.push(cb); }
  };
})(window.DG = window.DG || {});
