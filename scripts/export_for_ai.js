'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_FULL_PATH = path.join(ROOT_DIR, 'DYNASTY_RPG_FULL_CODE.txt');
const OUT_SUMMARY_PATH = path.join(ROOT_DIR, 'DYNASTY_RPG_AI_SUMMARY.md');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8').replace(/\r\n/g, '\n');
}

function getSourceFiles() {
  const indexHtml = readText('index.html');
  const scriptRegex = /<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi;
  const scriptsFromHtml = [];
  let match;
  while ((match = scriptRegex.exec(indexHtml)) !== null) {
    const src = match[1].replace(/\\/g, '/');
    if (fs.existsSync(path.join(ROOT_DIR, src))) {
      scriptsFromHtml.push(src);
    }
  }

  const jsDir = path.join(ROOT_DIR, 'js');
  const allJsFiles = fs.existsSync(jsDir)
    ? fs.readdirSync(jsDir)
        .filter((f) => f.endsWith('.js'))
        .sort()
        .map((f) => `js/${f}`)
    : [];

  const seen = new Set(['index.html', 'style.css', ...scriptsFromHtml]);
  const orderedFiles = ['index.html', 'style.css', ...scriptsFromHtml];
  for (const jsFile of allJsFiles) {
    if (!seen.has(jsFile)) {
      seen.add(jsFile);
      orderedFiles.push(jsFile);
    }
  }

  return orderedFiles.map((relPath) => {
    const content = readText(relPath);
    const lines = content.split('\n').length;
    const bytes = Buffer.byteLength(content, 'utf8');
    return { relPath, content, lines, bytes };
  });
}

