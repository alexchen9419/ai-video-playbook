---
name: ai-video-playbook
description: End-to-end AI video production (directing → generation → post-production → output) for explainer, tutorial, science-explainer (科普), stick-figure animation, demo and short-drama videos, in Traditional Chinese or any language. Covers script and storyboard (分鏡表 PDF), live-action shots with Google Flow, or a no-Flow route of code-generated HTML animation plus TTS narration; narration-timed animation, subtitle burn-in, loudness normalization and automated QA. Use when the user wants to make, plan, storyboard, assemble, subtitle or check a video (做影片、講解片、解題影片、科普影片、為什麼…的影片、火柴人動畫、展示影片、情境劇、分鏡表、旁白、配音、字幕、純動畫影片、Google Flow).
license: MIT
compatibility: Python 3.10+, Playwright Chromium, internet for edge-tts; optional Node.js (Archify) and a Google Flow account. Windows, macOS, Linux.
metadata:
  version: "1.6.0"
  repository: https://github.com/alexchen9419/ai-video-playbook
---

# AI 影片製作手冊（Skill 版）

這個 skill 讓任何能執行指令的 AI 代理，從一句需求做到一支可交付的影片：腳本 → 分鏡表 → 素材（Flow 真人鏡頭或程式動畫）→ 旁白 → 組裝＋字幕 → 自動驗收 → 人工試聽清單。

以下 `$SKILL` 代表這個 SKILL.md 所在的資料夾（例如 `~/.claude/skills/ai-video-playbook`）。所有工具都吃一個 `project.json`，路徑一律相對於 `project.json`，所以**使用者的專案放在使用者自己的資料夾，不要放進 `$SKILL`**。

## 0. 第一次使用：環境

用 `install.ps1`／`install.sh` 安裝時已自動建好環境，並用 `工具/bench.py` 測過這台電腦同時輸出幾段動畫最快（存在 `~/.ai-video-playbook/machine.json`，`make_anim.py` 自動使用；沒測過或換了設定時執行 `PY $SKILL/工具/bench.py --force`）。`$SKILL/.venv` 不存在（例如手動複製或用 `-NoSetup` 安裝）才需要執行：

```powershell
cd $SKILL ; powershell -ExecutionPolicy Bypass -File setup.ps1     # Windows
```
```bash
cd "$SKILL" && bash setup.sh                                          # macOS / Linux
```

建立 `$SKILL/.venv`、安裝套件與 Chromium，最後跑 `check_env.py`（全部 PASS 才繼續）。之後執行工具一律用這個 Python：
Windows `$SKILL/.venv/Scripts/python.exe`，macOS/Linux `$SKILL/.venv/bin/python`（下文寫作 `PY`）。
**更新這個 skill**：使用者說「更新 skill」或回報的問題在新版已修好時，執行 `powershell -ExecutionPolicy Bypass -File $SKILL/update.ps1`（macOS/Linux：`bash "$SKILL/update.sh"`）；加 `-Check`／`--check` 只看版本。它會更新所有已安裝的位置並保留 `.venv`，更新完請使用者重開 AI 工具。

非 Windows 系統要改 `project.json` 的 `subtitle.font_file` 與動畫 HTML 的 `@font-face` 成本機的繁中字型。

## 1. 開新專案

```bash
PY $SKILL/工具/new_project.py <專案資料夾> --name "影片名稱"            # Flow＋動畫混合
PY $SKILL/工具/new_project.py <專案資料夾> --name "影片名稱" --anim-only # 純動畫（不用 Flow）
```

產生 `腳本.md`、`project.json`、`影片/`、`語音/`、`舊版/`，以及 `動畫/anim.html`（`--anim-only` 改成 `動畫/scenes.js`＋五段骨架，直接 `make.py` 就能跑出一支範例片）。這些檔案已存在，**要整份改寫時先 Read 一次再 Write**（Write 工具要求先讀過，否則會失敗重寫）。

### 解題片快速路線（省 token，照這個做就好）

解題、程式講解、短的純動畫片只需要讀 **[05 章](05_純動畫路線.md)＋[範本/API.md](範本/API.md)**，不用讀 01～04、範本 `anim_template.html`、函式庫原始碼或範例專案（風格清單也在 API.md）：
1. `new_project.py <資料夾> --anim-only --style <風格>` → 解題並實際跑過程式碼（含範例輸入）。
2. 一次寫好 `project.json`（每段 `lines`）與 `動畫/scenes.js`（照 `scenes_範本.js` 的骨架改，工具全在 API.md）。
3. `PY $SKILL/工具/make.py project.json`：一條指令跑完檢查 → 旁白 → 動畫 → 組裝 → 驗收，每階段一行摘要；失敗會停下並告訴你用 `--from <階段>` 接著跑。只改 scenes.js 時 `--from build`，只改字幕文字 `--from assemble`。
4. 交付前用 `PREVIEW=…` 或 `成品/qa/contact_sheet.jpg` 看一次畫面。
不要逐個工具分開跑、不要每一步都更新待辦清單；長字幕 `assemble.py` 會自動斷行。

