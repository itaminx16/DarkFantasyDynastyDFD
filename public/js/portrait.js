(function (DG) {
  'use strict';

  var SKIN_PALETTES = [
    { base: '#dfba9c', mid: '#c79b7c', shadow: '#9a6e52', deep: '#6e4934', highlight: '#f3d8c2', blush: 'rgba(205, 108, 102, 0.24)' },
    { base: '#cfa080', mid: '#b58362', shadow: '#875b40', deep: '#5e3c28', highlight: '#e6bfa3', blush: 'rgba(196, 98, 92, 0.22)' },
    { base: '#e8cab2', mid: '#cfa98e', shadow: '#a47d64', deep: '#775641', highlight: '#fae4d2', blush: 'rgba(214, 114, 114, 0.26)' },
    { base: '#b98867', mid: '#9e6e4e', shadow: '#724a32', deep: '#4f311f', highlight: '#d2a384', blush: 'rgba(176, 86, 80, 0.20)' },
    { base: '#d4b39c', mid: '#b8947c', shadow: '#8d6c57', deep: '#624838', highlight: '#e9cfbd', blush: 'rgba(198, 106, 104, 0.22)' }
  ];

  var HAIR_COLORS = [
    '#241813', // вороняче крило
    '#4c2e1c', // темний каштан
    '#7a4b26', // русяво-рудий
    '#a37d46', // пшенично-русявий
    '#18161c', // вугільно-чорний
    '#782c1d', // темно-мідний
    '#5e4a38', // попелясто-каштановий
    '#c6a66c'  // світле золото
  ];

  var EYE_COLORS = ['#3b6387', '#3f6b47', '#66482c', '#6c7c8c', '#4b4068', '#526e5c'];

  var CLOAK_PALETTES = ['#4f2326', '#26384e', '#2c4230', '#412e4d', '#5a4026', '#2f454c', '#5e2b3a'];

  function hashKey(str) {
    var s = String(str || '');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function normalizeGender(character) {
    if (!character) return 'male';
    var g = character.gender;
    if (g === 'female' || g === 'F' || g === 'f' || g === 'жінка') return 'female';
    if (g === 'male' || g === 'M' || g === 'm' || g === 'чоловік') return 'male';
    // Автовизначення за іменем для сумісності зі старими сейвами без поля gender
    if (character.name && DG.Data && Array.isArray(DG.Data.FEMALE_NAMES)) {
      var baseName = String(character.name).split(' ')[0];
      if (DG.Data.FEMALE_NAMES.indexOf(baseName) !== -1) return 'female';
    }
    if (character.specialClass === 'witch' || character.isWitch || character.originId === 'witch') {
      return 'female';
    }
    return 'male';
  }

  function generateDNA(rng, gender) {
    var r = rng || Math.random;
    var g = gender === 'female' ? 'female' : 'male';
    return {
      skinIdx: DG.Utils.randInt(0, SKIN_PALETTES.length - 1, r),
      hairIdx: DG.Utils.randInt(0, HAIR_COLORS.length - 1, r),
      eyeIdx: DG.Utils.randInt(0, EYE_COLORS.length - 1, r),
      hairStyle: g === 'female'
        ? DG.Utils.randInt(0, 5, r)
        : DG.Utils.randInt(0, 5, r),
      beardStyle: g === 'male' ? DG.Utils.randInt(0, 4, r) : 0,
      baldTendency: g === 'male' ? Number(r().toFixed(2)) : 0,
      browType: DG.Utils.randInt(0, 2, r),
      faceShape: DG.Utils.randInt(0, 2, r),
      ornament: DG.Utils.randInt(0, 3, r),
      cloakTint: DG.Utils.pick(CLOAK_PALETTES, r)
    };
  }

  function mixDNA(dnaA, dnaB, gender, rng) {
    var r = rng || Math.random;
    var g = gender === 'female' ? 'female' : 'male';
    var a = dnaA || generateDNA(r, g);
    var b = dnaB || generateDNA(r, g);
    return {
      skinIdx: r() < 0.5 ? (a.skinIdx || 0) : (b.skinIdx || 0),
      hairIdx: r() < 0.48 ? (a.hairIdx || 0) : (r() < 0.92 ? (b.hairIdx || 0) : DG.Utils.randInt(0, HAIR_COLORS.length - 1, r)),
      eyeIdx: r() < 0.5 ? (a.eyeIdx || 0) : (b.eyeIdx || 0),
      hairStyle: DG.Utils.randInt(0, 5, r),
      beardStyle: g === 'male'
        ? (r() < 0.65 ? (a.beardStyle || b.beardStyle || DG.Utils.randInt(1, 4, r)) : DG.Utils.randInt(0, 4, r))
        : 0,
      baldTendency: g === 'male' ? Number((((a.baldTendency || 0) + (b.baldTendency || 0)) * 0.5).toFixed(2)) : 0,
      browType: r() < 0.5 ? (a.browType || 0) : (b.browType || 0),
      faceShape: r() < 0.5 ? (a.faceShape || 0) : (b.faceShape || 0),
      ornament: DG.Utils.randInt(0, 3, r),
      cloakTint: r() < 0.5 ? (a.cloakTint || CLOAK_PALETTES[0]) : (b.cloakTint || CLOAK_PALETTES[1])
    };
  }

  // Каталог 104 живописних портретів CK3 із суворими метаданими статі, віку, регіону та ролі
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

    // Діти та підлітки (суворо за статтю!)
    { key: 'child_m_toddler', gender: 'male', ageGroup: 'toddler', region: 'any', traits: [] },
    { key: 'child_f_toddler', gender: 'female', ageGroup: 'toddler', region: 'any', traits: [] },
    { key: 'child_dark_toddler', gender: 'male', ageGroup: 'toddler', region: 'any', traits: ['cruel', 'cunning', 'sickly'] },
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

    // Радники (усі 12 PNG-асетів чоловічі — для жінок-радниць підбираються жіночі портрети!)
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

    // Надприродні правителі (9 походжень — сувора прив'язка статі)
    { key: 'orig_cursed_knight', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'cursed_knight' },
    { key: 'orig_cursed_knight_2', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'cursed_knight' },
    { key: 'orig_vampire', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'vampire' },
    { key: 'orig_vampire_2', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'vampire' },
    { key: 'orig_necromancer', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'necromancer' },
    { key: 'orig_necromancer_lich', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'necromancer' },
    { key: 'orig_werewolf', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'werewolf' },
    { key: 'orig_werewolf_beast', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'werewolf' },
    { key: 'orig_witch_elder', gender: 'female', ageGroup: 'origin', region: 'any', origin: 'witch' },
    { key: 'orig_witch_young', gender: 'female', ageGroup: 'origin', region: 'any', origin: 'witch' },
    { key: 'orig_dhampir', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'dhampir' },
    { key: 'orig_dhampir_2', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'dhampir' },
    { key: 'orig_leshy', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'leshy' },
    { key: 'orig_leshy_2', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'leshy' },
    { key: 'orig_plague_doctor', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'plague_doctor' },
    { key: 'orig_plague_doctor_2', gender: 'any', ageGroup: 'origin', region: 'any', origin: 'plague_doctor' },
    { key: 'orig_ulfhednar', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'ulfhednar' },
    { key: 'orig_ulfhednar_2', gender: 'male', ageGroup: 'origin', region: 'any', origin: 'ulfhednar' },

    // NPC фракцій і світу
    { key: 'npc_dwarf_king', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_dwarf_smith', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_elf_lord', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_elf_lady', gender: 'female', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_orc_warchief', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_cursed_regent', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_innkeeper', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_smuggler', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },
    { key: 'npc_herald', gender: 'male', ageGroup: 'npc', region: 'any', isNpc: true },

    // Расові тематичні портрети
    { key: 'race_dwarf_warrior', gender: 'any', ageGroup: 'race', region: 'any', race: 'dwarf' },
    { key: 'race_elf_ranger', gender: 'any', ageGroup: 'race', region: 'any', race: 'elf' },
    { key: 'race_orc_berserker', gender: 'any', ageGroup: 'race', region: 'any', race: 'orc' },
    { key: 'race_leshy_spirit', gender: 'any', ageGroup: 'race', region: 'any', race: 'leshy' }
  ];

  var CATALOG_BY_KEY = {};
  for (var ci = 0; ci < PORTRAIT_CATALOG.length; ci++) {
    CATALOG_BY_KEY[PORTRAIT_CATALOG[ci].key] = PORTRAIT_CATALOG[ci];
  }

  function isKeyValidForGender(key, gender) {
    if (!key) return false;
    var entry = CATALOG_BY_KEY[key];
    if (!entry) return false;
    if (entry.gender === 'any') return true;
    return entry.gender === gender;
  }

  function isKeyValidForStage(key, ageGroup, gender) {
    if (!key) return false;
    var entry = CATALOG_BY_KEY[key];
    if (!entry) return false;
    if (entry.gender !== 'any' && entry.gender !== gender) return false;
    return entry.ageGroup === ageGroup;
  }

  function resolveCandidateVisualPath(entry, gender) {
    if (!entry || !DG.Assets) return entry ? entry.key : '';
    var st = (typeof DG.Assets.getLocalPackStatus === 'function') ? DG.Assets.getLocalPackStatus() : null;
    if (st && st.mounted && st.matchedCount > 0) return entry.key;
    if (typeof DG.Assets.resolveBuiltinPortraitPath === 'function') {
      return DG.Assets.resolveBuiltinPortraitPath({
        portraitKey: entry.key,
        gender: gender || entry.gender || 'male'
      });
    }
    return entry.key;
  }

  function scoreCandidate(entry, character, context, usedCounts, usedPaths) {
    var score = 0;
    var traits = (character && character.traits) || [];
    var injuries = (character && character.injuries) || [];
    var region = (context && context.region) || (character && character.region) || 'any';
    var isKing = Boolean((context && context.isKing) || (character && character.hasCrown && character.isRuler && (context && context.isRoyalHouse)));

    if (usedCounts) {
      var u = usedCounts[entry.key] || 0;
      if (u > 0) score -= u * 1800;
    }
    if (usedPaths) {
      var visPath = resolveCandidateVisualPath(entry, character ? normalizeGender(character) : entry.gender);
      var up = usedPaths[visPath] || 0;
      if (up > 0) score -= up * 750;
    }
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

    var tie = hashKey((character && (character.id || character.charId || character.name)) + ':' + entry.key) % 29;
    return score + tie * 0.17;
  }

  function pickBestFromGroup(ageGroup, gender, character, context, usedCounts, usedPaths) {
    var g = gender === 'female' ? 'female' : 'male';
    // Сувора фільтрація за статтю: жінка НІКОЛИ не отримає чоловічий портрет, чоловік НІКОЛИ не отримає жіночий!
    var pool = PORTRAIT_CATALOG.filter(function (e) {
      return e.ageGroup === ageGroup && e.gender === g;
    });
    if (!pool.length) {
      // Якщо у віковій групі немає портретів цієї статі, беремо сусідню вікову групу тієї ж статі
      var fallbackGroup = ageGroup === 'elder' ? 'adult' : (ageGroup === 'teen' ? 'adult' : (ageGroup === 'child' ? 'teen' : 'adult'));
      pool = PORTRAIT_CATALOG.filter(function (e) {
        return e.ageGroup === fallbackGroup && e.gender === g;
      });
    }
    if (!pool.length) return g === 'female' ? 'f_base_01' : 'm_base_01';

    var best = pool[0];
    var bestScore = -1e9;
    for (var i = 0; i < pool.length; i++) {
      var sc = scoreCandidate(pool[i], character, context, usedCounts, usedPaths);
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
        if (!assetKey) return;
        var keysToFlush = [];
        if (pendingDraws[assetKey]) keysToFlush.push(assetKey);
        if (assetKey.indexOf('builtin_port_') === 0) {
          var pKeys = Object.keys(pendingDraws);
          for (var pk = 0; pk < pKeys.length; pk++) {
            if (pKeys[pk].indexOf('portrait_') === 0) keysToFlush.push(pKeys[pk]);
          }
        }
        for (var k = 0; k < keysToFlush.length; k++) {
          var fk = keysToFlush[k];
          var queue = pendingDraws[fk];
          if (!queue) continue;
          delete pendingDraws[fk];
          for (var i = 0; i < queue.length; i++) {
            var item = queue[i];
            if (item && item.canvas && item.canvas.isConnected !== false) {
              drawPaintedPortrait(item.canvas, item.character, item.heraldryColor, item.context);
            }
          }
        }
      });
    }
  }

  function resolveFemaleCouncilorKey(character) {
    var role = character.councilRole || character.role || '';
    var age = (typeof character.age === 'number') ? character.age : 28;
    if (age >= 55) {
      if (role === 'spymaster' || role === 'maester') return 'elder_f_03';
      if (role === 'marshal') return 'elder_f_02';
      return 'elder_f_01';
    }
    var alt = (hashKey(character.id || character.name || role) % 2 === 1);
    if (role === 'maester') return alt ? 'f_base_08' : 'f_p_scholar';
    if (role === 'spymaster') return alt ? 'f_p_cruel' : 'f_p_mystic';
    if (role === 'treasurer' || role === 'steward') return alt ? 'f_s_02' : 'f_p_ambitious';
    if (role === 'marshal') return alt ? 'f_base_09' : 'f_p_valkyrie';
    if (role === 'chancellor') return alt ? 'f_p_charismatic' : 'f_p_pious';
    return alt ? 'f_base_05' : 'f_base_01';
  }

  function resolveSupernaturalOriginKey(character, context) {
    if (!character) return null;
    var sc = character.specialClass || '';
    var cur = character.curse || '';
    var orig = sc || cur || character.originId || (context && context.originId) || '';
    if (!orig || !SUPERNATURAL_ORIGINS[orig]) return null;

    var gender = normalizeGender(character);
    var age = (typeof character.age === 'number') ? character.age : 25;
    var alt = (hashKey(character.id || character.name || '') % 2 === 1);

    // Діти до 16 років навіть у надприродних династіях зберігають дитячий/підлітковий портрет своєї статі
    if (age < 16 && !character.isRuler && !character.immortal) return null;

    if (orig === 'witch') {
      if (gender === 'male') return alt ? 'm_n_scholar' : 'm_n_paranoid';
      return (age < 40) ? 'orig_witch_young' : 'orig_witch_elder';
    }
    if (orig === 'werewolf' && character.werewolfBeastMode) {
      return 'orig_werewolf_beast';
    }

    // Жінка-спадкоємиця темної династії отримує виразний жіночий портрет (з надприродним підсвічуванням)
    if (gender === 'female') {
      if (orig === 'vampire') return alt ? 'f_p_cruel' : 'f_p_mystic';
      if (orig === 'necromancer') return alt ? 'f_p_mystic' : 'f_p_scholar';
      if (orig === 'plague_doctor') return alt ? 'f_p_scholar' : 'f_p_mystic';
      if (orig === 'werewolf' || orig === 'ulfhednar') return alt ? 'f_base_07' : 'f_p_valkyrie';
      if (orig === 'cursed_knight') return alt ? 'f_base_10' : 'f_p_valkyrie';
      if (orig === 'dhampir') return alt ? 'f_base_05' : 'f_p_ambitious';
      if (orig === 'leshy') return alt ? 'f_base_08' : 'f_p_mystic';
      return 'f_p_mystic';
    }

    if (orig === 'plague_doctor') {
      return alt ? 'orig_plague_doctor_2' : 'orig_plague_doctor';
    }

    if (orig === 'cursed_knight') return alt ? 'orig_cursed_knight_2' : 'orig_cursed_knight';
    if (orig === 'vampire') return alt ? 'orig_vampire_2' : 'orig_vampire';
    if (orig === 'necromancer') return (age >= 50 || alt) ? 'orig_necromancer_lich' : 'orig_necromancer';
    if (orig === 'werewolf') return 'orig_werewolf';
    if (orig === 'dhampir') return alt ? 'orig_dhampir_2' : 'orig_dhampir';
    if (orig === 'leshy') return alt ? 'orig_leshy_2' : 'orig_leshy';
    if (orig === 'ulfhednar') return alt ? 'orig_ulfhednar_2' : 'orig_ulfhednar';
    return null;
  }

  function resolvePortraitKey(character, context) {
    if (!character) return 'm_base_01';
    var gender = normalizeGender(character);

    if (character.npcPortraitKey && isKeyValidForGender(character.npcPortraitKey, gender)) {
      return character.npcPortraitKey;
    }

    // Тематичні расові портрети для нелюдських рас (дварфи, ельфи, орки, лісовики)
    var chRace = character.race || (character.specialClass === 'leshy' ? 'leshy' : null);
    if (chRace === 'dwarf' && CATALOG_BY_KEY.race_dwarf_warrior) return 'race_dwarf_warrior';
    if (chRace === 'elf' && CATALOG_BY_KEY.race_elf_ranger) return 'race_elf_ranger';
    if (chRace === 'orc' && CATALOG_BY_KEY.race_orc_berserker) return 'race_orc_berserker';
    if (chRace === 'leshy' && CATALOG_BY_KEY.race_leshy_spirit) return 'race_leshy_spirit';

    var supKey = resolveSupernaturalOriginKey(character, context);
    if (supKey) return supKey;

    var cRole = character.councilRole || (character.skill != null && character.hireCost != null && character.role ? character.role : null);
    if (cRole && ['chancellor', 'marshal', 'treasurer', 'steward', 'spymaster', 'maester', 'monk'].indexOf(cRole) !== -1) {
      if (gender === 'female') {
        if (character.adultPortraitKey && isKeyValidForGender(character.adultPortraitKey, 'female')) {
          return character.adultPortraitKey;
        }
        return resolveFemaleCouncilorKey(character);
      }
      var role = cRole === 'treasurer' ? 'steward' : cRole;
      var altC = (hashKey(character.id || character.name || role) % 2 === 1);
      var cKey = 'c_' + role + (altC ? '_2' : '');
      if (CATALOG_BY_KEY[cKey]) return cKey;
      if (CATALOG_BY_KEY['c_' + role]) return 'c_' + role;
    }

    var age = (typeof character.age === 'number') ? character.age : 25;
    var traits = character.traits || [];
    var isImmortal = Boolean(character.immortal || character.curse === 'vampire' || character.specialClass === 'leshy');

    if (age < 8 && !isImmortal) {
      if (gender === 'female') return 'child_f_toddler';
      if (traits.indexOf('cruel') !== -1 || (traits.indexOf('cunning') !== -1 && traits.indexOf('sickly') !== -1)) {
        return 'child_dark_toddler';
      }
      return 'child_m_toddler';
    }
    if (age < 14 && !isImmortal) {
      if (gender === 'female') return 'child_f_01';
      return (traits.indexOf('strong') !== -1 || traits.indexOf('brave') !== -1) ? 'child_m_02' : 'child_m_01';
    }
    if (age < 18 && !isImmortal) {
      if (character.teenPortraitKey && isKeyValidForStage(character.teenPortraitKey, 'teen', gender)) {
        return character.teenPortraitKey;
      }
      return pickBestFromGroup('teen', gender, character, context, null);
    }
    if (age >= 55 && !isImmortal) {
      if (character.elderPortraitKey && isKeyValidForStage(character.elderPortraitKey, 'elder', gender)) {
        return character.elderPortraitKey;
      }
      return pickBestFromGroup('elder', gender, character, context, null);
    }

    if (character.adultPortraitKey && isKeyValidForStage(character.adultPortraitKey, 'adult', gender)) {
      return character.adultPortraitKey;
    }
    return pickBestFromGroup('adult', gender, character, context, null);
  }

  function collectUsedPortraitCounts(state) {
    var counts = { teen: {}, adult: {}, elder: {} };
    if (!state) return counts;
    function bump(ch) {
      if (!ch || ch.isAlive === false) return;
      if (ch.teenPortraitKey) counts.teen[ch.teenPortraitKey] = (counts.teen[ch.teenPortraitKey] || 0) + 1;
      if (ch.adultPortraitKey) counts.adult[ch.adultPortraitKey] = (counts.adult[ch.adultPortraitKey] || 0) + 1;
      if (ch.elderPortraitKey) counts.elder[ch.elderPortraitKey] = (counts.elder[ch.elderPortraitKey] || 0) + 1;
    }
    var houses = Array.isArray(state.houses) ? state.houses : [];
    for (var i = 0; i < houses.length; i++) {
      var h = houses[i];
      if (!h) continue;
      if (h.lord) bump(h.lord);
      var heirs = h.heirs || h.candidates || [];
      for (var j = 0; j < heirs.length; j++) bump(heirs[j]);
    }
    if (state.characters) {
      Object.keys(state.characters).forEach(function (cid) { bump(state.characters[cid]); });
    }
    if (state.council) {
      if (state.council.members) {
        Object.keys(state.council.members).forEach(function (rk) { bump(state.council.members[rk]); });
      }
      (state.council.candidates || []).forEach(bump);
    }
    (state.roster || []).forEach(bump);
    (state.reserve || []).forEach(bump);
    return counts;
  }

  function ensureCharacterPortrait(ch, state, context, usedCounts) {
    if (!ch) return null;
    var g = normalizeGender(ch);
    ch.gender = g;
    if (!ch.dna || typeof ch.dna !== 'object') {
      ch.dna = generateDNA(DG.Utils.createRng(ch.id || ch.name || 1), g);
    } else if (g === 'female') {
      ch.dna.beardStyle = 0;
      ch.dna.baldTendency = 0;
    }
    if (!ch.avatarSeed) {
      ch.avatarSeed = hashKey((ch.id || '') + ':' + (ch.name || '') + ':' + g + ':' + (ch.birthYear || 1142));
    }

    var counts = usedCounts || collectUsedPortraitCounts(state);
    var ctx = context || { region: ch.region || 'any' };

    // Призначаємо повний життєвий набір унікальних портретів (підліток -> дорослий -> старійшина),
    // суворо закріплений за статтю персонажа на все його життя та майбутні покоління!
    if (!ch.teenPortraitKey || !isKeyValidForStage(ch.teenPortraitKey, 'teen', g)) {
      ch.teenPortraitKey = pickBestFromGroup('teen', g, ch, ctx, counts.teen);
      counts.teen[ch.teenPortraitKey] = (counts.teen[ch.teenPortraitKey] || 0) + 1;
    }
    if (!ch.adultPortraitKey || !isKeyValidForStage(ch.adultPortraitKey, 'adult', g)) {
      ch.adultPortraitKey = pickBestFromGroup('adult', g, ch, ctx, counts.adult);
      counts.adult[ch.adultPortraitKey] = (counts.adult[ch.adultPortraitKey] || 0) + 1;
    }
    if (!ch.elderPortraitKey || !isKeyValidForStage(ch.elderPortraitKey, 'elder', g)) {
      ch.elderPortraitKey = pickBestFromGroup('elder', g, ch, ctx, counts.elder);
      counts.elder[ch.elderPortraitKey] = (counts.elder[ch.elderPortraitKey] || 0) + 1;
    }

    var key = resolvePortraitKey(ch, ctx);
    if (DG.Assets && typeof DG.Assets.preloadPortraitKeys === 'function') {
      DG.Assets.preloadPortraitKeys([key]);
    }
    return key;
  }

  function assignUniqueHousePortraits(state) {
    if (!state) return;
    var usedCounts = { teen: {}, adult: {}, elder: {} };
    var usedPaths = { teen: {}, adult: {}, elder: {} };
    var toPreload = [];

    function bumpPath(stage, key, gender) {
      var entry = CATALOG_BY_KEY[key];
      if (!entry) return;
      var p = resolveCandidateVisualPath(entry, gender);
      usedPaths[stage][p] = (usedPaths[stage][p] || 0) + 1;
    }

    function registerChar(ch, house) {
      if (!ch) return;
      var g = normalizeGender(ch);
      ch.gender = g;
      if (ch.dna && g === 'female') {
        ch.dna.beardStyle = 0;
        ch.dna.baldTendency = 0;
      }
      if (ch.npcPortraitKey && isKeyValidForGender(ch.npcPortraitKey, g)) {
        toPreload.push(ch.npcPortraitKey);
        return;
      }

      var ctx = {
        region: house ? (house.kingdomIndex === 1 ? 'south' : 'north') : (ch.region || 'any'),
        isKing: Boolean(house && house.isKing && ch.isRuler),
        isRoyalHouse: Boolean(house && house.isKing)
      };

      // Якщо ключ не збігається зі статтю або вже зайнятий іншим живим персонажем — підбираємо унікальний
      if (!ch.teenPortraitKey || !isKeyValidForStage(ch.teenPortraitKey, 'teen', g) || usedCounts.teen[ch.teenPortraitKey]) {
        ch.teenPortraitKey = pickBestFromGroup('teen', g, ch, ctx, usedCounts.teen, usedPaths.teen);
      }
      usedCounts.teen[ch.teenPortraitKey] = (usedCounts.teen[ch.teenPortraitKey] || 0) + 1;
      bumpPath('teen', ch.teenPortraitKey, g);

      if (!ch.adultPortraitKey || !isKeyValidForStage(ch.adultPortraitKey, 'adult', g) || usedCounts.adult[ch.adultPortraitKey]) {
        ch.adultPortraitKey = pickBestFromGroup('adult', g, ch, ctx, usedCounts.adult, usedPaths.adult);
      }
      usedCounts.adult[ch.adultPortraitKey] = (usedCounts.adult[ch.adultPortraitKey] || 0) + 1;
      bumpPath('adult', ch.adultPortraitKey, g);

      if (!ch.elderPortraitKey || !isKeyValidForStage(ch.elderPortraitKey, 'elder', g) || usedCounts.elder[ch.elderPortraitKey]) {
        ch.elderPortraitKey = pickBestFromGroup('elder', g, ch, ctx, usedCounts.elder, usedPaths.elder);
      }
      usedCounts.elder[ch.elderPortraitKey] = (usedCounts.elder[ch.elderPortraitKey] || 0) + 1;
      bumpPath('elder', ch.elderPortraitKey, g);

      if (!ch.avatarSeed) {
        ch.avatarSeed = hashKey((ch.id || '') + ':' + (ch.name || '') + ':' + g + ':' + (ch.birthYear || 1142));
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

    if (state.council) {
      if (state.council.members) {
        Object.keys(state.council.members).forEach(function (r) {
          var cm = state.council.members[r];
          if (cm) registerChar(cm, null);
        });
      }
      (state.council.candidates || []).forEach(function (cand) {
        if (cand) registerChar(cand, null);
      });
    }

    (state.roster || []).concat(state.reserve || []).forEach(function (f) {
      if (f && !f.isZombie && !f.isUndead && !f.isBeast) registerChar(f, null);
    });

    if (DG.Assets && typeof DG.Assets.preloadPortraitKeys === 'function') {
      DG.Assets.preloadPortraitKeys(toPreload);
    }
  }

  // =========================================================================
  // ВИСОКОДЕТАЛІЗОВАНИЙ ЖИВОПИСНИЙ PROCEDURAL-ПОРТРЕТ (Canvas 2D, 128x128)
  // Працює, коли PNG-асети не підключені або для індивідуальної генерації облич
  // =========================================================================
  function drawProceduralPortraitFallback(targetCanvas, character, heraldryColor, context) {
    if (!targetCanvas || !character) return;
    var ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    var w = targetCanvas.width || 64;
    var h = targetCanvas.height || 64;
    var gender = normalizeGender(character);
    var isFemale = gender === 'female';
    var dna = character.dna || generateDNA(DG.Utils.createRng(character.id || character.name || 1), gender);
    var seed = character.avatarSeed || hashKey((character.id || '') + ':' + (character.name || '') + ':' + gender);
    var age = (typeof character.age === 'number') ? character.age : 25;
    var traits = character.traits || [];
    var injuries = character.injuries || [];
    var isDead = character.isAlive === false;
    var isImmortal = Boolean(character.immortal || character.curse === 'vampire' || character.specialClass === 'leshy');
    var isBaby = !isImmortal && age < 6;
    var isChild = !isImmortal && age >= 6 && age < 13;
    var isTeen = !isImmortal && age >= 13 && age < 18;
    var isElder = !isImmortal && age >= 55;
    var isSickly = traits.indexOf('sickly') !== -1 || (character.health != null && character.health < 45);
    var isScarred = traits.indexOf('scarred') !== -1 || injuries.indexOf('deep_scar') !== -1;
    var hasMissingEye = injuries.indexOf('missing_eye') !== -1;
    var hasBrokenNose = injuries.indexOf('broken_nose') !== -1;

    var supKind = character.specialClass || character.curse || character.originId || (context && context.originId) || '';
    if (age < 16 && !character.isRuler && !isImmortal) supKind = '';

    var skinSet = SKIN_PALETTES[(dna.skinIdx || 0) % SKIN_PALETTES.length];
    var skinBase = skinSet.base;
    var skinMid = skinSet.mid;
    var skinShadow = skinSet.shadow;
    var skinHi = skinSet.highlight;

    if (supKind === 'vampire' || supKind === 'dhampir' || supKind === 'necromancer') {
      skinBase = DG.Utils.lerpColor(skinBase, '#dad7e3', supKind === 'dhampir' ? 0.34 : 0.56);
      skinMid = DG.Utils.lerpColor(skinMid, '#aba5b8', 0.45);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#756f85', 0.45);
      skinHi = DG.Utils.lerpColor(skinHi, '#f2f0fa', 0.52);
    } else if (supKind === 'leshy') {
      skinBase = DG.Utils.lerpColor(skinBase, '#a8b08d', 0.42);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#5b6647', 0.46);
    } else if (isSickly) {
      skinBase = DG.Utils.lerpColor(skinBase, '#a8b29b', 0.35);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#6d7862', 0.36);
    } else if (isElder) {
      skinBase = DG.Utils.lerpColor(skinBase, '#d4cbc0', 0.24);
      skinShadow = DG.Utils.lerpColor(skinShadow, '#9c8f82', 0.24);
    }

    var baseHair = HAIR_COLORS[(dna.hairIdx || 0) % HAIR_COLORS.length];
    var hairColor = baseHair;
    if (!isImmortal) {
      if (age >= 64) hairColor = DG.Utils.lerpColor(baseHair, '#e0e2e6', 0.90);
      else if (age >= 55) hairColor = DG.Utils.lerpColor(baseHair, '#c8ccd4', 0.68);
      else if (age >= 46) hairColor = DG.Utils.lerpColor(baseHair, '#9ea4ae', 0.38);
      else if (age >= 38) hairColor = DG.Utils.lerpColor(baseHair, '#7e848e', 0.14);
    }
    var hairDark = DG.Utils.lerpColor(hairColor, '#120e14', 0.44);
    var hairHi = DG.Utils.lerpColor(hairColor, '#f4e6d2', 0.24);

    var cloak = heraldryColor || dna.cloakTint || CLOAK_PALETTES[seed % CLOAK_PALETTES.length];
    var cloakDark = DG.Utils.lerpColor(cloak, '#0c0a0f', 0.52);
    var cloakLight = DG.Utils.lerpColor(cloak, '#e8d4b0', 0.22);

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, w, h);
    if (isDead) {
      ctx.filter = 'grayscale(84%) sepia(26%) brightness(78%)';
    }
    ctx.scale(w / 100, h / 100);

    // 1. Темно-фентезійний фон-ніша з теплим світлом
    var bgGrad = ctx.createRadialGradient(50, 38, 6, 50, 50, 68);
    if (supKind === 'vampire') {
      bgGrad.addColorStop(0, '#3e1b24');
      bgGrad.addColorStop(1, '#120a0e');
    } else if (supKind === 'necromancer' || supKind === 'leshy') {
      bgGrad.addColorStop(0, '#1e3529');
      bgGrad.addColorStop(1, '#0d1411');
    } else if (supKind === 'werewolf' || supKind === 'ulfhednar') {
      bgGrad.addColorStop(0, '#372b22');
      bgGrad.addColorStop(1, '#110f12');
    } else {
      var bgTint = DG.Utils.lerpColor('#2b242c', cloak, 0.22);
      bgGrad.addColorStop(0, bgTint);
      bgGrad.addColorStop(1, '#120f15');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 100, 100);

    // Арка кам'яної ніші на задньому плані
    ctx.strokeStyle = 'rgba(218, 186, 128, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(50, 48, 42, Math.PI, 0);
    ctx.lineTo(92, 100);
    ctx.moveTo(8, 48);
    ctx.lineTo(8, 100);
    ctx.stroke();

    // Пропорції голови й плечей (різні для немовляти / дитини / жінки / чоловіка)
    var headCx = 50;
    var headCy = isBaby ? 50 : (isChild ? 47 : (isFemale ? 44 : 43));
    var headRx = isBaby ? 17 : (isChild ? 17.5 : (isFemale ? 17.5 : 19.2));
    var headRy = isBaby ? 17.5 : (isChild ? 19.5 : (isFemale ? 22 : 23.2));
    var shTop = isBaby ? 72 : (isChild ? 70 : (isFemale ? 69 : 66));
    var shW = isBaby ? 24 : (isChild ? 29 : (isFemale ? 33 : 41));

    // 2. Задній шар довгого волосся (для жінок/дівчаток усіх стилів або довговолосих чоловіків)
    var hStyle = (dna.hairStyle || 0) % 6;
    if (!isBaby && isFemale) {
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      if (hStyle === 0 || hStyle === 1) {
        // Довге хвилясте волосся нижче плечей
        ctx.moveTo(headCx - headRx - 6, headCy - 4);
        ctx.quadraticCurveTo(headCx - headRx - 11, headCy + 26, headCx - headRx - 5, 96);
        ctx.lineTo(headCx + headRx + 5, 96);
        ctx.quadraticCurveTo(headCx + headRx + 11, headCy + 26, headCx + headRx + 6, headCy - 4);
      } else if (hStyle === 2) {
        // Пишна коса на плече + локони
        ctx.ellipse(headCx, headCy + 10, headRx + 7, headRy + 12, 0, 0, Math.PI * 2);
      } else if (hStyle === 3) {
        // Висока шляхетна зачіска (пучок зверху)
        ctx.ellipse(headCx, headCy - headRy - 4, 10, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(headCx, headCy + 4, headRx + 5, headRy + 4, 0, 0, Math.PI * 2);
      } else {
        // Каре / півдовгі локони до плечей
        ctx.moveTo(headCx - headRx - 5, headCy - 6);
        ctx.quadraticCurveTo(headCx - headRx - 9, headCy + 18, headCx - headRx - 1, headCy + 30);
        ctx.lineTo(headCx + headRx + 1, headCy + 30);
        ctx.quadraticCurveTo(headCx + headRx + 9, headCy + 18, headCx + headRx + 5, headCy - 6);
      }
      ctx.closePath();
      ctx.fill();

      // Світлий блік на задньому волоссі
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.ellipse(headCx, headCy + 10, headRx + 4.5, headRy + 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (!isBaby && !isFemale && hStyle === 2) {
      // Коротка чоловіча зачіска (лише на рівні потилиці, без жіночого каре)
      ctx.fillStyle = hairDark;
      ctx.beginPath();
      ctx.ellipse(headCx, headCy - 3, headRx + 2.5, headRy - 1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Плечі, шия, одяг / обладунки / сукня
    var neckW = isBaby ? 9 : (isFemale ? 10.5 : 14);
    var neckGrad = ctx.createLinearGradient(headCx - neckW, shTop - 8, headCx + neckW, shTop + 8);
    neckGrad.addColorStop(0, skinShadow);
    neckGrad.addColorStop(0.5, skinMid);
    neckGrad.addColorStop(1, skinShadow);
    ctx.fillStyle = neckGrad;
    ctx.fillRect(headCx - neckW * 0.5, headCy + headRy - 6, neckW, 18);

    // Торс та мантія / сукня
    var cloakGrad = ctx.createLinearGradient(50 - shW, shTop, 50 + shW, 100);
    cloakGrad.addColorStop(0, cloakDark);
    cloakGrad.addColorStop(0.5, cloak);
    cloakGrad.addColorStop(1, cloakDark);
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(headCx - shW, 100);
    ctx.quadraticCurveTo(headCx - shW + 2, shTop + 2, headCx - neckW * 0.65, shTop - 1);
    ctx.lineTo(headCx + neckW * 0.65, shTop - 1);
    ctx.quadraticCurveTo(headCx + shW - 2, shTop + 2, headCx + shW, 100);
    ctx.closePath();
    ctx.fill();

    // Комір / виріз сукні / броня
    if (isFemale && !isBaby) {
      // Вишуканий V-подібний або округлий виріз шляхетної сукні / туніки з золотою облямівкою
      ctx.fillStyle = skinBase;
      ctx.beginPath();
      ctx.moveTo(headCx - 9, shTop);
      ctx.quadraticCurveTo(headCx, shTop + (isChild ? 9 : 14), headCx + 9, shTop);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = character.isRuler ? '#e0bd6c' : cloakLight;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(headCx - 10, shTop);
      ctx.quadraticCurveTo(headCx, shTop + (isChild ? 10 : 15), headCx + 10, shTop);
      ctx.stroke();

      // Кулон / намисто для жінок (від 13+)
      if (!isChild) {
        ctx.strokeStyle = 'rgba(224, 189, 108, 0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(headCx, shTop + 2, 7.5, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = (dna.ornament % 2 === 0) ? '#c93c48' : '#e4c26f';
        ctx.beginPath();
        ctx.arc(headCx, shTop + 9.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Бойові жіночі наплічники, якщо воїтелька
      if (!isChild && !isTeen && (character.baseStats && character.baseStats.combat >= 7 || (character.meleeSkill || 0) >= 58)) {
        ctx.fillStyle = '#6f7682';
        ctx.beginPath();
        ctx.ellipse(headCx - shW + 9, shTop + 8, 9, 5.5, -0.35, 0, Math.PI * 2);
        ctx.ellipse(headCx + shW - 9, shTop + 8, 9, 5.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!isBaby && !isChild) {
      // Чоловічий воїнський/шляхетний комір, хутряна накидка або латні наплічники
      ctx.strokeStyle = character.isRuler ? '#dbb55f' : cloakLight;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(headCx - 11, shTop);
      ctx.lineTo(headCx, shTop + 12);
      ctx.lineTo(headCx + 11, shTop);
      ctx.stroke();

      if (!isTeen && (character.isRuler || (character.baseStats && character.baseStats.combat >= 6) || (character.meleeSkill || 0) >= 50)) {
        // Сталеві наплічники
        var stGrad = ctx.createLinearGradient(10, shTop, 30, shTop + 16);
        stGrad.addColorStop(0, '#9ba3b0');
        stGrad.addColorStop(1, '#4b5059');
        ctx.fillStyle = stGrad;
        ctx.beginPath();
        ctx.ellipse(headCx - shW + 10, shTop + 8, 12, 7, -0.3, 0, Math.PI * 2);
        ctx.ellipse(headCx + shW - 10, shTop + 8, 12, 7, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (character.isRuler) {
        ctx.fillStyle = '#dfb85c';
        ctx.beginPath();
        ctx.arc(headCx, shTop + 13, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Вуха (і сережки для жінок)
    ctx.fillStyle = skinMid;
    ctx.beginPath();
    ctx.ellipse(headCx - headRx - 1.2, headCy + 2, 2.8, 4.6, 0, 0, Math.PI * 2);
    ctx.ellipse(headCx + headRx + 1.2, headCy + 2, 2.8, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isFemale && !isBaby && !isChild) {
      ctx.fillStyle = '#e4c26b';
      ctx.beginPath();
      ctx.arc(headCx - headRx - 1.5, headCy + 7.2, 1.5, 0, Math.PI * 2);
      ctx.arc(headCx + headRx + 1.5, headCy + 7.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Контур обличчя (різний для жінки, чоловіка, дитини!)
    var faceGrad = ctx.createRadialGradient(headCx - 4, headCy - 6, 4, headCx, headCy + 2, headRy + 5);
    faceGrad.addColorStop(0, skinHi);
    faceGrad.addColorStop(0.58, skinBase);
    faceGrad.addColorStop(1, skinShadow);
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    if (isBaby || isChild) {
      // Округлі дитячі щічки
      ctx.ellipse(headCx, headCy + 1, headRx, headRy, 0, 0, Math.PI * 2);
    } else if (isFemale) {
      // Витончений жіночий овал із м'яким підборіддям
      ctx.moveTo(headCx - headRx, headCy - 4);
      ctx.bezierCurveTo(headCx - headRx, headCy - headRy - 2, headCx + headRx, headCy - headRy - 2, headCx + headRx, headCy - 4);
      ctx.bezierCurveTo(headCx + headRx - 0.5, headCy + headRy * 0.65, headCx + 8, headCy + headRy + 1, headCx, headCy + headRy + 1);
      ctx.bezierCurveTo(headCx - 8, headCy + headRy + 1, headCx - headRx + 0.5, headCy + headRy * 0.65, headCx - headRx, headCy - 4);
    } else {
      // Виразний мужній овал із чіткою лінією щелепи
      var jawW = headRx * ((dna.faceShape === 1) ? 0.78 : 0.72);
      ctx.moveTo(headCx - headRx, headCy - 5);
      ctx.bezierCurveTo(headCx - headRx, headCy - headRy - 2, headCx + headRx, headCy - headRy - 2, headCx + headRx, headCy - 5);
      ctx.lineTo(headCx + headRx - 1.5, headCy + headRy * 0.52);
      ctx.quadraticCurveTo(headCx + jawW, headCy + headRy - 1, headCx, headCy + headRy + 1.5);
      ctx.quadraticCurveTo(headCx - jawW, headCy + headRy - 1, headCx - headRx + 1.5, headCy + headRy * 0.52);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 18, 16, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Легкий рум'янець для дітей та жінок
    if (isBaby || isChild || isFemale) {
      ctx.fillStyle = skinSet.blush;
      ctx.beginPath();
      ctx.ellipse(headCx - headRx * 0.52, headCy + 6, 4.2, 2.4, 0, 0, Math.PI * 2);
      ctx.ellipse(headCx + headRx * 0.52, headCy + 6, 4.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Очі, зіниці, вії та брови
    var eyeY = headCy - (isBaby ? 1 : 2);
    var eyeSpan = isBaby ? 6.5 : (isChild ? 7 : (isFemale ? 7.5 : 8));
    var eyeR = isBaby ? 2.6 : (isChild ? 2.4 : (isFemale ? 2.3 : 2.1));
    var irisColor = EYE_COLORS[(dna.eyeIdx || 0) % EYE_COLORS.length];
    if (supKind === 'vampire') irisColor = '#d62839';
    else if (supKind === 'werewolf') irisColor = '#e8b339';
    else if (supKind === 'necromancer' || supKind === 'leshy') irisColor = '#4de094';

    function drawOneEye(ex) {
      ctx.fillStyle = '#efe8dc';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeR * 1.45, eyeR * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#120f14';
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 0.42, 0, Math.PI * 2);
      ctx.fill();

      // Живий відблиск у зіниці
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.3, eyeY - eyeR * 0.3, eyeR * 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Верхня повіка / вії (виразніші у жінок та дівчаток)
      ctx.strokeStyle = isFemale ? '#1c1215' : '#3a241c';
      ctx.lineWidth = isFemale ? 1.45 : 1.05;
      ctx.beginPath();
      ctx.arc(ex, eyeY + 0.5, eyeR * 1.4, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      if (isFemale && !isBaby) {
        var dir = ex < headCx ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(ex + dir * eyeR * 1.35, eyeY - 0.5);
        ctx.lineTo(ex + dir * (eyeR * 1.85), eyeY - 1.9);
        ctx.stroke();
      }
    }

    drawOneEye(headCx - eyeSpan);
    if (!hasMissingEye) {
      drawOneEye(headCx + eyeSpan);
    } else {
      // Пов'язка на втрачене око
      ctx.strokeStyle = '#1d171c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(headCx - headRx, eyeY - 7);
      ctx.lineTo(headCx + headRx, eyeY + 3);
      ctx.stroke();
      ctx.fillStyle = '#141015';
      ctx.beginPath();
      ctx.ellipse(headCx + eyeSpan, eyeY, 5.2, 4.2, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Брови (тонкі вигнуті для жінок, густі суворі для чоловіків)
    ctx.strokeStyle = hairDark;
    ctx.lineCap = 'round';
    ctx.lineWidth = isBaby ? 1.1 : (isFemale ? 1.4 : 2.3);
    var browArch = isFemale ? 2.4 : (dna.browType === 1 ? 0.6 : 1.3);
    ctx.beginPath();
    ctx.moveTo(headCx - eyeSpan - 4.2, eyeY - 4.2);
    ctx.quadraticCurveTo(headCx - eyeSpan, eyeY - 5.2 - browArch, headCx - eyeSpan + 3.8, eyeY - 4.0);
    ctx.moveTo(headCx + eyeSpan - 3.8, eyeY - 4.0);
    ctx.quadraticCurveTo(headCx + eyeSpan, eyeY - 5.2 - browArch, headCx + eyeSpan + 4.2, eyeY - 4.2);
    ctx.stroke();

    // 7. Ніс та губи
    ctx.strokeStyle = hasBrokenNose ? '#84443c' : skinShadow;
    ctx.lineWidth = isFemale ? 1.1 : 1.5;
    ctx.beginPath();
    ctx.moveTo(headCx, eyeY + 1.5);
    ctx.lineTo(headCx + (hasBrokenNose ? 1.6 : 0.4), eyeY + (isBaby ? 5.5 : 8.5));
    ctx.lineTo(headCx - 1.8, eyeY + (isBaby ? 6 : 9));
    ctx.stroke();

    var mouthY = eyeY + (isBaby ? 10 : (isChild ? 11.5 : 14));
    if (isFemale) {
      // Виразні м'які губи для жінок і дівчаток
      var lipCol = isBaby || isChild ? '#b86c67' : (supKind === 'vampire' ? '#8c1d2e' : '#a95154');
      ctx.fillStyle = lipCol;
      ctx.beginPath();
      ctx.moveTo(headCx - 5.2, mouthY);
      ctx.quadraticCurveTo(headCx - 2, mouthY - 2.2, headCx, mouthY - 1.1);
      ctx.quadraticCurveTo(headCx + 2, mouthY - 2.2, headCx + 5.2, mouthY);
      ctx.quadraticCurveTo(headCx, mouthY + 3.0, headCx - 5.2, mouthY);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#6f3e34';
      ctx.lineWidth = isBaby ? 1.3 : 1.7;
      ctx.beginPath();
      ctx.moveTo(headCx - 5.2, mouthY);
      ctx.quadraticCurveTo(headCx, mouthY + (isBaby ? 1.6 : 0.4), headCx + 5.2, mouthY);
      ctx.stroke();
    }

    // Зморшки зрілості/старості
    if (age >= 42 && !isImmortal) {
      ctx.strokeStyle = 'rgba(72, 46, 36, 0.35)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(headCx - 7, headCy - 11);
      ctx.lineTo(headCx + 7, headCy - 11);
      if (age >= 55) {
        ctx.moveTo(headCx - eyeSpan - 3, eyeY + 3.8);
        ctx.lineTo(headCx - eyeSpan + 3, eyeY + 3.8);
        ctx.moveTo(headCx + eyeSpan - 3, eyeY + 3.8);
        ctx.lineTo(headCx + eyeSpan + 3, eyeY + 3.8);
      }
      ctx.stroke();
    }

    // 8. Борода і вуса (ВИКЛЮЧНО для дорослих чоловіків 18+ — акуратна лінія щелепи, відкриті щоки та ніс!)
    if (!isFemale && age >= 18) {
      var bStyle = dna.beardStyle || 0;
      if (age >= 48 && bStyle === 0) bStyle = 1;
      if (bStyle > 0) {
        var jawStartY = mouthY - 3;
        ctx.fillStyle = hairColor;
        ctx.strokeStyle = hairDark;
        ctx.lineWidth = 0.8;
        if (bStyle === 1) {
          // Охайна коротка шляхетна борода по лінії щелепи
          ctx.beginPath();
          ctx.moveTo(headCx - headRx + 3, jawStartY);
          ctx.quadraticCurveTo(headCx - headRx + 3, headCy + headRy + 2, headCx, headCy + headRy + 4);
          ctx.quadraticCurveTo(headCx + headRx - 3, headCy + headRy + 2, headCx + headRx - 3, jawStartY);
          ctx.quadraticCurveTo(headCx + 8, mouthY + 4.5, headCx, mouthY + 4.2);
          ctx.quadraticCurveTo(headCx - 8, mouthY + 4.5, headCx - headRx + 3, jawStartY);
          ctx.closePath();
          ctx.fill();
          // Окремі охайні вуса
          ctx.beginPath();
          ctx.moveTo(headCx - 7.5, mouthY - 0.5);
          ctx.quadraticCurveTo(headCx, mouthY - 3.6, headCx + 7.5, mouthY - 0.5);
          ctx.quadraticCurveTo(headCx, mouthY - 1.2, headCx - 7.5, mouthY - 0.5);
          ctx.fill();
        } else if (bStyle === 2) {
          // Пишна борода воїна (починається нижче вилиць, відкритий рот)
          var bExtra = age >= 55 ? 10 : 6;
          ctx.beginPath();
          ctx.moveTo(headCx - headRx + 2.5, jawStartY - 1);
          ctx.quadraticCurveTo(headCx - headRx + 1, headCy + headRy + bExtra, headCx, headCy + headRy + bExtra + 3);
          ctx.quadraticCurveTo(headCx + headRx - 1, headCy + headRy + bExtra, headCx + headRx - 2.5, jawStartY - 1);
          ctx.quadraticCurveTo(headCx + 8.5, mouthY + 3.5, headCx, mouthY + 3.5);
          ctx.quadraticCurveTo(headCx - 8.5, mouthY + 3.5, headCx - headRx + 2.5, jawStartY - 1);
          ctx.closePath();
          ctx.fill();
          // Вуса
          ctx.beginPath();
          ctx.moveTo(headCx - 8.5, mouthY);
          ctx.quadraticCurveTo(headCx, mouthY - 4.2, headCx + 8.5, mouthY);
          ctx.quadraticCurveTo(headCx, mouthY - 1.0, headCx - 8.5, mouthY);
          ctx.fill();
          // Світлий відблиск на бороді
          ctx.strokeStyle = hairHi;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(headCx - 5, headCy + headRy + 1);
          ctx.quadraticCurveTo(headCx, headCy + headRy + bExtra - 1, headCx + 5, headCy + headRy + 1);
          ctx.stroke();
        } else if (bStyle === 3) {
          // Вуса + клиноподібна борідка
          ctx.beginPath();
          ctx.moveTo(headCx - 7.5, mouthY - 0.5);
          ctx.quadraticCurveTo(headCx, mouthY - 3.6, headCx + 7.5, mouthY - 0.5);
          ctx.quadraticCurveTo(headCx, mouthY - 0.8, headCx - 7.5, mouthY - 0.5);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(headCx - 5.5, mouthY + 3.5);
          ctx.lineTo(headCx + 5.5, mouthY + 3.5);
          ctx.lineTo(headCx, headCy + headRy + 5);
          ctx.closePath();
          ctx.fill();
        } else {
          // Легка шляхетна щетина
          ctx.fillStyle = 'rgba(35, 25, 22, 0.20)';
          ctx.beginPath();
          ctx.ellipse(headCx, headCy + headRy - 3, headRx * 0.68, 6.5, 0, 0, Math.PI);
          ctx.fill();
        }
        // Чітка лінія рота між вусами і бородою
        ctx.strokeStyle = '#7c473b';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(headCx - 4.2, mouthY + 0.5);
        ctx.lineTo(headCx + 4.2, mouthY + 0.5);
        ctx.stroke();
      }
    }

    // 9. Верхнє волосся та чубчик (унікальні жіночі та чоловічі зачіски)
    var receding = !isFemale && !isImmortal && age >= 50 && (dna.baldTendency || 0) > 0.58;
    ctx.fillStyle = hairColor;
    if (isBaby) {
      // Ніжний дитячий чубчик
      ctx.beginPath();
      ctx.arc(headCx, headCy - 4, headRx + 0.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.quadraticCurveTo(headCx, headCy - headRy + 5, headCx - headRx * 0.85, headCy - 10);
      ctx.fill();
      if (isFemale) {
        // Стрічка/бантик для маленької дівчинки
        ctx.strokeStyle = cloakLight;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(headCx, headCy - 1, headRx + 1, Math.PI * 1.18, Math.PI * 1.82);
        ctx.stroke();
      }
    } else if (isFemale) {
      // Жіноче обрамлення обличчя з проділом і м'якими пасмами
      ctx.beginPath();
      ctx.moveTo(headCx - headRx - 2, headCy + 4);
      ctx.bezierCurveTo(headCx - headRx - 4, headCy - headRy - 6, headCx + headRx + 4, headCy - headRy - 6, headCx + headRx + 2, headCy + 4);
      ctx.quadraticCurveTo(headCx + headRx - 3, headCy - 10, headCx + (hStyle % 2 === 0 ? 2 : -4), headCy - headRy + 7);
      ctx.quadraticCurveTo(headCx - headRx + 3, headCy - 10, headCx - headRx - 2, headCy + 4);
      ctx.closePath();
      ctx.fill();

      // Світлий відблиск на волоссі
      ctx.strokeStyle = hairHi;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(headCx, headCy - 2, headRx - 1, Math.PI * 1.25, Math.PI * 1.75);
      ctx.stroke();

      // Передні коси або пасма біля плечей
      if (hStyle === 1 || hStyle === 2) {
        ctx.fillStyle = hairColor;
        ctx.beginPath();
        ctx.ellipse(headCx - headRx + 1, headCy + 24, 3.6, 13, 0.12, 0, Math.PI * 2);
        ctx.ellipse(headCx + headRx - 1, headCy + 24, 3.6, 13, -0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (receding) {
      // Шляхетні скроневі пасма для сивих чоловіків
      ctx.beginPath();
      ctx.ellipse(headCx - headRx + 1, headCy - 5, 3.5, 9, 0.1, 0, Math.PI * 2);
      ctx.ellipse(headCx + headRx - 1, headCy - 5, 3.5, 9, -0.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Чоловіча зачіска (6 варіантів)
      ctx.beginPath();
      ctx.moveTo(headCx - headRx - 1, headCy - 1);
      ctx.bezierCurveTo(headCx - headRx - 3, headCy - headRy - 7, headCx + headRx + 3, headCy - headRy - 7, headCx + headRx + 1, headCy - 1);
      if (hStyle === 1) {
        ctx.lineTo(headCx + headRx - 4, headCy - 11);
        ctx.lineTo(headCx - 3, headCy - 15);
        ctx.lineTo(headCx - headRx + 3, headCy - 9);
      } else {
        ctx.quadraticCurveTo(headCx, headCy - headRy + 9, headCx - headRx - 1, headCy - 1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = hairHi;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(headCx, headCy - 4, headRx - 2, Math.PI * 1.3, Math.PI * 1.7);
      ctx.stroke();
    }

    // 10. Шрам через щоку/брову
    if (isScarred || (character.baseStats && character.baseStats.combat >= 10 && age >= 30 && !isFemale)) {
      ctx.strokeStyle = '#993030';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(headCx + 4, eyeY - 4);
      ctx.lineTo(headCx + 10, eyeY + 8);
      ctx.stroke();
    }

    // 11. Корона / діадема / обруч
    var crownY = headCy - headRy - 1;
    if (character.isRuler && character.hasCrown !== false) {
      ctx.fillStyle = '#e5be63';
      ctx.strokeStyle = '#5e4315';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (isFemale) {
        // Витончена королівська діадема
        ctx.moveTo(headCx - 14, crownY + 4);
        ctx.lineTo(headCx - 11, crownY - 4);
        ctx.lineTo(headCx - 5, crownY + 1);
        ctx.lineTo(headCx, crownY - 8);
        ctx.lineTo(headCx + 5, crownY + 1);
        ctx.lineTo(headCx + 11, crownY - 4);
        ctx.lineTo(headCx + 14, crownY + 4);
      } else {
        // Важка корона правителя
        ctx.moveTo(headCx - 16, crownY + 5);
        ctx.lineTo(headCx - 15, crownY - 5);
        ctx.lineTo(headCx - 7, crownY);
        ctx.lineTo(headCx, crownY - 8);
        ctx.lineTo(headCx + 7, crownY);
        ctx.lineTo(headCx + 15, crownY - 5);
        ctx.lineTo(headCx + 16, crownY + 5);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = traits.indexOf('cruel') !== -1 ? '#b8252c' : '#4a8cd6';
      ctx.beginPath();
      ctx.arc(headCx, crownY + 0.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (isFemale && !isBaby && (isTeen || (dna.ornament % 3 === 0))) {
      // Тонкий срібно-золотий обруч для дівчини/шляхтянки
      ctx.strokeStyle = '#d4b26a';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(headCx, headCy - 1, headRx + 0.6, Math.PI * 1.16, Math.PI * 1.84);
      ctx.stroke();
      ctx.fillStyle = '#f2da99';
      ctx.beginPath();
      ctx.arc(headCx, crownY + 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (character.isRuler && character.hasCrown === false) {
      // Сталевий обруч вільного капітана
      ctx.strokeStyle = '#9aa3b2';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(headCx, headCy + 1, headRx + 0.4, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    // 12. Нижня віньєтка + геральдична стрічка Дому
    var vGrad = ctx.createLinearGradient(0, 72, 0, 100);
    vGrad.addColorStop(0, 'rgba(10, 8, 12, 0)');
    vGrad.addColorStop(1, 'rgba(10, 8, 12, 0.72)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 72, 100, 28);

    if (heraldryColor) {
      ctx.fillStyle = heraldryColor;
      ctx.fillRect(0, 96, 100, 4);
    }
    if (character.isRuler) {
      ctx.strokeStyle = character.hasCrown !== false ? 'rgba(222, 184, 96, 0.8)' : 'rgba(164, 174, 188, 0.55)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(1.2, 1.2, 97.6, 97.6);
    }

    ctx.restore();
  }

  function drawPaintedPortrait(targetCanvas, character, heraldryColor, context) {
    if (!DG.Assets || typeof DG.Assets.getPortraitImage !== 'function') return false;
    var key = resolvePortraitKey(character, context);
    var img = DG.Assets.getPortraitImage(key);
    if (!img) {
      ensureAssetsHook();
      var resolvedBuiltin = (DG.Assets && typeof DG.Assets.resolveBuiltinPortraitPath === 'function')
        ? DG.Assets.resolveBuiltinPortraitPath(key)
        : '';
      var cacheKey = resolvedBuiltin ? ('builtin_port_' + resolvedBuiltin) : ('portrait_' + key);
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

    // Легка надприродна аура, якщо жінка-спадкоємиця успадкувала прокляття/дар походження
    var sup = character.specialClass || character.curse || (context && context.originId) || '';
    if (normalizeGender(character) === 'female' && sup && SUPERNATURAL_ORIGINS[sup] && sup !== 'witch') {
      var auraCol = sup === 'vampire' ? 'rgba(168, 22, 42, 0.18)'
        : (sup === 'necromancer' || sup === 'leshy' ? 'rgba(34, 138, 86, 0.16)' : 'rgba(132, 96, 44, 0.14)');
      tctx.fillStyle = auraCol;
      tctx.fillRect(0, 0, w, h);
    }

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
    drawProceduralPortraitFallback(targetCanvas, character, heraldryColor, context);
  }

  DG.Portrait = {
    PORTRAIT_CATALOG: PORTRAIT_CATALOG,
    normalizeGender: normalizeGender,
    isKeyValidForGender: isKeyValidForGender,
    generateDNA: generateDNA,
    mixDNA: mixDNA,
    resolvePortraitKey: resolvePortraitKey,
    ensureCharacterPortrait: ensureCharacterPortrait,
    assignUniqueHousePortraits: assignUniqueHousePortraits,
    drawPortrait: drawPortraitWithPaintedSupport
  };
})(window.DG = window.DG || {});
