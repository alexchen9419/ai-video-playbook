#!/usr/bin/env bash
# 更新所有已安裝的 ai-video-playbook（macOS / Linux / Git Bash）
#
# 在安裝資料夾裡：
#   bash update.sh            # 有新版就更新
#   bash update.sh --check    # 只列出版本
# 從 GitHub：
#   curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/update.sh | bash
#
# 會找標準 skill 資料夾（claude、agents、gemini、copilot、cursor、opencode）與 --target 指定的資料夾，
# 比對 SKILL.md 的 metadata.version，舊的就重新安裝（保留 .venv）；requirements.txt 有變就在既有 .venv 重跑 pip。
set -euo pipefail
NAME=ai-video-playbook
REPO=https://github.com/alexchen9419/ai-video-playbook.git
CHECK=0; FORCE=0; EXTRA=""
while [ $# -gt 0 ]; do
  case "$1" in
    --check) CHECK=1; shift ;;
    --force) FORCE=1; shift ;;
    --target|-t) EXTRA="$2"; shift 2 ;;
    --repo) REPO="$2"; shift 2 ;;
    -h|--help) sed -n 2,11p "$0"; exit 0 ;;
    *) echo "未知參數：$1"; exit 1 ;;
  esac
done
BASES=("$HOME/.claude/skills" "$HOME/.agents/skills" "$HOME/.gemini/skills" "$HOME/.copilot/skills" \
       "$HOME/.cursor/skills" "$HOME/.config/opencode/skills")
IFS=',' read -ra MORE <<< "$EXTRA"; for t in "${MORE[@]}"; do [ -n "$t" ] && BASES+=("$t"); done

ver() { grep -m1 -E '^[[:space:]]*version:' "$1" 2>/dev/null | sed -E 's/[^0-9.]//g'; }
older() { [ "$1" != "$2" ] && [ "$(printf '%s\n%s\n' "$1" "$2" | sort -V | head -1)" = "$1" ]; }  # $1 < $2
hash_of() { [ -f "$1" ] && (sha256sum "$1" 2>/dev/null || shasum -a 256 "$1") | cut -d' ' -f1 || echo none; }

FOUND_B=(); FOUND_D=(); FOUND_V=(); SEEN=" "
for b in "${BASES[@]}"; do
  d="$b/$NAME"; [ -f "$d/SKILL.md" ] || continue
  full="$(cd "$d" && pwd)"; case "$SEEN" in *" $full "*) continue ;; esac; SEEN="$SEEN$full "
  if [ -d "$d/.git" ]; then echo "略過（是 git clone，請用 git pull）：$full"; continue; fi
  FOUND_B+=("$b"); FOUND_D+=("$full"); FOUND_V+=("$(ver "$d/SKILL.md")")
done
[ ${#FOUND_D[@]} -eq 0 ] && { echo "找不到已安裝的 $NAME，請先用 install.sh 安裝。"; exit 0; }

command -v git >/dev/null || { echo "找不到 git，請先安裝 Git"; exit 1; }
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
git clone -q --depth 1 "$REPO" "$TMP/$NAME"
LATEST="$(ver "$TMP/$NAME/SKILL.md")"; echo "最新版本：$LATEST"
TODO=()
for i in "${!FOUND_D[@]}"; do
  v="${FOUND_V[$i]}"
  if older "$v" "$LATEST"; then s="有新版"; TODO+=("$i"); elif [ "$FORCE" = 1 ]; then s="強制重裝"; TODO+=("$i"); else s="已是最新"; fi
  echo "  $v  ${FOUND_D[$i]}  （$s）"
done
[ "$CHECK" = 1 ] || [ ${#TODO[@]} -eq 0 ] && exit 0

NEWREQ="$(hash_of "$TMP/$NAME/requirements.txt")"
for i in "${TODO[@]}"; do
  d="${FOUND_D[$i]}"; OLDREQ="$(hash_of "$d/requirements.txt")"
  bash "$TMP/$NAME/install.sh" --target "${FOUND_B[$i]}"
  if [ -x "$d/.venv/bin/python" ] && [ "$OLDREQ" != "$NEWREQ" ]; then
    echo "requirements.txt 有變：更新 $d/.venv 的套件"; "$d/.venv/bin/python" -m pip install -q -r "$d/requirements.txt"
  fi
  echo "✓ ${FOUND_V[$i]} → $LATEST：$d"
done
echo "重新開啟 AI 工具，讓它重新載入 skill。"
