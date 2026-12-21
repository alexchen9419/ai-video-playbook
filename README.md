# AI 影片製作手冊（導演 → 生成 → 後製 → 輸出）

[English README](README.en.md)

這份手冊整理自兩支已完成的影片：專題展示片（3 分鐘、24 鏡、三個角色）與 UVa 10327 解題講解片（2 分 26 秒、講師＋程式動畫＋流程圖）。
目的是讓**任何一個能執行指令、能操作瀏覽器的 AI 代理**（或照著做的人）不依賴特定模型，就能做出同等品質的影片。

所有判斷都寫成規則、範本、數字門檻與檢查清單；遇到手冊沒寫到的情況，照「品質標準」那一節自行判斷，並記錄在專案的製作紀錄裡。

## 先讀哪些

| 順序 | 檔案 | 內容 |
| --- | --- | --- |
| 1 | 本檔 | 總流程、分工原則、品質標準、資料夾規格 |
| 2 | [01_導演.md](01_導演.md) | 腳本結構、分鏡表、角色設定、台詞寫法、連戲 |
| 3 | [02_生成_Flow.md](02_生成_Flow.md) | Google Flow 操作、提示範本、語音、點數、失敗處理 |
| 4 | [03_後製.md](03_後製.md) | 程式動畫、旁白定時、換聲對齊、手機畫面合成、字幕 |
| 5 | [04_輸出與驗收.md](04_輸出與驗收.md) | 組裝、編碼規格、自動驗收、人工試聽清單、交付 |
| 6 | [05_純動畫路線.md](05_純動畫路線.md) | **不用 Flow**：全片程式動畫＋TTS／自己錄音，字卡取代真人出鏡 |
| 7 | [06_科普影片.md](06_科普影片.md) | **科普**：「為什麼…」的影片，正常版（講懂原理）與抽象版（少字、意象）；查證與用公式算畫面 |
| 8 | [07_火柴人動畫.md](07_火柴人動畫.md) | **火柴人**：IK 踩地不滑步的走跑跳、跌倒、雙人互動、表情、程式合成音效 |
| 範本 | [範本/](範本/) | 腳本範本、分鏡表範本、project.json 範本、動畫 HTML 範本 |
| 工具 | [工具/](工具/) | `new_project.py`、`make.py`（純動畫一鍵：旁白→動畫→組裝→驗收）、`receive.py`、`style_preview.py`、`build_anim.py`、`make_anim.py`、`bench.py`、`sfx.py`、`assemble.py`、`qa.py`、`tts.py`、`storyboard.py`（與模型無關的 Python 腳本）；`工具/合成/` 手機畫面合成 |
| 範例 | [範例/UVa10327/](範例/UVa10327/) | 完整專案（腳本、旁白、講師影片、動畫 HTML、project.json），可直接重建成品 |
| 範例 | [範例/純動畫_UVa10327/](範例/純動畫_UVa10327/) | 同一題的純動畫版（不用 Flow，TTS 旁白） |
| 範例 | [範例/火柴人_趕公車/](範例/火柴人_趕公車/) | 火柴人短劇《趕公車》9 鏡：走、跑、跳、跌倒、擊掌、上公車，附音效 |
| 範例 | [範例/科普_彩虹/](範例/科普_彩虹/) | 科普「為什麼有彩虹」，正常版與抽象版；光線用司乃耳定律計算 |

## 安裝成 AI Skill（任何 AI 都能用）

