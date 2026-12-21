---- MODULE BoundaryActionRoute ----
EXTENDS Naturals, Sequences
CONSTANTS Depth, Width
VARIABLES path, stage, waiting, active, started, result, failed, canceled,
          read, cursor, target, reason, frame
vars == <<path, stage, waiting, active, started, result, failed, canceled,
          read, cursor, target, reason, frame>>

EB == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}, observation <- 0
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
          MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0

Paths == UNION {[1..n -> {"plain", "handles", "throws"}] : n \in 0..Depth}
Requests == [i \in 1..Width |-> i]
ActionError(id) == <<"reject", id>>
FallbackError(i) == <<"fallback-throw", i>>
Read(node, error) == [node |-> node, error |-> error]
NoRead == Read(0, <<>>)
Frame(output, report, error) == [output |-> output, report |-> report, error |-> error]
Content(value) == Frame(<<"child", value>>, <<>>, <<>>)

Init ==
  /\ path \in Paths /\ stage = "ready" /\ waiting = Requests /\ active = 0
  /\ started = <<>> /\ result = 0 /\ failed = 0 /\ canceled = <<>>
  /\ read = NoRead /\ cursor = 0 /\ target = 0 /\ reason = <<>> /\ frame = Content(0)

Start ==
  /\ stage = "ready" /\ waiting # <<>>
  /\ stage' = "running" /\ active' = Head(waiting)
  /\ started' = Append(started, <<active', result>>)
  /\ waiting' = Tail(waiting)
  /\ UNCHANGED <<path, result, failed, canceled, read, cursor, target, reason, frame>>

Succeed ==
  /\ stage = "running"
  /\ stage' = IF waiting = <<>> THEN "fulfilled" ELSE "ready"
  /\ result' = result + active /\ active' = 0
  /\ UNCHANGED <<path, waiting, started, failed, canceled, read, cursor, target, reason, frame>>

Reject ==
  /\ stage = "running"
  /\ stage' = "rejected" /\ failed' = active /\ active' = 0
  /\ canceled' = waiting /\ waiting' = <<>>
  /\ UNCHANGED <<path, started, result, read, cursor, target, reason, frame>>

ReadRejection(node) ==
  /\ stage = "rejected"
  /\ (node = failed \/ node \in {canceled[i] : i \in DOMAIN canceled})
  /\ read' = Read(node, ActionError(failed))
  /\ stage' = "search" /\ cursor' = 1 /\ reason' = read'.error
  /\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, target, frame>>

Search ==
  /\ stage = "search"
  /\ IF cursor > Len(path)
     THEN /\ stage' = "selected" /\ target' = 0 /\ UNCHANGED <<cursor, reason>>
     ELSE CASE path[cursor] = "handles" ->
                 /\ stage' = "selected" /\ target' = cursor /\ UNCHANGED <<cursor, reason>>
            [] OTHER ->
                 /\ cursor' = cursor + 1
                 /\ reason' = IF path[cursor] = "throws" THEN FallbackError(cursor) ELSE reason
                 /\ UNCHANGED <<stage, target>>
  /\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, read, frame>>

PublishFault ==
  /\ stage = "selected"
  /\ stage' = "reported"
  /\ frame' = IF target = 0 THEN Frame(<<"empty", 0>>, <<"uncaught", 0>>, reason)
                            ELSE Frame(<<"fallback", target>>, <<"caught", target>>, reason)
  /\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, read, cursor, target, reason>>

PublishSuccess ==
  /\ stage = "fulfilled"
  /\ stage' = "done" /\ frame' = Content(result)
  /\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, read, cursor, target, reason>>

Next ==
  \/ Start \/ Succeed \/ Reject
  \/ \E node \in 1..Width : ReadRejection(node)
  \/ Search \/ PublishFault \/ PublishSuccess
Spec == Init /\ [][Next]_vars

