---- MODULE DeferredObjectIs ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* useDeferredValue urgent and background publications.
\* Extends LLP 0021 B4 with Object.is, including NaN and signed zero.
\* The integer Transitions explorer is unchanged.
EXTENDS Naturals

CONSTANTS Budget, Focus

Kinds == {"urgent", "background"}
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

Publications(kind, class) ==
  LET input == Offer(class)
      previous == Base(class)
      defer == kind = "urgent" /\ ~ObjectIs(input, previous)
  IN IF defer THEN <<previous, input>> ELSE <<input>>

Full == {[mode |-> k, class |-> c] : k \in Kinds, c \in Classes}
Edge == {
  [mode |-> "urgent", class |-> "nanNan"],
  [mode |-> "urgent", class |-> "negPos"],
  [mode |-> "background", class |-> "nanNan"],
  [mode |-> "background", class |-> "posNeg"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, mode, class, frames
vars == <<remaining, mode, class, frames>>

Init ==
  /\ remaining = Budget
  /\ mode = "none"
  /\ class = "none"
  /\ frames = <<>>

Probe ==
  \E cell \in Cases :
    /\ mode' = cell.mode
    /\ class' = cell.class
    /\ frames' = Publications(cell.mode, cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0334#b1
UrgentPublication ==
  mode # "urgent" \/
    frames = (IF Equal(class) THEN <<Base(class)>> ELSE <<Base(class), Offer(class)>>)

\* @ref LLP 0334#b2
BackgroundPublication ==
  mode # "background" \/ frames = <<Offer(class)>>

\* @ref LLP 0334#b1 @invariant INV-OBJECTIS
EqualSkipsFollow ==
  ~Equal(class) \/ frames = <<Base(class)>>
====
