------------------------ MODULE FlightEntryTransportProof ------------------------
\* LLP 0176 B7: a checked TLAPS proof of the read order of the client of the
\* iterator transport, for every size. Checked by the historical TLAPS runner.
EXTENDS FlightEntryTransport, TLAPS

\* Last depends only on the chunks up to n.
LEMMA LastExt == ASSUME NEW w, NEW v, NEW n \in Nat, NEW m, \A p \in 1 .. n : v[p] = w[p]
  PROVE Last(v, n, m) = Last(w, n, m)
BY DEF Last, RegAt

LEMMA LastUnique == ASSUME NEW w, NEW n \in Nat, NEW m1, NEW m2, Last(w, n, m1), Last(w, n, m2)
  PROVE m1 = m2
<1>1 CASE \A q \in 1 .. n : ~RegAt(w, q) BY <1>1 DEF Last
<1>2 CASE \E q \in 1 .. n : RegAt(w, q)
  <2> SUFFICES ASSUME NEW q1 \in 1 .. n, NEW q2 \in 1 .. n,
                      RegAt(w, q1), w[q1][2] = m1, \A r \in q1 + 1 .. n : ~RegAt(w, r),
                      RegAt(w, q2), w[q2][2] = m2, \A r \in q2 + 1 .. n : ~RegAt(w, r)
               PROVE m1 = m2
    BY <1>2 DEF Last
  <2>3 q1 = q2 OBVIOUS
  <2> QED BY <2>3
<1> QED BY <1>1, <1>2

LEMMA LastSkip == ASSUME NEW w, NEW n \in Nat, NEW m, Last(w, n, m), ~RegAt(w, n + 1)
  PROVE Last(w, n + 1, m)
BY DEF Last

LEMMA LastAt == ASSUME NEW w, NEW n \in Nat, RegAt(w, n + 1) PROVE Last(w, n + 1, w[n + 1][2])
BY DEF Last

\* A prefix of a framed word is framed.
LEMMA FramedPrefix == ASSUME NEW w \in Seq(Chunk), Framed(w), NEW j \in 0 .. Len(w)
  PROVE Framed(SubSeq(w, 1, j))
<1> DEFINE u == SubSeq(w, 1, j)
<1>1 Len(u) = j /\ \A p \in 1 .. j : u[p] = w[p] OBVIOUS
<1>2 \A p \in 1 .. j : \A m : Last(u, p - 1, m) = Last(w, p - 1, m)
  <2> SUFFICES ASSUME NEW p \in 1 .. j, NEW m PROVE Last(u, p - 1, m) = Last(w, p - 1, m) OBVIOUS
  <2> QED BY <1>1, LastExt
<1> SUFFICES ASSUME NEW p \in 1 .. j
  PROVE /\ u[p] \in Tags \X (Nat \ {0})
        /\ RegAt(u, p) => ((u[p][1] = "P") = (u[p][2] \in RPair))
        /\ u[p][1] = "P" /\ p < Len(u) => u[p + 1] = <<"C", u[p][2]>>
        /\ u[p][1] = "C" => p > 1 /\ u[p - 1] = <<"P", u[p][2]>>
        /\ RegAt(u, p) => Last(u, p - 1, u[p][2] - 1)
  BY <1>1 DEF Framed
<1>3 p \in 1 .. Len(w) BY <1>1
<1> QED BY <1>1, <1>2, <1>3 DEF Framed, RegAt

\* A hint chunk after a whole framed word.
LEMMA AppendHint == ASSUME NEW w \in Seq(Chunk), Framed(w), Whole(w), NEW i \in Nat \ {0}
  PROVE LET v == Append(w, <<"H", i>>) IN
        /\ v \in Seq(Chunk) /\ Framed(v) /\ Whole(v)
        /\ \A n \in 0 .. Len(w) : \A m : Last(v, n, m) = Last(w, n, m)
        /\ \A m : Last(w, Len(w), m) => Last(v, Len(v), m)
        /\ \A n : Bound(w, n) => Bound(v, n)
<1> DEFINE v == Append(w, <<"H", i>>)
<1>1 Len(v) = Len(w) + 1 /\ \A p \in 1 .. Len(w) : v[p] = w[p] OBVIOUS
<1>2 v[Len(w) + 1] = <<"H", i>> OBVIOUS
<1>3 \A n \in 0 .. Len(w) : \A m : Last(v, n, m) = Last(w, n, m)
  <2> SUFFICES ASSUME NEW n \in 0 .. Len(w), NEW m PROVE Last(v, n, m) = Last(w, n, m) OBVIOUS
  <2> QED BY <1>1, LastExt
