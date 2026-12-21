---- MODULE DOMListenersCaller ----
EXTENDS DOMListeners
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 3
  /\ CASE position = 0 -> Mount("root", "doc")
       [] position = 1 -> Mount("portal", "doc")
       [] position = 2 -> Attach("child", "scroll")
  /\ UNCHANGED remaining
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

ExpectedStep ==
  /\ position' = position + 1 /\ remaining' = 0
  /\ containers' = (IF position = 0 THEN {"root"} ELSE {"root", "portal"})
  /\ documents' = {"doc"}
  /\ targets' = (IF position = 2 THEN {TargetListener("child", "scroll")} ELSE {})

\* @ref LLP 0306#b4
CallerReady ==
  /\ (ENABLED Advance) = (position < 3)
  /\ ~ENABLED (Advance /\ ~ExpectedStep)

\* @ref LLP 0306#b4
CallerDocument ==
  /\ repeated = {}
  /\ attached = targets \cup {DocumentListener(doc) : doc \in documents}
                 \cup {Registration(c, k, "capture") : c \in containers, k \in Delegated \cup Direct}
                 \cup {Registration(c, k, "bubble") : c \in containers, k \in Delegated}
====
