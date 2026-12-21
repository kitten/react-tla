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

Inputs(s,c,d) ==
  /\ \E pair \in Pairs : s = pair[1] /\ c = pair[2]
  /\ d \in BOOLEAN
Init ==
  /\ Inputs(server, client, development)
  /\ phase = "server"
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

\* The two ordered occurrences are independently supplied by the fixture.
\* Sharing Tokens between the model and its checks can hide a duplicated ID.
Supplied ==
  LET root == [prefix |-> "scope", word |-> <<<<"root",0>>,<<"root",1>>>>]
      other == [root EXCEPT !.prefix = "other"]
      split == [root EXCEPT !.word = <<<<"left",0>>,<<"right",0>>>>]
  IN {<<root,root>>, <<root,other>>, <<root,split>>}
Observed(input, ids) ==
  /\ Len(ids) = 2
  /\ \A i \in 1..2 : ids[i] = <<input.prefix, input.word[i]>>

\* @ref LLP 0319#b5
RetainedIds ==
  /\ (Init => phase = "server")
  /\ \A pair \in Supplied, d \in BOOLEAN :
       ENABLED (server' = pair[1] /\ client' = pair[2] /\ development' = d /\ phase' = "server"
                /\ attributes' = [i \in 1..2 |-> <<pair[1].prefix, pair[1].word[i]>>]
                /\ hooks' = <<>> /\ retained' = <<>> /\ warnings' = 0 /\ recoveries' = 0
                /\ Init')
  /\ <<server, client>> \in Supplied /\ development \in BOOLEAN
  /\ phase \in {"server","layout","update"}
  /\ (ENABLED Next) = (phase # "update")
  /\ ~ENABLED (Next /\ (phase' # (IF phase = "server" THEN "layout" ELSE "update") \/
                        <<server',client',development'>> # <<server,client,development>>))
  /\ Observed(server, attributes)
  /\ recoveries = 0
  /\ IF phase = "server"
       THEN hooks = <<>> /\ retained = <<>> /\ warnings = 0
       ELSE /\ retained = <<TRUE,TRUE>> /\ Observed(client, hooks)
            /\ \A i \in 1..2 : (attributes[i] = hooks[i]) = (server = client)
            /\ warnings = (IF development /\ server # client THEN 1 ELSE 0)
====
