---- MODULE ElementRecord ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactJSXElement.js.
EXTENDS Naturals, TLC
CONSTANTS Budget, Cases
VARIABLES left, observed, result
vars == <<left, observed, result>>

Make(kind, key, label, ref, child) ==
  [type |-> kind, key |-> key, label |-> label, ref |-> ref,
   child |-> child, childIsArray |-> FALSE, hasPropKey |-> FALSE, tag |-> "element"]

Create(kind, key, label, ref, configChild, argChild) ==
  Make(kind, ToString(key), label, ref, IF argChild = "absent" THEN configChild ELSE argChild)
JSX(kind, explicit, configKey, label, ref, child) ==
  Make(kind, IF configKey = "absent" THEN explicit ELSE configKey, label, ref, child)
Clone(old, key, label, ref, child) ==
  Make(old.type, IF key = "absent" THEN old.key ELSE key,
    IF label = "absent" THEN old.label ELSE label,
    IF ref = "absent" THEN old.ref ELSE ref,
    IF child = "absent" THEN old.child ELSE child)
Valid(record) == record.tag = "element"

Source == Make("span", "old", "keep", "first", "original")
Examples ==
  [ create |-> Create("span", 7, "keep", "first", "config", "argument"),
    jsxKey |-> JSX("span", "arg", "spread", "keep", "first", "config"),
    jsxArgument |-> JSX("span", "arg", "absent", "keep", "first", "config"),
    jsxStatic |-> [JSX("span", "arg", "absent", "keep", "first", "config") EXCEPT !.childIsArray = TRUE],
    clone |-> Clone(Source, "new", "changed", "absent", "replacement"),
    cloneNullRef |-> Clone(Source, "absent", "absent", "null", "absent"),
    ordinary |-> [Source EXCEPT !.tag = "object"] ]
Expected ==
  [ create |-> <<"span", "7", "keep", "first", "argument">>,
    jsxKey |-> <<"span", "spread", "keep", "first", "config">>,
    jsxArgument |-> <<"span", "arg", "keep", "first", "config">>,
    jsxStatic |-> <<"span", "arg", "keep", "first", "config">>,
    clone |-> <<"span", "new", "changed", "first", "replacement">>,
    cloneNullRef |-> <<"span", "old", "keep", "null", "original">>,
    ordinary |-> <<"span", "old", "keep", "first", "original">> ]

Fields(record) == <<record.type, record.key, record.label, record.ref, record.child>>
Init == left = Budget /\ observed = "none" /\ result = Source
Probe(name) == observed' = name /\ result' = Examples[name]
Next == /\ left > 0 /\ left' = left - 1
        /\ \E name \in Cases : Probe(name)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0326#b1
Construction == observed \in {"create", "jsxKey", "jsxArgument", "jsxStatic"} =>
  /\ Fields(result) = Expected[observed]
  /\ ~result.hasPropKey
  /\ result.childIsArray = (observed = "jsxStatic")

\* @ref LLP 0326#b2
Cloning == observed \in {"clone", "cloneNullRef"} => Fields(result) = Expected[observed]

\* @ref LLP 0326#b3
Brand == observed # "none" => Valid(result) = (observed # "ordinary")
====
