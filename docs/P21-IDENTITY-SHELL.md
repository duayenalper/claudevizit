# P21 Identity shell

Card-first digital identity UI for the default app entry (`/claudevizit/` with no `tool`).

## Primary surface

- `src/IdentityApp.tsx` + `src/components/{layout,card,tools}` + `src/hooks/useLocalProfile.ts`
- TopNav: brand + theme cycle + TR/EN
- BottomNav (5): **Ben · QR · Tara (oval center) · İmza · Daha**
- Home: compact **Ben** card (no profile photo) + scrollable **Kartvizitler** directory from Dexie `cards`
- Contact row opens a side/bottom sheet with prev/next; scan save returns to home and opens the new card
- Default seed profile is **Ben** (`claudevizit-identity-sample-v2`); legacy Ada sample migrates when it is the only personal card
- Persistence: existing Dexie `personalCards` + archive `cards`. Settings remain `kartvizit-settings`.
- Claude Mode B: **no Vision API key / automatic upload** — same Artifact link + paste JSON contract as `ClaudeScan`

## Legacy deep links (CI / advanced)

| Route | UI |
|---|---|
| `?tool=home` | Previous ToolCenter home / bento |
| `?tool=tools` | Full tools catalog |
| `?tool=my-card` | Full studio (MyBusinessCard) |
| `?incoming=ready\|error` | Legacy shell + IncomingContent (share-target) |
| engines (`target`, `pdf-*`, …) | Unchanged lazy tools |

After share-target handoff, IncomingContent rewrites the URL to `?tool=home` so reload stays on the legacy shell. Identity micro-routes: `id-tools` (home), `card-scan`, `qr-tool`, `email-sig`. Legacy `vcard-tool` / `avatar-opt` stay on the identity shell but open home.

## Gates

- Unit: `tests/identity-shell.test.ts`
- E2E: `tests/p21-acceptance.spec.ts` (identity + legacy deep-link checks)
