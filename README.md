# Bonesmith

**A zero-dependency static-site skeleton.** One lean template — HTML shell,
CSS custom-property theming, JSON content files, and a small component set —
from which complete, distinct websites can be assembled by swapping content
JSON and theme tokens only. No build step, no framework, no network calls.
Works from `file://` and on GitHub Pages.

Built with [Kiro](https://kiro.dev) (CLI, spec-driven development) for
**Kiroween 2026**, Skeleton Crew category.

## The skeleton

`skeleton/` is the template. Open `skeleton/index.html` in any browser —
it demonstrates every component rendered from `skeleton/content.json`:

- Skip link, nav, hero
- Card grid
- Pricing table
- FAQ accordion (keyboard operable, ARIA wired)
- Form with validation and `aria-live` error announcements
- Inline-SVG bar chart with a text alternative

Re-skinning = editing `theme.css` (design tokens only). Re-writing =
editing `content.json`. The component CSS/JS never changes.

## Two apps from one skeleton

| App                 | Folder               | What it is                                                                       |
| ------------------- | -------------------- | -------------------------------------------------------------------------------- |
| Haunted House Party | `app-haunted-house/` | Halloween event site: schedule, RSVP form, costume-contest voting (localStorage) |
| Toolkit Store       | `app-toolkit-store/` | Digital-product landing page: pricing tiers, FAQ, free-sample section            |

Both apps share the skeleton's `skeleton.css` and `skeleton.js` verbatim.
They differ only in `content.json`, `theme.css`, and a small `app.js`.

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

Zero-dependency Node checks: exactly one `<h1>` per page, all internal
links resolve, content JSON schema, WCAG AA contrast for every theme
token pair, no external URLs, embedded JSON fallback matches
`content.json`.

## How Kiro was used

- **Steering** (`.kiro/steering/`): product, tech, structure, design
  tokens, and accessibility rules loaded into every interaction.
- **Specs** (`.kiro/specs/bonesmith-skeleton/`): EARS requirements →
  design → task list, generated and tracked with Kiro.
- **Hooks** (`.kiro/hooks/`): PostFileSave hooks run the autotest and
  block external URLs whenever the agent saves a page file.
- **Build**: skeleton and apps generated through `kiro-cli chat`
  (headless), reviewed and verified against the autotest.

## License

MIT — see `LICENSE`.
