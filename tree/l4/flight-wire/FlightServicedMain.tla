------------------------- MODULE FlightServicedMain -------------------------
EXTENDS FlightServicedAlternate

ASSUME Profile \in {"x-main", "X-main"}
VARIABLES wire, deliveries
joint == <<all, wire, deliveries>>

\* Physical ID, tag byte, role, owner, referenced definition ID, successor byte.
Prefix == <<<<1, IF Profile = "x-main" THEN 120 ELSE 88, "start", 1, 0, 0>>,
             <<2, 120, "start", 2, 0, 0>>, <<0, 0, "root", 0, 0, 0>>>>
Suffix == IF Profile = "x-main" THEN
  <<<<3, 84, "item-text-definition", 1, 0, 0>>, <<1, 0, "item", 1, 3, 0>>,
    <<1, 84, "item", 1, 0, 53>>, <<5, 84, "return-text-definition", 1, 0, 0>>,
    <<4, 0, "return-writer", 1, 5, 0>>, <<1, 67, "close", 1, 4, 0>>,
    <<2, 84, "item", 2, 0, 0>>, <<6, 0, "return-writer", 2, 0, 0>>,
    <<2, 67, "close", 2, 6, 0>>>>
ELSE
  <<<<1, 0, "item", 1, 0, 0>>, <<3, 0, "return-writer", 1, 0, 0>>,
    <<1, 67, "close", 1, 3, 0>>, <<2, 0, "item", 2, 0, 0>>,
    <<4, 0, "return-writer", 2, 0, 0>>, <<2, 67, "close", 2, 4, 0>>>>

OwnerRow(i) ==
  LET field == Sites[i][1]
      ordinal == Sites[i][2]
      owned == SelectSeq([j \in 1..Len(Suffix) |-> j],
        LAMBDA j : Suffix[j][4] = field /\
          Suffix[j][3] = (IF ordinal < Terminal[field] THEN "item" ELSE "close"))
  IN owned[IF ordinal < Terminal[field] THEN ordinal ELSE 1]

AtRow(j) == SelectSeq([i \in 1..attached |-> i], LAMBDA i : OwnerRow(i) = j)

MainInit == AltInit /\ wire = <<>> /\ deliveries = <<>>
WireGrant == Grant /\ wire' = Prefix /\ UNCHANGED deliveries
WireCall == Call /\ UNCHANGED <<wire, deliveries>>
WireAttachPrefix == AttachPrefix /\ UNCHANGED <<wire, deliveries>>

ReceiveRow ==
  LET j == Len(deliveries) + 1
  IN /\ phase = "root" /\ Len(cells) = cut
     /\ attached = (IF early THEN cut ELSE 0)
     /\ j <= Len(Suffix)
     /\ wire' = Append(wire, Suffix[j])
     /\ deliveries' = Append(deliveries, AtRow(j))
     /\ UNCHANGED all

FinishSuffix == Drain /\ Len(deliveries) = Len(Suffix) /\ UNCHANGED <<wire, deliveries>>
WireEnd == End /\ UNCHANGED <<wire, deliveries>>
WireRender == Render /\ UNCHANGED <<wire, deliveries>>
WireSample == Sample /\ UNCHANGED <<wire, deliveries>>
WireStable == Stable /\ UNCHANGED <<wire, deliveries>>
WireAttachRest == AttachRest /\ UNCHANGED <<wire, deliveries>>

MainNext == WireGrant \/ WireCall \/ WireAttachPrefix \/ ReceiveRow \/ FinishSuffix
            \/ WireEnd \/ WireRender \/ WireSample \/ WireStable \/ WireAttachRest
MainSafety == MainInit /\ [][MainNext]_joint
MainFair == MainSafety
  /\ WF_joint(WireGrant) /\ WF_joint(WireCall) /\ WF_joint(WireAttachPrefix)
  /\ WF_joint(ReceiveRow) /\ WF_joint(FinishSuffix) /\ WF_joint(WireEnd)
  /\ WF_joint(WireRender) /\ WF_joint(WireSample) /\ WF_joint(WireStable)
  /\ WF_joint(WireAttachRest)

\* @ref LLP 0279#b1 @invariant INV-MAINROWPREFIX
RowPrefix ==
  /\ wire = IF phase = "waiting" THEN <<>> ELSE Prefix \o SubSeq(Suffix, 1, Len(deliveries))
  /\ phase \in {"closed", "eof"} => wire = Prefix \o Suffix
  /\ \A k \in 1..Len(wire) :
       LET row == wire[k]
       IN row[5] # 0 => \E j \in 1..(k-1) :
           /\ wire[j][1] = row[5] /\ wire[j][4] = row[4]
           /\ wire[j][3] = (IF row[3] = "close" THEN "return-writer"
                            ELSE IF row[3] = "item" THEN "item-text-definition"
                            ELSE "return-text-definition")

\* @ref LLP 0279#b2 @invariant INV-MAINROWSERVICE
RowService ==
  LET beforeSuffix == IF early THEN cut ELSE 0
  IN /\ deliveries = [j \in 1..Len(deliveries) |->
          SelectSeq([i \in 1..beforeSuffix |-> i], LAMBDA i : OwnerRow(i) = j)]
     /\ CallbackService

\* @ref LLP 0279#b3 @invariant INV-MAINPRIMARY
MainPrimary == JointPrimary

\* @ref LLP 0279#b3
MainCompletion == <>(wire = Prefix \o Suffix /\ phase = "eof" /\
                     committed /\ attached = N /\ Len(served) = N)
=============================================================================
