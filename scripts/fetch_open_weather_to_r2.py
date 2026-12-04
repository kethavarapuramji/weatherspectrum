"""Fetch free, commercial-safe open weather data (NOAA/JTWC) and upload to Cloudflare R2."""
import json
import os
import urllib.request
from datetime import datetime, timezone

SOURCES = {
    "nhc_storms": "https://www.nhc.noaa.gov/CurrentStorms.json",
}


def fetch_json(url: str, timeout: int = 15) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "WeatherSpectrum/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def upload_to_r2(key: str, payload: dict) -> None:
    import boto3

    endpoint = os.environ["R2_ENDPOINT"]
    bucket = os.environ["R2_BUCKET"]
    s3 = boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
    )
    s3.put_object(
        Bucket=bucket,
        Key=key,
        Body=json.dumps(payload, separators=(",", ":")).encode("utf-8"),
        ContentType="application/json",
        CacheControl="public, max-age=300",
    )


def main() -> None:
    feed = {
        "updated_utc": datetime.now(timezone.utc).isoformat(),
        "license": "Public Domain (NOAA / JTWC)",
        "storms": {},
    }
    try:
        feed["storms"] = fetch_json(SOURCES["nhc_storms"])
    except Exception as exc:
        print(f"Warning: storm feed fetch failed: {exc}")

    if os.environ.get("R2_ENDPOINT") and os.environ.get("R2_BUCKET"):
        upload_to_r2("data/weather_feed.json", feed)
        print("Uploaded data/weather_feed.json to R2.")
    else:
        print("R2 env vars not set; dry-run output:", json.dumps(feed)[:200])


if __name__ == "__main__":
    main()
