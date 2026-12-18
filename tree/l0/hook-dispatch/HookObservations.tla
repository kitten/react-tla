---- MODULE HookObservations ----
EXTENDS Naturals, Sequences
CONSTANT Kinds
VARIABLES kind, test, cell
O == INSTANCE HookObservationEnvironment

Init == /\ kind \in Kinds /\ test = "initial" /\ cell = <<>>

InitValue(arg) == IF arg = "wrapper" THEN "fn" ELSE "eight"
Mount ==
  \E arg \in {"wrapper","fn","four","plain"}, strict \in BOOLEAN :
    LET lazy == arg \in {"wrapper","four"}
        calls == IF lazy THEN IF strict THEN <<arg,arg>> ELSE <<arg>> ELSE <<>>
    IN /\ arg # (IF kind = "reducer" THEN "wrapper" ELSE "fn")
       /\ test' = "mount"
       /\ cell' = [arg |-> arg, lazy |-> lazy, strict |-> strict, calls |-> calls,
                    stored |-> IF arg = "four" THEN "eight" ELSE IF arg = "plain" THEN "plain" ELSE "fn",
                    dispatch |-> "first"]

Reduce(prev, action) == IF action = "keep" THEN prev ELSE action
Dispatch ==
  \E before \in {"NaN","pos0","neg0"}, action \in {"NaN","pos0","neg0","keep"},
     site \in {"event","layout","passive","render"}, pending \in {"none","queued","lane"} :
   LET queued == pending = "queued"
       actions == IF queued THEN <<"nine",action>> ELSE <<action>>
       stored == IF action = "keep" THEN IF queued THEN "nine" ELSE before ELSE action
       equal == before = stored
       restart == site = "render"
       eager == kind = "state" /\ ~restart /\ pending = "none" /\ equal
   IN /\ ~(restart /\ pending = "lane")
      /\ test' = "dispatch"
      /\ cell' = [before |-> before, actions |-> actions, site |-> site, pending |-> pending,
                   entries |-> IF eager THEN 0 ELSE IF restart THEN 2 ELSE 1,
                   stored |-> stored, frames |-> IF equal /\ ~restart THEN 0 ELSE 1]

\* Internal fixture cells, never an admitted comparator guarantee.
Cache ==
  \E dep \in {"same","changed","aborted","remount"}, compared, work, refChanged \in BOOLEAN :
   /\ test' = "cache"
   /\ cell' = [dep |-> dep, compared |-> compared, work |-> work, refChanged |-> refChanged,
                hit |-> dep = "same" \/ dep = "aborted", refCell |-> dep # "remount",
                skip |-> compared /\ ~(work \/ refChanged)]

Next == test = "initial" /\ UNCHANGED kind /\ (Mount \/ Dispatch \/ Cache)

\* @ref LLP 0453#b1
MountAndIdentity ==
  test = "mount" =>
    /\ O!Mount(kind,cell.arg,cell.lazy,cell.strict,cell.calls,cell.stored,InitValue)
    /\ O!StableDispatch("first",cell.dispatch)

\* @ref LLP 0453#b2
ValueAndFrames ==
  test = "dispatch" =>
    /\ O!Value(cell.before,cell.actions,cell.stored,Reduce)
    /\ O!Published(cell.site,cell.before,cell.stored,cell.frames)

\* @ref LLP 0453#b2
BodyEntry ==
  test = "dispatch" =>
    O!Entered(kind,cell.site,cell.pending,cell.before,cell.stored,cell.entries)

\* @ref LLP 0453#b3
CommitCache ==
  test = "cache" =>
    /\ cell.hit = (cell.dep \notin {"changed","remount"})
    /\ cell.refCell = (cell.dep \in {"same","changed","aborted"})
    /\ cell.skip = (cell.compared /\ ~cell.work /\ ~cell.refChanged)
====
