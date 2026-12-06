# P21 S3 — Adaptive navigation

Single shell, width-driven:

| Width | Mode |
|---|---|
| `< 600px` | Bottom nav: Home, My Card, Cards, Tools + floating Scan FAB |
| `600–839px` | 80px navigation rail (icon + short label) |
| `≥ 840px` | 240px drawer; collapsible to 80px (`claudevizit-nav-collapsed`) |

Primary destinations live in `primaryNavigation` (`src/main.tsx`). Favorites / Contacts bridge remain archive secondary until S4 archive IA cleanup.