**先問使用者再動手**（一次問完）：用途與觀眾、片長、要不要用 Google Flow（要花點數）還是純動畫、旁白來源（自己錄／TTS／Flow 語音）、必須出現的內容。

**影片類型決定讀哪一章**：解題、程式講解看 [05 章](05_純動畫路線.md)；**科普（「為什麼…」「…是怎麼來的」）看 [06 章](06_科普影片.md)**，有正常版（看完能講出原理）與抽象版（少字、意象、慢節奏）兩種，沒指定先做正常版；產品展示、情境劇看 [01](01_導演.md)＋[02](02_生成_Flow.md)；**不用真人、改用會動的角色（火柴人）看 [07 章](07_火柴人動畫.md)**。

**視覺風格每支片都要重新選**，不要沿用範本預設或照抄範例的長相：依主題與觀眾挑 1～2 套候選，`PY $SKILL/工具/style_preview.py 風格樣張.png` 出樣張給使用者選，寫進 `project.json` 的 `"style"`（[01 章](01_導演.md)「視覺風格」）。

## 2. 製作流程

| 階段 | 做什麼 | 細節在 |
| --- | --- | --- |
| 導演 | 寫 `腳本.md`：分段、每句旁白、角色外型；把每段寫進 `project.json` 的 `segments`（含 `board` 分鏡欄位）；`PY $SKILL/工具/storyboard.py project.json` 出 `分鏡表.pdf` 給使用者確認 | [01_導演.md](01_導演.md) |
| 生成（選用） | Google Flow：先生關鍵影格、確認後才轉影片；每鏡 ≤ 8 秒、一鏡一人說話；**每支影片都要使用者核准** | [02_生成_Flow.md](02_生成_Flow.md) |
| 旁白 | `PY $SKILL/工具/tts.py project.json`（edge-tts，台灣華語），或使用者錄音放到 `lines[].wav`；唸錯的字用 `say` 欄位修正 | [05_純動畫路線.md](05_純動畫路線.md) |
| 動畫 | 用函式庫時寫 `動畫/scenes.js`＋`project.json` 的 `anim_libs`（`stickman`、`code`、`optics`），`PY $SKILL/工具/build_anim.py project.json` 組成 `anim.html`；音效 `PY $SKILL/工具/sfx.py project.json`（07 章）。不用函式庫時直接改 `動畫/anim.html`（每段一個 scene；字卡、條列、大特寫輪流，用 `cam()` 推近，見 05「畫面變化」）；`PREVIEW=1,5 PY $SKILL/工具/make_anim.py project.json <id>` 看構圖，再跑全部 | [03_後製.md](03_後製.md) |
| 一鍵（純動畫） | `PY $SKILL/工具/make.py project.json [段落id] [--from 階段]`：依序執行下面的 tts、build、anim、sfx、assemble、qa，只印摘要 | 上面「快速路線」 |
| 組裝 | `PY $SKILL/工具/assemble.py project.json` → `成品/<名稱>_字幕.mp4`、`_無字幕.mp4`、`.srt` | [04_輸出與驗收.md](04_輸出與驗收.md) |
| 驗收 | `PY $SKILL/工具/qa.py project.json`：片長、響度、超過 2 秒靜音、黑畫面、字幕；輸出縮圖總覽 | [04_輸出與驗收.md](04_輸出與驗收.md) |

純動畫路線就是跳過「生成」：所有段落 `type: "anim"`（講者鏡頭改成動畫字卡）。之後要換成 Flow 影片，只要把該段改成 `type: "video"` 並填 `src`。

### project.json 段落類型

- `video`：Flow 或實拍影片，`src` 必填；`text` 是字幕；可用 `dub`／`dub_delay` 換配音、`speech` 指定說話區間。
- `anim`：`lines[]`（每句 `wav`＋`text`，可加 `say`）；片長由旁白 WAV 長度＋`lead`／`gap`／`tail` 決定；`scene` 指定 HTML 裡的場景。也可用 `renderer: "command"` 交給自己的程式產生。
- `clip`：現成影片（字卡、片尾），字幕用 `lines[].at` 指定時間。

