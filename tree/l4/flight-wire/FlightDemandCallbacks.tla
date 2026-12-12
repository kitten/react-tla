---- MODULE FlightDemandCallbacks ----
EXTENDS Integers, Sequences

CONSTANT Profile
ASSUME Profile \in {"zero", "mixed"}

VARIABLES pair, slot, frame, rows, eof, issued, cells, submission,
          reg, kind, grant, job, reads, host, policy, reserved,
          cut, front, phase, regs, waiting, calls, grants, native, jobEOF

D == INSTANCE FlightDemandRender
A == INSTANCE FlightIteratorCallbacks WITH Focus <- slot

app == <<front, phase, regs, waiting, calls, grants, native, jobEOF>>
render == <<pair, slot, frame, rows, eof, issued, cells, submission,
            reg, kind, grant, job, reads, host, policy, reserved>>
vars == <<render, app, cut>>

Init ==
  /\ D!Init /\ A!Init
  /\ cut \in {0, D!Want - 1, D!Want}

Request ==
  /\ IF eof THEN TRUE ELSE rows = 2 /\ issued < cut
  /\ D!Request /\ A!Issue

Slice ==
  /\ rows # 2 \/ (issued = cut /\ (cut # D!Want \/ D!Submitted))
  /\ D!Slice /\ rows' = rows + 1
  /\ IF rows >= 2 THEN A!Fill
     ELSE IF rows' = 2 THEN A!Root ELSE UNCHANGED app

End == D!EOF /\ A!End
Submit ==
  /\ (cut = D!Want \/ eof)
  /\ D!Submit /\ UNCHANGED app

First == A!First /\ UNCHANGED render
Marker == A!Marker /\ UNCHANGED render
Second == A!Second /\ UNCHANGED render
Subscribe == A!Subscribe /\ UNCHANGED render
Assimilate == A!Assimilate /\ UNCHANGED render
AppReaction == A!Reaction /\ UNCHANGED render

Register == D!Register /\ UNCHANGED app
ReactReaction == D!Reaction /\ UNCHANGED app
ReadPrimaries == D!ReadPrimaries /\ UNCHANGED app
Commit == D!Commit /\ UNCHANGED app

Fixed(Action) == Action /\ UNCHANGED cut
Next == Fixed(
  Request \/ Slice \/ End \/ Submit \/ Register \/ ReactReaction \/ ReadPrimaries \/ Commit
  \/ First \/ Marker \/ Second \/ Subscribe \/ Assimilate \/ AppReaction)

Spec == Init /\ [][Next]_vars
  /\ WF_vars(Fixed(Request)) /\ WF_vars(Fixed(Slice)) /\ WF_vars(Fixed(End)) /\ WF_vars(Fixed(Submit))
  /\ WF_vars(Fixed(ReactReaction)) /\ WF_vars(Fixed(ReadPrimaries)) /\ WF_vars(Fixed(Commit))
  /\ WF_vars(Fixed(First)) /\ WF_vars(Fixed(Marker)) /\ WF_vars(Fixed(Second))
  /\ WF_vars(Fixed(Subscribe)) /\ WF_vars(Fixed(Assimilate)) /\ WF_vars(Fixed(AppReaction))

\* @ref LLP 0289#b1
JointDelivery ==
  /\ A!Delivery /\ A!Order /\ D!RegistrationTransfer
  /\ front = (IF rows < 2 THEN -1 ELSE rows - 2)
  /\ A!WriteAt + 2 = D!Writer(slot)
  /\ (phase = "pending") = (issued >= slot /\ cells[slot] = D!Pending)
  /\ grants # <<>> => cells[slot] = D!Due(slot)

\* @ref LLP 0289#b2
CaptureAndReads ==
  /\ D!SubmissionOrder /\ D!CommitTransfer
  /\ rows > 2 /\ ~eof => issued = cut
  /\ D!Submitted => D!Capture = D!Want /\ (cut = D!Want \/ submission[2])

\* @ref LLP 0289#b2
StableCapture == [][D!Submitted => UNCHANGED submission]_vars

\* @ref LLP 0289#b2
JointCompletion == A!OwedCallbacks /\ D!OwedCommit

WitnessCut == -1

\* @ref LLP 0289#b2
ExcludeJointCompletionWitness ==
  ~(cut = WitnessCut /\ eof /\ issued = D!Want /\ host # <<>>
    /\ native = "done" /\ A!Ids = {0, 1, 2, 3, 5, 6})
====
