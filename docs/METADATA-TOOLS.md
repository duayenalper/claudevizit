# P16 metadata tools

| Format | Inspection | Cleaning |
|---|---|---|
| JPEG | APP1 EXIF TIFF, common camera/model/orientation/software/date/GPS IFD, XMP presence; APP13 possible IPTC | Fresh PNG, verified allowed chunk types |
| PNG | eXIf, XMP text marker, other text considered unknown | Fresh PNG, alpha retained |
| WebP | EXIF and XMP chunks | Fresh PNG where browser decodes |
| HEIC/HEIF | Metadata unsupported, native decode depends on browser | Fresh PNG only if decoded |
| Other | Unsupported | Unsupported |

Bounded TIFF pointer traversal and bounds checks; unreadable/unsupported/ambiguous source data remains unknown. Limited header scanner is not exhaustive metadata interpretation, especially proprietary tags, JPEG multi-scan data, unknown text, extended XMP and container metadata. GPS coordinate components are displayed locally; never sent to map services. GPS-only selective cleaning not implemented. Source untouched. Fresh Canvas encoding does not copy original EXIF, GPS, maker notes, thumbnails, IPTC, XMP. Output PNG signature, bounded chunk layout and allowlist checked; generated unneeded ancillary chunks (Firefox deBG observed) are removed, unknown critical chunks rejected; no extra chunks/trailing data; technical generated color/resolution chunks allowed. For verified JPEG EXIF orientation, remove header APP1 segments only from a transient decode copy and explicitly apply orientation 1–8; avoids inconsistent or double native orientation (e.g. Firefox with XMP before EXIF). Preview and output use same oriented coordinates. Other formats use native orientation; physical device pending. Color profiles may change; output may grow; visible personal data remains. Not anonymity guarantee.

PDF: read title, author, subject, keywords, creator, producer, dates and catalog XMP presence. Remove trailer Info and catalog Metadata references and associated referenced objects, reopen and verify both references absent. Does not traverse every metadata stream, hidden object, attachment, annotation, form, or visible text. Existing signatures may become invalid. Not secure PDF sanitization.
