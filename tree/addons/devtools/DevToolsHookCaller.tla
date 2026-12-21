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

ExpectedCall ==
  IF input.kind = "start" THEN [kind |-> "inject", id |-> 1, item |-> "", flag |-> TRUE]
  ELSE [kind |-> "commit", id |-> 1, item |-> "a", flag |-> TRUE]

\* @ref LLP 0328#b4 @invariant INV-DEVTOOLSCALLER
CallerAvailability ==
  /\ left = 0 /\ Registration /\ Membership /\ Routing
  /\ IF input.kind \in {"start", "inject"}
     THEN /\ ENABLED CallerNext
          /\ ~ENABLED (CallerNext /\ (left' # 0 \/ prior' # state \/ input' # ExpectedCall))
     ELSE /\ ~ENABLED CallerNext
          /\ input.kind = "commit" /\ dispatch.kind = "commit" /\ dispatch.members = {"a"}
====
