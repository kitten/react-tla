---- MODULE ChildLifetimeSuspense ----
EXTENDS LifetimeMatch
CONSTANTS MaxSteps, Keys
VARIABLES active, screen, step, pending, waiting, retired, ended, last
vars == <<active, screen, step, pending, waiting, retired, ended, last>>

S == INSTANCE SuspenseContract WITH Identities <- {}, observation <- last
T == INSTANCE SuspenseTransitionsContract WITH visible <- screen

\* @ref LLP 0442#b8
Boundary(key) == [key |-> key, kind |-> "suspense", slot |-> 1, single |-> TRUE]
Root(key, born) == [key |-> key, born |-> born]
Wakeable(key, origin) == [key |-> key, origin |-> origin]
Evidence(kind, key, source) ==
  [kind |-> kind, key |-> key, source |-> source, before |-> screen,
   owner |-> active, requested |-> pending, lost |-> retired, removed |-> ended]

Init ==
  /\ active = Root(Absent, 0) /\ screen = S!Empty
  /\ step = 0 /\ pending = 0 /\ waiting = {}
  /\ retired = {} /\ ended = {}
  /\ last = Evidence("init", Absent, 0)

\* The boundary's matched lifetime determines the starting view of both
\* contracts. Wakeables carry the request ordinal, even for a repeated key.
Advance(kind, key, origin, fresh) ==
  LET wake == kind = "wake"
      stale == wake /\ origin # pending
      retain == wake \/ (active.born # 0 /\ Origin(<<Boundary(active.key)>>, Boundary(key)) = 1)
      before == IF retain THEN screen ELSE S!Empty
      ready == wake \/ kind = "ready"
      defer == kind = "transition" /\ before.view = "content"
      id == IF before.identity = 0 THEN fresh ELSE before.identity
  IN /\ IF wake THEN Wakeable(key, origin) \in waiting
        ELSE kind \in {"ready","urgent","transition"} /\ origin = step+1
     /\ active' = IF retain THEN active ELSE Root(key, step+1)
     /\ screen' = IF stale \/ defer THEN before
                   ELSE IF ready THEN S!Content(id) ELSE S!Placeholder(before)
     /\ pending' = IF stale THEN pending ELSE IF ready THEN 0 ELSE step+1
     /\ waiting' = IF wake THEN waiting \ {Wakeable(key, origin)}
                    ELSE IF ready THEN waiting ELSE waiting \cup {Wakeable(key, origin)}
     /\ retired' = IF retain \/ screen.identity = 0 THEN retired ELSE retired \cup {screen.identity}
     /\ ended' = IF retain \/ active.born = 0 THEN ended ELSE ended \cup {active.born}
     /\ last' = Evidence(kind, key, origin)
     /\ step' = step + 1

Project(s) == T!Frame(s.view, s.identity, 0, FALSE, 0, 10, 10, FALSE)
OldScreen == IF last.owner.key = active.key THEN last.before ELSE S!Empty
Quiet == (last.kind = "wake" /\ last.source # last.requested)
          \/ (last.kind = "transition" /\ OldScreen.view = "content")
Ready == last.kind \in {"wake","ready"} /\ ~Quiet

\* @ref LLP 0442#b8
ContractAgreement ==
  step = 0 \/
  (LET event == IF Quiet THEN "suspend" ELSE screen.view
       priority == IF last.kind = "transition" THEN "transition" ELSE "urgent"
   IN /\ S!Allows(S!Event(event, OldScreen, screen, Ready, screen.identity))
      /\ T!Allows(Project(OldScreen), Project(screen), priority, Ready)
      /\ (screen.view = "content" => screen.identity > 0)
      /\ (~Ready /\ ~Quiet => screen.view = "fallback")
      /\ (Ready => screen.view = "content"))

\* @ref LLP 0442#b8
RetireReplacement ==
  step = 0 \/
  (LET changed == last.kind # "wake" /\ (last.owner.born = 0 \/ last.owner.key # last.key)
       lost == IF changed THEN {last.before.identity} \ {0} ELSE {}
       removed == IF changed THEN {last.owner.born} \ {0} ELSE {}
   IN /\ active = (IF changed THEN Root(last.key, step) ELSE last.owner)
      /\ ended = last.removed \cup removed /\ active.born \notin ended
      /\ retired = last.lost \cup lost /\ screen.identity \notin retired)

\* @ref LLP 0442#b8
WakeIsolation ==
  /\ (pending # 0 => Wakeable(active.key, pending) \in waiting)
  /\ IF last.kind = "wake" /\ last.source # last.requested
     THEN screen = last.before /\ active = last.owner /\ pending = last.requested
     ELSE pending = (IF last.kind \in {"urgent","transition"} THEN step ELSE 0)

ReplayAt(kind, key, origin, view, token) ==
  /\ Advance(kind, key, origin, token)
  /\ screen' = [view |-> view, identity |-> token]
  /\ ContractAgreement' /\ RetireReplacement' /\ WakeIsolation'
Replay(kind, key, view, token) ==
  ReplayAt(kind, key, IF kind = "wake" THEN pending ELSE step+1, view, token)

Next ==
  /\ step < MaxSteps
  /\ \/ \E kind \in {"ready","urgent","transition"}, key \in Keys :
           Advance(kind, key, step+1, step+1)
     \/ \E w \in waiting : Advance("wake", w.key, w.origin, step+1)

Spec == Init /\ [][Next]_vars
====
