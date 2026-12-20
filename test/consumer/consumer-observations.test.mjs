import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vitest';
import {
  auditPublicBoundary, checkModule, consumerVerdict, contracts, environments, stageProfile, withScratch,
} from '../../src/api.mjs';

const skill = readFileSync(new URL('../../skills/react-tla/SKILL.md', import.meta.url), 'utf8');
const manifest = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url)));
const bindings = skill.match(/```tla\n(Pane == INSTANCE [\s\S]*?)\n```/)[1];

test('the consumer skill pairs every import with exactly the admitted operators', () => {
  const rows = skill.split('\n').filter(line => /^\| `@0no-co\/react-tla\/(contracts|environments)\//.test(line));
  expect(rows).toHaveLength(Object.keys(contracts).length + Object.keys(environments).length);
  for (const [name, [dir, ops]] of Object.entries({...contracts, ...environments})) {
    const [path] = Object.entries(manifest.exports).find(([, target]) => target === `${dir.startsWith('../') ? dir.slice(1) : './tree/' + dir}/${name}.tla`);
    expect(rows).toContain(`| \`${manifest.name}${path.slice(1)}\` | \`${name}\` | ${ops.map(op => '`' + op + '`').join(', ')} |`);
  }
});

const program = String.raw`---- MODULE Consumer ----
EXTENDS Naturals, Sequences
VARIABLE screen
Start(arg) == arg * 2
Step(state, action) == IF action = "identity" THEN state ELSE action
${bindings}
Init == screen = 0
Next == screen < 2 /\ screen' = screen + 1
RowAt(g) == [callback |-> 2 * g, object |-> 2 * g + 1]
Observations ==
  IF screen = 0 THEN TRUE ELSE
    /\ Pane!Display(<<"visible", "hidden">>, FALSE)
    /\ Pane!Effects(TRUE, <<"hidden">>, <<"cleanup">>, <<"cleanup">>)
    /\ Pane!Retain(3, <<>>, 3)
    /\ Pane!Lifetime("a", "a", 1, 1, {})
    /\ Pane!Lifetime("a", "b", 1, 2, {})
    /\ Pane!Lifetime("b", "a", 2, 3, {1})
    /\ ~Row!CanBailOut(RowAt(0), RowAt(screen), 0, 0, FALSE)
    /\ Row!Props(RowAt(0), RowAt(screen), 0, 0, FALSE, TRUE, RowAt(screen))
    /\ Hook!Mount(4, TRUE, <<4>>, 8)
    /\ Hook!Dispatch("render", "one", <<"one">>, "one", 2, 1)
    /\ Hook!Dispatch("event", "NaN", <<"NaN">>, "NaN", 1, 0)
    /\ Hook!Dispatch("event", "neg0", <<"pos0">>, "pos0", 1, 1)
    /\ Hook!Dispatch("layout", "one", <<"nine", "identity">>, "nine", 1, 1)
    /\ Transition!Deferred("initial", 0, 1, 2, 2)
    /\ Transition!Deferred("urgent", 1, 2, 0, 1)
    /\ Transition!Deferred("background", 1, 2, 0, 2)
    /\ ~Transition!Deferred("unexpected", 1, 2, 0, 2)
NeverObserved == screen # 2
====
`;
const config = 'INIT Init\nNEXT Next\nINVARIANT Observations\nCHECK_DEADLOCK FALSE\n';

test('the skill bindings admit audited public observations and detect counterexamples', () => {
  const helpers = {};
  for (const [, name] of bindings.matchAll(/INSTANCE (\w+)/g)) {
    helpers[`${name}.tla`] = readFileSync(new URL(`../../public/contracts/${name}.tla`, import.meta.url));
  }
  withScratch('public-observations-', dir => {
    const run = (label, source, cfg = config) => {
      const home = join(dir, 'runs', label);
      const file = stageProfile(home, 'Consumer', source, cfg, helpers);
      const audit = auditPublicBoundary([file]);
      expect(audit.requiredPremises).toEqual([]);
      return {file, result: checkModule('Consumer.tla', 'Consumer.cfg', home)};
    };
    const pristine = run('control', program);
    expect(pristine.result.status, pristine.result.output).toBe(0);
    const witness = run('reached', program, config.replace('Observations', 'NeverObserved'));
    for (const [label, before, after] of [
      ['hidden reset', 'Retain(3, <<>>, 3)', 'Retain(3, <<>>, 0)'],
      ['revived token', '2, 3, {1}', '2, 1, {1}'],
      ['premature retirement', '2, 3, {1}', '2, 3, {1, 2}'],
      ['stale callback', 'TRUE, RowAt(screen)', 'TRUE, [callback |-> 0, object |-> 2 * screen + 1]'],
      ['aliased props', 'TRUE, RowAt(screen)', 'TRUE, [callback |-> 2 * screen, object |-> 2 * screen]'],
      ['no init', '<<4>>, 8', '<<>>, 4'],
      ['no restart', '"one", 2, 1', '"one", 1, 1'],
      ['NaN republished', '"NaN", 1, 0', '"NaN", 1, 1'],
      ['signed zero', '"pos0", 1, 1', '"pos0", 1, 0'],
      ['eager deferred', '"urgent", 1, 2, 0, 1', '"urgent", 1, 2, 0, 2'],
    ]) {
      const fault = run(label, program.replace(before, after));
      const grade = consumerVerdict({
        pristine: pristine.result, pristineConfig: config,
        properties: [{name: 'Observations', statement: 'The isolated observations match each contract.'}],
        faults: {Observations: fault.result},
        witnesses: [{name: 'NeverObserved', run: witness.result}],
        modelFiles: [pristine.file], projection: 'every frame',
      });
      expect(grade.pass, label + ': ' + grade.expected).toBe(true);
      expect(grade.claim.assumptions).toEqual(['ActivityContract', 'MemoContract', 'TransitionsContract', 'UseReducerContract']);
      expect(grade.claim.caveats).not.toContain('boundary not audited');
      expect(grade.claim.notices).toEqual([expect.objectContaining({id: 'multiContractComposition'})]);
    }
  });
});