<1>4 Framed(v)
  <2> SUFFICES ASSUME NEW p \in 1 .. Len(v)
      PROVE /\ v[p] \in Tags \X (Nat \ {0})
            /\ RegAt(v, p) => ((v[p][1] = "P") = (v[p][2] \in RPair))
            /\ v[p][1] = "P" /\ p < Len(v) => v[p + 1] = <<"C", v[p][2]>>
            /\ v[p][1] = "C" => p > 1 /\ v[p - 1] = <<"P", v[p][2]>>
            /\ RegAt(v, p) => Last(v, p - 1, v[p][2] - 1)
    BY DEF Framed
  <2>1 CASE p = Len(w) + 1 BY <1>2, <2>1 DEF RegAt, Tags
  <2>2 CASE p \in 1 .. Len(w)
    <3>1 p < Len(w) => v[p + 1] = w[p + 1] BY <1>1, <2>2
    <3>2 w[p][1] = "P" => p < Len(w) BY <2>2 DEF Whole
    <3>3 p > 1 => v[p - 1] = w[p - 1] BY <1>1, <2>2
    <3>4 \A m : Last(v, p - 1, m) = Last(w, p - 1, m) BY <1>3, <2>2
    <3> QED BY <1>1, <2>2, <3>1, <3>2, <3>3, <3>4 DEF Framed, RegAt
  <2> QED BY <1>1, <2>1, <2>2
<1>5 \A m : Last(w, Len(w), m) => Last(v, Len(v), m)
  <2> SUFFICES ASSUME NEW m, Last(w, Len(w), m) PROVE Last(v, Len(v), m) OBVIOUS
  <2>1 Last(v, Len(w), m) BY <1>3
  <2>2 ~RegAt(v, Len(w) + 1) BY <1>2 DEF RegAt
  <2> QED BY <1>1, <2>1, <2>2, LastSkip
<1>6 \A n : Bound(w, n) => Bound(v, n) BY <1>1, <1>2 DEF Bound, RegAt
<1>7 Whole(v) BY <1>1, <1>2 DEF Whole
<1>8 v \in Seq(Chunk) BY DEF Chunk, Tags
<1> QED BY <1>3, <1>4, <1>5, <1>6, <1>7, <1>8

\* The next regular entry after a whole framed word.
LEMMA AppendEntry == ASSUME NEW w \in Seq(Chunk), Framed(w), Whole(w), NEW n \in Nat,
                            Last(w, Len(w), n), Bound(w, n)
  PROVE LET v == w \o Chunks(n + 1) IN
        /\ v \in Seq(Chunk) /\ Framed(v) /\ Whole(v)
        /\ \A j \in 0 .. Len(w) : \A m : Last(v, j, m) = Last(w, j, m)
        /\ Last(v, Len(v), n + 1) /\ Bound(v, n + 1)
<1> DEFINE k == n + 1
           v == w \o Chunks(k)
           e == Len(w) + 1
<1>0 k \in Nat \ {0} OBVIOUS
<1>1 \A p \in 1 .. Len(w) : v[p] = w[p] BY DEF Chunks
<1>2 \A j \in 0 .. Len(w) : \A m : Last(v, j, m) = Last(w, j, m)
  <2> SUFFICES ASSUME NEW j \in 0 .. Len(w), NEW m PROVE Last(v, j, m) = Last(w, j, m) OBVIOUS
  <2> QED BY <1>1, LastExt
