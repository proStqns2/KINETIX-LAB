import http.client
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1] / "KinetixFusionConnector"))

from bridge import BridgeServer  # noqa: E402


TOKEN = "test-token-1234567890"


class BridgeServerTest(unittest.TestCase):
    def setUp(self):
        self.snapshot_calls = 0

        def snapshot():
            self.snapshot_calls += 1
            return {"available": True, "documentName": "Atelier"}

        self.server = BridgeServer(snapshot, TOKEN, port=0)
        self.server.start()

    def tearDown(self):
        self.server.stop()

    def request(self, path, token=TOKEN, method="GET"):
        connection = http.client.HTTPConnection("127.0.0.1", self.server.port, timeout=2)
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        connection.request(method, path, headers=headers)
        response = connection.getresponse()
        body = json.loads(response.read().decode("utf-8"))
        connection.close()
        return response.status, body

    def test_health_requires_the_local_token(self):
        self.assertEqual(self.request("/health", token=None), (401, {"error": "unauthorized"}))
        status, body = self.request("/health")
        self.assertEqual(status, 200)
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["prototype"])

    def test_document_returns_only_the_captured_snapshot(self):
        status, body = self.request("/document")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"available": True, "documentName": "Atelier"})
        self.assertEqual(self.snapshot_calls, 1)

    def test_post_is_refused_and_does_not_call_the_snapshot(self):
        status, body = self.request("/document", method="POST")
        self.assertEqual((status, body), (405, {"error": "read_only"}))
        self.assertEqual(self.snapshot_calls, 0)

    def test_unknown_route_is_json_404(self):
        self.assertEqual(self.request("/execute"), (404, {"error": "not_found"}))

    def test_token_is_mandatory(self):
        with self.assertRaises(ValueError):
            BridgeServer(lambda: {}, "", port=0)


if __name__ == "__main__":
    unittest.main()
