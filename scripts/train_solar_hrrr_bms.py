"""Train 100% free US Public Domain NOAA HRRR 3 km 15-min + NLR SRRL BMS CMP22 LightGBM+CQR model.

Runs on GitHub Actions Linux (fast AWS us-west-2 <-> S3 us-east-1 anonymous byte-range pulls).
Zero Open-Meteo dependency.
"""
from __future__ import annotations

import datetime as dt
import io
import json
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import boto3
from botocore.config import Config
import lightgbm as lgb
import numpy as np
import pandas as pd

import hrrr_solar_common as hc

BMS_KEY = "ml/solar-bms/bms_2025_2026_15m.csv"
HRRR_CACHE_CSV_KEY = "ml/solar-bms/hrrr_t12z_2025_2026_15m.csv"
MODEL_KEY = "ml/solar-bms/model_hrrr_15m.json"
METRICS_KEY = "ml/solar-bms/metrics_hrrr_15m.json"
QUANTILES = (0.1, 0.5, 0.9)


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


def main():
    r2 = _get_r2()
    b2b_bucket = os.environ.get("B2B_R2_BUCKET") or os.environ.get("R2_BUCKET", "weatherspectrum-b2b")

    print(f"Loading BMS 15-min truth from {b2b_bucket}/{BMS_KEY}...")
    body = r2.get_object(Bucket=b2b_bucket, Key=BMS_KEY)["Body"].read()
    bms = pd.read_csv(io.BytesIO(body), parse_dates=["timestamp"])
    print(f"BMS rows: {len(bms)} ({bms['timestamp'].min()} to {bms['timestamp'].max()})")

    # Full 4-season year ending 2026-11-30 (leaves Dec 2026 completely untouched for live scoring).
    start_day = dt.date.fromisoformat(os.environ.get("TRAIN_START", "2025-12-01"))
    end_day = dt.date.fromisoformat(os.environ.get("TRAIN_END", "2026-11-30"))
    days = []
    cur = start_day
    while cur <= end_day:
        days.append(cur)
        cur += dt.timedelta(days=1)

    hrrr = None
    try:
        cached = r2.get_object(Bucket=b2b_bucket, Key=HRRR_CACHE_CSV_KEY)["Body"].read()
        hrrr = pd.read_csv(io.BytesIO(cached), parse_dates=["timestamp"])
        print(f"Reused cached HRRR CSV {b2b_bucket}/{HRRR_CACHE_CSV_KEY}: {len(hrrr)} rows")
    except Exception:
        pass

    if hrrr is None:
        print(f"Fetching HRRR t12z wrfsubh f01..f14 for {len(days)} days ({start_day}..{end_day})...")
        t0 = time.time()
        all_rows = []
        done = 0
        empty_days = 0
        with ThreadPoolExecutor(max_workers=16) as ex:
            futs = {ex.submit(hc.fetch_hrrr_day_t12z, d, range(1, 15), 4): d for d in days}
            for fut in as_completed(futs):
                d = futs[fut]
                done += 1
                try:
                    rows = fut.result()
                    if rows:
                        all_rows.extend(rows)
                    else:
                        empty_days += 1
                except Exception as exc:
                    empty_days += 1
                    print(f"  WARN {d}: {exc}")
                if done % 30 == 0 or done == len(days):
                    print(f"  HRRR progress: {done}/{len(days)} days rows={len(all_rows)} empty={empty_days} elapsed={time.time()-t0:.1f}s", flush=True)

        hrrr = pd.DataFrame(all_rows)
        hrrr["timestamp"] = pd.to_datetime(hrrr["ts"], utc=True)
        hrrr = hrrr.drop(columns=["ts"]).drop_duplicates(subset=["timestamp"]).sort_values("timestamp").reset_index(drop=True)
        csv_buf = hrrr.to_csv(index=False).encode("utf-8")
        r2.put_object(Bucket=b2b_bucket, Key=HRRR_CACHE_CSV_KEY, Body=csv_buf, ContentType="text/csv")
        print(f"Cached HRRR CSV -> {b2b_bucket}/{HRRR_CACHE_CSV_KEY} ({len(csv_buf)} B)")

    joined = hrrr.merge(bms[["timestamp", "actual_ghi", "sr20_ghi"]], on="timestamp", how="inner").dropna(subset=["actual_ghi", "nwp_ghi"])
    print(f"Joined 15-min rows: {len(joined)} ({joined['timestamp'].min()} to {joined['timestamp'].max()})")

    feat = hc.build_features_hrrr(joined)
    day_df = feat[feat["is_daytime"]].copy().reset_index(drop=True)
    split_idx = int(len(day_df) * 0.80)
    tr = day_df.iloc[:split_idx].reset_index(drop=True)
    va = day_df.iloc[split_idx:].reset_index(drop=True)
    print(f"Daytime Train: {tr['timestamp'].min()}..{tr['timestamp'].max()} ({len(tr)} blocks)")
    print(f"Daytime Val:   {va['timestamp'].min()}..{va['timestamp'].max()} ({len(va)} blocks)")

    X_tr = tr[hc.FEATURE_COLS].to_numpy(dtype=float)
    cs_tr = tr["clearsky_ghi"].to_numpy(dtype=float)
    y_res = np.clip(tr["actual_ghi"].to_numpy(dtype=float) / cs_tr, 0.0, 1.2) - (tr["nwp_ghi"].to_numpy(dtype=float) / cs_tr)

    # Unit-safe seasonal split-conformal calibration (every 5th day across train year).
    d_floor = tr["timestamp"].dt.floor("D")
    day_idx = (d_floor - d_floor.min()).dt.days.to_numpy()
    cal_mask = (day_idx % 5) == 0
    if cal_mask.sum() < 20 or (~cal_mask).sum() < 20:
        cal_mask = np.arange(len(tr)) >= int(len(tr) * 0.8)
    X_fit, y_fit = X_tr[~cal_mask], y_res[~cal_mask]
    X_cal, y_cal = X_tr[cal_mask], y_res[cal_mask]
    print(f"Fit rows: {len(X_fit)} | CQR calibration rows: {len(X_cal)}")

    boosters = {}
    for q in QUANTILES:
        ds = lgb.Dataset(X_fit, label=y_fit, feature_name=hc.FEATURE_COLS, free_raw_data=False)
        boosters[f"{q:.1f}"] = lgb.train(
            {
                "objective": "quantile",
                "alpha": q,
                "learning_rate": 0.04,
                "num_leaves": 15,
                "min_child_samples": 60,
                "subsample": 0.8,
                "subsample_freq": 1,
                "colsample_bytree": 0.8,
                "reg_alpha": 1.0,
                "reg_lambda": 2.0,
                "seed": 42,
                "verbose": -1,
            },
            ds,
            num_boost_round=250,
        )

    p10_cal = boosters["0.1"].predict(X_cal)
    p90_cal = boosters["0.9"].predict(X_cal)
    scores = np.maximum(p10_cal - y_cal, y_cal - p90_cal)
    n_cal = len(scores)
    q_level = min((n_cal + 1) * 0.80 / n_cal, 1.0)
    cqr_margin = max(float(np.quantile(scores, q_level)), 0.0)

    # Evaluate on chronological 20% holdout.
    X_va = va[hc.FEATURE_COLS].to_numpy(dtype=float)
    cs_va = va["clearsky_ghi"].to_numpy(dtype=float)
    nwp_va = va["nwp_ghi"].to_numpy(dtype=float)
    y_va = va["actual_ghi"].to_numpy(dtype=float)
    kt = np.stack([boosters[f"{q:.1f}"].predict(X_va) for q in QUANTILES], axis=1) + (nwp_va / cs_va)[:, None]
    kt[:, 0] -= cqr_margin
    kt[:, 2] += cqr_margin
    kt = np.clip(kt, 0.0, 1.2)
    kt.sort(axis=1)
    p10, p50, p90 = (kt[:, 0] * cs_va), (kt[:, 1] * cs_va), (kt[:, 2] * cs_va)

    cap = max(float(np.max(y_va)), 1000.0)
    mean_y = float(np.mean(y_va))
    ml_mae = float(np.mean(np.abs(p50 - y_va)))
    nwp_mae = float(np.mean(np.abs(nwp_va - y_va)))

    metrics = {
        "n": int(len(va)),
        "days": int(va["timestamp"].dt.date.nunique()),
        "cap_wm2": round(cap, 1),
        "mean_actual_wm2": round(mean_y, 1),
        "ml_mae_wm2": round(ml_mae, 2),
        "ml_rmse_wm2": round(float(np.sqrt(np.mean((p50 - y_va) ** 2))), 2),
        "ml_nmae_pct": round(ml_mae / cap * 100.0, 2),
        "ml_mae_over_mean_pct": round(ml_mae / mean_y * 100.0, 2),
        "ml_bias_wm2": round(float(np.mean(p50 - y_va)), 2),
        "ml_hit_50_pct": round(float(np.mean(np.abs(p50 - y_va) <= 50.0) * 100.0), 1),
        "ml_hit_100_pct": round(float(np.mean(np.abs(p50 - y_va) <= 100.0) * 100.0), 1),
        "ml_corr_r": round(float(np.corrcoef(y_va, p50)[0, 1]), 4),
        "coverage_p10_p90_pct": round(float(np.mean((y_va >= p10) & (y_va <= p90)) * 100.0), 2),
        "mean_band_width_wm2": round(float(np.mean(p90 - p10)), 1),
        "nwp_mae_wm2": round(nwp_mae, 2),
        "nwp_rmse_wm2": round(float(np.sqrt(np.mean((nwp_va - y_va) ** 2))), 2),
        "nwp_nmae_pct": round(nwp_mae / cap * 100.0, 2),
        "nwp_mae_over_mean_pct": round(nwp_mae / mean_y * 100.0, 2),
        "nwp_bias_wm2": round(float(np.mean(nwp_va - y_va)), 2),
        "nwp_hit_50_pct": round(float(np.mean(np.abs(nwp_va - y_va) <= 50.0) * 100.0), 1),
        "nwp_hit_100_pct": round(float(np.mean(np.abs(nwp_va - y_va) <= 100.0) * 100.0), 1),
        "nwp_corr_r": round(float(np.corrcoef(y_va, nwp_va)[0, 1]), 4),
        "mae_reduction_vs_nwp_pct": round((nwp_mae - ml_mae) / nwp_mae * 100.0, 2),
        "train_range": f"{tr['timestamp'].min().date()}..{tr['timestamp'].max().date()}",
        "val_range": f"{va['timestamp'].min().date()}..{va['timestamp'].max().date()}",
        "cqr_margin_kt": round(cqr_margin, 5),
        "source": "NOAA HRRR 3 km wrfsubh t12z (17 USC 105) -> NLR SRRL BMS CMP22 (17 USC 105)",
    }

    model = {
        "model_strings": {k: b.model_to_string() for k, b in boosters.items()},
        "cqr_margin_kt": cqr_margin,
        "kt_max": 1.2,
        "quantiles": list(QUANTILES),
        "feature_cols": hc.FEATURE_COLS,
        "altitude_m": hc.ALT_M,
        "lat": hc.LAT,
        "lon": hc.LON,
        "site": "NLR_SRRL_BMS",
        "step_minutes": 15,
        "nwp_source": "NOAA HRRR 3 km wrfsubh t12z f01..f14 (US Public Domain, 17 USC 105)",
        "train_range": metrics["train_range"],
        "val_range": metrics["val_range"],
        "holdout_metrics": metrics,
    }

    model_body = json.dumps(model, separators=(",", ":")).encode("utf-8")
    r2.put_object(Bucket=b2b_bucket, Key=MODEL_KEY, Body=model_body, ContentType="application/json")
    r2.put_object(Bucket=b2b_bucket, Key=METRICS_KEY, Body=json.dumps(metrics, indent=2).encode("utf-8"), ContentType="application/json")
    print(f"\nUploaded {MODEL_KEY} ({len(model_body)} B) + {METRICS_KEY}")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