<1>3 Last(v, e - 1, k - 1) BY <1>2
<1>4 \A p \in 1 .. Len(w) : w[p][1] = "P" => p < Len(w) BY DEF Whole
<1>5 \A p \in 1 .. Len(w) : Bound(w, n) /\ RegAt(w, p) => w[p][2] < k BY DEF Bound, Chunk
<1>P CASE k \in RPair
  <2>1 Chunks(k) = <<<<"P", k>>, <<"C", k>>>> BY <1>P DEF Chunks
  <2>2 Len(v) = e + 1 /\ v[e] = <<"P", k>> /\ v[e + 1] = <<"C", k>> BY <2>1
  <2>3 v \in Seq(Chunk) BY <2>1, <1>0 DEF Chunk, Tags
  <2>4 Framed(v)
    <3> SUFFICES ASSUME NEW p \in 1 .. Len(v)
        PROVE /\ v[p] \in Tags \X (Nat \ {0})
              /\ RegAt(v, p) => ((v[p][1] = "P") = (v[p][2] \in RPair))
              /\ v[p][1] = "P" /\ p < Len(v) => v[p + 1] = <<"C", v[p][2]>>
              /\ v[p][1] = "C" => p > 1 /\ v[p - 1] = <<"P", v[p][2]>>
              /\ RegAt(v, p) => Last(v, p - 1, v[p][2] - 1)
      BY DEF Framed
    <3>1 CASE p = e BY <1>0, <1>3, <1>P, <2>2, <3>1 DEF RegAt, Tags
    <3>2 CASE p = e + 1 BY <1>0, <2>2, <3>2 DEF RegAt, Tags
    <3>3 CASE p \in 1 .. Len(w)
      <4>1 p < Len(w) => v[p + 1] = w[p + 1] BY <1>1, <3>3
      <4>2 p > 1 => v[p - 1] = w[p - 1] BY <1>1, <3>3
      <4>3 \A m : Last(v, p - 1, m) = Last(w, p - 1, m) BY <1>2, <3>3
      <4> QED BY <1>1, <1>4, <3>3, <4>1, <4>2, <4>3 DEF Framed, RegAt
    <3> QED BY <2>2, <3>1, <3>2, <3>3
  <2>5 Last(v, Len(v), k)
    <3>1 Last(v, e, k) BY <2>2, LastAt DEF RegAt
    <3>2 ~RegAt(v, e + 1) BY <2>2 DEF RegAt
    <3> QED BY <2>2, <3>1, <3>2, LastSkip
  <2>6 Bound(v, k) BY <1>1, <1>5, <2>2 DEF Bound, RegAt
  <2>7 Whole(v) BY <2>2 DEF Whole
  <2> QED BY <1>2, <2>3, <2>4, <2>5, <2>6, <2>7
<1>R CASE k \notin RPair
  <2>1 Chunks(k) = <<<<"R", k>>>> BY <1>R DEF Chunks
  <2>2 Len(v) = e /\ v[e] = <<"R", k>> BY <2>1
  <2>3 v \in Seq(Chunk) BY <2>1, <1>0 DEF Chunk, Tags
  <2>4 Framed(v)
    <3> SUFFICES ASSUME NEW p \in 1 .. Len(v)
        PROVE /\ v[p] \in Tags \X (Nat \ {0})
              /\ RegAt(v, p) => ((v[p][1] = "P") = (v[p][2] \in RPair))
              /\ v[p][1] = "P" /\ p < Len(v) => v[p + 1] = <<"C", v[p][2]>>
              /\ v[p][1] = "C" => p > 1 /\ v[p - 1] = <<"P", v[p][2]>>
              /\ RegAt(v, p) => Last(v, p - 1, v[p][2] - 1)
      BY DEF Framed
    <3>1 CASE p = e BY <1>0, <1>3, <1>R, <2>2, <3>1 DEF RegAt, Tags
    <3>3 CASE p \in 1 .. Len(w)
      <4>1 p < Len(w) => v[p + 1] = w[p + 1] BY <1>1, <3>3
      <4>2 p > 1 => v[p - 1] = w[p - 1] BY <1>1, <3>3
      <4>3 \A m : Last(v, p - 1, m) = Last(w, p - 1, m) BY <1>2, <3>3
      <4> QED BY <1>1, <1>4, <2>2, <3>3, <4>1, <4>2, <4>3 DEF Framed, RegAt
    <3> QED BY <2>2, <3>1, <3>3
  <2>5 Last(v, Len(v), k) BY <2>2, LastAt DEF RegAt
  <2>6 Bound(v, k) BY <1>1, <1>5, <2>2 DEF Bound, RegAt
  <2>7 Whole(v) BY <2>2 DEF Whole
  <2> QED BY <1>2, <2>3, <2>4, <2>5, <2>6, <2>7
<1> QED BY <1>P, <1>R

LEMMA AppendIds == ASSUME NEW d \in Seq(Nat), d = [j \in 1 .. Len(d) |-> j]
  PROVE LET e == Append(d, Len(d) + 1) IN
        e \in Seq(Nat) /\ Len(e) = Len(d) + 1 /\ e = [j \in 1 .. Len(d) + 1 |-> j]
