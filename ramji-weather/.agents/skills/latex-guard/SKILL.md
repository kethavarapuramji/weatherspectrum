---
name: latex-guard
description: >-
  Specialized KaTeX, MathJax, and LaTeX mathematical typesetting guardian and auto-healer. Eliminates
  unrendered raw math syntax bugs (such as $$RI$$ or $H_s$ displaying as plain text), fixes inline vs
  display delimiter collisions, resolves dollar-sign currency conflicts, ensures proper CDN loading with
  SRI hashes, and provides automatic re-rendering hooks for dynamically injected DOM elements.
---

# LaTeX Guard Protocol: KaTeX & Math Syntax Auto-Healer

`latex-guard` specializes in eliminating mathematical typesetting bugs across static HTML pages, dynamic single-page applications, weather journal articles, and meteorological methodology guides.

---

## 🔬 Anatomy of the Signature "$$RI$$" Bug

When raw mathematical markers like `$$RI$$` (representing the Richardson Number $Ri$ or Rapid Intensification index $RI$), `$$H_s$$`, or `$$\tau_w$$` appear as unrendered text on screen, it is caused by one of five root failures:

```mermaid
graph TD
    A[Raw '$$RI$$' Visible on Screen] --> B1[1. Delimiter Mismatch: Display $$ in Inline Paragraph]
    A --> B2[2. Dynamic DOM Insertion: innerHTML without re-render hook]
    A --> B3[3. Currency Dollar Collision: $50...$RI...$ breaks math tokenizer]
    A --> B4[4. Missing or Asynchronous KaTeX CDN scripts]
    A --> B5[5. Unescaped backslashes in JS template literals]
```

### 1. Inline vs. Display Delimiter Misconfiguration
- **The Defect:** Putting `$$RI$$` inside a `<p>` tag when KaTeX auto-render is configured only to treat `$$` as display math (centered block), or only `$ ... $` for inline math.
- **The Remedy:**
  - For inline variables, use single dollar signs: `$Ri$` or `$RI$`.
  - In KaTeX auto-render options, configure explicit support for both:
    ```javascript
    renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
        { left: '\\(', right: '\\)', display: false },
        { left: '\\[', right: '\\]', display: true }
      ],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
      throwOnError: false
    });
    ```

### 2. Dynamic DOM Injection Without Re-Render Hook
- **The Defect:** When an article, meteorological dossier, or modal is opened via JavaScript (`modalBody.innerHTML = article.content`), KaTeX's initial page-load pass does not process the newly inserted elements.
- **The Remedy:**
  Always call `renderMathInElement` immediately following any dynamic DOM update:
  ```javascript
  function displayArticle(article) {
    const container = document.getElementById('articleContent');
    container.innerHTML = article.htmlContent;
    if (window.renderMathInElement) {
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false }
        ],
        throwOnError: false
      });
    }
  }
  ```

### 3. Currency Dollar Sign ($) Collisions
- **The Defect:** Mentions of commercial figures (e.g. `Damage estimated at $50 million, while $RI$ is 1.2`) cause the parser to treat everything between the currency dollar and the math dollar as LaTeX code, corrupting both.
- **The Remedy:**
  - Escape currency dollars: `&#36;50 million` or `\$50 million`.
  - Or use currency codes: `USD 50M` or `₹50 Crores`.

### 4. KaTeX CDN Loading Order & Script Deficiencies
- **The Defect:** KaTeX scripts loaded with `defer` without an `onload` trigger, or missing the `auto-render.min.js` extension.
- **The Remedy:**
  Ensure the `<head>` contains all three required tags in exact order:
  ```html
  <!-- 1. KaTeX CSS -->
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css" crossorigin="anonymous">

  <!-- 2. KaTeX Core JS -->
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js" crossorigin="anonymous"></script>

  <!-- 3. KaTeX Auto-Render Extension with DOMContentLoaded / onload trigger -->
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js" crossorigin="anonymous"
          onload="renderMathInElement(document.body, {delimiters: [{left: '$$', right: '$$', display: true}, {left: '$', right: '$', display: false}], throwOnError: false});"></script>
  ```

### 5. Escaping Backslashes in JavaScript Strings
- **The Defect:** When writing LaTeX formulas in JavaScript template literals or JSON files, single backslashes get consumed as JS escape characters:
  - Wrong: `$$\tau_w = \rho U_{10}^2$$` (becomes `$$\tau_w = ho U_{10}^2$$` because `\r` is interpreted as carriage return).
  - Correct: `$$\\tau_w = \\rho U_{10}^2$$` (double backslash preserves LaTeX command).

---

## 🛡️ Automated Verification Checklist

Before clearing any page with mathematical formulas:
- [ ] Scan for any raw `$$` or `$` remaining visible in rendered text.
- [ ] Verify that every math formula is wrapped in a `<span class="katex">` DOM node.
- [ ] Check browser console for KaTeX parse errors (`KaTeX parse error: ...`).
- [ ] Test dynamic modals and article readers by opening each and verifying math parses.
- [ ] Verify that math fonts (`KaTeX_Main`, `KaTeX_Math`, `KaTeX_Size1`) load with HTTP 200 without CSP blocking.
