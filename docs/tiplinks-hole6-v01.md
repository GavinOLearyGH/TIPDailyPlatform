# TIPLinks — Hole 6 V0.1: The Atlantic Window & Coastal Landscape

Independent preview practice only. Sixth hole on the original approved
TIPLinks V0.3 routing, standard tee E345/S110 → green centre E315/S220,
114.02m (125yd), par 3, true headland rise 5.2m (17ft). Centreline closest
shore distance 82.6m in the approved land study. WSW crosses from the
golfer's right with a headwind component. No forced ocean carry.
The 18-hole provisional scorecard remains 6,100yd/par 71; six constructed
holes total 2,015yd/par 24.

## Architectural construction
An irregular approximately 27.6×24.4m nominal diagonal green. Receptive
front-left approach and short-grass escape area, low internal ridge and
subtle gathering contours, more challenging right/rear position. Three
pin positions, 0.38m sampled green height spread, sampled maximum
green grade about 4%, neighbourhoods conform to the existing 3% pin
placement rule. Shallow rolling run-up, substantial native fescue on
the inland shoulder, lower coastal shoulder. Two real bowls: right pot
bunker and smaller rear bunker. Maximum sampled rough grade 58.4%;
that occurs in the steep dune shoulder, not the green or tee.
No new materials, lies, swing, physics, club calibration or pin rules.

The deterministic centre-pin neutral-ground tests reach the surface from
the standard tee: 9 Iron 100% in calm (2.8yd remaining), 8 Iron 100%
headwind (2.9yd), 9 Iron 95% tailwind (1.9yd), 8 Iron 100% with .065 rad
right aim compensation WSW (1.4yd), 8 Iron 95% with -.065 rad compensation
crosswind (.8yd). Examples are measured engine shots, not promises for
all timing, pins or conditions. Both bunkers intercept real test shots
and permit SW escape; the open front permits existing Texas Wedge.
All 18 pin/stimp combinations (72 short putts plus 18 adjustable lags)
exercise the unchanged putting rules.

## Reusable coastal landscape
The entire Atlantic remains at world datum zero. The coastline follows
the existing Digital Terrain Study 0.2 heightfield's zero crossing,
sampled every 5m in world space, no shifted ocean, no invented beach.
The already-supported water-layer plane and atlas mask in TIPDaily Engine
0.1.0 produce the blue water with existing shader ripples; supply an explicit empty visible-shore wall array for this natural shoreline (no retaining wall). adjacent
coastal rock/grass coloration derives from the same world terrain and
deterministic native rough field. Clip effects outside every validated
playing rectangle. The active and neighbour packages, ground, lies,
bounds, course adapter and scoring remain unchanged. Water is strictly
background scenery outside the standalone physical field, not an ocean
penalty or a replacement for existing out-of-bounds behavior. This is
not yet full wave/surf artwork.

Use the new six-hole V8 immutable module graph; exact V7 aggregate
including H1–5 is reused. The shared composer uses the same 12,000-tuft
budget, prioritizing 7,500 for the active hole and at most 900 for each
of five neighbours. The dense/coarse terrain cap remains <=210,000
points. Rendering-only coast mask is added to the foreground atlas
layer, not the physical course, so a six-layer scene still represents
six admitted holes. Existing engine far planes and shot/flyover cameras
are unchanged. Ocean is to the right of the tee-to-green direction:
the narrow unaltered portrait shot view is naturally screened; turning
toward the shore and the existing animated flyover reveal the coastline.
No guaranteed frontal tee ocean vista, no new Hole 7 geometry.

## Verification
npm run check; targeted test tiplinks-atlantic-window.test.mjs covering
source/engine/contract identity, routing, terrain, sightline, hazards,
five winds, exact animation replay, all 18 green configurations,
invalid-package rejection, all six connected scenes and true-datum
coastal mask. The browser matrix tests all six holes in portrait,
landscape and desktop, including actual short-iron play, atlas water
mask and a deterministic portrait flyover frame using the real water
shader. Publish only the dedicated TIPDailyPlatform Pages preview.
Actual mobile Safari device visual review is still required. Full
18-hole traversal, production, routing and finished coastal art remain
outside scope.