<1> DEFINE e == Append(d, Len(d) + 1)
<1>1 e \in Seq(Nat) /\ Len(e) = Len(d) + 1 OBVIOUS
<1>2 \A j \in 1 .. Len(d) + 1 : e[j] = j
  <2> SUFFICES ASSUME NEW j \in 1 .. Len(d) + 1 PROVE e[j] = j OBVIOUS
  <2>1 CASE j = Len(d) + 1 BY <2>1
  <2>2 CASE j \in 1 .. Len(d) BY <2>2
  <2> QED BY <2>1, <2>2
<1>3 e = [j \in 1 .. Len(e) |-> e[j]] BY <1>1
<1> QED BY <1>1, <1>2, <1>3

\* The read order of one client read: the client reads the next regular
\* entry once, as the next ID, and a hint adds no entry.
ReadLaws ==
  /\ ReadOK'
  /\ wire[rd + 1][1] = "H" => dec' = dec
  /\ wire[rd + 1][1] # "H" => dec' = Append(dec, Len(dec) + 1)

THEOREM ReadOrder == ASSUME NEW S, wire \in Seq(S), Framed(wire), ReadOK, DRead, wire' = wire PROVE ReadLaws
<1> SUFFICES /\ ReadOK'
             /\ wire[rd + 1][1] = "H" => dec' = dec
             /\ wire[rd + 1][1] # "H" => dec' = Append(dec, Len(dec) + 1)
  BY DEF ReadLaws
<1> DEFINE p == rd + 1
           c == wire[p]
           m == Len(dec)
<1>0 rd \in Nat /\ p \in 1 .. Len(wire) /\ Lead(c) BY DEF ReadOK, DRead
<1>1 /\ c \in Tags \X (Nat \ {0})
     /\ RegAt(wire, p) => Last(wire, p - 1, c[2] - 1)
     /\ c[1] = "P" /\ p < Len(wire) => wire[p + 1] = <<"C", c[2]>>
  BY <1>0 DEF Framed
<1>2 dec = [j \in 1 .. m |-> j] /\ Last(wire, rd, m) BY DEF ReadOK
\* A regular entry at p has the next ID.
<1>3 RegAt(wire, p) => c[2] = m + 1
  <2> SUFFICES ASSUME RegAt(wire, p) PROVE c[2] = m + 1 OBVIOUS
  <2>1 Last(wire, rd, c[2] - 1) BY <1>1, <1>0
  <2>2 c[2] - 1 = m BY <1>0, <1>2, <2>1, LastUnique
  <2> QED BY <1>1, <2>2
<1>H CASE c[1] = "H"
  <2>1 rd' = p /\ dec' = dec BY <1>H DEF DRead
  <2>2 ~RegAt(wire, p) BY <1>H DEF RegAt
  <2>3 Last(wire, p, m) BY <1>0, <1>2, <2>2, LastSkip
  <2> QED BY <1>0, <1>2, <1>H, <2>1, <2>3 DEF ReadOK
<1>R CASE c[1] = "R"
  <2>1 rd' = p /\ dec' = Append(dec, c[2]) BY <1>R DEF DRead
  <2>2 RegAt(wire, p) BY <1>R DEF RegAt
  <2>3 c[2] = m + 1 BY <1>3, <2>2
  <2>4 Last(wire, p, m + 1) BY <1>0, <2>2, <2>3, LastAt
  <2>5 dec' = [j \in 1 .. m + 1 |-> j] /\ Len(dec') = m + 1 /\ dec' \in Seq(Nat)
    BY <1>2, <2>1, <2>3, AppendIds DEF ReadOK
  <2> QED BY <1>0, <1>R, <2>1, <2>3, <2>4, <2>5 DEF ReadOK
