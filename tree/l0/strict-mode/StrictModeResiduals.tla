---- MODULE StrictModeResiduals ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
EXTENDS Naturals, Sequences

CONSTANTS Budget, Focus
Modes == {"dev", "prod"}
Names == {"layout", "update", "readers", "reconnect", "render"}
Cells == {[mode |-> m, name |-> n] : m \in Modes, n \in Names}
Edge == {
  [mode |-> "prod", name |-> "layout"],
  [mode |-> "prod", name |-> "update"],
  [mode |-> "dev", name |-> "readers"],
  [mode |-> "dev", name |-> "reconnect"],
  [mode |-> "dev", name |-> "render"]}
Cases == IF Focus = "all" THEN Cells ELSE Edge

Bodies(m) == IF m = "dev" THEN 2 ELSE 1
Layout(m) ==
  LET n == 2 * Bodies(m)
  IN [parent |-> 2, child |-> 2, parentRenders |-> n, childRenders |-> n,
      events |-> << <<"write", 0>> >>]

Subscribe(dep) == << <<"subscribe", "store", dep>>, <<"subscribe", "effect", dep>> >>
Remove == << <<"unsubscribe", "store", 0>>, <<"unsubscribe", "effect", 0>> >>
Gap(dep) == Remove \o << <<"write", 0>> >> \o Subscribe(dep)
Update(m) ==
  LET replay == m = "dev"
      mounted == IF replay THEN 4 ELSE 1
      written == IF mounted = 1 THEN 4 ELSE mounted + 1
      history == Subscribe(0) \o (IF replay THEN Gap(0) ELSE <<>>)
  IN [mount |-> mounted, store |-> written, held |-> 1, follow |-> <<9, 9>>,
      events |-> history \o << <<"update">> >> \o Gap(1) \o << <<"write", 2>> >>]

Readers(m, reconnect) ==
  LET replay == m = "dev"
      active == IF reconnect THEN 1 ELSE 0
      value == IF replay THEN 7 ELSE 1
      n == IF replay THEN 2 * Bodies(m) ELSE Bodies(m)
  IN [values |-> <<value, value>>, renders |-> <<n, n>>,
      events |-> IF replay THEN << <<"write", active>> >> ELSE <<>>]

Observe(m, n) ==
  CASE n = "layout" -> Layout(m)
    [] n = "update" -> Update(m)
    [] n = "readers" -> Readers(m, FALSE)
    [] n = "reconnect" -> Readers(m, TRUE)
    [] n = "render" -> [published |-> 3, values |-> IF m = "dev" THEN <<1, 3, 3>> ELSE <<1, 3>>]

VARIABLES remaining, seen, mode, name, observation
vars == <<remaining, seen, mode, name, observation>>
Public == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}
Init ==
  /\ remaining = Budget
  /\ seen = FALSE
  /\ mode = "none"
  /\ name = "none"
  /\ observation = "none"
Next ==
  /\ remaining > 0
  /\ remaining' = remaining - 1
  /\ seen' = TRUE
  /\ \E cell \in Cases :
       /\ mode' = cell.mode
       /\ name' = cell.name
       /\ observation' = Observe(cell.mode, cell.name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0024#b6 @invariant INV-REPLAY
LayoutInterleave ==
  seen /\ name = "layout" =>
    /\ Public!LayoutWrite(2, observation.events[1][2], observation.parent, observation.child)
    /\ observation.parentRenders = (IF mode = "dev" THEN 4 ELSE 2)
    /\ observation.childRenders = observation.parentRenders
    /\ observation.events = << <<"write", 0>> >>

\* @ref LLP 0024#b6 @invariant INV-REPLAY
UpdateResubscribe ==
  seen /\ name = "update" =>
    LET e == observation.events
        i == Len(e) - 6
    IN /\ observation.mount = (IF mode = "dev" THEN 4 ELSE 1)
       /\ SubSeq(e, i, Len(e)) =
            << <<"update">>, <<"unsubscribe", "store", 0>>, <<"unsubscribe", "effect", 0>>,
               <<"write", 0>>, <<"subscribe", "store", 1>>, <<"subscribe", "effect", 1>>,
               <<"write", 2>> >>
       /\ Public!Resubscribe(IF mode = "dev" THEN 5 ELSE 4, e[i+3][2],
                              observation.store, 1, observation.held, 9, observation.follow)

\* @ref LLP 0024#b6 @invariant INV-REPLAY
TwoReaders ==
  seen /\ name \in {"readers", "reconnect"} =>
    IF mode = "dev" THEN
      /\ observation.renders = <<4, 4>>
      /\ Len(observation.events) = 1 /\ observation.events[1][1] = "write"
      /\ Public!TwoReaders(7, IF name = "readers" THEN 0 ELSE 1,
                           observation.events[1][2], observation.values)
    ELSE
      /\ observation.values = <<1, 1>> /\ observation.renders = <<1, 1>>
      /\ observation.events = <<>>

\* @ref LLP 0024#b6 @invariant INV-REPLAY
RenderInterleave ==
  seen /\ name = "render" =>
    Public!RenderWrite(1, 3, mode = "dev", observation.values, observation.published)
====
