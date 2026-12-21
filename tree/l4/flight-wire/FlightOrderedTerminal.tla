---- MODULE FlightOrderedTerminal ----
EXTENDS Naturals, FiniteSets

CONSTANTS Items, LateResult, Fault
VARIABLES kind, ending, received, ready, ended, published, stopped,
          demand, delivered, readEnd, cancelled, observed, errorThrough

vars == <<kind, ending, received, ready, ended, published, stopped,
          demand, delivered, readEnd, cancelled, observed, errorThrough>>
Terminal == Items + 1
Slots == 1..(Terminal + 2)
Max(a, b) == IF a > b THEN a ELSE b
Needed == 1..(IF kind = "iterator" /\ ending = "close" THEN Terminal ELSE Items)

Init ==
  /\ kind \in {"stream", "iterator"}
  /\ ending \in {"close", "error"}
  /\ received = 0
  /\ ready = (IF LateResult THEN {} ELSE {Terminal}) \cap Needed
  /\ ended = FALSE
  /\ published = {}
  /\ stopped = "none"
  /\ demand = 0
  /\ delivered = 0
  /\ readEnd = "none"
  /\ cancelled = FALSE
  /\ observed = [i \in Slots |-> "pending"]
  /\ errorThrough = 0

Receive ==
  /\ received < Terminal
  /\ received' = received + 1
  /\ errorThrough' = IF received' = Terminal /\ ending = "error" /\ kind = "iterator"
                      THEN Max(Terminal, demand) ELSE errorThrough
  /\ UNCHANGED <<kind, ending, ready, ended, published, stopped,
                 demand, delivered, readEnd, cancelled, observed>>

Ready ==
  /\ \E i \in Needed \ ready: ready' = ready \cup {i}
  /\ UNCHANGED <<kind, ending, received, ended, published, stopped,
                 demand, delivered, readEnd, cancelled, observed, errorThrough>>

End ==
  /\ ~ended /\ received = Terminal /\ ready = Needed
  /\ ended' = TRUE
  /\ stopped' = IF Fault = "eof closes" /\ kind = "stream" /\ stopped = "none"
                THEN "close" ELSE stopped
  /\ UNCHANGED <<kind, ending, received, ready, published, demand,
                 delivered, readEnd, cancelled, observed, errorThrough>>

Enqueue ==
  /\ kind = "stream" /\ stopped = "none"
  /\ \E i \in ((1..Items) \cap ready) \ published:
       /\ i <= received
       /\ Fault = "skip predecessor" \/ (1..(i - 1)) \subseteq published
       /\ published' = published \cup {i}
       /\ delivered' = IF demand > delivered /\ i = delivered + 1
                        THEN delivered + 1 ELSE delivered
  /\ UNCHANGED <<kind, ending, received, ready, ended, stopped,
                 demand, readEnd, cancelled, observed, errorThrough>>

Stop ==
  /\ kind = "stream" /\ received = Terminal /\ stopped = "none"
  /\ published = 1..Items \/ Fault = "early stop"
  /\ stopped' = ending
  /\ readEnd' = IF demand > delivered THEN ending ELSE readEnd
  /\ UNCHANGED <<kind, ending, received, ready, ended, published,
                 demand, delivered, cancelled, observed, errorThrough>>

