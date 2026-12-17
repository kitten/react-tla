---- MODULE PluginEntry ----
EXTENDS Naturals, Sequences
VARIABLES rust, dev, size, step, event, emitted, outcome, values, reused, falsy, binding
vars == <<rust, dev, size, step, event, emitted, outcome, values, reused, falsy, binding>>
Samples == <<"infer","optIn","optOut","annotation","all","invalid","panic","target18","noEmit","badTarget","lint">>
Init ==
  /\ rust \in BOOLEAN /\ dev \in BOOLEAN /\ size = 0 /\ step = 0 /\ event = "none" /\ emitted = "none"
  /\ outcome = "start" /\ values = <<>> /\ reused = <<>> /\ falsy = <<>>
  /\ binding = IF rust THEN "parse-error" ELSE "js"
Compile ==
  /\ step < Len(Samples) /\ step' = step + 1 /\ UNCHANGED <<rust, dev, binding>>
  /\ LET item == Samples[step']
         error == item \in {"invalid","panic"}
         ok == item \in {"optIn","all","target18","noEmit","lint"}
     IN /\ event' = IF error THEN "CompileError" ELSE IF ok THEN "CompileSuccess" ELSE "none"
        /\ outcome' = CASE item = "panic" -> "hooks"
                         [] item = "badTarget" /\ ~rust -> "target"
                         [] OTHER -> "rendered"
        /\ emitted' = IF ~ok \/ item = "lint" \/ (rust /\ item = "noEmit") THEN "none"
                       ELSE IF item = "target18" THEN "compat" ELSE "native"
        /\ size' = IF emitted' = "none" THEN 0 ELSE IF dev /\ ~rust THEN 3 ELSE 2
        /\ falsy' = IF item = "invalid" THEN <<1,1,0>> ELSE <<>>
        /\ values' = IF outcome' = "rendered" THEN <<2,2,3>> ELSE <<>>
        /\ reused' = IF outcome' = "rendered" THEN <<emitted' # "none", FALSE>> ELSE <<>>
Spec == Init /\ [][Compile]_vars
\* @ref LLP 0440#b1
EntryPolicy ==
  /\ (step \in {1,3,4} => event = "none" /\ emitted = "none")
  /\ (step \in {2,5,8,9} => event = "CompileSuccess")
  /\ (step \in {6,7} => event = "CompileError" /\ emitted = "none")
  /\ (step = 11 => event = "CompileSuccess" /\ emitted = "none")
  /\ (step = 6 => outcome = "rendered" /\ falsy = <<1,1,0>>)
  /\ (step = 7 => outcome = "hooks")
  /\ (step = 10 => outcome = IF rust THEN "rendered" ELSE "target")
\* @ref LLP 0440#b2
NativeBridge ==
  /\ binding = IF ~rust THEN "js" ELSE "parse-error"
  /\ (step = 9 => emitted = IF rust THEN "none" ELSE "native")
\* @ref LLP 0440#b3
EmittedCache ==
  /\ (emitted # "none" => size = IF rust \/ ~dev THEN 2 ELSE 3)
  /\ (step = 8 => emitted = "compat")
  /\ (step \in {2,5} => emitted = "native")
  /\ (step > 0 /\ step # 7 /\ (step # 10 \/ rust) =>
       /\ values = <<2,2,3>>
       /\ reused = <<step \in {2,5,8} \/ (step = 9 /\ ~rust), FALSE>>)
====
