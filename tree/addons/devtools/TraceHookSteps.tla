---- MODULE TraceHookSteps ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Nodes
VARIABLE idx
Start == idx \in DOMAIN Nodes
Hold == UNCHANGED idx
H == INSTANCE DevToolsHook WITH MaxRenderers <- 2, Budget <- 0, Roots <- {"a","b"},
 state <- idx, prior <- idx, input <- idx, dispatch <- idx, left <- idx
SetOf(s) == {s[i] : i \in DOMAIN s}
Snap(s) == [count |-> s.count, attached |-> SetOf(s.attached), unsupported |-> s.unsupported,
             roots |-> [i \in 1..2 |-> SetOf(s.roots[i])]]
S(i) == Snap(Nodes[i].state)
Steps == Nodes[idx].steps
Sent(d) == IF d=H!NoDispatch THEN <<>> ELSE <<d>>
Actual(os) == [i \in DOMAIN os |-> [os[i] EXCEPT !.members=SetOf(@)]]

\* @ref LLP 0328#b19
HookInputs ==
 /\ S(1)=H!Empty
 /\ {Steps[j].event : j \in DOMAIN Steps}=H!Inputs(S(idx))
 /\ Len(Steps)=Cardinality(H!Inputs(S(idx)))

\* @ref LLP 0328#b19
HookStep ==
 \A j \in DOMAIN Steps :
  LET t == Steps[j]
      after == H!Apply(S(idx),t.event)
  IN /\ S(t.target)=after
     /\ Actual(t.outputs)=Sent(H!Forward(after,t.event))
====
