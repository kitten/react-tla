---- MODULE RootEnvironmentCheck ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS StoreValues, MaxRequests, MaxPublishes, WidePayloads
VARIABLES requests, visible, attached, phase, callbacks, painted, retired,
          sawPaintBeforePassive

BasePayloads ==
  {[context |-> 1, children |-> <<<<"a", "item">>, <<"b", "item">>>>],
   [context |-> 2, children |-> <<>>]}

AltPayloads ==
  BasePayloads \cup {[context |-> 3, children |-> <<<<"a", "item">>, <<"c", "other">>>>]}

SelectedPayloads == IF WidePayloads THEN AltPayloads ELSE BasePayloads

Env == INSTANCE RootEnvironment
  WITH Payloads <- SelectedPayloads,
       StoreValues <- StoreValues,
       MaxRequests <- MaxRequests,
       MaxPublishes <- MaxPublishes
ASSUME Env!ValidBounds

Init ==
  /\ Env!Init
  /\ sawPaintBeforePassive = FALSE

SubmitStep ==
  \E req \in SelectedPayloads :
    /\ Env!Submit(req)
    /\ UNCHANGED sawPaintBeforePassive

PublishStep ==
  \E applied \in (SUBSET (DOMAIN requests)), storeVal \in StoreValues :
    /\ visible.applied \subseteq applied
    /\ applied # visible.applied
    /\ Env!Publish(applied, storeVal, <<>>)
    /\ UNCHANGED sawPaintBeforePassive

LayoutStep ==
  \E owesPassive \in BOOLEAN :
    /\ Env!RunLayout(<<>>, owesPassive)
    /\ UNCHANGED sawPaintBeforePassive

PassiveStep ==
  /\ Env!RunPassive(<<>>)
  /\ UNCHANGED sawPaintBeforePassive

PaintStep ==
  /\ Env!RunPaint
  /\ sawPaintBeforePassive' = (sawPaintBeforePassive \/ (phase = "passive"))

Next ==
  \/ SubmitStep
  \/ PublishStep
  \/ LayoutStep
  \/ PassiveStep
  \/ PaintStep

VisibleNames == {visible.children[i][2] : i \in DOMAIN visible.children}

\* @ref LLP 0060#b12 @source DERIVED
CoherentAndRetiredNeverReused ==
  /\ VisibleNames \cap retired = {}
  /\ (visible.id > 0 =>
        /\ Len(visible.contextReads) = 2
        /\ visible.contextReads[1] = visible.context
        /\ visible.contextReads[2] = visible.context
        /\ Len(visible.storeReads) = 2
        /\ visible.storeReads[1] = visible.storeReads[2])

\* @ref LLP 0060#b12 @source DERIVED
LayoutBeforePaintAndSettledAttachments ==
  /\ ((visible.id > 0 /\ painted = visible.id) => phase # "layout")
  /\ (phase = "settled" => attached = VisibleNames)
====
