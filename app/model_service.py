"""Cache a trained model for an unchanged review database."""
from threading import Lock

from app.model import train
from app.repository import DB_PATH, reviews

_lock = Lock()
_version = None
_result = (None, {"status": "insufficient data"})


def current_model():
    global _version, _result
    with _lock:
        version = DB_PATH.stat().st_mtime_ns if DB_PATH.exists() else None
        if _version != version or version is None:
            _result = train(reviews())
            _version = version
        return _result
