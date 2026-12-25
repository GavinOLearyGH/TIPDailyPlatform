# TIPDaily Platform — V0.2B.6 compact Patchman disclosure

Independent multi-course virtual golf platform for The Irish Par (TIP Games). Two original synthetic validation holes (par 3 and par 4) using exactly TIPDaily Engine 0.1.0. TIPLinks full 18-hole connected practice preview (Full Estate Landscape & Visual Identity Phase D); no official play, real player data, auth, services or production deployment. Springhaven remains permanently independent.

## Course Development Playbook

[Open the developer playbook on Pages](https://gavinolearygh.github.io/TIPDailyPlatform/course-development/) · [source](course-development/index.html).

This is the reusable stage-gated workflow for future original courses, with architecture, landscape, construction, validation and release standards and copyable kickoff/milestone prompts. It is based on TIPLinks through Phase D, not a finished-course or production sign-off. Use it alongside the current course-construction framework and release pins.

## Marketing & Partnership Playbook V1.0

[Open the marketing review on Pages](https://gavinolearygh.github.io/TIPDailyPlatform/marketing-partnerships/) · [source](marketing-partnerships/index.html) · [evidence refresh and governance](docs/marketing-partnerships.md).

Companion to the course development playbook: positioning, anonymised Springhaven aggregate snapshot, offering catalog, conversation briefs, fundraising scenarios, reusable sales assets and prompts. Review only; no player records or source SQL are published.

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

Public Pages publishes the V0.1B public fixture/redacted validation catalog plus an explicitly public practice-only lab; no restricted assets, reference/testing vectors, records or third-party runtime requests. Browser session state is memory-only. No shared product navigation or activity status. Further course refinement and production release require separate approval.

- TIPLinks Daily Weather & Atlantic Playing Conditions V1.0: [Playable weather review](https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-daily-weather/) · [weather integration detail](docs/tiplinks-daily-weather-v10.md). Independent archive and existing engine cap; no official play.

### TIPLinks V0.1 — Brand & Ecosystem Alignment

The registered [TIPLinks player home](https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-estate-vegetation/) and [Atlantic conditions](https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-daily-weather/) use the isolated TIPCore 0.4.0 / Registry 2.0.0 slice and Heritage V1.1 player identity. The platform catalog, construction and partnership tools retain their existing pins. The exact course/engine/weather artifacts have not changed. No official scoring, persistence or activity producer is enabled. See [release scope and verification](docs/tiplinks-brand-v01.md).

### TIPLinks V0.2A — Player Homepage & Round Format Selection
The registered [TIPLinks player homepage](https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-estate-vegetation/) separates Play, Practice and Explore. Format previews use the same existing course/conditions and start at the selected opening hole; round-specific completion/scoring are deferred. See [V0.2A scope and verification](docs/tiplinks-player-v02a.md).

### TIPLinks V0.2B — The Round Experience
The player homepage now leads to bounded 1-, 3-, front/back 9- and 18-hole rounds. Scores and penalties are taken from verified individual engine sessions; cumulative scorecard, locked conditions and final results are in-memory only. See [Player Round Experience](docs/tiplinks-player-v02b.md).
