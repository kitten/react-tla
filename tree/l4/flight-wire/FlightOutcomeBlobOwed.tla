---------------------- MODULE FlightOutcomeBlobOwed ------------------------
EXTENDS Naturals, Sequences
CONSTANT Windows
ASSUME Windows \in 1..2

VARIABLES word, sent, received, closed, eof, reads, sites, cells, models
vars == <<word, sent, received, closed, eof, reads, sites, cells, models>>
wire == <<word, sent, received, closed, eof, reads>>
client == <<sites, cells, models>>
Owners == {"Y", "U"}
Start == <<"x", 0>>
Root == <<"root", 0>>
Close == <<"C", 0>>
Holder(b) == <<b, 0>>
Def(b, i) == <<b, i>>
Model(b) == <<b, Windows + 1>>
Block(b) == [i \in 1..(Windows + 1) |-> <<b, i>>]
Seen(row, n) == \E i \in 1..n : word[i] = row
Latched == Seen(Close, received)
Owner(k) == CASE k = 1 -> "Y" [] k = 2 -> "U" [] OTHER -> "undef"
Calls == 4

\* "resolved" stores a recipe, not an initialized result.
Cell(st, owner, listen) == [st |-> st, owner |-> owner, listen |-> listen]
Pending == Cell("pending", "none", FALSE)
Parse(owner, listen) ==
  Cell(IF owner = "undef" \/ owner \in models THEN "init" ELSE "blocked", owner, listen)
Fill(k, old) ==
  IF old.listen THEN Parse(Owner(k), TRUE) ELSE Cell("resolved", Owner(k), FALSE)
Old(k) == IF k <= Len(cells) THEN cells[k] ELSE Pending

Init ==
  /\ word = <<>> /\ sent = 0 /\ received = 0 /\ closed = FALSE /\ eof = FALSE
  /\ reads = [b \in Owners |-> 0]
  /\ sites = <<>> /\ cells = <<>> /\ models = {}
RootJob ==
  /\ word = <<>> /\ word' = <<Start, Root>>
  /\ UNCHANGED <<sent, received, closed, eof, reads, client>>
Yield ==
  /\ word # <<>> /\ ~Seen(Holder("Y"), Len(word))
  /\ word' = Append(word, Holder("Y"))
  /\ UNCHANGED <<sent, received, closed, eof, reads, client>>
Return ==
  /\ Seen(Holder("Y"), Len(word)) /\ ~Seen(Close, Len(word))
  /\ word' = word \o <<Holder("U"), Close>>
  /\ UNCHANGED <<sent, received, closed, eof, reads, client>>
Read(b) ==
  /\ Seen(Holder(b), Len(word)) /\ reads[b] <= Windows
  /\ reads' = [reads EXCEPT ![b] = @ + 1]
  /\ UNCHANGED <<word, sent, received, closed, eof, client>>
Retry(b) ==
  /\ reads[b] = Windows + 1 /\ ~Seen(Model(b), Len(word))
  /\ word' = word \o Block(b)
  /\ UNCHANGED <<sent, received, closed, eof, reads, client>>
Flush ==
  /\ sent < Len(word) /\ sent' = sent + 1
  /\ UNCHANGED <<word, received, closed, eof, reads, client>>
NoTasks == Seen(Close, Len(word)) /\ \A b \in Owners : Seen(Model(b), Len(word))
CloseWritable ==
  /\ ~closed /\ sent = Len(word) /\ NoTasks /\ closed' = TRUE
  /\ UNCHANGED <<word, sent, received, eof, reads, client>>
EOF ==
  /\ closed /\ sent = received /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<word, sent, received, closed, reads, client>>

Receive ==
  /\ received < sent /\ received' = received + 1
  /\ LET r == word[received + 1] IN
       CASE r = Holder("Y") ->
              /\ cells' = [i \in 1..(IF Len(cells) = 0 THEN 1 ELSE Len(cells)) |->
                             IF i = 1 THEN Fill(1, Old(1)) ELSE Old(i)]
              /\ UNCHANGED models
         \* No reentrant program steps inside close or its surplus loop.
         [] r = Close ->
              /\ cells' = [i \in 1..(IF Len(cells) < 2 THEN 2 ELSE Len(cells)) |->
                             IF i = 1 THEN Old(1) ELSE Fill(i, Old(i))]
              /\ UNCHANGED models
         [] (\E b \in Owners : r = Model(b)) ->
              /\ models' = models \cup {r[1]}
              /\ cells' = [i \in 1..Len(cells) |->
                   IF cells[i].st = "blocked" /\ cells[i].owner = r[1]
                   THEN [cells[i] EXCEPT !.st = "init"] ELSE cells[i]]
         [] OTHER -> UNCHANGED <<cells, models>>
  /\ UNCHANGED <<word, sent, closed, eof, reads, sites>>

