# TIPLinks — Digital Terrain Study 0.2.0

**21 December 2026 · Terrain-only architectural review**  
Platform V0.2B.6 remains the playable baseline. The study is a separate static preview under `terrain/`; not a course, geometry artifact, admitted package or engine release. No routing, hole IDs, pars, tees, fairways, greens, hazards, pins or finished hole artwork. V0.1 is retained in the repository history.

## Architectural intent

The Landscape Master Plan V0.1 established a fictional Irish Atlantic estate. V0.2 preserves that parcel and shoreline while moving from mild coastal grassland to distinctive championship-links land: higher headland, staggered dune crests, intervening swales, broad rolling inland valleys, a two-shouldered inland ridge and an original regional mountain skyline. Royal County Down informs the broad aesthetic ambition, not its geometry, routing or assets. This is original terrain, true scale, not an exaggerated relief map.

- **Unchanged envelope:** 2,000 × 1,550 m (310 ha including water); origin NW; X east, Z south, Y up, metres; conceptual north −Z; sea datum Y=0. Coast equation and seed are unchanged. West-southwest prevailing wind remains design intent only.
- **One world field:** `terrain/model.mjs` generates coast-relative irregular elongated crests (staggered, leaning and tapered), wider valleys, headland, inland ridge shoulders and regional rolling hills. 5 m grid, 401 × 311 unique nodes = 124,711; 56 250 m sample windows, last southern row 50 m. Repeated border samples are identical. Triangular interpolation uses the same diagonal as the visual mesh; gameplay uses separately validated 1 m geometry and the pinned engine interpolation.
- **Estate elevation:** 0–54.42 m above datum (versus 43.73 m in V0.1); seabed down to −18 m, visual water at zero. Approximately 244 ha dry land, not playable acreage. At 5 m spacing, ~69.6% of dry-land cells have forward adjacent-axis maximum grade below 10%; ~94.0% have grade ≤20%. No inland sample beyond 80 m shore distance exceeds 65%; observed maximum ~42.1%. Steep coastal slopes remain potential landscape reserve, not automatically playable ground. At the dune-valley viewpoint, roughly 21 m of local crest-to-floor relief is visible within 120 m. These are macro-terrain measures, not routing or safety certification.
- **Backdrop:** continuous authored regional foothills and peaks begin east of X=2,200 m, outside the study envelope. Peak component ~407 m (above base ground), no added relief in the estate. Low-detail 50 m distant geometry; no skyline texture, vertical exaggeration or synthetic mountain backdrop in package data. Mountains are scenery beyond the estate boundary, not proposed golf terrain.
- **Materials / vegetation:** blended grass, marram, exposed sand, coastal rock, muted heather and gorse. Sparse small world-positioned scrub clumps provide height and landscape character, not collision surfaces, penalties or finished artwork. Directional terrain shading and more restrained ground detail reveal relief; distance haze remains perceptible without erasing the mountain skyline.
- Reframed aerial looks inland across the coast towards the range; ground-level valley viewpoint sits below a dune crest, with a default oblique dune panorama and separate inward mountain and seaward ridge outlooks. Still 1.8 m eye-height with no arbitrary vertical scale. The topographic plan covers only the original parcel, dynamically generating every 5 m contour through the highest estate elevation.

## Preview and isolation

Aerial orbit and zoom, ground-level look/move, eight selectable viewpoints, north-oriented plan with 5 m contours and click-to-position. Shared 5 m estate and natural apron, 50 m regional terrain. Matching patch edges; outer fine-mesh visual apron aligns to coarse mesh. True-scale water plane and directional shading. Plan fallback remains usable with WebGL unavailable. Terrain module URLs are explicitly V0.2 cache-versioned. Presentation revision 0.2.1 rounds low scrub silhouettes, softens vegetation colors and fades the far terrain edge into atmosphere; the actual elevation field is unchanged.

A single Platform-local TIPLinks card links to the study. No shared navigation changes, production services, data writes, external network requests or course-package changes. Engine and Core contract are byte-pinned independently; Springhaven remains separate.

## Verification

`npm run check` checks elevation, unchanged coastline and dimensions, deterministic sampling, exact shared borders, triangle interpolation, material and broad grade metrics, actual local dune relief and external-only mountains. Existing compatibility, package integrity, course isolation and engine regression suites remain in place. `npm run test:terrain-browser` checks portrait phone, landscape phone and desktop, versioned view, aerial zoom pixels, plan, ground movement, distinct seaward and mountain outlooks, reset, viewport overflow, console and network isolation, and non-WebGL fallback. CI runs it alongside the existing browser suites. Physical-device Safari and rendering performance remain review gates.

## Next review

Assess the topography and actual ground-level views before any routing. Refine the land if required. Then validate shared-landscape rendering from two neutral adjacent gameplay corridors, using current engine, approved local geometry and unchanged Course Data Contract. Only after landscape approval and that validation should alternative original 18-hole routings be explored.
