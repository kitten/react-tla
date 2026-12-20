import {expect, test} from 'vitest';
import {correspondence} from '../../src/checker/evidence.mjs';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {auditPublicBoundary, checkModule, moduleIndex, moduleLibraries, stageProfile, tree, jointGroups, jointProfile, proofLookup, withScratch} from '@0no-co/react-tla';

test('every public joint group and operator resolves with the same profile and premises', async () => {
  const lookup = await proofLookup();
  for (const name of Object.keys(jointGroups)) {
    const {path, operators, premises} = jointProfile(name);
    expect(lookup(name)).toEqual(lookup('@0no-co/react-tla/tree/' + path + '.tla'));
    for (const op of operators) {
      const page = lookup(name + '#' + op);
      expect(page).toEqual(lookup('tree/' + path + '.tla#' + op));
      expect(page[0]).toMatch(/:\d+$/);
      expect(page).toContain('Conditional operators  ' + operators.join(', '));
      expect(page).toContain('Scope  Requires the exact binding, premises and bounds of this joint profile.');
      expect(page).toContain('Premises  ' + premises.join(', '));
    }
  }
  for (const name of ['jointProfile', 'jointGroups', 'auditPublicBoundary', 'checkCaptureEvents', 'captureReleaseTrace',
    'captureReleaseTraceAsync', 'tagWord', 'traceValues', 'traceCodecVersion']) {
    expect(lookup(name).join(' ')).toContain(name);
  }
}, 20_000);

for (const group of Object.keys(jointGroups)) {
  test('only a single exact ' + group + ' binding with every premise discharges coupling', () => {
    withScratch('audit-joint-', dir => {
      const {module, source, premises, config} = jointProfile(group);
      const file = join(dir, module + '.tla');
      function audit(text, declaredPremises = premises) {
        writeFileSync(file, text);
        return auditPublicBoundary([file], {declaredPremises});
      }
      expect(audit(source).joint).toBeUndefined();
      writeFileSync(join(dir, module + '.cfg'), config);
      const accepted = audit(source);
      expect(accepted.joint.group).toBe(group);
      expect(accepted.notices).toEqual([]);
      expect(accepted.assumptions.length).toBeGreaterThan(0);
      expect(audit(source.replace('====', '----\nObserved(F(_)) == F(TRUE)\n====')).joint).toEqual(accepted.joint);
      for (const id of premises) {
        const result = audit(source, premises.filter(p => p !== id));
        expect(result.joint).toBeUndefined();
        expect(result.notices[0]).toMatchObject({id: 'multiContractComposition', missing: [id]});
      }
      for (const near of [
        source.replace('====', 'Other == INSTANCE MemoContract\n===='),
        source.replace('====', source.match(/^Joint == INSTANCE .*$/m)[0].replace('Joint', 'Other') + '\n===='),
        source.replace(/<- .*/, '<- 42'),
        source.replace(/== Joint!\w+/, '== TRUE'),
        source.replace('====', '    /\\ FALSE\n===='),
      ]) {
        const result = audit(near, [...premises, 'multiContractComposition']);
        expect(result.notices[0]).toMatchObject({id: 'multiContractComposition', declared: true});
        expect(result.joint).toBeUndefined();
      }
      expect(() => audit(source.replace('====', 'Hidden == Joint!Private\n===='))).toThrow('Non-public relation');
      const duplicate = join(dir, 'Second.tla');
      writeFileSync(duplicate, source.replace(module, 'Second'));
      expect(audit(source).joint.group).toBe(group);
      expect(auditPublicBoundary([file, duplicate], {declaredPremises: premises}).notices[0].id).toBe('multiContractComposition');
    });
  });
}


test('extending the joint caller does not expose private helpers through its alias', () => {
  withScratch('joint-private-', home => {
    const p = jointProfile('HydrationOwnership');
    const helper = stageProfile(home, p.module, p.source, p.config);
    const file = join(home, 'Caller.tla');
    const audit = expression => {
      writeFileSync(file, '---- MODULE Caller ----\nEXTENDS ' + p.module + '\nUse == ' + expression + '\n====');
      return auditPublicBoundary([file, helper], {declaredPremises:p.premises});
    };
    expect(audit('Joint!OwnedListener').notices[0].id).toBe('multiContractComposition');
    expect(() => audit('Joint!A!Listeners(committed, provisional, active)')).toThrow('Private joint dependency');
    expect(() => audit('Joint!Private')).toThrow('Non-public relation');
    writeFileSync(helper, p.source.replace('Joint == INSTANCE', 'LOCAL Joint == INSTANCE'));
    writeFileSync(file, '---- MODULE Caller ----\nEXTENDS ' + p.module +
      '\nJoint == INSTANCE CacheObservationEnvironment\nUse(a,b) == Joint!Reuse(a,b,TRUE)\n====');
    const local = auditPublicBoundary([file, helper], {declaredPremises:[...p.premises, 'cacheStableInputs']});
    expect(local.requiredPremises).toEqual([]);
    expect(local.notices[0].id).toBe('multiContractComposition');
    const instance = p.source.match(/^Joint == INSTANCE .*$/m)[0];
    const scoped = p.source.slice(0, p.source.indexOf(instance)) + 'Read == LET ' + instance + '\n IN Joint!OwnedListener\n====';
    writeFileSync(helper, scoped);
    expect(auditPublicBoundary([file, helper]).notices[0].id).toBe('multiContractComposition');
    writeFileSync(helper, scoped.replace('Joint!OwnedListener', 'Joint!Private'));
    expect(() => auditPublicBoundary([file, helper])).toThrow('Non-public relation');
    writeFileSync(helper, p.source.replace('Joint == INSTANCE', 'LOCAL Joint == INSTANCE')
      .replace('====', 'Hidden == Joint!A!Listeners(committed, provisional, active)\n===='));
    expect(() => auditPublicBoundary([file, helper])).toThrow('Private joint dependency');
  });
});

