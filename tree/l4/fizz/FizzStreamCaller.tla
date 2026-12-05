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
CallerProgress == pos < Len(Word) => ENABLED Advance
====
