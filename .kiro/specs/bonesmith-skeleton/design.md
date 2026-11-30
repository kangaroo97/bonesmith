# Bonesmith Skeleton — Technical Design

## Architecture Overview

Bonesmith is a single-page static site template built from four core files:

| File           | Purpose                                           |
| -------------- | ------------------------------------------------- |
| `index.html`   | Semantic HTML shell with embedded JSON fallback   |
| `skeleton.css` | Component styles using only CSS custom properties |
| `skeleton.js`  | Component behavior (accordion, nav toggle, chart) |
| `theme.css`    | CSS custom-property token definitions             |
| `content.json` | All visible copy, structured by component         |

**Key architectural decisions:**

1. **Zero runtime dependencies.** No frameworks, no libraries, no build tools. The files in the repo are the files served.

2. **Content-structure separation.** HTML defines structure; JSON defines content. Changing copy requires editing JSON only.

3. **Progressive enhancement.** Pages render with JS disabled. JavaScript adds interactivity (accordion toggling, chart rendering, form validation).

4. **File-protocol compatibility.** The embedded JSON block ensures content loads from `file://` where `fetch()` may fail due to CORS restrictions.

5. **Theme isolation.** All visual styling flows through CSS custom properties defined in `theme.css`. Component CSS never hardcodes colors or spacing.

### Data Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                        Page Load                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Parse embedded <script type="application/json" id="content">   │
│  → window.__bonesmithContent = JSON.parse(embedded.textContent) │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  IF protocol is http(s) AND fetch succeeds:                     │
│    → window.__bonesmithContent = await fetched.json()           │
│  ELSE:                                                          │
│    → Keep embedded content (already set above)                  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Render components by iterating over content object keys         │
│  (nav, hero, cards, pricing, faq, form, chart, footer)          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Content-Loading Strategy

### The Problem

`fetch()` on `file://` URLs fails in most browsers due to CORS restrictions. Sites opened locally would show no content if they relied on fetching `content.json`.

### The Solution: Dual Source with Graceful Fallback

Every HTML page contains:

1. **Embedded JSON block** — the source of truth for `file://`
2. **Optional fetch attempt** — loads `content.json` when served over HTTP(S)

### Implementation

**HTML structure (in `<head>`):**

```html
<script type="application/json" id="bs-content">
{
  "nav": { ... },
  "hero": { ... },
  "cards": [ ... ],
  ...
}
</script>
```

**JavaScript loading logic (in `skeleton.js`):**

```javascript
function loadContent() {
  // 1. Parse embedded JSON (always works, even on file://)
  const embedded = document.getElementById('bs-content');
  let content = {};

  try {
    content = JSON.parse(embedded.textContent);
  } catch (e) {
    console.error('Bonesmith: Failed to parse embedded JSON', e);
    return {};
  }

  // 2. Try to fetch content.json over HTTP(S) only
  const protocol = window.location.protocol;
  if (protocol === 'http:' || protocol === 'https:') {
    fetch('./content.json')
      .then((response) => {
        if (!response.ok) throw new Error('Network response not ok');
        return response.json();
      })
      .then((fetched) => {
        // 3. Override embedded with fetched (supports live editing)
        window.__bonesmithContent = fetched;
        renderAll(fetched);
      })
      .catch((err) => {
        // 4. On fetch failure, keep embedded content
        console.warn('Bonesmith: fetch failed, using embedded content', err);
        window.__bonesmithContent = content;
        renderAll(content);
      });
  } else {
    // file:// protocol — use embedded only
    window.__bonesmithContent = content;
    renderAll(content);
  }

  return content;
}
```

### Error Handling

| Scenario                   | Behavior                                                                  |
| -------------------------- | ------------------------------------------------------------------------- |
| Embedded JSON malformed    | Log error, return empty object, static HTML fallback text remains visible |
| Fetch over HTTP fails      | Log warning, use embedded content                                         |
| Fetch returns invalid JSON | Log warning, use embedded content                                         |
| localStorage unavailable   | Try/catch around all storage operations, fail silently                    |

