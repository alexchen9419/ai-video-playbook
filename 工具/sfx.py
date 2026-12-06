"""sfx.py <project.json> [段落id ...]

依動畫場景的 sfx() 事件合成音效與環境音，混進 build/<id>.mp4。
在 make_anim.py 之後、assemble.py 之前執行。第一次會把原本只有旁白的檔案另存成 build/<id>_vo.mp4，
之後重跑都從它重新混音，所以改了音效可以一直重跑。

場景這樣寫（動畫/scenes.js，用 build_anim.py 組裝）：
  sfx(){ return [[0.3,'whoosh',0.7],[1.2,'land',0.8],[0,'amb_street',1], ...stepsOf(步態參數, T_END())] }
每筆是 [秒, 種類, 音量]。種類：
  step step_run（腳步）alarm（鬧鐘）whoosh（揮動、跳）land thud（落地、跌倒）grab（拿東西）door（開門）
  horn（喇叭）bus_pass（車子經過）bus_go（車子發動開走）trip（絆到）dizzy（頭暈）pat（拍）clap（擊掌）pant（喘氣）
  環境音（從指定秒數鋪到段落結束）：amb_room（室內＋時鐘滴答）amb_street（街上＋鳥叫）amb_bus（街上＋引擎怠速）
音效全部用程式合成，不用下載音效檔。要新的種類就在 make() 裡加一段。
"""
import sys, json, pathlib, subprocess, urllib.parse
import numpy as np, imageio_ffmpeg
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if len(sys.argv) < 2 or not sys.argv[1].endswith(".json"):
    print(__doc__); sys.exit(1)
P = pathlib.Path(sys.argv[1]).resolve(); D = P.parent; FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000; rnd = np.random.default_rng(7)
cfg = json.loads(P.read_text(encoding="utf-8")); B = D / cfg.get("build_dir", "build")
only = set(sys.argv[2:])

def env(n, a=0.002, d=0.05):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-t / d)
def lp(x, k):  # 簡單低通（移動平均）
    k = max(1, int(k)); return np.convolve(x, np.ones(k) / k, mode="same")
def noise(sec): return rnd.standard_normal(int(sec * SR))
def tone(f, sec, kind="sin"):
    t = np.arange(int(sec * SR)) / SR; ph = 2 * np.pi * np.cumsum(np.broadcast_to(f, t.shape)) / SR
    return np.sign(np.sin(ph)) if kind == "sq" else (2 * ((ph / (2 * np.pi)) % 1) - 1 if kind == "saw" else np.sin(ph))

def make(kind):
    if kind in ("step", "step_run"):
        n = noise(0.09); x = lp(n, 30) * env(len(n), 0.001, 0.025 if kind == "step" else 0.02)
        x += 0.6 * tone(90, 0.09) * env(len(n), 0.001, 0.03); return x * (0.5 if kind == "step" else 0.7)
    if kind == "alarm":
        t = np.arange(int(1.85 * SR)) / SR; gate = ((t % 0.14) < 0.08).astype(float)
        return 0.25 * (tone(2300, 1.85) + 0.5 * tone(3100, 1.85)) * gate
    if kind == "whoosh":
        n = noise(0.4); x = lp(n, 8) - lp(n, 60); return 0.9 * x * np.sin(np.linspace(0, np.pi, len(n))) ** 2
    if kind in ("land", "thud"):
        s = 0.35 if kind == "thud" else 0.22
        return (tone(np.linspace(110, 50, int(s * SR)), s) * env(int(s * SR), 0.002, 0.09) + 0.4 * lp(noise(s), 20) * env(int(s * SR), 0.001, 0.03)) * (1.0 if kind == "thud" else 0.7)
    if kind == "grab":
        n = noise(0.25); return 0.35 * (lp(n, 4) - lp(n, 40)) * np.abs(np.sin(np.linspace(0, 9, len(n))))
    if kind == "door":
        s = 0.5; x = 0.15 * tone(np.linspace(280, 520, int(s * SR)), s, "saw") * (0.6 + 0.4 * np.sin(np.linspace(0, 60, int(s * SR)))) * env(int(s * SR), 0.05, 0.4)
        return lp(x, 6)
    if kind == "horn":
        s = 0.55; return 0.18 * lp(tone(420, s, "sq") + tone(530, s, "sq"), 10) * np.minimum(1, np.linspace(0, 12, int(s * SR))) * np.minimum(1, np.linspace(12, 0, int(s * SR)))
    if kind == "bus_pass":
        s = 2.6; t = np.linspace(0, 1, int(s * SR)); x = lp(tone(np.linspace(55, 45, len(t)), s, "saw"), 30) + 0.3 * lp(noise(s), 50)
        return 0.5 * x * np.exp(-((t - 0.45) / 0.22) ** 2)
    if kind == "trip":
        n = noise(0.15); return 0.35 * (lp(n, 3) - lp(n, 25)) * env(len(n), 0.002, 0.06)
    if kind == "dizzy":
        out = np.zeros(int(1.3 * SR))
        for i, f in enumerate([1500, 1900, 1700, 2200, 1800]):
            s = int(i * 0.24 * SR); p = tone(f, 0.25) * env(int(0.25 * SR), 0.002, 0.08); out[s:s + len(p)] += 0.18 * p
        return out
    if kind == "pat":
        n = noise(0.06); return 0.5 * lp(n, 18) * env(len(n), 0.001, 0.015)
    if kind == "clap":
        n = noise(0.08); x = n - lp(n, 6); return 0.9 * x * env(len(n), 0.0005, 0.02)
    if kind == "pant":
        s = 3.0; t = np.arange(int(s * SR)) / SR; n = lp(noise(s), 6) - lp(noise(s), 80)
        return 0.18 * n * np.maximum(0, np.sin(2 * np.pi * 1.4 * t)) ** 2
    if kind == "bus_go":
        s = 4.5; t = np.linspace(0, 1, int(s * SR)); f = 40 + 55 * t ** 0.7
        x = lp(tone(f, s, "saw"), 25) * (0.4 + 0.6 * np.minimum(1, t * 4)) * np.minimum(1, (1 - t) * 3)
        hiss = 0.4 * (lp(noise(0.5), 2) - lp(noise(0.5), 10)) * env(int(0.5 * SR), 0.01, 0.2)
        x[:len(hiss)] += hiss; return 0.55 * x
    raise ValueError(kind)

