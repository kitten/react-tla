---- MODULE FlightBlobRender ----
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Family, Size, Fault
Outcome == Family = "outcome"
Items == IF Outcome THEN 1 ELSE Size
Windows == IF Outcome THEN Size ELSE 3 - Size
ASSUME Family \in {"outcome", "root"} /\ Size \in 1..2

Def(b, i) == IF b = "A" THEN (IF i = 1 THEN "A1" ELSE "A2")
             ELSE IF i = 1 THEN "B1" ELSE "B2"
Block(b) == [i \in 1..Windows |-> Def(b, i)] \o <<b>>
First == IF Outcome THEN "yield-1" ELSE "root"
Holder == IF Outcome THEN "outline" ELSE "q"
Base == IF Outcome THEN <<First, "return">>
        ELSE IF Items = 1 THEN <<"yield-1", "C", "q">>
        ELSE <<"yield-1", "yield-2", "C", "q">>
Jobs == {Base[i] : i \in 1..Len(Base)} \cup {"A", "B"}
Initial == <<"start", "root">>

Emit(j) == CASE j \in {"A", "B"} -> Block(j)
           [] j = "return" -> <<"outline", "C">>
           [] OTHER -> <<j>>

Seen(w, r) == r \in {w[i] : i \in 1..Len(w)}
EnabledJob(w, j) ==
  /\ ~Seen(w, IF j = "return" THEN "C" ELSE j)
  /\ CASE j = "A" -> Seen(w, First)
       [] j = "B" -> Seen(w, Holder)
       [] j = "yield-2" \/ j = "return" -> Seen(w, "yield-1")
       [] j = "C" -> Seen(w, IF Items = 1 THEN "yield-1" ELSE "yield-2")
       [] OTHER -> TRUE

RECURSIVE Words(_, _)
Words(w, n) ==
  IF n = 0 THEN {w}
  ELSE UNION {Words(w \o Emit(j), n - 1) : j \in {k \in Jobs : EnabledJob(w, k)}}

Terminal == Items + 1
Sites == 1..(Terminal + 2)
Result == Terminal + 3
Slots == IF Outcome THEN Sites ELSE Sites \cup {Result}

VARIABLES word, prefix, eof, calls, capture, focus, reg, grant, job, reads, host
vars == <<word, prefix, eof, calls, capture, focus, reg, grant, job, reads, host>>

At(n, r) == Seen(SubSeq(word, 1, n), r)
RootReady(n) == At(n, IF Outcome THEN "root" ELSE "A")
Due(k) ==
  CASE Outcome /\ k = 1 -> <<FALSE, "Blob", 4, "text/x-y">>
    [] Outcome /\ k = Terminal -> <<TRUE, "Blob", 4, "text/x-u">>
    [] k = Result -> <<"Blob", 4, "text/x-result">>
    [] k < Terminal -> <<FALSE, k - 1>>
    [] OTHER -> <<TRUE, "">>
Ready(n, k) ==
  CASE Outcome /\ k = 1 -> At(n, "yield-1") /\ At(n, "A")
    [] Outcome /\ k = Terminal -> At(n, "C") /\ At(n, "outline") /\ At(n, "B")
    [] k = Result -> At(n, "q") /\ At(n, "B")
    [] k = 1 -> At(n, "yield-1")
    [] k < Terminal -> At(n, "yield-2")
    [] OTHER -> At(n, "C")
Recipe(n, k) ==
  CASE k = Result -> At(n, "q")
    [] k < Terminal -> At(n, IF k = 1 THEN "yield-1" ELSE "yield-2")
    [] k = Terminal /\ Outcome -> At(n, "C") /\ At(n, "outline")
    [] OTHER -> At(n, "C")

InputReady(n, k) ==
  CASE Outcome /\ k = 1 -> At(n, "A")
    [] Outcome /\ k = Terminal -> Fault = "early-blob" \/ At(n, "B")
    [] k = Result -> Fault = "early-result" \/ At(n, "B")
    [] OTHER -> TRUE

CanRead(n, k) == Recipe(n, k) /\ InputReady(n, k)

Init ==
  /\ word \in Words(Initial, Cardinality(Jobs))
  /\ focus \in Slots
  /\ prefix = 0 /\ eof = FALSE /\ calls = <<>> /\ capture = <<>>
  /\ reg = "none" /\ grant = <<>> /\ job = FALSE /\ reads = <<>> /\ host = <<>>

Receive ==
  /\ prefix < Len(word) /\ prefix' = prefix + 1
  /\ IF reg # "none" /\ grant = <<>> /\ CanRead(prefix', focus) /\ Fault # "lose-wake"
     THEN grant' = Due(focus)
     ELSE UNCHANGED grant
  /\ UNCHANGED <<word, eof, calls, capture, focus, reg, job, reads, host>>

