---- MODULE RootImportKey ----
EXTENDS RootFieldHandoff

CONSTANT vr

\* bh and sh are historical selected import heads, not the current
\* chead values at parse time. BeginRowKept supplies equal key texts
\* and renamed selected IDs. ImportKeySpec supplies the two conditional
\* reads when each run has delivered only that text to that selected ID
\* in the prefix. Matching one active pair alone does not show this.
THEOREM PairedImportRead ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs,
         PInv, Joint, bdpc = "P2821", SmallInit, NEW bh, NEW sh,
         bh.id = Key(bpi), sh.id = sg[bh.id],
         sh.key = bh.key, vr[bh.key] = bh.key,
         bcs[bh.id] \in {"resolved", "init"} => B!D!KeyOf(bh.id) = bh.key,
         scs[sh.id] \in {"resolved", "init"} => Sm!D!KeyOf(sh.id) = sh.key
  PROVE Sm!D!KeyOf(SKey) = vr[B!D!KeyOf(bprow[bpi][2][2])]
<1>1. /\ bpi \in kept /\ bcs[bprow[bpi][2][2]] = "init" /\ scs[SKey] = "init"
  BY PairedWriteGuard
<1>2. bprow[bpi][2][2] = bh.id /\ SKey = sh.id
  BY <1>1, KeptAlignment DEF FP, Key
<1>. QED BY <1>1, <1>2

====
