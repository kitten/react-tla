---- MODULE StoreAttempts ----
EXTENDS Naturals, Sequences
CONSTANT Readers
VARIABLES who, path, phase, sample, version, provisional, live, active, pending, retry, output
A == INSTANCE StoreAttemptEnvironment
Paths == {"quiet", "review", "between", "layout", "render", "swap", "remount", "batch", "discard"}
Select(epoch, selector, props, context) == (epoch % 2) + 2 * selector + 4 * props + 8 * context
Project(row, token) == Select(IF token = "v0" THEN 0 ELSE 1, row.selector, row.props, row.context)
Row(r, id, e, v) ==
  LET swap == id > 1 /\ path = "swap"
      life == IF id > 1 /\ path = "remount" THEN 2 ELSE 1
      s == IF swap THEN 3-r ELSE r
      p == IF swap THEN 1 ELSE 0
      c == IF swap THEN 2 ELSE 0
  IN [reader |-> r, lifetime |-> life, selector |-> s, props |-> p, context |-> c,
      attempt |-> id, subscription |-> <<r, life>>, getter |-> <<s, p, c, life>>,
      epoch |-> e, sampled |-> v, returned |-> v,
      selected |-> (e % 2) + 2*s + 4*p + 8*c]
Prior == <<Row(1,1,0,"v0"), Row(2,1,0,"v0")>>
Init ==
  /\ who \in 1..Readers /\ path \in Paths /\ phase = "track"
  /\ version = "v0" /\ sample = Row(who,1,0,"v0")
  /\ provisional = <<>> /\ live = <<>> /\ active = <<>>
  /\ retry = FALSE /\ pending = <<>> /\ output = 0

Track ==
  /\ phase = "track" /\ phase' = "review"
  /\ provisional' = <<2>> /\ active' = <<2>>
  /\ version' = IF path \in {"between", "review"} THEN "v1" ELSE "v0"
  /\ sample' = Row(who,2,IF path = "batch" THEN 2 ELSE 0, IF path = "between" THEN "v1" ELSE "v0")
  /\ UNCHANGED <<who, path, live, retry, pending, output>>
Inspect ==
  /\ phase = "review" /\ phase' = "checked"
  /\ retry' = (version # sample.returned)
  /\ UNCHANGED <<who, path, sample, version, provisional, live, active, pending, output>>
\* A split selector and version are a library fault even when the registered
\* hook comparison succeeds. This controlled binding discards both attempts.
Resolve ==
  /\ phase = "checked"
  /\ LET abandon == retry \/ path \in {"discard", "between"}
     IN /\ phase' = IF abandon THEN "discarded" ELSE "listen"
        /\ output' = IF abandon THEN 0 ELSE sample.selected
        /\ active' = IF abandon THEN <<>> ELSE active
        /\ provisional' = IF abandon THEN <<>> ELSE provisional
  /\ UNCHANGED <<who, path, version, sample, live, retry, pending>>
Listen ==
  /\ phase = "listen" /\ phase' = "refresh"
  /\ live' = <<2>> /\ provisional' = <<>> /\ active' = <<2>>
  /\ version' = IF path = "layout" THEN "v1" ELSE version
  /\ UNCHANGED <<who, path, sample, retry, pending, output>>
Refresh ==
  /\ phase = "refresh"
  /\ phase' = IF path = "render" THEN "queued" ELSE "ready"
  /\ pending' = IF version # sample.returned THEN <<"refresh">>
                ELSE IF path = "render" THEN <<"notify">> ELSE <<>>
  /\ version' = IF path = "render" THEN "v1" ELSE version
  /\ UNCHANGED <<who, path, sample, live, active, provisional, retry, output>>
Deliver ==
  /\ phase = "queued" /\ phase' = "ready"
  /\ pending' = <<"refresh">>
  /\ UNCHANGED <<who, path, sample, version, live, active, provisional, retry, output>>
Retry ==
  /\ phase \in {"ready", "discarded"} /\ path # "discard"
  /\ phase' = "drain"
  /\ LET next == IF phase = "discarded" \/ pending # <<>> THEN Row(who,3,1,version) ELSE sample
     IN /\ sample' = next /\ output' = next.selected /\ active' = <<next.attempt>>
        /\ live' = <<next.attempt>>
  /\ pending' = <<>>
  /\ UNCHANGED <<who, path, version, provisional, retry>>
Unmount ==
  /\ phase = "drain" /\ phase' = "removed"
  /\ live' = <<>> /\ active' = <<>>
  /\ UNCHANGED <<who, path, sample, version, provisional, pending, retry, output>>
Next == Track \/ Inspect \/ Resolve \/ Listen \/ Refresh \/ Deliver \/ Retry \/ Unmount

\* @ref LLP 0447#b1
RegisteredRead ==
  /\ A!Sample(sample, Select)
  /\ (phase = "checked" => A!Review(sample, version, retry))
  /\ (phase = "discarded" => path \in {"review", "between", "discard"})

\* @ref LLP 0447#b2
AttemptPublication ==
  /\ (phase \in {"listen","refresh","queued","ready","drain"} =>
        A!Publication(sample, Prior, output, Project))
  /\ (phase = "drain" => sample.returned = version)
  /\ (phase = "queued" => pending = <<"notify">>)
  /\ (phase = "ready" => (version # sample.returned) = (pending = <<"refresh">>))

\* @ref LLP 0447#b2
RegistrationBalance ==
  /\ A!Listeners(live, provisional, active)
  /\ (phase \in {"discarded","drain","removed"} => A!Drain(pending, provisional, live, active))
  /\ (phase \in {"discarded","removed"} => active = <<>>)
  /\ (phase = "drain" => live = <<sample.attempt>>)
====
