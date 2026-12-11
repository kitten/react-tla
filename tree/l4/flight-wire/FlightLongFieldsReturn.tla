-------------------------- MODULE FlightLongFieldsReturn --------------------------
\* Client replay at complete-row boundaries. A demand is one next plus its
\* reader, atomic relative to slice delivery. No user callback runs here.
EXTENDS Naturals, Sequences

CONSTANTS RetP, Equal, Fault
ASSUME RetP \in {1, 2} /\ Equal \in BOOLEAN
ASSUME Equal => RetP = 2

Rows == INSTANCE FlightSurplusEntryRows WITH
  M <- 1, Recs <- {}, Ret <- "ref", PW <- LAMBDA a : 0,
  RetP <- RetP, U <- 2, Units <- LAMBDA k : IF k = 3 THEN 2 ELSE 1

SourceText(j) == IF j = 1 \/ Equal THEN "dollar-text" ELSE "unicode-text"
Slot(j) == IF j = 1 THEN "first" ELSE "last"
Scalar == <<"middle", "null">>
Expected ==
  <<<<Slot(1), SourceText(1)>>, Scalar>> \o
    (IF RetP = 2 THEN <<<<Slot(2), SourceText(2)>>>> ELSE <<>>)

\* The wire writer carries an ordered recipe, not a set of references.
WriterRecipe ==
  LET Ref(j) == <<Slot(j), IF Fault = "swapped-slots" THEN 5 - j ELSE 2 + j>>
  IN <<Ref(1), Scalar>> \o (IF RetP = 2 THEN <<Ref(2)>> ELSE <<>>)

VARIABLES received, hint, defs, writer, initialized, issued, results, eof
vars == <<received, hint, defs, writer, initialized, issued, results, eof>>

Init ==
  /\ received = 0 /\ hint = FALSE /\ defs = [d \in 3 .. 2 + RetP |-> "none"]
  /\ writer = <<>> /\ initialized = <<>> /\ issued = 0
  /\ results = [i \in 1 .. 3 |-> <<"uncalled", <<>>>>] /\ eof = FALSE

\* These are observation values. The pending marker is not a yielded value.
Answer(i, n, object) ==
  CASE i = 1 /\ n >= 3 -> <<"yield", <<"item">>>>
    [] i = 2 /\ n = Rows!Done -> <<"done", object>>
    [] i = 3 /\ n = Rows!Done ->
         IF Fault = "surplus-replay" THEN <<"done", object>> ELSE <<"done", <<>>>>
    [] OTHER -> <<"pending", <<>>>>

Decode(recipe, strings) ==
  [i \in 1 .. Len(recipe) |->
    LET field == recipe[i] IN
      IF field = Scalar THEN field ELSE <<field[1], strings[field[2]]>>]

Receive ==
  /\ received < Rows!Done
  /\ received' = received + 1
  /\ LET r == Rows!EntryRow(received')
     IN /\ defs' = IF r.k = "T" THEN
                       [defs EXCEPT ![r.id] = SourceText(r.id - 2)]
                    ELSE defs
        /\ writer' = IF r.k = "W" THEN WriterRecipe ELSE writer
        /\ initialized' = IF r.k = "C" /\ issued >= 2 THEN Decode(writer, defs)
                           ELSE initialized
  /\ results' = [i \in 1 .. 3 |->
       IF results[i][1] = "pending" THEN Answer(i, received', initialized') ELSE results[i]]
  /\ UNCHANGED <<hint, issued, eof>>

Hint ==
  /\ ~hint /\ hint' = TRUE
  /\ UNCHANGED <<received, defs, writer, initialized, issued, results, eof>>

Request ==
  /\ received >= 2 /\ issued < 3
  /\ issued' = issued + 1
  /\ initialized' = IF issued' = 2 /\ received = Rows!Done THEN Decode(writer, defs)
                     ELSE initialized
  /\ results' = [results EXCEPT ![issued'] = Answer(issued', received, initialized')]
  /\ UNCHANGED <<received, hint, defs, writer, eof>>

EOF ==
  /\ ~eof /\ hint /\ received = Rows!Done
  /\ eof' = TRUE
  /\ UNCHANGED <<received, hint, defs, writer, initialized, issued, results>>

Next == Receive \/ Hint \/ Request \/ EOF
Safety == Init /\ [][Next]_vars
Service == Safety /\ WF_vars(Receive) /\ WF_vars(Hint) /\ WF_vars(EOF)
Fair == Service /\ (IF Fault = "unowed" THEN TRUE ELSE WF_vars(Request))

\* @ref LLP 0149#b11
FieldValues ==
  /\ \A j \in 1 .. RetP :
       defs[j + 2] = IF received >= 3 + j THEN SourceText(j) ELSE "none"
  /\ (writer # <<>>) = (received >= Rows!Writer)
  /\ (received >= Rows!Writer => \A j \in 1 .. RetP : defs[j + 2] # "none")
  /\ initialized = IF issued >= 2 /\ received = Rows!Done THEN Expected ELSE <<>>

\* @ref LLP 0149#b12
OrdinalResults ==
  /\ issued > 0 => received >= 2
  /\ \A i \in 1 .. 3 :
       results[i] = IF i > issued THEN <<"uncalled", <<>>>>
                    ELSE IF i = 1 /\ received >= 3 THEN <<"yield", <<"item">>>>
                    ELSE IF i = 2 /\ received = Rows!Done THEN <<"done", Expected>>
                    ELSE IF i = 3 /\ received = Rows!Done THEN <<"done", <<>>>>
                    ELSE <<"pending", <<>>>>

\* @ref LLP 0149#b12
OwedProgram == <>(eof /\ issued = 3 /\ results =
                    <<<<"yield", <<"item">>>>, <<"done", Expected>>, <<"done", <<>>>>>>)
===================================================================================
