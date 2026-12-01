# Bonesmith Content-Safety Hardening — Tasks

## Overview

This document tracks the implementation and testing tasks for content-safety hardening. The current `skeleton.js` already implements the sanitization functions; tasks focus on test coverage and verification.

---

## Task 1: Unit Tests for escapeHtml

**Status:** Not Started

**Description:** Add unit tests for the `escapeHtml` function covering all test cases in requirements.md.

**Test Cases to Implement:**
- ESC-01: Script tag injection
- ESC-02: Attribute breakout injection
- ESC-03: Ampersand escaping
- ESC-04: Single quote escaping
- ESC-05: Null input
- ESC-06: Undefined input
- ESC-07: Number input
- ESC-08: Object input

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- All 8 test cases pass
- Tests run in Node.js without external dependencies

---

## Task 2: Unit Tests for safeHref

**Status:** Not Started

**Description:** Add unit tests for the `safeHref` function covering all test cases in requirements.md.

**Test Cases to Implement:**
- URL-01 through URL-19 (see requirements.md)
- Focus on: javascript: rejection (all cases), allowed schemes, non-string handling

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- All 19 test cases pass
- Tests verify case-insensitive scheme rejection
- Tests verify whitespace trimming

---

## Task 3: Unit Tests for Chart Value Sanitization

**Status:** Not Started

**Description:** Add unit tests for the `barValue` sanitization logic (internal to renderChart).

**Test Cases to Implement:**
- CHART-01 through CHART-12 (see requirements.md)
- Focus on: valid numbers, zero, negative, NaN, Infinity, non-numeric types

**Approach:**
- Extract `barValue` logic to a testable function, OR
- Test via `renderChart` output verification

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- All 12 test cases pass
- Tests verify SVG geometry contains no NaN values

---

## Task 4: Unit Tests for Form Field ID Slugging

**Status:** Not Started

**Description:** Add unit tests for the form field ID generation logic.

**Test Cases to Implement:**
- FORM-01 through FORM-08 (see requirements.md)
- Focus on: valid IDs, quote characters, spaces, null handling

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- All 8 test cases pass
- Tests verify IDs match the `form-{slug}` pattern

---

## Task 5: Create Hostile Content Fixture

**Status:** Not Started

**Description:** Create a test fixture `tests/fixtures/hostile-content.json` containing malicious content for integration testing.

**Content Requirements:**
- Script tags in: nav.logo, hero.heading, hero.body, card.title, card.text, pricing.tier.name, faq.item.q, faq.item.a, form.field.label, footer.text
- javascript: URLs in: nav.links[].href, hero.cta.href, pricing.tier.ctaHref, footer.links[].href
- data: URLs in all href fields
- Malformed chart values: NaN, Infinity, negative numbers, strings, objects
- Form field names with: quotes, angle brackets, spaces, special characters

**Location:** `tests/fixtures/hostile-content.json`

**Acceptance Criteria:**
- Fixture covers all attack vectors documented in requirements.md
- Fixture is valid JSON (parseable)

---

## Task 6: Integration Tests for Hostile Content Rendering

**Status:** Not Started

**Description:** Add integration tests that render hostile content and verify DOM safety.

**Test Scenarios:**
1. Render hostile content to JSDOM or virtual DOM
2. Verify no `<script>` elements exist (except the embedded JSON script block)
3. Verify no `href` attribute contains `javascript:` or `data:`
4. Verify all SVG geometry attributes are finite numbers
5. Verify form field IDs match expected patterns

**Location:** `tests/autotest.mjs`

**Dependencies:** Task 5 (hostile content fixture)

**Acceptance Criteria:**
- All integration test scenarios pass
- Tests verify DOM state after rendering hostile content

---

## Task 7: Add autotest Runner for Sanitization Tests

**Status:** Not Started

**Description:** Ensure `tests/autotest.mjs` runs all sanitization tests as part of the default test suite.

**Implementation:**
- Add test file imports/sections for each function
- Ensure tests run with `node tests/autotest.mjs`
- Exit with non-zero code on any test failure

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- Running `node tests/autotest.mjs` executes all sanitization tests
- Test output clearly indicates pass/fail for each test
- Exit code 0 on all pass, non-zero on any failure

---

## Task 8: Document Sanitization API

**Status:** Not Started

**Description:** Add JSDoc comments to `escapeHtml` and `safeHref` functions in `skeleton.js`.

**Documentation Requirements:**
- Purpose and security context
- Parameter types and return types
- Examples of safe and unsafe inputs
- Link to this spec

**Location:** `skeleton/skeleton.js`

**Acceptance Criteria:**
- JSDoc comments added to both functions
- Comments explain security purpose
- Comments are accurate to implementation

---

## Task 9: Verify Zero-Dependency Test Setup

**Status:** Not Started

**Description:** Verify the test suite can run without external npm dependencies.

**Verification:**
- Check `tests/autotest.mjs` uses only Node.js built-in modules
- Ensure no `package.json` is required
- Document any assumptions about Node.js version

**Location:** `tests/autotest.mjs`

**Acceptance Criteria:**
- Tests run with `node tests/autotest.mjs` without npm install
- Tests work on Node.js 14+ (or document minimum version)

---

## Task 10: Security Review Sign-off

**Status:** Not Started

**Description:** Final review to confirm all tasks are complete and the implementation meets security requirements.

**Review Checklist:**
- [ ] All unit tests for `escapeHtml` pass
- [ ] All unit tests for `safeHref` pass
- [ ] All unit tests for chart value sanitization pass
- [ ] All unit tests for form field ID slugging pass
- [ ] Hostile content fixture covers all attack vectors
- [ ] Integration tests verify DOM safety
- [ ] Autotest runner executes all tests
- [ ] JSDoc comments document sanitization API
- [ ] Zero-dependency test setup verified

**Acceptance Criteria:**
- All checklist items verified
- Test suite runs clean with 100% pass rate
- No unaddressed security gaps

---

## Summary

| Task | Description | Status |
|------|-------------|--------|
| 1 | Unit tests for escapeHtml | Not Started |
| 2 | Unit tests for safeHref | Not Started |
| 3 | Unit tests for chart value sanitization | Not Started |
| 4 | Unit tests for form field ID slugging | Not Started |
| 5 | Create hostile content fixture | Not Started |
| 6 | Integration tests for hostile content | Not Started |
| 7 | Add autotest runner for sanitization tests | Not Started |
| 8 | Document sanitization API | Not Started |
| 9 | Verify zero-dependency test setup | Not Started |
| 10 | Security review sign-off | Not Started |
