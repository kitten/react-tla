---- MODULE TracePublicationSource ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
K == R.k
FinalSizes == <<1096,1106,1091,2119,2129,15,2125>>
Middle == CASE K=2 -> <<1091,4100,8,4100>>
            [] K=5 -> <<1091,4097>>
            [] OTHER -> <<>>
Sizes == Append(<<53,8,4100,8,4100,1091,4100,8,4100>> \o Middle,FinalSizes[K+1])
Drains == CASE K=2 -> <<3,5,7,9,11,13>>
            [] K=5 -> <<3,5,7,9,11>>
            [] OTHER -> <<3,5,7,9>>
Pair(a,b) == IF R.after THEN <<0,0>> ELSE <<a,b>>
Serving(n) ==
  /\ R.calls = <<0,1,2,3,4>>
  /\ R.terminalCuts = Append([i \in 1..(n+1) |-> Pair(2,2)],Pair(2,5))

\* @ref LLP 0146#b10
Publication ==
  /\ R.prefix = <<"H","1x","0{","2T","3T","4T","1{","5T","6T","7T","1{">>
  /\ R.sizes = Sizes
  /\ R.drains = IF R.pressure THEN Drains ELSE <<>>
  /\ R.returns = [i \in DOMAIN Sizes |-> ~R.pressure \/ Sizes[i]<1024]
  /\ R.writer = "8" /\ R.done = "$8"

\* @ref LLP 0145#b11
ScalarOwner ==
  K=0 => R.shape="scalar" /\ R.scalar=42 /\ R.definitions = <<>>

\* @ref LLP 0147#b11
PlainRecord ==
  K=1 => R.shape="record" /\ R.record=42 /\ R.definitions = <<>>

\* @ref LLP 0148#b14
TextWriter ==
  K>=3 =>
    /\ R.shape="text"
    /\ R.definitions = IF K \in {4,5} THEN <<"9T">> ELSE <<>>
    /\ R.returnRefs = IF K \in {4,5} THEN <<"$9">> ELSE <<>>

\* @ref LLP 0149#b15
LongRecord ==
  K=2 =>
    /\ R.shape="record"
    /\ R.definitions = <<"9T","aT","bT">>
    /\ R.returnRefs = <<"$9","$a","$b">>

\* @ref LLP 0150#b11
FirstYield ==
  /\ R.first = <<"$2","$3","$4">>
  /\ SubSeq(R.yieldCuts,1,7) = Append([i \in 1..6 |-> Pair(0,0)],Pair(0,1))

\* @ref LLP 0151#b15
NextYield ==
  /\ R.second = <<"$5","$6","$7">>
  /\ SubSeq(R.yieldCuts,8,11) = Append([i \in 1..3 |-> Pair(1,1)],Pair(1,2))

\* @ref LLP 0152#b15
ScalarService == K=0 => Serving(0)
\* @ref LLP 0153#b15
RecordService == K \in {1,2} => Serving(IF K=1 THEN 0 ELSE 3)
\* @ref LLP 0154#b12
TextService == K>=3 => Serving(IF K \in {4,5} THEN 1 ELSE 0)
====
