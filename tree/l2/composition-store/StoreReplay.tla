---- MODULE StoreReplay ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS Written, KeepRight
VARIABLES step, version, samples, batch, installed, active, atWrite, edge, refresh, trace, mount

vars == <<step, version, samples, batch, installed, active, atWrite, edge, refresh, trace, mount>>
readers == <<version, samples, batch, installed>>
listeners == <<active, atWrite, edge, refresh>>
log == <<trace, mount>>

N == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- edge
K == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- mount
O == INSTANCE ExternalStoresContract WITH Snapshots <- {}, published <- batch

Left == "left-0"
Right == "right"
Replacement == "left-1"
Ordinary == {Left, Right}
Gap == IF KeepRight THEN {Right} ELSE {}
Getter(slot) == [i \in 1..2 |-> version][slot]
Render(value) == <<<<"render", value>>, <<"render", value>>>>
Setup(id) == <<"setup", id>>
Cleanup(id) == <<"cleanup", id>>
Publication(value) == <<"publish", value>>
Offering(values) == [id |-> batch.id + 1, values |-> values]

Init ==
  /\ O!Init /\ N!Init /\ K!Init
  /\ step = "mount-read" /\ version = "v0" /\ installed = "v0" /\ samples = <<>>
  /\ active = {} /\ atWrite = {} /\ refresh = N!Idle /\ trace = <<>>

MountRead ==
  /\ step = "mount-read" /\ step' = "mount-publish"
  /\ samples' = <<Getter(1), Getter(2)>>
  /\ trace' = Render(samples'[1])
  /\ UNCHANGED <<version, batch, installed, listeners, mount>>

MountPublish ==
  /\ step = "mount-publish" /\ step' = "mount-listen"
  /\ batch' = Offering(samples) /\ installed' = samples[1]
  /\ trace' = Append(trace, Publication(batch'.values[1]))
  /\ UNCHANGED <<version, samples, listeners, mount>>

MountListen ==
  /\ step = "mount-listen" /\ step' = "cleanup"
  /\ active' = Ordinary
  /\ edge' = N!Listening("none", Left, "none", Left)
  /\ trace' = Append(trace, Setup(Left))
  /\ UNCHANGED <<readers, atWrite, refresh, mount>>

ReplayCleanup ==
  /\ step = "cleanup" /\ step' = "gap"
  /\ active' = Gap
  /\ edge' = N!Listening(Left, "none", Left, "none")
  /\ trace' = Append(trace, Cleanup(Left))
  /\ UNCHANGED <<readers, atWrite, refresh, mount>>

Write ==
  /\ step = "gap" /\ step' = "setup"
  /\ version' \in Written
  /\ atWrite' = active
  /\ UNCHANGED <<samples, batch, installed, active, edge, refresh, log>>

ReplaySetup ==
  /\ step = "setup" /\ step' = "refresh"
  /\ active' = active \cup Ordinary
  /\ edge' = N!Listening("none", Left, "none", Left)
  /\ trace' = Append(trace, Setup(Left))
  /\ UNCHANGED <<readers, atWrite, refresh, mount>>

Refresh ==
  /\ step = "refresh"
  /\ LET requested == (installed # version)
     IN /\ refresh' = N!Checking("refresh", installed, version, requested)
        /\ mount' = K!Event(TRUE, TRUE, "mount", installed, <<>>, <<Setup(Left)>>, trace,
                           K!Window("store", IF requested THEN "seen" ELSE "missed", version))
        /\ step' = IF requested THEN "update-read" ELSE "done"
  /\ UNCHANGED <<readers, active, atWrite, edge, trace>>

UpdateRead ==
  /\ step = "update-read" /\ step' = "update-publish"
  /\ samples' = <<Getter(1), Getter(2)>>
  /\ trace' = Render(samples'[1])
  /\ UNCHANGED <<version, batch, installed, listeners, mount>>

UpdatePublish ==
  /\ step = "update-publish" /\ step' = "replace"
  /\ batch' = Offering(samples)
  /\ trace' = Append(trace, Publication(batch'.values[1]))
  /\ UNCHANGED <<version, samples, installed, listeners, mount>>

Replace ==
  /\ step = "replace" /\ step' = "done"
  /\ active' = (active \ {Left}) \cup {Replacement}
  /\ edge' = N!Listening(Left, Replacement, Left, Replacement)
  /\ trace' = trace \o <<Cleanup(Left), Setup(Replacement)>>
  /\ UNCHANGED <<readers, atWrite, refresh, mount>>

Service == MountRead \/ MountPublish \/ MountListen \/ ReplayCleanup \/ ReplaySetup
           \/ Refresh \/ UpdateRead \/ UpdatePublish \/ Replace
