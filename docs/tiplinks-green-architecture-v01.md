# TIPLinks — Green Architecture & Short Game V0.1

Status: preview practice only; Holes 1–4. No Hole 5 design or routing change.

This pass follows the approved Fairway Architecture & Ground Game V0.1.
The green surface is the actual existing engine's centimetre heightfield,
not an additional visual mesh or a special putting rule.

## Architectural character
- Hole 1 (294 yd, par 4): receptive camber. A gentle side shoulder and collecting
  hollow distinguish approach angles; the open front invites a running approach.
- Hole 2 (482 yd, par 5): diagonal shelves. The depth of the long approach
  changes the next putt; a diagonal transition separates the lower front and
  higher back.
- Hole 3 (167 yd, par 3): asymmetric crown. Central landing area, feeder
  shoulder and more demanding recovery-side roll-off.
- Hole 4 (411 yd, par 4): partial punchbowl. Gathering centre and angled
  shoulders, a low approach and higher back, not a fully enclosed bowl.

These are original designs informed by the natural ground game of Irish links,
not reproductions. Sources for architectural precedent: [Lahinch Old Course](https://lahinchgolf.com/old-course/),
[Ballybunion 18](https://www.ballybuniongolfclub.com/portfolio-item/hole-18/),
[Royal County Down (EGA)](https://www.ega-golf.ch/content/royal-county-down-golf-club),
and [USGA architectural speed limit](https://www.usga.org/content/usga/home-page/course-care/forethegolfer/2017/the-architectural-speed-limit-for-putting-greens.html).

## Construction
`tiplinks/green-architecture.mjs` is a versioned authoring layer over the
approved ground-game revision. Profiles use local metres along/across the
approach. Compact lobes, a diagonal rise, blended fringe transitions and
local pin planes shape the four greens. Neighbor-gradient relaxation reduces
excessive interior transitions, keeping the sampled pin neighborhoods gentle.
No gameplay, material coefficients, grid shader, wind, timing or calibration
changes. Green and fringe node heights only; every other grid node is identical
to ground-game V0.1. Boundary triangles may interpolate across material edges.
All footprint outlines, sand, tee and pin horizontal coordinates remain
unchanged. Pin elevations are resampled from the revised heightfield.
No new contract fields or shared standards; historical packages remain available.

| Hole | Geometry revision | Package | Green relief span (m) | Median green grade |
|---|---|---|---:|---:|
| 1 | tiplinks-opening-g4 | 1.3.0 | 0.62 | 2.2% |
| 2 | tiplinks-ascent-g4 | 1.3.0 | 0.92 | 2.5% |
| 3 | tiplinks-summit-g3 | 1.2.0 | 0.57 | 3.0% |
| 4 | tiplinks-descent-g3 | 1.2.0 | 0.80 | 3.4% |

Measured at 1m heightfield nodes. All twelve pin center slopes below 2.1%,
all nine samples around each pin satisfy the approved 3% placement limit.
Over 97% of green nodes on each hole are below the approximate fastest-speed
static-grade budget; limited steeper shoulders/transition nodes intentionally
remain. Do not put cups on these slopes. Continue testing approach/lag behavior
at all everyday weather conditions; intentionally sloped putts require aim and
pace, not merely the flat-green power estimate.

`tests/tiplinks-green-architecture.test.mjs` covers immutable geometry and
contract compatibility, invalid artifact rejection, 72 pin/speed combinations,
short/lag putts, existing TIP Says and Green View grid, TX wedge and chip,
normal progression with exact animation/canonical shot parity, and connected
terrain agreement. Browser matrix exercises all four holes and mobile/desktop
layouts; Summit's fixed test shot is adjusted from 85% to 96% because the
previous fixed-power shot had finished on the fringe.

## Next
Hole 5 — Architectural Review. Use these distinct complexes and the previous
fairway layer as the common authoring vocabulary, not repeated templates with
identical shapes. Full course landscape and green-outline refinement remains
a later design pass. No finished course artwork, new navigation, production
service or player records.

## Controlled putting results
All 288 1.8m putts (four directions, all 72 settings) settled without penalties
and finished closer to the pin; the worst remaining distance was 0.76m.
Thirty holed with a deliberately unadjusted flat-distance estimate. All 72
8m lags finished closer, although the worst unadjusted read left 7.82m.
A bounded search of ordinary aim and power choices reduced the worst remaining
distance to 1.69m, illustrating the value of reading these greens. This is
a sampled technical proof, not a promise of an effortless two-putt from
every location on the green.