Demand ==
  /\ Seen(Root, received) /\ Len(sites) < Calls
  /\ LET k == Len(sites) + 1 IN
       IF Latched /\ k > Len(cells)
       THEN /\ sites' = Append(sites, "fast") /\ UNCHANGED cells
       ELSE /\ sites' = Append(sites, IF k > Len(cells) THEN "reserved" ELSE "buffered")
            /\ cells' = IF k > Len(cells) THEN Append(cells, Pending) ELSE cells
  /\ UNCHANGED <<wire, models>>
Attach(k) ==
  /\ k <= Len(sites) /\ sites[k] # "fast"
  /\ CASE cells[k].st = "pending" /\ ~cells[k].listen ->
            cells' = [cells EXCEPT ![k].listen = TRUE]
       [] cells[k].st = "resolved" ->
            cells' = [cells EXCEPT ![k] = Parse(@.owner, TRUE)]
       [] OTHER -> FALSE
  /\ UNCHANGED <<wire, sites, models>>

Next ==
  \/ RootJob \/ Yield \/ Return \/ Flush \/ Receive \/ CloseWritable \/ EOF \/ Demand
  \/ \E b \in Owners : Read(b) \/ Retry(b)
  \/ \E k \in 1..Calls : Attach(k)
Spec == Init /\ [][Next]_vars
Fair == Spec /\ WF_vars(Next)

Settled(k) == k <= Len(sites) /\ (sites[k] = "fast" \/ cells[k].st = "init")
Expected(k) ==
  CASE k = 1 -> Seen(Holder("Y"), received) /\ "Y" \in models
    [] k = 2 -> Latched /\ "U" \in models
    [] OTHER -> Latched
Observed(k) ==
  IF sites[k] = "fast" THEN <<TRUE, "undef">> ELSE <<k # 1, cells[k].owner>>

\* @ref LLP 0158#b35
WireSafety ==
  /\ received <= sent /\ sent <= Len(word)
  /\ models = {b \in Owners : Seen(Model(b), received)}
  /\ Latched => Seen(Holder("U"), received - 1)
  /\ closed => NoTasks /\ sent = Len(word)
  /\ eof => closed /\ received = sent
  /\ \A b \in models :
       /\ Seen(Holder(b), received - 1)
       /\ \A i \in 1..Windows : Seen(Def(b, i), received - (Windows + 1 - i))

\* @ref LLP 0158#b35
OutcomeSafety ==
  /\ \A k \in 1..Len(cells) :
       /\ cells[k].st # "pending" => cells[k].owner = Owner(k)
       /\ cells[k].st = "blocked" => k <= 2 /\ Owner(k) \notin models
       /\ cells[k].listen => k <= Len(sites) /\ (Settled(k) <=> Expected(k))
  /\ \A k \in 1..Len(sites) :
       Settled(k) => Expected(k) /\ Observed(k) = <<k # 1, Owner(k)>>

\* @ref LLP 0158#b35
SurplusSafety ==
  \A k \in 3..Len(sites) :
    /\ IF sites[k] = "fast" THEN Latched /\ k > Len(cells)
        ELSE sites[k] = "reserved" /\ k <= Len(cells)
    /\ Settled(k) => Observed(k) = <<TRUE, "undef">>

Complete == eof /\ Len(sites) = Calls /\ \A k \in 1..Calls : Settled(k)

\* @ref LLP 0158#b35
OwedCompletion == <>[]Complete

Witness == "off"
\* @ref LLP 0158#b35
ExcludeWitness ==
  CASE Witness = "terminal-ahead" -> ~(Settled(2) /\ cells[1].st = "blocked")
    [] Witness = "return-blocked" -> ~(Settled(1) /\ Latched /\ Len(cells) >= 2 /\ cells[2].st = "blocked")
    [] Witness = "surplus-ahead" -> ~(Settled(3) /\ cells[2].st = "blocked")
    [] Witness = "mixed" -> ~(Complete /\ sites[3] = "reserved" /\ sites[4] = "fast")
    [] Witness = "late-attach" -> ~(eof /\ sites = <<"reserved", "reserved", "reserved">>
                                    /\ cells[3].st = "resolved")
    [] OTHER -> TRUE
=============================================================================