### No-JS Fallback

The HTML shell includes static fallback text for core content within each component's markup. When JS is disabled, this text remains visible. When JS loads, it replaces the fallback with JSON-driven content.

Example:

```html
<section class="bs-hero" aria-labelledby="hero-heading">
  <h1 id="hero-heading" data-bs-key="hero.heading">Welcome to Bonesmith</h1>
  <p data-bs-key="hero.body">Build static sites with zero dependencies.</p>
</section>
```

The `data-bs-key` attribute maps to the JSON path for replacement.

---

## Component Contracts

All components follow a consistent pattern:

1. **Container element** with class `bs-<component-name>`
2. **Render function** in `skeleton.js` named `render<Component>(data)`
3. **JSON schema** with required and optional fields
4. **CSS selectors** scoped to the component class

---

### Component: Navigation (`bs-nav`)

**Purpose:** Site header with logo, navigation links, and optional mobile toggle.

**HTML contract:**

```html
<header class="bs-header">
  <a href="#main" class="bs-skip-link">Skip to content</a>
  <nav class="bs-nav" aria-label="Main navigation">
    <a class="bs-nav__logo" href="#" data-bs-key="nav.logo">Brand</a>
    <button class="bs-nav__toggle" aria-expanded="false" aria-controls="bs-nav-menu">
      <span class="bs-nav__toggle-icon" aria-hidden="true"></span>
      <span class="visually-hidden">Toggle menu</span>
    </button>
    <ul id="bs-nav-menu" class="bs-nav__menu" role="list">
      <!-- Links rendered from JSON -->
    </ul>
  </nav>
</header>
```

**JSON schema:**

```json
{
  "nav": {
    "logo": {
      "text": "Bonesmith",
      "href": "#"
    },
    "links": [
      { "text": "Features", "href": "#features" },
      { "text": "Pricing", "href": "#pricing" },
      { "text": "FAQ", "href": "#faq" },
      { "text": "Contact", "href": "#contact" }
    ]
  }
}
```

**Behavior:**

- Mobile toggle shows/hides menu on small viewports
- `aria-expanded` toggles on button
- Menu is keyboard navigable (Tab, Enter, Escape)

---

### Component: Hero (`bs-hero`)

**Purpose:** Primary headline and call-to-action for the page.

**HTML contract:**

```html
<section class="bs-hero" aria-labelledby="hero-heading">
  <h1 id="hero-heading" data-bs-key="hero.heading">Headline</h1>
  <p class="bs-hero__body" data-bs-key="hero.body">Subheading text</p>
  <a class="bs-hero__cta" href="#" data-bs-key="hero.cta.href,data-bs-key-cta-text">Call to Action</a>
</section>
```

**JSON schema:**

```json
{
  "hero": {
    "heading": "Build Sites That Last",
    "body": "Zero dependencies. No build step. Works forever.",
    "cta": {
      "text": "Get Started",
      "href": "#pricing"
    }
  }
}
```

---

### Component: Cards (`bs-cards`)

**Purpose:** Grid of feature/content cards with optional icons.

**HTML contract:**

```html
<section class="bs-cards" aria-labelledby="cards-heading">
  <h2 id="cards-heading" data-bs-key="cards.heading">Features</h2>
  <ul class="bs-cards__grid" role="list">
    <!-- Cards rendered from JSON array -->
  </ul>
</section>
```

**JSON schema:**

```json
{
  "cards": {
    "heading": "Why Bonesmith?",
    "items": [
      {
        "icon": "lightning",
        "title": "Instant Load",
        "body": "No frameworks, no bundles, no waiting."
      },
      {
        "icon": "lock",
        "title": "Offline First",
        "body": "Works from file:// with no server."
      },
      {
        "icon": "eye",
        "title": "Accessible",
        "body": "WCAG AA contrast and keyboard navigation."
      }
    ]
  }
}
```

