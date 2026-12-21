---- MODULE ActionQueueCheck ----
EXTENDS Naturals, Sequences
CONSTANT Length
VARIABLES ids, events, step, active, result, terminal
Apply(previous, call) == previous * 10 + call.digit
A == INSTANCE ActionQueueEnvironment WITH InitialValue <- 0
Call(id) == [id |-> id, digit |-> id]

Init ==
  /\ ids = [i \in 1..Length |-> i]
  /\ events = <<>> /\ step = 1 /\ active = FALSE /\ result = 0 /\ terminal = FALSE
Next ==
  /\ ~terminal /\ UNCHANGED ids
  /\ \/ /\ step <= Length /\ ~active
        /\ events' = Append(events, [kind |-> "start", id |-> step, previous |-> result])
        /\ active' = TRUE /\ UNCHANGED <<result, step, terminal>>
     \/ /\ active /\ step = 1 /\ Len(events) = 1
        /\ events' = Append(events, [kind |-> "view", pending |-> TRUE, shown |-> 0])
        /\ UNCHANGED <<active, result, step, terminal>>
     \/ /\ active /\ active' = FALSE
        /\ result' = 10 * result + step
        /\ events' = Append(events, [kind |-> "resolve", id |-> step, result |-> result'])
        /\ step' = step+1 /\ UNCHANGED terminal
     \/ /\ active /\ active' = FALSE
        /\ events' = Append(events, [kind |-> "reject", id |-> step, reason |-> "failure"])
        /\ terminal' = TRUE /\ UNCHANGED <<result, step>>
     \/ /\ step > Length
        /\ events' = Append(events, [kind |-> "view", pending |-> FALSE, shown |-> result])
        /\ terminal' = TRUE /\ UNCHANGED <<active, result, step>>

\* @ref LLP 0449#b1
CompleteCohort ==
  /\ A!ActionWord(ids, events) = terminal
  /\ (terminal => ~A!ActionWord(ids, Append(events, A!Start(Length+1, result))))
  /\ ~A!ActionWord(ids, <<A!Start(2,0), A!Reject(2,"bad")>>)
  /\ ~A!ActionWord(ids, <<A!Start(1,0), A!Start(2,0), A!Reject(2,"bad")>>)
  /\ ~A!ActionWord(ids, <<A!Start(1,0), A!Resolve(1,1), A!Start(2,0), A!Reject(2,"bad")>>)
  /\ ~A!ActionWord(ids, <<A!Start(1,0), A!View(FALSE,0), A!Reject(1,"bad")>>)
  /\ (terminal => ~ENABLED Next)
  /\ (~terminal =>
       IF active THEN
         LET value == Apply(result, Call(step))
         IN /\ ENABLED (Next /\ events' = Append(events, A!Resolve(step, value))
                             /\ ~active' /\ step' = step + 1 /\ result' = value /\ ~terminal')
            /\ ENABLED (Next /\ events' = Append(events, A!Reject(step, "failure")) /\ terminal')
            /\ (step = 1 /\ Len(events) = 1 =>
                 ENABLED (Next /\ events' = Append(events, A!View(TRUE, 0))
                               /\ UNCHANGED <<active, result, step, terminal>>))
       ELSE IF step <= Length THEN
         ENABLED (Next /\ events' = Append(events, A!Start(step, result))
                       /\ active' /\ UNCHANGED <<result, step, terminal>>)
       ELSE ENABLED (Next /\ events' = Append(events, A!View(FALSE, result)) /\ terminal'))

\* @ref LLP 0449#b1
SelectedCalls == Init =>
  LET one == Call(1)
      two == Call(2)
      three == Call(3)
      four == Call(4)
      ledger == <<A!Request(two, {"d"}, <<one>>), A!Request(three, {"s"}, <<one>>)>>
      first == <<one,three>>
      both == <<one,two,three,four>>
  IN /\ A!Receipt(ledger, {}, {"s"}, 4, <<>>, first, 13)
     /\ A!Receipt(ledger, {3}, {"d"}, 4, <<four>>, both, 1234)
     /\ ~A!Receipt(ledger, {}, {"s"}, 4, <<>>, <<three>>, 3)
     /\ ~A!Receipt(ledger, {}, {"d"}, 3, <<>>, <<one,two,three>>, 123)
     /\ ~A!Receipt(ledger, {3}, {"d"}, 4, <<four>>, <<one,two,one,three,four>>, 12134)
     /\ ~A!Receipt(ledger, {3}, {"d"}, 4, <<four>>, both, 123)
     /\ A!OptimisticView(5, <<one,two>>, 512)
     /\ A!OptimisticView(6, <<one,two>>, 612)
     /\ A!OptimisticView(6, <<>>, 6)
     /\ ~A!OptimisticView(6, <<two,one>>, 621)
====
