---
inclusion: fileMatch
fileMatchPattern: ["**/*.css", "**/*.html"]
---

# Bonesmith — Design Tokens

All visual decisions flow through CSS custom properties. Components must
never hard-code colors, spacing, or fonts.

## Required color tokens

| Token               | Role                                  |
| ------------------- | ------------------------------------- |
| `--color-bg`        | Page background                       |
| `--color-surface`   | Card / panel background               |
| `--color-text`      | Primary text                          |
| `--color-muted`     | Secondary text                        |
| `--color-accent`    | Primary action / highlight            |
| `--color-accent-ink`| Text placed on `--color-accent`       |
| `--color-border`    | Hairlines and dividers                |
| `--color-focus`     | Focus ring (must be visible on bg)    |

## Contrast rules (enforced by tests)

- `--color-text` on `--color-bg` and on `--color-surface`: **≥ 4.5:1**
- `--color-muted` on `--color-bg` and on `--color-surface`: **≥ 4.5:1**
- `--color-accent-ink` on `--color-accent`: **≥ 4.5:1**
- `--color-accent` on `--color-bg`: **≥ 3:1** (large text / UI components)
- `--color-focus` on `--color-bg`: **≥ 3:1**

## Spacing and type tokens

- `--space-1` … `--space-6`: 0.25rem, 0.5rem, 1rem, 1.5rem, 2.5rem, 4rem
- `--font-body`: system stack (`system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`)
- `--font-display`: same stack, heavier weight via `--weight-display: 800`
- `--radius`: 0.75rem default; themes may override
- `--max-width`: 72rem content column

## Default theme (skeleton/theme.css)

Light, neutral, high-contrast. Apps override tokens only — never component
rules — to re-skin. If a design needs a new token, add it here first, then
use it.
