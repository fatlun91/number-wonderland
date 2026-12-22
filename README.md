# 数字小乐园 · 项目目录

| 目录 | 说明 |
| --- | --- |
| `number-wonderland/` | 应用本体（纯离线 HTML/CSS/JS，双击 `index.html` 运行，横屏 1280×720） |
| `easyVoice/` | 本地 TTS 服务（easyVoice / Edge 语音），用于批量生成配音 |
| `android-container/` | 安卓 WebView 容器（游戏已打包进 APK，离线运行，全屏 + 防误触） |
| `docs/` | 需求文档、设计规范与参考页面 |

## docs/

- `readme.md` —— 产品需求文档（PRD）
- `design_system.md` —— 设计系统规范
- `reference-pages/` —— 早期设计工具生成的参考页面（首页 / 地图 / 三种玩法 / 排序 / 家长中心）

## 快速开始

- **安卓容器（离线）**：`android-container/` 已把游戏打包进 APK，构建后安装即可玩，无需局域网；构建/更新见 `android-container/README.md`。
- **局域网一键部署**（给浏览器/手机浏览器用）：

  ```bash
  ./start.sh            # 或双击 start.command；默认端口 8000，可用 ./start.sh 9000 改端口
  ```

  启动后会打印局域网地址，例如 `http://10.25.5.253:8000/index.html`。

- 本机直接玩：打开 `number-wonderland/index.html` 即可。
- 幼儿端语音：`number-wonderland/audio/` 内已放好由 easyVoice 生成的本地 mp3，离线可播；重新生成见 `easyVoice/README.local.md`。
