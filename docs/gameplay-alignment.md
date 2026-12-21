# V0.2B.1 — Gameplay Experience Alignment

Preview only. Source baseline: 2368924bdaf1f6e2985fb131e95a20a3f53e4084 (V0.2B). This is a shared Platform player, not a TIPLinks-specific game. Two existing synthetic holes, immutable geometry and course manifests, Engine 0.1.0, TIPCore 0.2.0 Course Data Contract 1.0.0, product header and catalog remain independent and unchanged. No authentication, records, competition, production services, remote weather or Springhaven dependency.

## Reference
Springhaven read-only reference: current TIPOS_V3.0 main daily-challenge/course/play.html (blob 3cd74fe55ec086cf6c2aa69ab0c5d027c795a5d4), play.mjs (962a2f9920ba92097d6108985e054f7aa4b87491), putting-read.mjs (f5fd5b6c784dd7da4c0d1a5665914f2c19a4af71), patchman-hud.mjs (52ec358553e3b54eb3eddea3e329f1eff8b315c7), daily/tipdaily-gameplay-v1.1.css (55188a6b31976dfb85e6756d8a33daf54495e9dd). Current reference HTML selects build 0.3.0-8fab16d21f; its published release play.mjs (blob 8618e85df60553bdbf8a789e59a7a00af926c32b) was also checked for the same control and timing wiring. The previously verified engine extraction retains the original core control/HUD/physics APIs. Springhaven source is reviewed but is not a runtime or build dependency. No Springhaven hole data, styling assets, navigation, identity, official play, event or storage code is included.

## Shared experience
- Compact mobile HUD: hole/par, lie, heading-relative live wind, score, pin distance and TIP Says. Original engine shot HUD draws the power rail, clean/perfect/overdrive timing and minimap. Stock carry, lie suitability and conditional Texas Wedge/Chip & Roll/Sit/Spin options follow the pinned engine.
- Touch: pointer capture begins a pull only within the original ball hit radius. Drag the course away from the ball to turn; pull back for power, slide sideways for aim, hold and release in the green zone. Original nonlinear power, fine aim, driver detent and strike-clock math. Putt release uses power/aim, not contact timing. Keyboard arrows and hold/release Space, Shift for driver overdrive. Pointer cancellation, lost capture, blur, tab visibility and Escape cancel without accepting a stroke. Fullscreen is a reversible viewport-filling stage (no browser permission required).
- Patchman reports measured carry, bounce+roll, total, shot type/power/contact, starting lie and penalties from authoritative metrics. Original generic slope/green reads and flyover camera are adapted to constructed green and authored corridor rather than Springhaven-specific route/position branches. Three-dimensional Green View, degree arrows, minimap/plan and Face Pin cue are available without modifying course geometry.
- Natural configured gust-v3 or fixed wind. The contract already supports a versioned wind model; exact model and base vector/seed are sealed into practice conditions. Fixed remains the provider default for deterministic authoring tests, the UI defaults to natural gusts. Time advances at the existing 240 Hz engine rate while playing; a shot captures an integer release tick, then the same engine settles its authoritative session and visual replay. Rendering animation uses the engine's actual tick rate; reduced motion settles every tick immediately. Low-frame-rate rendering accumulates the full visible elapsed time and catches up with bounded per-frame work without dropping physics ticks; hidden tabs pause. Idle rendering is limited to visible animated cues, with reduced-motion idle frames suppressed, and the camera handles a zero-length green approach. No weather services or hidden changes to calibration.
- Manual contact/power remains behind explicit Lab controls, for unranked validation only. All strokes route through createSession; UI cannot bypass the adapter or the engine's rules. Real play remains in-memory and local. UI reset starts a fresh practice context.
- The stage is responsive, uses independent neutral presentation and retains the existing universal catalog header. Fullscreen, flyover, green view and other overlays do not change engine state. Original production scorecards/leaderboards/official-play and cross-country are not implemented. On standalone practice score remains E until the hole completes, as in the reference.

## Verification
All baseline construction, exact engine golden vectors, isolation, package and contract checks retained. Additional tests: continuous timing across power changes, explicit chip/precision/putt rates, reachable pull/overdrive detent, gust model seal/seed/release replay, generic green/Patchman and flyover math. Browser tests exercise the real touch or pointer pull and release path, cancellation, overdrive, map, flyover, Patchman, manual practice completion, reset, keyboard, isolation and mobile/desktop viewports. Inspect the associated GitHub workflow run for actual pass/fail counts. Physical iPhone/Safari and real-device FPS/ergonomics remain human review gates. The preview is not an official daily competition and does not claim byte-identical full Springhaven UI.

Next: after review and approval of the playing experience, V0.3A — TIPLinks Course Design Principles & Master Planning. Direct data-based hole construction remains the workflow; no graphical editor. Future yardage books, plans and aerials should consume the original geometry.


