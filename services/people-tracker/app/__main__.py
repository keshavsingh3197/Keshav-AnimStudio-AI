"""
Runs the tracker on this computer: `python -m app` (from services/people-tracker). Listens on
127.0.0.1 only, so nothing else on the network can reach it; port TRACKER_PORT (default 5190).
Settings come from the environment, and from a git-ignored `.env` next to this folder for any
variable not already set.
"""
import logging
import os

import uvicorn

from .config import ConfigError, load_settings
from .main import create_app


def load_dotenv(path: str) -> None:
    """KEY=VALUE lines; blank lines and # comments skipped; never overrides the real environment."""
    if not os.path.isfile(path):
        return
    with open(path, encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key, value = key.strip(), value.strip().strip('"').strip("'")
            if key.startswith("TRACKER_") and key not in os.environ:
                os.environ[key] = value


def main() -> None:
    load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"))
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    try:
        settings = load_settings()
    except ConfigError as err:
        raise SystemExit(f"Configuration error: {err}") from None
    port = int(os.environ.get("TRACKER_PORT", "5190"))
    uvicorn.run(create_app(settings), host="127.0.0.1", port=port, log_level="info", timeout_keep_alive=30)


if __name__ == "__main__":
    main()
