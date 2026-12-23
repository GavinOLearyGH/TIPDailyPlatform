# TIPLinks · Full Estate Landscape & Visual Identity V1.0 (Phase D)

One native-inspired visual ecology across all 18 holes. Exposed foredunes and headlands receive taller, warmer marram; established inland dunes receive lower, cooler fescue; localized wind-sheltered areas receive low overlapping gorse crowns and subdued gold flecks. Wind-oriented, multi-scale variation blends fixed dune, weathered stems, sand and rough into a single estate texture. Both ridges and the coast are read as landscape, not isolated hole borders.

## Implementation and safeguards
- Deterministic world-space 2.2 m plant cells, consistent species, dimensions and color across adjoining holes; distant density falls with the existing view budgets. The full estate viewer uses these same cells at lower density.
- No vegetation in tee, fairway, surround, green, sand or water footprints; grass clearance at least 1.65 m, shrub anchors at least 6 m. Open tee departures; no coastal plants in the rock/swash strip. Rough texture is an alpha-masked overlay, preserving short turf and sand paint.
- Gorse is stylized with existing non-colliding render primitives, not a new hazard or lie. Marram/fescue use the existing colored six-blade mesh. No change to engine, gameplay, course package, Course Data Contract, routing, yardages, terrain heights, or Phase C bunker/green/fairway architecture.
- Both views load unchanged V38: 18 holes, par 72, 6,710 yards, 76 bunkers. Previous review routes stay available.

## Review
- Playable: /tiplinks-estate-vegetation/
- Whole estate aerial and topo: /estate-vegetation/
- Compare H6/12 exposed headlands and H7/8 Atlantic corridor with H2/3/14/16/17 established dune interiors. Confirm visual density and ball readability on mobile before individual hole polish. Species are a design interpretation, not a measured botanical habitat survey.
