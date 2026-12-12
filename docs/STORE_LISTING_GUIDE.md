# Покрокова інструкція для публікації в Google Play та Steam

## 0. Перевірка вашої гри (чи підходить під просту офлайн-політику)
Я перевірив код гри (`index.html`, `public/style.css`, усі скрипти в `public/js/*.js`):
- **0 зовнішніх запитів** (єдиний `fetch` у грі читає локальні файли самої гри).
- **0 реклами** та **0 аналітики/трекерів**.
- Усі збереження, Зал Слави та налаштування зберігаються **лише локально на пристрої** (`localStorage` та `IndexedDB`).

Отже, ваша гра **на 100% підходить** під просту офлайн Політику конфіденційності та варіант «Не збирає дані користувачів» у Google Play.

---

## Крок 1. Опублікувати Політику конфіденційності (безкоштовно через GitHub Pages)

Google Play вимагає публічне посилання (`https://...`) на Політику конфіденційності. Файл уже створено й ваш email (`itaminx16@gmail.com`) туди вже вписано: `docs/privacy-policy.html`.

1. Переконайтеся, що файл `docs/privacy-policy.html` завантажено в репозиторій `itaminx16/DarkFantasyDynastyDFD` на GitHub.
2. Відкрийте ваш репозиторій на GitHub у браузері:
   - Перейдіть у **Settings** (Налаштування) → зліва **Pages**.
   - У розділі **Build and deployment → Source** виберіть **Deploy from a branch**.
   - У **Branch** оберіть `main`, у папці поруч оберіть **`/docs`** і натисніть **Save**.
3. Через 1–2 хвилини сторінка стане доступною за адресою:
   `https://itaminx16.github.io/DarkFantasyDynastyDFD/privacy-policy.html`
   Відкрийте це посилання в браузері — переконайтеся, що воно відкривається. Саме його вставляєте в Google Play Console.

---

## Крок 2. Готові тексти для Google Play (копіюй і вставляй)

### Назва додатку (ліміт: до 30 символів)
- **Українською (23 символи):**
  ```text
  Кров і Залізо: Династія
  ```
- **Англійською (25 символів):**
  ```text
  Blood & Iron: Dynasty RPG
  ```

### Короткий опис (ліміт: до 80 символів)
- **Українською (73 символи):**
  ```text
  Офлайн тактична RPG: династія, найманці, інтриги, бої та розбудова замку.
  ```
- **Англійською (75 символів):**
  ```text
  Offline tactical RPG: lead your dynasty, hire mercenaries, fight, and rule.
  ```

### Повний опис (українською)
```text
Кров і Залізо — Хроніки Династії — це похмура тактична RPG про виживання шляхетного роду, найманців та боротьбу за владу, яка працює на 100% офлайн і без реклами.

Очольте власний Дім, укладайте шлюби, виховуйте спадкоємців і ведіть свій загін крізь жорстокий феодальний світ, де кожне рішення впливає на долю династії.

ОСНОВНІ ОСОБЛИВОСТІ:
• Династія та родовід: шлюби, виховання дітей, успадкування рис, Таємна Рада двору, інтриги та змови.
• Тактичні покрокові бої: наймайте та озброюйте гвардійців, обирайте перки, беріть контракти та полоніть ворогів.
• Родовий замок і темниця: розбудовуйте свою твердиню, керуйте ресурсами, тримайте полонених та проходьте глобальні кризи.
• Живий світ і економіка: каравани, сезони року, зміна дня і ночі, полювання в таборі, темні прокляття та відьомські зілля.
• Режим «Залізна воля» (Ironman): один слот автозбереження для справжнього випробування, а також Зал Слави та 18 досягнень.
• Повна автономність: гра, 17 атмосферних музичних треків і ваші збереження працюють без інтернету, в дорозі чи в режимі «У літаку».
• Без реклами, без донату та без збору даних.
```

