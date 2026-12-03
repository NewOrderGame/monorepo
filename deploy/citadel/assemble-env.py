#!/usr/bin/env python3
"""Write the Citadel env file to stdout. Values stay out of the repo."""

import configparser
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def read_env(path: Path) -> dict:
    found = {}
    for raw in path.read_text().splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        found[key.strip()] = value.strip().strip('"').strip("'")
    return found


def need(source: dict, key: str) -> str:
    value = source.get(key, "")
    if not value:
        sys.exit(f"missing {key}")
    return value


def aws_profile(name: str) -> dict:
    credentials = configparser.ConfigParser()
    credentials.read(Path.home() / ".aws" / "credentials")
    if name not in credentials:
        sys.exit(f"missing aws profile {name}")
    section = credentials[name]
    found = {
        "AWS_ACCESS_KEY_ID": section["aws_access_key_id"],
        "AWS_SECRET_ACCESS_KEY": section["aws_secret_access_key"],
        "AWS_REGION": "eu-central-1",
        "AWS_DEFAULT_REGION": "eu-central-1",
    }
    token = section.get("aws_session_token", "")
    if token:
        found["AWS_SESSION_TOKEN"] = token
    return found


def main() -> None:
    core = read_env(ROOT / "packages/core/environment/.env.development")
    ui = read_env(ROOT / "packages/ui/environment/.env.development")
    lines = {
        "REACT_APP_NOG_CORE_URL": "https://nog.casa.devly.sh",
        "REACT_APP_NOG_USER_POOL_ID": need(ui, "REACT_APP_NOG_USER_POOL_ID"),
        "REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID": need(
            ui, "REACT_APP_NOG_USER_POOL_WEB_CLIENT_ID"
        ),
        "REACT_APP_NOG_USER_POOL_REGION": need(ui, "REACT_APP_NOG_USER_POOL_REGION"),
        "NOG_PORT": "5010",
        "NOG_UI_ORIGIN": "https://nog.casa.devly.sh",
        "NOG_CORE_URL": "http://core:5010",
        "NOG_ENCOUNTER_SERVICE_SECRET": need(core, "NOG_ENCOUNTER_SERVICE_SECRET"),
        "NOG_NPC_SERVICE_SECRET": need(core, "NOG_NPC_SERVICE_SECRET"),
    }
    lines.update(aws_profile(core.get("AWS_PROFILE") or "devlysh"))
    for key, value in lines.items():
        escaped = value.replace("\\", "\\\\").replace("\n", "")
        sys.stdout.write(f"{key}={escaped}\n")


if __name__ == "__main__":
    main()
