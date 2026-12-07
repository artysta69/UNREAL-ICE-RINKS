#!/usr/bin/env python3
"""
Local dev server for 'Whatever Happened To?'
Serves static files and proxies /api/tavily -> https://api.tavily.com/search
(avoids browser CORS blocks while keeping everything zero-dependency).
"""
import html
import json
import os
import re
import ssl
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = 8765
BASE_DIR = os.path.dirname(os.path.abspath(__file__))


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        if self.path not in ("/api/tavily", "/api/serper", "/api/serper-images", "/api/fetch-pages"):
            self.send_error(404, "Not Found")
            return

        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Invalid JSON body"})
            return

        if self.path == "/api/serper":
            self._handle_serper(payload, "https://google.serper.dev/search")
            return
        if self.path == "/api/serper-images":
            self._handle_serper(payload, "https://google.serper.dev/images")
            return
        if self.path == "/api/fetch-pages":
            self._handle_fetch_pages(payload)
            return

        api_key = (payload.get("apiKey") or "").strip()
        query = (payload.get("query") or "").strip()
        max_results = int(payload.get("max_results") or 8)
        search_depth = payload.get("search_depth") or "advanced"

        if not api_key or not query:
            self._send_json(400, {"error": "Missing apiKey or query"})
            return

        req_body = json.dumps({
            "api_key": api_key,
            "query": query,
            "search_depth": search_depth,
            "max_results": max_results,
            "include_answer": "advanced"
        }).encode("utf-8")

        req = urllib.request.Request(
            "https://api.tavily.com/search",
            data=req_body,
            headers={
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "WhateverHappenedToPrototype/1.0"
            },
            method="POST"
        )

        try:
            ctx = ssl.create_default_context()
            with urllib.request.urlopen(req, context=ctx, timeout=25) as resp:
                body = resp.read().decode("utf-8")
                self._send_json(200, json.loads(body))
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            try:
                err_json = json.loads(err_body)
                msg = err_json.get("detail", {}).get("error") if isinstance(err_json.get("detail"), dict) else err_json.get("detail") or err_json.get("error") or err_body
            except Exception:
                msg = err_body or f"Tavily HTTP {e.code}"
            self._send_json(e.code, {"error": str(msg)})
        except Exception as e:
            self._send_json(502, {"error": f"Proxy error reaching Tavily: {e}"})

    def _handle_serper(self, payload, endpoint="https://google.serper.dev/search"):
        api_key = (payload.get("apiKey") or "").strip()
        q = (payload.get("q") or "").strip()
        num = int(payload.get("num") or 10)

        if not api_key or not q:
            self._send_json(400, {"error": "Missing apiKey or q"})
            return

        req_body = json.dumps({"q": q, "num": num}).encode("utf-8")
        req = urllib.request.Request(
            endpoint,
            data=req_body,
            headers={
                "X-API-KEY": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
                "User-Agent": "WhateverHappenedToPrototype/1.0"
            },
            method="POST"
        )

        try:
            ctx = ssl.create_default_context()
            with urllib.request.urlopen(req, context=ctx, timeout=20) as resp:
                body = resp.read().decode("utf-8")
                self._send_json(200, json.loads(body))
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            try:
                err_json = json.loads(err_body)
                msg = err_json.get("message") or err_json.get("error") or err_body
            except Exception:
                msg = err_body or f"Serper HTTP {e.code}"
            self._send_json(e.code, {"error": str(msg)})
        except Exception as e:
            self._send_json(502, {"error": f"Proxy error reaching Serper: {e}"})

    def _extract_readable_text(self, raw_html):
        # Remove scripts, styles, nav, footer, noscript
        cleaned = re.sub(r"<(script|style|noscript|svg|header|footer|nav)\b[^>]*>[\s\S]*?</\1>", " ", raw_html, flags=re.I)
        cleaned = re.sub(r"<[^>]+>", " ", cleaned)
        cleaned = html.unescape(cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned[:2600]

    def _fetch_one_page(self, url):
        if not url or not re.match(r"^https?://", url, re.I):
            return {"url": url, "text": ""}
        # Skip sites that always return login walls or huge binaries
        if re.search(r"\.(pdf|jpg|jpeg|png|gif|zip)(\?|$)", url, re.I):
            return {"url": url, "text": ""}
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-US,en;q=0.9,es;q=0.8"
            }
        )
        try:
            ctx = ssl.create_default_context()
            with urllib.request.urlopen(req, context=ctx, timeout=5) as resp:
                ctype = resp.headers.get("Content-Type", "")
                if "text/html" not in ctype and "text/plain" not in ctype:
                    return {"url": url, "text": ""}
                raw = resp.read(220000).decode("utf-8", errors="ignore")
                return {"url": url, "text": self._extract_readable_text(raw)}
        except Exception:
            return {"url": url, "text": ""}

    def _handle_fetch_pages(self, payload):
        urls = payload.get("urls") or []
        urls = [u for u in urls if isinstance(u, str)][:5]
        if not urls:
            self._send_json(200, {"pages": {}})
            return
        pages = {}
        with ThreadPoolExecutor(max_workers=5) as pool:
            for res in pool.map(self._fetch_one_page, urls):
                if res["text"]:
                    pages[res["url"]] = res["text"]
        self._send_json(200, {"pages": pages})

    def _send_json(self, code, data):
        encoded = json.dumps(data).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("", PORT), AppHandler)
    print(f"Serving Whatever Happened To? on http://localhost:{PORT}", flush=True)
    server.serve_forever()