### Повний опис (англійською)
```text
Blood & Iron — Dynasty Chronicles is a 100% offline, ad-free dark fantasy tactical RPG about leading a noble house, commanding mercenaries, and surviving feudal intrigue.

Take command of your House, arrange marriages, raise heirs, and guide your warband across a harsh medieval realm where every decision shapes your dynasty's legacy.

KEY FEATURES:
• Dynasty & Lineage: Marriages, heirs, inherited traits, a Secret Council, court plots, and a full family tree.
• Tactical Combat & Warband: Recruit and equip mercenaries, unlock perks, complete contracts, and capture prisoners.
• Stronghold & Dungeon: Upgrade your ancestral castle, manage gold and provisions, and endure realm-wide crises.
• Living World & Dark Fantasy: Caravans, changing seasons, day/night cycle, camp hunting, dark curses, and witch brews.
• Ironman Mode & Replayability: Optional single-save Ironman mode, Hall of Fame for past rulers, and 18 achievements.
• 100% Offline Experience: Play anywhere with full offline support, 17 original soundtrack tracks, and local saves.
• No ads, no pay-to-win, and no data collection.
```

---

## Крок 3. Що натискати в анкетах Google Play Console

### 1. Зміст додатку (App content) → Політика конфіденційності
- Вставте посилання з Кроку 1:
  `https://itaminx16.github.io/DarkFantasyDynastyDFD/privacy-policy.html`

### 2. Безпека даних (Data safety)
1. «Чи збирає або передає ваш додаток будь-які з обов'язкових типів даних користувачів?» → **Ні (No)**.
2. Наступні екрани просто підтверджуєте та зберігаєте.

### 3. Реклама (Ads)
- «Чи містить ваш додаток рекламу?» → **Ні, мій додаток не містить реклами**.

### 4. Доступ до додатку (App access)
- «Чи обмежено доступ до частин додатку?» → **Усі функції доступні без спеціального доступу (без логіну і паролів)**.

### 5. Цільова аудиторія (Target audience and content)
- Оберіть вікові групи: **13–15**, **16–17**, **18+** (НЕ ставте галочки на дітях до 13 років, щоб уникнути зайвих дитячих перевірок).
- «Чи може додаток приваблювати дітей?» → **Ні**.

### 6. Віковий рейтинг (Content rating / IARC)
- Вкажіть ваш email.
- Категорія: **Ігри (Game)**.
- Насильство: **Так → Фентезійне / помірне стилізоване насильство без реалістичної жорстокості** (як у тактичних RPG).
- Сексуальний контент, азартні ігри (казино), ненормативна лексика, наркотики, онлайн-чат між гравцями, обмін геолокацією, покупки в додатку → скрізь ставте **Ні**.

### 7. Категорія та графіка магазину (Store settings & Main store listing)
- **Тип:** Гра (Game) → **Категорія:** Рольові ігри (Role Playing).
- **Іконка додатку (`512×512` PNG):** уже готова — візьміть файл `B:\DarkFantasyDynastyDFD\public\pwa-512x512.png`.
- **Графіка для презентації (Feature graphic, `1024×500` PNG/JPG):** зробіть красиву картинку `1024×500` з назвою гри (або можна згенерувати/намалювати окремо).
- **Скріншоти:** зробіть 3–6 скріншотів гри на телефоні (карта світу, бій, замок, екран правителя).

### 8. Завантаження гри (`.aab`)
- У розділі **Тестування → Закрите тестування** (для нового особистого акаунту Google вимагає 12 тестерів на 14 днів) завантажте файл:
  `B:\DarkFantasyDynastyDFD\release\android\DarkFantasyDynasty-1.0.0-GooglePlay.aab`

---

## Крок 4. Готові тексти та інструкція для Steam (Steamworks)

### Короткий опис для Steam (до 300 символів)
- **Українською (193 символи):**
  ```text
  Офлайн тактична RPG про долю шляхетного роду. Наймайте гвардію, укладайте шлюби, плетіть інтриги в Таємній Раді, розбудовуйте родовий замок і переживіть темні прокляття — без донату та реклами.
  ```
- **Англійською (199 символів):**
  ```text
  An offline dark-fantasy tactical RPG about leading a noble dynasty. Recruit mercenaries, arrange marriages, scheme in your Secret Council, build up your ancestral stronghold, and survive dark curses.
  ```

### Опис «Про цю гру» (About This Game) для Steam
Можете скопіювати «Повний опис» вище (українською та англійською).

### Теги в Steam
`RPG`, `Tactical RPG`, `Turn-Based Combat`, `Dark Fantasy`, `Strategy`, `Medieval`, `Singleplayer`, `Management`.

### Яку папку завантажувати в Steam (через SteamPipe)
- Папка з грою: `B:\DarkFantasyDynastyDFD\release\windows\win-unpacked\`
- Головний файл запуску (Launch Option): `DarkFantasyDynasty.exe`
