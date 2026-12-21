# TIPLinks — Hole 1 V0.2: Landscape & Architectural Character

Architectural practice preview, not an approved finished course. Scope: TIPDailyPlatform only. Existing Routing Master Plan V0.3, estate Digital Terrain Study V0.2, engine release 0.1.0, Course Data Contract V1.0, game rules, practice conditions and shared HUD stay pinned. No other holes, new lie classes, obstacles, player records or production services.

## Changes

- Maintain the original 294-yard par 4, tee and pin locations, 42–48m main landing, playing outlines, aim points, world transform and technical boundaries. Physical fields now revision tiplinks-opening-g2, sealed package 1.1.0, layout standard-v2. V0.1 remains in repository history. The previous sealed surface and placement hashes are tested.
- Staggered asymmetric dune shoulders and swales (up to about 4.1m increase from V0.1), feathered by distance to the playing surfaces and the perimeter. Mild undulation on fairway margins; centre landing and putting surfaces retain V0.1 heights. Localised 0.10m additional bunker hollow depth with existing shaped boundary; no new hazard or forced carry. Terrain is the same exact physics/render field inside the footprint, including all dune shoulders.
- tiplinks/landscape.mjs: deterministic world-coordinate procedural colour palette with olive, straw, moss and sandy variations; world-aligned coarse rough texture, higher-resolution near field and subtle first-cut tonal transition. Existing natural lighting highlights real contours; no new shader or engine code. Short grass stays readable and bunker lip shading still comes from the existing renderer.
- Up to 7,500 bounded six-blade grass clumps (about 135,000 vertices, <=3.24MB vertex buffer), irregular density, varying height, colour and radius. Contact shade helps anchor grass in the texture. These use the pinned renderer's existing fescue representation, not a collision object; guard clearance around short grass and sand keeps the actual surface legible. No trees or fabricated neighboring holes. Layout can be reused by subsequent original holes.
- In the shared preview controller clear the 3D flight trace when the shot terminates and pass no flight trace when not animating. Retain plan trail and Last Shot/Patchman; no shot-state/physics adjustment.

## Preview and verification

Revision-specific preview entry, landscape and geometry module URLs avoid mixing previously cached V0.1 data with V0.2; the browser checks the admitted geometry/package revision.

Existing TIPLinks route: /TIPDailyPlatform/tiplinks/. Build and automated regressions include unchanged engine and contract byte pins, V0.1 routing, geometry grade, actual terrain seam and shot-camera visibility, playability of both lines and bunker, recovery and putting, deterministic scenery and budget. Browser suite checks normal-motion flight trace active and cleared after rest, Patchman preserved, and mobile portrait/landscape and desktop.

## Outstanding visual work

These are stylised procedural grass blades and ground textures, not photorealistic vegetation. Near dune shapes are original; the estate beyond the licensed footprint is unchanged. Shot-camera far plane remains 700m (flyover 1800m); real mountain peaks sit substantially beyond that distance. No relocated mountains, background image or fake coast. Later corridor and multi-hole scenery work must study horizon visibility and wider performance with the maintained engine. Real-mobile frame-rate and visual quality require user play; desktop emulation is not a physical device benchmark.
