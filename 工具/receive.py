"""receive.py <存檔資料夾> [--port 8765]

從瀏覽器頁面把影片／音檔直接存到本機，不經過瀏覽器的「下載」（不會彈出存檔對話框）。
Flow 的影片與語音試聽都是 blob: 網址，curl 抓不到；在頁面裡 fetch 成 Blob，再 POST 到這裡。

啟動後會印出一行 token。頁面端（用瀏覽器自動化的 JS 工具執行）：
  const b = await fetch(document.querySelector('video').currentSrc).then(r => r.blob());
  await fetch('http://127.0.0.1:8765/save?name=1-1.mp4&token=<token>', {method: 'POST', body: b});
回應是 JSON：{"ok": true, "path": ..., "bytes": ...}

安全：只綁 127.0.0.1；每次啟動產生新 token，沒有 token 的請求一律拒絕；
檔名只取最後一段、不能有 .. 或路徑；已存在的檔案不覆寫（回 409），要覆寫加 &overwrite=1。
用完按 Ctrl+C 關掉。

瀏覽器：Chrome 可用（2026-12-03 從 flow.google.com 實測 3 MB 位元組一致）。
Claude 桌面版的內建瀏覽器會擋掉頁面連到 127.0.0.1（ERR_BLOCKED_BY_CLIENT），不能用。
"""
import sys, json, secrets, pathlib, argparse
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ap = argparse.ArgumentParser()
ap.add_argument("out")
ap.add_argument("--port", type=int, default=8765)
ap.add_argument("--token", default=None, help="指定 token（預設每次隨機）")
a = ap.parse_args()
OUT = pathlib.Path(a.out).resolve(); OUT.mkdir(parents=True, exist_ok=True)
TOKEN = a.token or secrets.token_urlsafe(12)
MAX = 2 * 1024**3


class H(BaseHTTPRequestHandler):
    def cors(self):
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin") or "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def reply(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code); self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body))); self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204); self.cors(); self.send_header("Content-Length", "0"); self.end_headers()

    def do_POST(self):
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        n = int(self.headers.get("Content-Length") or 0)
        data = self.rfile.read(n) if 0 < n <= MAX else b""
        if u.path != "/save" or not secrets.compare_digest(q.get("token", ""), TOKEN):
            return self.reply(403, {"ok": False, "error": "token 錯誤"})
        name = q.get("name", "")
        if not name or name != pathlib.PurePath(name).name or name in (".", "..") or any(c in name for c in '\\/:*?"<>|'):
            return self.reply(400, {"ok": False, "error": f"檔名不合法：{name!r}"})
        if not data:
            return self.reply(400, {"ok": False, "error": "沒有內容或超過 2 GB"})
        p = OUT / name
        if p.exists() and q.get("overwrite") != "1":
            return self.reply(409, {"ok": False, "error": f"已存在：{p}（要覆寫加 &overwrite=1）"})
        p.write_bytes(data)
        print(f"[存檔] {p}  {len(data):,} bytes", flush=True)
        self.reply(200, {"ok": True, "path": str(p), "bytes": len(data)})

    def log_message(self, *args):
        pass


print(f"存到：{OUT}")
print(f"網址：http://127.0.0.1:{a.port}/save?name=<檔名>&token={TOKEN}", flush=True)
ThreadingHTTPServer(("127.0.0.1", a.port), H).serve_forever()
