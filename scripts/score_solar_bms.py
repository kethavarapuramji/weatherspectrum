"""Score 15-min Weather Spectrum Solar ML (LightGBM + CQR) on NOAA HRRR 3 km wrfsubh vs live NLR SRRL BMS CMP22.

100% free US Government Public Domain (17 USC 105) — ZERO Open-Meteo dependency.
External US pyranometer benchmark (Golden, CO) — NOT Indian plant SCADA.
- Caches each day's HRRR t12z f01..f14 extraction in private R2: archive/hrrr-bms/YYYY/MM/DD.json
- Loads HRRR-trained model from private R2: ml/solar-bms/model_hrrr_15m.json
- Publishes public scorecard to <R2_BUCKET>/verification/solar_bms.json
"""
from __future__ import annotations

import csv
import datetime as dt
import io
import json
import os
import time

import boto3
from botocore.config import Config
import lightgbm as lgb
import numpy as np
import pandas as pd
import requests

import hrrr_solar_common as hc

WINDOW_DAYS = 14
MODEL_KEY = "ml/solar-bms/model_hrrr_15m.json"
OUT_KEY = "verification/solar_bms.json"
HRRR_CACHE_PREFIX = "archive/hrrr-bms/"


def _get_r2():
    endpoint = os.environ.get("R2_ENDPOINT") or f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com"
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
        config=Config(retries={"max_attempts": 3, "mode": "standard"}),
    )


