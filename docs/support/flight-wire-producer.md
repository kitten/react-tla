# Plan 9 producer placement evidence

[LLP 0093 B12](../../llp/0093-flight-wire.explainer.md#b12-authored-paths-survive-changes-in-producer-placement)
separates the relational induction, pinned-source correspondence and
live replay. Run `pnpm check:flight-wire <report-dir>`. The checks use
webpack Node, an empty manifest and one stream transport without a
separate debug channel. The report records artifact hashes and producer
rows for f732f2ad70f3334c7631b4cf7da413b0471521ea and npm 19.3.1,
development and production. Treat the release observation as black-box.

The outer task suspends twice on server-only gates. After it publishes
the shell, settle the two strong thenables in either order, withholding
the second until the first fulfillment model is captured. The actual
stream values reuse that shared array and then carry an equal but
distinct array. The shell's thenable markers and inert development
metadata are outside the acyclic value subgraph. The acyclic slice has
two fulfillment models, two stream starts, two item occurrences and two
closes. The losing fulfillment and first item point to the winning
model's own `fruit` slot. No value reference points back into its own
row. The empty stream swaps wire IDs with the nonempty one independently
of the changed fulfillment placement.

The unmodified responses must retain all four authored path observations
and the identity partition (both fulfillment arrays and the first item
shared, the equal second item distinct). Record omission, own undefined
array position, negative zero, NaN, BigInt and dollar-escaped UTF-8 have
separate assertions through local values as well as encoded row checks.
The fixture does not compare callback timings or generic object
enumeration order. Read completion and the two distinct handles are
checked. The existing ordered decoder fixture separately replays fixed
rows in different orders.

The paired R-090 controls enqueue the same array twice, an equal but
distinct array, and a different item. They hold the anchored stream
until the authored ordinary fulfillment visit has registered its array
at `fruit`. The unanchored walk has only the item-root visits. This
schedule selects the scope before decoding. Both compare all item
results and all other alias pairs, and separately check the observed
split in the unanchored control and reuse in the anchored control.
A self-array backpatch smoke test is outside the acyclic graph and is
not a proof of arbitrary cycles. Neither control changes arrival-order
or final-tree requirements.

A separate large-text scalar control checks the length prefix against
UTF-8 byte length, payload against the authored well-formed string, and
a defined root field against the decoded result. It contains embedded
newlines and is also decoded with a buffer split inside a multibyte
code point.

The retry/placement config has 80 distinct states. Its zero-suspension
alternate with a larger stream-ID pool has 218. The three new mutants
separately split a shared class, merge two equal but distinct classes,
and lose a pending-task ping.


## Nested strong reservation

[LLP 0093 B13](../../llp/0093-flight-wire.explainer.md#b13-a-nested-strong-reservation-can-forward-after-suspension)
explains why a contextual reservation does not claim the array's
address and why retry keeps the row but reuses the winning path. The
same command captures actual producer bytes in all four profiles.
Ignoring inert development metadata, each produces these rows in order.

```text
0:{"nested":"$1","winner":"$@2","later":"$@3"}
2:{"fruit":["olive"]}
1:"$2:fruit"
3:{"fruit":"$2:fruit","copy":["olive"]}
```

The test holds the retry gate until the winning definition is written.
It feeds unmodified chunks to the live decoder while rendering, checks
the parent is still blocked after row 2 and observes its completion
before ending the input or settling the later task. Row 3 tests that the
winning address was not overwritten. Its same-content copy tests that
content equality did not merge distinct allocations.

The bounded reservation configs have 30 and 66 distinct states. The
alternate uses different IDs and a zero budget for additional
suspensions. Both check the original reference, the winning address
and absence of stranded work. The three mutants overwrite that
address, allocate anew at the forwarding site's decoder lookup and
prevent the original parent from waking, respectively. The additional
suspension in the default cfg is a model step, not a claim that the
live fixture suspends twice.
