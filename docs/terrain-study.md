# TIPLinks — Digital Terrain Study 0.1.0

**21 December 2026 · Terrain-only architectural review**  
Platform V0.2B.6 remains the playable baseline; the study is a separate static preview under `terrain/`. It is not a course, geometry artifact, admitted package or engine release. No official play, routing, hole IDs, pars, tees, fairways, greens, hazards, pins or artwork for finished golf holes exist.

## Authoring authority

The approved Landscape Master Plan V0.1 established a fictional Irish Atlantic estate. Its aerial was a visual brief, not surveyed geometry. This first digital study makes the dimensional decisions explicit:

- 2,000 × 1,550 m rectangular envelope (310 ha including water); origin at NW; X east, Z south, Y up, metres; conceptual north −Z; sea datum Y=0. West-southwest prevailing wind remains design intent only.
- One deterministic, seeded analytic elevation field in `terrain/model.mjs`. A curving coastal boundary separates an elevated NW promontory, a sandy bay with elongated irregular dune ridges, connected lowlands, valleys and higher NE ridge. Seed and scale are versioned; no samples are fitted to an image.
- Nominal 5 m world grid (401 × 311 unique nodes, 124,711 samples). 56 rectangular 250 m sample windows, last southern row 50 m deep. Edges repeat the same global samples; there is no per-tile procedural seed or independent vertical offset. Float32 tile samples, implicit grid geometry. Study interpolation is triangular using its specified diagonal. Any eventual 1 m gameplay grid must use the pinned engine's exact interpolation and compiled package validation, not simply adopt this visual mesh.
- Land range 0–43.73 m; seabed down to −18 m (displayed as sea surface at 0). Approximately 244 ha dry land measured on 5 m cells, **not playable acreage** or a development boundary. About 81% of above-water sampled nodes have adjacent-axis grade under 10%; this is only a broad landform indicator. Very steep coastal reserve (>65% adjacent-axis grade at a few 5 m samples); maximum observed interior grade beyond 80 m inland is ~52%. No local gameplay safety certification or pin-grade approval is implied. Future routing needs explicit reserve boundaries and 1 m refinement.
- Visual materials are procedural grass, dune marram, sand, rock and sea; none are engine surface classes or penalty rules. No vegetation inventory, water hazard, collision or wind physics is introduced.

## Preview

Aerial orbit with zoom, ground-level camera at 1.8 m above the study surface, six selectable viewpoints (including estate aerial), 10 m movement, and north-oriented plan with 5 m contours, scale bar, world coordinates and click-to-position. All views derive from the same elevation field. The ground camera is an inspection tool, not a golf shot camera. There is no editor.

The standalone WebGL viewer renders the same 5 m mesh across the estate, using matching world vertices on both sides of patch edges, plus a 500 m natural apron and a coarser 50 m horizon surround outside the study. The outer edge of the fine *visual apron* aligns to the coarse mesh; the site proper is never modified to hide a seam. Water at datum, world-space continuous terrain colors, distance haze and procedural shading; no external imagery or network services. The plan uses the field directly and is a usable fallback when WebGL is unavailable. Terrain colors and material boundaries are provisional. No arbitrary vertical exaggeration.

Static content is added to the dedicated Platform build allowlist and integrity manifest. A single Platform-local TIPLinks card links to it, without changing the shared product navigation, engine, existing practice UI, course packages, capabilities or pinned TIPCore contract. There are no data writes or external network requests. Only the dedicated Platform preview may serve this study. Springhaven remains entirely separate.

## Verification

Run `npm run check`: includes deterministic terrain tile sampling, exact shared border values, clipped edge coverage, true datum/coastline, triangle interpolation, terrain area/grade/material metrics, viewpoint validity and isolated static module checks. Existing compatibility, package integrity, cross-course isolation and engine mechanical regression suites remain unchanged. `npm run test:terrain-browser` checks the terrain viewer at portrait phone, landscape phone and desktop sizes, aerial zoom, plan, ground movement and viewpoints, reset, viewport overflow, browser errors, network isolation and non-WebGL fallback. CI runs it independently alongside the existing three browser suites; physical-device Safari performance remains a separate manual review.

## Next review

Approve or refine the size and topography, dune rhythm, headland, inland ridge, viewpoints and coastline. Then conduct the **connected-landscape proof** using two adjacent neutral viewing corridors registered in this shared coordinate frame, retaining the existing engine and validated local physical geometry. Only after that proof and explicit review should alternate original 18-hole routings be developed. A future shared-world provider will need additional architecture and local mesh/physics tests; propose any contract change formally to TIPCore rather than treating this study as a course package or changing engine calibration.