def _fetch_bms_15m(begin: dt.date, end_excl: dt.date) -> pd.DataFrame:
    parts = []
    cur = begin
    while cur < end_excl:
        nxt = min(cur + dt.timedelta(days=7), end_excl)
        url = f"https://midcdmz.nlr.gov/apps/data_api.pl?site=BMS&begin={cur:%Y%m%d}&end={nxt:%Y%m%d}"
        for attempt in range(3):
            try:
                r = requests.get(url, timeout=60)
                r.raise_for_status()
                reader = csv.reader(io.StringIO(r.text))
                header = next(reader, None)
                if not header:
                    raise ValueError("Empty BMS CSV")
                i_y = next((i for i, n in enumerate(header) if n.strip() == "Year"), None)
                i_d = next((i for i, n in enumerate(header) if n.strip() == "DOY"), None)
                i_m = next((i for i, n in enumerate(header) if n.strip() == "MST"), None)
                i_c22 = next((i for i, n in enumerate(header) if "Global CMP22 (vent/cor)" in n), None)
                i_sr20 = next((i for i, n in enumerate(header) if "Global SR20 (vent/cor)" in n), None)
                if None in (i_y, i_d, i_m, i_c22):
                    raise ValueError(f"Missing BMS cols {cur}..{nxt}")
                rows = []
                for row in reader:
                    if len(row) <= max(i_y, i_d, i_m, i_c22):
                        continue
                    try:
                        yr, doy, mst = int(float(row[i_y])), int(float(row[i_d])), int(float(row[i_m]))
                        c22 = float(row[i_c22])
                    except ValueError:
                        continue
                    c22 = c22 if c22 > -100 else float("nan")
                    sr20 = float("nan")
                    if i_sr20 is not None and len(row) > i_sr20:
                        try:
                            v = float(row[i_sr20])
                            sr20 = v if v > -100 else float("nan")
                        except ValueError:
                            pass
                    ts = dt.datetime(yr, 1, 1, tzinfo=dt.timezone.utc) + dt.timedelta(days=doy - 1, hours=mst // 100 + 7, minutes=mst % 100)
                    rows.append((ts, c22, sr20))
                if rows:
                    parts.append(pd.DataFrame(rows, columns=["timestamp", "actual_ghi", "sr20_ghi"]))
                break
            except Exception as exc:
                if attempt == 2:
                    print(f"WARN: BMS chunk {cur}..{nxt} failed: {exc}")
                else:
                    time.sleep(2 * (attempt + 1))
        cur = nxt

    if not parts:
        return pd.DataFrame(columns=["timestamp", "actual_ghi", "sr20_ghi"])
    raw = pd.concat(parts, ignore_index=True)
    raw["timestamp"] = pd.to_datetime(raw["timestamp"], utc=True)
    b15 = (
        raw.set_index("timestamp")
        .resample("15min", closed="right", label="right")
        .agg(actual_ghi=("actual_ghi", "mean"), sr20_ghi=("sr20_ghi", "mean"), n_min=("actual_ghi", "count"))
        .reset_index()
    )
    b15 = b15[b15["n_min"] >= 8].dropna(subset=["actual_ghi"]).sort_values("timestamp").reset_index(drop=True)
    b15["actual_ghi"] = b15["actual_ghi"].clip(lower=0.0)
    return b15


def _load_or_fetch_hrrr_day(r2, b2b_bucket: str, day: dt.date) -> list[dict]:
    key = f"{HRRR_CACHE_PREFIX}{day:%Y/%m/%d}.json"
    try:
        raw = r2.get_object(Bucket=b2b_bucket, Key=key)["Body"].read()
        doc = json.loads(raw.decode("utf-8"))
        rows = doc.get("rows", [])
        if rows:
            return rows
    except Exception:
        pass
    rows = hc.fetch_hrrr_day_t12z(day, range(1, 15), workers=6)
    if rows:
        r2.put_object(
            Bucket=b2b_bucket,
            Key=key,
            Body=json.dumps({"cycle": f"{day:%Y%m%d}_12Z", "rows": rows}, separators=(",", ":")).encode("utf-8"),
            ContentType="application/json",
            CacheControl="public, max-age=86400, immutable",
        )
    return rows


def _predict(model: dict | None, feat: pd.DataFrame) -> pd.DataFrame:
    cs = feat["clearsky_ghi"].to_numpy(dtype=float)
    nwp = feat["nwp_ghi"].to_numpy(dtype=float)
    is_day = feat["is_daytime"].to_numpy(dtype=bool)
    if model is None:
        return pd.DataFrame({
            "timestamp": feat["timestamp"].to_numpy(),
            "clearsky_ghi": np.round(cs, 2),
            "nwp_ghi": np.round(nwp, 2),
            "p10_ghi": np.nan,
            "p50_ghi": np.nan,
            "p90_ghi": np.nan,
            "cloud_cover_pct": np.round(feat["cloud_proxy"].to_numpy(dtype=float) * 100.0, 1),
            "is_daytime": is_day,
        })
    X = feat[hc.FEATURE_COLS].to_numpy(dtype=float)
    kt_max = float(model.get("kt_max", 1.2))
    margin = float(model.get("cqr_margin_kt", 0.0))
    raw = [lgb.Booster(model_str=model["model_strings"][f"{q:.1f}"]).predict(X) for q in (0.1, 0.5, 0.9)]
    nwp_kt = np.where(cs > hc.MIN_CLEARSKY_WM2, nwp / np.maximum(cs, 1.0), 0.0)
    kt = np.stack(raw, axis=1) + nwp_kt[:, None]
    kt[:, 0] -= margin
    kt[:, 2] += margin
    kt = np.clip(kt, 0.0, kt_max)
    kt.sort(axis=1)
    irr = np.where(is_day[:, None], kt * cs[:, None], 0.0)
    return pd.DataFrame({
        "timestamp": feat["timestamp"].to_numpy(),
        "clearsky_ghi": np.round(cs, 2),
        "nwp_ghi": np.round(nwp, 2),
        "p10_ghi": np.round(irr[:, 0], 2),
        "p50_ghi": np.round(irr[:, 1], 2),
        "p90_ghi": np.round(irr[:, 2], 2),
        "cloud_cover_pct": np.round(feat["cloud_proxy"].to_numpy(dtype=float) * 100.0, 1),
        "is_daytime": is_day,
    })


def _score_df(df: pd.DataFrame) -> dict:
    d = df[df["is_daytime"]].dropna(subset=["actual_ghi", "nwp_ghi"]).copy()
    if len(d) == 0:
        return {"n": 0}
    y = d["actual_ghi"].to_numpy(dtype=float)
    nwp = d["nwp_ghi"].to_numpy(dtype=float)
    cap = max(float(np.max(y)), 1000.0)
    mean_y = float(np.mean(y))
    nwp_mae = float(np.mean(np.abs(nwp - y)))
    nwp_r = float(np.corrcoef(y, nwp)[0, 1]) if len(y) > 2 and np.std(nwp) > 0 and np.std(y) > 0 else None
    out = {
        "n": int(len(d)),
        "days": int(d["timestamp"].dt.date.nunique()),
        "cap_wm2": round(cap, 1),
        "max_actual_wm2": round(float(np.max(y)), 1),
        "mean_actual_wm2": round(mean_y, 1),
        "nwp": {
            "mae": round(nwp_mae, 2),
            "rmse": round(float(np.sqrt(np.mean((nwp - y) ** 2))), 2),
            "nmae_pct": round(nwp_mae / cap * 100.0, 2),
            "mae_over_mean_pct": round(nwp_mae / mean_y * 100.0, 2) if mean_y > 0 else None,
            "bias": round(float(np.mean(nwp - y)), 2),
            "hit_50_pct": round(float(np.mean(np.abs(nwp - y) <= 50.0) * 100.0), 1),
            "hit_100_pct": round(float(np.mean(np.abs(nwp - y) <= 100.0) * 100.0), 1),
            "corr_r": round(nwp_r, 4) if nwp_r is not None else None,
        },
        "ml": None,
        "mae_reduction_vs_nwp_pct": None,
    }
    dm = d.dropna(subset=["p10_ghi", "p50_ghi", "p90_ghi"])
    if len(dm) > 0:
        ym = dm["actual_ghi"].to_numpy(dtype=float)
        p10 = dm["p10_ghi"].to_numpy(dtype=float)
        p50 = dm["p50_ghi"].to_numpy(dtype=float)
        p90 = dm["p90_ghi"].to_numpy(dtype=float)
        ml_mae = float(np.mean(np.abs(p50 - ym)))
        ml_r = float(np.corrcoef(ym, p50)[0, 1]) if len(ym) > 2 and np.std(p50) > 0 and np.std(ym) > 0 else None
        out["ml"] = {
            "mae": round(ml_mae, 2),
            "rmse": round(float(np.sqrt(np.mean((p50 - ym) ** 2))), 2),
            "nmae_pct": round(ml_mae / cap * 100.0, 2),
            "mae_over_mean_pct": round(ml_mae / mean_y * 100.0, 2) if mean_y > 0 else None,
            "bias": round(float(np.mean(p50 - ym)), 2),
            "hit_50_pct": round(float(np.mean(np.abs(p50 - ym) <= 50.0) * 100.0), 1),
            "hit_100_pct": round(float(np.mean(np.abs(p50 - ym) <= 100.0) * 100.0), 1),
            "corr_r": round(ml_r, 4) if ml_r is not None else None,
            "coverage_p10_p90_pct": round(float(np.mean((ym >= p10) & (ym <= p90)) * 100.0), 2),
            "mean_band_width_wm2": round(float(np.mean(p90 - p10)), 1),
        }
        if nwp_mae > 0:
            out["mae_reduction_vs_nwp_pct"] = round((nwp_mae - ml_mae) / nwp_mae * 100.0, 2)
    return out


def main():
    r2 = _get_r2()
    pub_bucket = os.environ.get("R2_BUCKET", "weatherspectrumradar")
    b2b_bucket = os.environ.get("B2B_R2_BUCKET") or pub_bucket
    now = dt.datetime.now(dt.timezone.utc)

    model = None
    try:
        mraw = r2.get_object(Bucket=b2b_bucket, Key=MODEL_KEY)["Body"].read()
        model = json.loads(mraw.decode("utf-8"))
        print(f"Loaded {MODEL_KEY} (train={model.get('train_range')})")
    except Exception as exc:
        print(f"WARN: {MODEL_KEY} not yet available ({exc}); scoring raw NOAA HRRR 3 km only.")

    begin_date = (now - dt.timedelta(days=WINDOW_DAYS)).date()
    end_excl = now.date()  # yesterday UTC complete
    hrrr_rows: list[dict] = []
    cur = begin_date
    while cur < end_excl:
        hrrr_rows.extend(_load_or_fetch_hrrr_day(r2, b2b_bucket, cur))
        cur += dt.timedelta(days=1)

    if not hrrr_rows:
        print("WARN: zero HRRR wrfsubh rows retrieved; aborting without overwriting solar_bms.json.")
        return

    hrrr_df = pd.DataFrame(hrrr_rows)
    hrrr_df["timestamp"] = pd.to_datetime(hrrr_df["ts"], utc=True)
    hrrr_df = hrrr_df.drop(columns=["ts"])
    feat = hc.build_features_hrrr(hrrr_df)
    preds = _predict(model, feat)

    bms = _fetch_bms_15m(begin_date, end_excl)
    if bms.empty:
        print("WARN: empty BMS observation pull; aborting without overwriting solar_bms.json.")
        return

    joined = preds.merge(bms, on="timestamp", how="inner").sort_values("timestamp")
    score_14d = _score_df(joined)

    day_s = joined[joined["is_daytime"]].dropna(subset=["actual_ghi", "sr20_ghi"])
    sensor_health = {"n": int(len(day_s)), "cmp22_vs_sr20_mae_wm2": None, "cmp22_vs_sr20_bias_wm2": None}
    if len(day_s) > 0:
        diff = day_s["sr20_ghi"].to_numpy(float) - day_s["actual_ghi"].to_numpy(float)
        sensor_health["cmp22_vs_sr20_mae_wm2"] = round(float(np.mean(np.abs(diff))), 2)
        sensor_health["cmp22_vs_sr20_bias_wm2"] = round(float(np.mean(diff)), 2)

    daily = []
    day_j = joined[joined["is_daytime"]].dropna(subset=["actual_ghi"]).copy()
    day_j["date"] = day_j["timestamp"].dt.strftime("%Y-%m-%d")
    for dstr, g in day_j.groupby("date"):
        s = _score_df(g)
        if s.get("n", 0) > 0:
            daily.append({
                "date": dstr,
                "n": s["n"],
                "actual_mean": s["mean_actual_wm2"],
                "actual_max": s["max_actual_wm2"],
                "ml_mae": s["ml"]["mae"] if s["ml"] else None,
                "nwp_mae": s["nwp"]["mae"],
                "coverage_pct": s["ml"]["coverage_p10_p90_pct"] if s["ml"] else None,
                "cloud_mean_pct": round(float(g["cloud_cover_pct"].mean()), 1),
            })

    sample_rows = []
    if not day_j.empty:
        latest_day = day_j["date"].iloc[-1]
        sub = day_j[day_j["date"] == latest_day]
        if len(sub) > 16:
            mid = len(sub) // 2
            sub = sub.iloc[max(0, mid - 8): mid + 8]
        for r in sub.itertuples(index=False):
            sample_rows.append({
                "ts": pd.Timestamp(r.timestamp).isoformat(),
                "actual_ghi": round(float(r.actual_ghi), 1),
                "nwp_ghi": round(float(r.nwp_ghi), 1),
                "p10_ghi": round(float(r.p10_ghi), 1) if pd.notna(r.p10_ghi) else None,
                "p50_ghi": round(float(r.p50_ghi), 1) if pd.notna(r.p50_ghi) else None,
                "p90_ghi": round(float(r.p90_ghi), 1) if pd.notna(r.p90_ghi) else None,
                "cloud_pct": round(float(r.cloud_cover_pct), 0),
            })

    payload = {
        "schemaVersion": "2.0",
        "generatedAt": now.isoformat(),
        "isIndianPlantScada": False,
        "nwpProvider": "NOAA HRRR 3 km Sub-Hourly (wrfsubh, t12z f01-f14)",
        "nwpLicense": "US Government Public Domain (17 USC 105)",
        "station": {
            "id": "NLR_SRRL_BMS",
            "name": "NLR (formerly NREL) SRRL Baseline Measurement System",
            "location": "Golden, Colorado, USA",
            "lat": hc.LAT,
            "lon": hc.LON,
            "elevationM": hc.ALT_M,
            "primarySensor": "Global CMP22 (vent/cor) thermopile pyranometer",
            "license": "US Government Public Domain (17 USC 105)",
        },
        "model": {
            "type": "LightGBM quantile (P10/P50/P90) + split-conformal CQR",
            "ready": model is not None,
            "trainRange": model.get("train_range", "") if model else "",
            "valRange": model.get("val_range", "") if model else "",
            "cqrMarginKt": round(float(model.get("cqr_margin_kt", 0.0)), 5) if model else None,
            "altitudeM": hc.ALT_M,
            "stepMinutes": 15,
            "holdoutMetrics": model.get("holdout_metrics") if model else None,
        },
        "sensorHealth": sensor_health,
        "hrrr14d": score_14d,
        "daily14d": daily,
        "sampleLatestDay": sample_rows,
        "attribution": "NOAA HRRR 3 km Sub-Hourly (US Public Domain, 17 USC 105) · NLR (formerly NREL) SRRL BMS, Golden CO (US Public Domain) — External US pyranometer benchmark, NOT Indian plant SCADA.",
    }

    body = json.dumps(payload, separators=(",", ":")).encode("utf-8")
    r2.put_object(
        Bucket=pub_bucket,
        Key=OUT_KEY,
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=1800, s-maxage=3600",
    )
    daily_key = f"archive/verification/solar_bms/{now:%Y/%m/%d}.json"
    r2.put_object(
        Bucket=b2b_bucket,
        Key=daily_key,
        Body=body,
        ContentType="application/json",
        CacheControl="public, max-age=86400, immutable",
    )
    ml_mae = score_14d["ml"]["mae"] if score_14d.get("ml") else None
    cov = score_14d["ml"]["coverage_p10_p90_pct"] if score_14d.get("ml") else None
    print(
        f"Uploaded {OUT_KEY} ({len(body)} B) | "
        f"hrrr14d n={score_14d.get('n', 0)} HRRR_MAE={score_14d.get('nwp', {}).get('mae')} "
        f"ML_MAE={ml_mae} cov={cov}%"
    )


if __name__ == "__main__":
    main()
