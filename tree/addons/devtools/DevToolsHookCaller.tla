---- MODULE DevToolsHookCaller ----
EXTENDS DevToolsHook
RegisterFirst == Event("inject", 1, "", TRUE)
Mount == Event("commit", 1, "a", TRUE)
CallerNext ==
  /\ UNCHANGED left
  /\ CASE input.kind = "start" -> Receive(RegisterFirst)
       [] input.kind = "inject" -> Receive(Mount)
       [] OTHER -> FALSE
CallerSpec == Init /\ [][CallerNext]_vars

\* @ref LLP 0328#b4 @invariant INV-DEVTOOLSCALLER
CallerAvailability ==
  /\ left = 0 /\ Registration /\ Membership /\ Routing
  /\ CASE input.kind = "start" ->
            ENABLED (CallerNext /\ left' = 0 /\ prior' = state /\
                     input' = [kind |-> "inject", id |-> 1, item |-> "", flag |-> TRUE] /\
                     state'.attached = {1} /\ state'.roots[1] = {})
       [] input.kind = "inject" ->
            ENABLED (CallerNext /\ left' = 0 /\ prior' = state /\
                     input' = [kind |-> "commit", id |-> 1, item |-> "a", flag |-> TRUE] /\
                     state'.roots[1] = {"a"} /\ dispatch'.members = {"a"})
       [] OTHER -> input.kind = "commit" /\ dispatch.kind = "commit" /\ dispatch.members = {"a"}
====
