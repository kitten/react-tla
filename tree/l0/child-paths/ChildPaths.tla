---- MODULE ChildPaths ----
EXTENDS Naturals, Sequences

VARIABLES shape, step, cursor, seen, kept, mapped, resolution
vars == <<shape, step, cursor, seen, kept, mapped, resolution>>
Leaves == <<"key:","key:=:a//b","key:same","null","str:x","null","num:4","big:6","key:null","key:same","null">>
Path(i) == CASE i = 1 -> "key:.0:$"
             [] i = 2 -> "key:.0:$=0=2a//b"
             [] i \in {3,10} -> "key:.1:$same"
             [] i = 9 -> "key:.1:6"
             [] OTHER -> Leaves[i]
Output(i) ==
  CASE i = 1 -> <<"key:a///b:c/.0:$">>
    [] i = 2 -> <<"key:.0:$=0=2a///b/.$","key:.0:$=0=2a///b/.2:$x/y=2z","str:keep">>
    [] i \in {3,10} -> <<Path(i)>>
    [] i = 4 -> <<"bool:false">>
    [] i = 5 -> <<"num:7">>
    [] i = 7 -> <<"big:12">>
    [] i = 9 -> <<"key:/.1:6">>
    [] i = 11 -> <<"bool:true">>
    [] OTHER -> <<>>

Init ==
  /\ shape \in {"array","iterable","lazy","thenable"}
  /\ step = 0 /\ cursor = 0 /\ seen = <<>> /\ kept = <<>> /\ mapped = <<>>
  /\ resolution = "start"
Visit ==
  /\ step < Len(Leaves) /\ step' = step + 1 /\ UNCHANGED <<shape, resolution>>
  /\ cursor' = cursor + 1 /\ seen' = Append(seen, <<cursor, Leaves[step']>>)
  /\ kept' = IF Leaves[step'] = "null" THEN kept ELSE Append(kept, Path(step'))
  /\ mapped' = mapped \o Output(step')
Resolve ==
  /\ step = Len(Leaves) /\ step' = step + 1
  /\ resolution' = IF shape \in {"lazy","thenable"} THEN "blocked" ELSE "ready"
  /\ UNCHANGED <<shape, cursor, seen, kept, mapped>>
Retry ==
  /\ step = 12 /\ step' = 13
  /\ resolution' = IF resolution = "blocked" THEN "retry+reject" ELSE "ready"
  /\ UNCHANGED <<shape, cursor, seen, kept, mapped>>
Spec == Init /\ [][Visit \/ Resolve \/ Retry]_vars
\* @ref LLP 0419#b1
OccurrenceOrder ==
  /\ cursor = Len(seen) /\ (step >= 11 => cursor = 11)
  /\ (\A i \in DOMAIN seen : seen[i] = <<i-1,Leaves[i]>>)
\* @ref LLP 0419#b1
ArrayPaths ==
  step >= 11 => kept = <<"key:.0:$","key:.0:$=0=2a//b","key:.1:$same","str:x",
                         "num:4","big:6","key:.1:6","key:.1:$same">>
\* @ref LLP 0419#b2
ReplacementPaths ==
  step >= 11 => mapped =
    <<"key:a///b:c/.0:$","key:.0:$=0=2a///b/.$","key:.0:$=0=2a///b/.2:$x/y=2z",
      "str:keep","key:.1:$same","bool:false","num:7","big:12","key:/.1:6","key:.1:$same","bool:true">>
\* @ref LLP 0419#b3
Suspension ==
  step >= 12 => resolution = IF shape \in {"array","iterable"} THEN "ready"
                             ELSE IF step = 12 THEN "blocked" ELSE "retry+reject"
====
