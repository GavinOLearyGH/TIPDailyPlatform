# TIPLinks — Landscape Integration & Architectural Character V0.1
## Hole 2 reference prototype — The Ridge & Saddle

An incremental preview for architectural review, before extending the method to
Holes 1 and 3–6. The other five V9 packages and original 6,100-yard/par 71
routing remain immutable. Hole 2 remains a 482-yard par 5, with its existing
tee, target/aim points, all horizontal pins, putting outline, fairway, both
sand polygons, world placement and technical boundary. The 1m centimetre
heightfield and short-grass surround are revised. Package 1.5.0, geometry
`tiplinks-ascent-g6`; engine 0.1.0, Course Data Contract V1.0, controls,
physics, calibration, view and scoring unchanged. V10 combines the five exact
V9 package modules with this one new sealed package.

## Design language
The approved estate already descends and crossfalls through the green site;
the prior approach lowered the last shoulder, then introduced isolated rear
banks. Restore the surrounding natural gradient into a gently falling shelf
with a shallow diagonal contour. The existing high-left ridge extends from
approach through the green complex; the right side falls away into a natural
valley. Do not introduce artificial isolated mounds. Retain the original left
greenside bunker as a cut into that shoulder: the sand is carved without a
separate raised perimeter lip. A revised asymmetric apron follows the lower
side and connects to the unchanged fairway; the 53yd approach stays fairway.
The two earlier bunkers remain true physics sand, not texture-only features.

The authored correction blends from the native terrain sampled in the
original world frame, with a graded central shelf and fade across up to
92m ahead, 48m behind and 64m across (clipped to the existing H2 field with a
12m boundary taper). No deformation outside that scope and no change to
shared estate, field boundaries, neighbour geometry or coastline. Actual
local terrain serves both its physics and renderer; vegetation respects
the real playing boundaries. Turf remains distinguishable but the H2
specific paint omits the former concentric dark collar. No new objects,
material categories, artificial shadow features or camera adjustments.

## Measured centreline heights relative to green centre

| approach metres | original estate (m) | V9 (m) | V10 (m) |
| ---: | ---: | ---: | ---: |
| -60 | 4.59 | 2.76 | 4.39 |
| -45 | 3.56 | 2.13 | 2.99 |
| -30 | 2.91 | -0.11 | 0.88 |
| -20 | 2.09 | -0.56 | 0.46 |
| 0 | 0 | 0 | 0 |
| 20 | -2.17 | 0.67 | -0.41 |
| 40 | -4.45 | -3.41 | -3.19 |

Measured sampled green relief 0.85m, maximum sampled grade 4.3%; three
fixed pin neighbourhoods satisfy the existing 3% grade rule. The central
longitudinal transect descends monotonically; high-left shoulder to low-right
valley is continuous along the sampled corridor. These measurements check
the design intent, not the minimum amount of terraforming.

## Verification and next steps
Dedicated tests verify scope and sealed package, profiles/continuity,
green-grade and pin safety, the view to the flag from 65/50/30/20m, normal
three-shot progression and exact engine replay, three 53yd approaches,
sand and short-grass recoveries, all 18 pin/green-speed settings including
72 short putts and 18 adjusted lags. Existing historical regression tests
remain intact. Foundation test verifies exact reused V9 packages and
new versioned browser module graph. Preview browser suite uses the current
V10 graph in portrait, landscape and desktop; physical iPhone review
remains the architectural approval gate.

Next: review the prototype from tee, both landings, 53yd approach, green,
and flyover. Only after that feedback adapt H1/3/4/5/6 independently using
their own natural landforms; do not replicate this shelf on every hole.
No Hole 7, production systems, Springhaven or shared contract changes.

### Standard to carry forward
1. Study existing site and its main slopes and ridge/valley relationships.
2. Establish a continuous landform across the playing corridor before mowing
   the fairway, apron or green boundaries.
3. Fit a locally playable green shelf into that landform, rather than
   surrounding it with independent relief shapes.
4. Place or retain hazards only where they serve strategy; cut them into
   the genuine terrain. Vegetation follows actual land and surface boundaries.
5. Sample longitudinal and cross profiles, slope continuity and sightlines;
   test real shot and recovery options using the maintained engine.
6. Review the normal mobile gameplay camera and the shared landscape.
   Approve character separately from passing technical tests.
