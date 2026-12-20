import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vitest';
import {auditPublicBoundary, checkModule, stageProfile, withScratch} from '@0no-co/react-tla';

const modules = {};
for (const name of ['commit-phase', 'children', 'context-propagation', 'external-stores', 'effects-refs', 'activity', 'reconciler', 'context', 'refs', 'effects', 'child-reconcile', 'render-phase',
  'hydration', 'error-boundaries', 'external-store', 'strict-mode', 'suspense', 'transitions',
  'suspense-transitions']) {
  const text = readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/contracts/' + name + '.tla')), 'utf8');
  modules[text.match(/MODULE (\w+)/)[1] + '.tla'] = text;
}
for (const name of ['store-boundary', 'transition-schedule', 'commit-observation']) {
  const text = readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/environments/' + name + '.tla')), 'utf8');
  modules[text.match(/MODULE (\w+)/)[1] + '.tla'] = text;
}

function exercise(body) {
  return withScratch('boundary-', dir => {
    const home = join(dir, 'caller');
    const file = stageProfile(home, 'Caller', '---- MODULE Caller ----\nEXTENDS Naturals, Sequences\n' + body + '\n====',
      'INIT Start\nNEXT Move\nINVARIANT Matches\nCHECK_DEADLOCK FALSE', modules);
    const audit = auditPublicBoundary([file]);
    expect(audit.requiredPremises).toEqual([]);
    const run = checkModule('Caller.tla', 'Caller.cfg', home);
    expect(run.status, run.output).toBe(0);
    return audit;
  });
}

const callers = {
  Context: String.raw`VARIABLES placed, kind, ctx, above, shown, earlier, reading, revised
C == INSTANCE ContextContract WITH MaxFibers <- 2, Contexts <- {"x"}, InitialContext <- "x",
  Values <- {0,1}, DefaultValue <- 0
Start == C!Init
Move == IF placed THEN C!Publish(<<1,0>>) ELSE C!Place(<<"provider","consumer">>, <<"x","x">>, <<0,1>>)
Matches == C!ReadsNearest /\ C!OneCommitOneValue /\ (shown[1] = 1 => reading[2] = 1)`,
  Refs: String.raw`VARIABLES currentInstance, mode, held, owed
C == INSTANCE RefsContract WITH Instances <- {"row"}, Handles <- {"handle"}, InitialHandle <- "handle"
Start == C!Init
Move == C!Attach("row","callback") \/ C!Detach
Matches == C!CleanupBeforeAttach /\ C!DetachedNotCurrent`,
  Effects: String.raw`VARIABLES placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives
C == INSTANCE EffectsContract WITH MaxSlots <- 1, MaxDep <- 1
Start == C!Init
Move == C!Place(<<"passive">>) \/ C!Mount(<<1>>) \/ C!Passive \/ C!Unmount
Matches == C!MountRunsSetup /\ C!CleanupThenSetup`,
  RenderPhase: String.raw`VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
C == INSTANCE RenderPhaseContract WITH MaxSize <- 1, DeferredClasses <- {"other"}
Start == C!Init
Move == (attempt = 0 /\ C!Start("sync",1)) \/ C!Begin \/ C!Complete
Matches == C!SyncDoesNotYield /\ C!WholeTreeOrNothing`,
};
for (const [name, body] of Object.entries(callers)) {
  test(name + ' accepts an audited stateful caller', () => {
    expect(exercise(body).assumptions).toEqual([name + 'Contract']);
  });
}

