(function (DG) {
  'use strict';

  var MONTH_NAMES_GENITIVE = [
    'Січня', 'Лютого', 'Березня', 'Квітня',
    'Травня', 'Червня', 'Липня', 'Серпня',
    'Вересня', 'Жовтня', 'Листопада', 'Грудня'
  ];

  var MONTH_NAMES_NOMINATIVE = [
    'Січень', 'Лютий', 'Березень', 'Квітень',
    'Травень', 'Червень', 'Липень', 'Серпень',
    'Вересень', 'Жовтень', 'Листопад', 'Грудень'
  ];

  function hashString(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    var s = (typeof seed === 'string' ? hashString(seed) : (seed >>> 0)) || 1;
    return function () {
      s |= 0;
      s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function randInt(min, max, rng) {
    var r = rng ? rng() : Math.random();
    return Math.floor(r * (max - min + 1)) + min;
  }

  function pick(arr, rng) {
    if (!arr || arr.length === 0) return null;
    var r = rng ? rng() : Math.random();
    return arr[Math.floor(r * arr.length)];
  }

  function createNoise2D(seed) {
    var baseSeed = (seed >>> 0) || 1337;

    function hash2(ix, iy) {
      var h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(baseSeed, 1442695041);
      h = (h ^ (h >>> 13)) >>> 0;
      h = Math.imul(h, 1274126177) >>> 0;
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    }

    function valueNoise(x, y) {
      var ix = Math.floor(x);
      var iy = Math.floor(y);
      var fx = smoothstep(x - ix);
      var fy = smoothstep(y - iy);
      var v00 = hash2(ix, iy);
      var v10 = hash2(ix + 1, iy);
      var v01 = hash2(ix, iy + 1);
      var v11 = hash2(ix + 1, iy + 1);
      var i1 = lerp(v00, v10, fx);
      var i2 = lerp(v01, v11, fx);
      return lerp(i1, i2, fy);
    }

    return function fbm(x, y, octaves) {
      var total = 0;
      var amp = 1;
      var freq = 1;
      var norm = 0;
      var count = octaves || 4;
      for (var i = 0; i < count; i++) {
        total += valueNoise(x * freq, y * freq) * amp;
        norm += amp;
        amp *= 0.5;
        freq *= 2.02;
      }
      return total / norm;
    };
  }

  var SEASONS = {
    spring: {
      id: 'spring',
      name: 'Весна',
      icon: 'timber',
      tint: 'rgba(82, 130, 58, 0.06)',
      speedMult: 1.0,
      offRoadSpeedMult: 0.75,
      foodMult: 1.0,
      fatigueMult: 1.0,
      foodPriceMult: 1.15,
      villageFoodPriceMult: 1.15,
      visionMult: 1.0,
      caravanMult: 1.0,
      tournamentMult: 1.0,
      rainChance: 0.25,
      desc: 'Весна (Березень–Травень): багнюка поза дорогами (-25% швидкості), ціна їжі +15%.'
    },
    summer: {
      id: 'summer',
      name: 'Літо',
      icon: 'amber',
      tint: 'rgba(195, 165, 65, 0.05)',
      speedMult: 1.0,
      offRoadSpeedMult: 1.0,
      foodMult: 1.0,
      fatigueMult: 1.0,
      foodPriceMult: 1.0,
      villageFoodPriceMult: 1.0,
      visionMult: 1.15,
      caravanMult: 1.15,
      tournamentMult: 2.0,
      rainChance: 0.12,
      activityMult: 1.3,
      desc: 'Літо (Червень–Серпень): стандартна швидкість, дальність огляду +15%, частіші турніри.'
    },
    autumn: {
      id: 'autumn',
      name: 'Осінь',
      icon: 'grain',
      tint: 'rgba(182, 108, 38, 0.12)',
      speedMult: 1.0,
      offRoadSpeedMult: 0.95,
      foodMult: 1.0,
      fatigueMult: 1.0,
      foodPriceMult: 1.0,
      villageFoodPriceMult: 0.50,
      visionMult: 0.95,
      caravanMult: 2.0,
      tournamentMult: 1.0,
      rainChance: 0.45,
      desc: 'Осінь (Вересень–Листопад): їжа в селах -50%, караванів удвічі більше, часті дощі й туман у бою.'
    },
    winter: {
      id: 'winter',
      name: 'Зима',
      icon: 'iron',
      tint: 'rgba(195, 222, 245, 0.22)',
      speedMult: 0.80,
      offRoadSpeedMult: 0.80,
      foodMult: 1.30,
      fatigueMult: 1.25,
      foodPriceMult: 1.20,
      villageFoodPriceMult: 1.25,
      visionMult: 0.90,
      caravanMult: 0.75,
      tournamentMult: 0.5,
      rainChance: 0.15,
      desc: 'Зима (Грудень–Лютий): сніг, витрати їжі +30%, втома в бою +25%, швидкість руху -20%.'
    }
  };

  function getSeasonId(month) {
    var m = Number(month) || 4;
    if (m === 12 || m === 1 || m === 2) return 'winter';
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    return 'autumn';
  }

  function getSeasonInfo(month) {
    return SEASONS[getSeasonId(month)] || SEASONS.spring;
  }

  function getSeasonName(month) {
    return getSeasonInfo(month).name;
  }

  function formatDate(date) {
    var mIdx = clamp((date.month || 1) - 1, 0, 11);
    return date.day + ' ' + MONTH_NAMES_GENITIVE[mIdx] + ', ' + date.year + ' р.';
  }

  function formatDateWithSeason(date) {
    return formatDate(date) + ' (' + getSeasonName(date.month) + ')';
  }

  function formatShortDate(date) {
    var mIdx = clamp((date.month || 1) - 1, 0, 11);
    return date.day + '.' + String(mIdx + 1).padStart(2, '0') + '.' + date.year;
  }

  function getMonthName(month) {
    return MONTH_NAMES_NOMINATIVE[clamp((month || 1) - 1, 0, 11)];
  }

  function getLifeStageLabel(age) {
    if (age < 6) return 'Немовля';
    if (age < 13) return 'Дитинство';
    if (age < 18) return 'Юність';
    if (age < 38) return 'Розквіт сил';
    if (age < 55) return 'Зрілість';
    if (age < 68) return 'Похилі роки';
    return 'Глибока старість';
  }

  function getRelationLabel(rel) {
    if (rel >= 60) return 'Вірний союзник';
    if (rel >= 25) return 'Прихильний';
    if (rel > -20) return 'Насторожений';
    if (rel > -55) return 'Ворожий';
    return 'Кровна ворожнеча';
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function lerpColor(hexA, hexB, t) {
    var a = parseInt(hexA.slice(1), 16);
    var b = parseInt(hexB.slice(1), 16);
    var r1 = (a >> 16) & 255, g1 = (a >> 8) & 255, b1 = a & 255;
    var r2 = (b >> 16) & 255, g2 = (b >> 8) & 255, b2 = b & 255;
    var r = Math.round(lerp(r1, r2, t));
    var g = Math.round(lerp(g1, g2, t));
    var bl = Math.round(lerp(b1, b2, t));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  function showToast(text) {
    if (typeof document === 'undefined') return;
    var box = document.getElementById('toast-container');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    box.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function declineNameToken(token, targetCase) {
    var w = String(token || '').trim();
    if (!w) return '';
    if (/^ігор$/i.test(w)) {
      return targetCase === 'dat' ? (w.slice(0, 4) + 'ю') : (w.slice(0, 4) + 'я');
    }
    var last = w.slice(-1);
    var lowerLast = last.toLowerCase();
    var stem = w.slice(0, -1);
    if (lowerLast === 'й') {
      return stem + (targetCase === 'dat' ? 'ю' : 'я');
    }
    if (lowerLast === 'ь') {
      return stem + (targetCase === 'dat' ? 'ю' : 'я');
    }
    if (lowerLast === 'о') {
      return stem + (targetCase === 'dat' ? 'у' : 'а');
    }
    if (lowerLast === 'а') {
      if (targetCase === 'acc') return stem + 'у';
      if (targetCase === 'gen') return stem + 'и';
      return stem + 'і';
    }
    if (lowerLast === 'я') {
      var prevChar = stem.slice(-1).toLowerCase();
      var vowelBefore = /[аеєиіїоуюя']/i.test(prevChar);
      if (targetCase === 'acc') return stem + 'ю';
      return stem + (vowelBefore ? 'ї' : 'і');
    }
    if (/[бвгґджзклмнпрстфхцчшщ]/i.test(lowerLast)) {
      return w + (targetCase === 'dat' ? 'у' : 'а');
    }
    return w;
  }

  function declineName(name, targetCase) {
    var raw = String(name || '').trim();
    if (!raw) return '';
    var parts = raw.split(/\s+/);
    parts[0] = declineNameToken(parts[0], targetCase || 'acc');
    return parts.join(' ');
  }

  function declineNameAcc(name) {
    return declineName(name, 'acc');
  }

  function declineNameGen(name) {
    return declineName(name, 'gen');
  }

  function declineNameDat(name) {
    return declineName(name, 'dat');
  }

  var uidCounter = 1;
  function nextId(prefix) {
    uidCounter += 1;
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + uidCounter;
  }

  DG.Utils = {
    hashString: hashString,
    createRng: createRng,
    clamp: clamp,
    lerp: lerp,
    dist: dist,
    randInt: randInt,
    pick: pick,
    createNoise2D: createNoise2D,
    getSeasonName: getSeasonName,
    getSeasonId: getSeasonId,
    getSeasonInfo: getSeasonInfo,
    SEASONS: SEASONS,
    formatDate: formatDate,
    formatDateWithSeason: formatDateWithSeason,
    formatShortDate: formatShortDate,
    getMonthName: getMonthName,
    getLifeStageLabel: getLifeStageLabel,
    getRelationLabel: getRelationLabel,
    escapeHtml: escapeHtml,
    lerpColor: lerpColor,
    showToast: showToast,
    declineNameAcc: declineNameAcc,
    declineNameGen: declineNameGen,
    declineNameDat: declineNameDat,
    nextId: nextId
  };
})(window.DG = window.DG || {});
