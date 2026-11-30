# Local insights and discovery
Insights derives counts from active cards and networking rows only; no new database table, telemetry, or persistent statistics. Dates use local calendar days, current and previous month, rolling inclusive day windows, and active-card creation dates, not historical archive size. Future and invalid creation dates are omitted from time bins. Follow-up completion excludes cancellations: done / (done + pending). Event counts use explicit event links, and interactions have no event ID so are not attributed to events. Health reuses P5 and ignored suggestions. JSON, CSV and PNG summaries contain only numerical aggregates and a period identifier. Sharing is explicit. No names, notes, photos or identifiers are exported.

## Physical device acceptance (not run)
On iPhone Safari and Android Chrome, open public guides and deep links, install the unchanged PWA, create synthetic contacts, switch periods and open follow-ups/health, export and share all report formats, decode the public product URL QR separately from personal vCard QR, test offline and verify records after an update. Verify accessibility, keyboard, contrast, portrait layout and long labels. Browser emulation is not physical testing.

## Synthetic benchmark
Latest measured Node run: 100 records 2 ms; 1,000 records 24 ms; 5,000 records 66 ms; 10,000 records 111 ms (derived statistics and 12-month bins, no photos). Not physical mobile or startup measurements. Insights is lazy-loaded; distributions display the top 20 categories.
