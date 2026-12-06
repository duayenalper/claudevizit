# P21 Identity shell

Card-first digital identity UI for the default app entry (`/claudevizit/` with no `tool`).

## Primary surface

- `src/IdentityApp.tsx` + `src/components/{layout,card,tools}` + `src/hooks/useLocalProfile.ts`
- TopNav: **Kartvizitim | Araçlar**, theme cycle, TR/EN
- Default view: share-ready `BusinessCardView` (single filled CTA = VCF); edit via drawer only
- Tools grid (5): CardScanner (local OCR + Claude manual Artifact/JSON), Smart QR, Email signature, vCard, Avatar optimizer
- Persistence: existing Dexie `personalCards` (not bare localStorage for the card). Settings remain `kartvizit-settings`.
- Claude Mode B: **no Vision API key / automatic upload** — same Artifact link + paste JSON contract as `ClaudeScan`

## Legacy deep links (CI / advanced)

| Route | UI |
|---|---|
| `?tool=home` | Previous ToolCenter home / bento |
| `?tool=tools` | Full tools catalog |
| `?tool=my-card` | Full studio (MyBusinessCard) |
| engines (`target`, `pdf-*`, …) | Unchanged lazy tools |

Identity micro-routes: `id-tools`, `card-scan`, `qr-tool`, `email-sig`, `vcard-tool`, `avatar-opt`.

## Gates

- Unit: `tests/identity-shell.test.ts`
- E2E: `tests/p21-acceptance.spec.ts` (identity + legacy deep-link checks)
