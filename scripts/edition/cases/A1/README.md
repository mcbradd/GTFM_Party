# A1 · launch checks and acceptance

Issue 3, W001-04, Integrator. Base 5930be1 includes main 2693c9a (#36).
The two independent reviewers are Cross and Builder. Packages owns Q01.red separately.
Rollback is to the accepted parent with the recorded failure retained.

## Decision and public contract

Use Node 24 without a shell-specific recursive glob. Keep npm run unit callable from
a checkout, including a disposable copy of the package and scripts/edition/run under
a path containing spaces. Discover all regular tests/unit/**/*.test.ts files including
direct children, at any depth, exactly once. List repository-relative slash paths in
stable order before execution. Ignore helpers. A file with no executed test cannot
count as coverage even if a sibling passes. Any failed assertion fails the command.
The original check, design, unit, build and Playwright order remains mandatory.

For an independently scheduled run, npm run unit -- --plan plan.json additionally
checks the complete file inventory before executing. Input is JSON with build and
shards. The build binds sha (40 lowercase hex), version (including attempt), time
(UTC ISO milliseconds) and artifact (64 lowercase hex SHA-256). Each shard supplies
id, build and files. Require distinct nonempty shard IDs, a matching identity and
each discovered path exactly once. Reject empty, malformed, mixed or incomplete
plans before executing even a root test. A plan cannot direct execution outside
the discovered set. This file-level preflight is separate from A7's case ledger.

npm run check must include a separate npm run worker type check. From the
checkout root check the transitive Edition worker sources without DOM types.
A valid worker may exchange messages. A document reference in an imported module
must fail. Pin deterministic Rapier 0.21.0 for runtime and Sharp 0.35.6 for offline
use only. Require a real initialized solver step and lossless SVG pixel round trip.
Use local Windows and hosted Linux results separately. Keep exact hosted release,
contribution and design checks including #36 version, attempt and locale controls.

## Witnesses and Done

1. Commit the controls first. Run node --test --test-name-pattern=discovery tests/unit/edition-a1.test.ts
   at this test commit with predecessor product sources. Require the five witnesses
   to distinguish a working direct negative control, a root positive control,
   a missed nested failure, incomplete all-green execution and an empty suite.
   Record the observed assertion failure and exit status. Missing tools, files or
   typing errors are setup failures. Preserve the original red result.
2. After both red records are independently accepted, change only A1 production
   paths in a distinct descendant. Re-run every control with
   node --test tests/unit/edition-a1.test.ts and npm test. No skipped negative,
   diagnostic-only green or changed expectation counts. Retain the design detector
   failure in isolation. No live failure injection.
3. Keep npm ci and the five existing hosted workflows, action pins, cache policy,
   tested base, exact contribution rows and trusted report chain. Require the
   unchanged Classic community, title, locale and live checks. Compare clean Windows
   and hosted Linux receipts against actual digests before claiming platform proof.
   Recheck parentage and diff, require both independent reviewers and combined
   replay. An adverse result reopens the author's own red step.
4. Production game worker, plate network trace, full asset and license inventory,
   public release identity, community race rehearsal and final Q01/Q12/Q15
   qualification require their actual downstream artifacts. A1 controls cannot
   grant those results. No .5 credit without deployment and public verification.

## W001-08.r1 · solver fixture admission

At ee7acc1 the installed 0.21.0 engine initialized, but the dynamic test body
had zero mass. Its vertical position was 0 both before and after a step. The
unchanged negative-y assertion failed at release.ts line 136. Original output
SHA-256 9c4cb7df1a612a5b509b076ccb4392a51243c1caa86ea1aac524a768184673df.
Retain an explicit unladen dynamic body as a stationary control in the same world.
Run the current assertion again with both bodies unladen before repair. Correct
only the input on the original body by adding a radius 0.5 ball collider with
positive mass. Require unchanged gravity, initial position, step count, negative-y
assertion and export pixels. Reject a gate that merely accepts a motionless body.
The new control and the repaired fixture precede any production commit.
