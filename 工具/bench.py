"""bench.py [--force]

測這台電腦同時輸出幾個動畫塊最快，結果存到 ~/.ai-video-playbook/machine.json，make_anim.py 之後都用這個值。
安裝時（install.ps1／install.sh）會自動跑一次；換了電腦設定或想重測就加 --force 再跑。

做法：拿 範例/火柴人_趕公車 整支片（9 段、約 1640 格）實際輸出。
從 4 個開始（執行緒少於 4 的電腦從執行緒數開始），每次加 2，速度不再進步（比目前最快慢 3% 以上）就停，取最快的。
約需 1～2 分鐘。make_anim.py 選核心數的順序：環境變數 JOBS > project.json 的 "jobs" > 這裡存的值 > 執行緒數 ÷ 3（最多 8）。
"""
import os, re, sys, json, time, shutil, platform, tempfile, pathlib, subprocess
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
SKILL = pathlib.Path(__file__).resolve().parent.parent
CONF = pathlib.Path.home() / ".ai-video-playbook" / "machine.json"


def run(proj, jobs):
    env = dict(os.environ, JOBS=str(jobs)); env.pop("PREVIEW", None)
    t0 = time.time()
    r = subprocess.run([sys.executable, str(SKILL / "工具" / "make_anim.py"), str(proj)], env=env,
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode: raise RuntimeError(r.stderr[-800:] or r.stdout[-800:])
    m = re.search(r"（(\d+) 格／秒）", r.stdout)
    return float(m.group(1)) if m else 0.0, time.time() - t0


def main():
    if CONF.exists() and "--force" not in sys.argv:
        print(f"已經測過：{CONF}（{json.loads(CONF.read_text(encoding='utf-8')).get('jobs')} 個）。要重測加 --force"); return
    threads = os.cpu_count() or 4
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="aivp_bench_"))
    try:
        src = SKILL / "範例" / "火柴人_趕公車"
        for name in ("project.json", "動畫", "語音"):
            (shutil.copytree if (src / name).is_dir() else shutil.copy)(src / name, tmp / name)
        proj = tmp / "project.json"
        print(f"測試輸出速度（{platform.processor() or platform.machine()}，{threads} 執行緒），約 1～2 分鐘…", flush=True)
        # 暖機：第一次開瀏覽器、讀字型比較慢，不算
        subprocess.run([sys.executable, str(SKILL / "工具" / "make_anim.py"), str(proj), "s1"],
                       env=dict(os.environ, PREVIEW="1"), capture_output=True)
        tested, best, j = {}, (0.0, 1), min(4, threads)
        while j <= threads:
            fps, sec = run(proj, j); tested[j] = fps
            print(f"  {j:>2} 個同時：{fps:5.0f} 格／秒（{sec:.0f} 秒）", flush=True)
            if fps > best[0]: best = (fps, j)
            elif fps < best[0] * 0.97: break
            j += 2
        info = {"jobs": best[1], "fps": best[0], "tested": tested, "threads": threads,
                "cpu": platform.processor() or platform.machine(), "date": time.strftime("%Y-%m-%d")}
        CONF.parent.mkdir(parents=True, exist_ok=True)
        CONF.write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"最快：{best[1]} 個同時（{best[0]:.0f} 格／秒）→ 已存到 {CONF}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