## V0.2B.2 — Interface refinement

The Course Lab's in-play universal header now shares the stage's left edge and width (normal setup header and TIPCore components unchanged). Plan, Green View when available, Flyover and fullscreen use a single right-hand rail; Face Pin remains on the left. The fullscreen button uses distinct expand and reduce corner icons with synchronized accessible name, pressed state and tooltip. Short landscape uses the same stack beside, not over, the bottom shot controls. Layout regression checks cover the existing eight viewports, including full-screen entry/exit, Escape and reset, button bounds and the usable central view. The pinned engine, Course Data Contract and hole packages remain untouched.


## V0.2B.3 — Green View animation alignment

The Springhaven controller continuously supplies the current render time to the renderer during green readings. In the independent Platform player the idle loop previously omitted the settled Green View, freezing the existing moving downhill-flow markers. Both direct and putting Green View and the ordinary near-green shot view now redraw at the engine's existing 50 ms grid-tick cadence; the flyover keeps drawing after arrival. The controller supplies the stable, terrain-clipped green region to the unchanged engine grid API, matching the reference's raised/clearer grid geometry. Slope labels stay stationary and are reprojected on layout change rather than recreated each frame. Reduced-motion views keep a static grid; hidden tabs do not render it. Synthetic course terrain palettes, heightfields, pins, physics, engine identity and the Course Data Contract are unchanged. Browser tests compare actual rendered canvas screenshots for movement and stillness, including a controlled non-ace approach to the green, flyover arrival and returning to shot without accepting a stroke.

## V0.2B.4 — Cup clearance and shot motion

The reported cup obstruction is a rendering-depth problem, not a pin-placement
or physics problem. The region grid's raised lines (+40 mm) and flow marks
(+50 mm) can pass over the cup (+13 mm). A 450 mm render-only exclusion
around the active pin protects the cup and rim, including the segment and
flow-marker extent. The grid remains clipped to the actual green. This changes
neither the course surface nor the engine cup, capture radius, pin, or terrain.

Read-only comparison against Springhaven's current Daily Challenge found the
same Git blob identities for physics, controls and round modules. Its player
holds the putting view at release and delays the follow camera until 0.3 s,
easing the camera at 9/s; the lab previously snapped straight into follow mode.
Restore that presentation and use the renderer's visible ball position.
Update the minimap/wind at at most 10 Hz during shots, bypass inactive marker
DOM work, and limit the visual trail to 34 samples in the reference cadence.
The accepted simulation and replay still execute every 240 Hz engine step, with
a 90-second catch-up bound and the existing hidden-tab pause. No pace multiplier,
new physics values or shortened roll tails.

Controlled calm, Stimp 11, standard tee / centre pin: 92% 6-iron 1,170 airborne
ticks (4.875 s), 1,888 rolling ticks (7.867 s); subsequent 24% putt 465 ticks
(1.938 s); 90% driver 1,227 airborne ticks (5.113 s), 604 rolling ticks
(2.517 s). Replay states exactly equal the accepted engine state. Geometry
tests inspect actual grid triangles through 108 phases at several pin offsets;
browser timing tests compare real elapsed replay against calibrated ticks.
Device perception and FPS still require physical mobile review; synthetic
geometry naturally influences bounce and roll duration. Do not tune the engine
to compensate for the course lab's temporary geometry.

## V0.2B.5 — Driver timing feedback

The engine's original ShotHUD already exposes the full-power and Overdrive
classes, gold perfect-timing stripe, calibrated window widths and moving strike
marker. The lab had only a muted generic panel glow and no power-rail shake.
Restore the reference 400 ms full-power cue, 1.1 s repeating Overdrive outline
and 150 ms power gauge vibration. Additionally show the same full-power gold
cue on the gauge itself when the engine confirms a perfect-timing window for
a held Driver shot. The glow and vibration are visual feedback, not timing
windows or physical device vibration. Reduced motion retains static status
colors and the functional strike marker but suppresses decorative motion.
Cancel and release clear the feedback. No engine files, shot clock, pull
mapping, contact window, power bonus, trail rules, or course data are changed.

## V0.2B.6 — Compact Patchman disclosure

Place the existing shot readout inside a positioned Last Shot anchor, so the
panel's lower-right edge follows the actual button in portrait, landscape
and fullscreen. When the left controls stack, keep the panel above the full
control row so they remain reachable. Cap the panel at 310 CSS pixels and use a compact responsive
three-column distance layout. Keep all original detail, including shot count,
club, power, contact, starting lie and outcome, plus carry, bounce + roll and
total travel. No metric computation or scoring logic changes. The Last Shot
button opens and closes the disclosure; Escape restores focus, and a pointer
press elsewhere on the stage, starting another shot, changing view, or reset
dismisses it. Remove the redundant close button. Preserve keyboard and touch
access and permit scrolling rather than truncating unusually long shot data.
