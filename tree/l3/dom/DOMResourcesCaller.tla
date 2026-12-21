---- MODULE DOMResourcesCaller ----
EXTENDS DOMResourcesContract, Sequences
VARIABLE position
K == "stylesheet-key"
M == "metadata-identity"
Word == <<
  Call("lookup",K,"stylesheet"), Control("beginWait"), Edit("stage",K),
  Control("endWait"), Call("create",M,"title-A"),
  Control("prepare"), Edit("acquire",K), Edit("acquire",K), Edit("attach",M),
  Control("reset"), Control("settle"),
  Control("prepare"), Edit("release",K), Edit("release",K), Edit("detach",M),
  Control("reset"), Edit("attach",M), Control("settle"),
  Control("prepare"), Edit("acquire",K), Edit("detach",M), Edit("retire",M), Control("reset"), Control("settle")>>
Begin == Init /\ position = 0
Advance == position < Len(Word)
           /\ Offer(host,Word[position+1],host')
           /\ position' = position+1 /\ UNCHANGED calls
CallerSpec == Begin /\ [][Advance]_<<host,calls,position>>

\* @ref LLP 0074#b1 @invariant INV-HOST
BalanceAndRetention ==
  /\ (position = 4 => host.resources[K].location = "prepared")
  /\ (position = 8 => host.resources[K].users = 2)
  /\ (position = 14 => host.resources[K] = [kind |-> "stylesheet", users |-> 0, location |-> "installed"])
  /\ (position = 14 => ~Allows(host,Edit("release",K)))
  /\ (position = 20 => host.resources[K].users = 1)

\* @ref LLP 0074#b2 @invariant INV-HOST
RejectInvalid ==
  /\ (position = 5 => ~Allows(host,Edit("create",M)) /\ ~Allows(host,Edit("attach",M)))
  /\ (position = 6 => ~Allows(host,Edit("attach","unknown")))
  /\ (position = 9 => ~Allows(host,Edit("attach",M)))
  /\ (position = 15 => ~Allows(host,Edit("detach",M)))
  /\ (position = 18 => host.attached = {M})
  /\ (position = 22 =>
        /\ ~Allows(host,Edit("create",M)) /\ ~Allows(host,Edit("attach",M))
        /\ ~Allows(host,Edit("update",M)) /\ ~Allows(host,Edit("retire",M)))

\* @ref LLP 0074#b3 @invariant INV-ATOMIC
Window ==
  /\ host.published.head = (IF position \in 11..23 THEN [k \in {M} |-> "title-A"]
                             ELSE Start.published.head)
  /\ host.published.owners = CASE position \in 11..17 -> [k \in {K} |-> 2]
                               [] position = 24 -> [k \in {K} |-> 1]
                               [] OTHER -> Start.published.owners
  /\ (position = 4 => ~Allows(host,Edit("acquire",K)))
  /\ (position = 10 => host.published = Start.published)
  /\ (position \in 12..17 => host.published.head = [k \in {M} |-> "title-A"] /\ host.published.owners[K] = 2)

\* @ref LLP 0074#b4
CallerIndependent ==
  /\ Len(Word) = 24 /\ position \in 0..24 /\ calls = 0
  /\ [i \in DOMAIN Word |-> Word[i].op] =
       <<"lookup", "beginWait", "stage", "endWait", "create", "prepare",
        "acquire", "acquire", "attach", "reset", "settle", "prepare",
        "release", "release", "detach", "reset", "attach", "settle",
        "prepare", "acquire", "detach", "retire", "reset", "settle">>
  /\ host.pending = (position \in {2, 3})
  /\ host.waiting = (IF position = 3 THEN {K} ELSE {})
  /\ (ENABLED Advance) = (position < 24)
  /\ ~ENABLED (Advance /\ ~(position' = 1 + position /\ Offer(host, Word[position+1], host')))
  /\ (position = 24 => host.phase = "idle" /\ host.published = Snapshot(host)
                        /\ host.published.owners[K] = 1 /\ host.retired = {M})
====
