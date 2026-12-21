---- MODULE FlightDemandCallbacks ----
EXTENDS Integers, Sequences

CONSTANT Profile
ASSUME Profile \in {"zero", "mixed"}

VARIABLES pair, slot, frame, rows, eof, issued, cells, submission,
          reg, kind, grant, job, reads, host, policy, reserved,
          cut, front, phase, regs, waiting, calls, grants, native, jobEOF

D == INSTANCE FlightDemandRender
\* Focus occurs in a constant-level assumption. Bind the selected ordinal
\* inside each step. The renderer preserves slot throughout the behavior.
A(i) == INSTANCE FlightIteratorCallbacks WITH Focus <- i

app == <<front, phase, regs, waiting, calls, grants, native, jobEOF>>
render == <<pair, slot, frame, rows, eof, issued, cells, submission,
            reg, kind, grant, job, reads, host, policy, reserved>>
vars == <<render, app, cut>>

Init ==
  /\ D!Init /\ (\E i \in {slot} : A(i)!Init)
  /\ cut \in {0, D!Want - 1, D!Want}

Request ==
  /\ IF eof THEN TRUE ELSE rows = 2 /\ issued < cut
  /\ D!Request /\ (\E i \in {slot} : A(i)!Issue)

Slice ==
  /\ rows # 2 \/ (issued = cut /\ (cut # D!Want \/ D!Submitted))
  /\ D!Slice /\ rows' = rows + 1
  /\ \E i \in {slot} : IF rows >= 2 THEN A(i)!Fill
                       ELSE IF rows' = 2 THEN A(i)!Root ELSE UNCHANGED app

End == D!EOF /\ (\E i \in {slot} : A(i)!End)
Submit ==
  /\ (cut = D!Want \/ eof)
  /\ D!Submit /\ UNCHANGED app

First == (\E i \in {slot} : A(i)!First) /\ UNCHANGED render
Marker == (\E i \in {slot} : A(i)!Marker) /\ UNCHANGED render
Second == (\E i \in {slot} : A(i)!Second) /\ UNCHANGED render
Subscribe == (\E i \in {slot} : A(i)!Subscribe) /\ UNCHANGED render
Assimilate == (\E i \in {slot} : A(i)!Assimilate) /\ UNCHANGED render
AppReaction == (\E i \in {slot} : A(i)!Reaction) /\ UNCHANGED render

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
  /\ D!RegistrationTransfer
  /\ \A i \in {slot} :
       /\ A(i)!ValidFocus
       /\ A(i)!Delivery /\ A(i)!Order
       /\ A(i)!WriteAt + 2 = D!Writer(i)
  /\ front = (IF rows < 2 THEN -1 ELSE rows - 2)
  /\ (phase = "pending") = (issued >= slot /\ cells[slot] = D!Pending)
  /\ grants # <<>> => cells[slot] = D!Due(slot)

\* @ref LLP 0289#b2
CaptureAndReads ==
  /\ D!SubmissionOrder /\ D!CommitTransfer
  /\ rows > 2 /\ ~eof => issued = cut
  /\ D!Submitted => D!Capture = D!Want /\ (cut = D!Want \/ submission[2])

\* @ref LLP 0289#b2
StableCapture == [][D!Submitted => UNCHANGED submission]_vars

\* Ids and OwedCallbacks observe only calls and native, independently of Focus.
\* @ref LLP 0289#b2
JointCompletion == A(1)!OwedCallbacks /\ D!OwedCommit

WitnessCut == -1

\* @ref LLP 0289#b2
ExcludeJointCompletionWitness ==
  ~(cut = WitnessCut /\ eof /\ issued = D!Want /\ host # <<>>
    /\ native = "done" /\ A(1)!Ids = {0, 1, 2, 3, 5, 6})
====
