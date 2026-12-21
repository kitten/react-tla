import {expect, test} from 'vitest';
import {join} from 'node:path';
import {readFileSync, writeFileSync} from 'node:fs';
import {captureReleaseTrace, replayStoreTrace, readConfig, mutantVerdict, consumerVerdict, withScratch, stageProfile, checkModule} from '@0no-co/react-tla';
import {correspondence, rememberReplay} from '../../src/checker/evidence.mjs';
import {consumerTable} from '../../scripts/data/consumer-table.mjs';

test('the skill uses the complete generated table', () => {
  expect(readFileSync(new URL('../../skills/react-tla/SKILL.md',import.meta.url),'utf8')).toContain(consumerTable());
});

test('correspondence is property specific even with a genuine capture and a cloned alternate', () => {
  const capture = captureReleaseTrace({
    artifact:'counter@1',
    component: R => String(R.useSyncExternalStore(() => () => {}, () => 1)),
    steps: s => s.input('read', () => s.drain()),
  });
  const replay = replayStoreTrace(capture);
  expect(replay.accepted, replay.reason).toBe(true);
  withScratch('correspondence-', dir => {
    const run = (name, gate, prop) => {
      const home = join(dir, name);
      const config = 'INIT Init\nNEXT Next\nINVARIANT ' + prop + '\nCHECK_DEADLOCK FALSE';
      const file = stageProfile(home, 'Gate', `---- MODULE Gate ----
VARIABLES ready, view
Init == ready = FALSE /\\ view = "fallback"
Next == \\/ /\\ ready' = TRUE /\\ UNCHANGED view
        \\/ /\\ ${gate} /\\ view' = "content" /\\ UNCHANGED ready
Safe == view = "content" => ready
NeverRevealed == view # "content"
====`, config);
      const result = checkModule('Gate.tla','Gate.cfg',home);
      return {file, result, config};
    };
    const pristine = run('normal','ready','Safe');
    const options = {pristine:pristine.result, modelFiles:[pristine.file], properties:['Safe'],
      faults:{Safe:run('fault','TRUE','Safe').result}, pristineConfig:pristine.config,
      witnesses:[run('witness','ready','NeverRevealed').result], projection:'every frame', replay,
      alternates:[{...pristine.result,config:pristine.config + '\n'}]};
    const grade = consumerVerdict(options);
    expect(grade.pass, grade.expected).toBe(true);
    expect(grade.claim.profiles).toBe(2);
    const {correspondence: report} = grade.claim;
    expect(report.distinctBounds).toBe(1);
    expect(report.warnings.join(' ')).toMatch(/Duplicate profile bounds.*Unmatched replay for Safe/);
    expect(report.replay).toMatchObject({properties:['StoreAgreement'], inputs:['read'], projection:'drained', artifact:'counter@1'});
    expect(report.replay.files.sources['StoreReplay.tla']).toHaveLength(64);
    const copy = consumerVerdict({...options, alternates:[{...pristine.result}]});
    expect(copy.claim.correspondence.warnings.join(' ')).toContain('Duplicate solver output in profiles 1 and 2');
    expect(copy.claim.correspondence.distinctBounds).toBe(1);
    const wrong = {model:'Gate', observer:'StoreReplay', property:'StoreAgreement', artifact:'counter@2', inputs:['write']};
    const different = consumerVerdict({...options, replayMapping:{Safe:wrong}});
    expect(different.claim.correspondence.warnings.join(' ')).toContain('projection, input schedule, artifact');
    const other = run('other','ready','NeverRevealed');
    const mislabeled = consumerVerdict({...options, pristine:other.result});
    expect(mislabeled.claim.correspondence.warnings).toContain('Unverified property Safe in profile 1');
    expect(mislabeled.claim.correspondence.files[0].properties).toEqual({NeverRevealed:'INVARIANT'});
    const originalRows = replay.rows;
    replay.rows = 1;
    const truncated = consumerVerdict(options);
    expect(truncated.pass).toBe(false);
    expect(truncated.expected).toContain('evidence changed');
    expect(truncated.claim.traceOrigin).toBe('none');
    expect(truncated.claim.correspondence.replay).toBeNull();
    replay.rows = originalRows;
    expect(consumerVerdict(options).pass).toBe(true);

    const original = pristine.result.output;
    pristine.result.seconds = 1;
    pristine.result.config = pristine.config;
    expect(consumerVerdict(options).pass).toBe(true);
    pristine.result.output = original + '\nCopied from another profile';
    const overwritten = consumerVerdict(options);
    expect(overwritten.pass).toBe(false);
    expect(overwritten.claim.correspondence.files[0]).toBeNull();
    pristine.result.output = original;
    expect(consumerVerdict(options).pass).toBe(true);
    const notice = {id:'permissiveReplayEnvironment', declared:false, contracts:[], reason:'loose'};
    expect(consumerVerdict({...options,replay:{accepted:false,notices:[notice]}}).claim.notices).toContainEqual(notice);
  });
});

