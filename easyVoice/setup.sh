#!/bin/bash
# easyVoice 后端安装 + 构建
set -uo pipefail
BASE="/Users/lun/Downloads/stitch_ui_page_design/easyVoice"
LOG="$BASE/setup.log"
exec > >(tee -a "$LOG") 2>&1
export PATH="/opt/homebrew/bin:$PATH"

cd "$BASE"
echo "=== [1/2] pnpm install ==="
pnpm install

echo "=== [2/2] build backend ==="
pnpm --filter @easy-voice/backend build

echo "=== EASYVOICE SETUP DONE ==="
