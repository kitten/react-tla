---- MODULE RequestCache ----
EXTENDS Integers, Sequences

VARIABLES pin, dev, outcome, phase, request, memo, calls, reads, outside,
          signal, events, factories, entered, transition, uses, attempts, result
vars == <<pin, dev, outcome, phase, request, memo, calls, reads, outside,
          signal, events, factories, entered, transition, uses, attempts, result>>

\* Two object identities and a primitive suffix, including an omitted argument.
Word == <<"a.nan","a.nan","b.nan","a.minus","a.plus","a","a.undefined","a.error","a.error">>
Key(x) == IF x = "a.minus" THEN "a.plus" ELSE x
Empty == [k \in {Key(Word[i]) : i \in DOMAIN Word} |-> 0]
Offset == 6 * (request - 1)
Retries == outcome \in {"fulfill","reject"}

\* The server internals omit the transition field. The enabled
\* transition path tests only for null before accessing its types.
InitialTransition == "undefined"
CanEnter == pin /\ InitialTransition = "null"
Start == IF ~pin THEN "absent" ELSE IF CanEnter THEN "scope" ELSE "types-error"

Use(kind) ==
  CASE kind = "thenable" -> "ready"
    [] kind = "clientContext" -> "context"
    [] kind = "null" -> "null-error"
    [] OTHER -> "unsupported"

Init ==
  /\ pin \in BOOLEAN /\ dev \in BOOLEAN
  /\ outcome \in {"skip","fulfill","reject","abort"}
  /\ phase = "outside" /\ request = 0 /\ memo = Empty /\ calls = 0 /\ reads = <<>>
  /\ outside = <<TRUE, TRUE, pin>> /\ transition = Start /\ entered = CanEnter
  /\ signal = 0 /\ events = <<>> /\ factories = <<>>
  /\ uses = <<>> /\ attempts = 0 /\ result = "none"

Begin ==
  /\ phase \in {"outside","end"} /\ request < 2
  /\ phase' = "read" /\ request' = request + 1
  /\ memo' = Empty /\ reads' = <<>>
  /\ signal' = request + 1 /\ events' = <<>>
  /\ factories' = IF pin THEN <<2 * request + 1,2 * request + 2,2 * request + 1,2>> ELSE <<>>
  /\ transition' = Start /\ entered' = CanEnter
  /\ uses' = <<Use("clientContext"),Use("number"),Use("null"),Use("thenable")>>
  /\ attempts' = 1 /\ result' = "none"
  /\ UNCHANGED <<pin, dev, outcome, calls, outside>>

Lookup ==
  /\ phase = "read" /\ Len(reads) < Len(Word)
  /\ LET key == Key(Word[Len(reads) + 1])
         miss == memo[key] = 0
         value == IF key = "a.error" THEN -(calls + 1) ELSE calls + 1
         token == IF miss THEN value ELSE memo[key]
     IN /\ calls' = IF miss THEN calls + 1 ELSE calls
        /\ memo' = [memo EXCEPT ![key] = token]
        /\ reads' = Append(reads,token)
  /\ UNCHANGED <<pin, dev, outcome, phase, request, outside, signal, events, factories,
                 entered, transition, uses, attempts, result>>

Suspend ==
  /\ phase = "read" /\ Len(reads) = Len(Word) /\ outcome # "skip"
  /\ phase' = "pending"
  /\ UNCHANGED <<pin, dev, outcome, request, memo, calls, reads, outside, signal,
                 events, factories, entered, transition, uses, attempts, result>>

Finish ==
  /\ (phase = "pending" \/ (phase = "read" /\ Len(reads) = Len(Word) /\ outcome = "skip"))
  /\ phase' = "end"
  /\ attempts' = IF Retries THEN attempts + 1 ELSE attempts
  /\ reads' = IF Retries THEN reads \o <<memo["a.nan"],memo["a.error"]>> ELSE reads
  /\ events' = Append(events, IF outcome = "abort" THEN "caller" ELSE "complete")
  /\ result' = CASE outcome = "skip" -> "skipped"
                  [] outcome = "fulfill" -> "value"
                  [] OTHER -> "error"
  /\ UNCHANGED <<pin, dev, outcome, request, memo, calls, outside, signal,
                 factories, entered, transition, uses>>

Next == Begin \/ Lookup \/ Suspend \/ Finish
Spec == Init /\ [][Next]_vars

\* Independent first-encounter ordinals. Negative IDs denote thrown objects.
Ordinals == <<1,1,2,3,3,4,5,-6,-6,1,-6>>
Expected(i) == IF Ordinals[i] < 0 THEN Ordinals[i] - Offset ELSE Ordinals[i] + Offset

\* @ref LLP 0405#b1
RequestMemo ==
  /\ outside[1]
  /\ (\A i \in DOMAIN reads : reads[i] = Expected(i))
  /\ (phase = "end" => calls = 6 * request /\ Len(reads) = (IF Retries THEN 11 ELSE 9))

\* @ref LLP 0405#b2
SignalLifetime ==
  /\ outside[2] /\ signal = request
  /\ events = (IF phase # "end" THEN <<>> ELSE IF outcome = "abort" THEN <<"caller">> ELSE <<"complete">>)

\* @ref LLP 0405#b3
RequestFactories ==
  /\ outside[3] = pin
  /\ (IF request = 0 \/ ~pin THEN factories = <<>>
      ELSE factories = (IF request = 1 THEN <<1,2,1,2>> ELSE <<3,4,3,2>>))

\* @ref LLP 0405#b5
ServerTransition ==
  ~entered /\ transition = (IF pin THEN "types-error" ELSE "absent")

\* @ref LLP 0405#b6
FlightUse ==
  request > 0 =>
    /\ uses = <<"context","unsupported","null-error","ready">>
    /\ (IF phase = "end"
        THEN <<attempts,result>> = (CASE outcome = "skip" -> <<1,"skipped">>
                                     [] outcome = "fulfill" -> <<2,"value">>
                                     [] outcome = "reject" -> <<2,"error">>
                                     [] OTHER -> <<1,"error">>)
        ELSE attempts = 1 /\ result = "none")
====
