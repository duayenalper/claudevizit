# P21 S2 — Typography

Self-hosted **Plus Jakarta Sans** (display/headlines) and **Inter** (body/labels). No font CDN; latin + latin-ext woff2 under `src/assets/fonts/` for Turkish glyphs and offline PWA precache (`woff2` in VitePWA globPatterns).

## Scale (CSS variables in `design-tokens.css`)

| Token | Spec | Use |
|---|---|---|
| `--font-display-sm` | Jakarta 700 / 36·44 | Hero |
| `--font-headline-md` | Jakarta 600 / 28·36 | Page titles (`h2`) |
| `--font-title-lg` | Jakarta 600 / 22·28 | Section / bento (`h3`) |
| `--font-title-md` | Inter 600 / 16·24 | Tool cards (`h4`) |
| `--font-body-md` | Inter 400 / 14·20 | Body (`p`) |
| `--font-label-lg` | Inter 500 / 14·20 | Buttons, tabs |
| `--font-label-sm` | Inter 500 / 11·16 | Badges, shortcuts |

Stacks: `--display-font`, `--body-font`. Utilities: `.typo-label`, `.typo-label-sm`.

## License

OFL-1.1 — see `THIRD_PARTY_NOTICES.md`.
