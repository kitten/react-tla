# Q69 finite ruling for iterator attachment and callback order

Close **Attachments and callbacks** only for the following bounded
programs on the pinned production webpack Node path. This is not a Q60
cutoff. The hint model starts at dispatched regular rows. The native
correspondence is limited to the tested hint-first byte word.

| Family | Author and host profile | Calls | Observed ordinal |
| --- | --- | --- | --- |
| LLP 0126 B12 zero | Empty generator and payload-free C | 3 | Each of 1–3 separately |
| LLP 0126 B12 mixed | Fresh `[1]`, empty string, `"é"`, payload-free C | 6 | Each of 1–6 separately |
| LLPs 0143–0144 | One empty yield, payload-free C, two admitted calls with one repeated key and one actual hint row, Gap 0, 1 or 2 | 3 | Each of 1–3 separately |

All calls are zero-argument `next()` on one retained reader of one
single-shot handle. They are owed in ordinal order once the root is
available and do not depend on callbacks. Only the selected returned
cell has listeners. There are three independent direct attachments,
in order, using functions `f, marker, f`. A separate native Promise
subscription may begin before, between or after the direct attachments.
The first invocation of `f` does one nested direct registration on
the same cell. Callbacks return normally, do not drive input, and
do not modify chunks or intrinsics. For the native subscription use
the LLP 0141 B7 premises, with continued service of both jobs.

## Source correspondence

Use the row and site routing already established by LLP 0126 B12
and LLP 0143 B11, with the split hint sites of LLP 0144 B4. The model
starts at the root and takes one step per semantic regular dispatch,
representing C's terminal and reserved-extra writes as one step at
the selected site. A call before its write is pending. A call after
a direct text write is initialized. A call after a model write can
still have an unread recipe, including the payload-free terminal.
A previously reserved surplus can also have an unread recipe, but a
first surplus invocation after C takes the initialized fast path.
These are inputs to the callback check, not new routing claims.

At the pin, `ReactFlightClient.js` lines 325–400 initialize recipes
on attachment, append functions on pending cells and invoke the
resolve function directly on initialized cells. Lines 4106–4151
supply either an already initialized direct result or a recipe. At
lines 1014–1044 the model writer replaces the fields before waking.
A resolve list causes immediate parsing. A model without that list
remains a recipe, and none of these recipes blocks. The iterator
cells are buffer entries, not chunks looked up by row ID, and these
recipes add no initialization references. Lines 723 and 785 run the
detached list on an initialized cell. Thus the same-cell nested call
runs immediately and cannot grow the detached list. On successful
paths the rejected side is not invoked. At lines 4152–4175, C
services the terminal first and reserved surplus sites by increasing
ordinal. Adjacent eager wakes within a data callback are synchronous,
not separated by jobs. There is no cross-site order assertion for
late attachments.

The host interface allows any interleaving of external actions and
native jobs *between* modeled atomic steps. This includes schedules
that are not realizable because of same-slice grouping or JS
microtask checkpoints. It is a safety over-approximation, not a
claim that every explored ordering occurs on Node. It never allows
an external operation or a job inside one wake or direct then.
The job that assimilates a thenable and attaches its resolver (J1)
is distinct from the user's later reaction (J2). Weak fairness of
these steps is a premise, not a conclusion about host scheduling.

Hint erasure in this projection does not mean ignoring the successor
byte of an empty text header. The seam takes actual item dispatch as
its input, after that byte. The hint dispatcher leaves Flight cell
state alone. Thus the regular projection is shared whether the hint
was produced in the component or before the generator's first
suspension. No hint effect, additional hint placement or parser
coverage is inferred from the callback model.

## Reproduction and results

```sh
pnpm flight iterator-callbacks -- <new model report dir>
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Set `trace_report` to a new report directory.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-iterator-callbacks-source.mjs "$react_artifacts" "$trace_report"
```

Everystate 0.4.7, native SHA-256
`4021b589870669f3f4e8b3473bed6c89fc334e355ef235a1b55155b8e00bfedf`.
All 12 safety and 12 liveness queues exhaust separately using four
workers and coverage, without symmetry. Generated/distinct counts
are the same for safety and liveness, listed by focus in order.

| Profile | Generated/distinct states |
| --- | --- |
| zero | 733/346, 482/243, 193/128 |
| mixed | 3553/1375, 2656/1053, 1879/771, 1222/529, 809/375, 358/209 |
| hint | 1045/461, 556/273, 237/149 |

All nine modeled operation kinds plus EOF have nonzero action
coverage in mixed focus 1 (depth 19). The witnesses reach all three
direct registrations pending together, an unattached written
recipe, a native reaction after EOF, and a native reaction between
the first direct wake and the two later attachments. The negative
controls catch dropped duplicate registration, reverse wake and a wrong argument at
`Delivery`, displaced nested delivery and premature native reaction
at `Order`, and omission of reaction service at `OwedCallbacks`.

The source adapter renders genuine pinned server words, feeds bytes
one at a time to the pinned Node client and takes snapshots at
observable action boundaries. It checks production build stamps and
source HEAD. The 54 conforming traces cover each focus with early,
split and post-EOF attachments, for both B12 words and all three
component/generator allocations of the two duplicate DNS hint calls.
Every callback is actually invoked. Direct functions check their
receiver, argument count and shared result object by identity. The
marker exposes list order separately from the two occurrences of
the same function. The native reaction is recorded in the actual
Promise callback. J1's boundary is located by a microtask fence, not
by treating subscription as attachment or inferring J2 from cell
status. Native conform has no hidden transitions. Internal list and
native grant state are left to the model. Altered traces with displaced
nested delivery and a missing repeated registration are rejected.
These are sampled source executions, not source testing of every
interleaving.

Do not extend this proposal to more listeners per cell, several
observed sites in one program, cross-cell demand or registration from
listeners, rejecting or throwing callbacks, blocked recipes, other
return-writer families or development. It adds no evidence to the
other iterator cells, including Completion of the previously owed
demand program and Composition/Q61.
