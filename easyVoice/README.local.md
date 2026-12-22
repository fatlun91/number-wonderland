# easyVoice 本地部署（本项目使用说明）

`easyVoice` 是一个基于 Edge 语音（微软神经网络语音，免费、需联网）的文本转语音服务，
音色自然、支持中文儿童女声「晓伊」（`zh-CN-XiaoyiNeural`，卡通/活泼）。

## 已部署内容

- 代码：`easyVoice/`（官方仓库 + pnpm 依赖 + 后端已构建 `packages/backend/dist`）
- 服务：`http://127.0.0.1:3000`（Express，端口可用 `PORT` 环境变量改）
- 依赖：Node ≥ 20、pnpm 10.6.3、ffmpeg（机器上已装）

## 启动 / 停止服务

```bash
cd easyVoice
MODE=production nohup node packages/backend/dist/server.js > server.log 2>&1 &   # 启动
pkill -f "packages/backend/dist/server.js"                                          # 停止
```

健康检查：`curl http://127.0.0.1:3000/api/health` → `{"status":"ok"}`

## 主要 API（前缀 `/api/v1/tts`）

- `GET  /voiceList` —— 音色列表（322 个 Edge 音色）
- `POST /createStream` —— `{"text":"...","voice":"zh-CN-XiaoyiNeural"}` → MP3 流（文本需 ≥5 字）
- `POST /generateJson` —— `{"data":[{"text":"1","voice":"..."}]}` → MP3 流（支持短文本，本批量脚本用它）
- `GET  /download/:file` —— 下载已生成文件

示例：

```bash
curl -X POST http://127.0.0.1:3000/api/v1/tts/generateJson \
  -H "Content-Type: application/json" \
  -d '{"data":[{"text":"你好，小朋友！","voice":"zh-CN-XiaoyiNeural"}]}' -o out.mp3
```

## 批量生成（给数字小乐园配音）

```bash
cd easyVoice
node generate_easyvoice.mjs --voice zh-CN-XiaoyiNeural --force
```

- 读 `../number-wonderland/js/recordings.js` 的文案，
- 生成 `../number-wonderland/audio/easyvoice_XXX.mp3`，
- 回写 `recordings.js`（命中则应用直接播放本地音频，离线可用）。

## 音色建议（儿童内容）

- `zh-CN-XiaoyiNeural` 晓伊 —— 小女孩/童声，活泼（推荐）
- `zh-CN-XiaoxiaoNeural` 晓晓 —— 温暖女声
- `zh-CN-YunxiNeural` 云希 —— 少年男声

> 注意：Edge 语音是云端合成，批量生成时需要联网；生成后的 mp3 保存在本地，播放离线可用。
