# Safe domain migration — Duayen Tools V1.0

Current origin: https://claudevizit.duayenalper.com/ (keep operational).
Target: https://tools.duayenalper.com/ (do not assume active until DNS and HTTPS are verified).

GitHub Pages supports a single custom domain per site. Do not replace the old
domain in Settings merely to stage the new one. Provision an independent static
hosting/deployment for the new origin using this same source, then build with:

```sh
VITE_DEPLOY_ROOT=1 VITE_PUBLIC_URL=https://tools.duayenalper.com/ npm run build
```

Set DNS according to the selected hosting provider and verify domain ownership,
HTTPS, all four routes, canonical links, service worker scope and assets before
announcing the change. Existing Pages workflow automatically uses the configured
origin for the current root deployment. No CNAME or production DNS is changed
by this package.

## Data preservation

IndexedDB and localStorage are isolated by origin: a redirect or CNAME cannot
transfer browser data. Do not redirect the old origin automatically. It must
continue serving the functioning application so users can open their records
and export a JSON or encrypted CVault archive at /?tool=settings. Export workflow
templates separately from the workflow tool; preferences (including language,
theme) and optional OCR/PDF caches may need to be set up again. Keep a copy of
the original backup outside the browser.

At the new origin, use settings to import the archive, review preview and confirm.
Verify card and personal-card counts, images, networking and archive records.
Import workflow templates separately. Never delete old browser data automatically.
After users have verified migration, update public links; retain an old-origin
backup/restore path indefinitely or until an explicit retirement decision.
Use a user-initiated link to the matching new route (including query parameters),
not an unconditional cross-origin redirect. An installed PWA at the old origin
will remain a separate installation.


## 2026-12-12 — owner-approved direct cutover

The product owner confirmed that the site has no users and authorized the direct migration of the existing Pages site. The repository was renamed to `duayen-tools` and its Pages custom domain was set to `tools.duayenalper.com`. The earlier independent-hosting requirement applied to the previous user-data preservation scenario; browser storage and legacy identifiers are not deleted or silently migrated. Complete the new-host deployment and DNS/TLS verification before declaring the cutover complete.
