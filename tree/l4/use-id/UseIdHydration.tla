---- MODULE UseIdHydration ----
EXTENDS Naturals, Sequences
VARIABLES server, client, development, phase, attributes, hooks, retained, warnings, recoveries
vars == <<server,client,development,phase,attributes,hooks,retained,warnings,recoveries>>

Local == <<<<"root",0>>, <<"root",1>>>>
Siblings == <<<<"left",0>>, <<"right",0>>>>
Input(p,w) == [prefix |-> p, word |-> w]
Pairs == {<<Input("scope",Local),Input("scope",Local)>>,
          <<Input("scope",Local),Input("other",Local)>>,
          <<Input("scope",Local),Input("scope",Siblings)>>}
Tokens(x) == [i \in DOMAIN x.word |-> <<x.prefix,x.word[i]>>]

Init ==
  /\ \E pair \in Pairs : server = pair[1] /\ client = pair[2]
  /\ development \in BOOLEAN /\ phase = "server"
  /\ attributes = Tokens(server) /\ hooks = <<>> /\ retained = <<>>
  /\ warnings = 0 /\ recoveries = 0
Hydrate ==
  /\ phase = "server" /\ phase' = "layout"
  /\ hooks' = Tokens(client) /\ retained' = <<TRUE,TRUE>>
  /\ warnings' = IF development /\ attributes # hooks' THEN 1 ELSE 0
  /\ UNCHANGED <<attributes,recoveries>>
Update ==
  /\ phase = "layout" /\ phase' = "update"
  /\ UNCHANGED <<attributes,hooks,retained,warnings,recoveries>>
Next == (Hydrate \/ Update) /\ UNCHANGED <<server,client,development>>
Spec == Init /\ [][Next]_vars

\* @ref LLP 0319#b5
RetainedIds ==
  /\ phase # "update" => ENABLED Next
  /\ attributes = Tokens(server)
  /\ phase # "server" =>
       /\ retained = <<TRUE,TRUE>> /\ hooks = Tokens(client)
       /\ (attributes = hooks) = (server = client)
       /\ warnings = (IF development /\ server # client THEN 1 ELSE 0)
       /\ recoveries = 0
====