import {groupEvidence} from '../../examples/group-evidence.mjs';

test('each public group identifies its observations, both profiles and transitive components', () => {
  const groups = groupEvidence();
  expect(new Set(groups.map(g => g.module)).size).toBe(6);
  for (const group of groups) {
    expect(group.scope).toBe('public');
    expect(group.premises.length).toBeGreaterThan(1);
    expect(group.components.length).toBeGreaterThan(0);
    expect(group.observerDigest).toHaveLength(64);
    expect(new Set(group.checks.map(c => c.files.bounds)).size).toBe(2);
    for (const check of group.checks) {
      expect(check.files.model).toBe(group.module);
      expect(Object.keys(check.projections).length).toBeGreaterThan(0);
      expect(check.run.distinct).toBeGreaterThan(1);
    }
  }
});

test('missing corruption evidence differs from a trace encoding collision', () => {
  const report = tampered => {
    const replay = rememberReplay({}, {rows:[], model:'Example', word:'0', properties:[], tampered});
    return correspondence({pristine:{}, alternates:[], replay}, [], 'drained', null).warnings;
  };
  expect(report()).toContain('No tampered word supplied');
  expect(report('0')).toContain('Tampered word encodes identically to the original');
  expect(report('1')).toEqual(['Unverified model files for profile 1']);
});

test('a stale file, a different configuration and an unverified replay remain distinct advisories', () => {
  withScratch('attribution-', dir => {
    const config = 'INIT Init\nNEXT Next\nINVARIANT Safe\nCHECK_DEADLOCK FALSE';
    const source = `---- MODULE Attribution ----
VARIABLE x
Init == x = TRUE
Next == x' = x
Safe == x
====`;
    const file = stageProfile(dir, 'Attribution', source, config);
    const pristine = checkModule('Attribution.tla', 'Attribution.cfg', dir);
    expect(pristine.status, pristine.output).toBe(0);
    const check = (modelFiles, cfg, replay) => correspondence(
      {pristine, alternates: [], modelFiles, replay}, ['Safe'], 'drained', null, cfg
    ).warnings;
    expect(check([file], config)).toEqual([]);
    const changed = stageProfile(join(dir, 'changed'), 'Attribution', source.replace("x' = x", "x' = TRUE"), config);
    expect(check([changed], config)).toEqual(['Audited module differs from checked model or could not be located']);
    expect(check([file], config.replace('FALSE', 'TRUE'))).toEqual(['Declared configuration differs from checked profile 1']);
    expect(check([file], config, {accepted: true})).toEqual([
      'Unverified replay manifest',
      'Unmatched replay for Safe (model, observer, property, projection, input schedule, artifact, revision)',
    ]);
  });
});

test('configuration selection ignores nested comments and separates adjacent directives', () => {
  const config = [
    'INIT Init NEXT Next (*',
    '  (* ignored *)',
    '  INVARIANT Disabled',
    '*) INVARIANTS Safe (* Disabled *) Other PROPERTY Live CHECK_DEADLOCK FALSE',
    'CONSTANT Name = "(* PROPERTY Hidden *)" \\* INVARIANT Disabled',
  ].join('\n');
  const { properties, rest } = readConfig(config);
  expect([...properties]).toEqual([['Safe', 'INVARIANT'], ['Other', 'INVARIANT'], ['Live', 'PROPERTY']]);
  expect(rest.map(line => line.trim())).toEqual([
    'INIT Init NEXT Next', 'CHECK_DEADLOCK FALSE', 'CONSTANT Name = "(* PROPERTY Hidden *)"',
  ]);
});

