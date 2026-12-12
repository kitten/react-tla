---- MODULE ClassShallow ----
EXTENDS ClassComparison, Naturals, Sequences
CONSTANTS Profiles, Budget
VARIABLES remaining, tested, decision

Pairs ==
  [equal |-> <<[x |-> "v", y |-> "w"], [y |-> "w", x |-> "v"]>>,
   nan |-> <<[x |-> "NaN"], [x |-> "NaN"]>>,
   zeros |-> <<[x |-> "plus-zero"], [x |-> "minus-zero"]>>,
   shared |-> <<[x |-> "object-1"], [x |-> "object-1"]>>,
   copied |-> <<[x |-> "object-1"], [x |-> "object-2"]>>,
   missing |-> <<[x |-> "undefined"], [y |-> "undefined"]>>,
   extra |-> <<[x |-> "v"], [x |-> "v", y |-> "w"]>>,
   changed |-> <<[x |-> "v"], [x |-> "w"]>>]
Expected == {"equal", "nan", "shared"}

Init == remaining = Budget /\ tested = "none" /\ decision = FALSE
Compare(profile) ==
  /\ tested' = profile
  /\ decision' = Shallow(Pairs[profile][1], Pairs[profile][2])
Step ==
  /\ remaining > 0
  /\ \E profile \in Profiles : Compare(profile)
  /\ remaining' = remaining - 1
Spec == Init /\ [][Step]_<<remaining, tested, decision>>

\* @ref LLP 0313#b1
SameOwnKeysAndIdentity ==
  tested # "none" => decision = (tested \in Expected)
====