完整欄位看 [範本/project_範本.json](範本/project_範本.json)；可直接重建的完整範例：[範例/UVa10327/](範例/UVa10327/)（Flow＋動畫）、[範例/純動畫_UVa10327/](範例/純動畫_UVa10327/)、[範例/科普_彩虹/](範例/科普_彩虹/)（科普，正常版＋抽象版）、[範例/火柴人_趕公車/](範例/火柴人_趕公車/)（火柴人＋音效）。

### 動畫 HTML 合約（不可改）

1. 網址參數 `?scene=<段id>&cues=[[開始秒,結束秒],...]&style=<風格>`，第 k 組是第 k 句旁白的說話區間。
2. `window.setT(t)` 是純函式：同一個 t 永遠畫同一張圖。不能用 setTimeout、CSS transition/animation、Date.now()、未設種子的亂數。
3. 1280×720、背景不透明、字型用本機檔案。
4. 重點在旁白講到它的那一刻出現或反白（用 cues 對時，不要寫死秒數）。
5. 顏色用 `var(--acc)` 等風格變數，進場用 `enter()`，不要寫死色碼和單一動作，否則換風格不會生效。

## 3. 硬規則

1. **AI 影片模型只負責「人」**。文字、數字、程式碼、圖表、App 畫面、字卡、字幕全部用程式產生後製上去；Flow 提示一律加「不要字幕、不要 logo、螢幕只發光不顯示文字」。
2. **時間由聲音決定**：先有旁白 WAV，再排動畫和字幕，不要反過來。
3. **花錢、花點數、對外發送之前先問使用者**。Flow 每支影片都按「核准」，不按「一律核准」。帳號密碼不寫進檔案，登入由使用者自己做。
4. **一次只重做壞掉的那一段**（`make_anim.py project.json a2`），不要整片重生；被取代的檔案移到 `舊版/`。
5. **不謊報驗收**：`qa.py` PASS 不等於好看好聽。沒有人工試聽過的段落，在 `腳本.md` 的製作紀錄寫「尚未試聽」，交付時明講。
6. **從 Flow 抓影片、音檔不要觸發瀏覽器下載**（內建瀏覽器每次都彈存檔框）：用 Chrome 操作，開 `PY $SKILL/工具/receive.py <專案>/影片`，在頁面把 `blob:` fetch 後 POST 給它（[02 章](02_生成_Flow.md)「用瀏覽器自動化操作 Flow 時」）。不要用 base64 經工具輸出傳檔。
7. 每完成一個階段就更新 `腳本.md` 的製作紀錄（來源檔、點數、未確認事項），讓下一個代理能接手。

## 4. 交付前的品質標準

畫面：角色外型與場景連戲、道具在對的手、沒有糊字。聲音：台詞一字不差、台灣讀音、同角色同聲音、約 −16 LUFS／真峰值 ≤ −1 dBFS。字幕：與說話同步 < 0.3 秒、每行 ≤ 22 字、≤ 9 字/秒、不蓋重點。節奏：沒有超過 2 秒的意外靜音或黑畫面。內容：每個結論正確（程式真的跑過；科普的數字用算的或查到的，誇大的畫面標「示意」）、腳本每一鏡都在成品裡。

交付時回報：成品路徑、片長、QA 結果、花了多少點、哪些段落尚未人工試聽，並請使用者逐句試聽（清單見 [04_輸出與驗收.md](04_輸出與驗收.md)）。

## 5. 常見問題

| 症狀 | 處理 |
| --- | --- |
| Windows 主控台印中文報 UnicodeEncodeError | 設 `PYTHONIOENCODING=utf-8`，或用 PowerShell 7 / Windows Terminal |
| 段落之間超過 2 秒靜音 | 縮小該段 `lead`／`tail`；TTS 檔頭尾靜音 `tts.py` 已自動修剪 |
| 動畫重點與旁白不同步 | 檢查 HTML 是否用了 CSS 動畫或寫死秒數；改用 `S(k).s` 的 cues |
| Flow 生成被政策擋 | 改台詞措辭（避開「帳號、密碼、預設」等字），或改無對白版、台詞後製配音；失敗不扣點 |
| 手機／筆電畫面要貼進 Flow 影片 | `工具/合成/track2.py`（追蹤貼合）、`insert.py`（全螢幕插入），見 03 |
| OpenCV 讀不到中文路徑 | 用 `np.fromfile`＋`cv2.imdecode` |

其他沒寫到的情況，依「品質標準」自行判斷，並記錄在專案的製作紀錄裡。
