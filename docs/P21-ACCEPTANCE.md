# P21 acceptance — COMPLETE (software gate)

Evidence base (S0–S11 + CI hotfix): `acbc834614984cf1ef10bd5976a079bc7d546e23`. S12 acceptance commit: `bf8b186d1de321f154eba8d038c0ca9eee64e753` (docs + checklist e2e only). Node `v22.23.5` / npm `10.9.9`. Local-first static PWA; no accounts, backend, or automatic upload added in P21.

Record date: **2026-12-06 21:56 Europe/Istanbul**.

## Checklist

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | M3 light/dark tokens + typography live | **PASS** | `design-tokens.css` light/`data-theme=dark`; S12 e2e asserts `--primary`/`--surface`/`--font-headline-md` and dark `color-scheme` |
| 2 | Adaptive nav: mobile bottom, tablet rail, desktop drawer | **PASS** | CSS breakpoints + S12 e2e (mobile `.bottom-nav`, desktop `.sidebar`, mid-width rail via `data-nav`) |
| 3 | Kartvizitim primary nav; Archive not My-Card-embedded | **PASS** | `primaryNavigation` = Home · Kartvizitim · Arşiv · Araçlar; S12 e2e |
| 4 | Home bento + live quick-card widget | **PASS** | `.home-bento-hero` + `.quick-card-widget`; S12 + p20-product |
| 5 | Top-bar ready pill + persistent footer | **PASS** | Offline status pill + `.app-footer` `v1.0.0`; S12 e2e |
| 6 | Single tools catalog + chips; no Standart/Gelişmiş split | **PASS** | ToolCenter chips only; S12 asserts no Standard/Advanced catalog copy |
| 7 | Cmd/Ctrl+K command palette | **PASS** | Top-bar opens palette; Esc closes; S12 e2e |
| 8 | Studio split + grouped privacy | **PASS** | Desktop `.studio-split`; privacy 3 groups; S12 e2e |
| 9 | Quick tool drawer | **PASS** | Home shrink-photo drawer ~800px, no route change; S12 + p20-product |
| 10 | Unified share + local backup; no account UI | **PASS** | Share hub dialog; no account/cloud/Passkey/Google copy; archive/settings export kept |
| 11 | lint / typecheck / test / build / build:artifact / e2e | **PASS** | See Automated results |
| 12 | P20 contracts / IndexedDB / Artifact regression | **PASS** | Manifest `id` `/kartvizit/`, `scope` `/claudevizit/`; Dexie versions 1–6 unchanged in this tree; Artifact build OK; full Chromium e2e green |

## Automated results (this tree)

| Gate | Outcome |
|---|---|
| `npm run lint` | PASS |
| `npm run typecheck` | PASS |
| `npm test` | **217/217** PASS |
| `npm run build` | PASS · main `index-BEFogXjW.js` ≈ 509.73 KiB (gzip ≈ 163.44 KiB) · CSS ≈ 60.21 KiB · SW precache 147 / 2711.38 KiB · SEO 89 canonical / 88 unique |
| `npm run build:artifact` | PASS · Artifact JS ≈ 454.14 KiB (gzip ≈ 132.87 KiB) |
| `npx playwright test` (full Chromium desktop + mobile) | **230/230** PASS (~6.5 min, 1 worker) |
| of which `tests/p21-acceptance.spec.ts` | **2/2** PASS |
| of which `tests/p20-product.spec.ts` | **10/10** PASS |

## Explicit non-claims

- Pages **deployment** not verified in this gate; do not infer live site from local PASS.
- Physical iPhone/Android and real-user acceptance remain external.
- Full historical P12–P19 OCR/benchmark numeric suites were not re-executed in S12; P20 FINAL remains the prior software baseline for those engine numbers.
- CI on stacked PRs (#29 hotfix, #30 S11, this S12 PR) must be recorded independently when green.

## Identity shell follow-up

Default entry (`/` without `tool`) is the card-first Identity shell (`docs/P21-IDENTITY-SHELL.md`). Legacy home/catalog/studio remain on `?tool=home|tools|my-card`. Claude scan stays manual Artifact transfer (no API-key Vision upload). Re-verify e2e on the Identity PR tree before claiming live deployment.

## Closure

P21 M3 UI redesign software acceptance for S0–S12 checklist items above is **COMPLETE** under Chromium desktop/mobile emulation on the tested tree. Roadmap packages after P21 are out of scope.
