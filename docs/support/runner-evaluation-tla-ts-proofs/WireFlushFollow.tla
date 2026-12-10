---- MODULE WireFlushFollow ----
EXTENDS WireCut

\* A kept import write before the root write. This step lemma needs no
\* root-value premise and does not establish arrival in the same flush.
\* PhL is sufficient, but only its phase, caller and fd conjuncts are
\* needed: job is framed by FlushImp, not tested. Local fd, not dest,
\* is the destination guard. There is no wire-length/capacity guard.
SImportPhase == scpc = "idle" /\ sph = "imp" /\ sfd
SImportReady == SImportPhase /\ simp # <<>>

USE Inst

THEOREM KeptImportHead ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \in KK
  PROVE  /\ simp # <<>>
         /\ Head(simp).ref = Head(bimp).ref
         /\ Head(simp).id = sg[Head(bimp).id]
BY SqIs, WP!WRHeadK DEF Ty, WRelP

\* Exact state-only admission for the desired result (guards, not a
\* proof of ENABLED). FALSE is available even with a false latch.
THEOREM KeptImportReady ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \in KK
  PROVE  /\ (SImportReady /\ FALSE \in Sm!Results) <=> SImportPhase
         /\ (SImportReady /\ TRUE \in Sm!Results) <=> (SImportPhase /\ sncap)
BY KeptImportHead DEF SImportReady, Sm!Results

\* ImportFlushLatch!LiveImportCapacity proves the latch on a single live
\* run. This theorem takes the follower's latch as a premise and does
\* not establish its phase arrival.
THEOREM KeptImportAdmission ==
  ASSUME Ty, WRelP, B!FlushImp, Head(bimp).ref[2] \in KK,
         SImportPhase, sph = "imp" => sncap = TRUE
  PROVE  SImportReady /\ bncap' \in Sm!Results
<1>1. SImportReady /\ FALSE \in Sm!Results /\ TRUE \in Sm!Results
  BY B!FlushImpQ, KeptImportReady DEF SImportPhase
<1>2. bncap' \in BOOLEAN BY DEF B!FlushImp, B!Results
<1>. QED BY <1>1, <1>2

THEOREM SynchronizedImportPhase ==
  ASSUME PhL, B!FlushImp
  PROVE  SImportPhase /\ sjob = bjob
BY DEF PhL, B!FlushImp, SImportPhase

\* The actual action cannot match with the same result if the follower
\* has not arrived in the import phase (including idle caller and fd),
\* or if the driver continues but the follower's latch is false.
THEOREM ImportResultNecessary ==
  ASSUME Sm!FlushImp, sncap' = bncap'
  PROVE  SImportReady /\ bncap' \in Sm!Results
BY DEF Sm!FlushImp, SImportReady, SImportPhase

\* A legal same-result pair preserves transport and the producer phase.
\* The FALSE pair takes both runs to reg with matching kept skip IDs.
THEOREM KeptImportPair ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushImp, Sm!FlushImp,
         Head(bimp).ref[2] \in KK, sncap' = bncap'
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ sph' = bph'
         /\ PhL => PhL'
         /\ bncap' = FALSE => sskip' = {sg[x] : x \in bskip' \cap KI}
<1>1. bph' = IF bncap' THEN "imp" ELSE "reg" BY DEF B!FlushImp
<1>2. sph' = IF sncap' THEN "imp" ELSE "reg" BY DEF Sm!FlushImp
<1>3. PhL => PhL' BY <1>1, <1>2 DEF PhL, B!FlushImp, Sm!FlushImp
<1>. QED BY <1>1, <1>2, <1>3, FlushImpKept

====
