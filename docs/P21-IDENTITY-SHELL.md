# P21 Identity shell

Card-first digital identity UI for the default app entry (`/claudevizit/` with no `tool`).

## Primary surface

- `src/IdentityApp.tsx` + `src/components/{layout,card,tools}` + `src/hooks/useLocalProfile.ts`
- TopNav: brand + theme cycle + TR/EN (single screen; no Kartvizitim/Araçlar tabs)
- Default view: share-ready `BusinessCardView` + compact tools (Smart QR, Email signature) on one screen
- Card actions: full-screen QR, copy, scan; VCF CTA on the card
- Persistence: existing Dexie `personalCards` (not bare localStorage for the card). Settings remain `kartvizit-settings`.
- Claude Mode B: **no Vision API key / automatic upload** — same Artifact link + paste JSON contract as `ClaudeScan`
- Removed from identity tools: vCard micro-tool, Avatar/logo optimizer (VCF remains on the card CTA)

## Legacy deep links (CI / advanced)

| Route | UI |
|---|---|
| `?tool=home` | Previous ToolCenter home / bento |
| `?tool=tools` | Full tools catalog |
| `?tool=my-card` | Full studio (MyBusinessCard) |
| `?incoming=ready\|error` | Legacy shell + IncomingContent (share-target) |
| engines (`target`, `pdf-*`, …) | Unchanged lazy tools |

After share-target handoff, IncomingContent rewrites the URL to `?tool=home` so reload stays on the legacy shell. Identity micro-routes: `id-tools` (same single screen), `card-scan`, `qr-tool`, `email-sig`. Legacy `vcard-tool` / `avatar-opt` stay on the identity shell but open the home screen.

## Gates

- Unit: `tests/identity-shell.test.ts`
- E2E: `tests/p21-acceptance.spec.ts` (identity + legacy deep-link checks)
