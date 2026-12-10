---- MODULE InstancePrime ----
\* The HostSchedule shape: UNCHANGED on an instance-qualified operator whose
\* body names the instance's (implicitly substituted) variables. tla-ts 0.0.10
\* and 0.0.20 explore 3 states. everystate 0.4.7 and Java TLC 2026.11.28 stop
\* after the initial state: "the identifier microtasks is either undefined or
\* not an operator". With C!Stay /\ UNCHANGED Window, all four explore 3 states.
EXTENDS Integers
VARIABLES microtasks, mint, w, v
C == INSTANCE InstanceInner
Window == <<v>>
Init == microtasks = 0 /\ mint = 0 /\ w = 0 /\ v = 0
Next == w < 2 /\ w' = w + 1 /\ UNCHANGED <<C!vars, Window>>
Spec == Init /\ [][Next]_<<microtasks, mint, w, v>>
====