EOF ==
  /\ prefix = Len(word) /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<word, prefix, calls, capture, focus, reg, grant, job, reads, host>>

Call ==
  /\ RootReady(prefix) /\ Len(calls) < Cardinality(Sites)
  /\ LET k == Len(calls) + 1
     IN calls' = Append(calls, <<k, prefix,
          IF k > Terminal /\ At(prefix, "C") THEN "fresh" ELSE "buffer">>)
  /\ UNCHANGED <<word, prefix, eof, capture, focus, reg, grant, job, reads, host>>

Submit ==
  /\ capture = <<>> /\ Len(calls) = Cardinality(Sites)
  /\ capture' = IF Fault = "replace" THEN
                    [calls EXCEPT ![Terminal + 1] = calls[Terminal + 2]]
                  ELSE calls
  /\ UNCHANGED <<word, prefix, eof, calls, focus, reg, grant, job, reads, host>>

Register ==
  /\ capture # <<>> /\ reg = "none"
  /\ reg' \in {"noop", "onResolution", "settle"}
  /\ grant' = IF CanRead(prefix, focus) THEN Due(focus) ELSE <<>>
  /\ UNCHANGED <<word, prefix, eof, calls, capture, focus, job, reads, host>>

Reaction ==
  /\ reg = "settle" /\ grant # <<>> /\ ~job /\ job' = TRUE
  /\ UNCHANGED <<word, prefix, eof, calls, capture, focus, reg, grant, reads, host>>

Read ==
  /\ capture # <<>> /\ reads = <<>>
  /\ \A k \in Slots : CanRead(prefix, k)
  /\ reads' = [k \in Slots |-> Due(IF k = Result THEN k ELSE capture[k][1])]
  /\ UNCHANGED <<word, prefix, eof, calls, capture, focus, reg, grant, job, host>>

View(values) == <<IF Outcome THEN <<>> ELSE <<"Blob", 4, "text/x-direct">>, values>>
Commit ==
  /\ reads # <<>> /\ host = <<>> /\ host' = View(reads)
  /\ UNCHANGED <<word, prefix, eof, calls, capture, focus, reg, grant, job, reads>>

Next == Receive \/ EOF \/ Call \/ Submit \/ Register \/ Reaction \/ Read \/ Commit
Spec == Init /\ [][Next]_vars
        /\ WF_vars(Receive) /\ WF_vars(EOF) /\ WF_vars(Call) /\ WF_vars(Submit)
        /\ WF_vars(Reaction) /\ WF_vars(Read) /\ WF_vars(Commit)

\* @ref LLP 0271#b1
HolderReadiness ==
  /\ \A k \in Slots : CanRead(prefix, k) = Ready(prefix, k)
  /\ \A b \in {"A", "B"} :
       At(prefix, b) =>
         /\ At(prefix - 1, IF b = "A" THEN First ELSE Holder)
         /\ \A i \in 1..Windows : At(prefix - 1, Def(b, i))
  /\ At(prefix, "C") /\ Outcome => At(prefix - 1, "outline")

\* @ref LLP 0271#b2
RetainedRoutes ==
  /\ capture # <<>> => capture = calls /\ Len(capture) = Cardinality(Sites)
  /\ \A k \in 1..Len(calls) :
       /\ calls[k][1] = k /\ RootReady(calls[k][2])
       /\ (calls[k][3] = "fresh") = (k > Terminal /\ At(calls[k][2], "C"))

\* @ref LLP 0271#b3
DeliveryAndTree ==
  /\ reg # "none" => capture # <<>> /\
       grant = (IF Ready(prefix, focus) THEN Due(focus) ELSE <<>>)
  /\ job => reg = "settle" /\ grant # <<>>
  /\ reads # <<>> => \A k \in Slots : Ready(prefix, k) /\ reads[k] = Due(k)
  /\ host # <<>> => host = View([k \in Slots |-> Due(k)])

\* @ref LLP 0271#b3
OwedCommit ==
  /\ <>(eof /\ host # <<>>)
  /\ (reg # "none" ~> grant # <<>>)
  /\ ((reg = "settle" /\ grant # <<>>) ~> job)
  /\ [][(grant # <<>> => UNCHANGED grant) /\ (capture # <<>> => UNCHANGED capture)
        /\ (host # <<>> => UNCHANGED host)]_vars

\* @ref LLP 0271#b4
ExcludeMixed ==
  Fault = "exclude-mixed" => ~(host # <<>> /\ capture[Terminal + 1][3] = "buffer" /\ capture[Terminal + 2][3] = "fresh")
====
