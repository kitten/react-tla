---- MODULE UseReducerBailout ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* One mounted useReducer. dispatchReducerAction does not take the useState
\* eager return. UpdateQueue still retires no-ops by kind identity.
EXTENDS Naturals

CONSTANTS Budget, Focus

NonRender == {"passive", "layout", "event"}
Classes == {"eqNum", "neqNum", "nanNan", "nanNum", "zeroZero", "negNeg",
  "negPos", "posNeg", "upEq", "upNeq"}
MountNames == {"plain", "init", "initUpdate", "storeFn", "callInit",
  "secondDev", "secondProd", "stable", "nested", "strictDev", "strictProd"}

Equal(class) == class \in {"eqNum", "nanNan", "zeroZero", "negNeg", "upEq"}
Restores(class) == class \in {"eqNum", "nanNan", "zeroZero", "negNeg"}

Base(class) ==
  CASE class \in {"eqNum", "neqNum", "upEq", "upNeq"} -> "one"
    [] class \in {"nanNan", "nanNum"} -> "NaN"
    [] class \in {"zeroZero", "posNeg"} -> "pos0"
    [] OTHER -> "neg0"

\* Identity tokens. NaN is one token. Positive and negative zero are not.
ObjectIs(a, b) == a = b

Offer(class, current) ==
  CASE class = "eqNum" -> "one"
    [] class = "neqNum" -> "two"
    [] class = "nanNan" -> "NaN"
    [] class = "nanNum" -> "one"
    [] class = "zeroZero" -> "pos0"
    [] class = "negNeg" -> "neg0"
    [] class = "negPos" -> "pos0"
    [] class = "posNeg" -> "neg0"
    [] class = "upEq" -> current
    [] class = "upNeq" -> IF current = "one" THEN "two" ELSE "ten"

Input(class, pending) == IF pending = "queued" THEN "nine" ELSE Base(class)

StoredImpl(class, pending) ==
  LET input == Input(class, pending)
      offer == Offer(class, input)
  IN IF ObjectIs(offer, input) THEN input ELSE offer

EagerImpl(site, class, pending) == FALSE

RendersImpl(site) == IF site = "render" THEN 2 ELSE 1

FramesImpl(site, class, pending) ==
  IF site = "render" THEN 1
  ELSE IF ObjectIs(StoredImpl(class, pending), Base(class)) THEN 0 ELSE 1

Direct(class) ==
  CASE class = "neqNum" -> "two"
    [] class = "nanNum" -> "one"
    [] class = "negPos" -> "pos0"
    [] class = "posNeg" -> "neg0"
    [] class = "upNeq" -> "two"
    [] OTHER -> Base(class)

Queued(class) ==
  CASE class = "eqNum" -> "one"
    [] class = "neqNum" -> "two"
    [] class = "nanNan" -> "NaN"
    [] class = "nanNum" -> "one"
    [] class = "zeroZero" -> "pos0"
    [] class = "negNeg" -> "neg0"
    [] class = "negPos" -> "pos0"
    [] class = "posNeg" -> "neg0"
    [] class = "upEq" -> "nine"
    [] class = "upNeq" -> "ten"

OracleStored(class, pending) ==
  IF pending = "queued" THEN Queued(class) ELSE Direct(class)

OraclePublished(site, class, pending) ==
  IF site = "render" THEN TRUE
  ELSE IF pending = "queued" THEN ~Restores(class)
  ELSE ~Equal(class)

InitialArg(name) ==
  CASE name = "storeFn" -> "fn"
    [] name = "callInit" -> "null"
    [] name \in {"secondDev", "secondProd", "nested"} -> "zero"
    [] OTHER -> "four"

InitCalls(name, arg) ==
  CASE name = "strictDev" -> <<"body", arg, arg, "body">>
    [] name = "strictProd" -> <<"body", arg>>
    [] name \in {"init", "initUpdate", "callInit"} -> <<arg>>
    [] OTHER -> <<>>

MountStored(name, arg) ==
  CASE name = "init" -> IF arg = "four" THEN "eight" ELSE "wrong"
    [] name = "initUpdate" -> "ten"
    [] name = "callInit" -> "fortytwo"
    [] name \in {"secondDev", "secondProd"} -> "seven"
    [] name = "stable" -> "same"
    [] OTHER -> arg

NonRenderCells == {[kind |-> "dispatch", site |-> s, class |-> c, pending |-> p] :
  s \in NonRender, c \in Classes, p \in {"none", "queued", "lane"}}
RenderCells == {[kind |-> "dispatch", site |-> "render", class |-> c, pending |-> p] :
  c \in Classes, p \in {"none", "queued"}}
MountCells == {[kind |-> "mount", site |-> "mount", class |-> name, pending |-> "none"] :
  name \in MountNames}
