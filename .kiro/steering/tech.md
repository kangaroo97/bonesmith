---

## inclusion: always

# Bonesmith — Technology Stack and Constraints

## Stack

- **HTML5** semantic markup. One `<h1>` per page, landmark elements
  (`header`, `nav`, `main`, `footer`).
- **CSS3** with custom properties (`--color-*`, `--space-*`, `--font-*`)
  as the only theming mechanism. No preprocessors.
- **Vanilla JavaScript** (ES2020, no modules required at runtime; plain
  `<script>` tags so `file://` works without CORS issues). Progressive
  enhancement: pages must be readable with JS disabled.
- **JSON** for all content. Content is fetched with a `file://`-safe
  fallback: pages embed a `<script type="application/json">` block AND load
  `content.json` when served over HTTP. (fetch() fails on `file://` in some
  browsers, so the embedded block is the source of truth offline.)
- **Node.js** (no packages) only for the autotest script in `tests/`.

## Hard constraints (never violate)

1. **No frameworks or libraries.** No React, Vue, Tailwind, jQuery, etc.
2. **No build step.** Files in the repo are the files served.
3. **No external URLs** in any HTML/CSS/JS: no CDNs, no web fonts, no
   remote images, no analytics. System font stack only.
4. **No network calls at runtime** except same-directory `content.json`
   when served over HTTP(S).
5. **No dependencies** in `package.json` — there is no `package.json`.
6. **Relative paths only**, so the site works from any subpath and `file://`.

## Theming contract

Themes are CSS custom-property overrides in `theme.css` per app. Required
tokens (see `design-tokens.md`): `--color-bg`, `--color-surface`,
`--color-text`, `--color-muted`, `--color-accent`, `--color-accent-ink`,
`--color-border`, `--color-focus`.

## Persistence

Client-side state (RSVP entries, votes) uses `localStorage` with a
namespaced key (`bonesmith:<app>:<feature>`). Always guard with try/catch —
storage may be unavailable (private mode, `file://` in some browsers).
