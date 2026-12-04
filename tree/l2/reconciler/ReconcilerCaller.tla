---- MODULE ReconcilerCaller ----
EXTENDS Integers, Sequences
CONSTANTS Examples, MaxRequests
VARIABLES requests, visible, attached, phase, callbacks, painted, retired

P == INSTANCE ReconcilerContract
A == <<"a", "caller-kind">>
Inputs == <<[context |-> 17, children |-> <<A, <<"b", "caller-kind">>,
                                           <<"c", "caller-kind">>, <<"d", "caller-kind">>,
                                           <<"e", "caller-kind">>>>],
            [context |-> 17, children |-> <<>>],
            [context |-> 17, children |-> <<A>>]>>
Tokens == <<"t", "b0", "c0", "d0", "e0">>
Frame(id, names) ==
  [id |-> id, applied |-> 1..id,
   children |-> [i \in DOMAIN names |-> <<Inputs[id].children[i], names[i]>>],
   context |-> 17, contextReads |-> <<17,17>>, storeReads |-> <<23,23>>]
Frames == <<Frame(1, Tokens), Frame(2, <<>>), Frame(3, <<"new-t">>)>>

Ready(id) == phase = "settled" /\ visible.id = id - 1 /\ Len(requests) = id

Next ==
  \/ (phase = "settled" /\ Len(requests) = visible.id /\ visible.id < Len(Inputs)
      /\ P!Request(Inputs[Len(requests) + 1]))
  \/ (\E id \in DOMAIN Frames : Ready(id) /\ P!Publication(Frames[id], <<>>))
  \/ P!Layout(<<>>, TRUE)
  \/ P!Passive(<<>>)
  \/ (visible.id = 3 /\ phase = "settled" /\ P!Paint)

Init == P!Init

\* @ref LLP 0060#b1
RejectsDuplicateRequestKeys ==
  ~ENABLED P!Request([context |-> 17, children |-> <<<<"a", "item">>, <<"a", "replacement">>>>])

\* @ref LLP 0060#b1
CallerEnabled ==
  (painted = 0 => ENABLED Next) /\
  (painted = 3 => visible = Frames[3] /\ attached = {"new-t"})

\* @ref LLP 0060#b1
RejectsMissingReads ==
  Ready(1) => ~ENABLED P!Publication(
    [Frames[1] EXCEPT !.contextReads = <<>>, !.storeReads = <<>>], <<>>)

\* @ref LLP 0060#b1
RejectsRetiredToken ==
  Ready(3) => ~ENABLED P!Publication(Frame(3, <<"t">>), <<>>)
====
