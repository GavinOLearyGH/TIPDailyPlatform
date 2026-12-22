# TIPLinks — Front Nine Completion V0.1

The construction baseline is the opening-six Architectural Standard V1.4, not finished artwork. Build three original holes per architectural sequence, then refine the full eighteen. No course-specific mechanics, shared product navigation, production data, Springhaven or TIPCore changes.

## Approved routing and architecture

The exact Routing Master Plan V0.3 tee, bend and green coordinates are retained. Local rigid frames allow nine disjoint standalone terrain fields on the same estate. Rotating two local coordinate frames to fit their footprints does not rotate a world hole or change its yardage. The reference scorecard is 3,098 yards/par 36 out, 6,100 yards/par 71 total.

| Hole | Par / yd | World route E,S metres | Architecture |
| --- | --- | --- | --- |
| 7 — The Dune Passage | 4 / 445 | (435,300) → (560,400) → (635,635) | Valley descent, long rolling landing area and rising approach. Three directional bunkers; a small seaward shoulder notch opens a limited long-distance sightline, without moving the sea or elevating the green. |
| 8 — The Falling Fairway | 4 / 337 | (685,705) → (825,745) → (935,865) | The raw 16.1 m descent is preserved, with a sloping landing shelf rather than a flattened plateau. Two directional bunkers, downhill running channels, receptive diagonal green. |
| 9 — The Saddle | 4 / 301 | (955,760) → (1105,820) → (1205,765) | Broad outside line and optional inside-corner drive. Two directional bunkers and an open approach, saddle contours across the green. |

All three fairways have varying width and shape, with terrain features crossing mowing edges. Green and surrounds are one authored heightfield with broad directional landforms and quintic transitions (no outline ridge or edge-distance collar). All seven bunker bowls have the taller flag-facing lip and a lower recovery side. Nine new pin positions use the existing three-percent neighborhood limit; the existing stimp, physics, wind and surface mechanics are untouched. No new materials or vegetation system.

## Gameplay examples

Deterministic clean calm shots, using the unchanged engine and center pin. Hole 7 Driver 100% then 4 Hybrid 100% (1.68 m remaining); Hole 8 Driver 100% then SW 85% (0.84 m); Hole 9 3 Wood 100% then 9 Iron 75% (3.44 m). All three have playable 4 Hybrid alternatives. H9 can use a driver aimed inside the bend (−0.14 rad from the authored landing target), reducing the measured remaining distance to 34.73 m; the conservative line is deliberately not an automatic driver shortcut. The front-nine test checks all seven sand escapes and a Texas Wedge option on each new hole, 216 short putts and 54 adjustable lags across six speeds and three pins. Results are deterministic examples, not guarantees in wind or missed timing.

The existing six packaged admissions, all previous published module graphs, approved terrain, flags, camera and gameplay files remain byte-identical. V18 adds only the three new admissions, connected presentation and versioned controller import graph. Neighboring golf terrain becomes visible in existing views as part of the shared estate; no neighbor is added to the physical or scoring domain of the active standalone hole. The coast remains the original datum-zero world mask. The rendering budget remains <=210,000 terrain points and <=12,000 fescue tufts. Full 9-hole scored round progression and production features remain outside the independent practice preview. In particular the H7 coastal view is a distant, side-on glimpse rather than an ocean-front hole; H8 has a stronger tee-side view. Final vegetation, coastal art, hazard balancing and detailed hole-by-hole visual review are deferred to the complete-course refinement pass.

## Verification

Run `npm run check` including `tests/tiplinks-front-nine.test.mjs`; `node tests/tiplinks-front-nine-browser.mjs` for three portrait shots/plan/green/putts and `npm run test:tiplinks-browser` for the full nine-hole responsive matrix. GitHub Actions publishes screenshot artifacts for visual review. Publish only the dedicated TIPDailyPlatform Pages preview. Physical mobile Safari review remains a human acceptance requirement.