這個 repo 本身就是一個 [Agent Skill](https://agentskills.io)（根目錄的 [SKILL.md](SKILL.md)）。一行指令裝好：複製檔案、建 Python 環境（套件＋Chromium，第一次約 3 分鐘；沒有 Python 會先用 winget 裝），再測一次這台電腦的動畫輸出速度（約 1～2 分鐘，不想測加 `-NoBench`／`--no-bench`），裝完跟 AI 說「幫我做一支講解影片」，它就會照這份手冊做。

```powershell
irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1 | iex
```
```bash
curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.sh | bash
```

預設裝到 `~/.claude/skills/`（Claude Code）與 `~/.agents/skills/`（Codex、Cursor、OpenCode、Zed 等共用的位置）。要指定其他 AI：

| AI 工具 | 參數 | 安裝位置 |
| --- | --- | --- |
| Claude Code | `claude` | `~/.claude/skills/ai-video-playbook` |
| Codex、Cursor、OpenCode、Zed 等 | `agents` | `~/.agents/skills/ai-video-playbook` |
| Gemini CLI | `gemini` | `~/.gemini/skills/ai-video-playbook` |
| GitHub Copilot | `copilot` | `~/.copilot/skills/ai-video-playbook` |
| Cursor（專用位置） | `cursor` | `~/.cursor/skills/ai-video-playbook` |
| OpenCode（專用位置） | `opencode` | `~/.config/opencode/skills/ai-video-playbook` |
| 全部 | `all` | 以上全部 |

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1))) -Target gemini,copilot
```

每個還沒有 `.venv` 的安裝位置都會自動建好環境；只想複製檔案加 `-NoSetup`（bash 用 `--no-setup`）。已建好的 `.venv` 在重裝、更新時都會保留。

**更新**：自動找出所有已安裝的位置，比對版本，舊的才更新；`requirements.txt` 有變會順便更新 `.venv` 的套件。

```powershell
irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/update.ps1 | iex
```
```bash
curl -fsSL https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/update.sh | bash
```

只想看版本加 `-Check`（bash 用 `--check`）；也可以在安裝資料夾裡直接跑 `update.ps1`／`update.sh`，或跟 AI 說「更新影片製作 skill」。
也可以用 [skills CLI](https://github.com/vercel-labs/skills)：`npx skills add alexchen9419/ai-video-playbook`。
不支援 skill 的 AI（網頁版 ChatGPT、Gemini 等）：把 [SKILL.md](SKILL.md) 全文貼進對話，並讓它能執行 `工具/` 的腳本。

開新專案：`python <skill 資料夾>/工具/new_project.py <專案資料夾> --name 影片名稱 [--anim-only]`。純動畫專案寫好 `project.json` 與 `動畫/scenes.js`（工具速查 [範本/API.md](範本/API.md)）後，`python 工具/make.py project.json` 一條指令做到驗收。

## 快速開始（clone 之後）

```powershell
powershell -ExecutionPolicy Bypass -File setup.ps1     # Windows；macOS/Linux 用 bash setup.sh
.\.venv\Scripts\Activate.ps1
python 工具/make_anim.py 範例/UVa10327/project.json    # 約 20 秒（平行輸出，同時幾個由安裝時的測速決定）：3 段解說動畫
python 工具/assemble.py  範例/UVa10327/project.json    # 組裝全片＋燒字幕
python 工具/qa.py        範例/UVa10327/project.json    # 自動驗收
python 工具/storyboard.py 範例/UVa10327/project.json   # 產生 分鏡表.pdf／分鏡表.md
```

成品在 `範例/UVa10327/成品/UVa10327講解_字幕.mp4`（約 2 分 25 秒）。純動畫版把路徑換成 `範例/純動畫_UVa10327/project.json`（旁白已附；要重新產生先跑 `python 工具/tts.py ... --force`）。`check_env.py` 可隨時重新檢查環境。
git 顯示中文檔名為亂碼時：`git config core.quotepath false`。

## 總流程

![AI 影片製作總流程](docs/總流程.svg)

可互動版（點節點看說明、深淺色切換）：[docs/總流程.html](docs/總流程.html)，下載後用瀏覽器開。圖由 [Archify](https://github.com/tt-a1i/archify) 從 [docs/總流程.workflow.json](docs/總流程.workflow.json) 產生；改流程時改這個 JSON，再執行
`node <archify>/bin/archify.mjs finalize workflow docs/總流程.workflow.json <輸出.html> --quality showcase` 與 `export-svg.mjs` 重新匯出。

- **Flow 路線**：使用者確認後分兩條素材線——真人鏡頭（Flow，花點數）與旁白＋程式動畫（不花點數），最後由 `assemble.py` 組裝。
- **純動畫路線**（05）：跳過「真人鏡頭」那一列，其餘相同。
- 驗收不過時只重做壞掉的那一段（虛線），不要整片重生。

## 分工原則（最重要的一條）

**AI 影片模型只負責「人」：出鏡、表情、動作、說話。凡是要讓觀眾看清楚的東西——文字、數字、程式碼、陣列、圖表、App 畫面、字卡、字幕——一律用程式產生後製上去。**

理由：影片模型生成的文字幾乎都會糊掉或亂碼；數字與步驟需要精準對時；而且程式產生的畫面不扣點、可無限重做。

| 內容 | 做法 |
| --- | --- |
| 人物出鏡、說話 | Flow 影片（每鏡 ≤ 8 秒）；不用 Flow 時改成動畫字卡（見 05） |
| 旁白、配音、補錄台詞 | Flow「語音試聽」（不扣點）；或 `工具/tts.py`（edge-tts）、自己錄音 |
| 解說動畫（陣列、公式、程式碼逐行反白） | HTML 動畫 → `make_anim.py`，時間點跟著旁白長度走；7 套視覺風格（紙本、黑板、科技、雜誌、漫畫、藍圖、暮色抽象）每支片依主題選，`style_preview.py` 出樣張（[docs/風格樣張.png](docs/風格樣張.png)） |
| 流程圖 | Archify（選用）或同一套 HTML 動畫 |
| 手機／筆電上的 App 畫面 | 實際前端截圖或錄屏，追蹤貼到影片裡的螢幕，或做全螢幕插入 |
| 字卡（「隔天下午」、片尾） | HTML 動畫或圖片轉影片 |
| 字幕 | `assemble.py` 依說話時間自動排並燒錄 |

## 品質標準（交付前每條都要成立）

1. **畫面**：同一角色每鏡外型一致（髮型、衣服、配件）；場景固定元素一致；道具在對的手上、不飄浮、不變形；畫面中沒有糊掉的文字（螢幕只發光）。
2. **聲音**：台詞一字不差、沒有唸錯字（台灣讀音）、口音一致；每個角色永遠同一個聲音；沒有爆音；整片響度約 −16 LUFS、真峰值 ≤ −1 dBFS。
3. **字幕**：與說話同步（誤差 < 0.3 秒）、每行 ≤ 22 字、不蓋住畫面重點、不重疊、閱讀速度 ≤ 9 字/秒。
4. **節奏**：每句旁白前後有 0.5～1 秒呼吸；沒有超過 2 秒的意外靜音或黑畫面；動畫的重點在旁白講到它的那一刻出現或反白。
5. **內容**：講解類影片的每個結論都正確（程式要真的跑過、例子要算過）；腳本裡每一鏡都在成品裡。
6. **紀錄**：製作紀錄寫明每一鏡的來源檔、花了多少點、哪些地方尚未人工確認。

## 代理行為規則

- **花錢、花點數、對外發送之前一定先問使用者**：每支 Flow 影片都要使用者（或使用者事先授權的預算）核准；不要按「一律核准」。
- **不要謊報驗收結果**：自動檢查通過 ≠ 好看好聽。沒試聽過就寫「尚未試聽」。
- **一次只改壞掉的那一段**：所有腳本都能單段重做（`make_anim.py project.json a2`），組裝很快，不要整片重生。
- **舊版不要刪**：被取代的檔案移到 `舊版/` 並在紀錄裡寫原因。
- **每完成一個階段就更新製作紀錄**（專案資料夾裡的 `腳本.md` 或 `CLAUDE.md`／`AGENTS.md` 之類的專案說明檔），讓下一個接手的代理不用重新摸索。
- 帳號密碼不寫進任何檔案；需要登入時請使用者自己登入。

## 專案資料夾規格

```
<專案>/
  腳本.md            腳本、分鏡表、角色設定、製作紀錄（見 範本/腳本範本.md）
  project.json       組裝設定（見 範本/project_範本.json）
  影片/<鏡號>.mp4     Flow 下載的原始影片（720p 原始大小），檔名＝鏡號
  語音/<角色>_<段>.wav 旁白與配音（24 kHz 單聲道 WAV 即可）
  動畫/anim.html      解說動畫（合約見 範本/anim_template.html）
  build/             make_anim.py 的輸出（可刪可重建）
  成品/               assemble.py 與 qa.py 的輸出
  舊版/               被取代的檔案
```

## 環境需求

- Python 3.10+；套件見 `requirements.txt`，`setup.ps1`／`setup.sh` 會建 `.venv`、安裝套件與 Chromium，再跑 `check_env.py`。
- ffmpeg 由 `imageio-ffmpeg` 提供，不用另外裝。
- 繁體中文字型：Windows 內建「微軟正黑體」`msjhbd.ttc`、思源黑體 `NotoSansTC-VF.ttf`；其他系統改 `project.json` 的 `subtitle.font_file` 與動畫 HTML 的 `@font-face`。
- 選用：Node.js＋Archify（流程圖動畫）。
- Google Flow 帳號（付費方案，影片扣點；圖片與語音試聽不扣點）。
- 路徑可以有中文，但 OpenCV 讀寫中文路徑要用 `np.fromfile`＋`cv2.imdecode`／`cv2.imencode(...).tofile`；Docker 掛載則先複製到純英文路徑。

## 授權

[MIT](LICENSE)。手冊、工具、範本與範例素材都可以自由使用、修改、再散布，保留版權聲明即可。
