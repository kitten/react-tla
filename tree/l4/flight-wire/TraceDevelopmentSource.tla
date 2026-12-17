---- MODULE TraceDevelopmentSource ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Bit(v) == IF v THEN 1 ELSE 0
C == 1+3*Bit(R.ledger)+2*Bit(R.warn)
I == Bit(R.io)
W == Bit(R.warn /\ R.replay)

\* @ref LLP 0109#b4
PendingWork ==
 /\ R.events= << <<1,1,1>>, <<C+1,2+Bit(R.ledger),3*Bit(R.warn)>>, <<C+1+I,1+I,I>> >>
 /\ R.debt= <<0,0>>

\* @ref LLP 0113#b5
OrdinaryWarning ==
 /\ R.child=C /\ R.alias
 /\ R.report= << <<1+Bit(R.late),41>> >>

\* @ref LLP 0115#b5
ReplayCalls == R.logs= <<W,W>>

\* @ref LLP 0116#b4
TaskClock ==
 R.times=IF R.io THEN << <<C,10,17>>,<<C,17,20>> >> ELSE << <<C,10,20>> >>

\* @ref LLP 0118#b6
ForwardedIO == R.diag=IF R.io THEN << <<11,17>> >> ELSE <<>>
====