\* Finite projection stops at the first terminal read settlement.
ReadStream ==
  /\ kind = "stream" /\ demand = delivered /\ readEnd = "none"
  /\ demand' = demand + 1
  /\ IF ~cancelled /\ (stopped # "error" \/ Fault = "retain on error")
        /\ (delivered + 1) \in published
     THEN /\ delivered' = delivered + 1 /\ UNCHANGED readEnd
     ELSE /\ readEnd' = stopped /\ UNCHANGED delivered
  /\ UNCHANGED <<kind, ending, received, ready, ended, published,
                 stopped, cancelled, observed, errorThrough>>

Cancel ==
  /\ kind = "stream" /\ stopped = "close" /\ ~cancelled
  /\ cancelled' = TRUE
  /\ UNCHANGED <<kind, ending, received, ready, ended, published, stopped,
                 demand, delivered, readEnd, observed, errorThrough>>

Call ==
  /\ kind = "iterator" /\ demand < Cardinality(Slots)
  /\ demand' = demand + 1
  /\ UNCHANGED <<kind, ending, received, ready, ended, published, stopped,
                 delivered, readEnd, cancelled, observed, errorThrough>>

IteratorValue(i) ==
  IF i <= Items THEN "item"
  ELSE IF ending = "error" /\ i <= errorThrough THEN "error"
  ELSE IF ending = "close" /\ i = Terminal THEN "result"
  ELSE "done"

MinOrdinal(i) == IF i <= Items THEN i ELSE Terminal

Settle ==
  /\ kind = "iterator"
  /\ \E i \in 1..demand:
       /\ observed[i] = "pending"
       /\ received >= MinOrdinal(i)
       /\ i \notin Needed \/ i \in ready \/ (i = Terminal /\ Fault = "early result")
       /\ observed' = [observed EXCEPT ![i] =
            IF Fault = "reject future" /\ ending = "error" /\ i > errorThrough
               /\ i > Items THEN "error" ELSE IteratorValue(i)]
  /\ UNCHANGED <<kind, ending, received, ready, ended, published, stopped,
                 demand, delivered, readEnd, cancelled, errorThrough>>

Next == Receive \/ Ready \/ End \/ Enqueue \/ Stop \/ ReadStream \/ Cancel \/ Call \/ Settle
Spec == Init /\ [][Next]_vars

