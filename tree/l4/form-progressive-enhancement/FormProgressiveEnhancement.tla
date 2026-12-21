-------------------- MODULE FormProgressiveEnhancement --------------------
EXTENDS Naturals, Sequences

Forms == {"left", "right"}
Other(f) == CHOOSE g \in Forms : g # f
NoState == [value |-> <<>>, key |-> <<>>, reference |-> "", arity |-> 0]
Variants == {"same", "different key", "different action", "different arity"}
Data == {"first entry", "second entry"}
DefaultURL == "/current"
Permalink(f) == IF f = "left" THEN "/left" ELSE "/right"
InitialValue(f) == <<"initial", f>>
Result(f, data) == <<"result", f, data>>

VARIABLES authored, requests
vars == <<authored, requests>>

Init ==
  /\ authored \in [Forms -> [stateful : BOOLEAN, permalink : BOOLEAN]]
  /\ requests = [f \in Forms |->
       [phase |-> "idle", data |-> "", url |-> "", renderedAt |-> "",
        call |-> [reference |-> "", args |-> <<>>], postback |-> NoState,
        variant |-> "", shown |-> [g \in Forms |-> InitialValue(g)]]]

Destination(f) ==
  IF authored[f].stateful /\ authored[f].permalink
  THEN Permalink(f)
  ELSE DefaultURL

Key(f) ==
  IF authored[f].permalink THEN <<"permalink", Permalink(f)>>
  ELSE <<"hook position", f>>

BoundArgs(f) == <<<<"bound", f>>, "bound tail">>
Reference == "shared server action"

Submit(f) ==
  /\ requests[f].phase = "idle"
  /\ \E data \in Data :
       requests' = [requests EXCEPT ![f] =
         [@ EXCEPT !.phase = "submitted", !.data = data, !.url = Destination(f)]]
  /\ UNCHANGED authored

Invoke(f) ==
  LET req == requests[f]
      bound == IF authored[f].stateful
               THEN Append(BoundArgs(f), InitialValue(f))
               ELSE BoundArgs(f)
  IN /\ req.phase = "submitted"
     /\ requests' = [requests EXCEPT ![f] =
          [req EXCEPT !.phase = "invoked",
                      !.call = [reference |-> Reference, args |-> Append(bound, req.data)]]]
     /\ UNCHANGED authored

Settle(f) ==
  LET req == requests[f]
      value == Result(f, req.data)
      packet == [value |-> value, key |-> Key(f),
                 reference |-> req.call.reference, arity |-> Len(req.call.args) - 2]
  IN /\ req.phase = "invoked"
     /\ requests' = [requests EXCEPT ![f] =
          [req EXCEPT !.phase = "settled",
                      !.postback = IF authored[f].stateful THEN packet ELSE NoState]]
     /\ UNCHANGED authored

RenderKey(g, variant) ==
  IF variant = "different key" THEN <<"changed", g>> ELSE Key(g)

RenderReference(variant) ==
  IF variant = "different action" THEN "replacement server action" ELSE Reference

RenderArity(g, variant) ==
  IF variant = "different arity" THEN 0 ELSE Len(BoundArgs(g))

Matches(packet, g, variant) ==
  /\ packet.key = RenderKey(g, variant)
  /\ packet.reference = RenderReference(variant)
  /\ packet.arity = RenderArity(g, variant)

Reuses(packet, g, variant) ==
  IF packet = NoState THEN FALSE
  ELSE authored[g].stateful /\ Matches(packet, g, variant)

Render(f) ==
  LET req == requests[f]
  IN /\ req.phase = "settled"
     /\ \E variant \in Variants :
          requests' = [requests EXCEPT ![f] =
            [req EXCEPT !.phase = "rendered", !.variant = variant, !.renderedAt = req.url,
              !.shown = [g \in Forms |->
                IF Reuses(req.postback, g, IF g = f THEN variant ELSE "same")
                THEN req.postback.value ELSE InitialValue(g)]]]
     /\ UNCHANGED authored

Next == \E f \in Forms : Submit(f) \/ Invoke(f) \/ Settle(f) \/ Render(f)

Spec ==
  /\ Init
  /\ [][Next]_vars
  /\ \A f \in Forms : WF_vars(Invoke(f)) /\ WF_vars(Settle(f)) /\ WF_vars(Render(f))

(* @ref LLP 0297#b1 @invariant INV-FORMCALL *)
Invocation ==
  \A f \in Forms :
    LET req == requests[f] IN
      /\ IF req.phase = "idle" THEN
           \A data \in {"first entry", "second entry"} :
             ENABLED (Next /\ requests'[f].phase = "submitted"
                           /\ requests'[f].data = data)
         ELSE ~ENABLED (Next /\ requests'[f].data # req.data)
      /\ (req.phase \in {"invoked", "settled", "rendered"} =>
           /\ req.call.reference = Reference
           /\ req.call.args = BoundArgs(f) \o
                (IF authored[f].stateful THEN <<InitialValue(f), req.data>> ELSE <<req.data>>))

(* @ref LLP 0297#b2 @invariant INV-FORMDESTINATION *)
DestinationPreserved ==
  /\ ~ENABLED (Next /\ authored' # authored)
  /\ \A f \in Forms :
       LET req == requests[f]
           expected == IF authored[f].stateful /\ authored[f].permalink THEN Permalink(f) ELSE DefaultURL
       IN /\ req.phase # "idle" => req.url = expected
          /\ req.phase = "rendered" => req.renderedAt = expected

(* @ref LLP 0297#b3 @invariant INV-FORMPOSTBACK *)
PostbackState ==
  \A f \in Forms :
    LET req == requests[f] IN
      req.phase \in {"settled", "rendered"} =>
        req.postback = IF authored[f].stateful
                       THEN [value |-> Result(f, req.data),
                             key |-> IF authored[f].permalink THEN <<"permalink", Permalink(f)>>
                                     ELSE <<"hook position", f>>,
                             reference |-> Reference, arity |-> Len(BoundArgs(f))]
                       ELSE NoState

(* @ref LLP 0297#b4 @invariant INV-FORMREUSE *)
MatchingReuse ==
  \A f \in Forms :
    LET req == requests[f] IN
      /\ (req.phase = "settled" =>
           \A variant \in {"same", "different key", "different action", "different arity"} :
             ENABLED (Next /\ requests'[f].phase = "rendered"
                           /\ requests'[f].variant = variant))
      /\ (req.phase = "rendered" =>
           req.shown[f] =
             IF authored[f].stateful /\ req.variant = "same"
             THEN Result(f, req.data) ELSE InitialValue(f))

AdvanceSlot(f) ==
  /\ UNCHANGED requests[Other(f)]
  /\ <<requests[f].phase, requests'[f].phase>> \in
       {<<"idle","submitted">>, <<"submitted","invoked">>,
        <<"invoked","settled">>, <<"settled","rendered">>}

(* @ref LLP 0297#b5 @invariant INV-FORMISOLATION *)
Isolated ==
  /\ ~ENABLED (Next /\ ~(\E f \in Forms : AdvanceSlot(f)))
  /\ \A f \in Forms :
       IF requests[f].phase = "rendered"
       THEN requests[f].shown[Other(f)] = InitialValue(Other(f))
       ELSE ENABLED (Next /\ AdvanceSlot(f))

\* @ref LLP 0297#b6
Completes ==
  \A f \in Forms : (requests[f].phase = "submitted") ~> (requests[f].phase = "rendered")
=============================================================================
