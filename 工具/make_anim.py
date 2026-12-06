"""make_anim.py <project.json> [段落id ...]

把 project.json 裡 type 為 "anim" 的段落做成影片：
  1. 依每句旁白 WAV 的長度排出時間點（cues）：lead 秒後說第一句，句間隔 gap 秒，最後留 tail 秒。
  2. 用 Playwright 開動畫 HTML（?scene=<id>&cues=<json>），逐格呼叫 setT(t) 截圖（renderer 為 "html"），
     或執行自訂指令（renderer 為 "command"，見手冊 03_後製.md）。
  3. 把旁白依 cues 混進去，輸出 <build_dir>/<id>.mp4 與 <id>.cues.json。

速度：
  - 平行輸出：段落切成數塊（setT 是純函式，所以任何一格都能單獨畫），同時開好幾個瀏覽器截圖，最後接起來。
    同時幾個：環境變數 JOBS > project.json 的 "jobs" > 安裝時 bench.py 測出的值（~/.ai-video-playbook/machine.json）
    > 執行緒數 ÷ 3（最多 8）。JOBS=1 就是一段一段做。每個瀏覽器加 ffmpeg 約吃 2～3 個執行緒，開太多反而變慢。
  - 截圖直接送進 ffmpeg 編碼，不存成圖檔。格式預設 JPEG（品質 92，比 PNG 快約三分之一）；
    要無損就在 project.json 設 "frame_format": "png"。

環境變數 PREVIEW=1,4.5,10 → 只輸出這幾個秒數的截圖到 <build_dir>/prev_<id>_<t>.png，不產生影片（先看構圖用）。
"""
import os, sys, json, wave, math, time, shutil, subprocess, pathlib, urllib.parse
from concurrent.futures import ProcessPoolExecutor, as_completed
import imageio_ffmpeg
sys.stdout.reconfigure(encoding="utf-8", errors="replace")  # Windows 中文主控台（cp950）也能印
FF = imageio_ffmpeg.get_ffmpeg_exe()


def launch(p, channel=None):
    err = None
    for ch in dict.fromkeys([channel, None, "chrome", "msedge"]):
        try:
            kw = {"args": ["--allow-file-access-from-files"]}
            if ch: kw["channel"] = ch
            return p.chromium.launch(**kw)
        except Exception as e:  # 沒裝這個瀏覽器就試下一個
            err = e
    raise SystemExit(f"找不到可用的 Chromium：{err}\n請執行 python -m playwright install chromium")


# ---- 平行工作者：每個行程開一個瀏覽器，重複使用 ----
_W = {}


def _init(channel):
    from playwright.sync_api import sync_playwright
    _W["pw"] = sync_playwright().start()
    _W["b"] = launch(_W["pw"], channel)
    _W["b"].new_page().close()  # 暖機：第一個 context 偶爾畫不出字型