\* At most one read waits. A queued value or an effective terminal
\* must be consumed immediately when the read is issued.
StreamStep ==
  /\ demand' \in demand..(demand + 1)
  /\ delivered' \in delivered..(delivered + 1)
  /\ published \subseteq published'
  /\ Cardinality(published') <= Cardinality(published) + 1
  /\ (stopped # "none" => stopped' = stopped)
  /\ (readEnd # "none" => readEnd' = readEnd)
  /\ (cancelled => cancelled')
  /\ (cancelled' # cancelled => stopped = "close")
  /\ (delivered' > delivered =>
        demand' > demand \/ (demand > delivered /\ published' # published))

StreamChoices ==
  LET i == Cardinality(published) + 1 IN
    /\ (ENABLED (Next /\ demand' > demand)) = (demand = delivered /\ readEnd = "none")
    /\ (ENABLED (Next /\ cancelled' # cancelled)) = (stopped = "close" /\ ~cancelled)
    /\ (ENABLED (Next /\ published' # published)) =
         (i <= Items /\ i <= received /\ i \in ready)
    /\ (ENABLED (Next /\ stopped' # stopped /\ ended' = ended)) =
         (received = Terminal /\ i > Items /\ stopped = "none")

\* @ref LLP 0094#b1 @invariant INV-TERMINALPREFIX
StreamPrefix ==
  kind = "stream" =>
    /\ StreamChoices
    /\ ~ENABLED (Next /\ ~StreamStep)
    /\ demand \in delivered..(delivered + 1)
    /\ (demand > delivered =>
          readEnd = stopped /\ (stopped = "none" => delivered = Cardinality(published)))
    /\ published = 1..Cardinality(published)
    /\ published \subseteq (1..received) \cap ready
    /\ 1..delivered \subseteq published
    /\ (stopped # "none" => received = Terminal /\ published = 1..Items /\ stopped = ending)
    /\ (readEnd # "none" => readEnd = stopped /\ demand = delivered + 1)
    /\ (readEnd = "close" /\ ~cancelled => delivered = Items)

\* A terminal error covers the reserved suffix at dispatch. In particular
\* a later call cannot move this frontier or change a settled slot.
FrontierStep ==
  /\ demand' \in demand..(demand + 1)
  /\ errorThrough' =
       (IF ending = "error" /\ received = Items /\ received' = Terminal
        THEN IF demand > Items THEN demand ELSE Terminal
        ELSE errorThrough)
  /\ \A i \in Slots: observed[i] # "pending" => observed'[i] = observed[i]

\* Compute the expectation independently of the decoder's IteratorValue.
SlotResult(i) ==
  CASE i <= Items -> "item"
    [] ending = "error" -> IF i > errorThrough THEN "done" ELSE "error"
    [] i = Items + 1 -> "result"
    [] OTHER -> "done"

CanObserve(i) ==
  /\ demand >= i
  /\ IF i <= Items THEN received >= i /\ i \in ready
     ELSE received = Terminal /\
          (ending = "error" \/ i > Terminal \/ Terminal \in ready)

\* @ref LLP 0094#b2 @invariant INV-ITERATORSLOTS
IteratorSlots ==
  kind = "iterator" =>
    /\ demand \in 0..(Items + 3)
    /\ (ENABLED (Next /\ demand' = demand + 1)) = (demand < Items + 3)
    /\ ~ENABLED (Next /\ ~FrontierStep)
    /\ \A i \in Slots:
         IF observed[i] = "pending"
         THEN (ENABLED (Next /\ observed'[i] # "pending")) = CanObserve(i)
         ELSE CanObserve(i) /\ observed[i] = SlotResult(i)

\* The complete word supplies every item and only a successful iterator
\* result. No other terminal has a return model to initialize.
Inputs == IF kind = "iterator" /\ ending = "close" THEN 1..(Items + 1) ELSE 1..Items

\* EndIsSilent checks EOF separately. A local step may also update its
\* derived outcome (e.g. an enqueue can fulfill a waiting stream read).
SeparateStep ==
  LET changed == {i \in Slots : observed'[i] # observed[i]}
  IN /\ (received' # received => UNCHANGED <<ready, published, stopped,
             demand, delivered, readEnd, cancelled, observed>>)
     /\ (ready' # ready => UNCHANGED <<published, stopped, demand,
             delivered, readEnd, cancelled, observed, errorThrough>>)
     /\ (published' # published => UNCHANGED <<stopped, demand, readEnd, cancelled, observed>>)
     /\ (stopped' # stopped => UNCHANGED <<demand, delivered, cancelled, observed>>)
     /\ (cancelled' # cancelled => UNCHANGED <<demand, delivered, readEnd, observed>>)
     /\ (demand' # demand => UNCHANGED observed)
     /\ Cardinality(changed) <= 1

ReceiptStep ==
  /\ (ended' = ended => SeparateStep)
  /\ UNCHANGED <<kind, ending>>
  /\ received' \in received..(received + 1)
  /\ ready \subseteq ready'
  /\ Cardinality(ready' \ ready) <= 1
  /\ (ended => ended')
  /\ (ended' # ended => received = Items + 1 /\ ready = Inputs)

InitialTerminal(k, e) ==
  /\ kind' = k /\ ending' = e
  /\ ready' = (IF k = "iterator" /\ e = "close" /\ ~LateResult THEN {Items + 1} ELSE {})
  /\ received' = 0 /\ ended' = FALSE /\ published' = {} /\ stopped' = "none"
  /\ demand' = 0 /\ delivered' = 0 /\ readEnd' = "none" /\ cancelled' = FALSE
  /\ observed' = [i \in 1..(Items + 3) |-> "pending"] /\ errorThrough' = 0

\* Safety only: neither this invariant nor EndIsSilent requires eventual end.
\* @ref LLP 0094#b3
OnlyLocalTerminal ==
  /\ (Init => kind \in {"stream", "iterator"} /\ ending \in {"close", "error"}
                /\ ENABLED (UNCHANGED vars /\ InitialTerminal(kind, ending)))
  /\ \A k \in {"stream", "iterator"}, e \in {"close", "error"} :
       ENABLED (InitialTerminal(k, e) /\ Init')
  /\ received \in 0..(Items + 1)
  /\ ready \subseteq Inputs
  /\ (kind = "iterator" /\ ending = "close" /\ ~LateResult => Items + 1 \in ready)
  /\ (ended => received = Items + 1 /\ ready = Inputs)
  /\ ~ENABLED (Next /\ ~ReceiptStep)
  /\ (ENABLED (Next /\ received' > received)) = (received <= Items)
  /\ \A i \in Inputs \ ready: ENABLED (Next /\ i \in ready')
  /\ (ENABLED (Next /\ ended' # ended)) = (~ended /\ received = Items + 1 /\ ready = Inputs)

\* @ref LLP 0094#b3
EndIsSilent == [][ended' # ended =>
  UNCHANGED <<kind, ending, received, ready, published, stopped, demand,
              delivered, readEnd, cancelled, observed, errorThrough>>]_vars

\* @ref LLP 0094#b4
DiscardIsFinal == [][(stopped = "error" \/ cancelled) => UNCHANGED delivered]_vars

====
