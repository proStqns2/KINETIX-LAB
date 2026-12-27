"""Transport HTTP local, en lecture seule, pour le prototype KINETIX/Fusion 360.

Le fournisseur d'instantané est appelé dans le thread HTTP, mais il ne doit jamais
appeler l'API Fusion : l'add-in capture son instantané sur le thread principal.
"""

from __future__ import annotations

import hmac
import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Callable, Dict
from urllib.parse import urlsplit

Snapshot = Dict[str, Any]
SnapshotProvider = Callable[[], Snapshot]


class BridgeServer:
    """Serveur de prototype limité à 127.0.0.1 et à deux routes GET en lecture."""

    def __init__(self, snapshot_provider: SnapshotProvider, token: str, port: int = 8765) -> None:
        if len(token) < 16:
            raise ValueError("KINETIX_FUSION_TOKEN doit contenir au moins 16 caractères.")
        if not 0 <= port <= 65535:
            raise ValueError("Le port local doit être compris entre 0 et 65535.")
        self._snapshot_provider = snapshot_provider
        self._token = token
        self._thread = None
        self._server = ThreadingHTTPServer(("127.0.0.1", port), self._make_handler())
        self._server.daemon_threads = True

    @property
    def port(self) -> int:
        return int(self._server.server_address[1])

    def start(self) -> None:
        if self._thread is not None and self._thread.is_alive():
            return
        self._thread = threading.Thread(
            target=self._server.serve_forever,
            name="kinetix-fusion-local",
            daemon=True,
        )
        self._thread.start()

    def stop(self) -> None:
        if self._thread is not None:
            self._server.shutdown()
            self._thread.join(timeout=2)
            self._thread = None
        self._server.server_close()

    def _authorized(self, authorization: str | None) -> bool:
        expected = f"Bearer {self._token}"
        return hmac.compare_digest(authorization or "", expected)

    def _make_handler(self) -> type[BaseHTTPRequestHandler]:
        bridge = self

        class Handler(BaseHTTPRequestHandler):
            server_version = "KinetixFusionPrototype"
            sys_version = ""

            def do_GET(self) -> None:  # noqa: N802 - nom imposé par http.server
                if not bridge._authorized(self.headers.get("Authorization")):
                    self._send_json(401, {"error": "unauthorized"})
                    return
                path = urlsplit(self.path).path
                if path == "/health":
                    self._send_json(
                        200,
                        {"status": "ok", "service": "kinetix-fusion-local", "prototype": True},
                    )
                    return
                if path == "/document":
                    try:
                        snapshot = bridge._snapshot_provider()
                        if not isinstance(snapshot, dict):
                            raise TypeError("L'instantané doit être un objet JSON.")
                        self._send_json(200, snapshot)
                    except Exception as error:  # Le prototype signale l'échec sans le masquer.
                        print(f"KINETIX Fusion snapshot: {error}", file=sys.stderr)
                        self._send_json(500, {"error": "snapshot_unavailable"})
                    return
                self._send_json(404, {"error": "not_found"})

            def do_POST(self) -> None:  # noqa: N802 - nom imposé par http.server
                if not bridge._authorized(self.headers.get("Authorization")):
                    self._send_json(401, {"error": "unauthorized"})
                    return
                self._send_json(405, {"error": "read_only"})

            def _send_json(self, status: int, payload: Snapshot) -> None:
                body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.end_headers()
                self.wfile.write(body)

            def log_message(self, _format: str, *args: Any) -> None:
                # Ne journalise ni l'en-tête Authorization ni le contenu du document.
                return

        return Handler
