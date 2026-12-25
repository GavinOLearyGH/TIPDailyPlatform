# TIPLinks V0.2B — The Round Experience

## Product
The registered TIPLinks homepage and Play/Practice/Explore destinations remain unchanged. Play now launches the dedicated `tiplinks-round/?format=…` host, with the V0.2A daily rotation and front/back choice. Direct historical daily-weather review and custom practice remain independent and unchanged.

- A single in-memory lineup of exactly 1, 3, 9 (front or back) or 18 admitted holes; no wrap or extra hole at completion.
- Standard tees, centre pins, one validated course-day Valentia weather record for all holes. Today’s locked forecast is used when available; otherwise a deliberately selected illustrative scenario is clearly labelled. The old daily-weather page keeps its tomorrow forecast preview. A mismatched course day fails closed and asks the player to return to round selection.
- The engine’s verified single-hole completion and stroke/penalty counts feed a host-level scorecard, never an invented score or altered engine session. The existing HUD score is cumulative **through completed holes**; current-hole strokes remain visible separately.
- A compact in-round scorecard with hole, par, yardage and completed strokes/relative score; completed and unplayed holes distinguished. Next hole appears only after an accepted hole-out; the last hole opens the final scorecard and total. Play Again replays the same lineup and conditions in a clean in-memory session. Choose another format or return to TIPLinks.
- No single-hole reset within normal rounds. Explicit End round confirmation, preserved universal navigation guard, and retry of interrupted hole opening/rendering without losing previously completed holes in this tab. No scoring result on a failed/rejected shot. The player can restart an interrupted hole, but not a completed hole. Native details and focused result controls support keyboard navigation.
- No identity, publication, official attempts, leaderboard, round storage, competition, automatic pin changes, Activity Awareness or Resume. No contract update. Existing developer routes and manual testing remain available in Practice, not the normal round UI.

## Technical boundaries
The generator creates a separate host page/controller from the V0.1 weather player with precisely enumerated presentation hooks. It retains the exact stage HTML, renderer, swing, engine command and animation replay code. No changes to prior engine, weather, geometry, terrain/vegetation, asset IDs, manifests, TIPCore or partner content. The original weather and practice controllers remain byte-identical. The score uses completed verified engine snapshots only; penalties are included in strokes and not double-counted.

## Verification
V0.2A Pages parent: c5d676528ad2c7862ec657a41d3e1cb42b342b2c. Regression seal: only the Play selector HTML and its link-generation module may change, with five round-host additions. Exact existing stage and critical engine/animation code comparison, plus unit tests for every format, real H6 penalty and hole-out into H7, failed opening and invalid records, browser tests for mobile/micro-mobile/desktop, missing weather, actual Play 1 end and replay, Play 3 transition, cumulative score and exit confirmation. Browser automation exposes the original manual test striker only in its isolated page for deterministic real-engine shots; normal round UI does not expose it.
