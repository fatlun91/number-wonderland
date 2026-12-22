/* ============================================================
   玩法引擎：数字认知(recognize) / 数一数(count) /
   数量匹配(match) / 排序复习(sort)
   ============================================================ */
(function () {
  'use strict';
  var NW = window.NW;

  var params = new URLSearchParams(window.location.search);
  var sortN = parseInt(params.get('sort') || '0', 10);
  var unitId = params.get('unit');
  var type = params.get('type') || 'count';
  var unit = unitId ? NW.progress.unitById(unitId) : null;
  var activity = unit ? unit.activities.filter(function (a) { return a.type === type; })[0] : null;

  var root = document.getElementById('root');
  var stepsWrap = document.getElementById('stepsWrap');
  var soundBtn = document.getElementById('soundBtn');
  var soundIcon = document.getElementById('soundIcon');

  document.getElementById('backIcon').innerHTML = NW.icon('back');

  /* ---------- 通用：声音 / 主角 / 引导 ---------- */
  function refreshSoundIcon() {
    soundIcon.innerHTML = NW.settings.isMuted() ? NW.icon('soundOff') : NW.icon('soundOn');
  }
  refreshSoundIcon();

  soundBtn.addEventListener('click', function () {
    var s = NW.settings.get();
    NW.settings.update({ muted: !s.muted });
    refreshSoundIcon();
    if (NW.settings.isMuted()) { NW.tts.cancel(); NW.audio.bgmStop(); }
    else { NW.audio.tap(); }
  });

  function say(text, cb) { NW.mascot.say(text, cb); }

  /* 激活一个玩法屏幕：仅写入游戏内容，奇奇提示固定在顶部 */
  function activate(html) {
    root.innerHTML = html;
  }

  function setGuide(text) {
    NW.tip.set(text);
  }

  /* 引导手指：用于「下一步」按钮等；opts 可传 {overlap, dx} */
  function pointHint(selector, label, delay, opts) {
    setTimeout(function () {
      var el = document.querySelector(selector);
      if (el) NW.guide.pointAt(el, label, opts);
    }, delay || 0);
  }

  /* 边框引导：给目标元素加脉动描边，用于游戏内分步提示 */
  function outlineHint(selector, delay) {
    setTimeout(function () {
      var el = document.querySelector(selector);
      if (el) NW.guide.outline(el);
    }, delay || 0);
  }

  function nextHref() {
    if (type === 'count') return 'activity.html?unit=' + encodeURIComponent(unitId) + '&type=recognize';
    if (type === 'recognize') return 'activity.html?unit=' + encodeURIComponent(unitId) + '&type=match';
    if (type === 'match') return 'activity.html?unit=' + encodeURIComponent(unitId) + '&type=fingers';
    return 'level-map.html';
  }
  function nextLabel() {
    if (type === 'count') return '太棒了！去认一认';
    if (type === 'recognize') return '真厉害！去配一配';
    if (type === 'match') return '真棒！去数手指';
    return '全部通关！回地图';
  }

  function showNext() {
    var wrap = document.getElementById('nextWrap');
    if (!wrap) return;
    wrap.hidden = false;
    NW.guide.clear();
    pointHint('#nextWrap .btn', '点这里', 400);
  }

  /* ---------- 顶部步骤条 ---------- */
  function renderSteps() {
    if (sortN > 0) {
      stepsWrap.innerHTML = '<div class="steps"><span class="icon" style="font-size:20px; color:var(--primary);">' + NW.icon('sort') + '</span>' +
        '<span class="t-headline-md">数字排一排 · 1～' + sortN + ' 复习</span>' +
        '<span id="sortProgress" class="pill solid t-mono" style="font-size:16px;">0 / ' + sortN + '</span></div>';
      return;
    }
    var names = { count: '1 数一数', recognize: '2 认一认', match: '3 配一配', fingers: '4 数手指' };
    var order = ['count', 'recognize', 'match', 'fingers'];
    var html = '<div class="steps">';
    order.forEach(function (t, i) {
      var done = NW.progress.activityDone(unitId, t);
      var cls = 'step' + (t === type ? ' on' : (done ? ' done' : ''));
      var icon = done ? '<span class="icon">' + NW.icon('check') + '</span>' : '';
      html += '<a class="' + cls + '" href="activity.html?unit=' + encodeURIComponent(unitId) + '&type=' + t + '">' + icon + names[t] + '</a>';
      if (i < order.length - 1) html += '<span class="step-dash"></span>';
    });
    html += '</div>';
    stepsWrap.innerHTML = html;
  }

  /* ---------- 玩法：认一认 ---------- */
  function renderRecognize() {
    var v = activity.voice;
    var opts = activity.options.map(function (n) {
      return '<button type="button" class="choice" data-val="' + n + '">' + n + '</button>';
    }).join('');

    activate(
      '<div style="display:flex; align-items:center; justify-content:center; gap:var(--g-xl); width:100%; max-width:1060px;">' +
        '<button id="heroNumber" type="button" class="hero-number">' +
          '<span class="num">' + activity.number + '</span>' +
          '<span class="pill" style="font-size:14px;"><span class="icon" style="font-size:18px;">' + NW.icon('campaign') + '</span>点我读一读</span>' +
        '</button>' +
      '</div>' +
      '<section class="choice-grid">' + opts + '</section>' +
      '<div id="nextWrap" class="pop" hidden><a class="btn btn-tertiary btn-lg" href="' + nextHref() + '">' +
        '<span class="icon" style="font-size:30px;">' + NW.icon('trophy') + '</span>' + nextLabel() + '</a></div>'
    );

    setGuide(v.intro + '。' + v.question);
    var started = false;
    var hero = document.getElementById('heroNumber');

    setTimeout(function () {
      if (!started) {
        started = true;
        say(v.intro, function () { say(v.question); });
      }
    }, 450);

    hero.addEventListener('click', function () {
      NW.audio.tap();
      hero.classList.remove('pop'); void hero.offsetWidth; hero.classList.add('pop');
      setGuide(v.intro + '。你听清了吗？');
      say(v.intro);
    });

    document.querySelectorAll('.choice').forEach(function (b) {
      b.addEventListener('click', function () {
        var val = parseInt(b.getAttribute('data-val'), 10);
        if (val === activity.number) {
          NW.audio.correct();
          NW.progress.recordAttempt(unitId, 'recognize', true);
          document.querySelectorAll('.choice').forEach(function (x) { x.classList.remove('correct', 'wrong'); });
          b.classList.add('correct', 'pop');
          setGuide(v.correct + ' ' + v.done);
          NW.mascot.setState('happy');
          say(v.correct, function () { say(v.done); });
          showNext();
          NW.guide.clear();
        } else {
          NW.audio.wrong();
          NW.progress.recordAttempt(unitId, 'recognize', false);
          b.classList.add('wrong');
          setGuide(v.retry);
          NW.mascot.setState('encourage');
          say(v.retry);
          setTimeout(function () { b.classList.remove('wrong'); NW.mascot.setState('idle'); }, 900);
        }
      });
    });
  }

  /* ---------- 玩法：数一数 ---------- */
  function renderCount() {
    var v = activity.voice;
    var counted = 0;
    var itemSize = activity.number > 6 ? 74 : 88;

    var itemsHtml = activity.items.map(function (it, i) {
      return '<button type="button" class="count-item" data-idx="' + i + '">' + NW.itemSVG(it.svg, itemSize) + '</button>';
    }).join('');

    var optsHtml = activity.options.map(function (n) {
      return '<button type="button" class="choice" data-val="' + n + '">' + n + '</button>';
    }).join('');

    activate(
      '<div class="item-panel">' + itemsHtml + '</div>' +
      '<section id="choiceArea" hidden>' +
        '<p class="t-title-lg text-center" style="margin-bottom:var(--g-md);">选一选，一共有几个？</p>' +
        '<div class="choice-grid">' + optsHtml + '</div>' +
      '</section>' +
      '<div id="nextWrap" class="pop" hidden><a class="btn btn-tertiary btn-lg" href="' + nextHref() + '">' +
        '<span class="icon" style="font-size:30px;">' + NW.icon('trophy') + '</span>' + nextLabel() + '</a></div>'
    );

    setGuide(v.intro);
    setTimeout(function () { say(v.intro); }, 450);

    var items = document.querySelectorAll('.count-item');
    items.forEach(function (el) {
      el.addEventListener('click', function () {
        if (el.classList.contains('counted')) return;
        el.classList.add('counted');
        NW.audio.tap();
        var n = counted + 1;
        counted = n;
        var badge = document.createElement('span');
        badge.className = 'item-num';
        badge.textContent = String(n);
        el.appendChild(badge);
        say(v.counting[n - 1] || String(n));
        NW.guide.clear();
        if (counted >= activity.number) {
          outlineHint('#choiceArea .choice-grid', 1100);
        } else {
          outlineHint('.count-item:not(.counted)', 200);
        }
        if (counted >= activity.number) {
          setTimeout(function () {
            NW.audio.win();
            setGuide(v.summary + ' ' + v.question);
            NW.mascot.setState('happy');
            /* 选项不依赖语音结束，数完立即显示 */
            var choiceArea = document.getElementById('choiceArea');
            if (choiceArea) choiceArea.hidden = false;
            say(v.summary, function () { say(v.question); });
          }, 500);
        }
      });
    });

    document.querySelectorAll('#choiceArea .choice').forEach(function (b) {
      b.addEventListener('click', function () {
        var val = parseInt(b.getAttribute('data-val'), 10);
        if (val === activity.number) {
          NW.audio.correct();
          NW.progress.recordAttempt(unitId, 'count', true);
          document.querySelectorAll('#choiceArea .choice').forEach(function (x) { x.classList.remove('correct', 'wrong'); });
          b.classList.add('correct', 'pop');
          setGuide(v.correct + ' ' + v.done);
          NW.mascot.setState('happy');
          say(v.correct, function () { say(v.done); });
          showNext();
          NW.guide.clear();
        } else {
          NW.audio.wrong();
          NW.progress.recordAttempt(unitId, 'count', false);
          b.classList.add('wrong');
          setGuide(v.retry);
          NW.mascot.setState('encourage');
          say(v.retry);
          NW.guide.clear();
          outlineHint('#choiceArea .choice-grid', 300);
          setTimeout(function () { b.classList.remove('wrong'); NW.mascot.setState('idle'); }, 900);
        }
      });
    });
  }

  /* ---------- 玩法：配一配（拖拽为主，点选兜底） ---------- */
  function renderMatch() {
    var v = activity.voice;
    var groupsHtml = activity.items.map(function (g) {
      var imgs = '';
      for (var i = 0; i < g.count; i++) imgs += NW.itemSVG(g.svg, 40);
      return '<div class="match-group" data-count="' + g.count + '"><div class="items">' + imgs + '</div></div>';
    }).join('');

    activate(
      '<div class="match-zone">' +
        '<div id="matchNumber" class="match-number" data-num="' + activity.number + '">' + activity.number + '</div>' +
        '<div class="match-groups">' + groupsHtml + '</div>' +
      '</div>' +
      '<div id="nextWrap" class="pop" hidden><a class="btn btn-tertiary btn-lg" href="' + nextHref() + '">' +
        '<span class="icon" style="font-size:30px;">' + NW.icon('trophy') + '</span>' + nextLabel() + '</a></div>'
    );

    setGuide(v.intro);
    setTimeout(function () { say(v.intro); }, 450);

    var num = document.getElementById('matchNumber');
    var groups = document.querySelectorAll('.match-group');
    var selected = false;
    var suppressClick = false;
    var dragging = false, moved = false, sx = 0, sy = 0;
    var tx = 0, ty = 0, startTx = 0, startTy = 0;
    var returnTimer = null;

    function applyNumTransform() {
      num.style.transform = (tx === 0 && ty === 0) ? '' : 'translate(' + tx + 'px,' + ty + 'px) scale(1.08)';
    }

    /* 松手后 3 秒内无新拖拽才回弹 */
    function scheduleReturn() {
      if (returnTimer) { clearTimeout(returnTimer); returnTimer = null; }
      returnTimer = setTimeout(resetNum, 3000);
    }

    function resetNum() {
      if (returnTimer) { clearTimeout(returnTimer); returnTimer = null; }
      tx = 0; ty = 0;
      num.classList.remove('selected', 'dragging');
      num.style.transform = '';
      num.style.pointerEvents = '';
      selected = false;
    }

    function placeOn(group, delayReset) {
      var cnt = parseInt(group.getAttribute('data-count'), 10);
      if (cnt === activity.number) {
        NW.audio.correct();
        NW.progress.recordAttempt(unitId, 'match', true);
        group.classList.add('matched', 'pop');
        setGuide(v.correct + ' ' + v.done);
        NW.mascot.setState('happy');
        say(v.correct, function () { say(v.done); });
        showNext();
        NW.guide.clear();
        resetNum();
      } else {
        NW.audio.wrong();
        NW.progress.recordAttempt(unitId, 'match', false);
        group.classList.add('drop-hover');
        group.style.background = 'var(--warning)';
        setGuide(v.retry);
        NW.mascot.setState('encourage');
        say(v.retry);
        NW.guide.clear();
        outlineHint('#matchNumber', 300);
        setTimeout(function () { group.style.background = ''; group.classList.remove('drop-hover'); NW.mascot.setState('idle'); }, 900);
        if (delayReset) scheduleReturn(); else resetNum();
      }
    }

    /* 点选兜底：点数字选中，点组放置 */
    num.addEventListener('click', function () {
      if (suppressClick) { suppressClick = false; return; }
      NW.audio.tap();
      selected = !selected;
      num.classList.toggle('selected', selected);
      NW.guide.clear();
      if (selected) outlineHint('.match-groups', 0);
      else outlineHint('#matchNumber', 0);
    });
    groups.forEach(function (g) {
      g.addEventListener('click', function () {
        if (!selected) { setGuide(v.intro); say(v.intro); NW.guide.clear(); outlineHint('#matchNumber', 0); return; }
        placeOn(g);
      });
    });

    /* 拖拽：跟手；松手后 3 秒内无新拖拽才回弹 */
    num.addEventListener('pointerdown', function (e) {
      if (returnTimer) { clearTimeout(returnTimer); returnTimer = null; }
      NW.guide.clear();
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      startTx = tx; startTy = ty;
      try { num.setPointerCapture(e.pointerId); } catch (err) {}
      num.classList.add('dragging');
      num.style.pointerEvents = 'none';
    });
    num.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var s = NW.stageScale();
      var rx = e.clientX - sx, ry = e.clientY - sy;
      if (!moved && Math.hypot(rx, ry) > 8) moved = true;
      if (moved) {
        tx = startTx + rx / s;
        ty = startTy + ry / s;
        applyNumTransform();
      }
    });
    num.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      if (!moved) {
        num.style.pointerEvents = '';
        num.classList.remove('dragging');
        if (tx !== 0 || ty !== 0) scheduleReturn();
        return;
      }
      suppressClick = true;
      num.classList.remove('dragging');
      /* num 仍为 pointer-events:none，命中检测拿到的是下方分组 */
      var el = document.elementFromPoint(e.clientX, e.clientY);
      num.style.pointerEvents = '';
      var group = el && el.closest ? el.closest('.match-group') : null;
      if (group) {
        var cnt = parseInt(group.getAttribute('data-count'), 10);
        placeOn(group, cnt !== activity.number);
      } else {
        scheduleReturn();
      }
    });
  }

  /* ---------- 玩法：数手指（手指算，学习当前数字） ---------- */
  function renderFingers() {
    var v = activity.voice;
    var targetFingers = activity.number;
    var counted = 0;

    var FINGER_SPECS = [
      { name: '大拇指', x: 25, topY: 66, joints: [94] },
      { name: '食指', x: 57, topY: 30, joints: [62, 90] },
      { name: '中指', x: 89, topY: 16, joints: [52, 84] },
      { name: '无名指', x: 121, topY: 30, joints: [62, 90] },
      { name: '小指', x: 153, topY: 48, joints: [74, 98] }
    ];

    function handSVG(raised, label, interactive, w, h) {
      var palmTop = 118;
      var inner = '<rect x="25" y="114" width="160" height="86" rx="34" fill="#FFD166" stroke="#5B4A3F" stroke-width="5"/>';
      for (var i = 0; i < 5; i++) {
        var up = i < raised;
        var spec = FINGER_SPECS[i];
        var fx = spec.x;
        if (up) {
          var fillH = (palmTop - spec.topY) + 22;
          var joints = '';
          for (var j = 0; j < spec.joints.length; j++) {
            joints += '<line x1="' + (fx + 8) + '" y1="' + spec.joints[j] + '" x2="' + (fx + 24) + '" y2="' + spec.joints[j] + '" stroke="#5B4A3F" stroke-width="3" stroke-linecap="round" opacity="0.38"/>';
          }
          var badgeY = Math.round((spec.topY + palmTop) / 2) + 6;
          var attrs = interactive ? ' class="finger-btn" role="button" data-counted="0"' : '';
          inner += '<g' + attrs + '>' +
            '<rect class="finger-fill" x="' + fx + '" y="' + spec.topY + '" width="32" height="' + fillH + '" rx="16" fill="#FFD166"/>' +
            '<path d="M ' + fx + ',124 L ' + fx + ',' + (spec.topY + 16) + ' A 16,16 0 0 1 ' + (fx + 32) + ',' + (spec.topY + 16) + ' L ' + (fx + 32) + ',124" fill="none" stroke="#5B4A3F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<rect x="' + (fx + 8) + '" y="' + (spec.topY + 6) + '" width="16" height="10" rx="5" fill="#FFF6E9" stroke="#5B4A3F" stroke-width="2.5" opacity="0.85"/>' +
            joints +
            (interactive ? '<g class="finger-badge" style="display:none;"><circle cx="' + (fx + 16) + '" cy="' + badgeY + '" r="12" fill="#FF9F43" stroke="#5B4A3F" stroke-width="2.5"/><text x="' + (fx + 16) + '" y="' + (badgeY + 5) + '" text-anchor="middle" fill="#2E1500" font-size="14" font-weight="700"></text></g>' : '') +
            '</g>';
        } else {
          inner += '<g aria-hidden="true"><rect x="' + fx + '" y="96" width="32" height="32" rx="14" fill="#F7DECF" stroke="#5B4A3F" stroke-width="4.5"/><line x1="' + (fx + 8) + '" y1="112" x2="' + (fx + 24) + '" y2="112" stroke="#5B4A3F" stroke-width="3" stroke-linecap="round" opacity="0.35"/></g>';
        }
      }
      if (label) inner += '<text x="105" y="168" text-anchor="middle" fill="#251A00" font-size="18" font-weight="700">' + label + '</text>';
      return '<svg width="' + (w || 184) + '" height="' + (h || 190) + '" viewBox="0 0 210 210" fill="none" style="overflow:visible;">' + inner + '</svg>';
    }

    function buildChoices(correct) {
      var set = [correct];
      var cands = [correct - 1, correct + 1, correct + 2, correct - 2, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      for (var i = 0; i < cands.length && set.length < 3; i++) {
        var n = cands[i];
        if (n >= 1 && n <= 10 && set.indexOf(n) === -1) set.push(n);
      }
      set.sort(function (a, b) { return a - b; });
      return set;
    }

    activate(
      '<div class="item-panel" id="handsStage"></div>' +
      '<div class="choice-grid" id="fingerChoices"></div>' +
      '<div id="nextWrap" class="pop" hidden><a class="btn btn-tertiary btn-lg" href="' + nextHref() + '">' +
        '<span class="icon" style="font-size:30px;">' + NW.icon('trophy') + '</span>' + nextLabel() + '</a></div>'
    );

    setGuide(v.prompt);
    setTimeout(function () { say(v.prompt); }, 450);

    /* 渲染手与选项（目标 = 当前数字） */
    var stage = document.getElementById('handsStage');
    stage.innerHTML = targetFingers <= 5
      ? handSVG(targetFingers, '一只手', true, 184, 190)
      : handSVG(5, '左手 5 根', true, 184, 190) + handSVG(targetFingers - 5, '右手 ' + (targetFingers - 5) + ' 根', true, 184, 190);

    stage.querySelectorAll('.finger-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('data-counted') === '1') return;
        counted++;
        btn.setAttribute('data-counted', '1');
        var fill = btn.querySelector('.finger-fill');
        if (fill) fill.setAttribute('fill', '#7ED957');
        var badge = btn.querySelector('.finger-badge');
        var bt = btn.querySelector('.finger-badge text');
        if (bt) bt.textContent = String(counted);
        if (badge) badge.style.display = '';
        var msg = counted < targetFingers
          ? counted + '！继续点下一根手指吧！'
          : '一共 ' + targetFingers + ' 根手指！在下面点出数字 ' + targetFingers + ' 吧！';
        setGuide(msg);
        say(msg);
      });
    });

    var grid = document.getElementById('fingerChoices');
    grid.innerHTML = buildChoices(targetFingers).map(function (n) {
      return '<button type="button" class="choice" data-val="' + n + '">' + n + '</button>';
    }).join('');
    grid.querySelectorAll('.choice').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = parseInt(btn.getAttribute('data-val'), 10);
        if (val === targetFingers) {
          NW.audio.correct();
          NW.progress.recordAttempt(unitId, 'fingers', true);
          btn.classList.add('correct', 'pop');
          var winMsg = '太棒了！就是 ' + targetFingers + ' 根手指！你真聪明！';
          setGuide(winMsg + ' ' + v.done);
          NW.mascot.setState('happy');
          say(winMsg, function () { say(v.done); });
          showNext();
        } else {
          NW.audio.wrong();
          NW.progress.recordAttempt(unitId, 'fingers', false);
          btn.classList.add('wrong');
          setGuide(v.retry);
          NW.mascot.setState('encourage');
          say(v.retry);
          setTimeout(function () { btn.classList.remove('wrong'); NW.mascot.setState('idle'); }, 900);
        }
      });
    });
  }

  /* ---------- 玩法：排一排（排序复习） ---------- */
  function renderSort() {
    var locked = 0;
    var shuffled = [];
    for (var n = 1; n <= sortN; n++) shuffled.push(n);
    for (var i = shuffled.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = t;
    }

    var slotsHtml = '';
    for (var s = 1; s <= sortN; s++) {
      var dots = '';
      for (var d = 0; d < s; d++) dots += '<span class="dot"></span>';
      slotsHtml += '<div class="sort-slot" data-slot="' + s + '"><span class="slot-num">?</span><span class="dots">' + dots + '</span></div>';
    }
    var cardsHtml = shuffled.map(function (v) {
      return '<div class="sort-card" data-num="' + v + '">' + v + '</div>';
    }).join('');

    activate(
      '<section style="width:100%; max-width:900px;"><div class="sort-slots">' + slotsHtml + '</div></section>' +
      '<section style="width:100%; max-width:900px;"><div class="sort-cards">' + cardsHtml + '</div></section>' +
      '<div id="nextWrap" class="pop" hidden><a class="btn btn-tertiary btn-lg" href="level-map.html">' +
        '<span class="icon" style="font-size:30px;">' + NW.icon('trophy') + '</span>排得真整齐！回地图</a></div>'
    );

    setGuide('把下面的数字卡片，按 1 到 ' + sortN + ' 的顺序排进小车厢里吧！');
    setTimeout(function () { say('把数字卡片，按 1 到 ' + sortN + ' 的顺序排进小车厢里吧！'); }, 450);

    var progress = document.getElementById('sortProgress');
    var cards = document.querySelectorAll('.sort-card');
    var slots = document.querySelectorAll('.sort-slot');
    var selectedNum = null;
    var suppressClick = false;

    function clearSelected() { cards.forEach(function (c) { c.classList.remove('selected'); }); selectedNum = null; }

    function place(slot, num) {
      if (!num || slot.getAttribute('data-locked') === '1') return;
      var expected = parseInt(slot.getAttribute('data-slot'), 10);
      var card = document.querySelector('.sort-card[data-num="' + num + '"]');
      if (num === expected) {
        slot.setAttribute('data-locked', '1');
        slot.classList.add('filled', 'pop');
        slot.querySelector('.slot-num').textContent = num;
        if (card) card.classList.add('placed');
        clearSelected();
        locked++;
        if (progress) progress.textContent = locked + ' / ' + sortN;
        NW.audio.correct();
        if (locked >= sortN) {
          setGuide('1、2、3……全部排对啦，你真棒！');
          NW.mascot.setState('happy');
          NW.audio.win();
          say('全部排对啦，你真棒！');
          showNext();
          NW.guide.clear();
        } else {
          setGuide('放对啦！继续把剩下的数字排进来吧！');
          NW.mascot.setState('happy');
          say('放对啦！继续吧！');
          NW.guide.clear();
          outlineHint('.sort-card:not(.placed)', 300);
          setTimeout(function () { NW.mascot.setState('idle'); }, 1600);
        }
      } else {
        NW.audio.wrong();
        slot.classList.add('wrong');
        setGuide('再数一数小圆点，看看数字 ' + num + ' 应该排在哪里哦');
        NW.mascot.setState('encourage');
        say('再数一数小圆点哦');
        NW.guide.clear();
        outlineHint('.sort-card:not(.placed)', 300);
        setTimeout(function () { slot.classList.remove('wrong'); NW.mascot.setState('idle'); }, 900);
      }
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        if (suppressClick) { suppressClick = false; return; }
        if (card.classList.contains('placed')) return;
        NW.audio.tap();
        clearSelected();
        selectedNum = parseInt(card.getAttribute('data-num'), 10);
        card.classList.add('selected');
        say(String(selectedNum));
        NW.guide.clear();
        outlineHint('.sort-slots', 0);
      });
    });
    slots.forEach(function (slot) {
      slot.addEventListener('click', function () { place(slot, selectedNum); });
    });

    /* 拖拽卡片到槽位：跟手；松手后 3 秒内无新拖拽才回弹 */
    var dragging = false, moved = false, sx = 0, sy = 0, dragCard = null;

    function snapCard(card) {
      card._tx = 0; card._ty = 0;
      card.style.transform = '';
      card.classList.remove('selected');
    }
    function scheduleCardReturn(card) {
      if (card._rt) clearTimeout(card._rt);
      card._rt = setTimeout(function () { snapCard(card); }, 3000);
    }
    function applyCardTransform(card) {
      card.style.transform = (card._tx === 0 && card._ty === 0) ? '' : 'translate(' + card._tx + 'px,' + card._ty + 'px)';
    }

    cards.forEach(function (card) {
      card._tx = 0; card._ty = 0; card._rt = null;
      card.addEventListener('pointerdown', function (e) {
        if (card.classList.contains('placed')) return;
        if (card._rt) { clearTimeout(card._rt); card._rt = null; }
        dragging = true; moved = false; dragCard = card; sx = e.clientX; sy = e.clientY;
        card._startTx = card._tx; card._startTy = card._ty;
        try { card.setPointerCapture(e.pointerId); } catch (err) {}
        card.style.pointerEvents = 'none';
        card.classList.add('selected');
      });
      card.addEventListener('pointermove', function (e) {
        if (!dragging || dragCard !== card) return;
        var s = NW.stageScale();
        var rx = e.clientX - sx, ry = e.clientY - sy;
        if (!moved && Math.hypot(rx, ry) > 8) moved = true;
        if (moved) {
          card._tx = card._startTx + rx / s;
          card._ty = card._startTy + ry / s;
          applyCardTransform(card);
        }
      });
      card.addEventListener('pointerup', function (e) {
        if (!dragging || dragCard !== card) return;
        dragging = false;
        if (!moved) {
          card.style.pointerEvents = '';
          if (card._tx !== 0 || card._ty !== 0) scheduleCardReturn(card);
          dragCard = null;
          return;
        }
        suppressClick = true;
        /* 卡片仍为 pointer-events:none，命中检测拿到的是下方槽位 */
        var el = document.elementFromPoint(e.clientX, e.clientY);
        card.style.pointerEvents = '';
        card.classList.remove('selected');
        var slot = el && el.closest ? el.closest('.sort-slot') : null;
        var num = parseInt(card.getAttribute('data-num'), 10);
        if (slot) {
          var expected = parseInt(slot.getAttribute('data-slot'), 10);
          if (num === expected) {
            snapCard(card);
            place(slot, num);
          } else {
            place(slot, num);
            scheduleCardReturn(card);
          }
        } else {
          scheduleCardReturn(card);
        }
        dragCard = null;
      });
    });
  }

  /* ---------- 时长上限：休息弹窗（锁定游戏） ---------- */
  function renderRest() {
    NW.tip.hide();
    NW.audio.bgmStop();
    NW.restPopup.show('该休息啦，不然眼睛会痛痛的，我们下次再一起学习吧。拜拜');
  }

  /* ---------- 使用时长与休息提醒 ---------- */
  var restReminded = false;
  function startTimers() {
    var s = NW.settings.get();
    var start = Date.now();
    setInterval(function () {
      NW.session.addMinute();
      /* 达到每日上限：弹窗锁定 */
      if (NW.session.limitInfo().limited) {
        NW.audio.bgmStop();
        NW.restPopup.show('该休息啦，不然眼睛会痛痛的，我们下次再一起学习吧。拜拜');
        return;
      }
      var mins = Math.round((Date.now() - start) / 60000);
      if (s.restReminderEnabled && s.restReminderMinutes > 0 && mins >= s.restReminderMinutes && !restReminded) {
        restReminded = true;
        NW.toast('<span class="t-body-lg">⏰ 玩了好一会啦，眨眨眼睛、看看远处吧！</span>');
        say('玩了好一会啦，眨眨眼睛、看看远处吧！');
      }
    }, 60000);
  }

  /* ---------- 启动 ---------- */
  function boot() {
    renderSteps();
    NW.tip.mount(document.getElementById('qiqiTip'));
    var limited = NW.session.limitInfo().limited;

    if (sortN > 0) {
      if (limited) renderRest();
      else renderSort();
    } else {
      if (!unit || !activity) { window.location.href = 'level-map.html'; return; }
      if (!NW.progress.isUnlocked(unitId)) { window.location.href = 'level-map.html'; return; }
      if (limited) { renderRest(); }
      else if (type === 'recognize') renderRecognize();
      else if (type === 'count') renderCount();
      else if (type === 'match') renderMatch();
      else if (type === 'fingers') renderFingers();
    }

    if (limited) { NW.audio.bgmStop(); return; }

    /* 进入玩法后播放背景音乐（首次手势解锁） */
    var bgmStarted = false;
    document.addEventListener('pointerdown', function () {
      if (!bgmStarted && !NW.settings.isMuted()) { NW.audio.bgmStart(); bgmStarted = true; }
    });

    /* 引导手指：先指向第一步，后续在各交互里分步重新指向 */
    if (sortN > 0) outlineHint('.sort-card', 900);
    else if (type === 'recognize') outlineHint('.choice-grid', 900);
    else if (type === 'count') outlineHint('.count-item', 900);
    else if (type === 'match') outlineHint('#matchNumber', 900);
    else if (type === 'fingers') outlineHint('#fingerChoices', 900);

    startTimers();
  }

  NW.initStage();
  boot();
})();