\* @ref LLP 0470#b4
ActionCohort ==
  [][ LET rejects == stage' = "rejected" /\ stage # "rejected"
      IN /\ UNCHANGED path
         /\ IF stage = "running" /\ ~rejects
            THEN /\ result' = result + active /\ active' = 0
                 /\ stage' = IF waiting = <<>> THEN "fulfilled" ELSE "ready"
                 /\ UNCHANGED <<started, waiting>>
            ELSE UNCHANGED result
         /\ IF stage = "ready"
            THEN /\ stage' = "running" /\ active' = Head(waiting)
                 /\ started' # started
            ELSE UNCHANGED started
         /\ (stage \notin {"ready", "running"} => UNCHANGED <<waiting, active>>)
         /\ (started' # started =>
                /\ Len(started') = Len(started) + 1
                /\ T!ActionStart(waiting, active # 0, result, active', started'[Len(started')][2])
                /\ started' = Append(started, <<active', result>>)
                /\ waiting' = Tail(waiting))
         /\ IF rejects
            THEN /\ stage = "running" /\ active \in 1..Width /\ failed = 0
                 /\ failed' = active /\ canceled' = waiting
            ELSE UNCHANGED <<failed, canceled>>
         /\ (rejects \/ failed # 0 =>
                /\ T!ActionFailure(TRUE, started' # started, frame' # frame /\ frame'.output[1] = "child")
                /\ active' = 0 /\ waiting' = <<>> /\ result' = result) ]_vars

\* @ref LLP 0470#b4
ReadBeforeSearch ==
  [][ /\ IF stage = "search"
         THEN IF Len(path) < cursor \/ (cursor \in DOMAIN path /\ path[cursor] = "handles")
              THEN /\ stage' = "selected" /\ target' = EB!Handler(path)
                   /\ UNCHANGED <<reason, cursor>>
              ELSE /\ stage' = "search" /\ cursor' = cursor + 1
                   /\ reason' = IF path[cursor] = "throws" THEN FallbackError(cursor) ELSE reason
         ELSE TRUE
      /\ IF stage' = "search" /\ stage # "search"
         THEN /\ stage = "rejected" /\ failed # 0 /\ read = NoRead
              /\ (read'.node = failed \/ \E i \in DOMAIN canceled : canceled[i] = read'.node)
              /\ read'.error = ActionError(failed) /\ reason' = read'.error /\ cursor' = 1
         ELSE /\ UNCHANGED read
              /\ (stage' = "selected" /\ stage # "selected" => stage = "search" /\ read # NoRead) ]_vars

LastThrow(before) ==
  LET thrown == {i \in 1..(before - 1) : path[i] = "throws"}
  IN IF thrown = {} THEN 0 ELSE CHOOSE i \in thrown : \A j \in thrown : j <= i

RouteChoices ==
  CASE stage = "ready" -> ENABLED (Start /\ Next /\ stage' = "running")
    [] stage = "running" ->
         /\ ENABLED (Succeed /\ Next /\ stage' \in {"ready", "fulfilled"})
         /\ ENABLED (Reject /\ Next /\ stage' = "rejected")
    [] stage = "rejected" ->
         \A node \in failed..Width :
           ENABLED (ReadRejection(node) /\ Next /\ stage' = "search" /\ read'.node = node)
    [] stage = "search" ->
         ENABLED (Search /\ Next /\ (stage' = "selected" \/ cursor' = cursor + 1))
    [] stage = "selected" -> ENABLED (PublishFault /\ Next /\ stage' = "reported")
    [] stage = "fulfilled" -> ENABLED (PublishSuccess /\ Next /\ stage' = "done")
    [] OTHER -> stage \in {"reported", "done"}

\* @ref LLP 0470#b4
RoutedFault ==
  /\ RouteChoices
  /\ stage = "reported" =>
    LET handler == EB!Handler(path)
        replaces == LastThrow(IF handler = 0 THEN Len(path) + 1 ELSE handler)
    IN /\ failed \in 1..Width
       /\ EB!Allows(EB!Event("fault", <<path, <<frame.output>>, frame.report>>))
       /\ frame.error = IF replaces = 0 THEN ActionError(failed) ELSE FallbackError(replaces)

\* @ref LLP 0470#b4
PublicationCut ==
  [][ IF stage' = "reported" /\ stage # "reported"
      THEN stage = "selected"
      ELSE IF stage' = "done" /\ stage # "done"
      THEN stage = "fulfilled" /\ failed = 0 /\ frame' = Content(result)
      ELSE frame' = frame ]_vars
====
