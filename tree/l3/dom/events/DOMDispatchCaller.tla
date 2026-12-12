---- MODULE DOMDispatchCaller ----
EXTENDS DOMDispatch
CallerInit == topology = "portal" /\ stop = "none" /\ Start
CallerNext == Next
CallerSpec == CallerInit /\ [][CallerNext]_vars

\* @ref LLP 0308#b1
CallerProgress ==
  /\ (index < Len(Wrappers) \/ live) => ENABLED CallerNext
====
