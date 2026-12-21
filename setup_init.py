"""Initialize local access or provision another account without seeding medical records."""

import argparse
import json
import os
import re
import secrets

from dotenv import set_key

from backend.config import ROOT_DIR, settings


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--add", metavar="ACCOUNT")
    args = parser.parse_args()
    if args.add and not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", args.add):
        parser.error("Use 1–64 letters, digits, underscores or hyphens.")
    keys = {
        name: secret.get_secret_value() for name, secret in settings.APP_KEYS.items()
    }
    if args.add in keys:
        parser.error("Account already exists.")
    if args.add or not keys:
        if "APP_KEYS" in os.environ:
            parser.error("Manage APP_KEYS in your environment.")
        os.umask(0o077)
        path = ROOT_DIR / ".env"
        keys[args.add or "owner"] = secrets.token_urlsafe(32)
        set_key(path, "APP_KEYS", json.dumps(keys))
        path.chmod(0o600)
        print("Account key saved in .env under APP_KEYS. Restart the server.")


if __name__ == "__main__":
    main()
