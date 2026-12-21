---- MODULE ViewTransitionCommit ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactTransitionType.js:19, ReactStartTransition.js:120, ReactFiberConfigDOM.js:2181.
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS Budget, Types, Work, GestureSupport
VARIABLES remaining, kind, destination, types, collected, capture, callback, gesture,
          screen, ticket, window, events, painted

Cycle == INSTANCE RenderCommitContract
cycleVars == <<screen, ticket, window, events, painted>>
viewVars == <<kind, destination, types, collected, capture, callback, gesture>>
vars == <<remaining, viewVars, cycleVars>>

Blank == [before |-> "", after |-> "", types |-> <<>>]
Init ==
  /\ Cycle!Init
  /\ remaining = Budget /\ kind = "none" /\ destination = ""
  /\ types = <<>> /\ collected = <<>> /\ capture = Blank
  /\ callback = "none" /\ gesture = "none"

Current == IF Len(screen.values) = 0 THEN "" ELSE screen.values[1]
Setup(mode, value) ==
  /\ window = "idle" /\ kind = "none"
  /\ kind' = mode /\ destination' = value /\ types' = <<>> /\ collected' = <<>>
  /\ capture' = Blank /\ callback' = "none"
  /\ UNCHANGED <<gesture, cycleVars>>

Add(type) ==
  /\ window = "idle" /\ kind = "transition"
  /\ types' = IF type \in {types[i] : i \in DOMAIN types} THEN types ELSE Append(types, type)
  /\ collected' = IF type \in {collected[i] : i \in DOMAIN collected} THEN collected ELSE Append(collected, type)
  /\ UNCHANGED <<remaining, kind, destination, capture, callback, gesture, cycleVars>>

Seal ==
  /\ kind # "none"
  /\ Cycle!Begin([id |-> screen.id + 1, values |-> <<destination>>])
  /\ UNCHANGED <<remaining, viewVars>>

Mutate ==
  /\ Cycle!Mutation(<<>>)
  /\ capture' = IF kind = "transition" THEN [before |-> Current, after |-> destination, types |-> types] ELSE Blank
  /\ UNCHANGED <<remaining, kind, destination, types, collected, callback, gesture>>

Finish ==
  /\ Cycle!Layout(<<>>, FALSE)
  /\ callback' = IF kind # "transition" THEN "none"
       ELSE IF capture.before = "" /\ capture.after # "" THEN "enter"
       ELSE IF capture.before # "" /\ capture.after = "" THEN "exit" ELSE "none"
  /\ kind' = "none"
  /\ UNCHANGED <<remaining, destination, types, collected, capture, gesture>>

GestureNoWork(valid) ==
  /\ gesture' = IF ~GestureSupport THEN "missing" ELSE IF valid THEN "noop" ELSE "reject"
  /\ UNCHANGED <<remaining, kind, destination, types, collected, capture, callback, cycleVars>>

Next ==
  \/ /\ remaining > 0 /\ remaining' = remaining - 1
     /\ \E mode \in {"sync", "transition"}, value \in Work : Setup(mode, value)
  \/ \E type \in Types : Add(type)
  \/ Seal \/ Mutate \/ Finish
  \/ \E valid \in BOOLEAN : GestureNoWork(valid)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0323#b1
TypeOrder ==
  /\ types = collected
  /\ (window = "idle" /\ kind = "transition" =>
       \A t \in Types :
         ENABLED (Add(t) /\ Next /\ types' =
           (IF \E i \in DOMAIN types : types[i] = t THEN types ELSE Append(types, t))))

\* @ref LLP 0323#b2
PublicationEnabled ==
  /\ (window = "idle" /\ kind = "none" /\ remaining > 0 =>
       \A mode \in {"sync", "transition"}, v \in Work :
         ENABLED (Next /\ kind' = mode /\ destination' = v))
  /\ (window = "idle" /\ kind # "none" => ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0323#b2
PublishedCapture ==
  /\ (window = "mutation" =>
       /\ capture = Blank
       /\ (kind = "transition" => ENABLED (Mutate /\ Next /\ capture'.before = Current)))
  /\ (window = "layout" /\ kind = "sync" => capture = Blank)
  /\ (window = "layout" /\ kind = "transition" =>
       capture.after = Current /\ capture.types = collected)

\* @ref LLP 0323#b3
CallbackPhase ==
  /\ (window # "idle" => callback = "none")
  /\ (window = "idle" =>
       /\ (callback = "enter") = (capture.before = "" /\ capture.after # "")
       /\ (callback = "exit") = (capture.before # "" /\ capture.after = "")
       /\ (callback # "none" => capture.after = Current))

\* @ref LLP 0323#b4
GestureAdmission ==
  /\ gesture \in (IF GestureSupport THEN {"none", "reject", "noop"} ELSE {"none", "missing"})
  /\ \A valid \in BOOLEAN :
       LET result == IF GestureSupport THEN (IF ~valid THEN "reject" ELSE "noop") ELSE "missing"
       IN ENABLED (GestureNoWork(valid) /\ Next /\ gesture' = result /\
                   UNCHANGED <<remaining, kind, destination, types, collected, capture, callback, cycleVars>>)
====