const observations = String.raw`VARIABLE i
Start == i = 0
Move == i < 1 /\ i' = i + 1
`;
test('public row keys, hydration and boundary outcomes accept controls and reject inconsistent reports', () => {
  const audit = exercise(observations + String.raw`
L == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {}, MaxChildren <- 0, observation <- i
H == INSTANCE HydrationContract WITH Regions <- {}, MaxSteps <- 0, view <- i, steps <- i
E == INSTANCE ErrorBoundariesContract WITH Values <- {}, MaxDepth <- 1, observation <- i
Key == <<"id", "row">>
Rows == <<<<Key, 1>>>>
Initial == H!Initial({"a"})
Select == H!Request("select", "a")
Matches ==
  /\ L!Allows(L!Event(Rows, <<Key>>, Rows, <<>>, <<>>))
  /\ ~L!Allows(L!Event(Rows, <<Key>>, <<<<Key, 2>>>>, <<2>>, <<1>>))
  /\ H!Offer(Initial, Select, H!Change(Initial, Select))
  /\ ~H!Offer(Initial, Select, Initial)
  /\ E!Handler(<<"throws","handles">>) = 2`);
  expect(audit.assumptions).toEqual(['ChildReconcileContract', 'ErrorBoundariesContract', 'HydrationContract']);
  expect(audit.notices[0].id).toBe('multiContractComposition');
});

test('the two older environments retain the composition notice', () => {
  const body = observations + String.raw`B == INSTANCE StoreBoundaryEnvironment
Matches == B!Settled("fulfilled", FALSE, "content", FALSE, FALSE)
   /\ ~B!Settled("rejected", "bad", "error", "bad", FALSE)`;
  expect(exercise(body).notices[0].id).toBe('multiContractComposition');
  expect(exercise(body + '\nOther == INSTANCE StoreBoundaryEnvironment').notices[0].id).toBe('multiContractComposition');
  expect(exercise(body + '\nOther == INSTANCE TransitionSchedule').notices[0].id).toBe('multiContractComposition');
});
test('Strict Mode residual observations alone do not assert mount replay', () => {
  exercise(observations + String.raw`S == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- i
Matches == S!TwoReaders(1, i, i, <<1, 1>>) /\ ~S!TwoReaders(1, i, i, <<0, 1>>)`);
});
test('Suspense accepts a fallback event and rejects an unknown event kind', () => {
  exercise(observations + String.raw`S == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- i
Matches ==
  /\ S!Allows(S!Event("fallback", S!Empty, S!Placeholder(S!Empty), FALSE, 0))
  /\ S!Allows(S!Event("idle", S!Empty, S!Empty, FALSE, 0))
  /\ ~S!Allows(S!Event("idle", S!Empty, S!Content(1), FALSE, 1))
  /\ ~S!Allows(S!Event("unknown", S!Empty, S!Content(1), FALSE, 1))`);
});

test('audited observation profiles distinguish stale reads, missing callbacks and changed dependencies', () => {
  const audit = exercise(observations + String.raw`
O == INSTANCE CommitObservationEnvironment
C == INSTANCE ChildrenContract
P == INSTANCE ContextPropagationContract WITH visible <- i
S == INSTANCE ExternalStoresContract WITH Snapshots <- {0,1}, published <- i
Ref == INSTANCE EffectsRefsContract WITH published <- i, refValue <- i, window <- i
One == C!Leaf("element","row","a")
Frame == [providers |-> <<0,1>>, owners |-> <<1,2>>, readings |-> <<0,1>>]
Matches ==
  /\ P!Consistent(Frame) /\ ~P!Consistent([Frame EXCEPT !.readings[2] = 0])
  /\ S!Coherent(<<1,1>>) /\ ~S!Coherent(<<0,1>>)
  /\ C!Only(One) /\ C!ToArray(C!Collection(<<One>>)) = C!Visit(One)
  /\ O!Callbacks(<<1>>, <<1>>, <<>>, <<>>)
  /\ ~O!Callbacks(<<0>>, <<1>>, <<>>, <<>>)`);
  expect(audit.notices[0].id).toBe('multiContractComposition');
});

test('audited commit phase caller completes one ticket', () => {
  exercise(String.raw`VARIABLES phase, commits, layouts, owed, passive, tree, finished
C == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1}
Start == C!Init
Move == (commits = 0 /\ C!Begin(<<1>>,TRUE)) \/ C!Mutate \/ C!Layout \/ C!Flush
Matches == layouts <= commits /\ commits <= 1`);
});
