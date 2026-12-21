---- MODULE FabricSurfaceCaller ----
EXTENDS FabricSurface
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 5
  /\ CASE position = 0 -> PrepareChildren(<<"caller">>)
       [] position = 1 -> Publish
       [] position = 2 -> Offer
       [] position = 3 -> Pull
       [] position = 4 -> Mount
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

\* @ref LLP 0302#b3
CallerSnapshot ==
  /\ draft = (IF position = 1 THEN [active |-> TRUE, children |-> <<"caller">>] ELSE NoDraft)
  /\ revisions = (IF position < 2 THEN <<>> ELSE <<<<"caller">>>>)
  /\ submitted = revisions
  /\ offers = (IF position = 2 THEN {1} ELSE {})
  /\ pending = (IF position = 3 THEN 1 ELSE 0)
  /\ pulled = (IF position >= 4 THEN 1 ELSE 0)
  /\ queue = (IF position = 4 THEN <<1>> ELSE <<>>)
  /\ mounted = (IF position = 5 THEN 1 ELSE 0)
  /\ log = (IF position = 5 THEN <<1>> ELSE <<>>)
  /\ host = (IF position = 5 THEN <<"caller">> ELSE <<>>)

\* @ref LLP 0302#b3
CallerIndependent ==
  /\ (CallerInit => position = 0 /\ Init)
  /\ position \in 0..5
  /\ (ENABLED Advance) = (position < 5)
  /\ ~ENABLED (Advance /\ position' # 1 + position)
====
