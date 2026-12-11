# Direct callbacks on one selected mixed-root yield

This Q69 record is a bounded evidence slice, not a cell closure. It covers direct
production `then` at the first yield of f1, in the four exact successful
[terminal/surplus fixtures](flight-mixed-iterators-bound.md) at React
`f732f2ad70f3`. The source is the same experimental webpack Node main
build, with ledgers on and no authored ledger use. There is no additional
root field. The [owed-initialization evidence](flight-mixed-owed-evidence.md)
attaches at every call in the four fixed programs. This check instead
owes three registrations at the selected yield only.

| Profile | Fixed order of no-argument calls | Selected registration sites 1, 2, 3 |
| --- | --- | --- |
| MultiHandle main | f1 × 4, f2 × 3 | first f1 call, all three registrations |
| MultiHandle alternate | f1 × 3, f2 × 2, f3 × 2 | first f1 call, all three registrations |
| RepeatableReaders main | f1 reader A × 3, B × 3, C × 1, then f2 × 3 | A1, B1, A1 |
| RepeatableReaders alternate | f1 long reader × 4, short reader × 1, then f2 × 2 | long-1, short-1, long-1 |

All four programs acquire their readers at root grant. Registrations
happen in program order once their sites exist, independently
of dispatch. Registration 1 attaches once more on the same cell
from inside its callback. No listener calls `next()`, reads another
handle, changes an outcome or causes a user effect on Flight. The log
order is 1, nested 0, return marker 4, then 2 and 3. Marker 4 is a
local observation of control returning from nested attachment, not a
callback. The log can be a prefix at a step boundary. Neither this order
nor the model gives an order between callbacks on different handles.

## Projection and correspondence

`FlightMixedCallbacks` starts at root grant, absorbing start rows
and root parse into one step. After that, dispatch selects any merge
of the per-handle producer job blocks, including their definition and
return-writer rows. The block lock prevents a different producer
block from being inserted inside one, but caller actions can occur
between logical rows. This uses the earlier FIFO and job witness
arguments, not a new proof of producer words or arbitrary parser
partitions. One C step folds the synchronous reserved-suffix loop.
EOF is allowed after all rows. The fixed programs have at most one
surplus call per reader, so keeping an ordinal per site does not
silently advance the concrete cursor on the fast path.

Only f1's first yield model enables delivery. For the record yield the
text definition already exists, but it does not by itself make the
result ready. Pending direct registrations are served at model
dispatch. The first later registration can initialize the lazy model
inline. Once initialized, a nested direct registration runs inline
before its enclosing callback returns. A peer repeatable reader
selects the same retained chunk, so its registration joins the same
list if pending and sees the same result if ready. Distinct handles
never share a key. A surplus reserved before C can be retained across
readers in repeatable main. A call past the frozen length gets a
private key by its call site. The repeatable alternate has only one
surplus reader, so it has no cross-reader surplus pair.

The model checks keys, event labels and order, not JS object identity
or value decoding. Its readiness predicate erases the distinction
between an unattached recipe and an initialized cell because neither
defers direct attachment once the yield is dispatched. The native
runner checks pending and lazy tags, one strict-mode argument with
an undefined receiver, the exact result object shape and payload,
same-object delivery, nested delivery before return, and the return
value of direct `then` before projecting the event labels. After the
matched trace, additional reads compare all result wrappers and
payloads without affecting the checked callback order. Source
correspondence is in LLP 0156 B42 and LLP 0157 B24. This projection
does not reuse the single-cursor/native-job state of
`FlightIteratorCallbacks`, which cannot identify two reader sites
on a shared cell. The pinned replay uses the existing mixed-root
capture and byte fixture.

## Checks

Use lock-matched offline dependencies and stamp-matched existing
artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightMixedCallbacks --only FlightMixedCallbacks.alt
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-mixed-callbacks-source.mjs <pinned-.react> <new-report-dir>
pnpm --config.verify-deps-before-run=false --offline check:llp-refs
pnpm --config.verify-deps-before-run=false --offline check:pairing
```

Native everystate 0.4.7 exhausted the four-profile union at 9,894
generated and 3,632 distinct states with zero left on the queue
in both passes. Safety uses no fairness. The other pass assumes weak
fairness for root, dispatch, issue, attach and EOF, and checks the
five-event log at completion. Both passes include all four initial
profiles, with no symmetry or state constraints. The shared checker
detects nine faults and reaches seven witnesses, including f2 close
while the f1 registration is still pending, and retained surplus
sharing specifically in repeatable main.

Eighteen pinned whole-row traces match with zero hidden actions.
They run pending, split, lazy and post-EOF attachments on every
fixture, plus late peer reuse of an early f1 reservation on both
repeatable fixtures. The producer samples release jobs in field
order from the existing capture. The empty T row borrows the
first byte of the following row to let the parser dispatch it. The
dispatch hook still observes one logical row per step. The trace controls reject reordered nested delivery
and an observed fresh surplus relabelled as a retained ordinal.

Other ordinals, callbacks on siblings or surplus cells, competing
cross-handle callbacks, native Promise assimilation and reactions,
other caller orders, reentrant demand, rejecting paths and development
remain outside this evidence. It adds no completion, raw slicing,
composition or Q61 claim, no Q60 cutoff, and no gate grade.
