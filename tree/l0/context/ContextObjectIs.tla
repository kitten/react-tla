---- MODULE ContextObjectIs ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* One provider and one consumer. Object.is, including NaN and signed zero.
\* The three-fiber context explorer stays on {0, 1, 2}. The context rule covers reads only.
EXTENDS Naturals

CONSTANTS Budget, Focus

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

RevisedImpl(class) == ~ObjectIs(Offer(class), Base(class))

ReadingImpl(class) == IF RevisedImpl(class) THEN Offer(class) ELSE Base(class)

Full == {[kind |-> "offer", class |-> c] : c \in Classes}
Edge == {
  [kind |-> "offer", class |-> "nanNan"],
  [kind |-> "offer", class |-> "negPos"],
  [kind |-> "offer", class |-> "posNeg"],
  [kind |-> "offer", class |-> "zeroZero"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, kind, class, revised, reading
vars == <<remaining, kind, class, revised, reading>>

Init ==
  /\ remaining = Budget
  /\ kind = "none"
  /\ class = "none"
  /\ revised = FALSE
  /\ reading = "none"

Probe ==
  \E cell \in Cases :
    /\ kind' = cell.kind
    /\ class' = cell.class
    /\ revised' = RevisedImpl(cell.class)
    /\ reading' = ReadingImpl(cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0336#b1
UnchangedConsumer ==
  kind # "offer" \/ ~Equal(class) \/ (~revised /\ reading = Base(class))

\* @ref LLP 0336#b2
ChangedConsumer ==
  kind # "offer" \/ Equal(class) \/ (revised /\ reading = Offer(class))

\* @ref LLP 0336#b2 @invariant INV-OBJECTIS
ValueRead ==
  kind # "offer" \/ reading = Offer(class)
====
