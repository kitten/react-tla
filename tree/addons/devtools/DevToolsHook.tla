---- MODULE DevToolsHook ----
EXTENDS Naturals
\* React bd1b10d8245d: react-devtools-shared/src/hook.js
CONSTANTS Budget, MaxRenderers, Roots
VARIABLES state, prior, input, dispatch, left
vars == <<state, prior, input, dispatch, left>>

Empty == [count |-> 0, attached |-> {}, unsupported |-> FALSE,
          roots |-> [id \in 1..MaxRenderers |-> {}]]
NoInput == [kind |-> "start", id |-> 0, item |-> "", flag |-> FALSE]
NoDispatch == [kind |-> "none", id |-> 0, item |-> "", members |-> {}]
Event(kind, id, item, flag) == [kind |-> kind, id |-> id, item |-> item, flag |-> flag]
Init == /\ state = Empty /\ prior = Empty /\ input = NoInput
        /\ dispatch = NoDispatch /\ left = Budget

Register(s, e) ==
  [s EXCEPT !.count = e.id,
            !.attached = IF e.flag THEN @ \cup {e.id} ELSE @,
            !.unsupported = @ \/ ~e.flag]
Commit(s, e) ==
  [s EXCEPT !.roots[e.id] = IF e.flag THEN @ \cup {e.item} ELSE @ \ {e.item}]
Apply(s, e) ==
  CASE e.kind = "inject" -> Register(s, e)
    [] e.kind = "commit" -> Commit(s, e)
    [] OTHER -> s
Forward(s, e) ==
  IF e.kind # "inject" /\ e.id \in s.attached
  THEN [kind |-> e.kind, id |-> e.id, item |-> e.item, members |-> s.roots[e.id]]
  ELSE NoDispatch

Inputs(s) ==
  (IF s.count < MaxRenderers
   THEN {Event("inject", s.count + 1, "", flag) : flag \in BOOLEAN}
   ELSE {}) \cup
  {Event("commit", id, root, mounted) : id \in 1..s.count, root \in Roots, mounted \in BOOLEAN} \cup
  {Event(kind, id, item, FALSE) : kind \in {"unmount", "post"}, id \in 1..s.count, item \in Roots}

Receive(e) ==
  /\ e \in Inputs(state)
  /\ prior' = state
  /\ input' = e
  /\ state' = Apply(state, e)
  /\ dispatch' = Forward(state', e)
Next == /\ left > 0 /\ left' = left - 1 /\ \E e \in Inputs(state): Receive(e)
Spec == Init /\ [][Next]_vars

InitialRecord ==
  /\ input = [kind |-> "start", id |-> 0, item |-> "", flag |-> FALSE]
  /\ state.count = 0 /\ state.attached = {} /\ ~state.unsupported
  /\ state.roots = [id \in 1..MaxRenderers |-> {}]
  /\ prior = state /\ left = Budget

Admissible(s, e) ==
  /\ e.flag \in BOOLEAN
  /\ IF e.kind = "inject"
     THEN s.count < MaxRenderers /\ e.id = s.count + 1 /\ e.item = ""
     ELSE /\ e.id \in 1..s.count /\ e.item \in Roots
          /\ (e.kind = "commit" \/ (e.kind \in {"post", "unmount"} /\ ~e.flag))

\* @ref LLP 0328#b1 @invariant INV-DEVTOOLSREGISTRATION
Registration ==
  /\ (input.kind = "start" \/ (Budget > 0 /\ left = Budget) => InitialRecord)
  /\ (input.kind # "start" => Admissible(prior, input))
  /\ IF left = 0 THEN ~ENABLED Next
     ELSE /\ ~ENABLED (Next /\ (prior' # state \/ left' # left - 1 \/ ~Admissible(state, input')))
          /\ \A offered \in Inputs(state) : ~ENABLED (Receive(offered) /\ input' # offered)
  /\ (left > 0 /\ state.count < MaxRenderers =>
       \A flag \in BOOLEAN :
         ENABLED (Next /\ prior' = state /\ input' = [kind |-> "inject", id |-> state.count + 1, item |-> "", flag |-> flag] /\ left' = left - 1))
  /\ IF input.kind = "inject"
     THEN /\ input.id = prior.count + 1 /\ state.count = input.id
          /\ state.attached \cap (1..prior.count) = prior.attached
          /\ state.attached \subseteq 1..state.count
          /\ (input.id \in state.attached) = input.flag
          /\ state.unsupported = (prior.unsupported \/ ~input.flag)
     ELSE /\ state.count = prior.count /\ state.attached = prior.attached
          /\ state.unsupported = prior.unsupported

\* @ref LLP 0328#b2 @invariant INV-DEVTOOLSMEMBERSHIP
Membership ==
  /\ DOMAIN state.roots = 1..MaxRenderers
  /\ \A id \in 1..MaxRenderers : state.roots[id] \subseteq Roots
  /\ (left > 0 =>
       \A id \in 1..state.count, root \in Roots, mounted \in BOOLEAN :
         ENABLED (Next /\ prior' = state /\ input' = [kind |-> "commit", id |-> id, item |-> root, flag |-> mounted] /\ left' = left - 1))
  /\ \A id \in 1..MaxRenderers, root \in Roots:
       (root \in state.roots[id]) =
         (IF input.kind = "commit" /\ input.id = id /\ input.item = root
          THEN input.flag ELSE root \in prior.roots[id])

Silent(d) == d.kind = "none" /\ d.id = 0 /\ d.item = "" /\ d.members = {}

\* @ref LLP 0328#b3 @invariant INV-DEVTOOLSROUTING
Routing ==
  /\ (left > 0 =>
       \A id \in 1..state.count, item \in Roots, kind \in {"unmount", "post"} :
         ENABLED (Next /\ prior' = state /\ input' = [kind |-> kind, id |-> id, item |-> item, flag |-> FALSE] /\ left' = left - 1))
  /\ IF input.kind \in {"commit", "unmount", "post"} /\ input.id \in prior.attached
     THEN /\ dispatch.kind = input.kind /\ dispatch.id = input.id
          /\ dispatch.item = input.item /\ dispatch.members = state.roots[input.id]
     ELSE Silent(dispatch)
====
