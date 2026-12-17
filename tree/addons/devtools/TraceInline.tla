---- MODULE TraceInline ----
EXTENDS Naturals, Sequences
CONSTANT Panels
VARIABLE idx
Start == idx \in DOMAIN Panels
Hold == UNCHANGED idx
P == Panels[idx]
Ask == <<1,"getSavedPreferences">>
Prefs == <<0,"savedPreferences">>
Ready == <<1,"backendInitialized">>
Batch == <<1,"operations">>
Request == <<0,"inspectElement">>
Reply == <<1,"inspectedElement">>
Stop == <<0,"shutdown">>

\* @ref LLP 0328#b11
InlineMount ==
  /\ Len(Panels) = 2
  /\ P.messages = IF idx = 1
        THEN <<Ask,Prefs,Ready,Batch,Request,Reply,Stop>>
        ELSE <<Ask,Ready,Batch,Prefs,Request,Reply,Stop>>
  /\ P.owner = IF idx = 1 THEN <<1,1,2>> ELSE <<1,4,5>>
  /\ P.label = IF idx = 1 THEN "first" ELSE "second"

\* @ref LLP 0328#b11
InlineDisposal ==
  /\ P.active = <<1,1>>
  /\ P.stopped = <<0,1>>
  /\ P.closed = <<0,0>>
  /\ P.late = 0
====
