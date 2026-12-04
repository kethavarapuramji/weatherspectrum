---
name: data-validator
description: >-
  Meteorological, oceanographic, and geophysical telemetry physical plausibility validator. Enforces
  strict World Meteorological Organization (WMO) physical bounds checking (such as barometric pressure
  strictly clamped between 870 hPa [Typhoon Tip record low] and 1085 hPa [Siberian high record high]),
  detects sensor dropouts, prevents unit scaling errors (Pascals vs hPa, inHg vs mb, m/s vs knots),
  validates dewpoint consistency (Td <= T), and executes a 4-stage automated Quality Control (QC) pipeline.
---

# Data Validator Protocol: Meteorological & Physical Bounds Sentinel

`data-validator` is the scientific accuracy guardrail for Earth, marine, and atmospheric data. It prevents corrupt readings, sensor dropouts, and unit-conversion bugs from polluting user dashboards and calculation models.

---

## 🌍 The "870 vs 1085 hPa" Standard: Scientific Foundations

Barometric pressure at Mean Sea Level (MSL / QNH) is governed by hard thermodynamic boundaries defined by planetary records recognized by the World Meteorological Organization (WMO):

```mermaid
graph LR
    A[Corrupt Telemetry < 870 hPa] -->|REJECT| B(Valid Earth Range: 870 to 1085 hPa)
    C[Corrupt Telemetry > 1085 hPa] -->|REJECT| B
    B -->|Normal Atmosphere| D[980 hPa to 1040 hPa]
```

1. **Lower Bound (870.0 hPa):**
   - **Historical Benchmark:** Typhoon Tip (Western Pacific Ocean, 12 October 1979) established the planetary record minimum central sea-level pressure of **870 hPa** (25.69 inHg).
   - **Validation Rule:** Any sea-level reading $< 870.0\text{ hPa}$ indicates sensor failure, communication dropout, or unreduced high-elevation station pressure ($P_{stn}$).

2. **Upper Bound (1085.0 hPa):**
   - **Historical Benchmark:** Agata, Siberia (31 December 1968) recorded **1085.7 hPa**; Tosontsengel, Mongolia (19 December 2001) recorded **1084.8 hPa** during intense Siberian High anticyclones.
   - **Validation Rule:** Any sea-level reading $> 1085.0\text{ hPa}$ indicates sensor over-voltage, unit multiplication errors, or corrupted payload.

3. **Standard Synoptic Normal:**
   - Standard atmospheric sea-level pressure ($1\text{ atm}$) is **1013.25 hPa**. 99.9% of observed synoptic weather falls between **940 hPa** (severe cyclones) and **1050 hPa** (strong winter highs).

---

## 📊 Comprehensive Physical Plausibility Bounds Table

All incoming raw telemetric streams must be sanitized against these definitive bounds before ingestion or presentation:

| Meteorological / Physical Parameter | Minimum Valid Bound | Maximum Valid Bound | Reference Benchmark / Physical Limit | Action on Out-of-Bounds |
|---|---|---|---|---|
| **Sea-Level Pressure ($P_{msl}$)** | `870.0 hPa` | `1085.0 hPa` | Typhoon Tip (870) & Agata High (1085.7) | Clamp or flag `[CORRUPT_PRESSURE]` |
| **Surface Temperature ($T$)** | `-89.2°C` | `+56.7°C` | Vostok Station (1983) & Death Valley (1913) | Reject reading; fallback to edge cache |
| **Dewpoint ($T_d$)** | `-90.0°C` | `+35.0°C` | Physical constraint: **Must satisfy $T_d \le T$** | If $T_d > T$, cap $T_d = T$ (100% RH) |
| **Relative Humidity ($RH$)** | `0.0%` | `100.0%` | Saturation vapor pressure limit | Clamp to `[0, 100]` |
| **10m Sustained Wind ($U_{10}$)** | `0.0 kts` | `215.0 kts` | Hurricane Patricia (2015) sustained | Flag high-tier gale/cyclone |
| **Peak Wind Gust ($U_{gust}$)** | `0.0 kts` | `253.0 kts` | Barrow Island, Australia (Cyclone Olivia 1996) | Must satisfy $U_{gust} \ge U_{sustained}$ |
| **Significant Wave Height ($H_s$)** | `0.0 m` | `30.0 m` | North Atlantic storm sea state ceiling | Flag extreme maritime hazard |
| **Peak Wave Period ($T_p$)** | `1.0 s` | `30.0 s` | Physical gravity wave dispersion | Default to 8.0s if null |
| **Earthquake Magnitude ($M_w$)** | `0.1` | `10.0` | USGS moment magnitude scale | Discard $<0.1$; Alert if $\ge 6.5$ |
| **Seismic Focal Depth ($d$)** | `0.0 km` | `700.0 km` | Deepest Wadati-Benioff subduction zone | Reject if $>700\text{ km}$ or $<0$ |
| **River Basin Discharge ($Q$)** | `0.0 m³/s` | `300,000 m³/s` | Amazon River peak flood discharge | Non-negative constraint ($Q \ge 0$) |