**Icon mapping:**

Icons are inline SVGs defined in a hidden SVG sprite sheet. The `icon` field maps to an `#icon-<name>` ID.

```html
<svg class="bs-card__icon" aria-hidden="true">
  <use href="#icon-lightning"></use>
</svg>
```

---

### Component: Pricing (`bs-pricing`)

**Purpose:** Pricing tiers with feature lists and purchase buttons.

**HTML contract:**

```html
<section class="bs-pricing" aria-labelledby="pricing-heading">
  <h2 id="pricing-heading" data-bs-key="pricing.heading">Pricing</h2>
  <ul class="bs-pricing__grid" role="list">
    <!-- Tiers rendered from JSON array -->
  </ul>
</section>
```

**JSON schema:**

```json
{
  "pricing": {
    "heading": "Simple Pricing",
    "tiers": [
      {
        "name": "Free",
        "price": "$0",
        "period": "forever",
        "features": ["1 site", "Core components", "Community support"],
        "cta": {
          "text": "Start Free",
          "href": "#"
        }
      },
      {
        "name": "Pro",
        "price": "$49",
        "period": "one-time",
        "highlight": true,
        "features": ["Unlimited sites", "All components", "Priority support", "Source files"],
        "cta": {
          "text": "Get Pro",
          "href": "#"
        }
      }
    ]
  }
}
```

**Styling notes:**

- `highlight: true` adds a visual emphasis (border, badge, or background)
- Price is a string to support various formats ($0, $49/mo, Contact us)

---

### Component: FAQ Accordion (`bs-faq`)

**Purpose:** Expandable FAQ items with keyboard accessibility.

**HTML contract:**

```html
<section class="bs-faq" aria-labelledby="faq-heading">
  <h2 id="faq-heading" data-bs-key="faq.heading">Frequently Asked Questions</h2>
  <dl class="bs-faq__list">
    <!-- Items rendered from JSON array -->
  </dl>
</section>
```

**Per-item HTML (rendered by JS):**

```html
<div class="bs-faq__item">
  <dt>
    <button 
      class="bs-faq__trigger" 
      type="button"
      aria-expanded="false" 
      aria-controls="faq-answer-1"
      id="faq-trigger-1">
      Question text here
    </button>
  </dt>
  <dd 
    class="bs-faq__panel" 
    id="faq-answer-1" 
    role="region" 
    aria-labelledby="faq-trigger-1"
    hidden>
    Answer text here
  </dd>
</div>
```

**JSON schema:**

```json
{
  "faq": {
    "heading": "FAQ",
    "items": [
      {
        "question": "Is there a build step?",
        "answer": "No. Edit HTML, CSS, or JSON and refresh. That's it."
      },
      {
        "question": "Does it work offline?",
        "answer": "Yes. Open index.html directly from your filesystem."
      }
    ]
  }
}
```

**Behavior:**

- Click or Enter/Space toggles `aria-expanded` and `hidden`
- Only one panel open at a time (optional, configurable)
- Visible focus ring on trigger buttons
- Animated height transition (disabled via `prefers-reduced-motion`)

---

### Component: Form (`bs-form`)

**Purpose:** Contact/RSVP form with client-side validation.

**HTML contract:**

```html
<section class="bs-form" aria-labelledby="form-heading">
  <h2 id="form-heading" data-bs-key="form.heading">Contact Us</h2>
  <form class="bs-form__form" novalidate>
    <!-- Fields rendered from JSON -->
    <div class="bs-form__errors" aria-live="polite" aria-atomic="true"></div>
    <button class="bs-form__submit" type="submit">Submit</button>
  </form>
</section>
```

**JSON schema:**

