# TIPDaily Platform — V0.1A

Independent multi-course virtual golf platform foundation for The Irish Par (TIP Games). Strategy V1.5; reference approval dated 19 December 2026.

**Foundation preview only — not a playable game.** Springhaven stays independently deployed. Nothing in this repository uses its live services or official player data. No course or membership implementation is included.

## Run locally
Requires Node 20+. No package installation or network is required for the build or unit checks.

```sh
npm run check
npm run preview
```

Open the printed /TIPDailyPlatform/ URL. Stop the local server with Ctrl+C. Optional real-browser regression: install Playwright with Chromium in your test environment, then run `npm run test:browser` (uses a separately installed Playwright; the product has no runtime packages).

## Source and release boundaries
- [release.json](release.json): exact project, engine-reference, TIPCore, Activity Status, registry and design version pins.
- [engine/baseline.json](engine/baseline.json): verified immutable Springhaven Pages reference inventory, not live cPanel source or an integrated engine.
- [vendor/tipcore/pins.json](vendor/tipcore/pins.json): byte-verified TIPCore 0.1.7 slices. Registry is unchanged and discovery disabled locally pending registration approval.
- [docs/architecture.md](docs/architecture.md): ownership, engine-reuse plan and compatibility gates.
- [docs/release.md](docs/release.md): deployment and verification procedure.

The static build copies an explicit allowlist into `dist/`. Publish only that output to this repository's dedicated Pages branch; never publish Springhaven assets or any other project. No PWA install or service worker, API, course data, activity status publication, player identity, storage operation or production endpoint is enabled. No runtime network dependencies.

V0.1B begins only after the TIPCore Course Data Contract is agreed. It will add two neutral synthetic course configurations and exercise context/version/storage isolation. Engine extraction and deterministic shot/replay parity follow in V0.2.
