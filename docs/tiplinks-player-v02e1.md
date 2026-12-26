# TIPLinks V0.2E.1 — Daily Touch regression resolution

Corrective verification only. Base: `e3e84b45701d6be5174c667e2d2b8dd8725ae946`.
TIPCore 0.6.0 / Daily Touch 1.1.0 / Master Product Registry 2.0.0:
`90742ca6af1aefd2ae278f22c191b10de22aaaf1`.
Clubhouse V0.5.3 is the ecosystem verification milestone; its reader runtime
remains V0.5.2. No Clubhouse changes are required.

## Root cause

[Original workflow](https://github.com/GavinOLearyGH/TIPDailyPlatform/actions/runs/51978122589)
and [failed Chromium job](https://github.com/GavinOLearyGH/TIPDailyPlatform/actions/runs/51978122589/job/160708094007):
the 320 and 390 pixel journeys succeeded; the 1440 pixel journey failed at
the round-selection yardage assertion (expected `Par 3 · 195 yd`, actual
empty). WebKit was cancelled before the corresponding verification completed.

The server-rendered form has empty yardage spans and immediately actionable
radio inputs. The deferred `player-v02d.mjs` module populates those spans
and registers the change handlers synchronously once its dependency graph has
loaded. The previous browser click waited for navigation, not module evaluation.
The unmodified assertion was reproduced on the same deployed runtime in
Chromium by delaying the player module response by 1.5 seconds. This reproduced
the exact empty string and expected yardage without modifying course data,
Daily Touch, HTML or runtime code.

The journey test now explicitly waits for the destination's DOMContentLoaded
event before selecting radio inputs. Deferred module evaluation precedes that
event. The original exact yardage and button-title assertions remain intact;
the desktop case deliberately delays the module response to exercise the
race. No fixed sleep is used as the readiness assertion.

Separately the original full-platform verification job was cancelled at the
15-minute limit while still executing the genuine back-nine engine tests.
The full serial job receives a 90-minute budget; the TIPLinks browser matrix
receives 30 minutes and independently completes each browser even if its
peer fails. No test is skipped, removed or weakened.

## Coverage and preservation

* Existing live hole-out, checkpoint readback/ownership, replay, prior
  journal compatibility, storage failure, player/round and course tests
  remain in place.
* Browser verification now plays the first hole of **all five** eligible
  formats using trusted test-only control of the actual admitted engine,
  verifies the saved completion, checks the official shared IndexedDB reader,
  and checks that four separate same-day rounds give one participation day.
  The Play 3 resumed-hole scenario checks two Eastern calendar days and
  coexistence with a v1.0 pilot record. The optional exact deployed Clubhouse
  reader is exercised with `TIPCLUBHOUSE_ROOT`.
* Test/control instrumentation is not published. The 643-asset released
  manifest is unchanged. No engine, course, journal, weather, player UI,
  Daily Touch implementation, registry, partner demo, other product or
  Pages deployment change is required.

Physical-device Safari, Add to Home Screen, same-context history and browser
versus installed history separation remain owner-verification items.