test('the checked config binds property selection even when callers supply different declarations', () => {
  withScratch('selection-', dir => {
    const run = (name, safe, selection) => {
      const home = join(dir, name);
      stageProfile(home, 'Selection', `---- MODULE Selection ----
CONSTANT N
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
Other == TRUE
Reach == x
====`, 'INIT Init NEXT Next CHECK_DEADLOCK FALSE CONSTANT N={1,2}' + selection);
      return checkModule('Selection.tla', 'Selection.cfg', home);
    };
    const pristine = run('pristine', 'TRUE', 'INVARIANT Safe');
    const unchecked = run('unchecked', 'x', '(*\nINVARIANT Safe\n*) INVARIANT Other');
    const fault = run('fault', 'x', 'INVARIANT Safe');
    const multi = run('multi', 'x', 'INVARIANT Safe Other');
    const adjacent = run('adjacent', 'x', 'INVARIANT Other INVARIANT Safe');
    const conflicting = run('conflicting', 'x', 'PROPERTY Safe INVARIANT Safe');
    const witness = run('witness', 'TRUE', 'INVARIANT Reach');
    const grade = extra => consumerVerdict({pristine, properties: ['Safe'], faults: [fault],
      witnesses: [witness], skipBoundaryAudit: true, ...extra});
    expect(grade({}).pass).toBe(true);
    expect(unchecked.status).toBe(0);
    expect(grade({pristine: unchecked}).expected).toContain('pristine checked config');
    expect(grade({pristine: unchecked, pristineConfig: 'INVARIANT Safe'}).pass).toBe(false);
    for (const separator of ['\r', '\u2028', '\u2029']) {
      const hidden = run('comment-' + separator.codePointAt(0), 'x',
        'INVARIANT Other \\* disabled' + separator + 'INVARIANT Safe');
      expect(hidden.status, hidden.output).toBe(0);
      expect(grade({pristine: hidden}).expected).toContain('pristine checked config');
    }
    expect(grade({alternates: [unchecked]}).expected).toContain('alternates[0] checked config');
    expect(multi.status).toBe(12);
    for (const invalid of [adjacent, conflicting]) {
      expect(invalid.status, invalid.output).toBe(12);
      expect(grade({faults: [invalid]}).expected).toContain('only Safe');
    }
    expect(grade({faults: [{...fault, config: 'PROPERTY Other INVARIANTS Other Safe'}]}).pass).toBe(false);
    const copied = {...multi, config: 'INVARIANTS Safe Other'};
    expect(grade({faults: [copied]}).pass).toBe(false);
    expect(grade({faults: [{...fault, config: 'INVARIANT Safe'}]}).pass).toBe(true);
    for (const faults of [[multi], [{run: multi}], {Safe: multi}]) {
      expect(grade({faults}).expected).toContain('only Safe');
    }
  });
});

test('mutant isolation requires a complete complement on the same mutant', () => {
  withScratch('isolation-', dir => {
    const run = (name, safe, selection) => {
      const home = join(dir, name);
      stageProfile(home, 'Isolation', `---- MODULE Isolation ----
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
Other == TRUE
Third == TRUE
====`, 'INIT Init NEXT Next ' + selection);
      return checkModule('Isolation.tla', 'Isolation.cfg', home);
    };
    const pristine = run('pristine', 'TRUE', 'INVARIANTS Safe Other Third');
    const target = run('target', 'x', 'INVARIANT Safe');
    const complement = run('remaining', 'x', 'INVARIANTS Third Other');
    const grade = (rest, fault = target) => mutantVerdict([pristine, fault, rest], 'Safe', 'INVARIANT');
    expect(grade(complement).pass).toBe(true);
    const initial = run('initial', '~x', 'INVARIANT Safe');
    const remaining = run('remaining-initial', '~x', 'INVARIANTS Third Other');
    expect(initial.output).toContain('Invariant Safe is violated by the initial state:');
    expect(grade(remaining, initial).pass).toBe(true);
    expect(grade(complement, initial).pass).toBe(false);
    expect(grade(remaining, {...initial, output: initial.output.replace('x = TRUE', '')}).pass).toBe(false);
    const copy = {...pristine, config: readConfig('INVARIANTS Safe Other Third')};
    const copiedGrade = config => mutantVerdict([copy, {...target, config: 'INVARIANT Safe'},
      {...complement, config}], 'Safe', 'INVARIANT');
    expect(copiedGrade('INVARIANT Other').pass).toBe(false);
    expect(copiedGrade('INVARIANTS Other Third').pass).toBe(true);
    expect(copy.config.properties.has('Safe')).toBe(true);
    expect(grade(complement, run('multi', 'x', 'INVARIANTS Safe Other')).pass).toBe(false);
    for (const rest of [
      run('none', 'x', ''),
      run('partial', 'x', 'INVARIANT Other'),
      run('section', 'x', 'INVARIANT Other PROPERTY Third'),
      run('clean', 'TRUE', 'INVARIANTS Other Third'),
      run('config', 'x', 'INVARIANTS Other Third CHECK_DEADLOCK FALSE'),
    ]) {
      expect(rest.status, rest.output).toBe(0);
      expect(grade(rest).pass).toBe(false);
    }
  });
});

