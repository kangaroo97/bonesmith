# Bonesmith

**Two real websites from one zero-dependency skeleton.** No build step, no
framework, no external network calls, works offline from `file://`.
Content and theme are data; components are fixed; a new site is two files,
never a fork.

Built with [Kiro](https://kiro.dev) (CLI, spec-driven development) for
**Kiroween 2026**, Skeleton Crew category.

## The skeleton

`skeleton/` is the template. Open `skeleton/index.html` in any browser:
it demonstrates every component rendered from `skeleton/content.json`:

- Skip link, nav, hero
- Card grid
- Pricing table
- FAQ accordion (keyboard operable, ARIA wired)
- Form with validation, `aria-live` errors linked to fields via
  `aria-describedby`
- Inline-SVG bar chart with a text alternative

Re-skinning = editing `theme.css` (color/font tokens). Re-writing =
editing `content.json` (the autotest enforces that the embedded fallback
copy in each page matches it exactly; the embedded copy is what `file://`
uses). Over HTTP(S) each page fetches only its own same-directory
`content.json`.

## Two apps from one skeleton

| App                 | Folder               | What it is                                                                       |
| ------------------- | -------------------- | -------------------------------------------------------------------------------- |
| Haunted House Party | `app-haunted-house/` | Halloween event site: schedule, RSVP form, costume-contest voting (localStorage; one vote per local browser storage) |
| Toolkit Store       | `app-toolkit-store/` | Digital-product landing page: pricing tiers, FAQ, free-sample CSV download       |

What is shared vs. different, file by file:

| File                       | Skeleton    | Haunted House      | Toolkit Store      |
| -------------------------- | ----------- | ------------------ | ------------------ |
| `skeleton.css`/`skeleton.js` | canonical | byte-identical copy | byte-identical copy |
| `content.json`             | demo content | event content      | product content    |
| `theme.css`                | blue, sans  | dark plum, serif   | teal, sans         |
| `index.html`               | all components | + contest section | + sample section   |
| `app.js`                   | none        | voting + RSVP logic | sample download logic |

Each app folder is self-contained: copy the folder anywhere and it runs.
The autotest fails if the shared files ever drift apart.

```
bonesmith/
├── index.html            landing page linking all three sites
├── skeleton/             the template (all components, demo content)
├── app-haunted-house/    app 1: event site (voting + RSVP)
├── app-toolkit-store/    app 2: product page (CSV sample download)
├── tests/autotest.mjs    zero-dependency contract checks (37)
└── .kiro/                steering, specs, hooks (the Kiro workflow)
```

## What the skeleton guarantees (measured)

- `node tests/autotest.mjs` → **37 checks passed, 0 failures**: one
  `<h1>` per page, internal links resolve, content schema, theme tokens,
  contrast thresholds on the seven token pairs the autotest checks per
  theme (text, muted, and accent-ink pairs at 4.5:1; accent and focus
  pairs at 3.0:1, the WCAG AA ratios for those pair types), no external
  URLs, embedded JSON == `content.json`, lang/skip-link/landmarks,
  verbatim byte-compare of shared files, hardening guards present
  (safeHref scheme allowlist, chart finite-number guard, sanitized form
  field ID slug), plus three Kiro-written static-analysis sections that
  verify those guards' behavior (safeHref rejects `javascript:`/`data:`/
  `vbscript:` and allows safe schemes case-insensitively, chart bar
  values are finite and non-negative, form IDs are built from sanitized
  slugs).
- Property-based fuzzing of the renderer (seeded, 100 iterations,
  injection payloads): **100/100 pass**, no script execution or markup
  injection from hostile content. Three defect classes were found by the
  fuzzer during development and fixed.
- axe-core automated accessibility scan: **0 violations** (3 pages ×
  desktop + mobile viewports; an automated scan, not a full manual
  accessibility audit). Lighthouse: **100/100/100/100** on 5 of 6 runs
  (one mobile performance 99), CLS 0.0000.
- Uncompressed on-disk footprint (sum of each folder's files on disk):
  skeleton **61,853 B** (about 60 KB), heaviest app **79,990 B**
  (about 78 KB).

## Run it

No install. No build. Just open any `index.html`:

```sh
# option 1: double-click the file, or
xdg-open skeleton/index.html
# option 2: any static server
python3 -m http.server 8000
```

## Test it

```sh
node tests/autotest.mjs
```

## How Kiro was used

- **Steering** (`.kiro/steering/`): five docs (four always-on: product,
  tech, structure, accessibility; one file-matched: design tokens)
  written as hard constraints.
- **Specs** (`.kiro/specs/bonesmith-skeleton/`): EARS requirements →
  Kiro-generated 1,088-line design → 16-task list, all checked off.
- **Hooks** (`.kiro/hooks/`): two PostFileSave hooks run the autotest and
  flag external URLs whenever the agent saves a page file.
- **Build**: 18 headless `kiro-cli chat` runs including retries (full
  accounting in `BUILD-LOG.md`): Phase 2 build (design, tasks, skeleton
  HTML/CSS/JS, both apps), Dec 1 `bonesmith-hardening` spec, Dec 2
  Kiro-written hardening autotest checks (autotest 34 → 37), an
  independent Kiro review of the Phase 3 diff, and a bounded Kiro
  visual-tuning pass over the three theme files (token values only).
  Steering, requirements, hooks, and content were orchestrator-written
  inputs; themes were orchestrator-written inputs later tuned by Kiro
  (token values only) in the Dec 2 visual-tuning session. Kiro
  generated the design, tasks, all page code, the hardening spec, the
  three hardening autotest checks, the independent review, and the
  theme tuning. A later
  polish/hardening pass by the orchestrator's main model is logged
  separately in `BUILD-LOG.md` (Phase 3) — nothing is retro-credited.

## License

MIT — see `LICENSE`.
