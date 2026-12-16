---- MODULE InstanceInner ----
\* Instanced module of the InstancePrime repro.
VARIABLES microtasks, mint
vars == <<microtasks, mint>>
Stay == UNCHANGED vars
====
