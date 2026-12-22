# TIPLinks Hole 2 V0.2 — Architectural refinement

Approved local amendment following player review of V0.1. This is original TIPLinks geometry, not a reproduction of a real golf hole. The historic Routing Master Plan V0.3 remains intact as an archival baseline; `routing-hole2-v02.json` supersedes **only** its second hole. All other entries retain their existing coordinates, yardage and par. Hole 1's package and inputs are byte-identical.

## Corridor and strategic character

- Par 5, 482 rounded routing yards (440.56 m); tee E1600/S605 remains fixed, green relocates 48 m north to E1600/S182. The revised line passes E1645/S460 → E1659/S390 → E1652/S330 → E1630/S260. Overall heading change ~38° rather than ~70°; maximum individual turn ~18°. Independent practice footprint uses the same rigid -98° orientation and a narrower 1 m heightfield, with more room behind the relocated green. The original estate itself is unchanged.
- The natural tee/centre heights are 27.61/46.50 m, approximately +18.9 m net climb. The crest rises above the green; a longer second shot exposes a downhill finish. Hole 3's tee remains untouched, ~84 m straight-line from the new centre green. The 18-hole provisional total remains 6,100 yd and par 71.
- Landing widths remain generous (~47–49 m at 175–195 yd, ~42 m at 320 yd). The safe lay-up is visible around 300 yd; the pin is naturally revealed beyond the crest near 330–335 yd. The inside bunker moves to station 248 m, 23 m inside the centreline; it is reachable on a poorly placed second shot. Green/apron shaping broadens the transition to the natural ridge, keeping pin locations playable. Modest local crest cuts improve visibility; none affect the shared raw estate or Hole 1.
- Same pin IDs, green vocabulary, wind options, and 35×27 m green. V0.2 package `tiplinks-ascent-g2` 1.1.0, layout `standard-v2`. Direct tee-to-pin HUD is approximately 463 yd; scorecard measures along the centreline. No engine/physics or Course Data Contract changes.

## Accurate plans

Both TIPLinks maps use a platform-only presentation adapter with a single metre-to-pixel scale; the engine continues drawing original surfaces, aiming line, ball, pin and trail. Fit the rotated local bounds into the actual CSS canvas size, maintain integer-pixel rounding only, and letterbox the remaining area. The return button has its own row, not over the full plan. Setup thumbnails already use equal-axis scaling. This map correction applies to both TIPLinks practice holes; Hole 1 geometry, physics and HUD controls remain unchanged. Existing Course Lab, connected-world proof and Springhaven are not changed by this adapter.

## Verification and publishing

Automated checks validate the original H1 manifest/source and unaltered V0.3 routing baseline; amended corridor length, heading change and 60 m centreline separation from all other study corridors; connected ground, seams, scope isolation, render mesh budget and neighboring sightlines; actual shots, three-shot par route in calm and playable progress in head/tail/WSW winds; playable bunker/recovery; green pin zones and stimp. Browser suite verifies both holes in portrait, landscape and desktop and checks that each in-game map is equal-scale within pixel rounding, with an unobstructed Back to shot button. Engine and TIPCore pins remain checked by existing test suites. Real phone performance and visual character remain for player feedback.

Versioned cluster V2, G2 package, plan adapter and TIPLinks-specific stylesheet prevent loading old cached geometry with new scenery. Deployment only to TIPDailyPlatform Pages; no official play or connected scoring.
