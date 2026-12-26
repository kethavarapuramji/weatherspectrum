"""Admin CLI for Weather Spectrum B2B API keys in Cloudflare D1 (weatherspectrum-auth).

Requires:
  - Authenticated `wrangler` CLI in this environment
  - AUTH_PEPPER environment variable matching the Cloudflare Pages secret (for `issue`)
"""
import argparse
import datetime
import hashlib
import os
import secrets
import subprocess
import sys

DB_NAME = "weatherspectrum-auth"


def _sql_str(value: str | None) -> str:
    if value is None:
        return "NULL"
    return "'" + value.replace("'", "''") + "'"


def _run_d1(sql: str):
    cmd = ["npx", "wrangler", "d1", "execute", DB_NAME, "--remote", "--command", sql]
    res = subprocess.run(cmd, check=False, shell=(os.name == "nt"))
    if res.returncode != 0:
        sys.exit(res.returncode)


def _hash_secret(pepper: str, secret: str) -> str:
    return hashlib.sha256(f"{pepper}:{secret}".encode("utf-8")).hexdigest()


def cmd_issue(args):
    pepper = os.environ.get("AUTH_PEPPER", "")
    if len(pepper) < 16:
        print("Error: set AUTH_PEPPER (>= 16 chars) matching your Cloudflare Pages secret before issuing keys.", file=sys.stderr)
        sys.exit(2)
    key_id = f"ws_live_{secrets.token_hex(4)}"
    secret = secrets.token_urlsafe(32)
    secret_hash = _hash_secret(pepper, secret)
    created_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    expires_at = None
    if args.days and args.days > 0:
        expires_at = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=args.days)).isoformat()
    sql = (
        "INSERT INTO api_keys (key_id, secret_hash, org_name, tier, status, daily_quota, expires_at, created_at) "
        f"VALUES ({_sql_str(key_id)}, {_sql_str(secret_hash)}, {_sql_str(args.org)}, {_sql_str(args.tier)}, "
        f"'active', {int(args.quota)}, {_sql_str(expires_at)}, {_sql_str(created_at)});"
    )
    _run_d1(sql)
    print("\nAPI key created (shown ONCE — store securely and send via private channel):")
    print(f"  Org:         {args.org}")
    print(f"  Key ID:      {key_id}")
    print(f"  Tier:        {args.tier}")
    print(f"  Daily quota: {int(args.quota)}")
    print(f"  Expires UTC: {expires_at or 'never'}")
    print(f"  API Key:     {key_id}_{secret}")


def cmd_revoke(args):
    sql = f"UPDATE api_keys SET status = 'revoked' WHERE key_id = {_sql_str(args.key_id)};"
    _run_d1(sql)
    print(f"Revoked {args.key_id}")


def cmd_list(_args):
    _run_d1("SELECT key_id, org_name, tier, status, daily_quota, expires_at, created_at, last_used_at FROM api_keys ORDER BY created_at DESC;")


def cmd_usage(args):
    if args.key_id:
        sql = (
            "SELECT u.day_utc, u.key_id, k.org_name, u.requests, k.daily_quota "
            "FROM usage_daily u LEFT JOIN api_keys k ON k.key_id = u.key_id "
            f"WHERE u.key_id = {_sql_str(args.key_id)} ORDER BY u.day_utc DESC LIMIT 90;"
        )
    else:
        sql = (
            "SELECT u.day_utc, u.key_id, k.org_name, u.requests, k.daily_quota "
            "FROM usage_daily u LEFT JOIN api_keys k ON k.key_id = u.key_id "
            "ORDER BY u.day_utc DESC, u.requests DESC LIMIT 200;"
        )
    _run_d1(sql)


def main():
    parser = argparse.ArgumentParser(description="Manage Weather Spectrum B2B API keys in D1.")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_issue = sub.add_parser("issue", help="Issue a new hashed B2B API key")
    p_issue.add_argument("--org", required=True, help="Customer organization name")
    p_issue.add_argument("--tier", default="pilot", help="Tier label (e.g. pilot, pro, enterprise)")
    p_issue.add_argument("--quota", type=int, default=1000, help="Daily request quota")
    p_issue.add_argument("--days", type=int, default=30, help="Expiry in days (0 = never)")
    p_issue.set_defaults(func=cmd_issue)

    p_revoke = sub.add_parser("revoke", help="Immediately revoke an existing key_id")
    p_revoke.add_argument("key_id", help="Public key_id prefix (e.g. ws_live_a1b2c3d4)")
    p_revoke.set_defaults(func=cmd_revoke)

    p_list = sub.add_parser("list", help="List all API keys (metadata only, no secrets)")
    p_list.set_defaults(func=cmd_list)

    p_usage = sub.add_parser("usage", help="Show daily request counts per API key")
    p_usage.add_argument("--key-id", default="", help="Optional key_id filter")
    p_usage.set_defaults(func=cmd_usage)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
