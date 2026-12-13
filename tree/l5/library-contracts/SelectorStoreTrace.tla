---- MODULE SelectorStoreTrace ----
EXTENDS SelectorStore, Sequences
CONSTANT Word
VARIABLE cursor
TraceVars == <<vars, cursor>>
TraceInit == Init /\ cursor = 0

Receive(e) ==
  CASE e.kind = "write" -> Write(e.value)
    [] e.kind = "frame" ->
         IF owed = {}
         THEN /\ e.selected = screen /\ e.selected = Select(source)
              /\ UNCHANGED <<source, screen, publishedSource, owed>>
         ELSE Present(e.selected)
    [] e.kind = "drained" ->
         /\ e.selected = screen /\ screen = Select(source)
         /\ UNCHANGED <<source, screen, publishedSource, owed>>
    [] OTHER -> FALSE

TraceNext ==
  /\ cursor < Len(Word) /\ cursor' = cursor + 1
  /\ Receive(Word[cursor + 1]) /\ UNCHANGED left
TraceSpec == TraceInit /\ [][TraceNext]_TraceVars

\* @ref LLP 0329#b4
ReplaySelectors ==
  /\ FreshSelection /\ ChangedReadersOwed
  /\ (cursor < Len(Word) => ENABLED TraceNext)
====
