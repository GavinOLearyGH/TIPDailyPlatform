# TIPLinks — Atlantic Corridor Architectural Refinement V0.1 (V21)

Preview only. Owner approved the V20 Atlantic Corridor playable review and the
H6–9 architectural refinement. H1–5 admissions, approved V0.4 routing, yardages,
hole IDs, frames, tees, horizontal pins, pin zones, hazards, palette, water,
coastline and inlet remain unchanged. Four new signed packages 2.1.0 are admitted
using the existing Course Data Contract 1.0 and independent TIPDaily Engine 0.1.0.

| Hole | Par / Yards | Architecture |
|---|---|---|
| 6 The Head | 3 / 188 | Exposed irregular green, inland dune, open run-in, seaward fallaway. |
| 7 Coastal Shelf | 4 / 450 | Staggered shoulders and gathering shelves; elongated green set into the coastal shoulder. |
| 8 The Bay | 4 / 376 | Alternating diagonal landforms; kept the controlled driving shelf; rising approach and asymmetric green. |
| 9 The Inlet | 4 / 434 | Inland dune fingers, valley approach and rear shoulder/amphitheatre green. |

Front nine unchanged: 3,338 yards par 36. Provisional full course: 6,340 yards par 71.
H10–18 remain unbuilt. No new vegetation assets, paths, artwork, services,
gameplay, shared navigation or engine tuning.

## Construction
The V20 admitted 1-metre/centimetre fields are the base. Each hole has named,
nonperiodic compact support hatching profiles: station, side, longitudinal
span, lateral edge shift, height and diagonal skew. Broad raised shoulders
and collecting hollows intersect the short-grass boundary rather than being
painted on top. Surface polygons are the same polygons seen by the renderer
and engine. Preserve the entire 1.7 m buffer around sand and tee and fixed
field boundaries, and fade towards existing hazards and coastal OB.

Green outlines have directional lobes and variable aprons; green target
contours originate from distinct continuous directional functions in the
final approach frame, not from the mowing edge. Connect them through broad
anisotropic transitions, with separate shoulder and hollow shapes. Retain
all twelve horizontal pin positions and existing pin-zone polygons; pin
elevations may follow the new terrain. All eight original bunker bowls and
flag-facing lips are physically retained; adjacent terrain is integrated
without moving sand. A constrained local two-dimensional curvature repair
on H7's rear/coast-facing join preserves the exact green triangles, sand
and broad native change in elevation. No full-green or estate smoothing.
H7 original join bending RMS 32.90 to about 16.21 cm/m² (sampled 8 m band,
excluding sand/near sand); some steep native rough remains intentional.

## Verification and review
The new graph /tiplinks-atlantic-architecture/ reuses V20's controllers and
connected renderer except paired revision import/route identifiers. The V20
/tiplinks-atlantic/ path and prior graphs remain available. The catalog
links to V21. Test full geometry admission, previous package isolation,
fairway widths and grades, 12 pins at all six green speeds, actual clean
drive/approach and overdrive, left/right misses, bunker escapes and lip
height, coastal OB and near-green display, exact adjacent terrain/mesh
budgets, and forward-facing flyover. Check that V20 unchanged assets remain
byte-identical (only the catalog target may change).

Design intent is terrain character and strategic choice, not more features
for their own sake. Physical mobile Safari and architectural judgement of
views/green recovery remain owner review items; water is visible in
seaward views but not in every forward shot camera. Final foliage/art
pass and back nine construction remain outside this milestone.
