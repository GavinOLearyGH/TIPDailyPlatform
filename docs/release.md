# V0.1A release procedure

1. Confirm the source repository is GavinOLearyGH/TIPDailyPlatform and the release record is preview-only. Do not update other repositories or shared TIPCore.
2. Run `npm run check`. Run `npm run test:browser` where Playwright + Chromium are available. Verify on mobile and desktop.
3. Commit source to main. Publish the generated dist contents only to a dedicated gh-pages branch, keeping the source commit in the deployment commit message. Configure this repository alone for Pages from gh-pages root. No custom domain, service worker or production endpoint.
4. Verify deployment from the reported commit, including title and V0.1A label, release information toggle, no unauthorized network or storage, and direct invalid course path handling. Record actual verification limitations rather than treating a successful commit as a successful Pages deployment.
5. Rollback: point the dedicated preview branch to a previously approved artifact by a normal revert or disable this preview if necessary. Do not clear any browser data or touch other apps. Production approval remains null.
