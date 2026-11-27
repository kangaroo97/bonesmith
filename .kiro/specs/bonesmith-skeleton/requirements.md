# Bonesmith Skeleton — Requirements

## Introduction

Bonesmith is a zero-dependency static-site skeleton. One template (HTML
shell + CSS custom-property theming + JSON content + component set) must
support at least two complete, distinct applications that differ only in
content JSON, theme tokens, and small page-specific glue. The skeleton and
both apps must work from `file://` and on GitHub Pages with no build step
and no network dependency.

## Requirements

### Requirement 1 — Zero-dependency skeleton

**User Story:** As a site builder, I want a template with no frameworks,
no build step, and no external requests, so that my site loads instantly,
works offline, and costs nothing to host.

#### Acceptance Criteria

1. WHEN any skeleton or app page is loaded THEN the page SHALL make zero
   requests to external origins (no CDN, web font, remote image, or
   analytics URL anywhere in HTML, CSS, or JS).
2. WHEN the repository is inspected THEN there SHALL be no `package.json`,
   no lockfile, and no vendored library code.
3. WHEN a page is opened via `file://` THEN all content SHALL render and
   all components SHALL function without a server.

### Requirement 2 — Content as data

**User Story:** As a site builder, I want all copy in JSON, so that I can
re-skin and re-write a site without touching markup.

#### Acceptance Criteria

1. WHEN a page renders THEN all visible copy (nav labels, headings, body
   text, prices, FAQ entries, footer) SHALL come from a content object
   whose keys mirror component names.
2. WHEN the page is served over HTTP(S) THEN the content SHALL load from
   `content.json` in the same directory.
3. WHEN the page is opened via `file://` THEN the content SHALL fall back
   to an embedded `<script type="application/json">` block with identical
   data.
4. WHEN content JSON is malformed THEN the page SHALL still show its
   static fallback text instead of a blank screen.

### Requirement 3 — Theme tokens

**User Story:** As a site builder, I want to re-skin a site by changing
only CSS custom properties, so that two sites from one skeleton look
completely different.

#### Acceptance Criteria

1. WHEN a theme is applied THEN every component color, spacing, and font
   SHALL resolve through the tokens defined in `design-tokens.md`.
2. WHEN only `theme.css` and `content.json` differ between two apps THEN
   the apps SHALL be visually distinct while sharing identical component
   CSS and JS.
3. WHEN any theme is checked THEN text/background token pairs SHALL meet
   WCAG AA contrast (≥ 4.5:1 for text, ≥ 3:1 for large text and focus).

### Requirement 4 — Component set

**User Story:** As a site builder, I want ready-made nav, hero, cards,
pricing, FAQ, form, and chart components, so that common pages assemble
in minutes.

#### Acceptance Criteria

1. WHEN the skeleton demo page loads THEN it SHALL demonstrate: skip
   link, nav, hero, card grid, pricing table, FAQ accordion, form, and
   inline-SVG chart — each rendered from content JSON.
2. WHEN the FAQ accordion is used with a keyboard THEN each item SHALL
   toggle with Enter/Space, expose `aria-expanded`, and show a visible
   focus ring.
3. WHEN the chart renders THEN it SHALL include a text alternative
   (`role="img"` + `aria-label` summary) describing the data.
4. WHEN JavaScript is disabled THEN core content (headings, copy, prices,
   schedule) SHALL remain readable.

### Requirement 5 — Two distinct applications

**User Story:** As a hackathon judge, I want to see two real, different
apps built from the one skeleton, so that the template's range is proven.

#### Acceptance Criteria

1. WHEN `app-haunted-house/` is opened THEN it SHALL present a Halloween
   event site with a schedule, a working RSVP form, and costume-contest
   voting persisted in `localStorage`.
2. WHEN `app-toolkit-store/` is opened THEN it SHALL present a
   digital-product landing page with pricing tiers, an FAQ accordion,
   and a free-sample download section.
3. WHEN either app is used THEN its interactive state SHALL persist
   across reloads via namespaced `localStorage` keys, guarded by
   try/catch so unavailable storage never breaks the page.

### Requirement 6 — Accessibility

**User Story:** As a visitor using a keyboard or screen reader, I want
every page to be fully operable and understandable.

#### Acceptance Criteria

1. WHEN any page is checked THEN it SHALL contain exactly one `<h1>`,
   sequential heading levels, and `header`/`nav`/`main`/`footer`
   landmarks with a skip link as the first focusable element.
2. WHEN a form is submitted with invalid input THEN errors SHALL be
   announced as text via an `aria-live` region and tied to their fields.
3. WHEN `prefers-reduced-motion` is set THEN animations and transitions
   SHALL be disabled.

### Requirement 7 — Automated verification

**User Story:** As the maintainer, I want a zero-dependency test script
that proves the skeleton contract holds, so that regressions are caught
before submission.

#### Acceptance Criteria

1. WHEN `node tests/autotest.mjs` runs THEN it SHALL verify, for every
   HTML page: exactly one `<h1>`; all internal links and asset
   references resolve to existing files; no external URLs; content JSON
   parses and contains the required component keys.
2. WHEN theme files are checked THEN every required token pair SHALL
   meet its contrast threshold.
3. WHEN any check fails THEN the script SHALL exit non-zero and name the
   failing file and rule.
