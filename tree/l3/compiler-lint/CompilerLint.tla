---- MODULE CompilerLint ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Step(kind, value) == phase = "start" /\ phase' = kind /\ result' = value
Next ==
  \/ Step("react-compiler", [clock |-> << <<"react-compiler/purity", 2, 48>> >>,
       clean |-> <<>>, deps |-> <<>>, branch |-> <<>>, html |-> "<span>7</span>"])
  \/ Step("react-hooks", [clock |-> << <<"react-hooks/purity", 2, 48>> >>,
       clean |-> <<>>, deps |-> << <<"react-hooks/exhaustive-deps", 1, 74>> >>,
       branch |-> << <<"react-hooks/rules-of-hooks", 2, 43>> >>, html |-> "<span>7</span>"])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0436#b1
CompilerDiagnostic ==
  /\ phase \in {"start", "react-compiler", "react-hooks"}
  /\ IF phase = "start" THEN result = <<>> ELSE ~ENABLED Next
  /\ (phase = "start" => ENABLED (Next /\ phase' = "react-compiler"))
  /\ phase = "react-compiler" =>
       /\ result.clock = << <<"react-compiler/purity", 2, 48>> >>
       /\ result.clean = <<>> /\ result.deps = <<>> /\ result.branch = <<>>
       /\ result.html = "<span>7</span>"

\* @ref LLP 0436#b2
HookDiagnostics ==
  /\ (phase = "start" => ENABLED (Next /\ phase' = "react-hooks"))
  /\ phase = "react-hooks" =>
       /\ result.branch = << <<"react-hooks/rules-of-hooks", 2, 43>> >>
       /\ result.deps = << <<"react-hooks/exhaustive-deps", 1, 74>> >>
       /\ result.clock = << <<"react-hooks/purity", 2, 48>> >>
       /\ result.clean = <<>> /\ result.html = "<span>7</span>"
====
