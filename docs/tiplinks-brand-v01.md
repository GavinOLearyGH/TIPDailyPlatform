# TIPLinks V0.1 — Brand & Ecosystem Alignment

## Scope
TIPLinks is the original virtual links course within TIPGolf — Play the Course. The exact registered preview destination remains https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-estate-vegetation/. It is independent practice, not a new official mode. The daily weather route remains https://gavinolearygh.github.io/TIPDailyPlatform/tiplinks-daily-weather/. The TIPDaily Platform catalog and historical/partner development experiences remain separate.

The registered home now offers daily Atlantic weather as the primary action, a compact 18-hole picker and existing custom practice controls. Developer resources remain behind a labelled disclosure. Both player entry screens use the Heritage theme, V1.1 normal header, pinned crest/favicon assets and the registry-driven four-pillar switcher. The shared navigation is deliberately unavailable during active play; the host protects the identity link and browser unload until the player explicitly returns to the setup screen. No persistence or Activity Resume is implemented.

## Pins and isolation
- TIPCore **0.4.0**, commit **9585a2d2288be939eb9cf908695692afd55deae7**; Registry/schema **2.0.0**, Design System **1.1.0**, Activity Status **1.2.0** (reference only).
- Existing Course Data Contract **1.0.0** remains independently pinned, byte-for-byte. Platform technical release and legacy TIPCore vendor are unchanged; only the two TIPLinks player pages use the new local slice.
- Shared menu uses explicit `test` environment and exact-host preview policy. TIPClubhouse is a separate return link, not a tenth product. TIPLinks has no production URL; TIPDaily Springhaven uses the existing Pages preview, not the live Daily Challenge or TIPmas.
- Branding is generated **after** partner-event adaptation from the preserved original controllers, and the stage/HUD is identical. The V38 course admission, visual world, providers and weather lock archive/workflow are unchanged.
- Baseline Pages commit 649af367714df1b41d88c7e8679873e99af07a8d includes the V1.6 Commercial Partnership Toolkit. Hash regression asserts all previously published assets except the two player HTML entry points and one catalog label are identical.

## Verification
Run `npm run build`, `npm test`, `python3 tests/valentia-publisher.test.py`, and `node tests/tiplinks-brand-browser.mjs` with Playwright Chromium and WebKit. Verify 320/375/390px and desktop, navigation/focus, hrefs, the genuine Hole 6 session and the active-round guard, and custom/daily routes. Actual Safari/iPhone and Chrome/Android device review remains a separate release gate. All other products remain independently deployed.

## Recommended next phase
TIPLinks V0.2 — Player Experience & Round Design: agree a player homepage and clearly define practice versus daily challenges, round/session lifecycle, scorecard, conditions and pin policy. Only after that, separately validate course-aware save/restore and Activity Status in TIPCore integration; competition modes and leaderboards require independent approval.
