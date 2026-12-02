---- MODULE RefsContract ----
\* What a ref holds after commit. One instance, one ref.
\* The handle names and the one-instance shape are the alphabet, not a numeric cap.
\* attached: the instance is in the tree.
\* mode: object ref, callback ref, imperative handle, or no ref.
\* held: clear, the instance, or a handle. owed: cleanups not yet run.
\* The tree order of attaches is Plan 4. This module has no fiber fields.
EXTENDS Integers

Modes == {"object", "callback", "imperative", "none"}
HostModes == {"object", "callback", "none"}
Handles == {"h1", "h2"}

VARIABLES attached, mode, held, owed
vars == <<attached, mode, held, owed>>

Init ==
  /\ attached = FALSE
  /\ mode = "none"
  /\ held = "clear"
  /\ owed = 0

Attach(next) ==
  /\ ~attached
  /\ attached' = TRUE
  /\ mode' = next
  /\ held' = IF next = "object" \/ next = "callback" THEN "instance"
             ELSE IF next = "imperative" THEN "h1"
             ELSE "clear"
  /\ owed' = IF next = "callback" \/ next = "imperative" THEN 1 ELSE 0

Detach ==
  /\ attached
  /\ attached' = FALSE
  /\ mode' = "none"
  /\ held' = "clear"
  /\ owed' = 0

Retarget(next) ==
  /\ attached
  /\ mode \in HostModes
  /\ next \in HostModes
  /\ next # mode \/ mode = "callback"
  /\ mode' = next
  /\ held' = IF next = "none" THEN "clear" ELSE "instance"
  /\ owed' = IF next = "callback" THEN 1 ELSE 0
  /\ UNCHANGED attached

ReplaceHandle(next) ==
  /\ attached
  /\ mode = "imperative"
  /\ held \in Handles
  /\ next # held
  /\ held' = next
  /\ owed' = 1
  /\ UNCHANGED <<attached, mode>>

Next ==
  \/ \E next \in Modes : Attach(next)
  \/ Detach
  \/ \E next \in HostModes : Retarget(next)
  \/ \E next \in Handles : ReplaceHandle(next)

Spec == Init /\ [][Next]_vars

\* @ref LLP 0017#b1 @source DERIVED
AttachesWhileMounted ==
  (mode = "object" \/ mode = "callback") => held = "instance"

\* @ref LLP 0017#b2 @source DERIVED
UnmountDetaches == ~attached => mode = "none"

\* @ref LLP 0017#b3 @source DERIVED
UpdateReplacesRef ==
  /\ (mode = "object") => (held = "instance" /\ owed = 0)
  /\ (mode = "callback") => (held = "instance" /\ owed = 1)
  /\ (mode = "imperative") => (held \in Handles /\ owed = 1)
  /\ (mode = "none") => (held = "clear" /\ owed = 0)

\* @ref LLP 0017#b4 @source DERIVED
CleanupBeforeAttach ==
  /\ owed \in 0..1
  /\ owed = 1 <=> (mode = "callback" \/ mode = "imperative")

\* @ref LLP 0017#b5 @source DERIVED
HandleOnlyWhileAttached == held \in Handles => attached /\ mode = "imperative"

\* @ref LLP 0017#b6 @source DERIVED
DetachedNotCurrent == ~attached => held = "clear"

\* @ref LLP 0017#b6 @invariant INV-REFS @source DERIVED
Paired ==
  /\ held = "clear" \/ attached
  /\ ~attached => mode = "none" /\ owed = 0 /\ held = "clear"
====
