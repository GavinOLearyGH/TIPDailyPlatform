# TIPDaily Platform — V0.1B

Independent multi-course virtual golf platform foundation for The Irish Par (TIP Games). Strategy V1.5. **Preview only — no gameplay engine or real player data.**

## Local development
Node 20+; no runtime dependencies or network required.
```sh
npm run check
npm run preview
```
Open the printed /TIPDailyPlatform/ URL. For the real-browser suite use Playwright/Chromium (see .github/workflows/verify.yml), then `npm run test:browser`.

## Evidence and architecture
- [Architecture](docs/architecture.md): responsibilities, pins, catalogue, history, access and persistence.
- [Release procedure](docs/release.md): test and Pages boundaries.
- [Release metadata](release.json): exact platform and reference versions.
- [Course slice pins](vendor/tipcore-course/pins.json): exact official TIPCore 0.2.0 artifact source.
- [Existing TIPCore pins](vendor/tipcore/pins.json): preserved TIPCore 0.1.7 UI, registry and identity.
- [Engine baseline](engine/baseline.json): read-only Springhaven reference; not a dependency.

Public Pages publishes Course A and redacted Course B validation results only. Both full synthetic fixtures are tested locally. Browser demo state is memory-only, reset on reload; no browser storage, PWA, network services or activity status. Springhaven remains permanently independent. V0.2A is gated on V0.1B's successful verification; V0.2B requires separate approval.
