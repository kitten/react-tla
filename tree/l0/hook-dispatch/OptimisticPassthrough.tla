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

RanImpl(class) == ~ObjectIs(Offer(class), Base(class))

ShownImpl(pending, class) ==
  IF pending = "replace" THEN "nine" ELSE IF RanImpl(class) THEN Offer(class) ELSE Base(class)

OracleRan(class) == ~Equal(class)

OracleShown(pending, class) ==
  IF pending = "replace" THEN "nine" ELSE Offer(class)

Full == {[kind |-> "passthrough", pending |-> p, class |-> c] :
  p \in Pendings, c \in Classes}
Edge == {
  [kind |-> "passthrough", pending |-> "none", class |-> "nanNan"],
  [kind |-> "passthrough", pending |-> "none", class |-> "negPos"],
  [kind |-> "passthrough", pending |-> "keep", class |-> "nanNan"],
  [kind |-> "passthrough", pending |-> "keep", class |-> "posNeg"],
  [kind |-> "passthrough", pending |-> "replace", class |-> "eqNum"],
  [kind |-> "passthrough", pending |-> "replace", class |-> "negPos"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, kind, pending, class, ran, shown
vars == <<remaining, kind, pending, class, ran, shown>>

Init ==
  /\ remaining = Budget
  /\ kind = "none"
  /\ pending = "none"
  /\ class = "none"
  /\ ran = FALSE
  /\ shown = "none"

Probe ==
  \E cell \in Cases :
    /\ kind' = cell.kind
    /\ pending' = cell.pending
    /\ class' = cell.class
    /\ ran' = RanImpl(cell.class)
    /\ shown' = ShownImpl(cell.pending, cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0335#b1
Passthrough ==
  kind # "passthrough" \/ pending # "none" \/
    (ran = OracleRan(class) /\ shown = OracleShown(pending, class))

\* @ref LLP 0335#b2
IdentityRebase ==
  kind # "passthrough" \/ pending # "keep" \/
    (ran = OracleRan(class) /\ shown = OracleShown(pending, class))

\* @ref LLP 0335#b3
ReplacementRebase ==
  kind # "passthrough" \/ pending # "replace" \/
    (ran = OracleRan(class) /\ shown = "nine")

\* @ref LLP 0335#b1 @invariant INV-OBJECTIS
EqualPassthrough ==
  kind # "passthrough" \/ ~Equal(class) \/
    (~ran /\ (pending = "replace" => shown = "nine") /\
     (pending # "replace" => shown = Base(class)))
====
