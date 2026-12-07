# P21 Identity shell — one-screen hub

Practical digital-identity home for the default app entry (`/claudevizit/` with no `tool`).

## Primary surface

- `src/IdentityApp.tsx` + `src/components/{layout,hub,card,tools}` + `useLocalProfile` / `useArchiveCards`
- Sticky TopNav: brand · **Kimlik merkezi** · theme · TR/EN (no tab split)
- Single hub screen:
  1. **Compact own card** (no hero photo) — VCF + QR + edit drawer
  2. **Quick tools** — Scan · Smart QR · Email signature · Import/Export
  3. **Collected cards** — local archive list, multi-select → VCF to phone contacts
- Transfer panel (`?tool=id-transfer`): iPhone/Android tips, open VCF/CSV/XLSX or contact picker, export VCF/share, optional archive write (existing Contact Bridge services)
- Persistence: Dexie `personalCards` + `cards`. Settings remain `kartvizit-settings`.
- Claude Mode B: **no Vision API key / automatic upload** — Artifact link + paste JSON

## Legacy deep links (CI / advanced)

| Route | UI |
|---|---|
| `?tool=home` | Previous ToolCenter home / bento |
| `?tool=tools` | Full tools catalog |
| `?tool=my-card` | Full studio (MyBusinessCard) |
| `?tool=bridge` | Full Contact Bridge |
| `?incoming=ready\|error` | Legacy shell + IncomingContent (share-target) |
| engines (`target`, `pdf-*`, …) | Unchanged lazy tools |

Identity micro-routes: `id-tools` (hub), `card-scan`, `qr-tool`, `email-sig`, `vcard-tool`, `avatar-opt`, `id-transfer`.

## Gates

- Unit: `tests/identity-shell.test.ts`
- E2E: `tests/p21-acceptance.spec.ts` (hub + legacy deep-link checks)
