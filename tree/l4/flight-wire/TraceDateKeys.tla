---- MODULE TraceDateKeys ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Epoch == "1970-01-01T00:00:00.000Z"
Future == "+010000-01-01T00:00:00.123Z"

\* @ref LLP 0133#b9
SlotDates ==
  /\ R.distinct = 5
  /\ R.dates = <<Epoch,Epoch,Epoch,Future,Future>>

\* @ref LLP 0133#b9
SymbolUses ==
  /\ R.first \in {1,2}
  /\ R.rows = IF R.first = 1 THEN <<1,0,4,2,3>> ELSE <<1,0,4,3,2>>
  /\ R.imports = <<"$Så","$Sb">>
  /\ R.keys = <<"å","å","å","b","b">>
====
