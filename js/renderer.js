(function (DG) {
  'use strict';

  var CHUNK_TILES = 30;
  var MAX_CACHED_CHUNKS = 30;
  var chunkCache = {};
  var chunkOrder = [];
  var activeSeedKey = null;

  var politicalCanvas = null;
  var politicalKey = null;
  var fogCanvas = null;
  var fogDirtyStamp = null;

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

    // 2. Вода, болота, лісова підстилка й дороги поверх текстури
    for (var ly = 0; ly < tilesH; ly++) {
      var wy = startY + ly;
      for (var lx = 0; lx < tilesW; lx++) {
        var wx = startX + lx;
        var tId = DG.World.getTile(world, wx, wy);
        var tInfo = DG.Data.TERRAIN[tId] || DG.Data.TERRAIN.PLAINS;
        var px = lx * ts;
        var py = ly * ts;

        if (!mapGrassImg || tId === 'OCEAN' || tId === 'WATER') {
          var jitter = (rng() - 0.5) * 0.14;
          ctx.fillStyle = jitter > 0
            ? DG.Utils.lerpColor(tInfo.color, tInfo.accent, jitter * 2)
            : DG.Utils.lerpColor(tInfo.color, '#0c0b0e', -jitter * 2);
          ctx.fillRect(px, py, ts + 0.6, ts + 0.6);
        } else if (tId === 'FOREST') {
          ctx.fillStyle = 'rgba(18, 28, 16, 0.36)';
          ctx.fillRect(px, py, ts + 0.5, ts + 0.5);
        } else if (tId === 'MOUNTAIN') {
          ctx.fillStyle = 'rgba(28, 25, 30, 0.45)';
          ctx.fillRect(px, py, ts + 0.5, ts + 0.5);
        }

        if (tId === 'OCEAN' || tId === 'WATER') {
          var nLand = DG.World.getTile(world, wx, wy - 1);
          var sLand = DG.World.getTile(world, wx, wy + 1);
          var wLand = DG.World.getTile(world, wx - 1, wy);
          var eLand = DG.World.getTile(world, wx + 1, wy);
          var touchesLand = (nLand && nLand !== 'OCEAN' && nLand !== 'WATER') ||
            (sLand && sLand !== 'OCEAN' && sLand !== 'WATER') ||
            (wLand && wLand !== 'OCEAN' && wLand !== 'WATER') ||
            (eLand && eLand !== 'OCEAN' && eLand !== 'WATER');
          if (touchesLand) {
            ctx.fillStyle = tId === 'OCEAN' ? 'rgba(66, 108, 134, 0.32)' : 'rgba(84, 128, 152, 0.28)';
            ctx.fillRect(px, py, ts + 0.5, ts + 0.5);
          }
        }

        if (tId === 'OCEAN') {
          if (rng() < 0.25) {
            ctx.fillStyle = 'rgba(130, 175, 210, 0.08)';
            ctx.fillRect(px + 4, py + 12, ts - 8, 1.5);
          }
        } else if (tId === 'WATER') {
          ctx.fillStyle = 'rgba(130, 170, 195, 0.14)';
          ctx.fillRect(px + 3 + rng() * 8, py + 7 + rng() * 12, 11, 1.5);
        } else if (tId === 'SWAMP') {
          ctx.fillStyle = 'rgba(22, 34, 24, 0.62)';
          ctx.beginPath();
          ctx.ellipse(px + ts * 0.5, py + ts * 0.55, 11, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (tId === 'ROAD') {
          var isRd = function (tx, ty) {
            var rt = DG.World.getTile(world, tx, ty);
            return rt === 'ROAD' || rt === 'STONE_ROAD' || rt === 'BRIDGE';
          };
          var rN = isRd(wx, wy - 1);
          var rS = isRd(wx, wy + 1);
          var rW = isRd(wx - 1, wy);
          var rE = isRd(wx + 1, wy);

          ctx.fillStyle = '#3b2b1a';
          ctx.fillRect(px + 5, py + 5, ts - 10, ts - 10);
          if (rN) ctx.fillRect(px + 5, py, ts - 10, 6);
          if (rS) ctx.fillRect(px + 5, py + ts - 6, ts - 10, 6);
          if (rW) ctx.fillRect(px, py + 5, 6, ts - 10);
          if (rE) ctx.fillRect(px + ts - 6, py + 5, 6, ts - 10);

          ctx.fillStyle = '#ad8c58';
          ctx.fillRect(px + 7, py + 7, ts - 14, ts - 14);
          if (rN) ctx.fillRect(px + 7, py, ts - 14, 8);
          if (rS) ctx.fillRect(px + 7, py + ts - 8, ts - 14, 8);
          if (rW) ctx.fillRect(px, py + 7, 8, ts - 14);
          if (rE) ctx.fillRect(px + ts - 8, py + 7, 8, ts - 14);

          ctx.fillStyle = 'rgba(222, 194, 140, 0.35)';
          ctx.fillRect(px + 11, py + 11, ts - 22, ts - 22);
        } else if (tId === 'STONE_ROAD') {
          var isSRd = function (tx, ty) {
            var rt = DG.World.getTile(world, tx, ty);
            return rt === 'ROAD' || rt === 'STONE_ROAD' || rt === 'BRIDGE';
          };
          var srN = isSRd(wx, wy - 1);
          var srS = isSRd(wx, wy + 1);
          var srW = isSRd(wx - 1, wy);
          var srE = isSRd(wx + 1, wy);

          ctx.fillStyle = '#2d2b28';
          ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
          if (srN) ctx.fillRect(px + 3, py, ts - 6, 4);
          if (srS) ctx.fillRect(px + 3, py + ts - 4, ts - 6, 4);
          if (srW) ctx.fillRect(px, py + 3, 4, ts - 6);
          if (srE) ctx.fillRect(px + ts - 4, py + 3, 4, ts - 6);

          ctx.fillStyle = '#8b8579';
          ctx.fillRect(px + 5, py + 5, ts - 10, ts - 10);
          if (srN) ctx.fillRect(px + 5, py, ts - 10, 6);
          if (srS) ctx.fillRect(px + 5, py + ts - 6, ts - 10, 6);
          if (srW) ctx.fillRect(px, py + 5, 6, ts - 10);
          if (srE) ctx.fillRect(px + ts - 6, py + 5, 6, ts - 10);

          ctx.fillStyle = '#aba496';
          ctx.fillRect(px + 7, py + 7, 6, 6);
          ctx.fillRect(px + 15, py + 7, 6, 6);
          ctx.fillRect(px + 7, py + 15, 6, 6);
          ctx.fillRect(px + 15, py + 15, 6, 6);
        } else if (tId === 'BRIDGE') {
          ctx.fillStyle = '#1b2833';
          ctx.fillRect(px, py, ts, ts);
          if (bridgeImg) {
            ctx.drawImage(bridgeImg, px - 2, py - 2, ts + 4, ts + 4);
          } else {
            ctx.fillStyle = '#8b6239';
            ctx.fillRect(px + 3, py, ts - 6, ts);
            ctx.fillStyle = '#3b2615';
            for (var p = 2; p < ts - 2; p += 5) {
              ctx.fillRect(px + 3, py + p, ts - 6, 1.5);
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
            ctx.strokeStyle = kR !== k1 ? '#d4b572' : DG.Utils.lerpColor(houseColors[o1] || '#7d1a1a', '#f2e0be', 0.25);
            ctx.lineWidth = kR !== k1 ? 3 : 1.6;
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
            ctx.strokeStyle = kB !== k1 ? '#d4b572' : DG.Utils.lerpColor(houseColors[o1] || '#7d1a1a', '#f2e0be', 0.25);
            ctx.lineWidth = kB !== k1 ? 3 : 1.6;
            ctx.beginPath();
            ctx.moveTo(bx1, by1);
            ctx.lineTo(bx1 + ts, by1);
            ctx.stroke();
          }
        }
      }
    }
    ctx.restore();

    // 4. Спрайти лісу й скелястих гір
    for (var ly3 = 0; ly3 < tilesH; ly3++) {
      var wy3 = startY + ly3;
      for (var lx3 = 0; lx3 < tilesW; lx3++) {
        var wx3 = startX + lx3;
        var tid = DG.World.getTile(world, wx3, wy3);
        var ox = lx3 * ts;
        var oy = ly3 * ts;

        if (tid === 'FOREST') {
          if (forestImg) {
            ctx.drawImage(forestImg, ox - 4 + rng() * 6, oy - 10 + rng() * 6, 26, 28);
            ctx.drawImage(forestImg, ox + 6 + rng() * 6, oy - 4 + rng() * 6, 24, 26);
          } else {
            ctx.fillStyle = 'rgba(25, 42, 20, 0.78)';
            ctx.beginPath();
            ctx.ellipse(ox + ts * 0.5, oy + ts * 0.6, 10, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (tid === 'MOUNTAIN') {
          var isCursedMtn = wx3 > world.width * 0.74 && wy3 > world.height * 0.32;
          var useV2M = ((wx3 * 11 + wy3 * 5) & 1) === 1;
          var chosenMtn = isCursedMtn && mtnCursed
            ? mtnCursed
            : (wy3 < world.height * 0.42
              ? ((useV2M && mtnSnow2) ? mtnSnow2 : (mtnSnow1 || mountainImg))
              : ((useV2M && mtnGran2) ? mtnGran2 : (mtnGran1 || mountainImg)));
          if (chosenMtn) {
            var mOffX = ((wx3 * 5 + wy3 * 9) % 5) - 2;
            var mOffY = ((wx3 * 7 + wy3 * 3) % 4) - 2;
            ctx.fillStyle = 'rgba(6, 5, 8, 0.35)';
            ctx.beginPath();
            ctx.ellipse(ox + ts * 0.5 + mOffX, oy + ts * 0.80 + mOffY, 17, 6.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(chosenMtn, ox - 7 + mOffX, oy - 16 + mOffY, 42, 42);
          } else {
            ctx.fillStyle = '#47434d';
            ctx.beginPath();
            ctx.ellipse(ox + ts * 0.5, oy + ts * 0.65, 13, 8, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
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
    var key = seed + '_' + (world.ownerStr ? world.ownerStr.length : 0) + '_' + houses.map(function (h) { return h.heraldry.primary; }).join('');
    if (politicalCanvas && politicalKey === key) return politicalCanvas;

    var scale = 5;
    if (!politicalCanvas) {
      politicalCanvas = document.createElement('canvas');
    }
    politicalCanvas.width = world.width * scale;
    politicalCanvas.height = world.height * scale;
    politicalKey = key;

    var ctx = politicalCanvas.getContext('2d');
    ctx.fillStyle = '#0d151d';
    ctx.fillRect(0, 0, politicalCanvas.width, politicalCanvas.height);

    var domainColors = houses.map(function (h) {
      var kBase = h.kingdomIndex === 0 ? '#274263' : '#6e2424';
      var blended = DG.Utils.lerpColor(h.heraldry.primary, kBase, 0.25);
      return DG.Utils.lerpColor(blended, '#181519', 0.22);
    });

    // 1. Берегова мілина, хвилі та заливка земель кожного феодального Дому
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
            ctx.fillStyle = '#183044';
            ctx.fillRect(x * scale, y * scale, scale, scale);
          } else if (tId === 'WATER') {
            ctx.fillStyle = '#152536';
            ctx.fillRect(x * scale, y * scale, scale, scale);
          } else if (((x * 13 + y * 29) % 19) === 0) {
            ctx.fillStyle = 'rgba(130, 175, 210, 0.08)';
            ctx.fillRect(x * scale, y * scale + 2, scale, 1);
          }
          continue;
        }
        if (oIdx < 0 || !domainColors[oIdx]) continue;

        if (tId === 'STONE_ROAD' || tId === 'BRIDGE') {
          ctx.fillStyle = DG.Utils.lerpColor(domainColors[oIdx], '#a59373', 0.28);
        } else if (tId === 'MOUNTAIN') {
          ctx.fillStyle = DG.Utils.lerpColor(domainColors[oIdx], '#141216', 0.30);
        } else if (tId === 'FOREST') {
          ctx.fillStyle = DG.Utils.lerpColor(domainColors[oIdx], '#162116', 0.16);
        } else {
          ctx.fillStyle = domainColors[oIdx];
        }
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }

    // 1b. Пергаментний шар середньовічного атласу поверх карти
    var parchImg = DG.Assets ? DG.Assets.getImage('map_parchment') : null;
    if (parchImg) {
      ctx.save();
      ctx.globalAlpha = 0.20;
      ctx.globalCompositeOperation = 'overlay';
      var pTile = 320;
      for (var py = 0; py < politicalCanvas.height; py += pTile) {
        for (var px = 0; px < politicalCanvas.width; px += pTile) {
          ctx.drawImage(parchImg, px, py, pTile, pTile);
        }
      }
      ctx.restore();
    }

    // 2. Згладжені кордони між феодалами, берегова лінія та золоті межі двох Королівств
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
            ctx.strokeStyle = 'rgba(218, 198, 152, 0.34)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo((bx + 1) * scale, by * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          } else if (o1 >= 0 && oR !== o1) {
            ctx.strokeStyle = (oR < 0 || kR !== k1) ? '#e6c373' : 'rgba(20, 17, 21, 0.85)';
            ctx.lineWidth = (oR < 0 || kR !== k1) ? 3.2 : 1.5;
            ctx.beginPath();
            ctx.moveTo((bx + 1) * scale, by * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          }
        }
        if (by + 1 < world.height) {
          var oB = DG.World.getOwnerIdx(world, bx, by + 1);
          var kB = DG.World.getKingdomIdx(world, bx, by + 1);
          var bt = DG.World.getTile(world, bx, by + 1);
          var bLand = bt !== 'OCEAN' && bt !== 'WATER';
          if (curLand !== bLand) {
            ctx.strokeStyle = 'rgba(218, 198, 152, 0.34)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(bx * scale, (by + 1) * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          } else if (o1 >= 0 && oB !== o1) {
            ctx.strokeStyle = (oB < 0 || kB !== k1) ? '#e6c373' : 'rgba(20, 17, 21, 0.85)';
            ctx.lineWidth = (oB < 0 || kB !== k1) ? 3.2 : 1.5;
            ctx.beginPath();
            ctx.moveTo(bx * scale, (by + 1) * scale);
            ctx.lineTo((bx + 1) * scale, (by + 1) * scale);
            ctx.stroke();
          }
        }
      }
    }
    ctx.restore();

    return politicalCanvas;
  }

  function drawPoiSprite(ctx, poi, house, zoom, timeSec, isHovered, politicalAlpha, activeContract) {
    var isContractTarget = activeContract && activeContract.targetPoiId === poi.id;
    var isFactionCity = poi.type === 'dwarf_citadel' || poi.type === 'elven_sanctuary' || poi.type === 'orc_stronghold' || poi.type === 'cursed_haven';
    var isTrainingCenter = poi.type === 'royal_academy' || poi.type === 'kennel_falconry' || poi.type === 'ranger_camp';
    if (politicalAlpha > 0.72 && !poi.underThreat && !isHovered && !isContractTarget && !isFactionCity && !isTrainingCenter) return;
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
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, isFactionCity ? 54 : 42, isFactionCity ? 19 : 15, 0, 0, Math.PI * 2);
    ctx.fill();

    var isLairKind = poi.type === 'lair' || poi.type === 'bandit_camp' || poi.type === 'orc_camp' || poi.type === 'graveyard' || poi.type === 'ruins' ||
      poi.type === 'wolf_shrine' || poi.type === 'crimson_crypt' || poi.type === 'black_mire' || poi.type === 'legendary_lair';
    if (isFactionCity) {
      var facKey = (DG.Assets && DG.Assets.getPoiSpriteKey) ? DG.Assets.getPoiSpriteKey(poi) : null;
      var facSprite = facKey ? resolveWorldSprite(facKey, null) : null;
      if (facSprite) {
        var fw = Math.round(186 * getModelScale());
        ctx.drawImage(facSprite, cx - fw * 0.5, cy - Math.round(fw * 0.74), fw, fw);
      } else {
        var facBg = poi.type === 'dwarf_citadel' ? '#3d3428' : (poi.type === 'elven_sanctuary' ? '#193b2a' : (poi.type === 'orc_stronghold' ? '#422518' : '#2d1436'));
        var facRim = poi.type === 'dwarf_citadel' ? '#e5b25d' : (poi.type === 'elven_sanctuary' ? '#70ebae' : (poi.type === 'orc_stronghold' ? '#e87846' : '#d26bf0'));
        ctx.fillStyle = facBg;
        ctx.strokeStyle = facRim;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 20px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff5e0';
        ctx.fillText('✦', cx, cy - 2);
      }
    } else {
      var poiKey = (DG.Assets && DG.Assets.getPoiSpriteKey)
        ? DG.Assets.getPoiSpriteKey(poi)
        : (isLairKind ? 'loc_lair' : 'loc_village');
      var poiSprite = resolveWorldSprite(poiKey, isLairKind ? 'loc_lair' : 'loc_village');
      if (!poiSprite && isLairKind && poiKey !== 'loc_lair') {
        poiSprite = resolveWorldSprite('loc_lair', 'loc_lair');
      }

      if (poiSprite) {
        var pSize = Math.round((isLairKind ? 156 : 148) * getModelScale());
        ctx.drawImage(poiSprite, cx - pSize * 0.5, cy - pSize * 0.76, pSize, pSize);
      } else {
        ctx.fillStyle = isLairKind ? '#4f2424' : '#6e583c';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
      }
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

    if (zoom >= 0.48 || isHovered || poi.underThreat || isFactionCity || isTrainingCenter) {
      var labelScale = DG.Utils.clamp(1 / Math.pow(Math.max(0.05, zoom), 0.72), 1, 7.5);
      ctx.save();
      ctx.translate(cx, cy + (isFactionCity ? 36 : 32));
      ctx.scale(labelScale, labelScale);
      var poiTypePrefix = poi.underThreat
        ? '[!] '
        : (poi.type === 'village' ? '◈ '
          : (poi.type === 'crossroads' || isTrainingCenter ? '❖ '
            : (poi.type === 'ruins' ? '◇ '
              : ((poi.type === 'camp' || poi.type === 'bandit_camp' || poi.type === 'orc_camp') ? '▲ '
                : (isFactionCity ? '✦ '
                  : (isLairKind ? '† ' : ''))))));
      var lbl = poiTypePrefix + poi.name;
      ctx.font = 'bold 10px Georgia, serif';
      var tw = ctx.measureText(lbl).width;
      var bw = tw + 10;
      ctx.fillStyle = poi.underThreat ? 'rgba(96, 18, 18, 0.92)' : 'rgba(14, 12, 16, 0.85)';
      ctx.fillRect(-bw * 0.5, 0, bw, 14);
      ctx.strokeStyle = poi.underThreat ? '#eb6c6c' : (isTrainingCenter ? '#e5c37b' : (isHovered ? '#e5c37b' : '#4a4033'));
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, 0, bw, 14);
      ctx.fillStyle = poi.underThreat ? '#ffe5e5' : (isTrainingCenter ? '#f0cf70' : (isHovered ? '#f0d48f' : '#d5cab4'));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, 0, 7);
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

      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 22, 66, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      var castleKey = isCap ? 'loc_capital' : 'loc_castle';
      var customBaseImg = (castle.isPlayer && state && state.stronghold && state.stronghold.baseType && DG.Assets && typeof DG.Assets.getBaseImage === 'function')
        ? DG.Assets.getBaseImage(state.stronghold.baseType)
        : null;
      var castleImg = customBaseImg || resolveWorldSprite(castleKey, castleKey);
      if (castleImg) {
        var cw = isCap ? 222 : 188;
        ctx.drawImage(castleImg, -cw * 0.5, -cw * 0.72, cw, cw);
      } else {
        ctx.fillStyle = '#5c5763';
        ctx.fillRect(-24, -18, 48, 36);
      }

      var wave = Math.sin(timeSec * 4 + cx) * 2.5;
      ctx.strokeStyle = '#d4b572';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(0, -64);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -63);
      ctx.lineTo(20, -59 + wave);
      ctx.lineTo(15, -55 + wave * 0.6);
      ctx.lineTo(20, -51 + wave);
      ctx.lineTo(0, -53);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    // Герб Дому завжди чіткий (на політичній карті збільшується для огляду)
    var shieldScale = DG.Utils.clamp(1 / Math.pow(Math.max(0.04, zoom), 0.72), 1, 8.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(shieldScale, shieldScale);

    if (house && house.heraldry) {
      DG.Heraldry.drawShield(ctx, politicalAlpha > 0.5 ? 0 : -26, politicalAlpha > 0.5 ? -20 : -22, isCap ? 24 : 18, house.heraldry);
    }

    // Підпис замку / Дому
    var label = politicalAlpha > 0.5 && house
      ? (house.isKing ? 'Король ' + house.lord.name : house.titleType + ' «' + house.name + '»')
      : (isCap ? '♛ ' + castle.name : castle.name);

    ctx.font = 'bold 11.5px Georgia, serif';
    var tw = ctx.measureText(label).width;
    var boxW = tw + 14;
    var boxY = politicalAlpha > 0.5 ? 14 : 44;

    ctx.fillStyle = 'rgba(14, 12, 17, 0.9)';
    ctx.fillRect(-boxW * 0.5, boxY, boxW, 18);
    ctx.strokeStyle = castle.fallenToCrisis ? '#d93838' : (castle.isPlayer ? '#e5c37b' : (isCap ? '#c8a256' : '#5e503d'));
    ctx.lineWidth = castle.fallenToCrisis ? 1.8 : 1;
    ctx.strokeRect(-boxW * 0.5, boxY, boxW, 18);

    ctx.fillStyle = castle.fallenToCrisis ? '#ff8b8b' : (castle.isPlayer ? '#f6dc97' : '#e8dec9');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, boxY + 9);

    if (castle.fallenToCrisis) {
      ctx.save();
      ctx.font = 'bold 10px Tahoma, sans-serif';
      var fLbl = 'ПАВ';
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
      var pLbl = 'ЧУМА';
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
      var tLbl = 'ТУРНІР';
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
      var relColor = rel >= 20 ? '#65b06d' : (rel <= -20 ? '#d25353' : '#cbb584');
      var subText = (house.isAlly ? 'Союз • ' : (house.isFeud ? 'Помста • ' : '')) + 'Дім «' + house.name + '» (' + relStr + ')';
      ctx.font = 'bold 10.5px Tahoma, sans-serif';
      var rw = ctx.measureText(subText).width + 10;
      ctx.fillStyle = 'rgba(11, 9, 13, 0.88)';
      ctx.fillRect(-rw * 0.5, boxY + 19, rw, 15);
      ctx.fillStyle = relColor;
      ctx.fillText(subText, 0, boxY + 26.5);
    } else if (castle.isPlayer) {
      ctx.font = 'italic 10px Georgia, serif';
      ctx.fillStyle = '#e5c37b';
      var baseTitle = (DG.Stronghold && typeof DG.Stronghold.getBaseProfile === 'function' && state)
        ? DG.Stronghold.getBaseProfile(state).name
        : 'Ваш Родовий Замок';
      ctx.fillText(baseTitle, 0, boxY + 26);
    }

    ctx.restore();
    ctx.restore();
  }

  function drawKingdomLabels(ctx, state, zoom, politicalAlpha) {
    if (politicalAlpha < 0.25 || !state.kingdoms) return;
    ctx.save();
    ctx.globalAlpha = DG.Utils.clamp((politicalAlpha - 0.25) / 0.55, 0, 0.95);

    var labelScale = DG.Utils.clamp(1 / Math.max(0.045, zoom), 1.6, 14.0);
    var ts = state.world.tileSize;

    state.kingdoms.forEach(function (k) {
      var cap = state.world.castles[k.index];
      var kx = (state.world.width * 0.5) * ts;
      var ky = k.index === 0 ? (cap.y + 30) * ts : (cap.y - 26) * ts;

      ctx.save();
      ctx.translate(kx, ky);
      ctx.scale(labelScale, labelScale);

      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 8, 12, 0.85)';
      ctx.strokeText(k.name.toUpperCase(), 0, 0);
      ctx.fillStyle = k.index === 0 ? '#a9c7ea' : '#eab1a9';
      ctx.fillText(k.name.toUpperCase(), 0, 0);
      ctx.restore();
    });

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

    ctx.strokeStyle = '#e5c37b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 4 + bob, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(0, 9 + bob, 19, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Фішка загону на глобальній карті завжди використовує статичний PNG без шарів екіпірування (Спосіб А)
    var pawnImg = resolveWorldSprite('pawn_player', null);
    var knightBust = resolveWorldSprite('hero_knight', null);
    if (pawnImg) {
      ctx.drawImage(pawnImg, -43, -72, 86, 86);
    } else if (knightBust) {
      ctx.fillStyle = '#1a1614';
      ctx.beginPath();
      ctx.arc(0, -7, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e5c37b';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.drawImage(knightBust, -18, -28, 36, 36);
    }

    ctx.strokeStyle = '#d7b874';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(12, 4);
    ctx.lineTo(12, -34);
    ctx.stroke();

    var wave = Math.sin(timeSec * 7) * 2;
    ctx.fillStyle = state.dynasty.heraldry.primary;
    ctx.beginPath();
    ctx.moveTo(12, -34);
    ctx.lineTo(27, -29 + wave);
    ctx.lineTo(12, -24);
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
    var est = DG.World.estimateTrip(state.world, [{ x: state.party.tileX, y: state.party.tileY }].concat(path));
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

    if (Array.isArray(world.pois)) {
      var oId = state.originId || 'noble';
      var senseElves = oId === 'leshy' || oId === 'werewolf';
      var senseHaven = oId === 'vampire' || oId === 'necromancer' || oId === 'witch' || oId === 'cursed_knight' || oId === 'plague_doctor';
      world.pois.forEach(function (poi) {
        if (poi.defeated) return;
        var originSensed = Boolean((senseElves && poi.type === 'elven_sanctuary') || (senseHaven && poi.type === 'cursed_haven'));
        if (isFogged && !DG.World.isTileExplored(state, poi.x, poi.y) && !originSensed) return;
        var house = state.houses.find(function (h) { return h.id === poi.houseId; });
        var isHov = hoveredPoi && hoveredPoi.id === poi.id;
        drawPoiSprite(ctx, poi, house, camera.zoom, timeSec, isHov, politicalAlpha, state.activeContract);
      });
    }

    if (Array.isArray(world.battleMarkers)) {
      drawBattleMarkers(ctx, state, camera.zoom, isFogged, timeSec);
    }

    if (state.activeSiege) {
      var sCastle = world.castles.find(function (c) { return c.id === state.activeSiege.castleId; });
      if (sCastle) {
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
        ctx.fillText('❖', sxp, syp + 4);
        ctx.restore();
      });
    }

    if (Array.isArray(world.outposts)) {
      world.outposts.forEach(function (outpost) {
        if (isFogged && !outpost.isPlayer && !DG.World.isTileExplored(state, outpost.x, outpost.y)) return;
        drawOutpostSprite(ctx, outpost, state, camera.zoom, timeSec);
      });
    }

    world.castles.forEach(function (castle) {
      if (isFogged && !castle.isPlayer && !DG.World.isTileExplored(state, castle.x, castle.y)) return;
      var house = state.houses.find(function (h) { return h.id === castle.houseId; });
      var isHov = hoveredCastle && hoveredCastle.id === castle.id;
      castle.hasTournament = Boolean(state.tournament && !state.tournament.completed && state.tournament.castleId === castle.id);
      drawCastleSprite(ctx, castle, house, camera.zoom, timeSec, isHov, politicalAlpha, state);
    });

    drawKingdomLabels(ctx, state, camera.zoom, politicalAlpha);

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
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, 0, 0, world.width * ts, world.height * ts);
      ctx.restore();
    }

    drawPartyToken(ctx, state, camera.zoom, timeSec);
    drawPlannedPathBadge(ctx, state, camera.zoom);

    ctx.restore();

    var vig = ctx.createRadialGradient(cssW * 0.5, cssH * 0.5, Math.min(cssW, cssH) * 0.35, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(6, 5, 8, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cssW, cssH);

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
        ctx.fillRect(0, 0, canvas.width, canvas.height);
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
    if (!bImg) bImg = resolveWorldSprite('loc_outpost', null);
    if (!bImg && DG.Assets && DG.Assets.getBaseImage) bImg = DG.Assets.getBaseImage('mercenary_camp');
    if (!bImg) bImg = resolveWorldSprite('loc_village', 'loc_village');
    if (bImg) {
      ctx.drawImage(bImg, -68, -94, 136, 136);
    } else {
      ctx.fillStyle = '#3c2a1b';
      ctx.beginPath();
      ctx.arc(0, -2, 24, 0, Math.PI * 2);
      ctx.fill();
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

    if (isTarget || isPursuit || rp.isCrisis || (rp.kind === 'player_caravan' && rp.underAttack) || rp.kind === 'bounty_hunter') {
      ctx.strokeStyle = (rp.kind === 'player_caravan' && rp.underAttack)
        ? ('rgba(255, 68, 68, ' + (0.55 + Math.abs(Math.sin(timeSec * 7)) * 0.45) + ')')
        : (isPursuit || rp.kind === 'bounty_hunter' ? '#ff645c' : (rp.isCrisis ? '#e05252' : '#e5c37b'));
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
    ctx.ellipse(0, 9, 20, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    var pawnKey = DG.Assets ? DG.Assets.getPawnSpriteKey(rp) : 'pawn_patrol';
    var pawnImg = resolveWorldSprite(pawnKey, pawnKey === 'pawn_caravan' ? 'pawn_caravan' : null);

    if (pawnImg) {
      var pw = 74;
      ctx.drawImage(pawnImg, -pw * 0.5, -pw * 0.72, pw, pw);
    } else {
      var bustKey = rp.category === 'orc'
        ? 'enemy_orc'
        : (rp.category === 'undead'
          ? 'enemy_skeleton'
          : (rp.category === 'beast' || rp.kind === 'beast_pack'
            ? 'enemy_beast'
            : (rp.hostile ? 'enemy_bandit' : 'hero_militia')));
      var bustImg = resolveWorldSprite(bustKey, null);

      ctx.fillStyle = rp.hostile ? '#2e1616' : '#1b222c';
      ctx.beginPath();
      ctx.arc(0, -4, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rp.heraldryColor || (rp.hostile ? '#d9534f' : '#d4b572');
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (bustImg) {
        ctx.drawImage(bustImg, -15, -22, 30, 30);
      }

      if (!rp.hostile || rp.kind === 'bandit_raider' || rp.isCrisis || rp.kind === 'inquisitor_squad') {
        ctx.strokeStyle = '#d4b572';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(8, 2);
        ctx.lineTo(8, -17);
        ctx.stroke();
        ctx.fillStyle = rp.kind === 'inquisitor_squad' ? '#f5e8ba' : (rp.heraldryColor || '#6e2222');
        ctx.fillRect(8, -17, 9, 5);
      }
      if (rp.kind === 'vampire_coven' || rp.kind === 'werewolf_pack' || rp.kind === 'witch_coven' || rp.kind === 'inquisitor_squad') {
        ctx.strokeStyle = rp.heraldryColor || '#d93848';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, -4, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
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
      ctx.fillText(mk.lordDied ? '✕' : '❖', 0, 0.5);
      ctx.restore();
    });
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

  DG.Renderer = {
    renderWorld: renderWorld,
    screenToWorld: screenToWorld,
    getCastleAtWorld: getCastleAtWorld,
    getOutpostAtWorld: getOutpostAtWorld,
    getPoiAtWorld: getPoiAtWorld,
    getBattleMarkerAtWorld: getBattleMarkerAtWorld,
    getRoamingPartyAtWorld: getRoamingPartyAtWorld,
    centerOn: centerOn,
    invalidateBuffers: invalidateBuffers,
    getPoliticalBlend: getPoliticalBlend
  };
})(window.DG = window.DG || {});
