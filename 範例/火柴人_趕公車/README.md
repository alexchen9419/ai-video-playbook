# 範例：火柴人《趕公車》

做法見 [07_火柴人動畫.md](../../07_火柴人動畫.md)。68 秒、9 鏡，每一鏡測一種動作：

| 鏡 | 動作 |
| --- | --- |
| s1 | 鬧鐘響、躺 → 坐、伸懶腰、回頭看鐘、跳下床 |
| s2 | 蹲下撿書包（手 IK 到書包）、甩上肩（書包擺動）、開門 |
| s3 | 邊走邊看手錶（下半身步態＋上半身另外動） |
| s4 | 公車經過、回頭、走 → 跑（步伐隨速度漸變）、速度線 |
| s5 | 預備下蹲、拋物線跳過水坑、落地緩衝、灰塵 |
| s6 | 絆倒、手撐地、趴、跪、站、拍灰塵、跛腳 |
| s7 | 第二個角色：一手扶門、一手揮手、對嘴 |
| s8 | 雙人擊掌（兩手 IK 到同一點）、彎腰喘氣、拍背 |
| s9 | 上台階（不同地面高度）、坐在窗邊、公車開走 |

重建（旁白 WAV 已附）：

```bash
python 工具/build_anim.py 範例/火柴人_趕公車/project.json
python 工具/make_anim.py  範例/火柴人_趕公車/project.json
python 工具/sfx.py        範例/火柴人_趕公車/project.json
python 工具/assemble.py   範例/火柴人_趕公車/project.json
python 工具/qa.py         範例/火柴人_趕公車/project.json
```

場景在 `動畫/scenes.js`，函式庫 `stickman`（`project.json` 的 `anim_libs`）。
