---- MODULE FlightTransportConcrete ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* Concrete paired refinement of the failed and incomplete transport row.
\* The verdict is the FlightTransportPair classification on serviced results.
EXTENDS Sequences, Naturals

CONSTANTS Budget, Focus

Words == {"fast", "slow", "cut", "done", "empty"}
Programs == {0, 1, 3}
Cells == {[program |-> p, left |-> a, right |-> b] : p \in Programs, a \in Words, b \in Words}
Edge == {
  [program |-> 3, left |-> "fast", right |-> "slow"],
  [program |-> 0, left |-> "cut", right |-> "done"],
  [program |-> 0, left |-> "fast", right |-> "cut"],
  [program |-> 0, left |-> "fast", right |-> "slow"],
  [program |-> 1, left |-> "fast", right |-> "slow"]}
Cases == IF Focus = "all" THEN Cells ELSE Edge

Wire(name) ==
  CASE name = "fast" -> [units |-> <<"u1">>, answer |-> "error", ordinary |-> "ok"]
    [] name = "slow" -> [units |-> <<"u1", "u2">>, answer |-> "error", ordinary |-> "ok"]
    [] name = "cut" -> [units |-> <<"u1">>, answer |-> "interruption", ordinary |-> "ok"]
    [] name = "done" -> [units |-> <<"u1", "u2">>, answer |-> "done", ordinary |-> "ok"]
    [] name = "empty" -> [units |-> <<>>, answer |-> "none", ordinary |-> "none"]

\* A one-read program stops before the terminal. A loop or a three-read
\* program services the terminal that the word actually delivered.
Observed(program, word) ==
  IF word.ordinary = "none" THEN word
  ELSE IF program = 1 THEN [units |-> SubSeq(word.units, 1, 1), answer |-> "none",
                            ordinary |-> word.ordinary]
  ELSE word

Results(cut) == cut.units \o (IF cut.answer = "none" THEN <<>> ELSE <<cut.answer>>)

OracleOwes(program, cut) ==
  \/ cut.ordinary = "none"
  \/ IF program = 0 THEN cut.answer = "none"
     ELSE Len(Results(cut)) # program

OracleSame(a, b) ==
  /\ a.ordinary = b.ordinary
  /\ a.units = b.units
  /\ a.answer = b.answer

OracleVerdict(program, left, right) ==
  LET a == Observed(program, Wire(left))
      b == Observed(program, Wire(right))
  IN IF OracleOwes(program, a) \/ OracleOwes(program, b) THEN "unpaid"
     ELSE IF OracleSame(a, b) THEN "equal" ELSE "different"

ImplMissing(cut) == cut.ordinary = "none"
ImplShort(program, cut) == Len(Results(cut)) # program
ImplUnits(a, b) == a.units = b.units
ImplAnswer(a, b) == a.answer = b.answer

OwesImpl(program, cut) ==
  \/ ImplMissing(cut)
  \/ IF program = 0 THEN cut.answer = "none"
     ELSE ImplShort(program, cut)

SameImpl(a, b) ==
  /\ a.ordinary = b.ordinary
  /\ ImplUnits(a, b)
  /\ ImplAnswer(a, b)

VerdictImpl(program, left, right) ==
  LET a == Observed(program, Wire(left))
      b == Observed(program, Wire(right))
  IN IF OwesImpl(program, a) \/ OwesImpl(program, b) THEN "unpaid"
     ELSE IF SameImpl(a, b) THEN "equal" ELSE "different"

VARIABLES remaining, seen, program, left, right, verdict
vars == <<remaining, seen, program, left, right, verdict>>

Init ==
  /\ remaining = Budget
  /\ seen = FALSE
  /\ program = 0
  /\ left = "none"
  /\ right = "none"
  /\ verdict = "none"

Probe ==
  \E cell \in Cases :
    /\ seen' = TRUE
    /\ program' = cell.program
    /\ left' = cell.left
    /\ right' = cell.right
    /\ verdict' = VerdictImpl(cell.program, cell.left, cell.right)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
Refinement ==
  ~seen \/ verdict = OracleVerdict(program, left, right)

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
UnpaidThree ==
  ~seen \/ program # 3 \/ left # "fast" \/ right # "slow" \/ verdict = "unpaid"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
LoopSplit ==
  ~seen \/ program # 0 \/ left # "cut" \/ right # "done" \/ verdict = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
AnswerSplit ==
  ~seen \/ program # 0 \/ left # "fast" \/ right # "cut" \/ verdict = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
PrefixSplit ==
  ~seen \/ program # 0 \/ left # "fast" \/ right # "slow" \/ verdict = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
TerminalSplit ==
  ~seen \/ program # 0 \/ left # "slow" \/ right # "done" \/ verdict = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
ShortAgrees ==
  ~seen \/ program # 1 \/ left \notin {"fast", "slow", "cut", "done"} \/
  right \notin {"fast", "slow", "cut", "done"} \/ verdict = "equal"
====
