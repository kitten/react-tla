---- MODULE CompilerTools ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("lenses", [start |-> [line |-> 0, character |-> 15], point |-> TRUE,
       title |-> "Optimized by React Compiler", command |-> "todo",
       cleared |-> TRUE, html |-> "<span>7</span>"])
  \/ Step("locked", [listed |-> TRUE, code |-> "-32603"])
  \/ Step("aligned", [html |-> "<span>7</span>", bailout |-> TRUE, syntaxError |-> TRUE])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0438#b1
EditorLens ==
  /\ phase \in {"start", "lenses", "locked", "aligned"}
  /\ IF phase = "start" THEN result = <<>> ELSE ~ENABLED Next
  /\ (phase = "start" => ENABLED (Next /\ phase' = "lenses"))
  /\ phase = "lenses" =>
       /\ result.point /\ result.start.line = 0 /\ result.start.character = 15
       /\ result.title = "Optimized by React Compiler" /\ result.command = "todo"
       /\ result.cleared /\ result.html = "<span>7</span>"

\* @ref LLP 0438#b2
CompileTransport ==
  /\ (phase = "start" => \A tag \in {"locked", "aligned"} : ENABLED (Next /\ phase' = tag))
  /\ phase = "locked" => result.listed /\ result.code = "-32603"
  /\ phase = "aligned" => result.bailout /\ result.syntaxError /\ result.html = "<span>7</span>"
====