```json
{
  "form": {
    "heading": "RSVP for the Event",
    "submitText": "Reserve My Spot",
    "successMessage": "Thanks! We'll see you there.",
    "fields": [
      {
        "name": "email",
        "type": "email",
        "label": "Email address",
        "required": true,
        "placeholder": "you@example.com"
      },
      {
        "name": "name",
        "type": "text",
        "label": "Full name",
        "required": true
      },
      {
        "name": "guests",
        "type": "number",
        "label": "Number of guests",
        "required": false,
        "min": 1,
        "max": 10
      }
    ]
  }
}
```

**Validation behavior:**

- Client-side validation on submit
- Error messages appear in `aria-live` region
- Invalid fields get `aria-invalid="true"` and `aria-describedby` pointing to error message
- Required fields marked with "(required)" text, not just asterisk

---

### Component: Chart (`bs-chart`)

**Purpose:** Simple bar or line chart using inline SVG.

**HTML contract:**

```html
<section class="bs-chart" aria-labelledby="chart-heading">
  <h2 id="chart-heading" data-bs-key="chart.heading">Performance</h2>
  <div class="bs-chart__container" role="img" aria-label="Chart description here">
    <!-- SVG chart rendered by JS -->
  </div>
  <table class="bs-chart__data visually-hidden">
    <!-- Data table for screen readers -->
  </table>
</section>
```

**JSON schema:**

```json
{
  "chart": {
    "heading": "Load Time Comparison",
    "type": "bar",
    "summary": "Bar chart showing Bonesmith loads in 0.3 seconds vs React at 2.1 seconds vs WordPress at 3.8 seconds.",
    "data": [
      { "label": "Bonesmith", "value": 0.3 },
      { "label": "React", "value": 2.1 },
      { "label": "WordPress", "value": 3.8 }
    ]
  }
}
```

**Accessibility:**

- `role="img"` + `aria-label` on container
- Visually-hidden `<table>` provides structured data alternative
- Chart SVG elements have `aria-hidden="true"` (decorative, described by label)

---

### Component: Footer (`bs-footer`)

**Purpose:** Site footer with copyright, links, and optional social.

**HTML contract:**

```html
<footer class="bs-footer">
  <p class="bs-footer__copyright" data-bs-key="footer.copyright">© 2024 Bonesmith. All rights reserved.</p>
  <nav class="bs-footer__nav" aria-label="Footer navigation">
    <ul class="bs-footer__links" role="list">
      <!-- Links rendered from JSON -->
    </ul>
  </nav>
</footer>
```

**JSON schema:**

```json
{
  "footer": {
    "copyright": "© 2024 Your Brand. MIT License.",
    "links": [{ "text": "GitHub", "href": "https://github.com" }, { "text": "Twitter", "href": "https://twitter.com" }]
  }
}
```

---

## Theming via CSS Custom Properties

### Token System

All visual styling flows through CSS custom properties defined in `theme.css`. Component CSS (`skeleton.css`) never hardcodes colors, spacing, or fonts.

### Required Tokens

```css
:root {
  /* Colors */
  --color-bg: #ffffff;
  --color-surface: #f5f5f5;
  --color-text: #1a1a1a;
  --color-muted: #666666;
  --color-accent: #0066cc;
  --color-accent-ink: #ffffff;
  --color-border: #e0e0e0;
  --color-focus: #0066cc;

  /* Spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 1rem;
  --space-4: 1.5rem;
  --space-5: 2.5rem;
  --space-6: 4rem;

  /* Typography */
  --font-body: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-display: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  --weight-display: 800;

  /* Layout */
  --radius: 0.75rem;
  --max-width: 72rem;
}
```

### Token Usage in Components

```css
/* skeleton.css */
.bs-hero {
  background: var(--color-bg);
  color: var(--color-text);
  padding: var(--space-6) var(--space-3);
}

.bs-hero__cta {
  display: inline-block;
  background: var(--color-accent);
  color: var(--color-accent-ink);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius);
  text-decoration: none;
}

.bs-hero__cta:focus {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
```

### Theme Override Example (Haunted House)

