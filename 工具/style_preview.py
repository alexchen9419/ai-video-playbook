"""style_preview.py [輸出.png] [--html 動畫.html] [--styles paper,chalk,...] [--scenes card,list,focus]

把動畫 HTML 的每一套風格各截幾張樣張，排成一張總覽圖（每列一種風格），給使用者挑風格用。
預設用 skill 的 範本/anim_template.html，輸出到目前資料夾的 風格樣張.png。
專案改過 anim.html（新增或調整風格、寫了自己的場景）後，用 --html 指向它、--scenes 指定場景，就能看自己的版本。
"""
import sys, json, shutil, argparse, pathlib, subprocess, tempfile, urllib.parse
import imageio_ffmpeg
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SKILL = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument("out", nargs="?", default="風格樣張.png")
ap.add_argument("--html", default=str(SKILL / "範本" / "anim_template.html"))
ap.add_argument("--styles", default=None, help="逗號分隔；預設為 HTML 裡 STYLES 的全部")
ap.add_argument("--scenes", default="card,list,focus")
ap.add_argument("--list", action="store_true", help="只列出風格名稱，不出樣張（說明見 範本/API.md）")
a = ap.parse_args()
if a.list:
    import re
    for k, n in re.findall(r"^\s*(\w+):\s*\{name:'([^']+)'", pathlib.Path(a.html).read_text(encoding="utf-8"), re.M): print(k, n)
    sys.exit(0)
html = pathlib.Path(a.html).resolve(); out = pathlib.Path(a.out).resolve()
CUES = [[0.6, 3.0], [3.4, 6.4], [6.8, 9.0]]
SHOTS = {"card": 4.8, "list": 7.6, "focus": 6.0}  # 每個場景截哪一秒（其他場景取 7 秒）

from playwright.sync_api import sync_playwright
tmp = pathlib.Path(tempfile.mkdtemp(prefix="style_"))
scenes = [s for s in a.scenes.split(",") if s]
with sync_playwright() as p:
    b = None
    for ch in (None, "chrome", "msedge"):
        try:
            b = p.chromium.launch(**({"channel": ch} if ch else {}), args=["--allow-file-access-from-files"]); break
        except Exception as e:
            err = e
    if b is None:
        raise SystemExit(f"找不到可用的 Chromium：{err}\n請執行 python -m playwright install chromium")
    b.new_page().close()  # 暖機：第一個 context 偶爾畫不出字型
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto(html.as_uri()); pg.evaluate("document.fonts.ready")
    styles = a.styles.split(",") if a.styles else pg.evaluate("Object.keys(STYLES)")
    names = pg.evaluate("Object.fromEntries(Object.entries(STYLES).map(([k,v])=>[k,v.name||k]))")
    rows = []
    for st in styles:
        cols = []
        for sc in scenes:
            q = urllib.parse.urlencode({"scene": sc, "cues": json.dumps(CUES), "style": st})
            pg.goto(html.as_uri() + "?" + q); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(150)
            pg.evaluate(f"setT({SHOTS.get(sc, 7.0)})")
            f = tmp / f"{st}_{sc}.png"; pg.screenshot(path=str(f)); cols.append(f)
        rows.append((st, cols))
        print(f"{st:10s} {names.get(st, st)}")
    b.close()

FF = imageio_ffmpeg.get_ffmpeg_exe()
inputs, fl, k = [], [], 0
font = next((f for f in ("C:/Windows/Fonts/msjhbd.ttc", "/System/Library/Fonts/PingFang.ttc",
                         "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc") if pathlib.Path(f).exists()), None)
for r, (st, cols) in enumerate(rows):
    for c, f in enumerate(cols):
        inputs += ["-i", str(f)]
        lab = f"{st}  {names.get(st, st)}" if c == 0 else ""
        txt = ""
        if lab and font:
            ff = font.replace(":", r"\:")
            txt = (f",drawbox=x=0:y=0:w=250:h=34:color=black@0.7:t=fill"
                   f",drawtext=fontfile='{ff}':text='{lab}':fontsize=20:fontcolor=white:x=8:y=6")
        fl.append(f"[{k}:v]scale=640:360{txt}[v{k}]")
        k += 1
n = len(scenes)
layout = "|".join(f"{c*640}_{r*360}" for r in range(len(rows)) for c in range(n))
fl.append("".join(f"[v{i}]" for i in range(k)) + f"xstack=inputs={k}:layout={layout}[o]")
subprocess.run([FF, "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fl), "-map", "[o]", "-frames:v", "1", str(out)], check=True)
shutil.rmtree(tmp, ignore_errors=True)
print("樣張：", out)
