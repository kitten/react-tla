---- MODULE TypePredicates ----
EXTENDS Naturals, Sequences
VARIABLES input, step, valid, category
vars == <<input,step,valid,category>>
Wrappers == {"Memo","Lazy","ForwardRef","ContextProvider","ContextConsumer"}
Builtins == {"Fragment","StrictMode","Suspense","SuspenseList","Profiler"}
Other == {"host","fn","reference","module"}
Invalid == {"activity","scope","hidden","tracing","record","nil","number","element","portal"}
Init ==
  /\ input \in Wrappers \cup Builtins \cup Other \cup Invalid \cup {"view"}
  /\ step = 0 /\ valid = FALSE /\ category = <<>>
Inspect ==
  /\ step = 0 /\ step' = 1
  /\ valid' = (input \notin Invalid)
  /\ category' = CASE input = "element" -> <<"Element",TRUE,"none">>
                   [] input = "portal" -> <<"Portal",FALSE,"Portal">>
                   [] OTHER -> <<"none",FALSE,"none">>
  /\ UNCHANGED input
Wrap ==
  /\ step = 1 /\ valid /\ step' = 2
  /\ LET kind == IF input \in Other THEN "Element" ELSE input
     IN category' = <<kind,TRUE,IF input \in Wrappers \cup Builtins THEN kind ELSE "none">>
  /\ UNCHANGED <<input,valid>>
Spec == Init /\ [][Inspect \/ Wrap]_vars

\* @ref LLP 0428#b3
ElementCategory ==
  /\ (step = 0 => category = <<>>)
  /\ (step = 1 =>
        category = (IF input = "portal" THEN <<"Portal",FALSE,"Portal">>
                    ELSE IF input = "element" THEN <<"Element",TRUE,"none">>
                    ELSE <<"none",FALSE,"none">>))
  /\ (step = 2 =>
        category = (CASE input = "view" -> <<"view",TRUE,"none">>
                      [] input \in {"host","fn","module","reference"} -> <<"Element",TRUE,"none">>
                      [] OTHER -> <<input,TRUE,input>>))
\* @ref LLP 0428#b4
AdmissibleType ==
  /\ input \in {"Memo","ForwardRef","Lazy","ContextProvider","ContextConsumer",
                  "Fragment","Profiler","StrictMode","Suspense","SuspenseList",
                  "fn","host","module","reference","view","activity","hidden","scope",
                  "tracing","record","nil","number","element","portal"}
  /\ (ENABLED Inspect) = (step = 0)
  /\ (ENABLED Wrap) = (step = 1 /\ valid)
  /\ ~ENABLED ((Inspect \/ Wrap) /\ (input' # input \/ step' # step + 1))
  /\ valid = (step > 0 /\ input \in {"Memo","Lazy","ForwardRef","ContextConsumer","ContextProvider",
                                      "Fragment","StrictMode","Profiler","SuspenseList","Suspense",
                                      "fn","host","view","reference","module"})
====