```css
/* app-haunted-house/theme.css */
:root {
  --color-bg: #1a0a0a;
  --color-surface: #2a1515;
  --color-text: #f0e6d6;
  --color-muted: #a08070;
  --color-accent: #ff6600;
  --color-accent-ink: #1a0a0a;
  --color-border: #3a2020;
  --color-focus: #ff9933;
}
```

### Contrast Requirements

The autotest script validates contrast ratios:

| Token Pair                               | Required Ratio |
| ---------------------------------------- | -------------- |
| `--color-text` on `--color-bg`           | ≥ 4.5:1        |
| `--color-text` on `--color-surface`      | ≥ 4.5:1        |
| `--color-muted` on `--color-bg`          | ≥ 4.5:1        |
| `--color-muted` on `--color-surface`     | ≥ 4.5:1        |
| `--color-accent-ink` on `--color-accent` | ≥ 4.5:1        |
| `--color-accent` on `--color-bg`         | ≥ 3:1          |
| `--color-focus` on `--color-bg`          | ≥ 3:1          |

---

## localStorage State Design

### Namespace Convention

All localStorage keys follow the pattern:

```
bonesmith:<app>:<feature>
```

Examples:

- `bonesmith:haunted-house:rsvp`
- `bonesmith:haunted-house:votes`
- `bonesmith:toolkit-store:downloads`

### Storage Guard Pattern

```javascript
function safeStorageGet(key, fallback = null) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch (e) {
    // localStorage unavailable or JSON malformed
    return fallback;
  }
}

function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    // localStorage unavailable or quota exceeded
    return false;
  }
}
```

### App 1: Haunted House — RSVP & Voting

**RSVP data structure:**

```javascript
// Key: bonesmith:haunted-house:rsvp
{
  entries: [
    { email: 'a@example.com', name: 'Alice', guests: 2, timestamp: 1698764400000 },
    { email: 'b@example.com', name: 'Bob', guests: 1, timestamp: 1698764500000 },
  ];
}
```

**Voting data structure:**

```javascript
// Key: bonesmith:haunted-house:votes
{
  costumes: [
    { id: "vampire", name: "Vampire", votes: 12 },
    { id: "ghost", name: "Ghost", votes: 8 },
    { id: "witch", name: "Witch", votes: 15 }
  ],
  votedBy: ["hash-of-user-identifier"] // prevent double-voting (best effort)
}
```

### App 2: Toolkit Store — Downloads

**Download tracking:**

```javascript
// Key: bonesmith:toolkit-store:downloads
{
  samples: 47,
  full: 12,
  lastDownload: 1698764400000
}
```

---

## Accessibility Implementation Notes

### 1. Single `<h1>` and Heading Hierarchy

- Every page has exactly one `<h1>` in the hero section
- Subsection headings use `<h2>`
- Never skip levels (no `<h3>` without preceding `<h2>`)
- Autotest validates heading count and order

### 2. Landmarks and Skip Link

**Required landmarks:**

```html
<body>
  <a href="#main" class="bs-skip-link">Skip to content</a>
  <header class="bs-header">...</header>
  <nav class="bs-nav" aria-label="Main navigation">...</nav>
  <main id="main">...</main>
  <footer class="bs-footer">...</footer>
</body>
```

**Skip link CSS:**

```css
.bs-skip-link {
  position: absolute;
  top: -100%;
  left: 0;
  z-index: 100;
  padding: var(--space-3);
  background: var(--color-focus);
}

.bs-skip-link:focus {
  top: 0;
}
```

### 3. Keyboard Navigation

- All interactive elements reachable via Tab
- Accordion triggers respond to Enter and Space
- Modal-style elements (if any) trap focus and respond to Escape
- Focus ring always visible via `--color-focus`:

```css
:focus-visible {
  outline: 3px solid var(--color-focus);
  outline-offset: 2px;
}
```

Never use `outline: none` without a replacement.

### 4. Form Accessibility

