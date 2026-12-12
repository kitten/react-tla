---------------------- MODULE FlightObservationService ----------------------
\* LLP 0141: normal service of registrations on one retained iterator cell
\* of the pinned production client. Every callback returns. The cell is
\* never halted or blocked. The proof for every finite program is LLP 0141
\* B8. These profiles are regressions at fixed sizes, not the proof.
EXTENDS Naturals, Sequences

CONSTANTS
  Out,     \* "ful" or "rej": the written outcome of the settling step
  Form,    \* "text": settled at the step; "model": a recipe for the outcome
  InitOK,  \* on-demand initialization of the recipe succeeds
  Enabled  \* the registrations that the program may make

\* Fixed registrations. Path "D" is a direct then; path "N" is native
\* promise assimilation, whose resolve functions are both present. A
\* registration with a parent is made by the parent's callback, after
\* await for path N.
Regs == 1 .. 8
Path == [r \in Regs |-> IF r \in {5, 7} THEN "N" ELSE "D"]
HasF == [r \in Regs |-> r \in {1, 2, 5, 6, 7, 8}]
HasG == [r \in Regs |-> r \in {1, 3, 5, 6, 7, 8}]
Parent == [r \in Regs |-> CASE r \in {6, 7} -> 1 [] r = 8 -> 5 [] OTHER -> 0]

ASSUME Out \in {"ful", "rej"} /\ Form \in {"text", "model"}
ASSUME InitOK \in BOOLEAN /\ Enabled \subseteq Regs

\* The outcome that the cell takes once it is settled.
Final == IF Out = "ful" /\ (Form = "text" \/ InitOK) THEN "ful" ELSE "rej"

VARIABLES
  st,    \* "Pend", "Recipe" (retained model), "Ful" or "Rej"
  resL,  \* resolve list on the cell
  rejL,  \* reject list on the cell
  wq,    \* rest of the list that the current settling step calls
  wv,    \* outcome that the current settling step calls with
  reg,   \* registrations made
  jobs,  \* FIFO host promise jobs <<kind, r>>
  calls, \* calls of a kept function of r, capped at 2
  np,    \* state of the native promise of a path-N registration
  note,  \* notifications of r, capped at 2
  seen   \* outcome that the notification of r carried
vars == <<st, resL, rejL, wq, wv, reg, jobs, calls, np, note, seen>>

Cap(n) == IF n < 2 THEN n + 1 ELSE 2
Settled == st \in {"Ful", "Rej"}

Init ==
  /\ st = "Pend" /\ resL = <<>> /\ rejL = <<>> /\ wq = <<>> /\ wv = Out
  /\ reg = [r \in Regs |-> FALSE] /\ jobs = <<>>
  /\ calls = [r \in Regs |-> 0] /\ np = [r \in Regs |-> "none"]
  /\ note = [r \in Regs |-> 0] /\ seen = [r \in Regs |-> "none"]

\* A kept function of r is called with outcome v; q is the job queue. For
\* path D it is the notification. For path N it is a resolve function, and
\* the first one enqueues the job that runs the code after await.
Deliver(r, v, q) ==
  /\ calls' = [calls EXCEPT ![r] = Cap(@)]
  /\ IF Path[r] = "D"
       THEN /\ note' = [note EXCEPT ![r] = Cap(@)]
            /\ seen' = [seen EXCEPT ![r] = v]
            /\ UNCHANGED np /\ jobs' = q
       ELSE /\ np' = [np EXCEPT ![r] = IF @ = "none" THEN v ELSE @]
            /\ jobs' = IF np[r] = "none" THEN Append(q, <<"J2", r>>) ELSE q
            /\ UNCHANGED <<note, seen>>

\* State after the on-demand initialization of then.
Now == IF st = "Recipe" THEN IF InitOK THEN "Ful" ELSE "Rej" ELSE st

\* A path-D registration of the functions of r, or the job J1 of path N
\* with both resolve functions. It acts on the state when it runs.
ThenD(r, f, g, q) ==
  /\ st' = Now
  /\ UNCHANGED <<wq, wv>>
  /\ CASE Now = "Ful" /\ f -> Deliver(r, "ful", q) /\ UNCHANGED <<resL, rejL>>
       [] Now = "Rej" /\ g -> Deliver(r, "rej", q) /\ UNCHANGED <<resL, rejL>>
       [] Now = "Pend" ->
            /\ resL' = IF f THEN Append(resL, r) ELSE resL
            /\ rejL' = IF g THEN Append(rejL, r) ELSE rejL
            /\ jobs' = q /\ UNCHANGED <<calls, np, note, seen>>
       [] OTHER -> jobs' = q /\ UNCHANGED <<resL, rejL, calls, np, note, seen>>

Called(p) == note[p] > 0

