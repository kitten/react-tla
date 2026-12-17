---- MODULE TraceExtensionPorts ----
EXTENDS Naturals, Sequences
CONSTANT Delivery
VARIABLE cursor
Start == cursor = 0
Next == cursor < Len(Delivery) /\ cursor' = cursor + 1
ToPanel(tab,panel,id) == <<"panel",tab,panel,"operations",id>>
ToPage(tab,id) == <<"page",tab,0,"inspectElement",id>>
Expected == <<ToPanel(11,1,101), ToPage(11,102), ToPanel(22,2,201),
              ToPage(22,202), ToPanel(22,2,203), ToPanel(11,3,103), ToPage(11,104)>>

\* @ref LLP 0328#b14
TabDelivery ==
  /\ Len(Delivery) = Len(Expected)
  /\ cursor > 0 => Delivery[cursor] = Expected[cursor]
====
