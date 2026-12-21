---- MODULE EffectEvent ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberHooks.js:2716 and ReactFiberCommitWork.js:2025.
EXTENDS Naturals, Sequences
CONSTANTS Budget, Implementations
VARIABLES remaining, proposed, installed, attempt, wrapper, result, seen, renderCall,
          screen, ticket, window, events, painted

Cycle == INSTANCE RenderCommitContract
cycleVars == <<screen, ticket, window, events, painted>>
eventVars == <<proposed, installed, attempt, wrapper, result, seen, renderCall>>
vars == <<remaining, eventVars, cycleVars>>

Init ==
  /\ Cycle!Init
  /\ remaining = Budget /\ proposed = 0 /\ installed = 1
  /\ attempt = 0 /\ wrapper = 0 /\ result = 0 /\ seen = 0 /\ renderCall = FALSE

Prepare(value) ==
  /\ window = "idle" /\ proposed = 0 /\ value > 0
  /\ proposed' = value /\ attempt' = attempt + 1
  /\ UNCHANGED <<installed, wrapper, result, seen, renderCall, cycleVars>>

Cancel ==
  /\ window = "idle" /\ proposed # 0
  /\ proposed' = 0
  /\ UNCHANGED <<remaining, installed, attempt, wrapper, result, seen, renderCall, cycleVars>>

Seal ==
  /\ proposed # 0
  /\ Cycle!Begin([id |-> screen.id + 1, values |-> <<proposed>>])
  /\ UNCHANGED <<remaining, eventVars>>

Publish ==
  /\ Cycle!Mutation(<<>>)
  /\ installed' = proposed /\ proposed' = 0 /\ wrapper' = attempt
  /\ UNCHANGED <<remaining, attempt, result, seen, renderCall>>

Finish ==
  /\ Cycle!Layout(<<>>, FALSE)
  /\ UNCHANGED <<remaining, eventVars>>

Invoke(inRender) ==
  /\ ~inRender \/ (window = "idle" /\ proposed # 0)
  /\ result' = IF inRender THEN 0 ELSE installed
  /\ renderCall' = inRender /\ seen' = installed
  /\ UNCHANGED <<remaining, proposed, installed, attempt, wrapper, cycleVars>>

Next ==
  \/ /\ remaining > 0 /\ remaining' = remaining - 1
     /\ \E value \in Implementations : Prepare(value)
  \/ Cancel \/ Seal \/ Publish \/ Finish \/ \E inRender \in BOOLEAN : Invoke(inRender)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0318#b1
PublicationEnabled ==
  /\ (window = "idle" /\ proposed # 0 => ENABLED (Cancel /\ Next /\ proposed' = 0))
  /\ (window = "idle" /\ proposed = 0 /\ remaining > 0 =>
       \A v \in Implementations : ENABLED (Next /\ proposed' = v))
  /\ (window = "idle" /\ proposed # 0 => ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0318#b1 @invariant INV-ATOMIC
InstalledAtPublication ==
  installed = (IF screen.id = 0 THEN 1 ELSE screen.values[1])

\* @ref LLP 0318#b2
Invocation ==
  /\ (seen # 0 => result = (IF renderCall THEN 0 ELSE seen))
  /\ (ENABLED (Invoke(TRUE) /\ Next)) = (window = "idle" /\ proposed # 0)
  /\ ENABLED (Invoke(FALSE) /\ Next /\ result' = installed /\ seen' = installed)

\* @ref LLP 0318#b3
WrapperPublication ==
  /\ wrapper >= screen.id
  /\ wrapper <= attempt
  /\ (window = "layout" => wrapper = attempt)
====
