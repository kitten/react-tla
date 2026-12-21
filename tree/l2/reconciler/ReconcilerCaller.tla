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

ExpectedStep ==
  CASE phase = "layout" -> P!Layout(<<>>, TRUE)
    [] phase = "passive" -> P!Passive(<<>>)
    [] visible.id = 3 -> P!Paint
    [] Len(requests) = visible.id -> P!Request(Inputs[visible.id+1])
    [] OTHER -> P!Publication(Frames[visible.id+1], <<>>)

\* @ref LLP 0060#b1
RejectsDuplicateRequestKeys ==
  ~ENABLED P!Request([context |-> 17, children |-> <<<<"a", "item">>, <<"a", "replacement">>>>])

\* @ref LLP 0060#b1
CallerEnabled ==
  /\ Len(Inputs) = 3 /\ Len(Inputs[1].children) = 5
  /\ Inputs[1].children[1] = <<"a", "caller-kind">> /\ Tokens[1] = "t"
  /\ Inputs[2].children = <<>> /\ Inputs[3].children = <<Inputs[1].children[1]>>
  /\ painted \in {0, 3}
  /\ (ENABLED Next) = (painted = 0)
  /\ ~ENABLED (Next /\ ~ExpectedStep)
  /\ (visible.id >= 2 => retired = {Tokens[i] : i \in DOMAIN Tokens})
  /\ (painted = 3 => visible = Frames[3] /\ attached = {"new-t"})

\* @ref LLP 0060#b1
RejectsMissingReads ==
  Ready(1) => ~ENABLED P!Publication(
    [Frames[1] EXCEPT !.contextReads = <<>>, !.storeReads = <<>>], <<>>)

\* @ref LLP 0060#b1
RejectsRetiredToken ==
  Ready(3) => ~ENABLED P!Publication(Frame(3, <<"t">>), <<>>)
====