<1>P CASE c[1] # "H" /\ c[1] # "R"
  <2>0 c[1] = "P" BY <1>0, <1>1, <1>P DEF Lead, Tags
  <2>1 rd + 2 <= Len(wire) /\ rd' = rd + 2
       /\ dec' = Append(dec, IF wire[rd + 2] = <<"C", c[2]>> THEN c[2] ELSE 0)
    BY <1>P DEF DRead
  <2>2 wire[rd + 2] = <<"C", c[2]>> BY <1>0, <1>1, <2>0, <2>1
  <2>3 RegAt(wire, p) BY <2>0 DEF RegAt
  <2>4 c[2] = m + 1 BY <1>3, <2>3
  <2>5 dec' = Append(dec, m + 1) BY <2>1, <2>2, <2>4
  <2>6 Last(wire, p, m + 1) BY <1>0, <2>3, <2>4, LastAt
  <2>7 ~RegAt(wire, p + 1) BY <2>2, <1>0 DEF RegAt
  <2>8 Last(wire, rd + 2, m + 1) BY <1>0, <2>6, <2>7, LastSkip
  <2>9 dec' = [j \in 1 .. m + 1 |-> j] /\ Len(dec') = m + 1 /\ dec' \in Seq(Nat)
    BY <1>2, <2>5, AppendIds DEF ReadOK
  <2> QED BY <1>0, <1>P, <2>1, <2>5, <2>8, <2>9 DEF ReadOK
<1> QED BY <1>H, <1>R, <1>P

LEMMA ReadBound == ASSUME NEW s, NEW n, TOK(s, n) PROVE Len(dec) <= n
<1> DEFINE w == wire \o s
           m == Len(dec)
<1>1 Last(wire, rd, m) /\ rd \in 0 .. Len(wire) /\ m \in Nat BY DEF TOK, ReadOK
<1>2 \A p \in 1 .. Len(wire) : w[p] = wire[p] /\ p \in 1 .. Len(w) BY DEF TOK
<1>3 CASE m = 0 BY <1>3 DEF TOK
<1>4 CASE m # 0
  <2> SUFFICES ASSUME NEW q \in 1 .. rd, RegAt(wire, q), wire[q][2] = m PROVE m <= n
    BY <1>1, <1>4 DEF Last
  <2>0 q \in 1 .. Len(wire) BY <1>1 DEF TOK
  <2>1a w[q] = wire[q] /\ q \in 1 .. Len(w) BY <1>2, <2>0
  <2>2 RegAt(w, q) /\ w[q][2] = m BY <2>1a DEF RegAt
  <2> QED BY <1>1, <1>2, <2>2 DEF TOK, Bound
<1> QED BY <1>3, <1>4

LEMMA TInit == ASSUME wire = <<>>, rd = 0, dec = <<>> PROVE TOK(<<>>, 0)
BY DEF TOK, Framed, Whole, Last, Bound, ReadOK, Chunk

\* Each transport step keeps the transport framed and the read order.
THEOREM TransportStep == ASSUME NEW s, NEW s2, NEW n, NEW n2, TOK(s, n), TStep(s, s2, n, n2)
  PROVE TOK(s2, n2)'
<1> DEFINE w == wire \o s
<1>0 /\ wire \in Seq(Chunk) /\ s \in Seq(Chunk) /\ n \in Nat /\ w \in Seq(Chunk)
     /\ Framed(w) /\ Whole(w) /\ Last(w, Len(w), n) /\ Bound(w, n) /\ ReadOK
  BY DEF TOK
<1>1 \A p \in 1 .. Len(wire) : w[p] = wire[p] BY <1>0
<1>R CASE DRead /\ wire' = wire /\ s2 = s /\ n2 = n
  <2>1 SubSeq(w, 1, Len(wire)) = wire BY <1>0
  <2>2 Framed(wire) BY <1>0, <2>1, FramedPrefix
  <2>3 ReadOK' BY <1>0, <1>R, <2>2, ReadOrder DEF ReadLaws
  <2> QED BY <1>0, <1>R, <2>3 DEF TOK
<1>H CASE /\ UNCHANGED <<wire, rd, dec>> /\ n2 = n /\ s2 # <<>>
          /\ s2[Len(s2)][2] \in Nat \ {0} /\ s2 = Append(s, <<"H", s2[Len(s2)][2]>>)
  <2> DEFINE i == s2[Len(s2)][2]
  <2>1 i \in Nat \ {0} /\ s2 = Append(s, <<"H", i>>) BY <1>H
  <2> HIDE DEF i
  <2>2 wire \o s2 = Append(w, <<"H", i>>) /\ s2 \in Seq(Chunk) BY <1>0, <2>1 DEF Chunk, Tags
  <2>3 LET v == Append(w, <<"H", i>>) IN
       /\ v \in Seq(Chunk) /\ Framed(v) /\ Whole(v) /\ Last(v, Len(v), n) /\ Bound(v, n)
    BY <1>0, <2>1, AppendHint
  <2>4 ReadOK' BY <1>0, <1>H DEF ReadOK
  <2> QED BY <1>0, <1>H, <2>2, <2>3, <2>4 DEF TOK
