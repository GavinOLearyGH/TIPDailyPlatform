# V0.1A architecture decision
Approved scope: separate project foundation, immutable reference pins and a mobile-first preview. The Course Data Contract is pending; do not create a parallel schema.

## Responsibility map
TIPCore owns neutral versioned contracts, validators, design, registry and compatibility vectors. TIPDaily owns provider/resolver, engine, gameplay, competitive policies, authoritative scoring/replay, persistence, API and administration. Course packages will hold validated metadata, scorecards, geometry, branding and scoped settings—not arbitrary scripts or a per-course game engine. Springhaven remains independent, unchanged and pinned to its own release. No legacy route changes or migration.

## Reference baseline
Source: GavinOLearyGH/TIPOS_V3.0 @ b19a34243c050cda1acfbd1901477c6a7e0c462e, Daily Challenge Pages build 0.3.0-8fab16d21f. Verified release metadata and core blob inventory. The pictured production deployment is not audited; do not assume live cPanel has this build. Use the engine folder's selective extraction plan in V0.2, with regression tests and explicit approval. No engine code runs during V0.1A.

## Foundation tooling
Native ES modules; Node built-in test runner and deterministic static build. Adopt TIPCore's independent, locally vendored pattern; no cross-product runtime dependencies. Release and vendoring records identify exact source builds rather than mutable branches. Product version, contract, package, and engine versions are independent. No private credentials, production configuration, DB connection or real data.

## Preview and safety
Static preview only at the dedicated /TIPDailyPlatform/ path. Assets are relative; no cross-origin network dependency. CSP forbids connections, workers, frames and form submissions. Explicit artifact allowlist. V0.1A does not implement course selection, local storage or even dummy rounds. Unrecognized paths/queries do not resolve to Springhaven or create new attempts. Public Pages is not an authorization boundary. In later phases, storage and caches must be separately scoped; private packages cannot be included in public artifacts. Preview does not publish activity metadata, register installs, or alter any shared navigation. The canonical normal header comes from TIPCore 0.1.7 with discovery disabled on this unregistered preview (recorded exception); existing product registry unchanged.

## Exit and follow-on gates
V0.1A: exact sources pinned; reproducible output; tests pass; responsive foundation shell, local-only asset requests, no state mutations; dedicated preview only.
V0.1B: approve Course Data Contract first. Two neutral configurations; stable IDs and versions; immutable context and direct course routing; independent daily identities, conditions and saves; negative version, invalid-course and wrong-course checks; mock authorization. No real club or production data.
V0.2: approved, versioned engine extraction/adapter and exact deterministic parity regression. Later course design and production launch require separate approval. No Springhaven/TIPmas, live website or shared product navigation changes.
