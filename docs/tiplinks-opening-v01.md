# TIPLinks — Opening Sequence V0.1: Hole 1 architectural construction
Preview only. The approved Routing Master Plan V0.3 (6,100 yd, par 71) and Digital Terrain Study V0.2 are unchanged; no other playable TIPLinks holes are included.

## Hole 1 — Par 4, 294 yards
- Standard tee E1300/S735, centre pin E1520/S580; actual horizontal distance 269.12m. Local frame metres: +X to green, +Z golfer's right; yaw atan2(-155,220), vertical datum 16m.
- Original estate tee/centre green heights 15.81/26.84m, unchanged to centimetre precision at the reference positions. Tee platform and broad 42–48m landing shelf retain surrounding shape. Green approximately 32×26m and open, tapered front apron; local contour grade around pin centres ~2.1%.
- Conservative 5-iron placement around 168 yards in calm neutral ground; aggressive driver approximately 237 yards. These are deterministic perfect-contact results, not stock-distance guarantees. A reachable sand hollow on the aggressive right lane, forgiving centre/left, no forced carry.
- Three pin placements (front left, centre, rear right), Stimp 9–14, dry/neutral/wet and configured winds. The optional prevailing WSW profile rotates ENE flow into the supplied north frame using existing wind mechanics.
- Original native rough textures and dry fescue clumps are visual-only; sand and short grass are real validated package surfaces. No trees or synthetic neighbouring holes.
- Source: tiplinks/opening.mjs. Package is built through the same compiler and admitted by the existing provider with original TIPLinks provenance. A 1m centimetre-quantized local field provides physical terrain. Render ground uses that exact triangle field inside bounds, and the true estate interpolation outside, with tiny boundary quantization corrections faded over 12m. The 1140×730m local render window includes the surrounding real estate.
- Distinct practice-only admission and route /TIPDailyPlatform/tiplinks/; no production or cross-course scoring. Contract standalone capability remains true, connectedWorld remains false. The outer local playing rectangle is the technical practice boundary; all 18-hole shared play remains a later milestone.

## Verification
npm run check (engine and contract pins, original package, neutral package regressions, arbitrary yaw and exact local terrain sampling, boundary continuity, material and pin validation, shot replay, normal distance/rough/bunker/penalty checks, green rolls across selected speeds and pins). npm run test:tiplinks-browser checks decorated links, actual WebGL render, mobile portrait/landscape and desktop, flyover, fullscreen, plan, driver shot and Patchman. Browser check is part of the existing dedicated repo verification workflow.

## Next review
This is the first architectural hole, not artwork approval or a finished course. Review first tee sightline, fairway width, right hazard, approach progression and green contours on mobile. The inland ridge is real; no distant mountains or sea are artificially moved closer to the playing corridor. The current renderer's ordinary shot far plane is 700m, flyover far plane 1800m. Future distant skyline visibility and multi-hole scenery need separate visual validation, not physics changes. Build Hole 2 only after Hole 1 review.
