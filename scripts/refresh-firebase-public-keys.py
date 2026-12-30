#!/usr/bin/env python3
"""Refresh Firebase's public token verification keys; never accepts a token or user data."""
import base64
import datetime as dt
import email.utils
import json
import re
import time
import urllib.request
from pathlib import Path

SOURCE = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
TARGET = Path(__file__).resolve().parent.parent / "cloudflare/firebase-public-keys.mjs"
PREFIX = "// Generated from official Google SecureToken public keys. No user data.\nexport default "
SUFFIX = ";\n"
MAX_AGE = 8 * 3600
REFRESH_MARGIN = 90 * 60

def integer(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_-]+", value):
        raise ValueError("Invalid RSA public integer")
    return int.from_bytes(base64.urlsafe_b64decode(value + "=" * (-len(value) % 4)), "big")

def normalized(payload):
    keys = payload.get("keys") if isinstance(payload, dict) else None
    if not isinstance(keys, list) or not 1 <= len(keys) <= 10:
        raise ValueError("Invalid public key list")
    result = {}
    for k in keys:
        if not isinstance(k, dict) or not set(k) <= {"kid", "kty", "alg", "use", "n", "e"}:
            raise ValueError("Unexpected public key fields")
        kid = k.get("kid")
        if (not isinstance(kid, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", kid)
            or kid in result or k.get("kty") != "RSA" or k.get("alg") != "RS256" or k.get("use") != "sig"):
            raise ValueError("Invalid key metadata")
        n, e = integer(k.get("n")), integer(k.get("e"))
        if not 2048 <= n.bit_length() <= 4096 or not 3 <= e <= 2**32-1 or e % 2 == 0:
            raise ValueError("Invalid RSA public key")
        result[kid] = {"kty": "RSA", "alg": "RS256", "n": k["n"], "e": k["e"], "ext": True, "key_ops": ["verify"]}
    return result

def bundle(payload, headers, now):
    ttl = re.search(r"\bmax-age=(\d+)\b", headers.get("Cache-Control", ""), re.I)
    if not ttl:
        raise ValueError("Missing official cache lifetime")
    ttl = min(int(ttl[1]), MAX_AGE)
    age = max(0, int(headers.get("Age", "0")))
    server_date = email.utils.parsedate_to_datetime(headers["Date"]).timestamp()
    if server_date > now + 60:
        raise ValueError("Future-dated source")
    expires = min(server_date + ttl, now + max(0, ttl - age), now + MAX_AGE)
    if expires < now + 900:
        raise ValueError("Public key response too close to expiry")
    return {"fetchedAt": int(now * 1000), "expiresAt": int(expires * 1000), "keys": normalized(payload)}

def old_bundle(path):
    try:
        s = path.read_text(encoding="utf-8")
        if not s.startswith(PREFIX) or not s.endswith(SUFFIX):
            return None
        return json.loads(s[len(PREFIX):-len(SUFFIX)])
    except (OSError, ValueError):
        return None

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise ValueError("Unexpected public key redirect")

def main():
    opener = urllib.request.build_opener(NoRedirect())
    req = urllib.request.Request(SOURCE, headers={"Accept": "application/json", "User-Agent": "BHH SecureToken public-key refresh"})
    with opener.open(req, timeout=20) as r:
        if r.geturl() != SOURCE or r.status != 200:
            raise ValueError("Unexpected source status")
        raw = r.read(65537)
        if len(raw) > 65536:
            raise ValueError("Public key response too large")
        data = bundle(json.loads(raw), r.headers, time.time())
    old = old_bundle(TARGET)
    if old and old.get("keys") == data["keys"]:
        old_expiry = old.get("expiresAt", 0)
        if old_expiry > data["fetchedAt"] + REFRESH_MARGIN*1000 or data["expiresAt"] <= old_expiry + 60_000:
            print("Official key set unchanged; no deployment needed.")
            return
    tmp = TARGET.with_suffix(".tmp")
    tmp.write_text(PREFIX + json.dumps(data, sort_keys=True, separators=(",", ":")) + SUFFIX, encoding="utf-8")
    tmp.replace(TARGET)
    print("Refreshed official public keys; expires UTC", dt.datetime.fromtimestamp(data["expiresAt"]/1000, dt.timezone.utc).isoformat())

if __name__ == "__main__":
    main()
