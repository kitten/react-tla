import {expect, test} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {auditPublicBoundary, checkModule, stageProfile, withScratch} from '@0no-co/react-tla';

function exercise(body, env, contract) {
  const helpers = {};
  for (const path of ['environments/' + env, 'contracts/' + contract]) {
    const source = readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/' + path + '.tla')), 'utf8');
    helpers[source.match(/MODULE (\w+)/)[1] + '.tla'] = source;
  }
  return withScratch('observations-', home => {
    const dir = join(home, 'caller');
    const source = '---- MODULE Caller ----\nEXTENDS Naturals, Sequences\n' +
      "VARIABLE i\nInit == i = 0\nNext == i < 1 /\\ i' = i+1\n" + body + '\n====';
    const file = stageProfile(dir, 'Caller', source, 'INIT Init\nNEXT Next\nINVARIANT Agreement\nCHECK_DEADLOCK FALSE', helpers);
    const audit = auditPublicBoundary([file]);
    expect(audit.requiredPremises).toEqual([]);
    const result = checkModule('Caller.tla', 'Caller.cfg', dir);
    expect(result.status, result.output).toBe(0);
    return audit.assumptions;
  });
}

test('snapshot scope includes inputs and cannot rebind a retained reader token', () => {
  expect(exercise(String.raw`A == INSTANCE StoreAttemptEnvironment
Sample == [reader |-> "r", lifetime |-> 1, attempt |-> 1, selector |-> "s", props |-> 1,
           context |-> 1, subscription |-> "c", getter |-> "g", epoch |-> 1,
           sampled |-> "v0", returned |-> "v0", selected |-> 1]
Later == [Sample EXCEPT !.attempt = 2, !.epoch = 2, !.selected = 2]
Moved == [Later EXCEPT !.lifetime = 2]
Changed == [Later EXCEPT !.context = 2]
Select(e, s, p, c) == c
Map(r, v) == IF r.context = 2 \/ r.lifetime = 2 THEN 2 ELSE 1
Wrong(r, v) == 2
Agreement ==
  /\ A!Sample(Sample,Select) /\ A!Sample(Changed,Select) /\ ~A!Sample(Later,Select)
  /\ A!Review(Sample,"v1",TRUE) /\ ~A!Review(Sample,"throws",FALSE)
  /\ A!Publication(Sample,<<>>,1,Map)
  /\ A!Publication(Moved,<<Sample>>,2,Map)
  /\ A!Publication(Changed,<<Sample>>,2,Map)
  /\ ~A!Publication(Later,<<Sample>>,2,Wrong)
  /\ ~A!Publication(Sample,<<Sample>>,1,Map)
  /\ A!Listeners(<<1>>,<<2>>,<<2,1>>)
  /\ ~A!Listeners(<<1>>,<<1>>,<<1>>)
  /\ ~A!Drain(<<>>,<<2>>,<<1>>,<<2,1>>)`, 'store-attempt', 'external-store'))
    .toEqual(['ExternalStoreContract']);
});

test('audited hook caller separates equal stored state, entry, and publication', () => {
  expect(exercise(String.raw`O == INSTANCE HookObservationEnvironment
Reduce(a,b) == b
Initialize(arg) == "fn"
Agreement ==
  /\ O!Mount("state","wrapper",TRUE,TRUE,<<"wrapper","wrapper">>,"fn",Initialize)
  /\ O!StableDispatch("d","d")
  /\ O!Value("NaN",<<"NaN">>,"NaN",Reduce)
  /\ O!Published("event","NaN","NaN",0)
  /\ O!Entered("state","event","none","NaN","NaN",0)
  /\ O!Entered("reducer","event","none","NaN","NaN",1)
  /\ ~O!Entered("state","event","queued","NaN","NaN",0)`, 'hook-observation', 'use-reducer'))
    .toEqual(['UseReducerContract']);
});
