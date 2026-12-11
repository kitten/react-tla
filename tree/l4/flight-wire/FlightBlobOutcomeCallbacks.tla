--------------------- MODULE FlightBlobOutcomeCallbacks ----------------------
EXTENDS FlightIteratorCallbacks

ASSUME BlobWord /\ Focus \in 1..2

Witness == "off"

\* @ref LLP 0158#b36
BlobDelivery == Delivery

\* @ref LLP 0158#b36
BlobOrder == Order

\* @ref LLP 0158#b36
BlobBoundary ==
  LET prefix == SubSeq(BlobRows, 1, front)
      written == (IF Focus = 1 THEN <<"Y", 0>> ELSE <<"close", 0>>)
                 \in {prefix[i] : i \in 1..Len(prefix)}
      installed == <<BlobOwner, BlobDefs + 1>> \in {prefix[i] : i \in 1..Len(prefix)}
  IN phase = CASE issued < Focus -> "absent"
                [] ~written -> "pending"
                [] regs = <<>> -> "recipe"
                [] installed -> "ready"
                [] OTHER -> "blocked"

\* @ref LLP 0158#b36
BlobCallbacksCompleted ==
  <>(eof /\ issued = Want /\ native = "done" /\ {0, 1, 2, 3, 5, 6} = Ids)

\* @ref LLP 0158#b36
BlobWitness ==
  CASE Witness = "blocked-list" -> ~(phase = "blocked" /\ waiting = <<1, 6, 2, 4>>)
    [] Witness = "model-unparsed" -> ~(front = ModelAt /\ phase = "recipe")
    [] Witness = "late" -> ~(eof /\ jobEOF /\ issued = Want /\ Len(calls) > 0 /\ Head(calls) = Event(5))
    [] Witness = "split" -> NoNativeBetween
    [] OTHER -> TRUE
=============================================================================