Next == Service \/ Write
Spec == Init /\ [][Next]_vars /\ WF_vars(Service) /\ WF_vars(Write)

Update == K!Event(TRUE, TRUE, "update", batch.values[1], <<>>,
                   <<Cleanup(Left), Setup(Replacement)>>, trace, K!NoWindow)
LeftOwner(ids) == IF Left \in ids THEN Left
                  ELSE IF Replacement \in ids THEN Replacement ELSE N!NoSubscription

\* @ref LLP 0463#b2
RefreshHandoff ==
  step \in {"update-read", "update-publish", "replace", "done"} =>
    /\ installed # version /\ K!Allows(mount)
    /\ refresh.kind = "refresh" /\ refresh.before = installed /\ refresh.current = version
    /\ N!GoodRefresh(refresh) /\ refresh.requested
    /\ mount.value = installed
    /\ mount.replayWindow = K!Window("store", "seen", version)
    /\ (step = "update-read" => mount.trace = trace)

\* @ref LLP 0463#b2 @invariant INV-LISTENER
ListenerOwnership ==
  /\ N!GoodListen(edge)
  /\ CASE step \in {"mount-read", "mount-publish", "mount-listen"} -> active = {}
       [] step \in {"gap", "setup"} -> active = Gap
       [] step = "done" -> active = {Replacement, Right}
       [] OTHER -> active = Ordinary
  /\ (step \notin {"mount-read", "mount-publish", "mount-listen", "cleanup", "gap"} =>
      atWrite = Gap)

Script == <<"mount-read", "mount-publish", "mount-listen", "cleanup", "gap",
            "setup", "refresh", "update-read", "update-publish", "replace", "done">>
ReplayTurn == \E i \in 1..(Len(Script)-1) : step = Script[i] /\ step' = Script[i+1]

\* @ref LLP 0463#b2
ReplayObservations == [][
  /\ ReplayTurn
  /\ CASE step \in {"mount-read", "update-read"} ->
            trace' = <<<<"render", version>>, <<"render", version>>>>
       [] step \in {"mount-publish", "update-publish"} ->
            trace' = Append(trace, <<"publish", batch'.values[1]>>)
       [] step \in {"mount-listen", "setup"} ->
            trace' = Append(trace, <<"setup", LeftOwner(active')>>)
       [] step = "cleanup" ->
            trace' = Append(trace, <<"cleanup", LeftOwner(active)>>)
       [] step = "replace" ->
            trace' = trace \o <<<<"cleanup", LeftOwner(active)>>, <<"setup", LeftOwner(active')>>>>
       [] OTHER -> UNCHANGED trace
  /\ IF step = "gap" THEN version' \in Written /\ version' # version
                     ELSE UNCHANGED version
  /\ (step # "mount-publish" => UNCHANGED installed)
  /\ (step # "refresh" => UNCHANGED <<mount, refresh>>)
  /\ (step \in {"mount-read", "update-read"} /\ step' # step =>
      /\ DOMAIN samples' = 1..2
      /\ \A i \in 1..2 : N!Reads(version, samples'[i]))
  /\ (step \in {"mount-listen", "cleanup", "setup", "replace"} /\ step' # step =>
      /\ edge'.kind = "listen"
      /\ edge'.before = LeftOwner(active) /\ edge'.desired = LeftOwner(active'))
]_vars

\* @ref LLP 0463#b2
ReplayBatch ==
  step = "done" =>
    /\ batch.id = 2
    /\ Update.dev = mount.dev /\ Update.strict = mount.strict
    /\ Update.trace = trace /\ Update.value = batch.values[1]
    /\ K!Allows(Update) /\ K!Follows(mount, Update)
    /\ K!TwoReaders(version, IF KeepRight THEN 1 ELSE 0, Cardinality(atWrite), batch.values)

\* @ref LLP 0463#b2
ReplayPublications == [][
  IF step \in {"mount-publish", "update-publish"} /\ step' # step
  THEN /\ O!Publish(batch')
       /\ batch'.values = samples /\ samples = <<version, version>>
       /\ (step = "mount-publish" => installed' = batch'.values[1])
  ELSE UNCHANGED batch
]_vars

\* @ref LLP 0463#b6
ReplayServiced == <>(step = "done")
\* @ref LLP 0463#b6
StoreReplayEnabled ==
  IF step = "gap"
  THEN \A value \in Written : ENABLED (Write /\ Next /\ version' = value /\ step' = "setup")
  ELSE step # "done" => ENABLED (Service /\ Next /\ ReplayTurn)

====
