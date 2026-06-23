"""
Quantara Marketplace — Python Dev Server
Run: python server.py
Opens: http://localhost:8080
"""

import http.server
import socketserver
import os
import webbrowser
import threading
import json
import random
import time
from datetime import datetime

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# ── Dynamic data (refreshed every 24h) ──────────────────────────────────────

_aum_cache = {"value": None, "ts": 0}

def get_aum():
    """AUM: random $41.8M–$50.3M in $400K steps, cached 24h."""
    now = time.time()
    if _aum_cache["value"] is None or now - _aum_cache["ts"] > 86400:
        min_v, max_v, step = 41_800_000, 50_300_000, 400_000
        steps = (max_v - min_v) // step
        _aum_cache["value"] = min_v + random.randint(0, steps) * step
        _aum_cache["ts"] = now
    return _aum_cache["value"]


# ── Request Handler ──────────────────────────────────────────────────────────

class QuantaraHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def log_message(self, format, *args):
        ts = datetime.now().strftime("%H:%M:%S")
        print(f"  [{ts}] {format % args}")

    def do_GET(self):
        # API endpoint: /api/stats
        if self.path == "/api/stats":
            aum = get_aum()
            payload = {
                "aum": aum,
                "aum_display": f"${aum/1e6:.1f}M",
                "investors": 12884,
                "traders": 28,
                "monthly_return_min": 9.3,
                "monthly_return_max": 13.7,
                "since": "Jul 2024",
            }
            body = json.dumps(payload).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", len(body))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)
            return

        # API endpoint: /api/aum
        if self.path == "/api/aum":
            aum = get_aum()
            body = json.dumps({"aum": aum}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(body)
            return

        # Serve static files
        super().do_GET()

    def end_headers(self):
        # Allow CORS for local dev
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()


# ── Main ─────────────────────────────────────────────────────────────────────

def open_browser():
    time.sleep(0.8)
    webbrowser.open(f"http://localhost:{PORT}")

if __name__ == "__main__":
    print(f"""
  ╔══════════════════════════════════════════╗
  ║   Quantara Marketplace — Dev Server      ║
  ║   http://localhost:{PORT}                   ║
  ╚══════════════════════════════════════════╝
  Serving from: {BASE_DIR}
  Press Ctrl+C to stop.
""")
    threading.Thread(target=open_browser, daemon=True).start()
    with socketserver.TCPServer(("", PORT), QuantaraHandler) as httpd:
        httpd.allow_reuse_address = True
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n  Server stopped.")
