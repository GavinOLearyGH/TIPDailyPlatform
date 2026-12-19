# V0.1B release procedure and verification

1. Confirm dedicated GavinOLearyGH/TIPDailyPlatform and preview-only release. Nothing outside this repository may be changed.
2. Run `npm run check` (serial test files because deterministic build regression regenerates dist). The suite includes 8 V0.1A regressions, 11 platform multi-course cases, and 55 pinned TIPCore contract checks adapted only for vendored paths; the original two TIPCore-specific distribution/legacy checks are replaced by platform pin and allowlist tests.
3. Run `npm run test:browser` with Playwright/Chromium. CI runs Node 22 and browser smoke for six portrait/desktop widths plus compact portrait and landscape, touch/keyboard, valid/revision/invalid routes, memory reset, storage/network isolation.
4. Commit source separately for V0.1B. Publish only dist to this repository's existing gh-pages branch, include the source commit in the deployment message. No private fixtures, real-course data or engine in public artifact. Verify Pages release title and course route; a Git commit alone is not verification.
5. Engine extraction V0.2A is permitted only after all V0.1B gates pass. Stop on parity/isolation blockers. Roll back preview via normal dedicated gh-pages revert only, never touch Springhaven or another product.

Limitations: descriptor fixtures do not include playable geometry. Browser simulation is memory-only; B full fixture validation is local/CI only, with a redacted public projection. Mock access is not authentication. No production services, credentials, persistent storage or player records.
