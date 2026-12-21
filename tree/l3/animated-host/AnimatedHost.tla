---- MODULE AnimatedHost ----
EXTENDS Naturals, Sequences

\* Experimental TRUE checks bd1b10d8245d including source aliases and
\* enableGestureTransition. FALSE checks the 19.3.1 public build.
CONSTANT Experimental
VARIABLES scenario, phase, offset, text, same, aliasPresent, time, opacity, names,
          callbacks, running, supported, layouts, reverse, clean, stopped
css == <<same, aliasPresent, time, opacity, callbacks, running>>
gesture == <<supported, layouts, reverse, clean, stopped>>
vars == <<scenario, phase, offset, text, names, css, gesture>>
Targets == <<"::view-transition-new(inner)", "::view-transition-new(outer)">>
Init ==
  /\ scenario \in (IF Experimental THEN {"public", "alias", "gesture"} ELSE {"public", "gesture"})
  /\ offset \in (IF scenario = "gesture" /\ Experimental THEN {50, 75} ELSE {0})
  /\ phase = "start" /\ text = "" /\ names = <<>>
  /\ same = FALSE /\ aliasPresent = FALSE /\ time = 0 /\ opacity = <<>>
  /\ callbacks = <<>> /\ running = 0 /\ layouts = <<>> /\ supported = FALSE
  /\ reverse = FALSE /\ clean = FALSE /\ stopped = FALSE

Mount ==
  /\ phase = "start" /\ phase' = "mount" /\ text' = "aa"
  /\ same' = (scenario = "public" \/ Experimental)
  /\ UNCHANGED <<aliasPresent, names, time, opacity, callbacks, running, gesture>>

Sample(delta) ==
  /\ phase \in {"mount", "sample"} /\ time < 120
  /\ phase' = "sample" /\ text' = "bb" /\ names' = Targets /\ running' = Len(Targets)
  /\ LET t == IF phase = "mount" THEN 0 ELSE time + delta
         alpha == IF t = 0 THEN "0" ELSE IF t = 60 THEN "0.5" ELSE "1"
     IN /\ time' = t /\ opacity' = <<alpha, alpha>>
  /\ UNCHANGED <<same, aliasPresent, callbacks, gesture>>

Complete ==
  /\ phase = "sample" /\ time = 120 /\ phase' = "done"
  /\ callbacks' = <<"inner:inner", "outer:outer">> /\ running' = 0
  /\ UNCHANGED <<text, names, same, aliasPresent, time, opacity, gesture>>

Preview ==
  /\ phase = "start" /\ supported' = Experimental
  /\ IF Experimental
     THEN /\ phase' = "preview" /\ text' = "aa"
          /\ names' = Targets /\ layouts' = <<"a">> /\ reverse' = TRUE
     ELSE /\ phase' = "absent" /\ UNCHANGED <<text, names, layouts, reverse>>
  /\ UNCHANGED <<css, clean, stopped>>

Release ==
  /\ phase = "preview" /\ phase' = "done" /\ clean' = TRUE /\ stopped' = TRUE
  /\ layouts' = IF offset > 50 THEN Append(Append(layouts, "b"), "a") ELSE layouts
  /\ UNCHANGED <<text, names, supported, reverse, css>>

Next ==
  /\ UNCHANGED <<scenario, offset>>
  /\ IF scenario = "gesture" THEN Preview \/ Release ELSE Mount \/ Sample(60) \/ Complete
Spec == Init /\ [][Next]_vars

BothImages == names = <<"::view-transition-new(inner)", "::view-transition-new(outer)">>
ExpectedStep ==
  /\ UNCHANGED <<scenario, offset>>
  /\ IF scenario = "gesture"
     THEN phase' = (IF phase = "preview" THEN "done"
                    ELSE IF Experimental THEN "preview" ELSE "absent")
     ELSE CASE phase = "start" -> phase' = "mount"
            [] phase = "mount" -> phase' = "sample" /\ time' = 0
            [] phase = "sample" /\ time = 0 -> phase' = "sample" /\ time' = 60
            [] phase = "sample" /\ time = 60 -> phase' = "sample" /\ time' = 120
            [] OTHER -> phase' = "done"

CheckSteps ==
  /\ (ENABLED Next) = (phase \notin {"done", "absent"})
  /\ ~ENABLED (Next /\ ~ExpectedStep)

Captured ==
  /\ CheckSteps
  /\ (phase = "mount" => text = "aa" /\ ~aliasPresent)
  /\ (phase = "sample" =>
       /\ BothImages /\ running = 2 /\ text = "bb"
       /\ opacity = (CASE time = 0 -> <<"0", "0">>
                       [] time = 60 -> <<"0.5", "0.5">>
                       [] time = 120 -> <<"1", "1">>))
  /\ (phase = "done" => time = 120 /\ running = 0 /\ text = "bb"
        /\ callbacks = <<"inner:inner", "outer:outer">>)

\* @ref LLP 0418#b1
NestedCapture == scenario = "public" => Captured

\* @ref LLP 0418#b2
AliasCapture == scenario = "alias" => Captured /\ (phase # "start" => same)

\* @ref LLP 0418#b3
GestureCommit ==
  scenario = "gesture" =>
    /\ CheckSteps
    /\ (phase # "start" =>
         IF ~Experimental THEN phase = "absent" /\ ~supported
         ELSE /\ supported /\ text = "aa" /\ BothImages /\ reverse
              /\ (phase = "preview" => layouts = <<"a">> /\ ~clean /\ ~stopped)
              /\ (phase = "done" => clean /\ stopped /\
                   layouts = (IF offset = 75 THEN <<"a", "b", "a">> ELSE <<"a">>)))
====
