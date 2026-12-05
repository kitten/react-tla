---- MODULE FizzHydrationContract ----
EXTENDS Naturals, Sequences
CONSTANTS Boundaries, MaxChunks, MaxActions
VARIABLES pairing, actions

Server == INSTANCE FizzStreamContract
  WITH MaxActions <- MaxActions, MaxChunks <- MaxChunks, Boundaries <- Boundaries,
       stream <- pairing.server, actions <- actions
Client == INSTANCE HydrationContract
  WITH Regions <- Boundaries, MaxSteps <- MaxActions, view <- pairing.client, steps <- actions
Receipt == INSTANCE StreamReceipt

Initial(kind, regions, available, openable, different) ==
  [server |-> Server!Initial(kind,regions,available,openable),
   received |-> <<>>, attached |-> FALSE, different |-> different,
   client |-> Client!Initial(regions),
   settled |-> [visible |-> [r \in regions |-> "server"], ready |-> {}]]

Action(side, kind, regions) == [side |-> side, kind |-> kind, regions |-> regions]
ServerAction(kind, regions) == Action("server",kind,regions)
Consume == Action("receive","",{})
Attach == Action("attach","",{})
ClientAction(kind,r) == Action("client",kind,{r})

ClientAllows(s, kind, r) ==
  LET status == Receipt!Status(s.received,r)
  IN /\ s.attached
     /\ CASE kind = "begin" -> status \in {"content","handoff"}
          [] kind = "reuse" -> status = "content" /\ r \notin s.different
          [] kind = "replace" -> status = "handoff" \/ r \in s.different
          [] OTHER -> TRUE

Offer(s,a,t) ==
  CASE a.side = "server" ->
         LET event == Server!Event(a.kind,a.regions)
             next == Server!Result(s.server,event)
         IN /\ Server!Offer(s.server,event,next)
            /\ t = [s EXCEPT !.server = next]
    [] a = Consume ->
         /\ Len(s.received) < Len(s.server.chunks)
         /\ LET chunk == s.server.chunks[Len(s.received)+1]
            IN /\ Receipt!NextChunk(s.server.chunks,s.received,chunk)
               /\ t = [s EXCEPT !.received = Append(@,chunk)]
    [] a = Attach ->
         /\ ~s.attached /\ Len(s.received) > 0
         /\ t = [s EXCEPT !.attached = TRUE]
    [] a.side = "client" ->
         \E r \in a.regions :
           LET request == Client!Request(a.kind,r)
           IN /\ a.regions = {r}
              /\ ClientAllows(s,a.kind,r)
              /\ Client!Allows(s.client,request)
              /\ LET next == Client!Change(s.client,request)
                 IN /\ Client!Offer(s.client,request,next)
                    /\ t = [s EXCEPT !.client = next,
                               !.settled = IF a.kind = "settle" THEN next.published ELSE @]
    [] OTHER -> FALSE

\* Standalone exploration only. Client delivery is sampled once per region.
Init ==
  /\ \E kind \in {"live","prelude"}, ready \in SUBSET Boundaries,
        openable \in BOOLEAN, different \in SUBSET Boundaries :
       pairing = Initial(kind,Boundaries,ready,openable,different)
  /\ actions = 0

Next ==
  \/ \E k \in Server!Kinds, rs \in SUBSET Boundaries :
       /\ IF Server!External(k) THEN actions < MaxActions /\ actions' = actions+1
                                 ELSE UNCHANGED actions
       /\ Server!Payload(k) => Len(pairing.server.chunks) < MaxChunks
       /\ Offer(pairing,ServerAction(k,rs),pairing')
  \/ /\ UNCHANGED actions
     /\ \/ Offer(pairing,Consume,pairing')
        \/ Offer(pairing,Attach,pairing')
        \/ \E k \in {"select","begin","reuse","replace","settle","deliver"}, r \in Boundaries :
             /\ k = "deliver" => r \notin {pairing.client.delivered[i] : i \in 1..Len(pairing.client.delivered)}
             /\ Offer(pairing,ClientAction(k,r),pairing')

Spec == Init /\ [][Next]_<<pairing,actions>>

\* @ref LLP 0080#b1 @invariant INV-HOST
ReceivedPrefix ==
  /\ Len(pairing.received) <= Len(pairing.server.chunks)
  /\ \A i \in 1..Len(pairing.received) : pairing.received[i] = pairing.server.chunks[i]

\* @ref LLP 0080#b2 @invariant INV-HOST
Eligible ==
  /\ pairing.attached => Len(pairing.received) > 0
  /\ \A r \in pairing.client.ready \cup ({pairing.client.working} \cap pairing.server.regions) :
       pairing.attached /\ Receipt!Status(pairing.received,r) \in {"content","handoff"}

\* @ref LLP 0080#b3 @invariant INV-HOST
Origin ==
  \A r \in pairing.client.ready :
    pairing.client.visible[r] = (IF Receipt!Status(pairing.received,r) = "handoff"
                                       \/ r \in pairing.different THEN "client" ELSE "server")

\* @ref LLP 0080#b4 @invariant INV-ATOMIC
Settled ==
  pairing.settled = [visible |-> pairing.client.visible, ready |-> pairing.client.ready]

\* @ref LLP 0080#b5
Interactive ==
  \A i \in 1..Len(pairing.client.delivered) : pairing.client.delivered[i] \in pairing.settled.ready
====
