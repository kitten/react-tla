---------------------- MODULE FlightSyncIterableBound ----------------------
EXTENDS Naturals, Sequences
CONSTANT Fault
VARIABLES p, pulled, snapshot, fifo, piped, pos, installed, eof, demand, value, at
vars == <<p, pulled, snapshot, fifo, piped, pos, installed, eof, demand, value, at>>

Profiles == <<>> \* replaced by the standalone checker
P == Profiles[p]
Total == 2 * Len(P.rows)
RowsAt(n) == SubSeq(P.rows, 1, n \div 2)
Reverse(s) == [i \in 1..Len(s) |-> s[Len(s) + 1 - i]]
Once == Append([i \in 1..Len(P.expected) |-> <<FALSE, P.expected[i]>>], <<TRUE, "undefined">>)
Expected(r) == IF P.self /\ r = 2 THEN <<Once[Len(Once)]>> ELSE Once

Init ==
  /\ p \in 1..Len(Profiles)
  /\ pulled = 0 /\ snapshot = <<>> /\ fifo = <<>>
  /\ piped = FALSE /\ pos = 0 /\ installed = <<>> /\ eof = FALSE /\ demand = FALSE
  /\ value = <<>> /\ at = <<0, 0>>

Pull ==
  /\ pulled <= Len(P.keys) /\ pulled' = pulled + 1
  /\ snapshot' = IF pulled' <= Len(P.keys) THEN Append(snapshot, P.keys[pulled'])
                 ELSE IF Fault = "return" THEN Append(snapshot, "server-return") ELSE snapshot
  /\ UNCHANGED <<p, fifo, piped, pos, installed, eof, demand, value, at>>

Offer ==
  /\ pulled > Len(P.keys) /\ fifo = <<>>
  /\ fifo' = IF Fault = "reverse" THEN Reverse(P.rows) ELSE P.rows
  /\ UNCHANGED <<p, pulled, snapshot, piped, pos, installed, eof, demand, value, at>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<p, pulled, snapshot, fifo, pos, installed, eof, demand, value, at>>

Receive(n) ==
  /\ piped /\ fifo # <<>> /\ ~eof /\ pos' = n
  /\ installed' = SubSeq(fifo, 1, n \div 2)
  /\ UNCHANGED <<p, pulled, snapshot, fifo, piped, eof, demand, value, at>>

End ==
  /\ ~eof /\ pos = Total /\ eof' = TRUE
  /\ installed' = IF Fault = "forget" THEN <<>> ELSE installed
  /\ UNCHANGED <<p, pulled, snapshot, fifo, piped, pos, demand, value, at>>

Demand ==
  /\ ~demand /\ demand' = TRUE
  /\ UNCHANGED <<p, pulled, snapshot, fifo, piped, pos, installed, eof, value, at>>

Revive ==
  /\ demand /\ value = <<>>
  /\ (installed = P.rows \/ (Fault = "early" /\ Len(installed) > 0))
  /\ LET h == IF P.self THEN "cursor" ELSE "array"
     IN value' = <<h, IF Fault = "alias" THEN "new" ELSE h,
                    IF Fault = "invent-home" /\ ~P.self THEN snapshot ELSE P.recipe>>
  /\ UNCHANGED <<p, pulled, snapshot, fifo, piped, pos, installed, eof, demand, at>>

Read(r) ==
  /\ value # <<>> /\ at[r] < Len(Expected(r))
  /\ (~P.self \/ r = 1 \/ at[1] = Len(Once))
  /\ ~(Fault = "starve" /\ eof)
  /\ LET i == IF P.self /\ r = 2
              THEN IF Fault = "restart" THEN 1 ELSE Len(Once)
              ELSE IF Fault = "share-cursor" /\ ~P.self THEN at[1] + at[2] + 1
              ELSE at[r] + 1
         items == value[3]
         yielded == IF i > Len(items) THEN <<TRUE, "undefined">> ELSE <<FALSE, items[i]>>
     IN at' = [at EXCEPT ![r] = @ + 1 + IF yielded = Expected(r)[at[r] + 1] THEN 0 ELSE Len(Once) + 1]
  /\ UNCHANGED <<p, pulled, snapshot, fifo, piped, pos, installed, eof, demand, value>>

Next == Pull \/ Offer \/ Pipe \/ End \/ Demand \/ Revive
        \/ (\E n \in (pos+1)..Total : Receive(n)) \/ (\E r \in 1..2 : Read(r))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0240#b1
Inventory ==
  /\ installed = RowsAt(pos)
  /\ (pos > 0 => piped /\ fifo # <<>>)
  /\ (eof => pos = Total)
  /\ (fifo # <<>> => fifo = P.rows /\ pulled = Len(P.keys) + 1 /\ snapshot = P.keys)

\* @ref LLP 0240#b2
Publication ==
  value # <<>> =>
    /\ demand /\ installed = P.rows
    /\ value[1] = (IF P.self THEN "cursor" ELSE "array")
    /\ value[2] = value[1]
    /\ value[3] = P.expected

\* @ref LLP 0240#b2
Reads == \A r \in 1..2 : at[r] <= Len(Expected(r))

\* @ref LLP 0240#b3
Completes == <>(eof /\ (\A r \in 1..2 : at[r] = Len(Expected(r))))
=============================================================================
