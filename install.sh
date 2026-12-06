#!/usr/bin/env bash
# 把 ai-video-playbook 安裝成 Agent Skill（macOS / Linux / Git Bash）
#
# 從 GitHub 直接裝（預設裝到 Claude Code 與通用的 ~/.agents/skills）：
#   curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.sh | bash
# 會順便在每個還沒有 .venv 的安裝位置建好 Python 環境（套件＋Chromium），並測一次這台電腦的動畫輸出速度
# （工具/bench.py，約 1～2 分鐘，存到 ~/.ai-video-playbook/machine.json）。只想複製檔案加 --no-setup；不想測速加 --no-bench。
# 指定目標：
#   curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.sh | bash -s -- --target claude,cursor
# 在 clone 下來的 repo 裡：
#   bash install.sh --target all
#
# --target：claude、agents（Codex、Cursor、OpenCode、Zed 等共用）、gemini、copilot、cursor、opencode、all，或一個資料夾路徑
set -euo pipefail
NAME=ai-video-playbook
REPO=https://github.com/alexchen9419/ai-video-playbook.git
TARGETS="claude,agents"; SETUP=1; BENCH=1
while [ $# -gt 0 ]; do
  case "$1" in
    --target|-t) TARGETS="$2"; shift 2 ;;
    --setup) SETUP=1; shift ;;   # 舊參數，現在預設就會建環境
    --no-setup) SETUP=0; shift ;;
    --no-bench) BENCH=0; shift ;;
    --repo) REPO="$2"; shift 2 ;;
    -h|--help) sed -n 2,11p "$0"; exit 0 ;;
    *) echo "未知參數：$1"; exit 1 ;;
  esac
done
dir_of() {
  case "$1" in
    claude) echo "$HOME/.claude/skills" ;;
    agents) echo "$HOME/.agents/skills" ;;
    gemini) echo "$HOME/.gemini/skills" ;;
    copilot) echo "$HOME/.copilot/skills" ;;
    cursor) echo "$HOME/.cursor/skills" ;;
    opencode) echo "$HOME/.config/opencode/skills" ;;
    *) echo "$1" ;;
  esac
}
[ "$TARGETS" = all ] && TARGETS="claude,agents,gemini,copilot,cursor,opencode"

SELF="${BASH_SOURCE[0]:-}"; SRC=""; TMP=""
if [ -n "$SELF" ] && [ -f "$(dirname "$SELF")/SKILL.md" ]; then
  SRC="$(cd "$(dirname "$SELF")" && pwd)"
else
  command -v git >/dev/null || { echo "找不到 git，請先安裝 Git"; exit 1; }
  TMP="$(mktemp -d)"; git clone --depth 1 "$REPO" "$TMP/$NAME"; SRC="$TMP/$NAME"
fi

INSTALLED=()
IFS=',' read -ra LIST <<< "$TARGETS"
for t in "${LIST[@]}"; do
  [ -z "$t" ] && continue
  dest="$(dir_of "$t")/$NAME"
  mkdir -p "$dest"
  if [ "$(cd "$dest" && pwd)" = "$SRC" ]; then echo "略過（來源就是目標）：$dest"; continue; fi
  # 清掉舊檔，但保留 .venv 與使用者產生的 build/成品
  find "$dest" -mindepth 1 -maxdepth 1 ! -name .venv ! -name build ! -name 成品 -exec rm -rf {} +
  (cd "$SRC" && tar --exclude=.git --exclude=.venv --exclude=build --exclude=成品 --exclude=.archify \
      --exclude=__pycache__ --exclude='*.log' -cf - .) | (cd "$dest" && tar -xf -)
  echo "✓ 已安裝：$dest"; INSTALLED+=("$dest")
done
[ -n "$TMP" ] && rm -rf "$TMP"

if [ ${#INSTALLED[@]} -gt 0 ] && [ "$SETUP" = 1 ]; then
  PYOK=0
  for c in python3 python; do
    if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)' 2>/dev/null; then PYOK=1; break; fi
  done
  if [ "$PYOK" = 0 ]; then
    echo "找不到 Python 3.10 以上，請先安裝（macOS：brew install python；Ubuntu：sudo apt install python3 python3-venv），再重跑這個指令。"; exit 1
  fi
  for d in "${INSTALLED[@]}"; do
    if [ -x "$d/.venv/bin/python" ] || [ -x "$d/.venv/Scripts/python.exe" ]; then echo "環境已建好：$d/.venv"; continue; fi
    echo; echo "在 $d 建 Python 環境（第一次要幾分鐘）…"
    (cd "$d" && bash setup.sh)
  done
  # 測這台電腦同時輸出幾段最快（已測過就略過；重測：python 工具/bench.py --force）
  if [ "$BENCH" = 1 ] && [ ! -f "$HOME/.ai-video-playbook/machine.json" ]; then
    d="${INSTALLED[0]}"; py="$d/.venv/bin/python"; [ -x "$py" ] || py="$d/.venv/Scripts/python.exe"
    echo; echo "測試動畫輸出速度（約 1～2 分鐘）…"
    "$py" "$d/工具/bench.py" || echo "測速沒有完成，之後可執行：$py $d/工具/bench.py"
  fi
elif [ ${#INSTALLED[@]} -gt 0 ]; then
  echo "略過建環境（--no-setup）；之後到安裝資料夾執行 bash setup.sh。"
fi
echo; echo "完成。重新開啟 AI 工具後，說「幫我做一支講解影片」之類的需求就會用到這個 skill。"
