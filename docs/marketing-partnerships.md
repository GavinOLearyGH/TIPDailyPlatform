# Marketing & Partnership Playbook V1.0 — review
The review is a companion to the Course Development Playbook, delivered at /marketing-partnerships/. It is not a fourth brand pillar or a production marketing landing page. Retain Springhaven independently, TIPLinks practice-only, and current engine, contract, courses, player data and services.

## Updating the evidence
The source export remains private. To refresh the dated aggregate only, run locally:
```bash
python3 scripts/marketing-engagement.py /private/path/springhaven.sql --exclude-from YYYY-MM-DD > /tmp/aggregate.json
```
Use the first incomplete challenge date as the exclusive cutoff. Compare output with Admin and TGN reporting, verify schema/coverage and exclusions, and approve the public aggregate. Never commit the input database, raw records, replays, browser identifiers, player names or personal data. If overlap assumptions fail, stop and reconcile privately. Replace the dated JSON and update page copy, table and one-pager together, then run the tests. The first snapshot covers Nov 17–Dec 22 inclusive; observed activity includes possible staff/test and moderated play, so cannot be represented as verified unique members. Do not claim funds raised or event results without reconciliation. Named club marketing use needs club approval.

## Review assets
Positioning, offerings, evidence, audience discovery briefs, scenario tool, TIPLinks and course playbook links, copyable introductions/email/cold-call/deck outline, one-page print layout, conference brief, reporting template and repeatable asset prompts. Each asset remains draft until approved. No private access, payment collection or official live competition added by this page.

## Delivery
Source files reside under marketing-partnerships/. Build copies them unchanged, along with existing shared course-development styles and copy functionality. Use the standard preview and publish only scoped artifacts. Review on mobile and desktop, including all clipboard and calculation controls, print preview and links. No changes to gameplay, weather, engine or course packages.

### V1.4 — Partner Event Delivery & Reporting

The new organiser workspace is the fourth partnership asset: from partner offer and demonstrable golf to configuring, rehearsing and reporting a single-hole event. It includes a planned window, readiness checks, player entry/QR sign, local rehearsal stages, replaceable single-session measurement snapshot, separate illustrative USD scenario and exportable partner review. It is deliberately **not** a live event manager, shared leaderboard, online payment or event-wide analytics solution. The existing verified Springhaven aggregate evidence remains separate and no player records or identifiers are published.

### V1.5 — Course Partnership Experience

The partner-facing course discovery asset (`course-partnership/index.html`) connects the review showcase to the 12 existing Course Development Playbook gates. Partners can discuss a signature hole, curated collection, nine holes or 18 holes using authentic TIPLinks imagery and playable previews, then prepare a local copyable/printable discovery brief and first-gate development handoff. Proposed ongoing programming and measurement remain independent of the verified historical aggregate. No private club access, live services, payment, quotes, deadlines or actual outcomes are inferred. See `docs/course-partnership.md` for scope and release boundaries.

### V1.6 — Commercial Partnership Toolkit

Use `commercial-partnership/index.html` to connect the event/course discovery scope, conversation-readiness checklist, proposed commercial structure and seven review materials. No preset rates; optional internal fee assumptions use an explicit currency and recurring term, are not approved proposals and are excluded from the partner-facing drafts. The Course Partnership Experience can explicitly export a validated local handoff to paste into the Toolkit. Neither page stores leads or sends communications. See `docs/commercial-partnership.md`.
