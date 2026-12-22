# TIPLinks — Hole 5 V0.1: The Long Climb

Preview practice only, fifth hole of the original public course. Approved
V0.3 centreline E895/S295 → E750/S240 → E450/S90, 490.491 m (536 yd),
par 5. Tee/green 8.1/30.2 m on the estate, net rise 22.1 m (72.5 ft).
The 18-hole provisional scorecard remains 6,100 yd, par 71.
The five constructed holes total 1,890 yd, par 21.

## Architectural design
A broad valley opening (~47–49m sampled fairway at driver landing),
climbing middle with a playable intermediate shelf (~45–46m from
365–390yd), and upper plateau. A left-side pot bunker at ~218yd warns
against an overly aggressive drive, a right-side bunker at ~427yd tests
the upper plateau line, and a right greenside bunker guards the diagonally
oriented saddle green. One open running entrance, no forced water carry,
no new lie rules. Genuine dune rolls, staggered fescue shoulders and
shallow swales are original authored heights. The rough's maximum
sampled centre-difference grade is ~51%, with pre-existing validation of
adjacent 1m grid heights at 65%; the playable landing areas are much gentler.

The new 38 × 27m nominal green is an asymmetric saddle: a shallow concave
cross-section with changing depth, plus side and frontage runoffs.
Measured green height spread ~0.66m, median grade ~2.1%, sampled maximum
4.3%; all three fixed pin coordinates meet the Course Data Contract
placement validation (3% neighborhood budget). The open approach offers
chip, pitch and Texas Wedge options without altering the existing
engine. All six green speeds, all three pins, neutral-condition lag demonstration
with the existing physics, not a promise of universal easy two-putts.

## Strategy and sightline validation
Approved estate climb remains. Local pad and compact relief features lower the
foreground crest just enough to reveal the intermediate lay-up; the upper
plateau remains partly blind from the primary landing. No change to global
estate, Holes 1–4 or routing. Actual shot-camera checks:
- 185–230yd tee target sightlines clear by >0.3m in the preferred lane.
- 350–390yd lay-up targets remain visible from 185–250yd first landing
  sample locations. The 375yd shelf is visible from the intended first
  landing.
- Pin remains hidden from the valley, is revealed from the intermediate
  shelf; the upper target is partly screened. No guaranteed ocean view.
  The major coastal reveal remains reserved for Hole 6.

Engine tests in calm/head/tail/WSW prove clean three-shot progress into
the putting surface with ordinary club and power choices. In calm the
controlled drive leaves ~295yd, 6 Iron lay-up ~153yd and 95% 5 Iron
approach ~1.3yd to the centre pin. A full 3 Wood second from the same
drive and better angle can leave <110yd, but a shot aimed at the upper
right bunker can land in sand. Conservative hybrid route leaves <180yd
after two. These are deterministic technical examples, not guaranteed
players' outcomes. The left driving bunker and upper right bunker
intercept actual shots; all three permit SW escape. All 18 pin/stimp
settings exercise short putts, adjusted lag putting and Green View
readings. No changes to the existing physics, club calibration,
controls, HUD, penalty rules or TIPCore.

## Connected-world implementation
`tiplinks/long-climb.mjs` is the V0.1 authoring source; metre grid
and world placement (rigid yaw from E895/S295 to E450/S90). All five
local rectangles are disjoint. Historical V6 graph and four approved
package hashes remain identical. New V7 graph imports that exact set
and adds only the fifth sealed package; no course-specific gameplay
logic. `cluster-world.mjs` generalizes the existing visual-cluster
composer for future holes. It samples exact owner and neighbor surfaces,
blends boundary quantization corrections outside fields, and renders
unified native fescue, plan, texture and TIP shield flags. Physics still
belongs exclusively to the active hole. Preserve the 12,000 fescue tuft
budget by redistributing the neighboring scenic tuft allowance (1,125
maximum for each of four neighbors; active 7,500). Tested dense+coarse
mesh count <=210,000 on all five active holes. The new fifth is not a
round traversal mode, and does not establish Hole 6 geometry.

The sole deployment is TIPDailyPlatform GitHub Pages preview, no Springhaven
or other products. Preserve earlier source/package graphs and routings.
Browser matrix covers portrait/landscape/desktop, five-hole loading,
flyover, plan, HUD, normal shot trails and Patchman, plus three-shot
progress and Green View for Hole 5. Real mobile Safari review remains
part of the owner's approval.

Next: Hole 6 — Architectural Review, the Atlantic reveal. Do not yet
construct it, alter routing or perform a global landscape pass.
