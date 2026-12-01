# Bonesmith Content-Safety Hardening — Requirements

## Overview

The Bonesmith renderer (`skeleton/skeleton.js`) ingests JSON content and renders it to the DOM. Hostile or malformed JSON content must never compromise the page: no script execution, no markup injection, no attribute breakout, no NaN geometry in charts, and no unsafe link schemes.

This spec defines the required behavior and the tests that prove it. The current implementation already contains the necessary sanitization functions; this spec formalizes the requirements and test coverage.

---

## 1. HTML Injection Prevention

**Requirement:** When rendering any text content from JSON into the DOM, the renderer MUST escape HTML metacharacters to prevent markup injection.

### 1.1 Text Content Escaping

The `escapeHtml` function MUST escape the following characters:
- `&` → `&amp;`
- `<` → `&lt;`
- `>` → `&gt;`
- `"` → `&quot;`
- `'` → `&#039;`

### 1.2 Application Points

`escapeHtml` MUST be applied to all user-controlled text before insertion into:
- InnerHTML contexts (link labels, card titles, FAQ questions/answers, pricing tier names, feature list items, form labels, error messages)
- Attribute values where `escapeHtml` is appropriate (see 1.3)

### 1.3 Attribute Escaping

For attributes that use string concatenation into innerHTML (e.g., `href="..."` in rendered templates):
- URL attributes MUST be processed through `safeHref` first (see Section 2), then `escapeHtml`
- Non-URL attributes that contain text values MUST be escaped with `escapeHtml`

### 1.4 Non-String Input Handling

`escapeHtml` MUST:
- Return an empty string for non-string inputs (null, undefined, numbers, objects)
- Never throw on any input type

### 1.5 Test Cases

| Test ID | Input | Expected Output |
|---------|-------|-----------------|
| ESC-01 | `<script>alert(1)</script>` | `&lt;script&gt;alert(1)&lt;/script&gt;` |
| ESC-02 | `"><img src=x onerror=alert(1)>` | `&quot;&gt;&lt;img src=x onerror=alert(1)&gt;` |
| ESC-03 | `test&value` | `test&amp;value` |
| ESC-04 | `O'Reilly` | `O&#039;Reilly` |
| ESC-05 | `null` (actual null) | `""` (empty string) |
| ESC-06 | `undefined` | `""` |
| ESC-07 | `123` (number) | `""` |
| ESC-08 | `{}` (object) | `""` |

---

## 2. URL Scheme Validation

**Requirement:** Links derived from JSON content MUST only use safe URL schemes. Unsafe schemes (javascript:, data:, vbscript:, etc.) MUST be neutralized.

### 2.1 Allowed Schemes and Patterns

`safeHref` MUST allow:
- In-page anchors: `#fragment`, `#id`
- Relative paths: `/path`, `./path`, `../path`
- HTTP(S): `http://...`, `https://...`
- Mailto: `mailto:...`
- Tel: `tel:...`
- Simple path-like strings: `[a-zA-Z0-9._~/-]+` (e.g., `page.html`, `folder/page`)

### 2.2 Disallowed Schemes

