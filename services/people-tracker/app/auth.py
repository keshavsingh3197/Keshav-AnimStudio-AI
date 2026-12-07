"""
Who may call /track: a family SSO access token (HS256, issuer keshavsingh-idp, audience
keshavsingh-apps, the shared signing key), validated exactly like the .NET API does. Anything
else is refused; an error never says more than "sign in".
"""
from __future__ import annotations

import ipaddress
import logging
from dataclasses import dataclass

import jwt

from .config import Settings

log = logging.getLogger("tracker.auth")

CLOCK_SKEW_SECONDS = 60


class AuthError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


@dataclass(frozen=True)
class Caller:
    subject: str
    roles: tuple[str, ...]


def _roles(claims: dict) -> tuple[str, ...]:
    raw = claims.get("role", ())
    if isinstance(raw, str):
        return (raw,)
    if isinstance(raw, list):
        return tuple(r for r in raw if isinstance(r, str))
    return ()


def is_loopback(host: str | None) -> bool:
    if not host:
        return False
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def authenticate(settings: Settings, authorization: str | None, client_host: str | None) -> Caller:
    """Returns the caller or raises AuthError (401 / 403). Fails closed on anything unexpected."""
    if settings.auth_mode == "local":
        # Development only (config refuses it in production): the TCP peer, never a header.
        if is_loopback(client_host):
            return Caller(subject="local", roles=("Admin",))
        log.warning("auth.refused reason=not-loopback ip=%s", client_host)
        raise AuthError(403, "forbidden", "This tracker only accepts callers on its own computer.")

    if not authorization or not authorization.startswith("Bearer "):
        log.info("auth.refused reason=no-token ip=%s", client_host)
        raise AuthError(401, "unauthorized", "Sign in to use the people tracker.")
    token = authorization[len("Bearer "):].strip()
    if not token or len(token) > 8192:
        raise AuthError(401, "unauthorized", "Sign in to use the people tracker.")

    try:
        claims = jwt.decode(
            token,
            key=settings.jwt_signing_key,
            algorithms=["HS256"],
            audience=settings.jwt_audience,
            issuer=settings.jwt_issuer,
            leeway=CLOCK_SKEW_SECONDS,
            options={"require": ["exp", "iss", "aud", "sub"], "verify_signature": True},
        )
    except jwt.PyJWTError as exc:
        log.info("auth.refused reason=%s ip=%s", type(exc).__name__, client_host)
        raise AuthError(401, "unauthorized", "Sign in to use the people tracker.") from None

    subject = claims.get("sub")
    if not isinstance(subject, str) or not subject:
        raise AuthError(401, "unauthorized", "Sign in to use the people tracker.")
    roles = _roles(claims)
    if settings.required_roles and not set(roles) & set(settings.required_roles):
        log.warning("authz.refused user=%s ip=%s", subject, client_host)
        raise AuthError(403, "forbidden", "Your account may not use the people tracker.")
    return Caller(subject=subject, roles=roles)
