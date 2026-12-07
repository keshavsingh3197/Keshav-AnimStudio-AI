"""
Settings, from environment variables only (no secrets in files). Read once at start-up and
checked there, so a configuration that would leave the service open refuses to start instead of
being noticed later.
"""
from __future__ import annotations

import os
from dataclasses import dataclass

# HS256 needs a key with at least as much entropy as the digest; the .NET API enforces the same.
MIN_SIGNING_KEY_BYTES = 32


class ConfigError(RuntimeError):
    """The service is configured in a way it refuses to run with."""


def _int(name: str, default: int, lo: int, hi: int) -> int:
    raw = os.environ.get(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw)
    except ValueError as exc:
        raise ConfigError(f"{name} must be a whole number.") from exc
    if not lo <= value <= hi:
        raise ConfigError(f"{name} must be between {lo} and {hi}.")
    return value


def _choice(name: str, default: str, allowed: tuple[str, ...]) -> str:
    value = (os.environ.get(name) or default).strip().lower()
    if value not in allowed:
        raise ConfigError(f"{name} must be one of: {', '.join(allowed)}.")
    return value


@dataclass(frozen=True)
class Settings:
    # "jwt": every /track call needs a family SSO token. "local": only for a developer's own
    # machine, accepts callers on this computer without a token; refused when env is production.
    auth_mode: str = "jwt"
    env: str = "production"
    jwt_signing_key: str | None = None
    jwt_issuer: str = "keshavsingh-idp"
    jwt_audience: str = "keshavsingh-apps"
    # Roles allowed to use the tracker; empty means any signed-in family account.
    required_roles: tuple[str, ...] = ()
    allowed_origins: tuple[str, ...] = ("https://studio.keshavsingh.in", "http://localhost:4200")
    model_dir: str = "models"
    temp_dir: str | None = None
    max_upload_mb: int = 200
    max_seconds: int = 180
    max_side: int = 3840
    default_fps: int = 15
    threads: int = 0
    device: str = "auto"
    max_concurrent: int = 1

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


def load_settings() -> Settings:
    auth_mode = _choice("TRACKER_AUTH_MODE", "jwt", ("jwt", "local"))
    env = _choice("TRACKER_ENV", "production", ("production", "development"))
    key = os.environ.get("TRACKER_JWT_SIGNING_KEY") or None
    roles = tuple(r.strip() for r in (os.environ.get("TRACKER_REQUIRED_ROLES") or "").split(",") if r.strip())
    origins_raw = os.environ.get("TRACKER_ALLOWED_ORIGINS")
    origins = (
        tuple(o.strip().rstrip("/") for o in origins_raw.split(",") if o.strip())
        if origins_raw is not None
        else Settings.allowed_origins
    )
    for origin in origins:
        if origin == "*" or not origin.startswith(("https://", "http://localhost", "http://127.0.0.1")):
            raise ConfigError("TRACKER_ALLOWED_ORIGINS must list https origins (or http://localhost for development), never '*'.")

    settings = Settings(
        auth_mode=auth_mode,
        env=env,
        jwt_signing_key=key,
        jwt_issuer=os.environ.get("TRACKER_JWT_ISSUER") or Settings.jwt_issuer,
        jwt_audience=os.environ.get("TRACKER_JWT_AUDIENCE") or Settings.jwt_audience,
        required_roles=roles,
        allowed_origins=origins,
        model_dir=os.environ.get("TRACKER_MODEL_DIR") or Settings.model_dir,
        temp_dir=os.environ.get("TRACKER_TEMP_DIR") or None,
        max_upload_mb=_int("TRACKER_MAX_UPLOAD_MB", 200, 1, 2048),
        max_seconds=_int("TRACKER_MAX_SECONDS", 180, 1, 1800),
        max_side=_int("TRACKER_MAX_SIDE", 3840, 64, 8192),
        default_fps=_int("TRACKER_FPS", 15, 1, 30),
        threads=_int("TRACKER_THREADS", 0, 0, 256),
        device=_choice("TRACKER_DEVICE", "auto", ("auto", "cpu", "cuda")),
        max_concurrent=_int("TRACKER_MAX_CONCURRENT", 1, 1, 16),
    )
    validate(settings)
    return settings


def validate(settings: Settings) -> None:
    """Fails closed on the configurations nobody would notice working."""
    key = settings.jwt_signing_key
    if key is not None and len(key.encode("utf-8")) < MIN_SIGNING_KEY_BYTES:
        raise ConfigError(f"TRACKER_JWT_SIGNING_KEY must be at least {MIN_SIGNING_KEY_BYTES} bytes.")
    if settings.auth_mode == "jwt" and not key:
        raise ConfigError("TRACKER_AUTH_MODE=jwt needs TRACKER_JWT_SIGNING_KEY (the family SSO signing key).")
    if settings.auth_mode == "local" and settings.env == "production":
        raise ConfigError("TRACKER_AUTH_MODE=local is for a developer's own machine; set TRACKER_ENV=development to use it.")
