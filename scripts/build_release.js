'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.resolve(__dirname, '..');
var DIST = path.join(ROOT, 'dist');

var ALLOWED_ASSET_EXTS = {
  '.png': true,
  '.jpg': true,
  '.jpeg': true,
  '.webp': true,
  '.svg': true,
  '.mp3': true,
  '.ogg': true,
  '.wav': true,
  '.json': true
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function copyFilteredRecursive(srcDir, dstDir, filterFn, collector, relBase) {
  ensureDir(dstDir);
  var entries = fs.readdirSync(srcDir, { withFileTypes: true });
  entries.forEach(function (ent) {
    if (ent.name.startsWith('.')) return;
    var srcPath = path.join(srcDir, ent.name);
    var dstPath = path.join(dstDir, ent.name);
    var relPath = relBase ? (relBase + '/' + ent.name) : ent.name;
    if (ent.isDirectory()) {
      copyFilteredRecursive(srcPath, dstPath, filterFn, collector, relPath);
    } else if (ent.isFile()) {
      if (!filterFn || filterFn(ent.name, srcPath)) {
        ensureDir(path.dirname(dstPath));
        fs.copyFileSync(srcPath, dstPath);
        var st = fs.statSync(dstPath);
        collector.push({ rel: relPath.replace(/\\/g, '/'), bytes: st.size });
      }
    }
  });
}

function verifyDistIntegrity(distDir) {
  // 1. Перевірка відсутності dev/raw файлів
  ['raw_art', 'scripts', 'scratch', 'DYNASTY_RPG_FULL_CODE.txt', 'DYNASTY_RPG_AI_SUMMARY.md'].forEach(function (bad) {
    if (fs.existsSync(path.join(distDir, bad))) {
      throw new Error('Виявлено заборонений dev-файл/теку в dist/: ' + bad);
    }
  });

  // 2. Перевірка усіх локальних src="..." і href="..." у dist/index.html
  var html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  var refRegex = /\b(?:src|href)=["']([^"'#?]+)["']/gi;
  var m;
  var htmlRefs = [];
  while ((m = refRegex.exec(html)) !== null) {
    var ref = m[1];
    if (/^(https?:|data:|mailto:|javascript:)/i.test(ref)) continue;
    htmlRefs.push(ref);
    var absRef = path.join(distDir, ref);
    if (!fs.existsSync(absRef)) {
      throw new Error('Ресурс з index.html відсутній у dist/: ' + ref);
    }
  }

  // 3. Перевірка усіх шляхів DG.Assets.getAllRegisteredAssetPaths() у dist/
  var sandbox = {
    window: {},
    Image: function () { return {}; },
    console: console
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  var assetsJs = fs.readFileSync(path.join(distDir, 'js', 'assets.js'), 'utf8');
  vm.runInContext(assetsJs, sandbox, { filename: 'dist/js/assets.js' });
  var regPaths = sandbox.window.DG && sandbox.window.DG.Assets && sandbox.window.DG.Assets.getAllRegisteredAssetPaths
    ? sandbox.window.DG.Assets.getAllRegisteredAssetPaths()
    : [];
  if (!regPaths.length) {
    throw new Error('DG.Assets.getAllRegisteredAssetPaths() повернув порожній список.');
  }
  regPaths.forEach(function (rel) {
    var abs = path.join(distDir, rel);
    if (!fs.existsSync(abs)) {
      throw new Error('Зареєстрований асет з DG.Assets відсутній у dist/: ' + rel);
    }
  });

  return {
    htmlRefsCount: htmlRefs.length,
    registeredAssetsCount: regPaths.length
  };
}

function buildRelease() {
  console.log('[Build] Очищення dist/: ' + DIST);
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(DIST);

  var copied = [];

  // 1. Кореневі файли runtime
  ['index.html', 'style.css', 'manifest.json'].forEach(function (fname) {
    var src = path.join(ROOT, fname);
    if (!fs.existsSync(src)) {
      throw new Error('Відсутній обов\'язковий файл: ' + src);
    }
    var dst = path.join(DIST, fname);
    fs.copyFileSync(src, dst);
    copied.push({ rel: fname, bytes: fs.statSync(dst).size });
  });

  // 2. Код гри js/*.js
  copyFilteredRecursive(
    path.join(ROOT, 'js'),
    path.join(DIST, 'js'),
    function (name) { return name.endsWith('.js'); },
    copied,
    'js'
  );

  // 3. Ігрові ресурси assets/** (і root audio/ якщо існує)
  var assetFiles = [];
  copyFilteredRecursive(
    path.join(ROOT, 'assets'),
    path.join(DIST, 'assets'),
    function (name) {
      var ext = path.extname(name).toLowerCase();
      return Boolean(ALLOWED_ASSET_EXTS[ext]);
    },
    assetFiles,
    'assets'
  );
  if (fs.existsSync(path.join(ROOT, 'audio'))) {
    copyFilteredRecursive(
      path.join(ROOT, 'audio'),
      path.join(DIST, 'audio'),
      function (name) {
        var ext = path.extname(name).toLowerCase();
        return Boolean(ALLOWED_ASSET_EXTS[ext]);
      },
      assetFiles,
      'audio'
    );
  }
  assetFiles.forEach(function (af) { copied.push(af); });

  // 4. Service Worker з ін'єкцією списку runtime-асетів
  var swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  var assetUrls = assetFiles.map(function (af) { return './' + af.rel; });
  var swOut = swSrc.replace('/* __ASSET_MANIFEST__ */ []', JSON.stringify(assetUrls, null, 2));
  var swDst = path.join(DIST, 'sw.js');
  fs.writeFileSync(swDst, swOut, 'utf8');
  copied.push({ rel: 'sw.js', bytes: fs.statSync(swDst).size });

  // 5. Перевірка цілісності dist/
  var check = verifyDistIntegrity(DIST);

  var totalBytes = copied.reduce(function (s, f) { return s + f.bytes; }, 0);
  var totalMb = (totalBytes / (1024 * 1024)).toFixed(2);

  console.log('');
  console.log('=== DynastyRPG: Релізна збірка готова ===');
  console.log('Папка збірки : ' + DIST);
  console.log('Файлів у dist: ' + copied.length + ' (з них асетів: ' + assetFiles.length + ')');
  console.log('Загальний обсяг: ' + totalMb + ' MB');
  console.log('Перевірка index.html: ' + check.htmlRefsCount + '/' + check.htmlRefsCount + ' посилань знайдено в dist/');
  console.log('Перевірка DG.Assets : ' + check.registeredAssetsCount + '/' + check.registeredAssetsCount + ' шляхів знайдено в dist/');
  console.log('Виключено з dist: raw_art/, scripts/, scratch/, *.md, *.py, DYNASTY_RPG_*.txt');
  console.log('');
  console.log('Інструкція для публікації на itch.io:');
  console.log('1. Запакуйте ВМІСТ папки dist/ у .zip архів (index.html має бути в корені zip).');
  console.log('   PowerShell: Compress-Archive -Path b:\\DynastyRPG\\dist\\* -DestinationPath b:\\DynastyRPG\\DynastyRPG_Release.zip -Force');
  console.log('2. На itch.io -> Edit Game -> Kind of project: HTML -> Upload zip.');
  console.log('3. Поставте галочку "This file will be played in the browser" і вкажіть Mobile friendly / Fullscreen.');
  console.log('4. Для встановлення як PWA на телефон достатньо роздати dist/ по HTTPS (itch.io, GitHub Pages, Netlify).');
}

buildRelease();
