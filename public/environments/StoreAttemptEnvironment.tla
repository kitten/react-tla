---- MODULE StoreAttemptEnvironment ----
EXTENDS Naturals, Sequences
X == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- 0

\* One completed, successful reading. Source epochs are supplied independently
\* of the returned version. The caller owns the selection and token mapping.
\* @ref LLP 0447#b1
Sample(row, select(_, _, _, _)) ==
  /\ row.attempt > 0 /\ row.lifetime > 0
  /\ row.selected = select(row.epoch, row.selector, row.props, row.context)
  /\ X!Reads(row.sampled, row.returned)

Review(row, current, retry) ==
  X!Review({[before |-> row.returned, current |-> current]}, retry)

Scope(row) == <<row.reader, row.lifetime, row.selector, row.props, row.context,
                row.subscription, row.getter>>
\* @ref LLP 0447#b2
Publication(row, previous, text, project(_, _)) ==
  /\ row.selected = project(row, row.returned)
  /\ text = row.selected
  /\ \A i \in DOMAIN previous :
        LET p == previous[i] IN
          /\ (p.reader = row.reader => p.attempt < row.attempt)
          /\ ((Scope(p) = Scope(row) /\ p.returned = row.returned) =>
                p.selected = row.selected)

\* Use registration IDs (not callbacks or values). Distinct readers with
\* identical getters still have distinct registrations. Ordering is immaterial.
Members(xs) == {xs[i] : i \in DOMAIN xs}
Unique(xs) == \A i,j \in DOMAIN xs : xs[i] = xs[j] => i = j
Listeners(committed, provisional, active) ==
  /\ Unique(committed) /\ Unique(provisional) /\ Unique(active)
  /\ Members(committed) \cap Members(provisional) = {}
  /\ Members(active) = Members(committed) \cup Members(provisional)

Drain(pending, provisional, committed, active) ==
  /\ pending = <<>> /\ provisional = <<>>
  /\ Listeners(committed, provisional, active)
====
