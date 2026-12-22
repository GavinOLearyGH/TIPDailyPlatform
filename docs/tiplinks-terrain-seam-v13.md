# TIPLinks — Hole 3 V1.3: Terrain Seam Resolution

## Scope
Resolve the visible rear-fringe stitching reported at approximately 58 ft from the pin on The Summit. Preserve the green-complex architecture, the existing fairway and underlying dune landforms, the directional bunker lips, and the V1.1 forward-facing flyover. No routing, yardage, engine, mechanics, Course Data Contract, other hole package or other deployment changes.

## Geometry
The V1.2 independent radial transitions could create neighboring slope bands where their protected collar met the surrounding terrain. Rather than further flatten the green and dunes, solve an explicit two-dimensional minimum-bending fit of the existing centimetre heightfield. Protect every triangle intersecting the putting surface, sand and its 1.6 m shoulder, tees and water. Fix every vertex 8 m or farther from the green. Use a weak attraction to the previous terrain as a secondary objective. Recompile only Summit as g9 (1.8.0). The engine uses the exact same heightfield as the renderer; no render-only disguise.

## Measured checks
Relative to V1.2, 735 vertices changed within the 8 m transition; maximum vertical correction 55 cm. The adjacent one-metre grade-change 90th percentile fell from 0.3225 to 0.1198; worst non-bunker rear transect from 0.3912 to 0.1315. RMS discrete two-dimensional bending fell from 13.553 to 5.108 cm/m². The existing 3.063 m rise into the nearby dune and the 0.653 m hollow were preserved exactly at the outer anchors. Green triangles, surface polygons, bunker and pin configurations are unchanged. The five neighboring admissions are byte-identical; terrain and render worlds share the new Summit mesh. Terrain-dependent recovery outcomes may vary by design; underlying physics are unchanged.

## Verification
- tests/tiplinks-terrain-seam-v13.test.mjs: package isolation, geometry and curvature checks, connected-world continuity, approach, Texas wedge, chip and run, directional bunker recovery, 72 short putts plus 18 lag-putt scenarios across all three pins and six Stimp speeds, retained Hole 6 camera.
- tests/tiplinks-seam-browser.mjs: side-by-side matched camera views at three rear-fringe positions and an oblique look across the dune join, using the published mesh and unchanged renderer at mobile dimensions. Browser comparison is uploaded by the verification workflow.
- Existing engine, gameplay, construction, mobile and connected-course regression suites remain in place.
- Review the rear fringe on the player's device before adopting the procedure for any other hole. The one-metre underlying mesh remains the same resolution and steep sand lips remain intentional.
