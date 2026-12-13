------------------------ MODULE FlightItemLayoutProof ------------------------
\* LLP 0179: a checked TLAPS proof of the item layout of FlightItemLayout for
\* every N and every width of at least one entry. Checked by
\* the historical TLAPS runner.
EXTENDS FlightItemLayout, TLAPS

LayoutConsts == N \in Nat /\ \A a \in 1 .. N : Width(a) \in Nat /\ Width(a) >= 1

\* g solves the recursion on 1 .. n + 1.
Sol(g, n) == g \in [1 .. n + 1 -> Nat] /\ \A a \in 1 .. n + 1 : g[a] = Body(g, a)

SolUpTo(n) == n <= N => \E g : Sol(g, n)

\* Item 1 starts at entry 3. Item a takes Width(a) entries, so the next item
\* starts after them. Each entry of the block of a has ItemOf a, and each
\* entry from 3 up to the last item lies in the block of its ItemOf.
LayoutLaws ==
  /\ EStart(1) = 3
  /\ \A a \in 1 .. N : EStart(a + 1) = EStart(a) + Width(a)
  /\ \A a \in 1 .. N : \A k \in EStart(a) .. ELast(a) : ItemOf(k) = a
  /\ \A k \in 3 .. EStart(N + 1) - 1 :
       ItemOf(k) \in 1 .. N /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k))

THEOREM SolStep == ASSUME LayoutConsts, NEW n \in Nat, NEW g, Sol(g, n), n + 1 <= N
                   PROVE \E h : Sol(h, n + 1)
<1>. DEFINE h == [a \in 1 .. n + 2 |-> IF a <= n + 1 THEN g[a] ELSE g[n + 1] + Width(n + 1)]
<1>1. Width(n + 1) \in Nat BY DEF LayoutConsts
<1>2. h \in [1 .. n + 2 -> Nat] BY <1>1 DEF Sol
<1>3. \A a \in 1 .. n + 2 : h[a] = Body(h, a) BY DEF Sol, Body
<1>. QED BY <1>2, <1>3 DEF Sol

THEOREM SolExists == ASSUME LayoutConsts PROVE \A n \in Nat : SolUpTo(n)
<1>1. SolUpTo(0)
  <2>. DEFINE g0 == [a \in 1 .. 1 |-> 3]
  <2>1. Sol(g0, 0) BY DEF Sol, Body
  <2>. QED BY <2>1 DEF SolUpTo
<1>2. \A n \in Nat : SolUpTo(n) => SolUpTo(n + 1)
  <2>. SUFFICES ASSUME NEW n \in Nat, SolUpTo(n), n + 1 <= N PROVE \E h : Sol(h, n + 1)
    BY DEF SolUpTo
  <2>1. \E g : Sol(g, n) BY DEF SolUpTo, LayoutConsts
  <2>2. \A g : Sol(g, n) => \E h : Sol(h, n + 1) BY SolStep
  <2>. HIDE DEF Sol
  <2>. QED BY <2>1, <2>2
<1>. HIDE DEF SolUpTo
<1>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")

THEOREM EStartFix == ASSUME LayoutConsts PROVE EStartF = [a \in 1 .. N + 1 |-> Body(EStartF, a)]
<1>1. \E g : Sol(g, N) BY SolExists DEF SolUpTo, LayoutConsts
<1>2. \A g : Sol(g, N) => g = [a \in 1 .. N + 1 |-> Body(g, a)] BY DEF Sol
<1>3. \E f : f = [a \in 1 .. N + 1 |-> Body(f, a)] BY <1>1, <1>2
<1>. QED BY <1>3 DEF EStartF

THEOREM EStartStep == ASSUME LayoutConsts PROVE
  /\ EStart(1) = 3
  /\ \A a \in 1 .. N : EStart(a + 1) = EStart(a) + Width(a)
<1>1. EStartF[1] = 3 BY EStartFix DEF Body, LayoutConsts
<1>2. \A a \in 1 .. N : EStartF[a + 1] = EStartF[a] + Width(a) BY EStartFix DEF Body, LayoutConsts
<1>. QED BY <1>1, <1>2 DEF EStart

NatUpTo(n) == n <= N => EStart(n + 1) \in Nat /\ EStart(n + 1) >= 3

