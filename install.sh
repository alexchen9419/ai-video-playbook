#!/usr/bin/env bash
# 把 ai-video-playbook 安裝成 Agent Skill（macOS / Linux / Git Bash）
#
# 從 GitHub 直接裝（預設裝到 Claude Code 與通用的 ~/.agents/skills）：
#   curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.sh | bash
# 指定目標／順便建環境：
#   curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.sh | bash -s -- --target claude,cursor --setup
# 在 clone 下來的 repo 裡：
#   bash install.sh --target all
#
# --target：claude、agents（Codex、Cursor、OpenCode、Zed 等共用）、gemini、copilot、cursor、opencode、all，或一個資料夾路徑
set -euo pipefail
NAME=ai-video-playbook
REPO=https://github.com/alexchen9419/ai-video-playbook.git
TARGETS="claude,agents"; SETUP=0
while [ $# -gt 0 ]; do
  case "$1" in
    --target|-t) TARGETS="$2"; shift 2 ;;
    --setup) SETUP=1; shift ;;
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

if [ ${#INSTALLED[@]} -gt 0 ]; then
  if [ "$SETUP" = 1 ]; then
    (cd "${INSTALLED[0]}" && bash setup.sh)
  elif [ ! -d "${INSTALLED[0]}/.venv" ]; then
    echo; echo "下一步：建環境（只要一次）"; echo "  cd \"${INSTALLED[0]}\" && bash setup.sh"
  fi
fi
echo "重新開啟 AI 工具後，說「幫我做一支講解影片」之類的需求就會用到這個 skill。"
