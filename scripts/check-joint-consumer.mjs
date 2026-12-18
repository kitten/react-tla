// @ref LLP 0458#b1
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {
  auditPublicBoundary, checkModule, jointGroups, jointProfile, moduleIndex,
  moduleLibraries, stageProfile, stateCounts, tree, withScratch,
} from 'react-tla';

// A reachable state of each public instance. Inverting its observation
// supplies a negative control in addition to the underlying model's mutants.
const witnesses = {
  StoreTransitionTicket: 'phase = "done" /\\ published.values = <<version,version>>',
  CommitTicket: 'stage = "done" /\\ painted = 3',
  HydrationOwnership: 'scenario = "split" /\\ phase = "removed" /\\ active = <<>>',
  StoreAttempts: 'path = "swap" /\\ phase = "drain" /\\ output = sample.selected',
  LifetimeHistory: 'step = 5',
  QueueSearch: 'app.phase = "drained"',
};
const index = moduleIndex(tree);
const checks = [];
for (const group of Object.keys(jointGroups)) {
  for (const alternate of [false, true]) {
    const {module, source, config, premises, bound} = jointProfile(group, alternate);
    withScratch('joint-', home => {
      const run = (label, text, cfg) => {
        const dir = join(home, label);
        const file = stageProfile(dir, module, text, cfg);
        const audit = auditPublicBoundary([file], {declaredPremises: premises});
        assert.deepEqual(audit.joint, {group, bound, premises});
        assert.deepEqual(audit.notices, []);
        assert.deepEqual(audit.requiredPremises, []);
        return checkModule(module + '.tla', module + '.cfg', dir, 1, moduleLibraries(tree, index, file));
      };
      const control = run('control', source, config);
      assert.equal(control.status, 0, control.output);
      const fault = run('negative', source.replace('====', 'NeverObserved == ~(' + witnesses[group] + ')\n===='),
        config.replace(/^(?:INVARIANTS?|PROPERT(?:Y|IES)) .+\n/gm, '') + '\nINVARIANT NeverObserved\n');
      assert.equal(fault.status, 12, fault.output);
      assert.match(fault.output, /Invariant NeverObserved is violated/);
      checks.push({group, bound, counts: stateCounts(control.output), witness: fault.status});
    });
  }
}
console.log(JSON.stringify(checks));
