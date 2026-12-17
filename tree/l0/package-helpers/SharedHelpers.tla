---- MODULE SharedHelpers ----
EXTENDS Naturals, Sequences
VARIABLES direct, experiment, polyfill, step, matches, dom, flags, native
vars == <<direct,experiment,polyfill,step,matches,dom,flags,native>>
Init ==
  /\ direct \in BOOLEAN /\ experiment \in BOOLEAN /\ polyfill \in (IF direct THEN BOOLEAN ELSE {FALSE})
  /\ step = 0 /\ matches = <<>> /\ dom = <<>> /\ flags = <<>> /\ native = <<>>
Values == <<"nan","nan","zero","negative","shared","shared","copy">>
Equal(i) == Values[i] = Values[i + 1]
Next ==
  /\ step < 2 /\ step' = step + 1
  /\ matches' = <<Equal(1),Equal(2),Equal(3),Equal(4),Equal(5),Equal(6)>>
  /\ flags' = IF step = 1 THEN <<TRUE,experiment,FALSE>> ELSE <<>>
  /\ dom' = IF direct /\ step = 1 THEN <<FALSE,TRUE>> ELSE <<>>
  /\ native' = IF direct /\ step = 1 THEN <<TRUE,FALSE,FALSE>> ELSE <<>>
  /\ UNCHANGED <<direct,experiment,polyfill>>
Spec == Init /\ [][Next]_vars

\* @ref LLP 0431#b4
OwnValues == step > 0 => matches = <<TRUE,FALSE,FALSE,FALSE,TRUE,FALSE>>
\* @ref LLP 0431#b5
EnvironmentFork ==
  step = 2 =>
    /\ flags = (IF experiment THEN <<TRUE,TRUE,FALSE>> ELSE <<TRUE,FALSE,FALSE>>)
    /\ (direct => dom = <<FALSE,TRUE>> /\ native = <<TRUE,FALSE,FALSE>>)
====