test('a LOCAL unnamed import can read the joint alias but does not re-export it', () => {
  withScratch('local-edge-', home => {
    const p = jointProfile('HydrationOwnership');
    const helper = stageProfile(home, p.module, p.source, p.config);
    const middle = join(home, 'Middle.tla');
    const file = join(home, 'Caller.tla');
    const bridge = '---- MODULE Middle ----\nVARIABLES ' + p.variables.join(', ') +
      '\nLOCAL INSTANCE ' + p.module + '\nRead == Joint!OwnedListener\n====';
    writeFileSync(middle, bridge);
    writeFileSync(file, '---- MODULE Caller ----\nEXTENDS Middle\nJoint == INSTANCE CacheObservationEnvironment\n' +
      'Use(a,b) == Joint!Reuse(a,b,TRUE)\n====');
    const audit = () => auditPublicBoundary([file, middle, helper], {declaredPremises:[...p.premises, 'cacheStableInputs']});
    expect(audit().notices[0].id).toBe('multiContractComposition');
    writeFileSync(middle, bridge.replace('Joint!OwnedListener', 'Joint!A!Listeners(committed, provisional, active)'));
    expect(audit).toThrow('Private joint dependency');
    writeFileSync(middle, bridge.replace('LOCAL INSTANCE', 'INSTANCE'));
    expect(audit().notices[0].id).toBe('multiContractComposition');
    const exported = bridge.replace('LOCAL INSTANCE', 'INSTANCE')
      .replace('====', 'Joint == INSTANCE CacheObservationEnvironment\n====');
    writeFileSync(middle, exported);
    const caller = '---- MODULE Caller ----\nEXTENDS Middle\n' +
      'Sample == [deps |-> <<>>, memo |-> 0, callback |-> 0]\n' +
      'Checked == Joint!Reuse(Sample,Sample,TRUE)\n====';
    writeFileSync(file, caller);
    expect(audit().notices[0].id).toBe('multiContractComposition');
    writeFileSync(middle, exported.replace('Joint == INSTANCE', 'LOCAL Joint == INSTANCE'));
    expect(audit).toThrow('HydrationOwnership!Reuse');
    writeFileSync(middle, exported);
    writeFileSync(file, '---- MODULE Caller ----\nEXTENDS Middle\nReadPrivate == Joint!A!Listeners(committed, provisional, active)\n====');
    expect(audit).toThrow('Private joint dependency');
  });
});

test('composition counts environment instances even without distinct underlying contracts', () => {
  withScratch('environment-count-', home => {
    const caller = join(home, 'Caller.tla');
    const helper = join(home, 'Helper.tla');
    const cache = 'C == INSTANCE CacheObservationEnvironment\nSame(a,b) == C!Reuse(a,b,TRUE)';
    const schedule = 'S == INSTANCE SchedulerEnvironment\nPick == S!RootChoice({"sync"}, "sync", {}, {"sync"})';
    const options = {declaredPremises: ['cacheStableInputs', 'schedulerRootInputs', 'multiContractComposition']};
    const audit = (body, extra = []) => {
      writeFileSync(caller, '---- MODULE Caller ----\n' + body + '\n====\n');
      return auditPublicBoundary([caller, ...extra], options);
    };
    expect(audit(cache).notices).toEqual([]);
    const composed = audit(cache + '\n' + schedule);
    expect(composed.assumptions).toEqual([]);
    expect(composed.requiredPremises).toEqual([]);
    expect(composed.notices).toMatchObject([{id: 'multiContractComposition', declared: true}]);
    expect(composed.notices[0].reason).toContain('CacheObservationEnvironment, SchedulerEnvironment');
    writeFileSync(helper, '---- MODULE Helper ----\n' + cache + '\n====\n');
    for (const other of [schedule, 'Other == INSTANCE CacheObservationEnvironment', 'Other == INSTANCE MemoContract']) {
      const result = audit('EXTENDS Helper\n' + other, [helper]);
      expect(result.joint).toBeUndefined();
      expect(result.notices).toMatchObject([{id: 'multiContractComposition'}]);
    }
  });
});

test('substituted bounds count separately without hiding a changed caller observation', () => {
  const index = moduleIndex(tree);
  withScratch('group-bounds-', home => {
    const run = (label, alt, observed) => {
      const p = jointProfile('HydrationOwnership', alt);
      const source = p.source.replace('====', 'Observed == ' + observed + '\n====');
      const dir = join(home, label);
      const file = stageProfile(dir, p.module, source, p.config);
      const result = checkModule(p.module + '.tla', p.module + '.cfg', dir, 1, moduleLibraries(tree, index, file));
      expect(result.status, result.output).toBe(0);
      return Object.assign(result, {config: p.config});
    };
    const first = run('full', false, 'active');
    const compare = alternate => correspondence({pristine: first, alternates: [alternate]}, ['OwnedListener'], 'every frame', null, first.config);
    expect(compare(run('other', true, 'active'))).toMatchObject({distinctBounds: 2, warnings: []});
    expect(compare(run('repeat', false, 'active'))).toMatchObject({distinctBounds: 1, warnings: ['Duplicate profile bounds 2 and 1']});
    expect(compare(run('different', true, 'committed'))).toMatchObject({distinctBounds: 2, warnings: ['Different model sources in profile 2']});
  });
});
