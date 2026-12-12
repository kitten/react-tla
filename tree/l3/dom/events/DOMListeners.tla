---- MODULE DOMListeners ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea
\* DOMPluginEventSystem.js:346-460; ReactDOMRoot.js:258,357; ReactFiberConfigDOM.js:840.
EXTENDS DOMListenerContract, Naturals
CONSTANTS Containers, SharedDocument, Targets, Delegated, Direct, Budget
VARIABLES containers, documents, targets, attached, repeated, remaining
vars == <<containers, documents, targets, attached, repeated, remaining>>

Init ==
  /\ containers = {}
  /\ documents = {}
  /\ targets = {}
  /\ attached = {}
  /\ repeated = {}
  /\ remaining = Budget

Record(new) ==
  /\ attached' = attached \cup new
  /\ repeated' = repeated \cup (attached \cap new)

Mount(c, doc) ==
  /\ c \notin containers
  /\ containers' = containers \cup {c}
  /\ documents' = documents \cup {doc}
  /\ Record(ContainerListeners(c, Delegated, Direct) \cup
       (IF doc \in documents THEN {} ELSE {DocumentListener(doc)}))
  /\ UNCHANGED targets

Attach(t, kind) ==
  LET item == TargetListener(t, kind)
  IN /\ item \notin targets
     /\ targets' = targets \cup {item}
     /\ Record({item})
     /\ UNCHANGED <<containers, documents>>

Install == \E c \in Containers : Mount(c, IF c \in SharedDocument THEN "doc" ELSE "other-doc")
Trap == \E t \in Targets, kind \in Direct : Attach(t, kind)
Next ==
  /\ remaining > 0
  /\ Install \/ Trap
  /\ remaining' = remaining - 1
Spec == Init /\ [][Next]_vars

\* @ref LLP 0306#b1
ContainerTopology ==
  \A c \in Containers, k \in Delegated \cup Direct:
    /\ (Registration(c, k, "capture") \in attached) = (c \in containers)
    /\ (Registration(c, k, "bubble") \in attached) = (c \in containers /\ k \in Delegated)

\* @ref LLP 0306#b2
DocumentTopology ==
  {r \in attached : r.kind = "selectionchange"} =
    {DocumentListener(doc) : doc \in documents} /\ repeated = {}

\* @ref LLP 0306#b3
DirectTopology ==
  {r \in attached : r.target \in Targets} = targets

====
