# 安卓容器（WebView 壳）

一个极简的原生 Android 容器，用 WebView 加载局域网上的「数字小乐园」游戏。

## 功能

1. **默认先显示链接输入框**：启动后输入局域网地址（如 `http://192.168.1.100:8000/index.html`），点「确定」进入游戏；链接会本地记住，下次自动带出。
2. **全屏模式**：游戏页沉浸式全屏（隐藏状态栏/导航栏），横屏运行。
3. **防误触**：
   - 隐藏系统栏，避免幼儿误触返回/Home；
   - 返回键需**双击**（2 秒内）才退出，防止误触退出；
   - 屏幕常亮，避免游戏中途熄屏。
4. **侧滑返回**：在游戏页从**左边缘向右滑动**即可返回链接输入页（用于切换链接/退出）。

## 构建

用 Android Studio 打开本目录（`android-container/`），等待 Gradle 同步后直接 Run。

- 包名：`com.lun.webviewshell`
- minSdk 23 / targetSdk 34，Kotlin
- 依赖极简：appcompat + core-ktx + activity-ktx

## 命令行构建 release APK

```bash
export JAVA_HOME=/Users/lun/Library/Java/JavaVirtualMachines/ms-17.0.16/Contents/Home
export ANDROID_HOME=/Users/lun/Library/Android/sdk
cd android-container
./gradlew assembleRelease
```

产物：`app/build/outputs/apk/release/app-release.apk`（本目录已放一份 `数字小乐园-release.apk`）。

签名（本地自签，仅用于安装测试）：
- keystore：`keystore/release.keystore`
- 别名：`nw`，store/key 密码：`android123`


## 在局域网里提供游戏

游戏是纯静态站点（`../number-wonderland/`），在 Mac 上起个静态服务即可：

```bash
cd ../number-wonderland
python3 -m http.server 8000
```

然后在手机上输入 `http://<Mac的局域网IP>:8000/index.html`（例如 `http://192.168.1.100:8000/index.html`）。

> 说明：游戏语音优先播放 `audio/` 里的本地 mp3（已生成）；学习记录用 WebView 的 localStorage 存储（容器已开启 `domStorageEnabled`），断线重连后记录仍在。
