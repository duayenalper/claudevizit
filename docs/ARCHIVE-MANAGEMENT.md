# P5 — Archive management / Arşiv yönetimi

Contact Health is an on-device structural indicator, not proof that a number or address belongs to a person or works. The score is 35% disjoint high-confidence duplicate pairs, 30% usable contact channels, 20% valid populated contact fields, 10% identifiable name/organization, 5% intra-card consistency. Unavailable categories are excluded and remaining weights rescaled. Empty archives have no score. Missing optional email/phone is listed without independently penalizing the score. An explicit international prefix is required for automatic E.164 normalization; ambiguous local numbers remain unchanged.

Candidate indexing uses normalized name, valid international phone, and email (local part retained, domain case normalized). Matching name plus phone/email is high confidence, shared contact channel or matching name/company is possible, name-only or company-only is weak. Job title and street/city matches are supporting explanations. Conflicting names are never high. Pairs are independent; no transitive clustering. Keys with more than 50 contacts are flagged instead of enumerated. At most 50,000 distinct candidate comparisons are evaluated; an analysis warning indicates the limit. Repeated phone numbers carrying different types are flagged but not silently collapsed. Ignore records use the matching field snapshot. Compare before approving, choose conflicting single fields, or explicitly retain only the chosen record (with a loss warning). Merge plans keep unique multi-value fields, notes, tags and photos; oversized merges are rejected, not truncated. Bulk plans exclude conflicting single fields and overlapping pairs. Up to 200 contacts / 20 MiB photo data per undoable operation. Undo lasts one minute in memory, rejects newer card/relation changes, and is not included in a backup.

Advanced filters, sorting, grouping, smart lists and batch actions are in the archive. Smart lists store filter rules, never copies. Grouping uses display-only normalization. The archive view is paginated. All data remains local.

Normal deletion moves the card and its P4 relationships into a separate IndexedDB snapshot; no active query/export sees them. Restore preserves the original ID and rejects identity or relationship conflicts. Expiration is 30 days, checked when the application starts; no guaranteed background cleanup. Permanent deletion removes the local snapshot only, not external backup files. Full JSON backups now include optional archiveTools (trash with relationships, smart lists, ignored suggestions), and changes are fingerprinted. Existing backups without this field still load; active/trash conflicts preserve existing state. Normal contact exports and Artifact transfer do not include trash or tools. Backups may contain deleted data and must be stored carefully.

Contact Bridge reuses the same analysis. Temporary edits stay in memory; original files are untouched. Non-VCF workspace contacts can be normalized; original VCF blocks support conservative plain telephone/email value edits while preserving unknown properties and property parameters; encoded/folded values and distinct labeled entries are retained. Explicit merging uses P2's warning about conversion and possible loss of extra metadata.

## Physical acceptance checklist (not performed by automated browser tests)
On iPhone Safari and Android Chrome, use synthetic 100/1,000/5,000/10,000-contact files.
- Analyze, inspect score/categories and candidate reasons, compare in portrait and landscape.
- Select conflicting fields, preview/approve one and multiple non-overlapping merges, undo and verify relationships.
- Group by company/city, combine filters, save/reopen/edit smart lists, batch tag/favorite/event operations.
- Trash single and multiple contacts, verify active follow-up/event counts, restore with original relationships, confirm permanent deletion.
- Import VCF in Bridge, inspect health, merge with conversion warning, export a new file and verify unchanged original file.
- Repeat offline and after PWA update; check full backup round-trip including trash, smart lists and ignored suggestions.
- Verify keyboard/focus, VoiceOver/TalkBack, Turkish/English, light/dark theme, and system downloads.

No external verification API, server, analytics, or new dependency.

## Synthetic benchmark (local Node process, fake-indexeddb, no photos)
Recorded run, milliseconds; values are illustrative, not physical mobile measurements.

| Contacts | Health (incl. candidate indexing) | Filter + group | Batch update | Trash | Restore |
|---:|---:|---:|---:|---:|---:|
|100|2|0|4|8|20|
|1,000|21|2|23|51|142|
|5,000|76|2|124|218|761|
|10,000|153|5|278|448|1,302|

The data uses unique synthetic names and email addresses. Common-key buckets, photos and actual device storage speed may produce different results.
