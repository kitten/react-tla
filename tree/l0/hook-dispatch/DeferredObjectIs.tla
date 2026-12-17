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

\* Urgent unequal keeps the previous value and schedules a background publication.
\* Object.is, including NaN and each sign of zero, does not.
\* A background publication shows the input directly.
ShownImpl(kind, class) ==
  IF kind = "urgent" /\ ~ObjectIs(Offer(class), Base(class)) THEN Base(class) ELSE Offer(class)

FollowImpl(kind, class) ==
  /\ kind = "urgent"
  /\ ~ObjectIs(Offer(class), Base(class))

FinalImpl(class) == Offer(class)

OracleShown(kind, class) ==
  IF kind = "urgent" /\ ~Equal(class) THEN Base(class) ELSE Offer(class)

OracleFollow(kind, class) == kind = "urgent" /\ ~Equal(class)

Full == {[kind |-> "publish", mode |-> k, class |-> c] : k \in Kinds, c \in Classes}
Edge == {
  [kind |-> "publish", mode |-> "urgent", class |-> "nanNan"],
  [kind |-> "publish", mode |-> "urgent", class |-> "negPos"],
  [kind |-> "publish", mode |-> "background", class |-> "nanNan"],
  [kind |-> "publish", mode |-> "background", class |-> "posNeg"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, kind, mode, class, shown, follow, final
vars == <<remaining, kind, mode, class, shown, follow, final>>

Init ==
  /\ remaining = Budget
  /\ kind = "none"
  /\ mode = "none"
  /\ class = "none"
  /\ shown = "none"
  /\ follow = FALSE
  /\ final = "none"

Probe ==
  \E cell \in Cases :
    /\ kind' = cell.kind
    /\ mode' = cell.mode
    /\ class' = cell.class
    /\ shown' = ShownImpl(cell.mode, cell.class)
    /\ follow' = FollowImpl(cell.mode, cell.class)
    /\ final' = FinalImpl(cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0334#b1
UrgentPublication ==
  kind # "publish" \/ mode # "urgent" \/
    (shown = OracleShown(mode, class) /\ follow = OracleFollow(mode, class) /\
     final = Offer(class))

\* @ref LLP 0334#b2
BackgroundPublication ==
  kind # "publish" \/ mode # "background" \/
    (shown = Offer(class) /\ ~follow /\ final = Offer(class))

\* @ref LLP 0334#b1 @invariant INV-OBJECTIS
EqualSkipsFollow ==
  kind # "publish" \/ ~Equal(class) \/ (~follow /\ shown = Base(class) /\ final = Base(class))
====
