---- MODULE SelectorStore ----
EXTENDS Naturals
\* React bd1b10d8245d: public useSyncExternalStore snapshot and subscription.
CONSTANTS Budget, Values
VARIABLES source, screen, publishedSource, owed, left
vars == <<source, screen, publishedSource, owed, left>>
Readers == 1..2
Bits == {0, 1}
Snapshot(value) == IF value = 0 THEN "off" ELSE "on"
Select(value) == <<value % 2, (value \div 2) % 2>>

Store == INSTANCE ExternalStoreContract
  WITH Snapshots <- {"off", "on"}, Subscriptions <- {}, observation <- screen

Init ==
  /\ source = 0 /\ screen = Select(0) /\ publishedSource = 0
  /\ owed = {} /\ left = Budget

Write(value) ==
  /\ value \in Values
  /\ source' = value
  /\ \E requests \in SUBSET Readers:
       /\ \A reader \in Readers:
            Store!Request(Snapshot(screen[reader]), Snapshot(Select(value)[reader]), reader \in requests)
       /\ owed' = owed \cup requests
  /\ UNCHANGED <<screen, publishedSource>>

Present(view) ==
  /\ owed # {}
  /\ \A reader \in Readers: Store!Reads(Snapshot(Select(source)[reader]), Snapshot(view[reader]))
  /\ screen' = view /\ publishedSource' = source /\ owed' = {}
  /\ UNCHANGED source

Next ==
  /\ left > 0 /\ left' = left - 1
  /\ \/ \E value \in Values: Write(value)
      \/ \E a, b \in Bits: Present(<<a,b>>)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0329#b1
FreshSelection ==
  /\ screen = Select(publishedSource)
  /\ screen[1] + 2 * screen[2] = publishedSource
  /\ (left > 0 /\ owed # {} =>
       ENABLED (Present(Select(source)) /\ Next /\ screen' = Select(source) /\
                publishedSource' = source /\ owed' = {} /\ left' = left - 1))

\* @ref LLP 0329#b2
ChangedReadersOwed ==
  /\ \A reader \in Readers: screen[reader] # Select(source)[reader] => reader \in owed
  /\ (left > 0 =>
       \A value \in Values :
         LET due == owed \cup {r \in Readers : screen[r] # Select(value)[r]}
         IN /\ ENABLED (Write(value) /\ Next /\ source' = value /\ owed' = due /\
                        UNCHANGED <<screen, publishedSource>> /\ left' = left - 1)
            /\ ~ENABLED (Write(value) /\ owed' # due))
====
