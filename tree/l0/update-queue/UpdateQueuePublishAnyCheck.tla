---- MODULE UpdateQueuePublishAnyCheck ----
EXTENDS UpdateQueueEnvironmentCheck

vars == <<requests, acknowledged, value, calculations, nextId, urgentIds, sawSyncOvertake>>
Spec == Init /\ [][Next]_vars

\* @ref LLP 0010#b7 @source DERIVED
CoversEveryPublication ==
  [][PublishStep => Env!PublishAny(nextId, <<>>)]_vars
====
