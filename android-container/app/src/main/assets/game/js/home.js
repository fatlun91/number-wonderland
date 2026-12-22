/* 首页逻辑 */
(function () {
  'use strict';
  var NW = window.NW;

  var greetings = [
    '小朋友你好！我是奇奇，我们一起去数字乐园玩吧！',
    '点一点大按钮，就能去数字小岛玩啦！',
    '今天你想先认识哪一个数字呢？'
  ];
  var idx = 0;

  var speechEl = document.getElementById('qiqiSpeech');
  var soundBtn = document.getElementById('soundBtn');
  var soundIcon = document.getElementById('soundIcon');
  var mascotBtn = document.getElementById('qiqiMascotBtn');

  /* 图标填充 */
  document.getElementById('badgeIcon').innerHTML = NW.icon('sparkle');
  document.getElementById('shieldIcon').innerHTML = NW.icon('shield');
  document.getElementById('lockIcon').innerHTML = NW.icon('lock');
  document.querySelector('.hero-layout .btn .icon').innerHTML = NW.icon('play');

  /* 主角 */
  NW.mascot.render(document.getElementById('mascotWrap'), 250);
  NW.mascot.setState('idle');

  function refreshSoundIcon() {
    soundIcon.innerHTML = NW.settings.isMuted() ? NW.icon('soundOff') : NW.icon('soundOn');
  }
  refreshSoundIcon();

  function speak(msg, setText) {
    if (setText !== false) speechEl.textContent = '“' + msg + '”';
    NW.mascot.say(msg);
  }

  soundBtn.addEventListener('click', function () {
    var s = NW.settings.get();
    NW.settings.update({ muted: !s.muted });
    refreshSoundIcon();
    if (NW.settings.isMuted()) {
      NW.tts.cancel();
      NW.audio.bgmStop();
    } else {
      NW.audio.tap();
      speak(greetings[idx], false);
    }
  });

  mascotBtn.addEventListener('click', function () {
    NW.audio.tap();
    idx = (idx + 1) % greetings.length;
    speak(greetings[idx]);
  });

  NW.initStage();

  /* 首次进入语音欢迎（浏览器允许即自动播，受限时点奇奇可再听） */
  setTimeout(function () { speak(greetings[0], false); }, 500);

  /* 引导手指：指向「进入数字乐园」 */
  var hintDone = false;
  document.addEventListener('pointerdown', function () { hintDone = true; NW.guide.clear(); }, { once: true });
  setTimeout(function () {
    if (hintDone) return;
    var btn = document.getElementById('enterBtn');
    if (btn) NW.guide.pointAt(btn, '点这里');
  }, 1100);
})();
