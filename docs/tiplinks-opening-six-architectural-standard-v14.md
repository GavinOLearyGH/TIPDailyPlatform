# TIPLinks — Opening Six Architectural Standard V1.4

## Design intention

A public Irish links with championship character: dramatic native landforms, an understandable risk/reward strategy, and a playable ground game. The course is to appear carved through a continuous landscape, not imposed on it. Every green is part of the same terrain. Preserve the hole-specific character rather than repeat a uniform set of mounds or add hazards simply for decoration.

V1.4 consolidates the earlier fairway, green-complex and coastal work before the next hole. It is a proposed stable opening-six reference for player review, not finished course artwork. No routing, tee, pin, yardage, fairway shape, land parcel, vegetation or branding changes; no engine, gameplay, HUD or Course Data Contract changes. No other product or deployment changes.

## Construction standard

1. Design the longitudinal and lateral strategy based on the existing land (tee view, landing choices, angle of approach, viable misses).
2. Author fairway boundaries relative to contours and let the landforms cross the mowing edge. Keep variable widths, hollows, shoulders and playable ground routes.
3. Give the green a distinct landscape setting, existing surface slopes, and multiple playable pin locations. Model green and fringe as one heightfield rather than a raised or depressed artificial collar.
4. Use bunkers sparingly and strategically. Preserve a real flag-facing elevation rise/lip (at least 1.2 m from floor on these eleven bunkers; at least 0.4 m higher than the opposite side), and verify a reasonable recovery shot rather than judging solely from overhead.
5. Inspect true ground-level views at several approach and recovery locations. If a terrain seam is found, correct the join only; protect the exact green triangles, sand and its shoulder, and nearby terrain beyond the repair region. The eight-metre V1.3 repair band is a maximum working scope here, not a one-size-fits-all design requirement on future holes.
6. Keep connected neighbors, camera corridor and sea/mountain sightlines coherent. Natural coastline and dunes, not a separate scenery backdrop. Preserve shot-view and flyover controls, playable physics and mobile performance.
7. Seal and validate the course package, check actual shader rendering, replay shot and recovery scenarios, and obtain human architectural review before starting the next hole.

## V1.4 integration

Use the character-rich Fairway & Coastal Architecture V0.2 heightfields for H1, H2 and H4–6; the broad V1.1 blending fields had removed part of the authored relief. Apply the proven V1.3 coupled two-dimensional seam fit only in the eight-metre join. Preserve the exact putting triangles, all 11 bunker profiles, tees/water, and original terrain outside the join. Project only any over-budget discrete grade edges while keeping protected vertices fixed. Carry H3's entire sealed V1.3 package and its already approved repair forward unchanged. Retain the V1.1 forward-facing H6 flyover control and existing coastal sightline saddle.

| Hole | Architectural character | Restoration/refinement |
| --- | --- | --- |
| 1 | Gathering hollow | Native shoulders and run-in to the inviting opening target |
| 2 | Ridge & Saddle | Original directional spine and connected contours, with sand lip and playable channels |
| 3 | Exposed crown | Approved V1.3 Summit package, no changes |
| 4 | Dune amphitheatre | Restore enclosing landforms and approach variety; blend local joins |
| 5 | Split saddle | Preserve the long climb, directional shoulders and ground-game options |
| 6 | Atlantic shoulder | Retain coastal reveal, forward flyover, native dune fallaway and safe green entrance |

Relative to the character-rich pre-V1.1 geometry: 2D discrete bending RMS (cm/m²) in the non-bunker join falls H1 15.01→4.82, H2 15.86→7.39, H3 31.84→5.11 (already approved), H4 22.86→7.58, H5 13.53→5.15, H6 10.05→5.39. Outside the join, H1/H2/H4/H5/H6 restore respectively 2817/4431/3327/2870/2780 nodes previously altered by the broad V1.1 pass. These are intentionally restored contours, not loss of smoothing quality. Maximum new adjustment to the character field is 88 cm (H2); each of the five newly admitted holes preserves all nodes outside the 8 m region. Geometry validation retains the existing 65% adjacent-node grade limit. No new green grids, artificial relief or visual-only disguise.

## Acceptance

- Verify all six packages and yardages (294 / 482 / 167 / 411 / 536 / 125 yd); all 18 pins and exact green triangles; eleven sand lips; invalid package rejection; same engine and contract and no altered historical files.
- Test normal progression, approach and short-game recoveries, 432 short putts / 108 lag opportunities across all 3 pins × 6 green speeds × 6 holes, actual connected terrain, ocean sightlines, and forward camera across aspect ratios.
- Browser diagnostics: matched mobile shot-camera comparisons at approach, behind green toward flag, and behind green facing across the dune, alongside previous Summit comparison and full platform suites.
- Player signoff on real mobile rendering remains the architectural acceptance gate. Keep vegetation and scenery enrichment for the dedicated landscape pass after the course has been shaped. Only proceed to Hole 7 after approval.