THEOREM EStartNat == ASSUME LayoutConsts PROVE \A a \in 1 .. N + 1 : EStart(a) \in Nat /\ EStart(a) >= 3
<1>1. NatUpTo(0) BY EStartStep DEF NatUpTo
<1>2. \A n \in Nat : NatUpTo(n) => NatUpTo(n + 1)
  <2>. SUFFICES ASSUME NEW n \in Nat, NatUpTo(n), n + 1 <= N
                PROVE EStart(n + 2) \in Nat /\ EStart(n + 2) >= 3
    BY DEF NatUpTo
  <2>1. EStart(n + 1) \in Nat /\ EStart(n + 1) >= 3 BY DEF NatUpTo, LayoutConsts
  <2>2. EStart(n + 2) = EStart(n + 1) + Width(n + 1) BY EStartStep DEF LayoutConsts
  <2>3. Width(n + 1) \in Nat BY DEF LayoutConsts
  <2>. QED BY <2>1, <2>2, <2>3
<1>3. \A n \in Nat : NatUpTo(n)
  <2>. HIDE DEF NatUpTo
  <2>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")
<1>. SUFFICES ASSUME NEW a \in 1 .. N + 1 PROVE EStart(a) \in Nat /\ EStart(a) >= 3
  OBVIOUS
<1>4. a - 1 \in Nat /\ a - 1 <= N /\ (a - 1) + 1 = a BY DEF LayoutConsts
<1>5. NatUpTo(a - 1) BY <1>3, <1>4
<1>. QED BY <1>4, <1>5 DEF NatUpTo

MonoUpTo(a, d) == a + d <= N + 1 => EStart(a) + d <= EStart(a + d)

THEOREM MonoStep == ASSUME LayoutConsts, NEW a \in 1 .. N + 1, NEW d \in Nat, MonoUpTo(a, d)
                    PROVE MonoUpTo(a, d + 1)
<1>. SUFFICES ASSUME a + (d + 1) <= N + 1 PROVE EStart(a) + (d + 1) <= EStart(a + (d + 1))
  BY DEF MonoUpTo
<1>0. a + (d + 1) = (a + d) + 1 /\ a + d \in 1 .. N BY DEF LayoutConsts
<1>1. EStart(a) + d <= EStart(a + d) BY DEF MonoUpTo, LayoutConsts
<1>2. EStart(a + (d + 1)) = EStart(a + d) + Width(a + d) BY <1>0, EStartStep
<1>3. Width(a + d) \in Nat /\ Width(a + d) >= 1 BY <1>0 DEF LayoutConsts
<1>4. EStart(a) \in Nat /\ EStart(a + d) \in Nat BY <1>0, EStartNat DEF LayoutConsts
<1>. QED BY <1>1, <1>2, <1>3, <1>4

THEOREM EStartMono == ASSUME LayoutConsts PROVE
  \A a \in 1 .. N + 1 : \A d \in Nat : a + d <= N + 1 => EStart(a) + d <= EStart(a + d)
<1>. SUFFICES ASSUME NEW a \in 1 .. N + 1 PROVE \A d \in Nat : MonoUpTo(a, d)
  BY DEF MonoUpTo
<1>1. MonoUpTo(a, 0) BY EStartNat DEF MonoUpTo
<1>2. \A d \in Nat : MonoUpTo(a, d) => MonoUpTo(a, d + 1) BY MonoStep
<1>. HIDE DEF MonoUpTo
<1>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")

THEOREM Before == ASSUME LayoutConsts, NEW a \in 1 .. N, NEW b \in 1 .. N, a < b
                  PROVE ELast(a) < EStart(b)
<1>1. a + 1 \in 1 .. N + 1 /\ b - (a + 1) \in Nat /\ (a + 1) + (b - (a + 1)) = b BY DEF LayoutConsts
<1>2. EStart(a + 1) + (b - (a + 1)) <= EStart(b) BY <1>1, EStartMono DEF LayoutConsts
<1>3. EStart(a + 1) \in Nat /\ EStart(b) \in Nat BY <1>1, EStartNat DEF LayoutConsts
<1>. QED BY <1>1, <1>2, <1>3 DEF ELast

