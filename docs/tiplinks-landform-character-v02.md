# TIPLinks — Landform Character V0.2 (Hole 2 only)

## Design critique
V9 added recognisable banks but several appeared disconnected. V10 restored
the native grade at the expense of visual identity and bunker definition.
Neither is the desired endpoint. Retain relief, make the relief continuous,
and distinguish playable green gradients from stronger adjacent landforms.

## Real-world research (principles, not copied hole plans)
- [Lahinch Old Course guide](https://lahinchgolf.com/old-course/): the land's
  dunes, valleys and directional green slopes inform approach positioning.
- [Ballybunion Old Course](https://www.ballybuniongolf.com/golf/courses/old-course):
  natural greensites sit among dune hollows and shoulders; recovery choices
  are part of the architecture.
- [Historic England, Golf Courses as Designed Landscapes of Historic Interest, section 3.2](https://historicengland.org.uk/research/results/reports/6800/GolfCoursesasDesignedLandscapesofHistoricInterest):
  bunkering, contours and framing are both aesthetic and strategic devices.
- [Top 100 Golf Courses, Our Interpretation of Links](https://www.top100golfcourses.com/news/our-interpretation-of-links):
  pot bunkers, steep faces, gathering swales and firm turf distinguish links
  architecture; a green need not be flat to be natural.

## Authoring
The same original H2 482-yard par 5 and fixed routing remain. The V11
graph introduces only `tiplinks-ascent-g7` package 1.6.0; the other five
sealed packages and previous immutable graph modules are retained.
Use the H2 V10 footprint, restore most of the V9 diagonal putting contours,
and vary the land outside the apron: an elongated curving dune spine on the
left, a lower rear spur sweeping around the back, low right shoulder and
swale and a rolling front entrance. The feature is connected over tens of
metres rather than a set of decorative round pads. Fade to exact estate
boundary heights. No artificial trees, obstacles, added bunker polygons,
changed green outline, new lie, camera or engine changes.

Bunker faces are physical grade in the 1m terrain field. The existing
fairway bunker has a directional greenward lip; the greenside pot is cut into
the flank with a lowered floor and more pronounced green-facing lip,
a lower opposing/entry edge and tapered dune transition. Sand tonal detail
is calculated from the actual physical face gradient and direction. The
contract's grade limit is respected; no renderer-only wall or deceptive
extra hazard. The supported engine cannot model a vertical revetted sod
wall in this heightfield; use a steep playable slope rather than represent
a vertical wall as fake geometry.

## Acceptance
- Preserve all route/pin/tee/yardage and plan surfaces, five other packages,
  shared grade seams, engine 0.1.0 and Course Data Contract 1.0.0.
- Measure ridge continuity, rear shoulder, open apron swale, paired bunker
  cross-sections, putting grade and pin neighborhoods.
- Verify approach sightlines, three real 53-yard approaches, sand recovery,
  ground-game options, 18 pin/Stimp combinations and deterministic replay.
- Inspect gameplay/flyover at mobile scale. This is a prototype, pending
  user visual and playing approval; do not propagate to other holes yet.
