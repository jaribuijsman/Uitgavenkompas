# Android 0.7.0 implementation ledger

Base: released 0.6.7, 67769a7e. User verified installed update.

- Pure reminder planner and explicit time-zone wake windows implemented; 14 cases pass in isolated JS harness, Node suite pending CI.
- Ruling: pure planner may be developed independently of native bridge to verify time semantics before enabling any notifications. No automatic notifications are active yet.
- Native projection, durable actions/atomic receipts, native scheduling, notification UI and widgets still require implementation and device verification. Do not publish 0.7.0 from this intermediate branch.

- Quick CI for planner passed: run 50269047627 (Node migration/planner tests and bundle checks).
- Native projection/command policy and receipts implemented as pure code, 10 tests green in isolated harness. Not wired to the live app yet. Atomic receipt write, reset revision, generation changes on restore, native SQLite queue, Android scheduler and all UI are still pending. No changes to existing app records.

- Quick CI for projection policy passed (50269491351).
- Added native no-backup SQLite projection/action store and Capacitor bridge; existing Leven mutations share explicit task completion logic and atomically journal the command receipt. Restore/undo paths invalidate native generation. Checklist reset invalidates occurrence. The new bridge is not yet invoked by widgets or scheduler; full Java compilation and real upgrade verification are still pending. No UI exposed in 0.6.7.

- Added native notification history/preferences/snooze storage, alarm scheduler with exact-permission fallback, receiver, action intents, notification permission and test-notification interfaces, original monochrome icon and generated original two-tone sound. Still not wired to live planner/UI. Android compile and delivery tests outstanding; no full candidate yet. WorkManager maintenance/update check and widgets outstanding.

- Connected the native bridge to validated existing life/finance domain data, native-only projection, real roster/day windows, pending actions and deep links. Added notification center (Inbox, Planned, Settings), header bell, native test sounds/permissions and configurable shift profiles. The full planner is now connected on the 0.7.0 development branch only. Quick checks pending; Android compilation, snooze replan edge cases, per-day overrides, WorkManager/update polling and widgets remain to complete.

- Added durable snooze item payloads so a reminder can be postponed after app re-planning, restore invalidation, original completion timestamp for queued tasks, one missed-task digest even if the original task notification was posted, and actual daily summary counts. Native compilation/device tests still outstanding.

- Added six native AppWidgetProviders, per-instance configuration activity, compact/resized RemoteViews, native action PendingIntents and pending state display. All widget writes use the command queue; quick entry routes to existing forms. MainActivity deep links and publish/ack now refresh widgets. Generated XML resources are part of the existing native configure script. Native compiler/device validation still required; refinements to dimensions, theme previews, and additional settings remain.

- Added WorkManager maintenance and release metadata checks (daily network-constrained), compact layouts, finance scope/quality score selection, date exceptions, and cold-start route handling. One real native build is still required. Native timing remains subject to Android and stale snapshots are deliberately suppressed rather than guessed.

- Quick CI at da43a9a completed successfully (run 50272610997). Candidate adds emulator checks for projection, idempotent native action receipt, Android notification permission/test posting, notification-center settings and registered widget providers. Actual launcher placement and Samsung behavior still require device verification.

- Candidate 50273474569: browser QA and migration tests passed; native resource compiler failed on duplicate android:textColor in normal/compact widget layouts. Fixed the generator to emit a default only if no explicit color was supplied. Regression harness failed on original generator and passed with the correction; integrated into migration checks. Full native compile still required.
