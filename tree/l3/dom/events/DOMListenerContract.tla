---- MODULE DOMListenerContract ----
EXTENDS Sequences

Registration(target, kind, phase) ==
  [target |-> target, kind |-> kind, phase |-> phase]

ContainerListeners(container, delegated, direct) ==
  {Registration(container, k, "capture") : k \in delegated \cup direct}
  \cup {Registration(container, k, "bubble") : k \in delegated}

DocumentListener(doc) == Registration(doc, "selectionchange", "bubble")

TargetListener(target, kind) == Registration(target, kind, "bubble")

====