def render_chunk(url, w, h, fps, i0, i1, out, fmt):
    """畫第 i0～i1-1 格，直接送進 ffmpeg 編成 out。"""
    pg = _W["b"].new_page(viewport={"width": w, "height": h})
    pg.goto(url); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    codec = ["-c:v", "png"] if fmt == "png" else ["-c:v", "mjpeg"]
    enc = subprocess.Popen([FF, "-y", "-v", "error", "-f", "image2pipe", *codec, "-framerate", str(fps), "-i", "-",
                            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", str(out)], stdin=subprocess.PIPE)
    shot = {"type": "png"} if fmt == "png" else {"type": "jpeg", "quality": 92}
    for i in range(i0, i1):
        pg.evaluate(f"setT({i / fps})")
        enc.stdin.write(pg.screenshot(**shot))
    enc.stdin.close(); enc.wait(); pg.close()
    if enc.returncode: raise RuntimeError(f"ffmpeg 失敗：{out}")
    return out, i1 - i0


def machine_jobs():
    """安裝時 bench.py 測出的最佳值（~/.ai-video-playbook/machine.json）。"""
    try:
        return int(json.loads((pathlib.Path.home() / ".ai-video-playbook" / "machine.json").read_text(encoding="utf-8"))["jobs"])
    except Exception:
        return None


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    P = pathlib.Path(sys.argv[1]).resolve(); ROOT = P.parent
    cfg = json.load(open(P, encoding="utf-8"))
    FPS = cfg.get("fps", 24); W, H = cfg.get("size", [1280, 720])
    BUILD = ROOT / cfg.get("build_dir", "build"); BUILD.mkdir(exist_ok=True)
    only = set(sys.argv[2:])
    PREVIEW = os.environ.get("PREVIEW")
    JOBS = int(os.environ.get("JOBS") or cfg.get("jobs") or machine_jobs() or min(8, max(1, (os.cpu_count() or 3) // 3)))
    FMT = cfg.get("frame_format", "jpeg")
    CH = cfg.get("browser_channel")

    def wav_dur(p):
        with wave.open(str(p)) as w:
            return w.getnframes() / w.getframerate()

    def timing(seg):
        lead, gap, tail = seg.get("lead", 0.8), seg.get("gap", 0.5), seg.get("tail", 1.0)
        t, cues = lead, []
        for ln in seg["lines"]:
            d = wav_dur(ROOT / ln["wav"]); cues.append([round(t, 3), round(t + d, 3)]); t += d + gap
        return cues, round(t - gap + tail, 3)

    def url_of(seg, cues):
        html = ROOT / seg.get("html", cfg.get("anim_html", "動畫/anim.html"))
        q = {"scene": seg.get("scene", seg["id"]), "cues": json.dumps(cues)}
        style = seg.get("style", cfg.get("style"))  # 段落可覆蓋全片風格
        if style: q["style"] = style
        return html.as_uri() + "?" + urllib.parse.urlencode(q)

    def mux(vin, seg, cues, total, out):
        cmd = [FF, "-y", "-v", "error", *vin]; fl = []
        for k, ln in enumerate(seg["lines"]):
            cmd += ["-i", str(ROOT / ln["wav"])]; ms = int(cues[k][0] * 1000)
            fl.append(f"[{k+1}:a]aresample=48000,adelay={ms}|{ms}[v{k}]")
        n = len(seg["lines"])
        fl.append("".join(f"[v{k}]" for k in range(n)) + f"amix=inputs={n}:normalize=0,apad[a]")
        fl.append(f"[0:v]scale={W}:{H}:flags=lanczos,fps={FPS},format=yuv420p[v]")
        cmd += ["-filter_complex", ";".join(fl), "-map", "[v]", "-map", "[a]", "-t", str(total),
                "-c:v", "libx264", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", str(out)]
        subprocess.run(cmd, check=True)

    def finish(seg, cues, total, vin):
        mux(vin, seg, cues, total, BUILD / f"{seg['id']}.mp4")
        json.dump({"cues": cues, "dur": total}, open(BUILD / f"{seg['id']}.cues.json", "w"), indent=1)
        print(seg["id"], total, cues, flush=True)

    segs = [s for s in cfg["segments"] if s.get("type") == "anim" and (not only or s["id"] in only)]
    plan = [(s, *timing(s)) for s in segs]

    # 先看構圖：只截幾張圖
    if PREVIEW:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            b = launch(p, CH); b.new_page().close()
            for seg, cues, total in plan:
                if seg.get("renderer", "html") != "html": continue
                pg = b.new_page(viewport={"width": W, "height": H})
                pg.goto(url_of(seg, cues)); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(400)
                for s in PREVIEW.split(","):
                    pg.evaluate(f"setT({float(s)})"); pg.screenshot(path=str(BUILD / f"prev_{seg['id']}_{s}.png"))
                pg.close(); print("preview", seg["id"])
            b.close()
        return

    # 自訂渲染器：照舊一段一段做
    for seg, cues, total in plan:
        if seg.get("renderer", "html") == "command":
            silent = BUILD / f"{seg['id']}_silent.mp4"
            cmd = seg["command"].format(dur=total, cues_json=json.dumps(cues).replace('"', '\\"'), out=str(silent))
            subprocess.run(cmd, shell=True, cwd=ROOT, check=True)
            finish(seg, cues, total, ["-i", str(silent)]); silent.unlink()

    # HTML 段落：切塊平行輸出
    html = [(s, c, t) for s, c, t in plan if s.get("renderer", "html") == "html"]
    if not html: return
    nfr = {s["id"]: int(round(t * FPS)) for s, c, t in html}
    allf = sum(nfr.values())
    size = max(FPS * 4, math.ceil(allf / (JOBS * 2)))  # 每塊至少 4 秒，總塊數約為核心數的兩倍，工作量才平均
    tasks = []
    for s, c, t in html:
        n = nfr[s["id"]]; k = max(1, math.ceil(n / size))
        bounds = [round(n * j / k) for j in range(k + 1)]
        tasks += [(s["id"], j, url_of(s, c), bounds[j], bounds[j + 1]) for j in range(k)]
    tmp = BUILD / "chunks"; shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir()
    print(f"平行輸出：{len(html)} 段、{allf} 格、{len(tasks)} 塊、{JOBS} 個核心（格式 {FMT}）", flush=True)
    t0 = time.time(); done = {s["id"]: 0 for s, _, _ in html}; need = {s["id"]: 0 for s, _, _ in html}
    for sid, *_ in tasks: need[sid] += 1
    with ProcessPoolExecutor(max_workers=min(JOBS, len(tasks)), initializer=_init, initargs=(CH,)) as ex:
        futs = {ex.submit(render_chunk, url, W, H, FPS, a, b, tmp / f"{sid}_{j:03d}.mp4", FMT): sid for sid, j, url, a, b in tasks}
        for f in as_completed(futs):
            f.result(); sid = futs[f]; done[sid] += 1
            if done[sid] == need[sid]:  # 這段的每一塊都好了：接起來、混旁白
                seg, cues, total = next((s, c, t) for s, c, t in html if s["id"] == sid)
                lst = tmp / f"{sid}.txt"
                lst.write_text("".join(f"file '{p.name}'\n" for p in sorted(tmp.glob(f"{sid}_*.mp4"))), encoding="utf-8")
                finish(seg, cues, total, ["-f", "concat", "-safe", "0", "-i", str(lst)])
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"完成，用時 {time.time() - t0:.1f} 秒（{allf / max(0.1, time.time() - t0):.0f} 格／秒）")


if __name__ == "__main__":
    main()
