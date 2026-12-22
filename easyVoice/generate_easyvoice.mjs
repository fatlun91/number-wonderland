// 用 easyVoice 本地服务批量生成 number-wonderland 的配音。
// 用法：node generate_easyvoice.mjs [--voice zh-CN-XiaoyiNeural] [--force]
import fs from 'node:fs';
import path from 'node:path';

const APP_DIR = '/Users/lun/Downloads/stitch_ui_page_design/number-wonderland';
const REC_JS = path.join(APP_DIR, 'js', 'recordings.js');
const AUDIO_DIR = path.join(APP_DIR, 'audio');
const API = 'http://127.0.0.1:3000/api/v1/tts/generateJson';

const args = process.argv.slice(2);
const voiceIdx = args.indexOf('--voice');
const VOICE = voiceIdx !== -1 ? args[voiceIdx + 1] : 'zh-CN-XiaoyiNeural';
const FORCE = args.includes('--force');

function parseRecordings(file) {
  const content = fs.readFileSync(file, 'utf-8');
  const re = /^\s*'((?:[^'\\]|\\.)*)':\s*''/gm;
  const keys = [];
  let m;
  while ((m = re.exec(content)) !== null) keys.push(m[1].replace(/\\'/g, "'"));
  return keys;
}

async function synth(text) {
  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: [{ text, voice: VOICE }] }),
  });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (await res.text()).slice(0, 120));
  return Buffer.from(await res.arrayBuffer());
}

// 简易并发池
async function pool(items, size, worker) {
  const queue = [...items];
  const results = new Array(items.length);
  async function run() {
    while (queue.length) {
      const i = items.length - queue.length;
      const item = queue.shift();
      results[i] = await worker(item, i);
    }
  }
  await Promise.all(Array.from({ length: size }, run));
  return results;
}

const texts = parseRecordings(REC_JS);
console.log('共 %d 句，音色 %s', texts.length, VOICE);
fs.mkdirSync(AUDIO_DIR, { recursive: true });

await pool(texts, 3, async (text, idx) => {
  const fname = 'easyvoice_' + String(idx + 1).padStart(3, '0') + '.mp3';
  const file = path.join(AUDIO_DIR, fname);
  if (!FORCE && fs.existsSync(file) && fs.statSync(file).size > 1000) {
    console.log('[%d/%d] 已存在：%s', idx + 1, texts.length, text);
    return fname;
  }
  try {
    const buf = await synth(text);
    fs.writeFileSync(file, buf);
    console.log('[%d/%d] %s -> %s (%d bytes)', idx + 1, texts.length, text, fname, buf.length);
    return fname;
  } catch (e) {
    console.log('[%d/%d] 失败（留空回退TTS）：%s | %s', idx + 1, texts.length, text, e.message);
    return '';
  }
});

const mapping = {};
texts.forEach((t, i) => {
  const fname = 'easyvoice_' + String(i + 1).padStart(3, '0') + '.mp3';
  mapping[t] = fs.existsSync(path.join(AUDIO_DIR, fname)) && fs.statSync(path.join(AUDIO_DIR, fname)).size > 1000 ? 'audio/' + fname : '';
});

const lines = texts.map((t) => "  '" + t + "': '" + mapping[t] + "',");
fs.writeFileSync(
  REC_JS,
  '/* ============================================================\n' +
    '   真人录音清单（easyVoice / Edge 语音生成）\n' +
    '   文案原文 -> 本地音频路径（相对项目根目录）。留空则回退浏览器 TTS。\n' +
    '   ============================================================ */\n' +
    'window.NW_RECORDINGS = {\n' + lines.join('\n') + '\n};\n',
);
console.log('已回写 %s', REC_JS);
