---- MODULE FlightDemandRender ----
EXTENDS Naturals, Sequences

CONSTANT Profile

RenderOptions == [profile |-> Profile, earlyOrdinal |-> 0]
RenderProfile == RenderOptions.profile
ReturnProfiles == {"scalar", "record", "text"}
RecordReturnProfiles == {"b18-scalar", "b18-record-inline", "b18-record-long", "b18-text"}
Records == RenderProfile \in {"one-record", "adjacent-records", "record-text"}
Long == RenderProfile \in {"long-one", "long-distinct", "long-equal"}
ASSUME Records \/ Long \/ RenderProfile \in ({"zero", "mixed", "hint"} \cup ReturnProfiles \cup RecordReturnProfiles)

\* Only record yields use this instance. Return profiles require a terminal focus.
R == INSTANCE FlightIteratorCallbacks WITH
  Profile <- IF Records THEN RenderProfile ELSE "mixed", Focus <- 1,
  front <- 0, issued <- 0, eof <- FALSE, phase <- "absent",
  regs <- <<>>, waiting <- <<>>, calls <- <<>>, grants <- <<>>,
  native <- "idle", jobEOF <- FALSE
ASSUME R!ValidFocus

H == INSTANCE FlightHintDemand WITH NReg <- 4, EmptyRows <- {3},
  NHint <- 1, RLen <- 2, HLen <- 1, Want <- 3, Fault <- "none",
  logs <- <<>>, cursor <- 0, recv <- <<>>, issued <- 0, result <- <<>>, eof <- FALSE
S == INSTANCE FlightSingleShot WITH
  Profile <- IF RenderProfile = "zero" THEN "zero" ELSE "mixed",
  Fault <- "none", offset <- 0, parser <- <<>>, events <- <<>>, buffer <- <<>>,
  read <- 0, issued <- 0, results <- <<>>, eof <- FALSE

Hint == RenderProfile = "hint"
FieldCount == IF RenderProfile = "long-one" THEN 1 ELSE 2
L == INSTANCE FlightLongFieldsReturn WITH
  RetP <- FieldCount, Equal <- (RenderProfile = "long-equal"), Fault <- "none",
  received <- 0, hint <- FALSE, defs <- <<>>, writer <- <<>>,
  initialized <- <<>>, issued <- 0, results <- <<>>, eof <- FALSE

Definitions(n) == [d \in 3..(2 + FieldCount) |->
  IF n >= d + 1 /\ L!Rows!EntryRow(d + 1).k = "T" /\ L!Rows!EntryRow(d + 1).id = d
  THEN L!SourceText(d - 2) ELSE "none"]
WriterEntry == L!Rows!EntryRow(L!Rows!Writer)
CloseEntry == L!Rows!EntryRow(L!Rows!Done)
Recipe(n) == IF n >= L!Rows!Writer /\ WriterEntry.k = "W"
             THEN L!WriterRecipe ELSE <<>>
RecordYield == RenderProfile \in RecordReturnProfiles
Outlined == RenderProfile \in ReturnProfiles \/ RecordYield
T == INSTANCE FlightTextYieldSlices WITH
  profile <- IF RenderProfile = "record" THEN "record-inline" ELSE RenderProfile,
  pub <- 1, pos <- 0, parser <- <<>>, coalesced <- FALSE
B18 == INSTANCE FlightRecordYieldSlices WITH
  profile <- CASE RenderProfile = "b18-scalar" -> "scalar"
              [] RenderProfile = "b18-record-inline" -> "record-inline"
              [] RenderProfile = "b18-record-long" -> "record-long"
              [] OTHER -> "text",
  pub <- 1, pos <- 0, parser <- <<>>, coalesced <- FALSE
