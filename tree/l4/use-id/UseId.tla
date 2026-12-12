---- MODULE UseId ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberHooks.js:3511, ReactFizzHooks.js:803, ReactFizzConfigDOM.js:1159.
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS Budget, Prefixes, Paths
VARIABLES remaining, prefix, ids, hydrated, updated, clients
vars == <<remaining, prefix, ids, hydrated, updated, clients>>

ServerId(p, path, hook) == <<"server", p, path, hook>>
HydrationId(p, path, hook) == <<"server", p, path, hook>>
ClientId(p, serial) == <<"client", p, serial, 0>>
ServerIds(p, paths) == [i \in DOMAIN paths |-> ServerId(p, paths[i][1], paths[i][2])]
HydrationIds(p, paths) == [i \in DOMAIN paths |-> HydrationId(p, paths[i][1], paths[i][2])]
ClientIds(p, paths) == [i \in DOMAIN paths |-> ClientId(p, i)]

Init == remaining = Budget /\ prefix = "none" /\ ids = <<>>
        /\ hydrated = <<>> /\ updated = <<>> /\ clients = <<>>
Observe(p, paths) ==
  /\ prefix' = p /\ ids' = ServerIds(p, paths) /\ hydrated' = HydrationIds(p, paths)
  /\ updated' = hydrated' /\ clients' = ClientIds(p, paths)

PathByName == [left |-> <<"left", 0>>, local |-> <<"left", 1>>, right |-> <<"right", 0>>]
Words == UNION {[1..n -> {PathByName[name] : name \in Paths}] : n \in 1..2}
Distinct(xs) == Cardinality({xs[i] : i \in DOMAIN xs}) = Len(xs)
Next == /\ remaining > 0 /\ remaining' = remaining - 1
        /\ \E p \in Prefixes, paths \in {xs \in Words : Distinct(xs)} : Observe(p, paths)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0319#b1
HydrationMatch == ids = hydrated

\* @ref LLP 0319#b2
StableOnUpdate == hydrated = updated

\* @ref LLP 0319#b3
ScopedTokens ==
  /\ Distinct(ids) /\ Distinct(clients)
  /\ \A i \in DOMAIN ids : ids[i][2] = prefix /\ clients[i][2] = prefix
  /\ {ids[i] : i \in DOMAIN ids} \cap {clients[i] : i \in DOMAIN clients} = {}
====
