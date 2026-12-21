---- MODULE BoundaryEpochReducer ----
EXTENDS Naturals, Sequences
CONSTANTS Turns, Calls, Args, Actions
VARIABLES screen, serial, retired, handles, mail, sent, invocation, drains, turns, observation,
          mountLog, renders, publications
vars == <<screen, serial, retired, handles, mail, sent, invocation, drains, turns, observation,
          mountLog, renders, publications>>

EB == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}
Initialize(arg) == 2 * arg + 1
Reduce(value, action) == IF action = 0 THEN value ELSE 10 * value + action
U == INSTANCE UseReducerContract

Screen(view, key, epoch, owner, value) ==
  [view |-> view, key |-> key, epoch |-> epoch, owner |-> owner, value |-> value]
Empty == Screen("empty", 0, 0, 0, 0)
MountLog(arg, lazy, calls) == [arg |-> arg, lazy |-> lazy, calls |-> calls]
Invocation(handle, action) == [handle |-> handle, action |-> action]
Receipt(owner, action) == [owner |-> owner, action |-> action]
Init ==
  /\ screen = Empty /\ serial = 1 /\ retired = {} /\ handles = {}
  /\ mail = <<>> /\ sent = 0 /\ invocation = Invocation(0, 0) /\ drains = 0
  /\ turns = 0 /\ EB!Init
  /\ mountLog = MountLog(0, FALSE, <<>>)
  /\ renders = 0 /\ publications = 0

Cut(next, event) ==
  /\ turns < Turns /\ turns' = turns + 1
  /\ screen' = next /\ observation' = event /\ publications' = publications + 1
  /\ serial' = IF next.owner # 0 /\ next.owner # screen.owner THEN serial + 1 ELSE serial
  /\ retired' = retired \cup ({screen.owner} \ {0, next.owner})
  /\ UNCHANGED <<mail, sent, invocation, drains, renders>>