Full == NonRenderCells \cup RenderCells \cup MountCells
Edge == {
  [kind |-> "dispatch", site |-> "event", class |-> "eqNum", pending |-> "none"],
  [kind |-> "dispatch", site |-> "event", class |-> "negPos", pending |-> "none"],
  [kind |-> "dispatch", site |-> "event", class |-> "nanNan", pending |-> "none"],
  [kind |-> "dispatch", site |-> "event", class |-> "eqNum", pending |-> "lane"],
  [kind |-> "dispatch", site |-> "passive", class |-> "upEq", pending |-> "queued"],
  [kind |-> "dispatch", site |-> "layout", class |-> "zeroZero", pending |-> "none"],
  [kind |-> "dispatch", site |-> "render", class |-> "eqNum", pending |-> "none"],
  [kind |-> "mount", site |-> "mount", class |-> "init", pending |-> "none"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, kind, site, class, pending, eager, renders, frames,
  stored, calls, callbackCalls, warnings, failed
vars == <<remaining, kind, site, class, pending, eager, renders, frames,
  stored, calls, callbackCalls, warnings, failed>>

Init ==
  /\ remaining = Budget
  /\ kind = "none"
  /\ site = "none"
  /\ class = "none"
  /\ pending = "none"
  /\ eager = FALSE
  /\ renders = 0
  /\ frames = 0
  /\ stored = "none"
  /\ calls = <<>>
  /\ callbackCalls = 0
  /\ warnings = 0
  /\ failed = FALSE

Probe ==
  \E cell \in Cases :
    /\ kind' = cell.kind
    /\ site' = cell.site
    /\ class' = cell.class
    /\ pending' = cell.pending
    /\ callbackCalls' = 0
    /\ warnings' = IF cell.class = "secondDev" THEN 1 ELSE 0
    /\ IF cell.kind = "dispatch"
       THEN /\ eager' = EagerImpl(cell.site, cell.class, cell.pending)
            /\ renders' = RendersImpl(cell.site)
            /\ frames' = FramesImpl(cell.site, cell.class, cell.pending)
            /\ stored' = StoredImpl(cell.class, cell.pending)
            /\ calls' = <<>>
            /\ failed' = FALSE
       ELSE /\ eager' = FALSE
            /\ renders' = 0
            /\ frames' = 0
            /\ stored' = MountStored(cell.class, InitialArg(cell.class))
            /\ calls' = InitCalls(cell.class, InitialArg(cell.class))
            /\ failed' = (cell.class = "nested")

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0333#b1
ClearLaneRender ==
  kind # "dispatch" \/ site \notin NonRender \/ pending # "none" \/
    (~eager /\ renders = 1 /\
     frames = (IF OraclePublished(site, class, pending) THEN 1 ELSE 0) /\
     stored = OracleStored(class, pending))

\* @ref LLP 0333#b2
PendingWork ==
  kind # "dispatch" \/ site \notin NonRender \/ pending = "none" \/
    (~eager /\ renders = 1 /\
     frames = (IF OraclePublished(site, class, pending) THEN 1 ELSE 0) /\
     stored = OracleStored(class, pending))

\* @ref LLP 0333#b3
RenderPhase ==
  kind # "dispatch" \/ site # "render" \/
    (~eager /\ renders = 2 /\ frames = 1 /\ stored = OracleStored(class, pending))

\* @ref LLP 0333#b4
MountEdges ==
  kind # "mount" \/
    (callbackCalls = 0 /\
     warnings = (IF class = "secondDev" THEN 1 ELSE 0) /\
     calls = (CASE class \in {"init", "initUpdate"} -> <<"four">>
       [] class = "callInit" -> <<"null">>
       [] class = "strictDev" -> <<"body", "four", "four", "body">>
       [] class = "strictProd" -> <<"body", "four">>
       [] OTHER -> <<>>) /\
     stored = (CASE class \in {"plain", "strictDev", "strictProd"} -> "four"
       [] class = "init" -> "eight"
       [] class = "initUpdate" -> "ten"
       [] class = "storeFn" -> "fn"
       [] class = "callInit" -> "fortytwo"
       [] class \in {"secondDev", "secondProd"} -> "seven"
       [] class = "stable" -> "same"
       [] class = "nested" -> "zero") /\
     failed = (class = "nested"))

\* @ref LLP 0333#b1 @invariant INV-OBJECTIS
ValuePreserved ==
  kind # "dispatch" \/
    (IF pending = "queued" THEN class # "upEq" \/ stored = "nine"
     ELSE ~Equal(class) \/ stored = Base(class))

InitializeArgument(arg) == IF arg = "four" THEN "eight" ELSE "fortytwo"
ReduceAction(value, action) ==
  IF action = "sentinel" THEN "nine" ELSE Offer(action, value)
Public == INSTANCE UseReducerContract WITH Initialize <- InitializeArgument, Reduce <- ReduceAction

\* @ref LLP 0333#b5
ContractEquivalence ==
  IF kind = "dispatch" THEN
    LET actions == IF pending = "queued" THEN <<"sentinel", class>> ELSE <<class>>
    IN Public!Dispatch(site, Base(class), actions, stored, renders, frames)
  ELSE IF kind = "mount" /\ class \in {"plain", "storeFn", "init", "callInit"}
       THEN Public!Mount(InitialArg(class), class \in {"init", "callInit"}, calls, stored)
       ELSE TRUE
====
