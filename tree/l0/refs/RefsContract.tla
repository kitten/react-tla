---- MODULE RefsContract ----
\* What one ref holds after commit.
\* currentInstance: the attached instance, or "clear" when detached.
\* mode: object ref, callback ref, imperative handle, or no ref.
\* held: clear, the instance, or a handle. owed: cleanups not yet run.
\* Render and commit determine tree attachment order. This module has no fiber fields.
EXTENDS Integers

CONSTANTS Instances, Handles, InitialHandle
ASSUME /\ Instances # {}
       /\ InitialHandle \in Handles
       /\ Instances \cap Handles = {}
       /\ "clear" \notin (Instances \cup Handles)

Modes == {"object", "callback", "imperative", "none"}
HostModes == {"object", "callback", "none"}

VARIABLES currentInstance, mode, held, owed
vars == <<currentInstance, mode, held, owed>>
attached == currentInstance # "clear"

Init ==
  /\ currentInstance = "clear"
  /\ mode = "none"
  /\ held = "clear"
  /\ owed = 0

Attach(instance, next) ==
  /\ ~attached
  /\ currentInstance' = instance
  /\ mode' = next
  /\ held' = IF next = "object" \/ next = "callback" THEN instance
             ELSE IF next = "imperative" THEN InitialHandle
             ELSE "clear"
  /\ owed' = IF next = "callback" \/ next = "imperative" THEN 1 ELSE 0

Detach ==
  /\ attached
  /\ currentInstance' = "clear"
  /\ mode' = "none"
  /\ held' = "clear"
  /\ owed' = 0

Retarget(next) ==
  /\ attached
  /\ next \in HostModes
  /\ next # mode \/ mode = "callback"
  /\ mode' = next
  /\ held' = IF next = "none" THEN "clear" ELSE currentInstance
  /\ owed' = IF next = "callback" THEN 1 ELSE 0
  /\ UNCHANGED currentInstance

ReplaceHandle(next) ==
  /\ attached
  /\ mode = "imperative"
  /\ held \in Handles
  /\ next # held
  /\ held' = next
  /\ owed' = 1
  /\ UNCHANGED <<currentInstance, mode>>

Next ==
  \/ \E instance \in Instances, next \in Modes : Attach(instance, next)
  \/ Detach
  \/ \E next \in HostModes : Retarget(next)
  \/ \E next \in Handles : ReplaceHandle(next)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0017#b8 @source DERIVED
MountCoversConfiguredInstances ==
  /\ (~attached => \A id \in Instances, m \in Modes :
       ENABLED (Next /\ currentInstance' = id /\ mode' = m))
  /\ (~attached => ~ENABLED (Next /\ mode' = "imperative" /\ held' # InitialHandle))
  /\ (attached => ~ENABLED (Next /\ currentInstance' # "clear" /\ currentInstance' # currentInstance))

\* @ref LLP 0017#b1 @source DERIVED
AttachesWhileMounted ==
  (mode = "object" \/ mode = "callback") =>
    held \in Instances /\ held = currentInstance

\* @ref LLP 0017#b2 @source DERIVED
UnmountDetaches ==
  /\ (~attached => mode = "none")
  /\ (attached => ENABLED (Next /\ currentInstance' = "clear"))

\* @ref LLP 0017#b3 @source DERIVED
UpdateReplacesRef ==
  /\ (attached /\ mode # "imperative" => ~ENABLED (Next /\ mode' = "imperative"))
  /\ (attached => \A m \in HostModes : (m # mode \/ m = "callback") =>
       ENABLED (Next /\ currentInstance' = currentInstance /\ mode' = m))
  /\ (mode = "object") => (held = currentInstance /\ owed = 0)
  /\ (mode = "callback") => (held = currentInstance /\ owed = 1)
  /\ (mode = "imperative") => (held \in Handles /\ owed = 1)
  /\ (mode = "none") => (held = "clear" /\ owed = 0)

\* @ref LLP 0017#b4 @source DERIVED
CleanupBeforeAttach ==
  /\ owed \in 0..1
  /\ owed = 1 <=> (mode = "callback" \/ mode = "imperative")

\* @ref LLP 0017#b5 @source DERIVED
HandleOnlyWhileAttached ==
  /\ (held \in Handles => attached /\ mode = "imperative")
  /\ (attached /\ mode = "imperative" => \A h \in Handles \ {held} :
       ENABLED (Next /\ currentInstance' = currentInstance /\ mode' = mode /\ held' = h))

\* @ref LLP 0017#b6 @source DERIVED
DetachedNotCurrent == ~attached => held = "clear"

\* @ref LLP 0017#b6 @invariant INV-REFS @source DERIVED
Paired ==
  /\ held = "clear" \/ attached
  /\ ~attached => mode = "none" /\ owed = 0 /\ held = "clear"
====
