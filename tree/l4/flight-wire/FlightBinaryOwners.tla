----------------------- MODULE FlightBinaryOwners -----------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Fault
VARIABLES kind, output, arrived, definitions, rootDemand, root, nextDemand,
          result, closed
vars == <<kind, output, arrived, definitions, rootDemand, root, nextDemand,
          result, closed>>

Kinds == {"ArrayBuffer", "DataView", "Int8Array", "Uint8Array", "Uint8ClampedArray",
          "Int16Array", "Uint16Array", "Int32Array", "Uint32Array", "Float32Array",
          "Float64Array", "BigInt64Array", "BigUint64Array"}
Width == CASE kind \in {"Int16Array", "Uint16Array"} -> 2
           [] kind \in {"Int32Array", "Uint32Array", "Float32Array"} -> 4
           [] kind \in {"Float64Array", "BigInt64Array", "BigUint64Array"} -> 8
           [] OTHER -> 1
Bytes == SubSeq(<<10, 44, 0, 58, 1, 2, 3, 4>>, 1, Width)
Value(role) == <<kind, role, Bytes>>
RootValue == <<Value("a"), Value("b"), Value("a"), "sequence">>
DoneValue == <<TRUE, Value("return")>>

Row(role, id, alloc, refs) == [role |-> role, id |-> id, alloc |-> alloc, refs |-> refs]
A == Row("a", 1, <<"a">>, {})
B == Row("b", 2, <<"b">>, {})
Start == Row("sequence", 3, <<"sequence">>, {})
Root == Row("root", 0, <<>>, {1, 2, 3})
Return == Row("return", 5, <<"outline", "return">>, {})
Outline == Row("outline", 4, <<>>, {5})
Terminal == Row("terminal", 3, <<>>, {3, 4})
Word == <<A, B, Start, Root, Return, Outline, Terminal>>
Rows == Len(output)
End(i) == <<0, 5 + Width, 10 + 2 * Width, 14 + 2 * Width, 62 + 2 * Width,
             67 + 3 * Width, 74 + 3 * Width, 82 + 3 * Width>>[i + 1]

Init ==
  /\ kind \in Kinds /\ output = <<>> /\ arrived = 0 /\ definitions = {}
  /\ rootDemand = FALSE /\ nextDemand = FALSE /\ closed = FALSE
  /\ root = <<>> /\ result = <<>>

ReturnFirst == Fault = "return-reference-first"

Emit ==
  /\ Rows < Len(Word)
  /\ output' = Append(output,
       CASE ReturnFirst /\ Rows = 4 -> Outline
         [] ReturnFirst /\ Rows = 5 -> Return
         [] Fault = "reuse-outline-id" /\ Rows = 4 ->
              Row("return", 4, <<"outline", "return">>, {})
         [] OTHER -> Word[Rows + 1])
  /\ UNCHANGED <<kind, arrived, definitions, rootDemand, root, nextDemand, result, closed>>

DefinitionRows == {1, 2, 5}
ReadDefinitions(n) ==
  {Word[i].role : i \in {j \in DefinitionRows : n >= End(j) -
                             (IF Fault = "install-at-comma" THEN Width ELSE 0)}}
ReadRoot(n, ds) ==
  IF n >= End(4) /\ {"a", "b"} \subseteq ds THEN RootValue ELSE <<>>
ReadNext(n, ds) ==
  IF n >= End(IF Fault = "settle-at-outline" THEN 6 ELSE 7) /\ "return" \in ds
  THEN DoneValue ELSE <<>>

Receive ==
  /\ arrived' \in (arrived + 1)..End(Rows)
  /\ definitions' = ReadDefinitions(arrived')
  /\ root' = IF rootDemand THEN ReadRoot(arrived', definitions') ELSE root
  /\ result' = IF nextDemand /\ ~(Fault = "omit-terminal-wake")
                THEN ReadNext(arrived', definitions') ELSE result
  /\ UNCHANGED <<kind, output, rootDemand, nextDemand, closed>>

DemandRoot ==
  /\ ~rootDemand /\ rootDemand' = TRUE /\ root' = ReadRoot(arrived, definitions)
  /\ UNCHANGED <<kind, output, arrived, definitions, nextDemand, result, closed>>

DemandNext ==
  /\ root # <<>> /\ ~nextDemand /\ nextDemand' = TRUE
  /\ result' = ReadNext(arrived, definitions)
  /\ UNCHANGED <<kind, output, arrived, definitions, rootDemand, root, closed>>

Close ==
  /\ ~closed /\ arrived = End(7) /\ closed' = TRUE
  /\ UNCHANGED <<kind, output, arrived, definitions, rootDemand, root, nextDemand, result>>

Next == Emit \/ Receive \/ DemandRoot \/ DemandNext \/ Close
Safety == Init /\ [][Next]_vars
Fair == Safety /\ WF_vars(Emit) /\ WF_vars(Receive) /\ WF_vars(DemandRoot)
               /\ (IF Fault = "omit-next-service" THEN TRUE ELSE WF_vars(DemandNext))
               /\ WF_vars(Close)

ExpectedAllocation ==
  <<"root">> \o
  SubSeq(<<"a", "b", "sequence">>, 1, IF Rows < 3 THEN Rows ELSE 3) \o
  (IF Rows >= 5 THEN <<"outline", "return">> ELSE <<>>)

RECURSIVE Allocation(_)
Allocation(n) == IF n = 0 THEN <<"root">> ELSE Allocation(n - 1) \o output[n].alloc
Allocated == Allocation(Rows)
Number(role) == CHOOSE i \in 1..Len(Allocated) : Allocated[i] = role

ActiveReservations ==
  (IF rootDemand /\ root = <<>> THEN {"root"} ELSE {}) \cup
  (IF nextDemand /\ result = <<>>
   THEN {IF Fault = "reserve-return-definition" THEN "return" ELSE "sequence-cell"}
   ELSE {})

\* @ref LLP 0274#b1 @invariant INV-BINARY-OWNER-ORDER
OwnerOrder ==
  /\ Allocated = ExpectedAllocation
  /\ ActiveReservations \cap {Word[i].role : i \in DefinitionRows} = {}
  /\ \A i \in 1..Rows :
       /\ output[i].refs \subseteq {output[j].id : j \in 1..(i - 1)}
       /\ LET owner == IF output[i].role = "terminal" THEN "sequence" ELSE output[i].role
          IN /\ \E k \in 1..Len(Allocated) : Allocated[k] = owner
             /\ output[i].id = Number(owner) - 1
  /\ \A i, j \in 1..Rows :
       (i # j /\ output[i].id = output[j].id) =>
       {output[i].role, output[j].role} = {"sequence", "terminal"}

\* @ref LLP 0274#b2 @invariant INV-BINARY-OWNER-RECEIPT
Receipt ==
  /\ definitions = {Word[i].role : i \in {j \in DefinitionRows : arrived >= End(j)}}
  /\ arrived <= End(Rows)
  /\ (closed => arrived = End(7))

\* @ref LLP 0274#b3 @invariant INV-BINARY-OWNER-SERVICE
Service ==
  /\ root = IF rootDemand /\ arrived >= End(4) THEN RootValue ELSE <<>>
  /\ result = IF nextDemand /\ arrived >= End(7) THEN DoneValue ELSE <<>>
  /\ (nextDemand => root # <<>>)

\* @ref LLP 0274#b4
Completes == <>(closed /\ root # <<>> /\ result = DoneValue)
=========================================================================
