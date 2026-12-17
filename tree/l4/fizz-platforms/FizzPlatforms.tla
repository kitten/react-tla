---- MODULE FizzPlatforms ----
EXTENDS Naturals, Sequences

VARIABLES platform, pipe, resume, step, prelude, retained, events, chunks, nonce, finished
vars == <<platform,pipe,resume,step,prelude,retained,events,chunks,nonce,finished>>

Init ==
  /\ platform \in {"node","browser","edge","bun"}
  /\ pipe \in (IF platform \in {"node","bun"} THEN BOOLEAN ELSE {FALSE})
  /\ resume \in BOOLEAN /\ step = 0 /\ prelude = <<>> /\ retained = FALSE
  /\ events = <<>> /\ chunks = <<>> /\ nonce = "" /\ finished = FALSE

Prepare ==
  /\ step = 0 /\ step' = 1
  /\ retained' = resume
  /\ prelude' = IF resume THEN <<"z-B:0","wait","clock">> ELSE <<>>
  /\ UNCHANGED <<platform,pipe,resume,events,chunks,nonce,finished>>

Deliver ==
  /\ step = 1 /\ step' = 2
  /\ events' = IF pipe THEN <<"shell","all">> ELSE <<"ready">>
  /\ chunks' = IF retained THEN <<"z-S:0","ok","z-B:0">>
               ELSE <<"preload","modulepreload","prefixed","inline","script","module">>
  /\ nonce' = IF resume THEN "xyz" ELSE "abc"
  /\ finished' = TRUE
  /\ UNCHANGED <<platform,pipe,resume,prelude,retained>>

Spec == Init /\ [][Prepare \/ Deliver]_vars
Opening == chunks = <<"preload","modulepreload","prefixed","inline","script","module">>
           /\ nonce = "abc" /\ ~retained /\ prelude = <<>> /\ finished
Continuation == retained /\ prelude = <<"z-B:0","wait","clock">>
                /\ chunks = <<"z-S:0","ok","z-B:0">> /\ nonce = "xyz" /\ finished

\* @ref LLP 0421#b1
PipeableOptions == step = 2 /\ pipe /\ ~resume => Opening /\ events = <<"shell","all">>
\* @ref LLP 0421#b2
ReadableOptions == step = 2 /\ ~pipe /\ ~resume => Opening /\ events = <<"ready">>
\* @ref LLP 0421#b3
WebResume == step = 2 /\ ~pipe /\ resume => Continuation /\ events = <<"ready">>
\* @ref LLP 0421#b4
PipeResume == step = 2 /\ pipe /\ resume => Continuation /\ events = <<"shell","all">>
====