- Every input has an associated `<label>` (explicit or implicit)
- Required fields marked with text "(required)", not asterisk alone
- Error messages in `aria-live="polite"` region
- Invalid fields: `aria-invalid="true"` + `aria-describedby="error-id"`

```html
<div class="bs-form__field">
  <label for="email">Email address (required)</label>
  <input 
    type="email" 
    id="email" 
    name="email" 
    aria-invalid="false"
    aria-describedby="email-error"
    required>
  <span id="email-error" class="bs-form__error" aria-live="polite"></span>
</div>
```

### 5. Chart Accessibility

Charts provide three layers of accessibility:

1. **Visual:** SVG chart for sighted users
2. **Descriptive:** `role="img"` + `aria-label` summarizing data
3. **Structured:** Visually-hidden `<table>` with full data

```html
<div 
  class="bs-chart__container" 
  role="img" 
  aria-label="Bar chart showing Bonesmith at 0.3s, React at 2.1s, WordPress at 3.8s">
  <!-- SVG chart -->
</div>
<table class="visually-hidden">
  <caption>Load Time Comparison</caption>
  <thead><tr><th>Framework</th><th>Load Time (seconds)</th></tr></thead>
  <tbody>
    <tr><td>Bonesmith</td><td>0.3</td></tr>
    <tr><td>React</td><td>2.1</td></tr>
    <tr><td>WordPress</td><td>3.8</td></tr>
  </tbody>
</table>
```

### 6. Reduced Motion

All transitions respect `prefers-reduced-motion`:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 7. Touch Targets

Navigation links and buttons have minimum 44×44px touch targets:

```css
.bs-nav__link {
  display: inline-block;
  min-height: 44px;
  min-width: 44px;
  padding: var(--space-2) var(--space-3);
}
```

---

## Autotest Design

### Location

`tests/autotest.mjs` — a zero-dependency Node.js script (ES modules).

### Check Categories

#### 1. HTML Structure Checks

For every `index.html`:

- [ ] Exactly one `<h1>` element
- [ ] Heading levels don't skip (`<h2>` before `<h3>`)
- [ ] All landmark elements present: `header`, `nav[aria-label]`, `main`, `footer`
- [ ] Skip link exists as first focusable element
- [ ] `<html lang="en">` attribute present

#### 2. Link and Asset Checks

For every HTML file:

- [ ] All `href` attributes resolve to existing files (internal links only)
- [ ] All `src` attributes resolve to existing files
- [ ] No external URLs (http://, https://, //) in any HTML, CSS, or JS file

#### 3. Content JSON Checks

For every `content.json`:

- [ ] Valid JSON syntax
- [ ] Contains required keys: `nav`, `hero`, `cards`, `pricing`, `faq`, `form`, `chart`, `footer`
- [ ] Each key's structure matches component schema

#### 4. Theme Token Checks

For every `theme.css`:

- [ ] All required tokens defined: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-accent`, `--color-accent-ink`, `--color-border`, `--color-focus`
- [ ] Contrast ratios meet WCAG AA (using relative luminance calculation)

#### 5. No-External-URL Check

Scan all `.html`, `.css`, `.js` files for:

- `https://` or `http://` strings
- `//` protocol-relative URLs
- `@import url()` with external sources
- CDN domains (common patterns)

Exceptions: None. Zero external URLs allowed.

### Implementation Outline

```javascript
// tests/autotest.mjs
import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join, relative } from 'path';

const ROOT = new URL('..', import.meta.url).pathname;
let failures = 0;

function fail(file, rule, message) {
  console.error(`FAIL: ${file} — ${rule}: ${message}`);
  failures++;
}

function checkHtmlStructure(filepath, content) {
  // Count h1 elements
  const h1Count = (content.match(/<h1[\s>]/gi) || []).length;
  if (h1Count !== 1) {
    fail(filepath, 'single-h1', `Found ${h1Count} <h1> elements, expected 1`);
  }

  // Check for landmarks
  if (!content.includes('<header')) fail(filepath, 'landmark-header', 'Missing <header>');
  if (!content.includes('<main')) fail(filepath, 'landmark-main', 'Missing <main>');
  if (!content.includes('<footer')) fail(filepath, 'landmark-footer', 'Missing <footer>');
  if (!content.includes('aria-label') && !content.includes('aria-labelledby')) {
    fail(filepath, 'nav-label', 'Nav missing accessible label');
  }

  // Check lang attribute
  if (!/<html[^>]*lang=/.test(content)) {
    fail(filepath, 'html-lang', 'Missing lang attribute on <html>');
  }
}

function checkNoExternalUrls(filepath, content) {
  const externalPatterns = [/https?:\/\//gi, /url\s*\(\s*['"]?\/\//gi, /@import\s+url\s*\(\s*['"]?\/\//gi];

  for (const pattern of externalPatterns) {
    const matches = content.match(pattern);
    if (matches) {
      fail(filepath, 'no-external-urls', `Found ${matches.length} external URL(s)`);
      return;
    }
  }
}

function checkContentJson(filepath, content) {
  let data;
  try {
    data = JSON.parse(content);
  } catch (e) {
    fail(filepath, 'json-valid', 'Invalid JSON syntax');
    return;
  }

  const requiredKeys = ['nav', 'hero', 'cards', 'pricing', 'faq', 'form', 'chart', 'footer'];
  for (const key of requiredKeys) {
    if (!(key in data)) {
      fail(filepath, 'json-keys', `Missing required key: ${key}`);
    }
  }
}

function checkThemeTokens(filepath, content) {
  const requiredTokens = [
    '--color-bg',
    '--color-surface',
    '--color-text',
    '--color-muted',
    '--color-accent',
    '--color-accent-ink',
    '--color-border',
    '--color-focus',
  ];

  for (const token of requiredTokens) {
    if (!content.includes(token)) {
      fail(filepath, 'theme-tokens', `Missing required token: ${token}`);
    }
  }

  // Contrast checking would go here (requires color parsing)
}

// Walk directories and run checks
function walk(dir) {
  const entries = readdirSync(dir);
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
    } else {
      const content = readFileSync(full, 'utf8');
      if (entry.endsWith('.html')) {
        checkHtmlStructure(full, content);
        checkNoExternalUrls(full, content);
      } else if (entry.endsWith('.css') || entry.endsWith('.js')) {
        checkNoExternalUrls(full, content);
        if (entry === 'theme.css') checkThemeTokens(full, content);
      } else if (entry === 'content.json') {
        checkContentJson(full, content);
      }
    }
  }
}

walk(join(ROOT, 'skeleton'));
walk(join(ROOT, 'app-haunted-house'));
walk(join(ROOT, 'app-toolkit-store'));

if (failures > 0) {
  console.error(`\n${failures} failure(s)`);
  process.exit(1);
} else {
  console.log('All checks passed');
  process.exit(0);
}
```

### Contrast Ratio Calculation

```javascript
function relativeLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(l1, l2) {
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}
```

The autotest extracts token values from CSS, parses colors, and validates contrast ratios against the thresholds defined in `design-tokens.md`.

---

## Summary

This design document specifies the complete technical architecture for Bonesmith:

- **Content loading** works from `file://` and HTTP(S) via dual-source strategy
- **Component contracts** define JSON schemas and HTML structure for nav, hero, cards, pricing, FAQ, form, chart, and footer
- **Theming** uses CSS custom properties exclusively, with required tokens and contrast guarantees
- **localStorage** provides namespaced, fault-tolerant persistence for app-specific state
- **Accessibility** is built in: single h1, landmarks, keyboard nav, form validation, chart alternatives, reduced motion
- **Autotest** enforces the contract with zero dependencies

The implementation phase will build `skeleton/` first, then derive both apps by copying skeleton files and overriding only `theme.css`, `content.json`, and adding small `app.js` files for app-specific interactivity.
