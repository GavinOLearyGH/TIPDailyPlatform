# TIPDaily Platform — V0.2B.6 compact Patchman disclosure

Independent multi-course virtual golf platform for The Irish Par (TIP Games). Two original synthetic validation holes (par 3 and par 4) using exactly TIPDaily Engine 0.1.0. TIPLinks front-nine connected practice preview (Coastal Corridor Reconstruction V0.1); no official play, real player data, auth, services or production deployment. Springhaven remains permanently independent.

## Local development
Node 20+; no runtime dependencies or network required.
```sh
npm run check
npm run compile:courses
npm run preview
```
Open /TIPDailyPlatform/ and select Play test holes. For browser tests install Playwright/Chromium as in .github/workflows/verify.yml, then run test:browser, test:engine-browser, test:lab-browser.

## Evidence and architecture
- [TIPLinks Coastal Corridor Reconstruction V0.1](docs/tiplinks-coastal-corridor-v01.md)
- [TIPLinks Front Nine Completion V0.1](docs/tiplinks-front-nine-v01.md)
- [TIPLinks Fairway Architecture & Ground Game V0.1](docs/tiplinks-fairway-architecture-v01.md)
- [TIPLinks Hole 4 V0.1 — The Descent](docs/tiplinks-hole4-v01.md)
- [TIPLinks Hole 3 V0.1 — The Summit](docs/tiplinks-hole3-v01.md)
- [V0.2B.1 gameplay experience alignment](docs/gameplay-alignment.md)
- [V0.2B course construction workflow and specification](docs/course-construction.md)
- [V0.1B architecture](docs/architecture.md)
- [V0.2A engine verification report](docs/engine-extraction.md)
- [Release metadata](release.json)
- [Course contract pins](vendor/tipcore-course/pins.json)
- [Shared UI pins](vendor/tipcore/pins.json)
- [Engine baseline](engine/baseline.json) (read-only reference, not a dependency)
- [Engine runtime manifest](engine/releases/0.1.0/manifest.json)

Public Pages publishes the V0.1B public fixture/redacted validation catalog plus an explicitly public practice-only lab; no restricted assets, reference/testing vectors, records or third-party runtime requests. Browser session state is memory-only. No shared product navigation or activity status. Back-nine construction and production release require separate approval.
