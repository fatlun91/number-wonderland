# 数字小乐园 · 项目目录

| 目录 | 说明 |
| --- | --- |
| `number-wonderland/` | 应用本体（纯离线 HTML/CSS/JS，双击 `index.html` 运行，横屏 1280×720） |
| `easyVoice/` | 本地 TTS 服务（easyVoice / Edge 语音），用于批量生成配音 |
| `android-container/` | 安卓 WebView 容器（局域网链接加载游戏，全屏 + 防误触 + 侧滑返回） |
| `docs/` | 需求文档、设计规范与参考页面 |

## docs/

- `readme.md` —— 产品需求文档（PRD）
- `design_system.md` —— 设计系统规范
- `reference-pages/` —— 早期设计工具生成的参考页面（首页 / 地图 / 三种玩法 / 排序 / 家长中心）

## 快速开始

- **局域网一键部署**（推荐，给安卓容器/手机用）：

  ```bash
  ./start.sh            # 或双击 start.command；默认端口 8000，可用 ./start.sh 9000 改端口
  ```

  启动后会打印要填进安卓容器的地址，例如 `http://10.25.5.253:8000/index.html`。

- 本机直接玩：打开 `number-wonderland/index.html` 即可。
- 幼儿端语音：`number-wonderland/audio/` 内已放好由 easyVoice 生成的本地 mp3，离线可播；重新生成见 `easyVoice/README.local.md`。