test('spacing around constant assignments and sets cannot inflate the bound count', () => {
  withScratch('bounds-', dir => {
    const run = (name, binding, space = ' ') => {
      const home = join(dir, name);
      const config = 'INIT Init NEXT Next CONSTANT ' + binding + space + 'INVARIANT Safe';
      stageProfile(home, 'Bound', `---- MODULE Bound ----
CONSTANT N
VARIABLE x
Init == x = N
Next == x' = N
Safe == TRUE
====`, config);
      const result = checkModule('Bound.tla', 'Bound.cfg', home);
      expect(result.status, result.output).toBe(0);
      result.config = config;
      return result;
    };
    const pristine = run('first', 'N={"a b","c"}', '');
    const alternates = [run('same', 'N = { "a b", "c" }'), run('different', 'N={"a  b","c"}')];
    const report = correspondence({pristine, alternates}, ['Safe'], null, null, pristine.config);
    expect(report.distinctBounds).toBe(2);
    expect(report.warnings).toEqual(['Duplicate profile bounds 2 and 1']);
  });
});

test.each([
  ['"', 'Dependency'], ['(*', 'Dependency'], ['====', 'Dependency'],
  ['', '2Dep'], ['', 'Dependency', true], ['', '2Dep', true],
  ['', 'Dependency', true, 'K == TRUE '], ['', 'Dependency', true, '\f'],
  ['"', 'Dependency', true, '\\* "\n'], ['(*', 'Dependency', true, '\\* *)\n'],
])('preambles, nested modules and numeric prefixes cannot hide different mutant dependencies %#',
  (prefix, name, nested, before = '') => withScratch('imported-predicate-', dir => {
    const imports = nested
      ? before + '---- MODULE Inner ----\nI == TRUE\n====\nD == INSTANCE ' + name
      : 'EXTENDS ' + name;
    const predicate = nested ? 'D!Prop(x)' : 'Prop(x)';
    const model = prefix + '\n---- MODULE Probe ----\n' + imports + '\nVARIABLE x\n' +
      "Init == x = TRUE\nNext == x' = ~x\nSafe == " + predicate + '\nOther == ' + predicate + '\n====';
    const run = (body, properties) => {
      writeFileSync(join(dir, 'Probe.tla'), model);
      writeFileSync(join(dir, 'Probe.cfg'), 'INIT Init NEXT Next INVARIANTS ' + properties + '\n');
      writeFileSync(join(dir, name + '.tla'), '---- MODULE ' + name + ' ----\nProp(x) == ' + body + '\n====');
      return checkModule('Probe.tla', 'Probe.cfg', dir);
    };
    const pristine = run('TRUE', 'Safe Other');
    const target = run('x', 'Safe');
    const unrelated = run('TRUE', 'Other');
    expect([pristine.status, target.status, unrelated.status, run('x', 'Other').status]).toEqual([0, 12, 0, 12]);
    expect(mutantVerdict([pristine, target, unrelated], 'Safe', 'INVARIANT').pass).toBe(false);
  }));

