# Roadmap 1 physical device acceptance — pending
Use synthetic contacts only, fresh test profile and separately backed-up test data. Record model, OS/browser version, installed PWA or browser mode, version/commit, time, pass/fail, screenshot and reproduction. Each item below must be run in iPhone Safari, iPhone home-screen PWA, Android Chrome and installed Android PWA where supported. No physical device was available during this audit.

| Test | Expected |
|---|---|
| 1. Install / first launch | Existing PWA identity preserved; onboarding skip/scan work |
| 2. Camera permission and cancellation | Camera/permission prompt; no false success |
| 3. Gallery | Supported photo preview; malformed file handled |
| 4. Offline OCR | Download resources online; airplane mode; reopen and scan |
| 5. Multi-card scan | Independently review each result |
| 6. Front/back, crop and rotate | One record with intended images |
| 7. Contacts VCF export | Source file opens in Bridge; review supported fields |
| 8. Import VCF into destination contacts | OS contacts app, verify names/count/fields; no direct app write claimed |
| 9. File share | System menu; cancel isn't success |
| 10. WhatsApp manual share | User chooses recipient; no automatic send |
| 11. vCard QR | Independent phone reads only visible fields |
| 12. PNG export | Opens and displays as intended |
| 13. ICS import | Date/time verified in target calendar |
| 14. Follow-ups/events | Record interaction, complete follow, event link retained |
| 15. Duplicate comparison/merge | Explicit confirmation and relations retained |
| 16. Trash/restore | Active count decreases and returns; relationships preserved |
| 17. Full backup | File downloaded, check external copy separately |
| 18. Restore full backup | Separate test profile; verify all module records |
| 19. Large file | 100/1,000/5,000/10,000 synthetic contacts; note timing/memory |
| 20. Offline insights | Correct active counts and numeric reports |
| 21. PWA update | Install previous build, seed synthetic data, deploy new build, accept update |
| 22. Post-update records | Verify contacts/photos/profiles/events/trash/backup status |
| 23. Accessibility and layouts | VoiceOver/TalkBack, keyboard, contrast, long values, both languages/themes |
| 24. Static guides | Direct entry, refresh, links, public QR and offline after precache |

Do not erase actual user data. If hardware/browser capability is unavailable, mark unsupported rather than pass. See MOBILE-ACCEPTANCE.md for OCR-specific checks.

P14 document scanning external checklist: see P14-DEVICE-ACCEPTANCE.md. All actual iOS and Android checks remain pending until physical validation.

P15 PDF tools external checklist: see P15-DEVICE-ACCEPTANCE.md; actual mobile devices and low-memory/OS handling remain pending.

P16 external checklist: P16-DEVICE-ACCEPTANCE.md. Actual mobile device acceptance pending.

P17: see [batch device acceptance](P17-DEVICE-ACCEPTANCE.md). External verification pending.

P18: see P18-DEVICE-ACCEPTANCE.md; physical and real host validation pending.

P19: see P19-DEVICE-ACCEPTANCE.md; actual isolated browser receiver acceptance is separate from physical cross-device sharing.

## P20 consolidated priorities (external pending)
| ID | Priority | Device | Preparation and action | Expected evidence |
|---|---|---|---|---|
| P20-D1 | Critical | iPhone 13 Safari/PWA | synthetic contact; install, scan, save, backup, update and restore | screen recording + non-sensitive backup counts, no lost record |
| P20-D2 | Critical | Android Chrome/PWA | synthetic image/PDF; prepare resources, offline reopen, convert, download | correct bytes/pages, download/share outcome |
| P20-D3 | Platform | iPhone 13 Safari/PWA | synthetic GPS photo and document; strip metadata, redact, export | independent metadata and pixel/text checks |
| P20-D4 | Platform | macOS Safari, desktop Chromium, Firefox | synthetic workflow ZIP; import preset, execute, retry | correct extracted files, no overflow |
| P20-D5 | Platform | iPhone/Android | synthetic five-question bank; manually transfer to Duayen PDF | order and answer key match |
| P20-D6 | Platform | real Claude account | synthetic business card and manual Artifact JSON transfer | explicit transfer and review; no auto archive write |
| P20-D7 | Later | all | larger allowed synthetic batches, zoom, screen reader | timings, limits, screenshots of failures |

Use isolated browser profiles, keep originals, avoid real sensitive data. Record device/OS/browser, commit and exact failed step; do not count unperformed tests.

P20-FINAL external priorities refined: first iPhone 13 Safari then installed PWA; Android Chrome then installed PWA. On each record actual camera capture, file chooser/download and system share, VCF OS import, multi-tool offline reopen and SW update preserving records/templates; then large PDF within existing limits and memory pressure. Test native share cancellation separately. Real Claude Artifact must verify actual host/manual JSON transfer and explicit archive consent. Record OS/browser/build/screenshots without sensitive data; emulation remains separate. All physical tests pending.
