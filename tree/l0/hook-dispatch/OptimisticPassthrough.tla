---- MODULE OptimisticPassthrough ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* useOptimistic passthrough. Object.is, including NaN and signed zero.
\* OptimisticRebase over {0, 1, 2} is unchanged.
EXTENDS Naturals

CONSTANTS Budget, Focus

Pendings == {"none", "keep", "replace"}
Classes == {"eqNum", "neqNum", "nanNan", "nanNum", "zeroZero", "negNeg",
  "negPos", "posNeg"}

Equal(class) == class \in {"eqNum", "nanNan", "zeroZero", "negNeg"}

Base(class) ==
  CASE class \in {"eqNum", "neqNum"} -> "one"
    [] class \in {"nanNan", "nanNum"} -> "NaN"
    [] class \in {"zeroZero", "posNeg"} -> "pos0"
    [] OTHER -> "neg0"

ObjectIs(a, b) == a = b

Offer(class) ==
  CASE class = "eqNum" -> "one"
    [] class = "neqNum" -> "two"
    [] class = "nanNan" -> "NaN"
    [] class = "nanNum" -> "one"
    [] class = "zeroZero" -> "pos0"
    [] class = "negNeg" -> "neg0"
    [] class = "negPos" -> "pos0"
    [] class = "posNeg" -> "neg0"

Fold(pending, base) == IF pending = "replace" THEN "nine" ELSE base

\* The action is still pending at the offer. Completion removes it.
Rebase(pending, class) == Fold(pending, Offer(class))
Complete(class) == Offer(class)

Full == {[pending |-> p, class |-> c] :
  p \in Pendings, c \in Classes}
Edge == {
  [pending |-> "none", class |-> "nanNan"],
  [pending |-> "none", class |-> "negPos"],
  [pending |-> "keep", class |-> "nanNan"],
  [pending |-> "keep", class |-> "posNeg"],
  [pending |-> "replace", class |-> "eqNum"],
  [pending |-> "replace", class |-> "negPos"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, pending, class, before, shown, changed, final
vars == <<remaining, pending, class, before, shown, changed, final>>

Init ==
  /\ remaining = Budget
  /\ pending = "unmounted"
  /\ class = "none"
  /\ before = "none"
  /\ shown = "none"
  /\ changed = FALSE
  /\ final = "none"

Probe ==
  \E cell \in Cases :
    /\ pending' = cell.pending
    /\ class' = cell.class
    /\ before' = Fold(cell.pending, Base(cell.class))
    /\ shown' = Rebase(cell.pending, cell.class)
    /\ changed' = ~ObjectIs(before', shown')
    /\ final' = Complete(cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0335#b1
Passthrough ==
  pending # "none" \/
    (before = Base(class) /\ shown = Offer(class) /\
     changed = ~Equal(class) /\ final = Offer(class))

\* @ref LLP 0335#b2
IdentityRebase ==
  pending # "keep" \/
    (before = Base(class) /\ shown = Offer(class) /\
     changed = ~Equal(class) /\ final = Offer(class))

\* @ref LLP 0335#b3
ReplacementRebase ==
  pending # "replace" \/
    (before = "nine" /\ shown = "nine" /\ ~changed /\ final = Offer(class))

\* @ref LLP 0335#b1 @invariant INV-OBJECTIS
EqualPassthrough ==
  ~Equal(class) \/ (~changed /\ shown = before /\ final = Base(class))
====
