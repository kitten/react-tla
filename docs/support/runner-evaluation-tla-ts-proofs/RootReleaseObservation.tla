---- MODULE RootReleaseObservation ----
EXTENDS RootAsyncValue

\* The live release test uses Kcs, not cs. During a client operation
\* KC selects the entry snapshot, which need not agree with the object
\* in VA. Sample with both clients idle so the live mapping reads VA's
\* objects. This is not the product's parse-phase Ready predicate.
ReleasedSample ==
  /\ bdpc = "idle" /\ sdpc = "idle"
  /\ B!Kcs[B!Root] = "init" /\ Sm!Kcs[Sm!Root] = "init"

RenDec(x) == IF x.k = "sym" THEN [x EXCEPT !.c = vr[x.c]] ELSE x

KeptObservation ==
  /\ SlotsInRange
  /\ \A k \in kept :
       Sm!DecS(F(pos[k])) = RenDec(B!DecS(F(k)))

\* DecS is the live per-slot operator used to construct AbsJ.dec.
\* Observation agreement modulo the registry-key renaming, not a
\* claim that the observed tags are symbols or that keys are ordinals.
THEOREM ReleaseObservation ==
  ASSUME SlotsInRange, VA, ReleasedSample
  PROVE KeptObservation
<1>. SUFFICES ASSUME NEW k \in kept
     PROVE Sm!DecS(F(pos[k])) = RenDec(B!DecS(F(k)))
  BY DEF KeptObservation
<1>3. /\ B!DecS(F(k)) = B!DecOf(bobj[F(k)])
      /\ Sm!DecS(F(pos[k])) = Sm!DecOf(sobj[F(pos[k])])
  BY DEF ReleasedSample, B!DecS, Sm!DecS, B!Kobj, Sm!Kobj, B!KC, Sm!KC
<1>4. sobj[F(pos[k])] = Ren(bobj[F(k)]) BY DEF VA
<1>5. B!A!NoA = Sm!A!NoA /\ B!A!Unread = Sm!A!Unread
  BY DEF B!A!NoA, Sm!A!NoA, B!A!Unread, Sm!A!Unread, B!A!Dec, Sm!A!Dec
<1>6. CASE bobj[F(k)].k = "sym"
  BY <1>3, <1>4, <1>5, <1>6 DEF Ren, RenDec, B!DecOf, Sm!DecOf, B!A!Dec, Sm!A!Dec
<1>7. CASE bobj[F(k)].k \in {"text", "null"}
  BY <1>3, <1>4, <1>5, <1>7 DEF Ren, RenDec, B!DecOf, Sm!DecOf, B!A!Dec, Sm!A!Dec
<1>8. CASE bobj[F(k)].k \notin {"sym", "text", "null"}
  <2>1. RenDec(B!A!Unread) = B!A!Unread
    BY DEF RenDec, B!A!Unread, B!A!Dec
  <2>. QED BY <1>3, <1>4, <1>5, <1>8, <2>1 DEF Ren, B!DecOf, Sm!DecOf
<1>. QED BY <1>6, <1>7, <1>8
====
