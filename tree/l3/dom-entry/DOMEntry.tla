---- MODULE DOMEntry ----
EXTENDS Naturals, Sequences

VARIABLES op, dev, strict, mismatch, override, phase, index, value, result, warnings,
          comment, retained, renders, prefixed, recoveries, handler, closed
inputs == <<op, dev, strict, mismatch, override>>
root == <<comment, retained, renders, prefixed, recoveries, handler, closed>>
vars == <<inputs, phase, index, value, result, warnings, root>>
FB == op \in {"fb-create", "fb-hydrate"}
Hydrating == op \in {"hydrate", "fb-hydrate"}
RootCall == FB \/ op \in {"create", "hydrate"}

Init ==
  /\ op \in {"portal", "flush", "create", "hydrate", "fb-create", "fb-hydrate"}
  /\ dev \in BOOLEAN
  /\ override \in (IF FB THEN BOOLEAN ELSE {TRUE})
  /\ mismatch \in (IF Hydrating /\ override THEN BOOLEAN ELSE {FALSE})
  /\ strict \in (IF RootCall /\ override /\ ~mismatch THEN BOOLEAN ELSE {FALSE})
  /\ phase = "start" /\ index = 0 /\ value = "" /\ result = "-" /\ warnings = 0
  /\ comment = FALSE /\ retained = FALSE /\ renders = 0 /\ prefixed = FALSE /\ recoveries = 0
  /\ handler = "none" /\ closed = FALSE

Portal ==
  /\ op = "portal" /\ index < 4 /\ index' = index + 1
  /\ phase' = IF index = 3 THEN "invalid" ELSE "portal"
  /\ value' = <<"none", "12", "d", "rejected">>[index + 1]
  /\ result' = IF index = 3 THEN "throw" ELSE "record"
  /\ UNCHANGED <<root, warnings>>

Flush ==
  /\ op = "flush" /\ index < 6 /\ index' = index + 1
  /\ phase' = <<"queued", "nested", "return", "throw", "layout", "done">>[index + 1]
  /\ value' = <<"", "one", "two", "three", "inside", "four">>[index + 1]
  /\ result' = <<"running", "token", "token", "failure", "token", "token">>[index + 1]
  /\ warnings' = IF index = 5 /\ dev THEN 1 ELSE 0
  /\ UNCHANGED root

Mount ==
  /\ phase = "start" /\ phase' = "mount"
  /\ renders' = 1 + (IF dev /\ strict THEN 1 ELSE 0) + (IF mismatch THEN 1 ELSE 0)
  /\ comment' = FB /\ retained' = (Hydrating /\ ~mismatch) /\ prefixed' = TRUE
  /\ recoveries' = IF mismatch THEN 1 ELSE 0
  /\ UNCHANGED <<handler, value, closed>>

Fail ==
  /\ phase \in {"mount", "caught"}
  /\ phase' = IF phase = "mount" THEN "caught" ELSE "uncaught"
  /\ value' = IF phase = "mount" THEN "caught" ELSE ""
  /\ handler' = IF FB /\ ~override THEN "dialog" ELSE "caller"
  /\ UNCHANGED <<comment, retained, renders, prefixed, recoveries, closed>>

Unmount ==
  /\ phase = "uncaught" /\ phase' = "removed" /\ closed' = TRUE /\ value' = ""
  /\ UNCHANGED <<comment, retained, renders, prefixed, recoveries, handler>>

Reuse ==
  /\ phase = "removed" /\ phase' = "reused" /\ value' = "new"
  /\ UNCHANGED root

Next ==
  /\ UNCHANGED inputs
  /\ (Portal \/ Flush \/ (RootCall /\ (Mount \/ Fail \/ Unmount \/ Reuse) /\ UNCHANGED <<warnings, index, result>>))

Spec == Init /\ [][Next]_vars

\* @ref LLP 0407#b1
PortalRecord ==
  op = "portal" /\ index > 0 =>
    IF index = 4 THEN phase = "invalid" /\ result = "throw" /\ value = "rejected"
    ELSE phase = "portal" /\ result = "record" /\ value = (CASE index = 1 -> "none" [] index = 2 -> "12" [] OTHER -> "d")

\* @ref LLP 0407#b2
FlushCallback ==
  op = "flush" /\ phase # "start" =>
    /\ value = (CASE phase = "queued" -> "" [] phase = "nested" -> "one"
                   [] phase = "return" -> "two" [] phase = "throw" -> "three"
                   [] phase = "layout" -> "inside" [] OTHER -> "four")
    /\ result = (CASE phase = "queued" -> "running" [] phase = "throw" -> "failure" [] OTHER -> "token")
    /\ warnings = (IF dev /\ phase = "done" THEN 1 ELSE 0)

RootContract(reuse, report) ==
  /\ (phase = "mount" =>
        /\ comment = (op \in {"fb-create", "fb-hydrate"})
        /\ retained = reuse /\ prefixed
        /\ recoveries = (IF mismatch THEN 1 ELSE 0)
        /\ renders = (IF mismatch \/ (strict /\ dev) THEN 2 ELSE 1))
  /\ (phase \in {"caught", "uncaught"} =>
        /\ handler = report /\ value = (IF phase = "caught" THEN "caught" ELSE ""))
  /\ closed = (phase \in {"removed", "reused"})
  /\ (phase = "removed" => value = "")
  /\ (phase = "reused" => value = "new")

\* @ref LLP 0407#b3
ClientCreateRoot == op = "create" => RootContract(FALSE, "caller")

\* @ref LLP 0407#b4
ClientHydrateRoot == op = "hydrate" => RootContract(~mismatch, "caller")

\* @ref LLP 0407#b5
FBCreateRoot == op = "fb-create" => RootContract(FALSE, IF override THEN "caller" ELSE "dialog")

\* @ref LLP 0407#b6
FBHydrateRoot == op = "fb-hydrate" => RootContract(~mismatch, IF override THEN "caller" ELSE "dialog")
====
