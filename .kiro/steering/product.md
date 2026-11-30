---

## inclusion: always

# Bonesmith — Product Overview

## What Bonesmith is

Bonesmith is a zero-dependency static-site skeleton: one lean template
(HTML shell, CSS custom-property theming, JSON content files, and a small
component set) from which complete, distinct websites can be assembled by
swapping content JSON and theme tokens only. No build step, no framework,
no network calls at runtime. It works from `file://` and on GitHub Pages.

## Why it exists

Most small sites (event pages, product landing pages, portfolios) do not need
a framework, a bundler, or a hosting bill. They need a page that loads
instantly, works offline, is accessible, and can be re-skinned in minutes.
Bonesmith is the skeleton; content and theme are the flesh.

## Target users

- Indie makers and solo founders shipping a landing page this week.
- Event organizers who need an RSVP/schedule page without a SaaS tool.
- Anyone who wants a site they fully own, with zero running cost.

## Proof: two apps from one skeleton

1. **Haunted House Party** (`app-haunted-house/`) — a Halloween event site:
   schedule, RSVP form, costume-contest voting persisted in localStorage.
2. **Toolkit Store** (`app-toolkit-store/`) — a digital-product landing
   page: pricing tiers, FAQ accordion, free-sample download section.

Both apps share the skeleton's shell, components, and theming system. They
differ only in content JSON, theme tokens, and small page-specific glue.

## Product principles

- **Zero dependencies.** No npm packages, no CDN links, no web fonts.
- **Offline-first.** Every page must render and function with no network.
- **Content as data.** All copy lives in JSON; HTML is structure only.
- **Accessible by default.** WCAG AA contrast, semantic landmarks, keyboard
  operable controls, visible focus.
- **Boring on purpose.** Plain HTML/CSS/JS that will still work in 10 years.
