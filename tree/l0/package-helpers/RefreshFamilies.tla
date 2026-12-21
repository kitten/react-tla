---- MODULE RefreshFamilies ----
EXTENDS Naturals
VARIABLES edit, step, decision, current
vars == <<edit,step,decision,current>>
Init ==
  /\ edit \in {"same","hook","forced","nested","class","wrap","compare","kind","transform","production"}
  /\ step = 0 /\ decision = "" /\ current = ""
Next ==
  /\ step < (IF edit = "transform" THEN 3 ELSE 1)
  /\ LET n == step + 1
         blocked == edit = "production"
         mounted == edit = "transform"
         preserve == edit = "same" \/ (mounted /\ n = 2)
     IN /\ step' = n
        /\ decision' = CASE blocked -> "blocked"
                         [] mounted /\ n = 1 -> ""
                         [] preserve -> "keep"
                         [] OTHER -> "reset"
        /\ current' = CASE blocked -> ""
                        [] ~mounted -> "next"
                        [] n = 1 -> "A7"
                        [] preserve -> "B7"
                        [] OTHER -> "C0"
  /\ UNCHANGED edit
Spec == Init /\ [][Next]_vars

\* @ref LLP 0429#b1
FamilyPolicy ==
  /\ (ENABLED Next) = (step < (IF edit = "transform" THEN 3 ELSE 1))
  /\ ~ENABLED (Next /\ (edit' # edit \/ step' # step + 1))
  /\ edit \in {"same","hook","nested","forced","class","wrap","compare","kind","transform","production"}
  /\ (step = 0 => current = "" /\ decision = "")
  /\ step > 0 /\ edit \notin {"production","transform"} =>
    current = "next" /\ decision = (IF edit = "same" THEN "keep" ELSE "reset")
\* @ref LLP 0429#b2
TransformState ==
  edit = "transform" =>
    /\ (step = 1 => current = "A7" /\ decision = "")
    /\ (step = 2 => current = "B7" /\ decision = "keep")
    /\ (step = 3 => current = "C0" /\ decision = "reset")
\* @ref LLP 0429#b3
DevelopmentOnly ==
  edit = "production" /\ step = 1 => decision = "blocked" /\ current = ""
====
