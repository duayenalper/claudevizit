# P21 S1 — M3 design tokens

Source: `src/design-tokens.css`. Light and dark (`data-theme` + `prefers-color-scheme`) share the same semantic names.

## Canonical colors

| Token | Light | Dark | Role |
|---|---|---|---|
| `--primary` | `#4340B4` | `#BEC2FF` | CTA, active badges |
| `--on-primary` | `#FFFFFF` | `#10097A` | Text/icons on primary |
| `--primary-container` | `#E0E0FF` | `#2B279A` | Active nav capsule, chips |
| `--surface` | `#FCFBFD` | `#121218` | Main workspace |
| `--surface-container-low` | `#F6F5FA` | `#1A1A22` | Sidebar / secondary panels |
| `--surface-container-high` | `#ECEBF4` | `#282834` | Search, menus, drawers |
| `--outline-variant` | `#C7C5D0` | `#464652` | 1px card edges |
| `--tertiary` | `#006B5E` | `#6CD8C6` | Privacy / offline-ready accent |

## Category pastels

`--cat-image-*`, `--cat-pdf-*`, `--cat-doc-*`, `--cat-workflow-*` (bg/fg). Defined for later tool cards; not required to be wired in S1 UI.

## Legacy aliases

Existing UI keeps `--bg`, `--soft`, `--nav`, `--line`, `--blue`, `--primary-text`, etc. They map onto M3 tokens so `styles.css` and Artifact CSS do not need a mass rename in S1.

## Acceptance (S1)

- Brand DNA `#4340B4` on light primary.
- Dark OLED-oriented surface `#121218`.
- No new backend, fonts, or navigation behavior in this step.
