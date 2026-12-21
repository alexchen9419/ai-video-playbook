"""make.py <project.json> [段落id ...] [--from 階段] [--only 階段]

一條指令從旁白做到驗收：檢查 → tts → build（有 scenes.js 才跑）→ anim → sfx（場景有 sfx() 才跑）→ assemble → qa。
每個階段只印一行摘要，失敗時才印該工具最後 30 行並停下，方便代理省 token、也方便人看。
  段落id   只重做這幾段的語音與動畫（組裝、驗收仍是整片）
  --from   從某個階段開始，例如改了 scenes.js 之後 --from build；只改字幕文字 --from assemble
  --only   只跑一個階段
階段名稱：check tts build anim sfx assemble qa
"""
import json, os, pathlib, re, subprocess, sys, time, wave

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
STAGES = ["check", "tts", "build", "anim", "sfx", "assemble", "qa"]
args = sys.argv[1:]
if not args or not args[0].endswith(".json"):
    print(__doc__); sys.exit(1)
P = pathlib.Path(args[0]).resolve(); ROOT = P.parent
opt = lambda k: args[args.index(k) + 1] if k in args and args.index(k) + 1 < len(args) else None
frm, only = opt("--from"), opt("--only")
for v in (frm, only):
    if v and v not in STAGES: sys.exit(f"沒有這個階段：{v}（可用：{' '.join(STAGES)}）")
ids = [a for i, a in enumerate(args[1:], 1) if not a.startswith("--") and args[i - 1] not in ("--from", "--only")]
run_stages = [only] if only else STAGES[STAGES.index(frm):] if frm else STAGES
TOOLS = pathlib.Path(__file__).resolve().parent
env = dict(os.environ, PYTHONIOENCODING="utf-8")
cfg = json.loads(P.read_text(encoding="utf-8"))
anims = [s for s in cfg["segments"] if s.get("type") == "anim"]
scenes_f = ROOT / cfg.get("anim_scenes", "動畫/scenes.js")


def wav_len(p):
    try:
        with wave.open(str(p)) as w: return w.getnframes() / w.getframerate()
    except Exception: return None


def check():
    """不花時間的檢查：欄位、場景名稱、字幕長度；有語音後再估片長。"""
    errs, warns = [], []
    seen = set()
    for s in cfg["segments"]:
        if s.get("id") in seen: errs.append(f"段落 id 重複：{s.get('id')}")
        seen.add(s.get("id"))
        if s.get("type") in ("video", "clip") and not (ROOT / s.get("src", "?")).exists():
            warns.append(f"{s['id']}：找不到 {s.get('src')}")
    js = scenes_f.read_text(encoding="utf-8") if scenes_f.exists() else None
    total, missing = 0.0, 0
    for s in anims:
        if s.get("renderer") == "command": continue
        name = s.get("scene", s["id"])
        if js is not None and not re.search(r"(^|[\s,{])['\"]?" + re.escape(name) + r"['\"]?\s*:", js):
            errs.append(f"{s['id']}：scenes.js 裡沒有場景 {name}")
        if not s.get("lines"): errs.append(f"{s['id']}：沒有 lines")
        for i, l in enumerate(s.get("lines", [])):
            if not l.get("wav") or not l.get("text"): errs.append(f"{s['id']} 第 {i+1} 句缺 wav 或 text")
            d = wav_len(ROOT / l.get("wav", "?"))
            if d is None: missing += 1; continue
            total += d
            n = len(re.sub(r"\s", "", l.get("text", "")))
            if n / max(d, 0.1) > 9: warns.append(f"{s['id']} 第 {i+1} 句 {n} 字唸 {d:.1f} 秒，字幕會太快（>9 字/秒），句子改短或拆兩句")
        total += s.get("lead", 0.8) + s.get("tail", 1.0) + s.get("gap", 0.5) * max(0, len(s.get("lines", [])) - 1)
    if not missing and anims and "target_seconds" in cfg and all(s.get("type") == "anim" for s in cfg["segments"]):  # 有影片段就交給 qa.py 量
        tgt, tol = cfg["target_seconds"], cfg.get("tolerance_seconds", 10)
        if abs(total - tgt) > tol: warns.append(f"估計片長 {total:.0f} 秒，目標 {tgt}±{tol}：增刪旁白或改 target_seconds")
    for w in warns: print("  ⚠", w)
    if errs:
        for e in errs: print("  ✗", e)
        return False, f"{len(errs)} 個錯誤"
    return True, f"{len(anims)} 段動畫" + ("" if missing else f"，語音合計約 {total:.0f} 秒") + (f"，{len(warns)} 個提醒" if warns else "")


def tool(name, *extra):
    cmd = [sys.executable, str(TOOLS / name), str(P), *extra]
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    out = (r.stdout + r.stderr).strip().splitlines()
    return r.returncode == 0, out


def last(out, pat=None):
    keep = [l for l in out if pat and re.search(pat, l)] or out[-1:]
    return " ｜ ".join(x.strip() for x in keep[-3:])[:300]


t0 = time.time()
for st in run_stages:
    t = time.time()
    if st == "check":
        ok, msg = check(); out = []
    elif st == "tts":
        ok, out = tool("tts.py", *ids); msg = last(out, r"^完成")
        if ok: msg += "｜" + check()[1]   # 有語音了，再估一次片長與字幕速度
    elif st == "build":
        if not scenes_f.exists(): print(f"- build：沒有 {scenes_f.name}，直接用 anim.html"); continue
        ok, out = tool("build_anim.py"); msg = last(out)
    elif st == "anim":
        ok, out = tool("make_anim.py", *ids); msg = last(out, r"完成|✓")
    elif st == "sfx":
        if not (scenes_f.exists() and "sfx(" in scenes_f.read_text(encoding="utf-8")):
            continue
        ok, out = tool("sfx.py", *ids); msg = last(out)
    elif st == "assemble":
        ok, out = tool("assemble.py"); msg = last(out, r"^total")
    elif st == "qa":
        ok, out = tool("qa.py")
        rows = [l for l in out if re.match(r"\[(PASS|FAIL|WARN)\]", l.strip())]
        print("\n".join("  " + r.strip() for r in rows))
        msg = last(out, r"report\.md")
    print(f"{'✓' if ok else '✗'} {st}（{time.time() - t:.0f} 秒）：{msg}")
    if not ok:
        if out: print("---- 最後 30 行 ----\n" + "\n".join(out[-30:]))
        print(f"停在 {st}。修好後用 --from {st} 繼續。"); sys.exit(1)
print(f"全部完成，共 {time.time() - t0:.0f} 秒。成品在 {ROOT / cfg.get('output_dir', '成品')}")
