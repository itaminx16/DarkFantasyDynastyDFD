(function (DG) {
  'use strict';

  var EXTRA_ROAD_EVENTS = [
    {
      id: 'loot_quarrel',
      title: 'Сварка через військову здобич',
      text: 'Двоє найманців на привалі ледь не вихопили кинджали: кожен клянеться, що саме він першим помітив срібну чашу в уламках воза.',
      choices: [
        {
          label: 'Вирішити суперечку справедливим судом і поділити срібло',
          reqTrait: 'noble',
          stat: null,
          dc: 0,
          successText: 'Ваше благородство засоромило обох бійців — порядок у загоні зміцнів.',
          success: { fame: 10, xp: 35 }
        },
        {
          label: 'Конфіскувати чашу в скарбницю Дому (дисципліна понад усе)',
          stat: 'leadership',
          dc: 7,
          successText: 'Воїни замовкли перед суворим поглядом командира. +45 золота в обоз.',
          success: { gold: 45, fame: 4 },
          failText: 'Найманці затаїли злобу, але підкорилися.',
          fail: { gold: 25, fame: -6 }
        },
        {
          label: 'Дозволити їм випробувати сили в тренувальному спарингу',
          stat: 'combat',
          dc: 6,
          successText: 'Кілька синців і гучний сміх біля вогнища зняли напругу й загартували загін.',
          success: { xp: 45 },
          failText: 'У запалі бійки один з воїнів розсік брову.',
          fail: { health: -4, xp: 20 }
        }
      ]
    },
    {
      id: 'militia_sparring',
      title: 'Прохання молодого ополченця',
      text: 'Юний боєць підходить до ветеранів після денного маршу і просить показати, як правильно тримати щит та відбивати удар сокири.',
      choices: [
        {
          label: 'Особисто очолити вечірній вишкіл загону (загартований досвід)',
          reqRoster: 'veteran',
          stat: null,
          dc: 0,
          successText: 'Ветерани провели блискучий урок фехтування — увесь стрій отримав +60 XP!',
          success: { xp: 60, fame: 6 }
        },
        {
          label: 'Провести показовий бій із правителем',
          stat: 'combat',
          dc: 6,
          successText: 'Молоді воїни побачили техніку Голови Дому й набралися впевненості.',
          success: { xp: 40, fame: 5 },
          failText: 'Бій вийшов сумбурним, та кожен виніс із нього урок.',
          fail: { xp: 22 }
        },
        {
          label: 'Наказати бійцям висипатися перед завтрашнім походом',
          stat: null,
          dc: 0,
          successText: 'Тиха ніч відновила сили гвардії.',
          success: { health: 4 }
        }
      ]
    },
    {
      id: 'phantom_pain',
      title: 'Тіні старих ран',
      text: 'Уночі біля багаття ветеран прокидається від важкого болю в старій бойовій травмі — дощ нагадує про колишню січ.',
      choices: [
        {
          label: 'Зварити заспокійливий відвар за трактатом (Геній)',
          reqTrait: 'genius',
          stat: null,
          dc: 0,
          successText: 'Знання мейстерської справи миттєво зняло лихоманку й біль.',
          success: { health: 8, xp: 30, fame: 6 }
        },
        {
          label: 'Видати міцного вина й нагородити за вірність (15 золота)',
          cost: { gold: 15 },
          stat: null,
          dc: 0,
          successText: 'Старий воїн підняв чарку за ваш Дім і заприсягнув битися до останнього.',
          success: { fame: 9, xp: 25 }
        },
        {
          label: 'Звеліти терпіти мовчки — війна не знає жалю',
          stat: 'leadership',
          dc: 8,
          successText: 'Слова холодної сталі повернули сувору витримку.',
          success: { xp: 15 },
          failText: 'Настрій у таборі помітно зіпсувався.',
          fail: { fame: -6 }
        }
      ]
    },
    {
      id: 'swamp_cart',
      title: 'Затоплений віз на гаті',
      text: 'На краю трясовини стирчить напівзатонулий віз із королівським клеймом. Навколо кружляють болотяні упирі.',
      choices: [
        {
          label: 'Відігнати упирів у бою й дістати скриню зі скарбом!',
          combatEncounter: { kind: 'beast_pack', title: 'Бій на болотяній гаті', tier: 2, rewardGold: 85, rewardFood: 16 }
        },
        {
          label: 'Дістати вантаж мотузками на відстані (Сила / Хитрість)',
          stat: 'defense',
          dc: 7,
          successText: 'Важкий скриньок витягнули на сухе, не потривоживши болотяних тварюк.',
          success: { gold: 65, food: 12 },
          failText: 'Шум ланцюгів розбудив зграю голодних тварюк — до зброї!',
          failCombatEncounter: { kind: 'beast_pack', title: 'Засідка тварюк на болоті', tier: 2, rewardGold: 70 }
        },
        {
          label: 'Оминути трясовину безпечною стежкою',
          stat: null,
          dc: 0,
          successText: 'Люди й коні залишилися цілими.',
          success: {}
        }
      ]
    },
    {
      id: 'relic_peddler',
      title: 'Таємничий торговець реліквіями',
      text: 'Зігнутий старець у чорному каптурі зупиняється на роздоріжжі й дістає з оксамиту старовинні клинки та обереги предків.',
      choices: [
        {
          label: 'Придбати оберіг предків для бійця (55 золота)',
          cost: { gold: 55 },
          stat: null,
          dc: 0,
          successText: 'Оберіг предків перекочував у ваш обоз.',
          success: { item: 'lucky_charm', fame: 6 }
        },
        {
          label: 'Придбати ковану бойову сокиру (85 золота)',
          cost: { gold: 85 },
          stat: null,
          dc: 0,
          successText: 'Гостра сокира тепер чекає свого воїна в обозі!',
          success: { item: 'war_axe', fame: 8 }
        },
        {
          label: 'Зажадати показати товар силою (Жорстокий / Бій)',
          reqTrait: 'cruel',
          stat: 'combat',
          dc: 7,
          successText: 'Старець зблід від погляду вашого правителя і покинув гаманець, зникнувши в тумані.',
          success: { gold: 90, fame: -10 },
          failText: 'З кущів вийшли його таємні охоронці — найманці!',
          failCombatEncounter: { kind: 'mercenaries', title: 'Охорона мандрівного торговця', tier: 2, rewardGold: 95 }
        }
      ]
    },
    {
      id: 'white_stag',
      title: 'Полювання на Білого Оленя',
      text: 'Серед старого бору промайнув величний білий олень із золотистою шерстю — прадавній знак княжої удачі.',
      choices: [
        {
          label: 'Схилити лук і вполювати легендарного звіра (5 їжі на приманку)',
          stat: 'combat',
          dc: 8,
          cost: { food: 5 },
          successText: 'Один влучний постріл — і загін бенкетує свіжою дичиною, а чутка про удачу шириться краєм!',
          success: { food: 48, fame: 22 },
          failText: 'Гілля збило стрілу, і замість оленя на слідопитів вискочили вовки!',
          failCombatEncounter: { kind: 'beast_pack', title: 'Вовча зграя у хащах', tier: 1, rewardFood: 26 }
        },
        {
          label: 'Не стріляти, а сприйняти появу як благословення (Благородний)',
          reqTrait: 'noble',
          stat: null,
          dc: 0,
          successText: 'Священний олень зник у променях світанку, наповнивши серця воїнів відвагою.',
          success: { fame: 18, health: 8, xp: 30 }
        },
        {
          label: 'Продовжити марш без затримок',
          stat: null,
          dc: 0,
          successText: 'Дорога кличе вперед.',
          success: {}
        }
      ]
    },
    {
      id: 'ravine_ambush',
      title: 'Засідка у вузькій ущелині',
      text: 'Зі схилів над трактом посипалися камені — банда досвідчених налітників перекрила прохід спереду й ззаду!',
      choices: [
        {
          label: 'Прорватися з боєм крізь ворожий стрій! (Тактичний бій)',
          combatEncounter: { kind: 'bandit_raider', title: 'Бій в ущелині', tier: 2, rewardGold: 80, rewardFood: 18 }
        },
        {
          label: 'Використати маневр і вийти на висоту (Геній / Хитрість)',
          stat: 'intrigue',
          dc: 8,
          successText: 'Фланговий обхід розбив засідку ще до початку січі — розбійники втекли, кинувши припаси!',
          success: { fame: 14, food: 18, gold: 35 },
          failText: 'Вороги замкнули кільце — доведеться рубатися на гексах!',
          failCombatEncounter: { kind: 'bandit_raider', title: 'Прорив із засідки', tier: 2, rewardGold: 75 }
        },
        {
          label: 'Використати таємну звірину стежку в яру (Передісторія: Колишній браконьєр)',
          reqBackground: 'poacher',
          stat: null,
          dc: 0,
          successText: 'Браконьєр вивів загін у тил розбійникам — ті розбіглися без бою, лишивши провіант!',
          success: { food: 22, gold: 30, fame: 10 }
        },
        {
          label: 'Вишикувати непробивну стіну щитів і примусити налітників відступити (Бій / Захист 7+)',
          reqStat: { stat: 'defense', min: 7 },
          stat: 'defense',
          dc: 7,
          successText: 'Залізний стрій зламав бойовий запал грабіжників — вони відійшли, залишивши трофеї.',
          success: { fame: 12, gold: 28 },
          failText: 'Ворог усе ж пішов на штурм щитів!',
          failCombatEncounter: { kind: 'bandit_raider', title: 'Штурм стіни щитів', tier: 2, rewardGold: 75 }
        }
      ]
    },
    {
      id: 'hanged_knight',
      title: 'Повішений лицар на розпутті',
      text: 'На старому дубі біля тракту гойдається тіло в побитих латах. На щиті ледь помітний знак колись знатного роду.',
      choices: [
        {
          label: 'Зняти тіло, поховати з почестями й помолитися',
          stat: null,
          dc: 0,
          successText: 'Подорожні оцінили повагу до лицарського звичаю (+12 Слави).',
          success: { fame: 12, xp: 20 }
        },
        {
          label: 'Забрати вцілілу зброю та обшукати сакви',
          stat: null,
          dc: 0,
          successText: 'Знайдено міцний залізний капелін і жменю монет, але погляд мерця тисне на душу.',
          success: { gold: 32, item: 'kettle_helm', fame: -5 }
        }
      ]
    },
    {
      id: 'tavern_brawl',
      title: 'Бійка в придорожній корчмі',
      text: 'У корчмі захмелілі найманці сусіднього барона образили герб вашої династії та перекинули стіл!',
      choices: [
        {
          label: 'Побити нахаб у дворі корчми на гексах! (Тактичний бій)',
          combatEncounter: { kind: 'mercenaries', title: 'Бійка за честь Дому', tier: 1, rewardGold: 60 }
        },
        {
          label: 'Заспокоїти п\'яну ватагу сталевим словом (Красномовний / Лідерство)',
          stat: 'leadership',
          dc: 7,
          successText: 'Ваша харизма змусила забіяк вибачитися й поставити кухоль для вашого загону.',
          success: { fame: 10, food: 10 },
          failText: 'Слова не подіяли — мечі дзенькнули під ліхтарями!',
          failCombatEncounter: { kind: 'mercenaries', title: 'Січ біля корчми', tier: 1, rewardGold: 55 }
        },
        {
          label: 'Мовчки вийти в ніч, не втягуючись у сварку',
          stat: null,
          dc: 0,
          successText: 'Ви зберегли людей від марних подряпин.',
          success: { fame: -3 }
        }
      ]
    },
    {
      id: 'ration_thief',
      title: 'Зникнення харчів із воза',
      text: 'Інтендант доповідає, що вночі хтось порізав мішки з солониною та зерном. Підозра падає на одного з новобранців.',
      choices: [
        {
          label: 'Викрити справжнього винуватця спостереженням (Інтрига)',
          stat: 'intrigue',
          dc: 7,
          successText: 'Ви виявили не новобранця, а контрабандиста-поводиря, і повернули приховані припаси!',
          success: { food: 22, gold: 25, fame: 6 },
          failText: 'Винного не знайдено, а довіра між бійцями похитнулася.',
          fail: { food: -8 }
        },
        {
          label: 'Публічно покарати підозрюваного перед строєм (Жорстокий)',
          reqTrait: 'cruel',
          stat: null,
          dc: 0,
          successText: 'Страх покарання навів залізний порядок у таборі.',
          success: { fame: -4, xp: 30 }
        },
        {
          label: 'Просто подвоїти варту на наступну ніч',
          stat: null,
          dc: 0,
          successText: 'Крадіжки припинилися без галасу.',
          success: { food: -5 }
        }
      ]
    },
    {
      id: 'dice_debt',
      title: 'Картярський борг у таборі',
      text: 'Після гри в кості один із прапорщиків заборгував велику суму й хоче розплатитися казенним щитом.',
      choices: [
        {
          label: 'Погасити борг зі скарбниці Дому (30 золота)',
          cost: { gold: 30 },
          stat: null,
          dc: 0,
          successText: 'Боєць поклявся в довічній вірності та з подвоєним завзяттям тренується.',
          success: { fame: 8, xp: 40 }
        },
        {
          label: 'Заборонити азартні ігри й оштрафувати переможця (Жадібний / Лідерство)',
          stat: 'leadership',
          dc: 6,
          successText: 'Усі гроші з конфу вилучено до спільної скарбниці загону.',
          success: { gold: 40 },
          failText: 'Гравці хмуро розійшлися по наметах.',
          fail: { fame: -3 }
        }
      ]
    },
    {
      id: 'stray_hound',
      title: 'Вовкодав серед руїн',
      text: 'Величезний шрамований вовкодав зірвався з прив\'язі біля спаленої застави й сторожко стежить за вашим загоном.',
      choices: [
        {
          label: 'Пригодувати пса м\'ясом і взяти сторожем табору (8 їжі)',
          cost: { food: 8 },
          stat: 'leadership',
          dc: 5,
          successText: 'Бойовий пес пристав до загону — ночами табір під надійним захистом!',
          success: { fame: 7, xp: 30 },
          failText: 'Пес з\'їв м\'ясо та втік у ліс.',
          fail: {}
        },
        {
          label: 'Відігнати пса списом',
          stat: null,
          dc: 0,
          successText: 'Загін рушив далі без затримки.',
          success: {}
        }
      ]
    },
    {
      id: 'flooded_bridge',
      title: 'Затоплений міст і митники',
      text: 'Ріка вийшла з берегів. Дерев\'яна переправа ще тримається, але озброєна шайка вимагає золотом за прохід.',
      choices: [
        {
          label: 'Змести здирників сталевим натиском! (Тактичний бій)',
          combatEncounter: { kind: 'bandit_raider', title: 'Штурм переправи через ріку', tier: 2, rewardGold: 75 }
        },
        {
          label: 'Знайти таємний брід нижче за течією (Геній / Захист)',
          stat: 'defense',
          dc: 7,
          successText: 'Загін перейшов ріку по мілині, не сплативши жодного мідяка.',
          success: { fame: 6, xp: 25 },
          failText: 'Вода зірвала частину припасів із воза.',
          fail: { food: -14, health: -4 }
        },
        {
          label: 'Кинути їм гаманець, щоб не гаяти часу (35 золота)',
          cost: { gold: 35 },
          stat: null,
          dc: 0,
          successText: 'Ви спокійно переїхали міст.',
          success: {}
        }
      ]
    },
    {
      id: 'war_refugees',
      title: 'Валка біженців на шляху',
      text: 'Виснажені селяни зі спаленого прикордоння тягнуть візки зі скарбом. Діти просять хоча б жменю сухарів.',
      choices: [
        {
          label: 'Роздати частину провіанту (14 їжі)',
          cost: { food: 14 },
          stat: null,
          dc: 0,
          successText: 'Староста віддав вам на подяку старий похідний ріг та благословення.',
          success: { fame: 18, item: 'war_horn' }
        },
        {
          label: 'Наказати розпитати їх про ворожі загони попереду',
          stat: 'intrigue',
          dc: 6,
          successText: 'Біженці змалювали точні позиції ворога — загін готовий до засідки.',
          success: { xp: 35, gold: 15 },
          failText: 'Перелякані люди лише знизують плечима.',
          fail: {}
        },
        {
          label: 'Обібрати беззахисних подорожніх (Жорстокий / Жадібний)',
          reqTrait: 'cruel',
          stat: null,
          dc: 0,
          successText: 'Ви відібрали в них останні монети й хліб. Ваше ім\'я вимовляють із жахом.',
          success: { gold: 55, food: 12, fame: -18 }
        }
      ]
    },
    {
      id: 'witch_hut',
      title: 'Хатина знахарки у дрімучому лісі',
      text: 'У болотяній гущавині димить хатина старої знахарки. Воїни хрестяться, але трави й мазі можуть зцілити рани.',
      choices: [
        {
          label: 'Купити цілющий бальзам для правителя та поранених (30 золота)',
          cost: { gold: 30 },
          stat: null,
          dc: 0,
          successText: 'Гірке зілля швидко затягнуло старі рани (+16 здоров\'я)!',
          success: { health: 16 }
        },
        {
          label: 'Обшукати хатину на предмет нечистого чаклунства',
          stat: 'combat',
          dc: 7,
          successText: 'Знахарка втекла, а в підпіллі знайшли сховані припаси й золото.',
          success: { gold: 50, food: 15, fame: 4 },
          failText: 'Знахарка випустила приручених лісових тварюк!',
          failCombatEncounter: { kind: 'beast_pack', title: 'Захисники лісової хатини', tier: 2, rewardGold: 60 }
        }
      ]
    },
    {
      id: 'stray_warhorse',
      title: 'Осідланий бойовий жеребець',
      text: 'Серед поля пасеться вгодований дестріє з лицарським сідлом. Вершника ніде немає — лише сліди крові ведуть у чагарник.',
      choices: [
        {
          label: 'Оглянути сідлові сумки й упіймати коня',
          stat: 'defense',
          dc: 6,
          successText: 'У саквах виявився гаманець із золотом і сталевий капелін!',
          success: { gold: 65, food: 10, item: 'kettle_helm' },
          failText: 'Із заростей вискочили розбійники, що добили вершника — до бою!',
          failCombatEncounter: { kind: 'bandit_raider', title: 'Бій за здобич вершника', tier: 2, rewardGold: 75 }
        },
        {
          label: 'Йти за кривавим слідом із мечем напоготові',
          combatEncounter: { kind: 'bandit_raider', title: 'Переслідування мародерів', tier: 2, rewardGold: 85 }
        }
      ]
    },
    {
      id: 'ruined_chapel',
      title: 'Зруйнована каплиця під пагорбом',
      text: 'Склепіння старої каплиці вкриті попелом, але з крипти внизу тягне мертвим холодом та срібним блиском.',
      choices: [
        {
          label: 'Спуститися до крипти й винищити мертвих! (Тактичний бій)',
          combatEncounter: { kind: 'undead_horde', title: 'Очищення крипти каплиці', tier: 2, rewardGold: 95 }
        },
        {
          label: 'Запалити свічку на руїнах і покласти дрібну пожертву (10 золота)',
          cost: { gold: 10 },
          stat: null,
          dc: 0,
          successText: 'Тихий спокій огорнув загін на нічліг.',
          success: { fame: 9, health: 6 }
        }
      ]
    },
    {
      id: 'burnt_mill',
      title: 'Спалений вітряк на пагорбі',
      text: 'Згарище ще димить. Біля жорен ховаються орки-мародери, що доїдають украдену худобу.',
      choices: [
        {
          label: 'Напасти на зеленошкірих мародерів (Тактичний бій)',
          combatEncounter: { kind: 'orc_raider', title: 'Бій біля спаленого млина', tier: 2, rewardGold: 75, rewardFood: 26 }
        },
        {
          label: 'Вистежити їх та рушити до головного табору, оминувши бій',
          stat: 'intrigue',
          dc: 6,
          successText: 'Ваші розвідники зафіксували пересування орди.',
          success: { fame: 6, xp: 30 },
          failText: 'Орки зачули запах вашого багаття й рвонули в атаку!',
          failCombatEncounter: { kind: 'orc_scout', title: 'Напад орків-розвідників', tier: 2, rewardGold: 60 }
        }
      ]
    },
    {
      id: 'smuggler_cave',
      title: 'Печера контрабандистів',
      text: 'Під обривом помітно прихований спуск і бочки з сіллю, зброєю та вином. Господарі ще десь поруч.',
      choices: [
        {
          label: 'Вибити контрабандистів у тактичному бою!',
          combatEncounter: { kind: 'bandit_patrol', title: 'Штурм печери контрабандистів', tier: 2, rewardGold: 95, rewardFood: 25 }
        },
        {
          label: 'Купити в них бойове спорядження за півціни (55 золота)',
          cost: { gold: 55 },
          stat: 'intrigue',
          dc: 5,
          successText: 'Ви вигідно виміняли чудову кольчугу та провіант!',
          success: { item: 'chainmail', food: 12 },
          failText: 'Спроба торгу закінчилася підозрою й дзвоном сталі!',
          failCombatEncounter: { kind: 'bandit_patrol', title: 'Сутичка з контрабандистами', tier: 2, rewardGold: 85 }
        }
      ]
    },
    {
      id: 'wandering_alchemist',
      title: 'Візок мандрівного алхіміка',
      text: 'На узбіччі чоловік у шкіряному фартусі лагодить колесо навантаженого колбами й чорним порохом воза.',
      choices: [
        {
          label: 'Допомогти з ремонтом і обговорити рецептуру пороху (Геній)',
          reqTrait: 'genius',
          stat: null,
          dc: 0,
          successText: 'Вражений алхімік подарував вам медальйон і заплатив золотом за пораду!',
          success: { gold: 70, item: 'iron_medallion', xp: 40 }
        },
        {
          label: 'Допомогти загоном підняти вісь',
          stat: null,
          dc: 0,
          successText: 'Алхімік подякував гаманцем і цілющим зіллям.',
          success: { gold: 30, health: 8 }
        }
      ]
    },
    {
      id: 'flagellants',
      title: 'Хода каянників на тракті',
      text: 'Десятки фанатиків із ланцюгами й факелами проповідують кінець світу й просять пожертву «на очищення гріхів».',
      choices: [
        {
          label: 'Кинути дрібну милостиню й уникнути суперечки (15 золота)',
          cost: { gold: 15 },
          stat: null,
          dc: 0,
          successText: 'Натовп благословив ваш прапор і пропустив загін.',
          success: { fame: 8 }
        },
        {
          label: 'Виголосити владну промову про обов\'язок перед Короною (Лідерство)',
          stat: 'leadership',
          dc: 7,
          successText: 'Каянники вшанували ваше слово й поділилися хлібом.',
          success: { fame: 12, food: 16 },
          failText: 'Фанатики оголосили вас слугами темряви — зав\'язалася бійка!',
          failCombatEncounter: { kind: 'militia', title: 'Сутичка з фанатиками', tier: 1, rewardGold: 40 }
        }
      ]
    },
    {
      id: 'deserter_camp',
      title: 'Табір дезертирів королівської армії',
      text: 'Колишні солдати з розбитими щитами сидять біля вогнища у лісовій ярузі. На них досі казенні гамбезони.',
      choices: [
        {
          label: 'Атакувати дезертирів за законами воєнного часу (Тактичний бій)',
          combatEncounter: { kind: 'bandit_raider', title: 'Розгром табору дезертирів', tier: 2, rewardGold: 85, rewardFood: 16 }
        },
        {
          label: 'Переконати їх здати частину припасів в обмін на свободу',
          stat: 'leadership',
          dc: 8,
          successText: 'Дезертири здали 40 золота й харчі, аби тільки піти живими.',
          success: { gold: 40, food: 18, fame: 8 },
          failText: 'Дезертирам нічого втрачати — вони хапаються за списи!',
          failCombatEncounter: { kind: 'bandit_raider', title: 'Відчайдушний бій із дезертирами', tier: 2, rewardGold: 80 }
        }
      ]
    },
    {
      id: 'sleepy_sentry',
      title: 'Сонний вартовий перед світанком',
      text: 'Під час обходу нічного табору правитель застає вартового, що куняє, спершись на спис. Вовки виють зовсім близько.',
      choices: [
        {
          label: 'Тихо збудити бійця й перевірити периметр особисто',
          stat: 'defense',
          dc: 6,
          successText: 'У темряві ви помітили вовчі очі й вчасно відбили нічний наліт!',
          success: { xp: 35, fame: 6 },
          failText: 'Вовки встигли увірватися в табір — тривога, до бою!',
          failCombatEncounter: { kind: 'beast_pack', title: 'Нічний напад вовків на табір', tier: 1, rewardFood: 20 }
        },
        {
          label: 'Суворо покарати перед строєм на ранок',
          stat: null,
          dc: 0,
          successText: 'Більше ніхто не сміє спати на варті.',
          success: { xp: 20 }
        }
      ]
    },
    {
      id: 'dueling_sergeants',
      title: 'Спір про найкращу тактику',
      text: 'Досвідчений мечник та арбалетник сперечаються біля воза: що вирішує долю бою — стіна щитів чи влучний болт.',
      choices: [
        {
          label: 'Пояснити взаємодію щитів, флангів та арбалетів (Геній / Лідерство)',
          stat: 'leadership',
          dc: 6,
          successText: 'Бійці зрозуміли задум командира — бойова злагодженість зросла (+50 XP)!',
          success: { xp: 50, fame: 6 },
          failText: 'Кожен залишився при своїй думці, але тренування пішло на користь.',
          fail: { xp: 25 }
        }
      ]
    },
    {
      id: 'cursed_armor',
      title: 'Знайдений панцир на старому бойовищі',
      text: 'Із розмитого бруду стирчить давній сталевий нагрудник, поруч — розтрощений скелет невідомого воєводи.',
      choices: [
        {
          label: 'Почистити нагрудник і забрати в обоз',
          stat: 'combat',
          dc: 6,
          successText: 'Панцир виявився цілим! Кована броня лягає в обоз загону.',
          success: { item: 'chainmail', fame: 6 },
          failText: 'Щойно зсунули кістки — навколо піднялися мертві вартові!',
          failCombatEncounter: { kind: 'undead_horde', title: 'Пробуджені мерці бойовища', tier: 2, rewardGold: 75 }
        },
        {
          label: 'Залишити спочивати останки полеглих',
          stat: null,
          dc: 0,
          successText: 'Поважаючи мертвих, ви рушили далі.',
          success: { fame: 5 }
        }
      ]
    }
  ];

  function registerExtraRoadEvents() {
    if (!DG.Data || !Array.isArray(DG.Data.ROAD_EVENTS)) return;
    var existing = {};
    DG.Data.ROAD_EVENTS.forEach(function (e) { existing[e.id] = true; });
    EXTRA_ROAD_EVENTS.forEach(function (ev) {
      if (!existing[ev.id]) {
        DG.Data.ROAD_EVENTS.push(ev);
        existing[ev.id] = true;
      }
    });
  }

  registerExtraRoadEvents();

  function isChoiceUnlocked(state, choice) {
    if (!choice) return false;
    var lord = state && state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    if (choice.reqTrait) {
      if (!lord || !Array.isArray(lord.traits) || lord.traits.indexOf(choice.reqTrait) === -1) {
        return false;
      }
    }
    if (choice.reqStat && choice.reqStat.stat) {
      var eff = lord && DG.Dynasty ? DG.Dynasty.getEffectiveStats(lord) : { combat: 0, defense: 0, leadership: 0, intrigue: 0 };
      if ((eff[choice.reqStat.stat] || 0) < (choice.reqStat.min || 0)) {
        return false;
      }
    }
    if (choice.reqBackground) {
      var warband = (state.roster || []).concat(state.reserve || []);
      if (!warband.some(function (f) { return f.background && f.background.id === choice.reqBackground; })) {
        return false;
      }
    }
    if (choice.reqRoster) {
      var all = (state.roster || []).concat(state.reserve || [], state.dynastyPool || []);
      if (choice.reqRoster === 'veteran') {
        return all.some(function (f) { return f.rank === 'veteran' || (f.level || 1) >= 4; });
      }
      if (choice.reqRoster === 'injured') {
        return all.some(function (f) { return f.injuries && f.injuries.length > 0; });
      }
      if (choice.reqRoster === 'dynasty') {
        return all.some(function (f) { return f.isRelative || f.isHeir; });
      }
    }
    return true;
  }

  var VAMPIRE_SKIP_ROAD_EVENTS = {
    ration_thief: true,
    war_refugees: true,
    burnt_mill: true,
    white_stag: true,
    stray_hound: true,
    flagellants: true,
    wandering_bard: true,
    plague_village: true,
    wild_boar: true
  };

  function shouldSkipFoodRoadEvents(state) {
    if (!state) return false;
    if (DG.Roster && typeof DG.Roster.usesZeroFood === 'function' && DG.Roster.usesZeroFood(state)) return true;
    if (state.originId === 'vampire') return true;
    if (state.originId === 'necromancer' || state.originId === 'cursed_knight') {
      var all = (state.roster || []).concat(state.reserve || []);
      var hasLivingMerc = all.some(function (f) {
        return f && !f.isLord && !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal && !f.isThrall &&
          f.curse !== 'vampire' && f.specialClass !== 'cursed_knight' && f.specialClass !== 'necromancer';
      });
      return !hasLivingMerc;
    }
    return false;
  }

  function pickRoadEvent(state, rng) {
    registerExtraRoadEvents();
    var r = rng || Math.random;
    var list = DG.Data.ROAD_EVENTS || [];
    if (shouldSkipFoodRoadEvents(state)) {
      var filtered = list.filter(function (ev) { return ev && !VAMPIRE_SKIP_ROAD_EVENTS[ev.id]; });
      if (filtered.length) list = filtered;
    }
    return DG.Utils.pick(list, r);
  }

  function buildEncounterDialogue(state, target) {
    var lord = state && state.characters && state.dynasty ? state.characters[state.dynasty.currentLordId] : null;
    var eff = DG.Dynasty.getEffectiveStats(lord);
    var traits = (lord && lord.traits) || [];
    var hasTrait = function (tid) { return traits.indexOf(tid) !== -1; };
    var house = target.houseId ? state.houses.find(function (h) { return h.id === target.houseId; }) : null;
    var playerHouse = state.houses.find(function (h) { return h.isPlayer; });
    var tTier = target.tier || 1;
    var noFood = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || (state && state.originId === 'vampire'));
    var isWar = state.realmDiplomacy && state.realmDiplomacy.status === 'WAR';
    var isFeudOrWar = Boolean(house && (house.isFeud || house.relation < -35 || (isWar && playerHouse && playerHouse.kingdomId && house.kingdomId && playerHouse.kingdomId !== house.kingdomId)));
    var isBanditHuman = target.kind === 'bandit_scout' || target.kind === 'bandit_raider' || target.kind === 'bandit_patrol' || target.kind === 'bandit_camp' || target.kind === 'peasant_rebels';
    var isCaravan = target.kind === 'trade_caravan' || target.kind === 'supply_caravan' || target.kind === 'rebuild_caravan';
    var isMerc = target.kind === 'mercenaries';
    var isPatrol = target.kind === 'noble_patrol' || target.kind === 'militia' || target.kind === 'house_war_army';
    var isInquisitor = target.kind === 'inquisitor_squad';

    var options = [];
    var greeting = '';

    if (target.kind === 'bounty_hunter') {
      var bCost = 180 + tTier * 60;
      var perkNames = {
        bounty_executioner: 'Кат (критичні удари)',
        bounty_tracker: 'Слідопит (+ініціатива та влучність)',
        bounty_duelist: 'Дуелянт (майстер парирування)'
      };
      var pDesc = perkNames[target.uniquePerk] || 'Ветеранський клинок';
      greeting = 'Капітан Мисливців за Головами ' + (target.commanderName || 'Найманий кат') + ' (Рів. ' + (target.captainLevel || (tTier + 1)) + ', «' + pDesc + '») розгортає сувій із вашою головою: «Дім «' + (house ? house.name : 'Замовник') + '» оголосив Кровну Помсту й щедро заплатив за вашу смерть!»';
      options.push({ id: 'fight', kind: 'fight', label: 'Прийняти бій із Мисливцями! (Нагорода: Іменна зброя Tier 3 + зняття Кровної помсти)', btnClass: 'btn-crimson' });
      options.push({ id: 'bribe', kind: 'bribe', goldCost: bCost, disabled: state.resources.gold < bCost, label: 'Відкупити контракт золотом (' + bCost + ' зол.)', btnClass: 'btn-iron' });
      options.push({ id: 'escape', kind: 'escape', label: 'Спробувати відірватися від погоні', btnClass: 'btn-iron' });
    } else if (target.category === 'orc') {
      greeting = 'Важкий сморід гару й заліза попереджає про близькість орків! Вожак реве бойовий клич і веде орду в січ.';
    } else if (target.category === 'undead') {
      greeting = 'Холодний потойбічний туман та скрегіт кісток — із мороку виступають легіони мерців.';
    } else if (target.category === 'beast') {
      greeting = 'Люте гарчання та криваві сліди на тракті — дикі тварюки вже беруть загін у кільце!';
    } else if (target.isCrisis) {
      greeting = 'Перед вами авангард великої кризи («' + target.name + '»). Землі палають — мирних переговорів тут не буде!';
    } else if (isInquisitor) {
      var cChk = (DG.Roster && DG.Roster.hasCursedInParty) ? DG.Roster.hasCursedInParty(state) : { hasCursed: false, disguised: false };
      var hasScapegoat = Boolean(
        (Array.isArray(state.captives) && state.captives.length > 0) ||
        (state.roster || []).concat(state.reserve || []).some(function (f) { return f && f.isSlave; })
      );
      var spSkill = (DG.Council && DG.Council.getModifiers) ? (DG.Council.getModifiers(state).spymasterSkill || 0) : 0;
      var writScore = (eff.intrigue || 5) + Math.floor(spSkill / 2);
      greeting = 'Загін Інквізиції Ордену перегородив тракт! Мисливці тримають напоготові срібні арбалети й шукають єретиків та проклятих.';
      if (!cChk.hasCursed || cChk.orderProtected) {
        options.push({ id: 'leave', kind: 'leave', label: 'Пред\'явити герб і спокійно проїхати повз (Орден не має претензій)', btnClass: 'btn-iron' });
        options.push({ id: 'fight', kind: 'fight', label: 'Атакувати загін Інквізиції! (Тактичний бій на гексах)', btnClass: 'btn-crimson' });
      } else if (cChk.disguised) {
        options.push({ id: 'bluff', kind: 'talk_out', label: 'Пройти під Плащем-маскуванням (Інтрига '+ eff.intrigue + ')', btnClass: 'btn-parchment' });
        options.push({ id: 'forged_writ', kind: 'forged_writ', label: 'Підроблена охоронна грамота Ордену (Інтрига '+ writScore + ')', btnClass: 'btn-iron' });
        if (hasScapegoat) {
          options.push({ id: 'hand_over_heretic', kind: 'hand_over_heretic', label: 'Видати одного полоненого/раба як єретика', btnClass: 'btn-iron' });
        }
        options.push({ id: 'fight', kind: 'fight', label: 'Прийняти бій з Інквізицією! (Тактичний бій)', btnClass: 'btn-crimson' });
      } else {
        options.push({ id: 'forged_writ', kind: 'forged_writ', label: 'Підроблена охоронна грамота Ордену (Інтрига '+ writScore + ')', btnClass: 'btn-parchment' });
        if (hasScapegoat) {
          options.push({ id: 'hand_over_heretic', kind: 'hand_over_heretic', label: 'Видати одного полоненого/раба як єретика', btnClass: 'btn-iron' });
        }
        options.push({ id: 'escape', kind: 'escape', label: 'Спробувати відірватися від погоні Інквізиції', btnClass: 'btn-iron' });
        options.push({ id: 'fight', kind: 'fight', label: 'Прийняти бій з Інквізицією! (Тактичний бій)', btnClass: 'btn-crimson' });
      }
    } else if (isBanditHuman) {
      greeting = 'Озброєні розбійники чи заколотники перегородили шлях. Їхній ватажок (' + (target.commanderName || 'хмурий налітник') + ') оцінює ваші щити.';
      var bribeCost = 30 + tTier * 20;
      if (hasTrait('cruel') || hasTrait('strong') || hasTrait('giant') || (eff.combat || 5) >= 8 || (eff.defense || 5) >= 8) {
        options.push({ id: 'bluff', kind: 'toll', label: 'Залякати бойовою міццю (Бій ' + eff.combat + ' / Захист ' + eff.defense + ')', btnClass: 'btn-parchment' });
      }
      options.push({ id: 'bribe', kind: 'bribe', goldCost: bribeCost, disabled: state.resources.gold < bribeCost, label: 'Відкупитися золотом (' + bribeCost + ' зол.)', btnClass: 'btn-iron' });
      options.push({ id: 'fight', kind: 'fight', label: 'Знищити ворога! (Тактичний бій на гексах)', btnClass: 'btn-crimson' });
    } else if (isCaravan) {
      var relNote = house ? (' («' + house.name + '», стос. ' + (house.relation > 0 ? '+' : '') + house.relation + ')') : '';
      greeting = 'Купецький староста піднімає капелюха' + relNote + ': «На трактах нині неспокійно, пане' + (hasTrait('noble') ? ', але прапор шляхетного Дому — добрий знак!' : '!') + '»';
      if (!isFeudOrWar) {
        if (!noFood) {
          options.push({ id: 'trade', kind: 'trade', disabled: state.resources.gold < 20, label: 'Торгувати в дорозі (20 зол. -> +40 їжі)', btnClass: 'btn-parchment' });
        }
        options.push({ id: 'escort', kind: 'escort', label: 'Запропонувати платну охорону до наступного замку (+' + (25 + tTier * 15) + ' зол., +4 стос.)', btnClass: 'btn-iron' });
        if (hasTrait('cunning')) {
          options.push({ id: 'bluff', kind: 'contraband', label: 'Викрити контрабанду й узяти штраф (Хитрий: +' + (35 + tTier * 15) + ' зол.)', btnClass: 'btn-iron' });
        }
      }
      options.push({ id: 'toll', kind: 'toll', label: 'Вимагати "дорожнє мито" (Бій ' + eff.combat + ' / Лід ' + eff.leadership + ')', btnClass: 'btn-iron' });
      if (!isFeudOrWar) options.push({ id: 'leave', kind: 'leave', label: 'Мирно розійтися', btnClass: 'btn-iron' });
      options.push({ id: 'fight', kind: 'fight', label: 'Пограбувати обоз! (Тактичний бій)', btnClass: 'btn-crimson' });
    } else if (isMerc) {
      var mercPoachCost = Math.max(45, 95 - Math.max(0, (eff.leadership || 5) - 5) * 4);
      var canPoach = !isFeudOrWar || (eff.leadership || 5) >= 8;
      greeting = 'Капітан найманців (' + (target.commanderName || 'Загартований вояк') + ') спирається на меч: «Шукаєте роботу, чуток про золото чи чесний спаринг?»';
      options.push({ id: 'rumors', kind: 'rumors', label: 'Обмінятися свіжими чутками (розкриває лігва та війни на карті)', btnClass: 'btn-parchment' });
      if (canPoach) {
        options.push({ id: 'hire', kind: 'hire', goldCost: mercPoachCost, disabled: state.resources.gold < mercPoachCost, label: 'Переманити загартованого бійця до гвардії (Лід ' + eff.leadership + ': ' + mercPoachCost + ' зол.)', btnClass: 'btn-iron' });
      }
      options.push({ id: 'duel', kind: 'duel', label: 'Викликати капітана на дуель честі! (+Слава, меч, тактичний бій)', btnClass: 'btn-iron' });
      options.push({ id: 'leave', kind: 'leave', label: 'Побажати доброї дороги й розійтися', btnClass: 'btn-iron' });
      options.push({ id: 'fight', kind: 'fight', label: 'Атакувати роту найманців! (Тактичний бій)', btnClass: 'btn-crimson' });
    } else if (isPatrol) {
      var hRel = house ? house.relation : 0;
      greeting = house
        ? ('Варта Дому «' + house.name + '» (Стосунки: ' + (hRel > 0 ? '+' : '') + hRel + (house.isFeud ? ', Кровна помста!' : '') + '). ' + (isFeudOrWar ? 'Командир підняв забрало та тримає руку на ефесі!' : 'Старший патруля впізнав ваш герб.'))
        : 'Озброєний патруль зупиняє загін на роздоріжжі.';
      if (!isFeudOrWar && hRel >= 15) {
        options.push({
          id: 'aid',
          kind: 'aid',
          label: noFood ? 'Отримати союзні розвіддані та добру славу (+2 стос.)' : 'Отримати союзні припаси та розвіддані (+14 їжі, +2 стос.)',
          btnClass: 'btn-parchment'
        });
      }
      if (isFeudOrWar) {
        var patBribe = 35 + tTier * 20;
        options.push({ id: 'bluff', kind: 'talk_out', label: 'Забалакати варту та вислизнути (Інтрига ' + eff.intrigue + (hasTrait('eloquent') || hasTrait('cunning') ? ' + бонус риси' : '') + ')', btnClass: 'btn-parchment' });
        options.push({ id: 'bribe', kind: 'bribe', goldCost: patBribe, disabled: state.resources.gold < patBribe, label: 'Підкупити командира (' + patBribe + ' зол.)', btnClass: 'btn-iron' });
      } else {
        options.push({ id: 'toll', kind: 'toll', label: 'Вимагати данину з патруля (Лідерство + Бій)', btnClass: 'btn-iron' });
        options.push({ id: 'leave', kind: 'leave', label: 'Мирно розійтися', btnClass: 'btn-iron' });
      }
      options.push({ id: 'fight', kind: 'fight', label: 'Прийняти тактичний бій на гексах!', btnClass: 'btn-crimson' });
    } else if (target.hostile || isFeudOrWar) {
      var hBribe = 35 + tTier * 20;
      greeting = 'Ворожий загін («' + target.name + '») перекрив дорогу та готується до нападу!';
      if (target.category === 'human') {
        options.push({ id: 'bribe', kind: 'bribe', goldCost: hBribe, disabled: state.resources.gold < hBribe, label: 'Відкупитися золотом (' + hBribe + ' зол.)', btnClass: 'btn-iron' });
      }
      options.push({ id: 'escape', kind: 'escape', label: 'Спробувати відступити', btnClass: 'btn-iron' });
      options.push({ id: 'fight', kind: 'fight', label: 'Прийняти тактичний бій!', btnClass: 'btn-crimson' });
    } else {
      greeting = (house ? 'Люди Дому «' + house.name + '». ' : '') + 'Вільні подорожні на великому тракті.';
      if (!noFood) {
        options.push({ id: 'trade', kind: 'trade', disabled: state.resources.gold < 20, label: 'Купити провіант (20 зол. -> +40 їжі)', btnClass: 'btn-parchment' });
      }
      options.push({ id: 'leave', kind: 'leave', label: 'Мирно розійтися', btnClass: 'btn-iron' });
      options.push({ id: 'fight', kind: 'fight', label: 'Напасти! (Тактичний бій)', btnClass: 'btn-crimson' });
    }

    return {
      greeting: greeting,
      isHuman: options.length > 0,
      isBanditHuman: isBanditHuman,
      isFeudOrWar: isFeudOrWar,
      options: options
    };
  }

  var CAMP_CONFLICTS = [
    {
      id: 'noble_vs_slave',
      title: 'Зіткнення крові та кайданів у таборі',
      match: function (a, b) {
        var aNob = a.background && a.background.id === 'disgraced_noble';
        var bSlave = b.isSlave;
        return aNob && bSlave;
      },
      descFn: function (a, b) {
        return a.name + ' (' + (a.background ? a.background.name : 'Шляхтич') + ') відштовхнув бійця ' + b.name + ' від казанків із юшкою, нагадавши про колишні рабські кайдани. В очах невільника спалахнула лють.';
      },
      choices: [
        { label: 'Стати на бік дисципліни: змусити обох разом стояти нічну варту', outcome: 'bond', satDelta: 4, msg: 'Воїни провели важку ніч у дозорі пліч-о-пліч і подолали презирство.' },
        { label: 'Підтримати шляхтича й навести суворий порядок (-задоволення)', outcome: 'favorA', satDelta: -5, msg: 'Порядок відновлено, але прості бійці нарікають.' },
        { label: 'Дати бійцю компенсацію з власної кишені (20 золота)', goldCost: 20, outcome: 'pay', satDelta: 7, msg: '20 золота пригасили образу й піднесли бойовий дух табору.' }
      ]
    },
    {
      id: 'hunter_vs_dark',
      title: 'Шепіт у темряві: Мисливець проти Прокляття',
      match: function (a, b) {
        var aHunt = a.background && (a.background.id === 'witch_hunter' || a.background.id === 'monk');
        var bDark = Boolean(b.curse || (b.background && b.background.isDark));
        return aHunt && bDark;
      },
      descFn: function (a, b) {
        var bAcc = (DG.Utils && DG.Utils.declineNameAcc) ? DG.Utils.declineNameAcc(b.name) : b.name;
        return a.name + ' поклав руку на срібний талісман і прилюдно звинуватив ' + bAcc + ' у зв\'язку з нечистою кров\'ю. Табір завмер у напрузі!';
      },
      choices: [
        { label: 'Нагадати обом: вороги на полі бою гірші за чвари в таборі (Спільна присяга)', outcome: 'bond', satDelta: 3, msg: 'Неохоче, але обидва воїни стиснули руків\'я мечів і присягнули боронити один одному спину.' },
        { label: 'Видати премію мисливцю за пильність (25 золота)', goldCost: 25, outcome: 'pay', satDelta: 5, msg: 'Пильність винагороджено, пристрасті вляглися.' },
        { label: 'Придушити сварку жорстким наказом капітана', outcome: 'stern', satDelta: -4, fameDelta: 4, msg: 'Ніхто не насмілився заперечити командиру (+4 Слави).' }
      ]
    },
    {
      id: 'monk_vs_cutthroat',
      title: 'Суперечка за гральні кості та вино',
      match: function (a, b) {
        var aMonk = a.background && a.background.id === 'monk';
        var bRog = b.background && (b.background.id === 'deserter' || b.background.id === 'poacher' || b.background.id === 'brawler');
        return aMonk && bRog;
      },
      descFn: function (a, b) {
        var bAcc = (DG.Utils && DG.Utils.declineNameAcc) ? DG.Utils.declineNameAcc(b.name) : b.name;
        return a.name + ' викрив бійця ' + bAcc + ' за шахрайством у грі в кості на пайок. Почалася штовханина біля возів.';
      },
      choices: [
        { label: 'Влаштувати чесний тренувальний спаринг на дерев\'яних мечах', outcome: 'bond', satDelta: 5, xpEach: 25, msg: 'Після кількох синців бійці посміхнулися та обмінялися потиском рук (+25 XP кожному).' },
        { label: 'Конфіскувати крадене на користь загону (+18 золота)', outcome: 'confiscate', goldGain: 18, satDelta: 1, msg: 'Порядок наведено, фальшиві гроші поповнили касу (+18 зол.).' },
        { label: 'Залишити їм самим розбиратися між собою', outcome: 'ignore', satDelta: -5, msg: 'Бійка залишила гіркий осад у таборі.' }
      ]
    },
    {
      id: 'veteran_rivalry',
      title: 'Бійка за бойовий трофей біля багаття',
      match: function () { return true; },
      descFn: function (a, b) {
        return a.name + ' та ' + b.name + ' не поділили здобич після останнього переходу і готові схопитися за мечі просто посеред табору!';
      },
      choices: [
        { label: 'Посадити їх поруч за одним вогнищем і побратати за кубком (15 золота)', goldCost: 15, outcome: 'bond', satDelta: 8, msg: 'Спільна чарка розтопила ворожнечу — воїни стали ближчими побратимами!' },
        { label: 'Призначити спільну розвідку околиць (+15 їжі, досвід)', outcome: 'forage', foodGain: 15, xpEach: 20, satDelta: 4, msg: 'Спільне полювання принесло +15 їжі й загартувало бойову зв\'язку!' },
        { label: 'Розвести по різних краях обозу жорстким покаранням', outcome: 'stern', satDelta: -4, msg: 'Сварку зупинено, хоч напруга й залишилася.' }
      ]
    }
  ];

  function pickCampConflict(state, rng) {
    var rawRoster = (state && Array.isArray(state.roster)) ? state.roster : [];
    var roster = rawRoster.filter(function (f) {
      return f && !f.isZombie && !f.isUndead && !f.isWolf && !f.isAnimal && !f.isSlave && !f.isThrall;
    });
    if (roster.length < 2) return null;
    var r = rng || Math.random;

    for (var ci = 0; ci < CAMP_CONFLICTS.length - 1; ci++) {
      var tmpl = CAMP_CONFLICTS[ci];
      for (var i = 0; i < roster.length; i++) {
        for (var j = 0; j < roster.length; j++) {
          if (i === j) continue;
          if (tmpl.match(roster[i], roster[j])) {
            return {
              id: tmpl.id,
              title: tmpl.title,
              desc: tmpl.descFn(roster[i], roster[j]),
              fighterAId: roster[i].id,
              fighterBId: roster[j].id,
              fighterAName: roster[i].name,
              fighterBName: roster[j].name,
              choices: tmpl.choices
            };
          }
        }
      }
    }

    var pool = roster.filter(function (f) { return !f.isLord; });
    var a = pool.length >= 2 ? pool[Math.floor(r() * pool.length) % pool.length] : roster[0];
    var rest = roster.filter(function (f) { return f.id !== a.id; });
    var b = rest[Math.floor(r() * rest.length) % rest.length];
    var fallback = CAMP_CONFLICTS[CAMP_CONFLICTS.length - 1];
    var zeroFoodConf = Boolean((DG.Roster && DG.Roster.usesZeroFood && DG.Roster.usesZeroFood(state)) || (state && state.originId === 'vampire'));
    var fbChoices = zeroFoodConf
      ? fallback.choices.filter(function (c) { return !c.foodGain; }).concat([{ label: 'Наказати спільне нічне патрулювання (досвід, +4 моралі)', outcome: 'bond', xpEach: 20, satDelta: 4, msg: 'Спільне патрулювання загартувало бойову зв\'язку (+20 XP)!' }])
      : fallback.choices;
    return {
      id: fallback.id,
      title: fallback.title,
      desc: fallback.descFn(a, b),
      fighterAId: a.id,
      fighterBId: b.id,
      fighterAName: a.name,
      fighterBName: b.name,
      choices: fbChoices
    };
  }

  function countOwnedItem(state, itemId) {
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

  function buildCampEvent(evDef, state, rng) {
    if (!evDef) return null;
    var r = rng || Math.random;
    var built = (typeof evDef.build === 'function') ? evDef.build(state, r) : null;
    if (!built) {
      built = {
        id: evDef.id,
        category: evDef.category,
        categoryLabel: evDef.categoryLabel || '',
        title: evDef.title,
        desc: evDef.text || evDef.title,
        choices: Array.isArray(evDef.choices) ? evDef.choices : []
      };
    }
    if (!built.id) built.id = evDef.id;
    if (!built.category) built.category = evDef.category;
    if (!built.categoryLabel && evDef.categoryLabel) built.categoryLabel = evDef.categoryLabel;
    if (!built.desc && built.text) built.desc = built.text;
    if (!built.desc && evDef.text) built.desc = evDef.text;
    return built;
  }

  function pickCampEvent(state, rng) {
    var pool = (DG.Data && Array.isArray(DG.Data.CAMP_EVENTS)) ? DG.Data.CAMP_EVENTS : [];
    if (!state || !pool.length) return null;
    var r = rng || Math.random;
    var curDay = state.day || 1;
    var lastMap = state.campEventLastDay || {};

    var eligible = pool.filter(function (ev) {
      if (!ev) return false;
      var cd = typeof ev.cooldownDays === 'number' ? ev.cooldownDays : 90;
      var lastDay = typeof lastMap[ev.id] === 'number' ? lastMap[ev.id] : -9999;
      if ((curDay - lastDay) < cd) return false;
      if (typeof ev.condition === 'function') {
        try {
          if (!ev.condition(state)) return false;
        } catch (e) {
          return false;
        }
      }
      return true;
    });
    if (!eligible.length) return null;

    var totalW = eligible.reduce(function (sum, ev) { return sum + Math.max(1, ev.weight || 10); }, 0);
    var roll = r() * totalW;
    var chosen = eligible[eligible.length - 1];
    for (var i = 0; i < eligible.length; i++) {
      roll -= Math.max(1, eligible[i].weight || 10);
      if (roll <= 0) {
        chosen = eligible[i];
        break;
      }
    }
    return buildCampEvent(chosen, state, r);
  }

  function resolveCampConflict(state, conflict, choiceIdx) {
    if (!state || !conflict || !Array.isArray(conflict.choices)) return { ok: false, message: 'Немає активного конфлікту.' };
    var ch = conflict.choices[choiceIdx];
    if (!ch) return { ok: false, message: 'Невірний вибір.' };
    if (ch.disabled) return { ok: false, message: 'Цей варіант зараз недоступний.' };
    if (ch.goldCost && (state.resources.gold || 0) < ch.goldCost) {
      return { ok: false, message: 'Недостатньо золота (' + ch.goldCost + ' зол.).' };
    }
    if (ch.foodCost && (state.resources.food || 0) < ch.foodCost) {
      return { ok: false, message: 'Недостатньо провіанту (' + ch.foodCost + ' їжі).' };
    }
    if (ch.requiresItem) {
      var reqCount = ch.requiresItemCount || 1;
      if (countOwnedItem(state, ch.requiresItem) < reqCount) {
        return { ok: false, message: 'Бракує потрібних припасів (' + ch.requiresItem + ' x' + reqCount + ').' };
      }
    }

    var msg = ch.msg || 'Подію в таборі вирішено.';
    var triggerBattle = null;

    if (typeof ch.apply === 'function') {
      var customRes = ch.apply(state, conflict) || {};
      if (customRes.message) msg = customRes.message;
      if (customRes.triggerBattle) triggerBattle = customRes.triggerBattle;
    } else {
      if (ch.goldCost) state.resources.gold -= ch.goldCost;
      if (ch.foodCost) state.resources.food = Math.max(0, (state.resources.food || 0) - ch.foodCost);
      if (ch.goldGain) state.resources.gold += ch.goldGain;
      if (ch.foodGain && DG.World) DG.World.addFood(state, ch.foodGain);
      if (ch.fameDelta) state.resources.fame = Math.max(0, (state.resources.fame || 0) + ch.fameDelta);
      if (ch.satDelta && DG.Roster && DG.Roster.adjustSatisfaction) {
        DG.Roster.adjustSatisfaction(state, ch.satDelta, conflict.title);
      }

      if (DG.Roster) {
        var rA = conflict.fighterAId ? DG.Roster.findFighterInWarband(state, conflict.fighterAId) : null;
        var rB = conflict.fighterBId ? DG.Roster.findFighterInWarband(state, conflict.fighterBId) : null;
        if (ch.xpEach) {
          if (rA && rA.fighter) DG.Roster.grantXpAndLevelUp(state, rA.fighter, ch.xpEach);
          if (rB && rB.fighter) DG.Roster.grantXpAndLevelUp(state, rB.fighter, ch.xpEach);
        }
        if (conflict.fighterAId && conflict.fighterBId) {
          if (ch.outcome === 'bond') {
            DG.Roster.addBondProgress(state, conflict.fighterAId, conflict.fighterBId, 5);
          } else if (ch.outcome === 'forage') {
            DG.Roster.addBondProgress(state, conflict.fighterAId, conflict.fighterBId, 3);
          }
        }
      }
    }

    state.pendingCampConflict = null;
    if (DG.Audio) DG.Audio.playSfx(ch.goldGain ? 'coins' : 'click');
    var logPrefix = (conflict.fighterAName && conflict.fighterBName)
      ? ('Табір («'+ conflict.fighterAName + '» та «'+ conflict.fighterBName + '»): ')
      : (' '+ String(conflict.title || 'Подія в таборі').replace(/^(?:Конфлікт у таборі|Подія в таборі)\s*:\s*/i, '').trim() + ': ');
    if (DG.Dynasty && DG.Dynasty.addEventLog) {
      DG.Dynasty.addEventLog(state, logPrefix + msg, (ch.satDelta || 0) >= 0 ? 'good' : 'normal');
    }
    return { ok: true, message: msg, triggerBattle: triggerBattle };
  }

  DG.Events = {
    EXTRA_ROAD_EVENTS: EXTRA_ROAD_EVENTS,
    registerExtraRoadEvents: registerExtraRoadEvents,
    isChoiceUnlocked: isChoiceUnlocked,
    pickRoadEvent: pickRoadEvent,
    buildEncounterDialogue: buildEncounterDialogue,
    CAMP_CONFLICTS: CAMP_CONFLICTS,
    buildCampEvent: buildCampEvent,
    pickCampEvent: pickCampEvent,
    pickCampConflict: pickCampConflict,
    resolveCampConflict: resolveCampConflict
  };
})(window.DG = window.DG || {});
