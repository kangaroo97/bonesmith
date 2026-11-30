---

## inclusion: always

# Bonesmith — Project Structure

## Layout

```
bonesmith/
├── .kiro/
│   ├── steering/        # product, tech, structure, design tokens, a11y
│   ├── specs/           # spec-driven development artifacts
│   └── hooks/           # agent hooks (validation on save)
├── skeleton/            # THE TEMPLATE — copy this to start a new site
│   ├── index.html       # shell with all components demonstrated
│   ├── skeleton.css     # component styles (uses theme tokens only)
│   ├── skeleton.js      # component behavior (accordion, nav, charts)
│   ├── theme.css        # default theme tokens
│   └── content.json     # demo content for every component
├── app-haunted-house/   # App 1: Halloween event site (built from skeleton)
│   ├── index.html
│   ├── theme.css        # spooky theme tokens
│   ├── content.json
│   └── app.js           # RSVP + costume voting (localStorage)
├── app-toolkit-store/   # App 2: digital-product landing page
│   ├── index.html
│   ├── theme.css        # clean commerce theme tokens
│   ├── content.json
│   └── app.js           # pricing toggle, sample-download section
├── tests/
│   └── autotest.mjs     # zero-dependency Node checks
├── README.md
└── LICENSE              # MIT
```

## Conventions

- Apps copy `skeleton.css` / `skeleton.js` verbatim (or link the shared
  copies with relative paths). App-specific CSS goes in the app's
  `theme.css` (tokens) plus a small `<style>` block only when unavoidable.
- Component class names are prefixed `bs-` (e.g. `bs-nav`, `bs-hero`,
  `bs-card`, `bs-pricing`, `bs-faq`, `bs-form`, `bs-chart`).
- Content JSON keys mirror component names: `nav`, `hero`, `cards`,
  `pricing`, `faq`, `form`, `chart`, `footer`.
- Every app folder is self-contained and independently deployable.
- Filenames are kebab-case. No spaces, no uppercase.
