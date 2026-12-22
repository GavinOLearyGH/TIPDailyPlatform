# Atlantic Corridor — Playable Review V0.1 (Master Plan V0.4)
Status: dedicated preview, not production or final architectural approval.

The V0.4 landscape approved for construction is the source of the four new
hole packages. H1–5 retain the exact V19 signed admissions and 1m fields. H6–9
retain identity but each has a new package version 2.0.0 and geometry revision.
The original V19 course and the separate V0.4 terrain study remain independently
accessible. The catalog's Play TIPLinks link targets the new route
`/tiplinks-atlantic/` to avoid breaking the old comparison and stale browser caches.

| Hole | Par | Yards | Character |
|---|---:|---:|---|
| 6 | 3 | 188 | The Head: longer exposed par 3, open approach, pot guarding inland side. |
| 7 | 4 | 450 | The Coastal Shelf: downhill landing choice, then longer coastal approach. |
| 8 | 4 | 376 | The Bay: controlled landing shelf and rising approach; overdrive must not run through green. |
| 9 | 4 | 434 | The Inlet: inland return via shaped ground and a longer second shot. |

Front nine 3,338 yards/par 36; provisional 18 holes 6,340 yards/par 71.
The coordinates and sampled alignment lengths are exact to V0.4; back-nine
routing remains provisional, unbuilt, unchanged.

## Construction
1m local heightfields use the approved 2m PNG and its 5m triangular shared
terrain convention. Asymmetric fairway widths and authored outer landforms,
plus directional green contours and eight flag-facing bunker lips. Pin
positions and all surface polygons are validated by the existing compiler.
The new coastal rough near H7 and H8 has marked out-of-bounds strips (the sea
is part of the same scenic world). These are not forced water carries.

The source terrain had very steep coastal shoulders outside the fairway
envelopes. The standard geometry contract caps adjacent height differences.
A local Lipschitz grade constraint adjusts only offending height samples,
using fixed playable green/tee anchors; it is a course earthwork process,
not a renderer or gameplay physics change. Broader rough transitions
feather the resulting boundary corrections into the surrounding landscape.
H6 has a deliberately broad, directional seaward fallaway beside the green
to improve real player-camera visibility; no camera yaw override.
The V0.4 authoring/terrain study itself remains byte-identical. Detailed
coastal rough, sea interface and all green surrounds remain subject to
visual review, not claimed to be complete.

## Verification
New package/admission and terrain checks, actual engine flight and roll,
normal driver/overdrive, separate club choices and approaches, pin positions
and putting, bunker escapes, fringe shots, actual coastal penalties, exact
local/neighbor rendering agreement and mobile mesh budgets. Original
engine 0.1.0, gameplay controllers (only their versioned module URLs differ),
Course Data Contract, historical Pages graph and H1–5 packages preserved.
Run `npm run build`, `node --test tests/atlantic-v04-play.test.mjs`,
`node tests/atlantic-v04-browser.mjs`. Browser suite uses portrait mobile
practice with the existing HUD. Visual taste and mobile Safari remain owner
review items. No official records, navigation or production services added.
