---- MODULE FizzStreamCaller ----
EXTENDS FizzStreamContract
VARIABLE pos
Regions == {"a","b"}
Word == <<Signal("pause"), Event("opening",Regions), Event("saved",Regions),
          Signal("continue"), Event("available",{"b"}), Event("content",{"b"}),
          Event("available",{"a"}), Event("content",{"a"}), Signal("end")>>
Begin == stream = Initial("prelude",Regions,{},TRUE) /\ actions = 0 /\ pos = 0
Advance ==
  /\ pos < Len(Word) /\ Offer(stream,Word[pos+1],stream')
  /\ pos' = pos+1 /\ UNCHANGED actions
CallerSpec == Begin /\ [][Advance]_<<stream,actions,pos>>

\* @ref LLP 0077#b3
Continuation ==
  /\ pos = 3 => stream.phase = "saved" /\ stream.outstanding = Regions
  /\ pos = 4 => stream.phase = "continuation" /\ stream.outstanding = Regions
                /\ stream.chunks = <<Event("opening",Regions)>>
  /\ pos = 6 => stream.outstanding = {"a"} /\ stream.shown = {"b"}
  /\ pos = Len(Word) => stream.phase = "closed" /\ stream.shown = Regions

\* @ref LLP 0077#b6
CallerProgress ==
  /\ Len(Word) = 9 /\ pos \in 0..9 /\ actions = 0
  /\ (ENABLED Advance) = (pos < 9)
  /\ ~ENABLED (Advance /\ ~(pos' = 1 + pos /\ Offer(stream, Word[pos+1], stream')))
  /\ stream.regions = {"a", "b"}
  /\ stream.paused = (pos \in {1, 2, 3})
  /\ stream.ready = (IF pos < 5 THEN {} ELSE IF pos < 7 THEN {"b"} ELSE Regions)
  /\ stream.phase = CASE pos < 3 -> "prelude"
                      [] pos = 3 -> "saved"
                      [] pos < 9 -> "continuation"
                      [] OTHER -> "closed"
  /\ LET chunks == <<Event("opening", Regions), Event("content", {"b"}), Event("content", {"a"})>>
     IN stream.chunks = SubSeq(chunks, 1, IF pos < 2 THEN 0 ELSE IF pos < 6 THEN 1 ELSE IF pos < 8 THEN 2 ELSE 3)
====
