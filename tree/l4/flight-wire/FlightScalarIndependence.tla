---------------------- MODULE FlightScalarIndependence ----------------------
\* LLP 0165: scalar data independence of one successful main-only production
\* response. Copy 1 runs an input In1. Copy 2 runs In2, the same input after
\* a content renaming h, and takes the same schedule choice at every step.
\* Abstract model only. The model omissions are listed in LLP 0165 Model.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS NF, NP, NC, Fault

ASSUME /\ NF \in Nat /\ NP \in Nat /\ NC \in Nat \ {0}
       /\ Fault \in {"none", "collapse", "keyorder", "peek", "epochalias",
                     "lateplaceholder", "dropone"}

VARIABLES In1, In2, h, st1, st2
vars == <<In1, In2, h, st1, st2>>

\* Slots in root field order: scalar fields, then Promise fields. A Promise
\* field slot holds the whole result of its Promise.
FSlots == {<<"f", i>> : i \in 1 .. NF}
PSlots == {<<"p", j>> : j \in 1 .. NP}
Slots == FSlots \cup PSlots
Order == [k \in 1 .. NF + NP |-> IF k <= NF THEN <<"f", k>> ELSE <<"p", k - NF>>]
Rank(s) == IF s[1] = "f" THEN s[2] ELSE NF + s[2]

\* Content kinds. "text" stands for every inline scalar with content: short
\* strings (escaped or not), finite numbers and BigInt. "date" is a valid
\* Date and its content is the epoch. "sym" is a registry symbol other than
\* the element sentinel and its content is the key. "null" stands for every
\* singleton scalar, which no renaming moves.
CK == {"text", "date", "sym"}
Cont == 1 .. NC
NullV == [k |-> "null", c |-> 0]
Vals == {NullV} \cup {[k |-> k, c |-> c] : k \in CK, c \in Cont}

\* Generators of the group of per-kind content permutations: one swap and
\* one cycle per kind. The identity is also checked. A property kept by every
\* generator is kept by every composition, so by every permutation.
Id == [c \in Cont |-> c]
Swap == [c \in Cont |-> CASE c = 1 -> 2 [] c = 2 -> 1 [] OTHER -> c]
Cycle == [c \in Cont |-> (c % NC) + 1]
Gens == {Id} \cup (IF NC >= 2 THEN {Swap} ELSE {}) \cup (IF NC >= 3 THEN {Cycle} ELSE {})
\* The collapse control admits a renaming that merges every content.
Merge == [c \in Cont |-> 1]
Renamings ==
  {[k |-> "none", p |-> Id]}
  \cup {[k |-> k, p |-> g] : k \in CK, g \in Gens}
  \cup (IF Fault = "collapse" THEN {[k |-> k, p |-> Merge] : k \in CK} ELSE {})

RenV(r, v) == IF v.k = r.k THEN [v EXCEPT !.c = r.p[v.c]] ELSE v
RenIn(r, in) == [s \in Slots |-> RenV(r, in[s])]

\* Rows and tokens use one record shape each. A model row carries a set of
\* <<slot, token>> pairs. An import row carries a symbol key.
Tok(t, k, c, id) == [t |-> t, k |-> k, c |-> c, id |-> id]
Row(kind, id, toks, key) == [kind |-> kind, id |-> id, toks |-> toks, key |-> key]

\* Decoded slot values. A Date allocation is named by its slot. The placeholder
\* of a symbol read before its definition is null.
Dec(k, c, a) == [k |-> k, c |-> c, a |-> a]
Unread == Dec("unread", 0, <<"n", 0>>)
NoA == <<"n", 0>>
FirstEq(in, s) == CHOOSE t \in Slots : in[t] = in[s] /\ \A u \in Slots : in[u] = in[s] => Rank(t) <= Rank(u)
DateAlloc(in, s) == IF Fault = "epochalias" THEN FirstEq(in, s) ELSE s
Expect(in) == [s \in Slots |-> IF in[s].k = "date" THEN Dec("date", in[s].c, s)
                               ELSE Dec(in[s].k, in[s].c, NoA)]

\* One symbol visit: hit the written map or reserve the next ID and queue an
\* import row. Other kinds encode inline and reserve nothing.
KeyId(wr, c) == CHOOSE e \in wr : e[1] = c
Written(wr, c) == \E e \in wr : e[1] = c

\* Root walk in field order. Promise fields reserve one ID each, a new symbol
\* key reserves one ID, and a repeated key reuses the ID of its first field.
Pos == 1 .. NF + NP
FirstSym(in, k) ==
  /\ Order[k][1] = "f" /\ in[Order[k]].k = "sym"
  /\ ~\E k2 \in 1 .. (k - 1) : Order[k2][1] = "f" /\ in[Order[k2]] = in[Order[k]]
