#!/bin/bash
# 一键部署「数字小乐园」到局域网，供安卓容器 / 浏览器访问
# 用法：./start.sh [端口]   （默认端口 8000，也可用环境变量 PORT 指定）
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
GAME_DIR="$BASE/number-wonderland"
PORT="${1:-${PORT:-8000}}"

# 获取本机局域网 IP（en0=Wi-Fi，en1=网线，依次尝试）
get_ip() {
  local iface ip
  for iface in en0 en1 en2 en3; do
    ip="$(ipconfig getifaddr "$iface" 2>/dev/null || true)"
    if [ -n "$ip" ]; then echo "$ip"; return 0; fi
  done
  ip="$(ifconfig 2>/dev/null | awk '/inet / && $2 != "127.0.0.1" { print $2; exit }')"
  echo "${ip:-127.0.0.1}"
}
IP="$(get_ip)"

echo
echo "  =============================================="
echo "   数字小乐园 · 局域网一键部署"
echo "  =============================================="
echo "   手机/平板（安卓容器）里填这个地址："
echo
echo "       http://$IP:$PORT/index.html"
echo
echo "   本机浏览器预览： http://localhost:$PORT/index.html"
echo "   停止服务：       Ctrl + C"
echo "   （需重新生成配音时另起 easyVoice，见 easyVoice/README.local.md）"
echo "  =============================================="
echo

# 自动打开本机浏览器预览（可用 NW_NO_OPEN=1 关闭）
if [ -z "${NW_NO_OPEN:-}" ]; then
  ( sleep 1; open "http://localhost:$PORT/index.html" 2>/dev/null || true ) &
fi

cd "$GAME_DIR"
exec python3 -m http.server "$PORT" --bind 0.0.0.0
