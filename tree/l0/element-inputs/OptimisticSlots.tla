---- MODULE OptimisticSlots ----
EXTENDS Naturals, Sequences
VARIABLES pin, word, step, ids
vars == <<pin, word, step, ids>>
Init == /\ pin \in BOOLEAN /\ word \in {"one","pair","swap","forced"}
        /\ step = 0 /\ ids = <<>>
Publish ==
  /\ step < 3 /\ step' = step + 1 /\ UNCHANGED <<pin, word>>
  /\ ids' = CASE step = 0 -> IF word = "one" THEN <<1>> ELSE <<1,2>>
               [] word = "swap" -> <<2,3>>
               [] word = "one" -> IF pin /\ step = 1 THEN ids ELSE <<ids[1]+1>>
               [] word = "pair" /\ pin -> ids
               [] word = "forced" /\ pin /\ step = 2 -> ids
               [] OTHER -> <<IF step = 1 THEN 3 ELSE 4, ids[2]>>
Spec == Init /\ [][Publish]_vars
\* @ref LLP 0410#b3
SingleReplacement ==
  word = "one" /\ step > 0 => ids = <<IF pin /\ step > 1 THEN step - 1 ELSE step>>
\* @ref LLP 0410#b3
ArrayReplacement ==
  /\ (word = "pair" /\ step > 1 => ids = IF pin THEN <<1,2>> ELSE <<step+1,2>>)
  /\ (word = "forced" /\ step > 1 => ids = IF pin THEN <<3,2>> ELSE <<step+1,2>>)
\* @ref LLP 0410#b3
ExactMatch == word = "swap" /\ step > 1 => ids = <<2,3>>
====
