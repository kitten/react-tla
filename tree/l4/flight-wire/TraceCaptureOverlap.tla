---- MODULE TraceCaptureOverlap ----
EXTENDS Integers, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Fresh == R.layout = 1
Ids == IF Fresh THEN <<7,4>> ELSE <<7,1>>
RootA == <<"1:K0","2:Y1","5:Y1","8:Y1","0:Q[null,[]]","0:F[\"7\",\"4\"]",
           "9:Q[\"0\",[\"8\"]]","9:F[\"4\"]","3:\"$@4\"","6:\"$@7\"">>
RootB == <<"2:K0","3:Y2","5:Y2","8:Y2","0:Q[null,[]]","4:Q[\"0\",[\"3\"]]","4:F[\"1\"]",
           "9:Q[\"0\",[\"8\"]]","9:F[\"1\"]",IF R.pad THEN "0:F[\"7\",\"1\"]" ELSE "0:F[\"7\"]","6:\"$@7\"">>
Retry(i) ==
 LET ledger == IF ~R.bits[i] THEN <<>>
               ELSE IF i = 1 THEN <<"6:Q[\"0\",[\"5\"]]","7:Q[\"6\",[]]",
                                      IF Fresh THEN "7:Z[\"1\",1]" ELSE "7:Z[\"2\",1]">>
               ELSE IF Fresh THEN <<"3:Q[\"0\",[\"2\"]]","4:Q[\"3\",[]]","4:Z[\"1\",1]">>
               ELSE <<"1:Q[\"0\",[]]","1:Z[\"2\",1]">>
 IN Append(ledger,IF i = 1 THEN "7:\"v0\"" ELSE IF Fresh THEN "4:\"v1\"" ELSE "1:\"v1\"")

\* @ref LLP 0192#b2
CaptureOwners ==
  /\ R.created = IF Fresh THEN << <<0,-1,0>>, <<3,0,2>>, <<4,3,0>>, <<6,0,5>>, <<7,6,0>>, <<9,0,8>> >>
                  ELSE << <<0,-1,0>>, <<1,0,0>>, <<4,0,3>>, <<6,0,5>>, <<7,6,0>>, <<9,0,8>> >>
  /\ R.handles = IF Fresh THEN <<"$3","$6","$@7","$@4","$@4","$y2","$y5","$y8">>
                  ELSE <<"$@1","$y3","$@1","$6","$@1","$@7","$y8","$y5","$y3">>
  /\ R.totals = <<R.bits[2], R.bits[1], R.bits[2]>>

\* @ref LLP 0192#b2
RetryOrder ==
  LET a == R.first+1
      b == 3-a IN
  /\ R.batches = << <<0>>, <<Ids[a]>>, <<Ids[b]>> >>
  /\ R.roles = (IF Fresh THEN RootA ELSE RootB) \o <<"root">> \o Retry(a) \o Retry(b)
  /\ R.returns = [i \in 1..(IF R.pad THEN 4 ELSE 3) |-> ~R.pressure]
  /\ R.drains = (IF R.pressure THEN 2 ELSE 0)
====
