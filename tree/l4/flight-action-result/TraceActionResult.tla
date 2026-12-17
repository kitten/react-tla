---- MODULE TraceActionResult ----
EXTENDS FlightActionResult

CONSTANT Runs
VARIABLES run, step
Sample == Runs[run]
Chunks == Sample.chunks
N == Len(Chunks)
Last == N + 2

Start ==
  /\ run \in DOMAIN Runs
  /\ step = 0
  /\ st = [author |-> Sample.author, schedule |-> Sample.schedule,
           size |-> Sample.size, received |-> <<>>, eof |-> FALSE, observed |-> <<>>]

Advance ==
  /\ step < Last
  /\ step' = step + 1
  /\ UNCHANGED run
  /\ st' = CASE step < N -> [st EXCEPT !.received = @ \o Chunks[step+1]]
              [] step = N -> [st EXCEPT !.eof = TRUE]
              [] OTHER -> [st EXCEPT !.observed = Sample.fields]

\* @ref LLP 0300#b5
IndexedReceipt ==
  /\ Receipt
  /\ CompletionAfterEOF
  /\ N > 0
  /\ CASE st.schedule = "whole" -> N = 1
       [] st.schedule = "one-byte" -> N = st.size /\ Len(st.received) = IF step < N THEN step ELSE N
       [] OTHER -> /\ N = 2 /\ Sample.cut \in 1..(st.size - 1)
                   /\ Len(Chunks[1]) = Sample.cut /\ Len(Chunks[2]) = st.size - Sample.cut

\* @ref LLP 0300#b6
JointResult ==
  step = Last =>
    /\ Sample.lastWrite < Sample.eof
    /\ Sample.eof < Sample.observed /\ Sample.root < Sample.observed
    /\ st.observed # <<>>
    /\ IF st.author = "note"
       THEN st.observed = <<<<"accepted", FALSE>>, <<"note", "café ☕">>, <<"count", 0>>, <<"receipt", "new 🌿">>>>
       ELSE CompletedProjection
====
