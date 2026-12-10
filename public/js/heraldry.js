(function (DG) {
  'use strict';

  var shieldCache = {};

  function generateCoatOfArms(rng, usedColors) {
    var colors = DG.Data.HERALDRY_COLORS;
    var available = colors.filter(function (c) {
      return !usedColors || usedColors.indexOf(c) === -1;
    });
    var primary = DG.Utils.pick(available.length ? available : colors, rng);
    var secPool = colors.filter(function (c) { return c !== primary; });
    var secondary = DG.Utils.pick(secPool, rng);
    var accent = DG.Utils.pick(DG.Data.HERALDRY_ACCENTS, rng);
    var division = DG.Utils.pick(DG.Data.HERALDRY_DIVISIONS, rng);
    var emblem = DG.Utils.pick(DG.Data.HERALDRY_EMBLEMS, rng);

    return {
      primary: primary,
      secondary: secondary,
      accent: accent,
      division: division,
      emblem: emblem
    };
  }

  function traceShieldPath(ctx, cx, topY, w, h) {
    var halfW = w * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, topY);
    ctx.lineTo(cx + halfW, topY);
    ctx.lineTo(cx + halfW, topY + h * 0.48);
    ctx.quadraticCurveTo(cx + halfW * 0.92, topY + h * 0.84, cx, topY + h);
    ctx.quadraticCurveTo(cx - halfW * 0.92, topY + h * 0.84, cx - halfW, topY + h * 0.48);
    ctx.closePath();
  }

  function drawEmblem(ctx, cx, cy, r, emblem, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = '#120f12';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();

    if (emblem === 'sword') {
      ctx.fillRect(cx - r * 0.1, cy - r * 0.85, r * 0.2, r * 1.28);
      ctx.fillRect(cx - r * 0.5, cy + r * 0.2, r, r * 0.16);
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 1.05);
      ctx.lineTo(cx + r * 0.14, cy - r * 0.82);
      ctx.lineTo(cx - r * 0.14, cy - r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.62, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'crown') {
      ctx.moveTo(cx - r * 0.65, cy + r * 0.45);
      ctx.lineTo(cx - r * 0.72, cy - r * 0.35);
      ctx.lineTo(cx - r * 0.32, cy + r * 0.05);
      ctx.lineTo(cx, cy - r * 0.58);
      ctx.lineTo(cx + r * 0.32, cy + r * 0.05);
      ctx.lineTo(cx + r * 0.72, cy - r * 0.35);
      ctx.lineTo(cx + r * 0.65, cy + r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (emblem === 'tower') {
      ctx.fillRect(cx - r * 0.42, cy - r * 0.35, r * 0.84, r * 0.95);
      ctx.fillRect(cx - r * 0.52, cy - r * 0.62, r * 0.26, r * 0.28);
      ctx.fillRect(cx - r * 0.13, cy - r * 0.62, r * 0.26, r * 0.28);
      ctx.fillRect(cx + r * 0.26, cy - r * 0.62, r * 0.26, r * 0.28);
      ctx.fillStyle = '#181417';
      ctx.fillRect(cx - r * 0.14, cy + r * 0.12, r * 0.28, r * 0.48);
    } else if (emblem === 'raven') {
      ctx.moveTo(cx, cy - r * 0.25);
      ctx.lineTo(cx - r * 0.85, cy - r * 0.55);
      ctx.lineTo(cx - r * 0.5, cy + r * 0.15);
      ctx.lineTo(cx - r * 0.15, cy + r * 0.05);
      ctx.lineTo(cx, cy + r * 0.7);
      ctx.lineTo(cx + r * 0.15, cy + r * 0.05);
      ctx.lineTo(cx + r * 0.5, cy + r * 0.15);
      ctx.lineTo(cx + r * 0.85, cy - r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.42, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'wolf') {
      ctx.moveTo(cx - r * 0.52, cy - r * 0.65);
      ctx.lineTo(cx - r * 0.18, cy - r * 0.28);
      ctx.lineTo(cx + r * 0.18, cy - r * 0.28);
      ctx.lineTo(cx + r * 0.52, cy - r * 0.65);
      ctx.lineTo(cx + r * 0.6, cy + r * 0.12);
      ctx.lineTo(cx, cy + r * 0.72);
      ctx.lineTo(cx - r * 0.6, cy + r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (emblem === 'skull') {
      ctx.arc(cx, cy - r * 0.14, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - r * 0.3, cy + r * 0.2, r * 0.6, r * 0.42);
      ctx.fillStyle = '#151214';
      ctx.beginPath();
      ctx.arc(cx - r * 0.2, cy - r * 0.12, r * 0.13, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.2, cy - r * 0.12, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'axe') {
      ctx.fillRect(cx - r * 0.09, cy - r * 0.78, r * 0.18, r * 1.56);
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.08, cy - r * 0.42);
      ctx.quadraticCurveTo(cx + r * 0.85, cy - r * 0.7, cx + r * 0.7, cy + r * 0.15);
      ctx.lineTo(cx + r * 0.08, cy - r * 0.02);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.08, cy - r * 0.42);
      ctx.quadraticCurveTo(cx - r * 0.85, cy - r * 0.7, cx - r * 0.7, cy + r * 0.15);
      ctx.lineTo(cx - r * 0.08, cy - r * 0.02);
      ctx.closePath();
      ctx.fill();
    } else {
      // stag
      ctx.moveTo(cx, cy - r * 0.2);
      ctx.lineTo(cx + r * 0.35, cy + r * 0.45);
      ctx.lineTo(cx, cy + r * 0.72);
      ctx.lineTo(cx - r * 0.35, cy + r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.14, cy - r * 0.15);
      ctx.lineTo(cx - r * 0.56, cy - r * 0.75);
      ctx.moveTo(cx - r * 0.35, cy - r * 0.45);
      ctx.lineTo(cx - r * 0.65, cy - r * 0.35);
      ctx.moveTo(cx + r * 0.14, cy - r * 0.15);
      ctx.lineTo(cx + r * 0.56, cy - r * 0.75);
      ctx.moveTo(cx + r * 0.35, cy - r * 0.45);
      ctx.lineTo(cx + r * 0.65, cy - r * 0.35);
      ctx.stroke();
    }

    ctx.restore();
  }

  var heraldryHooked = false;

  function ensureHeraldryAssetsHook() {
    if (heraldryHooked) return;
    if (DG.Assets && typeof DG.Assets.onLoad === 'function') {
      heraldryHooked = true;
      DG.Assets.onLoad(function (k) {
        if (k && k.indexOf('herald_') === 0) shieldCache = {};
      });
    }
  }

  function drawShield(ctx, cx, topY, size, heraldry, opts) {
    if (!heraldry) return;
    ensureHeraldryAssetsHook();
    var allowBitmap = !opts || opts.allowBitmap !== false;
    var w = size;
    var h = size * 1.12;
    var halfW = w * 0.5;

    ctx.save();
    traceShieldPath(ctx, cx, topY, w, h);
    ctx.save();
    ctx.clip();

    ctx.fillStyle = heraldry.primary;
    ctx.fillRect(cx - halfW, topY, w, h);

    ctx.fillStyle = heraldry.secondary;
    if (heraldry.division === 'per_pale') {
      ctx.fillRect(cx, topY, halfW, h);
    } else if (heraldry.division === 'per_fess') {
      ctx.fillRect(cx - halfW, topY + h * 0.48, w, h * 0.55);
    } else if (heraldry.division === 'quarterly') {
      ctx.fillRect(cx, topY, halfW, h * 0.48);
      ctx.fillRect(cx - halfW, topY + h * 0.48, halfW, h * 0.55);
    } else if (heraldry.division === 'chevron') {
      ctx.beginPath();
      ctx.moveTo(cx - halfW, topY + h * 0.72);
      ctx.lineTo(cx, topY + h * 0.25);
      ctx.lineTo(cx + halfW, topY + h * 0.72);
      ctx.lineTo(cx + halfW, topY + h * 0.94);
      ctx.lineTo(cx, topY + h * 0.47);
      ctx.lineTo(cx - halfW, topY + h * 0.94);
      ctx.closePath();
      ctx.fill();
    } else if (heraldry.division === 'cross') {
      ctx.fillRect(cx - w * 0.14, topY, w * 0.28, h);
      ctx.fillRect(cx - halfW, topY + h * 0.36, w, h * 0.2);
    } else if (heraldry.division === 'bend') {
      ctx.beginPath();
      ctx.moveTo(cx - halfW - 4, topY + 6);
      ctx.lineTo(cx + halfW + 4, topY + h * 0.78);
      ctx.lineTo(cx + halfW + 4, topY + h);
      ctx.lineTo(cx - halfW - 4, topY + h * 0.28);
      ctx.closePath();
      ctx.fill();
    }

    var heraldImg = (allowBitmap && DG.Assets && typeof DG.Assets.getHeraldryImage === 'function')
      ? DG.Assets.getHeraldryImage(heraldry.emblem)
      : null;
    if (heraldImg) {
      ctx.save();
      ctx.globalCompositeOperation = 'hard-light';
      ctx.globalAlpha = 0.78;
      ctx.drawImage(heraldImg, cx - halfW, topY, w, h);
      ctx.restore();
    } else {
      drawEmblem(ctx, cx, topY + h * 0.47, size * 0.33, heraldry.emblem, heraldry.accent);
    }

    var grad = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, topY + h);
    grad.addColorStop(0, 'rgba(255, 240, 200, 0.16)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.32)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - halfW, topY, w, h);

    ctx.restore();

    traceShieldPath(ctx, cx, topY, w, h);
    ctx.strokeStyle = '#c8a862';
    ctx.lineWidth = Math.max(1.5, size * 0.08);
    ctx.stroke();

    traceShieldPath(ctx, cx, topY, w, h);
    ctx.strokeStyle = '#1b1410';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function renderShieldToDataURL(heraldry, size) {
    if (!heraldry || typeof document === 'undefined') return '';
    ensureHeraldryAssetsHook();
    var s = size || 36;
    var key = JSON.stringify(heraldry) + '_' + s;
    if (shieldCache[key]) return shieldCache[key];

    var isFileProto = (typeof location !== 'undefined' && location && location.protocol === 'file:');
    var c = document.createElement('canvas');
    c.width = s + 6;
    c.height = Math.round(s * 1.15) + 6;
    var ctx = c.getContext('2d');
    drawShield(ctx, c.width / 2, 3, s, heraldry, { allowBitmap: !isFileProto });
    var url = '';
    try {
      url = c.toDataURL();
    } catch (_taintErr) {
      try {
        ctx.clearRect(0, 0, c.width, c.height);
        drawShield(ctx, c.width / 2, 3, s, heraldry, { allowBitmap: false });
        url = c.toDataURL();
      } catch (_err2) {
        url = '';
      }
    }
    if (url) shieldCache[key] = url;
    return url;
  }

  DG.Heraldry = {
    generateCoatOfArms: generateCoatOfArms,
    drawShield: drawShield,
    renderShieldToDataURL: renderShieldToDataURL
  };
})(window.DG = window.DG || {});
