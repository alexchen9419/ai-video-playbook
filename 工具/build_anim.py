"""build_anim.py <project.json>

把「範本工具＋函式庫＋你的場景」組成一個可直接給 make_anim.py 用的動畫 HTML。
  - 範本工具：範本/anim_template.html 裡「// ---- 場景 ----」之前的部分（風格、enter、cam、card…）
  - 函式庫：範本/lib/base.js（一定載入）＋ project.json 的 "anim_libs" 指定的，例如 ["stickman", "code", "optics"]
  - 場景：project.json 的 "anim_scenes"（預設 動畫/scenes.js），內容是 const SCENES={...}，每個場景 {build(), draw(t), sfx()?}
輸出到 project.json 的 "anim_html"（預設 動畫/anim.html）。改了 scenes.js 或函式庫之後重跑一次。

另外寫入 window.TAILS（各段的 tail 秒數，給 T_END() 用）與 window.SFX()（給 工具/sfx.py 取音效事件）。
"""
import sys, json, pathlib
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if len(sys.argv) < 2:
    print(__doc__); sys.exit(1)
SKILL = pathlib.Path(__file__).resolve().parent.parent
P = pathlib.Path(sys.argv[1]).resolve(); ROOT = P.parent
cfg = json.loads(P.read_text(encoding="utf-8"))
tpl = (SKILL / "範本" / "anim_template.html").read_text(encoding="utf-8")
head = tpl.split("// ---- 場景 ----", 1)[0]
libs = ["base"] + [l for l in cfg.get("anim_libs", []) if l != "base"]
parts = []
for l in libs:
    f = SKILL / "範本" / "lib" / f"{l}.js"
    if not f.exists():
        sys.exit(f"找不到函式庫 {f}（可用：{', '.join(p.stem for p in (SKILL / '範本' / 'lib').glob('*.js'))}）")
    parts.append(f.read_text(encoding="utf-8"))
scenes = ROOT / cfg.get("anim_scenes", "動畫/scenes.js")
if not scenes.exists():
    sys.exit(f"找不到場景檔 {scenes}。這個專案若是直接寫 anim.html（沒有分出 scenes.js），就不需要 build_anim.py。")
tails = {s["id"]: s.get("tail", 1.0) for s in cfg["segments"] if s.get("type") == "anim"}
js = ("window.TAILS=" + json.dumps(tails) + ";\n" + "\n".join(parts) + "\n// ---- 場景 ----\n" + scenes.read_text(encoding="utf-8") +
      "\nconst sc=SCENES[SCENE]||SCENES[Object.keys(SCENES)[0]]; sc.build();\nwindow.setT=t=>sc.draw(t);\nwindow.SFX=()=>sc.sfx?sc.sfx():[];\nsetT(0);\n")
out = ROOT / cfg.get("anim_html", "動畫/anim.html")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(head + js + "</script></body></html>\n", encoding="utf-8")
print("✓", out.relative_to(ROOT), "｜函式庫：", "、".join(libs), "｜場景：", scenes.relative_to(ROOT))
