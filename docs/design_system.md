---
name: "数字小乐园 · Design System"
description: "专为 2～4 岁幼儿平板横屏设计的 2D Q 版卡通数字启蒙设计系统，以奶油天蓝渐变、圆润粗描边与大触控目标为核心。"
---

## Overview

「数字小乐园」是一个温暖、安全、充满童趣的 2D Q 版卡通数字世界，专为 2～4 岁不识字幼儿在平板横屏（1280 × 720）上使用而设计。整体视觉以柔和的奶油色与浅天蓝为基底，搭配高饱和但不刺眼的糖果卡通色（活力橙、晴空蓝、嫩草绿、暖鹅黄）与柔和深棕粗描边，营造像绘本与积木一样亲切可触的质感。

界面遵循「单任务聚焦、语音与图形驱动、正向鼓励」原则：幼儿端不依赖文字菜单，所有核心操作均通过超大圆角按钮、Q 版数字图形与小狐狸「奇奇」的语音陪伴完成；家长中心则保持克制清晰的卡片层级，方便家长快速查看报告与管理时长。

## Colors

以柔和奶油色（`#FFF6E9`）与浅天蓝（`#EAF6FF`）构成主画布背景，核心交互色采用活力橙（`#FF9F43`）、天蓝（`#54C6EB`）与嫩绿（`#7ED957`），所有描边与深色文字统一使用柔和深棕（`#5B4A3F`）而非纯黑，避免生硬对比。幼儿答错时仅使用暖黄（`#FFD166`）温和提示，严禁在幼儿游戏界面使用红色警示。

- **Primary (`#FF9F43`)**：主行动按钮、核心数字高亮与活力引导。
- **Secondary (`#54C6EB`)**：次级功能、关卡岛屿与辅助交互元素。
- **Tertiary / Success (`#7ED957`)**：答对反馈、已完成关卡标识与正向庆祝。
- **Warning / Encourage (`#FFD166`)**：温和重试提示、休息提醒与趣味徽章。
- **Outline (`#5B4A3F`)**：2D Q 版卡通粗描边与高可读性正文文字。

```yaml
colors:
  brand-orange: "#FF9F43"
  brand-sky: "#54C6EB"
  brand-green: "#7ED957"
  brand-yellow: "#FFD166"
  brand-brown: "#5B4A3F"
  cream-bg: "#FFF6E9"
  sky-bg: "#EAF6FF"
  primary: "#FF9F43"
  on-primary: "#2E1500"
  primary-container: "#FFEEE2"
  on-primary-container: "#4C2700"
  secondary: "#54C6EB"
  on-secondary: "#001F28"
  secondary-container: "#DDF4FF"
  on-secondary-container: "#003544"
  tertiary: "#7ED957"
  on-tertiary: "#062100"
  tertiary-container: "#CDFFB1"
  on-tertiary-container: "#0F3900"
  warning: "#FFD166"
  on-warning: "#251A00"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  surface: "#FFF6E9"
  on-surface: "#5B4A3F"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#FFFBFF"
  surface-container: "#FFEDE4"
  surface-container-high: "#F7DECF"
  on-surface-variant: "#6D5B4F"
  outline: "#5B4A3F"
  outline-variant: "#DAC2B4"
```

## Typography

数字与英文标题采用圆润饱满的 **Boogaloo**，正文字体采用圆体无衬线 **Capriola**，等宽数字与计时采用 **Space Mono**；中文环境自动回退至 `"PingFang SC", "Yuanti SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`，确保 Q 版数字与简体中文同样圆润清晰。幼儿端以超大数字与图标为主，家长中心使用紧凑清晰的层级。

```yaml
typography:
  display-xl:
    fontFamily: "Boogaloo"
    fontSize: 112px
    fontWeight: 700
    lineHeight: 120px
    letterSpacing: -1px
  display-xl-mobile:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-lg:
    fontFamily: "Boogaloo"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 72px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Boogaloo"
    fontSize: 42px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: 0px
  headline-lg-mobile:
    fontFamily: "Boogaloo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Capriola"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Capriola"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 32px
    letterSpacing: 0px
  body-md:
    fontFamily: "Capriola"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Capriola"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Capriola"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
```

## Layout & Spacing

设计基准分辨率为 **1280 × 720 横屏平板**，采用宽裕留白的单任务居中构图与 8px 基准间距体系。幼儿可点击目标最小不低于 64px，推荐 80px～96px 以上；拖拽与数字选项卡片高度 ≥ 88px，确保 2～4 岁幼儿手掌与手指不易误触。

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 32px
  touch-min: 64px
  touch-target: 88px
```

## Elevation & Depth

采用 **2D Q 版卡通立体描边与底部硬投影（Tactile Cartoon Depth）**：交互按钮与数字卡片使用 3px～4px 的深棕描边（`#5B4A3F`）搭配底部 4px～6px 的实色积木底座投影，按下时向下位移并收缩投影，产生真实积木按压的 Q 弹手感；不使用模糊玻璃态或弥散重阴影。

## Shapes

全界面贯彻「无尖角、全圆润」的积木几何语言：按钮采用胶囊全圆角（`9999px`）或大圆角（`24px`），关卡岛屿与玩法卡片使用 `24px`～`32px` 超大圆角，配合 3px～4px 粗描边，保证视觉安全感与亲和力。

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

动效节奏轻快且柔和：点击按下时 100ms 快速回弹，主角小狐狸「奇奇」在待机时保持轻缓呼吸与眨眼，答对时轻快跳跃欢呼，界面切换保持 300ms 平滑过渡。所有动画仅作用于 `transform` 与 `opacity`，并尊重 `prefers-reduced-motion`。

```yaml
motion:
  press-bounce:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.34, 1.56, 0.64, 1)
  surface-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  mascot-idle:
    duration: 2400ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **幼儿端**：全图标与普通话语音驱动，界面不出现长段文字菜单。主角「奇奇」语气亲切、慢速、充满鼓励（如“小朋友你好，我们一起去数字乐园玩吧！”、“再数一数哦”），严禁任何批评、倒计时或红叉惩罚。
- **家长端**：简洁务实、中文标题与清晰数据指标（如“已完成数字”、“今日使用时长”、“开启顺序解锁”），避免冗余营销话术。

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
