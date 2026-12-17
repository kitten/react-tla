---- MODULE PropDescriptor ----
EXTENDS Naturals, Sequences
VARIABLES classic, dev, step, descriptor, read
vars == <<classic, dev, step, descriptor, read>>
Init == /\ classic \in BOOLEAN /\ dev \in BOOLEAN /\ step = 0
        /\ descriptor = <<>> /\ read = 0
\* Enumerate all flags of one data or accessor descriptor.
Flag(n, mask) == (n % (mask + mask)) >= mask
Shape(n) ==
  [own |-> Flag(n,1), enumerable |-> Flag(n,2), configurable |-> Flag(n,4),
   accessor |-> Flag(n,8), writable |-> Flag(n,16), keyed |-> Flag(n,32)]
Reuse(x) == ~classic /\ ~x.keyed
Visit(x) == x.enumerable /\ (~classic \/ x.own)
Make ==
  /\ step < 64 /\ step' = step + 1 /\ UNCHANGED <<dev, classic>>
  /\ LET x == Shape(step)
         same == Reuse(x)
         present == IF same THEN x.own ELSE Visit(x)
         live == same /\ x.accessor
     IN /\ descriptor' =
            IF ~present THEN <<>>
            ELSE <<same => x.enumerable, ~dev /\ (~same \/ x.configurable),
                   live, IF live THEN x.writable ELSE ~dev /\ (~same \/ x.writable)>>
        /\ read' = IF ~same /\ Visit(x) /\ x.accessor THEN 1 ELSE 0
Spec == Init /\ [][Make]_vars
\* @ref LLP 0410#b2
CopyShape ==
  step > 0 =>
    LET x == Shape(step - 1)
    IN IF classic \/ x.keyed
       THEN descriptor = IF x.enumerable /\ (x.own \/ ~classic)
                         THEN <<TRUE,~dev,FALSE,~dev>> ELSE <<>>
       ELSE descriptor = IF ~x.own THEN <<>>
                         ELSE <<x.enumerable, x.configurable /\ ~dev, x.accessor,
                                x.writable /\ (x.accessor \/ ~dev)>>
\* @ref LLP 0410#b2
ReadOnce ==
  step > 0 =>
    LET x == Shape(step - 1)
    IN read = IF x.accessor /\ x.enumerable /\ (IF classic THEN x.own ELSE x.keyed)
              THEN 1 ELSE 0
====
