(function (DG) {
  'use strict';

  var TERRAIN = {
    OCEAN: {
      id: 'OCEAN',
      name: 'Безкрає море',
      passable: false,
      speedMult: 0,
      foodMult: 1.0,
      pathCost: 999,
      color: '#111b24',
      accent: '#182633'
    },
    WATER: {
      id: 'WATER',
      name: 'Велика ріка',
      passable: false,
      speedMult: 0,
      foodMult: 1.0,
      pathCost: 999,
      color: '#1b2833',
      accent: '#273a48'
    },
    SWAMP: {
      id: 'SWAMP',
      name: 'Мокрі болота',
      passable: true,
      speedMult: 0.30,
      foodMult: 1.65,
      pathCost: 5.0,
      color: '#2e3827',
      accent: '#424d34'
    },
    PLAINS: {
      id: 'PLAINS',
      name: 'Похмурі рівнини',
      passable: true,
      speedMult: 0.70,
      foodMult: 1.0,
      pathCost: 1.8,
      color: '#464532',
      accent: '#59563e'
    },
    FOREST: {
      id: 'FOREST',
      name: 'Дрімучий ліс',
      passable: true,
      speedMult: 0.50,
      foodMult: 1.25,
      pathCost: 3.0,
      color: '#283625',
      accent: '#1a2518'
    },
    MOUNTAIN: {
      id: 'MOUNTAIN',
      name: 'Кам\'яні хребти',
      passable: false,
      speedMult: 0,
      foodMult: 1.0,
      pathCost: 999,
      color: '#343138',
      accent: '#504b56'
    },
    ROAD: {
      id: 'ROAD',
      name: 'Ґрунтова дорога',
      passable: true,
      speedMult: 1.0,
      foodMult: 0.70,
      pathCost: 0.75,
      color: '#6e5c44',
      accent: '#867154'
    },
    STONE_ROAD: {
      id: 'STONE_ROAD',
      name: 'Кам\'яний тракт',
      passable: true,
      speedMult: 1.0,
      foodMult: 0.65,
      pathCost: 0.55,
      color: '#67645e',
      accent: '#827e75'
    },
    BRIDGE: {
      id: 'BRIDGE',
      name: 'Укріплений міст',
      passable: true,
      speedMult: 1.0,
      foodMult: 0.70,
      pathCost: 0.75,
      color: '#6b4d31',
      accent: '#8b6844'
    }
  };

  var TILE_TO_CODE = {
    OCEAN: 'O',
    WATER: 'W',
    SWAMP: 'S',
    PLAINS: 'P',
    FOREST: 'F',
    MOUNTAIN: 'M',
    ROAD: 'R',
    STONE_ROAD: 'H',
    BRIDGE: 'B'
  };

  var CODE_TO_TILE = {
    O: 'OCEAN',
    W: 'WATER',
    S: 'SWAMP',
    P: 'PLAINS',
    F: 'FOREST',
    M: 'MOUNTAIN',
    R: 'ROAD',
    H: 'STONE_ROAD',
    B: 'BRIDGE'
  };

  var KINGDOM_PRESETS = [
    {
      id: 'kingdom_north',
      index: 0,
      name: 'Північне Королівство',
      shortName: 'Північ',
      royalHouseName: 'Залізної Корони',
      capitalName: 'Сіверград',
      motto: '«Крига й сталь тримають кордон»',
      color: '#2e4e78',
      heraldry: { primary: '#233b5c', secondary: '#162538', accent: '#dcdad3', division: 'quarterly', emblem: 'crown' }
    },
    {
      id: 'kingdom_south',
      index: 1,
      name: 'Південне Королівство',
      shortName: 'Південь',
      royalHouseName: 'Багряного Сонця',
      capitalName: 'Златоград',
      motto: '«Під стягом полум\'я й крові»',
      color: '#842323',
      heraldry: { primary: '#7d1a1a', secondary: '#451010', accent: '#d8b25c', division: 'per_pale', emblem: 'crown' }
    }
  ];

  var VASSAL_TITLES = ['Князівство', 'Графство', 'Баронство'];

  var POI_TYPES = {
    village: {
      id: 'village',
      label: 'Село',
      desc: 'Невелике поселення, де можна купити провіант, перепочити та дізнатися свіжі чутки.'
    },
    ruins: {
      id: 'ruins',
      label: 'Покинуті руїни',
      desc: 'Стародавні кам\'яні звалища. Небезпечне місце, що приховує скарби й тіні минулого.'
    },
    camp: {
      id: 'camp',
      label: 'Лісовий табір',
      desc: 'Прихована стоянка мисливців або найманців серед хащів.'
    },
    crossroads: {
      id: 'crossroads',
      label: 'Роздоріжжя',
      desc: 'Придорожня корчма та стовп на перехресті великих трактів.'
    },
    lair: {
      id: 'lair',
      label: 'Лігво потвор',
      desc: 'Моторошне лігвище вовкулаків та лісових чудовиськ. Зачистка принесе славу й повагу місцевих лордів.'
    },
    bandit_camp: {
      id: 'bandit_camp',
      label: 'Табір розбійників',
      desc: 'Укріплене становище мародерів і дезертирів. Накопичує награбоване, висилає розвідників та рейдерів.'
    },
    orc_camp: {
      id: 'orc_camp',
      label: 'Стоянка орків',
      desc: 'Укріплене становище зеленошкірих загарбників. Збирає здобич для нових орд і набігів.'
    },
    graveyard: {
      id: 'graveyard',
      label: 'Проклятий цвинтар',
      desc: 'Давнє поховання у мертвому тумані. Звідси піднімаються полчища нежиті й скелетів.',
      isCursedLair: true
    },
    wolf_shrine: {
      id: 'wolf_shrine',
      label: 'Вовче капище',
      desc: 'Язичницьке святилище в глухих лісах, де збираються перевертні й альфа-вовкулаки.',
      color: '#475c38',
      accent: '#c96f4b',
      radius: 13,
      isCursedLair: true
    },
    crimson_crypt: {
      id: 'crimson_crypt',
      label: 'Багряний склеп',
      desc: 'Таємна цитадель Клану Вампірів у горах. Сповнена слуг крові та стародавніх кровососів.',
      color: '#4d1a26',
      accent: '#d93848',
      radius: 14,
      isCursedLair: true
    },
    black_mire: {
      id: 'black_mire',
      label: 'Чорна трясовина',
      desc: 'Гнилі топі під владою болотних відьом, здатних одурманити розум найстійкіших воїнів.',
      color: '#243a35',
      accent: '#79c99e',
      radius: 14,
      isCursedLair: true
    },
    legendary_lair: {
      id: 'legendary_lair',
      label: 'Легендарна цитадель',
      desc: 'Забута твердиня стародавнього жаху, прихована у тумані війни. Перемога над Легендарним Босом дарує Іменний Артефакт!',
      color: '#3a1d4d',
      accent: '#f0cf70',
      radius: 16,
      isCursedLair: true,
      isLegendary: true
    },
    dwarf_citadel: {
      id: 'dwarf_citadel',
      label: 'Цитадель Дварфів',
      desc: 'Неприступна підгірна фортеця кланів дварфів із легендарною Рунною кузнею.',
      color: '#5c5346',
      accent: '#d99a3c',
      radius: 16,
      isFactionCity: true,
      faction: 'dwarf'
    },
    elven_sanctuary: {
      id: 'elven_sanctuary',
      label: 'Святилище Лісових Ельфів',
      desc: 'Приховане у пралісі святилище Елдаріону з Джерелом Вічного Листя.',
      color: '#244d38',
      accent: '#62e0a4',
      radius: 15,
      isFactionCity: true,
      faction: 'elf'
    },
    orc_stronghold: {
      id: 'orc_stronghold',
      label: 'Фортеця Кланів Орків',
      desc: 'Укріплене місто-табір орків та гоблінів, де поважають лише силу клинка.',
      color: '#4f3822',
      accent: '#e06438',
      radius: 16,
      isFactionCity: true,
      faction: 'orc'
    },
    cursed_haven: {
      id: 'cursed_haven',
      label: 'Тіньовий Притулок',
      desc: 'Підземне місто Проклятих і Ковену на межі боліт та гір — вільна гавань темряви.',
      color: '#3b1c40',
      accent: '#c956e8',
      radius: 16,
      isFactionCity: true,
      faction: 'cursed'
    }
  };

  var DWARF_CITADEL_NAMES = [
    'Карак-Дум', 'Карак-Зорн', 'Залізний Молот', 'Глибокий Кряж'
  ];

  var ELVEN_SANCTUARY_NAMES = [
    'Святилище Елдаріон', 'Гай Срібної Роси', 'Лісовий Престол Аеліра', 'Тінь Вічного Листя'
  ];

  var ORC_STRONGHOLD_NAMES = [
    'Фортеця Кривавого Ікла', 'Твердиня Залізної Щелепи', 'Кряж Воєнних Барабанів', 'Оплот Чорного Топору'
  ];

  var CURSED_HAVEN_NAMES = [
    'Тіньовий Притулок', 'Підземний Ковен Ночі', 'Місто Безіменних Тіней', 'Кривавий Причал'
  ];

  var WOLF_SHRINE_NAMES = [
    'Капище Місячного Ікла', 'Лігво Кривавої Зграї', 'Вівтар Повнії',
    'Дрімуче Вовчище', 'Камінь Сірого Звіра', 'Хребет Перевертнів'
  ];

  var CRIMSON_CRYPT_NAMES = [
    'Багряний Склеп Ночі', 'Усипальниця Графа Моріса', 'Тронна Крипта Крові',
    'Моноліт Темної Жаги', 'Замок Багряної Тіні', 'Червоні Катакомби'
  ];

  var BLACK_MIRE_NAMES = [
    'Чорна Трясовина Відьом', 'Болото Шепотів', 'Гнила Топь Мороку',
    'Хмизняк Проклятих Снів', 'Трясина Загублених Душ', 'Зелений Вир'
  ];

  var ORC_CAMP_NAMES = [
    'Табір Кривих Ікл', 'Урвище Червоної Шкури', 'Становище Залізного Вождя',
    'Кістяний Острог', 'Гірський Виводок Орків', 'Вогнище Розтрощених Черепів'
  ];

  var GRAVEYARD_NAMES = [
    'Цвинтар Забутих Королів', 'Чумні Кургани', 'Поле Безіменних Могил',
    'Мертва Долина', 'Крипта Тиші', 'Костоломище'
  ];

  var LAIR_NAMES = [
    'Вовкулаче урочище', 'Гниле лігво', 'Печера Чорних Кігтів',
    'Кістяна падь', 'Болотне кубло упирів', 'Проклятий яр',
    'Лігво Мороку', 'Вирва Звіра'
  ];

  var BANDIT_CAMP_NAMES = [
    'Табір Кривавої Сокири', 'Засіка Чорного Вовка', 'Притулок Шибеників',
    'Розбійницький острог', 'Виселок Ката', 'Становище Дезертирів',
    'Вороняча засада', 'Лігво Грабіжників'
  ];

  var HEX_TERRAIN = {
    flat: { id: 'flat', name: 'Рівнина', apCost: 2, fatCost: 4, defBonus: 0, accBonus: 0, cover: 0, passable: true, blocksLos: false, elevation: 0 },
    road: { id: 'road', name: 'Тракт', apCost: 1, fatCost: 2, defBonus: 0, accBonus: 0, cover: 0, passable: true, blocksLos: false, elevation: 0 },
    hill: { id: 'hill', name: 'Пагорб', apCost: 3, fatCost: 7, defBonus: 12, accBonus: 10, cover: 0, passable: true, blocksLos: false, elevation: 1 },
    forest: { id: 'forest', name: 'Ліс', apCost: 3, fatCost: 6, defBonus: 8, accBonus: -5, cover: 22, passable: true, blocksLos: false, elevation: 0 },
    mud: { id: 'mud', name: 'Багнюка', apCost: 4, fatCost: 10, defBonus: -10, accBonus: 0, cover: 0, passable: true, blocksLos: false, elevation: 0 },
    rock: { id: 'rock', name: 'Скеля', apCost: 99, fatCost: 99, defBonus: 0, accBonus: 0, cover: 100, passable: false, blocksLos: true, elevation: 2 },
    wall: { id: 'wall', name: 'Кам\'яний мур', apCost: 3, fatCost: 6, defBonus: 22, accBonus: 18, cover: 40, passable: true, blocksLos: false, elevation: 2, isFortification: true, rangeBonusPct: 0.20 },
    tower: { id: 'tower', name: 'Оборонна вежа', apCost: 3, fatCost: 6, defBonus: 26, accBonus: 20, cover: 50, passable: true, blocksLos: false, elevation: 3, isFortification: true, rangeBonusPct: 0.20 },
    gate: { id: 'gate', name: 'Укріплена брама', apCost: 2, fatCost: 4, defBonus: 0, accBonus: 0, cover: 0, passable: false, blocksLos: true, elevation: 1, isGate: true }
  };

  var RANKS = {
    novice: { id: 'novice', label: 'Новачок', badge: 'I', color: '#9ca3af', aiStyle: 'reckless' },
    fighter: { id: 'fighter', label: 'Боєць', badge: 'II', color: '#d4af37', aiStyle: 'tactical' },
    veteran: { id: 'veteran', label: 'Ветеран / Еліта', badge: 'III', color: '#dc2626', aiStyle: 'elite' }
  };

  var PERKS = {
    // Рівень 1 (5 перків — 0 вимог)
    colossus: { id: 'colossus', name: 'Колос', tier: 1, icon: '◆', desc: '+25% до максимального Здоров\'я (HP).' },
    fast_hands: { id: 'fast_hands', name: 'Спритні руки', tier: 1, icon: '✦', desc: 'Заміна зброї чи щита із сумки в бою коштує 0 AP.' },
    student: { id: 'student', name: 'Здібний учень', tier: 1, icon: '§', desc: '+25% до отримуваного досвіду (XP) у боях.' },
    pathfinder: { id: 'pathfinder', name: 'Слідопит', tier: 1, icon: '◈', desc: '-1 AP на рух по лісу, багнюці та пагорбах.' },
    nine_lives: { id: 'nine_lives', name: 'Живучий', tier: 1, icon: '♞', desc: 'Один раз за бій рятується від смертельного удару з 10 HP.' },

    // Рівень 2 (4 перки — потрібно 1 перк)
    dodge: { id: 'dodge', name: 'Ухилення', tier: 2, icon: '✧', desc: '+15% від поточної Ініціативи до Захисту в ближньому й дальньому бою.' },
    fortified_mind: { id: 'fortified_mind', name: 'Загартований дух', tier: 2, icon: '❖', desc: '+25% до показника Моралі / Рішучості.' },
    resilient_body: { id: 'resilient_body', name: 'Витривалий', tier: 2, icon: '†', desc: 'Вдвічі нижчий шанс отримати постійну травму від важких ударів.' },
    gifted: { id: 'gifted', name: 'Обдарований', tier: 2, icon: '★', desc: 'Миттєво дає +4 до Бій, +4 до Стрільби, +3 до Захисту й +6 до HP.' },

    // Рівень 3 (4 перки — потрібно 2 перки)
    shield_expert: { id: 'shield_expert', name: 'Майстер щита', tier: 3, icon: '◈', desc: '+25% бонусу захисту від щита; Стіна щитів дає +25 захисту.' },
    brawny: { id: 'brawny', name: 'Кремезний', tier: 3, icon: '◈', desc: '-35% штрафу до макс. Втоми від шолома та броні.' },
    recover: { id: 'recover', name: 'Перепочинок', tier: 3, icon: '✧', desc: 'Активна навичка в бою (9 AP): миттєво знімає 50% накопиченої Втоми.' },
    anticipation: { id: 'anticipation', name: 'Передбачення', tier: 3, icon: '◎', desc: '+10 до Захисту від ворожої стрільби.' },

    // Рівень 4 (4 перки — потрібно 3 перки)
    sharpshooter: { id: 'sharpshooter', name: 'Влучний стрілець', tier: 4, icon: '†', desc: '+12 до навички стрільби та вдвічі менший штраф за ворожі укриття.' },
    backstabber: { id: 'backstabber', name: 'Удар у спину', tier: 4, icon: '†', desc: 'Подвоєний бонус влучності за оточення ворога союзниками.' },
    steel_brow: { id: 'steel_brow', name: 'Сталеве чоло', tier: 4, icon: '◈', desc: 'Захист від критичних ударів у голову (-35% урону при влучанні в шолом).' },
    rotation: { id: 'rotation', name: 'Ротація (Маневр)', tier: 4, icon: '↻', desc: 'Активна навичка «Ротація» (3 AP, 15 Втоми): обмін місцями із сусіднім союзником без перехоплення (ZoC).' },

    // Рівень 5 (4 перки — потрібно 4 перки)
    underdog: { id: 'underdog', name: 'Непохитний', tier: 5, icon: '♞', desc: 'Вороги не отримують бонусу влучності за оточення цього бійця.' },
    weapon_mastery: { id: 'weapon_mastery', name: 'Майстер зброї', tier: 5, icon: '‡', desc: '-25% витрати Втоми на будь-які атаки й спецприйоми зброї.' },
    lone_wolf: { id: 'lone_wolf', name: 'Самотній вовк', tier: 5, icon: '🜂', desc: '+10% влучності й +6 до Захисту, коли поруч немає союзників.' },
    footwork: { id: 'footwork', name: 'Легка хода (Footwork)', tier: 5, icon: '✧', desc: 'Активна навичка «Спритний крок» (3 AP): безпечний вихід із зони контролю ворога без перехоплення (ZoC).' },

    // Рівень 6 (4 перки — потрібно 5 перків)
    nimble: { id: 'nimble', name: 'Спритність', tier: 6, icon: '✦', desc: 'У легкій броні (штраф втоми ≤ 16) урон по HP зменшується на 30%.' },
    battle_forged: { id: 'battle_forged', name: 'Загартований в латах', tier: 6, icon: '◈', desc: 'Знижує урон по шолому та нагруднику на 25% у важкій броні.' },
    berserk: { id: 'berserk', name: 'Берсерк', tier: 6, icon: '◆', desc: 'Вбивство ворога відновлює +4 AP (раз на хід).' },
    fearsome: { id: 'fearsome', name: 'Страхітливий', tier: 6, icon: '†', desc: 'Будь-яке влучання по HP ворога викликає перевірку моралі.' },

    // Рівень 7 (3 перки — потрібно 6 перків)
    killing_frenzy: { id: 'killing_frenzy', name: 'Жага битви', tier: 7, icon: '⚑', desc: 'Після вбивства ворога урон бійця зростає на +25% до кінця наступного ходу.' },
    dynasty_leader: { id: 'dynasty_leader', name: 'Лідер династії', tier: 7, icon: '♛', desc: 'Аура: усі союзники в радіусі 3 гексів отримують +10 до Моралі та +5% до влучності.' },
    indomitable: { id: 'indomitable', name: 'Незламний титан', tier: 7, icon: '◈', desc: '-15% вхідного урону від усіх ворожих атак.' }
  };

  var ITEMS = {
    // Зброя ближнього бою
    rondel_dagger: { id: 'rondel_dagger', name: 'Рондель-кинджал', slot: 'weapon', weaponClass: 'dagger', tier: 1, minDmg: 12, maxDmg: 20, armorMult: 0.35, pierce: 0.12, apCost: 3, fatCost: 7, maxFatPenalty: 1, hitBonus: 6, price: 28, visual: 'dagger' },
    assassin_dagger: { id: 'assassin_dagger', name: 'Стилет асасина', slot: 'weapon', weaponClass: 'dagger', tier: 2, minDmg: 18, maxDmg: 28, armorMult: 0.40, pierce: 0.15, apCost: 3, fatCost: 8, maxFatPenalty: 2, hitBonus: 9, price: 95, visual: 'dagger' },
    rusty_sword: { id: 'rusty_sword', name: 'Іржавий короткий меч', slot: 'weapon', weaponClass: 'sword', tier: 1, minDmg: 14, maxDmg: 22, armorMult: 0.85, pierce: 0.20, apCost: 4, fatCost: 10, maxFatPenalty: 2, hitBonus: 3, price: 28, visual: 'sword' },
    wood_axe: { id: 'wood_axe', name: 'Сокира дроворуба', slot: 'weapon', weaponClass: 'axe', tier: 1, minDmg: 16, maxDmg: 26, armorMult: 1.15, pierce: 0.15, apCost: 4, fatCost: 12, maxFatPenalty: 4, hitBonus: 0, price: 30, visual: 'axe' },
    militia_spear: { id: 'militia_spear', name: 'Спис ополченця', slot: 'weapon', weaponClass: 'spear', tier: 1, minDmg: 13, maxDmg: 21, armorMult: 0.80, pierce: 0.25, apCost: 4, fatCost: 10, maxFatPenalty: 4, hitBonus: 12, price: 32, visual: 'spear' },
    war_spear: { id: 'war_spear', name: 'Бойовий ясеновий спис', slot: 'weapon', weaponClass: 'spear', tier: 2, minDmg: 20, maxDmg: 30, armorMult: 0.90, pierce: 0.28, apCost: 4, fatCost: 11, maxFatPenalty: 5, hitBonus: 12, price: 95, visual: 'spear' },
    arming_sword: { id: 'arming_sword', name: 'Лицарський меч', slot: 'weapon', weaponClass: 'sword', tier: 2, minDmg: 22, maxDmg: 34, armorMult: 0.95, pierce: 0.22, apCost: 4, fatCost: 11, maxFatPenalty: 4, hitBonus: 6, price: 90, visual: 'sword' },
    war_axe: { id: 'war_axe', name: 'Бойова сокира', slot: 'weapon', weaponClass: 'axe', tier: 2, minDmg: 24, maxDmg: 38, armorMult: 1.30, pierce: 0.20, apCost: 4, fatCost: 14, maxFatPenalty: 6, hitBonus: 2, price: 100, visual: 'axe' },
    war_mace: { id: 'war_mace', name: 'Булава лицаря', slot: 'weapon', weaponClass: 'hammer', tier: 2, minDmg: 20, maxDmg: 32, armorMult: 1.45, pierce: 0.35, stunChance: 0.45, apCost: 4, fatCost: 13, maxFatPenalty: 6, hitBonus: 4, price: 105, visual: 'mace' },
    war_hammer: { id: 'war_hammer', name: 'Молот бронебійця', slot: 'weapon', weaponClass: 'hammer', tier: 2, minDmg: 18, maxDmg: 28, armorMult: 1.85, pierce: 0.45, stunChance: 0.50, apCost: 4, fatCost: 14, maxFatPenalty: 6, hitBonus: 4, price: 115, visual: 'hammer' },
    halberd: { id: 'halberd', name: 'Сталева алебарда', slot: 'weapon', weaponClass: 'polearm', tier: 2, minDmg: 24, maxDmg: 38, armorMult: 1.20, pierce: 0.30, apCost: 5, fatCost: 16, maxFatPenalty: 7, twoHanded: true, hitBonus: 8, range: 2, price: 130, visual: 'halberd' },
    pike_lance: { id: 'pike_lance', name: 'Королівський протазан', slot: 'weapon', weaponClass: 'polearm', tier: 3, minDmg: 28, maxDmg: 42, armorMult: 1.15, pierce: 0.30, apCost: 4, fatCost: 14, maxFatPenalty: 7, twoHanded: true, hitBonus: 10, range: 2, price: 210, visual: 'spear' },
    greatsword: { id: 'greatsword', name: 'Дворучний клеймор', slot: 'weapon', weaponClass: 'greatsword', tier: 3, minDmg: 34, maxDmg: 52, armorMult: 1.25, pierce: 0.28, apCost: 5, fatCost: 18, maxFatPenalty: 10, twoHanded: true, hitBonus: 5, price: 245, visual: 'greatsword' },
    greataxe: { id: 'greataxe', name: 'Дворучна сокира-сікач', slot: 'weapon', weaponClass: 'greataxe', tier: 3, minDmg: 36, maxDmg: 56, armorMult: 1.45, pierce: 0.25, apCost: 5, fatCost: 19, maxFatPenalty: 11, twoHanded: true, hitBonus: 2, price: 240, visual: 'greataxe' },
    tournament_blade: { id: 'tournament_blade', name: 'Чемпіонський турнірний клинок', slot: 'weapon', weaponClass: 'sword', tier: 3, minDmg: 28, maxDmg: 42, armorMult: 1.15, pierce: 0.28, apCost: 4, fatCost: 10, maxFatPenalty: 3, hitBonus: 12, price: 320, visual: 'sword' },
    silver_sword: { id: 'silver_sword', name: 'Срібний меч', slot: 'weapon', weaponClass: 'sword', tier: 3, minDmg: 22, maxDmg: 32, armorMult: 0.90, pierce: 0.25, apCost: 4, fatCost: 10, maxFatPenalty: 4, hitBonus: 8, price: 240, isSilver: true, visual: 'sword', desc: 'Посріблений клинок. Блокує регенерацію вовкулаків і завдає +25% урону вампірам та перевертням.' },
    battering_ram_head: { id: 'battering_ram_head', name: 'Окований таран', slot: 'weapon', weaponClass: 'hammer', tier: 3, minDmg: 48, maxDmg: 68, armorMult: 2.0, pierce: 0.4, apCost: 4, fatCost: 14, maxFatPenalty: 0, hitBonus: 25, price: 0, isSiegeRam: true, visual: 'hammer', hiddenFromShop: true },

    // Дальній бій: Луки (дал. 5, 2 постріли/хід), Арбалети (дал. 6, перезарядка 1 хід), Ручниці (дал. 7, раз на 2 ходи)
    short_bow: { id: 'short_bow', name: 'Мисливський лук', slot: 'weapon', tier: 1, isRanged: true, twoHanded: true, weaponClass: 'bow', minDmg: 22, maxDmg: 36, armorMult: 0.45, pierce: 0.20, apCost: 4, fatCost: 14, maxFatPenalty: 2, range: 5, hitBonus: 4, price: 88, visual: 'bow' },
    war_bow: { id: 'war_bow', name: 'Бойовий довгий лук', slot: 'weapon', tier: 3, isRanged: true, twoHanded: true, weaponClass: 'bow', minDmg: 34, maxDmg: 54, armorMult: 0.55, pierce: 0.28, apCost: 4, fatCost: 18, maxFatPenalty: 4, range: 5, hitBonus: 6, price: 220, visual: 'bow' },
    light_crossbow: { id: 'light_crossbow', name: 'Легкий арбалет', slot: 'weapon', tier: 2, isRanged: true, twoHanded: true, weaponClass: 'crossbow', minDmg: 36, maxDmg: 52, armorMult: 0.85, pierce: 0.50, apCost: 4, fatCost: 12, maxFatPenalty: 6, range: 6, needsReload: true, reloadAp: 4, reloadFat: 14, hitBonus: 10, price: 140, visual: 'crossbow' },
    heavy_crossbow: { id: 'heavy_crossbow', name: 'Важкий арбалет', slot: 'weapon', tier: 3, isRanged: true, twoHanded: true, weaponClass: 'crossbow', minDmg: 52, maxDmg: 74, armorMult: 0.98, pierce: 0.62, apCost: 4, fatCost: 15, maxFatPenalty: 9, range: 6, needsReload: true, reloadAp: 5, reloadFat: 18, hitBonus: 12, price: 280, visual: 'crossbow' },
    silver_crossbow: { id: 'silver_crossbow', name: 'Срібний арбалет', slot: 'weapon', tier: 3, isRanged: true, twoHanded: true, weaponClass: 'crossbow', minDmg: 32, maxDmg: 48, armorMult: 1.05, pierce: 0.48, apCost: 4, fatCost: 12, maxFatPenalty: 7, range: 6, needsReload: true, reloadAp: 4, reloadFat: 14, hitBonus: 10, price: 290, isSilver: true, visual: 'crossbow', desc: 'Срібні болти блокують регенерацію вовкулаків і завдають +25% урону нечисті.' },
    handgonne: { id: 'handgonne', name: 'Ручниця-пищаль', slot: 'weapon', tier: 3, isRanged: true, twoHanded: true, weaponClass: 'firearm', isFirearm: true, isConeAoe: true, minDmg: 44, maxDmg: 70, armorMult: 1.0, pierce: 0.45, apCost: 4, fatCost: 20, maxFatPenalty: 10, range: 7, needsReload: true, reloadAp: 8, reloadFat: 20, fearShock: 22, hitBonus: 5, price: 330, visual: 'handgonne' },

    // Щити та Бойові прапори
    buckler: { id: 'buckler', name: 'Дерев\'яний щит', slot: 'shield', tier: 1, defBonus: 7, fatCost: 12, maxFatPenalty: 5, price: 25, visual: 'buckler' },
    kite_shield: { id: 'kite_shield', name: 'Каплевидний щит', slot: 'shield', tier: 2, defBonus: 12, fatCost: 14, maxFatPenalty: 9, price: 75, visual: 'kite' },
    tower_shield: { id: 'tower_shield', name: 'Лицарський тарч', slot: 'shield', tier: 3, defBonus: 17, fatCost: 16, maxFatPenalty: 14, price: 155, visual: 'tower' },
    battle_standard: { id: 'battle_standard', name: 'Бойовий прапор Дому', slot: 'shield', tier: 2, defBonus: 5, resolveBonus: 12, isBanner: true, bannerRadius: 4, fatCost: 16, maxFatPenalty: 6, price: 135, visual: 'banner' },

    // Шоломи
    padded_cap: { id: 'padded_cap', name: 'Стьобаний підшоломник', slot: 'helmet', tier: 1, armor: 30, maxFatPenalty: 2, price: 24, visual: 'cap', desc: 'Легкий тканий захист голови для ополченців та спритників.' },
    iron_nasal_helm: { id: 'iron_nasal_helm', name: 'Залізний нанісник', slot: 'helmet', tier: 1, armor: 48, maxFatPenalty: 3, price: 48, visual: 'kettle', desc: 'Легкий відкритий шолом із нанісником для швидких бійців.' },
    kettle_helm: { id: 'kettle_helm', name: 'Залізний капелін', slot: 'helmet', tier: 2, armor: 65, maxFatPenalty: 5, price: 80, visual: 'kettle', desc: 'Крислатий піхотний капелін, що добре прикриває від стріл.' },
    barbute_helm: { id: 'barbute_helm', name: 'Лицарський барбют', slot: 'helmet', tier: 2, armor: 85, maxFatPenalty: 7, price: 120, visual: 'kettle', desc: 'Міцний шолом із захистом щік, збалансований за вагою.' },
    sallet_helm: { id: 'sallet_helm', name: 'Готичний салад', slot: 'helmet', tier: 3, armor: 100, maxFatPenalty: 8, price: 155, visual: 'greathelm', desc: 'Витончений латний шолом із козирком для важкої піхоти.' },
    great_helm: { id: 'great_helm', name: 'Королівський топфхельм', slot: 'helmet', tier: 3, armor: 115, maxFatPenalty: 10, price: 185, visual: 'greathelm', desc: 'Важкий відроподібний лицарський шолом максимального захисту.' },

    // Броня
    gambeson: { id: 'gambeson', name: 'Лляний гамбезон', slot: 'armor', tier: 1, armor: 40, maxFatPenalty: 4, price: 32, visual: 'gambeson', desc: 'Легка стьобана куртка без обмежень для лучників та спритників.' },
    padded_surcoat: { id: 'padded_surcoat', name: 'Стьобаний сюрко з пластинами', slot: 'armor', tier: 1, armor: 55, maxFatPenalty: 5, price: 48, visual: 'gambeson', desc: 'Легкий стьобаний захист, ідеальний для спритних найманців.' },
    leather_lamellar: { id: 'leather_lamellar', name: 'Шкіряний ламеляр', slot: 'armor', tier: 2, armor: 65, maxFatPenalty: 7, price: 68, visual: 'leather_lamellar', desc: 'Шкіряні пластини для мобільних бійців під Nimble.' },
    chainmail: { id: 'chainmail', name: 'Кована кольчуга', slot: 'armor', tier: 2, armor: 95, maxFatPenalty: 11, price: 110, visual: 'chainmail', desc: 'Надійна сталева кольчуга для передової лінії.' },
    brigandine: { id: 'brigandine', name: 'Пластинчаста бригантина', slot: 'armor', tier: 2, armor: 120, maxFatPenalty: 13, price: 155, visual: 'chainmail', desc: 'Сталеві пластини, приклепані під сукном — міст між кольчугою та латами.' },
    scale_hauberk: { id: 'scale_hauberk', name: 'Луската броня варяга', slot: 'armor', tier: 3, armor: 145, maxFatPenalty: 15, price: 195, visual: 'chainmail', desc: 'Важка луската сорочка, що чудово тримає рублячі удари.' },
    half_plate: { id: 'half_plate', name: 'Панцирний нагрудник', slot: 'armor', tier: 3, armor: 165, maxFatPenalty: 18, price: 240, visual: 'plate', desc: 'Важкий лицарський нагрудник для прориву строю.' },
    full_plate: { id: 'full_plate', name: 'Повні турнірні лати', slot: 'armor', tier: 3, armor: 220, maxFatPenalty: 24, price: 390, visual: 'plate', desc: 'Цільний панцир високої кузні для незламних майстрів Battle Forged.' },

    // === РЕГІОНАЛЬНА ТА МАЙСТЕРОВА ЗБРОЯ, ОБЛАДУНКИ, ШОЛОМИ Й ЩИТИ ===
    estoc: { id: 'estoc', name: 'Сталевий есток', slot: 'weapon', weaponClass: 'sword', regionTag: 'south', tier: 2, minDmg: 26, maxDmg: 38, armorMult: 0.95, pierce: 0.48, apCost: 4, fatCost: 11, maxFatPenalty: 4, hitBonus: 8, price: 165, visual: 'sword', desc: 'Колючий південний клинок: пробиває щілини лат (48% пробиття броні, +8% до влучності).' },
    dane_axe: { id: 'dane_axe', name: 'Північна бородата сокира', slot: 'weapon', weaponClass: 'greataxe', regionTag: 'north', tier: 3, twoHanded: true, minDmg: 54, maxDmg: 78, armorMult: 1.38, pierce: 0.34, shieldBreak: 18, apCost: 6, fatCost: 19, maxFatPenalty: 12, hitBonus: 2, price: 245, visual: 'greataxe', desc: 'Важка північна сокира на довгому держаку: розколює щити й нищить кольчугу.' },
    runic_warhammer: { id: 'runic_warhammer', name: 'Рунний молот Карак-Думу', slot: 'weapon', weaponClass: 'hammer', regionTag: 'dwarf', tier: 3, minDmg: 34, maxDmg: 48, armorMult: 1.95, pierce: 0.42, stunChance: 0.28, apCost: 4, fatCost: 14, maxFatPenalty: 9, hitBonus: 4, price: 295, visual: 'hammer', desc: 'Підгірний рунний молот: трощить лати (×1.95 по броні) та має 28% шанс оглушити ворога.' },
    spiked_flail: { id: 'spiked_flail', name: 'Шипований бойовий ціп', slot: 'weapon', weaponClass: 'mace', regionTag: 'west', tier: 2, minDmg: 28, maxDmg: 46, armorMult: 1.18, pierce: 0.36, ignoreShieldBonus: 12, stunChance: 0.22, apCost: 4, fatCost: 13, maxFatPenalty: 7, hitBonus: 4, price: 155, visual: 'mace', desc: 'Прикордонний ціп на ланцюгу: огинає ворожий щит (+12% проти щитоносців, 22% оглушення).' },
    southern_sabre: { id: 'southern_sabre', name: 'Позолочена шабля Полудня', slot: 'weapon', weaponClass: 'sword', regionTag: 'south', tier: 3, minDmg: 36, maxDmg: 50, armorMult: 0.78, pierce: 0.32, bleedChance: 0.45, apCost: 4, fatCost: 10, maxFatPenalty: 3, hitBonus: 12, price: 235, visual: 'sword', desc: 'Вигнута південна шабля: блискавичний удар (+12% до влучності, 45% глибока кровотеча).' },
    steel_halberd: { id: 'steel_halberd', name: 'Сталева вартова алебарда', slot: 'weapon', weaponClass: 'halberd', regionTag: 'west', tier: 3, twoHanded: true, range: 2, minDmg: 48, maxDmg: 68, armorMult: 1.42, pierce: 0.38, apCost: 6, fatCost: 17, maxFatPenalty: 11, hitBonus: 5, price: 255, visual: 'halberd', desc: 'Довга алебарда прикордонної сторожі: б\'є з другої лінії (дальн. 2) й рве панцир.' },
    elven_longbow: { id: 'elven_longbow', name: 'Тисовий лук Дібров', slot: 'weapon', weaponClass: 'bow', regionTag: 'elf', tier: 3, isRanged: true, twoHanded: true, range: 7, minDmg: 38, maxDmg: 56, armorMult: 0.72, pierce: 0.44, critBonus: 0.15, apCost: 4, fatCost: 11, maxFatPenalty: 4, hitBonus: 12, price: 275, visual: 'bow', desc: 'Майстерний лук лісових ельфів: дальність 7, +12% влучності й підвищений шанс критичного пострілу.' },
    siege_arbalest: { id: 'siege_arbalest', name: 'Облоговий сталевий арбалет', slot: 'weapon', weaponClass: 'crossbow', regionTag: 'south', tier: 3, isRanged: true, twoHanded: true, needsReload: true, range: 6, minDmg: 58, maxDmg: 82, armorMult: 1.32, pierce: 0.62, apCost: 4, fatCost: 14, maxFatPenalty: 10, hitBonus: 14, price: 290, visual: 'crossbow', desc: 'Важкий арбалет із коловоротом: болт прошиває лати (62% пробиття), вимагає перезарядки.' },
    executioner_blade: { id: 'executioner_blade', name: 'Чорний меч Ката', slot: 'weapon', weaponClass: 'greatsword', regionTag: 'east', tier: 3, twoHanded: true, minDmg: 60, maxDmg: 84, armorMult: 1.15, pierce: 0.36, bleedChance: 0.40, antiUndead: 0.25, apCost: 6, fatCost: 20, maxFatPenalty: 14, hitBonus: 4, price: 320, visual: 'greatsword', desc: 'Похмурий дворучник Східного Тракту: сіє жах, накладає кровотечу й завдає +25% шкоди нежиті.' },

    dwarven_runic_plate: { id: 'dwarven_runic_plate', name: 'Рунна броня підгір\'я', slot: 'armor', regionTag: 'dwarf', tier: 3, armor: 245, maxFatPenalty: 22, stunResist: 0.35, price: 460, visual: 'plate', desc: 'Бронзово-сталевий панцир дварфів: 245 броні за помірної ваги (-22 Вт.) та +35% стійкості до оглушення.' },
    elven_leaf_mail: { id: 'elven_leaf_mail', name: 'Листяна луска Дібров', slot: 'armor', regionTag: 'elf', tier: 3, armor: 125, maxFatPenalty: 6, dodgeBonus: 8, price: 310, visual: 'leather_lamellar', desc: 'Невагома ельфійська луска: 125 броні лише за -6 Втоми та +8 Захисту у ближньому бою.' },
    southern_brigandine: { id: 'southern_brigandine', name: 'Пурпурова бригантина Полудня', slot: 'armor', regionTag: 'south', tier: 2, armor: 138, maxFatPenalty: 11, price: 195, visual: 'chainmail', desc: 'Оксамитова південна бригантина на заклепках: висока міцність (138) при помірній втомі.' },
    northern_wolf_scale: { id: 'northern_wolf_scale', name: 'Вовча луската сорочка Півночі', slot: 'armor', regionTag: 'north', tier: 3, armor: 162, maxFatPenalty: 14, resolveBonus: 6, price: 235, visual: 'chainmail', desc: 'Загартована північна луска з вовчим хутром: 162 броні та +6 Рішучості на холоді й у січі.' },

    gothic_sallet: { id: 'gothic_sallet', name: 'Забральний готичний салад', slot: 'helmet', regionTag: 'west', tier: 3, armor: 128, maxFatPenalty: 8, price: 195, visual: 'greathelm', desc: 'Стальний шолом із ребристим забралом: 128 броні голови без втрати огляду.' },
    winged_barbute: { id: 'winged_barbute', name: 'Крилатий барбют воєводи', slot: 'helmet', regionTag: 'south', tier: 3, armor: 118, maxFatPenalty: 7, resolveBonus: 8, price: 225, visual: 'greathelm', desc: 'Парадний бойовий шолом південної шляхти: 118 броні й +8 Рішучості.' },
    plague_mask_helm: { id: 'plague_mask_helm', name: 'Дзьобата маска чумного лікаря', slot: 'helmet', regionTag: 'east', tier: 2, armor: 72, maxFatPenalty: 3, plagueResist: true, poisonResist: 0.60, price: 140, visual: 'hood', desc: 'Шкіряний каптур із трав\'яним дзьобом: 72 броні, 60% опір отруті й захист у чумних містах.' },

    siege_pavise: { id: 'siege_pavise', name: 'Облогова павеза', slot: 'offhand', regionTag: 'west', tier: 2, isShield: true, meleeDef: 15, rangedDef: 28, shieldDurability: 52, maxFatPenalty: 11, price: 145, visual: 'tower_shield', desc: 'Високий дерев\'яно-залізний щит (+15 бл. / +28 дист. захисту): ідеальне прикриття від стріл і болтів.' },
    runic_heater_shield: { id: 'runic_heater_shield', name: 'Рунний сталевий щит', slot: 'offhand', regionTag: 'dwarf', tier: 3, isShield: true, meleeDef: 22, rangedDef: 22, shieldDurability: 68, maxFatPenalty: 10, price: 230, visual: 'kite_shield', desc: 'Загартований підгірний щит із рунами: 68 міцності, +22 до ближнього й дальнього захисту.' },

    // Аксесуари
    lucky_charm: { id: 'lucky_charm', name: 'Оберіг предків', slot: 'accessory', tier: 1, resolveBonus: 6, initBonus: 2, price: 65, visual: 'charm' },
    war_horn: { id: 'war_horn', name: 'Бойовий ріг', slot: 'accessory', tier: 2, resolveBonus: 5, initBonus: 5, fatBonus: 6, price: 110, visual: 'horn' },
    iron_medallion: { id: 'iron_medallion', name: 'Залізний медальйон', slot: 'accessory', tier: 2, defBonus: 4, rangedDefBonus: 4, price: 125, visual: 'medallion' },
    banner_talisman: { id: 'banner_talisman', name: 'Знак хоробрості', slot: 'accessory', tier: 3, resolveBonus: 10, defBonus: 2, price: 175, visual: 'talisman' },

    // Витратники на пояс (слоти сумки bag1..bag4)
    throwing_net: { id: 'throwing_net', name: 'Ловча сітка', slot: 'consumable', isConsumable: true, consumableKind: 'net', tier: 1, range: 2, apCost: 4, fatCost: 12, price: 35, visual: 'net', desc: 'Кидок сітки (дальн. 2): знерухомлює ворога на 2 ходи (-20 Захисту).' },
    bandage: { id: 'bandage', name: 'Бинти', slot: 'consumable', isConsumable: true, consumableKind: 'bandage', tier: 1, range: 1, apCost: 3, fatCost: 6, price: 22, visual: 'bandage', desc: 'Миттєво спиняє кровотечу та відновлює +6 HP собі або сусідньому союзнику.' },
    fire_pot: { id: 'fire_pot', name: 'Вогняний горщик', slot: 'consumable', isConsumable: true, consumableKind: 'fire_pot', tier: 2, range: 3, apCost: 5, fatCost: 16, price: 55, visual: 'fire_pot', desc: 'Кидок (дальн. 3): підпалює ціль і 2 сусідні гекси на 3 ходи (10 вогн. урону/хід, блокує регенерацію вовкулаків!).' },
    smoke_bomb: { id: 'smoke_bomb', name: 'Димова бомба', slot: 'consumable', isConsumable: true, consumableKind: 'smoke_bomb', tier: 2, range: 3, apCost: 4, fatCost: 12, price: 45, visual: 'smoke_bomb', desc: 'Хмара диму на 2 ходи: -35% влучності стрільцям і безпечний вихід із зони контролю (ZoC)!' },
    witch_elixir: { id: 'witch_elixir', name: 'Відьомський еліксир', slot: 'consumable', isConsumable: true, consumableKind: 'witch_elixir', apCost: 3, fatCost: 0, range: 1, tier: 2, price: 55, visual: 'bandage', desc: 'Відновлює +18 HP, знімає кровотечу, отруту та -15 Втоми.' },
    cursed_poison_vial: { id: 'cursed_poison_vial', name: 'Проклята отрута клинка', slot: 'consumable', isConsumable: true, consumableKind: 'cursed_poison_vial', apCost: 4, fatCost: 8, range: 3, tier: 2, price: 60, visual: 'fire_pot', desc: 'Кидає склянку проклятої отрути: 3 ходи отрути крізь броню + Крихкість (-50% броні).' },
    alchemical_stim: { id: 'alchemical_stim', name: 'Алхімічний стимулятор', slot: 'consumable', isConsumable: true, consumableKind: 'alchemical_stim', apCost: 2, fatCost: 0, range: 1, tier: 2, price: 65, visual: 'bandage', desc: 'Вводить союзнику бойовий мутаген: +3 AP, Шаленство (+25% шкоди) на 2 ходи.' },
    plague_vial: { id: 'plague_vial', name: 'Чумна склянка', slot: 'consumable', isConsumable: true, consumableKind: 'plague_vial', apCost: 4, fatCost: 8, range: 3, tier: 2, price: 50, visual: 'fire_pot', desc: 'Розбиває чумну колбу: отруєння по цілі та сусіднім ворогам.' },
    dire_wolf_fangs: { id: 'dire_wolf_fangs', name: 'Ікла Лютововка', slot: 'weapon', weaponClass: 'dagger', tier: 2, minDmg: 18, maxDmg: 28, armorMult: 0.75, pierce: 0.35, apCost: 3, fatCost: 8, maxFatPenalty: 0, hitBonus: 12, price: 1, visual: 'dagger', isNatural: true },
    war_hound: { id: 'war_hound', name: 'Бойовий пес', slot: 'accessory', isCompanionItem: true, companionType: 'war_hound', tier: 1, apCost: 3, fatCost: 10, price: 85, visual: 'wolf', desc: 'Супутник (3 AP у бою): випускає вірного гончака на сусідній гекс. Нападає на ворогів і накладає легку кровотечу.' },
    war_mastiff: { id: 'war_mastiff', name: 'Бойовий вовкодав', slot: 'accessory', isCompanionItem: true, companionType: 'war_mastiff', tier: 2, apCost: 3, fatCost: 10, price: 130, visual: 'wolf', desc: 'Супутник (3 AP у бою): важкий броньований пес із шипованим нашийником (висока броня, глибокі рвані рани й Кровотеча).' },
    war_falcon: { id: 'war_falcon', name: 'Ловчий сокіл', slot: 'accessory', isCompanionItem: true, companionType: 'war_falcon', tier: 2, apCost: 3, fatCost: 10, price: 110, visual: 'falcon', desc: 'Супутник (3 AP у бою): літаючий мисливський птах — ігнорує перешкоди й ZoC, переслідує стрільців та ріже їхню влучність (-25%).' },
    war_boar: { id: 'war_boar', name: 'Бойовий вепр', slot: 'accessory', isCompanionItem: true, companionType: 'war_boar', tier: 2, apCost: 3, fatCost: 12, price: 145, visual: 'boar', desc: 'Супутник (3 AP у бою): розлючений сікач із пасивкою «Таран» — відкидає ворога на 1 гекс назад і трощить броню.' },
    death_hound: { id: 'death_hound', name: 'Гончак Смерті', slot: 'accessory', isCompanionItem: true, companionType: 'death_hound', tier: 2, apCost: 3, fatCost: 10, price: 95, visual: 'skull', desc: 'Супутник некромантів і культистів (3 AP у бою): нежить з імунітетом до паніки, кровотечі й страху, завдає отруйних укусів.' },
    vampire_bat: { id: 'vampire_bat', name: 'Кривавий нетопир', slot: 'accessory', isCompanionItem: true, companionType: 'vampire_bat', tier: 2, apCost: 3, fatCost: 10, price: 125, visual: 'bat', desc: 'Супутник вампірів (3 AP у бою): швидкий літаючий кажан, ігнорує перешкоди та ZoC, лікується вампіризмом (45% від шкоди).' },
    swamp_toad: { id: 'swamp_toad', name: 'Болотна жаба-плювака', slot: 'accessory', isCompanionItem: true, companionType: 'swamp_toad', tier: 2, apCost: 3, fatCost: 10, price: 105, visual: 'toad', desc: 'Супутник відьом і чумних лікарів (3 AP у бою): плюється їдкою кислотою й чумною отрутою з відстані до 3 гексів.' },
    silver_hound: { id: 'silver_hound', name: 'Срібний хорт Ордену', slot: 'accessory', isCompanionItem: true, companionType: 'silver_hound', tier: 3, apCost: 3, fatCost: 10, price: 180, visual: 'silver', desc: 'Елітний супутник дампірів і мисливців (3 AP у бою): срібні ікла завдають +50% шкоди нежиті, вампірам і перевертням.' }
  };

  var COMPANION_TEMPLATES = {
    war_hound: {
      id: 'war_hound',
      name: 'Бойовий пес',
      role: 'Бойовий супутник',
      hp: 48,
      headArmor: 10,
      bodyArmor: 15,
      apMax: 9,
      maxFatigue: 90,
      initiative: 135,
      meleeSkill: 66,
      rangedSkill: 20,
      meleeDef: 14,
      rangedDef: 16,
      resolve: 65,
      minDmg: 14,
      maxDmg: 22,
      armorMult: 0.65,
      pierce: 0.35,
      attackAp: 4,
      attackFat: 10,
      bleedTurns: 1
    },
    war_mastiff: {
      id: 'war_mastiff',
      name: 'Бойовий вовкодав',
      role: 'Важкий супутник',
      hp: 68,
      headArmor: 45,
      bodyArmor: 55,
      apMax: 8,
      maxFatigue: 95,
      initiative: 118,
      meleeSkill: 68,
      rangedSkill: 20,
      meleeDef: 12,
      rangedDef: 14,
      resolve: 75,
      minDmg: 18,
      maxDmg: 26,
      armorMult: 0.75,
      pierce: 0.40,
      attackAp: 4,
      attackFat: 11,
      bleedTurns: 2
    },
    war_falcon: {
      id: 'war_falcon',
      name: 'Ловчий сокіл',
      role: 'Крилатий супутник',
      hp: 34,
      headArmor: 0,
      bodyArmor: 0,
      apMax: 10,
      maxFatigue: 95,
      initiative: 158,
      meleeSkill: 76,
      rangedSkill: 20,
      meleeDef: 26,
      rangedDef: 32,
      resolve: 80,
      minDmg: 10,
      maxDmg: 16,
      armorMult: 0.40,
      pierce: 0.50,
      attackAp: 3,
      attackFat: 8,
      isFlying: true,
      harassTurns: 2
    },
    war_boar: {
      id: 'war_boar',
      name: 'Бойовий вепр',
      role: 'Штурмовий звір',
      hp: 76,
      headArmor: 25,
      bodyArmor: 35,
      apMax: 8,
      maxFatigue: 100,
      initiative: 110,
      meleeSkill: 66,
      rangedSkill: 20,
      meleeDef: 10,
      rangedDef: 12,
      resolve: 80,
      minDmg: 20,
      maxDmg: 30,
      armorMult: 1.15,
      pierce: 0.50,
      attackAp: 4,
      attackFat: 13,
      knockback: true
    },
    death_hound: {
      id: 'death_hound',
      name: 'Гончак Смерті',
      role: 'Некро-супутник',
      hp: 56,
      headArmor: 10,
      bodyArmor: 15,
      apMax: 9,
      maxFatigue: 100,
      initiative: 126,
      meleeSkill: 64,
      rangedSkill: 20,
      meleeDef: 12,
      rangedDef: 14,
      resolve: 99,
      minDmg: 15,
      maxDmg: 23,
      armorMult: 0.70,
      pierce: 0.35,
      attackAp: 4,
      attackFat: 9,
      isUndead: true,
      poisonTurns: 2
    },
    vampire_bat: {
      id: 'vampire_bat',
      name: 'Кривавий нетопир',
      role: 'Вампірський звір',
      hp: 46,
      headArmor: 0,
      bodyArmor: 5,
      apMax: 10,
      maxFatigue: 95,
      initiative: 148,
      meleeSkill: 72,
      rangedSkill: 20,
      meleeDef: 22,
      rangedDef: 24,
      resolve: 85,
      minDmg: 14,
      maxDmg: 22,
      armorMult: 0.55,
      pierce: 0.45,
      attackAp: 3,
      attackFat: 8,
      isFlying: true,
      isVampire: true,
      lifestealPct: 0.45
    },
    swamp_toad: {
      id: 'swamp_toad',
      name: 'Болотна жаба-плювака',
      role: 'Отруйний звір',
      hp: 52,
      headArmor: 10,
      bodyArmor: 20,
      apMax: 8,
      maxFatigue: 95,
      initiative: 106,
      meleeSkill: 50,
      rangedSkill: 72,
      meleeDef: 10,
      rangedDef: 12,
      resolve: 75,
      minDmg: 14,
      maxDmg: 22,
      armorMult: 1.25,
      pierce: 0.45,
      attackAp: 4,
      attackFat: 10,
      isRanged: true,
      range: 3,
      poisonTurns: 3,
      potentPoison: true
    },
    silver_hound: {
      id: 'silver_hound',
      name: 'Срібний хорт Ордену',
      role: 'Освячений звір',
      hp: 64,
      headArmor: 35,
      bodyArmor: 45,
      apMax: 9,
      maxFatigue: 100,
      initiative: 142,
      meleeSkill: 74,
      rangedSkill: 20,
      meleeDef: 18,
      rangedDef: 20,
      resolve: 95,
      minDmg: 19,
      maxDmg: 28,
      armorMult: 0.85,
      pierce: 0.45,
      attackAp: 4,
      attackFat: 10,
      isSilver: true,
      vsSupernaturalMult: 1.50,
      bleedTurns: 2
    }
  };

  var PERMANENT_INJURIES = {
    missing_eye: {
      id: 'missing_eye',
      name: 'Втрата ока',
      desc: 'Назавжди знижує влучність у бою (-8 Бій, -10 Дальній бій) та Інтригу (-1).',
      meleeMod: -8,
      rangedMod: -10,
      defMod: 0,
      apMod: 0,
      resolveMod: 0,
      statPenalty: { combat: -1, intrigue: -1 }
    },
    lame: {
      id: 'lame',
      name: 'Кульгавість',
      desc: 'Пошкоджене коліно зменшує Очки Дії на хід (-2 AP), Ініціативу (-12) та Захист (-4).',
      meleeMod: 0,
      rangedMod: 0,
      defMod: -4,
      apMod: -2,
      initMod: -12,
      resolveMod: 0,
      statPenalty: { defense: -1 }
    },
    deep_scar: {
      id: 'deep_scar',
      name: 'Глибокий шрам',
      desc: 'Страхітливий шрам через усе обличчя: -5 HP, але загартовує дух (+4 Моралі).',
      meleeMod: 0,
      rangedMod: 0,
      defMod: 0,
      apMod: 0,
      resolveMod: 4,
      hpMod: -5,
      statPenalty: {}
    },
    maimed_hand: {
      id: 'maimed_hand',
      name: 'Понівечена рука',
      desc: 'Тяжко тримати меч і щит: -10 Бій, -12 Дальній бій, -4 Захист.',
      meleeMod: -10,
      rangedMod: -12,
      defMod: -4,
      apMod: 0,
      resolveMod: 0,
      statPenalty: { combat: -2 }
    },
    broken_nose: {
      id: 'broken_nose',
      name: 'Зламаний ніс',
      desc: 'Ускладнене дихання у важкому бою: -6 HP, -8 Втома, -4 Моралі.',
      meleeMod: 0,
      rangedMod: 0,
      defMod: 0,
      apMod: 0,
      fatMod: -8,
      resolveMod: -4,
      hpMod: -6,
      statPenalty: {}
    }
  };

  var RECRUIT_ARCHETYPES = {
    village: [
      { role: 'Списоносець-ополченець', rank: 'novice', hp: [52, 62], melee: [50, 58], ranged: [34, 42], def: [4, 8], res: [40, 48], fat: [88, 98], init: [95, 108], cost: [42, 56], wage: 2, weapon: 'militia_spear', shield: 'buckler', helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Щитоносець', rank: 'novice', hp: [56, 66], melee: [49, 57], ranged: [32, 40], def: [6, 10], res: [42, 50], fat: [90, 102], init: [92, 104], cost: [45, 60], wage: 2, weapon: 'rusty_sword', shield: 'buckler', helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Лісовий лучник', rank: 'novice', hp: [46, 56], melee: [42, 50], ranged: [55, 64], def: [4, 8], res: [38, 46], fat: [90, 100], init: [106, 118], cost: [55, 72], wage: 3, weapon: 'short_bow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'rondel_dagger' },
      { role: 'Головоріз із кинджалом', rank: 'novice', hp: [48, 58], melee: [54, 63], ranged: [38, 46], def: [6, 10], res: [40, 48], fat: [94, 106], init: [112, 124], cost: [48, 65], wage: 3, weapon: 'rondel_dagger', shield: null, helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Дроворуб-сокирник', rank: 'novice', hp: [58, 68], melee: [52, 60], ranged: [32, 40], def: [3, 6], res: [42, 50], fat: [96, 108], init: [90, 102], cost: [48, 64], wage: 2, weapon: 'wood_axe', shield: null, helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Слідопит', rank: 'novice', hp: [48, 58], melee: [53, 62], ranged: [44, 54], def: [5, 9], res: [42, 50], fat: [92, 102], init: [105, 116], cost: [52, 68], wage: 3, weapon: 'rusty_sword', shield: null, helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Мисливиця-лучниця', gender: 'female', rank: 'novice', hp: [46, 56], melee: [44, 52], ranged: [57, 66], def: [6, 10], res: [42, 50], fat: [92, 104], init: [110, 122], cost: [56, 74], wage: 3, weapon: 'short_bow', shield: null, helmet: null, armor: 'gambeson', bag1: 'rondel_dagger' },
      { role: 'Знахарка-травниця', gender: 'female', rank: 'novice', hp: [48, 58], melee: [45, 53], ranged: [50, 58], def: [6, 10], res: [52, 62], fat: [94, 106], init: [108, 120], cost: [58, 76], wage: 3, weapon: 'militia_spear', shield: null, helmet: null, armor: 'gambeson', bag1: 'bandage' },
      { role: 'Коваль-молотобоєць', gender: 'male', rank: 'novice', hp: [62, 74], melee: [53, 62], ranged: [28, 36], def: [4, 7], res: [46, 54], fat: [102, 114], init: [88, 100], cost: [54, 72], wage: 3, weapon: 'war_hammer', shield: null, helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Прикордонний єгер', rank: 'novice', hp: [52, 62], melee: [52, 60], ranged: [52, 62], def: [6, 10], res: [45, 54], fat: [96, 108], init: [108, 120], cost: [58, 76], wage: 3, weapon: 'militia_spear', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'short_bow' },
      { role: 'Лісовик-дереволаз', specialClass: 'leshy', rank: 'fighter', hp: [68, 82], melee: [58, 68], ranged: [42, 50], def: [10, 15], res: [62, 72], fat: [102, 114], init: [104, 116], cost: [95, 125], wage: 4, weapon: 'war_spear', shield: null, helmet: null, armor: null },
      { role: 'Берсерк-Ульфхеднар', specialClass: 'ulfhednar', rank: 'fighter', hp: [70, 84], melee: [62, 72], ranged: [30, 38], def: [11, 16], res: [68, 80], fat: [106, 118], init: [110, 122], cost: [105, 138], wage: 5, weapon: 'war_axe', shield: null, helmet: null, armor: null }
    ],
    castle: [
      { role: 'Списоносець', rank: 'fighter', hp: [66, 78], melee: [62, 70], ranged: [38, 46], def: [11, 16], res: [52, 62], fat: [96, 108], init: [98, 110], cost: [105, 135], wage: 5, weapon: 'war_spear', shield: 'kite_shield', helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Щитоносець-латник', rank: 'fighter', hp: [72, 86], melee: [61, 69], ranged: [36, 44], def: [13, 18], res: [56, 66], fat: [100, 112], init: [94, 106], cost: [115, 145], wage: 5, weapon: 'war_mace', shield: 'kite_shield', helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Валькірія-щитоносиця', gender: 'female', rank: 'fighter', hp: [68, 80], melee: [64, 73], ranged: [40, 48], def: [13, 18], res: [60, 70], fat: [100, 112], init: [106, 118], cost: [125, 158], wage: 6, weapon: 'war_spear', shield: 'kite_shield', helmet: null, armor: 'chainmail', perks: ['shield_expert'] },
      { role: 'Дуелянтка двору', gender: 'female', rank: 'fighter', hp: [60, 72], melee: [67, 76], ranged: [44, 52], def: [14, 20], res: [58, 68], fat: [102, 114], init: [116, 128], cost: [132, 168], wage: 6, weapon: 'arming_sword', shield: null, helmet: null, armor: 'gambeson', perks: ['dodge'] },
      { role: 'Арбалетниця-дозорна', gender: 'female', rank: 'fighter', hp: [56, 68], melee: [48, 56], ranged: [65, 74], def: [8, 12], res: [52, 62], fat: [96, 106], init: [104, 116], cost: [120, 152], wage: 5, weapon: 'light_crossbow', shield: null, helmet: null, armor: 'gambeson', bag1: 'rondel_dagger' },
      { role: 'Бойовий чернець', rank: 'fighter', hp: [66, 78], melee: [61, 70], ranged: [38, 46], def: [11, 16], res: [70, 82], fat: [104, 116], init: [102, 114], cost: [118, 150], wage: 5, weapon: 'war_mace', shield: null, helmet: null, armor: 'gambeson', bag1: 'bandage' },
      { role: 'Степовий стрілець', rank: 'fighter', hp: [58, 70], melee: [52, 60], ranged: [64, 73], def: [9, 14], res: [54, 64], fat: [100, 112], init: [114, 126], cost: [122, 155], wage: 6, weapon: 'war_bow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'arming_sword' },
      { role: 'Алебардник', rank: 'fighter', hp: [68, 82], melee: [64, 73], ranged: [38, 46], def: [8, 13], res: [54, 64], fat: [100, 112], init: [98, 108], cost: [120, 150], wage: 6, weapon: 'halberd', shield: null, helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Наймит-сокирник', rank: 'fighter', hp: [74, 88], melee: [64, 73], ranged: [36, 44], def: [7, 11], res: [54, 64], fat: [104, 116], init: [95, 106], cost: [118, 152], wage: 6, weapon: 'war_axe', shield: null, helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Арбалетник', rank: 'fighter', hp: [58, 70], melee: [48, 56], ranged: [63, 72], def: [6, 10], res: [48, 58], fat: [94, 104], init: [100, 112], cost: [115, 148], wage: 5, weapon: 'light_crossbow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'rusty_sword' },
      { role: 'Асасин із кинджалом', rank: 'fighter', hp: [58, 70], melee: [66, 75], ranged: [46, 54], def: [11, 16], res: [54, 64], fat: [98, 110], init: [118, 130], cost: [125, 155], wage: 6, weapon: 'assassin_dagger', shield: null, helmet: 'padded_cap', armor: 'gambeson', perks: ['dodge'] },
      { role: 'Молотобоєць', rank: 'fighter', hp: [74, 88], melee: [63, 72], ranged: [34, 42], def: [9, 14], res: [56, 66], fat: [102, 114], init: [95, 106], cost: [122, 155], wage: 6, weapon: 'war_hammer', shield: 'buckler', helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Мечник-наймит', rank: 'fighter', hp: [68, 82], melee: [63, 71], ranged: [38, 46], def: [10, 15], res: [52, 62], fat: [98, 110], init: [98, 110], cost: [110, 140], wage: 5, weapon: 'arming_sword', shield: 'kite_shield', helmet: 'kettle_helm', armor: 'chainmail' },
      { role: 'Дампір-мисливець', specialClass: 'dhampir', rank: 'fighter', hp: [68, 80], melee: [66, 75], ranged: [56, 66], def: [12, 17], res: [78, 88], fat: [102, 114], init: [114, 126], cost: [145, 180], wage: 7, weapon: 'silver_sword', shield: null, helmet: null, armor: 'gambeson', bag1: 'fire_pot' },
      { role: 'Чумний Лікар', specialClass: 'plague_doctor', rank: 'fighter', hp: [58, 70], melee: [50, 58], ranged: [58, 68], def: [10, 15], res: [64, 74], fat: [96, 108], init: [108, 120], cost: [130, 165], wage: 6, weapon: 'assassin_dagger', shield: null, helmet: null, armor: 'gambeson', bag1: 'bandage', bag2: 'smoke_bomb' }
    ],
    capital: [
      { role: 'Мечник-дворучник', rank: 'veteran', hp: [90, 108], melee: [75, 85], ranged: [38, 46], def: [12, 18], res: [66, 76], fat: [112, 126], init: [94, 106], cost: [225, 280], wage: 9, weapon: 'greatsword', shield: null, helmet: 'great_helm', armor: 'half_plate' },
      { role: 'Чорний латник', rank: 'veteran', hp: [96, 114], melee: [74, 84], ranged: [34, 42], def: [17, 23], res: [72, 84], fat: [112, 126], init: [90, 102], cost: [245, 305], wage: 10, weapon: 'war_hammer', shield: 'tower_shield', helmet: 'great_helm', armor: 'half_plate', perks: ['colossus', 'shield_expert'] },
      { role: 'Валькірія-воєвода', gender: 'female', rank: 'veteran', hp: [86, 102], melee: [76, 86], ranged: [46, 54], def: [16, 22], res: [74, 86], fat: [110, 122], init: [110, 122], cost: [235, 295], wage: 10, weapon: 'halberd', shield: null, helmet: null, armor: 'half_plate', perks: ['berserk'] },
      { role: 'Пікінер-гвардієць', rank: 'veteran', hp: [84, 98], melee: [74, 84], ranged: [40, 48], def: [13, 19], res: [64, 74], fat: [108, 120], init: [98, 110], cost: [215, 265], wage: 9, weapon: 'pike_lance', shield: null, helmet: 'great_helm', armor: 'half_plate' },
      { role: 'Сокирник-берсерк', rank: 'veteran', hp: [92, 112], melee: [74, 84], ranged: [36, 44], def: [10, 16], res: [70, 82], fat: [114, 128], init: [102, 114], cost: [220, 275], wage: 9, weapon: 'greataxe', shield: null, helmet: 'kettle_helm', armor: 'chainmail', perks: ['berserk'] },
      { role: 'Рушничник-гармаш', rank: 'veteran', hp: [72, 84], melee: [54, 62], ranged: [69, 79], def: [9, 14], res: [60, 70], fat: [102, 114], init: [94, 106], cost: [230, 285], wage: 10, weapon: 'handgonne', shield: null, helmet: 'kettle_helm', armor: 'chainmail', bag1: 'arming_sword' },
      { role: 'Снайпер-арбалетник', rank: 'veteran', hp: [68, 80], melee: [52, 60], ranged: [72, 82], def: [8, 13], res: [58, 68], fat: [100, 112], init: [100, 112], cost: [210, 265], wage: 9, weapon: 'heavy_crossbow', shield: null, helmet: 'kettle_helm', armor: 'chainmail', bag1: 'arming_sword' },
      { role: 'Лицар Корони', rank: 'veteran', hp: [88, 106], melee: [73, 83], ranged: [40, 48], def: [16, 22], res: [68, 80], fat: [110, 124], init: [96, 108], cost: [235, 290], wage: 10, weapon: 'war_hammer', shield: 'tower_shield', helmet: 'great_helm', armor: 'half_plate', accessory: 'banner_talisman' },
      { role: 'Майстер лука', rank: 'veteran', hp: [64, 76], melee: [50, 58], ranged: [74, 84], def: [10, 15], res: [58, 68], fat: [104, 116], init: [112, 124], cost: [210, 260], wage: 9, weapon: 'war_bow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'assassin_dagger', perks: ['sharpshooter'] },
      { role: 'Майстер меча', rank: 'veteran', hp: [78, 92], melee: [78, 88], ranged: [44, 52], def: [18, 25], res: [68, 78], fat: [106, 118], init: [112, 124], cost: [235, 290], wage: 10, weapon: 'arming_sword', shield: null, helmet: 'padded_cap', armor: 'gambeson', perks: ['dodge', 'nimble'] },
      { role: 'Інквізитор-Дампір', specialClass: 'dhampir', rank: 'veteran', hp: [82, 96], melee: [75, 85], ranged: [66, 76], def: [16, 21], res: [85, 95], fat: [110, 122], init: [118, 130], cost: [245, 300], wage: 10, weapon: 'silver_sword', shield: null, helmet: null, armor: 'chainmail', bag1: 'silver_crossbow' },
      { role: 'Берсерк-Ульфхеднар', specialClass: 'ulfhednar', rank: 'veteran', hp: [88, 104], melee: [76, 86], ranged: [34, 42], def: [15, 21], res: [78, 88], fat: [114, 128], init: [120, 132], cost: [220, 275], wage: 9, weapon: 'greataxe', shield: null, helmet: null, armor: null, perks: ['berserk'] }
    ],
    slave: [
      { role: 'Раб-гладіатор', isSlave: true, rank: 'novice', hp: [50, 60], melee: [48, 56], ranged: [30, 38], def: [4, 7], res: [32, 42], fat: [92, 104], init: [96, 108], cost: [32, 44], wage: 0, weapon: 'rusty_sword', shield: null, helmet: null, armor: 'gambeson' },
      { role: 'Борговий раб-списоносець', isSlave: true, rank: 'novice', hp: [46, 56], melee: [45, 53], ranged: [30, 38], def: [3, 6], res: [30, 40], fat: [88, 98], init: [94, 106], cost: [26, 38], wage: 0, weapon: 'militia_spear', shield: null, helmet: null, armor: null },
      { role: 'Раб-різник', isSlave: true, rank: 'novice', hp: [44, 54], melee: [49, 57], ranged: [34, 42], def: [5, 8], res: [30, 40], fat: [94, 104], init: [106, 118], cost: [28, 40], wage: 0, weapon: 'rondel_dagger', shield: null, helmet: null, armor: null }
    ],
    cursed: [
      { role: 'Темний культист', isDarkRecruit: true, bgId: 'dark_cultist', rank: 'fighter', hp: [64, 76], melee: [62, 70], ranged: [36, 44], def: [9, 14], res: [64, 74], fat: [96, 108], init: [104, 116], cost: [85, 115], wage: 4, weapon: 'arming_sword', shield: null, helmet: 'padded_cap', armor: 'gambeson' },
      { role: 'Темний некромант', specialClass: 'necromancer', isNecromancer: true, isDarkRecruit: true, bgId: 'player_necromancer', rank: 'fighter', hp: [56, 68], melee: [48, 56], ranged: [62, 72], def: [10, 15], res: [72, 84], fat: [94, 106], init: [108, 120], cost: [115, 150], wage: 5, weapon: 'rondel_dagger', shield: null, helmet: null, armor: 'gambeson', bag1: 'fire_pot' },
      { role: 'Вампір-вигнанець', specialClass: 'vampire', isVampire: true, curse: 'vampire', isDarkRecruit: true, bgId: 'dark_cultist', rank: 'fighter', hp: [76, 88], melee: [68, 78], ranged: [40, 48], def: [14, 19], res: [76, 88], fat: [108, 120], init: [122, 134], cost: [145, 185], wage: 6, weapon: 'arming_sword', shield: null, helmet: null, armor: 'gambeson' },
      { role: 'Вовкулака-одинак', specialClass: 'werewolf', isWerewolf: true, curse: 'werewolf', isDarkRecruit: true, bgId: 'dark_cultist', rank: 'fighter', hp: [86, 100], melee: [68, 78], ranged: [32, 40], def: [12, 16], res: [72, 84], fat: [112, 124], init: [116, 128], cost: [140, 180], wage: 6, weapon: 'war_axe', shield: null, helmet: null, armor: 'gambeson' },
      { role: 'Болотна відьма', specialClass: 'witch', isWitch: true, isDarkRecruit: true, bgId: 'dark_cultist', rank: 'fighter', hp: [60, 72], melee: [48, 58], ranged: [60, 70], def: [12, 17], res: [76, 88], fat: [98, 110], init: [114, 126], cost: [125, 160], wage: 5, weapon: 'assassin_dagger', shield: null, helmet: null, armor: null },
      { role: 'Проклятий Лицар', specialClass: 'cursed_knight', armorLocked: true, isDarkRecruit: true, bgId: 'dark_cultist', rank: 'veteran', hp: [92, 108], melee: [74, 84], ranged: [34, 42], def: [16, 22], res: [80, 92], fat: [114, 126], init: [92, 104], cost: [195, 245], wage: 8, weapon: 'greatsword', shield: null, helmet: 'great_helm', armor: 'half_plate' },
      { role: 'Лісовик-відлюдник', specialClass: 'leshy', isDarkRecruit: true, bgId: 'dark_cultist', rank: 'fighter', hp: [72, 86], melee: [60, 70], ranged: [46, 56], def: [12, 17], res: [66, 78], fat: [104, 116], init: [104, 116], cost: [105, 138], wage: 4, weapon: 'war_spear', shield: null, helmet: null, armor: null }
    ],
    dwarf: [
      { role: 'Дварф-щитоносець', race: 'dwarf', apMax: 8, rank: 'fighter', hp: [85, 100], melee: [62, 72], ranged: [30, 38], def: [14, 20], res: [75, 88], fat: [108, 120], init: [76, 88], cost: [145, 185], wage: 6, weapon: 'war_hammer', shield: 'tower_shield', helmet: 'great_helm', armor: 'half_plate', perks: ['shield_expert'] },
      { role: 'Дварф-гармаш', race: 'dwarf', apMax: 8, rank: 'veteran', hp: [82, 96], melee: [58, 68], ranged: [70, 80], def: [10, 15], res: [75, 86], fat: [106, 118], init: [78, 90], cost: [185, 235], wage: 8, weapon: 'handgonne', shield: null, helmet: 'kettle_helm', armor: 'chainmail', bag1: 'war_hammer', perks: ['sharpshooter'] }
    ],
    elf: [
      { role: 'Ельф-слідопит', race: 'elf', rank: 'fighter', hp: [56, 68], melee: [56, 66], ranged: [75, 85], def: [12, 18], res: [62, 74], fat: [102, 114], init: [125, 138], cost: [165, 210], wage: 7, weapon: 'war_bow', shield: null, helmet: null, armor: 'gambeson', bag1: 'arming_sword', perks: ['sharpshooter', 'pathfinder'] },
      { role: 'Танцюрист Клинків', race: 'elf', rank: 'veteran', hp: [62, 74], melee: [76, 86], ranged: [50, 60], def: [20, 27], res: [68, 78], fat: [106, 118], init: [130, 142], cost: [195, 245], wage: 8, weapon: 'arming_sword', shield: null, helmet: null, armor: 'gambeson', weaponAffinity: 'sword', perks: ['dodge', 'nimble'] }
    ],
    orc: [
      { role: 'Орк-рубака', race: 'orc', foodUpkeepMult: 2, rank: 'fighter', hp: [105, 125], melee: [68, 78], ranged: [24, 32], def: [7, 12], res: [68, 80], fat: [120, 135], init: [88, 100], cost: [140, 185], wage: 5, weapon: 'greataxe', shield: null, helmet: null, armor: 'chainmail', perks: ['berserk'] },
      { role: 'Гоблін-ловчий', race: 'goblin', rank: 'novice', hp: [44, 54], melee: [54, 64], ranged: [58, 68], def: [11, 16], res: [42, 52], fat: [98, 110], init: [130, 144], cost: [55, 78], wage: 1, weapon: 'assassin_dagger', shield: null, helmet: null, armor: 'gambeson', bag1: 'throwing_net', bag2: 'cursed_poison_vial', perks: ['dodge'] }
    ],
    ruin_deserters: [
      { role: 'Дезертир-списоносець', rank: 'fighter', hp: [60, 72], melee: [58, 66], ranged: [36, 44], def: [9, 14], res: [44, 54], fat: [96, 108], init: [98, 110], cost: [88, 115], wage: 4, weapon: 'war_spear', shield: 'buckler', helmet: 'padded_cap', armor: 'chainmail' },
      { role: 'Дезертир-арбалетник', rank: 'fighter', hp: [54, 64], melee: [46, 54], ranged: [60, 69], def: [6, 10], res: [42, 52], fat: [94, 104], init: [100, 112], cost: [95, 125], wage: 4, weapon: 'light_crossbow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'rusty_sword' },
      { role: 'Дезертир-щитоносець', rank: 'fighter', hp: [64, 76], melee: [57, 65], ranged: [34, 42], def: [11, 16], res: [46, 56], fat: [98, 110], init: [95, 106], cost: [92, 120], wage: 4, weapon: 'arming_sword', shield: 'kite_shield', helmet: 'kettle_helm', armor: 'gambeson' }
    ],
    ruin_marauders: [
      { role: 'Мародер-головоріз', rank: 'novice', hp: [52, 62], melee: [56, 65], ranged: [40, 48], def: [8, 12], res: [42, 52], fat: [96, 108], init: [112, 124], cost: [62, 82], wage: 3, weapon: 'assassin_dagger', shield: null, helmet: 'padded_cap', armor: 'gambeson', perks: ['dodge'] },
      { role: 'Мародер-сокирник', rank: 'fighter', hp: [66, 78], melee: [60, 69], ranged: [34, 42], def: [7, 11], res: [48, 58], fat: [102, 114], init: [98, 110], cost: [85, 112], wage: 4, weapon: 'war_axe', shield: null, helmet: 'kettle_helm', armor: 'gambeson' },
      { role: 'Слідопит-розбійник', rank: 'novice', hp: [50, 60], melee: [50, 58], ranged: [57, 66], def: [7, 11], res: [44, 52], fat: [94, 106], init: [110, 122], cost: [70, 92], wage: 3, weapon: 'short_bow', shield: null, helmet: 'padded_cap', armor: 'gambeson', bag1: 'rondel_dagger' }
    ]
  };

  var ENEMY_ARCHETYPES = {
    thug: { name: 'Розбійник-голодранець', rank: 'novice', hp: 46, headArmor: 15, bodyArmor: 30, melee: 48, ranged: 34, def: 4, rdef: 3, resolve: 38, fat: 90, init: 96, weapon: 'wood_axe', shield: null, xp: 30, armorVisual: 'gambeson', helmVisual: 'cap' },
    bandit_thug: { name: 'Розбійник-голодранець', rank: 'novice', hp: 46, headArmor: 15, bodyArmor: 30, melee: 48, ranged: 34, def: 4, rdef: 3, resolve: 38, fat: 90, init: 96, weapon: 'wood_axe', shield: null, xp: 30, armorVisual: 'gambeson', helmVisual: 'cap' },
    bandit_poacher: { name: 'Лісовий браконьєр', rank: 'novice', hp: 42, headArmor: 12, bodyArmor: 24, melee: 38, ranged: 54, def: 4, rdef: 6, resolve: 36, fat: 92, init: 108, weapon: 'short_bow', shield: null, xp: 32, armorVisual: 'gambeson', helmVisual: 'cap' },
    peasant_rebel: { name: 'Ополченець-бунтівник', rank: 'novice', hp: 45, headArmor: 16, bodyArmor: 28, melee: 45, ranged: 32, def: 5, rdef: 4, resolve: 36, fat: 88, init: 94, weapon: 'militia_spear', shield: 'buckler', xp: 26, armorVisual: 'gambeson', helmVisual: 'cap' },
    dire_wolf: { name: 'Здичавілий вовк', rank: 'novice', isBeast: true, beastKind: 'wolf', hp: 50, headArmor: 0, bodyArmor: 10, melee: 54, ranged: 0, def: 8, rdef: 10, resolve: 50, fat: 110, init: 122, weapon: 'wood_axe', shield: null, xp: 34 },

    raider: { name: 'Досвідчений налітник', rank: 'fighter', hp: 68, headArmor: 58, bodyArmor: 85, melee: 61, ranged: 40, def: 10, rdef: 8, resolve: 54, fat: 100, init: 102, weapon: 'arming_sword', shield: 'buckler', xp: 50, armorVisual: 'chainmail', helmVisual: 'kettle' },
    bandit_raider: { name: 'Досвідчений налітник', rank: 'fighter', hp: 68, headArmor: 58, bodyArmor: 85, melee: 61, ranged: 40, def: 10, rdef: 8, resolve: 54, fat: 100, init: 102, weapon: 'arming_sword', shield: 'buckler', xp: 50, armorVisual: 'chainmail', helmVisual: 'kettle' },
    enemy_crossbowman: { name: 'Найманий арбалетник', rank: 'fighter', hp: 56, headArmor: 45, bodyArmor: 65, melee: 46, ranged: 64, def: 7, rdef: 9, resolve: 50, fat: 96, init: 98, weapon: 'light_crossbow', shield: null, xp: 52, armorVisual: 'gambeson', helmVisual: 'kettle' },
    feudal_man_at_arms: { name: 'Латний піхотинець', rank: 'fighter', hp: 72, headArmor: 65, bodyArmor: 95, melee: 62, ranged: 38, def: 12, rdef: 10, resolve: 58, fat: 102, init: 98, weapon: 'arming_sword', shield: 'kite_shield', xp: 54, armorVisual: 'chainmail', helmVisual: 'kettle' },
    ghoul: { name: 'Упир-пожирач', rank: 'fighter', isBeast: true, beastKind: 'ghoul', hp: 62, headArmor: 10, bodyArmor: 20, melee: 59, ranged: 0, def: 9, rdef: 6, resolve: 60, fat: 105, init: 112, weapon: 'rusty_sword', shield: null, xp: 42 },

    bandit_leader: { name: 'Отаман розбійників', rank: 'veteran', hp: 90, headArmor: 90, bodyArmor: 125, melee: 72, ranged: 46, def: 15, rdef: 12, resolve: 68, fat: 112, init: 104, weapon: 'war_axe', shield: 'kite_shield', xp: 88, armorVisual: 'plate', helmVisual: 'kettle', perks: ['shield_expert'] },
    werewolf: { name: 'Вовкулака', rank: 'veteran', isBeast: true, isWerewolf: true, specialClass: 'werewolf', beastKind: 'wolf', hp: 102, headArmor: 20, bodyArmor: 40, melee: 72, ranged: 0, def: 14, rdef: 10, resolve: 80, fat: 125, init: 132, regenPerTurn: 14, clawsAttacks: 2, infectType: 'lycanthropy', infectChance: 0.28, weapon: 'war_axe', shield: null, xp: 88, perks: ['berserk'] },
    alpha_werewolf: { name: 'Альфа-вовкулака', rank: 'veteran', isBeast: true, isWerewolf: true, specialClass: 'werewolf', beastKind: 'wolf', hp: 148, headArmor: 35, bodyArmor: 60, melee: 80, ranged: 0, def: 16, rdef: 12, resolve: 92, fat: 140, init: 142, regenPerTurn: 18, clawsAttacks: 2, infectType: 'lycanthropy', infectChance: 0.42, weapon: 'greataxe', shield: null, xp: 135, perks: ['berserk', 'killing_frenzy'] },
    militia_guard: { name: 'Сільський ополченець', rank: 'novice', hp: 48, headArmor: 20, bodyArmor: 30, melee: 46, ranged: 32, def: 5, rdef: 4, resolve: 36, fat: 88, init: 94, weapon: 'militia_spear', shield: 'buckler', xp: 25, armorVisual: 'gambeson', helmVisual: 'cap' },
    house_footman: { name: 'Ратник Дому', rank: 'fighter', hp: 68, headArmor: 60, bodyArmor: 90, melee: 61, ranged: 38, def: 11, rdef: 9, resolve: 56, fat: 100, init: 98, weapon: 'arming_sword', shield: 'kite_shield', xp: 52, armorVisual: 'chainmail', helmVisual: 'kettle' },
    house_knight: { name: 'Лицар-воєвода', rank: 'veteran', hp: 98, headArmor: 115, bodyArmor: 165, melee: 76, ranged: 42, def: 18, rdef: 15, resolve: 76, fat: 116, init: 96, weapon: 'arming_sword', shield: 'tower_shield', xp: 98, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['shield_expert', 'colossus'] },
    hedge_knight: { name: 'Мандрівний лицар', rank: 'veteran', hp: 104, headArmor: 115, bodyArmor: 165, melee: 78, ranged: 40, def: 17, rdef: 14, resolve: 78, fat: 120, init: 98, weapon: 'greatsword', shield: null, xp: 105, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['berserk', 'killing_frenzy'] },
    enemy_swordmaster: { name: 'Майстер клинка', rank: 'veteran', hp: 82, headArmor: 35, bodyArmor: 55, melee: 82, ranged: 44, def: 22, rdef: 18, resolve: 74, fat: 110, init: 122, weapon: 'arming_sword', shield: null, xp: 95, armorVisual: 'gambeson', helmVisual: 'cap', perks: ['dodge', 'nimble'] },
    berserker: { name: 'Північний берсерк', rank: 'veteran', hp: 98, headArmor: 20, bodyArmor: 40, melee: 74, ranged: 34, def: 10, rdef: 8, resolve: 85, fat: 122, init: 112, weapon: 'war_axe', shield: null, xp: 90, armorVisual: 'gambeson', helmVisual: null, perks: ['berserk', 'colossus'] },
    enemy_cannoneer: { name: 'Гармаш-рушничник', rank: 'veteran', hp: 70, headArmor: 65, bodyArmor: 90, melee: 52, ranged: 70, def: 9, rdef: 10, resolve: 62, fat: 104, init: 95, weapon: 'handgonne', shield: null, xp: 85, armorVisual: 'chainmail', helmVisual: 'kettle', perks: ['sharpshooter'] },
    lindwurm_spawn: { name: 'Печерний троль', rank: 'veteran', isBeast: true, beastKind: 'troll', hp: 132, headArmor: 40, bodyArmor: 70, melee: 72, ranged: 0, def: 10, rdef: 6, resolve: 80, fat: 130, init: 88, weapon: 'war_hammer', shield: null, xp: 115, perks: ['colossus'] },

    // Орки
    orc_young: { name: 'Молодий орк', rank: 'novice', isOrc: true, hp: 74, headArmor: 20, bodyArmor: 35, melee: 56, ranged: 30, def: 4, rdef: 3, resolve: 52, fat: 108, init: 96, weapon: 'wood_axe', shield: null, xp: 40, armorVisual: 'gambeson', helmVisual: null },
    orc_warrior: { name: 'Орк-воїн', rank: 'fighter', isOrc: true, hp: 112, headArmor: 85, bodyArmor: 135, melee: 68, ranged: 32, def: 10, rdef: 8, resolve: 72, fat: 120, init: 94, weapon: 'war_axe', shield: 'kite_shield', xp: 75, armorVisual: 'chainmail', helmVisual: 'kettle' },
    orc_warlord: { name: 'Вождь орків', rank: 'veteran', isOrc: true, hp: 165, headArmor: 120, bodyArmor: 180, melee: 80, ranged: 35, def: 14, rdef: 10, resolve: 90, fat: 135, init: 98, weapon: 'greatsword', shield: null, xp: 130, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['berserk', 'colossus'] },

    // Нежить, Вампіри, Відьми та Інквізиція
    skeleton_warrior: { name: 'Скелет-легіонер', rank: 'novice', isUndead: true, undeadKind: 'skeleton', hp: 56, headArmor: 45, bodyArmor: 65, melee: 56, ranged: 30, def: 10, rdef: 12, resolve: 99, fat: 120, init: 92, weapon: 'militia_spear', shield: 'buckler', xp: 38, armorVisual: 'chainmail', helmVisual: 'cap' },
    risen_zombie: { name: 'Повсталий мрець', rank: 'novice', isUndead: true, isZombie: true, isSummoned: true, undeadKind: 'zombie', hp: 48, headArmor: 10, bodyArmor: 22, melee: 50, ranged: 0, def: 4, rdef: 4, resolve: 99, fat: 110, init: 64, weapon: 'wood_axe', shield: null, xp: 24, armorVisual: 'tunic', helmVisual: null },
    necromancer: { name: 'Некромант', rank: 'fighter', isUndead: true, isNecromancer: true, specialClass: 'necromancer', aiRole: 'necromancer', prefersBackline: true, undeadKind: 'necromancer', hp: 66, headArmor: 15, bodyArmor: 30, melee: 44, ranged: 62, def: 10, rdef: 12, resolve: 88, fat: 105, init: 108, weapon: 'short_bow', shield: null, xp: 78, armorVisual: 'robe', helmVisual: null },
    wight_lord: { name: 'Князь мертвих', rank: 'veteran', isUndead: true, undeadKind: 'wight', hp: 110, headArmor: 105, bodyArmor: 145, melee: 76, ranged: 35, def: 16, rdef: 14, resolve: 99, fat: 130, init: 100, weapon: 'greatsword', shield: null, xp: 110, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['killing_frenzy'] },
    blood_thrall: { name: 'Слуга крові', rank: 'novice', isThrall: true, faction: 'vampire', hp: 60, headArmor: 35, bodyArmor: 55, melee: 56, ranged: 32, def: 8, rdef: 6, resolve: 82, fat: 105, init: 98, weapon: 'rusty_sword', shield: 'buckler', xp: 40, armorVisual: 'gambeson', helmVisual: 'cap' },
    feral_vampire: { name: 'Дикий упир (Вампір)', rank: 'fighter', isUndead: true, isVampire: true, specialClass: 'vampire', vampireTier: 1, lifesteal: 0.30, hp: 78, headArmor: 20, bodyArmor: 40, melee: 66, ranged: 0, def: 13, rdef: 12, resolve: 88, fat: 125, init: 135, weapon: 'rondel_dagger', shield: null, xp: 72, perks: ['dodge'] },
    vampire_duelist: { name: 'Вампір-дуелянт', rank: 'veteran', isUndead: true, isVampire: true, specialClass: 'vampire', vampireTier: 2, lifesteal: 0.42, infectType: 'sanguis_noctis', infectChance: 0.16, hp: 96, headArmor: 45, bodyArmor: 75, melee: 76, ranged: 0, def: 18, rdef: 16, resolve: 95, fat: 130, init: 138, weapon: 'arming_sword', shield: null, xp: 105, armorVisual: 'chainmail', helmVisual: null, perks: ['dodge', 'nimble'] },
    elder_vampire: { name: 'Вищий вампір', rank: 'veteran', isUndead: true, isVampire: true, specialClass: 'vampire', vampireTier: 3, lifesteal: 0.45, hasShadowStep: true, infectType: 'sanguis_noctis', infectChance: 0.35, hp: 142, headArmor: 85, bodyArmor: 125, melee: 84, ranged: 0, def: 24, rdef: 20, resolve: 99, fat: 145, init: 148, weapon: 'greatsword', shield: null, xp: 155, armorVisual: 'plate', helmVisual: null, perks: ['dodge', 'killing_frenzy'] },
    swamp_witch: { name: 'Болотна відьма', rank: 'fighter', isUndead: true, isWitch: true, specialClass: 'witch', hasCharm: true, prefersBackline: true, hp: 74, headArmor: 10, bodyArmor: 28, melee: 46, ranged: 56, def: 12, rdef: 14, resolve: 88, fat: 110, init: 124, weapon: 'assassin_dagger', shield: null, xp: 85, armorVisual: 'robe', helmVisual: null },
    enemy_leshy: { name: 'Древній Лісовик', rank: 'fighter', specialClass: 'leshy', isBeast: false, hp: 92, headArmor: 30, bodyArmor: 55, melee: 64, ranged: 45, def: 14, rdef: 14, resolve: 80, fat: 115, init: 102, weapon: 'war_spear', shield: null, xp: 75, armorVisual: null, helmVisual: null },
    enemy_cursed_knight: { name: 'Одержимий Лицар', rank: 'veteran', specialClass: 'cursed_knight', isUndead: true, hp: 108, headArmor: 120, bodyArmor: 170, melee: 76, ranged: 32, def: 17, rdef: 14, resolve: 94, fat: 125, init: 92, weapon: 'greatsword', shield: null, xp: 115, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['battle_forged'] },
    enemy_plague_doctor: { name: 'Божевільний Чумний Лікар', rank: 'fighter', specialClass: 'plague_doctor', hp: 64, headArmor: 25, bodyArmor: 45, melee: 52, ranged: 60, def: 12, rdef: 12, resolve: 72, fat: 105, init: 112, weapon: 'assassin_dagger', shield: null, xp: 68, armorVisual: 'gambeson', helmVisual: null },
    enemy_ulfhednar: { name: 'Воїн-Ульфхеднар', rank: 'veteran', specialClass: 'ulfhednar', hp: 96, headArmor: 0, bodyArmor: 15, melee: 76, ranged: 34, def: 18, rdef: 12, resolve: 86, fat: 120, init: 126, weapon: 'greataxe', shield: null, xp: 94, armorVisual: null, helmVisual: null, perks: ['berserk'] },
    inquisitor_hunter: { name: 'Мисливець Інквізиції', rank: 'fighter', isInquisitor: true, specialClass: 'dhampir', hp: 70, headArmor: 55, bodyArmor: 80, melee: 55, ranged: 70, def: 10, rdef: 12, resolve: 84, fat: 110, init: 112, weapon: 'silver_crossbow', shield: null, bag1: 'fire_pot', bag2: 'rusty_sword', xp: 76, armorVisual: 'chainmail', helmVisual: 'kettle', perks: ['sharpshooter'] },
    inquisitor_captain: { name: 'Інквізитор Ордену', rank: 'veteran', isInquisitor: true, specialClass: 'dhampir', hp: 106, headArmor: 115, bodyArmor: 165, melee: 78, ranged: 44, def: 19, rdef: 16, resolve: 95, fat: 124, init: 108, weapon: 'silver_sword', shield: 'kite_shield', bag1: 'fire_pot', xp: 125, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['shield_expert', 'fortified_mind'] },

    // Каравани, селяни та найманці
    caravan_guard: { name: 'Охоронець каравану', rank: 'fighter', hp: 66, headArmor: 45, bodyArmor: 75, melee: 59, ranged: 40, def: 10, rdef: 8, resolve: 55, fat: 98, init: 98, weapon: 'militia_spear', shield: 'kite_shield', xp: 46, armorVisual: 'chainmail', helmVisual: 'kettle' },
    mercenary_captain: { name: 'Капітан найманців', rank: 'veteran', hp: 94, headArmor: 95, bodyArmor: 135, melee: 75, ranged: 44, def: 16, rdef: 14, resolve: 72, fat: 112, init: 108, weapon: 'arming_sword', shield: 'kite_shield', xp: 92, armorVisual: 'plate', helmVisual: 'kettle', perks: ['dodge', 'shield_expert'] },
    peasant_worker: { name: 'Озброєний селянин', rank: 'novice', hp: 42, headArmor: 10, bodyArmor: 20, melee: 42, ranged: 28, def: 3, rdef: 2, resolve: 32, fat: 85, init: 92, weapon: 'wood_axe', shield: null, xp: 18, armorVisual: 'tunic', helmVisual: null },

    // Легендарні Боси світу
    boss_archlich: { name: 'Стародавній Архіліч', rank: 'veteran', isUndead: true, isBoss: true, isArchlich: true, isNecromancer: true, prefersBackline: true, undeadKind: 'necromancer', hp: 240, headArmor: 65, bodyArmor: 105, melee: 66, ranged: 84, def: 18, rdef: 22, resolve: 99, fat: 150, init: 126, weapon: 'war_bow', shield: null, xp: 260, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['fortified_mind'] },
    boss_orc_titan: { name: 'Вождь-Титан Орків', rank: 'veteran', isOrc: true, isBoss: true, isOrcTitan: true, hp: 310, headArmor: 190, bodyArmor: 265, melee: 86, ranged: 35, def: 16, rdef: 12, resolve: 99, fat: 170, init: 96, weapon: 'greataxe', shield: null, xp: 280, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['colossus', 'berserk', 'killing_frenzy'] },
    boss_cursed_king: { name: 'Проклятий Лицар-Король', rank: 'veteran', isUndead: true, isBoss: true, isCursedKing: true, undeadKind: 'wight', hp: 270, headArmor: 210, bodyArmor: 280, melee: 88, ranged: 40, def: 24, rdef: 20, resolve: 99, fat: 165, init: 112, weapon: 'greatsword', shield: null, xp: 290, armorVisual: 'plate', helmVisual: 'greathelm', perks: ['battle_forged', 'fearsome', 'killing_frenzy'] },
    boss_blood_patriarch: { name: 'Патріарх Багряної Ночі', rank: 'veteran', isUndead: true, isVampire: true, isBoss: true, isBloodPatriarch: true, vampireTier: 4, lifesteal: 0.50, hasShadowStep: true, infectType: 'sanguis_noctis', infectChance: 0.45, hp: 255, headArmor: 115, bodyArmor: 170, melee: 90, ranged: 0, def: 26, rdef: 22, resolve: 99, fat: 165, init: 155, weapon: 'greatsword', shield: null, xp: 300, armorVisual: 'plate', helmVisual: null, perks: ['dodge', 'killing_frenzy'] },
    orc_chieftain: { name: 'Вождь Кривавого Ікла', rank: 'veteran', isOrc: true, race: 'orc', hp: 155, headArmor: 100, bodyArmor: 140, melee: 78, ranged: 28, def: 13, rdef: 10, resolve: 88, fat: 135, init: 96, weapon: 'greataxe', shield: null, xp: 140, perks: ['berserk', 'colossus'] }
  };

  Object.keys(ENEMY_ARCHETYPES).forEach(function (ak) {
    if (ENEMY_ARCHETYPES[ak] && !ENEMY_ARCHETYPES[ak].id) {
      ENEMY_ARCHETYPES[ak].id = ak;
    }
  });

  var CRISES = {
    noble_war: {
      id: 'noble_war',
      durationDays: 30,
      category: 'human',
      name: 'Війна Королів',
      shortName: 'Криза: Війна Королів',
      desc: 'Обидва Королівства розпочали тотальну війну! Величезні армії марширують через кордони, а перемога чи поразка вирішиться за 30 днів битв.',
      color: '#c84b31',
      tint: 'rgba(145, 32, 22, 0.14)',
      armyKind: 'crisis_noble',
      bossName: 'Королівський Полководець',
      worldWinText: 'Королівства виснажили сили й підписали Кровавий Мир — кордони встояли.',
      crisisWinText: 'Війська загарбників прорвали оборону! Кілька прикордонних замків перейшли під чужі знамена.'
    },
    world_war: {
      id: 'world_war',
      durationDays: 30,
      isDay100Crisis: true,
      category: 'human',
      name: 'Велика Світова Війна',
      shortName: 'Криза: Світова Війна',
      desc: 'Усі Королівства й коаліції континенту зійшлися у тотальній війні за гегемонію! Протягом 30 днів світ сам визначить переможця або потоне в руїнах.',
      color: '#c95c24',
      tint: 'rgba(160, 62, 18, 0.20)',
      armyKind: 'crisis_world_war',
      bossName: 'Маршал Великої Війни',
      worldWinText: 'Рада Королів і вільних лордів зупинила тотальну бійню — континент уникнув повного розпаду.',
      crisisWinText: 'Світова війна перекроїла карту континенту! Переможці поглинули чужі твердині, а краї занурилися в Темну Добу руїни.'
    },
    peasant_revolution: {
      id: 'peasant_revolution',
      durationDays: 30,
      isDay100Crisis: true,
      category: 'human',
      name: 'Велика Селянська Революція',
      shortName: 'Криза: Революція',
      desc: 'Голодні села й міські цехи підняли повстання Чорних Вил проти феодальної знаті! За 30 днів Доми або придушать бунт, або втратять замки на користь Вільних Комун.',
      color: '#b83227',
      tint: 'rgba(155, 36, 26, 0.20)',
      armyKind: 'crisis_revolution',
      bossName: 'Трибун Чорних Вил',
      worldWinText: 'Феодальні дружини розсіяли повстанські колони й відновили владу лордів над селами.',
      crisisWinText: 'РЕВОЛЮЦІЯ ПЕРЕМОГЛА! Повстанці повалили знать у низці замків і проголосили Вільні Комуни, різко підірвавши феодальні податки.'
    },
    barons_schism: {
      id: 'barons_schism',
      durationDays: 30,
      category: 'human',
      name: 'Бунт Баронів та Розкол Корони',
      shortName: 'Криза: Бунт Баронів',
      desc: 'Могутні феодали відреклися від присяги Королям і кинули виклик престолу! За 30 днів вирішиться, чи встоїть єдність Королівств.',
      color: '#9c6b27',
      tint: 'rgba(128, 86, 22, 0.18)',
      armyKind: 'crisis_schism',
      bossName: 'Узурпатор Залізної Клятви',
      worldWinText: 'Вірні васали придушили заколот баронів і зберегли королівську владу.',
      crisisWinText: 'Королівства розкололися! Бунтівні барони захопили прикордонні твердині й посіяли криваву ворожнечу між Домами.'
    },
    fanatic_crusade: {
      id: 'fanatic_crusade',
      durationDays: 30,
      category: 'human',
      name: 'Вогняний Хрестовий Похід',
      shortName: 'Криза: Хрестовий Похід',
      desc: 'Орден Багряного Світла рушив очищати континент вогнем і мечем! Протягом 30 днів світ чинить опір каральним колонам фанатиків.',
      color: '#d49a2a',
      tint: 'rgba(140, 96, 16, 0.20)',
      armyKind: 'crisis_crusade',
      bossName: 'Архієпископ Полум\'я',
      worldWinText: 'Світські лорди зупинили фанатиків і змусили Орден відступити за кордон.',
      crisisWinText: 'Фанатики встановили Вогняний Суд у захоплених фортецях! Полювання на єретиків та воєнні десятини скували континент.'
    },
    greenskin_invasion: {
      id: 'greenskin_invasion',
      durationDays: 30,
      category: 'orc',
      name: 'Велика Навала Зеленошкірих',
      shortName: 'Криза: Навала Зеленошкірих',
      desc: 'З кам\'яних гір виходять елітні орди орків і берсерків, палячи села. Протягом 30 днів Доми континенту ведуть запеклу боротьбу за виживання.',
      color: '#4c9942',
      tint: 'rgba(34, 92, 32, 0.14)',
      armyKind: 'crisis_orc',
      bossName: 'Вождь Залізної Пащі',
      worldWinText: 'Об\'єднані гарнізони Домів загнали орди орків назад у кам\'яні ущелини.',
      crisisWinText: 'Зеленошкірі розграбували прикордоння! Понівечені замки й дикі табори орків закріпилися на землях континенту.'
    },
    undead_scourge: {
      id: 'undead_scourge',
      durationDays: 30,
      category: 'undead',
      name: 'Повстання Нежиті',
      shortName: 'Криза: Нежить',
      desc: 'Стародавні цвинтарі пробудилися — армії мерців піднімаються з могил і нищать усе живе! У світу є 30 днів, щоб зламати прокляття.',
      color: '#7e57c2',
      tint: 'rgba(72, 38, 120, 0.16)',
      armyKind: 'crisis_undead',
      bossName: 'Архіліч Попелища',
      worldWinText: 'Спільний натиск лицарів і мисливців розвіяв морок над пробудженими склепами.',
      crisisWinText: 'Мерці не відступили! Полеглі твердині поглинула темна магія, а тракти наповнилися блукаючими мерцями.'
    },
    eclipse_invasion: {
      id: 'eclipse_invasion',
      durationDays: 30,
      isEndgame: true,
      category: 'undead',
      name: 'Випробування Корони: Затемнення',
      shortName: 'Фінал: Затемнення',
      desc: 'Над континентом впала тривала Ніч! З чотирьох країв світу висуваються фінальні армії, і за 30 днів вирішиться доля епохи.',
      color: '#8e24aa',
      tint: 'rgba(22, 10, 42, 0.28)',
      armyKind: 'crisis_eclipse',
      bossName: 'Провісник Затемнення',
      worldWinText: 'Світанок пробив морок — континент вистояв проти Затемнення!',
      crisisWinText: 'Тінь Затемнення перемогла — континент занурився у тривалу Темну Добу.'
    },
    northern_horde: {
      id: 'northern_horde',
      durationDays: 30,
      isEndgame: true,
      isDay100Crisis: true,
      category: 'orc',
      name: 'Навала Північних Орд',
      shortName: 'Криза: Північна Орда',
      desc: 'Величезні племена північних орд і тролів-шаманів ламають кордон. Протягом 30 днів континент б\'ється за кожну фортецю!',
      color: '#4c9942',
      tint: 'rgba(34, 88, 30, 0.22)',
      armyKind: 'crisis_horde',
      bossName: 'Хан Північної Орди',
      worldWinText: 'Північні та Південні Доми зламали хребет Орді й витіснили ханів у тундру.',
      crisisWinText: 'Північна Орда прорвалася вглиб континенту! Полеглі замки лежать у згарищах, а хани диктують данину.'
    },
    great_plague: {
      id: 'great_plague',
      durationDays: 30,
      isEndgame: true,
      isDay100Crisis: true,
      category: 'human',
      name: 'Велика Морова Чума',
      shortName: 'Криза: Велика Чума',
      desc: 'Пошесть охоплює міста: ціни на ліки та їжу злітають у 3–4 рази, а заражені гарнізони падають перед провісниками Моровиці!',
      color: '#5a8f49',
      tint: 'rgba(38, 68, 32, 0.26)',
      armyKind: 'crisis_plague',
      bossName: 'Архонт Моровиці',
      worldWinText: 'Цілителі та карантинні застави Домів зупинили Велику Чуму!',
      crisisWinText: 'Велика Чума спустошила континент — міста спорожніли, а голод і лихоманка охопили торгові шляхи.'
    },
    inquisition_hunt: {
      id: 'inquisition_hunt',
      durationDays: 30,
      isEndgame: true,
      isDay100Crisis: true,
      category: 'human',
      name: 'Велике Полювання Інквізиції',
      shortName: 'Криза: Велика Інквізиція',
      desc: 'Вищий Орден оголосив тотальну чистку континенту! Протягом 30 днів паладіни й каральні полки беруть в облогу твердині одна за одною.',
      color: '#d9a441',
      tint: 'rgba(95, 68, 18, 0.22)',
      armyKind: 'crisis_inquisition',
      bossName: 'Верховний Інквізитор',
      worldWinText: 'Коаліція лордів примусила Вищий Орден припинити каральну чистку.',
      crisisWinText: 'Вищий Орден підкорив ослаблені твердині й встановив суворий нагляд Інквізиції над краєм.'
    },
    blood_moon: {
      id: 'blood_moon',
      durationDays: 30,
      isEndgame: true,
      isDay100Crisis: true,
      category: 'undead',
      name: 'Схід Кривавого Місяця',
      shortName: 'Криза: Кривавий Місяць',
      desc: 'Небо затягло багряним сяйвом! Прадавні клани нежиті й ночі піднімають армії на 30-денну війну проти живих.',
      color: '#b71c1c',
      tint: 'rgba(110, 12, 22, 0.26)',
      armyKind: 'crisis_blood_moon',
      bossName: 'Владика Кривавого Місяця',
      worldWinText: 'Багряне сяйво згасло — Доми континенту відстояли живі землі!',
      crisisWinText: 'Кривавий Місяць панує над руїнами — прокляті клани закріпилися у захоплених фортецях.'
    }
  };

  var VILLAGE_NAMES = [
    'Чорнолісся', 'Попелище', 'Криничне', 'Вільшанка', 'Гнилиця',
    'Діброва', 'Яруги', 'Терен', 'Мохове', 'Жорнівка',
    'Крутояр', 'Студенець', 'Солоне', 'Тернівка',
    'Березове', 'Срібні Лози', 'Городище', 'Сіножаті', 'Межове',
    'Липовий Яр', 'Болотниця', 'Заріччя', 'Кам\'янка', 'Борівка'
  ];

  var RUINS_NAMES = [
    'Осквернена каплиця', 'Вежа Ворона-Чаклуна', 'Старе Капище',
    'Розбита Цитадель', 'Підземелля Воєводи', 'Склеп Забутих',
    'Спалений Монастир', 'Курган Старих Князів', 'Чорна Арка', 'Руїни Прикордоння'
  ];

  var CAMP_NAMES = [
    'Вогнище слідопитів', 'Табір сокирників', 'Стоянка Чорної Сосни',
    'Глухий притулок', 'Тіньовий табір', 'Мисливська засіка',
    'Становище вовкодавів', 'Залісне укриття'
  ];

  var CROSSROADS_NAMES = [
    'Корчма «Три Ворони»', 'Сторожовий камінь', 'Розпуття Залізних Візків',
    'Постоялий двір «Перевал»', 'Стовп Чотирьох Шляхів',
    'Трактир «Розбите Списо»', 'Мисливський Постоялець', 'Брама Купців'
  ];

  var MALE_NAMES = [
    'Святослав', 'Яромир', 'Всеволод', 'Любомир', 'Богдан', 'Мстислав',
    'Ратибор', 'Добромир', 'Остромир', 'Володар', 'Ізяслав', 'Твердислав',
    'Борислав', 'Вітольд', 'Казимир', 'Дарко', 'Світовид', 'Зореслав',
    'Гліб', 'Роман', 'Олег', 'Данило', 'Мирослав', 'Чернислав',
    'Богуслав', 'Владислав', 'Велемир', 'Гостомисл', 'Драгомир', 'Житомир',
    'Збигнєв', 'Ігор', 'Корнило', 'Ладомир', 'Мечислав', 'Назар',
    'Олелько', 'Пересвіт', 'Радомир', 'Станіслав', 'Тихомир', 'Устим',
    'Хотимир', 'Чеслав', 'Ярослав', 'Броніслав', 'Вадим', 'Гордій',
    'Демид', 'Євстахій', 'Захар', 'Клим', 'Левко', 'Матвій',
    'Нестор', 'Олександр', 'Прокіп', 'Савелій', 'Тарас', 'Федір',
    'Харитін', 'Юрій', 'Арсеній', 'Боян', 'Григорій', 'Северин'
  ];

  var FEMALE_NAMES = [
    'Предслава', 'Мирослава', 'Ярослава', 'Богуслава', 'Звенислава', 'Доброніга',
    'Світозара', 'Веселина', 'Рогніда', 'Ольга', 'Любава', 'Мальва',
    'Радослава', 'Ганна', 'Єфросинія', 'Дарина', 'Лада', 'Меланія',
    'Софія', 'Зоряна', 'Божена', 'Віра', 'Чаруна', 'Богдана',
    'Варвара', 'Владислава', 'Гордислава', 'Дзвенислава', 'Єлизавета', 'Ждана',
    'Злата', 'Іванна', 'Калина', 'Квітослава', 'Леся', 'Любомира',
    'Марта', 'Надія', 'Оксана', 'Олена', 'Параскева', 'Роксолана',
    'Світлана', 'Соломія', 'Тетяна', 'Уляна', 'Федора', 'Христина',
    'Юстина', 'Ярина', 'Агафія', 'Берегиня', 'Весна', 'Галина',
    'Домна', 'Єва', 'Златослава', 'Ірина', 'Ксенія', 'Лукія',
    'Марія', 'Ніна', 'Орися', 'Поліна', 'Станіслава', 'Василина'
  ];

  function pickUniqueName(state, gender, rng, extraUsed) {
    var r = rng || Math.random;
    var pool = gender === 'female' ? FEMALE_NAMES : MALE_NAMES;
    var used = {};
    if (Array.isArray(extraUsed)) {
      extraUsed.forEach(function (n) { if (n) used[String(n).split(' ')[0]] = true; });
    }
    if (state) {
      var addList = function (arr) {
        if (!Array.isArray(arr)) return;
        arr.forEach(function (x) {
          if (x && x.name) used[String(x.name).split(' ')[0]] = true;
          if (x && x.firstName) used[String(x.firstName)] = true;
        });
      };
      addList(state.roster);
      addList(state.reserve);
      addList(state.dynastyPool);
      addList(state.wanderingHeroes);
      if (state.characters && typeof state.characters === 'object') {
        Object.keys(state.characters).forEach(function (k) {
          var ch = state.characters[k];
          if (ch && ch.name) used[String(ch.name).split(' ')[0]] = true;
        });
      }
      if (Array.isArray(state.houses)) {
        state.houses.forEach(function (h) {
          if (h && h.lord && h.lord.name) used[String(h.lord.name).split(' ')[0]] = true;
        });
      }
    }
    var fresh = pool.filter(function (n) { return !used[n]; });
    var src = fresh.length ? fresh : pool;
    return src[Math.floor(r() * src.length) % src.length];
  }

  var HOUSE_NAMES = [
    'Острозьких', 'Корчаків', 'Чорнолісів',
    'Стародубів', 'Буревіїв', 'Кам\'яного Броду',
    'Воронових', 'Галичан', 'Сіроводів', 'Криворігів',
    'Сокільників', 'Теребовлян', 'Турових', 'Берестецьких',
    'Вовкодавів', 'Залізняків'
  ];

  var CASTLE_NAMES = [
    'Чорноград', 'Теребовль', 'Острог-на-Скелі',
    'Стародуб', 'Берестець', 'Вовчий Брід',
    'Хмурий Дол', 'Вишнева Застава', 'Залізний Брід', 'Буревій-Град',
    'Кам\'яна Гряда', 'Білобережжя', 'Морозний Вишгород', 'Південний Бекет',
    'Соколиний Яр', 'Змієві Вали'
  ];

  var MOTTOS = [
    '«Борг крові не минає з літами»',
    '«Холодне залізо мовчить, доки не вдарить»',
    '«На згарищі тримається корінь»',
    '«Хто підняв меч на межі — залишиться в землі»',
    '«Присяга роду міцніша за мур»',
    '«Крізь стужу, голод і січ»',
    '«Тінь корони важча за камінь»',
    '«Земля пам\'ятає своїх господарів»'
  ];

  // =========================================================================
  // РАСИ КОНТИНЕНТУ: УНІКАЛЬНІ БОЙОВІ ТА СВІТОВІ ПАСИВКИ
  // =========================================================================
  var RACES = {
    human: {
      id: 'human',
      name: 'Людина',
      badge: 'Людина',
      color: '#c8a96e',
      xpMult: 1.15,
      resolveBonus: 4,
      apMax: 9,
      foodMult: 1,
      summary: '+15% досвіду в боях, +4 до Рішучості та рівне ставлення у всіх людських замках.'
    },
    dwarf: {
      id: 'dwarf',
      name: 'Дварф Підгір\'я',
      badge: 'Дварф',
      color: '#c98845',
      apMax: 8,
      armorBonus: 18,
      axeHammerMult: 1.14,
      stunResist: 0.55,
      knockbackImmune: true,
      panicImmune: true,
      foodMult: 1,
      summary: '8 AP, зате імунітет до паніки й відкидання, +55% опір оглушенню, +18 броні та +14% шкоди молотами й сокирами.'
    },
    elf: {
      id: 'elf',
      name: 'Лісовий Ельф',
      badge: 'Ельф',
      color: '#5fa876',
      apMax: 9,
      rangedAccBonus: 12,
      initBonus: 14,
      forestDodge: 15,
      forestMoveCheap: true,
      hpMod: -6,
      foodMult: 1,
      summary: '+12% влучності зі стрілецької зброї, +14 Ініціативи, +15 Захисту та дешевий рух у лісі (-6 макс. HP).'
    },
    orc: {
      id: 'orc',
      name: 'Орк Степів',
      badge: 'Орк',
      color: '#6b9e4a',
      apMax: 9,
      meleeDmgMult: 1.15,
      twoHandAxeMult: 1.20,
      hpMod: 22,
      rageBelowHalf: 0.18,
      foodMult: 2,
      summary: '+22 HP, +15% шкоди в ближньому бою (+20% дворучною сокирою), Лють (+18% урону при <50% HP), але ×2 провіанту.'
    },
    goblin: {
      id: 'goblin',
      name: 'Гоблін Хащів',
      badge: 'Гоблін',
      color: '#7da348',
      apMax: 9,
      initBonus: 18,
      meleeDefBonus: 6,
      daggerPoison: true,
      wageCap: 1,
      foodMult: 1,
      summary: 'Платня лише 1 зол./день, +18 Ініціативи, +6 Захисту та отруйні удари кинджалами й списами.'
    },
    vampire: {
      id: 'vampire',
      name: 'Вампір Ночі',
      badge: 'Вампір',
      color: '#b83c4c',
      apMax: 9,
      lifestealPct: 0.20,
      nightBonus: 10,
      silverWeakness: 0.40,
      foodMult: 0,
      summary: '20% викрадення життя ударами, +10 Бою/Захисту вночі, безсмертя й живлення Кров\'ю, але +40% урону від срібла.'
    },
    werewolf: {
      id: 'werewolf',
      name: 'Вовкулака',
      badge: 'Вовкулака',
      color: '#9e6b43',
      apMax: 9,
      regenPerTurn: 6,
      beastFormCapable: true,
      silverWeakness: 0.40,
      fireStopsRegen: true,
      foodMult: 1.5,
      summary: 'Регенерація +6 HP щоходу (блокується вогнем), звіряча форма в бою, але вразливість до срібла (+40%).'
    },
    leshy: {
      id: 'leshy',
      name: 'Лісовик Пралісу',
      badge: 'Лісовик',
      color: '#4e8a5c',
      apMax: 9,
      poisonImmune: true,
      forestRegen: 8,
      fireWeakness: 0.35,
      armorBonus: 14,
      foodMult: 0,
      summary: 'Імунітет до отрути, +14 коркової броні та +8 HP/хід у лісі, але +35% шкоди від вогню.'
    },
    undead: {
      id: 'undead',
      name: 'Піднята Нежить',
      badge: 'Нежить',
      color: '#6e8c7e',
      apMax: 8,
      bleedImmune: true,
      poisonImmune: true,
      panicImmune: true,
      silverWeakness: 0.35,
      foodMult: 0,
      summary: 'Не потребує золота й їжі, імунітет до кровотечі, отрути та паніки, але вразлива до срібла (+35%).'
    }
  };

  var TRAITS = {
    strong: {
      id: 'strong',
      name: 'Силач',
      desc: 'Могутня статура: +3 Бій, +2 Захист, +15 до здоров\'я.',
      polarity: 'positive',
      inheritable: true,
      opposite: ['frail', 'sickly'],
      stats: { combat: 3, defense: 2, leadership: 0, intrigue: 0 },
      healthBonus: 15,
      relationMod: 0,
      mortalityMult: 0.85
    },
    genius: {
      id: 'genius',
      name: 'Геній',
      desc: 'Гострий розум стратега: +2 до всіх характеристик.',
      polarity: 'positive',
      inheritable: true,
      opposite: [],
      stats: { combat: 2, defense: 2, leadership: 2, intrigue: 2 },
      healthBonus: 0,
      relationMod: 5,
      mortalityMult: 0.95
    },
    cruel: {
      id: 'cruel',
      name: 'Жорстокий',
      desc: 'Вселяє страх на полі бою, але псує дипломатію: +2 Бій, +2 Інтрига, -12 стосунків.',
      polarity: 'mixed',
      inheritable: true,
      opposite: ['noble'],
      stats: { combat: 2, defense: 0, leadership: 0, intrigue: 2 },
      healthBonus: 0,
      relationMod: -12,
      mortalityMult: 1.0
    },
    sickly: {
      id: 'sickly',
      name: 'Хворобливий',
      desc: 'Кволе здоров\'я з дитинства: -2 Бій, -1 Захист, -25 здоров\'я, вищий ризик смерті.',
      polarity: 'negative',
      inheritable: true,
      opposite: ['strong', 'resilient'],
      stats: { combat: -2, defense: -1, leadership: 0, intrigue: 0 },
      healthBonus: -25,
      relationMod: -5,
      mortalityMult: 1.65
    },
    resilient: {
      id: 'resilient',
      name: 'Незламний',
      desc: 'Залізне здоров\'я й живучість: +2 Захист, +20 здоров\'я, довголіття.',
      polarity: 'positive',
      inheritable: true,
      opposite: ['sickly', 'frail'],
      stats: { combat: 0, defense: 2, leadership: 1, intrigue: 0 },
      healthBonus: 20,
      relationMod: 0,
      mortalityMult: 0.65
    },
    cunning: {
      id: 'cunning',
      name: 'Хитрий',
      desc: 'Майстер таємних змов і пасток: +3 Інтрига, +1 Лідерство.',
      polarity: 'positive',
      inheritable: true,
      opposite: [],
      stats: { combat: 0, defense: 0, leadership: 1, intrigue: 3 },
      healthBonus: 0,
      relationMod: -3,
      mortalityMult: 1.0
    },
    noble: {
      id: 'noble',
      name: 'Благородний',
      desc: 'Природжена честь і повага васалів: +2 Лідерство, +15 до стосунків.',
      polarity: 'positive',
      inheritable: true,
      opposite: ['cruel', 'greedy'],
      stats: { combat: 0, defense: 1, leadership: 2, intrigue: 0 },
      healthBonus: 0,
      relationMod: 15,
      mortalityMult: 0.95
    },
    giant: {
      id: 'giant',
      name: 'Велетень',
      desc: 'Велетенський зріст і жахлива міць: +4 Бій, -1 Інтрига.',
      polarity: 'mixed',
      inheritable: true,
      opposite: ['frail'],
      stats: { combat: 4, defense: 1, leadership: 0, intrigue: -1 },
      healthBonus: 5,
      relationMod: 0,
      mortalityMult: 1.2
    },
    frail: {
      id: 'frail',
      name: 'Кволий',
      desc: 'Тендітна статура: -2 Бій, -2 Захист, -10 здоров\'я.',
      polarity: 'negative',
      inheritable: true,
      opposite: ['strong', 'giant', 'resilient'],
      stats: { combat: -2, defense: -2, leadership: 0, intrigue: 0 },
      healthBonus: -10,
      relationMod: 0,
      mortalityMult: 1.2
    },
    eloquent: {
      id: 'eloquent',
      name: 'Красномовний',
      desc: 'Вміє переконати навіть заклятих ворогів: +3 Лідерство, +10 до стосунків.',
      polarity: 'positive',
      inheritable: true,
      opposite: [],
      stats: { combat: 0, defense: 0, leadership: 3, intrigue: 1 },
      healthBonus: 0,
      relationMod: 10,
      mortalityMult: 1.0
    },
    brave: {
      id: 'brave',
      name: 'Відважний',
      desc: 'Не відступає перед небезпекою: +2 Бій, +1 Лідерство.',
      polarity: 'positive',
      inheritable: false,
      opposite: [],
      stats: { combat: 2, defense: 0, leadership: 1, intrigue: 0 },
      healthBonus: 0,
      relationMod: 5,
      mortalityMult: 1.0
    },
    greedy: {
      id: 'greedy',
      name: 'Жадібний',
      desc: 'Вимагає данину з кожного двору: +1 Інтрига, -10 до стосунків.',
      polarity: 'mixed',
      inheritable: false,
      opposite: ['noble'],
      stats: { combat: 0, defense: 0, leadership: -1, intrigue: 1 },
      healthBonus: 0,
      relationMod: -10,
      mortalityMult: 1.0
    },
    scarred: {
      id: 'scarred',
      name: 'Шрамований',
      desc: 'Бойовий шрам через обличчя — знак загартованого воїна: +1 Бій, +1 Захист.',
      polarity: 'positive',
      inheritable: false,
      opposite: [],
      stats: { combat: 1, defense: 1, leadership: 0, intrigue: 0 },
      healthBonus: 0,
      relationMod: 0,
      mortalityMult: 1.0
    },
    veteran: {
      id: 'veteran',
      name: 'Загартований',
      desc: 'Пережив суворі походи та облоги: +1 Бій, +2 Захист, +1 Лідерство.',
      polarity: 'positive',
      inheritable: false,
      opposite: [],
      stats: { combat: 1, defense: 2, leadership: 1, intrigue: 0 },
      healthBonus: 10,
      relationMod: 4,
      mortalityMult: 0.9
    }
  };

  var CONGENITAL_TRAIT_IDS = [
    'strong', 'genius', 'cruel', 'sickly', 'resilient',
    'cunning', 'noble', 'giant', 'frail', 'eloquent'
  ];

  var HERALDRY_COLORS = [
    '#7d1a1a', '#233b5c', '#2a4a2d', '#4f2c59',
    '#784c1d', '#1c1b20', '#5a2029', '#254c4a'
  ];

  var HERALDRY_ACCENTS = ['#d8b25c', '#dcdad3', '#c87e3b', '#98a6b4'];
  var HERALDRY_DIVISIONS = ['solid', 'per_pale', 'per_fess', 'quarterly', 'chevron', 'cross', 'bend'];
  var HERALDRY_EMBLEMS = ['wolf', 'raven', 'sword', 'crown', 'tower', 'skull', 'axe', 'stag'];

  var ROAD_EVENTS = [
    {
      id: 'broken_wagon',
      title: 'Покинутий обоз у яру',
      text: 'Серед розмитої дороги застряг купецький віз із переламаною віссю. Поруч чути вовче виття та шурхіт у кущах — можливо, засідка розбійників.',
      choices: [
        {
          label: 'Вступити в тактичний бій із засідкою й відбити обоз',
          combatEncounter: { kind: 'bandit_raider', title: 'Засідка біля покинутого обозу', tier: 1, rewardGold: 45, rewardFood: 22 }
        },
        {
          label: 'Непомітно оглянути віз і забрати лише золото',
          stat: 'intrigue',
          dc: 6,
          successText: 'Ви тихо витягли гаманець з-під сидіння, не зчиняючи зайвого галасу.',
          success: { gold: 45 },
          failText: 'Охоронець помітив рух — довелося швидко відступати без здобичі.',
          fail: { fame: -3 }
        },
        {
          label: 'Оминути небезпечне місце стороною',
          stat: null,
          dc: 0,
          successText: 'Ви зберегли людей і спокійно рушили далі.',
          success: { food: -2 },
          failText: '',
          fail: {}
        }
      ]
    },
    {
      id: 'wandering_bard',
      title: 'Мандрівний літописець біля вогнища',
      text: 'Старий сліпий кобзар просить дозволу погрітися біля вашого багаття та обіцяє рознести славу про ваш рід по всіх замках.',
      choices: [
        {
          label: 'Щедро нагодувати й обдарувати (15 золота, 5 їжі)',
          cost: { gold: 15, food: 5 },
          stat: 'leadership',
          dc: 5,
          successText: 'Пісні про справедливість вашого Дому розійшлися трактами краю.',
          success: { fame: 18 },
          failText: 'Старий подякував за прихисток, та й пішов собі далі.',
          fail: { fame: 6 }
        },
        {
          label: 'Випитати чутки про сусідніх лордів',
          stat: 'intrigue',
          dc: 6,
          successText: 'Кобзар розповів про слабкі сторони сусідніх дворів. Цінні відомості!',
          success: { fame: 5, gold: 20 },
          failText: 'Старцю не сподобалася ваша підозріливість, і він замовк.',
          fail: {}
        }
      ]
    },
    {
      id: 'plague_village',
      title: 'Село під чорним прапором',
      text: 'Дорогою трапилося бідне поселення, вражене пропасницею. Старійшина благає про хліб та охорону.',
      choices: [
        {
          label: 'Поділитися припасами й надіслати воїнів навести лад (10 їжі)',
          cost: { food: 10 },
          stat: 'leadership',
          dc: 6,
          successText: 'Селяни благословили ваш герб і зібрали символічну вдячність.',
          success: { fame: 16, gold: 15 },
          failText: 'Люди вдячні, але хвороба зачепила кількох подорожніх.',
          fail: { fame: 8, health: -6 }
        },
        {
          label: 'Наказати обшукати комори силою зброї',
          stat: 'combat',
          dc: 8,
          successText: 'Побачивши сталь вашої гвардії, селяни відступили й віддали приховане зерно, хоч слава Дому постраждала.',
          success: { food: 14, gold: 30, fame: -12 },
          failText: 'Розлючений натовп з косами й вилами кинувся на загін — зав\'язався бій!',
          failCombatEncounter: { kind: 'militia', title: 'Бунт у чумному селі', tier: 1, rewardFood: 18, rewardGold: 25 }
        },
        {
          label: 'Закутати обличчя й проїхати повз',
          stat: null,
          dc: 0,
          successText: 'Обережність понад усе в часи моровиці.',
          success: {},
          failText: '',
          fail: {}
        }
      ]
    },
    {
      id: 'toll_knights',
      title: 'Митна застава невідомих найманців',
      text: 'На вузькій ділянці шляху озброєні люди перегородили дорогу колодою й вимагають дорожнє мито.',
      choices: [
        {
          label: 'Показати сталь і прорвати заставу (Тактичний бій)',
          combatEncounter: { kind: 'mercenaries', title: 'Бій на митній заставі найманців', tier: 2, rewardGold: 70 }
        },
        {
          label: 'Залякати іменем свого феодального Дому',
          stat: 'leadership',
          dc: 8,
          successText: 'Ватажок упізнав ваш герб і без зайвих слів прибрав колоду.',
          success: { fame: 8 },
          failText: 'Найманці лише розсміялися й оголили мечі — починається бій!',
          failCombatEncounter: { kind: 'mercenaries', title: 'Сутичка на заставі', tier: 2, rewardGold: 60 }
        },
        {
          label: 'Сплатити мито без кровопролиття (25 золота)',
          cost: { gold: 25 },
          stat: null,
          dc: 0,
          successText: 'Ви без втрат проїхали заставу.',
          success: {},
          failText: '',
          fail: {}
        }
      ]
    },
    {
      id: 'ancient_shrine',
      title: 'Замшілий кам\'яний менгір',
      text: 'На узліссі стоїть давній обеліск зі стертими рунами. Кажуть, тут колись складали присягу перші князі цієї землі.',
      choices: [
        {
          label: 'Вшанувати пам\'ять предків і дати обітницю роду',
          stat: 'defense',
          dc: 6,
          successText: 'Холодний спокій кам\'яних предків зміцнив ваш дух і тіло.',
          success: { health: 10, fame: 10 },
          failText: 'Вітер приніс лише промозглу сирість.',
          fail: { fame: 3 }
        },
        {
          label: 'Обстежити підніжжя у пошуках давніх скарбів',
          stat: 'intrigue',
          dc: 7,
          successText: 'Під корінням ви знайшли схованку з почорнілими срібними монетами.',
          success: { gold: 55 },
          failText: 'Облишивши марні пошуки, загін рушив далі.',
          fail: { food: -3 }
        }
      ]
    },
    {
      id: 'wild_boar',
      title: 'Слід величезного вепра',
      text: 'Слідопити помітили свіжі сліди старого ікластого сікача неподалік дороги. Це шанс поповнити вози м\'ясом.',
      choices: [
        {
          label: 'Влаштувати полювання на лісових хижаків (Тактичний бій)',
          combatEncounter: { kind: 'beast_pack', title: 'Полювання на лісових хижаків', tier: 1, rewardFood: 32, rewardGold: 20 }
        },
        {
          label: 'Обійти лігво хижаків стороною',
          stat: null,
          dc: 0,
          successText: 'Ви зберегли сили й обережно оминули звіриний слід.',
          success: { food: -2 },
          failText: '',
          fail: {}
        }
      ]
    },
    {
      id: 'undead_fog',
      title: 'Мертвий туман на роздоріжжі',
      text: 'Холодний трупний туман огорнув стару дорогу. Із заростей крокують іржаві скелети з давньою зброєю!',
      choices: [
        {
          label: 'Зустріти нежить зі зброєю в руках (Тактичний бій)',
          combatEncounter: { kind: 'undead_horde', title: 'Зіткнення з полчищем нежиті', tier: 2, rewardGold: 55 }
        },
        {
          label: 'Проскочити повз у тіні лісу',
          stat: 'intrigue',
          dc: 7,
          successText: 'Загін затамував подих і безшумно вислизнув із мертвого туману.',
          success: { fame: 5 },
          failText: 'Останній віз заскрипів — мерці кинулися навздогін!',
          failCombatEncounter: { kind: 'undead_horde', title: 'Погоня нежиті в тумані', tier: 2, rewardGold: 45 }
        }
      ]
    },
    {
      id: 'orc_ambush',
      title: 'Вогнища орків-розвідників',
      text: 'Крізь дим видніються кремезні постаті орків біля здобичі. Вони ще не встигли підняти тривогу.',
      choices: [
        {
          label: 'Ударити першими й винищити розвідку (Тактичний бій)',
          combatEncounter: { kind: 'orc_scout', title: 'Знищення розвідників орків', tier: 1, rewardGold: 50, rewardFood: 14 }
        },
        {
          label: 'Непомітно відвести загін іншою стежкою',
          stat: 'defense',
          dc: 6,
          successText: 'Ви майстерно обійшли варту орків без зайвого галасу.',
          success: {},
          failText: 'Гілка хруснула під чоботом — орки з ревом кинулися в атаку!',
          failCombatEncounter: { kind: 'orc_scout', title: 'Засідка орків на стежці', tier: 2, rewardGold: 45 }
        }
      ]
    }
  ];

  var MERC_BACKGROUNDS = [
    { id: 'poacher', name: 'Колишній браконьєр', femName: 'Колишня браконьєрка', desc: 'Звик до лісових засідок і тихої стрільби (+6 Стрільби, +5 Ініц.).', bonuses: { ranged: 6, init: 5 } },
    { id: 'disgraced_noble', name: 'Опальний дворянин', femName: 'Опальна шляхтянка', desc: 'Шляхетна виправка та фехтування (+4 Бій, +6 Рішучості).', bonuses: { melee: 4, resolve: 6 } },
    { id: 'witch_hunter', name: 'Мисливець на нечисть', femName: 'Мисливиця на нечисть', desc: 'Загартування перед жахами темряви (+10 Рішучості, +3 Стрільби).', bonuses: { resolve: 10, ranged: 3 } },
    { id: 'deserter', name: 'Дезертир', femName: 'Втікачка з гарнізону', desc: 'Знає армійський стрій і ціну виживання (+4 Захист, +4 HP).', bonuses: { def: 4, hp: 4 } },
    { id: 'blacksmith_son', name: 'Син коваля', femName: 'Донька коваля', desc: 'Міцні руки й загартована витривалість (+8 Втоми, +3 Бій).', bonuses: { fat: 8, melee: 3 } },
    { id: 'brawler', name: 'Корчмовий забіяка', femName: 'Корчмова забіяка', desc: 'Гарт у вуличних бійках (+7 HP, +4 Бій).', bonuses: { hp: 7, melee: 4 } },
    { id: 'monk', name: 'Монах-відлюдник', femName: 'Послушниця-відлюдниця', desc: 'Спокій духу посеред бурі (+12 Рішучості, +4 Втоми).', bonuses: { resolve: 12, fat: 4 } },
    { id: 'sellsword', name: 'Старий наймит', femName: 'Ветеранка-найманка', desc: 'Досвідчена рука в січі (+4 Бій, +2 Захист, +3 Ініц.).', bonuses: { melee: 4, def: 2, init: 3 } },
    { id: 'border_scout', name: 'Прикордонний дозорний', femName: 'Прикордонна розвідниця', desc: 'Швидка реакція на засідки (+6 Ініц., +4 Стрільби, +2 Захисту).', bonuses: { init: 6, ranged: 4, def: 2 } },
    { id: 'caravan_guard', name: 'Охоронець караванів', femName: 'Охоронниця караванів', desc: 'Вміє тримати стрій на тракті (+5 HP, +3 Захисту, +4 Втоми).', bonuses: { hp: 5, def: 3, fat: 4 } },
    { id: 'herbalist', name: 'Польовий знахар', femName: 'Польова знахарка', desc: 'Знається на травах і стійкості до отрут (+8 Рішучості, +5 HP).', bonuses: { resolve: 8, hp: 5 } },
    { id: 'pit_fighter', name: 'Боєць ями', femName: 'Гладіаторка ями', desc: 'Безстрашний дуельний гарт (+5 Бій, +5 Ініц., +4 HP).', bonuses: { melee: 5, init: 5, hp: 4 } },
    { id: 'temple_warden', name: 'Храмовий вартовий', femName: 'Храмова вартова', desc: 'Непохитна віра й міцний щит (+8 Рішучості, +4 Захисту).', bonuses: { resolve: 8, def: 4 } },
    { id: 'steppe_rider', name: 'Степовий кочівник', femName: 'Степова лучниця', desc: 'Влучне око й дика швидкість (+5 Стрільби, +6 Ініц.).', bonuses: { ranged: 5, init: 6 } },
    { id: 'dark_cultist', name: 'Темний культист', femName: 'Темна культистка', isDark: true, desc: 'Слуга заборонених культів крові (+10 Рішучості, +6 Бій, +5 HP).', bonuses: { melee: 6, resolve: 10, hp: 5 } },
    { id: 'player_necromancer', name: 'Темний некромант', femName: 'Темна некромантка', isDark: true, desc: 'Вигнаний майстер праху й тіней (+12 Рішучості, +5 Стрільби, +4 Захисту).', bonuses: { resolve: 12, ranged: 5, def: 4, hp: -4 } }
  ];

  var HIDDEN_DARK_EXILE_BIOS = [
    'Місцеві обходять його стороною і шепочуться, що цей лісоруб продав душу в Чорному Лісі.',
    'У корчмі кажуть, ніби вночі біля його хижі горить блакитний вогонь, а собаки виють до ранку.',
    'Старий гробокоп, якого вигнали з єпархії за заборонені книги про кров та прах.',
    'Колишній послушник ордену, що вцілів у проклятій каплиці й приніс із неї дивну тінь за плечима.',
    'Селяни бояться дивитися йому в очі: у сутінках він не кидає тіні на бруківку.',
    'Мовчазний мандрівник із Чорної Трясовини, який розплачується стародавніми потемнілими монетами.'
  ];

  var TROPHIES = {
    wolf_pelt: { id: 'wolf_pelt', name: 'Шкура лютововка', icon: '♞' },
    cursed_bone: { id: 'cursed_bone', name: 'Проклята кістка', icon: '†' },
    monster_fang: { id: 'monster_fang', name: 'Трофейне ікло', icon: '†' }
  };

  var ARMOR_ATTACHMENTS = {
    wolf_cloak: { id: 'wolf_cloak', name: 'Накидка зі шкури звіра', trophyId: 'wolf_pelt', gold: 35, armorBonus: 15, fearAura: 10, desc: '+15 броні тіла; знижує рішучість ворогів поруч на -10.' },
    bone_ward: { id: 'bone_ward', name: 'Кістяний оберіг', trophyId: 'cursed_bone', gold: 40, armorBonus: 10, resolveBonus: 15, desc: '+15 Рішучості та +10 броні тіла.' },
    fang_mantle: { id: 'fang_mantle', name: 'Напліччя з ікол', trophyId: 'monster_fang', gold: 45, armorBonus: 25, meleeBonus: 4, desc: '+25 броні тіла та +4 до навички ближнього бою.' }
  };

  var WEAPON_CLASSES = {
    spear: 'Списи',
    polearm: 'Алебарди й піки',
    sword: 'Мечі',
    greatsword: 'Дворучні мечі',
    axe: 'Сокири',
    greataxe: 'Великі сокири',
    dagger: 'Кинджали',
    hammer: 'Молоти й булави',
    bow: 'Луки',
    crossbow: 'Арбалети',
    firearm: 'Вогнепальна зброя'
  };

  var BIO_ORIGINS = [
    'Колишній лісовий мисливець із північних хащ,',
    'Збіднілий син сільського коваля,',
    'Ветеран прикордонної сторожі,',
    'Бродячий учень монастирського скриптора,',
    'Знедолений ремісник із припортового кварталу,',
    'Найманець, що пережив розгром свого загону,',
    'Колишній єгер при дворі барона,'
  ];

  var BIO_EVENTS = [
    'який втратив усе під час жорстокого нальоту орків',
    'що дивом вижив після спалення рідного села мародерами',
    'котрий покинув господарство через непосильні податки феодала',
    'що багато років переховувався на роздоріжжях після кривавої сварки',
    'який загартувався у сутичках на темних трактах'
  ];

  var BIO_MOTIVES = [
    'і взявся за зброю, щоб здобути славу та золото під прапором гвардії.',
    'та присягнув вірністю новому пану в пошуках гідної плати й чесної січі.',
    'і тепер шукає порятунку та помсти на полях великих битв.',
    'та прагне викупити власне ім\'я кров\'ю ворогів.'
  ];

  var BIO_ORIGINS_FEMALE = [
    'Колишня лісова мисливиця з північних хащ,',
    'Загартована донька сільського коваля,',
    'Ветеранка прикордонної сторожі,',
    'Колишня вихованка гірської обителі,',
    'Вільна стрільчиня з припортового кварталу,',
    'Найманка, що пережила розгром свого загону,',
    'Колишня слідопитка при дворі барона,'
  ];

  var BIO_EVENTS_FEMALE = [
    'яка втратила дім під час жорстокого нальоту орків',
    'що дивом вижила після спалення рідного села мародерами',
    'котра покинула маєток через непосильні податки феодала',
    'що багато років мандрувала роздоріжжями після кровної сварки',
    'яка загартувалася у сутичках на темних трактах'
  ];

  var BIO_MOTIVES_FEMALE = [
    'і взялася за зброю, щоб здобути славу та золото під прапором гвардії.',
    'та присягнула вірністю новому прапору в пошуках гідної плати й чесної січі.',
    'і тепер шукає порятунку та помсти на полях великих битв.',
    'та прагне вписати власне ім\'я в хроніки континенту.'
  ];

  var TRADE_GOODS = {
    furs: { id: 'furs', name: 'Хутро північних звірів', region: 'north', basePrice: 42, unit: 'віз', icon: '♞' },
    iron_ore: { id: 'iron_ore', name: 'Залізна руда', region: 'north', basePrice: 38, unit: 'зливок', icon: '◈' },
    timber: { id: 'timber', name: 'Корабельна деревина', region: 'north', basePrice: 24, unit: 'колода', icon: '◈' },
    amber: { id: 'amber', name: 'Крижаний бурштин', region: 'north', basePrice: 68, unit: 'скриня', icon: '◆' },
    grain: { id: 'grain', name: 'Добірне зерно', region: 'center', basePrice: 18, unit: 'мішок', icon: '❧' },
    ale: { id: 'ale', name: 'Княже пиво', region: 'center', basePrice: 28, unit: 'діжка', icon: '❖' },
    wool: { id: 'wool', name: 'Овеча вовна', region: 'center', basePrice: 32, unit: 'тюк', icon: '◈' },
    forged_arms: { id: 'forged_arms', name: 'Кована зброя', region: 'center', basePrice: 62, unit: 'скриня', icon: '‡' },
    wine: { id: 'wine', name: 'Південне вино', region: 'south', basePrice: 44, unit: 'амфора', icon: '❖' },
    silk: { id: 'silk', name: 'Тонкий шовк', region: 'south', basePrice: 74, unit: 'рулон', icon: '◈' },
    spices: { id: 'spices', name: 'Східні прянощі', region: 'south', basePrice: 82, unit: 'мішечок', icon: '◈' },
    salt: { id: 'salt', name: 'Кам\'яна сіль', region: 'south', basePrice: 34, unit: 'мішок', icon: '◈' }
  };

  var WORKSHOP_TYPES = {
    brewery: { id: 'brewery', name: 'Броварня', icon: '❖', cost: 240, weeklyBaseGold: 32, inputGood: 'grain', outputGood: 'ale', desc: 'Переробляє зерно на пиво й дає стабільний тижневий дохід.' },
    smithy_shop: { id: 'smithy_shop', name: 'Реміснича кузня', icon: '◈', cost: 300, weeklyBaseGold: 42, inputGood: 'iron_ore', outputGood: 'forged_arms', desc: 'Перековує залізну руду на зброю й інструменти.' },
    weaver: { id: 'weaver', name: 'Ткальня', icon: '◈', cost: 260, weeklyBaseGold: 36, inputGood: 'wool', outputGood: 'silk', desc: 'Тче дороге сукно та тканини для караванів.' }
  };

  var LEGENDARY_LAIRS = [
    { id: 'leg_archlich', name: 'Чорна Вежа Архіліча', bossId: 'boss_archlich', corner: 'nw', desc: 'Стародавня некрополь-цитадель серед північних боліт.' },
    { id: 'leg_orc_titan', name: 'Залізний Трон Титана Орків', bossId: 'boss_orc_titan', corner: 'ne', desc: 'Неприступна гірська твердиня Вождя-Титана.' },
    { id: 'leg_cursed_king', name: 'Усипальниця Попелястого Короля', bossId: 'boss_cursed_king', corner: 'sw', desc: 'Забута крипта Проклятого Лицаря-Короля.' },
    { id: 'leg_blood_patriarch', name: 'Багряний Собор Ночі', bossId: 'boss_blood_patriarch', corner: 'se', desc: 'Прадавнє лігво Патріарха Багряної Ночі.' }
  ];

  var FAMED_ITEM_TEMPLATES = [
    { key: 'wrath_north', bossId: 'boss_orc_titan', name: 'Гнів Півночі', slot: 'weapon', weaponClass: 'greataxe', minDmg: 48, maxDmg: 74, armorMult: 1.65, pierce: 0.35, apCost: 5, fatCost: 15, maxFatPenalty: 7, twoHanded: true, hitBonus: 12, price: 680, visual: 'greataxe', desc: 'Іменна дворучна сокира Вождя-Титана. Трощить лати одним ударом.' },
    { key: 'ashen_king_plate', bossId: 'boss_cursed_king', name: 'Лати Попелястого Короля', slot: 'armor', armor: 245, maxFatPenalty: 11, price: 720, visual: 'plate', desc: 'Позолочені іменні лати легендарного владики — неймовірна легкість і міць.' },
    { key: 'crimson_dusk_blade', bossId: 'boss_blood_patriarch', name: 'Клинок Багряного Заходу', slot: 'weapon', weaponClass: 'sword', minDmg: 34, maxDmg: 52, armorMult: 1.20, pierce: 0.35, apCost: 4, fatCost: 8, maxFatPenalty: 2, hitBonus: 16, isSilver: true, price: 660, visual: 'sword', desc: 'Легендарний посріблений меч мисливців та королів ночі.' },
    { key: 'archlich_crown', bossId: 'boss_archlich', name: 'Корона Архіліча', slot: 'helmet', armor: 165, maxFatPenalty: 5, price: 610, visual: 'greathelm', desc: 'Зачарований стародавній вінець, що відбиває смертельні удари в голову.' },
    { key: 'titan_maul', bossId: 'boss_orc_titan', name: 'Молот Титана-Трощителя', slot: 'weapon', weaponClass: 'hammer', minDmg: 30, maxDmg: 46, armorMult: 2.15, pierce: 0.55, stunChance: 0.65, apCost: 4, fatCost: 12, maxFatPenalty: 4, hitBonus: 10, price: 640, visual: 'hammer', desc: 'Іменний бойовий молот, що розбиває будь-які щити та панцири.' },
    { key: 'oath_shield', bossId: 'boss_cursed_king', name: 'Щит Незламної Клятви', slot: 'shield', defBonus: 24, resolveBonus: 15, fatCost: 12, maxFatPenalty: 8, price: 590, visual: 'tower', desc: 'Золотий королівський щит першого захисника трону.' },
    { key: 'silver_wolf_bow', bossId: null, name: 'Лук Срібного Вовка', slot: 'weapon', weaponClass: 'bow', isRanged: true, twoHanded: true, minDmg: 44, maxDmg: 68, armorMult: 0.72, pierce: 0.35, apCost: 4, fatCost: 14, maxFatPenalty: 2, range: 5, hitBonus: 14, isSilver: true, price: 650, visual: 'bow', desc: 'Іменний тисовий лук, стріли якого пробивають навіть вампірів і вовкулаків.' },
    { key: 'golden_sun_mail', bossId: null, name: 'Панцир Золотого Сонця', slot: 'armor', armor: 215, maxFatPenalty: 9, price: 640, visual: 'plate', desc: 'Іменний панцир перших королів континенту, викуваний у майстерні сонценосців.' }
  ];

  var SPECIAL_PERK_TREES = {
    necromancer: {
      id: 'necromancer',
      className: 'Некромант — Владика Праху',
      treeSubtitle: 'Закляття некрополю, жнива душ і легіони повсталих мерців',
      icon: '†',
      color: '#9b6ee6',
      perks: [
        { id: 'necro_flesh_craft', classId: 'necromancer', tier: 1, name: 'Некрохірургія', icon: '†', desc: 'Підняті зомбі мають +25% HP і менший штраф свіжості (-10% замість -20%).' },
        { id: 'necro_bone_armor', classId: 'necromancer', tier: 1, name: 'Кістяний Палісад', icon: '◈', desc: 'Некромант і поруч стоячі мерці отримують -15% вхідної шкоди від стріл.' },
        { id: 'necro_dark_horde', classId: 'necromancer', tier: 2, name: 'Володар Нежиті', icon: '†', desc: '+2 до ліміту зомбі в загоні та +10 до влучності союзної нежиті в радіусі 4.' },
        { id: 'necro_grave_chill', classId: 'necromancer', tier: 2, name: 'Подих Могили', icon: '✦', desc: 'Кістяний спис додатково знижує ініціативу й бойовий дух цілі.' },
        { id: 'necro_soul_harvest', classId: 'necromancer', tier: 3, name: 'Жнива Душ', icon: '✦', desc: 'Кожна смерть ворога на полі бою лікує некроманта на 6 HP і знімає 8 втоми.' },
        { id: 'necro_corpse_explosion', classId: 'necromancer', tier: 3, name: 'Чорне Переливання', icon: '◆', desc: 'Темне переливання відновлює +5 бонусних HP та не знімає всю втому.' },
        { id: 'necro_phylactery', classId: 'necromancer', tier: 4, name: 'Філактерія Безсмертя', icon: '◈', desc: 'Раз за бій рятує некроманта від смерті (15 HP), черпаючи силу з некрополя.' }
      ]
    },
    vampire: {
      id: 'vampire',
      className: 'Клан Вампіра — Повелитель Ночі',
      treeSubtitle: 'Багряна магія крові, тіньовий крок і влада над розумом смертних',
      icon: '◆',
      color: '#d9384e',
      perks: [
        { id: 'vamp_blood_lord', classId: 'vampire', tier: 1, name: 'Володар Крові', icon: '◆', desc: 'Укус вампіра завдає +25% шкоди та дає +20% шансу обернути ціль.' },
        { id: 'vamp_crimson_thirst', classId: 'vampire', tier: 1, name: 'Ненаситна Спрага', icon: '❖', desc: 'Вампіризм лікує +10% більше HP від кожного влучання в ближньому бою.' },
        { id: 'vamp_night_wings', classId: 'vampire', tier: 2, name: 'Крила Ночі', icon: '◆', desc: 'Зграя тіней коштує 3 AP і дає +15 до ухилення до наступного ходу.' },
        { id: 'vamp_predator_reflex', classId: 'vampire', tier: 2, name: 'Тіньовий Рефлекс', icon: '✧', desc: 'Уночі ухилення в ближньому бою зростає на +12.' },
        { id: 'vamp_mesmerize', classId: 'vampire', tier: 3, name: 'Гіпнотичний Влад', icon: '◎', desc: 'Гіпнотичний погляд діє на 3 гекси й знижує захист цілі на -10.' },
        { id: 'vamp_noble_blood', classId: 'vampire', tier: 3, name: 'Княжа Кров', icon: '♛', desc: '+15 Рішучості та +2 додаткових ресурс-Крові при кожному Укусі вампіра.' },
        { id: 'vamp_daywalker', classId: 'vampire', tier: 4, name: 'Дитя Сутінків', icon: '●', desc: 'Денні штрафи сонця зменшуються вдвічі, вночі +10% до всієї шкоди.' }
      ]
    },
    werewolf: {
      id: 'werewolf',
      className: 'Звірина Кров — Шлях Вовкулаки',
      treeSubtitle: 'Перевтілення під місяцем, невпинна регенерація та розривні пазури',
      icon: '♞',
      color: '#e07b38',
      perks: [
        { id: 'wolf_thick_hide', classId: 'werewolf', tier: 1, name: 'Товста Шкура', icon: '◈', desc: 'У формі звіра зменшує вхідну шкоду по HP на 20%.' },
        { id: 'wolf_feral_agility', classId: 'werewolf', tier: 1, name: 'Звіряча Спритність', icon: '◆', desc: '+10 до Ініціативи та зниження штрафу втоми на пересування.' },
        { id: 'wolf_blood_frenzy', classId: 'werewolf', tier: 2, name: 'Кривавий Шал', icon: '◆', desc: 'Вбивство у формі звіра відновлює 15% HP та +3 AP.' },
        { id: 'wolf_savage_leap', classId: 'werewolf', tier: 2, name: 'Невідворотний Стрибок', icon: '✦', desc: 'Хижий стрибок завдає додатково 8–14 шкоди при приземленні.' },
        { id: 'wolf_rending_claws', classId: 'werewolf', tier: 3, name: 'Рвучкі Пазури', icon: '◆', desc: 'Розмах пазурами ігнорує 35% броні та накладає сильну кровотечу.' },
        { id: 'wolf_moon_vitality', classId: 'werewolf', tier: 3, name: 'Місячна Регенерація', icon: '○', desc: 'Регенерація у формі звіра зростає на +5 HP за хід.' },
        { id: 'wolf_pack_alpha', classId: 'werewolf', tier: 4, name: 'Вожак Зграї', icon: '♞', desc: 'Союзні вовкулаки в радіусі 3 гексів мають +10 до атаки та +10 до рішучості.' }
      ]
    },
    witch: {
      id: 'witch',
      className: 'Болотне Відьомство — Ковен Трясовини',
      treeSubtitle: 'Магія гнилі, прокляття зброї й підкорення волі ворога',
      icon: '✧',
      color: '#b868e8',
      perks: [
        { id: 'witch_hex_master', classId: 'witch', tier: 1, name: 'Майстриня Проклять', icon: '✧', desc: 'Прокляття крихкості триває 3 ходи й знижує атаку ворога на -15%.' },
        { id: 'witch_mire_veil', classId: 'witch', tier: 1, name: 'Туман Боліт', icon: '✧', desc: '+15 до Захисту від дальніх пострілів на багнистій та лісовій місцевості.' },
        { id: 'witch_bog_heart', classId: 'witch', tier: 2, name: 'Серце Трясовини', icon: '❧', desc: 'Відьма вільно пересувається по багнюці й отримує +12 захисту на болоті.' },
        { id: 'witch_cursed_fetish', classId: 'witch', tier: 2, name: 'Заговорений Оберіг', icon: '✦', desc: '+12 до Рішучості та +10 до макс. Втоми для частих заклять.' },
        { id: 'witch_puppet_master', classId: 'witch', tier: 3, name: 'Лялькарка', icon: '❖', desc: 'Одурманення триває 2 ходи й надає зачарованому ворогу +20% шкоди.' },
        { id: 'witch_rot_touch', classId: 'witch', tier: 3, name: 'Дотик Тління', icon: '†', desc: 'Одурманений ворог додатково отримує ефект крихкості.' },
        { id: 'witch_blood_brew', classId: 'witch', tier: 4, name: 'Відьомське Вариво', icon: '✧', desc: 'На початку кожного ходу відновлює 6 HP і знімає 6 втоми.' }
      ]
    },
    dhampir: {
      id: 'dhampir',
      className: 'Орден Мисливців — Срібна Кров',
      treeSubtitle: 'Винищення вампірів та нежиті, срібна сталь і холодний розум',
      icon: '☩',
      color: '#88c4f0',
      perks: [
        { id: 'dhampir_silver_oath', classId: 'dhampir', tier: 1, name: 'Срібна Клятва', icon: '‡', desc: '+25% шкоди проти вампірів, вовкулаків та нежиті усіма атаками.' },
        { id: 'dhampir_quick_bolt', classId: 'dhampir', tier: 1, name: 'Стрімкий Спуск', icon: '†', desc: '+8 до влучності Освяченим лезом та арбалетами.' },
        { id: 'dhampir_witch_hunter', classId: 'dhampir', tier: 2, name: 'Мисливець на Нечисть', icon: '✕', desc: 'Освячене лезо накладає німоту на 2 ходи й знімає магічні бафи.' },
        { id: 'dhampir_inquisitor_eye', classId: 'dhampir', tier: 2, name: 'Око Мисливця', icon: '◎', desc: 'Виявляє замаскованих ворогів (Лісовиків) і дає +8 захисту.' },
        { id: 'dhampir_iron_grip', classId: 'dhampir', tier: 3, name: 'Залізна Хватка', icon: '◆', desc: 'Залізний ланцюг діє на 4 гекси й завдає 10–15 прямої шкоди.' },
        { id: 'dhampir_stake_finisher', classId: 'dhampir', tier: 3, name: 'Осиковий Вирок', icon: '†', desc: '+20% урону по цілям із рівнем HP нижче 40%.' },
        { id: 'dhampir_cold_blood', classId: 'dhampir', tier: 4, name: 'Холодна Кров', icon: '✦', desc: 'Повний імунітет до паніки, чар, гіпнозу та кровотечі.' }
      ]
    },
    cursed_knight: {
      id: 'cursed_knight',
      className: 'Прокляті Лати — Клятвопорушник',
      treeSubtitle: 'Зросла з тілом жива броня, аура жаху та безсмертна лють',
      icon: '⚑',
      color: '#d9534f',
      perks: [
        { id: 'ck_living_plate', classId: 'cursed_knight', tier: 1, name: 'Жива Сталь', icon: '◈', desc: 'Кожне вбивство ремонтує +35 броні (замість +20) та лікує +8 HP.' },
        { id: 'ck_heavy_stride', classId: 'cursed_knight', tier: 1, name: 'Залізний Поступ', icon: '◈', desc: 'Штраф втоми від зрослої броні зменшується на 25%.' },
        { id: 'ck_terror_presence', classId: 'cursed_knight', tier: 2, name: 'Присутність Жаху', icon: '✧', desc: 'Аура Жаху діє на радіус 2 гекси й дає ворогам -8 до захисту.' },
        { id: 'ck_blood_iron', classId: 'cursed_knight', tier: 2, name: 'Криваве Загартування', icon: '◆', desc: '+18 макс. HP та +10 до Рішучості в ближньому бою.' },
        { id: 'ck_undying_wrath', classId: 'cursed_knight', tier: 3, name: 'Безсмертний Гнів', icon: '†', desc: 'Вбивство у стані Кровавого вибуху раз за бій воскрешає лицаря з 15 HP.' },
        { id: 'ck_dark_bastion', classId: 'cursed_knight', tier: 3, name: 'Оплот Темряви', icon: '♜', desc: '-12% вхідного урону від усіх ближніх атак.' },
        { id: 'ck_hellfire_blade', classId: 'cursed_knight', tier: 4, name: 'Пекельне Лезо', icon: '⚑', desc: 'Кожен удар підпалює ціль (блокує регенерацію) й завдає +15% шкоди по броні.' }
      ]
    },
    leshy: {
      id: 'leshy',
      className: 'Древня Пуща — Дух Лісовика',
      treeSubtitle: 'Жива кора, засідки з лісової тіні та кайдани коріння',
      icon: '❧',
      color: '#5eb868',
      perks: [
        { id: 'leshy_ironbark', classId: 'leshy', tier: 1, name: 'Залізна Кора', icon: '◈', desc: '+25 макс. HP та зменшує вразливість до сокир з 2x до 1.35x.' },
        { id: 'leshy_moss_skin', classId: 'leshy', tier: 1, name: 'Моховий Щит', icon: '❧', desc: '+10 до базового Захисту та стійкість до кровотечі.' },
        { id: 'leshy_deep_roots', classId: 'leshy', tier: 2, name: 'Глибоке Коріння', icon: '❧', desc: 'Коріння-пастки знерухомлюють на 2 ходи й завдають 8–12 шкоди.' },
        { id: 'leshy_thorn_bark', classId: 'leshy', tier: 2, name: 'Тернова Кора', icon: '❧', desc: 'Атакуючий упритул ворог зазнає у відповідь дрібної шкоди.' },
        { id: 'leshy_forest_ghost', classId: 'leshy', tier: 3, name: 'Привид Хащі', icon: '❧', desc: 'На лісових гексах +20 до захисту та +15% шансу криту.' },
        { id: 'leshy_strangler', classId: 'leshy', tier: 3, name: 'Стиск Чагарів', icon: '❧', desc: 'Коріння-пастки діють навіть на важких лицарів і знижують їхній захист.' },
        { id: 'leshy_nature_mend', classId: 'leshy', tier: 4, name: 'Соки Лісу', icon: '◆', desc: 'На лісових і трав\'яних гексах відновлює 8 HP на початку ходу.' }
      ]
    },
    plague_doctor: {
      id: 'plague_doctor',
      className: 'Чорна Алхімія — Чумний Лікар',
      treeSubtitle: 'Стимулятори сказу, отруйні хмари та польова хірургія',
      icon: '✧',
      color: '#58c98f',
      perks: [
        { id: 'pd_pure_serum', classId: 'plague_doctor', tier: 1, name: 'Очищена Сироватка', icon: '✧', desc: 'Ін\'єкція сказу зменшує відкат удвічі (+12 втоми, -4 HP).' },
        { id: 'pd_masked_resilience', classId: 'plague_doctor', tier: 1, name: 'Просочена Маска', icon: '◆', desc: 'Імунітет до власних чумних хмар і отрути.' },
        { id: 'pd_virulent_cloud', classId: 'plague_doctor', tier: 2, name: 'Чумна Хмара', icon: '◆', desc: 'Чумна бомба вражає цільовий гекс і всіх сусідніх ворогів у радіусі 1.' },
        { id: 'pd_potent_toxin', classId: 'plague_doctor', tier: 2, name: 'Їдка Кислота', icon: '✧', desc: 'Чумна отрута роз\'їдає броню та завдає на +3 більше шкоди за хід.' },
        { id: 'pd_master_surgeon', classId: 'plague_doctor', tier: 3, name: 'Майстер-Хірург', icon: '✚', desc: 'Польова хірургія також лікує +20 HP і знімає кровотечу й отруту.' },
        { id: 'pd_adrenaline_rush', classId: 'plague_doctor', tier: 3, name: 'Шприц Адреналіну', icon: '✦', desc: 'Ін\'єкція сказу додатково знімає паніку з союзника.' },
        { id: 'pd_alchemical_belt', classId: 'plague_doctor', tier: 4, name: 'Алхімічний Пояс', icon: '✧', desc: 'Усі активні навички Чумного Лікаря коштують на 1 AP менше (мін. 2).' }
      ]
    },
    ulfhednar: {
      id: 'ulfhednar',
      className: 'Шлях Вовка — Берсерк-Ульфхеднар',
      treeSubtitle: 'Бій без обладунків, бойовий клич і криваві крити на межі смерті',
      icon: '†',
      color: '#e69848',
      perks: [
        { id: 'ulf_wolf_skin', classId: 'ulfhednar', tier: 1, name: 'Вовча Шкура', icon: '♞', desc: 'Без важкої броні отримує додатково +12 ухилення та +15 ініціативи.' },
        { id: 'ulf_wild_rush', classId: 'ulfhednar', tier: 1, name: 'Натиск Півночі', icon: '✧', desc: '+10 до влучності після переміщення в поточному ході.' },
        { id: 'ulf_blood_rage', classId: 'ulfhednar', tier: 2, name: 'Шалена Кров', icon: '✦', desc: 'Подвоює бонус шансу криту від втраченого здоров\'я (до +65%).' },
        { id: 'ulf_pain_fuel', classId: 'ulfhednar', tier: 2, name: 'Біль Гартує', icon: '◆', desc: 'Нижче 50% HP боєць отримує +12% зменшення вхідної шкоди.' },
        { id: 'ulf_howl_north', classId: 'ulfhednar', tier: 3, name: 'Рев Півночі', icon: '⚑', desc: 'Бойовий клич також надає союзникам поруч +15% шкоди на 2 ходи.' },
        { id: 'ulf_beast_heart', classId: 'ulfhednar', tier: 3, name: 'Серце Берсерка', icon: '◆', desc: '+18 макс. HP та +12 макс. Втоми.' },
        { id: 'ulf_unbreakable', classId: 'ulfhednar', tier: 4, name: 'Незламна Лють', icon: '✦', desc: 'Імунітет до оглушення й паніки, коли HP нижче 60%.' }
      ]
    }
  };

  var SPECIAL_PERKS = {};
  Object.keys(SPECIAL_PERK_TREES).forEach(function (cid) {
    SPECIAL_PERK_TREES[cid].perks.forEach(function (pk) {
      SPECIAL_PERKS[pk.id] = pk;
    });
  });

  var CAMPAIGN_ORIGINS = {
    noble: {
      id: 'noble',
      name: 'Безземельний Аристократ',
      subtitle: 'Класика • Шлях повернення престолу',
      icon: '♛',
      color: '#d4af37',
      baseType: 'castle',
      baseName: 'Родовий Замок',
      startGold: 1500,
      startFood: 210,
      lore: 'Останній нащадок опального дому, що втратив землі під час придворних чвар. З родовим гербом, щедрою скарбницею, добрим іменем при дворах та вірними стражниками ви прагнете повернути замок і корону.',
      pros: ['1500 золота, +12 репутації серед феодалів і родовий герб на старті', 'Надійний старт (Шляхтич у ламелярі й наніснику + 2 екіпіровані стражники)', 'Безпечний доступ до всіх міст і класичний Родовий Замок'],
      cons: ['Немає стартових надприродних здібностей або бонусу до контрактів'],
      previewUnits: [
        { role: 'Шляхтич-засновник', isLord: true, equipment: { weapon: 'arming_sword', shield: 'buckler', armor: 'leather_lamellar', helmet: 'iron_nasal_helm' } },
        { role: 'Вірний стражник', equipment: { weapon: 'arming_sword', shield: 'kite_shield', armor: 'chainmail', helmet: 'kettle_helm' } },
        { role: 'Списоносець', equipment: { weapon: 'militia_spear', shield: 'buckler', armor: 'padded_surcoat', helmet: 'padded_cap' } }
      ]
    },
    deserters: {
      id: 'deserters',
      name: 'Група Дезертирів',
      subtitle: '«Зраджені Прапори» • Братство ветеранів',
      icon: '‡',
      color: '#b87638',
      baseType: 'mercenary_camp',
      baseName: 'Укріплений Табір Вільних Мечів',
      startGold: 1250,
      startFood: 185,
      lore: 'Ваш лорд програв криваву битву, втік першим і кинув свій авангард напризволяще. Троє загартованих побратимів прорвали оточення і поклялися більше ніколи не служити панам задарма.',
      pros: ['3 досвідчені ветерани 3-го рівня з якісною зброєю та бронею', 'Статус Побратимів між усіма трьома зі старту (+50% сили з перком «Братство по зброї»)', '+20% оплати за всі контракти найманців; Таверна в таборі дає дохід і дешевий найм'],
      cons: ['-40 стосунків та кровна ворожнеча з колишнім лордом (полювання карателів)', 'Скромна казна (1250 зол.) і висока платня за утримання ветеранів'],
      previewUnits: [
        { role: 'Мечник-ветеран (3 рів.)', isLord: true, equipment: { weapon: 'arming_sword', shield: 'kite_shield', armor: 'chainmail', helmet: 'kettle_helm' } },
        { role: 'Списоносець (3 рів.)', equipment: { weapon: 'war_spear', armor: 'chainmail', helmet: 'kettle_helm' } },
        { role: 'Арбалетник (3 рів.)', equipment: { weapon: 'light_crossbow', armor: 'gambeson', helmet: 'padded_cap' } }
      ]
    },
    necromancer: {
      id: 'necromancer',
      name: 'Син Культиста / Некромант',
      subtitle: '«Попіл Ковену» • Армія мертвих',
      icon: '†',
      color: '#9b6ee6',
      baseType: 'necropolis',
      baseName: 'Прокляте Кладовище / Некрополь',
      startGold: 720,
      startFood: 150,
      lore: 'Королівська інквізиція спалила ваш таємний культ. Ви вціліли, викравши заборонений гримуар, і тепер підняті з могил воїни та павший лицар стануть вашою армією помсти.',
      pros: ['Головний герой-Некромант (2 рів.) + 4 мерці (Зомбі-лучник, 2 Зомбі-мечники, Павший Лицар-Зомбі)', 'Макс. активний загін збільшено з 10 до 14 бійців (+6 слотів у резерві), зомбі не потребують їжі та платні', 'Некрополь з Кістяною кузнею та Ямою плоті для зшивання сильних зомбі'],
      cons: ['Міста ворожі за замовчуванням — потрібен Плащ-маскування або чорний ринок'],
      previewUnits: [
        { role: 'Некромант (2 рів.)', isLord: true, specialClass: 'necromancer', isNecromancer: true, equipment: { weapon: 'rondel_dagger', armor: 'gambeson' } },
        { role: 'Павший Лицар-Зомбі', isZombie: true, specialClass: 'zombie', isUndead: true, equipment: { weapon: 'greatsword', armor: 'half_plate', helmet: 'great_helm' } },
        { role: 'Зомбі-лучник', isZombie: true, specialClass: 'zombie', isUndead: true, equipment: { weapon: 'short_bow', armor: 'gambeson' } }
      ]
    },
    vampire: {
      id: 'vampire',
      name: 'Новообернений Вампір',
      subtitle: '«Спрага Ночі» • Клан та тіні',
      icon: '◆',
      color: '#d9384e',
      baseType: 'crimson_manor',
      baseName: 'Приховане Лігво / Багряний Маєток',
      startGold: 780,
      startFood: 0,
      startBlood: 220,
      lore: 'Вас пограбували й залишили помирати на лісовій дорозі. Древній вампір дарував вам темну кров в обмін на вічну службу — але тепер ви самі полюєте в темряві з вірними рабами крові.',
      pros: ['Головний герой-Вампір (2 рів.) + Новообернений Вампір + 2 віддані Раби Крові (не тікають із бою)', 'Кров добувається укусами в бою, нічним полюванням у Таборі [C] (+2..6/д), на Східному ринку й у Темниці', '+6 Інтриги в Таємній Раді (Гіпноз лордів)'],
      cons: ['Денне сонце виснажує та обпікає вампірів; без запасу Крові загін слабшає'],
      previewUnits: [
        { role: 'Владика-Вампір (2 рів.)', isLord: true, specialClass: 'vampire', curse: 'vampire', isVampire: true, equipment: { weapon: 'arming_sword', armor: 'gambeson' } },
        { role: 'Новообернений Вампір', specialClass: 'vampire', curse: 'vampire', isVampire: true, equipment: { weapon: 'rondel_dagger', armor: 'gambeson' } },
        { role: 'Раб Крові', isThrall: true, equipment: { weapon: 'rusty_sword', shield: 'buckler', armor: 'gambeson' } }
      ]
    },
    werewolf: {
      id: 'werewolf',
      name: 'Зграя Вовкулак',
      subtitle: '«Діти Повного Місяця» • Древнє Капище',
      icon: '♞',
      color: '#e07b38',
      baseType: 'wolf_sanctuary',
      baseName: 'Древнє Капище в Хащах',
      startGold: 820,
      startFood: 180,
      lore: 'Прокляття звіриної крові передалося вашому роду в лісовій глушині. Ви балансуєте між людською подобою та звірячою люттю, полюючи на ворогів та дикого звіра під срібним місяцем.',
      pros: ['Герой-Вовкулака + Побратим-Вовкулака + 2 лісові мисливці зі старту', '+35% швидкості по лісах і горах на глобальній карті + вільне полювання на диких звірів без контрактів', 'Древнє Капище в Хащах із тотемами мутацій та захистом від Інквізиції'],
      cons: ['Ризик втрати контролю в звіриній люті та жорстке обмеження зграї (макс. 3 вовкулаки)'],
      previewUnits: [
        { role: 'Вожак-Вовкулака', isLord: true, specialClass: 'werewolf', curse: 'werewolf', isWerewolf: true, werewolfBeastMode: true, equipment: { weapon: 'war_axe', armor: 'gambeson' } },
        { role: 'Побратим-Вовкулака', specialClass: 'werewolf', curse: 'werewolf', isWerewolf: true, equipment: { weapon: 'war_axe', armor: 'gambeson' } },
        { role: 'Лісовий мисливець', equipment: { weapon: 'short_bow', armor: 'gambeson', helmet: 'padded_cap' } }
      ]
    },
    witch: {
      id: 'witch',
      name: 'Ковен Трясовини',
      subtitle: '«Відьомське вариво» • Болотна відьма та духи багна',
      icon: '✧',
      color: '#b868e8',
      baseType: 'swamp_hut',
      baseName: 'Хатина на Курячих Лапах / Серце Трясовини',
      startGold: 800,
      startFood: 160,
      startWitchBrew: 3,
      lore: 'Інквізиція випалила ваше рідне село, звинувативши матір у пошесті. Втікши у Чорні трясовини, ви уклали угоду з духами гнилі й опанували заборонену магію крові та багна.',
      pros: ['Болотна Відьма (2 рів.) + 2 Болотні послушники зі списами й сітками + Приручений Упир (0 платні)', 'Ігнорує штрафи швидкості на болотах і весняній багнюці; кнопка «Відьомське вариво» з трофеїв монстрів', 'Мирні взаємодії з Чорними трясовинами та найм відьом; Котли Зіллєваріння у базі'],
      cons: ['Села ставляться з підозрою (ціни в селах +15%)'],
      previewUnits: [
        { role: 'Болотна Відьма (2 рів.)', isLord: true, specialClass: 'witch', isWitch: true, equipment: { weapon: 'wood_axe', armor: 'gambeson' } },
        { role: 'Болотний послушник', equipment: { weapon: 'militia_spear', armor: 'gambeson', bag1: 'throwing_net' } },
        { role: 'Приручений Упир', isZombie: true, specialClass: 'zombie', isUndead: true, equipment: { weapon: 'rusty_sword' } }
      ]
    },
    dhampir: {
      id: 'dhampir',
      name: 'Орден Срібної Крові',
      subtitle: '«Мисливець на нечисть» • Срібло та Світанок',
      icon: '☩',
      color: '#88c4f0',
      baseType: 'dawn_bastion',
      baseName: 'Фортеця Ордену / Бастіон Світанку',
      startGold: 1200,
      startFood: 190,
      lore: 'Ваша мати померла при пологах після укусу вищого вампіра. Народжений на межі двох світів, ви знаєте кожну слабкість нічних потвор і гартувалися в Ордені Мисливців.',
      pros: ['Дампір (2 рів.) зі Срібним мечем та арбалетом + 2 Арбалетники-інквізитори зі срібними болтами', 'Мисливське чуття відкриває прокляті лігва в радіусі 25 тайлів; +30% нагороди за контракти на нечисть і монстрів', 'Інквізиція ніколи не атакує загін; Срібна Майстерня (-35% на срібну зброю) та Релікварій Святих'],
      cons: ['Не має вампірської регенерації або некромантії — покладається на срібло й дисципліну'],
      previewUnits: [
        { role: 'Дампір-Мисливець (2 рів.)', isLord: true, specialClass: 'dhampir', equipment: { weapon: 'silver_sword', armor: 'leather_lamellar' } },
        { role: 'Арбалетник-інквізитор', equipment: { weapon: 'silver_crossbow', armor: 'gambeson' } }
      ]
    },
    cursed_knight: {
      id: 'cursed_knight',
      name: 'Прокляті Лати',
      subtitle: '«Клятвопорушник» • Жива сталь та Голод Битви',
      icon: '⚑',
      color: '#d9534f',
      baseType: 'black_citadel',
      baseName: 'Чорна Цитадель / Руїни Зради',
      startGold: 1200,
      startFood: 180,
      lore: 'Ви зрадили короля у вирішальній битві, а вмираючи на горі трупів, почули шепіт із безодні. Проклята сталь вросла у вашу плоть і живиться лише чужою смертю.',
      pros: ['Проклятий Лицар 3-го рівня у врослих латах з дворучником + 2 Знедолені латники', 'Броня ремонтується вбивствами без золота; слабкі вороги тікають або здаються до бою від жаху', 'Арена Кривавих Жертв: страта полоненого лорда назавжди підсилює Лицаря'],
      cons: ['-50 відносин і кровна ворожнеча з Королем; без бою понад 7 днів лати пожирають макс. HP'],
      previewUnits: [
        { role: 'Проклятий Лицар (3 рів.)', isLord: true, specialClass: 'cursed_knight', armorLocked: true, equipment: { weapon: 'greatsword', armor: 'half_plate', helmet: 'great_helm' } },
        { role: 'Знедолений латник', equipment: { weapon: 'arming_sword', shield: 'kite_shield', armor: 'chainmail' } }
      ]
    },
    leshy: {
      id: 'leshy',
      name: 'Древня Пуща',
      subtitle: '«Дух Лісу» • Прихований в хащі та живі гаї',
      icon: '❧',
      color: '#5eb868',
      baseType: 'sacred_grove',
      baseName: 'Серцевічне Древо / Священний Гай',
      startGold: 780,
      startFood: 260,
      lore: 'Сокири людей дедалі глибше вгризаються у вікові дуби. Ви — пробуджений дух прадавнього лісу з кори, коріння та каменю, що вийшов повернути землю дикій природі.',
      pros: ['Лісовик (2 рів.) + 2 Лісові лучники-язичники + приручений Лютововк у строю (0 платні)', 'Невидимість у лісах на місці для засідок, 0 витрат їжі в лісовому таборі та 260 провіанту', 'Пробудження Священних Гаїв у лісах замість міських майстерень (+28 зол. і +12 їжі/тиж.)'],
      cons: ['Не можна купувати майстерні у людських містах; помірне стартове золото (780)'],
      previewUnits: [
        { role: 'Лісовик-Дух (2 рів.)', isLord: true, specialClass: 'leshy', equipment: { weapon: 'war_spear' } },
        { role: 'Лісовий звіролов', equipment: { weapon: 'short_bow', armor: 'leather_lamellar' } },
        { role: 'Лютововк', isBeast: true, beastKind: 'wolf', equipment: { weapon: 'dire_wolf_fangs' } }
      ]
    },
    plague_doctor: {
      id: 'plague_doctor',
      name: 'Чорна Алхімія',
      subtitle: '«Чумний Лікар» • Віварій, отрути й мутагени',
      icon: '✧',
      color: '#58c98f',
      baseType: 'plague_tower',
      baseName: 'Таємна Лабораторія / Чумна Вежа',
      startGold: 1400,
      startFood: 170,
      lore: 'Академія вигнала вас за розтини живих заражених та експерименти з мутагенами. Сховавши обличчя за дзьобатою маскою, ви перетворили війну на велику лабораторію.',
      pros: ['Чумний Лікар (2 рів.) + 2 Піддослідних громили (+HP) + Асистент-апотекарій та 1400 зол.', 'Усі бойові витратники коштують -50% і мають +25% ефективності; травми лікуються у 3 рази швидше й дешевше', 'Віварій захоплює монстрів після боїв для видобутку постійних мутагенів + Алхімічний Цех'],
      cons: ['Піддослідні громили повільні, а експерименти потребують бойових трофеїв і полонених тварюк'],
      previewUnits: [
        { role: 'Чумний Лікар (2 рів.)', isLord: true, specialClass: 'plague_doctor', equipment: { weapon: 'assassin_dagger', armor: 'gambeson' } },
        { role: 'Піддослідний громила', equipment: { weapon: 'war_hammer', armor: 'gambeson' } },
        { role: 'Апотекарій', equipment: { weapon: 'rusty_sword', armor: 'gambeson', bag1: 'fire_pot' } }
      ]
    },
    ulfhednar: {
      id: 'ulfhednar',
      name: 'Шлях Вовка',
      subtitle: '«Берсерк Півночі» • Без броні й зимових штрафів',
      icon: '†',
      color: '#e69848',
      baseType: 'longhouse',
      baseName: 'Довгий Дім / Зала Воїнів (Мідгард-холл)',
      startGold: 900,
      startFood: 190,
      startMead: 4,
      lore: 'На крижаній Півночі виживають лише ті, хто виє голосніше за завірюху. Відкинувши важке залізо боягузів, ви йдете на Південь у вовчій шкурі за славою та гідною січею.',
      pros: ['Ульфхеднар (2 рів.) у вовчій шкурі + 2 Північні нальотчики та запас медовухи (високий настрій)', 'Повний імунітет усього загону до зимових штрафів швидкості та втоми; без страху перед чисельною перевагою ворога', 'Довгий Дім із Вогнищем Скальдів (+Мораль) та -25% ціни найму'],
      cons: ['Якщо одягнути на Ульфхеднара важкі лати — усі класові бонуси спритності, криту й ухилення зникають'],
      previewUnits: [
        { role: 'Берсерк-Ульфхеднар (2 рів.)', isLord: true, specialClass: 'ulfhednar', equipment: { weapon: 'greataxe' } },
        { role: 'Північний нальотчик', equipment: { weapon: 'war_axe', shield: 'buckler', armor: 'gambeson' } }
      ]
    }
  };

  function ceAcc(name) {
    return (DG.Utils && DG.Utils.declineNameAcc) ? DG.Utils.declineNameAcc(name) : (name || 'боєць');
  }
  function ceGen(name) {
    return (DG.Utils && DG.Utils.declineNameGen) ? DG.Utils.declineNameGen(name) : (name || 'боєць');
  }
  function ceDat(name) {
    return (DG.Utils && DG.Utils.declineNameDat) ? DG.Utils.declineNameDat(name) : (name || 'боєць');
  }
  function ceIsLivingHuman(f) {
    if (!f) return false;
    if (f.isZombie || f.isUndead || f.isWolf || f.isAnimal || f.isSlave || f.isThrall) return false;
    if (f.curse === 'vampire' || f.curse === 'werewolf') return false;
    if (f.specialClass === 'vampire' || f.specialClass === 'werewolf' || f.specialClass === 'leshy' || f.specialClass === 'cursed_knight') return false;
    return true;
  }
  function ceIsVampire(f) {
    return Boolean(f && (f.curse === 'vampire' || f.specialClass === 'vampire'));
  }
  function ceIsWerewolf(f) {
    return Boolean(f && (f.curse === 'werewolf' || f.specialClass === 'werewolf' || f.specialClass === 'ulfhednar'));
  }
  function ceRoster(state) {
    return (state && Array.isArray(state.roster)) ? state.roster : [];
  }
  function ceGetTile(state, dx, dy) {
    if (!state || !state.world || !state.party) return 'PLAINS';
    var w = state.world;
    var x = Math.max(0, Math.min((w.width || 200) - 1, Math.round((state.party.tileX || 0) + (dx || 0))));
    var y = Math.max(0, Math.min((w.height || 200) - 1, Math.round((state.party.tileY || 0) + (dy || 0))));
    if (DG.World && typeof DG.World.getTile === 'function') return DG.World.getTile(w, x, y);
    if (typeof w.tileCodes === 'string') {
      var code = w.tileCodes.charAt(y * (w.width || 200) + x);
      return CODE_TO_TILE[code] || 'PLAINS';
    }
    return 'PLAINS';
  }
  function ceNearTerrain(state, tileName, radius) {
    var r = radius || 2;
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        if (ceGetTile(state, dx, dy) === tileName) return true;
      }
    }
    return false;
  }
  function ceIsNight(state) {
    if (!state) return false;
    if (state.world && state.world.isNight) return true;
    if (DG.World && typeof DG.World.getDayPhaseInfo === 'function') {
      return Boolean(DG.World.getDayPhaseInfo(state).isNight);
    }
    return false;
  }
  function ceGetSeason(state) {
    if (DG.Utils && DG.Utils.getSeasonId && state && state.date) return DG.Utils.getSeasonId(state.date.month);
    var m = (state && state.date && state.date.month) || 4;
    if (m === 12 || m <= 2) return 'winter';
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    return 'autumn';
  }
  function ceNearestVillage(state, maxDist) {
    if (!state || !state.world || !Array.isArray(state.world.pois) || !state.party) return null;
    var best = null;
    var bestD = (maxDist || 12) + 0.001;
    for (var i = 0; i < state.world.pois.length; i++) {
      var p = state.world.pois[i];
      if (!p || p.type !== 'village') continue;
      var d = Math.hypot((p.x || 0) - (state.party.tileX || 0), (p.y || 0) - (state.party.tileY || 0));
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  function ceIsOnRoad(state) {
    var t = ceGetTile(state, 0, 0);
    return t === 'ROAD' || t === 'STONE_ROAD' || t === 'BRIDGE';
  }
  function ceGiveItem(state, itemId) {
    if (!state) return false;
    if (!Array.isArray(state.armory)) state.armory = [];
    var it = ITEMS[itemId];
    if (it && it.slot === 'consumable') {
      var list = ceRoster(state);
      for (var i = 0; i < list.length; i++) {
        var f = list[i];
        if (!f.equipment) f.equipment = {};
        var slots = ['bag1', 'bag2', 'bag3', 'bag4'];
        for (var s = 0; s < slots.length; s++) {
          if (!f.equipment[slots[s]]) {
            f.equipment[slots[s]] = itemId;
            return true;
          }
        }
      }
    }
    if (state.armory.length < 48) {
      state.armory.push(itemId);
      return true;
    }
    return false;
  }
  function ceCountItem(state, itemId) {
    var count = 0;
    if (state && Array.isArray(state.armory)) {
      for (var i = 0; i < state.armory.length; i++) {
        if (state.armory[i] === itemId) count += 1;
      }
    }
    var list = ceRoster(state);
    for (var r = 0; r < list.length; r++) {
      var eq = list[r] && list[r].equipment;
      if (!eq) continue;
      ['bag1', 'bag2', 'bag3', 'bag4'].forEach(function (sl) {
        if (eq[sl] === itemId) count += 1;
      });
    }
    return count;
  }
  function ceConsumeItems(state, itemId, qty) {
    var need = qty || 1;
    if (ceCountItem(state, itemId) < need) return false;
    if (Array.isArray(state.armory)) {
      for (var i = state.armory.length - 1; i >= 0 && need > 0; i--) {
        if (state.armory[i] === itemId) {
          state.armory.splice(i, 1);
          need -= 1;
        }
      }
    }
    var list = ceRoster(state);
    for (var r = 0; r < list.length && need > 0; r++) {
      var eq = list[r] && list[r].equipment;
      if (!eq) continue;
      var slots = ['bag1', 'bag2', 'bag3', 'bag4'];
      for (var s = 0; s < slots.length && need > 0; s++) {
        if (eq[slots[s]] === itemId) {
          delete eq[slots[s]];
          need -= 1;
        }
      }
    }
    return need === 0;
  }
  function ceAddCampStat(fighter, key, delta) {
    if (!fighter) return;
    if (!fighter.campStatBonuses || typeof fighter.campStatBonuses !== 'object') {
      fighter.campStatBonuses = { melee: 0, ranged: 0, def: 0, resolve: 0, hp: 0, init: 0 };
    }
    fighter.campStatBonuses[key] = (fighter.campStatBonuses[key] || 0) + delta;
  }
  function ceLord(state) {
    return (state && state.characters && state.dynasty) ? state.characters[state.dynasty.currentLordId] : null;
  }
  function ceRandPick(arr, rng) {
    if (!arr || !arr.length) return null;
    var r = rng || Math.random;
    return arr[Math.floor(r() * arr.length) % arr.length];
  }
  function ceEnsureCampBuffs(state) {
    if (!state.campBuffs || typeof state.campBuffs !== 'object') state.campBuffs = {};
    return state.campBuffs;
  }
  function ceHealAll(state, amount) {
    ceRoster(state).forEach(function (f) {
      if (!f) return;
      var mx = f.maxHp || 70;
      f.hp = Math.min(mx, (f.hp || mx) + amount);
    });
    var l = ceLord(state);
    if (l) l.health = Math.min(l.maxHealth || 80, (l.health || 60) + amount);
  }
  function ceFindUnrevealedDarkPoi(state) {
    if (!state || !state.world || !Array.isArray(state.world.pois)) return null;
    var px = (state.party && state.party.tileX) || 100;
    var py = (state.party && state.party.tileY) || 100;
    var darkTypes = ['ruins', 'lair', 'graveyard', 'crimson_crypt', 'black_mire', 'wolf_shrine', 'bandit_camp', 'orc_camp'];
    var best = null;
    var bestD = 99999;
    for (var i = 0; i < state.world.pois.length; i++) {
      var p = state.world.pois[i];
      if (!p || darkTypes.indexOf(p.type) === -1) continue;
      var d = Math.hypot((p.x || 0) - px, (p.y || 0) - py);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  function ceFindDynastyChild(state) {
    if (!state || !state.characters) return null;
    var ids = Object.keys(state.characters);
    for (var i = 0; i < ids.length; i++) {
      var ch = state.characters[ids[i]];
      if (ch && ch.alive !== false && typeof ch.age === 'number' && ch.age >= 6 && ch.age <= 16) return ch;
    }
    return null;
  }

  var CAMP_EVENTS = [
    // === КАТЕГОРІЯ А: Надприродне та Темна Кров (6 подій) ===
    {
      id: 'camp_vampire_thirst',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 12,
      cooldownDays: 90,
      condition: function (state) {
        var list = ceRoster(state);
        return list.some(ceIsVampire) && list.some(ceIsLivingHuman);
      },
      title: 'Спрага вночі',
      text: 'Вартовий застав упиря біля намету пораненого бійця з осклілими очима.',
      build: function (state, rng) {
        var list = ceRoster(state);
        var vamp = ceRandPick(list.filter(ceIsVampire), rng);
        var human = ceRandPick(list.filter(ceIsLivingHuman), rng);
        var hasCaptive = Array.isArray(state.captives) && state.captives.length > 0;
        var choices = [
          {
            label: 'Дозволити випити трохи крові (' + vamp.name + ' +мораль, ' + human.name + ' отримує «Слабкість» на 3 дні)',
            apply: function (s) {
              human.weaknessDays = Math.max(human.weaknessDays || 0, 3);
              if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 3, 'Спрага вночі');
              return { message: vamp.name + ' тамував голод. ' + human.name + ' ослаб на 3 дні, зате нічний хижак спокійний.' };
            }
          },
          {
            label: 'Прикувати вампіра до воза на ніч (-мораль вампіра, +мораль загону)',
            apply: function (s) {
              vamp.weaknessDays = Math.max(vamp.weaknessDays || 0, 1);
              if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 4, 'Справедлива варта');
              return { message: ceAcc(vamp.name) + ' прикували до воза до світанку — бійці зітхнули з полегшенням (+4 моралі).' };
            }
          }
        ];
        if (hasCaptive) {
          choices.push({
            label: 'Віддати на розтерзання полоненого з обозу (втрата 1 бранця, +6 моралі)',
            apply: function (s) {
              var cap = s.captives.shift();
              if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 6, 'Кривава жертва');
              return { message: 'Полоненого ' + ceAcc(cap ? cap.name : 'невільника') + ' кинули у темряву намету. ' + vamp.name + ' наситився (+6 моралі).' };
            }
          });
        }
        return {
          id: 'camp_vampire_thirst',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Спрага вночі',
          desc: 'Вартовий застав ' + ceAcc(vamp.name) + ' біля намету пораненого ' + ceGen(human.name) + ' з осклілими очима.',
          fighterAId: vamp.id, fighterBId: human.id,
          fighterAName: vamp.name, fighterBName: human.name,
          choices: choices
        };
      }
    },
    {
      id: 'camp_werewolf_howl',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 12,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(ceIsWerewolf) && (ceIsNight(state) || ceGetTile(state, 0, 0) === 'FOREST');
      },
      title: 'Нічний вий на місяць',
      text: 'Вовкулака роздер волячу тушу в обозі й гарчить на кожного, хто підходить.',
      build: function (state, rng) {
        var ww = ceRandPick(ceRoster(state).filter(ceIsWerewolf), rng);
        return {
          id: 'camp_werewolf_howl',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Нічний вий на місяць',
          desc: ww.name + ' роздер волячу тушу в обозі й гарчить на кожного, хто підходить.',
          fighterAId: ww.id, fighterAName: ww.name,
          choices: [
            {
              label: 'Кинути йому сирого м\'яса (-15 їжі, +мораль загону)',
              foodCost: 15,
              apply: function (s) {
                s.resources.food = Math.max(0, (s.resources.food || 0) - 15);
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 4, 'Звір нагодований');
                return { message: ceDat(ww.name) + ' кинули шмат м\'яса — звір втихомирився біля багаття.' };
              }
            },
            {
              label: 'Заспокоїти силою волі капітана (перевірка Рішучості: +XP або легка травма)',
              apply: function (s) {
                var lord = ceLord(s);
                var eff = (DG.Dynasty && DG.Dynasty.getEffectiveStats && lord) ? DG.Dynasty.getEffectiveStats(lord) : { leadership: 5 };
                var chance = Math.min(0.9, 0.42 + (eff.leadership || 5) * 0.05);
                if (Math.random() < chance) {
                  if (DG.Roster && DG.Roster.grantXpAndLevelUp) DG.Roster.grantXpAndLevelUp(s, ww, 55);
                  if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 3, 'Воля капітана');
                  return { message: 'Ваша непохитна воля приборкала звіра в ' + ceGen(ww.name) + ' (+55 XP, +3 моралі)!' };
                }
                if (lord) lord.health = Math.max(10, (lord.health || 60) - 10);
                var lordF = ceRoster(s).find(function (f) { return f.isLord; });
                if (lordF) lordF.hp = Math.max(10, (lordF.hp || 60) - 10);
                return { message: ceAcc(ww.name) + ' не вдалося стримати одразу — пазурі зачепили капітана (-10 HP).' };
              }
            },
            {
              label: 'Відправити пополювати в ліс до ранку (+20 їжі, ' + ww.name + ' пропускає наступний бій)',
              apply: function (s) {
                if (DG.World && DG.World.addFood) DG.World.addFood(s, 20);
                else s.resources.food = (s.resources.food || 0) + 20;
                ceEnsureCampBuffs(s).skipNextBattleFighterId = ww.id;
                return { message: ww.name + ' повернувся на світанку з дичиною (+20 їжі), але знесилений пропустить наступну сутичку.' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_formalin_smell',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return f && (f.specialClass === 'necromancer' || f.specialClass === 'plague_doctor'); });
      },
      title: 'Запах формаліну',
      text: 'Бійці скаржаться, що чорнокнижник варить щось у казані, де зазвичай готують юшку.',
      build: function (state, rng) {
        var nec = ceRandPick(ceRoster(state).filter(function (f) {
          return f && (f.specialClass === 'necromancer' || f.specialClass === 'plague_doctor');
        }), rng);
        return {
          id: 'camp_formalin_smell',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Запах формаліну',
          desc: 'Бійці скаржаться, що ' + nec.name + ' варить щось у казані, де зазвичай готують юшку.',
          fighterAId: nec.id, fighterAName: nec.name,
          choices: [
            {
              label: 'Змусити вилити вариво (+мораль загону, -мораль майстра)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 3, 'Чистий казан');
                return { message: ceAcc(nec.name) + ' змусили вилити смердюче вариво в канаву (+3 моралі загону).' };
              }
            },
            {
              label: 'Викупити окремий казан (-40 золота, отримуєте 1 бойове зілля)',
              goldCost: 40,
              apply: function (s) {
                s.resources.gold -= 40;
                ceGiveItem(s, 'alchemical_stim');
                return { message: 'Майстер отримав власний мідний казан і передав вам Алхімічний стимулятор!' };
              }
            },
            {
              label: 'Підтримати експеримент (50% мутаген і сила або отруєння 2 бійців)',
              apply: function (s) {
                if (Math.random() < 0.5) {
                  ceGiveItem(s, 'witch_elixir');
                  ceAddCampStat(nec, 'resolve', 2);
                  return { message: 'Дослід вдався! Отримано Відьомський еліксир, а ' + nec.name + ' здобув +2 Рішучості!' };
                }
                var targets = ceRoster(s).filter(ceIsLivingHuman).slice(0, 2);
                targets.forEach(function (t) {
                  t.stomachSicknessDays = 3;
                  t.hp = Math.max(8, (t.hp || 50) - 8);
                });
                return { message: 'Випари розійшлися табором: двоє найманців підхопили хворобу шлунка на 3 дні (-8 HP).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_whispering_roots',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return f && f.specialClass === 'leshy'; }) && ceGetTile(state, 0, 0) === 'FOREST';
      },
      title: 'Шепіт коріння',
      text: 'Лісовик вріс корінням у землю посеред табору і відмовляється йти далі, доки не вщухне вітер.',
      build: function (state, rng) {
        var leshy = ceRandPick(ceRoster(state).filter(function (f) { return f && f.specialClass === 'leshy'; }), rng);
        return {
          id: 'camp_whispering_roots',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Шепіт коріння',
          desc: leshy.name + ' вріс корінням у землю посеред табору і відмовляється йти далі, доки не вщухне вітер.',
          fighterAId: leshy.id, fighterAName: leshy.name,
          choices: [
            {
              label: 'Полити його водою зі срібної фляги (+20% швидкості загону на 2 дні)',
              apply: function (s) {
                ceEnsureCampBuffs(s).speedBoostDays = 2;
                return { message: 'Коріння відпустило землю, а ' + leshy.name + ' веде загін таємними стежками (+20% швидкості на 2 дні)!' };
              }
            },
            {
              label: 'Дати відпочити пів дня (+12 HP всьому загону, втрата 6 годин)',
              apply: function (s) {
                ceHealAll(s, 12);
                if (DG.World && DG.World.advanceHours) DG.World.advanceHours(s, 6);
                return { message: 'Ліс заспокоїв рани воїнів (+12 HP усім, минуло 6 годин).' };
              }
            },
            {
              label: 'Зрубати зайві гілки сокирою (-мораль, +2 трофейних матеріали)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -4, 'Образа лісу');
                if (DG.Stronghold && DG.Stronghold.addTrophy) DG.Stronghold.addTrophy(s, 'cursed_bone', 2);
                s.resources.gold = (s.resources.gold || 0) + 25;
                return { message: 'Гілля зрубано для табору (+25 зол. вартості деревини), та ' + leshy.name + ' похмурнів (-4 моралі).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_cursed_armor_scream',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return f && (f.specialClass === 'cursed_knight' || f.specialClass === 'dhampir'); });
      },
      title: 'Крик проклятих лат',
      text: 'Вночі обладунки лицаря почали скреготати так голосно, що ніхто в таборі не зімкнув очей.',
      build: function (state, rng) {
        var ck = ceRandPick(ceRoster(state).filter(function (f) {
          return f && (f.specialClass === 'cursed_knight' || f.specialClass === 'dhampir');
        }), rng);
        var chaplain = ceRoster(state).find(function (f) {
          return f && f.background && f.background.id === 'monk';
        }) || (state.council && state.council.members && state.council.members.maester);
        var choices = [
          {
            label: 'Провести кривавий ритуал (' + ck.name + ' втрачає 10 HP, броня ремонтується на +25%)',
            apply: function (s) {
              ck.hp = Math.max(8, (ck.hp || 60) - 10);
              var armKey = ck.equipment && ck.equipment.armor;
              var armDef = armKey ? ITEMS[armKey] : null;
              if (armDef && armDef.armorMax) {
                ck.armorDurability = Math.min(armDef.armorMax, (ck.armorDurability != null ? ck.armorDurability : armDef.armorMax) + Math.round(armDef.armorMax * 0.25));
              }
              return { message: 'Кров наситила прокляту сталь — лати зцілилися на +25%, хоч ' + ck.name + ' втратив 10 HP.' };
            }
          },
          {
            label: 'Залишити табір без сну (увесь загін +15 стартової втоми у наступному бою)',
            apply: function (s) {
              ceEnsureCampBuffs(s).nextBattleStartFatigue = 15;
              return { message: 'Ніхто не заснув до ранку — у наступному бою бійці почнуть із +15 Втоми.' };
            }
          }
        ];
        if (chaplain) {
          choices.push({
            label: 'Зачитати молитву (' + (chaplain.name || 'Капелан') + ' знімає прокляття без шкоди)',
            apply: function (s) {
              if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 4, 'Молитва спокою');
              return { message: (chaplain.name || 'Капелан') + ' заспокоїв скрегіт сталі давньою молитвою (+4 моралі).' };
            }
          });
        }
        return {
          id: 'camp_cursed_armor_scream',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Крик проклятих лат',
          desc: 'Вночі обладунки ' + ceGen(ck.name) + ' почали скреготати так голосно, що ніхто в таборі не зімкнув очей.',
          fighterAId: ck.id, fighterAName: ck.name,
          choices: choices
        };
      }
    },
    {
      id: 'camp_bog_witch_brew',
      category: 'supernatural',
      categoryLabel: 'Надприродне та Темна Кров',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return f && f.specialClass === 'witch'; }) || (state && state.originId === 'witch');
      },
      title: 'Зілля на чорний день',
      text: 'Болотна відьма пропонує втерти болотну мазь у зброю перед наступним переходом.',
      build: function (state, rng) {
        var witch = ceRandPick(ceRoster(state).filter(function (f) {
          return f && (f.specialClass === 'witch' || f.isLord);
        }), rng) || ceRoster(state)[0];
        var wName = witch ? witch.name : 'Відьма';
        return {
          id: 'camp_bog_witch_brew',
          category: 'supernatural',
          categoryLabel: 'Надприродне та Темна Кров',
          title: 'Зілля на чорний день',
          desc: wName + ' пропонує втерти болотну мазь у зброю перед наступним переходом.',
          fighterAId: witch ? witch.id : null, fighterAName: wName,
          choices: [
            {
              label: 'Погодитися (зброя 3 бійців отруйна в наступному бою, але -10% міцності броні)',
              apply: function (s) {
                ceEnsureCampBuffs(s).poisonWeaponBattles = 1;
                ceRoster(s).slice(0, 3).forEach(function (f) {
                  if (f && typeof f.armorDurability === 'number' && f.armorDurability > 10) {
                    f.armorDurability = Math.max(5, Math.round(f.armorDurability * 0.9));
                  }
                });
                return { message: 'Клинки вкрилися зеленкуватим блиском: наступний бій 3 бійці труїтимуть ворогів!' };
              }
            },
            {
              label: 'Відмовитися (без змін)',
              apply: function () { return { message: 'Ви відмовилися від темного варива. Зброя залишилася чистою.' }; }
            },
            {
              label: 'Зварити приворотне зілля для торговців (-15% цін у містах на 5 днів)',
              apply: function (s) {
                var b = ceEnsureCampBuffs(s);
                b.merchantDiscountPct = 0.15;
                b.merchantDiscountDays = 5;
                return { message: wName + ' наповнила флакони: 5 днів торговці поступатимуться вам на 15%!' };
              }
            }
          ]
        };
      }
    },

    // === КАТЕГОРІЯ Б: Братство, Побратими та Бійки (7 подій) ===
    {
      id: 'camp_dice_brawl',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).filter(ceIsLivingHuman).length >= 4;
      },
      title: 'Бійка в кості',
      text: 'Двоє найманців не поділили виграш у кості — дійшло до ножів.',
      build: function (state, rng) {
        var humans = ceRoster(state).filter(ceIsLivingHuman);
        var f1 = ceRandPick(humans, rng);
        var f2 = ceRandPick(humans.filter(function (f) { return f.id !== f1.id; }), rng) || humans[0];
        return {
          id: 'camp_dice_brawl',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Бійка в кості',
          desc: f1.name + ' звинуватив ' + ceAcc(f2.name) + ' у шулерстві. Дійшло до ножів.',
          fighterAId: f1.id, fighterBId: f2.id,
          fighterAName: f1.name, fighterBName: f2.name,
          choices: [
            {
              label: 'Конфіскувати банк на користь загону (+60 золота, -мораль обох)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 60;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -3, 'Конфісковані ставки');
                return { message: 'Скарбниця поповнилася на +60 золота, хоч гравці й надулися (-3 моралі).' };
              }
            },
            {
              label: 'Дозволити битися на кулаках до першої крові (переможець +1 атаки, переможений синець)',
              apply: function (s) {
                var win = Math.random() < 0.5 ? f1 : f2;
                var lose = win.id === f1.id ? f2 : f1;
                ceAddCampStat(win, 'melee', 1);
                lose.hp = Math.max(10, (lose.hp || 60) - 6);
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 2, 'Чесний бій');
                return { message: win.name + ' поклав суперника правим прямим (+1 Бій), а ' + lose.name + ' відбувся синцем (-6 HP).' };
              }
            },
            {
              label: 'Влаштувати загальний турнір (-30 золота на випивку, +мораль усього загону)',
              goldCost: 30,
              apply: function (s) {
                s.resources.gold -= 30;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 7, 'Табірний турнір');
                return { message: 'Сміх і кубки замирили загін (+7 моралі всім)!' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_blood_oath',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 12,
      cooldownDays: 90,
      condition: function (state) {
        var list = ceRoster(state).filter(ceIsLivingHuman);
        for (var i = 0; i < list.length; i++) {
          var b = list[i].bonds || {};
          for (var j = i + 1; j < list.length; j++) {
            var rec = b[list[j].id];
            if (rec && (rec.battles || 0) >= 5 && !rec.isBrother) return true;
          }
        }
        return false;
      },
      title: 'Клятва на крові',
      text: 'Двоє воїнів, що пройшли пліч-о-пліч не один бій, випили чашу вина біля багаття.',
      build: function (state) {
        var list = ceRoster(state).filter(ceIsLivingHuman);
        var a = list[0], b = list[1] || list[0];
        outer: for (var i = 0; i < list.length; i++) {
          var bm = list[i].bonds || {};
          for (var j = i + 1; j < list.length; j++) {
            var rec = bm[list[j].id];
            if (rec && (rec.battles || 0) >= 5 && !rec.isBrother) { a = list[i]; b = list[j]; break outer; }
          }
        }
        return {
          id: 'camp_blood_oath',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Клятва на крові',
          desc: a.name + ' та ' + b.name + ' випили чашу вина на двох біля багаття і готові побрататися навіки.',
          fighterAId: a.id, fighterBId: b.id,
          fighterAName: a.name, fighterBName: b.name,
          choices: [
            {
              label: 'Благословити їхній союз (стають Побратимами +50 XP кожному)',
              apply: function (s) {
                if (DG.Roster) {
                  DG.Roster.addBondProgress(s, a.id, b.id, 10);
                  DG.Roster.grantXpAndLevelUp(s, a, 50);
                  DG.Roster.grantXpAndLevelUp(s, b, 50);
                  if (DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 5, 'Побратимство');
                }
                return { message: a.name + ' та ' + b.name + ' скріпили клятву кров\'ю — тепер вони Побратими (+50 XP)!' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_loot_dispute',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return Boolean(state && state.lastBattleWonDay && ((state.day || 1) - state.lastBattleWonDay) <= 7 && ceRoster(state).filter(ceIsLivingHuman).length >= 2);
      },
      title: 'Суперечка про здобич',
      text: 'Один із бійців приховав золотий перстень, знятий з ворожого командира.',
      build: function (state, rng) {
        var f1 = ceRandPick(ceRoster(state).filter(function (f) { return ceIsLivingHuman(f) && !f.isLord; }), rng) || ceRoster(state)[0];
        return {
          id: 'camp_loot_dispute',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Суперечка про здобич',
          desc: f1.name + ' приховав золотий перстень, знятий з ворожого командира.',
          fighterAId: f1.id, fighterAName: f1.name,
          choices: [
            {
              label: 'Забрати в казну (+120 золота, -мораль бійця)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 120;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -3, 'Конфіскація персня');
                return { message: 'Золотий перстень поповнив скарбницю (+120 зол.). ' + f1.name + ' затаїв образу.' };
              }
            },
            {
              label: 'Залишити йому як нагороду (+4 моралі)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 4, 'Щедрість капітана');
                return { message: ceDat(f1.name) + ' дозволили залишити трофей — боєць присягнув битися ще завзятіше (+4 моралі).' };
              }
            },
            {
              label: 'Продати і пропити всім загоном (+6 моралі всім)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 6, 'Бенкет із трофею');
                return { message: 'Трофей пішов на медовуху та печеню — гуляв увесь табір (+6 моралі всім)!' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_old_wounds_ache',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return f && Array.isArray(f.injuries) && f.injuries.length > 0; });
      },
      title: 'Старі рани ниють',
      text: 'Перед дощем поранений ветеран не може втримати меч через стару травму.',
      build: function (state, rng) {
        var injured = ceRandPick(ceRoster(state).filter(function (f) { return f && Array.isArray(f.injuries) && f.injuries.length > 0; }), rng);
        return {
          id: 'camp_old_wounds_ache',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Старі рани ниють',
          desc: 'Перед дощем ' + injured.name + ' не може втримати меч через стару травму.',
          fighterAId: injured.id, fighterAName: injured.name,
          choices: [
            {
              label: 'Перевести в резерв на 3 дні (отримує баф «Відпочинок» на 3 дні)',
              apply: function (s) {
                injured.restBuffDays = 3;
                if (DG.Roster && DG.Roster.moveFighter && !injured.isLord && (s.reserve || []).length < (DG.Roster.MAX_RESERVE_SIZE || 8) && (s.roster || []).length > 1) {
                  DG.Roster.moveFighter(s, injured.id, 'reserve');
                }
                return { message: ceAcc(injured.name) + ' відправлено перепочити — боєць отримує баф «Відпочинок» на 3 дні.' };
              }
            },
            {
              label: 'Замовити мазь у травника (-50 золота, знімає штрафи травм на 5 днів)',
              goldCost: 50,
              apply: function (s) {
                s.resources.gold -= 50;
                injured.injurySuppressedDays = 5;
                return { message: 'Цілюща мазь повернула рукам ' + ceGen(injured.name) + ' колишню легкість (5 днів без штрафів травми)!' };
              }
            },
            {
              label: 'Підбадьорити суворим словом (+2 Рішучості)',
              apply: function () {
                ceAddCampStat(injured, 'resolve', 2);
                return { message: injured.name + ' зціпив зуби і переборов біль (+2 до Рішучості)!' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_rookie_training',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        var list = ceRoster(state);
        return list.some(function (f) { return f && (f.level || 1) >= 5; }) && list.some(function (f) { return f && (f.level || 1) <= 2 && !f.isZombie && !f.isWolf; });
      },
      title: 'Навчання новобранця',
      text: 'Ветеран показує молодому бійцеві, як правильно тримати щит проти кавалерії.',
      build: function (state, rng) {
        var list = ceRoster(state);
        var vet = ceRandPick(list.filter(function (f) { return f && (f.level || 1) >= 5; }), rng);
        var rookie = ceRandPick(list.filter(function (f) { return f && f.id !== vet.id && (f.level || 1) <= 2 && !f.isZombie && !f.isWolf; }), rng);
        return {
          id: 'camp_rookie_training',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Навчання новобранця',
          desc: vet.name + ' показує ' + ceDat(rookie.name) + ', як правильно тримати щит проти кавалерії.',
          fighterAId: vet.id, fighterBId: rookie.id,
          fighterAName: vet.name, fighterBName: rookie.name,
          choices: [
            {
              label: 'Оплатити додаткові тренування (-30 золота, новачку +150 XP і +2 Захисту)',
              goldCost: 30,
              apply: function (s) {
                s.resources.gold -= 30;
                ceAddCampStat(rookie, 'def', 2);
                if (DG.Roster && DG.Roster.grantXpAndLevelUp) DG.Roster.grantXpAndLevelUp(s, rookie, 150);
                return { message: rookie.name + ' швидко вчиться у майстра (+150 XP та +2 Захисту)!' };
              }
            },
            {
              label: 'Похвалити без витрат (новачку +75 XP)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.grantXpAndLevelUp) DG.Roster.grantXpAndLevelUp(s, rookie, 75);
                return { message: rookie.name + ' відпрацював стійку (+75 XP).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_war_hound',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceIsOnRoad(state) || Boolean(ceNearestVillage(state, 10));
      },
      title: 'Бійцівський пес',
      text: 'До багаття прибився величезний напіввовк зі шрамами на морді.',
      build: function () {
        return {
          id: 'camp_war_hound',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Бійцівський пес',
          desc: 'До багаття прибився величезний напіввовк зі шрамами на морді й пильно дивиться на кістку у ваших руках.',
          choices: [
            {
              label: 'Прикормити (-10 їжі, отримуєте предмет «Бойовий пес» у сумку/обоз)',
              foodCost: 10,
              apply: function (s) {
                s.resources.food = Math.max(0, (s.resources.food || 0) - 10);
                ceGiveItem(s, 'war_hound');
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 2, 'Вірний пес');
                return { message: 'Звір з\'їв м\'ясо і залишився біля обозу — «Бойовий пес» готовий до бою!' };
              }
            },
            {
              label: 'Прогнати (без змін)',
              apply: function () { return { message: 'Ви махнули смолоскипом, і напіввовк зник у темряві.' }; }
            }
          ]
        };
      }
    },
    {
      id: 'camp_slave_escape',
      category: 'brotherhood',
      categoryLabel: 'Братство, Побратими та Бійки',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).some(function (f) { return Boolean(f && f.isSlave); });
      },
      title: 'Втеча невільника',
      text: 'Вночі невільник намагався перерізати пута й утекти в темряву.',
      build: function (state, rng) {
        var slave = ceRandPick(ceRoster(state).filter(function (f) { return Boolean(f && f.isSlave); }), rng);
        return {
          id: 'camp_slave_escape',
          category: 'brotherhood',
          categoryLabel: 'Братство, Побратими та Бійки',
          title: 'Втеча невільника',
          desc: 'Вночі ' + slave.name + ' намагався перерізати пута й утекти в темряву.',
          fighterAId: slave.id, fighterAName: slave.name,
          choices: [
            {
              label: 'Помилувати і зробити вільним найманцем (отримує перк «Вдячність», -5 зол./день платні)',
              apply: function (s) {
                slave.isSlave = false;
                if (typeof slave.dailyWage !== 'number' || slave.dailyWage < 5) slave.dailyWage = 8;
                if (!Array.isArray(slave.perks)) slave.perks = [];
                if (slave.perks.indexOf('grateful') === -1) slave.perks.push('grateful');
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 5, 'Звільнення невільника');
                return { message: slave.name + ' розплакався від несподіваної волі й присягнув служити вірою та правдою (перк «Вдячність», -5 зол./день)!' };
              }
            },
            {
              label: 'Побити батогами (-мораль, більше не тікатиме)',
              apply: function (s) {
                slave.noEscapeFlag = true;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -4, 'Суворе покарання');
                return { message: ceAcc(slave.name) + ' покарали перед строєм — про втечу він більше й не помислить.' };
              }
            },
            {
              label: 'Стратити для науки (піднімає страх/Славу, знижує мораль)',
              apply: function (s) {
                if (DG.Roster && DG.Roster.dismissFighter) DG.Roster.dismissFighter(s, slave.id);
                s.resources.fame = (s.resources.fame || 0) + 6;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -6, 'Страта втікача');
                return { message: ceAcc(slave.name) + ' стратили на очах у табору. Натовп мовчить від страху (+6 Слави, -6 моралі).' };
              }
            }
          ]
        };
      }
    },

    // === КАТЕГОРІЯ В: Погода, Природа та Виживання (6 подій) ===
    {
      id: 'camp_blizzard_wagon',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetSeason(state) === 'winter';
      },
      title: 'Хуртовина засипала обоз',
      text: 'Крижаний вітер пошкодив вози і заморозив припаси.',
      build: function () {
        return {
          id: 'camp_blizzard_wagon',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Хуртовина засипала обоз',
          desc: 'Крижаний вітер пошкодив вози і заморозив припаси серед білої пустелі.',
          choices: [
            {
              label: 'Спалити частину дерева/трофеїв для обігріву (+4 мораль, -15 золота матеріалів)',
              apply: function (s) {
                if (s.cargo && (s.cargo.timber || 0) > 0) s.cargo.timber -= 1;
                else s.resources.gold = Math.max(0, (s.resources.gold || 0) - 15);
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 4, 'Тепле багаття у хуртовину');
                return { message: 'У багатті запалали дошки й мотлох, але воїни зігрілися (+4 моралі)!' };
              }
            },
            {
              label: 'Йти далі попри мороз (усі бійці втрачають 10% HP від обмороження)',
              apply: function (s) {
                ceRoster(s).forEach(function (f) {
                  if (!f) return;
                  var loss = Math.max(2, Math.round((f.maxHp || 60) * 0.10));
                  f.hp = Math.max(5, (f.hp || 60) - loss);
                });
                return { message: 'Лютий мороз обпік обличчя й руки — усі воїни втратили 10% здоров\'я.' };
              }
            },
            {
              label: 'Розбити сніговий табір (втрата 1 дня часу)',
              apply: function (s) {
                if (DG.World && DG.World.advanceHours) DG.World.advanceHours(s, 24);
                return { message: 'Загін перечекав бурю під тентами й рушив далі наступного ранку (+1 день).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_swamp_wagon',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetSeason(state) === 'spring' || ceGetTile(state, 0, 0) === 'SWAMP';
      },
      title: 'Трясовина засмоктала віз',
      text: 'Віз із припасами загруз по самі осі.',
      build: function (state) {
        return {
          id: 'camp_swamp_wagon',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Трясовина засмоктала віз',
          desc: 'Віз із припасами загруз у багні по самі осі.',
          choices: [
            {
              label: 'Витягнути силами найсильніших бійців (2 бійці +30 втоми на наступний бій, усе збережено)',
              apply: function (s) {
                var helpers = ceRoster(s).filter(ceIsLivingHuman).slice(0, 2);
                helpers.forEach(function (f) { f.nextBattleFatigueBonus = Math.min(60, (f.nextBattleFatigueBonus || 0) + 30); });
                return { message: 'Спинами й канатами віз вирвали з багна — обоз урятовано, але двоє бійців виснажені (+30 втоми).' };
              }
            },
            {
              label: 'Викинути частину їжі, щоб полегшити віз (-25 їжі)',
              apply: function (s) {
                s.resources.food = Math.max(0, (s.resources.food || 0) - 25);
                return { message: 'Мішки пішли в болото, зате віз вискочив на тверду землю (-25 їжі).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_summer_rot_water',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetSeason(state) === 'summer';
      },
      title: 'Спека та гнила вода',
      text: 'У бурдюках протухла вода, бійці знесилені.',
      build: function (state) {
        var hasDrink = Boolean((state.cargo && ((state.cargo.ale || 0) > 0 || (state.cargo.wine || 0) > 0)) || (state.resources && (state.resources.mead || 0) > 0));
        return {
          id: 'camp_summer_rot_water',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Спека та гнила вода',
          desc: 'Пекуче сонце висушило річище: у бурдюках протухла вода, бійці знесилені.',
          choices: [
            {
              label: hasDrink ? 'Видати ель/вино з резерву (-1 бочка/бутль, +5 мораль)' : 'Викупити бурдюки води/вина у переїзних (-25 золота, +4 мораль)',
              goldCost: hasDrink ? 0 : 25,
              apply: function (s) {
                if (s.cargo && (s.cargo.ale || 0) > 0) s.cargo.ale -= 1;
                else if (s.cargo && (s.cargo.wine || 0) > 0) s.cargo.wine -= 1;
                else if (s.resources && (s.resources.mead || 0) > 0) s.resources.mead -= 1;
                else s.resources.gold = Math.max(0, (s.resources.gold || 0) - 25);
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 5, 'Прохолодний хміль');
                return { message: 'Прохолодний трунок врятував загін від спраги (+5 моралі)!' };
              }
            },
            {
              label: 'Пити з калюжі (30% шанс, що 3 бійці підхоплять «Хворобу шлунка» на 3 дні)',
              apply: function (s) {
                if (Math.random() < 0.30) {
                  ceRoster(s).filter(ceIsLivingHuman).slice(0, 3).forEach(function (f) {
                    f.stomachSicknessDays = 3;
                  });
                  return { message: 'Вода виявилася гнилою — 3 бійці злягли з хворобою шлунка на 3 дні!' };
                }
                return { message: 'Пронесло! Холодна джерельна калюжа втамувала спрагу без наслідків.' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_autumn_harvest',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetSeason(state) === 'autumn' && Boolean(ceNearestVillage(state, 14));
      },
      title: 'Осінній врожай',
      text: 'Селяни просять допомогти зібрати врожай перед дощами за частку їжі.',
      build: function (state) {
        var vill = ceNearestVillage(state, 14);
        var vName = vill ? vill.name : 'найближче село';
        return {
          id: 'camp_autumn_harvest',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Осінній врожай',
          desc: 'Селяни з поселення «' + vName + '» просять допомогти зібрати врожай перед зливами за щедру частку припасів.',
          choices: [
            {
              label: 'Допомогти загоном (втрата 1 дня, +50 їжі та +5 репутації з господарями села)',
              apply: function (s) {
                if (DG.World && DG.World.advanceHours) DG.World.advanceHours(s, 24);
                if (DG.World && DG.World.addFood) DG.World.addFood(s, 50);
                else s.resources.food = (s.resources.food || 0) + 50;
                if (vill && vill.houseId && Array.isArray(s.houses)) {
                  var h = s.houses.find(function (hh) { return hh.id === vill.houseId; });
                  if (h) h.relation = Math.min(100, (h.relation || 0) + 5);
                }
                return { message: 'Селяни щедро віддячили за роботу (+50 їжі, +5 репутації)!' };
              }
            },
            {
              label: 'Відмовитися (без змін)',
              apply: function () { return { message: 'Ви не стали затримувати марш і рушили далі.' }; }
            }
          ]
        };
      }
    },
    {
      id: 'camp_blind_hermit',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 9,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetTile(state, 0, 0) === 'FOREST' || ceNearTerrain(state, 'MOUNTAIN', 2);
      },
      title: 'Зустріч із пустельником',
      text: 'Старий сліпий чернець вийшов до багаття і просить милостиню.',
      build: function (state) {
        var usesNoHumanFood = Boolean(state && (state.originId === 'vampire' || ((state.originId === 'necromancer' || state.originId === 'cursed_knight') && !ceRoster(state).some(ceIsLivingHuman))));
        var giftCost = usesNoHumanFood ? 25 : 20;
        var giftFood = usesNoHumanFood ? 0 : 5;
        return {
          id: 'camp_blind_hermit',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Зустріч із пустельником',
          desc: 'Старий сліпий чернець вийшов до багаття і тихим голосом просить милостиню.',
          choices: [
            {
              label: usesNoHumanFood
                ? 'Дати 25 золота (-25 зол.; відкриває на карті найближчу прокляту локацію/скарб)'
                : 'Дати 20 золота й хліба (-20 зол., -5 їжі; відкриває на карті найближчу прокляту локацію/скарб)',
              goldCost: giftCost,
              foodCost: giftFood,
              apply: function (s) {
                s.resources.gold -= giftCost;
                if (giftFood > 0) s.resources.food = Math.max(0, (s.resources.food || 0) - giftFood);
                var poi = ceFindUnrevealedDarkPoi(s);
                if (poi && DG.World && DG.World.revealFogAround) {
                  DG.World.revealFogAround(s, poi.x, poi.y, 16);
                  return { message: 'Старець вказав шлях до «' + poi.name + '» — околиці локації розвідано на карті!' };
                }
                s.resources.fame = (s.resources.fame || 0) + 8;
                return { message: 'Чернець поблагословив ваш Дім і розповів про приховані скарби (+8 Слави).' };
              }
            },
            {
              label: 'Пограбувати його (+15 золота, дебаф «Прокляття старця» на 5 днів)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 15;
                ceEnsureCampBuffs(s).elderCurseDays = 5;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -4, 'Прокляття старця');
                return { message: 'Бійці забрали мідяки, та сліпий прошепотів прокляття (-5% влучності в бою на 5 днів).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_wolf_pack',
      category: 'survival',
      categoryLabel: 'Погода, Природа та Виживання',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceIsNight(state) && ceGetTile(state, 0, 0) === 'FOREST';
      },
      title: 'Вовча зграя біля табору',
      text: 'Десяток жовтих очей світиться в кущах за двадцять кроків від вогнища.',
      build: function () {
        return {
          id: 'camp_wolf_pack',
          category: 'survival',
          categoryLabel: 'Погода, Природа та Виживання',
          title: 'Вовча зграя біля табору',
          desc: 'Десяток жовтих очей світиться в кущах за двадцять кроків від вогнища.',
          choices: [
            {
              label: 'Влаштувати нічне полювання (швидкий бій із вовками за шкури й м\'ясо)',
              apply: function () {
                return {
                  message: 'Бійці вихопили клинки й кинулися на зграю!',
                  triggerBattle: {
                    kind: 'camp_hunt',
                    title: 'Нічне полювання на вовчу зграю',
                    tier: 1,
                    isNightHunt: true,
                    enemyComposition: ['dire_wolf', 'dire_wolf', 'dire_wolf', 'dire_wolf'],
                    rewardGold: 45,
                    rewardFood: 35,
                    rewardTrophies: { wolf_pelt: 2 }
                  }
                };
              }
            },
            {
              label: 'Підкинути хмизу й виставити подвійну варту (без бою, +15 стартової втоми)',
              apply: function (s) {
                ceEnsureCampBuffs(s).nextBattleStartFatigue = 15;
                return { message: 'Звірі не наважилися напасти, та загін не виспався (+15 стартової втоми в наступному бою).' };
              }
            }
          ]
        };
      }
    },

    // === КАТЕГОРІЯ Г: Політика, Династія та Інтриги (6 подій) ===
    {
      id: 'camp_spy_letter',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        var hasSpy = Boolean(state && state.council && state.council.members && state.council.members.spymaster);
        var lord = ceLord(state);
        return hasSpy || Boolean(lord && (lord.intrigue || 0) >= 6);
      },
      title: 'Лист від шпигуна',
      text: 'Прилетів ворон із зашифрованою запискою про слабкість сусіднього Дому.',
      build: function (state, rng) {
        var rivals = (state && Array.isArray(state.houses)) ? state.houses.filter(function (h) { return h && !h.isPlayer; }) : [];
        var targetHouse = ceRandPick(rivals, rng);
        return {
          id: 'camp_spy_letter',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Лист від шпигуна',
          desc: 'Прилетів чорний ворон із зашифрованою запискою про слабкість Дому «' + (targetHouse ? targetHouse.name : 'сусідів') + '».',
          choices: [
            {
              label: 'Заплатити за розшифровку (-100 золота, компромат/претензія на замок та +15 Слави)',
              goldCost: 100,
              apply: function (s) {
                s.resources.gold -= 100;
                s.resources.fame = (s.resources.fame || 0) + 15;
                if (targetHouse) {
                  if (!s.claims || typeof s.claims !== 'object') s.claims = {};
                  if (!s.claims[targetHouse.id]) {
                    s.claims[targetHouse.id] = {
                      houseId: targetHouse.id,
                      castleId: targetHouse.castleId,
                      castleName: targetHouse.castleName,
                      fabricatedYear: s.date ? s.date.year : 1142
                    };
                    return { message: 'Шифр зламано: здобуто таємне Клеймо на «' + targetHouse.castleName + '» (+15 Слави)!' };
                  }
                  targetHouse.relation = Math.max(-100, (targetHouse.relation || 0) - 10);
                }
                return { message: 'Розшифровані папери розкрили таємні плани суперників (+15 Слави)!' };
              }
            },
            {
              label: 'Спалити лист (без змін)',
              apply: function () { return { message: 'Записка спалахнула у вогнищі й розсипалася попелом.' }; }
            }
          ]
        };
      }
    },
    {
      id: 'camp_prisoner_lord_bribe',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return Boolean((state && Array.isArray(state.dungeon) && state.dungeon.length > 0) || (state && Array.isArray(state.captives) && state.captives.length > 0));
      },
      title: 'Бунт полоненого лорда',
      text: 'Полонений шляхтич пропонує охоронцю хабар за втечу.',
      build: function (state) {
        var noble = (Array.isArray(state.dungeon) && state.dungeon[0]) || (Array.isArray(state.captives) && state.captives[0]);
        var pName = noble ? noble.name : 'Полонений';
        return {
          id: 'camp_prisoner_lord_bribe',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Бунт полоненого лорда',
          desc: pName + ' потайки підмовляв вартового й пропонував золотий хабар за звільнення.',
          choices: [
            {
              label: 'Посилити охорону (-25 золота, безпека та +3 моралі)',
              goldCost: 25,
              apply: function (s) {
                s.resources.gold -= 25;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 3, 'Надійна варта');
                return { message: 'Додаткові ланцюги й подвійна варта перекрили всі шляхи до втечі.' };
              }
            },
            {
              label: 'Перехопити хабар (+150 золота у казну)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 150;
                return { message: 'Сховану мошну вилучено (+150 золота), а ' + pName + ' втратив останню надію.' };
              }
            },
            {
              label: 'Відрубати йому палець для залякування (-30% викупу, +12 Слави/жаху)',
              apply: function (s) {
                if (noble && typeof noble.ransomGold === 'number') noble.ransomGold = Math.max(50, Math.round(noble.ransomGold * 0.7));
                s.resources.fame = (s.resources.fame || 0) + 12;
                if (noble && noble.houseId && Array.isArray(s.houses)) {
                  var hh = s.houses.find(function (h) { return h.id === noble.houseId; });
                  if (hh) hh.relation = Math.max(-100, (hh.relation || 0) - 12);
                }
                return { message: 'Жорстоке попередження розійшлося краєм (+12 Слави, вороги нажахані).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_heir_sword_lesson',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 11,
      cooldownDays: 90,
      condition: function (state) {
        return Boolean(ceFindDynastyChild(state));
      },
      title: 'Урок спадкоємцю',
      text: 'Юний спадкоємець просить показати, як володіти справжнім бойовим мечем.',
      build: function (state) {
        var child = ceFindDynastyChild(state);
        return {
          id: 'camp_heir_sword_lesson',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Урок спадкоємцю',
          desc: 'Юний ' + child.name + ' (' + child.age + ' р.) просить показати, як тримати справжній бойовий меч.',
          choices: [
            {
              label: 'Провести спаринг особисто (+2 Бою дитині, 25% шанс легкого порізу)',
              apply: function () {
                child.combat = Math.min(20, (child.combat || 4) + 2);
                if (Math.random() < 0.25) {
                  child.health = Math.max(15, (child.health || 60) - 6);
                  return { message: child.name + ' здобув +2 Бою, хоча сталь злегка зачепила передпліччя (-6 HP).' };
                }
                return { message: 'Блискучий урок! ' + child.name + ' засвоїв випади (+2 Бою).' };
              }
            },
            {
              label: 'Доручити найкращому ветерану (+1 Бою, без ризику)',
              apply: function () {
                child.combat = Math.min(20, (child.combat || 4) + 1);
                return { message: 'Під наглядом старого вояка ' + child.name + ' впевнено виріс на +1 Бою без подряпин.' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_captain_rumors',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 12,
      cooldownDays: 90,
      condition: function (state) {
        return Boolean(state && state.party && (state.party.satisfaction != null ? state.party.satisfaction : 75) < 50 && ceRoster(state).length >= 2);
      },
      title: 'Плітки про капітана',
      text: 'У таборі шепочуться, що ви ведете загін на вірну смерть за копійки.',
      build: function (state) {
        var mercs = ceRoster(state).filter(function (f) { return f && !f.isLord && !f.isHeir; });
        var target = mercs[mercs.length - 1] || null;
        return {
          id: 'camp_captain_rumors',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Плітки про капітана',
          desc: 'Біля наметів поповзли злі плітки, нібито ви ведете загін на вірну смерть за мідні гроші.',
          choices: [
            {
              label: 'Видати позачергову премію (-100 золота, +12 моралі всім)',
              goldCost: 100,
              apply: function (s) {
                s.resources.gold -= 100;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 12, 'Позачергова премія');
                return { message: 'Дзвін срібла враз заглушив невдоволення (+12 моралі загону)!' };
              }
            },
            {
              label: target ? ('Стратити головного підбурювача (' + target.name + ' гине, решта мовчать)') : 'Навести залізну дисципліну (+6 Слави, -5 моралі)',
              apply: function (s) {
                if (target && DG.Roster && DG.Roster.dismissFighter) {
                  DG.Roster.dismissFighter(s, target.id);
                  s.resources.fame = (s.resources.fame || 0) + 8;
                  if (DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 3, 'Дисципліна страхом');
                  return { message: ceAcc(target.name) + ' кинули під сокиру. Шепотіння обірвалося вмить (+8 Слави).' };
                }
                s.resources.fame = (s.resources.fame || 0) + 6;
                return { message: 'Суворий вирок угамував заколот.' };
              }
            },
            {
              label: 'Виголосити полум\'яну промову (перевірка Лідерства капітана)',
              apply: function (s) {
                var lord = ceLord(s);
                var eff = (DG.Dynasty && DG.Dynasty.getEffectiveStats && lord) ? DG.Dynasty.getEffectiveStats(lord) : { leadership: 5 };
                var ok = Math.random() < Math.min(0.92, 0.45 + (eff.leadership || 5) * 0.05);
                if (ok) {
                  if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 10, 'Полум\'яна промова');
                  return { message: 'Ваше слово запалило серця найманців — вони знову готові йти за вами (+10 моралі)!' };
                }
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -5, 'Холодна промова');
                return { message: 'Воїни похмуро відвернулися — слова прозвучали порожньо (-5 моралі).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_royal_deserter',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        var rWar = state && state.realmDiplomacy && state.realmDiplomacy.status === 'WAR';
        var aiWar = state && state.aiDiplomacy && Array.isArray(state.aiDiplomacy.wars) && state.aiDiplomacy.wars.length > 0;
        return Boolean(rWar || aiWar);
      },
      title: 'Дезертир із королівської армії',
      text: 'До табору приповз поранений солдат у розірваній лівреї.',
      build: function (state, rng) {
        var houses = (state && Array.isArray(state.houses)) ? state.houses.filter(function (h) { return h && !h.isPlayer; }) : [];
        var fHouse = ceRandPick(houses, rng);
        var hName = fHouse ? fHouse.name : 'Сусідній Дім';
        return {
          id: 'camp_royal_deserter',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Дезертир із королівської армії',
          desc: 'До табору приповз поранений солдат у розірваній лівреї Дому «' + hName + '».',
          choices: [
            {
              label: 'Прийняти в загін безкоштовно (боєць 2 рівня, -10 відносин з Домом)',
              apply: function (s) {
                if (fHouse) fHouse.relation = Math.max(-100, (fHouse.relation || 0) - 10);
                if (DG.Roster && DG.Roster.createMercenaryFromArch) {
                  var pool = (RECRUIT_ARCHETYPES && RECRUIT_ARCHETYPES.castle) || (RECRUIT_ARCHETYPES && RECRUIT_ARCHETYPES.village) || [];
                  var arch = pool[0];
                  if (arch) {
                    var rec = DG.Roster.createMercenaryFromArch(arch, Math.random);
                    DG.Roster.grantXpAndLevelUp(s, rec, 140);
                    if ((s.roster || []).length < (DG.Roster.getMaxActiveSize ? DG.Roster.getMaxActiveSize(s) : 12)) {
                      s.roster.push(rec);
                    } else {
                      if (!Array.isArray(s.reserve)) s.reserve = [];
                      s.reserve.push(rec);
                    }
                    return { message: 'Колишній гвардієць ' + rec.name + ' (2 рів.) приєднався до вас (-10 відносин з «' + hName + '»)!' };
                  }
                }
                return { message: 'Ви перев\'язали солдата та взяли до обозу.' };
              }
            },
            {
              label: 'Видати його патрулю за нагороду (+80 золота, +10 відносин з Домом)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 80;
                if (fHouse) fHouse.relation = Math.min(100, (fHouse.relation || 0) + 10);
                return { message: 'Королівський патруль виплатив +80 золота й подякував за вірність (+10 відносин з «' + hName + '»).' };
              }
            },
            {
              label: 'Забрати його спорядження і відпустити (+обладунок/зброя в обоз)',
              apply: function (s) {
                ceGiveItem(s, Math.random() < 0.5 ? 'gambeson' : 'militia_spear');
                return { message: 'Солдат зник у кущах босоніж, а його спорядження поповнило ваш обоз.' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_old_packhorse',
      category: 'politics',
      categoryLabel: 'Політика, Династія та Інтриги',
      weight: 6,
      cooldownDays: 90,
      condition: function (state) {
        return ceRoster(state).length >= 1;
      },
      title: 'Смерть старого коня',
      text: 'Один із в\'ючних коней зламав ногу.',
      build: function () {
        return {
          id: 'camp_old_packhorse',
          category: 'politics',
          categoryLabel: 'Політика, Династія та Інтриги',
          title: 'Смерть старого коня',
          desc: 'На кам\'янистій колії один із ваших старих в\'ючних коней оступився і зламав ногу.',
          choices: [
            {
              label: 'Прирізати на м\'ясо (+30 їжі, -2 моралі)',
              apply: function (s) {
                if (DG.World && DG.World.addFood) DG.World.addFood(s, 30);
                else s.resources.food = (s.resources.food || 0) + 30;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -2, 'Загибель коня');
                return { message: 'Котли наповнилися свіжиною (+30 їжі), хоча конюхам шкода вірної тварини.' };
              }
            },
            {
              label: 'Купити нового на найближчому хуторі (-70 золота, +2 моралі)',
              goldCost: 70,
              apply: function (s) {
                s.resources.gold -= 70;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 2, 'Свіжий кінь');
                return { message: 'Свіжий мускулястий кінь уже в упряжі (-70 золота, +2 моралі).' };
              }
            }
          ]
        };
      }
    },

    // === КАТЕГОРІЯ Д: Містика, Артефакти та Рідкісні знахідки (5 подій) ===
    {
      id: 'camp_three_lock_chest',
      category: 'mystic',
      categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
      weight: 12,
      cooldownDays: 90,
      condition: function (state) {
        return Boolean(state && state.lastRuinClearedDay && ((state.day || 1) - state.lastRuinClearedDay) <= 12);
      },
      title: 'Скринька з трьома замками',
      text: 'У трофеях виявилася важка залізна скринька без ключа.',
      build: function (state) {
        var rogue = ceRoster(state).find(function (f) {
          return f && ((f.initiative || 0) >= 108 || (f.background && (f.background.id === 'poacher' || f.background.id === 'deserter' || f.background.id === 'hunter')));
        });
        var choices = [
          {
            label: 'Розбити молотом (50% отримати 300 золота, 50% зіпсувати вміст)',
            apply: function (s) {
              if (Math.random() < 0.5) {
                s.resources.gold = (s.resources.gold || 0) + 300;
                return { message: 'Замки злетіли! Всередині виблискували старі червінці (+300 золота)!' };
              }
              return { message: 'Удар розтрощив скляну ампулу всередині — кислота роз\'їла пергаменти й монети!' };
            }
          }
        ];
        if (rogue) {
          choices.push({
            label: 'Дати зламати ' + ceDat(rogue.name) + ' (гарантовано +260 золота та цінний трофей)',
            apply: function (s) {
              s.resources.gold = (s.resources.gold || 0) + 260;
              ceGiveItem(s, 'arming_sword');
              return { message: rogue.name + ' клацнув відмичкою всі три замки: +260 золота і добротний клинок!' };
            }
          });
        }
        choices.push({
          label: 'Продати закритою скупнику (+150 золота)',
          apply: function (s) {
            s.resources.gold = (s.resources.gold || 0) + 150;
            return { message: 'Купець виклав +150 золота за саму загадку стародавнього сейфа.' };
          }
        });
        return {
          id: 'camp_three_lock_chest',
          category: 'mystic',
          categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
          title: 'Скринька з трьома замками',
          desc: 'Після недавнього бою в руїнах серед трофеїв виявилася важка залізна скринька з трьома замками й без жодного ключа.',
          choices: choices
        };
      }
    },
    {
      id: 'camp_blood_moon',
      category: 'mystic',
      categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
      weight: 10,
      cooldownDays: 90,
      condition: function (state) {
        return ceIsNight(state);
      },
      title: 'Кривавий місяць',
      text: 'Місяць став багряним. Усі рани в таборі почали кровоточити.',
      build: function (state) {
        var hasBandages = ceCountItem(state, 'bandage') >= 2;
        return {
          id: 'camp_blood_moon',
          category: 'mystic',
          categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
          title: 'Кривавий місяць',
          desc: 'Місяць над табором налився багрянцем — старі шрами й рани у бійців знову закровоточили.',
          choices: [
            {
              label: 'Витратити бинти (-2 бинти, без втрат)',
              requiresItem: 'bandage',
              requiresItemCount: 2,
              disabled: !hasBandages,
              apply: function (s) {
                ceConsumeItems(s, 'bandage', 2);
                return { message: 'Свіжі бинти зупинили кров — загін пережив багряну ніч без утрат.' };
              }
            },
            {
              label: 'Перечекати ніч у молитвах (нежить і вампіри +20% урону на 2 дні, люди -3 моралі)',
              apply: function (s) {
                ceEnsureCampBuffs(s).bloodMoonBuffDays = 2;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -3, 'Кривавий місяць');
                return { message: 'Проклята кров заграла в жилах нежиті (+20% урону на 2 дні), люди стривожені (-3 моралі).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_forgotten_altar',
      category: 'mystic',
      categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
      weight: 9,
      cooldownDays: 90,
      condition: function (state) {
        return ceGetTile(state, 0, 0) === 'FOREST' || ceNearTerrain(state, 'MOUNTAIN', 2);
      },
      title: 'Забутий вівтар на узбіччі',
      text: 'Кам\'яний ідол, вкритий мохом, із чашею для пожертв.',
      build: function (state, rng) {
        var lucky = ceRandPick(ceRoster(state).filter(function (f) { return f && !f.isZombie; }), rng) || ceRoster(state)[0];
        return {
          id: 'camp_forgotten_altar',
          category: 'mystic',
          categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
          title: 'Забутий вівтар на узбіччі',
          desc: 'У заростях стоїть кам\'яний ідол, вкритий мохом, із ритуальною чашею для пожертв.',
          choices: [
            {
              label: 'Покласти 50 золота (випадковий боєць +1 до характеристики)',
              goldCost: 50,
              apply: function (s) {
                s.resources.gold -= 50;
                var stats = ['melee', 'def', 'resolve', 'init'];
                var sk = stats[Math.floor(Math.random() * stats.length)];
                var sNames = { melee: 'Бій', def: 'Захист', resolve: 'Рішучість', init: 'Ініціатива' };
                ceAddCampStat(lucky, sk, 2);
                return { message: 'Холодне світло огорнуло ' + ceAcc(lucky.name) + ': +' + 2 + ' (' + sNames[sk] + ')!' };
              }
            },
            {
              label: 'Осквернити вівтар (+120 золота за срібний кубок, на загін нападають примари!)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 120;
                return {
                  message: 'Ви зірвали срібний кубок (+120 зол.), і з могильного туману виринули мстиві примари!',
                  triggerBattle: {
                    kind: 'altar_ghosts',
                    title: 'Гнів забутого вівтаря',
                    tier: 2,
                    enemyComposition: ['skeleton_warrior', 'skeleton_warrior', 'ghoul', 'necromancer'],
                    rewardGold: 65,
                    rewardTrophies: { cursed_bone: 2 }
                  }
                };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_wandering_bard',
      category: 'mystic',
      categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
      weight: 9,
      cooldownDays: 90,
      condition: function (state) {
        return ceIsOnRoad(state) || ceRoster(state).length >= 2;
      },
      title: 'Мандрівний бард',
      text: 'Веселий співак просить дозволу переночувати біля вашого вогнища.',
      build: function () {
        return {
          id: 'camp_wandering_bard',
          category: 'mystic',
          categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
          title: 'Мандрівний бард',
          desc: 'Веселий співак із лютнею просить дозволу переночувати біля вашого вогнища.',
          choices: [
            {
              label: 'Нагодувати і послухати пісні (-10 їжі, +8 моралі всім і +8 Слави)',
              foodCost: 10,
              apply: function (s) {
                s.resources.food = Math.max(0, (s.resources.food || 0) - 10);
                s.resources.fame = (s.resources.fame || 0) + 8;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, 8, 'Пісні барда');
                return { message: 'Балади про ваш Дім лунали до півночі (+8 моралі, +8 Слави)!' };
              }
            },
            {
              label: 'Пограбувати (+35 золота, -5 моралі чесних бійців)',
              apply: function (s) {
                s.resources.gold = (s.resources.gold || 0) + 35;
                if (DG.Roster && DG.Roster.adjustSatisfaction) DG.Roster.adjustSatisfaction(s, -5, 'Пограбування барда');
                return { message: 'У співака відібрали срібні монети (+35 зол.), та бійцям огидно (-5 моралі).' };
              }
            }
          ]
        };
      }
    },
    {
      id: 'camp_battlefield_dream',
      category: 'mystic',
      categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
      weight: 14,
      cooldownDays: 90,
      condition: function (state) {
        var wonRecently = Boolean(state && state.lastMajorVictoryDay && ((state.day || 1) - state.lastMajorVictoryDay) <= 14);
        var alreadyExists = Boolean(state && state.world && Array.isArray(state.world.pois) && state.world.pois.some(function (p) { return p && p.id === 'forgotten_barrow'; }));
        return wonRecently && !alreadyExists;
      },
      title: 'Сон про поле битви',
      text: 'Капітану сниться поле, вкрите воронами, де серед мерців лежить старий меч.',
      build: function () {
        return {
          id: 'camp_battlefield_dream',
          category: 'mystic',
          categoryLabel: 'Містика, Артефакти та Рідкісні знахідки',
          title: 'Сон про поле битви',
          desc: 'Капітану приснилося поле, вкрите чорними воронами, де серед мерців у могилі виблискує стародавній артефактний меч.',
          choices: [
            {
              label: 'Піти за сном (створює на карті світу нову локацію «Забутий курган» з артефактом)',
              apply: function (s) {
                if (s.world && Array.isArray(s.world.pois)) {
                  var w = s.world.width || 200;
                  var h = s.world.height || 200;
                  var px = (s.party && s.party.tileX) || 100;
                  var py = (s.party && s.party.tileY) || 100;
                  var bx = Math.max(12, Math.min(w - 12, px + (px < w / 2 ? 16 : -16)));
                  var by = Math.max(12, Math.min(h - 12, py + (py < h / 2 ? 12 : -12)));
                  if (DG.World && typeof DG.World.findNearestPassable === 'function') {
                    var pass = DG.World.findNearestPassable(s.world, bx, by);
                    if (pass) { bx = pass.x; by = pass.y; }
                  }
                  s.world.pois.push({
                    id: 'forgotten_barrow',
                    type: 'ruins',
                    name: 'Забутий курган',
                    x: bx,
                    y: by,
                    tier: 2,
                    hasArtifact: true,
                    looted: false
                  });
                  if (DG.World && typeof DG.World.revealFogAround === 'function') {
                    DG.World.revealFogAround(s, bx, by, 14);
                  }
                }
                return { message: 'Ви позначили шлях за видінням: на карті світу відкрито нову локацію «Забутий курган» з давнім артефактом!' };
              }
            }
          ]
        };
      }
    }
  ];

  (function ensureStaticCampChoices() {
    var dummyState = {
      roster: [
        { id: 'v1', name: 'Граф', level: 4, equipment: {}, perks: [], specialClass: 'vampire', curse: 'vampire', bonds: {} },
        { id: 'w1', name: 'Лютий', level: 4, equipment: {}, perks: [], specialClass: 'werewolf', curse: 'werewolf', bonds: {} },
        { id: 'n1', name: 'Марак', level: 4, equipment: {}, perks: [], specialClass: 'necromancer', bonds: {} },
        { id: 'l1', name: 'Корін', level: 4, equipment: {}, perks: [], specialClass: 'leshy', bonds: {} },
        { id: 'c1', name: 'Ворог', level: 4, equipment: {}, perks: [], specialClass: 'cursed_knight', bonds: {} },
        { id: 'b1', name: 'Марена', level: 4, equipment: {}, perks: [], specialClass: 'witch', bonds: {} },
        { id: 'h1', name: 'Чернислав', level: 6, injuries: ['missing_eye'], equipment: {}, perks: [], bonds: { h2: { battles: 6, isBrother: false } } },
        { id: 'h2', name: 'Святослав', level: 1, initiative: 112, equipment: {}, perks: [], bonds: { h1: { battles: 6, isBrother: false } } },
        { id: 's1', name: 'Ібрагім', level: 2, isSlave: true, dailyWage: 8, equipment: {}, perks: [], bonds: {} }
      ],
      resources: { gold: 500, food: 500, mead: 2 },
      cargo: { ale: 1, wine: 1 },
      armory: ['bandage', 'bandage'],
      captives: [{ id: 'cp1', name: 'Бранець' }],
      dungeon: [{ id: 'p1', name: 'Лорд' }],
      date: { month: 4, year: 1142 },
      day: 10,
      world: { pois: [{ type: 'village', name: 'Село', x: 50, y: 50 }], tileCodes: '' },
      party: { tileX: 50, tileY: 50, satisfaction: 40 },
      houses: [{ id: 'h1', name: 'Дім' }],
      characters: { c1: { alive: true, age: 10, name: 'Юний' } },
      dynasty: {}
    };
    for (var i = 0; i < CAMP_EVENTS.length; i++) {
      var ev = CAMP_EVENTS[i];
      if (!ev.choices && typeof ev.build === 'function') {
        try {
          var built = ev.build(dummyState, Math.random);
          ev.choices = (built && Array.isArray(built.choices)) ? built.choices : [];
        } catch (e) {
          ev.choices = [];
        }
      }
    }
  })();

  var CODEX = {
    worldLore: {
      continentName: 'Червенський Край (Землі Пограниччя)',
      currentYearLabel: 'Літо 1142 від поділу Старої Корони',
      intro: 'Червенський Край — сувора феодальна земля між гірськими перевалами Півночі, хлібними долинами Полудня, випаленим Західним Прикордонням і неспокійним Східним Трактом. Після розпаду давньої держави владу поділили два ворожі королівства, між якими стиснулися підгірні оселі дварфів, глухі діброви ельфів і степові кочовища орків. Тут долю родів вершать не самі лише мечі, а хліб у коморах, династичні шлюби, викуп за полонених князів та тихі змови в кам\'яних палатах.',
      eras: [
        {
          period: 'I. Прадавні межі (до 1 літа)',
          title: 'Підгір\'я, Праліс і Дике Поле',
          text: 'Ще до зведення людських городищ північні хребти належали рудокопам і ковалям Карак-Думу, прадавні бори стерегли лісові ельфи та духи пущі, а східним степом кочували роди орків. Людські племена осіли в річкових долинах, зводячи дубові остроги на переправах і торгових шляхах.'
        },
        {
          period: 'II. Князівська усобиця й Розділ (612–648 рр.)',
          title: 'Народження Сіверського та Полудневого Престолів',
          text: 'Коли старий государ помер без прямого спадкоємця, два наймогутніші воєводи роздерли край тридцятирічною міжусобицею. Виснажені голодом і пошестями, роди закріпили межу по великій річці: північні рудники та хвойні землі відійшли під руку Сіверграда, а південні виноградники, соляні склади й морські пристані — під корону Златограда.'
        },
        {
          period: 'III. Морова Ніч 894 року',
          title: 'Поява Проклятих Родів і Хрестового Ордену',
          text: 'Під час великого мору частина прикордонних панів та вчених-відступників вдалася до заборонених клятв крові, аби пережити смерть. Відтоді в глухих повітах живуть вампіри, вовкулаки й некроманти. У відповідь обидві корони надали особливі грамоти Ордену Інквізиції, чиї загони мають право палити садиби й переслідувати кожного, кого викрито у темній природі.'
        },
        {
          period: 'IV. Війна Попелу (1111–1118 рр.)',
          title: 'Спустошення Західних Маршів',
          text: 'Остання велика війна між Сіверградом і Златоградом випалила прикордонні села й винищила половину старого лицарства. Мир 1118 року виявився лише передишкою: королівські скарбниці спорожніли, тож справжньою силою на дорогах стали дрібні шляхтичі, найманські хоругви й вільні воєводи — такі, як ваш рід.'
        },
        {
          period: 'V. Літо 1142 — Час хиткого миру',
          title: 'Десятиліття змов, дефіцитів і великих криз',
          text: 'Воєводи знову точать зброю, купці скаржаться на розбій на трактах, а кожні пів року після першого великого потрясіння на край може впасти нова біда — від Чорної Чуми до селянського бунту чи вторгнення орди. Кожен укладений шлюб, відбитий караван чи голос на Сеймі здатен змінити карту континенту.'
        }
      ],
      powers: [
        {
          icon: '♛',
          name: 'Північне Королівство (Сіверград)',
          ruler: 'Королівський Дім Залізної Корони — суворі воєводи північних рубежів',
          economy: 'Залізна руда, хутро, вовчі лускаті панцирі, бородаті сокири та важка піхота.',
          politics: 'Тримається на військовій присязі й честі роду. Північні пани зневажають південні інтриги, але часто потерпають від суворих зим і неврожаїв.'
        },
        {
          icon: '✦',
          name: 'Південне Королівство (Златоград)',
          ruler: 'Королівський Дім Багряного Сонця — заможна корона торгівлі й арбалетів',
          economy: 'Вино, шовк, прянощі, естоки, позолочені шаблі, бригантини й облогові арбалети.',
          politics: 'Найбагатший край континенту, де влада вимірюється золотом, шлюбними угодами й впливом Ордену Інквізиції.'
        },
        {
          icon: '‡',
          name: 'Західне Прикордоння',
          ruler: 'Спірні маркграфства й сторожові застави на переправах',
          economy: 'Військові контракти (+20% до платні), алебарди, павези, готичні салади й бойові ціпи.',
          politics: 'Буферна земля постійних набігів і дрібних війн — найкраще місце, щоб вибити першу славу й власну твердиню.'
        },
        {
          icon: '◈',
          name: 'Східний Тракт і Вільні Притулки',
          ruler: 'Купецькі ватаги, контрабандисти та підпільні братства',
          economy: 'Чорний ринок, маски чумних лікарів, мечі катів, алхімія й найманці-вигнанці.',
          politics: 'Землі поза королівським судом, де приймають навіть проклятих володарів і продають заборонені товари.'
        },
        {
          icon: '❖',
          name: 'Нелюдські Анклави: Карак-Дум, Діброви Ельфів та Степи Орків',
          ruler: 'Самобутні народи поза людським правом',
          economy: 'Рунні молоти й панцирі дварфів, тисові луки й листяна луска ельфів, степові трофеї орків.',
          politics: 'Кожен народ має власні бойові риси й закони: дварфи шанують міцне слово, ельфи боронять ліси, а орки поважають лише силу клинка.'
        }
      ],
      politicsLogic: [
        {
          title: 'Живі Доми та реальні полководці',
          text: 'Кожен замок тримає реальний шляхетний рід із живим лордом, дружиною та дітьми. Лорди особисто водять патрулі й війська картою, воюють із мародерами та ворогами, старіють, гинуть і передають владу спадкоємцям.'
        },
        {
          title: 'Сейм Лордів і боротьба за Корону',
          text: 'Періодично скликається Королівський Сейм, де кожен союзний або васальний Дім віддає свій голос. Корону можна здобути як штурмом столиці, так і золотом, шлюбами, компроматом та інтригами.'
        },
        {
          title: 'Полон, Викуп і Кровна Помста',
          text: 'Перемога над польовим загоном Лорда дає змогу взяти його в полон заради викупу, примусового миру чи васалітету. Та страта шляхтича накликає вічну Кровну Помсту його роду.'
        },
        {
          title: 'Закон Срібла і Вогню',
          text: 'Смертний правитель може пройти рідкісний сюжетний шлях на карті й переродитися (Вампір, Вовкулака, Некромант, Паладин чи Хранитель Пралісу) — лише один раз на життя. Без Плаща-Маскування [P] темну природу одразу викриває міська сторожа та Інквізиція.'
        }
      ]
    },
    tutorial: [
      {
        id: 'combat_basics',
        icon: '‡',
        title: 'Тактичний бій, Відступ та Меню бою',
        points: [
          'Очки Дії (AP): кожен боєць зазвичай має 9 AP за хід (Дварфи й Нежить — 8 AP). Крок коштує 2–3 AP, удар або постріл — 3–6 AP.',
          'Втома (Fatigue): кожен крок, удар і отримане влучання додають Втому. Коли Втома повна — використайте «Чекати» [W] або перк «Перепочинок».',
          'Зона контролю (ZoC): відхід від сусіднього ворога ближнього бою дає йому безкоштовний удар перехоплення. Уникайте цього перком «Легка хода», «Ротацією» або Димовою бомбою.',
          'Щити, Стіни й Височини: «Стіна щитів» підвищує Захист і ріже шкоду, «Стіна списів» відкидає нападників, а кожен зайвий союзник поруч із ціллю дає +5% до влучності.',
          'Меню бою й Відступ [R] / [Esc]: кнопка «Меню / Відступ [R]» відкриває меню бою з 4 діями — Продовжити бій, Тактичний відступ на карту, Збереження/Завантаження або Вихід у головне меню без примусового завершення бою.'
        ]
      },
      {
        id: 'plague_and_crises',
        icon: '†',
        title: 'Як перемогти Чуму та інші Світові Кризи (раз на пів року)',
        points: [
          'Світові Кризи тривають 30 днів: перша велика криза приходить близько 100-го дня, а після її завершення кожна наступна спалахує приблизно раз на пів року (кожні ~180 днів) і не повторюється підряд.',
          'Світ бореться сам: армії Домів, гарнізони й мандрівні герої щодня б\'ються проти кризи. Без вашої участі континент усе одно виграє або впаде в Темну Добу за 30 днів.',
          'ЯК ПЕРЕМОГТИ ВЕЛИКУ ЧУМУ: 1) Зайдіть у заражений замок (позначений чумним банером) і натисніть «Спорядити лазарет і трави» (за золото/провіант, дешевше з Чумним лікарем або Відьомським еліксиром) — це миттєво вилікує замок (plagueDays = 0) і дасть +12% до спротиву світу! 2) Або оголосіть «Суворий карантин і спалення вогнищ» (перевірка Лідерства/Інтриги) без витрати золота (+10% спротиву). 3) Відкрийте «Штаб Кризи» — об\'єднайте Доми в Коаліцію (+8% за кожен Дім), бийте чумні загони на карті або прийміть Фінальну Битву.',
          'Захист загону від мору: придбайте на Східному Тракті «Дзьобату маску чумного лікаря» або тримайте Мейстера в Раді — це зменшує ризик хвороб і отрут.'
        ]
      },
      {
        id: 'council_and_plots',
        icon: '§',
        title: 'Таємна Рада, Змови та Реальний Вплив Інтриг',
        points: [
          'На що впливають Змови (відкриваються у вкладці «Дипломатія та інтриги» чужого замку): це не декорація, а прямий важіль війни та політики. Шанс успіху залежить від Інтриги вашого Лорда + навички Таємного Радника − Інтриги ворожого Лорда.',
          'Диверсія в гарнізоні (14 дн.): ріже гарнізон ворожого замку на -35%, підриває запаси їжі на -30 і спрощує наступний штурм або облогу.',
          'Посіяти розбрат (16 дн.): розриває союз цільового Дому, нацьковує на нього сусіда (створює ворожнечу), знижує прихильність Короля (-25) й відбирає голоси на Сеймі.',
          'Отруєння правителя (22 дн.): прибирає сильного ворожого Лорда, викликаючи кризу спадкування та зриваючи його воєнні походи.',
          'Викрадення спадкоємця (18 дн.): кидає спадкоємця у вашу Темницю (для викупу, примусового миру або васалітету) чи одразу приносить швидкий викуп золотом.',
          'Селянський бунт (16 дн.): піднімає озброєних повстанців у селах суперника, знижує їхній дохід та сковує ворожі патрулі. Увага: провал змови знижує стосунки (-35) й може викликати Кровну Помсту!'
        ]
      },
      {
        id: 'economy_and_arsenal',
        icon: '◈',
        title: 'Жива Економіка, Регіональна Зброя та Ринок Замків',
        points: [
          'Кожен регіон кує своє спорядження: на Півночі шукайте бородаті сокири й вовчу луску, на Півдні — естоки, позолочені шаблі, бригантини й облогові арбалети, на Західному Прикордонні — алебарди, ціпи, готичні салади й павези, на Сході — маски чумного лікаря й чорні мечі катів, а біля Карак-Думу та Дібров — рунну сталь дварфів і тисові луки ельфів.',
          'Асортимент ринку живий і оновлюється щотижня (раз на 7 днів): залежить від процвітання замку, запасів заліза/деревини, облог та прибуття караванів. У зубожілому чи обложеному замку дорогі лати й майстрова зброя зникають із полиць або миттєво розкуповуються!',
          'Самовідновлення економіки: у мирний час села й замки щодня відновлюють процвітання, збирають урожай і шлють каравани відбудови. Під час голоду, набігів чи війни купуйте дешеві товари там, де ярмарковий надлишок, і продавайте туди, де спалахнув дефіцит (слідкуйте за чутками в тавернах!).'
        ]
      },
      {
        id: 'races_guide',
        icon: '❖',
        title: 'Раси Континенту та їхні Бойові Бонуси',
        points: [
          'Люди: +15% до здобутого досвіду (XP), +4 до Рішучості — швидко ростуть у рівнях і скрізь свої.',
          'Дварфи Підгір\'я: 8 AP, натомість повний імунітет до паніки та відкидання, +55% опір оглушенню, +18 вродженої броні й +14% шкоди молотами та сокирами.',
          'Лісові Ельфи: +12% влучності зі стрілецької зброї, +14 Ініціативи, +15 Захисту і легкий рух у лісі (але -6 макс. HP).',
          'Орки Степів: +22 HP, +15% шкоди в ближньому бою (+20% дворучною сокирою) та Лють (+18% шкоди при <50% HP), але з\'їдають удвічі більше провіанту.',
          'Гобліни: коштують лише 1 зол./день, +18 Ініціативи, +6 Захисту й отруюють ворогів кинджалами.',
          'Вампіри, Вовкулаки, Лісовики та Нежить: унікальні надприродні механіки — викрадення життя й сила ночі (вампіри), регенерація та звіряча форма (вовкулаки), імунітет до отрути й лісова регенерація (лісовики), повна відсутність страху й витрат на утримання (нежить).'
        ]
      },
      {
        id: 'survival_camp',
        icon: '▲',
        title: 'Виживання загону: Провіант, Кров, Маскування і Табір',
        points: [
          'Їжа та Табір [C]: живі бійці щодня їдять провіант. У таборі поранені гояться вдвічі швидше, можна полювати в лісі або біля води, а платня падає на 25%.',
          'Кров і Торпор (Вампіри): вампіри не їдять хліб — поповнюйте Кров укусами в бою, нічним полюванням або на Чорному ринку. При 0 Крові настає Торпор (-45% характеристик).',
          'Маскування [P] та Інквізиція: якщо у загоні є прокляті істоти, без Плаща-маскування [P] сторожа звичайних замків підніме тривогу й вишле Інквізицію.'
        ]
      },
      {
        id: 'dynasty_regions',
        icon: '♛',
        title: 'Династія, Спадкування, Армії Домів і Замки',
        points: [
          'Династія та Спадкування: укладайте шлюби, виховуйте дітей з опікунами, призначайте спадкоємця. Якщо правитель загине без дорослої дитини, прапор може прийняти живий воїн вашої гвардії.',
          'Живі Армії та Патрулі: кожен замок поповнює гарнізон і висилає патрулі й воєвод на дороги, які реально б\'ються з розбійниками, орками й нежиттю навіть після 100-го і 300-го дня кампанії.',
          'Власна Твердиня [B]: збудуйте власний замок або захопіть чужий за претензією. Кузня 3-го рівня дозволяє кувати родові Реліквії.'
        ]
      },
      {
        id: 'quests_and_contracts',
        icon: '§',
        title: 'Сюжетні Завдання, NPC-діалоги, Повороти й Контракти',
        points: [
          'Іменні NPC [!] у тавернах і селах: у кожному замку є унікальні співрозмовники — розпитайте їх про місцеві справи та оберіть, чи братися за завдання.',
          'Повороти в дорозі: на шляху до цілі квесту може трапитися несподівана зустріч, перехоплений лист або пропозиція суперника, що змінить фінал історії.',
          'Контекстні контракти та каравани: кожне місто замовляє те, чого потребує зараз (голод — провіант, війна — розвідка й диверсія, звірі — полювання). Супровід каравану може пройти мирно, підкинути дорожню дилему або засідку відповідно до місцевості.'
        ]
      },
      {
        id: 'crises_and_natures',
        icon: '◆',
        title: 'Надприродні Переродження (Виняткові Сюжетні Шляхи)',
        points: [
          'Смертний правитель може натрапити під час мандрів на рідкісний сюжет і стати Вампіром, Вовкулакою, Архінекромантом, Паладином або Хранителем Пралісу.',
          'Лише одна сутність на життя: обравши шлях (наприклад, Вампіра), ви отримуєте реальні бойові уміння (укус, рій кажанів, гіпноз), але назавжди закриваєте несумісні переродження.'
        ]
      }
    ],
    factions: [
      {
        id: 'vampire',
        icon: '◆',
        name: 'Клани Вампірів',
        subtitle: 'Володарі Ночі та Багряної Крові',
        origin: 'Давні аристократи та жертви прокляття Sanguis Noctis, що ховаються у Багряних Склепах і Тіньових Притулках Сходу.',
        beliefs: 'Культ Вічності та Права Сильного: смертні — лише стадо, а справжня шляхетність полягає в безсмертній крові.',
        enemies: 'Інквізиція Ордену, Дампіри, Прокляті Лицарі-відступники.',
        allies: 'Окремі ковени болотних відьом, підпільні работорговці Сходу.',
        gameplayNotes: 'Сильніші вночі; «Укус вампіра» лікує й обертає ворогів. Бояться срібної зброї та прямого сонця.'
      },
      {
        id: 'cultist',
        icon: '✦',
        name: 'Темні Культисти',
        subtitle: 'Братерства Багряного Заповіту',
        origin: 'Таємні секти в руїнах та підпільних притулках, що шукають покровительства стародавніх богів крові й тіней.',
        beliefs: 'Жертвопринесення відкриває шлях до безстрашності та темних дарів, недоступних простим смертним.',
        enemies: 'Церква, Інквізиція, феодальні барони Півдня.',
        allies: 'Вампіри, Некроманти, Проклятий Лицар.',
        gameplayNotes: 'Висока рішучість; відкривають доступ до Тіньових Притулків без ворожості.'
      },
      {
        id: 'necromancer',
        icon: '†',
        name: 'Некроманти',
        subtitle: 'Ткачі Прахів і Піднімачі Мерців',
        origin: 'Вигнані маги й учені заборонених скрипторів, що перетворили кладовища та кургани на свої некрополі.',
        beliefs: 'Смерть — лише початок служби; армія з кісток не знає страху, втоми й бунту.',
        enemies: 'Інквізиція, Ельфи Древнього Листя, Дварфи.',
        allies: 'Вампіри, Темні культисти.',
        gameplayNotes: 'Піднімають полеглих ворогів просто у бою («Підняти труп»), а вцілілі зомбі приєднуються до загону без витрат золота та їжі.'
      },
      {
        id: 'inquisition',
        icon: '☩',
        name: 'Інквізиція Ордену',
        subtitle: 'Мисливці Срібла та Вогню',
        origin: 'Військово-релігійний орден Імперії Багряного Сонця, створений для винищення нечисті й єретиків на трактах.',
        beliefs: 'Будь-яке прокляття мусить бути випалене вогнем і сріблом до сьомого коліна.',
        enemies: 'Вампіри, Вовкулаки, Відьми, Некроманти, Культисти.',
        allies: 'Корона Півдня, мисливці-дампіри на службі Ордену.',
        gameplayNotes: 'Озброєні срібними арбалетами й вогняними горщиками; при викритті без Плаща-маскування блокують людські міста й оголошують полювання.'
      },
      {
        id: 'knights',
        icon: '◈',
        name: 'Лицарство й Феодальні Доми',
        subtitle: 'Шляхетна сталь Півночі та Півдня',
        origin: 'Правлячі династії замків та столиць, що ведуть одвічні міжусобиці за села, титули й трон.',
        beliefs: 'Честь роду, присяга крові, турнірна слава та влада над землею.',
        enemies: 'Суперницькі Доми, Розбійники, Орки, Усі нелюдські загарбники.',
        allies: 'Союзні доми за шлюбними договорами, найманці.',
        gameplayNotes: 'Потужна важка броня, щити й алебарди; з полоненими лордами можна торгуватися або розв\'язати Кровну Помсту.'
      },
      {
        id: 'dwarf',
        icon: '◈',
        name: 'Дварфи Підгірних Цитаделей',
        subtitle: 'Майстри Рун і Сталевої Стіни',
        origin: 'Мешканці гірських твердинь (Карак-Дум та ін.), які бережуть давні секрети рунного кування й порохової зброї.',
        beliefs: 'Слово, викарбуване в камені, та якість броні важать більше за будь-яку золоту корону.',
        enemies: 'Орки, Гобліни, Печерні Тролі, Некроманти.',
        allies: 'Чесні найманці, що приносять трофеї монстрів (окрім вампірів і некромантів).',
        gameplayNotes: 'Мають 8 AP за хід, натомість повний імунітет до паніки та поштовхів щитом; у Цитаделях за трофеї гартують зброю (+15% шкоди) й броню (+25 міцності).'
      },
      {
        id: 'elf',
        icon: '❧',
        name: 'Лісові Ельфи Святилищ',
        subtitle: 'Охоронці Вічного Листя',
        origin: 'Прадавній народ густих пралісів, чиї стріли б\'ють без промаху крізь найгустіші хащі.',
        beliefs: 'Рівновага Живого Лісу вища за війни смертних; кожна зрада природи карається стрілою.',
        enemies: 'Орки, Нежить, руйнівники лісів.',
        allies: 'Лісовики, Вовкулаки, Болотні відьми.',
        gameplayNotes: 'Найвища ініціатива й влучність луків, 0 штрафу за рух у лісі та +15 Захисту серед дерев. Джерело Вічного Листя миттєво зцілює загін.'
      },
      {
        id: 'orc',
        icon: '†',
        name: 'Клани Орків і Гоблінів',
        subtitle: 'Залізо, Бартер і Право Сили',
        origin: 'Войовничі степові й скельні орд-клани, що поважають лише того, хто переміг їхнього Вождя в чесному поєдинку.',
        beliefs: 'Хто перемагає у січі — той і господар; слабкі гідні лише кайданів або казана.',
        enemies: 'Дварфи, Ельфи, Феодальні Доми.',
        allies: 'Той, хто здолав Вождя на арені честі; найманці з високою силою.',
        gameplayNotes: 'Орки споживають удвічі більше їжі, але б\'ють на +20% сильніше дворучними сокирами; гобліни дешеві (1 зол./д) і носять сітки й отруту.'
      },
      {
        id: 'leshy',
        icon: '❧',
        name: 'Лісовики та Хранителі Хащ',
        subtitle: 'Жива Кора Пралісу',
        origin: 'Стародавні духи та перероджені слідопити, що сплелися з корінням вікових дубів.',
        beliefs: 'Ліс пам\'ятає кожну сокиру; хто береже гай — отримує силу землі.',
        enemies: 'Лісоруби-палії, Орки, Нежить, Інквізиція.',
        allies: 'Лісові Ельфи, Зграї Вовкулак.',
        gameplayNotes: 'Зв\'язують ворогів корінням, нарощують панцир кори з шипами та пробуджують Священні Гаї на лісових тайлах.'
      },
      {
        id: 'werewolf',
        icon: '♞',
        name: 'Вовкулаки та Діти Місяця',
        subtitle: 'Прокляття Звіриної Крові',
        origin: 'Перевертні з північних хащ і Вовчих Капищ, в чиїх жилах кипить лють альфа-хижака.',
        beliefs: 'Зграя сильніша за самотнього вовка, але у вожаків може бути лише один ватажок.',
        enemies: 'Інквізиція, Мисливці-Дампіри, Срібна зброя.',
        allies: 'Лісові Ельфи, Лісовики, інколи Братство Ульфхеднарів.',
        gameplayNotes: 'Регенерують HP щоходу, у звіриній формі отримують 11 AP і пазурі; максимум 3 вовкулаки в загоні (інакше б\'ються за вожацтво).'
      }
    ],
    bestiaryMeta: {
      thug: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Тракти, розбійницькі табори', specialAttacks: 'Грубий удар сокирою, розбійницький натиск', weaknesses: 'Низька мораль (38) і легкий захист — легко тікають при оточенні', loot: 'Дрібне золото, прості сокири' },
      bandit_thug: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Прикордонні шляхи, засідки', specialAttacks: 'Напад зграєю, рублячі удари сокирою', weaknesses: 'Слабка броня (15/30) і низька рішучість — панікують після перших втрат', loot: 'Мідь, провіант, прості сокири' },
      bandit_poacher: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Лісові хащі, засідки на тракті', specialAttacks: 'Прицільний постріл із короткого лука', weaknesses: 'Дуже слабкий у ближньому бою, майже без броні', loot: 'Лук, стріли, провіант' },
      peasant_rebel: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Бунтівні села, Селянська Революція', specialAttacks: 'Стіна списів, відштовхування новачків', weaknesses: 'Крихка рішучість — ламаються після перших втрат', loot: 'Списи, шкіряні наплічники' },
      raider: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Розбійницькі табори, Західне Прикордоння', specialAttacks: 'Кидок ловчої сітки, тактична Стіна щитів', weaknesses: 'Бояться пробивної зброї (молотів і алебард)', loot: 'Кольчуга, мечі, трофейне золото' },
      bandit_raider: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Тракти, караванні засідки', specialAttacks: 'Щитова зв\'язка, швидкий перехід у фланг', weaknesses: 'Вразливі до дробильної зброї та обстрілу з височини', loot: 'Кольчуга, щити, золото' },
      enemy_crossbowman: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Замкові гарнізони, армії Півдня', specialAttacks: 'Болт із високим пробиттям броні, зміна на меч впритул', weaknesses: 'Потребує перезарядки; вразливий до швидкого флангу', loot: 'Легкий арбалет, срібло' },
      feudal_man_at_arms: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Дружини васальних Домів, Світова Війна', specialAttacks: 'Стіна щитів, стійкий стрій', weaknesses: 'Важке спорядження швидко виснажує їх у болоті', loot: 'Кольчуга, щити, золото Дому' },
      bandit_leader: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Укріплені табори розбійників', specialAttacks: 'Потужні рубані удари, прорив щитом, команда розбійникам', weaknesses: 'Після загибелі отамана решта розбійників часто тікає', loot: 'Сокира, лати, значна здобич' },
      militia_guard: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Села та міські застави', specialAttacks: 'Оборонна стійка списом', weaknesses: 'Низькі навички бою та слабка мораль', loot: 'Звичайні припаси' },
      house_footman: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Армії Королівств і феодальних лордів', specialAttacks: 'Щитовий стрій, підтримка воєводи', weaknesses: 'Вразливі до дробильної зброї (булави, молоти)', loot: 'Лицарське спорядження, полонені' },
      house_knight: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Столичні дружини, Розкол Баронів', specialAttacks: 'Важкий щитовий таран, висока стійкість у латах', weaknesses: 'Мала ініціатива; ефективна дворучна бронебійна зброя', loot: 'Півлати, великий шолом, знатний полонений' },
      hedge_knight: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Турніри, мандрівні герої, Світова Війна', specialAttacks: 'Круговий розруб дворучним мечем, «Шаленство»', weaknesses: 'Без щита — вразливий до вогню лучників і сіток', loot: 'Дворучний меч, важкі лати' },
      enemy_swordmaster: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Елітні найманці, гвардія багатих лордів', specialAttacks: 'Надзвичайне парирування й контратаки, ухиляння', weaknesses: 'Тонка броня: ловіть сіткою або бийте площинно/магією', loot: 'Іменна чи якісна сталь, золото' },
      berserker: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Північні землі, Північна Орда', specialAttacks: 'Люта атака без страху, бонуси при низькому HP', weaknesses: 'Легка броня (20/40) — стріли й списи швидко зупиняють його', loot: 'Бойова сокира, трофейні припаси' },
      enemy_cannoneer: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Армії Златограда, облогові роти', specialAttacks: 'Постріл з ручної гармати (гучний залп по броні)', weaknesses: 'Довга перезарядка 8 AP; знищуйте в рукопашній', loot: 'Ручниця-гармата, порох, золото' },
      inquisitor_hunter: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Патрулі Ордену, Хрестовий Похід Фанатиків', specialAttacks: 'Срібні арбалетні болти, Вогняні горщики по площі', weaknesses: 'Середня броня, слабкі в ближньому клінчі', loot: 'Срібний арбалет, вогняні колби' },
      inquisitor_captain: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Каральні загони Ордену, Полювання Інквізиції', specialAttacks: 'Срібний меч (+шкода по нечисті), Освячена стійкість, вогонь', weaknesses: 'Важка срібна броня вразлива до пробивного вогню й магії', loot: 'Срібна зброя, важкі лати' },
      caravan_guard: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Торгові каравани між замками', specialAttacks: 'Щитова охорона обозу', weaknesses: 'Передбачувана оборонна тактика', loot: 'Товари каравану, їжа, золото' },
      mercenary_captain: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Вільні роти, Західне Прикордоння', specialAttacks: 'Грамотна ротація, щит і висока влучність', weaknesses: 'Тільки колективне оточення або фокус-вогонь', loot: 'Якісна зброя й броня' },
      peasant_worker: { category: 'Люди й Інквізиція', danger: 1, habitat: 'Села та польові обози', specialAttacks: 'Відчайдушний удар сокирою', weaknesses: 'Мінімальні характеристики та боязкість', loot: 'Хліб, дрібна мідь' },
      enemy_plague_doctor: { category: 'Люди й Інквізиція', danger: 2, habitat: 'Чумні вогнища, Чорний Мор, Східний Тракт', specialAttacks: 'Чумна бомба (газ в обхід лат), отруйні кинджали', weaknesses: 'Мало HP і слабка фізика в ближньому бою', loot: 'Антидот, алхімічні склянки' },
      enemy_ulfhednar: { category: 'Люди й Інквізиція', danger: 3, habitat: 'Північні пущі, Вовчі лігва', specialAttacks: 'Стрибок-наскок Вовка (збиває Стіну щитів), бойовий клич', weaknesses: 'Без щита та важких лат; уразливий до стрільби та списів', loot: 'Велика сокира, вовча шкура' },
      dire_wolf: { category: 'Звірі', danger: 1, habitat: 'Ліси, Західне Прикордоння, нічні засідки', specialAttacks: 'Швидкий забіг у фланг, рвані рани (ініц. 122)', weaknesses: 'Майже немає броні (0/10), боїться Стіни списів та вогню', loot: 'Шкура лютововка' },
      ghoul: { category: 'Звірі', danger: 2, habitat: 'Кладовища, руїни, місця давніх битв', specialAttacks: 'Пожирання трупів для лікування та посилення, стрімкі випади', weaknesses: 'Тонка шкіра — нищіть трупи або тримайте стрій списів', loot: 'Проклята кістка, трофеї' },
      werewolf: { category: 'Звірі', danger: 3, habitat: 'Вовчі Капища, Кривавий Місяць, нічні ліси', specialAttacks: 'Дві атаки пазурами, регенерація щоходу, шанс заразити лікантропією', weaknesses: 'Срібна зброя, Вогняний горщик (зриває реген)', loot: 'Шкура лютововка, Трофейне ікло' },
      alpha_werewolf: { category: 'Звірі', danger: 4, habitat: 'Вовчі Капища, сюжет «Шлях Вовкулаки», полювання на альфа-звіра', specialAttacks: 'Лютий стрибок, потрошення броні, потужна регенерація щоходу', weaknesses: 'Тільки срібло, вогонь, ловчі сітки та жорсткий фокус', loot: 'Трофейне ікло, шкури, іменна здобич' },
      lindwurm_spawn: { category: 'Звірі', danger: 4, habitat: 'Гірські перевали, далекі лігва', specialAttacks: 'Нищівний удар велетня, величезний запас здоров\'я', weaknesses: 'Повільний; вразливий до отрути, болтів і кайту', loot: 'Трофейні ікла, велике срібло' },
      enemy_leshy: { category: 'Звірі', danger: 3, habitat: 'Прадавній Праліс, густі хащі', specialAttacks: 'Коріння-пастки, Панцир Кори з шипами, залп колючок', weaknesses: 'Вразливий до вогню (Вогняний горщик) та гострих сокир', loot: 'Рідкісні лісові трави й трофеї' },
      orc_young: { category: 'Орки', danger: 1, habitat: 'Орочі табори, східні степи', specialAttacks: 'Нерозсудливий ривок у стрій', weaknesses: 'Без обладунків, легко панікує під градом стріл', loot: 'Прості сокири' },
      orc_warrior: { category: 'Орки', danger: 2, habitat: 'Орочі стійбища, Навала Орків', specialAttacks: 'Потужний тиск на щит, високе здоров\'я та важка броня', weaknesses: 'Повільна ініціатива (94); виснажуйте їх на відстані', loot: 'Ороча сталь, щити, золото' },
      orc_warlord: { category: 'Орки', danger: 3, habitat: 'Фортеця Орків, авангард Навали Орків', specialAttacks: 'Командирський рев, +20% шкоди важким клинком, товста броня', weaknesses: 'Низька ініціатива та вразливість до кинджалів/молотобійства в обхід лат', loot: 'Трофейне ікло, якісна броня' },
      orc_chieftain: { category: 'Орки', danger: 4, habitat: 'Фортеця Орків (ритуальний поєдинок)', specialAttacks: 'Ритуальні рубані удари великою сокирою з берсерком', weaknesses: 'Боїться ловчих сіток, отрути та тактичного відступу', loot: 'Доступ до клану орків, Слава, золото' },
      skeleton_warrior: { category: 'Нежить і Вампіри', danger: 1, habitat: 'Кладовища, руїни, Навала Нежиті', specialAttacks: 'Імунітет до паніки та кровотечі, стрій списів', weaknesses: 'Вразливий до дробильної зброї (молоти й булави), слабкий проти вогню; стріли погано пробивають кістки', loot: 'Проклята кістка, давня зброя' },
      risen_zombie: { category: 'Нежить і Вампіри', danger: 1, habitat: 'Кладовища, похід некромантів', specialAttacks: 'Нечутливий до болю й моралі', weaknesses: 'Надзвичайно повільний; низький захист', loot: 'Проклята кістка' },
      necromancer: { category: 'Нежить і Вампіри', danger: 3, habitat: 'Некрополі, Навала Нежиті, Східний Тракт', specialAttacks: 'Піднімає трупи в бою, б\'є «Кістяним списом» крізь броню', weaknesses: 'Ховається за спинами — проривайтеся до нього стрілами чи стрибком', loot: 'Проклята кістка, артефакти, золото' },
      wight_lord: { category: 'Нежить і Вампіри', danger: 3, habitat: 'Давні кургани, Навала Нежиті', specialAttacks: 'Важкий дворучний клинок, смертельна холодна стійкість', weaknesses: 'Дробильні молоти, освячені удари та срібло', loot: 'Важкі лати, прокляті кістки' },
      blood_thrall: { category: 'Нежить і Вампіри', danger: 1, habitat: 'Багряні Склепи, Тіньові Притулки', specialAttacks: 'Віддана прикриттям охорона вампірів', weaknesses: 'Звичайні людські слабкості', loot: 'Флакони крові, золото' },
      feral_vampire: { category: 'Нежить і Вампіри', danger: 2, habitat: 'Багряні Склепи, нічні шляхи', specialAttacks: 'Укус із вампіризмом (30%), висока ініціатива (135)', weaknesses: 'Тонка броня (20/40), боїться срібла й освяченого леза', loot: 'Кров, трофейні кинджали' },
      vampire_duelist: { category: 'Нежить і Вампіри', danger: 3, habitat: 'Багряні Склепи, Тіньові Притулки, Затьмарення', specialAttacks: 'Високе ухилення, вампіризм 42%, шанс зараження', weaknesses: 'Срібна зброя, сітки, німота Дампіра', loot: 'Проклята кістка, тонке срібло' },
      elder_vampire: { category: 'Нежить і Вампіри', danger: 4, habitat: 'Багряні Склепи, сюжет «Шлях Вампіра», Затьмарення', specialAttacks: 'Кроковий телепорт (Зграя тіней), 45% лікування з удару, жорстокі комбінації', weaknesses: 'Срібло, вогонь, Освячене лезо й приковування ланцюгом', loot: 'Трофейне ікло, елітна здобич' },
      swamp_witch: { category: 'Нежить і Вампіри', danger: 3, habitat: 'Чорна Трясовина, прокляті болота', specialAttacks: 'Одурманення (підкорює ваших воїнів), прокляття крихкості броні, Трясовина', weaknesses: 'Слабке здоров\'я (74) в ближньому бою; лікуйте підкорених і бийте швидко', loot: 'Алхімічні еліксири, кістки' },
      enemy_cursed_knight: { category: 'Нежить і Вампіри', danger: 3, habitat: 'Прокляті руїни, Східний Тракт, Затьмарення', specialAttacks: 'Пекельний розруб із ремонтом власної броні, Жах проклятих лат', weaknesses: 'Низька швидкість (92); пробивайте молотами та сріблом', loot: 'Проклята кістка, золото' },
      boss_archlich: { category: 'Боси', danger: 5, habitat: 'Легендарне лігво: Цитадель Архіліча', specialAttacks: 'Масове підняття легіонів мерців, нищівний «Кістяний спис»', weaknesses: 'Освячене лезо Дампіра, срібло, швидкий прорив до задньої лінії', loot: 'Іменний артефакт Tier 3, величезна Слава' },
      boss_orc_titan: { category: 'Боси', danger: 5, habitat: 'Легендарне лігво: Трон Орочого Титана', specialAttacks: 'Титанські розруби великою сокирою, нестримний берсерк', weaknesses: 'Отруйні зілля, ловчі сітки, бронебійні молоти й кайт', loot: 'Іменна зброя Титана, трофейні ікла' },
      boss_cursed_king: { category: 'Боси', danger: 5, habitat: 'Легендарне лігво: Склеп Проклятого Короля', specialAttacks: 'Крижана аура жаху (-мораль навколо), надважкі прокляті лати', weaknesses: 'Командне оточення, важкі молоти й срібні болти', loot: 'Іменний артефакт проклятої корони' },
      boss_blood_patriarch: { category: 'Боси', danger: 5, habitat: 'Легендарне лігво: Палац Патріарха Крові', specialAttacks: 'Кривавий бенкет (телепорт + лікування), 50% вампіризму, блискавичні удари', weaknesses: 'Тільки срібло, приковування ланцюгом, вогонь та Освячений удар', loot: 'Іменна реліквія Багряної Ночі' }
    }
  };

  var DIFFICULTY_MODES = {
    chronicle: {
      id: 'chronicle',
      name: 'Хронікар',
      tag: 'Легка',
      icon: '§',
      desc: '+30% стартових ресурсів, +20% оплата контрактів, вороги на 15% слабші, помірні кризи.',
      goldMult: 1.30,
      foodMult: 1.30,
      enemyStatMult: 0.85,
      contractPayMult: 1.20,
      crisisPressureMult: 0.80,
      scoreMult: 0.85
    },
    voivode: {
      id: 'voivode',
      name: 'Воєвода',
      tag: 'Стандарт',
      icon: '‡',
      desc: 'Класичний баланс «Крові і Заліза»: справедлива економіка, тактичні бої та живі кризи.',
      goldMult: 1.00,
      foodMult: 1.00,
      enemyStatMult: 1.00,
      contractPayMult: 1.00,
      crisisPressureMult: 1.00,
      scoreMult: 1.00
    },
    blood_iron: {
      id: 'blood_iron',
      name: 'Кров і Залізо',
      tag: 'Хардкор',
      icon: '†',
      desc: '-20% стартового золота, -15% оплати контрактів, вороги на 18% сильніші, нещадні кризи.',
      goldMult: 0.80,
      foodMult: 0.85,
      enemyStatMult: 1.18,
      contractPayMult: 0.85,
      crisisPressureMult: 1.25,
      scoreMult: 1.35
    }
  };

  DG.Data = {
    TERRAIN: TERRAIN,
    HEX_TERRAIN: HEX_TERRAIN,
    RANKS: RANKS,
    PERKS: PERKS,
    SPECIAL_PERK_TREES: SPECIAL_PERK_TREES,
    SPECIAL_PERKS: SPECIAL_PERKS,
    CAMPAIGN_ORIGINS: CAMPAIGN_ORIGINS,
    DIFFICULTY_MODES: DIFFICULTY_MODES,
    WEAPON_CLASSES: WEAPON_CLASSES,
    BIO_ORIGINS: BIO_ORIGINS,
    BIO_EVENTS: BIO_EVENTS,
    BIO_MOTIVES: BIO_MOTIVES,
    BIO_ORIGINS_FEMALE: BIO_ORIGINS_FEMALE,
    BIO_EVENTS_FEMALE: BIO_EVENTS_FEMALE,
    BIO_MOTIVES_FEMALE: BIO_MOTIVES_FEMALE,
    MERC_BACKGROUNDS: MERC_BACKGROUNDS,
    HIDDEN_DARK_EXILE_BIOS: HIDDEN_DARK_EXILE_BIOS,
    TROPHIES: TROPHIES,
    ARMOR_ATTACHMENTS: ARMOR_ATTACHMENTS,
    TILE_TO_CODE: TILE_TO_CODE,
    CODE_TO_TILE: CODE_TO_TILE,
    KINGDOM_PRESETS: KINGDOM_PRESETS,
    VASSAL_TITLES: VASSAL_TITLES,
    POI_TYPES: POI_TYPES,
    VILLAGE_NAMES: VILLAGE_NAMES,
    RUINS_NAMES: RUINS_NAMES,
    CAMP_NAMES: CAMP_NAMES,
    CROSSROADS_NAMES: CROSSROADS_NAMES,
    LAIR_NAMES: LAIR_NAMES,
    BANDIT_CAMP_NAMES: BANDIT_CAMP_NAMES,
    ORC_CAMP_NAMES: ORC_CAMP_NAMES,
    GRAVEYARD_NAMES: GRAVEYARD_NAMES,
    WOLF_SHRINE_NAMES: WOLF_SHRINE_NAMES,
    CRIMSON_CRYPT_NAMES: CRIMSON_CRYPT_NAMES,
    BLACK_MIRE_NAMES: BLACK_MIRE_NAMES,
    DWARF_CITADEL_NAMES: DWARF_CITADEL_NAMES,
    ELVEN_SANCTUARY_NAMES: ELVEN_SANCTUARY_NAMES,
    ORC_STRONGHOLD_NAMES: ORC_STRONGHOLD_NAMES,
    CURSED_HAVEN_NAMES: CURSED_HAVEN_NAMES,
    CRISES: CRISES,
    ITEMS: ITEMS,
    COMPANION_TEMPLATES: COMPANION_TEMPLATES,
    PERMANENT_INJURIES: PERMANENT_INJURIES,
    RECRUIT_ARCHETYPES: RECRUIT_ARCHETYPES,
    ENEMY_ARCHETYPES: ENEMY_ARCHETYPES,
    MALE_NAMES: MALE_NAMES,
    FEMALE_NAMES: FEMALE_NAMES,
    pickUniqueName: pickUniqueName,
    HOUSE_NAMES: HOUSE_NAMES,
    CASTLE_NAMES: CASTLE_NAMES,
    MOTTOS: MOTTOS,
    RACES: RACES,
    TRAITS: TRAITS,
    CONGENITAL_TRAIT_IDS: CONGENITAL_TRAIT_IDS,
    HERALDRY_COLORS: HERALDRY_COLORS,
    HERALDRY_ACCENTS: HERALDRY_ACCENTS,
    HERALDRY_DIVISIONS: HERALDRY_DIVISIONS,
    HERALDRY_EMBLEMS: HERALDRY_EMBLEMS,
    ROAD_EVENTS: ROAD_EVENTS,
    TRADE_GOODS: TRADE_GOODS,
    WORKSHOP_TYPES: WORKSHOP_TYPES,
    LEGENDARY_LAIRS: LEGENDARY_LAIRS,
    FAMED_ITEM_TEMPLATES: FAMED_ITEM_TEMPLATES,
    CAMP_EVENTS: CAMP_EVENTS,
    CODEX: CODEX
  };
})(window.DG = window.DG || {});
