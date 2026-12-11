------------------ MODULE FlightBinaryDefinitionAlias ------------------
EXTENDS Naturals, Sequences
CONSTANT Fault
VARIABLES kind, rows, arrived, defs, stash, recipes, closed,
          rootDemand, lateDemand, root, late
vars == <<kind, rows, arrived, defs, stash, recipes, closed,
          rootDemand, lateDemand, root, late>>

Kinds == {"ArrayBuffer", "Uint8Array", "Uint16Array", "DataView"}
Bytes == <<10, 44>>
Storage == <<238, 238>> \o Bytes \o <<239>>
WireBytes == IF Fault = "window" THEN SubSeq(Storage, 1, 2)
             ELSE SubSeq(Storage, 3, 4)
\* Two 7-byte length rows, then the 50-byte root and 9-byte alias recipe.
End(i) == CASE i \in 0..2 -> 7 * i [] i = 3 -> 64 [] i = 4 -> 73
Comma(i) == End(i - 1) + 5
Min(a, b) == IF a < b THEN a ELSE b
Max(a, b) == IF a > b THEN a ELSE b
Value(k, id, bytes) == <<k, id, bytes>>
Expected(id) == Value(kind, id, Bytes)

Init ==
  /\ kind \in Kinds
  /\ rows = 0 /\ arrived = 0 /\ defs = <<>> /\ stash = <<>> /\ recipes = 0
  /\ closed = FALSE /\ rootDemand = FALSE /\ lateDemand = FALSE
  /\ root = <<>> /\ late = <<>>

Emit ==
  /\ rows < 4
  /\ rows' = rows + 1
  /\ UNCHANGED <<kind, arrived, defs, stash, recipes, closed, rootDemand, lateDemand, root, late>>

Payload(i, n) ==
  (IF i = Len(defs) + 1 THEN stash ELSE <<>>) \o
  SubSeq(WireBytes, Max(1, arrived - Comma(i) + 1),
                   Min(2, n - Comma(i)) - (IF Fault = "drop-byte" THEN 1 ELSE 0))

Decode(i, n) ==
  Value(IF Fault = "tag" THEN "wrong" ELSE kind,
        IF Fault = "merge" THEN 1 ELSE i, Payload(i, n))

ParseDefs(n) ==
  defs \o [i \in 1..((IF n >= End(2) THEN 2
                     ELSE IF n >= End(1) - (IF Fault = "early" THEN 1 ELSE 0)
                          THEN 1 ELSE 0) - Len(defs)) |-> Decode(Len(defs) + i, n)]

ReadRoot(ds, rs) ==
  IF rs >= 1 /\ Len(ds) = 2
  THEN <<ds[1], ds[2], IF Fault = "split" THEN Value(kind, 3, ds[1][3]) ELSE ds[1]>>
  ELSE <<>>
ReadLate(record, rs) ==
  IF rs = 2 /\ record # <<>> THEN record[IF Fault = "retarget" THEN 2 ELSE 1] ELSE <<>>

ReceiveTo(n) ==
  /\ ~closed /\ n \in (arrived + 1)..End(rows)
  /\ arrived' = n
  /\ defs' = ParseDefs(n)
  /\ stash' = IF Len(defs') < 2 THEN Payload(Len(defs') + 1, n) ELSE <<>>
  /\ recipes' = IF n = End(4) THEN 2 ELSE IF n >= End(3) THEN 1 ELSE 0
  /\ root' = IF rootDemand /\ root = <<>> /\ ~(Fault = "no-root-wake")
             THEN ReadRoot(defs', recipes') ELSE root
  /\ late' = IF lateDemand /\ late = <<>> /\ ~(Fault = "no-alias-wake")
             THEN ReadLate(root', recipes') ELSE late
  /\ UNCHANGED <<kind, rows, closed, rootDemand, lateDemand>>

Receive == \E n \in (arrived + 1)..End(rows): ReceiveTo(n)

DemandRoot ==
  /\ ~rootDemand
  /\ rootDemand' = TRUE
  /\ root' = IF Fault = "no-root-read" THEN <<>> ELSE ReadRoot(defs, recipes)
  /\ UNCHANGED <<kind, rows, arrived, defs, stash, recipes, closed, lateDemand, late>>

DemandAlias ==
  /\ root # <<>> /\ ~lateDemand
  /\ lateDemand' = TRUE
  /\ late' = IF Fault = "no-alias-read" THEN <<>> ELSE ReadLate(root, recipes)
  /\ UNCHANGED <<kind, rows, arrived, defs, stash, recipes, closed, rootDemand, root>>

Close ==
  /\ ~closed /\ arrived = End(4)
  /\ closed' = TRUE
  /\ recipes' = IF Fault = "discard-at-close" THEN 1 ELSE recipes
  /\ UNCHANGED <<kind, rows, arrived, defs, stash, rootDemand, lateDemand, root, late>>

Next == Emit \/ Receive \/ DemandRoot \/ DemandAlias \/ Close
Safety == Init /\ [][Next]_vars
Fair == Safety
  /\ (IF Fault = "no-emission" THEN TRUE ELSE WF_vars(Emit))
  /\ (IF Fault = "no-delivery" THEN TRUE ELSE WF_vars(Receive))
  /\ (IF Fault = "no-root-demand" THEN TRUE ELSE WF_vars(DemandRoot))
  /\ (IF Fault = "no-alias-demand" THEN TRUE ELSE WF_vars(DemandAlias))
  /\ (IF Fault = "no-close" THEN TRUE ELSE WF_vars(Close))

\* @ref LLP 0181#b1 @invariant INV-BINARY-DEFINITION-FRAME
Frame ==
  LET d == IF arrived >= 14 THEN 2 ELSE IF arrived >= 7 THEN 1 ELSE 0
  IN /\ defs = [i \in 1..d |-> Expected(i)]
     /\ stash = SubSeq(Bytes, 1, IF arrived \in {6, 13} THEN 1 ELSE 0)
     /\ recipes = IF arrived = 73 THEN 2 ELSE IF arrived >= 64 THEN 1 ELSE 0
     /\ arrived <= End(rows)
     /\ (closed => arrived = 73)

\* @ref LLP 0181#b2 @invariant INV-BINARY-DEFINITION-ALIASES
Aliases ==
  /\ root = IF rootDemand /\ arrived >= 64
             THEN <<Expected(1), Expected(2), Expected(1)>> ELSE <<>>
  /\ late = IF lateDemand /\ arrived = 73 THEN Expected(1) ELSE <<>>
  /\ (lateDemand => root # <<>>)

\* @ref LLP 0181#b3
Completes == <>(closed /\ root # <<>> /\ late # <<>>)
=========================================================================
