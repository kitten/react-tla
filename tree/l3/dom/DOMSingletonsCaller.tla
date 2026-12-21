---- MODULE DOMSingletonsCaller ----
EXTENDS DOMSingletonsContract, Sequences
VARIABLES pos, offered
K == "body"
E(op) == Edit(op,K)
C(op) == Control(op)
V(op,v) == Call(op,K,v)
Word == <<
  E("resolve"), C("prepare"), C("reset"), V("acquire","first"), E("outside"), C("settle"),
  C("prepare"), V("update","second"), E("release"), C("reset"), C("settle"),
  C("prepare"), E("unchanged"), V("update","while disconnected"), C("reset"),
  V("acquire","third"), C("settle"),
  C("prepare"), E("release"), E("release"), C("reset"), C("settle")>>
Begin == Init /\ pos = 0 /\ offered = C("start")
Submit(action) == offered' = action /\ Offer(host,action,host')
Advance == pos < Len(Word)
           /\ Submit(Word[pos+1])
           /\ pos' = pos+1 /\ UNCHANGED calls
CallerSpec == Begin /\ [][Advance]_<<host,calls,pos,offered>>

\* @ref LLP 0075#b1 @invariant INV-HOST
Classification ==
  /\ IsSingleton("html") /\ IsSingleton("head") /\ IsSingleton("body")
  /\ ~IsSingleton("div")
  /\ IsScope("head") /\ ~IsScope("html") /\ ~IsScope("body")
  /\ ~Allows(host,Edit("resolve","div"))
  /\ (pos = 0 => host.resolved = {} /\ host.nodes = Start.nodes)

\* @ref LLP 0075#b2 @invariant INV-HOST
Use ==
  /\ host.nodes[K].before = (pos < 4)
  /\ host.nodes[K].outside = (pos \in 5..15)
  /\ host.acquired = (IF pos \in 4..8 \cup 16..18 THEN {K} ELSE {})
  /\ host.nodes[K].value = CASE pos \in 4..7 -> "first"
                             [] pos = 8 -> "second"
                             [] pos \in 14..15 -> "while disconnected"
                             [] pos \in 16..18 -> "third"
                             [] OTHER -> ""
  /\ host.published.nodes[K].before = (pos < 6)
  /\ host.published.nodes[K].outside = (pos \in 6..16)
  /\ host.published.acquired = (IF pos \in 6..10 \cup 17..21 THEN {K} ELSE {})
  /\ host.published.nodes[K].value = CASE pos \in 6..10 -> "first"
                                       [] pos \in 17..21 -> "third"
                                       [] OTHER -> ""
  /\ (pos = 0 => ~Allows(host,E("release")) /\ ~Allows(host,E("update")))
  /\ (pos = 2 => ~Allows(host,E("acquire")) /\ ~Allows(host,Edit("release","head"))
                 /\ ~Allows(host,Edit("update","head")))
  /\ (pos = 4 => host.acquired = {K} /\ ~Allows(host,E("acquire")))
  /\ (pos = 8 => host.nodes[K].value = "second" /\ host.nodes[K].outside)
  /\ (pos \in {9,11,13,20,22} => host.acquired = {} /\ host.nodes[K].value = "")
  /\ (pos = 9 => host.nodes[K].outside)
  /\ (pos = 14 => host.acquired = {} /\ host.nodes[K].value = "while disconnected")
  /\ (pos = 16 => host.acquired = {K} /\ host.nodes[K].value = "third" /\ ~host.nodes[K].outside)

\* @ref LLP 0075#b3 @invariant INV-ATOMIC
Window ==
  /\ (pos = 4 => host.published = Start.published /\ ~Allows(host,E("release")))
  /\ (pos = 5 => /\ host.nodes[K].outside /\ host.published = Start.published
                 /\ ~Allows(host,E("release")) /\ ~Allows(host,E("update")))
  /\ (pos = 6 => host.published = Snapshot(host) /\ host.published.nodes[K].outside)
  /\ (pos \in 7..10 => host.published.nodes[K].value = "first" /\ host.published.acquired = {K})
  /\ (pos \in 12..16 => host.published.nodes[K].value = "" /\ host.published.acquired = {})

\* @ref LLP 0075#b4
CallerIndependent ==
  /\ (pos > 0 => offered = Word[pos])
  /\ Len(Word) = 22 /\ pos \in 0..22 /\ calls = 0
  /\ [i \in DOMAIN Word |-> Word[i].op] =
       <<"resolve", "prepare", "reset", "acquire", "outside", "settle",
        "prepare", "update", "release", "reset", "settle", "prepare", "unchanged",
        "update", "reset", "acquire", "settle", "prepare", "release", "release",
        "reset", "settle">>
  /\ (ENABLED Advance) = (pos < 22)
  /\ ~ENABLED (Advance /\ ~(pos' = 1 + pos /\ Offer(host, Word[pos+1], host')))
  /\ (pos = 22 => host.phase = "idle" /\ host.published = Snapshot(host))
====