function loadSandboxDG() {
  const noop = () => {};
  const stubEl = () => ({
    style: {},
    dataset: {},
    value: '',
    textContent: '',
    innerHTML: '',
    className: '',
    width: 0,
    height: 0,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop,
    removeEventListener: noop,
    setAttribute: noop,
    getAttribute: () => null,
    appendChild: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }),
    getContext: () => new Proxy({}, {
      get: (_t, prop) => (prop === 'measureText' ? () => ({ width: 0 }) : noop)
    })
  });

  const ctx = {
    console,
    Math,
    Date,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Set,
    Map,
    Promise,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    requestAnimationFrame: noop,
    cancelAnimationFrame: noop,
    navigator: { userAgent: 'NodeExportSandbox' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    document: {
      getElementById: () => null,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: stubEl,
      addEventListener: noop,
      body: stubEl()
    },
    Image: function ImageStub() { this.onload = null; this.onerror = null; this.src = ''; },
    Audio: function AudioStub() {},
    HTMLElement: function HTMLElementStub() {},
    CanvasRenderingContext2D: function CtxStub() {},
    AudioContext: function AudioCtxStub() {}
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);

  const coreOrder = [
    'js/utils.js',
    'js/data.js',
    'js/events.js',
    'js/heraldry.js',
    'js/portrait.js',
    'js/icons.js',
    'js/avatar.js',
    'js/assets.js',
    'js/audio.js',
    'js/dynasty.js',
    'js/council.js',
    'js/world.js',
    'js/world_sim.js',
    'js/roster.js',
    'js/stronghold.js',
    'js/combat.js',
    'js/renderer.js',
    'js/storage.js',
    'js/ui.js',
    'js/main.js'
  ];

  const loadErrors = [];
  for (const rel of coreOrder) {
    const abs = path.join(ROOT_DIR, rel);
    if (!fs.existsSync(abs)) continue;
    try {
      vm.runInContext(readText(rel), ctx, { filename: rel });
    } catch (err) {
      loadErrors.push(`${rel}: ${err.message}`);
    }
  }

  return { DG: ctx.DG || {}, loadErrors };
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function buildFullCodeBundle(files, nowIso) {
  const totalLines = files.reduce((acc, f) => acc + f.lines, 0);
  const totalBytes = files.reduce((acc, f) => acc + f.bytes, 0);

  const tocLines = files.map((f, i) => {
    const idx = String(i + 1).padStart(2, '0');
    return `  ${idx}. ${f.relPath.padEnd(20)} | ${String(f.lines).padStart(5)} lines | ${formatKb(f.bytes).padStart(9)}`;
  });

  const header = [
    '================================================================================',
    'DYNASTY RPG ("Кров і Залізо — Хроніки Династії") — COMPLETE SOURCE CODE BUNDLE',
    `Generated: ${nowIso}`,
    `Total files: ${files.length} | Total lines: ${totalLines} | Total size: ${(totalBytes / 1024).toFixed(1)} KB (~${Math.round(totalBytes / 3.9 / 1000)}K tokens)`,
    '================================================================================',
    '',
    'TECH STACK & ARCHITECTURE:',
    '- Vanilla ES6+ JavaScript (no bundler/transpiler, runs directly in browser via index.html)',
    '- Single global namespace: window.DG (Utils, Data, Events, Heraldry, Portrait, Icons,',
    '  Avatar, Assets, Audio, Dynasty, Council, World, WorldSim, Economy, Roster,',
    '  Stronghold, Combat, Renderer, Storage, UI, Main)',
    '- Rendering: HTML5 Canvas 2D (living strategic world map + hex tactical combat)',
    '- Persistence: localStorage (save slots + dynasty chronicles)',
    '- Language: Ukrainian UI & narrative, clean modular JS data & state helpers',
    '',
    'HOW TO USE THIS FILE WITH AN AI FOR BRAINSTORMING:',
    'Ask the AI to review specific systems (tactical combat, origins/classes, economy,',
    'diplomacy/crises, stronghold upgrades, UI/UX, balance) and return concrete specs with',
    'target DG.* module/function names so they can be implemented and regression-tested.',
    '',
    'TABLE OF CONTENTS (EXACT LOAD ORDER):',
    ...tocLines,
    '================================================================================',
    ''
  ].join('\n');

  const sections = files.map((f) => [
    '',
    '================================================================================',
    `FILE: ${f.relPath} (${f.lines} lines, ${formatKb(f.bytes)})`,
    '================================================================================',
    f.content.trimEnd(),
    ''
  ].join('\n'));

  return header + sections.join('\n');
}

function buildAiSummary(files, DG, loadErrors, nowIso) {
  const totalLines = files.reduce((acc, f) => acc + f.lines, 0);
  const totalBytes = files.reduce((acc, f) => acc + f.bytes, 0);

  const data = DG.Data || {};
  const assets = DG.Assets || {};
  const stronghold = DG.Stronghold || {};

  // Origins
  const origins = Object.values(data.CAMPAIGN_ORIGINS || {});
  const originRows = origins.map((o) => {
    const pros = Array.isArray(o.pros) ? o.pros.join('; ') : '';
    return `| \`${o.id}\` | ${o.icon || ''} **${o.name}** | ${o.startGold ?? 0} зол / ${o.startFood ?? 0} їжі | \`${o.baseType || 'castle'}\` (${o.baseName || ''}) | ${pros} |`;
  });

  // Special perk trees (9 unique classes)
  const trees = Object.values(data.SPECIAL_PERK_TREES || {});
  const treeBlocks = trees.map((t) => {
    const byTier = [1, 2, 3, 4].map((tier) => {
      const list = (t.perks || []).filter((p) => p.tier === tier).map((p) => `**${p.name}** (\`${p.id}\`)`);
      return `T${tier}: ${list.join(', ')}`;
    });
    return `- **${t.className || t.id}** (\`${t.id}\`) — ${t.treeSubtitle || ''}\n  - ${byTier.join(' | ')}`;
  });

  // General perks (dynamically cover all tiers, e.g. 1..7)
  const generalPerks = Object.values(data.PERKS || {});
  const generalTiers = Array.from(new Set(generalPerks.map((p) => Number(p.tier) || 1))).sort((a, b) => a - b);
  const generalByTier = generalTiers.map((tier) => {
    const list = generalPerks.filter((p) => (Number(p.tier) || 1) === tier).map((p) => `${p.name} (\`${p.id}\`)`);
    return `- **Рівень ${tier} (${list.length}):** ${list.join(', ')}`;
  });

  // Items grouped by slot
  const items = Object.values(data.ITEMS || {});
  const itemsBySlot = {};
  for (const item of items) {
    const slot = item.slot || 'other';
    if (!itemsBySlot[slot]) itemsBySlot[slot] = [];
    itemsBySlot[slot].push(item);
  }
  const itemSections = Object.entries(itemsBySlot).map(([slot, list]) => {
    const names = list.map((it) => `${it.name} (\`${it.id}\`, T${it.tier || 1}, ${it.price || 0}з)`).join(', ');
    return `- **${slot} (${list.length}):** ${names}`;
  });

  // Base profiles
  const baseProfiles = Object.values(stronghold.BASE_PROFILES || {});
  const baseRows = baseProfiles.map((b) => {
    const bld = b.buildingNames ? Object.values(b.buildingNames).join(' / ') : '';
    return `| \`${b.id}\` | ${b.icon || ''} **${b.name}** | ${b.subtitle || ''} | ${bld} |`;
  });

  // Active combat skill slots
  const skillKeys = Object.keys(assets.SKILL_ART_SLOTS || {});

  // Asset inventory audit
  const slotRegistries = [
    ['PATHS (загальні/мапа/інтерфейс)', assets.PATHS],
    ['LAYER_PATHS (шари паперової ляльки)', assets.LAYER_PATHS],
    ['EXTRA_PATHS (темні юніти/локації)', assets.EXTRA_PATHS],
    ['CLASS_ART_SLOTS (унікальні класи)', assets.CLASS_ART_SLOTS],
    ['BASE_ART_SLOTS (бази походжень)', assets.BASE_ART_SLOTS],
    ['ENEMY_ART_SLOTS (боси та спеціал. вороги)', assets.ENEMY_ART_SLOTS],
    ['ITEM_ART_SLOTS (предмети)', assets.ITEM_ART_SLOTS],
    ['SKILL_ART_SLOTS (бойові вміння)', assets.SKILL_ART_SLOTS],
    ['PERK_ART_SLOTS (перки)', assets.PERK_ART_SLOTS]
  ];

  let totalDeclared = 0;
  let totalExisting = 0;
  const assetRows = slotRegistries.map(([label, reg]) => {
    const paths = Object.values(reg || {});
    const uniquePaths = Array.from(new Set(paths));
    const existing = uniquePaths.filter((p) => fs.existsSync(path.join(ROOT_DIR, p))).length;
    totalDeclared += uniquePaths.length;
    totalExisting += existing;
    return `| ${label} | ${existing} / ${uniquePaths.length} |`;
  });

  // Module exports
  const moduleRows = Object.keys(DG).map((modName) => {
    const mod = DG[modName];
    const fnCount = mod && typeof mod === 'object'
      ? Object.keys(mod).filter((k) => typeof mod[k] === 'function').length
      : 0;
    const dataKeys = mod && typeof mod === 'object'
      ? Object.keys(mod).filter((k) => typeof mod[k] !== 'function').slice(0, 8).join(', ')
      : '';
    return `| \`DG.${modName}\` | ${fnCount} функцій | ${dataKeys || '—'} |`;
  });

  // File table
  const fileRows = files.map((f) => `| \`${f.relPath}\` | ${f.lines} | ${formatKb(f.bytes)} |`);

  return [
    '# Кров і Залізо — Хроніки Династії (`DynastyRPG`) — AI Design & Tech Brief',
    '',
    `> Оновлено: ${nowIso} | Файлів: ${files.length} | Рядків коду: ${totalLines} | Повний код: \`DYNASTY_RPG_FULL_CODE.txt\` (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`,
    '',
    '## 1. Коротко про гру та стек',
    '- **Жанр:** тактична RPG з покроковим гексагональним боєм (на кшталт *Battle Brothers*) + стратегічна карта світу, династія/родовід (у дусі *Crusader Kings*), економіка караванів, криз і розбудова власної твердині.',
    '- **Стек:** чистий Vanilla JS (ES6+, глобальний простір імен `window.DG`, без збирачів/фреймворків), HTML5 Canvas 2D (карта світу + тактичний бій + паперові ляльки), CSS, збереження у `localStorage`.',
    '- **Економіка та старт:**',
    '  - Жодне походження не стартує із готовим замком — родовий замок/твердиню можна заснувати за **`' + (stronghold.CASTLE_FOUND_COST ?? 10000) + ' золота`** (залежно від походження замок набуває унікального профілю з 11 типів баз).',
    '  - Усі неживі юніти (`isZombie`, `isUndead`, `isThrall`) мають **0 золота денної платні** та **0 витрат їжі**.',
    '  - Темні унікальні класи (некромант, вампір, вовкулака, відьма, проклятий лицар, лісовик, зомбі) мають **Плащ маскування** (`[P]` на карті або в меню міст/замків), що ховає їх від Інквізиції/варти; дампір має імунітет Ордену.',
    '  - Ворожі загони на карті (зокрема загони Інквізиції) не пропонують торгівлю провіантом.',
    '',
    '## 2. Модулі `window.DG` та структура файлів',
    '| Модуль | Публічні функції | Основні дані/реєстри |',
    '|---|---:|---|',
    ...moduleRows,
    '',
    '<details>',
    `<summary>Список усіх ${files.length} вихідних файлів у порядку завантаження</summary>`,
    '',
    '| Файл | Рядки | Розмір |',
    '|---|---:|---:|',
    ...fileRows,
    '</details>',
    '',
    `## 3. Стартові походження (${origins.length})`,
    '| ID | Назва | Старт | База після заснування | Ключові переваги |',
    '|---|---|---|---|---|',
    ...originRows,
    '',
    `## 4. Унікальні класи та їхні дерева перків (${trees.length} класів × 7 перків = ${trees.reduce((a, t) => a + (t.perks || []).length, 0)} спеціалізованих перків)`,
    ...treeBlocks,
    '',
    `## 5. Загальні перки (${generalPerks.length})`,
    ...generalByTier,
    '',
    `## 6. Предмети та спорядження (${items.length})`,
    ...itemSections,
    '',
    `## 7. Бойові скіли (${skillKeys.length} слотів)`,
    skillKeys.map((k) => `\`${k}\``).join(', '),
    '',
    `## 8. Профілі баз походжень (${baseProfiles.length}, заснування за ${stronghold.CASTLE_FOUND_COST ?? 10000} зол.)`,
    '| ID | Назва | Опис | Унікальні будівлі |',
    '|---|---|---|---|',
    ...baseRows,
    '',
    `## 9. Стан PNG-арту (\`${totalExisting} / ${totalDeclared}\` унікальних слотів готово)`,
    '| Категорія | Готово PNG |',
    '|---|---:|',
    ...assetRows,
    '',
    '## 10. Як оновити цей експорт після змін у грі',
    '```bash',
    'node scripts/export_for_ai.js',
    '```',
    ...(loadErrors.length ? ['', '## Попередження під час читання модулів у Node', ...loadErrors.map((e) => `- ${e}`)] : [])
  ].join('\n');
}

function main() {
  const nowIso = new Date().toISOString();
  const files = getSourceFiles();
  const { DG, loadErrors } = loadSandboxDG();

  const fullCode = buildFullCodeBundle(files, nowIso);
  const summaryMd = buildAiSummary(files, DG, loadErrors, nowIso);

  fs.writeFileSync(OUT_FULL_PATH, fullCode, 'utf8');
  fs.writeFileSync(OUT_SUMMARY_PATH, summaryMd, 'utf8');

  const fullStats = fs.statSync(OUT_FULL_PATH);
  const summaryStats = fs.statSync(OUT_SUMMARY_PATH);
  const estTokens = Math.round(fullStats.size / 3.9);

  console.log(`Exported ${files.length} source files cleanly.`);
  console.log(`- ${path.basename(OUT_FULL_PATH)}: ${(fullStats.size / 1024).toFixed(1)} KB (${(fullStats.size / 1024 / 1024).toFixed(2)} MB, ~${Math.round(estTokens / 1000)}K tokens)`);
  console.log(`- ${path.basename(OUT_SUMMARY_PATH)}: ${(summaryStats.size / 1024).toFixed(1)} KB`);
  if (loadErrors.length) {
    console.warn('Warnings during Node sandbox inspection:', loadErrors);
  }
}

main();
