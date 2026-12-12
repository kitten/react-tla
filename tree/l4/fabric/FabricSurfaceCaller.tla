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
CallerSnapshot == position = 5 => host = <<"caller">>

\* @ref LLP 0302#b3
CallerIndependent == position < 5 => ENABLED Advance
====
