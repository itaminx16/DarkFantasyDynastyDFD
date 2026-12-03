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

  var mp3Status = {};
  var musicPlayers = {};
  var unlocked = false;
  var initialized = false;
  var activeMode = 'map';
  var activeBranch = 'normal';
  var activeSeason = 'spring';
  var activeTrackKey = 'map_normal_spring';
  var currentPlayingKey = null;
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

  function loadSettings() {
    if (typeof localStorage === 'undefined') return;
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (typeof parsed.muted === 'boolean') muted = parsed.muted;
      if (typeof parsed.musicMuted === 'boolean') musicMuted = parsed.musicMuted;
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
        muted: muted,
        musicMuted: musicMuted,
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

  function getEffectiveMusicKey() {
    if (activeTrackKey && mp3Status[activeTrackKey] === 'available') return activeTrackKey;
    var legacyKey = getActiveMusicKey();
    if (mp3Status[legacyKey] === 'available') return legacyKey;
    return activeTrackKey || legacyKey;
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
    }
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
    routeNode(g, opts.bus || sfxBus, opts.reverb || 0);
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

    var lastNode = osc;
    if (opts.filterType) {
      var flt = ctx.createBiquadFilter();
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
    routeNode(g, opts.bus || sfxBus, opts.reverb || 0);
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
    routeNode(vg, sfxBus, 0.18);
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

  function ensureMusicPlayer(key) {
    if (typeof Audio === 'undefined' || !PATHS[key]) return null;
    if (mp3Status[key] === 'missing') return null;
    if (musicPlayers[key]) return musicPlayers[key];

    var a = new Audio();
    a.loop = true;
    a.preload = 'metadata';
    a.volume = 0;
    a.onloadedmetadata = function () {
      var prev = mp3Status[key];
      mp3Status[key] = 'available';
      if (prev !== 'available' && isKeyActiveNow(key) && unlocked && !isMusicBlocked()) {
        applyMusicState(false);
      }
    };
    a.oncanplaythrough = a.onloadedmetadata;
    a.onerror = function () {
      mp3Status[key] = 'missing';
    };
    a.src = PATHS[key];
    musicPlayers[key] = a;
    return a;
  }

  function probeMp3(key) {
    if (typeof Audio === 'undefined' || !PATHS[key]) return;
    if (mp3Status[key] && mp3Status[key] !== 'unknown') return;
    mp3Status[key] = 'probing';
    try {
      var a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = function () {
        if (mp3Status[key] === 'available') return;
        mp3Status[key] = 'available';
        if (isKeyActiveNow(key) && unlocked && !isMusicBlocked()) {
          applyMusicState(false);
        }
      };
      a.oncanplaythrough = a.onloadedmetadata;
      a.onerror = function () {
        mp3Status[key] = 'missing';
      };
      a.src = PATHS[key];
    } catch (_err) {
      mp3Status[key] = 'missing';
    }
  }

  function probeAllMp3() {
    var shippedMusicKeys = [
      'map_normal_spring', 'map_normal_summer', 'map_normal_autumn', 'map_normal_winter',
      'map_dark_spring', 'map_dark_summer', 'map_dark_autumn', 'map_dark_winter',
      'combat_normal', 'combat_dark'
    ];
    for (var i = 0; i < shippedMusicKeys.length; i++) {
      probeMp3(shippedMusicKeys[i]);
    }
  }

  function stopFadeTimer() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function applyMusicState(immediate) {
    var activeKey = getEffectiveMusicKey();
    var hasMp3Music = mp3Status[activeKey] === 'available';
    var musicOff = isMusicBlocked();

    if (ctx && masterGain) {
      var now = ctx.currentTime;
      var fadeSec = immediate ? 0.04 : (CROSSFADE_MS / 1000);
      setGainParam(masterGain.gain, muted ? 0 : 1.0, now, 0.08);
      if (sfxBus) setGainParam(sfxBus.gain, muted ? 0 : sfxVolume * 0.95, now, 0.06);
      if (musicBus) setGainParam(musicBus.gain, musicOff ? 0 : musicVolume * 0.62, now, 0.08);
      if (musicOff || !unlocked || hasMp3Music) {
        setGainParam(mapMusicGain.gain, 0, now, fadeSec);
        setGainParam(battleMusicGain.gain, 0, now, fadeSec);
        stopSynthMusic();
      } else {
        startSynthMusic(activeMode);
        setGainParam(mapMusicGain.gain, activeMode === 'map' ? 1.0 : 0, now, fadeSec);
        setGainParam(battleMusicGain.gain, activeMode === 'battle' ? 1.0 : 0, now, fadeSec);
      }
    } else if (musicOff || hasMp3Music) {
      stopSynthMusic();
    } else if (unlocked) {
      startSynthMusic(activeMode);
    }

    if (typeof Audio === 'undefined') return;

    var tgtVol = hasMp3Music ? getTargetMusicVol() : 0;
    var activePlayer = (!musicOff && unlocked && hasMp3Music) ? ensureMusicPlayer(activeKey) : musicPlayers[activeKey];
    var fadeOuts = [];
    var pKeys = Object.keys(musicPlayers);
    for (var ki = 0; ki < pKeys.length; ki++) {
      var pk = pKeys[ki];
      if (pk !== activeKey && musicPlayers[pk]) {
        fadeOuts.push(musicPlayers[pk]);
      }
    }

    if (activePlayer && !musicOff && unlocked && hasMp3Music) {
      try {
        if (activePlayer.paused) {
          if (activeKey.indexOf('combat_') === 0 || activeKey === 'music_battle') {
            try { activePlayer.currentTime = 0; } catch (_ctErr) {}
          }
          var p = activePlayer.play();
          if (p && typeof p.catch === 'function') p.catch(function () {});
        }
        currentPlayingKey = activeKey;
      } catch (_err) {}
    } else if (musicOff || !hasMp3Music) {
      currentPlayingKey = null;
    }

    if (immediate) {
      stopFadeTimer();
      if (activePlayer) {
        activePlayer.volume = tgtVol;
        if ((musicOff || !hasMp3Music) && !activePlayer.paused) activePlayer.pause();
      }
      for (var fi = 0; fi < fadeOuts.length; fi++) {
        fadeOuts[fi].volume = 0;
        if (!fadeOuts[fi].paused) fadeOuts[fi].pause();
      }
      return;
    }

    var activeOthers = fadeOuts.filter(function (op) { return op.volume > 0 || !op.paused; });
    if (!activePlayer && !activeOthers.length) {
      stopFadeTimer();
      return;
    }

    stopFadeTimer();
    var stepMs = 50;
    var steps = Math.max(1, Math.round(CROSSFADE_MS / stepMs));
    var step = 0;
    var startActive = activePlayer ? activePlayer.volume : 0;
    var startOthers = activeOthers.map(function (op) { return op.volume || 0; });

    fadeTimer = setInterval(function () {
      step += 1;
      var ratio = Math.min(1, step / steps);
      if (activePlayer) {
        activePlayer.volume = Math.max(0, Math.min(1, startActive + (tgtVol - startActive) * ratio));
        if ((musicOff || !hasMp3Music) && ratio >= 1 && !activePlayer.paused) activePlayer.pause();
      }
      for (var oi = 0; oi < activeOthers.length; oi++) {
        var op = activeOthers[oi];
        op.volume = Math.max(0, startOthers[oi] * (1 - ratio));
        if (ratio >= 1 && !op.paused) op.pause();
      }
      if (step >= steps) stopFadeTimer();
    }, stepMs);
  }

  function unbindFirstGesture() {
    if (!gestureBound || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return;
    gestureBound = false;
    window.removeEventListener('pointerdown', handleFirstGesture);
    window.removeEventListener('click', handleFirstGesture);
    window.removeEventListener('keydown', handleFirstGesture);
    window.removeEventListener('touchstart', handleFirstGesture);
  }

  function handleFirstGesture() {
    if (unlocked) return;
    unlocked = true;
    unbindFirstGesture();
    ensureAudioContext();
    applyMusicState(false);
  }

  function init() {
    if (initialized) return;
    initialized = true;
    loadSettings();
    probeAllMp3();
    if (!gestureBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      gestureBound = true;
      window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
      window.addEventListener('click', handleFirstGesture, { passive: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true });
      window.addEventListener('touchstart', handleFirstGesture, { passive: true });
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
    if (changed || (unlocked && !isMusicBlocked() && currentPlayingKey !== getEffectiveMusicKey())) {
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
        var sfx = new Audio();
        sfx.volume = Math.max(0, Math.min(1, sfxVolume));
        sfx.onerror = function () {
          mp3Status[key] = 'missing';
          playSynthSfx(name);
        };
        sfx.src = PATHS[key];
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
    DARK_ORIGINS: DARK_ORIGINS,
    CROSSFADE_MS: CROSSFADE_MS,
    resolveTrackKey: resolveTrackKey,
    sync: sync,
    init: init,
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
    getBackendState: getBackendState
  };
})(window.DG = window.DG || {});
