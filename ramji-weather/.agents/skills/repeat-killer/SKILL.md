---
name: repeat-killer
description: >-
  Deep lexical, DOM, and UI repetition terminator. Detects and eliminates stuttering text strings
  (such as 'wind wind wind' or 'km/h km/h'), removes redundant unit suffixes, fixes polling-induced
  DOM append leaks, eliminates duplicate HTML element IDs, and guarantees strict UI idempotence.
---

# Repeat Killer Protocol: DOM & Lexical Duplication Annihilator

`repeat-killer` is engineered to hunt down and eradicate redundant, stuttering, and duplicated text, units, and DOM elements across user interfaces, data cards, and dynamically populated components.

---

## 🔍 Anatomy of the Signature "wind wind wind" Bug

Repetitive text bugs like `wind wind wind` or unit stutter (`22 kts kts`) typically stem from four distinct engineering defects:

```mermaid
graph TD
    A[Stuttering 'wind wind wind' in UI] --> B1[1. Compound Templating: Label + Value + Unit collision]
    A --> B2[2. Polling Append Leak: innerHTML += instead of =]
    A --> B3[3. Multiple Event Listeners firing in parallel]
    A --> B4[4. Un-keyed Array Loops with duplicate city/station datasets]
```

### 1. Compound Templating Collision
- **The Defect:** When a component hardcodes a descriptor label, and the formatter function also appends the descriptor, and a third helper adds it again:
  ```javascript
  // Defective templating:
  card.innerHTML = `
    <div class="label">Wind</div>
    <div class="val">${getWindString(data)}</div> <!-- returns "15 kts Wind" -->
    <span class="sub">Wind</span>
  `;
  // Result rendered on screen: "Wind 15 kts Wind Wind"
  ```
- **The Remedy:**
  Strict separation of **Metric Name**, **Scalar Numeric Value**, and **Standard SI Unit**:
  ```javascript
  // Correct clean architecture:
  const metric = "Wind Speed";
  const value = Number(data.windSpeed).toFixed(1);
  const unit = "kts";

  card.innerHTML = `
    <div class="text-xs text-slate-400 uppercase font-mono">${metric}</div>
    <div class="text-xl font-bold text-white">${value} <span class="text-xs text-cyan-300 font-normal">${unit}</span></div>
  `;
  ```

### 2. Polling Append Leaks (`innerHTML +=`)
- **The Defect:** When telemetry refreshes on a 30s or 60s timer, code executes `container.innerHTML += ...` or `container.appendChild(newCard)` without clearing the previous state, causing text strings and badges to multiply infinitely.
- **The Remedy:**
  Enforce idempotent DOM updates:
  ```javascript
  // 1. Clear container before re-rendering:
  container.innerHTML = '';

  // 2. Or update existing DOM elements by specific ID without re-creating nodes:
  const el = document.getElementById('windSpeedVal');
  if (el) el.textContent = `${value} ${unit}`;
  ```

### 3. Multiple Event Listener Binding
- **The Defect:** Calling `attachEventListeners()` inside a data fetch loop or tab switcher binds redundant click handlers, triggering duplicate fetch calls and rendering cascades.
- **The Remedy:**
  Bind event listeners once at application initialization (`DOMContentLoaded`), or use event delegation on a static parent container.

### 4. Duplicate City / Station Telemetry Rows
- **The Defect:** Array datasets containing duplicate keys (e.g. two entries for "Chennai Port" or "Mumbai Colaba") render duplicate rows.
- **The Remedy:**
  Deduplicate arrays by unique ID prior to rendering:
  ```javascript
  const uniqueStations = Array.from(
    new Map(stations.map(station => [station.id, station])).values()
  );
  ```

---

## 🧹 Lexical Stutter Scanning Rules

`repeat-killer` applies automated regex patterns to detect and clean text stutters:

### 1. Consecutive Repeated Words (Case-Insensitive)
- **Regex Pattern:** `\b([a-zA-Z]{3,})(?:\s+\1\b)+`
- **Matches:** `wind wind`, `rain rain rain`, `pressure pressure`
- **Replacement:** `$1`

### 2. Redundant Unit Duplication
- **Regex Pattern:** `\b(kts|km/h|hPa|mb|°C|m/s|mm)\s+\1\b`
- **Matches:** `25 kts kts`, `1012 hPa hPa`
- **Replacement:** `$1`

### 3. Metric Name + Unit Collision
- **Regex Pattern:** `(Wind Speed:\s*[\d.]+\s*kts)\s*Wind\b`
- **Matches:** `Wind Speed: 15 kts Wind`
- **Replacement:** `$1`

---

## 🛡️ Automated Verification Checklist

Before clearing any component:
- [ ] Scan full rendered DOM text content for consecutive repeated words.
- [ ] Ensure all input data arrays pass through a `.filter()` or `Set` uniqueness check.
- [ ] Verify that polling timers (`setInterval`) do not duplicate UI nodes across 3 continuous cycles.
- [ ] Check that element IDs across the document are 100% globally unique.
