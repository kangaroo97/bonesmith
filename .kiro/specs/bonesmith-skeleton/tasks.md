# Bonesmith Skeleton — Implementation Tasks

## Phase 1: Skeleton Core

- [x] **1. Create skeleton/index.html — Semantic shell with embedded JSON**
      _Requirements: 1.1, 1.3, 2.3, 6.1_
  - Add skip link, header, nav, main, footer landmarks with proper ARIA
  - Embed `<script type="application/json" id="bs-content">` with demo content
  - Include static fallback text for each component section

- [x] **2. Create skeleton/theme.css — CSS custom-property token definitions**
      _Requirements: 3.1, 3.3_
  - Define all required tokens: colors (bg, surface, text, muted, accent, accent-ink, border, focus), spacing, typography, layout
  - Ensure token pairs meet WCAG AA contrast thresholds

- [x] **3. Create skeleton/skeleton.css — Component styles using tokens only**
      _Requirements: 3.1, 4.1, 6.3_
  - Style all components: bs-nav, bs-hero, bs-cards, bs-pricing, bs-faq, bs-form, bs-chart, bs-footer
  - Add skip-link styles, visually-hidden utility, focus ring styles
  - Include `prefers-reduced-motion` media query

- [x] **4. Create skeleton/skeleton.js — Content loading and component behavior**
      _Requirements: 2.2, 2.3, 2.4, 4.2, 4.3, 4.4_
  - Implement loadContent() with dual-source strategy (embedded JSON + fetch fallback)
  - Build render functions for each component (nav, hero, cards, pricing, faq, form, chart, footer)
  - Add FAQ accordion keyboard behavior (Enter/Space toggle, aria-expanded)
  - Render inline SVG chart with role="img" + aria-label

- [x] **5. Create skeleton/content.json — Demo content for all components**
      _Requirements: 2.1, 4.1_
  - Define content object with keys: nav, hero, cards, pricing, faq, form, chart, footer
  - Include realistic demo copy showing all component features

- [x] **6. Add SVG icon sprite sheet to skeleton/index.html**
      _Requirements: 4.1_
  - Define hidden SVG sprite with icons (lightning, lock, eye, etc.) for card icons
  - Icons use `aria-hidden="true"`

## Phase 2: App 1 — Haunted House

- [x] **7. Create app-haunted-house/index.html from skeleton shell**
      _Requirements: 5.1, 6.1_
  - Copy skeleton/index.html structure
  - Update embedded JSON with Halloween event content
  - Add costume contest section

- [x] **8. Create app-haunted-house/theme.css — Spooky theme tokens**
      _Requirements: 3.2, 3.3_
  - Override color tokens with dark, orange-accented palette
  - Verify contrast ratios meet WCAG AA

- [x] **9. Create app-haunted-house/content.json — Halloween event content**
      _Requirements: 2.1, 5.1_
  - Schedule data, RSVP form fields, costume contest options
  - Spooky copy throughout

- [x] **10. Create app-haunted-house/app.js — RSVP and voting interactivity**
      _Requirements: 5.1, 5.3_
  - RSVP form submission with localStorage persistence (bonesmith:haunted-house:rsvp)
  - Costume contest voting with localStorage (bonesmith:haunted-house:votes)
  - Guard all storage access with try/catch

## Phase 3: App 2 — Toolkit Store

- [x] **11. Create app-toolkit-store/index.html from skeleton shell**
      _Requirements: 5.2, 6.1_
  - Copy skeleton/index.html structure
  - Update embedded JSON with digital product content
  - Add sample download section

- [x] **12. Create app-toolkit-store/theme.css — Clean commerce theme tokens**
      _Requirements: 3.2, 3.3_
  - Override color tokens with professional, trust-inspiring palette
  - Verify contrast ratios meet WCAG AA

- [x] **13. Create app-toolkit-store/content.json — Digital product content**
      _Requirements: 2.1, 5.2_
  - Pricing tiers, FAQ entries, feature cards
  - Commerce-focused copy

- [x] **14. Create app-toolkit-store/app.js — Pricing toggle and download tracking**
      _Requirements: 5.2, 5.3_
  - Pricing toggle (monthly/annual or similar)
  - Sample download tracking with localStorage (bonesmith:toolkit-store:downloads)
  - Guard all storage access with try/catch

## Phase 4: Verification

- [x] **15. Implement tests/autotest.mjs — Zero-dependency verification script**
      _Requirements: 7.1, 7.2, 7.3_
  - HTML structure checks: single h1, landmarks, lang attribute, skip link
  - No external URLs in HTML/CSS/JS
  - Content JSON validity and required keys
  - Theme token presence and contrast ratio validation

- [x] **16. Run autotest and fix all failures**
      _Requirements: 7.1, 7.2, 7.3_
  - Execute `node tests/autotest.mjs`
  - Address each failure until script passes with exit code 0
