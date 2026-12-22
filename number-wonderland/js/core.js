/* ============================================================
   数字小乐园 · 核心运行时
   存储 / 语音(TTS) / 音效与背景音乐(Web Audio) / 主角奇奇 /
   图标与物品 SVG / 等比缩放舞台 / 全局提示
   ============================================================ */
(function () {
  'use strict';

  var LS = {
    progress: 'nw.progress.v1',
    settings: 'nw.settings.v1',
    session: 'nw.session.v1'
  };

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, val) {
    try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var defaultSettings = {
    dailyLimitEnabled: true,
    dailyLimitMinutes: 20,
    restReminderEnabled: true,
    restReminderMinutes: 15,
    manualUnlock: { enabled: false, unlockedIds: [], lockedIds: [] },
    muted: false
  };

  var progress = read(LS.progress, { units: {}, totalMinutes: 0 });
  var settings = Object.assign({}, defaultSettings, read(LS.settings, {}));
  var session = read(LS.session, { date: '', minutes: 0 });

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function rollSession() {
    if (session.date !== todayStr()) { session.date = todayStr(); session.minutes = 0; write(LS.session, session); }
  }
  rollSession();

  var courses = window.NW_COURSES || { units: [] };

  /* ---------- 进度 ---------- */
  function unitById(id) { return courses.units.filter(function (u) { return u.id === id; })[0]; }
  function unitByNumber(n) { return courses.units.filter(function (u) { return u.number === n; })[0]; }
  function activityRec(unitId, type) {
    if (!progress.units[unitId]) progress.units[unitId] = { completed: false, unlocked: true, activities: {} };
    if (!progress.units[unitId].activities[type]) progress.units[unitId].activities[type] = { done: false, attempts: 0, correct: 0 };
    return progress.units[unitId].activities[type];
  }
  function activityDone(unitId, type) { return !!activityRec(unitId, type).done; }
  function unitCompleted(unitId) {
    var u = unitById(unitId);
    if (!u) return false;
    return u.activities.every(function (a) { return activityDone(unitId, a.type); });
  }
  function isUnlocked(unitId) {
    var u = unitById(unitId);
    if (!u) return false;
    var m = settings.manualUnlock || {};
    if (m.lockedIds && m.lockedIds.indexOf(unitId) !== -1) return false;
    if (m.enabled && m.unlockedIds && m.unlockedIds.indexOf(unitId) !== -1) return true;
    if (u.order <= 1) return true;
    var prev = unitByNumber(u.number - 1);
    if (!prev) return true;
    return unitCompleted(prev.id);
  }
  function completedCount() { return courses.units.filter(function (u) { return unitCompleted(u.id); }).length; }
  function recordAttempt(unitId, type, correct) {
    var r = activityRec(unitId, type);
    r.attempts = (r.attempts || 0) + 1;
    if (correct) { r.correct = (r.correct || 0) + 1; r.done = true; r.lastAt = new Date().toISOString(); }
    if (unitCompleted(unitId)) progress.units[unitId].completed = true;
    write(LS.progress, progress);
  }
  function unitAccuracy(unitId) {
    var u = unitById(unitId);
    if (!u) return 0;
    var att = 0, cor = 0;
    u.activities.forEach(function (a) {
      var r = activityRec(unitId, a.type);
      att += r.attempts || 0; cor += r.correct || 0;
    });
    return att ? Math.round(cor / att * 100) : 0;
  }

  /* ---------- 设置 ---------- */
  function saveSettings() { write(LS.settings, settings); }
  function updateSettings(patch) {
    Object.assign(settings, patch);
    saveSettings();
  }
  function isMuted() { return !!settings.muted; }

  /* ---------- 使用时长 ---------- */
  function todayMinutes() { rollSession(); return session.minutes || 0; }
  function addSessionMinute() {
    rollSession();
    session.minutes = (session.minutes || 0) + 1;
    progress.totalMinutes = (progress.totalMinutes || 0) + 1;
    write(LS.session, session);
    write(LS.progress, progress);
  }
  function limitInfo() {
    rollSession();
    var minutes = session.minutes || 0;
    var limit = settings.dailyLimitMinutes || 0;
    var limited = settings.dailyLimitEnabled && limit > 0 && minutes >= limit;
    return { limited: limited, minutes: minutes, limit: limit };
  }

  /* ---------- 语音：真人录音优先，浏览器 TTS 兜底 ----------
     js/recordings.js 里 NW_RECORDINGS 以「文案原文」为 key 映射到音频文件；
     命中则播录音，未命中或播放失败自动回退浏览器 TTS。 */
  var recordings = window.NW_RECORDINGS || {};

  var tts = {
    /* 可调参数：改这两个值即可让 TTS 更柔和 */
    rate: 0.9,
    pitch: 1.2,
    useRecordings: true,
    _rec: null,
    _voice: null,

    available: function () { return 'speechSynthesis' in window; },

    /* 优先挑选更亲切的 zh-CN 声音（婷婷/美佳/晓晓等） */
    pickVoice: function () {
      if (tts._voice) return tts._voice;
      try {
        var voices = window.speechSynthesis.getVoices();
        if (!voices || !voices.length) return null;
        var zh = voices.filter(function (v) { return /zh|cmn|mandarin|chinese/i.test(v.lang + ' ' + v.name); });
        var pool = zh.length ? zh : voices;
        var preferred = ['ting-ting', '婷婷', 'mei-jia', '美佳', 'xiao-xiao', '晓晓', 'sinji', 'sin-ji', 'xiaoxiao', 'xiaoyi', 'yaoyao', 'yue'];
        for (var i = 0; i < preferred.length; i++) {
          for (var j = 0; j < pool.length; j++) {
            if (pool[j].name.toLowerCase().indexOf(preferred[i]) !== -1) { tts._voice = pool[j]; return tts._voice; }
          }
        }
        tts._voice = pool[0];
        return tts._voice;
      } catch (e) { return null; }
    },

    speakTTS: function (text, onend) {
      if (!tts.available()) { if (onend) onend(); return; }
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'zh-CN';
        var v = tts.pickVoice();
        if (v) u.voice = v;
        u.rate = tts.rate;
        u.pitch = tts.pitch;
        u.onend = onend || null;
        u.onerror = onend || null;
        window.speechSynthesis.speak(u);
      } catch (e) { if (onend) onend(); }
    },

    playRecording: function (src, text, onend) {
      try {
        tts.cancelTTS();
        var a = new Audio(src);
        tts._rec = a;
        a.onended = function () { tts._rec = null; if (onend) onend(); };
        a.onerror = function () { tts._rec = null; tts.speakTTS(text, onend); };
        var p = a.play();
        if (p && p.catch) p.catch(function () { tts._rec = null; tts.speakTTS(text, onend); });
      } catch (e) { tts.speakTTS(text, onend); }
    },

    /* 统一入口：真人录音优先，未命中/失败则回退浏览器 TTS */
    speak: function (text, onend) {
      var clean = String(text || '').replace(/[“”]/g, '');
      if (isMuted()) { if (onend) onend(); return; }
      if (tts.useRecordings && recordings[clean]) {
        tts.playRecording(recordings[clean], clean, onend);
        return;
      }
      tts.speakTTS(clean, onend);
    },

    cancelTTS: function () { try { if (tts.available()) window.speechSynthesis.cancel(); } catch (e) {} },
    cancel: function () {
      tts.cancelTTS();
      if (tts._rec) { try { tts._rec.pause(); tts._rec = null; } catch (e) {} }
    }
  };

  /* 声音列表异步加载完成后重新选音 */
  if (tts.available()) {
    try { window.speechSynthesis.onvoiceschanged = function () { tts._voice = null; }; } catch (e) {}
  }

  /* ---------- 音效 / 背景音乐（Web Audio 合成） ---------- */
  var audio = {
    ctx: null,
    bgmTimer: null,
    bgmStep: 0,
    ensure: function () {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audio.ctx) audio.ctx = new AC();
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return audio.ctx;
    },
    tone: function (freq, dur, opts) {
      if (isMuted()) return;
      var ctx = audio.ensure();
      if (!ctx) return;
      opts = opts || {};
      var type = opts.type || 'sine';
      var vol = opts.vol != null ? opts.vol : 0.12;
      var when = (opts.when || 0) + ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, when);
      if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, when + dur);
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(vol, when + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(when); osc.stop(when + dur + 0.05);
    },
    tap: function () { audio.tone(520, 0.12, { glideTo: 760, vol: 0.1 }); },
    correct: function () {
      audio.tone(523.25, 0.14, { vol: 0.12 });
      audio.tone(659.25, 0.14, { when: 0.1, vol: 0.12 });
      audio.tone(783.99, 0.22, { when: 0.2, vol: 0.12 });
    },
    wrong: function () {
      /* 中性柔和“嗯？”：两个低音轻轻下滑，不用刺耳蜂鸣 */
      audio.tone(329.63, 0.18, { glideTo: 311.13, type: 'sine', vol: 0.09 });
      audio.tone(311.13, 0.22, { when: 0.16, glideTo: 293.66, type: 'sine', vol: 0.09 });
    },
    win: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        audio.tone(f, 0.2, { when: i * 0.14, vol: 0.13 });
      });
    },
    bgmStart: function () {
      if (audio.bgmTimer || isMuted()) return;
      var ctx = audio.ensure();
      if (!ctx) return;
      /* 大调五声音阶轻快小旋律（C D E G A），循环，低音量 */
      var MELODY = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 523.25, 587.33, 659.25, 587.33];
      audio.bgmStep = 0;
      audio.bgmTimer = setInterval(function () {
        if (isMuted()) { audio.bgmStop(); return; }
        var f = MELODY[audio.bgmStep % MELODY.length];
        audio.bgmStep++;
        audio.tone(f, 0.5, { type: 'triangle', vol: 0.028 });
        if (audio.bgmStep % 2 === 0) audio.tone(f * 2, 0.3, { type: 'sine', vol: 0.012 });
      }, 420);
    },
    bgmStop: function () {
      if (audio.bgmTimer) { clearInterval(audio.bgmTimer); audio.bgmTimer = null; }
    }
  };

  /* 首次用户手势时解锁音频上下文（iOS/自动播放限制） */
  function unlockOnce() {
    audio.ensure();
    document.removeEventListener('pointerdown', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
  }
  document.addEventListener('pointerdown', unlockOnce);
  document.addEventListener('keydown', unlockOnce);

  /* ---------- 主角奇奇 ---------- */
  function mascotSVG(size) {
    return '<svg class="mascot" width="' + size + '" height="' + (size * 0.96 | 0) + '" viewBox="0 0 260 250" fill="none" aria-hidden="true">' +
      '<g class="tail"><path d="M188 188C225 182 246 150 236 122C228 100 202 104 185 128C174 144 172 170 188 188Z" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M236 122C232 110 218 106 206 112C216 122 222 134 222 146C233 140 239 131 236 122Z" fill="#FFF6E9" stroke="#5B4A3F" stroke-width="4" stroke-linejoin="round"/></g>' +
      '<ellipse cx="130" cy="182" rx="58" ry="48" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5"/>' +
      '<ellipse cx="130" cy="188" rx="34" ry="34" fill="#FFF6E9"/>' +
      '<ellipse cx="96" cy="224" rx="20" ry="12" fill="#5B4A3F"/>' +
      '<ellipse cx="164" cy="224" rx="20" ry="12" fill="#5B4A3F"/>' +
      '<g class="arm-r"><ellipse cx="188" cy="170" rx="16" ry="12" transform="rotate(28 188 170)" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5"/></g>' +
      '<ellipse cx="72" cy="176" rx="16" ry="12" transform="rotate(-25 72 176)" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5"/>' +
      '<path d="M68 88L54 32L104 58Z" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M72 78L64 46L94 62Z" fill="#FFD166"/>' +
      '<path d="M192 88L206 32L156 58Z" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M188 78L196 46L166 62Z" fill="#FFD166"/>' +
      '<ellipse cx="130" cy="102" rx="68" ry="54" fill="#FF9F43" stroke="#5B4A3F" stroke-width="5"/>' +
      '<path d="M64 108C64 134 94 154 130 154C166 154 196 134 196 108C178 106 162 118 130 118C98 118 82 106 64 108Z" fill="#FFF6E9"/>' +
      '<g class="eye-group"><circle cx="102" cy="96" r="10" fill="#5B4A3F"/><circle cx="99" cy="92" r="3.5" fill="#FFFFFF"/>' +
      '<circle cx="158" cy="96" r="10" fill="#5B4A3F"/><circle cx="155" cy="92" r="3.5" fill="#FFFFFF"/></g>' +
      '<ellipse cx="82" cy="114" rx="10" ry="6" fill="#FFD166" opacity="0.85"/>' +
      '<ellipse cx="178" cy="114" rx="10" ry="6" fill="#FFD166" opacity="0.85"/>' +
      '<ellipse cx="130" cy="114" rx="8" ry="6" fill="#5B4A3F"/>' +
      '<path class="mouth-closed" d="M118 126C124 134 136 134 142 126" stroke="#5B4A3F" stroke-width="4" stroke-linecap="round"/>' +
      '<ellipse class="mouth-open" cx="130" cy="128" rx="9" ry="7" fill="#5B4A3F"/>' +
      '</svg>';
  }

  var mascot = {
    el: null,
    lastSpoken: null,
    render: function (container, size) {
      container.innerHTML = mascotSVG(size || 200);
      mascot.el = container.querySelector('.mascot');
    },
    setState: function (state) {
      if (!mascot.el) return;
      mascot.el.classList.remove('idle', 'talk', 'happy', 'encourage', 'guide');
      if (state && state !== 'none') mascot.el.classList.add(state);
    },
    say: function (text, onend) {
      mascot.lastSpoken = String(text || '');
      mascot.setState('talk');
      tts.speak(text, function () {
        mascot.setState('idle');
        if (onend) onend();
      });
    }
  };

  /* ---------- 顶部奇奇提示条（不遮挡游戏内容） ---------- */
  var tip = {
    mount: function (container) {
      if (!container) return;
      container.innerHTML =
        '<button id="tipMascotBtn" type="button" class="bubble qiqi-tip-bubble">' +
        '<span id="tipMascot" style="width:64px; height:64px; flex:none;"></span>' +
        '<div style="display:flex; flex-direction:column; gap:2px; text-align:left;">' +
        '<span class="t-label-sm muted-text">奇奇小老师 · 点我听</span>' +
        '<p id="tipGuideText" class="t-body-lg"></p></div></button>';
      var wrap = document.getElementById('tipMascot');
      if (wrap) mascot.render(wrap, 64);
      mascot.setState('idle');
      var btn = document.getElementById('tipMascotBtn');
      if (btn) {
        btn.addEventListener('click', function () {
          audio.tap();
          var t = document.getElementById('tipGuideText');
          var text = mascot.lastSpoken || String((t && t.textContent) || '').replace(/^“|”$/g, '');
          mascot.say(text);
        });
      }
    },
    set: function (text) {
      var t = document.getElementById('tipGuideText');
      if (t) t.textContent = '“' + text + '”';
    },
    hide: function () {
      var c = document.getElementById('qiqiTip');
      if (c) c.hidden = true;
    },
    show: function () {
      var c = document.getElementById('qiqiTip');
      if (c) c.hidden = false;
    }
  };

  /* ---------- 引导手指（点这里） ---------- */
  var guide = {
    el: null,
    outlineEl: null,
    posInStage: function (el) {
      var x = 0, y = 0, node = el;
      var stage = document.getElementById('stage');
      while (node && node !== stage) {
        x += node.offsetLeft || 0;
        y += node.offsetTop || 0;
        node = node.offsetParent;
      }
      return { x: x, y: y, w: el.offsetWidth || 0, h: el.offsetHeight || 0 };
    },
    pointAt: function (el, label, opts) {
      guide.clearOutline();
      if (!el || !el.isConnected) return;
      opts = opts || {};
      var stage = document.getElementById('stage');
      var p = guide.posInStage(el);
      var overlap = opts.overlap != null ? opts.overlap : 34;
      var div = document.createElement('div');
      div.className = 'finger-guide';
      div.innerHTML =
        '<span class="fg-img" role="img" aria-label="点这里"><i class="fg-shape"></i></span>';
      div.style.left = (p.x + p.w / 2 + (opts.dx || 30)) + 'px';
      div.style.top = (p.y + p.h - overlap) + 'px';
      div.style.transform = 'translateX(-50%)';
      stage.appendChild(div);
      guide.el = div;
    },
    outline: function (el) {
      guide.clearOutline();
      if (!el || !el.isConnected) return;
      el.classList.add('guide-outline');
      guide.outlineEl = el;
    },
    clearOutline: function () {
      if (guide.outlineEl) {
        guide.outlineEl.classList.remove('guide-outline');
        guide.outlineEl = null;
      }
    },
    clear: function () {
      guide.clearOutline();
      if (guide.el) { guide.el.remove(); guide.el = null; }
    }
  };

  /* ---------- 休息弹窗（使用时长超时，锁定游戏） ---------- */
  var REST_MSG = '该休息啦，不然眼睛会痛痛的，我们下次再一起学习吧。拜拜';
  var restPopup = {
    el: null,
    show: function (text) {
      if (restPopup.el) return;
      var stage = document.getElementById('stage');
      var div = document.createElement('div');
      div.className = 'rest-overlay';
      div.innerHTML =
        '<div class="rest-card">' +
          '<div class="bubble" style="max-width:640px; text-align:center;"><p class="t-headline-md">' + (text || REST_MSG) + '</p></div>' +
          '<span id="restMascot"></span>' +
          '<div style="display:flex; gap:var(--g-md); flex-wrap:wrap; justify-content:center;">' +
            '<a href="index.html" class="btn btn-primary btn-lg">回首页</a>' +
            '<a href="parent.html" class="btn btn-surface btn-md">家长中心</a>' +
          '</div>' +
        '</div>';
      stage.appendChild(div);
      restPopup.el = div;
      var m = document.getElementById('restMascot');
      if (m) mascot.render(m, 190);
      mascot.setState('idle');
      mascot.say(text || REST_MSG);
    },
    hide: function () {
      if (restPopup.el) { restPopup.el.remove(); restPopup.el = null; }
    }
  };

  /* ---------- 图标（内联 SVG，替代 Material Symbols） ---------- */
  var ICON_PATHS = {
    back: 'M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20v-2z',
    home: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
    soundOn: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
    soundOff: 'M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
    lock: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zM9 6c0-1.66 1.34-3 3-3s3 1.34 3 3v2H9V6zm9 14H6V10h12v10zm-6-3c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2z',
    unlock: 'M12 17c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm6-9h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6h2c0-1.66 1.34-3 3-3s3 1.34 3 3v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm0 12H6V10h12v10z',
    check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    flag: 'M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6z',
    play: 'M8 5v14l11-7z',
    sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
    trophy: 'M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z',
    sparkle: 'M12 2l1.9 5.8L19.5 9.6l-5.6 1.9L12 17.2l-1.9-5.7L4.5 9.6l5.6-1.8L12 2zm8 8l.95 2.9L24 13.9l-3.05.95L20 17.8l-.95-2.95L16 13.9l3.05-1L20 10z',
    campaign: 'M18 11v2h4v-2h-4zm-2 6.61c.96.71 2.21 1.65 3.2 2.39.4-.53.8-1.07 1.2-1.6-.99-.74-2.24-1.68-3.2-2.4-.4.54-.8 1.08-1.2 1.61zM20.4 5.6c-.4-.53-.8-1.07-1.2-1.6-.99.74-2.24 1.68-3.2 2.4.4.53.8 1.07 1.2 1.6.96-.72 2.21-1.65 3.2-2.4zM4 9c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h1v4h2v-4h1l5 3V6L8 9H4zm11.5 3c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.01 1.5-3.34z',
    forward: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
    refresh: 'M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61l1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0012 4c-4.97 0-9 4.03-9 9s4.02 9 9 9a8.994 8.994 0 007.03-14.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
    shield: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z'
  };

  function icon(name, cls) {
    var d = ICON_PATHS[name] || ICON_PATHS.check;
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  /* ---------- 物品 SVG（内联卡通，供数数/匹配使用） ---------- */
  function itemSVG(key, size) {
    var s = size || 64;
    var O = '#5B4A3F';
    var open = '<svg width="' + s + '" height="' + s + '" viewBox="0 0 100 100" fill="none">';
    var close = '</svg>';
    var body;
    switch (key) {
      case 'apple':
        body = '<text x="50" y="52" font-size="82" text-anchor="middle" dominant-baseline="central" fill="#000000">🍎</text>';
        break;
      case 'duck':
        body = '<ellipse cx="50" cy="66" rx="30" ry="22" fill="#FFD166" stroke="' + O + '" stroke-width="5"/>' +
          '<circle cx="74" cy="40" r="18" fill="#FFD166" stroke="' + O + '" stroke-width="5"/>' +
          '<path d="M90 40l16-2-10 10z" fill="#FF9F43" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="80" cy="36" r="3.5" fill="' + O + '"/>' +
          '<path d="M40 60c-4 12 2 20 10 20 9 0 14-8 10-20-6 2-14 2-20 0z" fill="#54C6EB" stroke="' + O + '" stroke-width="4"/>';
        break;
      case 'bird':
        body = '<ellipse cx="46" cy="56" rx="24" ry="20" fill="#54C6EB" stroke="' + O + '" stroke-width="5"/>' +
          '<circle cx="68" cy="34" r="14" fill="#54C6EB" stroke="' + O + '" stroke-width="5"/>' +
          '<path d="M80 30l14 0-7 8z" fill="#FF9F43" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="73" cy="31" r="3" fill="' + O + '"/>' +
          '<path d="M24 56l-14-6 6 14z" fill="#54C6EB" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M30 72l8 10-4-16z" fill="#FFD166" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>';
        break;
      case 'balloon':
        body = '<ellipse cx="50" cy="44" rx="26" ry="32" fill="#FF9F43" stroke="' + O + '" stroke-width="5"/>' +
          '<path d="M40 22c4-10 16-10 20 0" stroke="#FFF6E9" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M50 76l-6 8h12l-6-8z" fill="#FF9F43" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<path d="M50 84c0 8-8 8-8 14M50 84c0 8 8 8 8 14" stroke="' + O + '" stroke-width="3" stroke-linecap="round" fill="none"/>';
        break;
      case 'star':
        body = '<path d="M50 8l11 24 26 3-19 18 5 26-23-13-23 13 5-26L13 35l26-3z" fill="#FFD166" stroke="' + O + '" stroke-width="5" stroke-linejoin="round"/>';
        break;
      case 'fish':
        body = '<ellipse cx="46" cy="50" rx="26" ry="18" fill="#54C6EB" stroke="' + O + '" stroke-width="5"/>' +
          '<path d="M66 50l22-14v28z" fill="#FF9F43" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>' +
          '<circle cx="34" cy="46" r="4" fill="' + O + '"/>' +
          '<path d="M40 60c4 5 12 5 16 0" stroke="' + O + '" stroke-width="3" stroke-linecap="round"/>';
        break;
      case 'flower':
        body = '<circle cx="50" cy="30" r="13" fill="#FF8FA3" stroke="' + O + '" stroke-width="4"/>' +
          '<circle cx="26" cy="46" r="13" fill="#FF8FA3" stroke="' + O + '" stroke-width="4"/>' +
          '<circle cx="74" cy="46" r="13" fill="#FF8FA3" stroke="' + O + '" stroke-width="4"/>' +
          '<circle cx="36" cy="70" r="13" fill="#FF8FA3" stroke="' + O + '" stroke-width="4"/>' +
          '<circle cx="64" cy="70" r="13" fill="#FF8FA3" stroke="' + O + '" stroke-width="4"/>' +
          '<circle cx="50" cy="50" r="12" fill="#FFD166" stroke="' + O + '" stroke-width="4"/>' +
          '<path d="M50 82v10" stroke="' + O + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M40 90c4-8 16-8 20 0" fill="#7ED957" stroke="' + O + '" stroke-width="4" stroke-linejoin="round"/>';
        break;
      case 'candy':
        body = '<circle cx="50" cy="50" r="30" fill="#FF9F43" stroke="' + O + '" stroke-width="5"/>' +
          '<path d="M50 26c6 6-4 10 2 16M50 58c6 6-4 10 2 16M30 38c8 4 6 12 10 16M70 38c-8 4-6 12-10 16" stroke="#FFF6E9" stroke-width="4" stroke-linecap="round" fill="none"/>' +
          '<rect x="48" y="80" width="6" height="14" rx="3" fill="#8a5a2b" stroke="' + O + '" stroke-width="3"/>';
        break;
      case 'cloud':
        body = '<path d="M30 68h40c11 0 20-8 20-19 0-10-8-18-18-18-1-9-9-16-19-16-8 0-15 5-18 12-2-1-4-2-7-2-8 0-15 7-15 15 0 4 2 8 4 11-1 1-2 3-2 5 0 6 5 10 12 10z" fill="#FFFFFF" stroke="' + O + '" stroke-width="5" stroke-linejoin="round"/>';
        break;
      case 'tree':
      default:
        body = '<rect x="44" y="66" width="14" height="26" rx="4" fill="#8a5a2b" stroke="' + O + '" stroke-width="4"/>' +
          '<path d="M50 14c-14 12-22 26-22 38 0 4 2 8 5 10h34c3-2 5-6 5-10 0-12-8-26-22-38z" fill="#7ED957" stroke="' + O + '" stroke-width="5" stroke-linejoin="round"/>' +
          '<circle cx="42" cy="56" r="6" fill="#FF9F43" stroke="' + O + '" stroke-width="3"/>' +
          '<circle cx="62" cy="50" r="6" fill="#FFD166" stroke="' + O + '" stroke-width="3"/>';
        break;
    }
    return open + body + close;
  }

  /* ---------- 等比缩放舞台 ---------- */
  function initStage() {
    var stage = document.getElementById('stage');
    var landscape = document.getElementById('landscape');
    function layout() {
      var portrait = window.innerHeight > window.innerWidth;
      if (landscape) landscape.hidden = !portrait;
      if (!stage) return;
      if (portrait) { stage.style.transform = 'none'; return; }
      var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
      stage.style.transform = 'scale(' + scale + ')';
    }
    window.addEventListener('resize', layout);
    layout();
  }

  /* 当前舞台缩放比例（用于拖拽时把屏幕位移换算回舞台坐标） */
  function stageScale() {
    if (window.innerHeight > window.innerWidth) return 1;
    return Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  }

  /* ---------- 全局提示 ---------- */
  var toastTimer = null;
  function toast(html, ms) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = html;
    document.getElementById('stage').appendChild(el);
    toastTimer = setTimeout(function () { el.remove(); toastTimer = null; }, ms || 3200);
  }

  /* ---------- 导出 ---------- */
  window.NW = {
    courses: courses,
    progress: {
      unitById: unitById, unitByNumber: unitByNumber,
      activityDone: activityDone, unitCompleted: unitCompleted,
      isUnlocked: isUnlocked, completedCount: completedCount,
      recordAttempt: recordAttempt, unitAccuracy: unitAccuracy,
      raw: function () { return progress; },
      reset: function () {
        progress.units = {};
        progress.totalMinutes = 0;
        write(LS.progress, progress);
      }
    },
    settings: {
      get: function () { return settings; },
      update: updateSettings,
      isMuted: isMuted
    },
    session: {
      todayMinutes: todayMinutes, addMinute: addSessionMinute, limitInfo: limitInfo,
      reset: function () {
        rollSession();
        session.minutes = 0;
        write(LS.session, session);
      }
    },
    tts: tts,
    audio: audio,
    mascot: mascot,
    tip: tip,
    guide: guide,
    restPopup: restPopup,
    icon: icon,
    itemSVG: itemSVG,
    initStage: initStage,
    stageScale: stageScale,
    toast: toast
  };
})();
