(function (DG) {
  'use strict';

  var SKIN_PALETTES = [
    { base: '#d9b194', shadow: '#b38366', highlight: '#ecc9b0' },
    { base: '#c99b7b', shadow: '#9f7052', highlight: '#dfb597' },
    { base: '#e2c2a8', shadow: '#ba9377', highlight: '#f2d9c4' },
    { base: '#b58464', shadow: '#8a5d41', highlight: '#cb9b7c' }
  ];

  var HAIR_COLORS = [
    '#2a1d17', // вороняче крило
    '#4a2e1d', // темний каштан
    '#6f4527', // русяво-рудий
    '#8b6738', // попелястий блондин
    '#19161b', // вугільно-чорний
    '#622419'  // темно-мідний
  ];

  var EYE_COLORS = ['#3b5978', '#3e5e3c', '#58412b', '#6d7885'];

  var offscreenCanvas = null;

  function getOffscreen() {
    if (!offscreenCanvas && typeof document !== 'undefined') {
      offscreenCanvas = document.createElement('canvas');
      offscreenCanvas.width = 24;
      offscreenCanvas.height = 24;
    }
    return offscreenCanvas;
  }

  function generateDNA(rng, gender) {
    return {
      skinIdx: DG.Utils.randInt(0, SKIN_PALETTES.length - 1, rng),
      hairIdx: DG.Utils.randInt(0, HAIR_COLORS.length - 1, rng),
      eyeIdx: DG.Utils.randInt(0, EYE_COLORS.length - 1, rng),
      hairStyle: gender === 'female'
        ? DG.Utils.randInt(0, 3, rng)
        : DG.Utils.randInt(0, 4, rng),
      beardStyle: gender === 'male' ? DG.Utils.randInt(0, 4, rng) : 0,
      baldTendency: gender === 'male' ? rng() : 0,
      browType: DG.Utils.randInt(0, 2, rng),
      cloakTint: DG.Utils.pick(['#472222', '#263447', '#2b3d2b', '#3b2b45', '#4f3a24'], rng)
    };
  }

  function mixDNA(dnaA, dnaB, gender, rng) {
    var a = dnaA || generateDNA(rng, gender);
    var b = dnaB || generateDNA(rng, gender);
    return {
      skinIdx: rng() < 0.5 ? a.skinIdx : b.skinIdx,
      hairIdx: rng() < 0.5 ? a.hairIdx : b.hairIdx,
      eyeIdx: rng() < 0.5 ? a.eyeIdx : b.eyeIdx,
      hairStyle: gender === 'female'
        ? DG.Utils.randInt(0, 3, rng)
        : DG.Utils.randInt(0, 4, rng),
      beardStyle: gender === 'male'
        ? (rng() < 0.65 ? (a.beardStyle || b.beardStyle || DG.Utils.randInt(1, 4, rng)) : DG.Utils.randInt(0, 4, rng))
        : 0,
      baldTendency: gender === 'male' ? ((a.baldTendency + b.baldTendency) * 0.5) : 0,
      browType: rng() < 0.5 ? a.browType : b.browType,
      cloakTint: rng() < 0.5 ? a.cloakTint : b.cloakTint
    };
  }

  function px(ctx, x, y, color, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w || 1, h || 1);
  }

  function drawProceduralPortraitFallback(targetCanvas, character, heraldryColor) {
    if (!targetCanvas || !character) return;
    var off = getOffscreen();
    if (!off) return;
    var octx = off.getContext('2d');
    var dna = character.dna || generateDNA(DG.Utils.createRng(character.id || 1), character.gender);
    var age = character.age || 0;
    var traits = character.traits || [];
    var isDead = character.isAlive === false;
    var injuries = character.injuries || [];
    var isSickly = traits.indexOf('sickly') !== -1 || (character.health != null && character.health < 45);
    var isScarred = traits.indexOf('scarred') !== -1 || injuries.indexOf('deep_scar') !== -1;
    var hasMissingEye = injuries.indexOf('missing_eye') !== -1;
    var hasBrokenNose = injuries.indexOf('broken_nose') !== -1;

    // Фон кам'яної ніші
    octx.fillStyle = '#141116';
    octx.fillRect(0, 0, 24, 24);
    px(octx, 1, 1, '#1d1820', 22, 22);
    px(octx, 3, 2, '#251f29', 18, 17);

    // Колір шкіри з урахуванням здоров'я й віку
    var skinSet = SKIN_PALETTES[dna.skinIdx % SKIN_PALETTES.length];
    var skinBase = skinSet.base;
    var skinShadow = skinSet.shadow;
    var skinHi = skinSet.highlight;

    if (isSickly) {
      skinBase = DG.Utils.lerpColor(skinBase, '#9ca88f', 0.36);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#6a755f', 0.38);
    } else if (age >= 60) {
      skinBase = DG.Utils.lerpColor(skinBase, '#cfc7bc', 0.26);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#9a8e82', 0.25);
    }

    // Сивина з віком
    var baseHair = HAIR_COLORS[dna.hairIdx % HAIR_COLORS.length];
    var hairColor = baseHair;
    if (age >= 65) {
      hairColor = DG.Utils.lerpColor(baseHair, '#dcdde0', 0.92);
    } else if (age >= 58) {
      hairColor = DG.Utils.lerpColor(baseHair, '#c7cad0', 0.74);
    } else if (age >= 48) {
      hairColor = DG.Utils.lerpColor(baseHair, '#9ea3ac', 0.45);
    } else if (age >= 38) {
      hairColor = DG.Utils.lerpColor(baseHair, '#7e838c', 0.16);
    }
    var hairDark = DG.Utils.lerpColor(hairColor, '#131115', 0.35);

    // Одяг / плащ / обладунки
    var cloak = heraldryColor || dna.cloakTint || '#3b2824';
    var cloakDark = DG.Utils.lerpColor(cloak, '#0f0d11', 0.45);
    var isBaby = age < 6;
    var isChild = age >= 6 && age < 13;
    var isTeen = age >= 13 && age < 16;

    // Плечі й комір
    if (isBaby || isChild) {
      px(octx, isBaby ? 7 : 6, 18, cloak, isBaby ? 10 : 12, 6);
      px(octx, isBaby ? 7 : 6, 18, cloakDark, 2, 6);
      px(octx, isBaby ? 15 : 16, 18, cloakDark, 2, 6);
      px(octx, 10, 17, skinShadow, 4, 2);
    } else {
      px(octx, 4, 17, cloak, 16, 7);
      px(octx, 4, 17, cloakDark, 3, 7);
      px(octx, 17, 17, cloakDark, 3, 7);
      // Металеві наплічники для дорослих правителів / воїнів (від 16 років)
      if (!isTeen && (character.isRuler || (character.baseStats && character.baseStats.combat >= 7))) {
        px(octx, 4, 17, '#646973', 4, 3);
        px(octx, 16, 17, '#646973', 4, 3);
        px(octx, 5, 17, '#9ba2ad', 2, 1);
        px(octx, 17, 17, '#9ba2ad', 2, 1);
      }
      // Золота застібка плаща
      if (character.isRuler) {
        px(octx, 11, 19, '#d6b057', 2, 2);
      }
      px(octx, 9, 15, skinShadow, 6, 3);
    }

    // Контур і форма обличчя
    var headTop = isBaby ? 8 : (isChild ? 7 : 5);
    var headH = isBaby ? 8 : (isChild ? 9 : 11);
    var headLeft = isBaby ? 8 : (isChild ? 8 : 7);
    var headW = isBaby ? 8 : (isChild ? 8 : 10);

    // Задній шар довгого волосся (для жінок або довговолосих чоловіків)
    if (!isBaby && character.gender === 'female') {
      px(octx, 5, headTop + 1, hairDark, 14, 12);
      px(octx, 6, headTop + 2, hairColor, 12, 10);
    } else if (!isBaby && dna.hairStyle === 2) {
      px(octx, 6, headTop + 2, hairDark, 12, 10);
    }

    // Обличчя
    px(octx, headLeft, headTop, skinBase, headW, headH);
    px(octx, headLeft, headTop + headH - 2, skinShadow, headW, 2);
    px(octx, headLeft + 1, headTop + 1, skinHi, headW - 2, 2);
    if (isBaby) {
      px(octx, headLeft + 1, headTop + 4, 'rgba(218, 115, 115, 0.35)', 2, 1);
      px(octx, headLeft + headW - 3, headTop + 4, 'rgba(218, 115, 115, 0.35)', 2, 1);
    }
    // Вуха
    px(octx, headLeft - 1, headTop + 4, skinShadow, 1, 3);
    px(octx, headLeft + headW, headTop + 4, skinShadow, 1, 3);

    // Очі
    var eyeColor = EYE_COLORS[dna.eyeIdx % EYE_COLORS.length];
    var eyeY = headTop + ((isBaby || isChild) ? 4 : 5);
    px(octx, headLeft + 2, eyeY, '#ebe4d6', 2, 1);
    px(octx, headLeft + headW - 4, eyeY, '#ebe4d6', 2, 1);
    px(octx, headLeft + 2, eyeY, eyeColor, 1, 1);
    px(octx, headLeft + headW - 3, eyeY, eyeColor, 1, 1);

    // Брови
    var browY = eyeY - 1;
    px(octx, headLeft + 2, browY, hairDark, 2, 1);
    px(octx, headLeft + headW - 4, browY, hairDark, 2, 1);

    // Зморшки (35+ та 55+)
    if (age >= 38) {
      px(octx, headLeft + 2, eyeY + 1, skinShadow, 2, 1);
      px(octx, headLeft + headW - 4, eyeY + 1, skinShadow, 2, 1);
    }
    if (age >= 52) {
      px(octx, headLeft + 3, headTop + 2, skinShadow, headW - 6, 1);
      px(octx, headLeft + 1, eyeY + 2, skinShadow, 1, 2);
      px(octx, headLeft + headW - 2, eyeY + 2, skinShadow, 1, 2);
    }

    // Ніс і рот (з урахуванням зламаного носа)
    var noseX = Math.floor(headLeft + headW / 2) - 1;
    px(octx, noseX, eyeY + 1, hasBrokenNose ? '#8f524c' : skinShadow, 2, 2);
    if (hasBrokenNose) {
      px(octx, noseX + 1, eyeY + 2, '#693430', 1, 1);
    }
    px(octx, noseX - 1, eyeY + 4, '#6b3e35', 3, 1);

    // Борода і вуса (тільки для чоловіків від 18+ років, посилюється з віком)
    if (character.gender === 'male' && age >= 18) {
      var beardStyle = dna.beardStyle;
      if (age >= 45 && beardStyle === 0) beardStyle = 1; // зрілі лорди часто відрощують щетину

      if (beardStyle === 1) {
        // Коротка доглянута борода
        px(octx, headLeft, eyeY + 3, hairDark, 1, 4);
        px(octx, headLeft + headW - 1, eyeY + 3, hairDark, 1, 4);
        px(octx, headLeft + 1, eyeY + 5, hairColor, headW - 2, 2);
      } else if (beardStyle === 2) {
        // Пишна борода воїна (довша у старості)
        var bLen = age >= 58 ? 5 : 3;
        px(octx, headLeft, eyeY + 3, hairColor, headW, bLen);
        px(octx, noseX - 1, eyeY + 4, '#6b3e35', 3, 1);
        px(octx, headLeft + 2, eyeY + 4 + bLen - 1, hairDark, headW - 4, 1);
      } else if (beardStyle === 3) {
        // Вуса й борідка клином
        px(octx, noseX - 2, eyeY + 3, hairDark, 5, 1);
        px(octx, noseX - 1, eyeY + 5, hairColor, 3, age >= 55 ? 4 : 2);
      } else if (beardStyle === 4) {
        // Щетина + бакенбарди
        px(octx, headLeft, eyeY + 2, hairDark, 1, 4);
        px(octx, headLeft + headW - 1, eyeY + 2, hairDark, 1, 4);
        px(octx, headLeft + 2, eyeY + 5, skinShadow, headW - 4, 2);
      }
    }

    // Верхнє волосся та лобні залисини у старості
    var receding = character.gender === 'male' && age >= 50 && dna.baldTendency > 0.55;
    if (receding) {
      px(octx, headLeft, headTop, hairDark, 2, 2);
      px(octx, headLeft + headW - 2, headTop, hairDark, 2, 2);
      px(octx, headLeft + 2, headTop - 1, hairColor, headW - 4, 1);
    } else {
      px(octx, headLeft, headTop - 1, hairColor, headW, 2);
      px(octx, headLeft - 1, headTop, hairDark, 1, isChild ? 3 : 4);
      px(octx, headLeft + headW, headTop, hairDark, 1, isChild ? 3 : 4);
      if (character.gender === 'female') {
        px(octx, headLeft + 1, headTop, hairColor, 3, 2);
        px(octx, headLeft + headW - 4, headTop, hairColor, 3, 2);
      } else if (dna.hairStyle === 1) {
        px(octx, headLeft + 1, headTop, hairDark, headW - 3, 2);
      } else if (dna.hairStyle === 3) {
        px(octx, headLeft + 2, headTop - 2, hairColor, headW - 4, 2);
      }
    }

    // Шрам через щоку/око
    if (isScarred || (character.baseStats && character.baseStats.combat >= 10 && age >= 30)) {
      px(octx, headLeft + 6, eyeY - 1, '#9e3b3b', 1, 1);
      px(octx, headLeft + 7, eyeY, '#8b2f2f', 1, 1);
      px(octx, headLeft + 7, eyeY + 1, '#b96969', 1, 1);
      px(octx, headLeft + 8, eyeY + 2, '#9e3b3b', 1, 1);
    }

    // Пов'язка на втрачене око
    if (hasMissingEye) {
      px(octx, headLeft + 1, eyeY - 1, '#181419', 3, 2);
      px(octx, headLeft, eyeY - 2, '#2d242b', 2, 1);
      px(octx, headLeft + 4, eyeY, '#2d242b', headW - 4, 1);
    }

    // Корона / діадема голови Дому або сталевий обруч вільного капітана
    if (character.isRuler && character.hasCrown !== false) {
      px(octx, headLeft, headTop - 2, '#b99342', headW, 1);
      px(octx, headLeft + 1, headTop - 3, '#e7c56e', 2, 1);
      px(octx, noseX, headTop - 3, '#e7c56e', 2, 1);
      px(octx, headLeft + headW - 3, headTop - 3, '#e7c56e', 2, 1);
      if (traits.indexOf('cruel') !== -1) {
        px(octx, noseX, headTop - 3, '#a62626', 1, 1);
      }
    } else if (character.isRuler && character.hasCrown === false) {
      // Сталева пов'язка-обруч для безземельного ватажка
      px(octx, headLeft, headTop - 1, '#6f7782', headW, 1);
      px(octx, noseX, headTop - 1, '#b6bec9', 2, 1);
    } else if (isTeen && character.gender === 'female') {
      px(octx, headLeft + 2, headTop - 2, '#a98c53', headW - 4, 1);
    }

    // Вивід на цільовий canvas із піксельною чіткістю (фолбек)
    var tctx = targetCanvas.getContext('2d');
    tctx.save();
    tctx.imageSmoothingEnabled = false;
    tctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    if (isDead) {
      tctx.filter = 'grayscale(82%) sepia(28%) brightness(82%)';
    }
    tctx.drawImage(off, 0, 0, targetCanvas.width, targetCanvas.height);
    tctx.restore();
  }

  // Каталог 104 живописних портретів CK3 із метаданими для характеру, віку, регіону та ролі
  var PORTRAIT_CATALOG = [
    // Північні та базові чоловіки (дорослі)
    { key: 'm_n_cruel', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['cruel', 'scarred', 'greedy'] },
    { key: 'm_n_just', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['noble', 'brave', 'resilient'] },
    { key: 'm_n_greedy', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['greedy', 'cunning'] },
    { key: 'm_n_zealous', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['brave', 'cruel', 'zealous'] },
    { key: 'm_n_paranoid', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['cunning', 'frail', 'paranoid'] },
    { key: 'm_n_giant', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['giant', 'strong', 'scarred'] },
    { key: 'm_n_scholar', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['genius', 'scholar', 'eloquent'] },
    { key: 'm_n_sickly', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['sickly', 'frail'] },
    { key: 'm_n_charismatic', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['eloquent', 'noble', 'attractive'] },
    { key: 'm_base_01', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['strong', 'scarred', 'veteran'] },
    { key: 'm_base_02', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['brave', 'noble'] },
    { key: 'm_base_04', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['cunning', 'eloquent'] },
    { key: 'm_base_05', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['strong', 'brave', 'resilient'] },
    { key: 'm_base_07', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['scarred', 'veteran'], injuries: ['missing_eye'] },
    { key: 'm_base_08', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['veteran', 'scarred', 'strong'] },
    { key: 'm_base_09', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['noble', 'brave'] },
    { key: 'm_base_10', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['veteran', 'scarred'] },
    { key: 'm_base_11', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['noble', 'brave'] },
    { key: 'm_base_12', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['resilient'], isKing: true },
    { key: 'm_base_13', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['cunning', 'greedy'] },
    { key: 'm_base_14', gender: 'male', ageGroup: 'adult', region: 'north', traits: ['strong', 'resilient'] },
    { key: 'm_base_15', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['eloquent', 'noble'] },
    { key: 'm_base_16', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['scarred', 'veteran'], injuries: ['missing_eye'] },
    { key: 'm_base_17', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['veteran', 'strong'] },
    { key: 'm_base_18', gender: 'male', ageGroup: 'adult', region: 'any', traits: ['brave', 'noble'] },

    // Південні чоловіки (дорослі)
    { key: 'm_s_emperor', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['noble', 'eloquent'], isKing: true },
    { key: 'm_s_viper', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['cunning', 'cruel'] },
    { key: 'm_s_merchant', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['greedy', 'eloquent'] },
    { key: 'm_s_general', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['scarred', 'veteran', 'brave'], injuries: ['missing_eye'] },
    { key: 'm_s_arrogant', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['noble', 'greedy'] },
    { key: 'm_s_stoic', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['genius', 'resilient', 'veteran'] },
    { key: 'm_s_hedonist', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['greedy', 'frail'] },
    { key: 'm_s_chivalrous', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['brave', 'noble'] },
    { key: 'm_s_exile', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['cruel', 'scarred', 'resilient'] },
    { key: 'm_s_01', gender: 'male', ageGroup: 'adult', region: 'south', traits: ['eloquent', 'cunning'] },

    // Жінки (дорослі)
    { key: 'f_p_cruel', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['cruel', 'cunning'] },
    { key: 'f_p_pious', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['noble', 'eloquent'] },
    { key: 'f_p_scholar', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['genius', 'scholar'] },
    { key: 'f_s_empress', gender: 'female', ageGroup: 'adult', region: 'south', traits: ['noble', 'eloquent'], isKing: true },
    { key: 'f_p_valkyrie', gender: 'female', ageGroup: 'adult', region: 'north', traits: ['strong', 'brave', 'scarred'] },
    { key: 'f_p_ambitious', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['greedy', 'cunning', 'noble'] },
    { key: 'f_p_mystic', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['cunning', 'genius'] },
    { key: 'f_p_sickly', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['sickly', 'frail'] },
    { key: 'f_p_charismatic', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['eloquent', 'attractive'] },
    { key: 'f_base_01', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['noble', 'eloquent'] },
    { key: 'f_base_02', gender: 'female', ageGroup: 'adult', region: 'north', traits: ['strong', 'brave'] },
    { key: 'f_base_03', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['cunning', 'frail'] },
    { key: 'f_base_05', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['cunning', 'noble'] },
    { key: 'f_base_07', gender: 'female', ageGroup: 'adult', region: 'north', traits: ['brave', 'scarred'] },
    { key: 'f_base_08', gender: 'female', ageGroup: 'adult', region: 'any', traits: ['genius', 'resilient'] },
    { key: 'f_base_09', gender: 'female', ageGroup: 'adult', region: 'north', traits: ['strong', 'veteran'] },
    { key: 'f_base_10', gender: 'female', ageGroup: 'adult', region: 'north', traits: ['brave', 'veteran'] },
    { key: 'f_s_01', gender: 'female', ageGroup: 'adult', region: 'south', traits: ['eloquent', 'noble'] },
    { key: 'f_s_02', gender: 'female', ageGroup: 'adult', region: 'south', traits: ['noble', 'greedy'] },

    // Сиві старійшини (55+)
    { key: 'elder_m_king_north', gender: 'male', ageGroup: 'elder', region: 'north', traits: ['noble', 'resilient'], isKing: true },
    { key: 'elder_m_01', gender: 'male', ageGroup: 'elder', region: 'north', traits: ['strong', 'resilient'], isKing: true },
    { key: 'elder_m_02', gender: 'male', ageGroup: 'elder', region: 'any', traits: ['cunning', 'frail', 'cruel'] },
    { key: 'elder_m_03', gender: 'male', ageGroup: 'elder', region: 'north', traits: ['veteran', 'scarred', 'brave'], injuries: ['missing_eye'] },
    { key: 'elder_m_04', gender: 'male', ageGroup: 'elder', region: 'any', traits: ['genius', 'eloquent', 'cunning'] },
    { key: 'elder_m_05', gender: 'male', ageGroup: 'elder', region: 'south', traits: ['noble', 'eloquent'], isKing: true },
    { key: 'elder_f_queen', gender: 'female', ageGroup: 'elder', region: 'any', traits: ['noble', 'resilient'], isKing: true },
    { key: 'elder_f_01', gender: 'female', ageGroup: 'elder', region: 'north', traits: ['noble', 'eloquent'] },
    { key: 'elder_f_02', gender: 'female', ageGroup: 'elder', region: 'north', traits: ['resilient', 'brave'] },
    { key: 'elder_f_03', gender: 'female', ageGroup: 'elder', region: 'any', traits: ['cunning', 'genius'] },
    { key: 'elder_f_04', gender: 'female', ageGroup: 'elder', region: 'any', traits: ['sickly', 'cunning'] },

    // Діти та підлітки
    { key: 'child_m_toddler', gender: 'male', ageGroup: 'toddler', region: 'any', traits: [] },
    { key: 'child_f_toddler', gender: 'female', ageGroup: 'toddler', region: 'any', traits: [] },
    { key: 'child_dark_toddler', gender: 'any', ageGroup: 'toddler', region: 'any', traits: ['cruel', 'cunning', 'sickly'] },
    { key: 'child_m_01', gender: 'male', ageGroup: 'child', region: 'any', traits: [] },
    { key: 'child_m_02', gender: 'male', ageGroup: 'child', region: 'north', traits: ['strong', 'brave'] },
    { key: 'child_f_01', gender: 'female', ageGroup: 'child', region: 'any', traits: [] },
    { key: 'teen_m_01', gender: 'male', ageGroup: 'teen', region: 'north', traits: ['brave'] },
    { key: 'teen_m_02', gender: 'male', ageGroup: 'teen', region: 'any', traits: ['strong', 'noble'] },
    { key: 'teen_m_03', gender: 'male', ageGroup: 'teen', region: 'north', traits: [] },
    { key: 'teen_m_04', gender: 'male', ageGroup: 'teen', region: 'any', traits: ['brave', 'noble'] },
    { key: 'teen_m_south', gender: 'male', ageGroup: 'teen', region: 'south', traits: ['eloquent'] },
    { key: 'teen_m_brooding', gender: 'male', ageGroup: 'teen', region: 'any', traits: ['cruel', 'cunning'] },
    { key: 'teen_f_01', gender: 'female', ageGroup: 'teen', region: 'any', traits: ['noble'] },
    { key: 'teen_f_02', gender: 'female', ageGroup: 'teen', region: 'any', traits: ['eloquent'] },
    { key: 'teen_f_03', gender: 'female', ageGroup: 'teen', region: 'any', traits: ['brave'] },

    // Радники
    { key: 'c_maester', gender: 'male', ageGroup: 'council', region: 'any', traits: ['genius'], role: 'maester' },
    { key: 'c_maester_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['genius'], role: 'maester' },
    { key: 'c_steward', gender: 'male', ageGroup: 'council', region: 'any', traits: ['greedy'], role: 'treasurer' },
    { key: 'c_steward_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['greedy'], role: 'treasurer' },
    { key: 'c_spymaster', gender: 'male', ageGroup: 'council', region: 'any', traits: ['cunning'], role: 'spymaster' },
    { key: 'c_spymaster_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['cunning'], role: 'spymaster' },
    { key: 'c_chancellor', gender: 'male', ageGroup: 'council', region: 'any', traits: ['eloquent'], role: 'chancellor' },
    { key: 'c_chancellor_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['eloquent'], role: 'chancellor' },
    { key: 'c_marshal', gender: 'male', ageGroup: 'council', region: 'any', traits: ['veteran'], role: 'marshal' },
    { key: 'c_marshal_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['veteran'], role: 'marshal' },
    { key: 'c_monk', gender: 'male', ageGroup: 'council', region: 'any', traits: ['noble'], role: 'monk' },
    { key: 'c_monk_2', gender: 'male', ageGroup: 'council', region: 'any', traits: ['noble'], role: 'monk' },

    // Надприродні правителі (9 походжень)
    { key: 'orig_cursed_knight', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'cursed_knight' },
    { key: 'orig_cursed_knight_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'cursed_knight' },
    { key: 'orig_vampire', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'vampire' },
    { key: 'orig_vampire_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'vampire' },
    { key: 'orig_necromancer', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'necromancer' },
    { key: 'orig_necromancer_lich', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'necromancer' },
    { key: 'orig_werewolf', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'werewolf' },
    { key: 'orig_werewolf_beast', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'werewolf' },
    { key: 'orig_witch_elder', gender: 'female', ageGroup: 'origin', region: 'any', origin: 'witch' },
    { key: 'orig_witch_young', gender: 'female', ageGroup: 'origin', region: 'any', origin: 'witch' },
    { key: 'orig_dhampir', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'dhampir' },
    { key: 'orig_dhampir_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'dhampir' },
    { key: 'orig_leshy', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'leshy' },
    { key: 'orig_leshy_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'leshy' },
    { key: 'orig_plague_doctor', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'plague_doctor' },
    { key: 'orig_plague_doctor_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'plague_doctor' },
    { key: 'orig_ulfhednar', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'ulfhednar' },
    { key: 'orig_ulfhednar_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'ulfhednar' },

    // NPC фракцій і світу
    { key: 'npc_dwarf_king', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_dwarf_smith', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_elf_lord', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_elf_lady', gender: 'female', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_orc_warchief', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_cursed_regent', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_innkeeper', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_smuggler', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_herald', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true }
  ];

  function hashKey(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function scoreCandidate(entry, character, context, usedSet) {
    var score = 0;
    var traits = (character && character.traits) || [];
    var injuries = (character && character.injuries) || [];
    var region = (context && context.region) || (character && character.region) || 'any';
    var isKing = Boolean((context && context.isKing) || (character && character.hasCrown && character.isRuler && (context && context.isRoyalHouse)));

    if (usedSet && usedSet[entry.key]) score -= 5000;
    if (entry.region !== 'any' && region !== 'any') {
      score += (entry.region === region) ? 14 : -18;
    }
    if (isKing && entry.isKing) score += 28;
    if (!isKing && entry.isKing) score -= 8;

    for (var i = 0; i < traits.length; i++) {
      if (entry.traits && entry.traits.indexOf(traits[i]) !== -1) {
        score += 22;
      }
    }
    if (injuries.indexOf('missing_eye') !== -1) {
      if (entry.injuries && entry.injuries.indexOf('missing_eye') !== -1) score += 40;
    } else if (entry.injuries && entry.injuries.indexOf('missing_eye') !== -1) {
      score -= 10;
    }

    // Детермінований tie-breaker на базі id/імені, щоб без збігу рис кожен мав своє обличчя
    var tie = hashKey((character && (character.id || character.name)) + ':' + entry.key) % 13;
    return score + tie * 0.1;
  }

  function pickBestFromGroup(ageGroup, gender, character, context, usedSet) {
    var pool = PORTRAIT_CATALOG.filter(function (e) {
      if (e.ageGroup !== ageGroup) return false;
      if (e.gender === 'any' || !gender) return true;
      return e.gender === gender;
    });
    if (!pool.length) {
      pool = PORTRAIT_CATALOG.filter(function (e) { return e.ageGroup === ageGroup; });
    }
    if (!pool.length) return 'm_base_01';

    var best = pool[0];
    var bestScore = -1e9;
    for (var i = 0; i < pool.length; i++) {
      var sc = scoreCandidate(pool[i], character, context, usedSet);
      if (sc > bestScore) {
        bestScore = sc;
        best = pool[i];
      }
    }
    return best.key;
  }

  var SUPERNATURAL_ORIGINS = {
    cursed_knight: 1,
    vampire: 1,
    necromancer: 1,
    werewolf: 1,
    witch: 1,
    dhampir: 1,
    leshy: 1,
    plague_doctor: 1,
    ulfhednar: 1
  };
  var pendingDraws = {};
  var assetsHooked = false;

  function ensureAssetsHook() {
    if (assetsHooked) return;
    if (DG.Assets && typeof DG.Assets.onLoad === 'function') {
      assetsHooked = true;
      DG.Assets.onLoad(function (assetKey) {
        if (!assetKey || !pendingDraws[assetKey]) return;
        var queue = pendingDraws[assetKey];
        delete pendingDraws[assetKey];
        for (var i = 0; i < queue.length; i++) {
          var item = queue[i];
          if (item && item.canvas && item.canvas.isConnected !== false) {
            drawPaintedPortrait(item.canvas, item.character, item.heraldryColor, item.context);
          }
        }
      });
    }
  }

  function resolveSupernaturalOriginKey(character, context) {
    if (!character) return null;
    var sc = character.specialClass || '';
    var cur = character.curse || '';
    var orig = sc || cur || character.originId || (context && context.originId) || '';
    if (!orig) return null;
    var alt = (hashKey(character.id || character.name || '') % 2 === 1);
    if (orig === 'cursed_knight') return alt ? 'orig_cursed_knight_2' : 'orig_cursed_knight';
    if (orig === 'vampire') return alt ? 'orig_vampire_2' : 'orig_vampire';
    if (orig === 'necromancer') return ((character.age || 25) >= 50 || alt) ? 'orig_necromancer_lich' : 'orig_necromancer';
    if (orig === 'werewolf') return character.werewolfBeastMode ? 'orig_werewolf_beast' : 'orig_werewolf';
    if (orig === 'witch') return ((character.age || 30) < 40) ? 'orig_witch_young' : 'orig_witch_elder';
    if (orig === 'dhampir') return alt ? 'orig_dhampir_2' : 'orig_dhampir';
    if (orig === 'leshy') return alt ? 'orig_leshy_2' : 'orig_leshy';
    if (orig === 'plague_doctor') return alt ? 'orig_plague_doctor_2' : 'orig_plague_doctor';
    if (orig === 'ulfhednar') return alt ? 'orig_ulfhednar_2' : 'orig_ulfhednar';
    return null;
  }

  function resolvePortraitKey(character, context) {
    if (!character) return 'm_base_01';
    if (character.npcPortraitKey) return character.npcPortraitKey;

    var supKey = resolveSupernaturalOriginKey(character, context);
    if (supKey) return supKey;

    if (character.councilRole) {
      var role = character.councilRole === 'treasurer' ? 'steward' : character.councilRole;
      var altC = (hashKey(character.id || character.name || role) % 2 === 1);
      var cKey = 'c_' + role + (altC ? '_2' : '');
      var existsC = PORTRAIT_CATALOG.some(function (e) { return e.key === cKey; });
      if (existsC) return cKey;
      return 'c_' + role;
    }

    var gender = character.gender || 'male';
    var age = (typeof character.age === 'number') ? character.age : 25;
    var traits = character.traits || [];
    var isImmortal = Boolean(character.immortal || character.curse === 'vampire' || character.specialClass === 'leshy');

    if (age < 8 && !isImmortal) {
      if (traits.indexOf('cruel') !== -1 || (traits.indexOf('cunning') !== -1 && traits.indexOf('sickly') !== -1)) {
        return 'child_dark_toddler';
      }
      return gender === 'female' ? 'child_f_toddler' : 'child_m_toddler';
    }
    if (age < 14 && !isImmortal) {
      if (gender === 'female') return 'child_f_01';
      return (traits.indexOf('strong') !== -1 || traits.indexOf('brave') !== -1) ? 'child_m_02' : 'child_m_01';
    }
    if (age < 18 && !isImmortal) {
      if (character.teenPortraitKey) return character.teenPortraitKey;
      return pickBestFromGroup('teen', gender, character, context, null);
    }
    if (age >= 55 && !isImmortal) {
      if (character.elderPortraitKey) return character.elderPortraitKey;
      return pickBestFromGroup('elder', gender, character, context, null);
    }

    if (character.adultPortraitKey) return character.adultPortraitKey;
    return pickBestFromGroup('adult', gender, character, context, null);
  }

  function assignUniqueHousePortraits(state) {
    if (!state) return;
    var usedAdult = {};
    var usedElder = {};
    var usedTeen = {};
    var toPreload = [];

    function registerChar(ch, house) {
      if (!ch) return;
      if (ch.npcPortraitKey) {
        toPreload.push(ch.npcPortraitKey);
        return;
      }
      var supKey = resolveSupernaturalOriginKey(ch);
      if (supKey) {
        toPreload.push(supKey);
        return;
      }

      var ctx = {
        region: house ? (house.kingdomIndex === 1 ? 'south' : 'north') : (ch.region || 'any'),
        isKing: Boolean(house && house.isKing && ch.isRuler),
        isRoyalHouse: Boolean(house && house.isKing)
      };
      var g = ch.gender || 'male';
      var age = (typeof ch.age === 'number') ? ch.age : 25;

      if (age >= 55) {
        if (!ch.elderPortraitKey || usedElder[ch.elderPortraitKey]) {
          ch.elderPortraitKey = pickBestFromGroup('elder', g, ch, ctx, usedElder);
        }
        usedElder[ch.elderPortraitKey] = true;
      } else if (age >= 18) {
        if (!ch.adultPortraitKey || usedAdult[ch.adultPortraitKey]) {
          ch.adultPortraitKey = pickBestFromGroup('adult', g, ch, ctx, usedAdult);
        }
        usedAdult[ch.adultPortraitKey] = true;
      } else if (age >= 14) {
        if (!ch.teenPortraitKey || usedTeen[ch.teenPortraitKey]) {
          ch.teenPortraitKey = pickBestFromGroup('teen', g, ch, ctx, usedTeen);
        }
        usedTeen[ch.teenPortraitKey] = true;
      }

      toPreload.push(resolvePortraitKey(ch, ctx));
    }

    var houses = Array.isArray(state.houses) ? state.houses : [];
    for (var i = 0; i < houses.length; i++) {
      var h = houses[i];
      if (!h || h.isPlayer) continue;
      if (h.lord) registerChar(h.lord, h);
      var heirs = h.heirs || h.candidates || [];
      for (var j = 0; j < heirs.length; j++) {
        registerChar(heirs[j], h);
      }
    }

    if (state.characters && state.dynasty && state.dynasty.currentLordId &&
        state.originId && SUPERNATURAL_ORIGINS[state.originId]) {
      var curLord = state.characters[state.dynasty.currentLordId];
      if (curLord && !curLord.originId) {
        curLord.originId = state.originId;
      }
    }

    if (state.characters) {
      var pHouse = houses.find(function (h) { return h && h.isPlayer; }) || null;
      var cIds = Object.keys(state.characters);
      for (var k = 0; k < cIds.length; k++) {
        var ch = state.characters[cIds[k]];
        if (ch && ch.isAlive !== false) registerChar(ch, pHouse);
      }
    }

    if (state.council && state.council.members) {
      var roles = Object.keys(state.council.members);
      for (var r = 0; r < roles.length; r++) {
        var cm = state.council.members[roles[r]];
        if (cm) toPreload.push(resolvePortraitKey(cm));
      }
    }

    if (DG.Assets && typeof DG.Assets.preloadPortraitKeys === 'function') {
      DG.Assets.preloadPortraitKeys(toPreload);
    }
  }

  function drawPaintedPortrait(targetCanvas, character, heraldryColor, context) {
    if (!DG.Assets || typeof DG.Assets.getPortraitImage !== 'function') return false;
    var key = resolvePortraitKey(character, context);
    var img = DG.Assets.getPortraitImage(key);
    if (!img) {
      ensureAssetsHook();
      var cacheKey = 'portrait_' + key;
      if (!pendingDraws[cacheKey]) pendingDraws[cacheKey] = [];
      pendingDraws[cacheKey].push({
        canvas: targetCanvas,
        character: character,
        heraldryColor: heraldryColor,
        context: context
      });
      return false;
    }

    var tctx = targetCanvas.getContext('2d');
    var w = targetCanvas.width;
    var h = targetCanvas.height;
    tctx.save();
    tctx.imageSmoothingEnabled = true;
    tctx.clearRect(0, 0, w, h);

    if (character.isAlive === false) {
      tctx.filter = 'grayscale(82%) sepia(28%) brightness(78%)';
    }
    var scale = Math.max(w / img.width, h / img.height);
    var dw = img.width * scale;
    var dh = img.height * scale;
    var dx = (w - dw) * 0.5;
    var dy = (h - dh) * 0.2;
    tctx.drawImage(img, dx, dy, dw, dh);
    tctx.filter = 'none';

    // Нижня тінь + легкий акцент кольору Дому
    if (typeof tctx.createLinearGradient === 'function') {
      var vGrad = tctx.createLinearGradient(0, h * 0.65, 0, h);
      vGrad.addColorStop(0, 'rgba(10, 8, 12, 0)');
      vGrad.addColorStop(1, 'rgba(10, 8, 12, 0.72)');
      tctx.fillStyle = vGrad;
      tctx.fillRect(0, h * 0.65, w, h * 0.35);
    }
    if (heraldryColor) {
      tctx.fillStyle = heraldryColor;
      tctx.fillRect(0, h - Math.max(2, Math.round(h * 0.04)), w, Math.max(2, Math.round(h * 0.04)));
    }
    if (character.isRuler) {
      tctx.strokeStyle = character.hasCrown !== false ? 'rgba(218, 180, 92, 0.75)' : 'rgba(164, 174, 188, 0.55)';
      tctx.lineWidth = Math.max(1.5, w * 0.03);
      tctx.strokeRect(1, 1, w - 2, h - 2);
    }
    tctx.restore();
    return true;
  }

  function drawPortraitWithPaintedSupport(targetCanvas, character, heraldryColor, context) {
    if (!targetCanvas || !character) return;
    if (drawPaintedPortrait(targetCanvas, character, heraldryColor, context)) {
      return;
    }
    drawProceduralPortraitFallback(targetCanvas, character, heraldryColor);
  }

  DG.Portrait = {
    PORTRAIT_CATALOG: PORTRAIT_CATALOG,
    generateDNA: generateDNA,
    mixDNA: mixDNA,
    resolvePortraitKey: resolvePortraitKey,
    assignUniqueHousePortraits: assignUniqueHousePortraits,
    drawPortrait: drawPortraitWithPaintedSupport
  };
})(window.DG = window.DG || {});
