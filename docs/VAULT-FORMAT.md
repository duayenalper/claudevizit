# CVault v1

Binary container, .cvault (not a password-protected interoperable ZIP).
Offsets: 0–7 ASCII CVAULT01; 8–23 random 16-byte salt; 24–35 random 12-byte nonce; 36 onward AES-256-GCM ciphertext with appended 128-bit authentication tag. Entire 36-byte header is authenticated additional data. Key derived locally with PBKDF2-HMAC-SHA256, 600,000 iterations, UTF-8 password as entered (no normalization). Fixed parameters by version; unknown versions rejected. No stored password/key or plaintext personal metadata in header. Filename and ciphertext length remain visible. Strong passphrases remain important.

Plaintext is a ZIP with exactly one vault.json entry (UTF-8 manifest), compressed with fflate 0.8.3 (MIT; already used transitively by spreadsheet dependencies). Manifest: version=1, appVersion, createdAt ISO date, kind=application|contacts, scope=full|light, data. Application data is existing kartvizit v1 full JSON contract; contacts data is VCF text. No Artifact contract change. Validate the schema before sealing; validate authentication, ZIP structure/size and schema before any restore write. Declared expansion and actual streamed output bounded to 64 MiB; container bounded to 68 MiB. No arbitrary path extraction. Standard JSON remains unchanged.

Worker termination discards in-progress computation; database restoration is atomic and not advertised as interruptible. Password and key references are not persisted; JavaScript cannot guarantee complete physical memory erasure.

References: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html (PBKDF2-HMAC-SHA256 work factor), https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams (GCM nonce, tag and additional data).
