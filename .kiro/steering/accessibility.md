---

## inclusion: always

# Bonesmith — Accessibility Rules

Non-negotiable for every page and component:

1. **Exactly one `<h1>` per page.** Heading levels never skip.
2. **Landmarks:** `header`, `nav` (with `aria-label`), `main`, `footer`.
   A skip link ("Skip to content") is the first focusable element.
3. **Keyboard:** every interactive element is reachable and operable by
   keyboard. Accordions use real `<button>`s with `aria-expanded` and
   `aria-controls`. Visible focus ring via `--color-focus` (never
   `outline: none` without a replacement).
4. **Forms:** every input has a `<label>`; errors are text, announced with
   `aria-live="polite"` regions; required fields marked in text, not color
   alone.
5. **Color:** WCAG AA contrast (see `design-tokens.md`). Never convey
   meaning by color alone — pair with text or icon.
6. **Images/charts:** decorative SVGs get `aria-hidden="true"`; data charts
   get a visually-hidden text summary plus a real `<table>` alternative or
   `role="img"` with `aria-label` describing the data.
7. **Motion:** respect `prefers-reduced-motion` — disable transitions and
   animations inside that media query.
8. **Touch targets:** minimum 44×44 CSS px for buttons and links in nav.
9. **Language:** `<html lang="en">` on every page.
10. **No-JS fallback:** core content (headings, copy, prices, schedule)
    must be present in HTML or rendered from the embedded JSON block
    without depending on network fetch.
