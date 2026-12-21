---- MODULE TraceHookSteps ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Nodes
VARIABLE idx
Start == idx \in DOMAIN Nodes
Hold == UNCHANGED idx
H == INSTANCE DevToolsHook WITH MaxRenderers <- 2, Budget <- 0, Roots <- {"a","b"},
 state <- idx, prior <- idx, input <- idx, dispatch <- idx, left <- idx
SetOf(s) == {s[i] : i \in DOMAIN s}
Unique(s) == Cardinality(SetOf(s)) = Len(s)
Snap(s) == [count |-> s.count, attached |-> SetOf(s.attached), unsupported |-> s.unsupported,
             roots |-> [i \in DOMAIN s.roots |-> SetOf(s.roots[i])]]
S(i) == Snap(Nodes[i].state)
Steps == Nodes[idx].steps
Sent(d) == IF H!Silent(d) THEN <<>> ELSE <<d>>
Actual(os) == [i \in DOMAIN os |-> [os[i] EXCEPT !.members=SetOf(@)]]

\* @ref LLP 0328#b19
HookInputs ==
 /\ Len(Nodes) = 73
 /\ S(1)=H!Empty
 /\ Unique(Nodes[idx].state.attached)
 /\ Len(Nodes[idx].state.roots) = 2
 /\ \A id \in 1..2 : Unique(Nodes[idx].state.roots[id])
 /\ {Steps[j].event : j \in DOMAIN Steps}=H!Inputs(S(idx))
 /\ Len(Steps)=Cardinality(H!Inputs(S(idx)))

\* @ref LLP 0328#b19
HookStep ==
 \A j \in DOMAIN Steps :
  LET t == Steps[j]
      after == H!Apply(S(idx),t.event)
  IN /\ t.target \in DOMAIN Nodes
     /\ S(t.target)=after
     /\ \A k \in DOMAIN t.outputs : Unique(t.outputs[k].members)
     /\ Actual(t.outputs)=Sent(H!Forward(after,t.event))
====
