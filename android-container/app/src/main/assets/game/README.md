# 数字小乐园（Number Wonderland）

面向 2～4 岁幼儿的平板数字启蒙应用。纯静态离线（原生 HTML + CSS + JavaScript），
无框架、无构建工具、无 CDN 依赖，双击 `index.html`（`file://`）或放入 WebView 即可运行。

## 运行方式

直接打开 `index.html`，建议横屏（基准分辨率 1280 × 720，页面会等比缩放适配）。

## 页面结构

| 文件 | 对应功能 | 参考页面 |
| --- | --- | --- |
| `index.html` | 首页 / 主菜单 | `_3`（首页） |
| `level-map.html` | 关卡地图（1～10 顺序解锁） | `1_10`（关卡地图） |
| `activity.html` | 玩法引擎：认一认 / 数一数 / 配一配 / 排一排 | `a` `b` `c` `_1` |
| `parent.html` | 家长中心（门锁 + 报告 + 时长 + 解锁） | `_2`（家长中心） |

## 技术架构

```
number-wonderland/
├── index.html          首页
├── level-map.html      关卡地图
├── activity.html       玩法引擎（?unit=<id>&type=recognize|count|match，或 ?sort=5|10）
├── parent.html         家长中心
├── css/style.css       设计系统（色彩 / 排版 / 圆角 / 动效令牌）
└── js/
    ├── courses.js      课程 JSON（window.NW_COURSES，改内容不改代码）
    ├── recordings.js   真人录音清单（文案原文 → 音频路径，留空则回退）
    ├── core.js         存储 / 语音 / Web Audio 音效与 BGM / 主角奇奇 / 图标与物品 SVG / 舞台缩放
    ├── home.js         首页逻辑
    ├── level-map.js    关卡地图与顺序解锁
    ├── activity.js     四类玩法的渲染与触摸交互（点按 / 拖拽 / 排序）
    └── parent.js       家长门锁、学习报告、时长与休息、课程解锁管理
```

## 数据与存储（localStorage）

- `nw.progress.v1` —— 各数字 × 各玩法的完成状态、尝试次数、正确次数、最近完成时间
- `nw.settings.v1` —— 每日时长上限、休息提醒、静音、手动解锁覆盖
- `nw.session.v1` —— 当日日期与当日使用时长（用于每日上限判断）

## 语音方案

语音按优先级自动选择：**真人录音 → 浏览器 TTS**。

- **真人录音**：见 `audio/README.md`，把录音放进 `audio/` 并在 `js/recordings.js` 里填好路径即可。
- **浏览器 TTS 兜底**：`js/core.js` 里 `tts.rate` / `tts.pitch` 可调，`pickVoice()` 自动优选中文女声（婷婷/美佳/晓晓等）；未命中录音或播放失败时自动回退。

## 关键设计

- 幼儿端全程语音 + 图形驱动，无文字菜单；答错仅用暖黄温和提示，无红叉、无惩罚。
- 触控目标 ≥ 64px（推荐 88px），拖拽以 8px 位移阈值区分「点按 / 拖拽」。
- 音效与 BGM 用 Web Audio 实时合成，无音频文件；课程内容由 `courses.js` 单一数据源驱动。

## 家长中心进入方式

首页右下角「家长中心」→ 随机两位数加减法门锁（答对进入）。幼儿无法完成计算题，天然挡在门外。
