---- MODULE TraceFlushCut ----
EXTENDS FlightFlushCut
CONSTANT Frames
VARIABLE idx
Frame == Frames[idx]
Start ==
  /\ idx \in DOMAIN Frames
  /\ snap = Frame.snap /\ q = Frame.remaining
  /\ seg = Frame.submitted /\ ff = Frame.stop
  /\ hostW = Frame.delivered /\ attached = Frame.attached
  /\ closed = Frame.closed /\ ended = TRUE /\ inFlush = FALSE
  /\ view = <<>> /\ pos = 7 /\ k = 0 /\ cap = TRUE
  /\ n = [m \in Qs |-> Bound(m)] /\ pairs = [m \in Qs |-> PairBound(m)]
  /\ needDrain = Frame.pressure /\ early = {}
Hold == UNCHANGED <<vars, idx>>

\* @ref LLP 0135#b8
ConcreteCut ==
  /\ FlushRefines /\ QueueFifo /\ PairAdjacent /\ CloseComplete
  /\ attached = (ff = NoFF)
  /\ closed = (attached /\ (\A m \in Qs : q[m] = <<>>))
  /\ Frame.pending = Total - Len(hostW)
  /\ IF Frame.resume
     THEN /\ idx > 1 /\ Frames[idx-1].pressure /\ ~Frames[idx-1].attached
          /\ Frames[idx-1].remaining = snap
          /\ hostW = Frames[idx-1].delivered \o seg
     ELSE hostW = seg
  /\ IF closed THEN TRUE
     ELSE idx < Len(Frames) /\ Frames[idx+1].resume

\* @ref LLP 0135#b8
WriterState ==
  LET samples == Frame.samples IN
  /\ \A j \in DOMAIN samples:
       LET s == samples[j] IN
       /\ s.offered = s.written + s.staged
       /\ s.capacity = (\A i \in 1..j : samples[i].accepted)
  /\ Frame.finalBytes = Frame.finalWritten
  /\ Frame.finalBytes = samples[Len(samples)].staged
  /\ Frame.pressure = (~samples[Len(samples)].capacity \/ ~Frame.finalAccepted)
====
