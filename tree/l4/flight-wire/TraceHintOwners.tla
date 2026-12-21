---- MODULE TraceHintOwners ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Job(key,n,seen) == <<key,R.owner,n,seen>>
FirstJobs == <<Job("first",1,FALSE),Job("first",1,TRUE)>>
None == << <<>>,<<>> >>

\* @ref LLP 0142#b11
OrdinaryGrants ==
  R.ordinary =>
    /\ R.calls = <<"root","alias">>
    /\ R.hints = IF R.hinted THEN << <<"first">>,<<>> >> ELSE None
    /\ R.jobs = IF R.hinted THEN FirstJobs ELSE <<>>

\* @ref LLP 0143#b12
IteratorGrants ==
  ~R.ordinary =>
    /\ R.calls = <<"root","0","1","2","3">>
    /\ R.samples = IF R.split THEN <<1,2>> ELSE <<>>

\* @ref LLP 0144#b8
HintLifetime ==
  ~R.ordinary =>
    /\ R.hints = IF R.hinted THEN << <<"first","second">>, <<"third","fourth","fifth">> >> ELSE None
    /\ R.jobs = IF R.hinted THEN FirstJobs \o
        <<Job("first",2,TRUE),Job("second",2,FALSE),Job("second",1,TRUE),
          Job("third",1,FALSE),Job("fourth",1,FALSE),Job("fifth",1,FALSE),
          Job("closed",0,FALSE)>> ELSE <<>>
====
