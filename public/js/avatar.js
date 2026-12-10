(function (DG) {
  'use strict';

  var svgCache = {};
  var imgCache = {};
  var listeners = [];
  // Спосіб А: екіпірування впливає лише на бойові характеристики, спрайт персонажа зберігає цілісний образ
  var STATIC_EQUIPMENT_ART = true;

  var SKIN_TONES = [
    { base: '#dfba9c', shadow: '#a97a5e', chest: '#cfa080', hi: '#f2d8c2' },
    { base: '#cfa080', shadow: '#946649', chest: '#b98867', hi: '#e6bfa3' },
    { base: '#e8cab2', shadow: '#b58d70', chest: '#d6b295', hi: '#faeadb' },
    { base: '#b98867', shadow: '#80553a', chest: '#a07050', hi: '#d3a586' },
    { base: '#d4b39c', shadow: '#987560', chest: '#bd9a82', hi: '#ead1bf' }
  ];

  var HAIR_TONES = [
    '#241813', '#4c2e1c', '#7a4b26', '#a37d46', '#18161c', '#782c1d',
    '#5e4a38', '#c6a66c', '#9c3e24', '#38251a', '#b89456', '#8d8f96'
  ];

  var CLOAK_PALETTES = [
    '#5a2634', '#2b476b', '#314f38', '#4d3359', '#6e4726', '#2c4d4f', '#6b2824', '#4a4337'
  ];

  function resolveGender(unit) {
    if (DG.Portrait && typeof DG.Portrait.normalizeGender === 'function') {
      return DG.Portrait.normalizeGender(unit);
    }
    return (unit && unit.gender === 'female') ? 'female' : 'male';
  }

  function hashSeed(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function inferArmorStyle(unit) {
    if (!unit) return 'gambeson';
    var roleStr = String((unit.role || '') + ' ' + (unit.name || '')).toLowerCase();
    var sc = unit.specialClass || '';
    if (sc === 'cursed_knight' || roleStr.indexOf('лицар') !== -1 || roleStr.indexOf('латн') !== -1 || roleStr.indexOf('гвард') !== -1 || unit.isLord) {
      return 'plate';
    }
    if (sc === 'vampire' || sc === 'dhampir' || roleStr.indexOf('дуелянт') !== -1 || roleStr.indexOf('валькир') !== -1 || roleStr.indexOf('воєвод') !== -1 || unit.rank === 'veteran') {
      return 'chainmail';
    }
    return 'gambeson';
  }

  function computeSignature(unit, heraldryColor) {
    var eq = (unit && unit.equipment) || {};
    var wpId = eq.weapon !== undefined ? eq.weapon : (unit && unit.weaponId) || null;
    var shId = eq.shield !== undefined ? eq.shield : (unit && unit.shieldId) || null;
    var hlId = eq.helmet !== undefined ? eq.helmet : null;
    var arId = eq.armor !== undefined ? eq.armor : null;
    var acId = eq.accessory !== undefined ? eq.accessory : null;
    var dna = (unit && unit.dna) || {};
    var inj = (unit && Array.isArray(unit.injuries)) ? unit.injuries.slice().sort().join(',') : '';
    var gender = resolveGender(unit);
    var age = (unit && typeof unit.age === 'number') ? unit.age : 25;
    var ageBand = age < 14 ? 'ch' : (age < 18 ? 'tn' : (age >= 55 ? 'old' : 'ad'));
    var sup = (unit && (unit.specialClass || unit.curse)) || '';

    return [
      'v2',
      dna.skinIdx != null ? dna.skinIdx : (hashSeed(unit && (unit.id || unit.name)) % SKIN_TONES.length),
      dna.hairIdx != null ? dna.hairIdx : (hashSeed((unit && unit.name) + ':h') % HAIR_TONES.length),
      dna.hairStyle != null ? dna.hairStyle : (hashSeed((unit && unit.id) + ':hs') % 6),
      gender === 'female' ? 0 : (dna.beardStyle || 0),
      ageBand,
      gender,
      sup,
      inferArmorStyle(unit),
      (unit && unit.isLord) ? 'L' : ((unit && (unit.isRelative || unit.isHeir)) ? 'R' : 'M'),
      (unit && unit.hasCrown) ? 'C' : '',
      STATIC_EQUIPMENT_ART ? 'sg' : ((unit && unit.shieldwall) ? 'SW' : ''),
      STATIC_EQUIPMENT_ART ? 'sw' : (wpId || 'fists'),
      STATIC_EQUIPMENT_ART ? 'ss' : (shId || 'noshield'),
      STATIC_EQUIPMENT_ART ? 'sh' : (hlId || 'nohelm'),
      STATIC_EQUIPMENT_ART ? 'sa' : (arId || 'naked'),
      STATIC_EQUIPMENT_ART ? 'sc' : (acId || 'noacc'),
      inj,
      heraldryColor || (unit && unit.heraldryColor) || '#2b476b'
    ].join('|');
  }

  function buildWeaponLayer(wpId) {
    if (!wpId || wpId === 'fists') {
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
    var gender = resolveGender(unit);
    var isFemale = gender === 'female';
    var seed = hashSeed((unit && (unit.id || unit.charId || unit.name)) || 'unit');
    var dna = (unit && unit.dna) || {
      skinIdx: seed % SKIN_TONES.length,
      hairIdx: (seed >> 3) % HAIR_TONES.length,
      hairStyle: (seed >> 5) % 6,
      beardStyle: isFemale ? 0 : ((seed >> 7) % 5)
    };
    var age = (unit && typeof unit.age === 'number') ? unit.age : 25;
    var sup = (unit && (unit.specialClass || unit.curse)) || '';
    var skinIdx = Math.abs(parseInt(dna.skinIdx, 10) || 0) % SKIN_TONES.length;
    var skin = SKIN_TONES[skinIdx] || SKIN_TONES[0];
    var skinBase = skin.base;
    var skinShadow = skin.shadow;
    var skinChest = skin.chest;
    var race = (unit && unit.race) || (sup === 'leshy' ? 'leshy' : 'human');
    if (sup === 'vampire' || sup === 'necromancer' || race === 'vampire') {
      skinBase = '#ddd9e6';
      skinShadow = '#9e96ad';
      skinChest = '#cbc5d6';
    } else if (sup === 'leshy' || race === 'leshy') {
      skinBase = '#8b9972';
      skinShadow = '#515e3f';
      skinChest = '#6f7e59';
    } else if (race === 'orc') {
      skinBase = '#6d8258';
      skinShadow = '#445435';
      skinChest = '#5b6f47';
    } else if (race === 'goblin') {
      skinBase = '#7a8f4f';
      skinShadow = '#4f5e31';
      skinChest = '#677a40';
    } else if (race === 'elf') {
      skinBase = '#ebd8c6';
      skinShadow = '#b89f8b';
      skinChest = '#dec8b4';
    } else if (race === 'dwarf') {
      skinBase = '#d6a584';
      skinShadow = '#9c6e52';
      skinChest = '#c39272';
    }

    var hairIdx = Math.abs(parseInt(dna.hairIdx, 10) || 0) % HAIR_TONES.length;
    var hair = HAIR_TONES[hairIdx] || '#3a281d';
    if (age >= 55 && sup !== 'vampire' && sup !== 'leshy') hair = '#cfd3da';
    var hairDark = (DG.Utils && DG.Utils.lerpColor && typeof hair === 'string' && hair.charAt(0) === '#')
      ? DG.Utils.lerpColor(hair, '#110d12', 0.42)
      : '#1d1410';

    var cloakFallback = CLOAK_PALETTES[hashSeed(String((unit && (unit.id || unit.name)) || 'c') + ':' + hairIdx + ':' + (isFemale ? 'f' : 'm')) % CLOAK_PALETTES.length];
    var cloak = heraldryColor || (unit && unit.heraldryColor) || (dna && dna.cloakTint) || cloakFallback || (isFemale ? '#5a2634' : '#2b476b');
    var cloakDark = (DG.Utils && DG.Utils.lerpColor && typeof cloak === 'string' && cloak.charAt(0) === '#')
      ? DG.Utils.lerpColor(cloak, '#0f0c11', 0.45)
      : '#1a2738';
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

    var armorVis = STATIC_EQUIPMENT_ART ? inferArmorStyle(unit) : ((ar && ar.visual) || (eq.armor === null ? 'naked' : (unit && unit.armorVisual) || 'naked'));
    var helmVis = STATIC_EQUIPMENT_ART ? null : (hl ? hl.visual : (eq.helmet === null ? null : (unit && unit.helmVisual) || null));
    var injuries = (unit && unit.injuries) || [];
    var isNoble = Boolean(unit && (unit.isLord || unit.isRelative || unit.isHeir));

    var layers = [];

    // 1. Задній плащ та довге волосся для жінок (щоб волосся природно спадало за плечі)
    if (isNoble || (unit && unit.hasCrown) || isFemale) {
      layers.push('<path d="M ' + (isFemale ? '28' : '24') + ' 68 L ' + (isFemale ? '18' : '15') + ' 118 L ' + (isFemale ? '110' : '113') + ' 118 L ' + (isFemale ? '100' : '104') + ' 68 Z" fill="' + cloakDark + '" stroke="#120e0c" stroke-width="2.4" opacity="0.92"/>');
    }

    var hStyle = (dna.hairStyle || 0) % 6;
    if (isFemale && (!helmVis || helmVis === 'cap')) {
      if (hStyle === 0 || hStyle === 1) {
        // Довге хвилясте волосся до середини спини
        layers.push('<path d="M 41 34 Q 36 62 39 92 L 89 92 Q 92 62 87 34 Q 84 14 64 14 Q 44 14 41 34 Z" fill="' + hairDark + '" stroke="#120e0c" stroke-width="2.2"/>');
      } else if (hStyle === 2) {
        // Пишна коса й локони
        layers.push('<path d="M 42 36 Q 38 66 44 96 L 84 96 Q 90 66 86 36 Q 82 14 64 14 Q 46 14 42 36 Z" fill="' + hairDark + '" stroke="#120e0c" stroke-width="2.2"/>');
      } else if (hStyle === 3) {
        // Високий шляхетний пучок
        layers.push('<circle cx="64" cy="14" r="10" fill="' + hair + '" stroke="#120e0c" stroke-width="2.2"/>');
        layers.push('<path d="M 44 36 Q 42 54 46 68 L 82 68 Q 86 54 84 36 Z" fill="' + hairDark + '" stroke="#120e0c" stroke-width="2"/>');
      } else {
        // Півдовгі локони до плечей
        layers.push('<path d="M 42 34 Q 38 56 44 76 L 84 76 Q 90 56 86 34 Q 82 14 64 14 Q 46 14 42 34 Z" fill="' + hairDark + '" stroke="#120e0c" stroke-width="2.2"/>');
      }
    }

    // 2. Торс і шия (жіночий витончений силует vs мужні широкі плечі)
    if (isFemale) {
      layers.push(
        '<g stroke="#14100d" stroke-width="2.4" stroke-linejoin="round">' +
          '<rect x="57.5" y="54" width="13" height="20" fill="' + skinShadow + '"/>' +
          '<path d="M 38 76 Q 64 66 90 76 L 86 102 L 91 118 L 37 118 L 42 102 Z" fill="' + skinChest + '"/>' +
          '<path d="M 32 82 L 42 74 L 44 104 L 31 106 Z" fill="' + skinBase + '"/>' +
          '<path d="M 96 82 L 86 74 L 84 104 L 97 106 Z" fill="' + skinBase + '"/>' +
        '</g>'
      );
    } else {
      layers.push(
        '<g stroke="#14100d" stroke-width="2.8" stroke-linejoin="round">' +
          '<rect x="55" y="54" width="18" height="20" fill="' + skinShadow + '"/>' +
          '<path d="M 32 76 Q 64 64 96 76 L 98 118 L 30 118 Z" fill="' + skinChest + '"/>' +
          '<path d="M 46 86 Q 64 94 82 86" fill="none" stroke="' + skinShadow + '" stroke-width="2"/>' +
          '<line x1="64" y1="88" x2="64" y2="112" stroke="' + skinShadow + '" stroke-width="2"/>' +
          '<path d="M 28 84 L 40 74 L 44 106 L 26 108 Z" fill="' + skinBase + '"/>' +
          '<path d="M 100 84 L 88 74 L 84 106 L 102 108 Z" fill="' + skinBase + '"/>' +
          '<rect x="30" y="109" width="68" height="9" fill="#3a2819"/>' +
        '</g>'
      );
    }

    // 3. Одяг / Броня (адаптована під стать персонажа!)
    if (isFemale) {
      if (armorVis === 'plate') {
        layers.push(
          '<g stroke="#120e0c" stroke-width="2.4" stroke-linejoin="round">' +
            '<path d="M 37 74 Q 64 65 91 74 L 85 103 L 91 118 L 37 118 L 43 103 Z" fill="#8b95a3"/>' +
            '<path d="M 44 77 L 64 89 L 84 77" fill="none" stroke="#d0d9e6" stroke-width="2"/>' +
            '<path d="M 57 78 L 71 78 L 73 118 L 55 118 Z" fill="' + cloak + '"/>' +
            '<rect x="42" y="100" width="44" height="7" rx="2" fill="#3d2716"/>' +
            '<rect x="60" y="99" width="8" height="9" fill="#e0bd60"/>' +
            '<ellipse cx="36" cy="79" rx="10" ry="7.5" fill="#9ea8b8"/>' +
            '<ellipse cx="92" cy="79" rx="10" ry="7.5" fill="#9ea8b8"/>' +
          '</g>'
        );
      } else if (armorVis === 'chainmail') {
        layers.push(
          '<g stroke="#120e0c" stroke-width="2.3" stroke-linejoin="round">' +
            '<path d="M 38 75 Q 64 66 90 75 L 85 103 L 90 118 L 38 118 L 43 103 Z" fill="' + cloak + '"/>' +
            '<path d="M 52 72 Q 64 84 76 72" fill="' + skinBase + '" stroke="#d4af57" stroke-width="2"/>' +
            '<path d="M 44 86 L 84 86 M 44 94 L 84 94" stroke="#b6c0ce" stroke-width="1.8" stroke-dasharray="3 4"/>' +
            '<rect x="42" y="100" width="44" height="6.5" rx="2" fill="#3e2817"/>' +
            '<circle cx="64" cy="103" r="4" fill="#d9b452"/>' +
          '</g>'
        );
      } else {
        layers.push(
          '<g stroke="#120e0c" stroke-width="2.3" stroke-linejoin="round">' +
            '<path d="M 38 75 Q 64 66 90 75 L 85 103 L 90 118 L 38 118 L 43 103 Z" fill="' + cloak + '"/>' +
            '<path d="M 53 71 Q 64 82 75 71" fill="' + skinBase + '" stroke="#c7a262" stroke-width="2"/>' +
            '<path d="M 48 76 L 54 102 M 80 76 L 74 102" stroke="#2c1d13" stroke-width="1.8"/>' +
            '<rect x="42" y="100" width="44" height="6.5" rx="2" fill="#3b2615"/>' +
            '<circle cx="64" cy="103" r="3.6" fill="#d4af37"/>' +
          '</g>'
        );
      }
    } else if (armorVis === 'plate') {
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

    // 4. Аксесуар
    if (!STATIC_EQUIPMENT_ART && ac) {
      layers.push(
        '<g stroke="#120e0c" stroke-width="2">' +
          '<path d="M 48 70 Q 64 88 80 70" fill="none" stroke="#c8a256" stroke-width="2.2"/>' +
          '<circle cx="64" cy="84" r="5.5" fill="' + (ac.visual === 'talisman' ? '#c93838' : '#d4af37') + '"/>' +
        '</g>'
      );
    }

    // 5. Голова, обличчя, очі, волосся, шрами (жіночі vs чоловічі риси!)
    var eyeColor = sup === 'vampire' ? '#d62839' : (sup === 'werewolf' ? '#eab332' : (sup === 'necromancer' || sup === 'leshy' ? '#3be08d' : '#2c3d52'));
    var eyeSvg = '';
    if (isFemale) {
      eyeSvg =
        '<ellipse cx="56" cy="43" rx="3.4" ry="2.4" fill="#f2eadc"/><circle cx="56.3" cy="43" r="1.7" fill="' + eyeColor + '"/><circle cx="56.3" cy="43" r="0.8" fill="#120f14"/>' +
        '<path d="M 51.5 41.5 Q 56 39 60 41.8" fill="none" stroke="#181114" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M 52 38 Q 56 35.5 60 37.8" fill="none" stroke="' + hairDark + '" stroke-width="1.4" stroke-linecap="round"/>' +
        (injuries.indexOf('missing_eye') !== -1
          ? '<line x1="47" y1="36" x2="81" y2="48" stroke="#181418" stroke-width="2.4"/><rect x="68" y="40" width="8" height="6" rx="2" fill="#141115"/>'
          : '<ellipse cx="72" cy="43" rx="3.4" ry="2.4" fill="#f2eadc"/><circle cx="71.7" cy="43" r="1.7" fill="' + eyeColor + '"/><circle cx="71.7" cy="43" r="0.8" fill="#120f14"/>' +
            '<path d="M 68 41.8 Q 72 39 76.5 41.5" fill="none" stroke="#181114" stroke-width="1.8" stroke-linecap="round"/>' +
            '<path d="M 68 37.8 Q 72 35.5 76 38" fill="none" stroke="' + hairDark + '" stroke-width="1.4" stroke-linecap="round"/>');
    } else {
      eyeSvg =
        '<ellipse cx="56" cy="43" rx="3.2" ry="2.2" fill="#efe6d6"/><circle cx="56.5" cy="43" r="1.5" fill="' + eyeColor + '"/><circle cx="56.5" cy="43" r="0.7" fill="#120f14"/>' +
        '<path d="M 52 38.5 L 60 39.2" stroke="' + hairDark + '" stroke-width="2.1" stroke-linecap="round"/>' +
        (injuries.indexOf('missing_eye') !== -1
          ? '<line x1="47" y1="36" x2="81" y2="48" stroke="#181418" stroke-width="2.5"/><rect x="68" y="40" width="8" height="6" rx="2" fill="#141115"/>'
          : '<ellipse cx="72" cy="43" rx="3.2" ry="2.2" fill="#efe6d6"/><circle cx="72.5" cy="43" r="1.5" fill="' + eyeColor + '"/><circle cx="72.5" cy="43" r="0.7" fill="#120f14"/>' +
            '<path d="M 68 39.2 L 76 38.5" stroke="' + hairDark + '" stroke-width="2.1" stroke-linecap="round"/>');
    }

    var hairSvg = '';
    if (!helmVis || helmVis === 'cap') {
      if (isFemale) {
        if (hStyle === 0 || hStyle === 1) {
          // Жіноче волосся з проділом і передніми пасмами
          hairSvg =
            '<path d="M 44 44 Q 44 17 64 17 Q 84 17 84 44 L 82 62 Q 79 44 77 35 Q 68 27 64 31 Q 60 27 51 35 Q 49 44 46 62 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>' +
            '<path d="M 45 52 Q 43 72 47 84 Q 51 74 50 56 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>' +
            '<path d="M 83 52 Q 85 72 81 84 Q 77 74 78 56 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>';
        } else if (hStyle === 2) {
          // Бойові коси обабіч обличчя
          hairSvg =
            '<path d="M 45 42 Q 45 17 64 17 Q 83 17 83 42 Q 74 28 64 30 Q 54 28 45 42 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>' +
            '<rect x="44" y="42" width="6" height="40" rx="3" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>' +
            '<rect x="78" y="42" width="6" height="40" rx="3" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>';
        } else {
          // Плавний бічний проділ
          hairSvg =
            '<path d="M 44 44 Q 44 17 64 17 Q 84 17 84 44 L 80 54 Q 78 34 70 30 Q 56 26 48 44 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
        }
      } else {
        if (hStyle % 3 === 0) {
          hairSvg = '<path d="M 44 40 Q 44 18 64 18 Q 84 18 84 40 Q 74 30 64 32 Q 54 30 44 40 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
        } else if (hStyle % 3 === 1) {
          hairSvg = '<path d="M 43 44 Q 42 16 64 16 Q 86 16 85 44 L 82 54 L 78 36 Q 64 28 50 36 L 46 54 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
        } else {
          hairSvg = '<path d="M 46 34 Q 64 16 82 34 L 78 26 Q 64 20 50 26 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>';
        }
      }
    }

    var beardSvg = '';
    // Дварфи завжди мають густу плетену бороду, люди — лише дорослі чоловіки 18+
    if (race === 'dwarf' && !isFemale && helmVis !== 'greathelm') {
      beardSvg =
        '<path d="M 45 48 Q 44 76 64 82 Q 84 76 83 48 Q 73 56 64 56 Q 55 56 45 48 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="2"/>' +
        '<rect x="54" y="68" width="6" height="4" rx="1" fill="#d4af37"/>' +
        '<rect x="68" y="68" width="6" height="4" rx="1" fill="#d4af37"/>';
    } else if (!isFemale && age >= 18 && dna.beardStyle && helmVis !== 'greathelm' && race !== 'elf' && race !== 'goblin') {
      if (dna.beardStyle >= 3) {
        beardSvg = '<path d="M 47 48 Q 48 70 64 73 Q 80 70 81 48 Q 72 56 64 56 Q 56 56 47 48 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.8"/>';
      } else if (dna.beardStyle >= 1) {
        beardSvg = '<path d="M 49 52 Q 64 68 79 52 Q 72 58 64 58 Q 56 58 49 52 Z" fill="' + hair + '" stroke="#120e0c" stroke-width="1.6"/>';
      }
    }

    var racialFeaturesSvg = '';
    if (race === 'elf') {
      racialFeaturesSvg =
        '<polygon points="48,38 35,33 46,46" fill="' + skinBase + '" stroke="#14100d" stroke-width="2"/>' +
        '<polygon points="80,38 93,33 82,46" fill="' + skinBase + '" stroke="#14100d" stroke-width="2"/>';
    } else if (race === 'goblin') {
      racialFeaturesSvg =
        '<polygon points="48,40 28,32 45,48" fill="' + skinBase + '" stroke="#14100d" stroke-width="2.1"/>' +
        '<polygon points="80,40 100,32 83,48" fill="' + skinBase + '" stroke="#14100d" stroke-width="2.1"/>';
    } else if (race === 'orc') {
      racialFeaturesSvg =
        '<polygon points="55,55 52,47 58,54" fill="#efe6cf" stroke="#14100d" stroke-width="1.5"/>' +
        '<polygon points="73,55 76,47 70,54" fill="#efe6cf" stroke="#14100d" stroke-width="1.5"/>';
    } else if (race === 'leshy' || sup === 'leshy') {
      racialFeaturesSvg =
        '<path d="M 52 24 L 44 10 M 47 16 L 39 14 M 76 24 L 84 10 M 81 16 L 89 14" stroke="#4f3b26" stroke-width="3" stroke-linecap="round"/>';
    } else if (sup === 'vampire' || race === 'vampire') {
      racialFeaturesSvg =
        '<polygon points="60,53 61.5,58 63,53" fill="#f5f1e8"/>' +
        '<polygon points="65,53 66.5,58 68,53" fill="#f5f1e8"/>';
    }

    var scarSvg = injuries.indexOf('deep_scar') !== -1
      ? '<path d="M 52 36 L 56 48 L 59 56" fill="none" stroke="#9e2828" stroke-width="2.2" stroke-linecap="round"/>'
      : '';

    var facePath = isFemale
      ? '<path d="M 48 36 Q 48 21 64 21 Q 80 21 80 36 Q 79 55 64 62 Q 49 55 48 36 Z" fill="' + skinBase + '" stroke="#14100d" stroke-width="2.4"/>'
      : '<path d="M 47 36 Q 47 20 64 20 Q 81 20 81 36 L 79 56 Q 64 66 49 56 Z" fill="' + skinBase + '" stroke="#14100d" stroke-width="2.6"/>';

    var mouthSvg = isFemale
      ? '<path d="M 58.5 53.5 Q 61.5 51.5 64 52.8 Q 66.5 51.5 69.5 53.5 Q 64 57 58.5 53.5 Z" fill="' + (sup === 'vampire' ? '#8c1d2e' : '#b25258') + '"/>'
      : '<path d="M 58 55 Q 64 53 70 55" fill="none" stroke="#4d2c20" stroke-width="2"/>';

    layers.push(
      '<g>' +
        (race === 'elf' || race === 'goblin' || race === 'leshy' || sup === 'leshy' ? racialFeaturesSvg : '') +
        facePath +
        '<path d="M 61 44 L 64 49 L 66 48.5" fill="none" stroke="' + skinShadow + '" stroke-width="1.6"/>' +
        mouthSvg +
        (race === 'orc' || sup === 'vampire' || race === 'vampire' ? racialFeaturesSvg : '') +
        eyeSvg +
        scarSvg +
        beardSvg +
        hairSvg +
      '</g>'
    );

    // 6. Шолом / Корона / Діадема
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
        isFemale
          ? '<path d="M 50 25 L 52 15 L 58 21 L 64 11 L 70 21 L 76 15 L 78 25 Z" fill="#f0ca63" stroke="#120e0c" stroke-width="1.8"/>'
          : '<path d="M 48 24 L 46 10 L 56 18 L 64 8 L 72 18 L 82 10 L 80 24 Z" fill="#ebc55b" stroke="#120e0c" stroke-width="2"/>'
      );
    } else if (isFemale && isNoble && !helmVis) {
      layers.push('<path d="M 49 26 Q 64 20 79 26" fill="none" stroke="#dfb95e" stroke-width="2.2"/><circle cx="64" cy="22" r="2.3" fill="#f2d682"/>');
    }

    if (!STATIC_EQUIPMENT_ART) {
      layers.push(buildWeaponLayer(wpId));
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
