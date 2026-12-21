---- MODULE FizzStreamContract ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS Boundaries, MaxChunks, MaxActions
VARIABLES stream, actions

Initial(kind, regions, ready, openingReady) ==
  [ phase |-> kind, regions |-> regions, ready |-> ready,
    openingReady |-> openingReady, stopped |-> FALSE, paused |-> FALSE,
    pending |-> {}, abandoned |-> {}, shown |-> {}, outstanding |-> {}, chunks |-> <<>> ]

Event(kind, regions) == [kind |-> kind, regions |-> regions]
Signal(kind) == Event(kind, {})
WithChunk(s, e) == Append(s.chunks, e)
Writing(s) == s.phase \in {"live", "prelude", "continuation"}
Open(s) == Len(s.chunks) > 0
Payload(k) == k \in {"opening", "content", "handoff"}
External(k) == k \in {"available", "opening-ready", "pause", "continue", "abort"}

Allows(s, e) ==
  LET k == e.kind
      rs == e.regions
  IN CASE k = "available" -> Writing(s) /\ ~s.stopped /\ ~s.paused
                             /\ Cardinality(rs) = 1 /\ rs \subseteq s.regions \ s.ready
       [] k = "opening-ready" -> Writing(s) /\ ~s.stopped /\ ~s.openingReady /\ rs = {}
       [] k = "opening" -> s.phase \in {"live", "prelude"} /\ ~Open(s)
                           /\ s.openingReady /\ ~s.stopped
                           /\ rs \subseteq s.regions /\ s.regions \ rs \subseteq s.ready \ s.pending
       [] k = "content" -> Writing(s) /\ Cardinality(rs) = 1
                           /\ rs \subseteq s.outstanding \cap s.ready /\ rs \cap s.pending = {}
       \* At either stop the caller names available but still abortable work.
       [] k = "pause" -> s.phase = "prelude" /\ ~s.paused /\ rs \subseteq s.ready \ s.shown
       [] k = "saved" -> s.phase = "prelude" /\ s.paused /\ Open(s)
                         /\ rs = s.outstanding /\ rs # {} /\ rs \cap s.ready = s.pending
       [] k = "continue" -> s.phase = "saved" /\ rs \subseteq s.outstanding \ s.ready
       [] k = "abort" -> s.phase \in {"live", "continuation"}
                         /\ ~s.stopped /\ rs \subseteq s.ready \cap s.outstanding
                         /\ IF Open(s) THEN s.outstanding \ s.ready # {} \/ rs # {} ELSE ~s.openingReady
       [] k = "handoff" -> Writing(s) /\ s.stopped /\ Cardinality(rs) = 1
                           /\ rs \subseteq s.outstanding \cap s.abandoned
       [] k = "end" -> Writing(s) /\ Open(s) /\ s.outstanding = {} /\ rs = {}
       [] k = "failure" -> s.phase = "live" /\ s.stopped /\ ~Open(s) /\ rs = {}
       [] OTHER -> FALSE

Result(s,e) ==
  LET k == e.kind
      rs == e.regions
  IN CASE k = "available" -> [s EXCEPT !.ready = @ \cup rs]
       [] k = "opening-ready" -> [s EXCEPT !.openingReady = TRUE]
       [] k = "opening" -> [s EXCEPT !.chunks = WithChunk(s,e),
                             !.shown = s.regions \ rs, !.outstanding = rs]
       [] k = "content" -> [s EXCEPT !.chunks = WithChunk(s,e),
                             !.shown = @ \cup rs, !.outstanding = @ \ rs]
       [] k = "pause" -> [s EXCEPT !.paused = TRUE, !.pending = rs]
       [] k = "saved" -> [s EXCEPT !.phase = "saved"]
       [] k = "continue" -> [s EXCEPT !.phase = "continuation", !.paused = FALSE,
                              !.pending = {}, !.ready = @ \cup rs]
       [] k = "abort" -> [s EXCEPT !.stopped = TRUE, !.pending = rs,
                           !.abandoned = (s.regions \ s.ready) \cup rs]
       [] k = "handoff" -> [s EXCEPT !.chunks = WithChunk(s,e), !.outstanding = @ \ rs]
       [] k = "end" -> [s EXCEPT !.phase = "closed"]
       [] k = "failure" -> [s EXCEPT !.phase = "failed"]
       [] OTHER -> s

Offer(s,e,t) == Allows(s,e) /\ t = Result(s,e)

\* Only this standalone explorer spends the configured budgets.

Kinds == {"available", "opening-ready", "opening", "content", "pause",
          "saved", "continue", "abort", "handoff", "end", "failure"}
Init ==
  /\ \E kind \in {"live", "prelude"}, r \in SUBSET Boundaries, o \in BOOLEAN :
       stream = Initial(kind,Boundaries,r,o)
  /\ actions = 0
Next ==
  \E k \in Kinds, rs \in SUBSET Boundaries :
    /\ IF External(k) THEN actions < MaxActions /\ actions' = actions + 1
                        ELSE UNCHANGED actions
    /\ Payload(k) => Len(stream.chunks) < MaxChunks
    /\ Offer(stream,Event(k,rs),stream')
Spec == Init /\ [][Next]_<<stream,actions>>

Terminal(s) == s.phase \in {"closed", "failed"}
Successful(s) == s.phase = "closed" /\ ~s.stopped

\* @ref LLP 0077#b1 @invariant INV-HOST
Addressed ==
  LET cs == stream.chunks IN
  /\ Open(stream) => cs[1].kind = "opening"
  /\ \A i \in 2..Len(cs) :
       /\ cs[i].kind \in {"content","handoff"}
       /\ cs[i].regions \subseteq cs[1].regions
       /\ \A j \in 2..(i-1) : cs[i].regions \cap cs[j].regions = {}

\* @ref LLP 0077#b1 @invariant INV-HOST
AppendOnly == [][\A i \in 1..Len(stream.chunks) :
                   i <= Len(stream'.chunks) /\ stream'.chunks[i] = stream.chunks[i]]_stream

\* @ref LLP 0077#b2
AvailableContent == stream.shown \subseteq stream.ready

\* @ref LLP 0077#b2
ReadyOpening == Open(stream) => stream.openingReady

\* @ref LLP 0077#b3
SavedWork ==
  stream.phase = "saved" =>
    /\ stream.paused /\ Open(stream)
    /\ stream.outstanding # {} /\ stream.outstanding \cap stream.ready = stream.pending
    /\ \A k \in Kinds, rs \in SUBSET Boundaries :
         Allows(stream,Event(k,rs)) => k = "continue" /\ rs \subseteq stream.outstanding

\* @ref LLP 0077#b4
AbortDisposition ==
  /\ stream.abandoned \cap stream.shown = {}
  /\ stream.pending \cap stream.shown = {}
  /\ stream.stopped => stream.abandoned \cap stream.ready = stream.pending
  /\ stream.phase = "failed" => ~Open(stream) /\ stream.stopped
  /\ \A i \in 1..Len(stream.chunks) :
       stream.chunks[i].kind = "handoff" =>
         stream.stopped /\ stream.chunks[i].regions \subseteq stream.abandoned

\* @ref LLP 0077#b5
Completion ==
  /\ stream.phase = "closed" => Open(stream) /\ stream.outstanding = {}
  /\ Successful(stream) => stream.shown = stream.regions
  /\ Terminal(stream) =>
       \A k \in Kinds, rs \in SUBSET Boundaries : ~Allows(stream,Event(k,rs))
====
