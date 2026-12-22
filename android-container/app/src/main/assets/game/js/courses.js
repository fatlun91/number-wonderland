/* ============================================================
   数字小乐园 · 课程内容（JSON 驱动）
   以 window.NW_COURSES 全局对象导出，规避 file:// 下 fetch 被拦。
   改内容不改代码：新增/调整数字与玩法只需改本文件。
   ============================================================ */
(function () {
  'use strict';

  /* 每个数字关卡的主题（岛屿名 + 主题色 + 物品 SVG key + 中文物品名/量词） */
  var THEMES = [
    { name: '苹果岛', color: '#FF9F43', item: 'apple', itemName: '苹果', measure: '个' },
    { name: '鸭子岛', color: '#54C6EB', item: 'duck',  itemName: '小鸭', measure: '只' },
    { name: '森林岛', color: '#7ED957', item: 'bird',  itemName: '小鸟', measure: '只' },
    { name: '气球岛', color: '#FFD166', item: 'balloon', itemName: '气球', measure: '个' },
    { name: '星星岛', color: '#FF9F43', item: 'star',  itemName: '星星', measure: '颗' },
    { name: '小鱼岛', color: '#54C6EB', item: 'fish',  itemName: '小鱼', measure: '条' },
    { name: '花朵岛', color: '#FF9F43', item: 'flower', itemName: '小花', measure: '朵' },
    { name: '糖果岛', color: '#7ED957', item: 'candy', itemName: '糖果', measure: '颗' },
    { name: '云朵岛', color: '#54C6EB', item: 'cloud', itemName: '云朵', measure: '朵' },
    { name: '大树岛', color: '#7ED957', item: 'tree',  itemName: '大树', measure: '棵' }
  ];

  /* 取 n 附近、1~10 范围内、且不等于 n 的若干干扰项 */
  function nearDistractors(n, count) {
    var pool = [];
    [n - 2, n - 1, n + 1, n + 2].forEach(function (v) {
      if (v >= 1 && v <= 10 && v !== n && pool.indexOf(v) === -1) pool.push(v);
    });
    /* 若附近取不够，就从头补齐 */
    for (var i = 1; i <= 10 && pool.length < count; i++) {
      if (i !== n && pool.indexOf(i) === -1) pool.push(i);
    }
    return shuffle(pool).slice(0, count);
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function buildUnit(number) {
    var th = THEMES[number - 1];
    var id = 'number-' + number;
    var itemPhrase = th.measure + th.itemName;

    var recognizeOpts = [number].concat(nearDistractors(number, 2));
    var countOpts = [number].concat(nearDistractors(number, 2));
    var matchCounts = [number].concat(nearDistractors(number, 2));

    /* 数数物品：同一主题下 number 个同款 */
    var countItems = [];
    for (var c = 1; c <= number; c++) {
      countItems.push({ id: th.item + '-' + c, svg: th.item });
    }
    /* 计数语音：1..number 逐个报数 */
    var counting = [];
    for (var k = 1; k <= number; k++) counting.push(String(k));

    /* 匹配三组：不同数量 */
    var matchItems = shuffle(matchCounts).map(function (cnt) {
      return { id: 'g-' + cnt, count: cnt, svg: th.item };
    });

    return {
      id: id,
      number: number,
      order: number,
      title: '数字 ' + number,
      theme: { name: th.name, color: th.color, item: th.item, itemName: th.itemName, measure: th.measure },
      activities: [
        {
          type: 'count',
          number: number,
          voice: {
            intro: '数一数，这里有几' + itemPhrase + '？点一点它们吧。',
            counting: counting,
            summary: '一共 ' + number +' ' + itemPhrase + '！',
            question: '选一选，一共有几个？',
            correct: '太棒了，就是 ' + number +' 个！',
            retry: '再数一数哦。',
            done: '数数真厉害！'
          },
          items: countItems,
          options: shuffle(countOpts),
          audioUrl: null
        },
        {
          type: 'recognize',
          number: number,
          voice: {
            intro: '这是数字 ' + number +'，' + number +'——',
            question: '哪个是 ' + number +' 呀？',
            correct: '对啦！这就是数字 ' + number +'！',
            retry: '再找一找，哪个是 ' + number +'？',
            done: '数字 ' + number +' 学会啦！'
          },
          options: shuffle(recognizeOpts),
          audioUrl: null
        },
        {
          type: 'match',
          number: number,
          voice: {
            intro: '把数字 ' + number +' 拖到有 ' + number +' ' + itemPhrase + ' 的地方吧。',
            correct: '对对对，' + number +' ' + itemPhrase + '！',
            retry: '再数一数，找找 ' + number +' ' + itemPhrase + '。',
            done: '匹配成功，真棒！'
          },
          items: matchItems,
          audioUrl: null
        },
        {
          type: 'fingers',
          number: number,
          voice: {
            prompt: '伸出了几根手指呀？数一数，选出正确的数字吧！',
            retry: '再数一数竖起来的手指有几根哦！',
            done: '数手指真厉害！'
          },
          audioUrl: null
        }
      ]
    };
  }

  var units = [];
  for (var n = 1; n <= 10; n++) units.push(buildUnit(n));

  window.NW_COURSES = {
    version: '1.0',
    locale: 'zh-CN',
    mascot: { name: '奇奇', species: '小狐狸' },
    units: units
  };
})();
