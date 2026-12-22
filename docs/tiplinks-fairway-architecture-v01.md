# TIPLinks — Fairway Architecture & Ground Game V0.1

Preview-only architectural refinement of the four existing original holes. Existing routing, pars and tee yardages (294/482/167/411; par 16, 1,354 yards) remain fixed. Holes 5–18 are not constructed. The master routing remains 6,100 yards inclusive of the approved Hole 2 amendment.

## Design intent

Irish links reference principles, not reproductions: Lahinch demonstrates the strategic use of camber and collecting contours; St Patrick's Links at Rosapenna shows that width and undulation need not be opposites; Ballybunion presents natural dune ridges and hollows. Fairway edges follow the existing approved shapes, while relief continues naturally into the existing shoulders. Natural, gently varied short grass largely replaces broad generic mowing bands in the 3D atlas, without changing material classifications. Actual heightfield normals supply the pinned renderer's lighting; no painted fake contours, exaggerated vertical scale, or physics changes.

References for inspiration:
- Lahinch Old Course guide: https://lahinchgolf.com/old-course/
- Tom Doak interview about St Patrick's Links: https://linksmagazine.com/st-patricks-links-tom-doak-new-design-ireland/
- Ballybunion's Old Course wildlife and landscape guide: https://www.ballybuniongolfclub.com/wp-content/uploads/2013/07/wildlife-guide-old-course.pdf
- Gil Hanse on flowing fairway shaping: https://linksmagazine.com/gil-hanse-explains-the-importance-of-fairways/

## Reusable construction vocabulary

`tiplinks/ground-game.mjs` retains all four original authoring modules as historical baselines (geometry and package hashes are checked). Each new revision layers individually authored compact elliptical lobes onto the existing 1m/centimetre heightfield. A named feature is defined by station, offset, two support radii in metres, orientation in radians and signed amplitude in metres. Wide, elongated positive lobes create ridges or shoulders; negative lobes create swales and hollows. Smooth compact support means no hard cuts or periodic waves. Overlaps provide natural diagonal camber and varied landforms.

Fade away at footprint boundaries, tees, greens, sand, water and OB; preserve protected surface heights and all tee/pin coordinates/elevations exactly. Fairway/apron surfaces and hazards retain exact polygons. Validation uses existing provider/contract, exact terrain triangles, grade constraints, pin and topology checks. No artificial shot assistance, new lies, forced animation or stance penalties. Wind, slopes, surface friction, bounce and rollout remain those of Engine 0.1.0.

| Hole | Original | New | Design |
|---|---|---|---|
| 1 | opening-g2 / 1.1.0 | opening-g3 / 1.2.0 | Rolling shoulders, open centre landing, left collecting hollow, varied running approach |
| 2 | ascent-g2 / 1.1.0 | ascent-g3 / 1.2.0 | Diagonal ridges, clearer centre/right shelf, elbow and second-shot layup contours |
| 3 | summit-g1 / 1.0.0 | summit-g2 / 1.1.0 | Short approach crest and recovery hollows, preserved putting plateau |
| 4 | descent-g1 / 1.0.0 | descent-g2 / 1.1.0 | Downhill left shoulder, varied safe shelf, collecting swale and long rollout approach |

The feature definitions contain 32 named elements. Recorded amplitudes are design offsets, not a claim about net grade or the site's vertical range. Tee-to-green elevation profiles, hazard placement, aiming coordinates, direction, and width remain unchanged at their approved reference points. Some marginal landings become visually hidden behind natural relief, but designated safe targets remain visible; the intentional Hole 2 ridge reveal is retained.

## Validation

- Prior package hashes compared to the approved four-hole release. Reproducible generation and exact route hashes; all new packages validated, isolated and admitted through the pinned Course Data Contract V1.0.
- Unchanged pins, tees, playing outlines, frame, layout, material types, bounds, seams and 1m field resolution. New rises/hollows affect over 20% of each fairway by more than 12cm; grade remains within prior validation budget.
- Actual identical calm hybrid command on Hole 4: before 218.82 yd carry, 17.25 yd bounce + roll (236.02 yd net displacement); revised 218.71 yd carry, 25.11 yd bounce + roll (242.15 yd net). About 6.1 yd extra net and different lateral finish. Not a universal distance bonus; both uphill and downhill slopes use the same engine.
- Legal conservative and approach routes through each hole, four fixed-wind regimes, sand recoveries; 36 pin/stimp controlled putting comparisons, exact round state equality to pre-refinement. Replayed animation equals canonical shot.
- Same four connected visual terrain layers, exact owner collisions and neighbor heights, bounded mesh/fescue budgets. TIP shield, shot trail lifecycle, compact Patchman, HUD, controls, plan and camera untouched.
- Version-specific paired runtime module graph avoids old cached data being loaded with new geometry. The previous generated package graph remains available under its existing paths.
- The new terrain and visual characteristics should be reviewed on a physical mobile device before committing to the remaining fourteen holes. This is not a final landscape/artwork pass; tees, green complexes, all routing and course boundaries remain locked for this milestone.

Use the same named terrain features on future TIPLinks holes, but tune for a particular strategic purpose. Never apply a uniform sine wave or substitute texture for playable ground. Check normal camera sightlines, show a forgiving option and test multiple approach angles, bounce and recovery under fixed weather before adding scenery.
