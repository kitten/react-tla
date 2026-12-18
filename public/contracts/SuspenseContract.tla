---- MODULE SuspenseContract ----
CONSTANT Identities
VARIABLE observation

Empty == [view |-> "empty", identity |-> 0]
Content(id) == [view |-> "content", identity |-> id]
Placeholder(before) == [view |-> "fallback", identity |-> before.identity]

Event(kind, before, after, ready, identity) ==
  [kind |-> kind, before |-> before, after |-> after,
   ready |-> ready, identity |-> identity]

Wait(before, after) == after = before
ShowFallback(before, after) == after = Placeholder(before)
ShowContent(before, after, ready, identity) ==
  /\ ready
  /\ before.identity \in {0, identity}
  /\ after = Content(identity)

\* @ref LLP 0446#b1
\* A resource's outcome is independent of its mounted identity. Null and
\* other non-TLA values use caller tokens, never the absence of a screen.
Outcome(status, expected, view, payload) ==
  CASE status = "pending" -> view = "fallback"
    [] status = "fulfilled" -> view = "content" /\ payload = expected
    [] status = "rejected" -> view = "error" /\ payload = expected
    [] OTHER -> FALSE

Quiet(e) == e.kind \in {"suspend", "settle", "try"} => Wait(e.before, e.after)
FirstFallback(e) == e.kind = "fallback" /\ e.before = Empty =>
  ShowFallback(e.before, e.after)
RetainedFallback(e) == e.kind = "fallback" /\ e.before # Empty =>
  ShowFallback(e.before, e.after)
Reveal(e) == e.kind = "content" => ShowContent(e.before, e.after, e.ready, e.identity)
Kinds == {"suspend", "settle", "try", "fallback", "content"}
InitialEvent == Event("idle", Empty, Empty, FALSE, 0)
Allows(e) ==
  IF e.kind = "idle" THEN e = InitialEvent
  ELSE /\ e.kind \in Kinds
       /\ Quiet(e) /\ FirstFallback(e) /\ RetainedFallback(e) /\ Reveal(e)

Offer(e) == Allows(e) /\ observation' = e

\* Standalone exploration only. Callers supply their own views and inputs.
Init == observation = InitialEvent
Screens == {Empty} \cup {Content(id) : id \in Identities}
           \cup {Placeholder(s) : s \in {Empty} \cup {Content(id) : id \in Identities}}
Next ==
  \E before, after \in Screens, id \in Identities, ready \in BOOLEAN,
     kind \in Kinds :
    Offer(Event(kind, before, after, ready, id))

\* @ref LLP 0020#b1
PublicWait == Quiet(observation)
\* @ref LLP 0020#b2
PublicFirstFallback == FirstFallback(observation)
\* @ref LLP 0020#b2
PublicRetainedFallback == RetainedFallback(observation)
\* @ref LLP 0020#b5
PublicReveal == Reveal(observation)
====
