/* 家长中心：门锁 + 学习报告 + 时长与休息 + 课程解锁 */
(function () {
  'use strict';
  var NW = window.NW;
  var courses = NW.courses;

  var root = document.getElementById('root');
  document.getElementById('homeIcon').innerHTML = NW.icon('home');
  document.getElementById('shieldIcon').innerHTML = NW.icon('shield');

  /* ---------- 门锁：两位数以内加减法，5 选 1，输错 3 次锁 5 分钟 ---------- */
  var gate = { a: 0, b: 0, op: '+', answer: 0, wrong: 0 };
  var LOCK_KEY = 'nw.parentlock.v1';
  var LOCK_MS = 5 * 60 * 1000;

  function newGate() {
    if (Math.random() < 0.5) {
      gate.op = '+';
      gate.a = 1 + Math.floor(Math.random() * 49);
      gate.b = 1 + Math.floor(Math.random() * 49);
      gate.answer = gate.a + gate.b;
    } else {
      gate.op = '−';
      gate.a = 1 + Math.floor(Math.random() * 98);
      gate.b = 1 + Math.floor(Math.random() * gate.a);
      gate.answer = gate.a - gate.b;
    }
  }

  function lockInfo() {
    try {
      var raw = localStorage.getItem(LOCK_KEY);
      if (!raw) return { locked: false, remaining: 0 };
      var d = JSON.parse(raw);
      var remain = (d.lockedUntil || 0) - Date.now();
      return { locked: remain > 0, remaining: remain };
    } catch (e) { return { locked: false, remaining: 0 }; }
  }

  function setLock() {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify({ lockedUntil: Date.now() + LOCK_MS })); } catch (e) {}
  }

  /* 生成 5 个答案选项（含 1 个正确答案） */
  function makeChoices() {
    var set = {};
    set[gate.answer] = true;
    while (Object.keys(set).length < 5) {
      var delta = 1 + Math.floor(Math.random() * 12);
      var v = Math.random() < 0.5 ? gate.answer - delta : gate.answer + delta;
      if (v < 0) v = gate.answer + delta;
      set[v] = true;
    }
    var arr = Object.keys(set).map(Number);
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function renderGate() {
    var lock = lockInfo();
    if (lock.locked) { renderLocked(lock.remaining); return; }

    newGate();
    gate.wrong = 0;
    var choices = makeChoices();
    var choicesHtml = choices.map(function (v) {
      return '<button type="button" class="gate-choice" data-val="' + v + '">' + v + '</button>';
    }).join('');

    root.innerHTML =
      '<div class="gate-card card" style="padding:var(--g-xl);">' +
        '<p class="t-title-lg" style="margin-bottom:4px;">家长门锁</p>' +
        '<p class="t-body-md muted-text" style="margin-bottom:var(--g-lg);">请选出正确答案（答错 3 次将锁定 5 分钟）</p>' +
        '<div class="gate-equation">' + gate.a + ' ' + gate.op + ' ' + gate.b + ' = ?</div>' +
        '<div class="gate-choices">' + choicesHtml + '</div>' +
        '<p id="gateHint" class="t-body-md muted-text" style="min-height:24px; margin:var(--g-md) 0;"></p>' +
        '<a href="index.html" class="btn btn-surface-ghost btn-md">返回首页</a>' +
      '</div>';

    var hint = document.getElementById('gateHint');
    document.querySelectorAll('.gate-choice').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = parseInt(btn.getAttribute('data-val'), 10);
        if (val === gate.answer) {
          try { localStorage.removeItem(LOCK_KEY); } catch (e) {}
          renderPanel();
        } else {
          gate.wrong++;
          btn.classList.add('wrong');
          if (gate.wrong >= 3) {
            setLock();
            renderLocked(LOCK_MS);
          } else {
            hint.textContent = '再想一想哦（还剩 ' + (3 - gate.wrong) + ' 次机会）';
            var card = document.querySelector('.gate-card');
            card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
            setTimeout(function () { btn.classList.remove('wrong'); }, 700);
          }
        }
      });
    });
  }

  var lockTimer = null;
  function renderLocked(remaining) {
    if (lockTimer) { clearInterval(lockTimer); lockTimer = null; }
    root.innerHTML =
      '<div class="gate-card card" style="padding:var(--g-xl);">' +
        '<p class="t-title-lg" style="margin-bottom:4px;">家长门锁</p>' +
        '<p class="t-body-md" style="margin-bottom:var(--g-lg);">尝试次数过多，已锁定，请稍后再试</p>' +
        '<div id="lockCountdown" class="t-mono" style="font-size:34px; color:var(--primary); margin-bottom:var(--g-lg);"></div>' +
        '<a href="index.html" class="btn btn-surface-ghost btn-md">返回首页</a>' +
      '</div>';

    var el = document.getElementById('lockCountdown');
    var endAt = Date.now() + remaining;
    function tick() {
      var ms = endAt - Date.now();
      if (ms <= 0) {
        clearInterval(lockTimer); lockTimer = null;
        renderGate();
        return;
      }
      var sec = Math.ceil(ms / 1000);
      var m = Math.floor(sec / 60);
      var s = sec % 60;
      el.textContent = m + ' 分 ' + String(s).padStart(2, '0') + ' 秒后解锁';
    }
    tick();
    lockTimer = setInterval(tick, 1000);
  }

  /* ---------- 学习报告 ---------- */
  function fmtTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d)) return '—';
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function reportRows() {
    var raw = NW.progress.raw();
    var html = '';
    courses.units.forEach(function (u) {
      var rec = raw.units[u.id] || { activities: {} };
      var completed = NW.progress.unitCompleted(u.id);
      var acc = NW.progress.unitAccuracy(u.id);
      var attempts = 0, lastAt = null;
      u.activities.forEach(function (a) {
        var r = rec.activities[a.type] || {};
        attempts += r.attempts || 0;
        if (r.lastAt) lastAt = r.lastAt;
      });
      var accCls = acc >= 80 ? '' : (acc >= 50 ? 'mid' : 'low');
      var status = completed
        ? '<span class="status-tag ok">已完成</span>'
        : '<span class="status-tag no">未完成</span>';
      html += '<div class="report-row">' +
        '<span class="num" style="color:var(--on-surface);">' + u.number + '</span>' +
        '<div>' + status + '</div>' +
        '<span class="t-mono" style="text-align:center;">' + attempts + '</span>' +
        '<span class="t-mono" style="text-align:center;">' + acc + '%</span>' +
        '<span class="t-body-md muted-text" style="text-align:right;">' + fmtTime(lastAt) + '</span>' +
        '</div>' +
        '<div class="bar-track" style="margin:2px 0 8px 44px;"><div class="bar-fill ' + accCls + '" style="width:' + (completed ? Math.max(acc, 8) : 0) + '%;"></div></div>';
    });
    return html;
  }

  /* ---------- 时长 / 休息 ---------- */
  function renderPanel() {
    var s = NW.settings.get();
    var done = NW.progress.completedCount();
    var today = NW.session.todayMinutes() || 0;
    var total = NW.progress.raw().totalMinutes || 0;

    var unlockRows = courses.units.map(function (u) {
      var unlocked = NW.progress.isUnlocked(u.id);
      return '<div class="unlock-row">' +
        '<span class="num" style="color:var(--on-surface);">' + u.number + '</span>' +
        '<span class="t-body-md">' + u.theme.name + '（数字 ' + u.number + '）</span>' +
        '<button class="btn btn-md ' + (unlocked ? 'btn-tertiary' : 'btn-surface-ghost') + '" data-unlock="' + u.id + '" data-state="' + (unlocked ? '1' : '0') + '">' +
          '<span class="icon" style="font-size:18px;">' + NW.icon(unlocked ? 'unlock' : 'lock') + '</span>' +
          (unlocked ? '已解锁' : '已锁定') +
        '</button>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div style="display:flex; flex-direction:column; gap:var(--g-lg); width:100%; max-width:1120px; padding-bottom:var(--g-lg);">' +
        '<div style="display:flex; justify-content:space-between; align-items:center;">' +
          '<div style="display:flex; gap:var(--g-md);">' +
            '<div class="pill green t-label-lg">已完成数字 <b id="sumDone">' + done + '</b>/10</div>' +
            '<div class="pill t-label-lg">今日时长 <b id="sumToday">' + today + '</b> 分钟</div>' +
            '<div class="pill yellow t-label-lg">累计时长 <b id="sumTime">' + total + '</b> 分钟</div>' +
          '</div>' +
          '<div style="display:flex; gap:var(--g-sm);">' +
            '<button id="resetBtn" class="btn btn-warning btn-md"><span class="icon" style="font-size:18px;">' + NW.icon('refresh') + '</span>重置学习状态</button>' +
            '<button id="relockBtn" class="btn btn-surface-ghost btn-md"><span class="icon" style="font-size:18px;">' + NW.icon('lock') + '</span>重新上锁</button>' +
          '</div>' +
        '</div>' +

        '<div class="panel-grid">' +
          '<div class="section-card">' +
            '<div class="section-title"><span class="icon" style="font-size:22px; color:var(--primary);">' + NW.icon('trophy') + '</span>学习报告</div>' +
            '<div class="report-row" style="color:var(--on-surface-variant); border-bottom:3px solid var(--outline);"><span class="t-label-sm">数字</span><span class="t-label-sm">状态</span><span class="t-label-sm" style="text-align:center;">尝试</span><span class="t-label-sm" style="text-align:center;">正确率</span><span class="t-label-sm" style="text-align:right;">最近完成</span></div>' +
            '<div style="max-height:320px; overflow:auto;">' + reportRows() + '</div>' +
          '</div>' +

          '<div style="display:flex; flex-direction:column; gap:var(--g-lg);">' +
            '<div class="section-card">' +
              '<div class="section-title"><span class="icon" style="font-size:22px; color:var(--secondary);">' + NW.icon('timer') + '</span>使用时长与休息</div>' +
              '<div class="field"><label>每日使用上限</label><div style="display:flex; gap:var(--g-md); align-items:center;"><input id="limitMin" class="input" type="number" min="1" max="180" value="' + s.dailyLimitMinutes + '"><span class="t-body-md">分钟</span><button id="limitToggle" class="toggle ' + (s.dailyLimitEnabled ? 'on' : '') + '"></button></div></div>' +
              '<div class="field"><label>连续玩耍提醒</label><div style="display:flex; gap:var(--g-md); align-items:center;"><input id="restMin" class="input" type="number" min="1" max="120" value="' + s.restReminderMinutes + '"><span class="t-body-md">分钟</span><button id="restToggle" class="toggle ' + (s.restReminderEnabled ? 'on' : '') + '"></button></div></div>' +
              '<div class="field"><label>全局静音</label><button id="muteToggle" class="toggle ' + (s.muted ? 'on' : '') + '"></button></div>' +
            '</div>' +

            '<div class="section-card">' +
              '<div class="section-title"><span class="icon" style="font-size:22px; color:var(--tertiary);">' + NW.icon('flag') + '</span>课程解锁管理</div>' +
              '<div style="display:flex; gap:var(--g-sm); margin-bottom:var(--g-md);">' +
                '<button id="unlockAllBtn" class="btn btn-tertiary btn-md">解锁全部</button>' +
                '<button id="restoreBtn" class="btn btn-surface btn-md"><span class="icon" style="font-size:18px;">' + NW.icon('refresh') + '</span>恢复顺序解锁</button>' +
              '</div>' +
              '<div style="max-height:250px; overflow:auto;">' + unlockRows + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindPanel(s);
  }

  function bindPanel(s) {
    var limitMin = document.getElementById('limitMin');
    var restMin = document.getElementById('restMin');

    function num(el, def) { var v = parseInt(el.value, 10); return isNaN(v) || v < 1 ? def : v; }

    limitMin.addEventListener('change', function () { NW.settings.update({ dailyLimitMinutes: num(limitMin, 20) }); });
    restMin.addEventListener('change', function () { NW.settings.update({ restReminderMinutes: num(restMin, 15) }); });

    document.getElementById('limitToggle').addEventListener('click', function () {
      NW.settings.update({ dailyLimitEnabled: !NW.settings.get().dailyLimitEnabled });
      this.classList.toggle('on');
    });
    document.getElementById('restToggle').addEventListener('click', function () {
      NW.settings.update({ restReminderEnabled: !NW.settings.get().restReminderEnabled });
      this.classList.toggle('on');
    });
    document.getElementById('muteToggle').addEventListener('click', function () {
      NW.settings.update({ muted: !NW.settings.get().muted });
      this.classList.toggle('on');
      if (NW.settings.get().muted) { NW.tts.cancel(); NW.audio.bgmStop(); }
    });

    document.getElementById('unlockAllBtn').addEventListener('click', function () {
      var all = courses.units.map(function (u) { return u.id; });
      NW.settings.update({ manualUnlock: { enabled: true, unlockedIds: all, lockedIds: [] } });
      renderPanel();
    });
    document.getElementById('restoreBtn').addEventListener('click', function () {
      NW.settings.update({ manualUnlock: { enabled: false, unlockedIds: [], lockedIds: [] } });
      renderPanel();
    });
    document.getElementById('relockBtn').addEventListener('click', function () { renderGate(); });

    document.getElementById('resetBtn').addEventListener('click', function () {
      if (window.confirm('确定要重置所有学习状态吗？\n\n将清空：已完成关卡、学习报告（尝试次数/正确率/最近完成时间）、今日与累计学习时长。\n\n时长与休息设置、静音、课程解锁管理不受影响。')) {
        NW.progress.reset();
        NW.session.reset();
        renderPanel();
      }
    });

    document.querySelectorAll('[data-unlock]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-unlock');
        var state = btn.getAttribute('data-state');
        var m = Object.assign({}, NW.settings.get().manualUnlock || { enabled: false, unlockedIds: [], lockedIds: [] });
        if (state === '1') {
          /* 当前已解锁 → 手动锁定 */
          m.enabled = true;
          m.lockedIds = m.lockedIds.concat([id]).filter(function (v, i, a) { return a.indexOf(v) === i; });
          m.unlockedIds = (m.unlockedIds || []).filter(function (v) { return v !== id; });
        } else {
          /* 当前锁定 → 手动解锁 */
          m.enabled = true;
          m.unlockedIds = (m.unlockedIds || []).concat([id]).filter(function (v, i, a) { return a.indexOf(v) === i; });
          m.lockedIds = (m.lockedIds || []).filter(function (v) { return v !== id; });
        }
        NW.settings.update({ manualUnlock: m });
        renderPanel();
      });
    });
  }

  NW.initStage();
  renderGate();
})();
