# Workflow verification

The six original TLA+ modules remain the main workflow specifications. The Java
explorer is an independent, finite, explicit-state abstraction of additional
cross-workflow races. It requires Java 21 and no downloaded dependencies.
It is not a TLC implementation, and it does not execute React, Redis or browser code.

Run locally, without CI:

```sh
out=$(mktemp -d)
javac -d "$out" specs/java/WorkflowCheck.java specs/java/ExtendedCheck.java
java -cp "$out" WorkflowCheck
java -cp "$out" ExtendedCheck
rm -rf "$out"
```

Each model explores every reachable state in its finite abstraction, prints a
shortest violating trace for the old or deliberately weakened behavior, and
requires the proposed contract to pass. No random sampling is involved.
The before/after labels refer to abstract models, not observed integration tests.

## Results (Java 21, 2026-12-09)

| Model | Before states | After states | Before transitions | After transitions | Status |
| --- | ---: | ---: | ---: | ---: | --- |
| Slide action ownership | 26 | 16 | 44 | 28 | Guard implemented |
| Library read/merge/write atomicity | 14 | 9 | 14 | 8 | Open: proposed serialization only |
| Paste Undo freshness | 5 | 5 | 4 | 4 | Guard implemented |
| Visitor quota window ownership | 15 | 11 | 16 | 13 | Ticket implemented |
| Latest font intent | 8 | 8 | 8 | 9 | Generation guard implemented |
| AI reply snapshot and cancellation | 732 | 366 | 2254 | 1127 | Guard implemented |
| Start screen single flight | 29 | 16 | 56 | 27 | Guard implemented |
| Player queued events | 384 | 160 | 3390 | 1388 | Guard implemented |
| Export snapshot | 60 | 30 | 200 | 100 | Mutation control, existing contract |
| Shared view isolation | 8 | 5 | 10 | 6 | Mutation control, existing contract |

Total: 1,907 distinct states (summed across 20 independent runs), 8,706
transitions. All 10 weakened models find violations; all 10 strengthened models
pass within their bounds. This includes a proposed library design, not an
implemented fix.

## Coverage and limitations

| Area | Model or test | Remaining boundary |
| --- | --- | --- |
| Player navigation, autoplay, loops, shrinking slides | Player.tla, Java Player | Browser scheduling, fullscreen failure, transition timing |
| Wake lock | WakeLock.tla | Browser visibility and permission behavior |
| Editing, paste, Undo/Redo | Undo.tla, Java Paste, flow tests | Cross-tab history and same-document conflicts |
| Settings | Settings.tla, Java Font | Multiple simultaneous font and other settings edits; actual font API |
| Library | Library.tla, Java Library | Read/merge/write is not atomic across tabs; storage failures; deletion conflicts |
| Free AI draft | AiDraft.tla (historical one-use contract), Java Quota and Start | Full three-use counter, retries, TTLs and real Redis integration |
| Ask AI, single-slide AI, streamed replies | Java Chat and Slide | Network transport, provider behavior and identity ambiguity after duplicate edits |
| Shared link and Keep a copy | Settings.tla, Java Share | Hash/codec/reload and real browser storage |
| HTML/PDF download | Java Export; existing export tests | Rendering and fidelity, failed downloads, concurrent clicks |
| Markdown parser, widgets, layout, offline service worker, accessibility | Existing unit/E2E tests | Not covered by these workflow models |

Important open counterexample: two tabs both read the library before either
writes; each merges its independent new presentation into the old snapshot,
then the second write can erase the first. The original Library.tla abstracts
save as a single atomic action. The Java model splits it into read and write.
A production fix must serialize the complete read/merge/write transaction and
preserve edits queued during the lock, or use transactional persistence.
A lock alone is not sufficient to guarantee durability if a tab closes during
a pending write. Do not mark the library race fixed until real multi-tab tests pass.

The original TLA+ specifications need TLC; the pinned jar was unavailable in the
offline execution environment. Neither TLC nor the application test suite was
run during this review. New regression tests are included with the fixes but
need execution locally with installed dependencies. No CI changes.
