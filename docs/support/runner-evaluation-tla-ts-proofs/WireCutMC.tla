---- MODULE WireCutMC ----
EXTENDS FlightScalarRunWake

\* Reachability probes on one live H run, each expected to be violated.
\* Last(q) is the latest wire entry; KeyOfW its import key.
Last(q) == q[Len(q)]
KeyOfW(e) == e.json[1][2][2]
\* The K4Cut shape: an import write reported backpressure and an import of
\* another key is still queued. With that key kept and the written key
\* removed, the step is K4Cut.
NoK4Cut ==
  ~(/\ ph = "reg" /\ ~ncap /\ imp # <<>> /\ wire # <<>>
    /\ Last(wire).tag = "imp"
    /\ \E k \in DOMAIN imp : imp[k].ref[2] # KeyOfW(Last(wire)))
\* The cut point of K4MustCut: R follows that write in the same flush.
NoCutWrite ==
  ~(/\ ph = "end" /\ ~ncap /\ imp # <<>> /\ Len(wire) >= 2
    /\ Last(wire).tag = "reg" /\ wire[Len(wire) - 1].tag = "imp"
    /\ \E k \in DOMAIN imp : imp[k].ref[2] # KeyOfW(wire[Len(wire) - 1]))
====