\* Demand: the program or a returning callback makes a registration.
Register(r) ==
  /\ r \in Enabled /\ ~reg[r]
  /\ IF Parent[r] = 0 THEN TRUE ELSE Called(Parent[r])
  /\ reg' = [reg EXCEPT ![r] = TRUE]
  /\ IF Path[r] = "D"
       THEN ThenD(r, HasF[r], HasG[r], jobs)
       ELSE /\ jobs' = Append(jobs, <<"J1", r>>)
            /\ UNCHANGED <<st, resL, rejL, wq, wv, calls, np, note, seen>>

\* The settling step writes the state, takes one list and drops the
\* other. A recipe with no resolve list is retained, not initialized.
Fill ==
  /\ st = "Pend"
  /\ resL' = <<>> /\ rejL' = <<>> /\ UNCHANGED <<reg, jobs, calls, np, note, seen>>
  /\ CASE Out = "rej" -> st' = "Rej" /\ wq' = rejL /\ wv' = "rej"
       [] Form = "text" -> st' = "Ful" /\ wq' = resL /\ wv' = "ful"
       [] resL = <<>> -> st' = "Recipe" /\ wq' = <<>> /\ wv' = wv
       [] OTHER -> /\ st' = IF InitOK THEN "Ful" ELSE "Rej"
                   /\ wq' = IF InitOK THEN resL ELSE rejL
                   /\ wv' = Final

\* The step calls the next function of its list. The callback returns.
Call ==
  /\ wq # <<>>
  /\ wq' = Tail(wq)
  /\ Deliver(Head(wq), wv, jobs)
  /\ UNCHANGED <<st, resL, rejL, wv, reg>>

\* The host runs the oldest promise job.
RunJob ==
  /\ jobs # <<>>
  /\ UNCHANGED reg
  /\ LET j == Head(jobs) IN
     IF j[1] = "J1"
       THEN ThenD(j[2], TRUE, TRUE, Tail(jobs))
       ELSE /\ jobs' = Tail(jobs)
            /\ note' = [note EXCEPT ![j[2]] = Cap(@)]
            /\ seen' = [seen EXCEPT ![j[2]] = np[j[2]]]
            /\ UNCHANGED <<st, resL, rejL, wq, wv, calls, np>>

Next == Fill \/ Call \/ RunJob \/ \E r \in Regs : Register(r)
Spec == Init /\ [][Next]_vars

\* S1 settling service, the callbacks that return and H3 job service.
\* Registration is demand and has no fairness.
FairSpec == Spec /\ WF_vars(Fill) /\ WF_vars(Call) /\ WF_vars(RunJob)

\* A matching kept function exists for the outcome of the cell.
Matching(r) ==
  \/ Path[r] = "N"
  \/ Final = "ful" /\ HasF[r]
  \/ Final = "rej" /\ HasG[r]

\* @ref LLP 0141#b8
AtMostOnce == \A r \in Regs : calls[r] <= 1 /\ note[r] <= 1

\* A notification carries the outcome of the cell, to a present function
\* that matches it.
\* @ref LLP 0141#b3
OutcomeOnly ==
  \A r \in Regs :
    /\ seen[r] \in {"none", Final}
    /\ Path[r] = "D" /\ note[r] > 0 =>
         \/ seen[r] = "ful" /\ HasF[r]
         \/ seen[r] = "rej" /\ HasG[r]

\* No function is called for a direct registration with no matching
\* present function.
\* @ref LLP 0141#b3
AbsentSilent == \A r \in Regs : Path[r] = "D" /\ ~Matching(r) => calls[r] = 0

\* A retained recipe is not an outcome: nothing has been notified.
\* @ref LLP 0141#b4
RecipeNotOutcome == st = "Recipe" => \A r \in Regs : calls[r] = 0 /\ seen[r] = "none"

\* A settled state and an observed outcome do not change.
\* @ref LLP 0141#b4
Stable ==
  [][ /\ Settled => st' = st
      /\ \A r \in Regs : seen[r] # "none" => seen'[r] = seen[r] ]_vars

\* @ref LLP 0141#b7
NativeContinuation ==
  [][\A r \in Regs :
       (Path[r] = "N" /\ note'[r] # note[r]) =>
         IF jobs = <<>> THEN FALSE
         ELSE /\ Head(jobs) = <<"J2", r>>
              /\ jobs' = Tail(jobs)
              /\ np[r] = Final
              /\ UNCHANGED <<calls, np>>]_vars

\* Under the fairness of FairSpec, every registration with a matching
\* function is notified exactly once with the outcome of the cell.
\* @ref LLP 0141#b8
ExactlyOnce ==
  \A r \in Enabled :
    (reg[r] /\ Matching(r)) ~> (note[r] = 1 /\ seen[r] = Final)
=============================================================================
