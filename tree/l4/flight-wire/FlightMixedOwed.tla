-------------------------- MODULE FlightMixedOwed --------------------------
EXTENDS Integers, Sequences, FiniteSets

CONSTANT Repeatable
Handles == IF Repeatable THEN 1..2 ELSE 1..3
Readers == IF Repeatable THEN <<1, 1, 2>> ELSE <<1, 2, 3>>
Program == IF Repeatable THEN <<1,1,1,1,2,3,3>> ELSE <<1,1,1,2,2,3,3>>

\* A logical address is (handle, role), injective under the shared allocator.
A == "$-1365a"
L == "1366-e-acute"
U == "undefined"
Def(h) == IF h = 1 THEN "ref-text-1" ELSE "ref-text-2"
Writer(h) == IF h = 1 THEN "ref-writer-1" ELSE "ref-writer-2"
Row(h, kind, payload) == <<h, kind, payload>>
Blocks(h) ==
  IF Repeatable THEN
    IF h = 1 THEN <<<<Row(h,"item","11")>>, <<Row(h,"item","12")>>,
                    <<Row(h,"writer","13"), Row(h,"C",Writer(h))>>>>
    ELSE <<<<Row(h,"C",U)>>>>
  ELSE CASE h = 1 -> <<<<Row(h,"text",A), Row(h,"record",Def(h))>>, <<Row(h,"C",U)>>>>
         [] h = 2 -> <<<<Row(h,"text",L), Row(h,"writer",Def(h)), Row(h,"C",Writer(h))>>>>
         [] OTHER -> <<<<Row(h,"direct","")>>, <<Row(h,"C",U)>>>>
RootRows == (IF Repeatable THEN <<Row(1,"X",0),Row(2,"x",0)>>
             ELSE <<Row(1,"x",0),Row(2,"x",0),Row(3,"x",0)>>) \o <<Row(0,"root",0)>>
Terminal(h) == Len(Blocks(h))

Pending == <<"pending",FALSE,U>>
Model(done, token) == <<"model",done,token>>
Value(done, value) == <<"value",done,value>>
Record(x) == [leaf |-> x]

VARIABLES pos, rows, written, closed, read, eof, defs, buf, wi, latched, loop,
          cursors, sites, attached
producer == <<pos, rows>>
transport == <<written, closed, read, eof>>
controller == <<defs, buf, wi, latched, loop>>
program == <<cursors, sites, attached>>
vars == <<producer, transport, controller, program>>

Init ==
  /\ pos = [h \in Handles |-> 0] /\ rows = <<>>
  /\ written = 0 /\ closed = FALSE /\ read = 0 /\ eof = FALSE
  /\ defs = [h \in Handles |-> [text |-> U, writer |-> U]]
  /\ buf = [h \in Handles |-> <<>>] /\ wi = [h \in Handles |-> 0]
  /\ latched = {} /\ loop = 0
  /\ cursors = [r \in 1..Len(Readers) |-> 0]
  /\ sites = <<>> /\ attached = 0

RootWalk ==
  /\ rows = <<>> /\ rows' = RootRows /\ UNCHANGED pos
  /\ UNCHANGED <<transport, controller, program>>
Emit(h) ==
  /\ rows # <<>> /\ pos[h] < Terminal(h)
  /\ pos' = [pos EXCEPT ![h] = @ + 1]
  /\ rows' = rows \o Blocks(h)[pos'[h]]
  /\ UNCHANGED <<transport, controller, program>>
Producer == RootWalk \/ \E h \in Handles : Emit(h)
Write ==
  /\ written < Len(rows) /\ written' = written + 1
  /\ UNCHANGED <<closed, read, eof, producer, controller, program>>
Finish ==
  /\ ~closed /\ \A h \in Handles : pos[h] = Terminal(h)
  /\ written = Len(rows) /\ closed' = TRUE
  /\ UNCHANGED <<written, read, eof, producer, controller, program>>
EOFReceive ==
  /\ closed /\ read = written /\ loop = 0 /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<written, closed, read, producer, controller, program>>

\* Only the tokens of this exact word are accepted. Writer models are lazy
\* until dereferenced by initialization of a terminal result.
Decode(token) ==
  IF token = Writer(2) THEN IF defs[2].writer = Def(2) THEN defs[2].text ELSE U
  ELSE IF token = Writer(1) THEN defs[1].writer
  ELSE IF token = Def(1) THEN Record(defs[1].text)
  ELSE token
Initialized(x) == IF x[1] = "model" THEN Value(x[2], Decode(x[3])) ELSE x
Listening(h,k) == \E j \in 1..attached : sites[j] = <<h,k>>
Resolve(h,k,x) == IF Listening(h,k) THEN Initialized(x) ELSE x
Fill(b,k,x) == IF k > Len(b) THEN Append(b,x) ELSE [b EXCEPT ![k] = x]

