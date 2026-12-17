---- MODULE FlightNonfiniteDate ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* A nonfinite Date's toJSON is null. A nested slot stays null.
\* A bare result concatenates "$D" and emits "$Dnull", revived as a Date.
EXTENDS Naturals

CONSTANTS Budget, Focus

Placements == {"record", "array", "bare"}
Classes == {"finite", "nonfinite"}
Cells == {[place |-> p, class |-> c] : p \in Placements, c \in Classes}
Edge == {
  [place |-> "record", class |-> "nonfinite"],
  [place |-> "bare", class |-> "nonfinite"],
  [place |-> "bare", class |-> "finite"]}
Cases == IF Focus = "all" THEN Cells ELSE Edge

KindOracle(place, class) ==
  IF class = "finite" THEN "date"
  ELSE IF place = "bare" THEN "date"
  ELSE "null"

TimeOracle(place, class) ==
  IF class = "finite" THEN "epoch"
  ELSE IF place = "bare" THEN "nonfinite"
  ELSE "none"

MarkerOracle(place, class) ==
  IF class = "finite" THEN "Depoch"
  ELSE IF place = "bare" THEN "Dnull"
  ELSE "null"

NestedNullImpl == TRUE
BareDateImpl == TRUE
FiniteImpl == TRUE

KindImpl(place, class) ==
  IF class = "finite" THEN IF FiniteImpl THEN "date" ELSE "null"
  ELSE IF place = "bare" THEN IF BareDateImpl THEN "date" ELSE "null"
  ELSE IF NestedNullImpl THEN "null" ELSE "date"

TimeImpl(place, class) ==
  IF class = "finite" THEN IF FiniteImpl THEN "epoch" ELSE "none"
  ELSE IF place = "bare" THEN IF BareDateImpl THEN "nonfinite" ELSE "none"
  ELSE "none"

MarkerImpl(place, class) ==
  IF class = "finite" THEN IF FiniteImpl THEN "Depoch" ELSE "null"
  ELSE IF place = "bare" THEN IF BareDateImpl THEN "Dnull" ELSE "null"
  ELSE IF NestedNullImpl THEN "null" ELSE "Dnull"

VARIABLES remaining, seen, place, class, kind, time, marker
vars == <<remaining, seen, place, class, kind, time, marker>>

Init ==
  /\ remaining = Budget
  /\ seen = FALSE
  /\ place = "none"
  /\ class = "none"
  /\ kind = "none"
  /\ time = "none"
  /\ marker = "none"

Probe ==
  \E cell \in Cases :
    /\ seen' = TRUE
    /\ place' = cell.place
    /\ class' = cell.class
    /\ kind' = KindImpl(cell.place, cell.class)
    /\ time' = TimeImpl(cell.place, cell.class)
    /\ marker' = MarkerImpl(cell.place, cell.class)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

Agrees ==
  kind = KindOracle(place, class) /\
  time = TimeOracle(place, class) /\
  marker = MarkerOracle(place, class)

\* @ref LLP 0133#b8 @invariant INV-NONFINITE
NestedNull ==
  ~seen \/ class # "nonfinite" \/ place = "bare" \/
  (kind = "null" /\ time = "none" /\ marker = "null" /\ Agrees)

\* @ref LLP 0133#b8 @invariant INV-NONFINITE
BareMarker ==
  ~seen \/ class # "nonfinite" \/ place # "bare" \/
  (kind = "date" /\ time = "nonfinite" /\ marker = "Dnull" /\ Agrees)

\* @ref LLP 0133#b8 @invariant INV-NONFINITE
FiniteEpoch ==
  ~seen \/ class # "finite" \/
  (kind = "date" /\ time = "epoch" /\ marker = "Depoch" /\ Agrees)

\* @ref LLP 0133#b8 @invariant INV-NONFINITE
LocationSplit ==
  ~seen \/ class # "nonfinite" \/ kind = KindOracle(place, class)
====