ReturnRows == SelectSeq(IF RecordYield THEN B18!Expected ELSE T!Expected,
                        LAMBDA row : row[2] # 72)
Terminal == IF RecordYield THEN 2 ELSE 3
Surplus == Terminal + 1
Last == CASE Outlined -> Len(ReturnRows)
          [] Records -> 2 + R!CloseAt [] Long -> L!Rows!Done [] Hint -> 4
          [] OTHER -> S!Last
Want == CASE Outlined -> Terminal + 2 [] Records -> R!Want [] Hint \/ Long -> 3 [] OTHER -> S!Want
Sites == 1..Want
ReturnDue(i) ==
  CASE RecordYield /\ i = 1 -> <<"record", FALSE, "outlined-leaf">>
    [] i = 1 -> <<"text", FALSE, "wide-yield">>
    [] i = Terminal -> <<"outlined", TRUE, RenderProfile>>
    [] i = 2 -> <<"text", FALSE, "">>
    [] OTHER -> <<"undefined", TRUE>>
Due(i) == CASE Outlined -> ReturnDue(i) [] Records -> IF i < R!Terminal THEN <<"yield", R!Items[i]>> ELSE <<"done", FALSE>> [] Long -> L!Answer(i, Last, L!Expected) [] Hint -> H!Due(i) [] OTHER -> S!Due(i)
Pending == <<"pending", FALSE>>
Uncalled == <<"uncalled", FALSE>>

\* Keep nonempty regular dispatch groups. Empty callbacks have no
\* renderer or demand effect under the inert-dispatcher premises.
Groups(log) == SelectSeq(log, LAMBDA rows : rows # <<>>)
Pair(p, cuts) ==
  LET logs == H!PairLogs(p, cuts)
  IN <<Groups(logs["hinted"]), Groups(logs["base"])>>
F == INSTANCE FlightHintResplit WITH NReg <- 4, EmptyRows <- {3},
  NHint <- 1, RLen <- 2, HLen <- 1, pl <- <<>>, si <- <<>>, w <- <<>>
Pairs == {Pair(p, cuts) : p \in F!Placements, cuts \in F!CutChoices}

VARIABLES pair, slot, frame, rows, eof, issued, cells, submission,
          reg, kind, grant, job, reads, host, policy, reserved
vars == <<pair, slot, frame, rows, eof, issued, cells, submission,
          reg, kind, grant, job, reads, host, policy, reserved>>

Capture == IF policy = "root-prefix" THEN Want - 1 ELSE Want
Submitted == submission # <<>>
RECURSIVE Ordinals(_)
Ordinals(n) == IF n = 0 THEN <<>> ELSE Append(Ordinals(n - 1), n)
Captured == 1..Capture

Init ==
  /\ pair \in (IF Hint THEN Pairs ELSE {<<<<>>, <<>>>>})
  /\ policy \in (IF Outlined THEN {"root", "root-prefix", "host"} ELSE {"host"})
  /\ reserved = {}
  /\ slot \in Captured
  /\ frame = 0 /\ rows = 0 /\ eof = FALSE /\ issued = 0
  /\ cells = [i \in Sites |-> Uncalled]
  /\ submission = <<>>
  /\ reg = "none" /\ kind = "none" /\ grant = Uncalled /\ job = FALSE
  /\ reads = <<>> /\ host = <<>>

DefinitionRows ==
  CASE RenderProfile = "adjacent-records" -> <<<<3, 4>>, <<6>>>>
    [] RenderProfile = "one-record" -> <<<<3>>>>
    [] RenderProfile = "record-text" -> <<<<3>>, <<>>>>
    [] OTHER -> <<>>
Writer(i) ==
  IF Outlined THEN (IF i < Terminal THEN (IF RecordYield THEN 4 ELSE i + 2) ELSE Last)
  ELSE IF Long /\ i > 1 THEN Last
  ELSE IF Records THEN
    IF i = 1 THEN (IF RenderProfile = "adjacent-records" THEN 5 ELSE 4)
    ELSE IF i < R!Terminal THEN R!CloseAt + 1 ELSE Last
  ELSE IF i + 2 < Last THEN i + 2 ELSE Last
Answer(n, i) ==
  IF n < Writer(i) /\ i # RenderOptions.earlyOrdinal THEN Pending
  ELSE IF Long /\ i = 2
       THEN L!Answer(i, n, L!Decode(Recipe(n), Definitions(n)))
       ELSE Due(i)

Slice ==
  /\ rows < Last
  /\ policy = "host" \/ rows # 2 \/ Submitted
  /\ frame' = frame + 1
  /\ IF Hint THEN rows' = rows + Len(pair[1][frame'])
             ELSE rows' \in (rows + 1)..(IF policy # "host" /\ rows < 2 THEN 2 ELSE Last)
  /\ cells' = [i \in Sites |->
       IF cells[i] = Pending THEN Answer(rows', i) ELSE cells[i]]
  /\ IF reg = "waiting" /\ cells'[slot] # Pending
     THEN /\ reg' = "granted" /\ grant' = cells'[slot]
     ELSE UNCHANGED <<reg, grant>>
  /\ UNCHANGED <<pair, policy, reserved, slot, eof, issued, submission, kind, job, reads, host>>

Request ==
  /\ rows >= 2 /\ issued < Want
  /\ policy = "host" \/ (rows = 2 /\ issued < Capture) \/
       (policy = "root-prefix" /\ eof /\ issued = Capture)
  /\ issued' = issued + 1
  /\ reserved' = IF Outlined /\ issued' >= Surplus /\ rows < Last
                  THEN reserved \cup {issued'} ELSE reserved
  /\ cells' = [cells EXCEPT ![issued'] = Answer(rows, issued')]
  /\ UNCHANGED <<pair, policy, slot, frame, rows, eof, submission, reg, kind, grant, job, reads, host>>

EOF ==
  /\ rows = Last /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, issued, cells, submission, reg, kind, grant, job, reads, host>>

Submit ==
  /\ issued = Capture /\ ~Submitted
  /\ submission' = <<rows, eof, Ordinals(issued)>>
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, eof, issued, cells, reg, kind, grant, job, reads, host>>

\* Follow one arbitrary actual B3 registration at one arbitrary ordinal.
\* A ready recipe can grant inside then; a fulfilled direct use has no
\* registration. Other inert registrations are projected out.
Register ==
  /\ Submitted /\ reg = "none"
  /\ kind' \in {"noop", "onResolution", "settle"}
  /\ IF cells[slot] = Pending
     THEN /\ reg' = "waiting" /\ grant' = Uncalled
     ELSE /\ reg' = "granted" /\ grant' = cells[slot]
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, eof, issued, cells, submission, job, reads, host>>

Reaction ==
  /\ kind = "settle" /\ reg = "granted" /\ ~job
  /\ job' = TRUE
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, eof, issued, cells, submission, reg, kind, grant, reads, host>>

ReadPrimaries ==
  /\ Submitted /\ reads = <<>>
  /\ \A i \in Captured : cells[i] # Pending
  /\ reads' = [i \in Captured |-> cells[submission[3][i]]]
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, eof, issued, cells, submission, reg, kind, grant, job, host>>

View(values) == <<"main", [i \in Captured |-> <<"p", values[i]>>]>>

Commit ==
  /\ reads # <<>> /\ host = <<>>
  /\ host' = View(reads)
  /\ UNCHANGED <<pair, policy, reserved, slot, frame, rows, eof, issued, cells, submission, reg, kind, grant, job, reads>>

Next == Slice \/ Request \/ EOF \/ Submit \/ Register \/ Reaction \/ ReadPrimaries \/ Commit
Spec == Init /\ [][Next]_vars
        /\ WF_vars(Slice) /\ WF_vars(Request) /\ WF_vars(EOF) /\ WF_vars(Submit)
        /\ WF_vars(Reaction) /\ WF_vars(ReadPrimaries) /\ WF_vars(Commit)

\* @ref LLP 0254#b1
DispatchTransfer ==
  Hint =>
    /\ pair[1] = pair[2]
    /\ F!Flat(pair[1]) = <<1, 2, 3, 4>>
    /\ rows = Len(F!Flat(SubSeq(pair[1], 1, frame)))

\* @ref LLP 0149#b14 @invariant INV-LONGRENDERREADY
LongFieldReadiness ==
  Long =>
    /\ \A d \in 3..(2 + FieldCount) :
         Definitions(rows)[d] = IF rows >= d + 1 THEN L!SourceText(d - 2) ELSE "none"
    /\ (Recipe(rows) # <<>>) = (rows >= L!Rows!Writer)
    /\ rows >= L!Rows!Writer => L!Decode(Recipe(rows), Definitions(rows)) = L!Expected
    /\ L!Rows!Writer < Last
    /\ WriterEntry.id = 2 /\ WriterEntry.refs = 3..(2 + FieldCount)
    /\ CloseEntry.k = "C" /\ CloseEntry.id = 1 /\ CloseEntry.refs = {WriterEntry.id}
    /\ rows < Last => /\ cells[2] \in {Pending, Uncalled}
                       /\ cells[3] \in {Pending, Uncalled}

\* @ref LLP 0254#b2
RegistrationTransfer ==
  /\ \A i \in Sites :
       cells[i] = IF i <= issued THEN Answer(rows, i) ELSE Uncalled
  /\ Submitted => issued >= Capture
  /\ reg = "waiting" => Submitted /\ cells[slot] = Pending /\ grant = Uncalled
  /\ reg = "granted" => Submitted /\ grant = cells[slot] /\ grant = Due(slot)
  /\ job => kind = "settle" /\ reg = "granted"

\* @ref LLP 0254#b2
StableDelivery ==
  [][(reg = "granted" => UNCHANGED <<reg, grant>>) /\
     (\A i \in Sites : cells[i] = Due(i) => cells'[i] = cells[i])]_vars

\* @ref LLP 0254#b3
CommitTransfer ==
  /\ reads # <<>> => Submitted /\ reads = [i \in Captured |-> Due(i)]
  /\ host # <<>> => host = View([i \in Captured |-> Due(i)])

\* @ref LLP 0254#b3
OwedCommit == <>(eof /\ issued = Want /\ host # <<>>)
              /\ (reg = "waiting" ~> reg = "granted")
              /\ ((kind = "settle" /\ reg = "granted") ~> job)
\* @ref LLP 0267#b1 @invariant INV-DEMANDRENDERRECORD
RecordReadiness ==
  Records =>
    /\ \A i \in 1..Len(DefinitionRows) :
         /\ \A d \in 1..Len(DefinitionRows[i]) : DefinitionRows[i][d] < Writer(i)
         /\ cells[i] = Due(i) => rows >= Writer(i)
    /\ reg = "granted" => rows >= Writer(slot)

\* @ref LLP 0269#b2
ReturnRoutes ==
  Outlined =>
    /\ IF RecordYield
       THEN /\ ReturnRows[3][1] = 2 /\ ReturnRows[3][2] = 84
            /\ ReturnRows[4][1] = 1 /\ ReturnRows[4][2] = 0
            /\ (B18!HasDef => ReturnRows[Last - 2][1] = 4 /\ ReturnRows[Last - 2][2] = 84)
       ELSE /\ ReturnRows[4][4] = T!EmptyEnd + 1
            /\ (RenderProfile = "text" => ReturnRows[Last - 2][1] = 3)
    /\ ReturnRows[Last - 1][1] = (IF RecordYield THEN 3 ELSE 2)
    /\ ReturnRows[Last][1] = 1 /\ ReturnRows[Last][2] = 67
    /\ reserved \subseteq Surplus..issued
    /\ rows < Last => reserved = Surplus..issued
    /\ policy # "host" => reserved = Surplus..(IF issued < Capture THEN issued ELSE Capture)
    /\ rows < Last => \A i \in Terminal..issued : cells[i] = Pending

\* @ref LLP 0269#b4
SubmissionOrder ==
  Submitted =>
    /\ submission[3] = Ordinals(Capture)
    /\ submission[1] <= rows
    /\ submission[2] => eof

\* @ref LLP 0269#b4
StableSubmission == [][Submitted => UNCHANGED submission]_vars

WitnessMixed == FALSE

\* @ref LLP 0269#b4
ExcludeMixedSubmission ==
  WitnessMixed => ~(Outlined /\ policy = "host" /\ Submitted /\ reserved = {Surplus}
    /\ submission[2] /\ host # <<>>)

====
