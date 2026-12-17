---- MODULE OptimisticPassthrough ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* useOptimistic passthrough. Object.is, including NaN and signed zero.
\* OptimisticRebase over {0, 1, 2} is unchanged.
EXTENDS Naturals

CONSTANTS Budget, Focus

Pendings == {"none", "keep", "replace", "stable"}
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

\* With stable props the offer is the action itself. Only the folded
\* value can cause a publication, both on dispatch and on removal.
StableFrames(a, b) == IF ObjectIs(a, b) THEN <<>> ELSE <<b>>

Full == {[pending |-> p, class |-> c] :
  p \in Pendings, c \in Classes}
Edge == {
  [pending |-> "none", class |-> "nanNan"],
  [pending |-> "none", class |-> "negPos"],
  [pending |-> "keep", class |-> "nanNan"],
  [pending |-> "keep", class |-> "posNeg"],
  [pending |-> "replace", class |-> "eqNum"],
  [pending |-> "replace", class |-> "negPos"],
  [pending |-> "stable", class |-> "nanNan"],
  [pending |-> "stable", class |-> "negPos"],
  [pending |-> "stable", class |-> "posNeg"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, pending, class, before, shown, changed, final, pendingFrames, completionFrames
vars == <<remaining, pending, class, before, shown, changed, final, pendingFrames, completionFrames>>

Init ==
  /\ remaining = Budget
  /\ pending = "unmounted"
  /\ class = "none"
  /\ before = "none"
  /\ shown = "none"
  /\ changed = FALSE
  /\ final = "none"
  /\ pendingFrames = <<>>
  /\ completionFrames = <<>>

Probe ==
  \E cell \in Cases :
    /\ pending' = cell.pending
    /\ class' = cell.class
    /\ before' = Fold(cell.pending, Base(cell.class))
    /\ shown' = IF cell.pending = "stable" THEN Offer(cell.class) ELSE Rebase(cell.pending, cell.class)
    /\ changed' = ~ObjectIs(before', shown')
    /\ IF cell.pending = "stable"
       THEN /\ final' = Base(cell.class)
            /\ pendingFrames' = StableFrames(before', shown')
            /\ completionFrames' = StableFrames(shown', final')
       ELSE /\ final' = Complete(cell.class)
            /\ pendingFrames' = <<>>
            /\ completionFrames' = <<>>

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

\* @ref LLP 0335#b4
StableBaseFold ==
  pending # "stable" \/
    (before = Base(class) /\ shown = Offer(class) /\ final = Base(class) /\
     changed = ~Equal(class) /\
     pendingFrames = (IF Equal(class) THEN <<>> ELSE <<Offer(class)>>) /\
     completionFrames = (IF Equal(class) THEN <<>> ELSE <<Base(class)>>))

\* @ref LLP 0335#b1 @invariant INV-OBJECTIS
EqualPassthrough ==
  ~Equal(class) \/ (~changed /\ shown = before /\ final = Base(class))
====