`safeHref` MUST reject and replace with `#`:
- `javascript:` (any case, any whitespace after colon)
- `data:` (except possibly safe image data URIs — currently rejected for simplicity)
- `vbscript:`
- `file:` (explicit file:// URLs)
- Any scheme not in the allowed list

### 2.3 Case Insensitivity

Scheme checks MUST be case-insensitive: `JAVASCRIPT:alert(1)`, `JaVaScRiPt:...` must all be rejected.

### 2.4 Whitespace Handling

`safeHref` MUST:
- Trim leading/trailing whitespace before validation
- Reject URLs where whitespace follows the scheme (e.g., `javascript :alert(1)`)
- Note: The current implementation trims and checks; it rejects `javascript :` because it doesn't match allowed patterns

### 2.5 Non-String Input Handling

`safeHref` MUST:
- Return `#` for non-string inputs (null, undefined, numbers, objects)

### 2.6 Test Cases

| Test ID | Input | Expected Output |
|---------|-------|-----------------|
| URL-01 | `javascript:alert(1)` | `#` |
| URL-02 | `JAVASCRIPT:alert(1)` | `#` |
| URL-03 | `javascript:void(0)` | `#` |
| URL-04 | `data:text/html,<script>alert(1)</script>` | `#` |
| URL-05 | `vbscript:msgbox(1)` | `#` |
| URL-06 | `file:///etc/passwd` | `#` |
| URL-07 | `#section` | `#section` |
| URL-08 | `/page` | `/page` |
| URL-09 | `./page` | `./page` |
| URL-10 | `../page` | `../page` |
| URL-11 | `https://example.com` | `https://example.com` |
| URL-12 | `http://example.com` | `http://example.com` |
| URL-13 | `mailto:test@example.com` | `mailto:test@example.com` |
| URL-14 | `tel:+1234567890` | `tel:+1234567890` |
| URL-15 | `page.html` | `page.html` |
| URL-16 | `null` (actual null) | `#` |
| URL-17 | `123` (number) | `#` |
| URL-18 | ` javascript:alert(1)` | `#` (after trim) |
| URL-19 | `jaVAscript:alert(1)` | `#` |

---

## 3. Chart Value Sanitization

**Requirement:** Chart bar values from JSON MUST be sanitized to finite, non-negative numbers to prevent NaN geometry and rendering errors.

### 3.1 Value Normalization

The `barValue` function (internal to `renderChart`) MUST:
- Convert input to Number
- Return 0 if the value is not a finite number
- Return 0 if the value is negative
- Return the value if it is a finite, positive number

### 3.2 Geometry Calculations

All SVG geometry derived from values MUST be safe:
- `barHeight` MUST be at least 1 pixel (avoid zero-height elements)
- `maxVal` MUST be at least 1 (avoid division by zero)
- `barWidth` MUST be at least 1 pixel
- All coordinates (`x`, `y`) MUST be finite numbers

### 3.3 Empty or Malformed Data Handling

- If `data.bars` is missing, empty, or not an array, no chart is rendered
- If all bars have zero or invalid values, `maxVal` defaults to 1
- Unit text MUST be escaped before insertion into SVG text elements

### 3.4 Test Cases

| Test ID | Input Value | Expected Bar Value |
|---------|-------------|-------------------|
| CHART-01 | `100` | `100` |
| CHART-02 | `0` | `0` |
| CHART-03 | `-50` | `0` |
| CHART-04 | `"not a number"` | `0` |
| CHART-05 | `null` | `0` |
| CHART-06 | `undefined` | `0` |
| CHART-07 | `NaN` | `0` |
| CHART-08 | `Infinity` | `0` |
| CHART-09 | `-Infinity` | `0` |
| CHART-10 | `{}` (object) | `0` |
| CHART-11 | `[]` (array) | `0` |
| CHART-12 | `50.5` | `50.5` |

---

## 4. Form Field ID Slugging

**Requirement:** Form field IDs derived from JSON field names MUST be sanitized to prevent attribute breakout and invalid selectors.

### 4.1 ID Character Set

Field IDs MUST be restricted to:
- Alphanumeric characters: `a-z`, `A-Z`, `0-9`
- Hyphen: `-`
- Underscore: `_`

### 4.2 Slugging Process

The current implementation:
- Prefixes with `form-`
- Replaces any character NOT in `[a-zA-Z0-9_-]` with `-`
- Uses the field name or fallback to `"field"` if name is missing

### 4.3 Test Cases

| Test ID | Field Name | Expected ID |
|---------|------------|-------------|
| FORM-01 | `email` | `form-email` |
| FORM-02 | `user_name` | `form-user_name` |
| FORM-03 | `user-name` | `form-user-name` |
| FORM-04 | `"><script>alert(1)</script>` | `form-----------------------` |
| FORM-05 | `name"onclick="alert(1)` | `form-name-onclick-alert-1-` |
| FORM-06 | `null` (actual null) | `form-field` |
| FORM-07 | `123` | `form-123` |
| FORM-08 | `field with spaces` | `form-field-with-spaces` |

---

## 5. SVG Icon Reference Sanitization

**Requirement:** Icon names in card items MUST be escaped when inserted into SVG `<use>` href attributes.

### 5.1 Icon Reference Pattern

The current implementation:
- Constructs `#icon-{name}` where name is escaped
- Uses `escapeHtml` on the icon name

### 5.2 Test Cases

| Test ID | Icon Name | Expected Output |
|---------|-----------|-----------------|
| ICON-01 | `bolt` | `#icon-bolt` |
| ICON-02 | `"><script>alert(1)</script>` | `#icon-&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;` |
| ICON-03 | `lock` | `#icon-lock` |

---

## 6. Integration Test Scenarios

### 6.1 Malicious JSON File

A test JSON file containing hostile content MUST be safely rendered:
- Script tags in all text fields render as escaped text
- JavaScript URLs render as `#` links
- Malformed chart values produce valid SVG (no NaN, no broken geometry)
- Form field IDs do not break attribute syntax

### 6.2 DOM State Verification

After rendering malicious JSON:
- No `<script>` elements created from JSON content
- No `javascript:` URLs in any `href` attribute
- All SVG geometry attributes contain finite numbers
- All form field IDs match the slugged pattern

---

## 7. Error Messages and Edge Cases

### 7.1 Error Message Escaping

Error messages generated during form validation MUST be escaped before insertion into the DOM.

### 7.2 Success Message Escaping

Success messages from `data.successMessage` MUST be escaped before insertion.

### 7.3 Empty/Null Content Handling

If content JSON is empty, malformed, or missing required fields:
- The page MUST NOT throw uncaught exceptions
- Components render empty or remain in their initial HTML state
- Console warnings are acceptable for debugging

---

## 8. Test Coverage Requirements

### 8.1 Unit Tests

Each sanitization function MUST have unit tests covering:
- All normal cases
- All edge cases (null, undefined, non-string, malformed)
- All injection vectors

### 8.2 Integration Tests

Integration tests MUST verify:
- End-to-end rendering of hostile JSON
- DOM inspection confirms no script execution
- DOM inspection confirms no unsafe URLs

### 8.3 Regression Tests

The test suite MUST run automatically as part of the autotest script in `tests/autotest.mjs`.
