(function (DG) {
  'use strict';

  var CHUNK_TILES = 30;
  var MAX_CACHED_CHUNKS = 72;
  var chunkCache = {};
  var chunkOrder = [];
  var activeSeedKey = null;

  var politicalCanvas = null;
  var politicalKey = null;
  var fogCanvas = null;
  var fogDirtyStamp = null;
  var cachedTripKey = null;
  var cachedTripEst = null;

  function getModelScale() {
    if (DG.Storage && typeof DG.Storage.getModelScale === 'function') {
      return DG.Storage.getModelScale();
    }
    return 1;
  }

  function clearAllCaches() {
    chunkCache = {};
    chunkOrder = [];
    politicalKey = null;
    fogCanvas = null;
    fogDirtyStamp = null;
    cachedTripKey = null;
    cachedTripEst = null;
  }

  function invalidateBuffers() {
    clearAllCaches();
  }

  function resolveWorldSprite(key, fallbackKey) {
    if (DG.Assets) {
      var img = DG.Assets.getImage(key);
      if (img) return img;
    }
    if (fallbackKey && DG.ItemIcons && typeof DG.ItemIcons.getFallbackImage === 'function') {
      return DG.ItemIcons.getFallbackImage(fallbackKey);
    }
    return null;
  }

  function getOrBuildChunk(world, seed, houses, cx, cy) {
    var key = seed + '_' + cx + '_' + cy;
    if (activeSeedKey !== seed + '_' + world.width + 'x' + world.height) {
      clearAllCaches();
      activeSeedKey = seed + '_' + world.width + 'x' + world.height;
    }
    if (chunkCache[key]) return chunkCache[key];

    var ts = world.tileSize;
    var startX = cx * CHUNK_TILES;
    var startY = cy * CHUNK_TILES;
    var tilesW = Math.min(CHUNK_TILES, world.width - startX);
    var tilesH = Math.min(CHUNK_TILES, world.height - startY);
    if (tilesW <= 0 || tilesH <= 0) return null;

    var c = document.createElement('canvas');
    c.width = tilesW * ts;
    c.height = tilesH * ts;
    var ctx = c.getContext('2d');
    var rng = DG.Utils.createRng(seed + cx * 73856093 + cy * 19349663);
    var mapGrassImg = DG.Assets ? DG.Assets.getImage('map_grass') : null;
    var forestImg = (DG.Assets && DG.Assets.getImage('map_forest')) || (DG.Assets && DG.Assets.getImage('prop_tree')) || null;
    var mountainImg = (DG.Assets && DG.Assets.getImage('map_mountain')) || (DG.Assets && DG.Assets.getImage('prop_rock')) || null;
    var bridgeImg = DG.Assets ? DG.Assets.getImage('map_bridge') : null;
    var mtnGran1 = DG.Assets ? DG.Assets.getImage('map_mountain_granite') : null;
    var mtnGran2 = DG.Assets ? DG.Assets.getImage('map_mountain_granite_v2') : null;
    var mtnSnow1 = DG.Assets ? DG.Assets.getImage('map_mountain_snow') : null;
    var mtnSnow2 = DG.Assets ? DG.Assets.getImage('map_mountain_snow_v2') : null;
    var mtnCursed = DG.Assets ? DG.Assets.getImage('map_mountain_cursed') : null;

    var houseColors = (houses || []).map(function (h) {
      return (h && h.heraldry && h.heraldry.primary) || '#7d1a1a';
    });

    // 1. Базова безшовна текстура континенту (assets/map_grass.png)
    if (mapGrassImg) {
      var tileDraw = 256;
      var offX = -((startX * ts) % tileDraw);
      var offY = -((startY * ts) % tileDraw);
      for (var ty = offY; ty < c.height; ty += tileDraw) {
        for (var tx = offX; tx < c.width; tx += tileDraw) {
          ctx.drawImage(mapGrassImg, tx, ty, tileDraw, tileDraw);
        }
      }
    }

    // Детермінований хеш за світовими координатами для безшовних стиків між чанками
    function hash2d(x, y, salt) {
      var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(salt | 0, 1442695041) + Math.imul(seed | 0, 1274126177);
      n = (n ^ (n >>> 13)) | 0;
      n = Math.imul(n, 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    }

    function drawPainterlyMountainPeak(c2d, cx, baseY, w, h, hSeed, isSnow, isCursed) {
      var halfW = w * 0.5;
      var peakShift = (hSeed - 0.5) * w * 0.24;
      var topX = cx + peakShift;
      var topY = baseY - h;

      // Природні асиметричні плечі та вторинний підпік гірського хребта
      var h2 = (hSeed * 7.31) % 1;
      var h3 = (hSeed * 11.73) % 1;
      var lShoulderX = cx - halfW * (0.58 + hSeed * 0.16);
      var lShoulderY = baseY - h * (0.38 + h2 * 0.22);
      var rShoulderX = cx + halfW * (0.54 + h3 * 0.18);
      var rShoulderY = baseY - h * (0.30 + ((hSeed * 5.17) % 1) * 0.24);
      var ridgeMidX = topX + (hSeed - 0.44) * w * 0.15;
      var ridgeMidY = baseY - h * 0.46;
      var ridgeFootX = cx + (hSeed - 0.5) * w * 0.24;

      c2d.save();

      // Атмосферний передгірний ореол та кам'яниста тінь
      var baseShadow = c2d.createRadialGradient(cx + w * 0.06, baseY + 1, halfW * 0.18, cx + w * 0.06, baseY + 1, halfW * 1.18);
      baseShadow.addColorStop(0, isCursed ? 'rgba(14, 9, 22, 0.52)' : 'rgba(12, 13, 16, 0.44)');
      baseShadow.addColorStop(0.65, isCursed ? 'rgba(20, 14, 30, 0.22)' : 'rgba(20, 22, 24, 0.18)');
      baseShadow.addColorStop(1, 'rgba(12, 13, 16, 0)');
      c2d.fillStyle = baseShadow;
      c2d.beginPath();
      c2d.ellipse(cx + w * 0.06, baseY + 2, halfW * 1.18, Math.max(6, h * 0.19), 0, 0, Math.PI * 2);
      c2d.fill();

      // Малий боковий відрог (додає силуету гірської гряди, а не окремого конуса)
      if (w > 42) {
        var spSide = h2 > 0.5 ? -1 : 1;
        var spX = cx + spSide * halfW * 0.62;
        var spTopY = baseY - h * (0.48 + h3 * 0.16);
        c2d.fillStyle = isCursed ? '#3a2f46' : (isSnow ? '#56606c' : '#5e584f');
        c2d.beginPath();
        c2d.moveTo(spX - halfW * 0.42, baseY + 1);
        c2d.lineTo(spX, spTopY);
        c2d.lineTo(spX + halfW * 0.44, baseY + 1);
        c2d.closePath();
        c2d.fill();
        c2d.fillStyle = isCursed ? '#241c2f' : (isSnow ? '#353e49' : '#383431');
        c2d.beginPath();
        c2d.moveTo(spX, spTopY);
        c2d.lineTo(spX + halfW * 0.44, baseY + 1);
        c2d.lineTo(spX + spSide * 2, baseY + 1);
        c2d.closePath();
        c2d.fill();
      }

      // Освітлений північно-західний схил (теплий граніт / альпійський сланець)
      var litGrad = c2d.createLinearGradient(topX - halfW * 0.55, topY, cx + halfW * 0.1, baseY);
      if (isCursed) {
        litGrad.addColorStop(0, '#786485');
        litGrad.addColorStop(0.5, '#53435e');
        litGrad.addColorStop(1, '#312739');
      } else if (isSnow) {
        litGrad.addColorStop(0, '#a6b1bc');
        litGrad.addColorStop(0.45, '#78838e');
        litGrad.addColorStop(0.82, '#535a62');
        litGrad.addColorStop(1, '#3d4145');
      } else {
        litGrad.addColorStop(0, '#a89d8b');
        litGrad.addColorStop(0.45, '#7e7669');
        litGrad.addColorStop(0.82, '#5a534a');
        litGrad.addColorStop(1, '#3f3a34');
      }

      c2d.fillStyle = litGrad;
      c2d.beginPath();
      c2d.moveTo(cx - halfW, baseY);
      c2d.lineTo(lShoulderX, lShoulderY);
      c2d.lineTo(topX - halfW * 0.12, topY + h * 0.16);
      c2d.lineTo(topX, topY);
      c2d.lineTo(topX + halfW * 0.14, topY + h * 0.18);
      c2d.lineTo(rShoulderX, rShoulderY);
      c2d.lineTo(cx + halfW, baseY);
      c2d.quadraticCurveTo(cx, baseY + 4.5, cx - halfW, baseY);
      c2d.closePath();
      c2d.fill();

      // Затінений південно-східний схил уздовж зламаного гребеня
      var shdGrad = c2d.createLinearGradient(topX, topY, cx + halfW, baseY);
      if (isCursed) {
        shdGrad.addColorStop(0, '#3a2d47');
        shdGrad.addColorStop(1, '#181221');
      } else if (isSnow) {
        shdGrad.addColorStop(0, '#465162');
        shdGrad.addColorStop(0.65, '#2b3340');
        shdGrad.addColorStop(1, '#1d222b');
      } else {
        shdGrad.addColorStop(0, '#4c4640');
        shdGrad.addColorStop(0.65, '#312d2a');
        shdGrad.addColorStop(1, '#201e1f');
      }
      c2d.fillStyle = shdGrad;
      c2d.beginPath();
      c2d.moveTo(topX, topY);
      c2d.lineTo(topX + halfW * 0.14, topY + h * 0.18);
      c2d.lineTo(rShoulderX, rShoulderY);
      c2d.lineTo(cx + halfW, baseY);
      c2d.lineTo(ridgeFootX, baseY + 1.5);
      c2d.lineTo(ridgeMidX, ridgeMidY);
      c2d.closePath();
      c2d.fill();

      // Текстурні уступи скель та тріщини (штрихування гравюри)
      c2d.strokeStyle = isCursed ? 'rgba(18, 12, 26, 0.50)' : 'rgba(18, 18, 22, 0.38)';
      c2d.lineWidth = 1.0;
      c2d.beginPath();
      c2d.moveTo(topX, topY);
      c2d.lineTo(ridgeMidX, ridgeMidY);
      c2d.lineTo(ridgeFootX, baseY);
      c2d.moveTo(lShoulderX, lShoulderY);
      c2d.lineTo(cx - halfW * 0.28, baseY - h * 0.16);
      c2d.moveTo(topX - halfW * 0.12, topY + h * 0.16);
      c2d.lineTo(cx - halfW * 0.18, baseY - h * 0.34);
      c2d.moveTo(rShoulderX, rShoulderY);
      c2d.lineTo(cx + halfW * 0.34, baseY - h * 0.14);
      c2d.stroke();

      // Снігові шапки з ламаними карнизами та тіньовою гранню
      if ((isSnow && h > 24) || (!isCursed && h > 48)) {
        var snowDepth = isSnow ? 0.46 : 0.32;
        var sL = topX + (lShoulderX - topX) * snowDepth;
        var sLY = topY + (lShoulderY - topY) * snowDepth;
        var sM = topX + (ridgeMidX - topX) * (snowDepth + 0.08);
        var sMY = topY + (ridgeMidY - topY) * (snowDepth + 0.08);
        var sR = topX + (rShoulderX - topX) * (snowDepth * 0.88);
        var sRY = topY + (rShoulderY - topY) * (snowDepth * 0.88);

        c2d.fillStyle = 'rgba(241, 246, 250, 0.94)';
        c2d.beginPath();
        c2d.moveTo(topX, topY);
        c2d.lineTo(sL, sLY);
        c2d.lineTo((sL + sM) * 0.52, sLY + 4.2);
        c2d.lineTo(sM, sMY);
        c2d.closePath();
        c2d.fill();

        c2d.fillStyle = 'rgba(148, 168, 192, 0.88)';
        c2d.beginPath();
        c2d.moveTo(topX, topY);
        c2d.lineTo(sM, sMY);
        c2d.lineTo((sM + sR) * 0.48, sRY + 3.2);
        c2d.lineTo(sR, sRY);
        c2d.closePath();
        c2d.fill();
      }

      // М'яка підніжна димка для глибини гірського хребта
      var mistGrad = c2d.createLinearGradient(cx, baseY - h * 0.22, cx, baseY + 3);
      mistGrad.addColorStop(0, 'rgba(130, 140, 148, 0)');
      mistGrad.addColorStop(1, isCursed ? 'rgba(54, 42, 68, 0.26)' : (isSnow ? 'rgba(136, 152, 168, 0.18)' : 'rgba(92, 86, 72, 0.20)'));
      c2d.fillStyle = mistGrad;
      c2d.beginPath();
      c2d.ellipse(cx, baseY + 1, halfW * 0.96, Math.max(4, h * 0.14), 0, 0, Math.PI * 2);
      c2d.fill();

      // Світлий край лівого хребта та делікатна графічна обводка
      c2d.strokeStyle = isCursed ? 'rgba(182, 148, 218, 0.28)' : 'rgba(238, 230, 212, 0.30)';
      c2d.lineWidth = 1.15;
      c2d.beginPath();
      c2d.moveTo(lShoulderX, lShoulderY);
      c2d.lineTo(topX - halfW * 0.12, topY + h * 0.16);
      c2d.lineTo(topX, topY);
      c2d.stroke();

      c2d.strokeStyle = 'rgba(14, 14, 18, 0.42)';
      c2d.lineWidth = 0.95;
      c2d.beginPath();
      c2d.moveTo(cx - halfW, baseY);
      c2d.lineTo(lShoulderX, lShoulderY);
      c2d.lineTo(topX, topY);
      c2d.lineTo(rShoulderX, rShoulderY);
      c2d.lineTo(cx + halfW, baseY);
      c2d.stroke();
      c2d.restore();
    }

    function drawPainterlyTree(c2d, x, y, scale, treeKind, toneRand) {
      c2d.save();
      c2d.translate(x, y);
      c2d.scale(scale, scale);

      // М'яка тінь крони на лісовій підстилці
      c2d.fillStyle = 'rgba(8, 14, 8, 0.38)';
      c2d.beginPath();
      c2d.ellipse(2.4, 1.8, 10.2, 4.5, 0, 0, Math.PI * 2);
      c2d.fill();

      if (treeKind === 'pine') {
        c2d.fillStyle = '#382518';
        c2d.fillRect(-1.5, -5.5, 3.0, 7);
        var darkPine = toneRand > 0.5 ? '#152718' : '#182e1d';
        var midPine = toneRand > 0.5 ? '#234225' : '#2a4c2a';
        var litPine = toneRand > 0.72 ? '#527742' : '#3f6336';
        for (var tier = 0; tier < 3; tier++) {
          var ty = -3.8 - tier * 5.4;
          var tw = 9.6 - tier * 2.1;
          var th = 8.8 - tier * 0.8;
          c2d.fillStyle = darkPine;
          c2d.beginPath();
          c2d.moveTo(0, ty - th);
          c2d.lineTo(tw, ty);
          c2d.lineTo(tw * 0.35, ty + 1.1);
          c2d.lineTo(0, ty - 0.5);
          c2d.lineTo(-tw * 0.35, ty + 1.1);
          c2d.lineTo(-tw, ty);
          c2d.closePath();
          c2d.fill();
          c2d.fillStyle = midPine;
          c2d.beginPath();
          c2d.moveTo(0, ty - th);
          c2d.lineTo(tw * 0.22, ty - 0.4);
          c2d.lineTo(-tw * 0.90, ty - 0.2);
          c2d.closePath();
          c2d.fill();
          c2d.fillStyle = litPine;
          c2d.beginPath();
          c2d.moveTo(0, ty - th);
          c2d.lineTo(-tw * 0.14, ty - 1.6);
          c2d.lineTo(-tw * 0.74, ty - 1.2);
          c2d.closePath();
          c2d.fill();
        }
      } else if (treeKind === 'cursed') {
        c2d.fillStyle = '#29212b';
        c2d.fillRect(-1.7, -7.5, 3.4, 8.5);
        c2d.fillStyle = '#182224';
        c2d.beginPath();
        c2d.arc(-3.8, -10.2, 6.4, 0, Math.PI * 2);
        c2d.arc(4.0, -9.6, 6.0, 0, Math.PI * 2);
        c2d.arc(0, -14.8, 6.6, 0, Math.PI * 2);
        c2d.fill();
        c2d.fillStyle = '#2d403d';
        c2d.beginPath();
        c2d.arc(-2.6, -14.2, 4.8, 0, Math.PI * 2);
        c2d.arc(1.5, -13.0, 3.8, 0, Math.PI * 2);
        c2d.fill();
        c2d.fillStyle = '#48605b';
        c2d.beginPath();
        c2d.arc(-3.2, -16.2, 2.7, 0, Math.PI * 2);
        c2d.fill();
      } else {
        c2d.fillStyle = '#472f1c';
        c2d.fillRect(-1.8, -7.5, 3.6, 8.5);
        var isGoldAccent = toneRand > 0.84;
        var isBirchHint = !isGoldAccent && toneRand < 0.14;
        var shdOak = isGoldAccent ? '#4f3816' : (isBirchHint ? '#263a1e' : '#182e17');
        var midOak = isGoldAccent ? '#856224' : (isBirchHint ? '#486b30' : (toneRand > 0.45 ? '#2e5124' : '#395d28'));
        var litOak = isGoldAccent ? '#b68d3a' : (isBirchHint ? '#789648' : '#5e843e');

        c2d.fillStyle = shdOak;
        c2d.beginPath();
        c2d.arc(3.8, -9.0, 6.6, 0, Math.PI * 2);
        c2d.arc(-4.2, -9.4, 6.2, 0, Math.PI * 2);
        c2d.arc(0.4, -14.4, 7.2, 0, Math.PI * 2);
        c2d.fill();

        c2d.fillStyle = midOak;
        c2d.beginPath();
        c2d.arc(-3.4, -10.8, 5.6, 0, Math.PI * 2);
        c2d.arc(2.0, -11.4, 5.5, 0, Math.PI * 2);
        c2d.arc(-0.9, -15.2, 6.1, 0, Math.PI * 2);
        c2d.fill();

        c2d.fillStyle = litOak;
        c2d.beginPath();
        c2d.arc(-3.5, -14.8, 3.7, 0, Math.PI * 2);
        c2d.arc(-0.5, -17.0, 3.4, 0, Math.PI * 2);
        c2d.arc(1.2, -14.4, 2.3, 0, Math.PI * 2);
        c2d.fill();
      }
      c2d.restore();
    }

    // 2a-pre. Базове безшовне полотно суші (коли не підключено PNG-текстуру трави) — ДО накладання органічних підстилок!
    if (!mapGrassImg) {
      for (var lyb = 0; lyb < tilesH; lyb++) {
        var wyb = startY + lyb;
        for (var lxb = 0; lxb < tilesW; lxb++) {
          var wxb = startX + lxb;
          var tIdb = DG.World.getTile(world, wxb, wyb);
          if (tIdb === 'OCEAN' || tIdb === 'WATER') continue;
          var tInfob = DG.Data.TERRAIN[tIdb] || DG.Data.TERRAIN.PLAINS;
          var pxb = lxb * ts;
          var pyb = lyb * ts;
          var hTileb = hash2d(wxb, wyb, 23);
          var smoothWave = Math.sin(wxb * 0.24 + wyb * 0.17) * Math.cos(wxb * 0.13 - wyb * 0.27);
          var smoothJitter = smoothWave * 0.055;
          var baseCol = (tIdb === 'FOREST' || tIdb === 'MOUNTAIN') ? DG.Data.TERRAIN.PLAINS.color : tInfob.color;
          var accCol = (tIdb === 'FOREST' || tIdb === 'MOUNTAIN') ? DG.Data.TERRAIN.PLAINS.accent : tInfob.accent;
          ctx.fillStyle = smoothJitter > 0
            ? DG.Utils.lerpColor(baseCol, accCol, smoothJitter * 1.8)
            : DG.Utils.lerpColor(baseCol, '#0e110d', -smoothJitter * 1.8);
          ctx.fillRect(pxb - 0.5, pyb - 0.5, ts + 1.2, ts + 1.2);
          if (tIdb === 'PLAINS' && hTileb > 0.68) {
            var mgp = ctx.createRadialGradient(pxb + ts * 0.5, pyb + ts * 0.5, 2, pxb + ts * 0.5, pyb + ts * 0.5, ts * 1.15);
            mgp.addColorStop(0, hTileb > 0.84 ? 'rgba(98, 114, 62, 0.16)' : 'rgba(34, 46, 26, 0.15)');
            mgp.addColorStop(1, 'rgba(34, 46, 26, 0)');
            ctx.fillStyle = mgp;
            ctx.fillRect(pxb - ts * 0.6, pyb - ts * 0.6, ts * 2.2, ts * 2.2);
          }
        }
      }
    }

    // 2a. М'які органічні підстилки лісів, передгір'їв та пагорбів (жодних жорстких квадратних меж!)
    for (var lyg = -1; lyg <= tilesH; lyg++) {
      var wyg = startY + lyg;
      if (wyg < 0 || wyg >= world.height) continue;
      for (var lxg = -1; lxg <= tilesW; lxg++) {
        var wxg = startX + lxg;
        if (wxg < 0 || wxg >= world.width) continue;
        var tIdg = DG.World.getTile(world, wxg, wyg);
        var pxg = lxg * ts;
        var pyg = lyg * ts;
        var hBase = hash2d(wxg, wyg, 11);

        if (tIdg === 'FOREST') {
          var fg = ctx.createRadialGradient(pxg + ts * 0.5, pyg + ts * 0.5, ts * 0.14, pxg + ts * 0.5, pyg + ts * 0.5, ts * 0.96);
          fg.addColorStop(0, 'rgba(20, 36, 17, 0.54)');
          fg.addColorStop(0.65, 'rgba(24, 40, 19, 0.28)');
          fg.addColorStop(1, 'rgba(24, 40, 19, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(pxg - ts * 0.5, pyg - ts * 0.5, ts * 2, ts * 2);
        } else if (tIdg === 'MOUNTAIN') {
          var mg = ctx.createRadialGradient(pxg + ts * 0.5, pyg + ts * 0.55, ts * 0.18, pxg + ts * 0.5, pyg + ts * 0.55, ts * 1.08);
          mg.addColorStop(0, 'rgba(34, 32, 36, 0.66)');
          mg.addColorStop(0.6, 'rgba(42, 39, 40, 0.34)');
          mg.addColorStop(1, 'rgba(42, 39, 40, 0)');
          ctx.fillStyle = mg;
          ctx.fillRect(pxg - ts * 0.6, pyg - ts * 0.6, ts * 2.2, ts * 2.2);
        } else if (tIdg === 'HILLS' && hBase > 0.36) {
          var hx = pxg + ts * (0.35 + hBase * 0.3);
          var hy = pyg + ts * (0.55 + hash2d(wxg, wyg, 17) * 0.25);
          var hr = ts * (0.58 + hBase * 0.36);
          ctx.fillStyle = 'rgba(28, 30, 18, 0.24)';
          ctx.beginPath();
          ctx.ellipse(hx + 3, hy + 4, hr, hr * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(136, 132, 92, 0.26)';
          ctx.beginPath();
          ctx.ellipse(hx, hy, hr * 0.88, hr * 0.38, 0, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(204, 196, 152, 0.18)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(hx, hy + 2, hr * 0.72, Math.PI * 1.15, Math.PI * 1.82);
          ctx.stroke();
        }
      }
    }

    // 2b. Вода, болота, луки, тракти та мости
    for (var ly = 0; ly < tilesH; ly++) {
      var wy = startY + ly;
      for (var lx = 0; lx < tilesW; lx++) {
        var wx = startX + lx;
        var tId = DG.World.getTile(world, wx, wy);
        var tInfo = DG.Data.TERRAIN[tId] || DG.Data.TERRAIN.PLAINS;
        var px = lx * ts;
        var py = ly * ts;
        var hTile = hash2d(wx, wy, 23);

        if (tId === 'OCEAN' || tId === 'WATER') {
          var wJitter = (Math.sin(wx * 0.35 + wy * 0.22) * 0.5 + (hTile - 0.5) * 0.35) * 0.08;
          ctx.fillStyle = wJitter > 0
            ? DG.Utils.lerpColor(tInfo.color, tInfo.accent, wJitter * 2)
            : DG.Utils.lerpColor(tInfo.color, '#080c13', -wJitter * 2);
          ctx.fillRect(px - 0.5, py - 0.5, ts + 1.2, ts + 1.2);

          var nLand = DG.World.getTile(world, wx, wy - 1);
          var sLand = DG.World.getTile(world, wx, wy + 1);
          var wLand = DG.World.getTile(world, wx - 1, wy);
          var eLand = DG.World.getTile(world, wx + 1, wy);
          var isNLand = nLand && nLand !== 'OCEAN' && nLand !== 'WATER';
          var isSLand = sLand && sLand !== 'OCEAN' && sLand !== 'WATER';
          var isWLand = wLand && wLand !== 'OCEAN' && wLand !== 'WATER';
          var isELand = eLand && eLand !== 'OCEAN' && eLand !== 'WATER';
          var touchesLand = isNLand || isSLand || isWLand || isELand;

          if (touchesLand) {
            ctx.fillStyle = tId === 'OCEAN' ? 'rgba(66, 114, 140, 0.36)' : 'rgba(84, 134, 158, 0.34)';
            ctx.fillRect(px, py, ts + 0.5, ts + 0.5);

            // М'який піщано-гальковий берег та прибійна лінія уздовж країв суші (згладжує сходинки!)
            var bankColor = tId === 'OCEAN' ? 'rgba(164, 146, 108, 0.55)' : 'rgba(98, 92, 62, 0.62)';
            var foamColor = tId === 'OCEAN' ? 'rgba(184, 218, 232, 0.28)' : 'rgba(164, 202, 222, 0.24)';
            ctx.fillStyle = bankColor;
            if (isNLand) ctx.fillRect(px, py, ts, 4.5);
            if (isSLand) ctx.fillRect(px, py + ts - 4.5, ts, 4.5);
            if (isWLand) ctx.fillRect(px, py, 4.5, ts);
            if (isELand) ctx.fillRect(px + ts - 4.5, py, 4.5, ts);

            // Закруглені кути суші при діагональному березі річки/моря
            var landFill = '#4b4d34';
            ctx.fillStyle = landFill;
            var rCorner = ts * 0.42;
            if (isNLand && isWLand) {
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + rCorner, py); ctx.quadraticCurveTo(px + 2, py + 2, px, py + rCorner); ctx.closePath(); ctx.fill();
            }
            if (isNLand && isELand) {
              ctx.beginPath(); ctx.moveTo(px + ts, py); ctx.lineTo(px + ts - rCorner, py); ctx.quadraticCurveTo(px + ts - 2, py + 2, px + ts, py + rCorner); ctx.closePath(); ctx.fill();
            }
            if (isSLand && isWLand) {
              ctx.beginPath(); ctx.moveTo(px, py + ts); ctx.lineTo(px + rCorner, py + ts); ctx.quadraticCurveTo(px + 2, py + ts - 2, px, py + ts - rCorner); ctx.closePath(); ctx.fill();
            }
            if (isSLand && isELand) {
              ctx.beginPath(); ctx.moveTo(px + ts, py + ts); ctx.lineTo(px + ts - rCorner, py + ts); ctx.quadraticCurveTo(px + ts - 2, py + ts - 2, px + ts, py + ts - rCorner); ctx.closePath(); ctx.fill();
            }

            ctx.fillStyle = foamColor;
            if (isNLand) ctx.fillRect(px + 2, py + 4.5, ts - 4, 1.5);
            if (isSLand) ctx.fillRect(px + 2, py + ts - 6, ts - 4, 1.5);
            if (isWLand) ctx.fillRect(px + 4.5, py + 2, 1.5, ts - 4);
            if (isELand) ctx.fillRect(px + ts - 6, py + 2, 1.5, ts - 4);
          }
        }

        if (tId === 'OCEAN') {
          if (hTile < 0.28) {
            ctx.strokeStyle = 'rgba(130, 178, 212, 0.12)';
            ctx.lineWidth = 1.2;
            var wyWave = py + 11 + Math.floor(hTile * 14);
            ctx.beginPath();
            ctx.moveTo(px + 4, wyWave);
            ctx.quadraticCurveTo(px + ts * 0.5, wyWave - 2.2, px + ts - 4, wyWave);
            ctx.stroke();
          }
        } else if (tId === 'WATER') {
          ctx.strokeStyle = 'rgba(148, 190, 216, 0.22)';
          ctx.lineWidth = 1.2;
          var rxW = px + 3 + hTile * 8;
          var ryW = py + 8 + hash2d(wx, wy, 29) * 14;
          ctx.beginPath();
          ctx.moveTo(rxW, ryW);
          ctx.quadraticCurveTo(rxW + 6, ryW - 1.8, rxW + 12, ryW);
          ctx.stroke();
        } else if (tId === 'SWAMP') {
          ctx.fillStyle = 'rgba(20, 36, 26, 0.66)';
          ctx.beginPath();
          ctx.ellipse(px + ts * (0.42 + hTile * 0.16), py + ts * 0.56, 12.5, 6.8, (hTile - 0.5) * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(68, 108, 86, 0.25)';
          ctx.beginPath();
          ctx.ellipse(px + ts * 0.48, py + ts * 0.52, 7.5, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(92, 114, 62, 0.65)';
          ctx.lineWidth = 1.1;
          for (var rd = 0; rd < 3; rd++) {
            var rdx = px + 6 + hash2d(wx, wy, 31 + rd) * 20;
            var rdy = py + 12 + hash2d(wx, wy, 41 + rd) * 12;
            ctx.beginPath();
            ctx.moveTo(rdx, rdy);
            ctx.lineTo(rdx + (rd - 1) * 1.4, rdy - 6.5);
            ctx.stroke();
          }
        } else if (tId === 'PLAINS' && hTile > 0.70) {
          ctx.strokeStyle = 'rgba(164, 174, 108, 0.28)';
          ctx.lineWidth = 1;
          var gx = px + 6 + hash2d(wx, wy, 53) * 18;
          var gy = py + 10 + hash2d(wx, wy, 59) * 14;
          ctx.beginPath();
          ctx.moveTo(gx, gy); ctx.lineTo(gx - 2, gy - 4.5);
          ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 5);
          ctx.stroke();
          if (hTile > 0.90) {
            ctx.fillStyle = 'rgba(214, 188, 106, 0.34)';
            ctx.beginPath();
            ctx.arc(gx + 1.5, gy - 4.5, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tId === 'ROAD' || tId === 'STONE_ROAD') {
          var isRdConn = function (tx, ty) {
            var rt = DG.World.getTile(world, tx, ty);
            return rt === 'ROAD' || rt === 'STONE_ROAD' || rt === 'BRIDGE';
          };
          var cN = isRdConn(wx, wy - 1);
          var cS = isRdConn(wx, wy + 1);
          var cW = isRdConn(wx - 1, wy);
          var cE = isRdConn(wx + 1, wy);
          var mcx = px + ts * 0.5;
          var mcy = py + ts * 0.5;
          var isStone = tId === 'STONE_ROAD';

          // Органічна округла дорога з м'якою узбічною кромкою (без «майнкрафт-квадратів»)
          var drawRoadSpine = function (strokeStyle, lineWidth) {
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = lineWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            var anyConn = false;
            if (cN) { ctx.moveTo(mcx, mcy); ctx.lineTo(mcx, py); anyConn = true; }
            if (cS) { ctx.moveTo(mcx, mcy); ctx.lineTo(mcx, py + ts); anyConn = true; }
            if (cW) { ctx.moveTo(mcx, mcy); ctx.lineTo(px, mcy); anyConn = true; }
            if (cE) { ctx.moveTo(mcx, mcy); ctx.lineTo(px + ts, mcy); anyConn = true; }
            if (!anyConn) { ctx.moveTo(mcx - 0.5, mcy); ctx.lineTo(mcx + 0.5, mcy); }
            ctx.stroke();
          };

          ctx.save();
          if (isStone) {
            drawRoadSpine('rgba(36, 33, 27, 0.72)', 18);
            drawRoadSpine('#6e685d', 14);
            drawRoadSpine('#8a8376', 10.5);

            // Нерегулярні тесані кам'яні плити бруківки з мохом у швах
            for (var st = 0; st < 4; st++) {
              var sOffX = (hash2d(wx, wy, 301 + st * 3) - 0.5) * 9.5;
              var sOffY = (hash2d(wx, wy, 307 + st * 3) - 0.5) * 9.5;
              var sw = 4.2 + hash2d(wx, wy, 311 + st) * 2.4;
              var sh = 3.2 + hash2d(wx, wy, 317 + st) * 2.0;
              ctx.fillStyle = st % 2 === 0 ? 'rgba(182, 174, 158, 0.52)' : 'rgba(148, 142, 130, 0.48)';
              ctx.beginPath();
              ctx.ellipse(mcx + sOffX, mcy + sOffY, sw * 0.55, sh * 0.55, (hash2d(wx, wy, 331 + st) - 0.5) * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            drawRoadSpine('rgba(46, 35, 22, 0.55)', 15.5);
            drawRoadSpine('#8f744c', 11.5);
            drawRoadSpine('#ad9062', 7.5);
            // Тонкі сліди возів
            drawRoadSpine('rgba(76, 56, 34, 0.28)', 2.4);
          }
          ctx.restore();
        } else if (tId === 'BRIDGE') {
          // Спочатку вода під мостом, щоб зливалася з річкою
          ctx.fillStyle = '#1b2d3b';
          ctx.fillRect(px, py, ts, ts);
          ctx.fillStyle = 'rgba(72, 118, 148, 0.28)';
          ctx.fillRect(px + 2, py + ((wx * 7 + wy * 5) % (ts - 6)) + 2, 10, 2);

          var isRoadConn = function (tx, ty) {
            var rt = DG.World.getTile(world, tx, ty);
            return rt === 'ROAD' || rt === 'STONE_ROAD' || rt === 'BRIDGE';
          };
          var isBridgeTile = function (tx, ty) {
            return DG.World.getTile(world, tx, ty) === 'BRIDGE';
          };
          var isWaterTile = function (tx, ty) {
            var rt = DG.World.getTile(world, tx, ty);
            return rt === 'RIVER' || rt === 'OCEAN';
          };
          var bN = isRoadConn(wx, wy - 1);
          var bS = isRoadConn(wx, wy + 1);
          var bW = isRoadConn(wx - 1, wy);
          var bE = isRoadConn(wx + 1, wy);
          var brN = isBridgeTile(wx, wy - 1);
          var brS = isBridgeTile(wx, wy + 1);
          var brW = isBridgeTile(wx - 1, wy);
          var brE = isBridgeTile(wx + 1, wy);

          var vertScore = (bN ? 2 : 0) + (bS ? 2 : 0) + (isWaterTile(wx - 1, wy) ? 1 : 0) + (isWaterTile(wx + 1, wy) ? 1 : 0);
          var horizScore = (bW ? 2 : 0) + (bE ? 2 : 0) + (isWaterTile(wx, wy - 1) ? 1 : 0) + (isWaterTile(wx, wy + 1) ? 1 : 0);
          var isHoriz = horizScore > vertScore;

          if (!isHoriz) {
            // Тінь мосту на воді
            ctx.fillStyle = 'rgba(7, 13, 20, 0.48)';
            ctx.fillRect(px + ts - 4, py, 4, ts);
            // Кам'яні опори-бики у воді по центру прольоту
            ctx.fillStyle = '#4e4b45';
            ctx.fillRect(px + 1, py + Math.floor(ts * 0.36), ts - 2, 7);
            ctx.fillStyle = '#7c766b';
            ctx.fillRect(px + 2, py + Math.floor(ts * 0.36), ts - 4, 2);
            // Зовнішній кам'яний парапет (лівий і правий борт)
            ctx.fillStyle = '#26221e';
            ctx.fillRect(px + 3, py, ts - 6, ts);
            ctx.fillStyle = '#736c60';
            ctx.fillRect(px + 4, py, 3, ts);
            ctx.fillRect(px + ts - 7, py, 3, ts);
            ctx.fillStyle = '#9c9486';
            ctx.fillRect(px + 4, py, 1, ts);
            ctx.fillRect(px + ts - 7, py, 1, ts);
            // Суцільний дерев'яний настил
            ctx.fillStyle = '#8b653e';
            ctx.fillRect(px + 7, py, ts - 14, ts);
            ctx.fillStyle = 'rgba(176, 144, 98, 0.25)';
            ctx.fillRect(px + 11, py, ts - 22, ts);
            // Поперечні дошки настилу
            ctx.fillStyle = 'rgba(42, 26, 14, 0.56)';
            for (var pv = 2; pv < ts; pv += 4) {
              ctx.fillRect(px + 7, py + pv, ts - 14, 1);
            }
            // Кам'яні берегові устої на кінцях мосту
            if (!brN) {
              ctx.fillStyle = '#5c564c';
              ctx.fillRect(px + 2, py, ts - 4, 4);
              ctx.fillStyle = '#9b9384';
              ctx.fillRect(px + 3, py, 4, 4);
              ctx.fillRect(px + ts - 7, py, 4, 4);
            }
            if (!brS) {
              ctx.fillStyle = '#5c564c';
              ctx.fillRect(px + 2, py + ts - 4, ts - 4, 4);
              ctx.fillStyle = '#9b9384';
              ctx.fillRect(px + 3, py + ts - 4, 4, 4);
              ctx.fillRect(px + ts - 7, py + ts - 4, 4, 4);
            }
          } else {
            // Тінь мосту на воді (горизонтальний)
            ctx.fillStyle = 'rgba(7, 13, 20, 0.48)';
            ctx.fillRect(px, py + ts - 4, ts, 4);
            // Кам'яні опори-бики у воді
            ctx.fillStyle = '#4e4b45';
            ctx.fillRect(px + Math.floor(ts * 0.36), py + 1, 7, ts - 2);
            ctx.fillStyle = '#7c766b';
            ctx.fillRect(px + Math.floor(ts * 0.36), py + 2, 2, ts - 4);
            // Кам'яні борти (верхній і нижній парапет)
            ctx.fillStyle = '#26221e';
            ctx.fillRect(px, py + 3, ts, ts - 6);
            ctx.fillStyle = '#736c60';
            ctx.fillRect(px, py + 4, ts, 3);
            ctx.fillRect(px, py + ts - 7, ts, 3);
            ctx.fillStyle = '#9c9486';
            ctx.fillRect(px, py + 4, ts, 1);
            ctx.fillRect(px, py + ts - 7, ts, 1);
            // Суцільний дерев'яний настил
            ctx.fillStyle = '#8b653e';
            ctx.fillRect(px, py + 7, ts, ts - 14);
            ctx.fillStyle = 'rgba(176, 144, 98, 0.25)';
            ctx.fillRect(px, py + 11, ts, ts - 22);
            // Поперечні дошки
            ctx.fillStyle = 'rgba(42, 26, 14, 0.56)';
            for (var ph = 2; ph < ts; ph += 4) {
              ctx.fillRect(px + ph, py + 7, 1, ts - 14);
            }
            // Берегові устої на кінцях
            if (!brW) {
              ctx.fillStyle = '#5c564c';
              ctx.fillRect(px, py + 2, 4, ts - 4);
              ctx.fillStyle = '#9b9384';
              ctx.fillRect(px, py + 3, 4, 4);
              ctx.fillRect(px, py + ts - 7, 4, 4);
            }
            if (!brE) {
              ctx.fillStyle = '#5c564c';
              ctx.fillRect(px + ts - 4, py + 2, 4, ts - 4);
              ctx.fillStyle = '#9b9384';
              ctx.fillRect(px + ts - 4, py + 3, 4, 4);
              ctx.fillRect(px + ts - 4, py + ts - 7, 4, 4);
            }
          }
        }
      }
    }

    // 3. Тонкі кордони володінь та кордон Королівств на фізичній карті
    ctx.save();
    for (var by = 0; by < tilesH; by++) {
      var wy2 = startY + by;
      for (var bx = 0; bx < tilesW; bx++) {
        var wx2 = startX + bx;
        var o1 = DG.World.getOwnerIdx(world, wx2, wy2);
        var k1 = DG.World.getKingdomIdx(world, wx2, wy2);
        if (o1 < 0) continue;

        if (wx2 + 1 < world.width) {
          var oR = DG.World.getOwnerIdx(world, wx2 + 1, wy2);
          var kR = DG.World.getKingdomIdx(world, wx2 + 1, wy2);
          if (oR >= 0 && oR !== o1) {
            var ex = (bx + 1) * ts;
            var ey = by * ts;
            ctx.strokeStyle = kR !== k1 ? '#e2c070' : 'rgba(218, 205, 175, 0.34)';
            ctx.lineWidth = kR !== k1 ? 3.2 : 1.2;
            ctx.setLineDash(kR !== k1 ? [] : [4, 4]);
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(ex, ey + ts);
            ctx.stroke();
          }
        }
        if (wy2 + 1 < world.height) {
          var oB = DG.World.getOwnerIdx(world, wx2, wy2 + 1);
          var kB = DG.World.getKingdomIdx(world, wx2, wy2 + 1);
          if (oB >= 0 && oB !== o1) {
            var bx1 = bx * ts;
            var by1 = (by + 1) * ts;
            ctx.strokeStyle = kB !== k1 ? '#e2c070' : 'rgba(218, 205, 175, 0.34)';
            ctx.lineWidth = kB !== k1 ? 3.2 : 1.2;
            ctx.setLineDash(kB !== k1 ? [] : [4, 4]);
            ctx.beginPath();
            ctx.moveTo(bx1, by1);
            ctx.lineTo(bx1 + ts, by1);
            ctx.stroke();
          }
        }
      }
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 4. Живописні багатомасштабні гірські хребти та багатошарові ліси (Y-відсортовані, без сіткового штампування!)
    var landscapeFeatures = [];
    for (var ly3 = -2; ly3 <= tilesH + 2; ly3++) {
      var wy3 = startY + ly3;
      if (wy3 < 0 || wy3 >= world.height) continue;
      for (var lx3 = -2; lx3 <= tilesW + 2; lx3++) {
        var wx3 = startX + lx3;
        if (wx3 < 0 || wx3 >= world.width) continue;
        var tid = DG.World.getTile(world, wx3, wy3);
        var ox = lx3 * ts;
        var oy = ly3 * ts;

        if (tid === 'MOUNTAIN') {
          var mCount = 0;
          for (var dmy = -1; dmy <= 1; dmy++) {
            for (var dmx = -1; dmx <= 1; dmx++) {
              if (dmx === 0 && dmy === 0) continue;
              if (DG.World.getTile(world, wx3 + dmx, wy3 + dmy) === 'MOUNTAIN') mCount++;
            }
          }
          var hM1 = hash2d(wx3, wy3, 101);
          var hM2 = hash2d(wx3, wy3, 107);
          var hM3 = hash2d(wx3, wy3, 113);
          var isCursedMtn = wx3 > world.width * 0.72 && wy3 > world.height * 0.30;
          var isSnowMtn = wy3 < world.height * 0.45 && !isCursedMtn;

          var spawnChance = mCount >= 6 ? 0.46 : (mCount >= 3 ? 0.62 : 0.78);
          if (hM1 < spawnChance) {
            var isGrand = mCount >= 6 && hM2 > 0.34;
            var pw = isGrand ? (64 + hM3 * 42) : (mCount >= 3 ? (44 + hM3 * 30) : (28 + hM3 * 22));
            var ph = isGrand ? (54 + hM2 * 40) : (mCount >= 3 ? (36 + hM2 * 28) : (20 + hM2 * 18));
            var mx = ox + ts * 0.5 + (hash2d(wx3, wy3, 127) - 0.5) * 26;
            var my = oy + ts * 0.78 + (hash2d(wx3, wy3, 131) - 0.5) * 20;
            landscapeFeatures.push({
              kind: 'mountain',
              sortY: my,
              x: mx,
              y: my,
              w: pw,
              h: ph,
              hSeed: hM2,
              isSnow: isSnowMtn,
              isCursed: isCursedMtn
            });
          } else if (mCount < 5 && hM2 > 0.55) {
            var rx0 = ox + ts * 0.5 + (hM3 - 0.5) * 22;
            var ry0 = oy + ts * 0.65 + (hM2 - 0.5) * 16;
            landscapeFeatures.push({
              kind: 'boulder',
              sortY: ry0,
              x: rx0,
              y: ry0,
              r: 4 + hM3 * 5,
              isCursed: isCursedMtn
            });
          }
        } else if (tid === 'FOREST') {
          var isCursedWood = wx3 > world.width * 0.74;
          var isNorthPine = wy3 < world.height * 0.48;
          var groveWave = Math.sin(wx3 * 0.45 + wy3 * 0.32) * 0.5 + 0.5;
          var treeCount = groveWave > 0.25 ? (2 + Math.floor(hash2d(wx3, wy3, 211) * 3)) : 1;
          for (var ti = 0; ti < treeCount; ti++) {
            var txOff = (hash2d(wx3, wy3, 223 + ti * 7) - 0.5) * 30;
            var tyOff = (hash2d(wx3, wy3, 229 + ti * 7) - 0.5) * 28;
            var tScale = 0.74 + hash2d(wx3, wy3, 233 + ti * 7) * 0.68;
            var tTone = hash2d(wx3, wy3, 241 + ti * 7);
            var tKind = isCursedWood ? 'cursed' : (isNorthPine ? (tTone > 0.84 ? 'oak' : 'pine') : (tTone > 0.80 ? 'pine' : 'oak'));
            var ftx = ox + ts * 0.5 + txOff;
            var fty = oy + ts * 0.64 + tyOff;
            landscapeFeatures.push({
              kind: 'tree',
              sortY: fty,
              x: ftx,
              y: fty,
              scale: tScale,
              treeKind: tKind,
              tone: tTone
            });
          }
        }
      }
    }

    landscapeFeatures.sort(function (a, b) { return a.sortY - b.sortY; });
    for (var fi = 0; fi < landscapeFeatures.length; fi++) {
      var feat = landscapeFeatures[fi];
      if (feat.kind === 'mountain') {
        drawPainterlyMountainPeak(ctx, feat.x, feat.y, feat.w, feat.h, feat.hSeed, feat.isSnow, feat.isCursed);
      } else if (feat.kind === 'boulder') {
        ctx.save();
        ctx.fillStyle = feat.isCursed ? '#3d3345' : '#65605b';
        ctx.beginPath();
        ctx.ellipse(feat.x, feat.y, feat.r, feat.r * 0.62, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = feat.isCursed ? '#5b4d66' : '#8b857b';
        ctx.beginPath();
        ctx.ellipse(feat.x - feat.r * 0.22, feat.y - feat.r * 0.16, feat.r * 0.45, feat.r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (feat.kind === 'tree') {
        drawPainterlyTree(ctx, feat.x, feat.y, feat.scale, feat.treeKind, feat.tone);
      }
    }

    chunkCache[key] = c;
    chunkOrder.push(key);
    if (chunkOrder.length > MAX_CACHED_CHUNKS) {
      var oldest = chunkOrder.shift();
      delete chunkCache[oldest];
    }
    return c;
  }

  function buildPoliticalBuffer(world, seed, houses, kingdoms) {
    var key = 'pol2_' + seed + '_' + (world.ownerStr ? world.ownerStr.length : 0) + '_' + houses.map(function (h) { return h.heraldry.primary + (h.kingdomIndex || 0); }).join('');
    if (politicalCanvas && politicalKey === key) return politicalCanvas;

    var scale = 5;
    if (!politicalCanvas) {
      politicalCanvas = document.createElement('canvas');
    }
    politicalCanvas.width = world.width * scale;
    politicalCanvas.height = world.height * scale;
    politicalKey = key;

    var ctx = politicalCanvas.getContext('2d');
    ctx.fillStyle = '#0c151e';
    ctx.fillRect(0, 0, politicalCanvas.width, politicalCanvas.height);

    // Єдина колірна родина для кожного Королівства:
    // Північ = королівський синьо-сталевий спектр (васали — гармонійні холодні відтінки);
    // Південь = імперський багряно-бордовий спектр (васали — гармонійні теплі відтінки);
    // Незалежний Дім гравця = шляхетне золото-бронза.
    var northShades = ['#234b7a', '#2c5373', '#2f456e', '#24596b', '#354b76', '#214063'];
    var southShades = ['#872724', '#7a3328', '#8c3c27', '#6f2331', '#85442b', '#6d2b24'];
    var nCnt = 0;
    var sCnt = 0;

    var domainColors = houses.map(function (h) {
      if (h.isPlayer) {
        return DG.Utils.lerpColor(h.heraldry.primary || '#8c6928', '#7d5f24', 0.45);
      }
      var kPalette = h.kingdomIndex === 0 ? northShades : southShades;
      var shade = h.isKing ? kPalette[0] : kPalette[1 + ((h.kingdomIndex === 0 ? nCnt++ : sCnt++) % (kPalette.length - 1))];
      var blended = DG.Utils.lerpColor(shade, (h.heraldry && h.heraldry.primary) || shade, 0.24);
      return DG.Utils.lerpColor(blended, '#141318', h.isKing ? 0.12 : 0.20);
    });

    // 1. Берегова мілина, хвилі та заливка земель Королівств і васальних Домів
    for (var y = 0; y < world.height; y++) {
      for (var x = 0; x < world.width; x++) {
        var oIdx = DG.World.getOwnerIdx(world, x, y);
        var tId = DG.World.getTile(world, x, y);
        if (tId === 'OCEAN' || tId === 'WATER') {
          var tN = DG.World.getTile(world, x, y - 1);
          var tS = DG.World.getTile(world, x, y + 1);
          var tW = DG.World.getTile(world, x - 1, y);
          var tE = DG.World.getTile(world, x + 1, y);
          var nearCoast = (tN && tN !== 'OCEAN' && tN !== 'WATER') ||
            (tS && tS !== 'OCEAN' && tS !== 'WATER') ||
            (tW && tW !== 'OCEAN' && tW !== 'WATER') ||
            (tE && tE !== 'OCEAN' && tE !== 'WATER');
          if (nearCoast) {
            ctx.fillStyle = '#183247';
            ctx.fillRect(x * scale, y * scale, scale, scale);
          } else if (tId === 'WATER') {
            ctx.fillStyle = '#162c40';
            ctx.fillRect(x * scale, y * scale, scale, scale);
          } else if (((x * 13 + y * 29) % 19) === 0) {
            ctx.fillStyle = 'rgba(130, 175, 210, 0.08)';
            ctx.fillRect(x * scale, y * scale + 2, scale, 1);
          }
          continue;
        }
        if (oIdx < 0 || !domainColors[oIdx]) continue;

        var baseCol = domainColors[oIdx];
        if (tId === 'STONE_ROAD' || tId === 'BRIDGE') {
          ctx.fillStyle = DG.Utils.lerpColor(baseCol, '#cbb68a', 0.28);
        } else if (tId === 'MOUNTAIN') {
          ctx.fillStyle = DG.Utils.lerpColor(baseCol, '#111015', 0.34);
        } else if (tId === 'FOREST') {
          ctx.fillStyle = DG.Utils.lerpColor(baseCol, '#101d13', 0.16);
        } else {
          ctx.fillStyle = baseCol;
        }
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    // 1b. Пергаментний шар середньовічного атласу поверх карти
    var parchImg = DG.Assets ? DG.Assets.getImage('map_parchment') : null;
    if (parchImg) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.globalCompositeOperation = 'overlay';
      var pTile = 320;
      for (var py = 0; py < politicalCanvas.height; py += pTile) {
        for (var px = 0; px < politicalCanvas.width; px += pTile) {
          ctx.drawImage(parchImg, px, py, pTile, pTile);
        }
      }
      ctx.restore();
    }

    // 1c. Делікатні вертикальні розділові лінії макрорегіонів (Західне Прикордоння < 30%, Східний Тракт > 70%)
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 206, 146, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 7]);
    var westLineX = Math.round(world.width * 0.30 * scale);
    var eastLineX = Math.round(world.width * 0.70 * scale);
    ctx.beginPath();
    ctx.moveTo(westLineX, 18); ctx.lineTo(westLineX, politicalCanvas.height - 18);
    ctx.moveTo(eastLineX, 18); ctx.lineTo(eastLineX, politicalCanvas.height - 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Прохід А: Берегова лінія та тонкі внутрішні межі васальних Домів
    var kingdomBorderSegs = [];
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var by = 0; by < world.height; by++) {
      for (var bx = 0; bx < world.width; bx++) {
        var o1 = DG.World.getOwnerIdx(world, bx, by);
        var k1 = DG.World.getKingdomIdx(world, bx, by);
        var curT = DG.World.getTile(world, bx, by);
        var curLand = curT !== 'OCEAN' && curT !== 'WATER';
        if (o1 < 0 && !curLand) continue;

        if (bx + 1 < world.width) {
          var oR = DG.World.getOwnerIdx(world, bx + 1, by);
          var kR = DG.World.getKingdomIdx(world, bx + 1, by);
          var rt = DG.World.getTile(world, bx + 1, by);
          var rLand = rt !== 'OCEAN' && rt !== 'WATER';
          if (curLand !== rLand) {
            ctx.strokeStyle = 'rgba(222, 204, 162, 0.36)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo((bx + 1) * scale, by * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          } else if (o1 >= 0 && oR !== o1) {
            if (oR < 0 || kR !== k1) {
              kingdomBorderSegs.push([(bx + 1) * scale, by * scale, (bx + 1) * scale, (by + 1) * scale]);
            } else {
              ctx.strokeStyle = 'rgba(18, 16, 22, 0.58)';
              ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.moveTo((bx + 1) * scale, by * scale);
              ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
              ctx.stroke();
            }
          }
        }
        if (by + 1 < world.height) {
          var oB = DG.World.getOwnerIdx(world, bx, by + 1);
          var kB = DG.World.getKingdomIdx(world, bx, by + 1);
          var bt = DG.World.getTile(world, bx, by + 1);
          var bLand = bt !== 'OCEAN' && bt !== 'WATER';
          if (curLand !== bLand) {
            ctx.strokeStyle = 'rgba(222, 204, 162, 0.36)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(bx * scale, (by + 1) * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          } else if (o1 >= 0 && oB !== o1) {
            if (oB < 0 || kB !== k1) {
              kingdomBorderSegs.push([bx * scale, (by + 1) * scale, (bx + 1) * scale, (by + 1) * scale]);
            } else {
              ctx.strokeStyle = 'rgba(18, 16, 22, 0.58)';
              ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.moveTo(bx * scale, (by + 1) * scale);
              ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
              ctx.stroke();
            }
          }
        }
      }
    }

    // 3. Прохід Б: Чіткий подвійний державний кордон між двома Королівствами (темна підкладка + золото)
    if (kingdomBorderSegs.length) {
      ctx.strokeStyle = 'rgba(12, 10, 14, 0.88)';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      for (var s1 = 0; s1 < kingdomBorderSegs.length; s1++) {
        var seg1 = kingdomBorderSegs[s1];
        ctx.moveTo(seg1[0], seg1[1]);
        ctx.lineTo(seg1[2], seg1[3]);
      }
      ctx.stroke();

      ctx.strokeStyle = '#f2d07b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (var s2 = 0; s2 < kingdomBorderSegs.length; s2++) {
        var seg2 = kingdomBorderSegs[s2];
        ctx.moveTo(seg2[0], seg2[1]);
        ctx.lineTo(seg2[2], seg2[3]);
      }
      ctx.stroke();
    }

    // 4. Картографічна роза вітрів у морському куті атласу
    var roseX = Math.round(politicalCanvas.width * 0.10);
    var roseY = Math.round(politicalCanvas.height * 0.87);
    var roseR = Math.max(24, Math.round(Math.min(politicalCanvas.width, politicalCanvas.height) * 0.055));
    ctx.save();
    ctx.translate(roseX, roseY);
    ctx.globalAlpha = 0.42;
    ctx.strokeStyle = '#d4b572';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, roseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, roseR * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    // 8 променів компаса
    for (var ri = 0; ri < 8; ri++) {
      var ang = (ri * Math.PI) / 4;
      var len = ri % 2 === 0 ? roseR * 1.05 : roseR * 0.65;
      var wBase = ri % 2 === 0 ? roseR * 0.16 : roseR * 0.10;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = ri === 0 ? '#f0cf7b' : '#b89b60';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(wBase, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a4a2c';
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(-wBase, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.font = 'bold ' + Math.max(9, Math.round(roseR * 0.28)) + 'px Georgia, serif';
    ctx.fillStyle = '#e5c882';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Пн', 0, -roseR * 1.24);
    ctx.fillText('Пд', 0, roseR * 1.24);
    ctx.fillText('Зх', -roseR * 1.28, 0);
    ctx.fillText('Сх', roseR * 1.28, 0);
    ctx.restore();

    ctx.restore();

    return politicalCanvas;
  }

  function drawChimneySmoke(ctx, sx, sy, timeSec, phaseOffset, darkSmoke) {
    ctx.save();
    for (var i = 0; i < 3; i++) {
      var t = ((timeSec * 0.42 + i * 0.33 + (phaseOffset || 0)) % 1);
      var px = sx + Math.sin(t * 5.2 + i) * (2.5 + t * 4);
      var py = sy - t * 18;
      var rad = 2.2 + t * 4.5;
      ctx.fillStyle = darkSmoke
        ? 'rgba(34, 30, 32, ' + ((1 - t) * 0.45).toFixed(2) + ')'
        : 'rgba(218, 212, 200, ' + ((1 - t) * 0.32).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPainterlyCastle(ctx, castle, isCap, color, timeSec) {
    var fallen = Boolean(castle && castle.fallenToCrisis);
    var plagued = Boolean(castle && (castle.plagueDays || 0) > 0);
    var roofMain = fallen ? '#2a2224' : (isCap ? '#3c4d66' : '#5e3c2f');
    var roofLit = fallen ? '#443639' : (isCap ? '#5c7291' : '#855644');
    var stoneLit = fallen ? '#635c5a' : '#a8a092';
    var stoneMid = fallen ? '#474241' : '#7b7469';
    var stoneDark = fallen ? '#292627' : '#4a4642';
    var winGlow = fallen ? '#d64828' : (plagued ? '#7be35e' : '#ffcf6b');

    ctx.save();

    // Кам'яна скеляста тераса-фундамент
    var terrGrad = ctx.createRadialGradient(0, 12, 10, 0, 14, isCap ? 56 : 46);
    terrGrad.addColorStop(0, '#5a5346');
    terrGrad.addColorStop(0.7, '#38342d');
    terrGrad.addColorStop(1, 'rgba(28, 26, 22, 0)');
    ctx.fillStyle = terrGrad;
    ctx.beginPath();
    ctx.ellipse(0, 14, isCap ? 54 : 44, isCap ? 19 : 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Задній шпиль / цитадель (для столиць вища і величніша)
    var keepW = isCap ? 30 : 24;
    var keepH = isCap ? 46 : 36;
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-keepW * 0.5, -keepH, keepW, keepH + 4);
    ctx.fillStyle = stoneLit;
    ctx.fillRect(-keepW * 0.5, -keepH, keepW * 0.48, keepH + 4);
    ctx.fillStyle = stoneDark;
    ctx.fillRect(keepW * 0.12, -keepH, keepW * 0.38, keepH + 4);

    // Зубці цитаделі
    ctx.fillStyle = stoneLit;
    for (var kz = -keepW * 0.5; kz < keepW * 0.5; kz += 6) {
      ctx.fillRect(kz, -keepH - 4, 3.5, 4);
    }

    // Конічний дах донжону
    ctx.fillStyle = roofMain;
    ctx.beginPath();
    ctx.moveTo(-keepW * 0.62, -keepH - 2);
    ctx.lineTo(0, -keepH - (isCap ? 26 : 19));
    ctx.lineTo(keepW * 0.62, -keepH - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = roofLit;
    ctx.beginPath();
    ctx.moveTo(-keepW * 0.62, -keepH - 2);
    ctx.lineTo(0, -keepH - (isCap ? 26 : 19));
    ctx.lineTo(-2, -keepH - 2);
    ctx.closePath();
    ctx.fill();

    // Світяться бійниці-вікна донжону
    ctx.fillStyle = winGlow;
    ctx.fillRect(-5, -keepH + 10, 3, 6);
    ctx.fillRect(3, -keepH + 10, 3, 6);
    if (isCap) {
      ctx.fillRect(-1.5, -keepH + 22, 3, 6);
    }

    // Зовнішні куртинні мури
    var wallW = isCap ? 74 : 58;
    var wallH = 22;
    ctx.fillStyle = stoneMid;
    ctx.fillRect(-wallW * 0.5, -wallH + 12, wallW, wallH);
    ctx.fillStyle = stoneLit;
    ctx.fillRect(-wallW * 0.5, -wallH + 12, wallW * 0.45, wallH);
    ctx.fillStyle = stoneDark;
    ctx.fillRect(wallW * 0.15, -wallH + 12, wallW * 0.35, wallH);
    ctx.strokeStyle = 'rgba(20, 18, 16, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-wallW * 0.5, -wallH + 12, wallW, wallH);

    // Зубці мурів
    ctx.fillStyle = stoneLit;
    for (var wz = -wallW * 0.48; wz < wallW * 0.46; wz += 6.5) {
      ctx.fillRect(wz, -wallH + 8, 3.8, 4.2);
    }

    // Ліва й права наріжні вежі
    var towerPositions = isCap ? [-wallW * 0.5, wallW * 0.5, -wallW * 0.22, wallW * 0.22] : [-wallW * 0.5, wallW * 0.5];
    for (var ti = 0; ti < towerPositions.length; ti++) {
      var tx = towerPositions[ti];
      var isInner = ti >= 2;
      var tw = isInner ? 12 : 14;
      var th = isInner ? 34 : 28;
      var ty = 13 - th;
      ctx.fillStyle = stoneMid;
      ctx.fillRect(tx - tw * 0.5, ty, tw, th);
      ctx.fillStyle = stoneLit;
      ctx.fillRect(tx - tw * 0.5, ty, tw * 0.45, th);
      ctx.fillStyle = stoneDark;
      ctx.fillRect(tx + tw * 0.1, ty, tw * 0.4, th);
      // Шпиль вежі
      ctx.fillStyle = roofMain;
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.65, ty);
      ctx.lineTo(tx, ty - (isInner ? 15 : 12));
      ctx.lineTo(tx + tw * 0.65, ty);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = roofLit;
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.65, ty);
      ctx.lineTo(tx, ty - (isInner ? 15 : 12));
      ctx.lineTo(tx - 1, ty);
      ctx.closePath();
      ctx.fill();
      // Віконце вежі
      ctx.fillStyle = winGlow;
      ctx.fillRect(tx - 1.5, ty + 7, 2.5, 4.5);
    }

    // Брама фортеці з ґратами та теплими факелами
    ctx.fillStyle = '#1b1410';
    ctx.beginPath();
    ctx.moveTo(-7, 13);
    ctx.lineTo(-7, 1);
    ctx.arc(0, 1, 7, Math.PI, 0);
    ctx.lineTo(7, 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9c9282';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Вогники факелів біля воріт
    var torchFlk = 0.72 + Math.sin(timeSec * 11 + (castle ? castle.x : 0)) * 0.25;
    ctx.fillStyle = fallen ? 'rgba(230, 68, 30, ' + torchFlk + ')' : 'rgba(255, 198, 92, ' + torchFlk + ')';
    ctx.beginPath();
    ctx.arc(-10, 4, 2.3, 0, Math.PI * 2);
    ctx.arc(10, 4, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Дим з комина або дим пожежі / зелена чумна імла
    drawChimneySmoke(ctx, keepW * 0.35, -keepH - 2, timeSec, castle ? castle.x * 0.2 : 0, fallen);
    if (plagued) {
      ctx.fillStyle = 'rgba(84, 196, 72, ' + (0.16 + Math.sin(timeSec * 3.5) * 0.08).toFixed(2) + ')';
      ctx.beginPath();
      ctx.ellipse(0, 6, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Полотно геральдики на головній вежі
    var bannerY = -keepH - (isCap ? 26 : 19);
    var wave = Math.sin(timeSec * 4 + (castle ? castle.x : 0)) * 2.5;
    ctx.strokeStyle = '#d4b572';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, bannerY + 2);
    ctx.lineTo(0, bannerY - 22);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, bannerY - 21);
    ctx.lineTo(20, bannerY - 17 + wave);
    ctx.lineTo(15, bannerY - 13 + wave * 0.6);
    ctx.lineTo(20, bannerY - 9 + wave);
    ctx.lineTo(0, bannerY - 11);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPainterlyPoi(ctx, poi, houseCol, timeSec) {
    var t = poi.type || 'village';
    ctx.save();

    if (t === 'dwarf_citadel') {
      // Гірська цитадель дварфів: масивна різьблена брама у скелі + рунічні колони + вогонь кузні
      ctx.fillStyle = '#474340';
      ctx.beginPath();
      ctx.moveTo(-36, 14); ctx.lineTo(-22, -26); ctx.lineTo(0, -38); ctx.lineTo(24, -24); ctx.lineTo(38, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6c665f';
      ctx.beginPath();
      ctx.moveTo(-36, 14); ctx.lineTo(-22, -26); ctx.lineTo(0, -38); ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      // Рунічний портал
      ctx.fillStyle = '#26211e';
      ctx.fillRect(-15, -16, 30, 30);
      ctx.strokeStyle = '#d6a44e';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-15, -16, 30, 30);
      // Кузневе сяйво всередині
      var forge = 0.72 + Math.sin(timeSec * 8) * 0.22;
      ctx.fillStyle = 'rgba(255, 142, 42, ' + forge.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 2, 9, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(-9, 2, 18, 12);
      // Бронзові колони з рунами
      ctx.fillStyle = '#b98b3e';
      ctx.fillRect(-20, -18, 5, 32);
      ctx.fillRect(15, -18, 5, 32);
      drawChimneySmoke(ctx, 10, -32, timeSec, poi.x * 0.3, true);
    } else if (t === 'elven_sanctuary') {
      // Святилище ельфів: срібні шпилі серед золотисто-смарагдової крони прадавнього дерева
      ctx.fillStyle = '#1b3f2b';
      ctx.beginPath();
      ctx.arc(-14, -6, 18, 0, Math.PI * 2);
      ctx.arc(14, -8, 17, 0, Math.PI * 2);
      ctx.arc(0, -20, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2f6b47';
      ctx.beginPath();
      ctx.arc(-10, -12, 14, 0, Math.PI * 2);
      ctx.arc(8, -16, 14, 0, Math.PI * 2);
      ctx.fill();
      // Слоново-білі витончені вежі
      ctx.fillStyle = '#dce5dc';
      ctx.fillRect(-5, -32, 10, 44);
      ctx.fillRect(-18, -18, 7, 28);
      ctx.fillRect(11, -18, 7, 28);
      ctx.fillStyle = '#5fb886';
      ctx.beginPath(); ctx.moveTo(-8, -32); ctx.lineTo(0, -48); ctx.lineTo(8, -32); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-20, -18); ctx.lineTo(-14.5, -30); ctx.lineTo(-9, -18); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(9, -18); ctx.lineTo(14.5, -30); ctx.lineTo(20, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9ef5c6';
      ctx.fillRect(-1.5, -24, 3, 7);
    } else if (t === 'orc_stronghold') {
      // Ороча твердиня: залізні шипи, грубий частокіл, ревучі жаровні
      ctx.fillStyle = '#33251e';
      ctx.fillRect(-26, -12, 52, 24);
      ctx.fillStyle = '#4c382c';
      ctx.fillRect(-14, -30, 28, 42);
      ctx.strokeStyle = '#9e8e7e';
      ctx.lineWidth = 2.4;
      for (var sp = -24; sp <= 24; sp += 8) {
        ctx.beginPath();
        ctx.moveTo(sp, -10);
        ctx.lineTo(sp + (sp < 0 ? -3 : 3), -22);
        ctx.stroke();
      }
      var orcFire = 0.75 + Math.sin(timeSec * 10) * 0.22;
      ctx.fillStyle = 'rgba(255, 105, 32, ' + orcFire.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(-18, 6, 4.5, 0, Math.PI * 2);
      ctx.arc(18, 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      drawChimneySmoke(ctx, 0, -30, timeSec, poi.x * 0.4, true);
    } else if (t === 'cursed_haven') {
      // Притулок Проклятих: обсидіанова готична вежа з фіолетовим ліхтарем
      ctx.fillStyle = '#1b1424';
      ctx.beginPath();
      ctx.moveTo(-22, 14); ctx.lineTo(-14, -22); ctx.lineTo(0, -46); ctx.lineTo(14, -22); ctx.lineTo(22, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7e52a8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      var arcGlow = 0.65 + Math.sin(timeSec * 4.5) * 0.3;
      ctx.fillStyle = 'rgba(196, 118, 255, ' + arcGlow.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, -24, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3, -6, 6, 16);
    } else if (t === 'crossroads') {
      // Постоялий двір / корчма на роздоріжжі: затишна фахверкова таверна з ліхтарем і димарем
      // Ґрунтовка подвір'я
      ctx.fillStyle = 'rgba(136, 112, 74, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      // Стіна корчми
      ctx.fillStyle = '#c8b490';
      ctx.fillRect(-18, -8, 36, 20);
      ctx.fillStyle = '#9c8867';
      ctx.fillRect(4, -8, 14, 20);
      // Фахверкові балки
      ctx.strokeStyle = '#47301c';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-18, -8, 36, 20);
      ctx.beginPath();
      ctx.moveTo(-6, -8); ctx.lineTo(-6, 12);
      ctx.moveTo(6, -8); ctx.lineTo(6, 12);
      ctx.moveTo(-18, 2); ctx.lineTo(18, 2);
      ctx.stroke();
      // Крутий черепичний дах
      ctx.fillStyle = '#6b3426';
      ctx.beginPath();
      ctx.moveTo(-23, -7);
      ctx.lineTo(0, -26);
      ctx.lineTo(23, -7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8c4734';
      ctx.beginPath();
      ctx.moveTo(-23, -7);
      ctx.lineTo(0, -26);
      ctx.lineTo(-2, -7);
      ctx.closePath();
      ctx.fill();
      // Димар + теплий дим
      ctx.fillStyle = '#6c655c';
      ctx.fillRect(9, -25, 6, 13);
      drawChimneySmoke(ctx, 12, -26, timeSec, poi.x * 0.25, false);
      // Теплі вікна та двері
      ctx.fillStyle = '#ffb84d';
      ctx.fillRect(-14, -3, 5, 5);
      ctx.fillRect(9, -3, 5, 5);
      ctx.fillStyle = '#3b2414';
      ctx.fillRect(-3, 2, 6, 10);
      // Вивіска трактиру
      ctx.strokeStyle = '#5c422a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-23, 12); ctx.lineTo(-23, -4); ctx.lineTo(-17, -4);
      ctx.stroke();
      ctx.fillStyle = '#e5b85c';
      ctx.fillRect(-21, -2, 5, 4);
    } else if (t === 'village') {
      // Село: золотисте поле + 3 фахверкові хати під солом'яними дахами + колодязь
      ctx.fillStyle = 'rgba(182, 148, 66, 0.42)';
      ctx.beginPath();
      ctx.ellipse(14, 10, 18, 8, -0.15, 0, Math.PI * 2);
      ctx.fill();
      var huts = [
        { x: -13, y: -2, w: 16, h: 11, roof: '#8f6e3c' },
        { x: 10, y: 2, w: 15, h: 10, roof: '#7d6034' },
        { x: -1, y: 7, w: 18, h: 12, roof: '#9c7842' }
      ];
      for (var hi = 0; hi < huts.length; hi++) {
        var h = huts[hi];
        ctx.fillStyle = '#bfa985';
        ctx.fillRect(h.x - h.w * 0.5, h.y - h.h, h.w, h.h);
        ctx.fillStyle = '#8f7d61';
        ctx.fillRect(h.x + h.w * 0.1, h.y - h.h, h.w * 0.4, h.h);
        ctx.fillStyle = h.roof;
        ctx.beginPath();
        ctx.moveTo(h.x - h.w * 0.65, h.y - h.h + 1);
        ctx.lineTo(h.x, h.y - h.h - 9);
        ctx.lineTo(h.x + h.w * 0.65, h.y - h.h + 1);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffc966';
        ctx.fillRect(h.x - 3, h.y - h.h + 3, 3, 3.5);
      }
      drawChimneySmoke(ctx, -1, -13, timeSec, poi.x * 0.17, false);
    } else if (t === 'ruins') {
      // Руїни: зруйновані кам'яні арки, надламана вежа та мох
      ctx.fillStyle = '#68635a';
      ctx.fillRect(-20, -14, 9, 26);
      ctx.fillRect(10, -8, 10, 20);
      ctx.fillStyle = '#8b8579';
      ctx.fillRect(-20, -14, 4, 26);
      ctx.beginPath();
      ctx.moveTo(-11, -10);
      ctx.quadraticCurveTo(0, -24, 12, -8);
      ctx.lineTo(12, -3);
      ctx.quadraticCurveTo(0, -16, -11, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3c5e34';
      ctx.beginPath();
      ctx.arc(-16, -12, 4.5, 0, Math.PI * 2);
      ctx.arc(15, 4, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (t === 'graveyard' || t === 'crimson_crypt' || t === 'wolf_shrine' || t === 'black_mire') {
      // Кладовище / Склеп / Трясовина: готичний склеп + надгробки + містичний туман
      ctx.fillStyle = t === 'crimson_crypt' ? 'rgba(150, 24, 38, 0.25)' : 'rgba(98, 140, 122, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#47454d';
      ctx.fillRect(-13, -16, 26, 26);
      ctx.fillStyle = '#2d2b33';
      ctx.beginPath();
      ctx.moveTo(-16, -16); ctx.lineTo(0, -29); ctx.lineTo(16, -16); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = t === 'crimson_crypt' ? '#d93848' : '#76d49b';
      ctx.fillRect(-3, -6, 6, 14);
      // Надгробки
      ctx.fillStyle = '#75727a';
      ctx.fillRect(-23, 2, 4, 9);
      ctx.fillRect(19, 1, 4, 10);
    } else {
      // Табір розбійників / лігво / орки: загострений частокіл, намети, вогнище
      ctx.strokeStyle = '#5c4028';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 5, 25, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Намети
      ctx.fillStyle = t === 'orc_camp' ? '#523426' : '#7a5d42';
      ctx.beginPath(); ctx.moveTo(-20, 6); ctx.lineTo(-11, -12); ctx.lineTo(-2, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5e4632';
      ctx.beginPath(); ctx.moveTo(4, 5); ctx.lineTo(13, -10); ctx.lineTo(22, 5); ctx.closePath(); ctx.fill();
      // Вогнище по центру
      var fireFlk = 0.72 + Math.sin(timeSec * 12 + poi.x) * 0.25;
      ctx.fillStyle = 'rgba(255, 130, 38, ' + fireFlk.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(0, 7, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe27a';
      ctx.beginPath();
      ctx.arc(0, 6.5, 2, 0, Math.PI * 2);
      ctx.fill();
      drawChimneySmoke(ctx, 0, 2, timeSec, poi.x * 0.35, true);
    }

    ctx.restore();
  }

  function drawPoiSprite(ctx, poi, house, zoom, timeSec, isHovered, politicalAlpha, activeContract) {
    var isContractTarget = activeContract && activeContract.targetPoiId === poi.id;
    var isFactionCity = poi.type === 'dwarf_citadel' || poi.type === 'elven_sanctuary' || poi.type === 'orc_stronghold' || poi.type === 'cursed_haven';
    if (politicalAlpha > 0.72 && !poi.underThreat && !isHovered && !isContractTarget && !isFactionCity) return;
    var ts = DG.World.TILE_SIZE;
    var cx = poi.x * ts + ts * 0.5;
    var cy = poi.y * ts + ts * 0.5;
    var houseCol = (house && house.heraldry && house.heraldry.primary) || '#7d1a1a';

    ctx.save();

    if (isContractTarget) {
      var cPulse = 30 + Math.sin(timeSec * 5) * 5;
      ctx.strokeStyle = 'rgba(229, 195, 100, 0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, cPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (poi.underThreat) {
      var pulse = 27 + Math.sin(timeSec * 6) * 5;
      ctx.strokeStyle = 'rgba(220, 62, 62, 0.92)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isHovered) {
      ctx.strokeStyle = '#e5c37b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, isFactionCity ? 44 : 34, isFactionCity ? 15 : 12, 0, 0, Math.PI * 2);
    ctx.fill();

    var isLairKind = poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' || poi.type === 'ruins' ||
      poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || poi.type === 'black_mire' || poi.type === 'legendary_lair';
    var poiKey = (DG.Assets && DG.Assets.getPoiSpriteKey)
      ? DG.Assets.getPoiSpriteKey(poi)
      : (isLairKind ? 'loc_lair' : 'loc_village');
    // Вбудовані живописні PNG-спрайти поселень і лігв (завжди під рукою без ручного завантаження)
    var packPoiImg = (DG.Assets && typeof DG.Assets.getImage === 'function')
      ? (DG.Assets.getImage(poiKey) || DG.Assets.getImage(isFactionCity ? 'loc_capital' : (isLairKind ? 'loc_lair' : 'loc_village')))
      : null;
    if (packPoiImg) {
      var pSize = Math.round((isFactionCity ? 156 : (isLairKind ? 136 : 130)) * getModelScale());
      ctx.drawImage(packPoiImg, cx - pSize * 0.5, cy - pSize * 0.72, pSize, pSize);
    } else {
      var pScale = (isFactionCity ? 1.24 : 1.05) * getModelScale();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pScale, pScale);
      drawPainterlyPoi(ctx, poi, houseCol, timeSec);
      ctx.restore();
    }

    if (poi.type === 'village' && (poi.raidedMonths || 0) > 0) {
      ctx.fillStyle = 'rgba(220, 95, 38, 0.72)';
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 14 - Math.abs(Math.sin(timeSec * 4)) * 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(40, 35, 35, 0.65)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy - 19 - Math.abs(Math.cos(timeSec * 3)) * 3, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (zoom >= 0.48 || isHovered || poi.underThreat || isFactionCity) {
      var labelScale = DG.Utils.clamp(1 / Math.pow(Math.max(0.055, zoom), 0.88), 1, 9.5);
      ctx.save();
      ctx.translate(cx, cy + (isFactionCity ? 36 : 32));
      ctx.scale(labelScale, labelScale);
      var poiTypePrefix = poi.underThreat
        ? '◆ '
        : (poi.type === 'village' ? '◈ '
          : (poi.type === 'crossroads' ? '❖ '
            : (poi.type === 'ruins' ? '◇ '
              : ((poi.type === 'camp' || poi.type === 'bandit_camp' || poi.type === 'orc_camp') ? '▲ '
                : (isFactionCity ? '✦ '
                  : (isLairKind ? '† ' : ''))))));
      var lbl = poiTypePrefix + poi.name;
      ctx.font = 'bold 11px Georgia, serif';
      var tw = ctx.measureText(lbl).width;
      var bw = tw + 12;
      ctx.fillStyle = poi.underThreat ? 'rgba(96, 18, 18, 0.94)' : 'rgba(12, 10, 15, 0.90)';
      ctx.fillRect(-bw * 0.5, 0, bw, 16);
      ctx.strokeStyle = poi.underThreat ? '#eb6c6c' : (isHovered ? '#e5c37b' : '#5e503d');
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-bw * 0.5, 0, bw, 16);
      ctx.fillStyle = poi.underThreat ? '#ffe5e5' : (isHovered ? '#f5dc99' : '#e6dcc8');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, 8);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCastleSprite(ctx, castle, house, zoom, timeSec, isHovered, politicalAlpha, state) {
    var ts = DG.World.TILE_SIZE;
    var cx = castle.x * ts + ts * 0.5;
    var cy = castle.y * ts + ts * 0.5;
    var color = (house && house.heraldry && house.heraldry.primary) || '#7d1a1a';
    var isCap = Boolean(castle.isCapital);

    ctx.save();

    if (politicalAlpha < 0.85) {
      ctx.globalAlpha = 1 - politicalAlpha * 0.6;
      if (isHovered) {
        ctx.strokeStyle = '#e5c37b';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(cx, cy, isCap ? 84 : 68, 0, Math.PI * 2);
        ctx.stroke();
      }

      var s = (isCap ? 1.32 : 1.0) * getModelScale();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(s, s);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.beginPath();
      ctx.ellipse(0, 20, isCap ? 58 : 48, isCap ? 21 : 17, 0, 0, Math.PI * 2);
      ctx.fill();

      var castleKey = isCap ? 'loc_capital' : 'loc_castle';
      var customBaseImg = (castle.isPlayer && state && state.stronghold && state.stronghold.baseType && DG.Assets && typeof DG.Assets.getBaseImage === 'function')
        ? DG.Assets.getBaseImage(state.stronghold.baseType)
        : null;
      var packCastleImg = customBaseImg || ((DG.Assets && typeof DG.Assets.getImage === 'function') ? DG.Assets.getImage(castleKey) : null);
      if (packCastleImg) {
        var cw = isCap ? 176 : 148;
        ctx.drawImage(packCastleImg, -cw * 0.5, -cw * 0.72, cw, cw);
        var wavePack = Math.sin(timeSec * 4 + cx) * 2.2;
        var flagBaseY = isCap ? -78 : -64;
        ctx.strokeStyle = '#d4b572';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(0, flagBaseY + 14);
        ctx.lineTo(0, flagBaseY - 8);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, flagBaseY - 7);
        ctx.lineTo(18, flagBaseY - 4 + wavePack);
        ctx.lineTo(13, flagBaseY + wavePack * 0.6);
        ctx.lineTo(18, flagBaseY + 4 + wavePack);
        ctx.lineTo(0, flagBaseY + 2);
        ctx.closePath();
        ctx.fill();
      } else {
        drawPainterlyCastle(ctx, castle, isCap, color, timeSec);
      }

      ctx.restore();
    }

    // Герб Дому завжди чіткий (на політичній карті зберігає читабельний розмір)
    var shieldScale = DG.Utils.clamp(1 / Math.pow(Math.max(0.055, zoom), 0.90), 1, 10.2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(shieldScale, shieldScale);

    if (house && house.heraldry) {
      DG.Heraldry.drawShield(ctx, politicalAlpha > 0.5 ? 0 : -28, politicalAlpha > 0.5 ? -20 : -22, isCap ? 24 : 18, house.heraldry);
    }

    // Підпис замку / Дому
    var label = politicalAlpha > 0.5 && house
      ? (house.isKing ? 'Король ' + house.lord.name : house.titleType + ' «' + house.name + '»')
      : (isCap ? '♛ ' + castle.name : castle.name);

    ctx.font = 'bold 12px Georgia, serif';
    var tw = ctx.measureText(label).width;
    var boxW = tw + 16;
    var boxY = politicalAlpha > 0.5 ? 14 : 34;

    ctx.fillStyle = 'rgba(12, 10, 16, 0.94)';
    ctx.fillRect(-boxW * 0.5, boxY, boxW, 20);
    ctx.strokeStyle = castle.fallenToCrisis ? '#d93838' : (castle.isPlayer ? '#e5c37b' : (isCap ? '#c8a256' : '#6c5c46'));
    ctx.lineWidth = castle.fallenToCrisis ? 1.8 : 1.2;
    ctx.strokeRect(-boxW * 0.5, boxY, boxW, 20);

    ctx.fillStyle = castle.fallenToCrisis ? '#ff8b8b' : (castle.isPlayer ? '#f6dc97' : '#f0e6d2');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, boxY + 10);

    if (castle.fallenToCrisis) {
      ctx.save();
      ctx.font = 'bold 10px Tahoma, sans-serif';
      var fLbl = '⚑ ПАВ';
      var fW = ctx.measureText(fLbl).width + 12;
      ctx.fillStyle = 'rgba(110, 14, 14, 0.95)';
      ctx.fillRect(-fW * 0.5, boxY - 22, fW, 17);
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-fW * 0.5, boxY - 22, fW, 17);
      ctx.fillStyle = '#ffdcdc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fLbl, 0, boxY - 13.5);
      ctx.restore();
    } else if ((castle.plagueDays || 0) > 0) {
      ctx.save();
      ctx.font = 'bold 10px Tahoma, sans-serif';
      var pLbl = '◆ ЧУМА';
      var pW = ctx.measureText(pLbl).width + 12;
      ctx.fillStyle = 'rgba(20, 56, 22, 0.95)';
      ctx.fillRect(-pW * 0.5, boxY - 22, pW, 17);
      ctx.strokeStyle = '#75d45e';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-pW * 0.5, boxY - 22, pW, 17);
      ctx.fillStyle = '#c8ffb8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pLbl, 0, boxY - 13.5);
      ctx.restore();
    } else if (castle.hasTournament) {
      ctx.save();
      ctx.font = 'bold 10px Tahoma, sans-serif';
      var tLbl = '★ ТУРНІР';
      var tW = ctx.measureText(tLbl).width + 12;
      ctx.fillStyle = 'rgba(28, 18, 8, 0.92)';
      ctx.fillRect(-tW * 0.5, boxY - 22, tW, 17);
      ctx.strokeStyle = '#f0c048';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-tW * 0.5, boxY - 22, tW, 17);
      ctx.fillStyle = '#ffd966';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tLbl, 0, boxY - 13.5);
      ctx.restore();
    }

    if (!castle.isPlayer && house) {
      var rel = house.relation;
      var relStr = (rel > 0 ? '+' : '') + rel;
      var relColor = rel >= 20 ? '#74c47d' : (rel <= -20 ? '#e06262' : '#d6c08f');
      var subText = (house.isAlly ? 'Союз • ' : (house.isFeud ? 'Помста • ' : '')) + 'Дім «' + house.name + '» (' + relStr + ')';
      ctx.font = 'bold 10.5px Tahoma, sans-serif';
      var rw = ctx.measureText(subText).width + 12;
      ctx.fillStyle = 'rgba(11, 9, 13, 0.92)';
      ctx.fillRect(-rw * 0.5, boxY + 21, rw, 16);
      ctx.fillStyle = relColor;
      ctx.fillText(subText, 0, boxY + 29);
    } else if (castle.isPlayer) {
      ctx.font = 'italic 10.5px Georgia, serif';
      ctx.fillStyle = '#e5c37b';
      var baseTitle = (DG.Stronghold && typeof DG.Stronghold.getBaseProfile === 'function' && state)
        ? DG.Stronghold.getBaseProfile(state).name
        : 'Ваш Родовий Замок';
      ctx.fillText(baseTitle, 0, boxY + 29);
    }

    ctx.restore();
    ctx.restore();
  }

  function drawKingdomLabels(ctx, state, zoom, politicalAlpha) {
    if (politicalAlpha < 0.25 || !state.kingdoms) return;
    ctx.save();
    ctx.globalAlpha = DG.Utils.clamp((politicalAlpha - 0.25) / 0.55, 0, 0.96);

    var labelScale = DG.Utils.clamp(1 / Math.max(0.05, zoom), 1.6, 13.0);
    var ts = state.world.tileSize;

    state.kingdoms.forEach(function (k) {
      var cap = state.world.castles[k.index];
      if (!cap) return;
      var kx = (state.world.width * 0.50) * ts;
      var ky = k.index === 0 ? (state.world.height * 0.24) * ts : (state.world.height * 0.72) * ts;

      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(labelScale, labelScale);

      ctx.font = 'bold 21px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = 'rgba(10, 8, 12, 0.88)';
      ctx.strokeText(k.name.toUpperCase(), 0, 0);
      ctx.fillStyle = k.index === 0 ? '#b7d6f7' : '#f3beb6';
      ctx.fillText(k.name.toUpperCase(), 0, 0);

      // Підпис-уточнення про васалів Королівства
      ctx.font = 'italic 10.5px Georgia, serif';
      var subK = k.index === 0 ? 'Столиця: Сіверград • Північні васали' : 'Столиця: Златоград • Південні васали';
      ctx.lineWidth = 3;
      ctx.strokeText(subK, 0, 17);
      ctx.fillStyle = k.index === 0 ? '#8db3dc' : '#dfa098';
      ctx.fillText(subK, 0, 17);
      ctx.restore();
    });

    ctx.restore();
  }

  function drawRegionLabels(ctx, state, zoom, politicalAlpha) {
    if (!state || !state.world) return;
    var visAlpha = Math.max(politicalAlpha, zoom < 0.42 ? DG.Utils.clamp((0.42 - zoom) / 0.16, 0, 0.85) : 0);
    if (visAlpha < 0.20) return;

    var w = state.world.width;
    var h = state.world.height;
    var ts = state.world.tileSize;
    var labelScale = DG.Utils.clamp(1 / Math.max(0.055, zoom), 1.35, 11.2);
    var pois = Array.isArray(state.world.pois) ? state.world.pois : [];
    var elfPoi = pois.find(function (p) { return p.type === 'elven_sanctuary'; });

    var regions = [
      {
        title: 'ЗАХІДНЕ ПРИКОРДОННЯ',
        sub: 'Контракти +20% • Спірні маркграфства',
        x: w * 0.155,
        y: h * 0.50,
        color: '#f2d99a',
        subColor: '#d9c28a'
      },
      {
        title: 'СХІДНИЙ ТРАКТ',
        sub: 'Вільний ринок • Тіньові притулки',
        x: w * 0.845,
        y: h * 0.50,
        color: '#d9b5f2',
        subColor: '#bfa0d6'
      }
    ];
    if (elfPoi) {
      regions.push({
        title: 'ПРАДАВНІЙ ПРАЛІС',
        sub: 'Святилища Ельфів',
        x: elfPoi.x,
        y: Math.max(8, elfPoi.y - 9),
        color: '#a9e0ae',
        subColor: '#88bf8d',
        small: true
      });
    }

    ctx.save();
    ctx.globalAlpha = DG.Utils.clamp(visAlpha * 0.94, 0, 0.94);
    regions.forEach(function (reg) {
      ctx.save();
      ctx.translate(reg.x * ts, reg.y * ts);
      ctx.scale(labelScale, labelScale);

      ctx.font = (reg.small ? 'italic bold 11.5px' : 'italic bold 14px') + ' Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var tw = ctx.measureText(reg.title).width;
      ctx.font = 'italic 9.5px Georgia, serif';
      var sw = ctx.measureText(reg.sub).width;
      var padW = Math.max(tw, sw) + 18;
      var boxH = reg.small ? 28 : 32;

      ctx.fillStyle = 'rgba(13, 11, 16, 0.68)';
      ctx.fillRect(-padW * 0.5, -boxH * 0.5, padW, boxH);
      ctx.strokeStyle = 'rgba(229, 195, 123, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-padW * 0.5, -boxH * 0.5, padW, boxH);

      ctx.font = (reg.small ? 'italic bold 11.5px' : 'italic bold 14px') + ' Georgia, serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(8, 6, 10, 0.92)';
      ctx.strokeText(reg.title, 0, -5);
      ctx.fillStyle = reg.color;
      ctx.fillText(reg.title, 0, -5);

      ctx.font = 'italic 9.5px Georgia, serif';
      ctx.fillStyle = reg.subColor;
      ctx.fillText(reg.sub, 0, 8);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawPoliticalLegend(ctx, cssW, cssH, politicalAlpha) {
    if (politicalAlpha < 0.48) return;
    ctx.save();
    ctx.globalAlpha = DG.Utils.clamp((politicalAlpha - 0.48) / 0.35, 0, 0.94);
    var lw = 248;
    var lh = 94;
    var lx = cssW - lw - 16;
    var ly = cssH - lh - 16;

    ctx.fillStyle = 'rgba(15, 13, 18, 0.88)';
    ctx.fillRect(lx, ly, lw, lh);
    ctx.strokeStyle = 'rgba(212, 181, 114, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(lx, ly, lw, lh);

    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = '#e5c37b';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Політична карта Валдорії', lx + 10, ly + 14);

    ctx.font = '11px Tahoma, sans-serif';
    // Північ
    ctx.fillStyle = '#2d5785';
    ctx.fillRect(lx + 10, ly + 26, 12, 10);
    ctx.fillStyle = '#d8e4f2';
    ctx.fillText('Північне Королівство (відтінки = васали)', lx + 28, ly + 31);

    // Південь
    ctx.fillStyle = '#8a2d28';
    ctx.fillRect(lx + 10, ly + 44, 12, 10);
    ctx.fillStyle = '#f2d9d4';
    ctx.fillText('Південне Королівство (відтінки = васали)', lx + 28, ly + 49);

    // Кордони
    ctx.strokeStyle = '#f2d07b';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(lx + 10, ly + 67); ctx.lineTo(lx + 24, ly + 67); ctx.stroke();
    ctx.fillStyle = '#e8dec9';
    ctx.fillText('Кордон Королівств', lx + 30, ly + 67);

    ctx.strokeStyle = 'rgba(218, 204, 175, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(lx + 10, ly + 82); ctx.lineTo(lx + 24, ly + 82); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c4baa6';
    ctx.fillText('Межі васальних Домів і Регіонів', lx + 30, ly + 82);

    ctx.restore();
  }

  function drawPartyToken(ctx, state, zoom, timeSec) {
    var p = state.party;
    var isMoving = p.path && p.path.length > 0;
    var bob = isMoving ? Math.abs(Math.sin(timeSec * 9)) * 3 : 0;
    var tokenScale = DG.Utils.clamp(1 / Math.sqrt(Math.max(0.16, zoom)), 1.05, 2.5) * getModelScale();

    ctx.save();
    ctx.translate(p.px, p.py - bob);
    ctx.scale(tokenScale, tokenScale);

    var isCloaked = Boolean((state.world && state.world.curseDisguised) || (state.party && state.party.disguiseActive));
    if (isCloaked) {
      ctx.save();
      ctx.strokeStyle = 'rgba(155, 118, 224, ' + (0.55 + 0.25 * Math.sin(timeSec * 3.2)) + ')';
      ctx.lineWidth = 2.0;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, 8 + bob, 28, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // М'яка ґрунтова тінь та тонкий золотий обід під копитами вершника (без подвійних кружечків!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 8 + bob, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isCloaked ? 'rgba(168, 132, 230, 0.72)' : 'rgba(229, 195, 123, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 8 + bob, 24, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Вбудована живописна фігурка вершника-полководця (pawn_player.png)
    var pawnImg = (DG.Assets && typeof DG.Assets.getImage === 'function') ? DG.Assets.getImage('pawn_player') : null;
    if (pawnImg) {
      ctx.drawImage(pawnImg, -44, -76, 88, 88);
    } else {
      var leader = (state.roster && state.roster.find(function (f) { return f.isLeader; })) || (state.dynasty && state.dynasty.lord) || null;
      var portImg = (DG.Assets && typeof DG.Assets.getUnifiedCombatImage === 'function' && leader)
        ? DG.Assets.getUnifiedCombatImage(leader)
        : ((DG.Assets && typeof DG.Assets.getPortraitImage === 'function') ? DG.Assets.getPortraitImage('noble') : null);
      if (portImg && DG.Assets && typeof DG.Assets.drawCombatBustFigurine === 'function') {
        DG.Assets.drawCombatBustFigurine(ctx, portImg, -26, -54, 52, 56, {
          isPlayerSide: true,
          isActive: true,
          heraldryColor: isCloaked ? '#a884e6' : ((state.dynasty && state.dynasty.heraldry && state.dynasty.heraldry.primary) || '#e5c37b')
        });
      } else {
        ctx.fillStyle = '#1b1614';
        ctx.fillRect(-14, -40, 28, 36);
        ctx.strokeStyle = isCloaked ? '#a884e6' : '#e5c37b';
        ctx.lineWidth = 2.0;
        ctx.strokeRect(-14, -40, 28, 36);
        ctx.fillStyle = '#f2dc9b';
        ctx.font = 'bold 14px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♛', 0, -22);
      }
    }

    ctx.strokeStyle = '#d7b874';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(30, 4);
    ctx.lineTo(30, -42);
    ctx.stroke();

    var wave = Math.sin(timeSec * 7) * 2.2;
    ctx.fillStyle = state.dynasty.heraldry.primary;
    ctx.beginPath();
    ctx.moveTo(30, -42);
    ctx.lineTo(48, -37 + wave);
    ctx.lineTo(42, -34 + wave * 0.6);
    ctx.lineTo(48, -31 + wave);
    ctx.lineTo(30, -32);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPlannedPath(ctx, state, zoom) {
    var path = state.party.path;
    if (!path || path.length === 0) return;

    var ts = state.world.tileSize;
    ctx.save();
    ctx.strokeStyle = 'rgba(229, 195, 123, 0.9)';
    ctx.lineWidth = Math.max(2.2, 2.2 / Math.max(0.25, zoom));
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(state.party.px, state.party.py);
    for (var i = 0; i < path.length; i++) {
      ctx.lineTo(path[i].x * ts + ts * 0.5, path[i].y * ts + ts * 0.5);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawPlannedPathBadge(ctx, state, zoom) {
    var path = state.party.path;
    if (!path || path.length <= 1) return;

    var last = path[path.length - 1];
    if (DG.Utils.dist(state.party.tileX, state.party.tileY, last.x, last.y) <= 1.1) return;
    var tripKey = state.party.tileX + ',' + state.party.tileY + ':' + path.length + ':' + last.x + ',' + last.y;
    var est = cachedTripKey === tripKey ? cachedTripEst : null;
    if (!est) {
      est = DG.World.estimateTrip(state.world, [{ x: state.party.tileX, y: state.party.tileY }].concat(path));
      cachedTripKey = tripKey;
      cachedTripEst = est;
    }
    if (!est || est.days <= 0) return;

    var ts = state.world.tileSize;
    var gx = last.x * ts + ts * 0.5;
    var gy = last.y * ts + ts * 0.5;
    var nearCastle = (state.world.castles || []).some(function (c) { return DG.Utils.dist(last.x, last.y, c.x, c.y) <= 2.2; });
    var nearPoi = !nearCastle && (
      (state.world.pois || []).some(function (p) { return !p.defeated && DG.Utils.dist(last.x, last.y, p.x, p.y) <= 1.8; }) ||
      (state.world.outposts || []).some(function (op) { return DG.Utils.dist(last.x, last.y, op.x, op.y) <= 1.8; })
    );
    var offsetY = nearCastle ? -175 : (nearPoi ? -142 : -56);

    var labelScale = DG.Utils.clamp(1 / Math.sqrt(Math.max(0.06, zoom)), 1, 3.4);
    ctx.save();
    ctx.translate(gx, gy + offsetY);
    ctx.scale(labelScale, labelScale);
    var text = '~' + est.days + ' дн. (-' + est.food + ' їжі)';
    ctx.font = 'bold 11px Tahoma, sans-serif';
    var w = ctx.measureText(text).width + 12;
    ctx.fillStyle = 'rgba(16, 13, 18, 0.94)';
    ctx.fillRect(-w * 0.5, -9, w, 18);
    ctx.strokeStyle = '#9c7e4c';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-w * 0.5, -9, w, 18);
    ctx.fillStyle = '#ead8ae';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 0.5);
    ctx.restore();
  }

  function getPoliticalBlend(zoom, mapMode) {
    if (mapMode === 'political') return 1;
    if (zoom >= 0.48) return 0;
    if (zoom <= 0.32) return 1;
    return (0.48 - zoom) / (0.48 - 0.32);
  }

  function renderWorld(canvas, state, camera, hoverWorldPos, timeSec, mapMode) {
    if (!canvas || !state || !state.world) return;

    var dpr = window.devicePixelRatio || 1;
    var cssW = canvas.clientWidth || 800;
    var cssH = canvas.clientHeight || 600;
    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }

    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#090e14';
    ctx.fillRect(0, 0, cssW, cssH);

    var politicalAlpha = getPoliticalBlend(camera.zoom, mapMode);
    var world = state.world;
    var ts = world.tileSize;

    ctx.save();
    ctx.translate(cssW * 0.5, cssH * 0.5);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // 1. Рендер лише видимих чанків фізичного рельєфу (якщо не 100% політична карта)
    if (politicalAlpha < 0.99) {
      var halfW = (cssW * 0.5) / camera.zoom;
      var halfH = (cssH * 0.5) / camera.zoom;
      var chunkPx = CHUNK_TILES * ts;

      var minCx = Math.max(0, Math.floor((camera.x - halfW) / chunkPx));
      var maxCx = Math.min(Math.ceil(world.width / CHUNK_TILES) - 1, Math.floor((camera.x + halfW) / chunkPx));
      var minCy = Math.max(0, Math.floor((camera.y - halfH) / chunkPx));
      var maxCy = Math.min(Math.ceil(world.height / CHUNK_TILES) - 1, Math.floor((camera.y + halfH) / chunkPx));

      for (var cy = minCy; cy <= maxCy; cy++) {
        for (var cx = minCx; cx <= maxCx; cx++) {
          var chunk = getOrBuildChunk(world, state.worldSeed, state.houses, cx, cy);
          if (chunk) {
            ctx.drawImage(chunk, cx * chunkPx, cy * chunkPx);
          }
        }
      }
    }

    // 2. Політична карта CK3 при віддаленні або ручному перемиканні
    if (politicalAlpha > 0.02) {
      var pBuf = buildPoliticalBuffer(world, state.worldSeed, state.houses, state.kingdoms);
      ctx.save();
      ctx.globalAlpha = politicalAlpha;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(pBuf, 0, 0, world.width * ts, world.height * ts);
      ctx.restore();
    }

    drawPlannedPath(ctx, state, camera.zoom);

    var hoveredCastle = hoverWorldPos
      ? getCastleAtWorld(world, hoverWorldPos.x, hoverWorldPos.y)
      : null;
    var hoveredPoi = (!hoveredCastle && hoverWorldPos)
      ? getPoiAtWorld(world, hoverWorldPos.x, hoverWorldPos.y)
      : null;

    var isFogged = Boolean(state.fog && state.fog.enabled && DG.World && typeof DG.World.isTileExplored === 'function');
    var houseById = {};
    if (Array.isArray(state.houses)) {
      for (var hi = 0; hi < state.houses.length; hi++) {
        if (state.houses[hi]) houseById[state.houses[hi].id] = state.houses[hi];
      }
    }
    var viewHalfW = (cssW * 0.5) / Math.max(0.05, camera.zoom) + ts * 7;
    var viewHalfH = (cssH * 0.5) / Math.max(0.05, camera.zoom) + ts * 7;
    var viewMinX = camera.x - viewHalfW;
    var viewMaxX = camera.x + viewHalfW;
    var viewMinY = camera.y - viewHalfH;
    var viewMaxY = camera.y + viewHalfH;
    function inViewTile(tx, ty) {
      var wx = tx * ts + ts * 0.5;
      var wy = ty * ts + ts * 0.5;
      return wx >= viewMinX && wx <= viewMaxX && wy >= viewMinY && wy <= viewMaxY;
    }

    if (Array.isArray(world.pois)) {
      var oId = state.originId || 'noble';
      var senseElves = oId === 'leshy' || oId === 'werewolf';
      var senseHaven = oId === 'vampire' || oId === 'necromancer' || oId === 'witch' || oId === 'cursed_knight' || oId === 'plague_doctor';
      world.pois.forEach(function (poi) {
        if (poi.defeated) return;
        if (!inViewTile(poi.x, poi.y)) return;
        var originSensed = Boolean((senseElves && poi.type === 'elven_sanctuary') || (senseHaven && poi.type === 'cursed_haven'));
        if (isFogged && !DG.World.isTileExplored(state, poi.x, poi.y) && !originSensed) return;
        var house = houseById[poi.houseId] || null;
        var isHov = hoveredPoi && hoveredPoi.id === poi.id;
        drawPoiSprite(ctx, poi, house, camera.zoom, timeSec, isHov, politicalAlpha, state.activeContract);
      });
    }

    if (Array.isArray(world.battleMarkers)) {
      drawBattleMarkers(ctx, state, camera.zoom, isFogged, timeSec);
    }

    if (state.activeSiege) {
      var sCastle = world.castles.find(function (c) { return c.id === state.activeSiege.castleId; });
      if (sCastle && inViewTile(sCastle.x, sCastle.y)) {
        var scx = sCastle.x * ts + ts * 0.5;
        var scy = sCastle.y * ts + ts * 0.5;
        ctx.save();
        ctx.strokeStyle = 'rgba(235, 88, 60, ' + (0.55 + Math.abs(Math.sin(timeSec * 3.5)) * 0.35) + ')';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(scx, scy, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (Array.isArray(world.roamingParties)) {
      world.roamingParties.forEach(function (rp) {
        if (!inViewTile(rp.x, rp.y)) return;
        var visible = !isFogged || rp.kind === 'player_caravan' ||
          (DG.World.isTileVisibleNow ? DG.World.isTileVisibleNow(state, rp.x, rp.y) : DG.World.isTileExplored(state, rp.x, rp.y));
        if (!visible) return;
        drawRoamingParty(ctx, rp, state, camera.zoom, timeSec);
      });
    }

    if (Array.isArray(world.activeSkirmishes) && world.activeSkirmishes.length) {
      var zoomCompSk = 1 / Math.max(0.28, Math.min(1, camera.zoom));
      world.activeSkirmishes.forEach(function (sk) {
        if (!sk || (sk.ttlSec != null && sk.ttlSec <= 0)) return;
        if (!inViewTile(sk.x, sk.y)) return;
        var skVis = !isFogged || (DG.World.isTileVisibleNow ? DG.World.isTileVisibleNow(state, sk.x, sk.y) : DG.World.isTileExplored(state, sk.x, sk.y));
        if (!skVis) return;
        var sxp = sk.x * ts + ts * 0.5;
        var syp = sk.y * ts + ts * 0.5;
        var pulse = 0.5 + 0.5 * Math.sin(timeSec * 12);
        var rad = (14 + pulse * 8) * Math.min(2.2, zoomCompSk);
        ctx.save();
        ctx.strokeStyle = 'rgba(235, 92, 64, ' + (0.45 + pulse * 0.45) + ')';
        ctx.fillStyle = 'rgba(180, 40, 28, 0.22)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sxp, syp, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold ' + Math.round(13 * Math.min(2, zoomCompSk)) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe29c';
        ctx.fillText('‡', sxp, syp + 4);
        ctx.restore();
      });
    }

    if (Array.isArray(world.outposts)) {
      world.outposts.forEach(function (outpost) {
        if (!inViewTile(outpost.x, outpost.y)) return;
        if (isFogged && !outpost.isPlayer && !DG.World.isTileExplored(state, outpost.x, outpost.y)) return;
        drawOutpostSprite(ctx, outpost, state, camera.zoom, timeSec);
      });
    }

    world.castles.forEach(function (castle) {
      if (!inViewTile(castle.x, castle.y)) return;
      // На стратегічній політичній карті столиці й замки відомих Домів видно одразу (картографія континенту)
      if (isFogged && !castle.isPlayer && politicalAlpha < 0.45 && !DG.World.isTileExplored(state, castle.x, castle.y)) return;
      var house = houseById[castle.houseId] || null;
      var isHov = hoveredCastle && hoveredCastle.id === castle.id;
      castle.hasTournament = Boolean(state.tournament && !state.tournament.completed && state.tournament.castleId === castle.id);
      drawCastleSprite(ctx, castle, house, camera.zoom, timeSec, isHov, politicalAlpha, state);
    });

    if (isFogged && typeof document !== 'undefined') {
      var fog = state.fog;
      if (!fogCanvas || fogCanvas.width !== fog.gridW || fogCanvas.height !== fog.gridH || fog._dirty) {
        fogCanvas = fogCanvas || document.createElement('canvas');
        fogCanvas.width = fog.gridW;
        fogCanvas.height = fog.gridH;
        var fctx = fogCanvas.getContext('2d');
        fctx.clearRect(0, 0, fog.gridW, fog.gridH);
        fctx.fillStyle = 'rgba(14, 12, 17, 0.94)';
        for (var fy = 0; fy < fog.gridH; fy++) {
          for (var fx = 0; fx < fog.gridW; fx++) {
            if (fog.explored.charAt(fy * fog.gridW + fx) !== '1') {
              fctx.fillRect(fx, fy, 1, 1);
            }
          }
        }
        fog._dirty = false;
      }
      ctx.save();
      // На політичній карті туман війни м'яко приглушується, щоб кордони Королівств і регіонів завжди були чіткі
      ctx.globalAlpha = Math.max(0.24, 1 - politicalAlpha * 0.74);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, 0, 0, world.width * ts, world.height * ts);
      ctx.restore();
    }

    // Назви Королівств та географічних регіонів (Західне Прикордоння, Східний Тракт тощо) малюємо ПОВЕРХ туману
    drawKingdomLabels(ctx, state, camera.zoom, politicalAlpha);
    drawRegionLabels(ctx, state, camera.zoom, politicalAlpha);

    if (Array.isArray(state.worldDiscoveries) && state.worldDiscoveries.length) {
      drawWorldDiscoveries(ctx, state, camera.zoom, timeSec);
    }
    if (Array.isArray(state.monsterHunts) && state.monsterHunts.length) {
      drawMonsterHunts(ctx, state, camera.zoom, timeSec);
    }
    if (Array.isArray(state.storyQuests) && state.storyQuests.length) {
      drawStoryQuestBeacons(ctx, state, camera.zoom, timeSec);
    }

    drawPartyToken(ctx, state, camera.zoom, timeSec);
    drawPlannedPathBadge(ctx, state, camera.zoom);

    ctx.restore();

    var vig = ctx.createRadialGradient(cssW * 0.5, cssH * 0.5, Math.min(cssW, cssH) * 0.35, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(6, 5, 8, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cssW, cssH);

    drawPoliticalLegend(ctx, cssW, cssH, politicalAlpha);

    // Атмосферне забарвлення пори року (Зима — сніг, Осінь — золото, Весна — роса)
    var sInfo = (DG.Utils && DG.Utils.getSeasonInfo && state.date) ? DG.Utils.getSeasonInfo(state.date.month) : null;
    if (sInfo) {
      if (sInfo.tint) {
        ctx.fillStyle = sInfo.tint;
        ctx.fillRect(0, 0, cssW, cssH);
      }
      if (sInfo.id === 'winter' || sInfo.id === 'autumn') {
        var pCount = sInfo.id === 'winter' ? 42 : 20;
        ctx.fillStyle = sInfo.id === 'winter' ? 'rgba(238, 246, 255, 0.65)' : 'rgba(218, 128, 44, 0.52)';
        for (var si = 0; si < pCount; si++) {
          var sx = ((si * 97 + timeSec * (sInfo.id === 'winter' ? 22 : 30) * (1 + (si % 3) * 0.3)) % (cssW + 30)) - 15;
          var sy = ((si * 67 + timeSec * (sInfo.id === 'winter' ? 38 : 24) * (1 + (si % 2) * 0.4)) % (cssH + 30)) - 15;
          ctx.beginPath();
          ctx.arc(sx, sy, sInfo.id === 'winter' ? (1.4 + (si % 2) * 0.8) : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Атмосферне освітлення та попіл під час Глобальної Кризи
    if (state && DG.World && typeof DG.World.getDayPhaseInfo === 'function') {
      var phaseInfo = DG.World.getDayPhaseInfo(state);
      if (phaseInfo && phaseInfo.tint) {
        ctx.save();
        ctx.fillStyle = phaseInfo.tint;
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.restore();
      }
    }

    if (state.crisis && state.crisis.active && DG.Data.CRISES && DG.Data.CRISES[state.crisis.active]) {
      var cInfo = DG.Data.CRISES[state.crisis.active];
      ctx.fillStyle = cInfo.tint || 'rgba(140, 30, 20, 0.14)';
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.fillStyle = cInfo.id === 'greenskin_invasion'
        ? 'rgba(130, 210, 90, 0.32)'
        : (cInfo.id === 'undead_scourge' ? 'rgba(165, 130, 235, 0.30)' : 'rgba(255, 130, 60, 0.36)');
      for (var ei = 0; ei < 18; ei++) {
        var ex = ((ei * 137 + timeSec * (18 + (ei % 5) * 4)) % (cssW + 40)) - 20;
        var ey = ((ei * 89 + timeSec * (12 + (ei % 3) * 5)) % (cssH + 40)) - 20;
        ctx.beginPath();
        ctx.arc(ex, ey, 1.5 + (ei % 2), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function screenToWorld(canvas, camera, sx, sy) {
    var cssW = canvas.clientWidth || 800;
    var cssH = canvas.clientHeight || 600;
    return {
      x: (sx - cssW * 0.5) / camera.zoom + camera.x,
      y: (sy - cssH * 0.5) / camera.zoom + camera.y
    };
  }

  function drawOutpostSprite(ctx, outpost, state, zoom, timeSec) {
    if (!outpost || !state || !state.world) return;
    var ts = state.world.tileSize || DG.World.TILE_SIZE;
    var cx = outpost.x * ts + ts * 0.5;
    var cy = outpost.y * ts + ts * 0.5;
    var scale = DG.Utils.clamp(1 / Math.sqrt(Math.max(0.06, zoom)), 0.9, 3.6);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = 'rgba(229, 195, 123, ' + (0.65 + Math.sin(timeSec * 3) * 0.2) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.stroke();

    var bImg = (DG.Assets && outpost.baseType && outpost.baseType !== 'mercenary_camp' && DG.Assets.getBaseImage)
      ? DG.Assets.getBaseImage(outpost.baseType)
      : null;
    if (!bImg && DG.Assets && typeof DG.Assets.getImage === 'function') bImg = DG.Assets.getImage('loc_outpost');
    if (bImg) {
      ctx.drawImage(bImg, -68, -94, 136, 136);
    } else {
      // Живописний укріплений аванпост: сторожова вежа + частокіл + похідні намети + прапор Дому
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 34, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#634427';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 6, 28, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Вежа аванпосту
      ctx.fillStyle = '#7c7468';
      ctx.fillRect(-10, -26, 20, 34);
      ctx.fillStyle = '#9e9587';
      ctx.fillRect(-10, -26, 9, 34);
      ctx.fillStyle = '#593927';
      ctx.beginPath();
      ctx.moveTo(-14, -25); ctx.lineTo(0, -39); ctx.lineTo(14, -25); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffcc66';
      ctx.fillRect(-2, -16, 4, 6);
      // Похідний намет
      ctx.fillStyle = '#9c8462';
      ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(19, -8); ctx.lineTo(28, 8); ctx.closePath(); ctx.fill();
      // Прапор Дому
      var opCol = (state.dynasty && state.dynasty.heraldry && state.dynasty.heraldry.primary) || '#8c2d2d';
      ctx.strokeStyle = '#d4b572';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(0, -54); ctx.stroke();
      ctx.fillStyle = opCol;
      ctx.beginPath(); ctx.moveTo(0, -53); ctx.lineTo(15, -49 + Math.sin(timeSec * 5) * 2); ctx.lineTo(0, -45); ctx.closePath(); ctx.fill();
    }

    var lbl = '▲ ' + (outpost.name || 'Аванпост');
    ctx.font = 'bold 10.5px Georgia, serif';
    var tw = ctx.measureText(lbl).width + 12;
    ctx.fillStyle = 'rgba(14, 12, 17, 0.9)';
    ctx.fillRect(-tw * 0.5, 36, tw, 17);
    ctx.strokeStyle = '#e5c37b';
    ctx.lineWidth = 1;
    ctx.strokeRect(-tw * 0.5, 36, tw, 17);
    ctx.fillStyle = '#f6dc97';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, 0, 44.5);
    ctx.restore();
  }

  function getOutpostAtWorld(world, wx, wy) {
    if (!world || !Array.isArray(world.outposts)) return null;
    var ts = world.tileSize;
    return world.outposts.find(function (op) {
      var ox = op.x * ts + ts * 0.5;
      var oy = op.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, ox, oy) <= 62;
    }) || null;
  }

  function getCastleAtWorld(world, wx, wy) {
    var ts = world.tileSize;
    return world.castles.find(function (c) {
      var cx = c.x * ts + ts * 0.5;
      var cy = c.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, cx, cy) <= (c.isCapital ? 96 : 78);
    }) || null;
  }

  function getPoiAtWorld(world, wx, wy) {
    if (!world || !Array.isArray(world.pois)) return null;
    var ts = world.tileSize;
    return world.pois.find(function (p) {
      if (p.defeated) return false;
      var px = p.x * ts + ts * 0.5;
      var py = p.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, px, py) <= 62;
    }) || null;
  }

  function centerOn(camera, wx, wy, world) {
    var maxX = world.width * world.tileSize;
    var maxY = world.height * world.tileSize;
    camera.x = DG.Utils.clamp(wx, 0, maxX);
    camera.y = DG.Utils.clamp(wy, 0, maxY);
  }

  function drawRoamingParty(ctx, rp, state, zoom, timeSec) {
    var bob = Math.abs(Math.sin(timeSec * 7 + rp.x)) * 2;
    var scale = DG.Utils.clamp(1 / Math.sqrt(Math.max(0.18, zoom)), 1, 2.0) * getModelScale();
    var isTarget = state.activeContract && state.activeContract.targetRoamingId === rp.id;
    var isPursuit = state.party && state.party.pursuitTargetId === rp.id;

    if (isPursuit) {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 90, 90, 0.8)';
      ctx.lineWidth = Math.max(1.8, 1.8 / Math.max(0.25, zoom));
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(state.party.px, state.party.py);
      ctx.lineTo(rp.px, rp.py);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(rp.px, rp.py - bob);
    ctx.scale(scale, scale);

    if (isTarget || isPursuit || rp.isCrisis || (rp.kind === 'player_caravan' && rp.underAttack) || rp.kind === 'bounty_hunter' || rp.kind === 'wandering_hero') {
      ctx.strokeStyle = (rp.kind === 'player_caravan' && rp.underAttack)
        ? ('rgba(255, 68, 68, ' + (0.55 + Math.abs(Math.sin(timeSec * 7)) * 0.45) + ')')
        : (rp.kind === 'wandering_hero'
          ? (rp.heraldryColor || '#e8c468')
          : (isPursuit || rp.kind === 'bounty_hunter' ? '#ff645c' : (rp.isCrisis ? '#e05252' : '#e5c37b')));
      ctx.lineWidth = (rp.kind === 'player_caravan' && rp.underAttack) ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, (rp.isCrisis || rp.underAttack) ? 16 + Math.sin(timeSec * 5) * 2 : 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    var spMods = (DG.Council && DG.Council.getModifiers) ? DG.Council.getModifiers(state) : null;
    if (spMods && spMods.spymasterSkill > 0 && rp.hostile && state.party && DG.Utils.dist(state.party.tileX, state.party.tileY, rp.x, rp.y) <= (12 + Math.floor(spMods.spymasterSkill * 0.5))) {
      ctx.strokeStyle = 'rgba(235, 175, 65, ' + (0.45 + Math.abs(Math.sin(timeSec * 4)) * 0.45) + ')';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    var pawnKey = DG.Assets ? DG.Assets.getPawnSpriteKey(rp) : 'pawn_patrol';
    var packPawnImg = (DG.Assets && typeof DG.Assets.getImage === 'function')
      ? (DG.Assets.getImage(pawnKey) || DG.Assets.getImage(rp.hostile ? 'pawn_enemy' : 'pawn_patrol'))
      : null;

    if (packPawnImg) {
      var pw = 78;
      ctx.drawImage(packPawnImg, -pw * 0.5, -pw * 0.87, pw, pw);
    } else {
      var rpPortrait = null;
      if (DG.Assets && typeof DG.Assets.getPortraitImage === 'function') {
        if (rp.commander && typeof DG.Assets.getUnifiedCombatImage === 'function') {
          rpPortrait = DG.Assets.getUnifiedCombatImage(rp.commander);
        }
        if (!rpPortrait) {
          var pKey = 'warrior_footman';
          if (rp.kind === 'vampire_coven') pKey = 'vampire';
          else if (rp.kind === 'werewolf_pack') pKey = 'werewolf';
          else if (rp.kind === 'witch_coven') pKey = 'witch';
          else if (rp.kind === 'inquisitor_squad') pKey = 'paladin';
          else if (rp.kind === 'caravan' || rp.kind === 'player_caravan') pKey = 'merchant';
          else if (rp.kind === 'wandering_hero') pKey = 'mercenary';
          else if (rp.category === 'orc') pKey = 'orc';
          else if (rp.category === 'undead') pKey = 'undead';
          else if (rp.category === 'beast' || rp.kind === 'beast_pack') pKey = 'beast';
          else if (rp.hostile) pKey = 'bandit';
          else pKey = 'noble';
          rpPortrait = DG.Assets.getPortraitImage(pKey);
        }
      }

      if (rpPortrait && DG.Assets && typeof DG.Assets.drawCombatBustFigurine === 'function') {
        DG.Assets.drawCombatBustFigurine(ctx, rpPortrait, -20, -44, 40, 44, {
          isPlayerSide: !rp.hostile,
          isActive: Boolean(isTarget || isPursuit || rp.isCrisis || rp.kind === 'wandering_hero'),
          heraldryColor: rp.heraldryColor || (rp.hostile ? '#c94a4a' : '#d4b572')
        });
      } else {
        ctx.fillStyle = rp.hostile ? '#2e1616' : '#1b222c';
        ctx.fillRect(-12, -32, 24, 30);
        ctx.strokeStyle = rp.heraldryColor || (rp.hostile ? '#d9534f' : '#d4b572');
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-12, -32, 24, 30);
      }
    }

    if (rp.commander && (rp.kind === 'noble_hunt' || rp.kind === 'noble_entourage')) {
      ctx.strokeStyle = rp.commander.isKing ? '#f5cf6b' : (rp.heraldryColor || '#d4af5e');
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 8, 25, 9, 0, 0, Math.PI * 2);
      ctx.stroke();

      var cmdLabel = (rp.commander.isKing ? '♛ ' : '◆ ') + rp.commander.name;
      ctx.font = 'bold 10.5px Georgia, serif';
      var tw = Math.min(130, ctx.measureText(cmdLabel).width + 10);
      ctx.fillStyle = 'rgba(20, 15, 11, 0.86)';
      ctx.fillRect(-tw * 0.5, -42, tw, 15);
      ctx.strokeStyle = rp.commander.isKing ? '#f5cf6b' : '#b89448';
      ctx.lineWidth = 1;
      ctx.strokeRect(-tw * 0.5, -42, tw, 15);
      ctx.fillStyle = '#f2e4c4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cmdLabel, 0, -34.5);
    }

    ctx.restore();
  }

  function drawBattleMarkers(ctx, state, zoom, isFogged, timeSec) {
    var world = state.world;
    if (!world || !Array.isArray(world.battleMarkers)) return;
    var ts = world.tileSize;
    var scale = DG.Utils.clamp(1 / Math.sqrt(Math.max(0.25, zoom)), 1, 1.8);
    world.battleMarkers.forEach(function (mk) {
      if (isFogged && DG.World && DG.World.isTileExplored && !DG.World.isTileExplored(state, mk.x, mk.y)) return;
      var mx = mk.x * ts + ts * 0.5;
      var my = mk.y * ts + ts * 0.5;
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(scale, scale);
      ctx.fillStyle = mk.lordDied ? 'rgba(130, 22, 22, 0.88)' : 'rgba(26, 22, 28, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = mk.isBoss ? '#f0cf70' : (mk.lordDied ? '#ff7070' : '#b59d70');
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = mk.isBoss ? '#f0cf70' : '#e8dec9';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mk.lordDied ? '☩' : '‡', 0, 0.5);
      ctx.restore();
    });
  }

  function drawStoryQuestBeacons(ctx, state, zoom, timeSec) {
    if (!state || !state.world || !Array.isArray(state.storyQuests)) return;
    var ts = state.world.tileSize;
    var zoomComp = 1 / Math.max(0.32, Math.min(1.0, zoom));
    var pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 4.2);

    state.storyQuests.forEach(function (q) {
      if (!q || typeof q.targetX !== 'number' || typeof q.targetY !== 'number') return;
      var cx = q.targetX * ts + ts * 0.5;
      var cy = q.targetY * ts + ts * 0.5;
      var isDark = q.category === 'transformation' && q.natureType !== 'paladin' && q.natureType !== 'forest_guardian';
      var isNature = q.natureType === 'forest_guardian';
      var ringColor = isDark ? 'rgba(214, 52, 74, ' : (isNature ? 'rgba(72, 186, 114, ' : 'rgba(235, 190, 74, ');
      var fillCol = isDark ? '#54121d' : (isNature ? '#174027' : '#3d2c10');
      var strokeCol = isDark ? '#f06a7c' : (isNature ? '#7ae0a0' : '#f2cf6d');
      var rOuter = (36 + pulse * 6) * Math.min(1.5, zoomComp);
      var bobY = Math.sin((timeSec || 0) * 3.2) * 3.0;

      ctx.save();
      // Делікатне пласке ґрунтове сяйво під фундаментом (не перекриває стіни замку!)
      ctx.strokeStyle = ringColor + (0.38 + pulse * 0.40).toFixed(2) + ')';
      ctx.lineWidth = 2.0 * Math.min(1.4, zoomComp);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 16, rOuter, rOuter * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Компактний кований знак сюжету високо над дахом замку / поселення
      var badgeY = cy - 68 * Math.min(1.25, zoomComp) + bobY;
      var badgeR = 11 * Math.min(1.35, zoomComp);
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, badgeY, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold ' + Math.round(12 * Math.min(1.35, zoomComp)) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(q.requiresBattle && !q.battleWon ? '‡' : '§', cx, badgeY + 0.5);

      // Акуратний підпис сюжету на середніх/близьких зумах
      if (zoom >= 0.45) {
        var shortTitle = (q.title || 'Сюжет').split(':')[0];
        var label = '§ ' + shortTitle;
        var fontSize = Math.round(11 * Math.min(1.3, zoomComp));
        ctx.font = 'bold ' + fontSize + 'px Georgia, serif';
        var tw = ctx.measureText(label).width;
        var padX = 7 * Math.min(1.25, zoomComp);
        var boxH = fontSize + 7;
        var boxY = badgeY - badgeR - boxH - 4;
        ctx.fillStyle = 'rgba(20, 14, 10, 0.90)';
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.rect(cx - tw * 0.5 - padX, boxY, tw + padX * 2, boxH);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8e6bd';
        ctx.fillText(label, cx, boxY + boxH * 0.5 + 0.5);
      }
      ctx.restore();
    });
  }

  function getStoryQuestAtWorld(state, wx, wy) {
    if (!state || !state.world || !Array.isArray(state.storyQuests)) return null;
    var ts = state.world.tileSize;
    return state.storyQuests.find(function (q) {
      if (!q || typeof q.targetX !== 'number' || typeof q.targetY !== 'number') return false;
      var cx = q.targetX * ts + ts * 0.5;
      var cy = q.targetY * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, cx, cy) <= 32 || DG.Utils.dist(wx, wy, cx, cy - 68) <= 24;
    }) || null;
  }

  function getBattleMarkerAtWorld(world, wx, wy) {
    if (!world || !Array.isArray(world.battleMarkers)) return null;
    var ts = world.tileSize;
    return world.battleMarkers.find(function (mk) {
      var mx = mk.x * ts + ts * 0.5;
      var my = mk.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, mx, my) <= 18;
    }) || null;
  }

  function getRoamingPartyAtWorld(world, wx, wy) {
    if (!world || !Array.isArray(world.roamingParties)) return null;
    return world.roamingParties.find(function (rp) {
      return DG.Utils.dist(wx, wy, rp.px, rp.py) <= 34;
    }) || null;
  }

  var cacheInvalidateTimer = null;
  if (DG.Assets && typeof DG.Assets.onLoad === 'function') {
    DG.Assets.onLoad(function (k) {
      if (!k) return;
      if (k.indexOf('map_') === 0 || k.indexOf('loc_') === 0 || k.indexOf('pawn_') === 0 ||
          k.indexOf('prop_') === 0 || k.indexOf('herald_') === 0) {
        if (typeof setTimeout === 'function') {
          if (cacheInvalidateTimer) clearTimeout(cacheInvalidateTimer);
          cacheInvalidateTimer = setTimeout(function () {
            cacheInvalidateTimer = null;
            clearAllCaches();
          }, 150);
        } else {
          clearAllCaches();
        }
      }
    });
  }

  function drawWorldDiscoveries(ctx, state, zoom, timeSec) {
    if (!state || !state.world || !Array.isArray(state.worldDiscoveries)) return;
    var ts = state.world.tileSize;
    var zoomComp = 1 / Math.max(0.35, Math.min(1.0, zoom));
    var pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 3.4);

    state.worldDiscoveries.forEach(function (d) {
      if (!d || d.resolved) return;
      var explored = !state.fog || !state.fog.enabled || d.revealed || (DG.World && DG.World.isTileExplored && DG.World.isTileExplored(state, d.x, d.y));
      if (!explored) return;

      var cx = d.x * ts + ts * 0.5;
      var cy = d.y * ts + ts * 0.5;
      var col = d.color || '#e0b254';
      var rRing = (20 + pulse * 5) * Math.min(1.4, zoomComp);
      var bob = Math.sin((timeSec || 0) * 2.8 + d.x) * 2.4;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.45 + pulse * 0.35;
      ctx.lineWidth = 1.8 * Math.min(1.3, zoomComp);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, rRing, rRing * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 1;
      var pinY = cy - 16 * Math.min(1.3, zoomComp) + bob;
      var pinR = 11 * Math.min(1.3, zoomComp);
      ctx.fillStyle = 'rgba(26, 20, 14, 0.92)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, pinY, pinR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff5dc';
      ctx.font = 'bold ' + Math.round(12 * Math.min(1.3, zoomComp)) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.glyph || '?', cx, pinY + 0.5);

      if (zoom >= 0.48) {
        var lbl = d.badge || d.title || 'Знахідка';
        var fSz = Math.round(10.5 * Math.min(1.25, zoomComp));
        ctx.font = 'bold ' + fSz + 'px Georgia, serif';
        var tw = ctx.measureText(lbl).width;
        var padX = 6 * Math.min(1.2, zoomComp);
        var boxH = fSz + 6;
        var boxY = pinY - pinR - boxH - 4;
        ctx.fillStyle = 'rgba(20, 15, 11, 0.88)';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.1;
        ctx.fillRect(cx - tw * 0.5 - padX, boxY, tw + padX * 2, boxH);
        ctx.strokeRect(cx - tw * 0.5 - padX, boxY, tw + padX * 2, boxH);
        ctx.fillStyle = '#f6e7c4';
        ctx.fillText(lbl, cx, boxY + boxH * 0.5 + 0.5);
      }
      ctx.restore();
    });
  }

  function drawMonsterHunts(ctx, state, zoom, timeSec) {
    if (!state || !state.world || !Array.isArray(state.monsterHunts)) return;
    var ts = state.world.tileSize;
    var zoomComp = 1 / Math.max(0.35, Math.min(1.0, zoom));
    var pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 4.5);

    state.monsterHunts.forEach(function (mh) {
      if (!mh || mh.slain || !mh.revealed) return;
      var cx = mh.x * ts + ts * 0.5;
      var cy = mh.y * ts + ts * 0.5;
      var rRing = (24 + pulse * 6) * Math.min(1.45, zoomComp);
      var bob = Math.sin((timeSec || 0) * 3.1 + mh.y) * 2.5;

      ctx.save();
      ctx.strokeStyle = 'rgba(218, 58, 58, ' + (0.48 + pulse * 0.38).toFixed(2) + ')';
      ctx.lineWidth = 2.2 * Math.min(1.35, zoomComp);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 10, rRing, rRing * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();

      var badgeY = cy - 20 * Math.min(1.3, zoomComp) + bob;
      var badgeR = 12 * Math.min(1.3, zoomComp);
      ctx.fillStyle = '#4f1215';
      ctx.strokeStyle = '#f0625d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, badgeY, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffe9c6';
      ctx.font = 'bold ' + Math.round(13 * Math.min(1.3, zoomComp)) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('†', cx, badgeY + 0.5);

      if (zoom >= 0.44) {
        var lbl = '† ' + (mh.name || 'Чудовисько');
        var fSz = Math.round(10.5 * Math.min(1.25, zoomComp));
        ctx.font = 'bold ' + fSz + 'px Georgia, serif';
        var tw = ctx.measureText(lbl).width;
        var padX = 6 * Math.min(1.2, zoomComp);
        var boxH = fSz + 6;
        var boxY = badgeY - badgeR - boxH - 4;
        ctx.fillStyle = 'rgba(34, 12, 14, 0.92)';
        ctx.strokeStyle = '#d9534f';
        ctx.lineWidth = 1.2;
        ctx.fillRect(cx - tw * 0.5 - padX, boxY, tw + padX * 2, boxH);
        ctx.strokeRect(cx - tw * 0.5 - padX, boxY, tw + padX * 2, boxH);
        ctx.fillStyle = '#ffd8c2';
        ctx.fillText(lbl, cx, boxY + boxH * 0.5 + 0.5);
      }
      ctx.restore();
    });
  }

  function getWorldDiscoveryAtWorld(state, wx, wy) {
    if (!state || !state.world || !Array.isArray(state.worldDiscoveries)) return null;
    var ts = state.world.tileSize;
    return state.worldDiscoveries.find(function (d) {
      if (!d || d.resolved) return false;
      var explored = !state.fog || !state.fog.enabled || d.revealed || (DG.World && DG.World.isTileExplored && DG.World.isTileExplored(state, d.x, d.y));
      if (!explored) return false;
      var cx = d.x * ts + ts * 0.5;
      var cy = d.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, cx, cy) <= 28 || DG.Utils.dist(wx, wy, cx, cy - 16) <= 24;
    }) || null;
  }

  function getMonsterHuntAtWorld(state, wx, wy) {
    if (!state || !state.world || !Array.isArray(state.monsterHunts)) return null;
    var ts = state.world.tileSize;
    return state.monsterHunts.find(function (mh) {
      if (!mh || mh.slain || !mh.revealed) return false;
      var cx = mh.x * ts + ts * 0.5;
      var cy = mh.y * ts + ts * 0.5;
      return DG.Utils.dist(wx, wy, cx, cy) <= 30 || DG.Utils.dist(wx, wy, cx, cy - 20) <= 24;
    }) || null;
  }

  DG.Renderer = {
    renderWorld: renderWorld,
    screenToWorld: screenToWorld,
    getCastleAtWorld: getCastleAtWorld,
    getOutpostAtWorld: getOutpostAtWorld,
    getPoiAtWorld: getPoiAtWorld,
    getStoryQuestAtWorld: getStoryQuestAtWorld,
    getWorldDiscoveryAtWorld: getWorldDiscoveryAtWorld,
    getMonsterHuntAtWorld: getMonsterHuntAtWorld,
    getBattleMarkerAtWorld: getBattleMarkerAtWorld,
    getRoamingPartyAtWorld: getRoamingPartyAtWorld,
    centerOn: centerOn,
    invalidateBuffers: invalidateBuffers,
    getPoliticalBlend: getPoliticalBlend
  };
})(window.DG = window.DG || {});
