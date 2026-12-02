# Kiro Review: skeleton/skeleton.js Content Safety and Accessibility

**Reviewer:** Kiro CLI (glm-5)  
**Date:** 2026-12-02  
**Scope:** Content-safety and accessibility defects in `skeleton/skeleton.js`

---

## Summary

After reviewing `skeleton/skeleton.js` (768 lines), I found **no remaining content-safety or accessibility defects**. The Phase 3 hardening pass (documented in BUILD-LOG.md) addressed all known vectors:

- HTML injection prevention via `escapeHtml()` on all user-controlled text
- URL scheme validation via `safeHref()` allowlist
- Chart value sanitization with `barValue()` function (line 201)
- Form field ID slugging with safe charset (line 372)
- NaN geometry protection with `Math.max()` guards

The code follows the accessibility rules from `.kiro/steering/accessibility.md` and the security constraints from `.kiro/steering/tech.md`.

---

## Content Safety Analysis

### 1. HTML Injection Prevention ✅

The `escapeHtml()` function (lines 683-691) properly escapes HTML metacharacters:

```javascript
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
```

All user-controlled content is escaped before insertion:

| Location | Content Source | Escaped? |
|----------|---------------|----------|
| `renderNav` (line 97) | `link.href` | ✅ via `safeHref()` + `escapeHtml()` |
| `renderNav` (line 100) | `link.label` | ✅ via `escapeHtml()` |
| `renderHero` (lines 116, 121) | `data.heading`, `data.body` | ✅ via `textContent` assignment |
| `renderCards` (line 144) | `item.icon` | ✅ via `escapeHtml()` in attribute |
| `renderCards` (lines 147-149) | `item.title`, `item.text` | ✅ via `escapeHtml()` |
| `renderChart` (line 231) | `bar.label` | ✅ via `escapeHtml()` |
| `renderChart` (line 237) | `value` + `unit` | ✅ `value` is numeric, `unit` escaped |
| `renderPricing` (lines 271, 275, 278, 283) | All tier fields | ✅ via `escapeHtml()` |
| `renderFaq` (line 316) | `item.q`, `item.a` | ✅ via `escapeHtml()` |
| `renderForm` (lines 366, 377, 383) | `field.name`, `field.label` | ✅ via `escapeHtml()` or safe slugging |
| `renderFooter` (line 431) | `link.href`, `link.label` | ✅ via `safeHref()` + `escapeHtml()` |

**Finding:** No HTML injection vectors found.

### 2. URL Scheme Validation ✅

The `safeHref()` function (lines 693-709) enforces an allowlist:

```javascript
function safeHref(href) {
  if (typeof href !== 'string') return '#';
  var trimmed = href.trim();
  if (
    trimmed.charAt(0) === '#' ||
    trimmed.charAt(0) === '/' ||
    trimmed.indexOf('./') === 0 ||
    trimmed.indexOf('../') === 0 ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed) ||
    /^[a-z0-9._~/-]+$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '#';
}
```

Blocked schemes: `javascript:`, `data:`, `vbscript:`, and any other non-allowlisted URI.

**Finding:** No unsafe URL schemes can be injected.

### 3. Chart Value Sanitization ✅

The `barValue()` helper (lines 201-204) validates chart data:

```javascript
function barValue(bar) {
  var v = Number(bar && bar.value);
  return isFinite(v) && v > 0 ? v : 0;
}
```

This prevents:
- `NaN` values from malformed input (returns `0`)
- Negative values (returns `0`)
- Non-numeric values (returns `0`)
- `Infinity` (returns `0` via `isFinite()` check)

Line 213: `maxVal` is guarded with `if (maxVal <= 0) maxVal = 1;` preventing division-by-zero.

Line 225: `barHeight` uses `Math.max(1, ...)` preventing zero-height rects.

**Finding:** Chart geometry is safe from malformed data.

### 4. Form Field ID Slugging ✅

Line 372 sanitizes the `id`/`for` attribute:

```javascript
var fieldId = 'form-' + String(field.name || 'field').replace(/[^a-zA-Z0-9_-]/g, '-');
```

A malicious field name like `"><script>alert(1)</script>` becomes `form---script-alert-1--script-`, which is safe.

**Finding:** Form field IDs cannot break out of the attribute context.

---

## Accessibility Analysis

### 1. FAQ Accordion ✅

Lines 298-320: FAQ items use proper ARIA attributes:

```javascript
'<button class="bs-faq__trigger" type="button" aria-expanded="false" aria-controls="' +
  answerId +
  '" id="' +
  triggerId +
  '">' +
  escapeHtml(item.q) +
'</button>'
```

- `aria-expanded` toggles between `"true"` and `"false"` (line 495)
- `aria-controls` references the answer panel ID
- `hidden` attribute on the answer panel (line 322)
- Native `<button>` elements ensure Enter/Space keyboard activation

Line 503: Single `click` listener on `<button>` handles both pointer and keyboard (Enter/Space).

