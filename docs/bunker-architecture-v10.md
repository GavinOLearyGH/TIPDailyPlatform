# TIPLinks — Bunker Architecture V1.0

## Approved scope
The opening nine remain par 36, 3,338 yards. Preserve Routing Master Plan V0.4, the connected estate, exact tee and pin positions/elevations, putting greens, fairway mowing edges, engine 0.1.0, gameplay and Course Data Contract 1.0.0. V23 seals nine independent revised course packages; V21/V22 remain available as before/after references.

## Architectural intent
Bunkers are hazards, not decoration. Prefer conspicuous, compact, irregular pots and natural dune cuts, guarding the desirable landing or approach angle while leaving an alternative. A cut has a flatter central floor, a distinct greenward lip, a lower rear or side escape, and a feathered join to existing landforms. On sloped sites the low exit can be sideways rather than straight back. No added penalty rule or change to club/ball physics. Existing sand polygons remain exact; the cut and surrounding local relief are refined. Four approximate markup positions have minor siting adjustments (2–10 m) to obtain playable exits and avoid an artificial hillside cut.

| Hole | Existing | Added | Intent |
|---|---:|---:|---|
| 1 | 2 | 1 | Front-left approach pot; room between sand and green for a recovery or aggressive drive. |
| 2 | 2 | 3 | Right fairway, right approach, and right green-side defence. |
| 3 | 1 | 1 | Dune-side short-game recovery, not a symmetrical green ring. |
| 4 | 1 | 3 | Staggered fairway sand; central strategic choice and two edge cuts. |
| 5 | 3 | 2 | Long-climb landing hazard and front-left green approach. |
| 6 | 1 | 1 | Headland/seaward front green defence; no tee elevation redesign yet. |
| 7 | 3 | 1 | Landward greenside defence. |
| 8 | 2 | 1 | Seaward approach/green defence. |
| 9 | 2 | 1 | Fairway/approach angle. |
| Total | 17 | 14 | 31 |

## Implementation
bunker-architecture-v10.mjs uses the actual signed V21 field as the base; local slope-constrained heightfield cuts only, with exact anchors outside 7 m of the bunker and within 2 m of green, tee, coastal out-of-bounds or another bunker. Shapes use the same sand material and existing terrain collisions. The maximum existing adjacent heightfield grade is 65 cm/m; near-vertical stacked-turf revetment cannot be faithfully represented in this 1 m terrain format. We keep directional physically modelled faces and the current sand/face shading; no false vertical faces or special physics. The smallest old pots have a limited flat floor. Visual turf revetting/finer representation can be considered separately, without secretly changing the contract.

New mobile sequential review at tiplinks-bunkers/; full estate and downloadable plan at estate-bunkers/. All 18 tee/green viewpoints remain, with 10–18 only provisional. V22 references unchanged.

## Next routing review (not implemented)
H13 (272 yd) and H14 (456 yd) remain too short per owner feedback. Study longer H13/14 corridors within the green markup, retaining strategic angles and space between corridors. H13 should offer a substantive championship-length par 4 (not another drivable short par 4); H14 should become a full three-shot / risk-reward par 5. Show yardages, separation, slope and landform profiles before authoring. H6 elevated tee/valley/green sightline remains a separate landscape milestone; this bunker pass preserves its tee, green and elevation. No routing changes in V23.
