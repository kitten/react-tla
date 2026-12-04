---- MODULE ErrorBoundaries ----
EXTENDS Sequences, Integers
VARIABLE s
Public == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}, observation <- s

\* Single pending render selection, with no hydration or suspension.
\* Boundary positions are nearest first. 0 denotes the root.
Paths == [1..2 -> {"plain", "handles", "throws"}]
Init ==
  s = [phase |-> "idle", path |-> <<"plain", "plain">>, start |-> 1,
       target |-> 0, retry |-> FALSE, retried |-> FALSE,
       view |-> <<"child", 0>>, report |-> <<>>, last |-> "init"]
Eligible(i) == i >= s.start /\ s.path[i] # "plain"
Select ==
  LET choices == {i \in DOMAIN s.path : Eligible(i)} IN
  IF choices = {} THEN 0 ELSE CHOOSE i \in choices: \A j \in choices: i <= j

Begin(path, retry) ==
  /\ s.phase = "idle"
  /\ s' = [s EXCEPT !.phase = "error", !.path = path, !.start = 1,
                    !.target = 0, !.retry = retry, !.retried = FALSE,
                    !.report = <<>>, !.last = "begin"]
Capture ==
  /\ s.phase = "error"
  /\ s' = [s EXCEPT !.phase = "captured", !.target = Select, !.last = "capture"]
FinishCapture ==
  /\ s.phase = "captured"
  /\ IF s.target # 0 /\ s.path[s.target] = "throws"
     THEN s' = [s EXCEPT !.phase = "error", !.start = s.target + 1, !.last = "escape"]
     ELSE s' = [s EXCEPT !.phase = "failed", !.last = "finish"]
Retry(fails) ==
  /\ s.phase = "failed" /\ s.retry /\ ~s.retried
  /\ s' = [s EXCEPT !.phase = IF fails THEN "error" ELSE "recovered",
                    !.start = 1, !.target = 0, !.retried = TRUE, !.last = "retry"]
CommitFailure ==
  /\ s.phase = "failed" /\ (~s.retry \/ s.retried)
  /\ s' = [s EXCEPT !.phase = "idle", !.last = "commit-failure",
                    !.view = IF s.target = 0 THEN <<"empty", 0>> ELSE <<"fallback", s.target>>,
                    !.report = IF s.target = 0 THEN <<"uncaught", 0>> ELSE <<"caught", s.target>>]
CommitRecovery ==
  /\ s.phase = "recovered"
  /\ s' = [s EXCEPT !.phase = "idle", !.last = "commit-recovery",
                    !.view = <<"child", 1>>, !.report = <<"recoverable", 0>>]

Next ==
  \/ \E path \in Paths, retry \in BOOLEAN: Begin(path, retry)
  \/ Capture \/ FinishCapture
  \/ \E fails \in BOOLEAN: Retry(fails)
  \/ CommitFailure \/ CommitRecovery

\* @ref LLP 0023#b4
NearestCapture ==
  s.last = "capture" =>
    IF s.target = 0 THEN ~\E i \in DOMAIN s.path: Eligible(i)
    ELSE Eligible(s.target) /\ ~\E i \in DOMAIN s.path: i < s.target /\ Eligible(i)

\* @ref LLP 0023#b4
EscapeStartsOutside ==
  [][s'.last = "escape" => s'.start = s.target + 1]_s

\* @ref LLP 0023#b5
RetryFromStart ==
  s.last = "retry" => s.start = 1 /\ s.target = 0 /\ s.retried

\* @ref LLP 0023#b5
NoEarlyPublication ==
  [][(s'.last \notin {"commit-failure", "commit-recovery"}) =>
       s'.view = s.view /\ (s'.last = "begin" \/ s'.report = s.report)]_s

\* @ref LLP 0023#b5
RetryBeforePublication ==
  s.last = "commit-failure" /\ s.retry => s.retried

\* @ref LLP 0023#b5
RetryOnlyOnce == [][s'.last = "retry" => ~s.retried]_s

\* @ref LLP 0023#b1
FailureRefines ==
  s.last = "commit-failure" => Public!Allows(Public!Event("fault", <<s.path, <<s.view>>, s.report>>))

\* @ref LLP 0023#b2
RecoveryRefines ==
  s.last = "commit-recovery" => Public!Allows(Public!Event("recovered", <<1, <<s.view>>, s.report>>))
====
