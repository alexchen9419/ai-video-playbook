"""開新影片專案：複製範本到指定資料夾。

用法：
  python 工具/new_project.py <專案資料夾> [--name 影片名稱] [--anim-only] [--style 風格]

--anim-only：純動畫路線（不用 Flow），只保留 anim 段落，講者鏡頭請改成動畫字卡（見 05_純動畫路線.md）。
--style：動畫的視覺風格（paper、chalk、neon、editorial、pop、blueprint、dusk，或之後自己加的），寫進 project.json 的 "style"；
         沒給就先放 paper，導演階段要依主題和觀眾重新選（見 01_導演.md「視覺風格」）。
已有 project.json 的資料夾不會覆蓋。
"""
import json, pathlib, shutil, sys

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SKILL = pathlib.Path(__file__).resolve().parent.parent
TPL = SKILL / "範本"

args = sys.argv[1:]
if not args or args[0].startswith("-"):
    print(__doc__); sys.exit(1)
dest = pathlib.Path(args[0]).resolve()
anim_only = "--anim-only" in args
name = args[args.index("--name") + 1] if "--name" in args else dest.name

if (dest / "project.json").exists():
    print("已有 project.json，不覆蓋：", dest / "project.json"); sys.exit(1)
try:
    dest.relative_to(SKILL)
    print("專案不要放在 skill 資料夾裡，請換一個位置：", dest); sys.exit(1)
except ValueError:
    pass

for d in ("影片", "語音", "動畫", "舊版"):
    (dest / d).mkdir(parents=True, exist_ok=True)

cfg = json.loads((TPL / "project_範本.json").read_text(encoding="utf-8"))
cfg["name"] = name
if "--style" in args:
    cfg["style"] = args[args.index("--style") + 1]
if anim_only:
    cfg["segments"] = [s for s in cfg["segments"] if s.get("type") == "anim" and s.get("renderer") != "command"]
(dest / "project.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

for src, dst in (("anim_template.html", "動畫/anim.html"), ("腳本範本.md", "腳本.md")):
    if not (dest / dst).exists():
        shutil.copyfile(TPL / src, dest / dst)

print("✓ 專案已建立：", dest)
print("  腳本.md、project.json、動畫/anim.html、影片/、語音/、舊版/")
print("  路線：", "純動畫（不用 Flow）" if anim_only else "Flow＋動畫混合")
print("  動畫風格：", cfg.get("style"), "（style_preview.py 可看全部風格的樣張）")
print("下一步：寫 腳本.md → 改 project.json 的 segments（範例段落請換成自己的）→ storyboard.py 出分鏡表給使用者確認")
