# 安卓容器（WebView 壳）

原生 Android 容器，把「数字小乐园」**直接打包进 APK**，安装后离线即可玩，无需局域网、无需输入链接。

## 功能

1. **游戏打包进 APK**：`number-wonderland/` 的静态文件放在 `app/src/main/assets/game/`，通过 `WebViewAssetLoader` 以虚拟 https 域名加载，保证 localStorage（学习记录）、语音、音频等能力正常。
2. **全屏模式**：沉浸式全屏（隐藏状态栏/导航栏），横屏运行。
3. **防误触**：
   - 隐藏系统栏，避免幼儿误触返回/Home；
   - 返回键需**双击**（2 秒内）才退出；
   - 屏幕常亮。
4. 禁止缩放；加载失败时自动显示重试提示。

## 构建

用 Android Studio 打开本目录（`android-container/`），或命令行：

```bash
export JAVA_HOME=/Users/lun/Library/Java/JavaVirtualMachines/ms-17.0.16/Contents/Home
export ANDROID_HOME=/Users/lun/Library/Android/sdk
./gradlew assembleRelease
```

- 包名：`com.lun.webviewshell`，minSdk 23 / targetSdk 34，Kotlin
- 产物：`app/build/outputs/apk/release/app-release.apk`（本目录已放一份 `数字小乐园-release.apk`）
- 签名（本地自签）：`keystore/release.keystore`，别名 `nw`，密码 `android123`

## 如何更新打包的游戏内容

游戏在 `../number-wonderland/`。改完后同步到 APK：

```bash
rsync -a --exclude '.DS_Store' ../number-wonderland/ app/src/main/assets/game/
./gradlew assembleRelease
```

## 加载地址

容器内实际加载：`https://appassets.androidplatform.net/assets/game/index.html`（虚拟域名，由 `WebViewAssetLoader` 映射到 `assets/game/`，无网络请求）。
