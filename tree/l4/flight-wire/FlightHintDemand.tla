-------------------------- MODULE FlightHintDemand --------------------------
\* One successful empty text yield, then C without a payload. Paired
\* replay at the byte re-split seam, not a model of the hint dispatcher.
EXTENDS Naturals, Sequences

CONSTANTS NReg, EmptyRows, NHint, RLen, HLen, Want, Fault
ASSUME NReg = 4 /\ EmptyRows = {3} /\ Want = 3
Sites == 1 .. Want
Sides == {"hinted", "base"}

VARIABLES logs, cursor, recv, issued, result, eof
dv == <<logs, cursor, recv, issued, result, eof>>

\* Keep ordered frame logs, including the positions of empty frames. Cut
\* sets that have identical paired logs have identical demand successors.
C == INSTANCE FlightHintResplit WITH pl <- <<>>, si <- <<>>, w <- <<>>
F(p, cuts) == INSTANCE FlightHintResplit WITH
  pl <- p, si <- C!SliceIds(cuts), w <- C!WordFrom(p, 0)

PairLogs(p, cuts) ==
  LET H == F(p, cuts)!LogR
  IN [s \in Sides |->
       IF s = "hinted" THEN [k \in 1 .. Len(H) |-> C!RegOnly(H[k])]
       ELSE IF Fault = "naive" THEN F(p, cuts)!LogNaive
            ELSE F(p, cuts)!LogW(F(p, cuts)!Target)]

DInit ==
  /\ \E p \in C!Placements, cuts \in C!CutChoices : logs = PairLogs(p, cuts)
  /\ cursor = 0
  /\ recv = [s \in Sides |-> <<>>]
  /\ issued = 0
  /\ result = [s \in Sides |-> [i \in Sites |-> <<"uncalled", FALSE>>]]
  /\ eof = FALSE

\* Result objects are compared by done and value only. Each cell is
\* reserved by one ordinal; no listener delivery or object alias claim.
Due(i) == IF i = 1 THEN <<"empty text", FALSE>> ELSE <<"undefined", TRUE>>
RangeRows(rows) == {rows[j] : j \in 1 .. Len(rows)}
Ready(rows, i) == IF i = 1 THEN 3 \in RangeRows(rows)
                 ELSE IF Fault = "early done" THEN 3 \in RangeRows(rows)
                      ELSE 4 \in RangeRows(rows)
Answer(rows, i) ==
  IF ~Ready(rows, i) THEN <<"pending", FALSE>>
  ELSE IF i = 3 /\ Fault = "surplus yields" THEN Due(1)
  ELSE Due(i)

Slice ==
  /\ cursor < Len(logs["hinted"])
  /\ cursor' = cursor + 1
  /\ recv' = [s \in Sides |-> recv[s] \o logs[s][cursor + 1]]
  /\ result' = [s \in Sides |-> [i \in Sites |->
       IF result[s][i] = <<"pending", FALSE>> THEN Answer(recv'[s], i)
       ELSE result[s][i]]]
  /\ UNCHANGED <<logs, issued, eof>>

Request ==
  /\ 2 \in RangeRows(recv["hinted"]) /\ issued < Want
  /\ issued' = issued + 1
  /\ result' = [s \in Sides |-> [result[s] EXCEPT ![issued + 1] =
       Answer(recv[s], issued + 1)]]
  /\ UNCHANGED <<logs, cursor, recv, eof>>

EOF ==
  /\ ~eof /\ cursor = Len(logs["hinted"])
  /\ eof' = TRUE
  /\ UNCHANGED <<logs, cursor, recv, issued, result>>

DNext == Slice \/ Request \/ EOF
DSpec == DInit /\ [][DNext]_dv
DTransport == DSpec /\ WF_dv(Slice) /\ WF_dv(EOF)
DFair == DTransport /\ WF_dv(Request)

\* @ref LLP 0143#b11
FrameAgreement ==
  /\ recv["hinted"] = recv["base"]
  /\ recv["hinted"] = SubSeq(<<1, 2, 3, 4>>, 1, Len(recv["hinted"]))
  /\ result["hinted"] = result["base"]
  /\ eof => recv["hinted"] = <<1, 2, 3, 4>>

\* @ref LLP 0143#b11
OrdinalResults ==
  \A s \in Sides, i \in Sites :
    result[s][i] =
      IF i > issued THEN <<"uncalled", FALSE>>
      ELSE IF (IF i = 1 THEN 3 ELSE 4) \in RangeRows(recv[s]) THEN Due(i)
      ELSE <<"pending", FALSE>>

\* @ref LLP 0143#b11
OwedProgram ==
  <>(eof /\ issued = Want /\
       \A s \in Sides, i \in Sites : result[s][i] = Due(i))

NoEarlyTerminal == ~(issued >= 2 /\ result["hinted"][2] = <<"pending", FALSE>>)
NoLateTerminal == ~(issued = 1 /\ 4 \in RangeRows(recv["hinted"]))
NoEarlySurplus == ~(issued = 3 /\ result["hinted"][3] = <<"pending", FALSE>>)
NoPostEOFDemand == ~(eof /\ issued = 0)
=============================================================================