Reserving(in, k) == Order[k][1] = "p" \/ FirstSym(in, k)
RId(in, k) == 1 + Cardinality({k2 \in 1 .. (k - 1) : Reserving(in, k2)})
SymId(in, k) ==
  RId(in, CHOOSE k2 \in Pos : FirstSym(in, k2) /\ in[Order[k2]] = in[Order[k]])
RootTok(in, k) ==
  CASE Order[k][1] = "p" -> Tok("prom", "none", 0, RId(in, k))
    [] in[Order[k]].k = "sym" -> Tok("ref", "sym", 0, SymId(in, k))
    [] OTHER -> Tok("val", in[Order[k]].k, in[Order[k]].c, 0)
RootWalk(in) ==
  LET news == {k \in Pos : FirstSym(in, k)}
      n == Cardinality(news)
      nth(m) == CHOOSE k \in news : Cardinality({k2 \in news : k2 < k}) = m - 1
  IN [next |-> 1 + Cardinality({k \in Pos : Reserving(in, k)}),
      wr |-> {<<in[Order[k]].c, RId(in, k)>> : k \in news},
      imps |-> [m \in 1 .. n |-> Row("imp", RId(in, nth(m)), {}, in[Order[nth(m)]].c)],
      toks |-> {<<Order[k], RootTok(in, k)>> : k \in Pos},
      pid |-> [s \in PSlots |-> RId(in, Rank(s))]]

\* The keyorder control queues the root's new definitions by key instead of
\* by field order.
ByKey(q) ==
  LET n == Len(q)
      pos(i) == Cardinality({j \in 1 .. n : q[j].key < q[i].key \/ (q[j].key = q[i].key /\ j < i)})
  IN [m \in 1 .. n |-> q[CHOOSE i \in 1 .. n : pos(i) = m - 1]]

Init0(in) ==
  LET w == RootWalk(in)
  IN [next |-> w.next, wr |-> w.wr, pid |-> w.pid, settled |-> {},
      regQ |-> <<Row("model", 0, w.toks, 0)>>,
      impQ |-> IF Fault = "keyorder" THEN ByKey(w.imps) ELSE w.imps,
      imps |-> {}, dec |-> [s \in Slots |-> Unread], waits |-> {}]

\* Schedule labels carry no content.
Labels == {<<"settle", j>> : j \in 1 .. NP} \cup {<<"imp", 0>>, <<"reg", 0>>}

Guard(st, in, l) ==
  CASE l[1] = "settle" -> l[2] \notin st.settled
    [] l[1] = "imp" -> /\ st.impQ # <<>>
                       \* The peek control lets one key wait for the regular queue.
                       /\ Fault = "peek" => Head(st.impQ).key # 1 \/ st.regQ = <<>>
    [] OTHER -> st.regQ # <<>>

\* A Promise retry: the whole result is encoded at the Promise ID.
Settle(st, in, j) ==
  LET s == <<"p", j>>
      v == in[s]
      hit == v.k = "sym" /\ Written(st.wr, v.c)
      fresh == v.k = "sym" /\ ~hit
      tok == CASE hit -> Tok("ref", "sym", 0, KeyId(st.wr, v.c)[2])
               [] fresh -> Tok("ref", "sym", 0, st.next)
               [] OTHER -> Tok("val", v.k, v.c, 0)
  IN [st EXCEPT !.settled = @ \cup {j},
                !.next = IF fresh THEN @ + 1 ELSE @,
                !.wr = IF fresh THEN @ \cup {<<v.c, st.next>>} ELSE @,
                !.impQ = IF fresh THEN Append(@, Row("imp", st.next, {}, v.c)) ELSE @,
                !.regQ = Append(@, Row("model", st.pid[s], {<<s, tok>>}, 0))]

\* An import row installs its key and fills each waiting placeholder.
DeliverImp(st) ==
  LET r == Head(st.impQ)
      fill == {w \in st.waits : w[2] = r.id}
  IN [st EXCEPT !.impQ = Tail(@), !.imps = @ \cup {<<r.id, r.key>>},
                !.waits = @ \ fill,
                !.dec = [s \in Slots |->
                           IF \E w \in fill : w[1] = s /\ Fault # "lateplaceholder"
                           THEN Dec("sym", r.key, NoA) ELSE @[s]]]