<1>E CASE UNCHANGED <<wire, rd, dec>> /\ s2 = s \o Chunks(n + 1) /\ n2 = n + 1
  <2>1 Chunks(n + 1) \in Seq(Chunk) BY <1>0 DEF Chunks, Chunk, Tags
  <2>2 wire \o s2 = w \o Chunks(n + 1) /\ s2 \in Seq(Chunk) BY <1>0, <1>E, <2>1
  <2>3 LET v == w \o Chunks(n + 1) IN
       /\ v \in Seq(Chunk) /\ Framed(v) /\ Whole(v) /\ Last(v, Len(v), n + 1) /\ Bound(v, n + 1)
    BY <1>0, AppendEntry
  <2>4 ReadOK' BY <1>0, <1>E DEF ReadOK
  <2> QED BY <1>0, <1>E, <2>2, <2>3, <2>4 DEF TOK
<1>F CASE wire' = wire \o s /\ s2 = <<>> /\ n2 = n /\ UNCHANGED <<rd, dec>>
  <2>1 wire' \o s2 = w /\ wire' \in Seq(Chunk) /\ s2 \in Seq(Chunk) BY <1>0, <1>F
  <2>2 rd \in 0 .. Len(wire) /\ rd <= Len(w) /\ Last(wire, rd, Len(dec)) BY <1>0 DEF ReadOK
  <2>3 \A p \in 1 .. rd : w[p] = wire[p]
    <3> SUFFICES ASSUME NEW p \in 1 .. rd PROVE w[p] = wire[p] OBVIOUS
    <3>1 p \in 1 .. Len(wire) BY <1>0, <2>2
    <3> QED BY <1>1, <3>1
  <2>4 Last(w, rd, Len(dec)) BY <2>2, <2>3, LastExt, <1>0 DEF ReadOK
  <2>5 ReadOK' BY <1>0, <1>F, <2>2, <2>4 DEF ReadOK
  <2> QED BY <1>0, <1>F, <2>1, <2>5 DEF TOK
<1>Z CASE UNCHANGED <<wire, rd, dec>> /\ s2 = s /\ n2 = n
  BY <1>0, <1>Z DEF TOK, ReadOK
<1> QED BY <1>R, <1>H, <1>E, <1>F, <1>Z DEF TStep

\* In each transport state the client has dispatched the entries
\* 1 .. Len(dec), in order and once each, and no entry past n: under any
\* entry row map F its rows are the first Len(dec) rows of the entry word.
THEOREM Dispatched == ASSUME NEW s, NEW n, TOK(s, n), NEW F(_)
  PROVE /\ Len(dec) <= n
        /\ [j \in 1 .. Len(dec) |-> F(dec[j])] = SubSeq([k \in 1 .. n |-> F(k)], 1, Len(dec))
<1>1 Len(dec) <= n /\ n \in Nat BY ReadBound DEF TOK
<1>2 dec \in Seq(Nat) /\ dec = [j \in 1 .. Len(dec) |-> j] BY DEF TOK, ReadOK
<1> DEFINE f == [k \in 1 .. n |-> F(k)]
           L == Len(dec)
<1>3 L \in 0 .. n BY <1>1, <1>2
<1>4 f \in Seq({F(k) : k \in 1 .. n}) BY <1>1
<1>5 SubSeq(f, 1, L) = [j \in 1 .. L |-> f[j]]
  <2>1 SubSeq(f, 1, L) \in Seq({F(k) : k \in 1 .. n}) /\ Len(SubSeq(f, 1, L)) = L
    BY <1>1, <1>3, <1>4
  <2>2 \A j \in 1 .. L : SubSeq(f, 1, L)[j] = f[j] BY <1>3, <1>4
  <2> QED BY <2>1, <2>2
<1>6 \A j \in 1 .. L : dec[j] = j /\ f[j] = F(j)
  <2> SUFFICES ASSUME NEW j \in 1 .. L PROVE dec[j] = j /\ f[j] = F(j) OBVIOUS
  <2>0 \A i \in 1 .. Len(dec) : dec[i] = i BY <1>2
  <2>1 dec[j] = j BY <2>0
  <2>2 j \in 1 .. n BY <1>1, <1>3
  <2> QED BY <2>1, <2>2
<1> QED BY <1>1, <1>5, <1>6
=============================================================================