---

## 🛡️ The 4-Stage Quality Control (QC) Pipeline

```mermaid
graph TD
    RAW[Raw API / Sensor Stream] --> S1[Stage 1: Physical Plausibility Bounds]
    S1 --> S2[Stage 2: Cross-Sensor & METAR Synthesis]
    S2 --> S3[Stage 3: Vertical Geoid & MSL Harmonization]
    S3 --> S4[Stage 4: 3-Sigma Temporal Spike Filter]
    S4 --> CLEAN[Clean, Validated Telemetry]
```

### Stage 1: Physical Plausibility Bounds Checking
- Immediate rejection or clamping of impossible numbers:
  ```javascript
  function sanitizePressure(val) {
    if (val === null || val === undefined || isNaN(val)) return 1013.25;
    const num = Number(val);
    // Detect raw Pascals (e.g. 101325 Pa -> 1013.25 hPa)
    if (num > 50000 && num < 120000) return Number((num / 100).toFixed(1));
    // Detect inHg (e.g. 29.92 inHg -> 1013.2 hPa)
    if (num >= 25.0 && num <= 32.5) return Number((num * 33.8639).toFixed(1));
    // Enforce 870 to 1085 hPa hard boundaries
    if (num < 870.0 || num > 1085.0) {
      console.warn(`[QC Stage 1] Pressure anomaly rejected: ${num} hPa`);
      return 1013.25;
    }
    return Number(num.toFixed(1));
  }
  ```

### Stage 2: Cross-Sensor Synthesis & Unit Verification
- Validate consistency across collocated sensors:
  - If airport METAR reports $32^\circ\text{C}$ and satellite gridded reanalysis reports $14^\circ\text{C}$ for the same coordinate at the same hour, flag a discrepancy delta $> 3.5^\circ\text{C}$ and mark as `[UNSYNCHRONIZED]`.
  - Prevent mixing knots and km/h ($1\text{ knot} \approx 1.852\text{ km/h}$).

### Stage 3: Vertical Geoid & Sea Level Harmonization
- Distinguish between Station Pressure ($P_{stn}$) at elevation $h$ and Sea-Level Pressure ($P_{msl}$):
  $$P_{msl} \approx P_{stn} \cdot \exp\left(\frac{M \cdot g \cdot h}{R \cdot T_{mean}}\right)$$
- Prevent reporting Bangalore or Hyderabad station pressure (~920 hPa due to 900m elevation) as an artificial cyclone center! Always normalize to MSL.

### Stage 4: 3-Sigma Temporal Spike Filter
- A single-station pressure drop exceeding $\Delta P > 4.0\text{ hPa}$ in 10 minutes is physically impossible without a tornadic vortex or blast wave. Discard sudden single-epoch spikes unless confirmed by 2 or more adjacent stations.

---

## 🛡️ Automated Verification Checklist

Before certifying data feeds:
- [ ] Verify that barometric pressure cannot output $< 870\text{ hPa}$ or $> 1085\text{ hPa}$ under any input.
- [ ] Confirm dewpoint never exceeds air temperature ($T_d \le T$).
- [ ] Ensure null/undefined API responses fall back gracefully to historical baseline without rendering `NaN` or `undefined`.
- [ ] Verify that wind gust is never lower than sustained wind speed.