test('a qualified invariant beginning with a directive remains in the checked selection', () =>
  withScratch('qualified-selection-', dir => {
    const run = (safe, prop, names) => {
      writeFileSync(join(dir, 'Other.tla'), '---- MODULE Other ----\nProp == ' + prop + '\n====');
      writeFileSync(join(dir, 'Probe.tla'), `---- MODULE Probe ----
VIEW == INSTANCE Other
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
Reach == x
====`);
      writeFileSync(join(dir, 'Probe.cfg'), 'INIT Init NEXT Next INVARIANTS ' + names);
      return checkModule('Probe.tla', 'Probe.cfg', dir);
    };
    const pristine = run('TRUE', 'TRUE', 'Safe');
    const witness = run('TRUE', 'TRUE', 'Reach');
    const grade = fault => consumerVerdict({pristine, properties: ['Safe'], faults: [fault],
      witnesses: [witness], skipBoundaryAudit: true});
    expect(grade(run('x', 'TRUE', 'Safe')).pass).toBe(true);
    const qualified = {
      pristine: run('TRUE', 'TRUE', 'VIEW!Prop'), witnesses: [witness],
      faults: [run('TRUE', 'FALSE', 'VIEW!Prop')], skipBoundaryAudit: true,
    };
    expect(consumerVerdict({...qualified, properties: ['VIEW!Prop']}).pass).toBe(true);
    for (const name of ['Prop', 'VIEW', 'VIEW!!Prop', '!Prop', 'VIEW!Prop!'])
      expect(consumerVerdict({...qualified, properties: [name]}).pass).toBe(false);
    expect(run('TRUE', 'FALSE', 'Safe VIEW!Prop').output).toContain('Invariant VIEW!Prop is violated');
    expect(grade(run('x', 'TRUE', 'Safe VIEW!Prop')).expected).toContain('only Safe');
  }));

test('a recorded consumer witness must reach a state on the pristine profile', () =>
  withScratch('witness-profile-', dir => {
    const run = (label, property, {name = 'Caller', limit = 1, safe = 'TRUE', helper = 'TRUE'} = {}) => {
      const home = join(dir, label);
      stageProfile(home, name, `---- MODULE ${name} ----
EXTENDS Helper
CONSTANT Limit
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
${property === 'Reach' ? 'Reach == x\n' : ''}====`,
      `INIT Init NEXT Next CONSTANT Limit = ${limit} INVARIANT ${property}`,
      {'Helper.tla': '---- MODULE Helper ----\nValid == ' + helper + '\n===='});
      return checkModule(name + '.tla', name + '.cfg', home);
    };
    const pristine = run('base', 'Safe');
    const fault = run('fault', 'Safe', {safe: 'x'});
    const grade = (...witnesses) => consumerVerdict({pristine, properties: ['Safe'], faults: [fault],
      witnesses, skipBoundaryAudit: true});
    const witness = run('same', 'Reach');
    expect(grade(witness).pass).toBe(true);
    for (const [label, edit] of Object.entries({
      other: {name: 'Independent'}, bound: {limit: 2}, dependency: {helper: 'FALSE'}, model: {safe: 'x'},
    })) {
      const different = run(label, 'Reach', edit);
      expect(different.status).toBe(12);
      expect(grade(different).expected).toContain('pristine model');
      expect(grade(different, witness).pass).toBe(true);
    }
  }));

test('an appended witness preserves the outer delimiter, epilogue and surrounding model', () =>
  withScratch('witness-footer-', dir => {
    const run = (label, property, {extra = '', tail = 'unchanged', safe = 'TRUE'} = {}) => {
      const home = join(dir, label);
      const source = `---- MODULE Caller ----
---- MODULE Inner ----
K == TRUE
====
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
${extra}  ====
\\* ${tail}
====`;
      stageProfile(home, 'Caller', source.replaceAll('\n', '\r\n'), 'INIT Init NEXT Next INVARIANT ' + property);
      return checkModule('Caller.tla', 'Caller.cfg', home);
    };
    const pristine = run('base', 'Safe');
    const fault = run('fault', 'Safe', {safe: 'x'});
    const grade = witness => {
      expect(witness.status, witness.output).toBe(12);
      return consumerVerdict({pristine, properties: ['Safe'], faults: [fault],
        witnesses: [witness], skipBoundaryAudit: true});
    };
    const extra = '  Reach == x \\* ====\n';
    expect(grade(run('reach', 'Reach', {extra})).pass).toBe(true);
    for (const [label, edit] of Object.entries({
      epilogue: {tail: 'changed'}, model: {safe: 'x'}, duplicate: {extra: 'More == TRUE\n' + extra},
    })) {
      expect(grade(run(label, 'Reach', {extra, ...edit})).expected).toContain('pristine model');
    }
  }));
