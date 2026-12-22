# Atlantic Corridor — Landscape Construction V0.1 (Master Plan V0.4)

Preview only; separate `atlantic/` route in TIPDailyPlatform Pages. No existing course is recompiled to new geometry or loaded against this terrain. All nine V19 hole packages, gameplay controller, engine 0.1.0, TIPCore Course Contract and original Terrain Study remain unchanged. Catalog contains a link to the separate study; no product navigation changes.

## Source and rendering

The approved V0.4 draft 2 m estate terrain is encoded as an opaque 1001 × 776 RGB PNG using centimetre elevations. R*256+G−32768 gives elevation in cm, B=0; rounding error ≤0.005 m at source samples. The file is visualisation/authoring data, not a physical course artifact. The checksum, shorelines, proposed alignment control points and exact draft fairway sample masks are recorded in `atlantic/study.mjs`. Proposal data is not imported by existing hole code. The 5 m visual mesh samples this field; ground camera uses its triangle convention. The outer estate boundary blends across a 20 m strip to the existing native landscape and mountains, with no gameplay implications. Original terrain model is imported read-only for surroundings and materials.

Aerial orbit, zoom, ground viewing stations for proposed tees/landing/green sites, inlet outlook, and 5 m contour map share the preview field. The map shows draft routes as schematic lines only; no new tee, fairway, green, bunker, pin or lie geometry is admitted. Topographic map remains available where WebGL is unsupported. Both the prior study and the proposed study use their own endpoints. This preview is unplayable by intention.

## Validation

- PNG hash, coordinate sampling, coastline signs, promontory/bay/inlet, full-width dry fairway sample envelopes and grade ceiling, shared-edge continuity, no gameplay imports: `node --test tests/atlantic-landscape.test.mjs`.
- Existing checks and browser regression remain; explicit artifact allowlist includes only the seven new static preview files. Added `tests/atlantic-browser.mjs` to CI browser verification.
- The previous live artifact manifest matched the local pre-change artifact byte for byte. Diff of old and new manifests: only `app/main.mjs` changes (catalog description and link) with seven new `atlantic/` preview files. Existing admission records identical.
- Ground viewpoints are architectural review positions, not gameplay shot cameras. No gameplay tested on the draft because there are intentionally no new hole packages. The 5 m rendering mesh is a lower-resolution view of the 2 m source field.

## Next gate

Review the physical landscape from the proposed playing positions; adjust coastline or major terrain before rebuilding Holes 6–9 individually, with extensive landing-width, approach, runoff, green/bunker, camera and browser gameplay tests. Do not flatten architectural character or change engine physics to compensate for a particular corridor.
