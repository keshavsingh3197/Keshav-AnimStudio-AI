import time
from dataclasses import replace

import jwt
import pytest

from app.auth import AuthError, authenticate
from app.config import ConfigError, Settings, load_settings, validate
from conftest import TEST_KEY


def token(key: str = TEST_KEY, alg: str = "HS256", **overrides) -> str:
    claims = {"sub": "user-123", "iss": "keshavsingh-idp", "aud": "keshavsingh-apps",
              "exp": int(time.time()) + 600, "role": "Editor"}
    claims.update(overrides)
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(claims, key, algorithm=alg)


def test_valid_family_token_is_accepted(settings):
    caller = authenticate(settings, f"Bearer {token()}", "203.0.113.5")
    assert caller.subject == "user-123"
    assert caller.roles == ("Editor",)


@pytest.mark.parametrize("bad", [
    {"exp": int(time.time()) - 3600},
    {"iss": "someone-else"},
    {"aud": "another-app"},
    {"sub": None},
    {"exp": None},
])
def test_bad_claims_are_refused(settings, bad):
    with pytest.raises(AuthError) as err:
        authenticate(settings, f"Bearer {token(**bad)}", "203.0.113.5")
    assert err.value.status == 401


def test_wrong_key_and_algorithms_are_refused(settings):
    for value in (
        token(key="another-key-that-is-long-enough-0123456789"),
        token(alg="HS512"),
        jwt.encode({"sub": "x", "iss": "keshavsingh-idp", "aud": "keshavsingh-apps",
                    "exp": int(time.time()) + 60}, None, algorithm="none"),
    ):
        with pytest.raises(AuthError):
            authenticate(settings, f"Bearer {value}", "203.0.113.5")


def test_missing_or_malformed_header_is_refused(settings):
    for header in (None, "", "Basic abc", "Bearer ", "Bearer " + "x" * 9000):
        with pytest.raises(AuthError) as err:
            authenticate(settings, header, "203.0.113.5")
        assert err.value.status == 401


def test_required_roles(settings):
    strict = replace(settings, required_roles=("Admin",))
    with pytest.raises(AuthError) as err:
        authenticate(strict, f"Bearer {token(role='Viewer')}", "203.0.113.5")
    assert err.value.status == 403
    assert authenticate(strict, f"Bearer {token(role=['Viewer', 'Admin'])}", "203.0.113.5").subject == "user-123"


def test_local_mode_only_admits_this_computer():
    local = Settings(auth_mode="local", env="development")
    assert authenticate(local, None, "127.0.0.1").subject == "local"
    assert authenticate(local, None, "::1").subject == "local"
    with pytest.raises(AuthError) as err:
        authenticate(local, None, "192.168.1.20")
    assert err.value.status == 403
    with pytest.raises(AuthError):
        authenticate(local, None, None)


def test_config_fails_closed():
    with pytest.raises(ConfigError):
        validate(Settings(auth_mode="jwt", jwt_signing_key=None))
    with pytest.raises(ConfigError):
        validate(Settings(auth_mode="jwt", jwt_signing_key="too-short"))
    with pytest.raises(ConfigError):
        validate(Settings(auth_mode="local", env="production"))
    validate(Settings(auth_mode="local", env="development"))


def test_load_settings_reads_and_checks_env(monkeypatch):
    monkeypatch.setenv("TRACKER_JWT_SIGNING_KEY", TEST_KEY)
    monkeypatch.setenv("TRACKER_MAX_UPLOAD_MB", "50")
    s = load_settings()
    assert s.max_upload_bytes == 50 * 1024 * 1024
    monkeypatch.setenv("TRACKER_ALLOWED_ORIGINS", "*")
    with pytest.raises(ConfigError):
        load_settings()
    monkeypatch.setenv("TRACKER_ALLOWED_ORIGINS", "https://studio.keshavsingh.in")
    monkeypatch.setenv("TRACKER_FPS", "999")
    with pytest.raises(ConfigError):
        load_settings()
