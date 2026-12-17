---- MODULE UseStateBailout ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* One mounted useState. Object.is bailout, not the UpdateQueue renderPhase
\* adjustment. passive, layout and event share the non-render path.
EXTENDS Naturals

CONSTANTS Budget, Focus

NonRender == {"passive", "layout", "event"}
Classes == {"eqNum", "neqNum", "nanNan", "nanNum", "zeroZero", "negNeg",
  "negPos", "posNeg", "upEq", "upNeq"}
MountNames == {"plain", "lazy", "lazyUpdate", "storeFn", "callFn",
  "secondArg", "stable", "nested"}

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

EagerImpl(site, class, pending) ==
  site # "render" /\ pending = "none" /\ ObjectIs(Offer(class, Base(class)), Base(class))

EnteredImpl(site, class, pending) ==
  site = "render" \/ ~EagerImpl(site, class, pending)

PublishedImpl(site, class, pending) ==
  IF site = "render" THEN TRUE
  ELSE IF EagerImpl(site, class, pending) THEN FALSE
  ELSE ~ObjectIs(StoredImpl(class, pending), Base(class))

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

OracleEager(site, class, pending) ==
  site \in NonRender /\ pending = "none" /\ Equal(class)

OracleEntered(site, class, pending) ==
  site = "render" \/ ~OracleEager(site, class, pending)

OraclePublished(site, class, pending) ==
  IF site = "render" THEN TRUE
  ELSE IF pending = "queued" THEN ~Restores(class)
  ELSE ~Equal(class)

MountInits(name) ==
  IF name \in {"lazy", "lazyUpdate", "storeFn", "callFn"} THEN 1 ELSE 0

MountStored(name) ==
  CASE name = "plain" -> "four"
    [] name = "lazy" -> "eight"
    [] name = "lazyUpdate" -> "ten"
    [] name = "storeFn" -> "fn"
    [] name = "callFn" -> "fortytwo"
    [] name = "secondArg" -> "seven"
    [] name = "stable" -> "same"
    [] name = "nested" -> "zero"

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
  [kind |-> "mount", site |-> "mount", class |-> "lazy", pending |-> "none"]}
Cases == IF Focus = "all" THEN Full ELSE Edge

VARIABLES remaining, kind, site, class, pending, eager, entered, published, stored, inits, failed
vars == <<remaining, kind, site, class, pending, eager, entered, published, stored, inits, failed>>

Init ==
  /\ remaining = Budget
  /\ kind = "none"
  /\ site = "none"
  /\ class = "none"
  /\ pending = "none"
  /\ eager = FALSE
  /\ entered = FALSE
  /\ published = FALSE
  /\ stored = "none"
  /\ inits = 0
  /\ failed = FALSE

Probe ==
  \E cell \in Cases :
    /\ kind' = cell.kind
    /\ site' = cell.site
    /\ class' = cell.class
    /\ pending' = cell.pending
    /\ IF cell.kind = "dispatch"
       THEN /\ eager' = EagerImpl(cell.site, cell.class, cell.pending)
            /\ entered' = EnteredImpl(cell.site, cell.class, cell.pending)
            /\ published' = PublishedImpl(cell.site, cell.class, cell.pending)
            /\ stored' = StoredImpl(cell.class, cell.pending)
            /\ inits' = 0
            /\ failed' = FALSE
       ELSE /\ eager' = FALSE
            /\ entered' = FALSE
            /\ published' = FALSE
            /\ stored' = MountStored(cell.class)
            /\ inits' = MountInits(cell.class)
            /\ failed' = (cell.class = "nested")

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0332#b1
ClearLaneBailout ==
  kind # "dispatch" \/ site \notin NonRender \/ pending # "none" \/
    (eager = OracleEager(site, class, pending) /\
     entered = OracleEntered(site, class, pending) /\
     published = OraclePublished(site, class, pending) /\
     stored = OracleStored(class, pending))

\* @ref LLP 0332#b2
PendingWork ==
  kind # "dispatch" \/ site \notin NonRender \/ pending = "none" \/
    (~eager /\ entered /\
     published = OraclePublished(site, class, pending) /\
     stored = OracleStored(class, pending))

\* @ref LLP 0332#b3
RenderPhase ==
  kind # "dispatch" \/ site # "render" \/
    (~eager /\ entered /\ published /\ stored = OracleStored(class, pending))

\* @ref LLP 0332#b4
MountEdges ==
  kind # "mount" \/
    (inits = (IF class \in {"lazy", "lazyUpdate", "storeFn", "callFn"} THEN 1 ELSE 0) /\
     stored = (CASE class = "plain" -> "four"
       [] class = "lazy" -> "eight"
       [] class = "lazyUpdate" -> "ten"
       [] class = "storeFn" -> "fn"
       [] class = "callFn" -> "fortytwo"
       [] class = "secondArg" -> "seven"
       [] class = "stable" -> "same"
       [] class = "nested" -> "zero") /\
     failed = (class = "nested"))

\* @ref LLP 0332#b1 @invariant INV-OBJECTIS
ValuePreserved ==
  kind # "dispatch" \/ pending = "queued" \/ ~Equal(class) \/ stored = Base(class)
====
