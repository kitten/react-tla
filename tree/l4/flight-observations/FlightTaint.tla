---- MODULE FlightTaint ----
EXTENDS Naturals, Sequences

VARIABLES pin, dev, available, step, before, object, equalCopy, unique,
          owners, pending, overlapping, large, other, equalBytes
vars == <<pin, dev, available, step, before, object, equalCopy, unique,
          owners, pending, overlapping, large, other, equalBytes>>
Ok == <<"ok",TRUE>>
Read(label, active) == IF active THEN <<label,TRUE>> ELSE Ok

\* One outstanding root plus a reserved binary definition. On rejection
\* the error pays for the root and no binary payload is queued.
Binary(blocked) ==
  LET reserved == 1 + 1
      paid == IF blocked THEN 1 ELSE 2
  IN <<IF blocked THEN "bytes" ELSE "ok", reserved = paid>>

Init ==
  /\ pin \in BOOLEAN /\ dev \in BOOLEAN /\ step = 0
  /\ available = <<pin,pin>> /\ owners = 0 /\ before = <<>>
  /\ object = Ok /\ equalCopy = Ok /\ unique = Ok /\ pending = Ok
  /\ overlapping = Ok /\ large = Ok /\ other = Ok /\ equalBytes = Ok

Advance ==
  /\ step < 6 /\ step' = step + 1
  /\ LET n == step + 1
         remaining == CASE ~pin -> 0
                        [] n = 2 -> 2
                        [] n = 3 -> owners - 1
                        [] n = 4 -> owners - 1 + 1
                        [] n = 5 -> owners - 1
                        [] OTHER -> owners
     IN /\ owners' = remaining
        /\ before' = IF n = 1 THEN <<object,unique>> ELSE before
        /\ object' = IF n = 2 THEN Read("first",pin)
                      ELSE IF n = 3 THEN Read("second",pin) ELSE object
        /\ equalCopy' = Ok
        /\ unique' = Read("held",remaining > 0)
        /\ pending' = IF n = 4 THEN Read("held",remaining > 0) ELSE pending
        /\ overlapping' = IF n = 4 THEN Read("held",remaining > 0) ELSE overlapping
        /\ large' = Read("large",n = 6 /\ pin)
        /\ other' = Ok
        /\ equalBytes' = IF n = 6 THEN Binary(pin) ELSE Ok
  /\ UNCHANGED <<pin, dev, available>>

Spec == Init /\ [][Advance]_vars

\* @ref LLP 0411#b1
ObjectIdentity ==
  /\ available[1] = pin /\ equalCopy = Ok
  /\ (step >= 1 => before[1] = Ok)
  /\ object = (IF pin /\ step >= 2 THEN <<IF step = 2 THEN "first" ELSE "second",TRUE>> ELSE Ok)

\* @ref LLP 0411#b2
ValueLifetime ==
  /\ available[2] = pin
  /\ (step >= 1 => before[2] = Ok)
  /\ unique = (IF pin /\ step \in 2..4 THEN <<"held",TRUE>> ELSE Ok)
  /\ (step = 4 => overlapping = unique /\ pending = unique)

\* @ref LLP 0411#b3
BinaryEnd ==
  step = 6 =>
    /\ large = (IF pin THEN <<"large",TRUE>> ELSE Ok)
    /\ other = Ok
    /\ equalBytes = (IF pin THEN <<"bytes",FALSE>> ELSE Ok)
====
