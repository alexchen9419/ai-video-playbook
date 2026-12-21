# 動畫工具速查（寫 scenes.js 用）

寫 `動畫/scenes.js` 只需要這一頁，**不用讀 anim_template.html、base.js、code.js、build_anim.py 或範例專案**，下面就是全部可用的工具。`build_anim.py` 會把「範本工具＋`base.js`＋`anim_libs` 指定的函式庫＋scenes.js」組成 `anim.html`（`make.py` 會自動跑）。起手檔：`範本/scenes_範本.js`（`new_project.py --anim-only` 已複製成 `動畫/scenes.js`）。

## 場景格式

```js
const SCENES={ a1:{ build(){/* 建立元素，只跑一次 */}, draw(t){/* 依 t 設定樣式，純函式 */} }, ... };
```
- key＝project.json 該段的 `scene`（沒寫就用 `id`）。
- `draw(t)` 不能用 setTimeout、CSS transition/animation、Date.now()、Math.random()（要亂數用 `rng(seed)`）。
- 畫面 1280×720，底部 90 px 留給字幕。

## 時間

| 名稱 | 說明 |
| --- | --- |
| `S(k).s`／`S(k).e` | 第 k 句旁白開始／結束秒數（k 從 0 算） |
| `S(k).f(x)` | 第 k 句講到 x（0～1）的時間，例 `S(1).f(0.5)` |
| `CUES.length` | 這段旁白句數 |
| `speaking(t,k)` | 第 k 句正在講 |
| `pr(t,a,b)` | t 在 a→b 的進度 0～1（平滑） |
| `cl(x,a=0,b=1)`、`ez(x)`、`back(x)`、`lerp(a,b,p)` | 夾住、平滑、回彈、內插 |
| `T_END()` | 這段總長（最後一句結束＋tail） |

## 元素

| 名稱 | 說明 |
| --- | --- |
| `el(tag,cls,html,par?)` | 建元素，預設放進畫面 |
| `at(e,x,y)` | 絕對定位（e 的 class 要含 `abs`） |
| `op(e,v)` | 透明度 |
| `enter(e,t,t0,d=0.55)` | 進場（動作依風格自動變：上浮、粉筆寫出、彈出、滑入…）。**e 不要自己再設 transform**，要移動請包一層 div |
| `cam(t,[[秒,{x,y,s}],...])` | 鏡頭：對準 (x,y)、放大 s，關鍵格之間平滑移動 |
| `svg`、`sv(tag,attrs,par?)` | 全畫面 SVG 圖層、建 SVG 元素 |
| `esc(s)` | HTML 跳脫（code 函式庫） |

CSS class：`title`（大標 56px）、`sub`（副標 28px 灰）、`bul`（條列，加 `hl` 反白）、`box`（數字方塊，加 `on` 變重點色）、`card`。
顏色只用變數：`var(--fg)` 字、`var(--acc)` 重點、`var(--acc2)` 次重點、`var(--hl)` 反白底、`var(--card)` 卡片底、`var(--mute)` 灰字；字型 `var(--head)`、`var(--num)`、`MONO`（等寬）。

## 現成場景與零件

| 名稱 | 用途 |
| --- | --- |
| `cardScene(標籤, 主標, 副標)` | 整段一張字卡（開場、段落標題、結論）。主標 1～2 行、每行 ≤ 12 字，`<b>` 標紅 |
| `card(標籤,主標,副標)` → `.draw(t,k)` | 自己的場景裡放字卡，第 k 句時出現 |
| `listScene(標題, 副標, [條列...], side?)` | 條列，第 k 句第 k 條浮現反白；`side` 可放 `ioPanel(...)` |
| `boxes([值...], cx, cy, gap=48, w=150)` | 一排大方塊，回傳 `[{e,x,y,w}]` |
| `arc(a, b, 高)` | a、b 方塊間的弧線，回傳 `p=>{}`，p 從 0 到 1 畫出 |
| `codeScene(標題, 程式碼, steps, 字級, side?)` | 程式碼面板，`steps[k]=[起行,迄行,推近?]` 第 k 句反白並推近（需 `anim_libs: ["code"]`） |
| `ioPanel(輸入, 輸出, x=870, y=110)` | 右側輸入／輸出小面板（code） |
| `codePanel(src,x,y,w,fs)`、`letters(字串,cx,cy,w)` | 自組程式碼面板、字母方塊（code） |

其他函式庫：`stickman`（火柴人，07 章）、`optics`（光線、折射，06 章）。

## 風格（project.json 的 "style"，依主題挑，不要每次 paper）

| 風格 | 名稱 | 長相 | 適合 |
| --- | --- | --- | --- |
| `paper` | 紙本簡報 | 米白底、深灰字、紅色關鍵字、上浮進場 | 正式報告、一般說明 |
| `chalk` | 黑板粉筆 | 墨綠黑板、標楷體標題、虛線框、像粉筆由左寫出 | 解題、數學、上課感 |
| `neon` | 深色科技 | 深藍黑底、細網格、青色發光、等寬數字、放大彈出 | 系統展示、資安、AI、程式 |
| `editorial` | 雜誌編排 | 白底、明體大標靠左、粗黑線、橘色重點、滑入 | 觀念論述、歷史、人文 |
| `pop` | 活潑漫畫 | 亮黃底、點點網、黑粗框與硬陰影、誇張回彈 | 入門、兒童、社群短片 |
| `blueprint` | 工程藍圖 | 藍圖底與格線、細線框、描線展開 | 硬體、架構、流程、工程 |
| `dusk` | 暮色抽象 | 深藍紫漸層、明體細字、由模糊慢慢浮現 | 科普抽象版、詩意短片、情緒開場 |

## 版面規則（縮短版）

- 連續兩段不用同一種版面（字卡／條列／大特寫／程式碼輪流）；同一版面超過 15 秒就用 `cam()` 推近或平移。
- 例子要大：方塊 ≥ 120 px、數字 ≥ 60 px，佔畫面一半以上。
- 每一句旁白至少有一個東西在動；重點在講到它的那一刻出現（用 `S(k)`，不要寫死秒數）。
