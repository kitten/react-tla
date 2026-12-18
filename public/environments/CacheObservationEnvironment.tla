---- MODULE CacheObservationEnvironment ----
EXTENDS Naturals, Sequences

\* @ref LLP 0455#b1
\* Checked pin and release observations only. React may evict caches
\* outside these conditions. Use fresh identities and Object.is tokens.
Reuse(before, after, retained) ==
  LET hit == retained /\ before.deps = after.deps
  IN /\ Len(before.deps) = Len(after.deps)
     /\ (before.memo = after.memo) = hit
     /\ (before.callback = after.callback) = hit

RefCell(before, after, retained) ==
  /\ (before.cell = after.cell) = retained
  /\ after.current = (IF retained THEN before.current ELSE "empty")

\* @ref LLP 0455#b2
\* Publications are the subject's layout snapshots in the retry window.
Discard(attempt, retry, publications) ==
  /\ attempt.deps = retry.deps
  /\ attempt.current = "empty"
  /\ Reuse(attempt, retry, FALSE) /\ RefCell(attempt, retry, FALSE)
  /\ publications = <<retry>>

Restore(before, attempt, restored, publications) ==
  /\ before.deps # attempt.deps
  /\ Reuse(before, attempt, TRUE) /\ RefCell(before, attempt, TRUE)
  /\ restored = before
  /\ publications = <<restored>>

\* @ref LLP 0455#b3
\* A pure comparator is supplied as a total Boolean table. Child work
\* can enter the body even when the parent update retains the old props.
Compare(props, table, previous, incoming, refChanged, work, observation) ==
  /\ previous \in props /\ incoming \in props
  /\ DOMAIN table = props \X props
  /\ \A pair \in DOMAIN table : table[pair] \in BOOLEAN
  /\ LET pair == <<previous, incoming>>
         keep == table[pair] /\ ~refChanged
     IN /\ observation.calls = <<pair>>
        /\ observation.rendered = (work \/ ~keep)
        /\ observation.observed = (IF keep THEN previous ELSE incoming)
        /\ ~observation.caught

\* @ref LLP 0455#b4
ComparatorFault(previous, incoming, observation) ==
  /\ Len(observation.calls) > 0
  /\ \A i \in DOMAIN observation.calls : observation.calls[i] = <<previous, incoming>>
  /\ ~observation.rendered
  /\ observation.caught
  /\ observation.observed = "fallback"
====
