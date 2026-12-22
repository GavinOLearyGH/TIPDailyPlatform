# TIPLinks — Green Complex Architecture V0.2

Six original green complexes on the approved continuous estate. Preview-only,
no Hole 7 construction, no production, no shared standards/engine changes.
Retain all course/hole IDs, par, approved routing, world transforms, standalone
bounds, yardages (294/482/167/411/536/125; 2,015 yd par 24; full routing
6,100 yd par 71), tee and horizontal pin/aim positions, fairway polygons,
pre-existing hazards, and the original terrain study. Prior V8 sealed packages
and immutable deployed graph remain available. The new V9 graph admits six
independently versioned packages under the existing Course Data Contract V1.0.

## Design language

Distinct spline outlines, asymmetric apron widths, contiguous short-grass
entrances, playable swales, native fescue on surrounding rough and actual
heightfield banks make the green a landform rather than an isolated disc.
The renderer paints the same validated polygons; a restrained narrow collar
and local turf texture improve legibility without introducing a new lie.
The two new pots on H1/H2 are real sand polygons with sculpted bowls, not
painted hazards. The pre-existing sand rings are retained.

| Hole | Character | Revised geometry | Package | Putting relief (m) | Max sampled putting grade |
| --- | --- | --- | --- | ---: | ---: |
| 1 | Gathering hollow, open entrance, right pot, rear bank | opening-g5 | 1.4.0 | 0.83 | 4.12% |
| 2 | Diagonal shelves, rear shoulder, left pot, collecting right | ascent-g5 | 1.4.0 | 1.17 | 4.74% |
| 3 | Exposed crown, drop-off and flanking dune shoulder | summit-g4 | 1.3.0 | 0.65 | 5.39% |
| 4 | Natural amphitheatre, right entrance, gathering centre | descent-g4 | 1.3.0 | 0.83 | 5.22% |
| 5 | Split saddle, asymmetric wings, right bunker and rear bank | long-climb-g2 | 1.1.0 | 1.20 | 4.27% |
| 6 | Headland shoulder, open front-left, rear/right bunkers | atlantic-window-g2 | 1.1.0 | 0.77 | 4.12% |

Architectural references (principles, not reproduced layouts): Lahinch Old
Course, Ballybunion Old Course, Carne Wild Atlantic Dunes, Royal County Down.
See [USGA architectural speed limit](https://www.usga.org/content/usga/home-page/course-care/forethegolfer/2017/the-architectural-speed-limit-for-putting-greens.html)
and [closely mown surrounds](https://www.usga.org/content/usga/home-page/course-care/green-section-record/61/issue-10/establishing-and-maintaining-closely-mown-green-surrounds-.html).

## Construction

`green-complex.mjs` authors spline boundary control polygons in final-approach
metres and compact broad lobes/step transitions. Preserve each old pin zone and
pin horizontal coordinates. Resample elevations from the validated centimetre
heightfield; use shallow pin planes and constrained slope relaxation within
and immediately beyond the putting surface. All 18 pin neighbourhoods retain
the existing three-percent placement limit; all sampled putting nodes remain
below the approximate 5.6% Stimp 14 static grade budget. Limit the height
changes to 44m along/43m across the final approach frame, fading continuously
at the standalone field boundary. More pronounced topography off the green:
maximum local modifications by hole are 1.49/1.84/1.86/1.91/1.63/2.60m.
These include lowering, bowls and raised shoulders, not uniformly raised greens.
No change to the engine, physics, camera, HUD, club calibration, weather,
scoring, provider material semantics or Course Data Contract.

## H6 coastal sightline review

The true green centre remains ~91m from the waterline; nearest previous green
edge ~79m. No change to the green centre, shoreline geometry, sea level,
coast shader, world terrain or routing. Broaden a natural saddle through the
local seaward shoulder only: max cut 2.6m, smooth taper inside the existing
standalone bounds, preserving existing bunker floors and the outer terrain.
At standing eye height (1.65m above green centre), visibility against the
actual connected landscape for a fixed 378-point offshore grid improves from
57 to 111 unobstructed samples. Rays are not pixels or a guarantee of sea
visible in the forward-facing camera: the route faces along the headland,
and the outer natural dune still blocks nearshore water. The player can turn
toward the sea. Review the flyover and view on a physical mobile device; a
closer ocean-side green site would require an explicitly approved routing
review, not a fabricated ocean or artificial camera angle.

## Regression proof

`tests/tiplinks-green-complex.test.mjs`: verifies all six prior manifest hashes,
new package admission, unchanged tees/routing/contract, all 18 pin positions,
all 108 pin/stimp combinations (432 controlled 1.8m putts; worst leave 0.81m;
68 unadjusted makes; 108 7m aim/pace-adjusted lags worst leave 1.59m).
Ordinary tee-to-green progression for all six, exact engine animation replay,
Texas Wedge and Chip & Run recoveries, playable greenside bunker escapes,
exact adjoining terrain heights, 12k tuft / 210k terrain point budgets,
coast datum, real render wiring and invalid package rejection. These are
sampled technical demonstrations, not guarantees of scoring outcomes.
Historical engine calibration and full regression tests remain in place.
Mobile portrait/landscape and desktop browser suite uses the V9 graph, tests
all six routes, actual water shader, controls, map, shot trace, Patchman and
TIP pennants. Physical iPhone visual/performance review remains necessary.

Next: mobile playtest of all six green complexes; continue Hole 7 architectural
review only after feedback. A final landscape/art pass across the estate and
other original contour refinements remain future work.