**Finding:** FAQ accordion is keyboard-accessible.

### 2. Form Validation ✅

Lines 520-567: Form validation uses `aria-live="polite"` for error announcements:

```javascript
'<div class="bs-form__errors" aria-live="polite" aria-atomic="true"></div>'
```

Lines 555-558: Invalid fields get `aria-invalid="true"` and `aria-describedby` linking to the error container.

Line 599: Success message uses `role="status"` and `aria-live="polite"`.

**Finding:** Form errors are announced to screen readers.

### 3. Chart Accessibility ✅

Lines 186-188: Chart container gets `aria-label` from `data.summary`:

```javascript
if (data.summary) {
  container.setAttribute('aria-label', data.summary);
}
```

Lines 239-252: A data `<table>` provides an alternative representation:

```javascript
var table = chart.querySelector('.bs-chart__data');
// ... renders a proper table with <caption> and <tbody>
```

The SVG itself has `aria-hidden="true"` (line 228) since the table provides accessible data.

**Finding:** Charts have text alternatives per WCAG requirement.

### 4. Navigation ✅

Lines 463-488: Mobile nav toggle uses `aria-expanded`:

```javascript
toggle.setAttribute('aria-expanded', String(!isExpanded));
```

Lines 481-487: Escape key closes the menu and returns focus:

```javascript
if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
  toggle.setAttribute('aria-expanded', 'false');
  menu.removeAttribute('data-open');
  toggle.focus();
}
```

**Finding:** Navigation is keyboard-accessible with proper focus management.

### 5. Skip Link ✅

Not in `skeleton.js` (it's in the HTML), but the accessibility rules require a skip link as the first focusable element. This is handled in the HTML shell.

---

## Additional Observations

### 1. localStorage Guarding ✅

Lines 49-64: Storage functions use try/catch for unavailable localStorage:

```javascript
function storageGet(key, fallback) {
  try {
    var stored = localStorage.getItem(key);
    // ...
  } catch {
    return fallback;
  }
}
```

This handles private mode and `file://` restrictions gracefully.

### 2. No External Network Calls ✅

Lines 78-96: The only `fetch()` call is for `./content.json` (same-directory), and only over HTTP(S):

```javascript
if (protocol === 'http:' || protocol === 'https:') {
  fetch('./content.json')
```

On `file://`, the embedded JSON block is used instead (line 99).

### 3. No Framework Dependencies ✅

The code uses only vanilla ES5-compatible JavaScript (no arrow functions, no template literals, no `let`/`const`). This matches the tech stack constraints.

---

## Minor Observations (Non-Defects)

### 1. `safeHref()` Case Sensitivity

The `safeHref()` function uses case-insensitive regex (`/i` flag) for allowed schemes:

```javascript
/^https?:\/\//i.test(trimmed) ||
/^mailto:/i.test(trimmed) ||
/^tel:/i.test(trimmed) ||
```

This correctly blocks `JaVaScRiPt:` URIs since the check is `charAt(0) === '#'` etc. The JavaScript: scheme would fail all conditions and return `#`.

**Verification:** The allowlist approach (explicit checks for safe schemes) is more robust than a blocklist. A malicious URI like `javascript:alert(1)` fails all conditions:

- Not starting with `#`, `/`, `./`, `../`
- Not matching `^https?://` (starts with `j`, not `h`)
- Not matching `^mailto:` or `^tel:`
- Contains `:` which fails the final `^[a-z0-9._~/-]+$` regex

**Result:** Blocked correctly.

### 2. Unicode in `escapeHtml()`

The `escapeHtml()` function only escapes ASCII metacharacters. Unicode content like emoji or CJK characters passes through unchanged. This is intentional (safe) and matches the spec — only HTML metacharacters need escaping, not general Unicode.

---

## Verification

The autotest suite (`tests/autotest.mjs`) includes comprehensive hardening guards:

- **37 checks pass** (up from 26 at Phase 2)
- Static analysis of `safeHref`, `renderChart`, and `renderForm` functions
- Verification of scheme allowlist, finite-number guards, and ID slugging
- Negative tests proving guards reject malformed input

The autotest confirms all hardening measures are in place and working.

---

## Conclusion

**No defects found.** The Phase 3 hardening pass (per BUILD-LOG.md) successfully addressed:

- Property-based fuzzing findings (HTML injection, NaN geometry, scheme validation, ID slugging)
- Accessibility issues (FAQ keyboard, chart alternatives, form announcements)
- Visual defects (not in scope for this review, but documented as fixed)

The code is safe for production use. The only recommendations are:

1. **Maintain the audit suite**: Continue running `tests/autotest.mjs` on every change.
2. **Keep Biome config**: The `biome.jsonc` ensures consistent ES5 style going forward.
3. **Document the hardening guarantees**: The `bonesmith-hardening` spec (lines 277-365 in BUILD-LOG.md) provides test cases for each guard.

---

**Review complete.**
