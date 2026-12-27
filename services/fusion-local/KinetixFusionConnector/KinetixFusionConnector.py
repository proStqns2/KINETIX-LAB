"""Point d'entrée de l'add-in Fusion 360 — PROTOTYPE NON VALIDÉ.

Ce fichier ne doit être exécuté que par Fusion 360 sur le poste local. Il ne fait
partie ni du build Next.js ni du déploiement Vercel.
"""

import os

import adsk

from .bridge import BridgeServer

_bridge = None


def _show_error(message: str) -> None:
    adsk.core.Application.get().userInterface.messageBox(message)


def _capture_snapshot():
    """Appelé uniquement depuis run(), donc sur le thread principal de Fusion."""
    product = adsk.core.Application.get().activeProduct
    if product is None:
        return {"available": False, "documentName": ""}
    return {"available": True, "documentName": str(getattr(product, "name", "") or "")}


def run(context) -> None:
    global _bridge
    if _bridge is not None:
        return
    try:
        token = os.environ.get("KINETIX_FUSION_TOKEN", "")
        port = int(os.environ.get("KINETIX_FUSION_PORT", "8765"))
        # Capture sur le thread principal ; le lambda ne rappelle jamais adsk.
        snapshot = _capture_snapshot()
        bridge = BridgeServer(lambda: snapshot, token, port)
        bridge.start()
        _bridge = bridge
    except Exception as error:
        _bridge = None
        _show_error(f"KINETIX Fusion Connector (prototype) : {error}")


def stop(context) -> None:
    global _bridge
    if _bridge is not None:
        _bridge.stop()
        _bridge = None
