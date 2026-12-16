---- MODULE RootEnvironment ----
\* Standard React consumer environment for ReconcilerContract (Q89).
\* Uses only ReconcilerContract's admitted public relations
\* (Init, Request, Publication, Layout, Passive, Paint, Behavior).
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Payloads, StoreValues, MaxRequests, MaxPublishes
VARIABLES requests, visible, attached, phase, callbacks, painted, retired

ValidBounds ==
  /\ Payloads # {}
  /\ StoreValues # {}
  /\ MaxRequests \in Nat /\ MaxRequests >= 2
  /\ MaxPublishes \in Nat /\ MaxPublishes >= 2
ASSUME ValidBounds

RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

LastAppliedId(ids) == CHOOSE last \in ids : \A i \in ids : i <= last

TokenFor(desc, gen, pos) ==
  IF \E j \in DOMAIN visible.children : visible.children[j][1] = desc
  THEN visible.children[CHOOSE j \in DOMAIN visible.children : visible.children[j][1] = desc][2]
  ELSE <<gen, pos>>

FrameFor(applied, storeVal) ==
  LET lastReq == requests[LastAppliedId(applied)]
      gen == visible.id + 1
  IN [id |-> gen,
      applied |-> applied,
      children |-> [i \in DOMAIN lastReq.children |->
                     <<lastReq.children[i], TokenFor(lastReq.children[i], gen, i)>>],
      context |-> lastReq.context,
      contextReads |-> <<lastReq.context, lastReq.context>>,
      storeReads |-> <<storeVal, storeVal>>]

Init == ValidBounds /\ RC!Init

Submit(req) ==
  /\ Len(requests) < MaxRequests
  /\ req \in Payloads
  /\ RC!Request(req)

Publish(applied, storeVal, clean) ==
  /\ visible.id < MaxPublishes
  /\ applied \subseteq DOMAIN requests
  /\ visible.applied \subseteq applied
  /\ applied # visible.applied
  /\ storeVal \in StoreValues
  /\ RC!Publication(FrameFor(applied, storeVal), clean)

RunLayout(setups, owesPassive) ==
  RC!Layout(setups, owesPassive)

RunPassive(log) ==
  RC!Passive(log)

RunPaint ==
  RC!Paint

Quiescent ==
  /\ phase = "settled"
  /\ visible.applied = DOMAIN requests
  /\ painted = visible.id

Behavior(step) == RC!Behavior(step)
====
