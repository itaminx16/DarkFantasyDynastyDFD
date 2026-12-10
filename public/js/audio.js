(function (DG) {
  'use strict';

  var STORAGE_KEY = 'dynasty_rpg_audio_v1';
  var CROSSFADE_MS = 1500;
  var DARK_ORIGINS = ['vampire', 'necromancer', 'witch', 'werewolf', 'cursed_knight', 'dhampir', 'leshy', 'plague_doctor'];
  var PATHS = {
    map_normal_spring: 'assets/audio/map_normal_spring.mp3',
    map_normal_summer: 'assets/audio/map_normal_summer.mp3',
    map_normal_autumn: 'assets/audio/map_normal_autumn.mp3',
    map_normal_winter: 'assets/audio/map_normal_winter.mp3',
    map_dark_spring: 'assets/audio/map_dark_spring.mp3',
    map_dark_summer: 'assets/audio/map_dark_summer.mp3',
    map_dark_autumn: 'assets/audio/map_dark_autumn.mp3',
    map_dark_winter: 'assets/audio/map_dark_winter.mp3',
    combat_normal: 'assets/audio/combat_normal.mp3',
    combat_dark: 'assets/audio/combat_dark.mp3',
    music_map: 'assets/audio/music_map.mp3',
    music_battle: 'assets/audio/music_battle.mp3',
    sfx_sword: 'assets/audio/sfx_sword.mp3',
    sfx_shield: 'assets/audio/sfx_shield.mp3',
    sfx_arrow: 'assets/audio/sfx_arrow.mp3',
    sfx_hurt: 'assets/audio/sfx_hurt.mp3',
    sfx_coins: 'assets/audio/sfx_coins.mp3'
  };
  var ORIG_PATHS = Object.assign({}, PATHS);
  var TOTAL_REGISTERED_SLOTS = Object.keys(ORIG_PATHS).length;
  var MUSIC_SLOT_KEYS = [
    'map_normal_spring', 'map_normal_summer', 'map_normal_autumn', 'map_normal_winter',
    'map_dark_spring', 'map_dark_summer', 'map_dark_autumn', 'map_dark_winter',
    'combat_normal', 'combat_dark', 'music_map', 'music_battle'
  ];
  var SLOT_DEFS = [
    { key: 'auto', label: 'Автовизначення' },
    { key: 'music_map', label: 'Карта: Усі сезони (Плейлист)' },
    { key: 'map_normal_spring', label: 'Карта: Весна' },
    { key: 'map_normal_summer', label: 'Карта: Літо' },
    { key: 'map_normal_autumn', label: 'Карта: Осінь' },
    { key: 'map_normal_winter', label: 'Карта: Зима' },
    { key: 'map_dark_spring', label: 'Темна карта: Весна' },
    { key: 'map_dark_summer', label: 'Темна карта: Літо' },
    { key: 'map_dark_autumn', label: 'Темна карта: Осінь' },
    { key: 'map_dark_winter', label: 'Темна карта: Зима' },
    { key: 'combat_normal', label: 'Бій: Звичайний' },
    { key: 'combat_dark', label: 'Бій: Темний / Нежить' },
    { key: 'music_battle', label: 'Бій: Усі бої (Плейлист)' },
    { key: 'none', label: 'Вимкнено (не грати)' }
  ];

  var localAudioStatus = {
    mounted: false,
    matchedCount: 0,
    totalFiles: 0,
    totalRegistered: TOTAL_REGISTERED_SLOTS,
    matchedKeys: []
  };
  var localAudioCatalog = [];
  var customSlotAssignments = {};
  var trackNamesBySlot = {};
  var customPlaylists = { map: [], battle: [] };
  var playlistCursor = { map: 0, battle: 0 };
  var disableSynth = false;
  var pendingPlayRetry = false;
  var retryGestureBound = false;
  var previewPlayer = null;
  var previewingTrackId = null;
  var lastPlayError = '';
  var audioChangeListeners = [];

  var mp3Status = {};
  var sharedMusicEl = null;
  var sharedMusicBlessed = false;
  var SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  var sfxPools = {};
  var MAX_SFX_POOL = 4;
  var unlocked = false;
  var initialized = false;
  var activeMode = 'map';
  var activeBranch = 'normal';
  var activeSeason = 'spring';
  var activeTrackKey = 'map_normal_spring';
  var currentPlayingKey = null;
  var currentPlayingSrc = null;
  var lastState = null;
  var muted = false;
  var musicMuted = false;
  var volume = 0.55;
  var musicVolume = 0.55;
  var sfxVolume = 0.70;
  var fadeTimer = null;
  var gestureBound = false;

  var ctx = null;
  var masterGain = null;
  var sfxBus = null;
  var musicBus = null;
  var mapMusicGain = null;
  var battleMusicGain = null;
  var reverbSend = null;
  var noiseBuffer = null;

  var mapDroneTimer = null;
  var mapLuteTimer = null;
  var mapBarIndex = 0;
  var battleMusicTimer = null;
  var battleStepIndex = 0;

  var MIN_GAIN = 0.0001;

  var AUDIO_ASSET_REV = '3';
  var SOUNDTRACK_REV = 3;

  function isLocalAudioUrl(src) {
    if (typeof src !== 'string') return false;
    return src.indexOf('blob:') === 0 || src.indexOf('data:') === 0 || src.indexOf('local://') === 0;
  }

  function formatAssetUrl(src) {
    if (typeof src !== 'string' || !src) return src;
    if (isLocalAudioUrl(src)) return src;
    if (src.indexOf('assets/audio/') === 0 && src.indexOf('?') === -1) {
      return src + '?v=' + AUDIO_ASSET_REV;
    }
    return src;
  }

  function loadSettings() {
    if (typeof localStorage === 'undefined') return;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        saveSettings();
        return;
      }
      var parsed = JSON.parse(raw);
      if (parsed.soundtrackRev !== SOUNDTRACK_REV) {
        // One-time migration when upgrading to the embedded 10-track soundtrack:
        // clear stale muted / disableSynth / old slot assignments so built-in music plays immediately.
        muted = false;
        musicMuted = false;
        disableSynth = false;
        customSlotAssignments = {};
        musicVolume = Math.max(0.55, (typeof parsed.musicVolume === 'number' && !isNaN(parsed.musicVolume)) ? Math.min(1, parsed.musicVolume) : 0.55);
        volume = musicVolume;
        if (typeof parsed.sfxVolume === 'number' && !isNaN(parsed.sfxVolume)) {
          sfxVolume = Math.max(0.2, Math.min(1, parsed.sfxVolume));
        }
        saveSettings();
        return;
      }
      if (typeof parsed.muted === 'boolean') muted = parsed.muted;
      if (typeof parsed.musicMuted === 'boolean') musicMuted = parsed.musicMuted;
      if (typeof parsed.disableSynth === 'boolean') disableSynth = parsed.disableSynth;
      if (parsed.customSlotAssignments && typeof parsed.customSlotAssignments === 'object') {
        customSlotAssignments = Object.assign({}, parsed.customSlotAssignments);
      }
      if (typeof parsed.volume === 'number' && !isNaN(parsed.volume)) {
        volume = Math.max(0, Math.min(1, parsed.volume));
        musicVolume = volume;
      }
      if (typeof parsed.musicVolume === 'number' && !isNaN(parsed.musicVolume)) {
        musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
        volume = musicVolume;
      }
      if (typeof parsed.sfxVolume === 'number' && !isNaN(parsed.sfxVolume)) {
        sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
      }
    } catch (_err) {}
  }

  function saveSettings() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        soundtrackRev: SOUNDTRACK_REV,
        muted: muted,
        musicMuted: musicMuted,
        disableSynth: disableSynth,
        customSlotAssignments: customSlotAssignments,
        volume: musicVolume,
        musicVolume: musicVolume,
        sfxVolume: sfxVolume
      }));
    } catch (_err) {}
  }

  function isDarkState(state) {
    if (!state) return false;
    if (state.originId && DARK_ORIGINS.indexOf(state.originId) !== -1) return true;
    var lordId = state.dynasty && state.dynasty.currentLordId;
    var lordChar = lordId && state.characters ? state.characters[lordId] : null;
    if (lordChar && (lordChar.curse === 'vampire' || lordChar.curse === 'werewolf')) return true;
    if (Array.isArray(state.roster)) {
      var lordFighter = state.roster.find(function (f) { return f && f.isLord; });
      if (lordFighter && (lordFighter.curse === 'vampire' || lordFighter.curse === 'werewolf' || lordFighter.isVampire || lordFighter.isWerewolf)) {
        return true;
      }
    }
    return false;
  }

  function resolveSeason(state) {
    if (DG.World && typeof DG.World.getSeasonModifiers === 'function' && state) {
      var sm = DG.World.getSeasonModifiers(state);
      if (sm && sm.id) return sm.id;
    }
    var m = state && state.date ? Number(state.date.month) : 4;
    if (DG.Utils && typeof DG.Utils.getSeasonInfo === 'function') {
      var si = DG.Utils.getSeasonInfo(m);
      if (si && si.id) return si.id;
    }
    if (m === 12 || m === 1 || m === 2) return 'winter';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'spring';
  }

  function resolveTrackKey(state, modeOverride) {
    var mode = (modeOverride === 'battle' || modeOverride === 'combat') ? 'battle'
      : (modeOverride === 'map' ? 'map' : activeMode);
    var branch = isDarkState(state) ? 'dark' : 'normal';
    if (mode === 'battle') return 'combat_' + branch;
    return 'map_' + branch + '_' + resolveSeason(state);
  }

  function getActiveMusicKey() {
    return activeMode === 'battle' ? 'music_battle' : 'music_map';
  }

  function hasAnyCustomMusic() {
    for (var i = 0; i < MUSIC_SLOT_KEYS.length; i++) {
      var k = MUSIC_SLOT_KEYS[i];
      if (mp3Status[k] === 'available' && isLocalAudioUrl(PATHS[k])) return true;
    }
    return false;
  }

  function buildMusicCandidates() {
    var list = [];
    var seen = {};
    var add = function (k) {
      if (k && !seen[k]) {
        seen[k] = true;
        list.push(k);
      }
    };
    add(activeTrackKey);
    if (activeMode === 'battle') {
      add(activeBranch === 'dark' ? 'combat_normal' : 'combat_dark');
      add('music_battle');
    } else {
      var seasons = ['spring', 'summer', 'autumn', 'winter'];
      for (var si = 0; si < seasons.length; si++) {
        add('map_' + activeBranch + '_' + seasons[si]);
      }
      var otherBranch = activeBranch === 'dark' ? 'normal' : 'dark';
      add('map_' + otherBranch + '_' + activeSeason);
      for (var oi = 0; oi < seasons.length; oi++) {
        add('map_' + otherBranch + '_' + seasons[oi]);
      }
      add('music_map');
    }
    return list;
  }

  function getEffectiveMusicKey() {
    var candidates = buildMusicCandidates();
    // 1. User-uploaded custom audio ALWAYS takes priority over shipped MP3s across all origins, seasons, and battles
    if (hasAnyCustomMusic()) {
      for (var ci = 0; ci < candidates.length; ci++) {
        var ck = candidates[ci];
        if (mp3Status[ck] === 'available' && isLocalAudioUrl(PATHS[ck])) return ck;
      }
      for (var mi = 0; mi < MUSIC_SLOT_KEYS.length; mi++) {
        var mk = MUSIC_SLOT_KEYS[mi];
        if (mp3Status[mk] === 'available' && isLocalAudioUrl(PATHS[mk])) return mk;
      }
    }
    // 2. Shipped built-in MP3 soundtrack (unless user explicitly enabled "only my music")
    if (!disableSynth) {
      for (var bi = 0; bi < candidates.length; bi++) {
        var bk = candidates[bi];
        if (mp3Status[bk] === 'available') return bk;
      }
    }
    return activeTrackKey || getActiveMusicKey();
  }

  function isKeyActiveNow(key) {
    return key === activeTrackKey || key === getEffectiveMusicKey() || key === getActiveMusicKey();
  }

  function isMusicBlocked() {
    return muted || musicMuted || musicVolume <= 0;
  }

  function getTargetMusicVol() {
    return isMusicBlocked() ? 0 : Math.max(0, Math.min(1, musicVolume * 0.65));
  }

  function setGainParam(param, val, now, rampSec) {
    if (!param) return;
    try {
      if (typeof param.cancelScheduledValues === 'function') param.cancelScheduledValues(now);
      if (rampSec > 0 && typeof param.linearRampToValueAtTime === 'function' && typeof param.setValueAtTime === 'function') {
        param.setValueAtTime(typeof param.value === 'number' ? param.value : val, now);
        param.linearRampToValueAtTime(val, now + rampSec);
      } else {
        param.value = val;
      }
    } catch (_err) {
      try { param.value = val; } catch (_e) {}
    }
  }

  function expRampSafe(param, val, endTime) {
    if (!param) return;
    var safeVal = Math.max(MIN_GAIN, val);
    try {
      if (typeof param.exponentialRampToValueAtTime === 'function') {
        param.exponentialRampToValueAtTime(safeVal, endTime);
      } else {
        param.value = safeVal;
      }
    } catch (_err) {
      try { param.value = safeVal; } catch (_e) {}
    }
  }

  function setParamAt(param, val, time) {
    if (!param) return;
    try {
      if (typeof param.setValueAtTime === 'function') param.setValueAtTime(val, time);
      else param.value = val;
    } catch (_err) {
      try { param.value = val; } catch (_e) {}
    }
  }

  function buildNoiseBuffer(audioCtx) {
    var sr = audioCtx.sampleRate || 44100;
    var len = Math.max(1024, Math.floor(sr * 2));
    var buf = audioCtx.createBuffer(1, len, sr);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function buildImpulseBuffer(audioCtx) {
    var sr = audioCtx.sampleRate || 44100;
    var len = Math.max(1024, Math.floor(sr * 1.35));
    var buf = audioCtx.createBuffer(2, len, sr);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var lp = 0;
      for (var i = 0; i < len; i++) {
        var decay = Math.pow(1 - i / len, 2.8);
        var white = (Math.random() * 2 - 1) * decay;
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp;
      }
    }
    return buf;
  }

  function ensureAudioContext() {
    if (ctx) {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try {
          var p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        } catch (_err) {}
      }
      return ctx;
    }

    var Ctor = null;
    if (typeof window !== 'undefined') Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor && typeof AudioContext !== 'undefined') Ctor = AudioContext;
    if (!Ctor) return null;

    try {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 1.0;

      try {
        if (typeof ctx.createDynamicsCompressor === 'function') {
          var comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 18;
          comp.ratio.value = 6;
          comp.attack.value = 0.004;
          comp.release.value = 0.15;
          masterGain.connect(comp);
          comp.connect(ctx.destination);
        } else {
          masterGain.connect(ctx.destination);
        }
      } catch (_compErr) {
        masterGain.connect(ctx.destination);
      }

      sfxBus = ctx.createGain();
      sfxBus.gain.value = muted ? 0 : sfxVolume * 0.95;
      sfxBus.connect(masterGain);

      musicBus = ctx.createGain();
      musicBus.gain.value = isMusicBlocked() ? 0 : musicVolume * 0.62;
      musicBus.connect(masterGain);

      mapMusicGain = ctx.createGain();
      mapMusicGain.gain.value = 0;
      mapMusicGain.connect(musicBus);

      battleMusicGain = ctx.createGain();
      battleMusicGain.gain.value = 0;
      battleMusicGain.connect(musicBus);

      try {
        if (typeof ctx.createConvolver === 'function') {
          var conv = ctx.createConvolver();
          conv.buffer = buildImpulseBuffer(ctx);
          var revFilter = ctx.createBiquadFilter();
          revFilter.type = 'lowpass';
          revFilter.frequency.value = 2200;
          var revReturn = ctx.createGain();
          revReturn.gain.value = 0.26;
          reverbSend = ctx.createGain();
          reverbSend.gain.value = 1.0;
          reverbSend.connect(conv);
          conv.connect(revFilter);
          revFilter.connect(revReturn);
          revReturn.connect(masterGain);
        }
      } catch (_revErr) {
        reverbSend = null;
      }

      noiseBuffer = buildNoiseBuffer(ctx);

      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        var rp = ctx.resume();
        if (rp && typeof rp.catch === 'function') rp.catch(function () {});
      }
    } catch (_initErr) {
      ctx = null;
    }
    return ctx;
  }

  function routeNode(node, bus, revAmount) {
    node.connect(bus);
    if (reverbSend && revAmount > 0 && ctx) {
      var sendG = ctx.createGain();
      sendG.gain.value = revAmount;
      node.connect(sendG);
      sendG.connect(reverbSend);
      return sendG;
    }
    return null;
  }

  function safeDisconnect(node) {
    if (!node) return;
    try { node.disconnect(); } catch (_err) {}
  }

  function playNoiseLayer(opts) {
    if (!ctx || !noiseBuffer) return;
    var t = opts.startTime || ctx.currentTime;
    var dur = Math.max(0.03, opts.duration || 0.12);
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    var flt = ctx.createBiquadFilter();
    flt.type = opts.filterType || 'bandpass';
    setParamAt(flt.frequency, opts.freqStart || 1000, t);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      expRampSafe(flt.frequency, opts.freqEnd, t + dur);
    }
    if (opts.q != null) flt.Q.value = opts.q;

    var g = ctx.createGain();
    setParamAt(g.gain, MIN_GAIN, t);
    var atk = Math.max(0.002, opts.attack || 0.005);
    g.gain.linearRampToValueAtTime(Math.max(MIN_GAIN, opts.gain || 0.3), t + atk);
    expRampSafe(g.gain, MIN_GAIN, t + dur);

    src.connect(flt);
    flt.connect(g);
    var sendG = routeNode(g, opts.bus || sfxBus, opts.reverb || 0);
    src.onended = function () {
      safeDisconnect(src);
      safeDisconnect(flt);
      safeDisconnect(g);
      safeDisconnect(sendG);
    };
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  function playToneLayer(opts) {
    if (!ctx) return;
    var t = opts.startTime || ctx.currentTime;
    var dur = Math.max(0.04, opts.duration || 0.2);
    var osc = ctx.createOscillator();
    osc.type = opts.type || 'sine';
    setParamAt(osc.frequency, opts.freqStart || 440, t);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      expRampSafe(osc.frequency, opts.freqEnd, t + Math.min(dur, opts.pitchTime || dur));
    }

    var flt = null;
    var lastNode = osc;
    if (opts.filterType) {
      flt = ctx.createBiquadFilter();
      flt.type = opts.filterType;
      setParamAt(flt.frequency, opts.filterFreq || 1200, t);
      if (opts.filterEnd) expRampSafe(flt.frequency, opts.filterEnd, t + dur);
      if (opts.q != null) flt.Q.value = opts.q;
      osc.connect(flt);
      lastNode = flt;
    }

    var g = ctx.createGain();
    var atk = Math.max(0.002, opts.attack || 0.004);
    setParamAt(g.gain, MIN_GAIN, t);
    g.gain.linearRampToValueAtTime(Math.max(MIN_GAIN, opts.gain || 0.2), t + atk);
    if (opts.sustainTime && opts.sustainTime > atk) {
      setParamAt(g.gain, Math.max(MIN_GAIN, opts.gain || 0.2), t + opts.sustainTime);
    }
    expRampSafe(g.gain, MIN_GAIN, t + dur);

    lastNode.connect(g);
    var sendG = routeNode(g, opts.bus || sfxBus, opts.reverb || 0);
    osc.onended = function () {
      safeDisconnect(osc);
      safeDisconnect(flt);
      safeDisconnect(g);
      safeDisconnect(sendG);
    };
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  function playSwordSfx() {
    var t = ctx.currentTime;
    var jitter = 0.95 + Math.random() * 0.11;
    // Шар 1: Свист розсіченого повітря
    playNoiseLayer({ startTime: t, duration: 0.11, filterType: 'bandpass', freqStart: 1900 * jitter, freqEnd: 420 * jitter, q: 1.8, attack: 0.012, gain: 0.34, reverb: 0.08 });
    // Шар 2: Високочастотний скрегіт сталі (high-pass noise)
    playNoiseLayer({ startTime: t + 0.02, duration: 0.09, filterType: 'highpass', freqStart: 2700 * jitter, q: 0.9, attack: 0.002, gain: 0.36, reverb: 0.14 });
    // Шар 3: 4 негармонічні металеві обертони леза
    var base = 740 * jitter;
    var partials = [1.0, 2.31, 3.74, 5.18];
    var decays = [0.40, 0.31, 0.24, 0.18];
    var gains = [0.16, 0.12, 0.085, 0.055];
    for (var i = 0; i < partials.length; i++) {
      playToneLayer({
        startTime: t + 0.018,
        duration: decays[i],
        type: i % 2 === 0 ? 'triangle' : 'sine',
        freqStart: base * partials[i],
        freqEnd: base * partials[i] * 0.985,
        filterType: 'highpass',
        filterFreq: 520,
        attack: 0.002,
        gain: gains[i],
        reverb: 0.32
      });
    }
  }

  function playShieldSfx() {
    var t = ctx.currentTime;
    var jitter = 0.95 + Math.random() * 0.10;
    // Шар 1: Глухий удар по дерев'яному корпусу щита
    playToneLayer({ startTime: t, duration: 0.14, pitchTime: 0.12, type: 'triangle', freqStart: 165 * jitter, freqEnd: 52 * jitter, filterType: 'lowpass', filterFreq: 320, attack: 0.002, gain: 0.50, reverb: 0.12 });
    // Шар 2: Хруст дерева та шкіри
    playNoiseLayer({ startTime: t, duration: 0.11, filterType: 'bandpass', freqStart: 480 * jitter, freqEnd: 290, q: 1.4, attack: 0.002, gain: 0.44, reverb: 0.10 });
    // Шар 3: Важкий залізний брязкіт ромби/броні
    playToneLayer({ startTime: t + 0.004, duration: 0.13, type: 'sine', freqStart: 520 * jitter, freqEnd: 485 * jitter, filterType: 'lowpass', filterFreq: 1850, attack: 0.002, gain: 0.15, reverb: 0.20 });
    playToneLayer({ startTime: t + 0.004, duration: 0.10, type: 'triangle', freqStart: 1190 * jitter, freqEnd: 1110 * jitter, filterType: 'lowpass', filterFreq: 1850, attack: 0.002, gain: 0.09, reverb: 0.20 });
  }

  function playArrowSfx() {
    var t = ctx.currentTime;
    var jitter = 0.96 + Math.random() * 0.09;
    // Шар 1: Пружний спуск тятиви
    playToneLayer({ startTime: t, duration: 0.14, pitchTime: 0.08, type: 'triangle', freqStart: 245 * jitter, freqEnd: 108 * jitter, filterType: 'lowpass', filterFreq: 1100, attack: 0.002, gain: 0.28, reverb: 0.10 });
    playToneLayer({ startTime: t, duration: 0.09, pitchTime: 0.06, type: 'sawtooth', freqStart: 310 * jitter, freqEnd: 140 * jitter, filterType: 'lowpass', filterFreq: 950, attack: 0.002, gain: 0.10, reverb: 0.08 });
    // Шар 2: Різкий свист стріли у повітрі
    playNoiseLayer({ startTime: t + 0.015, duration: 0.16, filterType: 'bandpass', freqStart: 3400 * jitter, freqEnd: 1450 * jitter, q: 4.5, attack: 0.006, gain: 0.32, reverb: 0.18 });
    // Шар 3: Шелест оперення
    playNoiseLayer({ startTime: t + 0.01, duration: 0.14, filterType: 'bandpass', freqStart: 950 * jitter, q: 1.2, attack: 0.005, gain: 0.18, reverb: 0.08 });
  }

  function playHurtSfx() {
    var t = ctx.currentTime;
    var jitter = 0.94 + Math.random() * 0.11;
    // Шар 1: Низький глухий удар тіла
    playToneLayer({ startTime: t, duration: 0.16, pitchTime: 0.15, type: 'sine', freqStart: 125 * jitter, freqEnd: 38 * jitter, attack: 0.002, gain: 0.46, reverb: 0.12 });
    playNoiseLayer({ startTime: t, duration: 0.12, filterType: 'lowpass', freqStart: 260 * jitter, q: 0.8, attack: 0.002, gain: 0.34, reverb: 0.10 });
    // Шар 2: Глухий формантний стогін болю
    var voiceOsc = ctx.createOscillator();
    voiceOsc.type = 'sawtooth';
    setParamAt(voiceOsc.frequency, 150 * jitter, t + 0.015);
    expRampSafe(voiceOsc.frequency, 98 * jitter, t + 0.22);

    var f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 540 * jitter;
    f1.Q.value = 4.0;

    var f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 1150 * jitter;
    f2.Q.value = 5.0;

    var vg = ctx.createGain();
    setParamAt(vg.gain, MIN_GAIN, t + 0.015);
    vg.gain.linearRampToValueAtTime(0.14, t + 0.035);
    expRampSafe(vg.gain, MIN_GAIN, t + 0.23);

    voiceOsc.connect(f1);
    voiceOsc.connect(f2);
    f1.connect(vg);
    f2.connect(vg);
    var voiceSend = routeNode(vg, sfxBus, 0.18);
    voiceOsc.onended = function () {
      safeDisconnect(voiceOsc);
      safeDisconnect(f1);
      safeDisconnect(f2);
      safeDisconnect(vg);
      safeDisconnect(voiceSend);
    };
    voiceOsc.start(t + 0.015);
    voiceOsc.stop(t + 0.26);
  }

  function playCoinsSfx() {
    var t = ctx.currentTime;
    var offsets = [0, 0.045, 0.095, 0.145, 0.21];
    var freqs = [2780, 3420, 3110, 3860, 4180];
    var decays = [0.22, 0.26, 0.20, 0.28, 0.34];
    for (var i = 0; i < offsets.length; i++) {
      var ct = t + offsets[i];
      var j = 0.97 + Math.random() * 0.06;
      var f1 = freqs[i] * j;
      var f2 = f1 * 1.92;
      playToneLayer({ startTime: ct, duration: decays[i], type: 'sine', freqStart: f1, freqEnd: f1 * 0.996, attack: 0.002, gain: 0.14, reverb: 0.38 });
      playToneLayer({ startTime: ct, duration: decays[i] * 0.78, type: 'sine', freqStart: f2, freqEnd: f2 * 0.994, attack: 0.002, gain: 0.08, reverb: 0.38 });
      playNoiseLayer({ startTime: ct, duration: 0.03, filterType: 'highpass', freqStart: 5000, q: 1.0, attack: 0.001, gain: 0.10, reverb: 0.20 });
    }
  }

  function playClickSfx() {
    var t = ctx.currentTime;
    playToneLayer({ startTime: t, duration: 0.045, type: 'triangle', freqStart: 920, freqEnd: 460, filterType: 'lowpass', filterFreq: 1800, attack: 0.001, gain: 0.16, reverb: 0.04 });
    playNoiseLayer({ startTime: t, duration: 0.025, filterType: 'bandpass', freqStart: 2200, q: 1.5, attack: 0.001, gain: 0.09, reverb: 0.03 });
  }

  function playHammerSfx() {
    var t = ctx.currentTime;
    var jitter = 0.96 + Math.random() * 0.08;
    playToneLayer({ startTime: t, duration: 0.16, pitchTime: 0.12, type: 'triangle', freqStart: 190 * jitter, freqEnd: 62 * jitter, filterType: 'lowpass', filterFreq: 480, attack: 0.002, gain: 0.45, reverb: 0.18 });
    playToneLayer({ startTime: t + 0.005, duration: 0.28, type: 'sine', freqStart: 1320 * jitter, freqEnd: 1270 * jitter, attack: 0.002, gain: 0.14, reverb: 0.30 });
    playNoiseLayer({ startTime: t, duration: 0.09, filterType: 'bandpass', freqStart: 1100 * jitter, q: 1.3, attack: 0.002, gain: 0.25, reverb: 0.14 });
  }

  function playSynthSfx(name) {
    if (muted || sfxVolume <= 0) return;
    if (!ensureAudioContext()) return;
    try {
      if (name === 'sword') playSwordSfx();
      else if (name === 'shield') playShieldSfx();
      else if (name === 'arrow') playArrowSfx();
      else if (name === 'hurt') playHurtSfx();
      else if (name === 'coins') playCoinsSfx();
      else if (name === 'click') playClickSfx();
      else if (name === 'hammer') playHammerSfx();
    } catch (_err) {}
  }

  // Генеративна середньовічна музика (Карта: дарк-фолк + лютня; Бій: барабани війни)
  var MAP_DRONES = [73.42, 55.00, 58.27, 65.41]; // D2, A1, Bb1, C2
  var LUTE_SCALE = [146.83, 174.61, 196.00, 220.00, 233.08, 261.63, 293.66, 329.63, 349.23]; // D Dorian/Minor

  function scheduleMapDrone() {
    if (!ctx || !mapMusicGain || activeMode !== 'map' || isMusicBlocked()) return;
    var root = MAP_DRONES[mapBarIndex % MAP_DRONES.length];
    mapBarIndex += 1;
    var t = ctx.currentTime;

    // Похмурий орган/віолончель басовий пед (7 сек з нахльостом)
    playToneLayer({
      startTime: t,
      duration: 6.8,
      sustainTime: 3.6,
      type: 'sawtooth',
      freqStart: root,
      filterType: 'lowpass',
      filterFreq: 270,
      filterEnd: 190,
      q: 0.9,
      attack: 1.8,
      gain: 0.22,
      bus: mapMusicGain,
      reverb: 0.35
    });
    playToneLayer({
      startTime: t,
      duration: 6.8,
      sustainTime: 3.5,
      type: 'triangle',
      freqStart: root * 1.498, // квінта
      filterType: 'lowpass',
      filterFreq: 310,
      q: 0.7,
      attack: 2.1,
      gain: 0.12,
      bus: mapMusicGain,
      reverb: 0.40
    });
    // Тихий середньовічний вітер/зал
    playNoiseLayer({
      startTime: t + 0.4,
      duration: 5.5,
      filterType: 'bandpass',
      freqStart: 360,
      freqEnd: 240,
      q: 2.2,
      attack: 2.0,
      gain: 0.028,
      bus: mapMusicGain,
      reverb: 0.45
    });
  }

  function scheduleLutePluck() {
    if (!ctx || !mapMusicGain || activeMode !== 'map' || isMusicBlocked()) return;
    if (Math.random() < 0.22) return; // природні паузи між переборами
    var note = LUTE_SCALE[Math.floor(Math.random() * LUTE_SCALE.length)];
    var t = ctx.currentTime;
    playToneLayer({
      startTime: t,
      duration: 1.55,
      type: 'triangle',
      freqStart: note,
      filterType: 'lowpass',
      filterFreq: 2400,
      filterEnd: 380,
      q: 1.4,
      attack: 0.005,
      gain: 0.15,
      bus: mapMusicGain,
      reverb: 0.48
    });
    playToneLayer({
      startTime: t,
      duration: 0.75,
      type: 'sawtooth',
      freqStart: note * 2,
      filterType: 'lowpass',
      filterFreq: 1600,
      filterEnd: 320,
      q: 1.0,
      attack: 0.004,
      gain: 0.055,
      bus: mapMusicGain,
      reverb: 0.42
    });
    playNoiseLayer({
      startTime: t,
      duration: 0.04,
      filterType: 'bandpass',
      freqStart: 1500,
      q: 1.8,
      attack: 0.002,
      gain: 0.035,
      bus: mapMusicGain,
      reverb: 0.25
    });
  }

  var BATTLE_CELLO_ROOTS = [73.42, 87.31, 82.41, 65.41]; // D2, F2, E2, C2

  function scheduleBattleStep() {
    if (!ctx || !battleMusicGain || activeMode !== 'battle' || isMusicBlocked()) return;
    var step = battleStepIndex % 16;
    var bar = Math.floor(battleStepIndex / 16);
    battleStepIndex += 1;
    var t = ctx.currentTime;

    // Важкий військовий барабан на сильних долях (+ філ в 4-му такті)
    var isHeavy = step === 0 || step === 4 || step === 6 || step === 10 || step === 12 || (bar % 4 === 3 && (step === 14 || step === 15));
    var isTom = step === 2 || step === 8 || step === 11 || step === 13;
    var isRim = step % 2 === 1 && !isHeavy;

    if (isHeavy) {
      playToneLayer({
        startTime: t,
        duration: 0.28,
        pitchTime: 0.19,
        type: 'sine',
        freqStart: step === 0 ? 102 : 92,
        freqEnd: 41,
        attack: 0.003,
        gain: step === 0 ? 0.48 : 0.36,
        bus: battleMusicGain,
        reverb: 0.22
      });
      playNoiseLayer({
        startTime: t,
        duration: 0.09,
        filterType: 'lowpass',
        freqStart: 250,
        q: 1.1,
        attack: 0.002,
        gain: 0.24,
        bus: battleMusicGain,
        reverb: 0.18
      });
    } else if (isTom) {
      playToneLayer({
        startTime: t,
        duration: 0.18,
        pitchTime: 0.12,
        type: 'triangle',
        freqStart: 155,
        freqEnd: 88,
        filterType: 'lowpass',
        filterFreq: 420,
        attack: 0.003,
        gain: 0.22,
        bus: battleMusicGain,
        reverb: 0.24
      });
      playNoiseLayer({
        startTime: t,
        duration: 0.06,
        filterType: 'bandpass',
        freqStart: 520,
        q: 1.4,
        attack: 0.002,
        gain: 0.12,
        bus: battleMusicGain,
        reverb: 0.20
      });
    }

    if (isRim) {
      playNoiseLayer({
        startTime: t,
        duration: 0.04,
        filterType: 'highpass',
        freqStart: 3400,
        q: 0.9,
        attack: 0.002,
        gain: 0.055,
        bus: battleMusicGain,
        reverb: 0.18
      });
    }

    // Напружена низька віолончель/ріг кожні 4 долі
    if (step % 4 === 0) {
      var celloFreq = BATTLE_CELLO_ROOTS[Math.floor(step / 4) % BATTLE_CELLO_ROOTS.length];
      playToneLayer({
        startTime: t,
        duration: 1.05,
        sustainTime: 0.45,
        type: 'sawtooth',
        freqStart: celloFreq,
        filterType: 'lowpass',
        filterFreq: 340,
        filterEnd: 190,
        q: 1.3,
        attack: 0.08,
        gain: 0.14,
        bus: battleMusicGain,
        reverb: 0.28
      });
    }
  }

  function stopSynthMusic(mode) {
    if (!mode || mode === 'map') {
      if (mapDroneTimer) { clearInterval(mapDroneTimer); mapDroneTimer = null; }
      if (mapLuteTimer) { clearInterval(mapLuteTimer); mapLuteTimer = null; }
    }
    if (!mode || mode === 'battle') {
      if (battleMusicTimer) { clearInterval(battleMusicTimer); battleMusicTimer = null; }
    }
  }

  function startSynthMusic(mode) {
    if (isMusicBlocked() || !unlocked) return;
    if (!ensureAudioContext()) return;

    if (mode === 'map') {
      stopSynthMusic('battle');
      if (!mapDroneTimer) {
        scheduleMapDrone();
        mapDroneTimer = setInterval(scheduleMapDrone, 6500);
      }
      if (!mapLuteTimer) {
        scheduleLutePluck();
        mapLuteTimer = setInterval(scheduleLutePluck, 1750);
      }
    } else {
      stopSynthMusic('map');
      if (!battleMusicTimer) {
        scheduleBattleStep();
        battleMusicTimer = setInterval(scheduleBattleStep, 275);
      }
    }
  }

  function notifyAudioUiChanged() {
    for (var i = 0; i < audioChangeListeners.length; i++) {
      try { audioChangeListeners[i](); } catch (_e) {}
    }
  }

  function onAudioChange(cb) {
    if (typeof cb === 'function' && audioChangeListeners.indexOf(cb) === -1) {
      audioChangeListeners.push(cb);
    }
  }

  function bindRetryGesture() {
    if (retryGestureBound || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    retryGestureBound = true;
    var onRetry = function () {
      retryGestureBound = false;
      window.removeEventListener('click', onRetry);
      window.removeEventListener('keydown', onRetry);
      window.removeEventListener('touchend', onRetry);
      unlocked = true;
      ensureAudioContext();
      if (pendingPlayRetry || !sharedMusicEl || (sharedMusicEl.paused && !isMusicBlocked())) {
        pendingPlayRetry = false;
        applyMusicState(true);
      }
    };
    window.addEventListener('click', onRetry, { passive: true });
    window.addEventListener('keydown', onRetry, { passive: true });
    window.addEventListener('touchend', onRetry, { passive: true });
  }

  function isBattleSlotKey(key) {
    return key === 'combat_normal' || key === 'combat_dark' || key === 'music_battle';
  }

  function getSharedMusicEl() {
    if (typeof Audio === 'undefined') return null;
    if (sharedMusicEl) return sharedMusicEl;
    var a = new Audio();
    a.preload = 'auto';
    try { a.setAttribute('playsinline', 'true'); } catch (_e) {}
    a.volume = getTargetMusicVol();
    a.onended = function () {
      var slotKey = a._dgSlotKey || getEffectiveMusicKey();
      var pKey = isBattleSlotKey(slotKey) ? 'battle' : 'map';
      var hasMultiPlaylist = isLocalAudioUrl(a._dgSrc) && customPlaylists[pKey] && customPlaylists[pKey].length > 1;
      if (hasMultiPlaylist && !isMusicBlocked()) {
        advancePlaylistForSlot(slotKey);
      } else if (!a.loop && !isMusicBlocked() && unlocked) {
        try {
          a.currentTime = 0;
          a.play().catch(function () {});
        } catch (_loopErr) {}
      }
    };
    a.onerror = function () {
      var slotKey = a._dgSlotKey;
      var expectedSrc = a._dgSrc;
      if (!expectedSrc || expectedSrc === SILENT_WAV_DATA_URI) return;
      if (isLocalAudioUrl(expectedSrc)) {
        var code = a.error ? a.error.code : '?';
        var tName = (slotKey && trackNamesBySlot[slotKey]) ? trackNamesBySlot[slotKey] : 'ваш файл';
        lastPlayError = 'Браузер не зміг відтворити «' + tName + '» (код ' + code + '). Спробуйте формат .mp3 або .wav.';
        notifyAudioUiChanged();
        return;
      }
      if (slotKey && PATHS[slotKey] === expectedSrc) {
        mp3Status[slotKey] = 'missing';
        applyMusicState(false);
      }
    };
    a.onplaying = function () {
      if (a._dgSrc && a._dgSrc !== SILENT_WAV_DATA_URI) {
        pendingPlayRetry = false;
        lastPlayError = '';
        currentPlayingKey = a._dgSlotKey || getEffectiveMusicKey();
        currentPlayingSrc = a._dgSrc;
        notifyAudioUiChanged();
      }
    };
    sharedMusicEl = a;
    return a;
  }

  function blessSharedMusicEl() {
    if (sharedMusicBlessed || typeof Audio === 'undefined') return;
    var el = getSharedMusicEl();
    if (!el) return;
    sharedMusicBlessed = true;
    // If real music is already loaded/playing, don't disturb its src
    if (el._dgSrc && el._dgSrc !== SILENT_WAV_DATA_URI) return;
    try {
      el._dgSrc = SILENT_WAV_DATA_URI;
      el.src = SILENT_WAV_DATA_URI;
      el.volume = 0;
      var pr = el.play();
      if (pr && typeof pr.then === 'function') {
        pr.then(function () {
          if (el._dgSrc === SILENT_WAV_DATA_URI) {
            try { el.pause(); } catch (_pe) {}
          }
        }).catch(function () {
          sharedMusicBlessed = false;
        });
      }
    } catch (_be) {
      sharedMusicBlessed = false;
    }
  }

  function advancePlaylistForSlot(key) {
    var pKey = isBattleSlotKey(key) ? 'battle' : 'map';
    var modeList = customPlaylists[pKey];
    if (!modeList || modeList.length <= 1) return false;
    playlistCursor[pKey] = (playlistCursor[pKey] + 1) % modeList.length;
    var nextTrack = modeList[playlistCursor[pKey]];
    if (!nextTrack || !nextTrack.url) return false;
    PATHS[key] = nextTrack.url;
    trackNamesBySlot[key] = nextTrack.fileName;
    mp3Status[key] = 'available';
    applyMusicState(true);
    return true;
  }

  function probeMp3(key) {
    if (!PATHS[key]) return;
    var targetSrc = PATHS[key];
    if (isLocalAudioUrl(targetSrc)) {
      mp3Status[key] = 'available';
      return;
    }
    // All 17 built-in MP3 files in ORIG_PATHS ship directly in public/assets/audio/.
    // Mark them available immediately so the first click plays the real track right away
    // without spawning 12 parallel network probes on boot; onerror marks missing if needed.
    if (ORIG_PATHS[key] === targetSrc) {
      if (mp3Status[key] !== 'missing') {
        mp3Status[key] = 'available';
      }
      return;
    }
    if (typeof Audio === 'undefined') return;
    if (mp3Status[key] && mp3Status[key] !== 'unknown') return;
    mp3Status[key] = 'probing';
    try {
      var a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = function () {
        if (PATHS[key] !== targetSrc) return;
        if (mp3Status[key] === 'available') return;
        mp3Status[key] = 'available';
        if (isKeyActiveNow(key) && unlocked && !isMusicBlocked()) {
          applyMusicState(false);
        }
      };
      a.oncanplaythrough = a.onloadedmetadata;
      a.onerror = function () {
        if (PATHS[key] !== targetSrc || isLocalAudioUrl(PATHS[key])) return;
        mp3Status[key] = 'missing';
      };
      a.src = formatAssetUrl(targetSrc);
    } catch (_err) {
      if (PATHS[key] === targetSrc && !isLocalAudioUrl(PATHS[key])) {
        mp3Status[key] = 'missing';
      }
    }
  }

  function probeAllMp3() {
    var shippedKeys = Object.keys(ORIG_PATHS);
    for (var i = 0; i < shippedKeys.length; i++) {
      probeMp3(shippedKeys[i]);
    }
  }

  function classifyAudioFilename(relPath, fileName) {
    var norm = String(relPath || fileName || '').toLowerCase().replace(/\\/g, '/');
    var base = String(fileName || norm.split('/').pop() || '').toLowerCase();
    var stem = base.replace(/\.[^.]+$/, '');
    var cleanStem = stem.replace(/[\s\-]+/g, '_');

    // 1. Exact stem match against built-in keys
    if (ORIG_PATHS[cleanStem]) return { slot: cleanStem, confidence: 'exact' };
    if (ORIG_PATHS[stem]) return { slot: stem, confidence: 'exact' };

    // 2. SFX detection (explicit prefix or sfx folder)
    if (/(^|\/)sfx[_\-/]/.test(norm) || /^sfx[_\-\s]/.test(base)) {
      if (/(sword|blade|slash|hit|меч|удар)/.test(norm)) return { slot: 'sfx_sword', confidence: 'fuzzy' };
      if (/(shield|block|parry|щит|блок)/.test(norm)) return { slot: 'sfx_shield', confidence: 'fuzzy' };
      if (/(arrow|bow|shot|стріл|лук)/.test(norm)) return { slot: 'sfx_arrow', confidence: 'fuzzy' };
      if (/(hurt|pain|damage|wound|ран|біль)/.test(norm)) return { slot: 'sfx_hurt', confidence: 'fuzzy' };
      if (/(coin|gold|money|buy|sell|монет|золот)/.test(norm)) return { slot: 'sfx_coins', confidence: 'fuzzy' };
    }

    var isCombat = /(^|[\s_\-/0-9])(combat|battle|fight|war|boss|arena|skirmish|duel|attack|бій|битва|боїв|бойов|січ|арена|дуель|сутич)/.test(norm);
    var isDark = /(dark|vamp|undead|necro|night|shadow|crypt|blood|werewolf|wolf|witch|curse|doom|plague|gothic|horror|темн|темр|пітьм|тінь|вампір|нежить|некро|ніч|кров|вовкулак|відьм|проклят|морок|чум)/.test(norm);
    var season = null;
    if (/(spring|весна|веснян)/.test(norm)) season = 'spring';
    else if (/(summer|літо|літн)/.test(norm)) season = 'summer';
    else if (/(autumn|fall|осінь|осінн)/.test(norm)) season = 'autumn';
    else if (/(winter|snow|frost|зима|зимов|сніг|мороз)/.test(norm)) season = 'winter';
    var isMap = /(^|[\s_\-/0-9])(map|world|travel|overworld|explore|theme|main|town|village|castle|tavern|camp|ambient|menu|карта|світ|похід|дорог|мандр|тема|головн|міст|замок|таверн)/.test(norm);

    if (isCombat) {
      return { slot: isDark ? 'combat_dark' : 'combat_normal', confidence: 'fuzzy' };
    }
    if (season) {
      return { slot: 'map_' + (isDark ? 'dark' : 'normal') + '_' + season, confidence: 'fuzzy' };
    }
    if (isDark) {
      return { slot: 'map_dark_spring', confidence: 'fuzzy' };
    }
    if (isMap) {
      return { slot: 'music_map', confidence: 'fuzzy' };
    }
    return { slot: null, confidence: 'fallback' };
  }

  function rebuildAudioMappingsFromCatalog() {
    var keys = Object.keys(ORIG_PATHS);
    var nextSrcMap = {};
    var nextNames = {};
    customPlaylists = { map: [], battle: [] };
    playlistCursor = { map: 0, battle: 0 };

    // Reset tracking
    var assignedByTrackId = {};
    var fallbackMusicTracks = [];

    // Pass 1: Explicit user assignments from Settings dropdown
    for (var ti = 0; ti < localAudioCatalog.length; ti++) {
      var tr = localAudioCatalog[ti];
      var manual = customSlotAssignments[tr.id];
      if (manual === 'none') {
        assignedByTrackId[tr.id] = 'none';
        continue;
      }
      if (manual && manual !== 'auto' && ORIG_PATHS[manual]) {
        assignedByTrackId[tr.id] = manual;
        if (manual === 'music_map') customPlaylists.map.push(tr);
        else if (manual === 'music_battle') customPlaylists.battle.push(tr);
        if (!nextSrcMap[manual]) {
          nextSrcMap[manual] = tr.url;
          nextNames[manual] = tr.fileName;
        }
      }
    }

    // Pass 2: Exact & fuzzy auto-classification for tracks on 'auto'
    for (var ai = 0; ai < localAudioCatalog.length; ai++) {
      var atr = localAudioCatalog[ai];
      if (assignedByTrackId[atr.id]) continue;
      var cls = classifyAudioFilename(atr.relPath, atr.fileName);
      if (cls.slot && ORIG_PATHS[cls.slot]) {
        assignedByTrackId[atr.id] = cls.slot;
        if (cls.slot === 'music_map') customPlaylists.map.push(atr);
        else if (cls.slot === 'music_battle') customPlaylists.battle.push(atr);
        if (!nextSrcMap[cls.slot]) {
          nextSrcMap[cls.slot] = atr.url;
          nextNames[cls.slot] = atr.fileName;
        } else if (cls.slot.indexOf('combat_') === 0 || cls.slot === 'music_battle') {
          customPlaylists.battle.push(atr);
        } else if (cls.slot.indexOf('map_') === 0 || cls.slot === 'music_map') {
          customPlaylists.map.push(atr);
        }
      } else {
        fallbackMusicTracks.push(atr);
      }
    }

    // Pass 3: Guaranteed fallback playlist for any arbitrary-named audio files
    if (fallbackMusicTracks.length > 0) {
      if (fallbackMusicTracks.length === 1) {
        var singleTr = fallbackMusicTracks[0];
        if (!nextSrcMap.music_map) {
          nextSrcMap.music_map = singleTr.url;
          nextNames.music_map = singleTr.fileName;
          customPlaylists.map.push(singleTr);
          assignedByTrackId[singleTr.id] = 'music_map';
        }
        if (!nextSrcMap.music_battle && !nextSrcMap.combat_normal && !nextSrcMap.combat_dark) {
          nextSrcMap.music_battle = singleTr.url;
          nextNames.music_battle = singleTr.fileName;
          customPlaylists.battle.push(singleTr);
        }
      } else {
        for (var fi = 0; fi < fallbackMusicTracks.length; fi++) {
          var fTr = fallbackMusicTracks[fi];
          var putBattle = (fi % 2 === 1) && !nextSrcMap.combat_normal && !nextSrcMap.combat_dark;
          var targetPlSlot = putBattle ? 'music_battle' : 'music_map';
          assignedByTrackId[fTr.id] = targetPlSlot;
          if (targetPlSlot === 'music_battle') {
            customPlaylists.battle.push(fTr);
            if (!nextSrcMap.music_battle) {
              nextSrcMap.music_battle = fTr.url;
              nextNames.music_battle = fTr.fileName;
            }
          } else {
            customPlaylists.map.push(fTr);
            if (!nextSrcMap.music_map) {
              nextSrcMap.music_map = fTr.url;
              nextNames.music_map = fTr.fileName;
            }
          }
        }
      }
    }

    // Pass 4: Guaranteed full coverage across ALL 12 map & battle slots whenever the user has uploaded custom music.
    // Prevents shipped MP3s from hijacking uncovered seasons, dark origins, or normal/dark battles.
    var pushUniqueTrack = function (arr, tr) {
      if (!tr || !tr.url) return;
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].id === tr.id) return;
      }
      arr.push(tr);
    };
    var normalMapPool = [];
    var darkMapPool = [];
    var normalBattlePool = [];
    var darkBattlePool = [];
    var allCustomMusic = [];
    for (var pi = 0; pi < localAudioCatalog.length; pi++) {
      var ptr = localAudioCatalog[pi];
      var pSlot = assignedByTrackId[ptr.id];
      if (pSlot === 'none' || (pSlot && pSlot.indexOf('sfx_') === 0)) continue;
      pushUniqueTrack(allCustomMusic, ptr);
      if (pSlot === 'combat_dark') {
        pushUniqueTrack(darkBattlePool, ptr);
      } else if (pSlot === 'combat_normal' || pSlot === 'music_battle') {
        pushUniqueTrack(normalBattlePool, ptr);
      } else if (pSlot && pSlot.indexOf('map_dark_') === 0) {
        pushUniqueTrack(darkMapPool, ptr);
      } else {
        pushUniqueTrack(normalMapPool, ptr);
      }
    }

    var pickFromPools = function (pools, idx) {
      for (var i = 0; i < pools.length; i++) {
        var pool = pools[i];
        if (pool && pool.length > 0) {
          return pool[idx % pool.length];
        }
      }
      return null;
    };

    if (allCustomMusic.length > 0) {
      var seasonNames = ['spring', 'summer', 'autumn', 'winter'];
      for (var sIdx = 0; sIdx < seasonNames.length; sIdx++) {
        var sName = seasonNames[sIdx];
        var normKey = 'map_normal_' + sName;
        if (!nextSrcMap[normKey]) {
          var chosenNorm = pickFromPools([normalMapPool, darkMapPool, allCustomMusic], sIdx);
          if (chosenNorm) {
            nextSrcMap[normKey] = chosenNorm.url;
            nextNames[normKey] = chosenNorm.fileName;
          }
        }
        var darkKey = 'map_dark_' + sName;
        if (!nextSrcMap[darkKey]) {
          var chosenDark = pickFromPools([darkMapPool, normalMapPool, allCustomMusic], sIdx);
          if (chosenDark) {
            nextSrcMap[darkKey] = chosenDark.url;
            nextNames[darkKey] = chosenDark.fileName;
          }
        }
      }
      if (!nextSrcMap.combat_normal) {
        var chosenCB = pickFromPools([normalBattlePool, darkBattlePool, allCustomMusic], 0);
        if (chosenCB) {
          nextSrcMap.combat_normal = chosenCB.url;
          nextNames.combat_normal = chosenCB.fileName;
        }
      }
      if (!nextSrcMap.combat_dark) {
        var chosenCBDark = pickFromPools([darkBattlePool, normalBattlePool, allCustomMusic], darkBattlePool.length > 0 ? 0 : 1);
        if (chosenCBDark) {
          nextSrcMap.combat_dark = chosenCBDark.url;
          nextNames.combat_dark = chosenCBDark.fileName;
        }
      }
      if (!nextSrcMap.music_map) {
        var chosenMap = pickFromPools([normalMapPool, darkMapPool, allCustomMusic], 0);
        if (chosenMap) {
          nextSrcMap.music_map = chosenMap.url;
          nextNames.music_map = chosenMap.fileName;
        }
      }
      if (!nextSrcMap.music_battle) {
        var chosenBat = pickFromPools([normalBattlePool, darkBattlePool, allCustomMusic], 0);
        if (chosenBat) {
          nextSrcMap.music_battle = chosenBat.url;
          nextNames.music_battle = chosenBat.fileName;
        }
      }

      // Build clean deduplicated map & battle playlists for multi-track cycling
      var nextMapPl = [];
      normalMapPool.concat(darkMapPool).forEach(function (t) { pushUniqueTrack(nextMapPl, t); });
      if (!nextMapPl.length) allCustomMusic.forEach(function (t) { pushUniqueTrack(nextMapPl, t); });
      customPlaylists.map = nextMapPl;

      var nextBatPl = [];
      normalBattlePool.concat(darkBattlePool).forEach(function (t) { pushUniqueTrack(nextBatPl, t); });
      if (!nextBatPl.length) allCustomMusic.forEach(function (t) { pushUniqueTrack(nextBatPl, t); });
      customPlaylists.battle = nextBatPl;
    }

    // Apply to PATHS, mp3Status
    var matchedKeys = [];
    var changedAny = false;
    trackNamesBySlot = {};
    lastPlayError = '';
    for (var ki = 0; ki < keys.length; ki++) {
      var k = keys[ki];
      var origPath = ORIG_PATHS[k];
      var nextSrc = nextSrcMap[k] || origPath;
      if (PATHS[k] !== nextSrc) {
        changedAny = true;
        if (sfxPools[k]) delete sfxPools[k];
        PATHS[k] = nextSrc;
      }
      if (nextSrcMap[k]) {
        mp3Status[k] = 'available';
        trackNamesBySlot[k] = nextNames[k] || k;
        matchedKeys.push(k);
      } else {
        if (mp3Status[k] === 'available' && !isLocalAudioUrl(PATHS[k])) {
          mp3Status[k] = 'unknown';
        }
      }
    }

    // If user cleared all custom audio, re-probe shipped MP3s so built-in soundtrack resumes cleanly
    if (allCustomMusic.length === 0 && changedAny) {
      probeAllMp3();
    }

    var activeTracksCount = 0;
    for (var ci = 0; ci < localAudioCatalog.length; ci++) {
      var assignedS = customSlotAssignments[localAudioCatalog[ci].id] || 'auto';
      localAudioCatalog[ci].assignedSlot = assignedS;
      localAudioCatalog[ci].effectiveSlot = assignedByTrackId[localAudioCatalog[ci].id] || 'music_map';
      if (assignedS !== 'none') activeTracksCount++;
    }

    localAudioStatus = {
      mounted: activeTracksCount > 0 && matchedKeys.length > 0,
      matchedCount: activeTracksCount,
      coveredSlots: matchedKeys.length,
      totalFiles: localAudioCatalog.length,
      totalRegistered: TOTAL_REGISTERED_SLOTS,
      matchedKeys: matchedKeys
    };

    if (changedAny || matchedKeys.length > 0) {
      if (matchedKeys.length > 0) {
        stopSynthMusic();
      }
      if (changedAny) {
        currentPlayingKey = null;
        currentPlayingSrc = null;
      }
      if (!isMusicBlocked()) {
        if (unlocked || sharedMusicBlessed) {
          unlocked = true;
          applyMusicState(true);
        } else {
          pendingPlayRetry = true;
          bindRetryGesture();
        }
      }
      notifyAudioUiChanged();
    }
    return getLocalAudioStatus();
  }

  function applyLocalAudioEntries(urlMap, baseNameMap, stemMap, totalFiles, fileList) {
    var catalog = [];
    if (Array.isArray(fileList) && fileList.length > 0) {
      for (var fi = 0; fi < fileList.length; fi++) {
        var item = fileList[fi];
        if (!item || !item.url) continue;
        var rel = String(item.relPath || item.fileName || ('track_' + fi));
        var fname = String(item.fileName || rel.split('/').pop() || rel);
        catalog.push({
          id: rel.toLowerCase(),
          relPath: rel,
          fileName: fname,
          url: item.url,
          assignedSlot: customSlotAssignments[rel.toLowerCase()] || 'auto',
          effectiveSlot: 'auto'
        });
      }
    } else {
      var uMap = urlMap || {};
      var uKeys = Object.keys(uMap);
      for (var ui = 0; ui < uKeys.length; ui++) {
        var uk = uKeys[ui];
        var uVal = uMap[uk];
        if (!uVal) continue;
        var fbn = uk.split('/').pop() || uk;
        catalog.push({
          id: uk.toLowerCase(),
          relPath: uk,
          fileName: fbn,
          url: uVal,
          assignedSlot: customSlotAssignments[uk.toLowerCase()] || 'auto',
          effectiveSlot: 'auto'
        });
      }
    }
    localAudioCatalog = catalog;
    return rebuildAudioMappingsFromCatalog();
  }

  function assignTrackToSlot(trackId, slotKey) {
    if (!trackId) return getLocalAudioStatus();
    var normId = String(trackId).toLowerCase();
    if (!slotKey || slotKey === 'auto') {
      delete customSlotAssignments[normId];
    } else {
      customSlotAssignments[normId] = slotKey;
    }
    saveSettings();
    return rebuildAudioMappingsFromCatalog();
  }

  function stopPreview() {
    if (previewPlayer) {
      try { previewPlayer.pause(); } catch (_e) {}
      previewPlayer = null;
    }
    var wasPreviewing = Boolean(previewingTrackId);
    previewingTrackId = null;
    if (wasPreviewing && unlocked && !isMusicBlocked()) {
      applyMusicState(false);
    }
    return false;
  }

  function previewLocalTrack(trackId) {
    if (!trackId) return stopPreview();
    var normId = String(trackId).toLowerCase();
    if (previewingTrackId === normId) {
      return stopPreview();
    }
    stopPreview();
    var found = localAudioCatalog.find(function (t) { return t.id === normId; });
    if (!found || !found.url || typeof Audio === 'undefined') return false;
    unlocked = true;
    blessSharedMusicEl();
    // Pause background tracks while previewing
    stopSynthMusic();
    if (sharedMusicEl && !sharedMusicEl.paused) {
      try { sharedMusicEl.pause(); } catch (_e) {}
    }
    try {
      var p = new Audio(found.url);
      try { p.setAttribute('playsinline', 'true'); } catch (_pe) {}
      p.volume = Math.max(0.2, Math.min(1, musicVolume || 0.55));
      p.onended = function () {
        if (previewingTrackId === normId) {
          stopPreview();
          notifyAudioUiChanged();
        }
      };
      p.onerror = function () {
        var code = p.error ? p.error.code : '?';
        lastPlayError = 'Не вдалося програти «' + found.fileName + '» (код ' + code + ').';
        if (previewingTrackId === normId) stopPreview();
        notifyAudioUiChanged();
      };
      previewPlayer = p;
      previewingTrackId = normId;
      lastPlayError = '';
      var pr = p.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(function (err) {
          if (!err || err.name !== 'AbortError') {
            lastPlayError = 'Браузер заблокував тест «' + found.fileName + '». Натисніть ще раз.';
          }
          stopPreview();
          notifyAudioUiChanged();
        });
      }
      return true;
    } catch (_err) {
      stopPreview();
      return false;
    }
  }

  function setDisableSynth(flag) {
    disableSynth = Boolean(flag);
    saveSettings();
    if (disableSynth) stopSynthMusic();
    applyMusicState(false);
    return disableSynth;
  }

  function getSlotLabelByKey(slotKey) {
    for (var i = 0; i < SLOT_DEFS.length; i++) {
      if (SLOT_DEFS[i].key === slotKey) return SLOT_DEFS[i].label;
    }
    return slotKey || 'Авто';
  }

  function getLocalAudioStatus() {
    return Object.assign({}, localAudioStatus, {
      totalTracks: localAudioCatalog.length,
      totalFiles: localAudioCatalog.length,
      totalRegistered: TOTAL_REGISTERED_SLOTS,
      matchedKeys: (localAudioStatus.matchedKeys || []).slice(),
      tracks: localAudioCatalog.map(function (t) {
        var manualSlot = (t.assignedSlot && t.assignedSlot !== 'auto') ? t.assignedSlot : null;
        return Object.assign({}, t, {
          origName: t.fileName,
          name: t.fileName,
          manualSlot: manualSlot,
          effectiveLabel: getSlotLabelByKey(t.effectiveSlot)
        });
      }),
      disableSynth: disableSynth,
      previewingTrackId: previewingTrackId
    });
  }

  function getNowPlayingInfo() {
    var activeKey = getEffectiveMusicKey();
    var hasCustom = mp3Status[activeKey] === 'available' && isLocalAudioUrl(PATHS[activeKey]);
    var hasShippedMp3 = mp3Status[activeKey] === 'available' && !hasCustom;
    var musicOff = isMusicBlocked();
    var slotMeta = SLOT_DEFS.find(function (s) { return s.key === activeKey; });
    var slotLabel = slotMeta ? slotMeta.label : activeKey;
    if (previewingTrackId) {
      var pv = localAudioCatalog.find(function (t) { return t.id === previewingTrackId; });
      return {
        source: 'preview',
        label: 'Тест: ' + (pv ? pv.fileName : previewingTrackId),
        fileName: pv ? pv.fileName : '',
        slotKey: activeKey,
        slotLabel: slotLabel,
        previewTrackId: previewingTrackId,
        isPlaying: true
      };
    }
    if (musicOff) {
      return {
        source: 'silent',
        label: 'Музика вимкнена',
        fileName: '',
        slotKey: activeKey,
        slotLabel: slotLabel,
        previewTrackId: null,
        isPlaying: false
      };
    }
    if (hasCustom) {
      var fname = trackNamesBySlot[activeKey] || activeKey;
      var actuallyRunning = Boolean(sharedMusicEl && !sharedMusicEl.paused && sharedMusicEl._dgSrc === PATHS[activeKey]);
      return {
        source: 'custom',
        label: 'Ваш трек: ' + fname + ' (' + slotLabel + ')',
        fileName: fname,
        slotKey: activeKey,
        slotLabel: slotLabel,
        previewTrackId: null,
        isPlaying: actuallyRunning,
        pendingRetry: Boolean(pendingPlayRetry || !unlocked),
        lastError: lastPlayError
      };
    }
    if (disableSynth) {
      return {
        source: 'silent',
        label: 'Тиша (вбудовану музику вимкнено, підключіть ваші аудіофайли)',
        fileName: '',
        slotKey: activeKey,
        slotLabel: slotLabel,
        previewTrackId: null,
        isPlaying: false,
        pendingRetry: false,
        lastError: lastPlayError
      };
    }
    if (hasShippedMp3) {
      var shippedRunning = Boolean(sharedMusicEl && !sharedMusicEl.paused && sharedMusicEl._dgSrc === PATHS[activeKey]);
      return {
        source: 'mp3',
        label: 'Вбудований саундтрек: ' + slotLabel,
        fileName: activeKey + '.mp3',
        slotKey: activeKey,
        slotLabel: slotLabel,
        previewTrackId: null,
        isPlaying: shippedRunning,
        pendingRetry: Boolean(pendingPlayRetry || !unlocked),
        lastError: lastPlayError
      };
    }
    return {
      source: 'synth',
      label: 'Вбудований синтезатор (' + (activeMode === 'battle' ? 'Бій' : 'Карта') + ')',
      fileName: '',
      slotKey: activeKey,
      slotLabel: slotLabel,
      previewTrackId: null,
      isPlaying: Boolean(unlocked),
      pendingRetry: false,
      lastError: lastPlayError
    };
  }

  function stopFadeTimer() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function applyMusicState(immediate) {
    if (previewingTrackId) return;
    var activeKey = getEffectiveMusicKey();
    var targetSrc = PATHS[activeKey];
    var isCustomTrack = isLocalAudioUrl(targetSrc);
    var hasMp3Music = mp3Status[activeKey] === 'available' && Boolean(targetSrc) && (!disableSynth || isCustomTrack);
    var musicOff = isMusicBlocked();
    var synthAllowed = !disableSynth && !hasMp3Music;

    if (ctx && masterGain) {
      var now = ctx.currentTime;
      var fadeSec = immediate ? 0.04 : (CROSSFADE_MS / 1000);
      setGainParam(masterGain.gain, muted ? 0 : 1.0, now, 0.08);
      if (sfxBus) setGainParam(sfxBus.gain, muted ? 0 : sfxVolume * 0.95, now, 0.06);
      if (musicBus) setGainParam(musicBus.gain, musicOff ? 0 : musicVolume * 0.62, now, 0.08);
      if (musicOff || !unlocked || !synthAllowed) {
        setGainParam(mapMusicGain.gain, 0, now, immediate ? 0.02 : 0.15);
        setGainParam(battleMusicGain.gain, 0, now, immediate ? 0.02 : 0.15);
        stopSynthMusic();
      } else {
        startSynthMusic(activeMode);
        setGainParam(mapMusicGain.gain, activeMode === 'map' ? 1.0 : 0, now, fadeSec);
        setGainParam(battleMusicGain.gain, activeMode === 'battle' ? 1.0 : 0, now, fadeSec);
      }
    } else if (musicOff || !synthAllowed) {
      stopSynthMusic();
    } else if (unlocked) {
      startSynthMusic(activeMode);
    }

    if (typeof Audio === 'undefined') return;
    var el = getSharedMusicEl();
    if (!el) return;

    if (musicOff || !hasMp3Music) {
      stopFadeTimer();
      currentPlayingKey = null;
      currentPlayingSrc = null;
      if (!el.paused) {
        try { el.pause(); } catch (_pe) {}
      }
      el.volume = 0;
      return;
    }

    if (!unlocked) {
      pendingPlayRetry = true;
      bindRetryGesture();
      return;
    }

    var tgtVol = getTargetMusicVol();
    var pKey = isBattleSlotKey(activeKey) ? 'battle' : 'map';
    var hasMultiPlaylist = isCustomTrack && customPlaylists[pKey] && customPlaylists[pKey].length > 1;
    el.loop = !hasMultiPlaylist;

    var sameSrc = (el._dgSrc === targetSrc);
    el._dgSlotKey = activeKey;

    if (!sameSrc) {
      stopFadeTimer();
      el._dgSrc = targetSrc;
      el.src = formatAssetUrl(targetSrc);
      el.volume = immediate ? tgtVol : Math.max(0.18, tgtVol * 0.45);
    } else if (isBattleSlotKey(activeKey) && currentPlayingKey && !isBattleSlotKey(currentPlayingKey)) {
      try { el.currentTime = 0; } catch (_ct) {}
    }

    if (el.paused || !sameSrc) {
      try {
        var playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise.then(function () {
            if (el._dgSrc !== targetSrc) return;
            pendingPlayRetry = false;
            lastPlayError = '';
            currentPlayingKey = activeKey;
            currentPlayingSrc = targetSrc;
            notifyAudioUiChanged();
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            pendingPlayRetry = true;
            currentPlayingKey = null;
            currentPlayingSrc = null;
            if (err && err.name === 'NotAllowedError') {
              lastPlayError = 'Браузер чекає на натискання для запуску музики.';
            } else if (err && err.message) {
              lastPlayError = 'Не вдалося запустити трек: ' + err.message;
            }
            bindRetryGesture();
            notifyAudioUiChanged();
          });
        } else {
          pendingPlayRetry = false;
          currentPlayingKey = activeKey;
          currentPlayingSrc = targetSrc;
        }
      } catch (_err) {
        pendingPlayRetry = true;
        currentPlayingKey = null;
        currentPlayingSrc = null;
        bindRetryGesture();
      }
    } else {
      currentPlayingKey = activeKey;
      currentPlayingSrc = targetSrc;
    }

    if (immediate) {
      stopFadeTimer();
      el.volume = tgtVol;
      return;
    }

    // Smooth short fade-in to target volume (never leaves volume stuck at 0)
    stopFadeTimer();
    var startVol = typeof el.volume === 'number' ? el.volume : tgtVol;
    if (Math.abs(tgtVol - startVol) < 0.02) {
      el.volume = tgtVol;
      return;
    }
    var stepMs = 40;
    var steps = 10;
    var step = 0;
    fadeTimer = setInterval(function () {
      step += 1;
      var ratio = Math.min(1, step / steps);
      el.volume = Math.max(0, Math.min(1, startVol + (tgtVol - startVol) * ratio));
      if (step >= steps) stopFadeTimer();
    }, stepMs);
  }

  function prepareForUserUpload() {
    unlocked = true;
    blessSharedMusicEl();
    ensureAudioContext();
  }

  function forcePlayNow() {
    unlocked = true;
    muted = false;
    musicMuted = false;
    if (musicVolume <= 0.01) {
      musicVolume = 0.55;
      volume = 0.55;
    }
    pendingPlayRetry = false;
    lastPlayError = '';
    saveSettings();
    stopPreview();
    ensureAudioContext();
    applyMusicState(true);
    notifyAudioUiChanged();
    return getNowPlayingInfo();
  }

  function unbindFirstGesture() {
    if (!gestureBound || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return;
    gestureBound = false;
    window.removeEventListener('click', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
    window.removeEventListener('touchend', handleFirstGesture);
  }

  function handleFirstGesture() {
    var wasLocked = !unlocked;
    unlocked = true;
    unbindFirstGesture();
    var elPaused = Boolean(!sharedMusicEl || (sharedMusicEl.paused && !isMusicBlocked()));
    if (wasLocked || pendingPlayRetry || elPaused) {
      pendingPlayRetry = false;
      ensureAudioContext();
      applyMusicState(true);
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;
    loadSettings();
    if (DG.Assets && typeof DG.Assets.getLocalAudioMaps === 'function') {
      var localMaps = DG.Assets.getLocalAudioMaps();
      if (localMaps && localMaps.totalFiles > 0) {
        applyLocalAudioEntries(localMaps.urlMap, localMaps.baseNameMap, localMaps.stemMap, localMaps.totalFiles, localMaps.fileList);
      }
    }
    probeAllMp3();
    if (!gestureBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      gestureBound = true;
      window.addEventListener('click', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
      window.addEventListener('touchend', handleFirstGesture, { passive: true });
    }
  }

  function sync(state, modeOverride) {
    if (!initialized) init();
    if (state) lastState = state;
    var nextMode = (modeOverride === 'battle' || modeOverride === 'combat') ? 'battle'
      : (modeOverride === 'map' ? 'map' : activeMode);
    var nextBranch = isDarkState(lastState) ? 'dark' : 'normal';
    var nextSeason = resolveSeason(lastState);
    var nextTrackKey = (nextMode === 'battle') ? ('combat_' + nextBranch) : ('map_' + nextBranch + '_' + nextSeason);
    var changed = (nextTrackKey !== activeTrackKey) || (nextMode !== activeMode);
    activeMode = nextMode;
    activeBranch = nextBranch;
    activeSeason = nextSeason;
    activeTrackKey = nextTrackKey;
    probeMp3(activeTrackKey);
    var effKey = getEffectiveMusicKey();
    var needResume = Boolean(
      unlocked && !isMusicBlocked() && !previewingTrackId &&
      (currentPlayingKey !== effKey || currentPlayingSrc !== PATHS[effKey] || (sharedMusicEl && sharedMusicEl.paused))
    );
    if (changed || pendingPlayRetry || needResume) {
      applyMusicState(false);
    }
    return {
      mode: activeMode,
      branch: activeBranch,
      season: activeSeason,
      trackKey: activeTrackKey,
      path: PATHS[activeTrackKey] || null
    };
  }

  function setMusicMode(mode) {
    var nextMode = (mode === 'battle' || mode === 'combat') ? 'battle' : 'map';
    if (nextMode === 'battle') probeMp3('music_battle');
    sync(lastState, nextMode);
  }

  function playSfx(name) {
    if (!initialized) init();
    if (muted || sfxVolume <= 0) return;
    unlocked = true;
    var key = 'sfx_' + name;
    if (!PATHS[key]) {
      playSynthSfx(name);
      return;
    }
    if (!mp3Status[key] || mp3Status[key] === 'unknown') probeMp3(key);

    if (mp3Status[key] === 'available' && typeof Audio !== 'undefined') {
      try {
        var pool = sfxPools[key];
        if (!pool) {
          pool = [];
          sfxPools[key] = pool;
        }
        var sfx = null;
        for (var pi = 0; pi < pool.length; pi++) {
          if (pool[pi].paused || pool[pi].ended) {
            sfx = pool[pi];
            break;
          }
        }
        if (!sfx) {
          if (pool.length < MAX_SFX_POOL) {
            sfx = new Audio(formatAssetUrl(PATHS[key]));
            pool.push(sfx);
          } else {
            sfx = pool[0];
          }
        }
        sfx.volume = Math.max(0, Math.min(1, sfxVolume));
        sfx.onerror = function () {
          mp3Status[key] = 'missing';
          playSynthSfx(name);
        };
        try { sfx.currentTime = 0; } catch (_ctErr) {}
        var p = sfx.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {
            mp3Status[key] = 'missing';
            playSynthSfx(name);
          });
        }
        return;
      } catch (_err) {
        mp3Status[key] = 'missing';
      }
    }

    playSynthSfx(name);
  }

  function setMuted(flag) {
    muted = Boolean(flag);
    if (!muted) musicMuted = false;
    saveSettings();
    applyMusicState(true);
    return muted;
  }

  function toggleMute() {
    unlocked = true;
    if (muted) ensureAudioContext();
    return setMuted(!muted);
  }

  function setMusicMuted(flag) {
    musicMuted = Boolean(flag);
    if (!musicMuted && muted) muted = false;
    saveSettings();
    applyMusicState(true);
    return musicMuted;
  }

  function toggleMusicMute() {
    unlocked = true;
    var currentlyOff = isMusicBlocked();
    if (currentlyOff) {
      musicMuted = false;
      if (muted) muted = false;
      if (musicVolume <= 0) {
        musicVolume = 0.55;
        volume = musicVolume;
      }
      ensureAudioContext();
      saveSettings();
      applyMusicState(false);
    } else {
      setMusicMuted(true);
    }
    return musicMuted || muted;
  }

  function setMusicVolume(val) {
    var v = Number(val);
    if (isNaN(v)) return musicVolume;
    musicVolume = Math.max(0, Math.min(1, v));
    volume = musicVolume;
    if (musicVolume > 0) {
      unlocked = true;
      ensureAudioContext();
    }
    saveSettings();
    applyMusicState(true);
    return musicVolume;
  }

  function setSfxVolume(val) {
    var v = Number(val);
    if (isNaN(v)) return sfxVolume;
    sfxVolume = Math.max(0, Math.min(1, v));
    if (sfxVolume > 0) {
      unlocked = true;
      ensureAudioContext();
    }
    saveSettings();
    applyMusicState(true);
    return sfxVolume;
  }

  function setVolume(val) {
    var v = Number(val);
    if (isNaN(v)) return volume;
    var clamped = Math.max(0, Math.min(1, v));
    volume = clamped;
    musicVolume = clamped;
    sfxVolume = Math.max(0, Math.min(1, clamped * 1.15));
    if (clamped > 0) {
      unlocked = true;
      ensureAudioContext();
    }
    saveSettings();
    applyMusicState(true);
    return volume;
  }

  function getBackendState() {
    var statusCopy = {};
    var ks = Object.keys(mp3Status);
    for (var i = 0; i < ks.length; i++) statusCopy[ks[i]] = mp3Status[ks[i]];
    return {
      activeMode: activeMode,
      activeBranch: activeBranch,
      activeSeason: activeSeason,
      activeTrackKey: activeTrackKey,
      crossfadeMs: CROSSFADE_MS,
      musicMuted: musicMuted,
      muted: muted,
      musicVolume: musicVolume,
      sfxVolume: sfxVolume,
      unlocked: unlocked,
      hasAudioContext: Boolean(ctx),
      mp3Status: statusCopy,
      mapSynthActive: Boolean(mapDroneTimer || mapLuteTimer),
      battleSynthActive: Boolean(battleMusicTimer)
    };
  }

  DG.Audio = {
    PATHS: PATHS,
    ORIG_PATHS: ORIG_PATHS,
    SLOT_DEFS: SLOT_DEFS,
    DARK_ORIGINS: DARK_ORIGINS,
    CROSSFADE_MS: CROSSFADE_MS,
    classifyAudioFilename: classifyAudioFilename,
    resolveTrackKey: resolveTrackKey,
    sync: sync,
    init: init,
    unlock: handleFirstGesture,
    unlockAudio: handleFirstGesture,
    setMusicMode: setMusicMode,
    playSfx: playSfx,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: function () { return muted; },
    setMusicMuted: setMusicMuted,
    toggleMusicMute: toggleMusicMute,
    isMusicMuted: function () { return musicMuted || muted; },
    setMusicVolume: setMusicVolume,
    getMusicVolume: function () { return musicVolume; },
    setSfxVolume: setSfxVolume,
    getSfxVolume: function () { return sfxVolume; },
    setVolume: setVolume,
    getVolume: function () { return volume; },
    setDisableSynth: setDisableSynth,
    getDisableSynth: function () { return disableSynth; },
    assignTrackToSlot: assignTrackToSlot,
    previewLocalTrack: previewLocalTrack,
    stopPreview: stopPreview,
    getNowPlayingInfo: getNowPlayingInfo,
    applyLocalAudioEntries: applyLocalAudioEntries,
    clearLocalAudioUrls: function () { return applyLocalAudioEntries({}, {}, {}, 0, []); },
    getLocalAudioStatus: getLocalAudioStatus,
    getBackendState: function () {
      var bs = getBackendState();
      bs.sharedAudioSrc = sharedMusicEl ? (sharedMusicEl._dgSrc || '') : '';
      bs.sharedAudioPaused = sharedMusicEl ? Boolean(sharedMusicEl.paused) : true;
      bs.sharedAudioVolume = sharedMusicEl ? sharedMusicEl.volume : 0;
      bs.sharedAudioTime = sharedMusicEl ? sharedMusicEl.currentTime : 0;
      bs.sharedAudioDuration = sharedMusicEl && isFinite(sharedMusicEl.duration) ? sharedMusicEl.duration : 0;
      bs.sharedAudioError = sharedMusicEl && sharedMusicEl.error ? sharedMusicEl.error.code : null;
      bs.lastPlayError = lastPlayError;
      return bs;
    },
    prepareForUserUpload: prepareForUserUpload,
    forcePlayNow: forcePlayNow,
    onAudioChange: onAudioChange
  };
})(window.DG = window.DG || {});