THEOREM BlockUnique == ASSUME LayoutConsts, NEW a \in 1 .. N, NEW b \in 1 .. N, NEW k \in Nat,
                              EStart(a) <= k, k <= ELast(a), EStart(b) <= k, k <= ELast(b)
                       PROVE a = b
<1>0. /\ EStart(a) \in Nat /\ EStart(b) \in Nat /\ EStart(a + 1) \in Nat /\ EStart(b + 1) \in Nat
      /\ ELast(a) = EStart(a + 1) - 1 /\ ELast(b) = EStart(b + 1) - 1
  BY EStartNat DEF ELast, LayoutConsts
<1>1. a < b => ELast(a) < EStart(b) BY Before
<1>2. b < a => ELast(b) < EStart(a) BY Before
<1>. QED BY <1>0, <1>1, <1>2

THEOREM ItemOfBlock == ASSUME LayoutConsts, NEW a \in 1 .. N, NEW k \in EStart(a) .. ELast(a)
                       PROVE ItemOf(k) = a
<1>1. EStart(a) \in Nat /\ k \in Nat BY EStartNat DEF LayoutConsts
<1>2. \E c \in 1 .. N : EStart(c) <= k /\ k <= ELast(c) OBVIOUS
<1>3. ItemOf(k) \in 1 .. N /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k)) BY <1>2 DEF ItemOf
<1>. QED BY <1>1, <1>3, BlockUnique

CoverUpTo(n) ==
  n <= N => \A k \in 3 .. EStart(n + 1) - 1 : \E a \in 1 .. n : EStart(a) <= k /\ k <= ELast(a)

THEOREM CoverStep == ASSUME LayoutConsts, NEW n \in Nat, CoverUpTo(n) PROVE CoverUpTo(n + 1)
<1>. SUFFICES ASSUME n + 1 <= N, NEW k \in 3 .. EStart((n + 1) + 1) - 1
              PROVE \E a \in 1 .. n + 1 : EStart(a) <= k /\ k <= ELast(a)
  BY DEF CoverUpTo
<1>1. EStart(n + 1) \in Nat /\ EStart((n + 1) + 1) \in Nat BY EStartNat DEF LayoutConsts
<1>2. CASE k < EStart(n + 1)
  <2>1. \A j \in 3 .. EStart(n + 1) - 1 : \E a \in 1 .. n : EStart(a) <= j /\ j <= ELast(a)
    BY DEF CoverUpTo, LayoutConsts
  <2>2. k \in 3 .. EStart(n + 1) - 1 BY <1>1, <1>2
  <2>. QED BY <2>1, <2>2
<1>3. CASE EStart(n + 1) <= k
  <2>1. k <= ELast(n + 1) BY <1>1 DEF ELast
  <2>. QED BY <1>3, <2>1
<1>. QED BY <1>1, <1>2, <1>3

THEOREM Cover == ASSUME LayoutConsts PROVE
  \A k \in 3 .. EStart(N + 1) - 1 : \E a \in 1 .. N : EStart(a) <= k /\ k <= ELast(a)
<1>1. CoverUpTo(0) BY EStartStep DEF CoverUpTo
<1>2. \A n \in Nat : CoverUpTo(n) => CoverUpTo(n + 1) BY CoverStep
<1>3. \A n \in Nat : CoverUpTo(n)
  <2>. HIDE DEF CoverUpTo
  <2>. QED BY <1>1, <1>2, IsaM("(intro natInduct, auto)")
<1>. QED BY <1>3 DEF CoverUpTo, LayoutConsts

THEOREM Layout == ASSUME LayoutConsts PROVE LayoutLaws
<1>1. \A k \in 3 .. EStart(N + 1) - 1 :
        ItemOf(k) \in 1 .. N /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k))
  <2>. SUFFICES ASSUME NEW k \in 3 .. EStart(N + 1) - 1
                PROVE ItemOf(k) \in 1 .. N /\ EStart(ItemOf(k)) <= k /\ k <= ELast(ItemOf(k))
    OBVIOUS
  <2>1. \E a \in 1 .. N : EStart(a) <= k /\ k <= ELast(a) BY Cover
  <2>2. \A a \in 1 .. N : EStart(a) <= k /\ k <= ELast(a) => ItemOf(k) = a BY ItemOfBlock
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, EStartStep, ItemOfBlock DEF LayoutLaws
=============================================================================