Mount(key, arg, lazy) ==
  /\ (screen.view = "empty" \/ (screen.view = "fallback" /\ key # screen.key))
  /\ LET value == IF lazy THEN Initialize(arg) ELSE arg
         next == Screen("child", key, serial, serial, value)
         event == IF screen.view = "fallback"
                  THEN EB!Event("reset", <<TRUE, <<"fallback", 1>>, value, <<"child", value>>, <<>>>>)
                  ELSE observation
     IN /\ Cut(next, event)
        /\ mountLog' = MountLog(arg, lazy, IF lazy THEN <<arg>> ELSE <<>>)
        /\ handles' = handles \cup {next.owner}

Fault(caught) ==
  /\ screen.view = "child"
  /\ LET next == IF caught THEN Screen("fallback", screen.key, screen.epoch, serial, 0) ELSE Empty
         path == IF caught THEN <<"handles">> ELSE <<"plain">>
         output == IF caught THEN <<"fallback", 1>> ELSE <<"empty", 0>>
         report == IF caught THEN <<"caught", 1>> ELSE <<"uncaught", 0>>
     IN Cut(next, EB!Event("fault", <<path, <<output>>, report>>))
  /\ UNCHANGED <<mountLog, handles>>

SameKey ==
  /\ screen.view = "fallback"
  /\ Cut(screen, EB!Event("reset", <<FALSE, <<"fallback", 1>>, 0, <<"fallback", 1>>, <<>>>>))
  /\ UNCHANGED <<mountLog, handles>>

Send(handle, action) ==
  /\ sent < Calls
  /\ mail' = Append(mail, Receipt(handle, action))
  /\ sent' = sent + 1
  /\ UNCHANGED <<screen, serial, retired, handles, drains, turns, observation, mountLog, renders, publications>>

RECURSIVE Apply(_, _)
Apply(previous, batch) ==
  IF batch = <<>> THEN previous
  ELSE Apply(Reduce(previous, Head(batch).action), Tail(batch))

Drain ==
  /\ mail # <<>>
  /\ LET batch == SelectSeq(mail, LAMBDA m : screen.view = "child" /\ m.owner = screen.owner)
         value == Apply(screen.value, batch)
     IN /\ screen' = [screen EXCEPT !.value = value]
        /\ mail' = <<>>
        /\ renders' = renders + IF batch = <<>> THEN 0 ELSE 1
        /\ publications' = publications + IF value = screen.value THEN 0 ELSE 1
  /\ UNCHANGED <<serial, retired, handles, sent, invocation, turns, observation, mountLog>>

Next ==
  \/ \E key \in 0..1, arg \in Args, lazy \in BOOLEAN : Mount(key, arg, lazy)
  \/ \E caught \in BOOLEAN : Fault(caught)
  \/ SameKey
  \/ \E handle \in handles, action \in Actions :
       /\ invocation' = Invocation(handle, action)
       /\ Send(handle, action)
  \/ /\ drains' = drains + 1
     /\ Drain
Spec == Init /\ [][Next]_vars

Output(s) == CASE s.view = "child" -> <<"child", s.value>>
               [] s.view = "fallback" -> <<"fallback", 1>>
               [] OTHER -> <<"empty", 0>>

MountCut ==
  /\ turns' # turns
  /\ (screen.view = "empty" \/ (screen.view = "fallback" /\ screen'.key # screen.key))

\* @ref LLP 0470#b2
BoundaryChoices ==
  /\ turns <= Turns /\ sent <= Calls /\ drains <= sent
  /\ (turns < Turns =>
       /\ IF screen.view = "child"
          THEN \A caught \in BOOLEAN :
                 ENABLED (Fault(caught) /\ Next /\ turns' = turns + 1
                          /\ screen'.view = (IF caught THEN "fallback" ELSE "empty"))
          ELSE \A key \in 0..1, arg \in Args, lazy \in BOOLEAN :
                 (screen.view = "empty" \/ key # screen.key) =>
                   ENABLED (Mount(key, arg, lazy) /\ Next /\ turns' = turns + 1
                            /\ screen'.key = key /\ mountLog'.arg = arg /\ mountLog'.lazy = lazy)
       /\ (screen.view = "fallback" =>
            ENABLED (SameKey /\ Next /\ turns' = turns + 1 /\ screen' = screen)))
  /\ (sent < Calls =>
       \A handle \in handles, action \in Actions :
         ENABLED (invocation' = Invocation(handle, action) /\ Send(handle, action)
                  /\ Next /\ sent' = sent + 1))
  /\ (mail # <<>> => ENABLED (drains' = drains + 1 /\ Drain /\ Next /\ mail' = <<>>))

\* @ref LLP 0470#b2
BoundaryOutcome ==
  [][turns' # turns =>
       /\ turns' = turns + 1 /\ publications' = publications + 1
       /\ UNCHANGED renders
       /\ EB!Allows(observation')
       /\ IF screen.view = "child"
          THEN /\ observation'.kind = "fault" /\ observation'.args[2] = <<Output(screen')>>
               /\ IF screen'.view = "fallback"
                  THEN /\ screen'.key = screen.key /\ screen'.value = 0
                       /\ observation'.args[1] = <<"handles">>
                  ELSE screen' = Empty /\ observation'.args[1] = <<"plain">>
          ELSE IF screen.view = "fallback"
          THEN /\ observation'.kind = "reset"
               /\ observation'.args[1] = (screen.key # screen'.key)
               /\ observation'.args[2] = Output(screen)
               /\ observation'.args[4] = Output(screen')
               /\ (screen'.key = screen.key => screen' = screen)
          ELSE observation' = observation]_vars

\* @ref LLP 0470#b2
RetiresAtCut ==
  [][ LET fault == turns' # turns /\ screen.view = "child"
          unmount == fault /\ screen'.view = "empty"
          allocates == MountCut \/ (fault /\ screen'.view = "fallback")
          owner == CASE allocates -> serial [] unmount -> 0 [] OTHER -> screen.owner
      IN /\ screen'.owner = owner
         /\ screen'.epoch = CASE MountCut -> serial [] unmount -> 0 [] OTHER -> screen.epoch
         /\ retired' = retired \cup ({screen.owner} \ {0, owner})
         /\ owner \notin retired'
         /\ serial' = serial + IF allocates THEN 1 ELSE 0
         /\ handles' = IF MountCut THEN handles \cup {serial} ELSE handles ]_vars

\* @ref LLP 0470#b3
FreshReducer ==
  [][MountCut =>
       /\ screen'.view = "child" /\ screen'.key \in 0..1
       /\ mountLog'.arg \in Args /\ mountLog'.lazy \in BOOLEAN
       /\ U!Mount(mountLog'.arg, mountLog'.lazy, mountLog'.calls, screen'.value)]_vars

\* @ref LLP 0470#b3
DispatchReceipts ==
  [][ IF sent' # sent
      THEN /\ sent' = sent + 1 /\ turns' = turns
           /\ invocation'.handle \in handles /\ invocation'.action \in Actions
           /\ mail' = Append(mail, Receipt(invocation'.handle, invocation'.action))
      ELSE /\ UNCHANGED invocation
           /\ (drains' = drains => UNCHANGED mail) ]_vars

\* @ref LLP 0470#b3
OwnedDispatch ==
  [][ IF drains' # drains
      THEN /\ drains' = drains + 1 /\ UNCHANGED <<turns, sent>>
           /\ mail # <<>> /\ mail' = <<>>
           /\ LET owned == SelectSeq([i \in DOMAIN mail |-> i],
                             LAMBDA i : screen.view = "child" /\ mail[i].owner = screen.owner)
                  word == [i \in DOMAIN owned |-> mail[owned[i]].action]
              IN /\ screen' = [screen EXCEPT !.value = screen'.value]
                 /\ IF word = <<>> THEN UNCHANGED <<screen, renders, publications>>
                    ELSE U!Dispatch("event", screen.value, word, screen'.value,
                                    renders' - renders, publications' - publications)
      ELSE (turns' = turns => UNCHANGED <<screen, renders, publications>>) ]_vars
====
