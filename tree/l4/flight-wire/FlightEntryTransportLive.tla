------------------------ MODULE FlightEntryTransportLive ------------------------
\* LLP 0176 B7: the premise of the read order proof on the live transport of
\* FlightIteratorHintsFlush. Each live step is a transport step of
\* FlightEntryTransport, with the running flush's chunks sub and the count of
\* the regular entries submitted so far. A pass covers only the finite
\* profiles.
EXTENDS FlightIteratorHintsFlush

TR == INSTANCE FlightEntryTransport
NSub == Len(RIds(wire \o sub))

(* The submitted chunks are framed, hold the regular entries 1 .. NSub, and
   the client has read the entries 1 .. Len(dec) of wire.
   @ref LLP 0176#b7 *)
Transport == TR!TOK(sub, NSub)

(* Each live step is a client read, one hint chunk or the next regular
   entry submitted, the hand-over of sub to wire, or none of them.
   @ref LLP 0176#b7 *)
TransportSteps == [][TR!TStep(sub, sub', NSub, NSub')]_vars
\* Standalone witness: a pressure cut is ready to append a regular entry
\* while a prior handoff still has unread chunks. The negated predicate
\* intentionally fails as a reachability check, outside the safety suites.
NoPressureHandoffWithUnreadPrefix ==
  ~(fl = "end" /\ ~dest /\ rd < Len(wire) /\ RIds(sub) # <<>>)

=============================================================================
