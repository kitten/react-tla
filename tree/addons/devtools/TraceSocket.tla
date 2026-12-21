---- MODULE TraceSocket ----
EXTENDS Naturals, Sequences
CONSTANT History
VARIABLE session
Start == session = 1
Next == session = 1 /\ session' = 2

\* @ref LLP 0328#b18
SocketHistory ==
  /\ History.opened = <<"devtools-connected","devtools-connected">>
  /\ History.closed = 2
  /\ History.attempts = <<1,1>>
  /\ History.agents = <<FALSE,FALSE>>
  /\ History.retired = 0
  /\ History.reads = << <<0,2,"one">>, <<0,5,"two">>, <<1,8,"updated">> >>
  /\ Len(History.operations) = 2
  /\ History.operations[session] = IF session=1 THEN << <<1,1,1>>,<<1,4,1>> >>
                                     ELSE << <<1,7,1>>,<<1,7,9>> >>
  /\ Len(History.events) = 2
  /\ History.events[session] = IF session=1
       THEN <<"backendInitialized","operations","operations","inspectedElement","inspectedElement">>
       ELSE <<"backendInitialized","operations","inspectedElement","operations">>
====