Dispatch ==
  /\ read < written /\ loop = 0 /\ read' = read + 1
  /\ LET r == rows[read']
         h == r[1]
         kind == r[2]
         token == r[3]
     IN CASE kind = "text" ->
             /\ defs' = [defs EXCEPT ![h].text = token]
             /\ UNCHANGED <<buf, wi, latched, loop>>
          [] kind = "writer" ->
             /\ defs' = [defs EXCEPT ![h].writer = token]
             /\ UNCHANGED <<buf, wi, latched, loop>>
          [] kind \in {"item","record","direct","C"} ->
             LET k == wi[h] + 1
                 x == IF kind = "direct" THEN Value(FALSE,token) ELSE Model(kind = "C",token)
             IN /\ buf' = [buf EXCEPT ![h] = Fill(@,k,Resolve(h,k,x))]
                /\ wi' = [wi EXCEPT ![h] = k]
                /\ latched' = IF kind = "C" THEN latched \cup {h} ELSE latched
                /\ loop' = IF kind = "C" /\ k < Len(buf'[h]) THEN h ELSE 0
                /\ UNCHANGED defs
          [] OTHER -> UNCHANGED controller
  /\ UNCHANGED <<producer, written, closed, eof, program>>

\* No dispatch, EOF or user action inside synchronous C. Each iteration
\* resolves one reservation and any passive listener returns synchronously.
CloseStep ==
  /\ loop # 0
  /\ LET h == loop
         k == wi[h] + 1
     IN /\ wi' = [wi EXCEPT ![h] = k]
        /\ buf' = [buf EXCEPT ![h][k] = Resolve(h,k,Model(TRUE,U))]
        /\ loop' = IF k < Len(buf[h]) THEN h ELSE 0
  /\ UNCHANGED <<producer, transport, defs, latched, program>>

Call ==
  /\ read >= Len(RootRows) /\ loop = 0 /\ Len(sites) < Len(Program)
  /\ LET r == Program[Len(sites)+1]
         h == Readers[r]
         k == cursors[r]+1
         fast == h \in latched /\ k > Len(buf[h])
     IN /\ sites' = Append(sites, <<h, IF fast THEN 0 ELSE k>>)
        /\ cursors' = IF fast THEN cursors ELSE [cursors EXCEPT ![r] = k]
        /\ buf' = IF ~fast /\ k > Len(buf[h])
                  THEN [buf EXCEPT ![h] = Append(@,Pending)] ELSE buf
  /\ UNCHANGED <<producer, transport, defs, wi, latched, loop, attached>>

Attach ==
  /\ attached < Len(sites) /\ loop = 0 /\ attached' = attached + 1
  /\ LET s == sites[attached']
     IN buf' = IF s[2] = 0 THEN buf ELSE [buf EXCEPT ![s[1]][s[2]] = Initialized(@)]
  /\ UNCHANGED <<producer, transport, defs, wi, latched, loop, cursors, sites>>

Next == Producer \/ Write \/ Finish \/ Dispatch \/ CloseStep \/ EOFReceive \/ Call \/ Attach
SafetySpec == Init /\ [][Next]_vars
Spec == SafetySpec /\ WF_vars(Producer) /\ WF_vars(Write) /\ WF_vars(Finish)
        /\ WF_vars(Dispatch) /\ WF_vars(CloseStep) /\ WF_vars(EOFReceive)
        /\ WF_vars(Call) /\ WF_vars(Attach)

At(j) == LET s == sites[j] IN IF s[2] = 0 THEN Value(TRUE,U) ELSE buf[s[1]][s[2]]
Ordinal(j) == Cardinality({i \in 1..j : Program[i] = Program[j]})
Expected(h,k) ==
  IF Repeatable THEN
    IF h = 1 /\ k <= 3 THEN Value(k = 3,<<"11","12","13">>[k]) ELSE Value(TRUE,U)
  ELSE CASE h = 1 /\ k = 1 -> Value(FALSE,Record(A))
         [] h = 2 /\ k = 1 -> Value(TRUE,L)
         [] h = 3 /\ k = 1 -> Value(FALSE,"")
         [] OTHER -> Value(TRUE,U)

\* @ref LLP 0156#b7
\* @ref LLP 0157#b6
OwedSafety ==
  /\ \A j \in 1..Len(sites) :
       /\ LET h == Readers[Program[j]]
              k == Ordinal(j)
          IN /\ (At(j)[1] = "value" => At(j) = Expected(h,k))
             /\ (sites[j] = <<h,k>> \/
                   (sites[j] = <<h,0>> /\ h \in latched /\ k > Len(buf[h])))
       /\ (j <= attached => At(j)[1] # "model")
       /\ (eof => At(j)[1] # "pending")
  /\ (closed => written = Len(rows) /\ \A h \in Handles : pos[h] = Terminal(h))
  /\ (eof => closed /\ read = Len(rows) /\ latched = Handles /\ loop = 0)

Ready == eof /\ Len(sites) = Len(Program) /\ \A j \in 1..Len(sites) : At(j)[1] # "pending"
Complete == Ready /\ attached = Len(Program) /\ \A j \in 1..Len(sites) : At(j)[1] = "value"

\* @ref LLP 0156#b7
\* @ref LLP 0157#b6
EventuallyInitialized == <>Complete

NoReadyUninitialized == ~(Ready /\ \E j \in 1..Len(sites) : At(j)[1] = "model")
NoInitializedBeforeFinish == ~(~closed /\ Len(sites) = Len(Program) /\
  \A j \in 1..Len(sites) : At(j)[1] = "value")
NoEarlyListener == ~(\E j \in 1..attached : At(j) = Pending)
NoReservedSurplus == ~(\E j \in 1..Len(sites) :
  sites[j][1] = 1 /\ sites[j][2] > Terminal(1) /\ At(j)[1] = "value")
NoFastSurplus == ~(\E j \in 1..Len(sites) : sites[j][1] = 1 /\ sites[j][2] = 0)
=============================================================================
