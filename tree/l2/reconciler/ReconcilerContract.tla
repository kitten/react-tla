---- MODULE ReconcilerContract ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Examples, MaxRequests
VARIABLES requests, visible, attached, phase, callbacks, painted
vars == <<requests, visible, attached, phase, callbacks, painted>>

Empty == [id |-> 0, applied |-> {}, children |-> <<>>, context |-> 0,
          contextReads |-> <<>>, storeReads |-> <<>>]
Init ==
  /\ requests = <<>> /\ visible = Empty /\ attached = {}
  /\ phase = "settled" /\ callbacks = <<>> /\ painted = 0

Members(xs) == {xs[i] : i \in DOMAIN xs}
Names(xs) == {c[2] : c \in Members(xs)}
Descriptions(xs) == [i \in DOMAIN xs |-> xs[i][1]]
LastRequest(ids) == IF ids = {} THEN [children |-> <<>>, context |-> 0]
                    ELSE requests[CHOOSE last \in ids : \A i \in ids : i <= last]

Request(request) ==
  /\ requests' = Append(requests, request)
  /\ UNCHANGED <<visible, attached, phase, callbacks, painted>>

Continues(before, after) ==
  /\ Cardinality(Names(after)) = Len(after)
  /\ \A a \in Members(before), b \in Members(after) : (a[1] = b[1]) <=> (a[2] = b[2])

Consistent(frame) ==
  /\ \A v \in Members(frame.contextReads) : v = frame.context
  /\ Cardinality(Members(frame.storeReads)) <= 1

Only(log, kinds) == \A i \in DOMAIN log : log[i].kind \in kinds

Publication(frame, clean) ==
  /\ phase = "settled"
  /\ frame.id = visible.id + 1
  /\ visible.applied \subseteq frame.applied
  /\ frame.applied \subseteq DOMAIN requests
  /\ Descriptions(frame.children) = LastRequest(frame.applied).children
  /\ frame.context = LastRequest(frame.applied).context
  /\ Continues(visible.children, frame.children)
  /\ Consistent(frame)
  /\ Only(clean, {"layout-clean", "insertion"})
  /\ visible' = frame
  /\ attached' = attached \cap Names(frame.children)
  /\ phase' = "layout" /\ callbacks' = clean
  /\ UNCHANGED <<requests, painted>>

Layout(setups, owesPassive) ==
  /\ phase = "layout"
  /\ Only(setups, {"layout-setup"})
  /\ attached' = Names(visible.children)
  /\ phase' = IF owesPassive THEN "passive" ELSE "settled"
  /\ callbacks' = callbacks \o setups
  /\ UNCHANGED <<requests, visible, painted>>

Passive(log) ==
  /\ phase = "passive"
  /\ Only(log, {"passive-clean", "passive-setup"})
  /\ \A i,j \in DOMAIN log :
       (i < j /\ log[i].kind = "passive-setup") => log[j].kind = "passive-setup"
  /\ callbacks' = callbacks \o log /\ phase' = "settled"
  /\ UNCHANGED <<requests, visible, attached, painted>>

Paint ==
  /\ phase # "layout" /\ painted < visible.id
  /\ painted' = visible.id /\ UNCHANGED <<requests, visible, attached, phase, callbacks>>

Behavior(step) == Init /\ [][step]_vars

\* Standalone explorer. Imported actions never consult the sample constants.
Samples == {[context |-> 1, children |-> <<<<"a", "item">>, <<"b", "item">>>>],
            [context |-> 2, children |-> <<>>]}
WiderSamples == Samples \cup {[context |-> 3, children |->
  <<<<"f", "other">>, <<"e", "other">>, <<"d", "item">>, <<"c", "item">>, <<"b", "item">>>>]}
ExampleFrame(reverse, reads) ==
  LET data == LastRequest(DOMAIN requests)
  IN [id |-> visible.id + 1, applied |-> DOMAIN requests,
      children |-> [i \in DOMAIN data.children |->
        <<data.children[IF reverse THEN Len(data.children) + 1 - i ELSE i], i>>],
      context |-> data.context, contextReads |-> <<data.context, data.context>>,
      storeReads |-> reads]
Next ==
  \/ (Len(requests) < MaxRequests /\ \E e \in Examples : Request(e))
  \/ (visible.id = 0 /\ requests # <<>> /\ (\E reverse \in BOOLEAN, reads \in {<<0, 0>>, <<0, 1>>} :
       Publication(ExampleFrame(reverse, reads), <<>>)))
  \/ Layout(<<>>, TRUE) \/ Passive(<<>>) \/ Paint

\* @ref LLP 0060#b1
ExplorerOffers ==
  Len(requests) < MaxRequests =>
    \A e \in Examples : ENABLED (Next /\ requests' = Append(requests, e))

\* @ref LLP 0060#b1
PublicCoherence == Consistent(visible)
\* @ref LLP 0060#b1
PublicProjection ==
  /\ Descriptions(visible.children) = LastRequest(visible.applied).children
  /\ visible.context = LastRequest(visible.applied).context
====
