/* 关卡地图逻辑：顺序解锁 + 岛屿渲染 */
(function () {
  'use strict';
  var NW = window.NW;
  var courses = NW.courses;

  var grid = document.getElementById('islandGrid');
  var progressPill = document.getElementById('progressPill');
  var soundBtn = document.getElementById('soundBtn');
  var soundIcon = document.getElementById('soundIcon');

  document.getElementById('homeIcon').innerHTML = NW.icon('home');
  document.getElementById('sortIcon').innerHTML = NW.icon('sort');
  document.getElementById('flagIcon').innerHTML = NW.icon('flag');

  /* 顶部奇奇提示条 */
  NW.tip.mount(document.getElementById('qiqiTip'));

  function refreshSoundIcon() {
    soundIcon.innerHTML = NW.settings.isMuted() ? NW.icon('soundOff') : NW.icon('soundOn');
  }
  refreshSoundIcon();

  function speak(msg, setText) {
    if (setText !== false) NW.tip.set(msg);
    NW.mascot.say(msg);
  }

  soundBtn.addEventListener('click', function () {
    var s = NW.settings.get();
    NW.settings.update({ muted: !s.muted });
    refreshSoundIcon();
    if (NW.settings.isMuted()) { NW.tts.cancel(); NW.audio.bgmStop(); }
    else { NW.audio.tap(); }
  });

  function firstPlayableUnit() {
    for (var i = 0; i < courses.units.length; i++) {
      if (!NW.progress.unitCompleted(courses.units[i].id)) return courses.units[i];
    }
    return courses.units[courses.units.length - 1];
  }

  function render() {
    var done = NW.progress.completedCount();
    progressPill.textContent = '已学 ' + done + ' / 10';

    var current = firstPlayableUnit();
    var html = '';
    courses.units.forEach(function (u) {
      var unlocked = NW.progress.isUnlocked(u.id);
      var completed = NW.progress.unitCompleted(u.id);
      var isCurrent = (!completed && unlocked && u.id === current.id);
      var cls = 'island ';
      var badge = '';
      var label = '';

      if (completed) {
        cls += 'done';
        badge = '<span class="badge-dot">' + NW.icon('check') + '</span>';
        label = '<span class="name">' + u.theme.name + ' · 可重玩</span>';
      } else if (isCurrent) {
        cls += 'current';
        badge = '<span class="island-tag">当前关卡</span>';
        label = '<span class="name">' + u.theme.name + ' · 点这里</span>';
      } else {
        cls += 'locked';
        label = '<span class="name">' + u.theme.name + '</span>';
      }

      var inner = (completed ? badge : '') +
        '<span class="big">' + u.number + '</span>' + label;
      var lockIcon = (unlocked || completed) ? '' : '<span class="icon" style="font-size:24px; position:absolute; top:12px; left:12px;">' + NW.icon('lock') + '</span>';

      html += '<button type="button" class="' + cls + '" data-id="' + u.id + '" data-locked="' + (unlocked ? '0' : '1') + '">' + lockIcon + inner + '</button>';
    });
    grid.innerHTML = html;

    grid.querySelectorAll('.island').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        var u = NW.progress.unitById(id);
        var limit = NW.session.limitInfo();

        if (limit.limited) {
          NW.audio.bgmStop();
          NW.restPopup.show('该休息啦，不然眼睛会痛痛的，我们下次再一起学习吧。拜拜');
          return;
        }
        if (btn.getAttribute('data-locked') === '1') {
          NW.audio.wrong();
          speak('数字 ' + u.number + ' 还没解锁哦，先完成前面的关卡吧！');
          return;
        }
        NW.audio.tap();
        window.location.href = 'activity.html?unit=' + encodeURIComponent(id) + '&type=count';
      });
    });
  }

  render();
  NW.initStage();

  /* 已达到每日上限：直接弹窗锁定 */
  if (NW.session.limitInfo().limited) {
    NW.audio.bgmStop();
    NW.restPopup.show('该休息啦，不然眼睛会痛痛的，我们下次再一起学习吧。拜拜');
  }

  var first = firstPlayableUnit();
  setTimeout(function () {
    if (first && !NW.progress.unitCompleted(first.id)) {
      speak('点一点亮亮的数字小岛，开始玩吧！');
    }
  }, 400);

  /* 引导手指：指向当前关卡小岛 */
  var hintDone = false;
  document.addEventListener('pointerdown', function () { hintDone = true; NW.guide.clear(); }, { once: true });
  setTimeout(function () {
    if (hintDone) return;
    var island = document.querySelector('.island.current') || document.querySelector('.island.done');
    if (island) NW.guide.pointAt(island, '点这里');
  }, 900);
})();