DecodeTok(st, in, s, t) ==
  CASE t.t = "val" /\ t.k = "date" -> Dec("date", t.c, DateAlloc(in, s))
    [] t.t = "val" /\ Fault = "dropone" /\ t.c = 1 -> Dec(t.k, 0, NoA)
    [] t.t = "val" -> Dec(t.k, t.c, NoA)
    [] t.t = "ref" /\ \E e \in st.imps : e[1] = t.id ->
         Dec("sym", (CHOOSE e \in st.imps : e[1] = t.id)[2], NoA)
    [] t.t = "ref" -> Dec("null", 0, NoA)
    [] OTHER -> st.dec[s]

\* A model row decodes each token. A Promise token leaves its slot to the
\* Promise's own row. A reference to a missing definition waits.
DeliverReg(st, in) ==
  LET r == Head(st.regQ)
      own == {e[1] : e \in r.toks}
      tk(s) == (CHOOSE e \in r.toks : e[1] = s)[2]
      late == {<<e[1], e[2].id>> : e \in {f \in r.toks : f[2].t = "ref" /\ ~\E g \in st.imps : g[1] = f[2].id}}
  IN [st EXCEPT !.regQ = Tail(@), !.waits = @ \cup late,
                !.dec = [s \in Slots |-> IF s \in own THEN DecodeTok(st, in, s, tk(s)) ELSE @[s]]]

Step(st, in, l) ==
  CASE l[1] = "settle" -> Settle(st, in, l[2])
    [] l[1] = "imp" -> DeliverImp(st)
    [] OTHER -> DeliverReg(st, in)

Done(st) == st.settled = 1 .. NP /\ st.regQ = <<>> /\ st.impQ = <<>> /\ st.waits = {}

\* Content renaming of a whole copy state: tokens, rows, the written map,
\* installed definitions and decoded values. IDs, slots and queues keep
\* their shape.
RenC(r, k, c) == IF k = r.k THEN r.p[c] ELSE c
RenTok(r, t) == [t EXCEPT !.c = IF t.t = "val" THEN RenC(r, t.k, @) ELSE @]
RenRow(r, w) == [w EXCEPT !.toks = {<<e[1], RenTok(r, e[2])>> : e \in @},
                          !.key = IF w.kind = "imp" THEN RenC(r, "sym", @) ELSE @]
RenQ(r, q) == [m \in 1 .. Len(q) |-> RenRow(r, q[m])]
RenDec(r, d) == [d EXCEPT !.c = IF d.k \in CK THEN RenC(r, d.k, @) ELSE @]
RenSt(r, st) ==
  [st EXCEPT !.wr = {<<RenC(r, "sym", e[1]), e[2]>> : e \in @},
             !.regQ = RenQ(r, @), !.impQ = RenQ(r, @),
             !.imps = {<<e[1], RenC(r, "sym", e[2])>> : e \in @},
             !.dec = [s \in Slots |-> RenDec(r, @[s])]]

Init ==
  /\ In1 \in [Slots -> Vals]
  /\ h \in Renamings
  /\ In2 = RenIn(h, In1)
  /\ st1 = Init0(In1)
  /\ st2 = Init0(In2)

\* Both copies take the same content-free label.
Next ==
  \E l \in Labels :
    /\ Guard(st1, In1, l)
    /\ Guard(st2, In2, l)
    /\ st1' = Step(st1, In1, l)
    /\ st2' = Step(st2, In2, l)
    /\ UNCHANGED <<In1, In2, h>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0165#b3
GuardsAgree == \A l \in Labels : Guard(st1, In1, l) <=> Guard(st2, In2, l)

\* @ref LLP 0165#b3
Lockstep == st2 = RenSt(h, st1)

\* @ref LLP 0165#b4
DistinguishPreserved == \A s, t \in Slots : In1[s] # In1[t] => In2[s] # In2[t]

\* @ref LLP 0165#b4
ViolationPreserved ==
  /\ Done(st1) <=> Done(st2)
  /\ (Done(st1) /\ st1.dec # Expect(In1)) <=> (Done(st2) /\ st2.dec # Expect(In2))

\* @ref LLP 0165#b5
CompletedAgrees == Done(st1) => st1.dec = Expect(In1)

\* Witnesses for the script, each expected to be violated: a placeholder, a
\* repeated key that reuses one definition, and a completed nontrivial
\* renaming that moves a content present in the input.
NoPlaceholder == st1.waits = {}
NoRepeatHit ==
  ~(Done(st1) /\ \E s, t \in Slots : s # t /\ In1[s].k = "sym" /\ In1[s] = In1[t])
NoMovingRename == ~(Done(st1) /\ In2 # In1)
=============================================================================
