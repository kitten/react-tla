---- MODULE StrictModeResiduals ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
\* The StrictModeContract field still records one mount window.
\* These cells are the interleavings, the update re-subscribe, and two readers.
EXTENDS Naturals

CONSTANTS Budget, Focus

Modes == {"dev", "prod"}
Names == {"layout", "update", "readers", "render"}
Cells == {[mode |-> m, name |-> n] : m \in Modes, n \in Names}
Edge == {
  [mode |-> "dev", name |-> "layout"],
  [mode |-> "dev", name |-> "update"],
  [mode |-> "dev", name |-> "readers"],
  [mode |-> "prod", name |-> "render"]}
Cases == IF Focus = "all" THEN Cells ELSE Edge

ReplayReaders == TRUE
HeldMisses == TRUE
RenderDouble == TRUE
ListenersClear == TRUE

ParentImpl(mode, name) ==
  IF name = "layout" THEN 2
  ELSE IF name = "render" THEN 3
  ELSE IF name = "readers" /\ mode = "dev" /\ ReplayReaders THEN 7
  ELSE 1

RendersImpl(mode, name) ==
  IF name = "layout" /\ mode = "dev" THEN 4
  ELSE IF name = "readers" /\ mode = "dev" /\ ReplayReaders THEN 4
  ELSE IF name = "render" /\ mode = "dev" /\ RenderDouble THEN 3
  ELSE IF name = "render" THEN 2
  ELSE IF mode = "dev" /\ name = "layout" THEN 4
  ELSE 1

\* layout and readers use RendersImpl for each component.
\* update stores the mount snapshot separately from the post-update snapshot.
MountImpl(mode) == IF mode = "dev" /\ ReplayReaders THEN 4 ELSE 1
StoreImpl(mode) == IF mode = "dev" THEN 5 ELSE 4
HeldImpl(mode) == IF HeldMisses THEN 1 ELSE StoreImpl(mode)
ListenerImpl(cellName) ==
  IF cellName = "update" THEN 1
  ELSE IF ListenersClear THEN 0
  ELSE 1
WroteImpl(mode, name) == name = "readers" /\ mode = "dev" /\ ReplayReaders

ParentOracle(mode, name) ==
  IF name = "layout" THEN 2
  ELSE IF name = "readers" /\ mode = "dev" THEN 7
  ELSE 1

RendersOracle(mode, name) ==
  IF name = "layout" /\ mode = "dev" THEN 4
  ELSE IF name = "readers" /\ mode = "dev" THEN 4
  ELSE IF name = "render" /\ mode = "dev" THEN 3
  ELSE IF name = "render" THEN 2
  ELSE 1

MountOracle(mode) == IF mode = "dev" THEN 4 ELSE 1
StoreOracle(mode) == IF mode = "dev" THEN 5 ELSE 4

VARIABLES remaining, seen, mode, name, parent, child, renders, mount, store, held, listeners, wrote
vars == <<remaining, seen, mode, name, parent, child, renders, mount, store, held, listeners, wrote>>

Init ==
  /\ remaining = Budget
  /\ seen = FALSE
  /\ mode = "none"
  /\ name = "none"
  /\ parent = 0
  /\ child = 0
  /\ renders = 0
  /\ mount = 0
  /\ store = 0
  /\ held = 0
  /\ listeners = 0
  /\ wrote = FALSE

Probe ==
  \E cell \in Cases :
    /\ seen' = TRUE
    /\ mode' = cell.mode
    /\ name' = cell.name
    /\ parent' = ParentImpl(cell.mode, cell.name)
    /\ child' = ParentImpl(cell.mode, cell.name)
    /\ renders' = RendersImpl(cell.mode, cell.name)
    /\ mount' = MountImpl(cell.mode)
    /\ store' = StoreImpl(cell.mode)
    /\ held' = HeldImpl(cell.mode)
    /\ listeners' = ListenerImpl(cell.name)
    /\ wrote' = WroteImpl(cell.mode, cell.name)

Next == remaining > 0 /\ remaining' = remaining - 1 /\ Probe
Spec == Init /\ [][Next]_vars

\* @ref LLP 0024#b6 @invariant INV-REPLAY
LayoutInterleave ==
  ~seen \/ name # "layout" \/
  (parent = 2 /\ child = 2 /\ renders = RendersOracle(mode, "layout") /\
   listeners = 0 /\ parent = ParentOracle(mode, "layout"))

\* @ref LLP 0024#b6 @invariant INV-REPLAY
UpdateResubscribe ==
  ~seen \/ name # "update" \/
  (held = 1 /\ mount = MountOracle(mode) /\ store = StoreOracle(mode) /\ listeners = 1)

\* @ref LLP 0024#b6 @invariant INV-REPLAY
TwoReaders ==
  ~seen \/ name # "readers" \/
  (parent = ParentOracle(mode, "readers") /\ child = parent /\
   renders = RendersOracle(mode, "readers") /\ wrote = (mode = "dev"))

\* @ref LLP 0024#b6 @invariant INV-REPLAY
RenderInterleave ==
  ~seen \/ name # "render" \/
  (parent = 3 /\ renders = RendersOracle(mode, "render"))
====
