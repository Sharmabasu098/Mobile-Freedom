# M14.5 — Test-First RED Evidence

**Status:** RED confirmed — expected pre-implementation state.  
**Branch:** `m14.5-exact-duplicate-test-first`  
**Workflow run:** [Run #2 — 52434534146](https://github.com/Sharmabasu098/Mobile-Freedom/actions/runs/52434534146)  
**Test commit:** `2cfc0ae9e1a2af38aec9b3886b3eec64c39481d6`  
**Workflow-targeting commit:** `70dceedfb2cf5603db1793f3372cde37fe03e333`

## Isolated execution

The workflow `.github/workflows/m14-media-test-first.yml` was updated only on this test-first branch to:
- trigger on pushes to `m14.5-exact-duplicate-test-first`;
- include the new M14.5 contract test path in its path filter;
- run only `in.mobilefreedom.toolkit.M14ExactDuplicateDetectorContractTest` using `:app:testDebugUnitTest`.

The following setup steps completed successfully: checkout, JDK 17, Android SDK, and Gradle setup.

Exact command:
```bash
./gradlew --no-daemon :app:testDebugUnitTest --tests "in.mobilefreedom.toolkit.M14ExactDuplicateDetectorContractTest"
```

## Observed result

- Test class discovered and executed: yes.
- Tests completed: **15**
- Failures: **15**
- Errors: **0** (Gradle summary)
- Cause: `java.lang.ClassNotFoundException` for the not-yet-implemented M14.5 contract types, originating at `M14ExactDuplicateDetectorContractTest.java:29`.
- Build outcome: expected non-zero exit (1), test task failed.
- Infrastructure/setup: successful; failure occurred in the selected test execution step.

This is valid RED evidence that the isolated test class is being compiled and executed and that the M14.5 production API does not yet exist. It is **not** evidence that the detailed behavioral contracts (hash correctness, streaming, cancellation, permission errors, grouping, savings, resource closure, or read-only behavior) have been fully tested. Those behavior tests must be added test-first before implementation is accepted.

## Scope and safety

- Only the new M14.5 test class and its isolated workflow targeting were added/updated.
- No production implementation was added.
- Existing M14.1–M14.4 PASS test files or evidence were not modified or rerun.
- No merge occurred; `main` was not changed.
- M14 remains **IN PROGRESS**.

## Next step

Expand the M14.5 test-first suite with behavioral tests using injectable fake readers/streams and deterministic fixtures. Keep the expected RED limited to absent M14.5 behavior. Only after the frozen contract tests are comprehensive should implementation begin.