def ambience(kind, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == "amb_room":
        x = 0.02 * lp(noise(dur), 200)
        for k in np.arange(0, dur, 1.0):  # 時鐘滴答
            s = int(k * SR); p = noise(0.01) * env(int(0.01 * SR), 0.0005, 0.002); x[s:s + len(p)] += 0.08 * p[:max(0, n - s)]
        return x
    x = 0.05 * lp(noise(dur), 120) + 0.015 * (lp(noise(dur), 6) - lp(noise(dur), 30))
    r = np.random.default_rng(int(dur * 100))
    for k in r.uniform(0.3, max(0.4, dur - 0.5), int(dur / 2.2)):  # 鳥叫
        s = int(k * SR); m = int(0.12 * SR); p = 0.05 * tone(np.linspace(3600, 4300, m), 0.12) * np.sin(np.linspace(0, np.pi, m))
        x[s:s + m] += p[:max(0, n - s)]
    if kind == "amb_bus": x += 0.06 * lp(tone(46, dur, "saw"), 40)
    return x

def read_audio(mp4):
    r = subprocess.run([FF, "-v", "error", "-i", str(mp4), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32).astype(np.float64)

with sync_playwright() as p:
    b = None
    for ch in dict.fromkeys([cfg.get("browser_channel"), None, "chrome", "msedge"]):
        try:
            b = p.chromium.launch(**({"channel": ch} if ch else {}), args=["--allow-file-access-from-files"]); break
        except Exception as e:
            err = e
    if b is None: sys.exit(f"找不到可用的 Chromium：{err}")
    pg = b.new_page()
    for s in cfg["segments"]:
        if s.get("type") != "anim" or (only and s["id"] not in only): continue
        cj = json.load(open(B / f"{s['id']}.cues.json")); cues, dur = cj["cues"], cj["dur"]
        vid = B / f"{s['id']}.mp4"; vo = B / f"{s['id']}_vo.mp4"; mark = B / f"{s['id']}.sfx.json"
        url = (D / s.get("html", cfg.get("anim_html", "動畫/anim.html"))).as_uri() + "?" + urllib.parse.urlencode({"scene": s["id"], "cues": json.dumps(cues)})
        pg.goto(url); ev = pg.evaluate("typeof SFX==='function'?SFX():[]")
        if not ev: print(f"{s['id']}: 沒有音效事件，略過"); continue
        # make_anim.py 重新輸出過（檔案不是上次混音的結果）→ 它就是新的旁白版
        last = json.loads(mark.read_text()) if mark.exists() else None
        if not vo.exists() or last != vid.stat().st_mtime_ns: vid.replace(vo)
        voice = read_audio(vo); n = len(voice); fx = np.zeros(n)
        for t0, kind, gain in ev:
            x = ambience(kind, dur) if kind.startswith("amb") else make(kind)
            st = int(max(0, t0) * SR); x = x[:max(0, n - st)]; fx[st:st + len(x)] += gain * x
        mixd = voice + 0.55 * fx; pk = np.max(np.abs(mixd)); mixd = mixd / pk * 0.95 if pk > 0.95 else mixd
        wav = B / f"{s['id']}_mix.f32"; mixd.astype(np.float32).tofile(wav)
        subprocess.run([FF, "-y", "-v", "error", "-i", str(vo), "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(wav),
                        "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ac", "2", str(vid)], check=True)
        wav.unlink(); mark.write_text(json.dumps(vid.stat().st_mtime_ns)); print(f"{s['id']}: {len(ev)} 個音效")
    b.close()
