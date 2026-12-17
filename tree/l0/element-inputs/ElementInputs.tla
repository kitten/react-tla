---- MODULE ElementInputs ----
EXTENDS Naturals, Sequences

VARIABLES pin, server, dev, api, step, available, fields, selected, key
vars == <<pin, server, dev, api, step, available, fields, selected, key>>
Classic == api = "create"
Cases == <<"missing", "null", "pair", "empty", "symbol", "throw", "defer",
            "explicit", "spread", "both", "undefined", "inherited">>
Init ==
  /\ pin \in BOOLEAN /\ dev \in BOOLEAN /\ server \in BOOLEAN
  /\ api \in IF dev THEN {"create","jsx","jsxs","jsxDEV"} ELSE {"create","jsx","jsxs"}
  /\ step = 0 /\ available = pin
  /\ fields = <<>> /\ selected = <<>> /\ key = "none"

Resolve(k) ==
  CASE k = "symbol" -> "TypeError"
    [] k = "null" -> "null"
    [] k = "empty" -> ""
    [] k = "inherited" -> "base"
    [] pin /\ k = "spread" -> IF Classic \/ dev THEN "optimistic" ELSE "TypeError"
    [] pin /\ k = "explicit" -> "optimistic"
    [] k = "both" -> IF pin /\ ~Classic /\ ~dev THEN "optimistic" ELSE "own"
    [] k \in {"throw","pair","spread"} -> "own"
    [] OTHER -> IF Classic THEN "none" ELSE "arg"

Construct ==
  /\ step < Len(Cases)
  /\ step' = step + 1
  /\ UNCHANGED <<pin, server, dev, api, available>>
  /\ LET k == Cases[step']
         reuse == ~Classic /\ k \in {"missing","defer","explicit"}
         fail == k = "throw" \/ (k = "defer" /\ Classic)
         content == IF k = "null" THEN "null" ELSE IF k = "pair" THEN "two"
                    ELSE IF Classic THEN "fallback" ELSE "undefined"
     IN /\ key' = IF fail THEN "thrown" ELSE Resolve(k)
        /\ fields' = IF fail \/ key' = "TypeError" THEN <<>>
                      ELSE <<reuse, IF reuse THEN 0 ELSE 1, reuse, reuse, ~Classic /\ ~reuse, reuse>>
        /\ selected' = IF fields' = <<>> THEN <<>>
                        ELSE <<IF k = "defer" THEN "thrown" ELSE content,
                              IF k = "pair" THEN "two" ELSE IF k = "null" THEN "null"
                              ELSE IF Classic THEN "defaultChild" ELSE "undefined">>
Spec == Init /\ [][Construct]_vars
Kind == IF step = 0 THEN "start" ELSE Cases[step]
\* @ref LLP 0410#b1
DefaultChoice ==
  Classic /\ selected # <<>> =>
    selected = CASE Kind = "null" -> <<"null","null">>
                 [] Kind = "pair" -> <<"two","two">>
                 [] OTHER -> <<"fallback","defaultChild">>
\* @ref LLP 0410#b2
DescriptorCopy ==
  /\ (Kind \in {"throw","defer"} =>
       (key = "thrown") = (Classic \/ Kind = "throw"))
  /\ (fields # <<>> =>
       /\ fields = IF Classic THEN <<FALSE,1,FALSE,FALSE,FALSE,FALSE>>
                   ELSE IF Kind \in {"missing","defer","explicit"}
                        THEN <<TRUE,0,TRUE,TRUE,FALSE,TRUE>>
                        ELSE <<FALSE,1,FALSE,FALSE,TRUE,FALSE>>
       /\ (~Classic => selected = CASE Kind = "defer" -> <<"thrown","undefined">>
                                   [] Kind = "null" -> <<"null","null">>
                                   [] Kind = "pair" -> <<"two","two">>
                                   [] OTHER -> <<"undefined","undefined">>))
\* @ref LLP 0410#b2
SpecialKeys ==
  /\ (Kind = "empty" => key = "")
  /\ (Kind = "null" => key = "null")
  /\ (Kind = "symbol" => key = "TypeError")
  /\ (Kind = "inherited" => key = "base")
  /\ (Kind \in {"missing","undefined"} => key = IF Classic THEN "none" ELSE "arg")
\* @ref LLP 0410#b3
OptimisticInput ==
  /\ available = pin
  /\ (Kind = "explicit" => key = IF pin THEN "optimistic" ELSE IF Classic THEN "none" ELSE "arg")
  /\ (Kind = "spread" => key = IF ~pin THEN "own"
                              ELSE IF dev \/ Classic THEN "optimistic" ELSE "TypeError")
  /\ (Kind = "both" => key = IF pin /\ ~dev /\ ~Classic THEN "optimistic" ELSE "own")
====
