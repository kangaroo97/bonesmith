# Bonesmith Content-Safety Hardening — Design

## Architecture

The Bonesmith skeleton uses a single-pass content rendering model:
1. Content JSON is loaded (embedded `<script>` block or fetched `content.json`)
2. `renderAll()` dispatches to component-specific render functions
3. Each render function constructs HTML strings via template literals and assigns to `innerHTML`
4. User-controlled values are sanitized at the point of string construction

This design relies on **output sanitization** rather than input validation, as the content source is considered untrusted.

---

## Sanitization Functions

### escapeHtml(str)

**Purpose:** Prevent HTML injection by escaping metacharacters.

**Implementation:**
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

**Design Decisions:**
- Returns empty string for non-strings: ensures graceful degradation without throwing
- Escapes both quote types: protects both single and double-quoted attribute contexts
- Order matters: `&` is escaped first to avoid double-encoding

**Limitations:**
- Does not protect against CSS injection in `<style>` contexts (not used in skeleton)
- Does not sanitize for JavaScript string contexts (JSON is not eval'd)

---

### safeHref(href)

**Purpose:** Restrict link targets to safe URL schemes.

**Implementation:**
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

**Design Decisions:**
- Allowlist approach: only known-safe patterns pass through
- Case-insensitive scheme matching: `JAVASCRIPT:` is rejected
- Returns `#` for unsafe values: keeps links clickable but harmless
- Trims whitespace: prevents ` javascript:` bypass

**Limitations:**
- Does not validate URL structure beyond scheme
- Does not check for credential URLs like `http://user:pass@host`
- Simple path pattern allows some unusual but safe characters (`~`, `_`, `.`)

---

### barValue(bar) (internal to renderChart)

**Purpose:** Sanitize chart bar values to finite, non-negative numbers.

**Implementation:**
```javascript
function barValue(bar) {
  var v = Number(bar && bar.value);
  return isFinite(v) && v > 0 ? v : 0;
}
```

**Design Decisions:**
- Returns 0 for any invalid input: ensures consistent, safe geometry
- Uses `isFinite()`: rejects `NaN`, `Infinity`, `-Infinity`
- Rejects negative values: bar charts should not have negative bars

---

### Form Field ID Slugging

**Purpose:** Generate valid, safe HTML IDs from user-defined field names.

**Implementation:**
```javascript
var fieldId = 'form-' + String(field.name || 'field').replace(/[^a-zA-Z0-9_-]/g, '-');
```

**Design Decisions:**
- Replace invalid characters with hyphen: maintains readability
- Prefix with `form-`: avoids ID collisions with page elements
- Fallback to `"field"`: ensures a valid ID even if name is missing
- Uses `String()`: handles non-string inputs gracefully

---

## Data Flow

```
content.json (untrusted)
    │
    ▼
JSON.parse() → JavaScript object
    │
    ▼
renderAll(content)
    │
    ├── renderNav()      → escapeHtml(safeHref(href)), escapeHtml(label)
    ├── renderHero()     → textContent assignment, safeHref(cta.href)
    ├── renderCards()    → escapeHtml(icon), escapeHtml(title), escapeHtml(text)
    ├── renderChart()    → barValue(), escapeHtml(unit), escapeHtml(label)
    ├── renderPricing()  → escapeHtml(safeHref(href)), escapeHtml(all text)
    ├── renderFaq()      → escapeHtml(q), escapeHtml(a)
    ├── renderForm()     → ID slugging, escapeHtml(label), escapeHtml(name)
    └── renderFooter()   → escapeHtml(safeHref(href)), escapeHtml(label)
    │
    ▼
innerHTML assignment (HTML string with escaped values)
    │
    ▼
DOM (safe, no injection)
```

---

## Threat Model

### In Scope

| Threat | Mitigation |
|--------|------------|
| XSS via text content | `escapeHtml()` on all text values before innerHTML |
| XSS via javascript: URLs | `safeHref()` rejects unsafe schemes |
| XSS via attribute breakout | `escapeHtml()` in attribute values, ID slugging |
| DOM corruption via NaN | `barValue()` sanitizes to finite numbers |
| Attribute injection via field names | ID slugging restricts character set |

### Out of Scope

| Threat | Reason |
|--------|--------|
| CSS injection | No user content in `<style>` blocks |
| JavaScript context injection | JSON is parsed, not eval'd |
| Server-side injection | No server; static files only |
| CSRF | No server to protect |
| Clickjacking | Static site, no sensitive actions |

---

## Component Rendering Details

### Nav Links

```javascript
'<li><a class="bs-nav__link" href="' +
  escapeHtml(safeHref(link.href)) +
  '">' +
  escapeHtml(link.label) +
  '</a></li>'
```

**Protections:**
- `safeHref()` ensures safe URL scheme
- `escapeHtml()` prevents attribute breakout and text injection

### Hero

```javascript
heading.textContent = data.heading;  // textContent is safe
body.textContent = data.body;        // textContent is safe
cta.setAttribute('href', safeHref(data.cta.href));  // safeHref, setAttribute is safe
```

**Note:** Hero uses `textContent` and `setAttribute`, which are inherently safe.

### Cards

```javascript
'<svg class="bs-card__icon" aria-hidden="true"><use href="#icon-' +
  escapeHtml(item.icon) +
  '"></use></svg>' +
'<h3 class="bs-card__title">' +
  escapeHtml(item.title) +
  '</h3>' +
'<p class="bs-card__text">' +
  escapeHtml(item.text) +
  '</p>'
```

**Protections:**
- Icon name escaped to prevent SVG injection
- Title and text escaped for HTML context

### Chart

```javascript
var unit = escapeHtml(typeof data.unit === 'string' ? data.unit : '');
// ...
svgContent += '<text ...>' + escapeHtml(bar.label) + '</text>';
svgContent += '<text ...>' + value + unit + '</text>';
```

**Protections:**
- `barValue()` ensures finite, non-negative numbers for geometry
- `escapeHtml()` on label and unit prevents text injection
- Numeric values are coerced and validated; safe as text

### Pricing

```javascript
'<a class="bs-pricing__cta" href="' +
  escapeHtml(safeHref(tier.ctaHref || '#')) +
  '">' +
  escapeHtml(tier.cta) +
  '</a>'
```

**Protections:**
- Same as nav links: `safeHref()` + `escapeHtml()`

### FAQ

```javascript
'<button ... id="' + triggerId + '">' +
  escapeHtml(item.q) +
  '</button>' +
'<dd ... id="' + answerId + '" ...>' +
  escapeHtml(item.a) +
  '</dd>'
```

**Protections:**
- Question and answer text escaped
- IDs generated from index, not user content

### Form

```javascript
var fieldId = 'form-' + String(field.name || 'field').replace(/[^a-zA-Z0-9_-]/g, '-');
// ...
'<label for="' + fieldId + '">' +
  escapeHtml(field.label) +
  requiredLabel +
  '</label>' +
'<input type="' + escapeHtml(field.type) + '" id="' + fieldId + '" name="' + escapeHtml(field.name) + '" ...>'
```

**Protections:**
- Field ID slugged to safe character set
- Label and name escaped
- Input type escaped (limited to valid types by browser)

---

## Test Architecture

### Unit Tests

Located in `tests/autotest.mjs`:

```javascript
describe('escapeHtml', () => {
  it('escapes HTML metacharacters', () => { ... });
  it('returns empty string for non-strings', () => { ... });
});

describe('safeHref', () => {
  it('rejects javascript: URLs', () => { ... });
  it('allows safe schemes', () => { ... });
  it('returns # for non-strings', () => { ... });
});

describe('barValue', () => {
  it('returns 0 for invalid values', () => { ... });
  it('returns positive numbers unchanged', () => { ... });
});
```

### Integration Tests

A hostile content file `tests/fixtures/hostile-content.json` contains:
- Script tags in all text fields
- `javascript:` URLs in all href fields
- Malformed chart values
- Field names with quote characters

The test:
1. Renders the hostile content in a JSDOM or similar environment
2. Inspects the DOM for script elements
3. Inspects all href attributes for unsafe schemes
4. Validates SVG geometry attributes

---

## Security Considerations

### Defense in Depth

While the skeleton is a static site without authentication or server, the sanitization layer provides:
- Protection for users who view content from untrusted sources
- Protection for developers who import content from third parties
- Protection against future use cases that might add server-side persistence

### Future-Proofing

The sanitization functions are:
- Stateless and side-effect-free
- Independent of render context
- Reusable by app-specific code (e.g., `app-haunted-house/app.js`)

### Known Limitations

1. **Unicode normalization:** The implementation does not normalize Unicode. Some Unicode characters may visually resemble ASCII but are not stripped.

2. **URL encoding:** `safeHref` does not decode percent-encoded URLs before checking. `javascript%3Aalert(1)` is technically different from `javascript:alert(1)` and may pass through if it matches the simple path pattern. This is mitigated by the pattern requiring `[a-z0-9._~/-]`, which excludes `%`.

3. **SVG foreignObject:** The chart renders an SVG. While the current implementation is safe, future additions of `<foreignObject>` could reintroduce XSS risks.

---

## Maintenance Notes

### Adding New Components

When adding a new render function:
1. Identify all insertion points for user-controlled data
2. Apply `escapeHtml()` to text inserted via innerHTML
3. Apply `safeHref()` to URL values
4. Apply appropriate sanitization for other contexts (e.g., slugging for IDs)

### Modifying Existing Components

When modifying render functions:
1. Do not bypass `escapeHtml()` for "trusted" content
2. Do not add new URL attributes without `safeHref()`
3. Maintain the separation between structure (HTML template) and content (JSON)

### Testing

Run `node tests/autotest.mjs` after any changes to:
- `skeleton.js`
- `content.json` schema
- Any app-specific render logic
