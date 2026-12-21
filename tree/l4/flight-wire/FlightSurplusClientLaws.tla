------------------------- MODULE FlightSurplusClientLaws -------------------------
\* LLP 0176 B5: the ten B13 laws of LLP 0155 hold on the image of the
\* client under SN. It joins ClientRefines of FlightSurplusClientProof and
\* SafetyAlways of FlightSurplusNextProof through an instance with the
\* substitution of SN. Checked by the historical TLAPS runner.
EXTENDS FlightSurplusClientProof

SNP == INSTANCE FlightSurplusNextProof WITH
        buf <- SBuf, wi <- qwi, cr <- qcr, closed <- qlatch, rows <- SRows, uSt <- SUSt,
        sites <- qsites, objs <- qobjs, wake <- qwake, bump <- qbump, uObj <- qwobj
THEOREM ClientLaws == ASSUME ClientConsts PROVE CSpec => []SNP!ProvedLaws
<1>1 SNP!SurplusConsts BY DEF ClientConsts, SNP!SurplusConsts
<1>2 SNP!Spec => []SNP!ProvedLaws BY <1>1, SNP!SafetyAlways
<1>3 CSpec => SN!Spec BY ClientRefines
\* SN and SNP name the same module text under the same substitution.
<1>4 SN!Spec <=> SNP!Spec
  BY DEF SN!vars, SNP!vars, SN!None, SNP!None, SN!Term, SNP!Term, SN!Undef, SNP!Undef,
         SN!Item, SNP!Item, SN!UChunk, SNP!UChunk, SN!Min, SNP!Min, SN!Max, SNP!Max,
         SN!Expected, SNP!Expected, SN!Reads, SNP!Reads, SN!IsText, SNP!IsText,
         SN!ReadsU, SNP!ReadsU, SN!MakesObj, SNP!MakesObj, SN!NewObjs, SNP!NewObjs,
         SN!InitU, SNP!InitU, SN!Inited, SNP!Inited, SN!Fill, SNP!Fill, SN!After, SNP!After,
         SN!Init, SNP!Init, SN!ProgramRuns, SNP!ProgramRuns, SN!Finished, SNP!Finished,
         SN!Site, SNP!Site, SN!Row, SNP!Row, SN!URow, SNP!URow, SN!Close, SNP!Close,
         SN!Loop, SNP!Loop, SN!EndWake, SNP!EndWake, SN!Call, SNP!Call, SN!Then, SNP!Then,
         SN!Next, SNP!Next, SN!Spec, SNP!Spec
<1> QED BY <1>2, <1>3, <1>4
=============================================================================
