import { everystatePackage } from '../../src/checker/specs.mjs';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkModule } from '../../src/checker/checker.mjs';
import { withScratch } from '../../kit/host-replay.mjs';
import { describe, expect, test } from 'vitest';
import {
  assertProductionDigest, cachedFlightHash, harnessFlightRequire, openPinnedFlightNode, sha256, wireBundleHashes,
} from '../../src/flight/shared/node-artifacts.mjs';
import { finishSlices, profileCuts, rows, sliceEdges } from '../../src/flight/shared/production-replay.mjs';
import {
  assertListedViolation, checkBound, checkConformance, checkDemandTrace, checkedTraceOutput,
  checkReplayLog, checkVersion, everystateArgs, failureReport, headline, modelVerdict,
  mutantVerdict, namedViolation, pool, reportProfile, stageProfile, stateCounts, temporalCheck,
} from '../../src/checker/check-report.mjs';

const pass = [
  'Progress(113) at 2026-12-10 07:01:34: 1,151,088 states generated, 534,408 distinct states found, 0 states left on queue.',
  'Model checking completed. No error has been found.',
  '1151088 states generated, 534408 distinct states found, 0 states left on queue.',
].join('\n');

describe('verdicts', () => {
  test('a model passes only on exit 0 with the no-error line', () => {
    expect(modelVerdict({ status: 0, output: pass }).pass).toBe(true);
    expect(modelVerdict({ status: 0, output: 'Finished' }).pass).toBe(false);
    expect(modelVerdict({ status: 12, output: pass }).pass).toBe(false);
  });

  test('completion alone cannot certify an empty, incomplete or contradictory search', () => {
    for (const output of [
      pass.split('\n')[1],
      pass.replace('1151088 states generated, 534408', '0 states generated, 0'),
      pass.replace('1151088 states generated, 534408', '1 states generated, 2'),
      pass.replace('1151088 states generated, 534408', '1 states generated, 1'),
      pass.replace('1,151,088', '1,151,089'),
      pass.replace('534,408', '534,409'),
      pass + '\n3 states generated, 2 distinct states found, 1 states left on queue.',
      pass + '\nError: Another checker failed',
    ]) expect(modelVerdict({ status: 0, output }).pass).toBe(false);
    expect(modelVerdict({ status: 0, output: pass, signal: 'SIGTERM' }).pass).toBe(false);
  });

  test('initial and progress counts distinguish filtered states and a shrinking queue', () => {
    const output = [
      'Finished computing initial states: 6 states generated, with 3 of them distinct at time.',
      'Progress(1): 7 states generated (7 s/min), 3 distinct states found (3 ds/min), 2 states left on queue.',
      'Progress(1): 8 states generated, 3 distinct states found, 1 states left on queue.',
      'Model checking completed. No error has been found.',
      '9 states generated, 3 distinct states found, 0 states left on queue.',
    ].join('\n');
    expect(modelVerdict({status: 0, output}).pass).toBe(true);
    for (const bad of [
      output.replace('with 3', 'with 4'),
      output.replace('6 states generated, with 3 of them distinct', '4 distinct states generated'),
      output.replace('6 states', '10 states'),
      output.replace('8 states', '6 states'),
      output.replace('2 states left', '4 states left'),
    ]) expect(modelVerdict({status: 0, output: bad}).pass).toBe(false);
  });

  test('search depth requires new states outside the initial set', () => {
    const output = [
      'Finished computing initial states: 48 distinct states generated at time.',
      'Progress(23): 1,036 states generated, 1,036 distinct states found, 0 states left on queue.',
      'Model checking completed. No error has been found.',
      '1036 states generated, 1036 distinct states found, 0 states left on queue.',
      'The depth of the complete state graph search is 23.',
    ].join('\n');
    const passes = text => modelVerdict({ status: 0, output: text }).pass;
    expect(passes(output)).toBe(true);
    expect(passes(output.replace('48 distinct', '1014 distinct'))).toBe(true);
    for (const bad of [
      output.replace('48 distinct states generated', '51 states generated, with 48 of them distinct'),
      output.replace('1,036 distinct', '48 distinct'),
      output.replace('48 distinct', '1015 distinct'),
      output.replace('48 distinct', '1036 distinct'),
      output.replace('search is 23.', 'search is 1036.'),
      output.replace('Progress(23)', 'Progress(24)'),
      output.replace('0 states left', '1015 states left'),
      output.replace('Progress(23)', 'Progress(0)'),
      output.replace('Progress(23)', 'Progress(1)').replace('search is 23.', 'search is 1.'),
    ]) expect(passes(bad)).toBe(false);
  });

  test('the complete native temporal snapshot is the drained final graph', () => {
    const output = [
      'TLC2 Version 2.19 (everystate 0.4.13)',
      'Finished computing initial states: 48 distinct states generated at time.',
      'Progress(23): 1,036 states generated, 1,036 distinct states found, 0 states left on queue.',
      'Checking 3 branches of temporal properties for the complete state space with 3108 total distinct states at (t)',
      'Finished checking temporal properties in 00s',
      'Model checking completed. No error has been found.',
      '1036 states generated, 1036 distinct states found, 0 states left on queue.',
      'The depth of the complete state graph search is 23.',
      'Finished in 00s',
    ].join('\n');
    expect(modelVerdict({ status: 0, output }).pass).toBe(true);
    for (const bad of [
      output.replace('0 states left', '1 states left'),
      output.replaceAll('1,036', '1,035'),
      output.replace('Progress(23)', 'Progress(22)'),
      output.replace('search is 23.', 'search is 24.'),
    ]) expect(modelVerdict({ status: 0, output: bad }).pass).toBe(false);
  });

  test('a mutant passes only on a nonzero exit naming its property', () => {
    const output = [
      'Error: Invariant SafeWake is violated.', 'Error: The behavior up to this point is:',
      'State 1: <Initial predicate>', 'x = 0', 'State 2: <Advance>', 'x = 1',
      '9 states generated, 4 distinct states found, 0 states left on queue.', 'Finished in 00s',
    ].join('\n');
    for (const bad of [output.replace('State 2:', 'State 3:'), output.replace('x = 1', ''),
      output.replace('Finished in 00s', ''), 'Error: Invariant SafeWake is violated.\n9 states generated, 4 distinct states found']) {
      expect(mutantVerdict({ status: 12, output: bad }, 'SafeWake', 'INVARIANT').pass).toBe(false);
    }
    expect(mutantVerdict({ status: 12, output }, 'SafeWake', 'INVARIANT').pass).toBe(true);
    expect(mutantVerdict({ status: 12, output }, 'Safe', 'INVARIANT').pass).toBe(false);
    expect(mutantVerdict({ status: 0, output }, 'SafeWake', 'INVARIANT').pass).toBe(false);
    expect(mutantVerdict({ status: 12, output }, 'Other', 'INVARIANT').expected).toMatch(/Other/);
  });

  test('a recorded constraint can exclude the failing successor from the searched graph', () => {
    withScratch('filtered-target-', dir => {
      for (const [directive, target] of [['CONSTRAINT', 'x'], ['ACTION_CONSTRAINT', "x'"]]) {
        for (const [section, guard, next] of [
          ['INVARIANT', 'x < 5', "x' = (x+1)%6"],
          ['PROPERTY', "[][x' # 5]_x", "x' = (x+1)%6"],
          ['INVARIANT', 'x < 5', "x' \\in 0..6"],
        ]) {
          writeFileSync(join(dir, 'Filtered.tla'), [
            '---- MODULE Filtered ----', 'EXTENDS Naturals', 'VARIABLE x',
            'Init == x = 0', 'Next == ' + next, 'Spec == Init /\\ [][Next]_x',
            'Bound == ' + target + ' \\in 0..4', 'Guard == ' + guard, '====', '',
          ].join('\n'));
          const config = 'SPECIFICATION Spec\n' + section + ' Guard\n' + directive + ' Bound\n';
          writeFileSync(join(dir, 'Filtered.cfg'), config);
          const run = checkModule('Filtered.tla', 'Filtered.cfg', dir);
          expect(run.output).toContain('5 distinct states found');
          expect(run.output).toContain('x = 5');
          expect(mutantVerdict(run, 'Guard', section).pass, run.output).toBe(true);
          // Neither a copied result nor its own config annotation can
          // establish that the omitted successor was actually filtered.
          expect(mutantVerdict({ ...run, config }, 'Guard', section).pass).toBe(false);
        }
      }
    });
  });

  test('native safety diagnostics distinguish a closing action edge from a fresh invariant failure', () => {
    withScratch('return-edge-', dir => {
      const run = (next, section, property) => {
        writeFileSync(join(dir, 'Probe.tla'), [
          '---- MODULE Probe ----', 'EXTENDS Naturals', 'VARIABLE x',
          'Init == x = 0', 'Next == ' + next, 'Spec == Init /\\ [][Next]_x',
          'Guard == ' + property, '====', '',
        ].join('\n'));
        writeFileSync(join(dir, 'Probe.cfg'), 'SPECIFICATION Spec\n' + section + ' Guard\n');
        return checkModule('Probe.tla', 'Probe.cfg', dir);
      };
      const closing = run("x' = 1 - x", 'PROPERTY', '[][x = 0]_x');
      expect(closing.output).toContain('State 3:');
      expect(stateCounts(closing.output)).toEqual({ generated: 3, distinct: 2 });
      expect(mutantVerdict(closing, 'Guard', 'PROPERTY').pass).toBe(true);
      const changed = closing.output.replace(/(State 3:[^\n]*\n[^\n]*x = )0/, (_, prefix) => prefix + '2');
      expect(changed).toContain('x = 2');
      expect(mutantVerdict({ status: 13, output: changed }, 'Guard', 'PROPERTY').pass).toBe(false);
      // The final edge can also reach a different state still in the queue.
      const pending = run("x' \\in 1..4", 'PROPERTY', "[][x = 0 \\/ x' # 2]_x");
      expect(pending.output).toContain('5 distinct states found, 3 states left on queue.');
      expect(mutantVerdict(pending, 'Guard', 'PROPERTY').pass).toBe(true);
      const initial = run("x' = 1", 'INVARIANT', 'x = 1');
      const early = run("x' \\in 1..5", 'INVARIANT', 'x < 4');
      const grade = output => mutantVerdict({ status: 12, output }, 'Guard', 'INVARIANT').pass;
      expect(grade(initial.output)).toBe(true);
      expect(early.output).toContain('3 states left on queue.');
      expect(grade(early.output)).toBe(true);
      const counts = /\d+ states generated, .+$/m;
      for (const bad of [
        initial.output.replace('Finished in', 'State 2: <Next>\nx = 1\nFinished in'),
        early.output.replace('3 states left', '-1 states left'),
        early.output.replace('5 distinct', '1 distinct').replace('3 states left', '0 states left'),
        early.output.replace(/^State 2:.+$/m, 'State 2: Stuttering'),
        early.output.replace(counts, '').replace('Error: Invariant', early.output.match(counts)[0] + '\nError: Invariant'),
        early.output.replace('search is 2.', 'search is nonsense.'),
        early.output.replace(/^The depth.*$/m, ''),
      ]) expect(grade(bad)).toBe(false);
    });
  });

  test('an execution error or a different first violation cannot earn mutant credit', () => {
    const output = 'Error: Invariant Safe is violated.';
    for (const run of [
      { status: 75, output }, { status: null, output }, { status: 12, output, signal: 'SIGKILL' },
      { status: 12, output: 'Error: evaluation failed\n' + output },
      { status: 12, output: 'Error: Invariant Other is violated.\n' + output },
      { status: 12, output: 'Error: Invariant Safe!Child is violated.' },
      { status: 12, output: 'Error: Temporal property Safe was violated.' },
    ]) expect(mutantVerdict(run, 'Safe', 'INVARIANT').pass).toBe(false);
    expect(mutantVerdict({ status: 13, output }, 'Safe', 'PROPERTY').pass).toBe(false);
  });

  test('one-run failures require state evidence and respect the first indented diagnostic', () => {
    const target = 'Error: Temporal property Live was violated.';
    const check = output => mutantVerdict({ status: 13, output }, 'Live', 'PROPERTY').pass;
    const counts = '\n2 states generated, 1 distinct states found';
    expect(check(target)).toBe(false);
    expect(check(target + '\n0 states generated, 0 distinct states found')).toBe(false);
    expect(check(' Error: evaluation failed\n' + target + counts)).toBe(false);
    for (const error of ['Error:\tparse error', 'Error:prior failure', 'Error:']) {
      expect(check(error + '\n' + target + counts)).toBe(false);
      expect(check(target + '\n' + error + counts)).toBe(false);
    }
    expect(check(target + ' ignored' + counts)).toBe(false);
    expect(check(target + counts)).toBe(false);
    const initial = 'Error: Invariant Ready is violated by the initial state:';
    const grade = output => mutantVerdict({ status: 12, output }, 'Ready', 'INVARIANT').pass;
    expect(grade(initial)).toBe(false);
    expect(grade(initial + counts)).toBe(false);
    expect(grade(initial + '\nx = ')).toBe(false);
    expect(grade(initial + '\nError: Invariant Other is violated by the initial state:\nx = 1')).toBe(false);
    expect(grade('Error: Invariant Ready is violated.\nError: checker failed' + counts)).toBe(false);
    expect(grade(initial + '\nx = 1\nFinished in 00s')).toBe(true);
    expect(grade(initial + '\nx = 1\n\nx = 2\nFinished in 00s')).toBe(false);
    expect(grade(initial + '\nx = 1\nx = 2\nFinished in 00s')).toBe(false);
    expect(grade(initial + '\n/\\ x = 1\n/\\ y = 2\nFinished in 00s')).toBe(true);
  });

  test('native graph totals need a completed temporal phase and a plausible depth', () => {
    const log = [
      'TLC2 Version 2.19 (everystate 0.4.13)',
      'Implied-temporal checking--satisfiability problem has 2 branches.',
      'Checking 2 branches of temporal properties for the complete state space with 6 total distinct states at (time)',
      'Finished checking temporal properties in 00s at time',
      'Model checking completed. No error has been found.',
      '4 states generated, 3 distinct states found, 0 states left on queue.',
      'The depth of the complete state graph search is 2.', 'Finished in 00s',
    ];
    const valid = log.join('\n');
    const grade = output => modelVerdict({ status: 0, output }).pass;
    expect(grade(valid)).toBe(true);
    const partial = log[2].replace('complete', 'current');
    expect(grade(valid.replace(log[2], [partial.replace('with 6', 'with 2'), log[3], log[2]].join('\n')))).toBe(true);
    for (const bad of [
      valid.replace('with 6', 'with 2'), valid.replace('Checking 2', 'Checking 3'),
      valid.replace(log[3], 'Finished checking temporal properties in 5'),
      valid.replace(log[3], 'Finished checking temporal properties in 00s at '),
      valid.replace(log[2], [log[2].replace('with 6', 'with 2'), partial].join('\n')),
      valid.replace(log[2], [log[2], log[3], partial].join('\n')),
      valid + '\n' + partial, valid + '\n' + log[3],
      valid.replace('is 2.', 'is 4.'), valid.replace(log[3], ''), valid.replace(log[2], '').replace(log[3], ''),
      valid + '\nBack to state 1: <Advance>', valid + '\n/\\ host = <<>>',
    ]) expect(grade(bad)).toBe(false);
  });

  test('a temporal counterexample can end an incremental search with work queued', () => {
    const lines = [
      'Checking temporal properties for the current state space with 65536 total distinct states at (2026-12-21 03:34:44)',
      'Error: Temporal property Service was violated.',
      'Error: The following behavior constitutes a counter-example:',
      'State 1: <Initial predicate>', 'x = 0', 'State 2: Stuttering',
      'Finished checking temporal properties in 00s at 2026-12-21 03:34:44',
      '182319 states generated, 72566 distinct states found, 7030 states left on queue.', 'Finished in 00s',
    ];
    const grade = output => mutantVerdict({status: 13, output}, 'Service', 'PROPERTY').pass;
    const good = lines.join('\n');
    expect(grade(good)).toBe(true);
    const two = good.replace('Checking temporal', 'Checking 2 branches of temporal').replace('65536', '131072');
    expect(grade(two)).toBe(true);
    expect(grade('Implied-temporal checking--satisfiability problem has 3 branches.\n' + two)).toBe(false);
    const complete = two.replace('current', 'complete').replace('7030 states', '0 states');
    expect(temporalCheck.test(complete)).toBe(true);
    expect(grade(complete)).toBe(false);
    expect(grade(complete.replace('131072', '145132'))).toBe(true);
    for (const invalid of ['0 branches', '1 branches', '3 branches', '02 branches']) {
      expect(grade(two.replace('2 branches', invalid))).toBe(false);
    }
    for (const bad of [
      two.replace('131072', '200000'), two.replace('131072', '2'), two.replace('7030 states', '0 states'),
      two.replace(lines[6], 'Finished checking temporal properties in 5'),
      two.replace(lines[6], lines[6] + '\nFinished checking temporal properties'),
      two.replace(lines[5], lines[5] + '\n\nx = 1'), two.replace('x = 0', 'x = 0\n\nx = 0'),
    ]) expect(grade(bad)).toBe(false);
    const back = 'Back to state 1: <Advance>';
    expect(grade(good.replace(lines[5], back))).toBe(true);
    for (const bad of [
      good.replace(lines[5], '') + '\n' + back,
      good.replace(lines[5], '').replace(lines[7], back + '\n' + lines[7]),
      'State 1: <Initial predicate>\nx = 0\n' + good,
      good.replace(lines[5], 'State 2: malformed\nx = 1\n' + back),
    ]) expect(grade(bad)).toBe(false);
    for (const closure of ['', 'Back to state 2: <Advance>', 'Back to state 1: <Advance>\nState 2: Stuttering']) {
      expect(grade(good.replace(lines[5], closure))).toBe(false);
    }
    for (const bad of [good.replace('current', 'complete'), good.replace('65536', '99999'),
      good.replace(lines[6], ''), good.replace(lines[0], lines[0] + '\n' + lines[6])]) {
      expect(grade(bad)).toBe(false);
    }
  });

  test('a lasso can visit a common path once per fairness obligation', () => {
    withScratch('fan-', dir => {
      writeFileSync(join(dir, 'Fan.tla'), [
        '---- MODULE Fan ----', 'EXTENDS Naturals', 'VARIABLE x',
        "Next == IF x < 6 THEN x' = x + 1 ELSE IF x = 6 THEN x' \\in 7..10 ELSE x' = 0",
        'Spec == x = 0 /\\ [][Next]_x /\\ (\\A i \\in 7..10 : []<>(x = i))',
        'Live == <>(x = 11)', '====', '',
      ].join('\n'));
      writeFileSync(join(dir, 'Fan.cfg'), 'SPECIFICATION Spec\nPROPERTY Live\n');
      const run = checkModule('Fan.tla', 'Fan.cfg', dir);
      const { generated, distinct } = stateCounts(run.output);
      expect(distinct).toBe(11);
      expect(run.output.match(/^State \d+:/gm).length).toBeGreaterThan(generated);
      expect(mutantVerdict(run, 'Live', 'PROPERTY').pass).toBe(true);
    });
  });

  test('temporal loops can revisit a state but must fit in the checked graph', () => {
    const output = [
      'Checking temporal properties for the current state space with 2 total distinct states at (t)',
      'Error: Temporal property Service was violated.',
      'Error: The following behavior constitutes a counter-example:',
      'State 1: <Initial predicate>', '/\\ v = <<"a b",', '    1>>', '/\\ s = 1..2',
      'State 2: <Step>', '/\\ v = <<"a b", 2>>', '/\\ s = {1, 2}',
      'State 3: <Step>', '/\\ s = {1, 2}', '/\\ v = <<"a b", 1>>',
      'Back to state 2: <Step>', 'Finished checking temporal properties in 00s',
      '4 states generated, 3 distinct states found, 1 states left on queue.', 'Finished in 00s',
    ].join('\n');
    const grade = text => mutantVerdict({ status: 13, output: text }, 'Service', 'PROPERTY').pass;
    expect(grade(output)).toBe(true);
    expect(grade(output.replace('1..2', '{2, 1}'))).toBe(true);
    expect(grade(output.replace('1..2', '[a |-> 2, b |-> 1]').replaceAll('{1, 2}', '[b |-> 1, a |-> 2]'))).toBe(true);
    expect(grade(output.replace('    1>>', '    3>>'))).toBe(false);
    expect(grade(output.replace('"a b"', '"ab"'))).toBe(false);
  });

  test('an unnamed property violation counts only for a PROPERTY section', () => {
    const output = ['Error: Temporal properties were violated.',
      'Error: The following behavior constitutes a counter-example:', 'State 1: <Initial predicate>', 'x = 1',
      'State 2: Stuttering', '2 states generated, 1 distinct states found, 0 states left on queue.',
      'Finished in 00s'].join('\n');
    expect(mutantVerdict({ status: 13, output }, 'Live', 'PROPERTY').pass).toBe(true);
    expect(mutantVerdict({ status: 13, output }, 'Live', 'INVARIANT').pass).toBe(false);
  });
});

describe('caller-owned mutants', () => {
  const good = { status: 0, output: pass + '\nFinished in 00s' };
  const fault = {
    status: 12,
    output: [
      'Error: Invariant NotifyOK is violated.',
      'Error: The behavior up to this point is:',
      'State 1: <Initial predicate>', 'x = 0',
      'State 2: <Advance>', 'x = 1',
      '3 states generated, 3 distinct states found, 1 states left on queue.',
      'Finished in 00s',
    ].join('\n'),
  };
  const grade = runs => mutantVerdict(runs, 'NotifyOK', 'INVARIANT');

  test('a failing safety path needs one dequeued predecessor per edge', () => {
    const output = fault.output.replace('3 states generated', 'State 3: <Advance>\nx = 2\n3 states generated');
    const check = text => grade([good, { ...fault, output: text }, { ...good }]).pass;
    expect(check(output.replace('1 states left', '0 states left'))).toBe(true);
    expect(check(output)).toBe(false);
    expect(check(output.replace('1 states left', '2 states left'))).toBe(false);
    expect(check('Finished computing initial states: 2 distinct states generated at time.\n' + output.replace('1 states left', '0 states left'))).toBe(false);
  });

  test('requires a full pristine and complement pass around the named violation', () => {
    const full = fault.output.replace('x = 0', '/\\ x = 0\n/\\ y = 0').replace('x = 1', '/\\ x = 1\n/\\ y = 1');
    expect(grade([good, { ...fault, output: full }, { ...good }]).pass).toBe(true);
    for (const output of [full.replace('y = 1', 'z = 1'), full.replace('/\\ y = 1', ''),
      full.replace('y = 1', 'x = 1'), full.replace('<Initial predicate>', '<Next>'),
      full.replace('3 states generated, 3 distinct', '1 states generated, 1 distinct'),
      full.replace('Finished in', 'The depth of the complete state graph search is 3.\nFinished in')]) {
      expect(grade([good, { ...fault, output }, { ...good }]).pass).toBe(false);
    }
    expect(grade([good, fault, { ...good }]).pass).toBe(true);
    expect(grade([good, fault, good]).pass).toBe(false);
    for (const bad of [fault, { ...good, status: 1 }, { ...good, output: pass },
      { ...good, output: good.output.replaceAll('0 states left', '2 states left') }]) {
      expect(grade([bad, fault, good]).pass).toBe(false);
      expect(grade([good, fault, bad]).pass).toBe(false);
    }
    expect(grade([good, fault]).pass).toBe(false);
  });

  test('rejects wrong targets, incomplete output and execution errors separately from legacy grades', () => {
    for (const bad of [good, { ...fault, status: 151 }, { ...fault, status: null }, { ...fault, signal: 'SIGTERM' },
      { ...fault, output: fault.output.replace('NotifyOK', 'NotifyOK2') },
      { ...fault, output: fault.output.replace('State 1:', '') },
      { ...fault, output: fault.output + '\nError: Invariant ReadOK is violated.' }]) {
      expect(grade([good, bad, { ...good }]).pass).toBe(false);
    }
    const live = { status: 13, output: fault.output.replace('Invariant NotifyOK is', 'Temporal property Live was')
      .replace('The behavior up to this point is', 'The following behavior constitutes a counter-example')
      .replace('1 states left', '0 states left').replace('3 states generated', 'State 3: Stuttering\n3 states generated') };
    expect(mutantVerdict([good, live, { ...good }], 'Live', 'PROPERTY').pass).toBe(true);
    const unnamed = { ...live, output: live.output.replace('property Live was', 'properties were') };
    expect(mutantVerdict(unnamed, 'Live', 'PROPERTY').pass).toBe(true);
    expect(mutantVerdict({...unnamed, config: 'PROPERTY Other'}, 'Live', 'PROPERTY').pass).toBe(false);
    expect(mutantVerdict([good, unnamed, { ...good }], 'Live', 'PROPERTY').pass).toBe(false);
  });

  test('the guide isolates the notification fault and rejects a broken read on the same caller', () => {
    const guide = read(here, 'llp/0483-library-verification.guide.md');
    const script = guide.split("## Isolate a caller's mutant")[1].split("<<'JS'\n")[1].split('\nJS\n')[0];
    const run = input => spawnSync(process.execPath, ['--input-type=module'], {
      cwd: here, input, encoding: 'utf8', env: { ...process.env, TLA_CHECKER: '' },
    });
    const result = run(script);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.match(/^\d+ TLC2/gm)).toEqual(['0 TLC2', '12 TLC2', '0 TLC2']);
    expect(result.stdout).toContain('Invariant NotifyOK is violated.');
    const both = run(script.replace('step.replace(find', `step.replace('returned |-> a', 'returned |-> "on"').replace(find`));
    expect(both.status).toBe(1);
    expect(both.stdout).toContain('Invariant ReadOK is violated.');
    expect(both.stderr).toContain('all remaining properties to pass');
  });
});

function rewriteTrial(change = script => script) {
  const guide = read(here, 'llp/0483-library-verification.guide.md');
  const script = guide.split('## Check a bounded rewrite\n')[1].split("<<'JS'\n")[1].split('\nJS\n')[0];
  return spawnSync(process.execPath, ['--input-type=module'], {
    cwd: here, input: change(script), encoding: 'utf8',
    env: { ...process.env, TLA_CHECKER: '', REACT_TLA_ENGINE: 'everystate' },
  });
}

test('the rewrite guide checks both inclusions, the independent step and fair completion', () => {
  const { status, stderr, stdout } = rewriteTrial();
  expect(status, stderr).toBe(0);
  expect([...stdout.matchAll(/^(\w+ [\w,]+ \d+) TLC2/gm)].map(m => m[1])).toEqual([
    'none Related,Forward,Backward,Refines,FixtureDrains 0',
    'omit Forward 12', 'omit Related,Backward,Refines,FixtureDrains 0',
    'extra Backward 12', 'extra Refines 13', 'extra Related,Forward,FixtureDrains 0',
    'cache Related 12', 'cache Forward,Backward,Refines,FixtureDrains 0',
    'wrong Refines 13', 'wrong Related,Forward,Backward,FixtureDrains 0',
    'read Refines 13', 'read Related,Forward,Backward,FixtureDrains 0',
    'stall FixtureDrains 13', 'stall Related,Forward,Backward,Refines 0',
  ]);
  expect(stdout.match(/^Error: Action property Refines is violated\.$/gm)).toHaveLength(3);
  expect(stdout.match(/^Error: Temporal property FixtureDrains was violated\.$/gm)).toHaveLength(1);
}, 20000);

test('a rewrite cannot substitute a post-step snapshot or omit the service premise', () => {
  const after = rewriteTrial(s => s.replace('Store!Request(saved,', "Store!Request(saved',"));
  expect(after.status).toBe(1);
  expect(after.stdout).toContain('Action property Refines is violated.');
  const unfair = rewriteTrial(s => s.replace(' /\\ WF_vars(Next)', ''));
  expect(unfair.status).toBe(1);
  expect(unfair.stdout).toContain('Temporal property FixtureDrains was violated.');
}, 20000);


describe('output', () => {
  test('state counts come from the last counts line', () => {
    expect(stateCounts(pass)).toEqual({ generated: 1151088, distinct: 534408 });
    expect(stateCounts(pass.split('\n')[0])).toEqual({ generated: 1151088, distinct: 534408 });
    expect(stateCounts(pass + '\nvalue = "9 states generated, 4 distinct states found"'))
      .toEqual({ generated: 1151088, distinct: 534408 });
    expect(stateCounts('Progress(3): 1,234 states generated, 56 distinct states found')).toEqual({ generated: 1234, distinct: 56 });
    expect(stateCounts('Parse error')).toEqual({});
  });

  test('the headline is the first error line', () => {
    expect(headline('a\nError: Invariant X is violated.\nError: second')).toBe('Error: Invariant X is violated.');
    expect(headline('a\nlast\n\n')).toBe('last');
    expect(headline('')).toBe('(no output)');
  });

  test('a failure report states the expectation, the result, a rerun command and the output', () => {
    const report = failureReport({ label: 'm against M', key: 'l4/x.mutants.mjs:m', expected: 'a violation of P' },
      { status: 0, output: pass, seconds: 2 });
    expect(report.split('\n').slice(0, 5)).toEqual([
      'FAIL m against M',
      '  key: l4/x.mutants.mjs:m',
      '  expected: a violation of P',
      '  got: exit 0, 1151088 generated, 534408 distinct, 2.0s; 1151088 states generated, 534408 distinct states found, 0 states left on queue.',
      "  rerun: node src/cli/model-check.mjs --only 'l4/x.mutants.mjs:m' --timings",
    ]);
    expect(report).toContain('No error has been found');
  });

  test('a checker that cannot start is reported with its error', () => {
    const report = failureReport({ label: 'M', key: 'M.cfg', expected: 'x' }, { error: new Error('spawn ENOENT') });
    expect(report).toContain('got: exit -; Error: spawn ENOENT');
  });
});

describe('pool', () => {
  test('reports each item as it finishes and keeps going after a throw', async () => {
    const gates = new Map();
    const events = [];
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    const run = pool(['slow', 'bad', 'fast'], 2, async (name) => {
      if (name === 'bad') throw new Error('boom');
      await new Promise((resolve) => gates.set(name, resolve));
      return { name };
    }, (name, result) => events.push(result.error?.message ?? result.name));
    await tick();
    expect(events).toEqual(['boom']);
    gates.get('fast')();
    await tick();
    expect(events).toEqual(['boom', 'fast']);
    gates.get('slow')();
    await run;
    expect(events).toEqual(['boom', 'fast', 'slow']);
  });
});

const here = fileURLToPath(new URL('../../', import.meta.url));
const read = (dir, file) => readFileSync(join(dir, file), 'utf8');

test('shell profiles retain the checker status and require the named violation', () => {
  const run = (property, status) => withScratch('flight-profile-', cwd => {
    const result = spawnSync('sh', ['-ec', `
      . "$1"
      engine_check() {
        printf '<%s>\\n' "$@" > args
        echo "Error: Invariant $property is violated." >&2
        return "$code"
      }
      property=$2 code=$3
      check_flight_model control Example FIFO
    `, 'sh', join(here, 'conformance/flight/shell/model-check.sh'), property, String(status)], { cwd, encoding: 'utf8' });
    expect(read(cwd, 'args')).toBe('<4>\n<control.cfg>\n<Example.tla>\n');
    expect(read(cwd, 'control.exit')).toBe(status + '\n');
    expect(read(cwd, 'control.log')).toBe('Error: Invariant ' + property + ' is violated.\n');
    return [result.status, result.signal, result.stdout, result.stderr];
  });
  expect(run('FIFO', 12)).toEqual([0, null, 'control: FIFO Error: Invariant FIFO is violated. \n', '']);
  expect(run('Other', 12)).toEqual([1, null, '', '']);
  expect(run('FIFO', 0)).toEqual([1, null, '', '']);
});

test('one-worker profiles keep the exit policy and drain guard', () => {
  const run = (code, expected, policy, message, negative = '') => withScratch('flight-one-', cwd => {
    const result = spawnSync('sh', ['-ec', `
      . "$1/scripts/model/controls/model-engine.sh"
      engine_check() { echo "$*" > args; echo "$message" >&2; return "$code"; }
      engine_profile cut input.cfg Example "$2" 'Invariant FIFO is violated' "$3" "$4"
    `, 'sh', here, expected, policy, negative], {
      cwd, encoding: 'utf8', env: { ...process.env, REACT_TLA_ENGINE: 'everystate', code: String(code), message },
    });
    expect(read(cwd, 'args')).toBe('1 input.cfg Example\n');
    expect(read(cwd, 'cut.log')).toBe(message + '\n');
    if (policy) expect(read(cwd, 'cut.exit')).toBe(code + '\n');
    else expect(readdirSync(cwd)).not.toContain('cut.exit');
    return [result.status, result.stdout, result.stderr];
  });
  const complete = 'Model checking completed. No error has been found';
  const violation = 'Invariant FIFO is violated';
  expect(run(0, 'pass', '', complete)).toEqual([0, '', '']);
  expect(run(0, 'pass', 'drained', complete)).toEqual([1, '', '']);
  expect(run(0, 'pass', 'drained', pass)).toEqual([0, '', '']);
  expect(run(9, 'FIFO', 'exit', violation)).toEqual([0, '', '']);
  expect(run(9, 'FIFO', 'drained', violation, '12')).toEqual([1, '', '']);
  expect(run(12, 'FIFO', 'drained', violation, '12')).toEqual([0, '', '']);
  expect(run(12, 'FIFO', 'drained', 'Invariant Other is violated', '12')).toEqual([1, '', '']);
});

test('offline render cases check lock, banner and exit 12 before accepting a witness', () => {
  const run = (name, lock, version, code) => withScratch('flight-render-', cwd => {
    mkdirSync(join(cwd, 'node_modules/.bin'), { recursive: true });
    writeFileSync(join(cwd, 'node_modules/.bin/everystate'), `#!/bin/sh
      if [ "$1" = -h ]; then echo "everystate $version test"; exit; fi
      echo 'Invariant ExcludeMixed is violated' >&2
      exit "$code"
    `, { mode: 0o755 });
    writeFileSync(join(cwd, 'pnpm-lock.yaml'), lock);
    const result = spawnSync('sh', ['-ec', `
      flight_root=$1
      . "$1/conformance/flight/shell/model-check.sh"
      flight_render_setup . report "$2"
      flight_render_violation "$report" "$report/probe.log" ExcludeMixed -workers 1 Example
    `, 'sh', here, name], { cwd, encoding: 'utf8', env: { ...process.env, version, code: String(code) } });
    return [result.status, result.stdout.trim(), result.stderr.trim(), readdirSync(cwd).includes('report')];
  });
  const lock = read(here, 'pnpm-lock.yaml');
  const warning = 'expected everystate 0.4.13';
  expect(run('', 'different', '0.4.13', 12)).toEqual([1, expect.any(String), expect.any(String), false]);
  expect(run('', lock, '0.4.6', 12)).toEqual([2, '', '', false]);
  expect(run(warning, lock, '0.4.6', 12)).toEqual([2, '', warning, false]);
  expect(run('', lock, '0.4.13', 1)).toEqual([1, '', '', true]);
  expect(run('', lock, '0.4.13', 12)).toEqual([0, 'Invariant ExcludeMixed is violated', '', true]);
});

test('Flight config staging distinguishes plural properties from either spelling', () => {
  withScratch('flight-config-', cwd => {
    const input = 'SPECIFICATION Spec\nN = 1\nINVARIANTS A B\nPROPERTY X\nPROPERTIES X Y\n';
    writeFileSync(join(cwd, 'base.cfg'), input);
    const result = spawnSync('sh', ['-ec', `
      . "$1"
      flight_config PROPERTIES one base Fair 's/N = 1/N = 2/' 'INVARIANT C' 'PROPERTY Z'
      flight_config PROPERT two base Fair 's/N = 1/N = 2/' 'INVARIANT C'
    `, 'sh', join(here, 'conformance/flight/shell/model-check.sh')], { cwd });
    expect(result.status).toBe(0);
    expect(read(cwd, 'base.cfg')).toBe(input);
    expect(read(cwd, 'one.cfg')).toBe('SPECIFICATION Fair\nN = 2\nPROPERTY X\nINVARIANT C\nPROPERTY Z\n');
    expect(read(cwd, 'two.cfg')).toBe('SPECIFICATION Fair\nN = 2\nINVARIANT C\n');
  });
});

test('Flight coverage records the supplied workers, config and module in order', () => {
  withScratch('flight-coverage-', cwd => {
    const result = spawnSync('sh', ['-ec', `
      . "$1/scripts/model/controls/model-engine.sh"
      . "$1/conformance/flight/shell/model-check.sh"
      checker() { echo "$*"; echo diagnostic >&2; return 9; }
      engine_bin=checker
      flight_record sample engine_coverage auto input.cfg Example.tla
    `, 'sh', here], { cwd, env: { ...process.env, REACT_TLA_ENGINE: 'everystate' } });
    expect(result.status).toBe(0);
    expect(read(cwd, 'sample.exit')).toBe('9\n');
    expect(read(cwd, 'sample.log')).toBe('-workers auto -coverage 1 -config input.cfg Example.tla\ndiagnostic\n');
  });
});

function intercepted(script, args, result) {
  const program = `
    import child from 'node:child_process';
    import { syncBuiltinESMExports } from 'node:module';
    child.spawnSync = (command, argv, { timeout, stdio, env }) => {
      console.log(JSON.stringify({command, argv, timeout, stdio, mode: env?.NODE_ENV}));
      return ${JSON.stringify(result)};
    };
    syncBuiltinESMExports();
    await import((await import('node:url')).pathToFileURL(process.argv[1]));
  `;
  const { status, signal, stdout, stderr } = spawnSync(process.execPath,
    ['--input-type=module', '-e', program, join(here, script), ...args], { encoding: 'utf8' });
  expect(signal).toBeNull();
  return { status, calls: stdout ? stdout.trim().split('\n').map(line => JSON.parse(line)) : [], stderr };
}

test.each([
  ['plain-text', 'inline-root', 'FlightPlainText', 30000],
  ['inline-tokens', 'nil', 'FlightInlineTokens', 20000],
])('%s checks the first profile offline and rejects incomplete output', (id, label, model, timeout) => {
  withScratch('flight-node-', dir => {
    const script = 'conformance/flight/cases/text/' + id + '.mjs';
    const report = join(dir, 'report');
    const stdout = 'everystate 0.4.13\nModel checking completed. No error has been found.\n';
    const stderr = '42 states generated, 21 distinct states found, ';
    const run = intercepted(script, [report], { status: 0, stdout, stderr });
    expect(run.calls).toStrictEqual([{ command: 'pnpm', timeout, argv: ['--config.verify-deps-before-run=false',
      '--offline', 'exec', 'everystate', '-workers', '1', join(report, label, model + '.tla')] }]);
    expect(read(report, label + '/check.log')).toBe(stdout + stderr);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('AssertionError');
    const failed = intercepted(script, [join(dir, 'timeout')],
      { status: null, error: { message: 'checker timeout', code: 'ETIMEDOUT' } });
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain('checker timeout');
  });
});

test('Flight coverage preserves the worker, config and action-property dialect', () => {
  expect(everystateArgs('Model.tla', { workers: 'auto', coverage: true, config: 'check.cfg' }))
    .toEqual(['-workers', 'auto', '-coverage', '1', '-config', 'check.cfg', 'Model.tla']);
  const action = 'Error: Action property Reads is violated';
  expect(action).not.toMatch(namedViolation('Reads'));
  expect(action).toMatch(namedViolation('Reads', 'Invariant|Temporal property|Action property'));
  expect('Error: Assumption Reads is violated').not.toMatch(namedViolation('Reads'));
  expect('Error: Invariant ReadsNext is violated').not.toMatch(namedViolation('Reads'));
});

test('Flight batches require the requested violation and a matching exit', () => {
  const log = 'Error: Temporal properties Early, Late and Missing were violated.';
  assertListedViolation(13, log, 'Late', 'batch');
  expect(() => assertListedViolation(12, log, 'Late', 'batch')).toThrow('batch');
  expect(() => assertListedViolation(13, 'Error: Invariant Late is violated.', 'Late', 'batch')).toThrow('batch');
  expect(() => assertListedViolation(13, 'Error: unrelated\n' + log, 'Late', 'batch')).toThrow('batch');
  expect(() => assertListedViolation(13, log, 'Miss', 'batch')).toThrow('batch');
  expect(() => assertListedViolation(1, log, 'Late', 'batch')).toThrow('batch');
});

test('Flight profiles retain partial output on failure and enforce positive action counts', () => {
  withScratch('flight-coverage-', dir => {
    const stdout = 'everystate 0.4.13\n' + pass + '\n<Read line 5>: 0:2';
    const check = result => reportProfile(dir, result, 'case', 0, undefined, { actions: ['Read'] });
    expect(() => check({ stdout, status: 0 })).toThrow(/Read/);
    expect(() => check({ stdout, status: null, signal: 'SIGKILL' })).toThrow(dir);
    expect(() => check({ stdout, stderr: 'partial', error: new Error('ENOBUFS') })).toThrow(/ENOBUFS/);
    expect(read(dir, 'check.log')).toBe(stdout + 'partial');
  });
});

test('standalone Flight runners reject secondary violations and empty searches', () => {
  withScratch('flight-diagnostics-', dir => {
    const run = (status, message) => ({ status, stdout: 'everystate 0.4.13\n' + message });
    const mixed = run(12, 'Error: Invariant Other is violated.\nError: Invariant Reads is violated.');
    const value = run(12, 'Error: Invariant Other is violated.\nx = "Invariant Reads is violated"');
    const initial = 'Error: Invariant Reads is violated by the initial state:\nx = 0\nFinished in 00s';
    reportProfile(dir, run(12, initial), 'case', 12, 'Reads');
    checkBound(dir, run(12, initial), 'Reads', {});
    for (const result of [mixed, value, run(12, 'Error: Invariant Reads is violated.'),
      run(12, initial + '\nError: checker failed')]) {
      expect(() => reportProfile(dir, result, 'case', 12, 'Reads')).toThrow();
      expect(() => checkBound(dir, result, 'Reads', {})).toThrow();
    }
    expect(() => reportProfile(dir, run(13, 'Error: Invariant Reads is violated.'), 'case', 13, 'Reads')).toThrow();
    expect(() => reportProfile(dir, run(0, pass.replace('534408 distinct', '0 distinct')), 'case', 0)).toThrow();
  });
});

test('Flight iterable bounds require the Error prefix and distinguish safety from progress', () => {
  withScratch('flight-bound-', dir => {
    const check = (status, message) => checkBound(dir, { status, stdout: 'everystate 0.4.13\n' + message },
      'Completes', { iterable: true });
    expect(() => check(12, 'Error: Temporal property Completes was violated')).toThrow();
    expect(() => check(13, 'Temporal property Completes was violated')).toThrow();
    expect(() => check(13, 'Error: Invariant Completes is violated')).toThrow();
  });
});

test('Flight harnesses resolve pinned React from the caller checkout by default', () => {
  withScratch('flight-harness-react-', dir => {
    const caller = pathToFileURL(join(dir, 'checkout/harness/flight/replay.mjs'));
    const makeReact = path => {
      const pkg = join(dir, path, 'node_modules/react');
      mkdirSync(pkg, { recursive: true });
      writeFileSync(join(pkg, 'package.json'), '{"name":"react","main":"index.js"}');
      writeFileSync(join(pkg, 'index.js'), '');
      return realpathSync(pkg);
    };
    const pinned = makeReact('checkout/.react/source/build');
    const release = makeReact('checkout/harness');
    const external = makeReact('external-artifacts/source/build');
    const pinEntry = join(external, 'package.json');

    expect(harnessFlightRequire('pin', caller).resolve('react')).toBe(join(pinned, 'index.js'));
    expect(harnessFlightRequire('pin', caller, pinEntry).resolve('react')).toBe(join(external, 'index.js'));
    expect(harnessFlightRequire('release', caller, pinEntry).resolve('react')).toBe(join(release, 'index.js'));
  });
});

test('Flight checks the first stale stamp in the requested provenance order', () => {
  withScratch('flight-stamps-', dir => {
    const pin = read(here, 'react.sha').trim();
    writeFileSync(join(dir, 'built.sha'), 'old-build');
    writeFileSync(join(dir, 'flight.sha'), 'old-flight');
    const stale = (actual, stamps) => expect(() => openPinnedFlightNode(dir, { stamps }))
      .toThrow(expect.objectContaining({ actual, expected: pin }));
    stale('old-build');
    stale('old-flight', ['flight.sha', 'built.sha']);
    writeFileSync(join(dir, 'built.sha'), pin + '\n');
    stale('old-flight');
  });
});

test('Flight stops at the first missing stamp, including with a lazy stamp list', () => {
  withScratch('flight-missing-', dir => {
    function* files() {
      yield 'flight.sha';
      throw new Error('read past first failure');
    }
    expect(() => openPinnedFlightNode(dir, { stamps: files() }))
      .toThrow(expect.objectContaining({ code: 'ENOENT', path: join(dir, 'flight.sha') }));
  });
});

test('Flight distinguishes first cached match from a unique root-bound production digest', () => {
  withScratch('flight-digest-', dir => {
    const root = join(dir, 'build') + '/';
    const file = root + 'cjs/react.production.js';
    const other = join(dir, 'build-extra/cjs/react.production.js');
    const hash = sha256('original');
    mkdirSync(root + 'cjs', { recursive: true });
    writeFileSync(file, 'original');
    const load = { cache: { [file]: {} }, resolve: () => file };
    const check = () => assertProductionDigest(load, root, 'react', hash);
    check();
    writeFileSync(file, 'tampered');
    expect(check).toThrow(expect.objectContaining({ actual: sha256('tampered'), expected: hash }));
    expect(() => assertProductionDigest(load, root, 'react/index', hash)).toThrow('react/index');
    load.cache[other] = {};
    expect(cachedFlightHash(load, '/react.production.js', 'react'))
      .toEqual({ name: 'react', sha256: sha256('tampered') });
    expect(check).toThrow(expect.objectContaining({ actual: 2, expected: 1 }));
    delete load.cache[file];
    mkdirSync(join(dir, 'build-extra/cjs'), { recursive: true });
    writeFileSync(other, 'original');
    expect(check).toThrow(expect.objectContaining({ code: 'ERR_ASSERTION', message: other }));
    delete load.cache[other];
    expect(check).toThrow(expect.objectContaining({ actual: 0, expected: 1 }));
  });
});

test('Flight wire hashes retain duplicate filenames and observe later cache entries', () => {
  withScratch('flight-wire-hashes-', dir => {
    const load = { cache: {} };
    const file = 'react/index.js';
    const add = label => {
      const path = join(dir, label, 'node_modules');
      mkdirSync(join(path, 'react'), { recursive: true });
      writeFileSync(join(path, file), label);
      load.cache[join(path, file)] = {};
      return { file, sha256: sha256(label) };
    };
    const a = add('first');
    expect(wireBundleHashes(load)).toEqual([a]);
    const b = add('second');
    expect(wireBundleHashes(load)).toEqual([a, b]);
    expect(wireBundleHashes(load, (x, y) => x.sha256.localeCompare(y.sha256))).toEqual([b, a]);
  });
});

test('Flight projects complete rows at each cut, including delimiters inside binary data', () => {
  const binary = Buffer.from('a:o3,\n:x');
  const line = Buffer.from('0:"ok"\n');
  const word = Buffer.concat([binary, line]);
  const expected = [
    { id: 10, binary: true, bytes: binary, payload: Buffer.from('\n:x') },
    { id: 0, binary: false, bytes: line, payload: '"ok"' },
  ];
  for (let end = 0; end <= word.length; end++) {
    const count = end < binary.length ? 0 : end < word.length ? 1 : 2;
    expect(rows(word.subarray(0, end))).toStrictEqual(expected.slice(0, count));
  }
});

test('suite and Flight dispatch preserve child signals and stop at the failed step', () => {
  const killed = { status: null, signal: 'SIGTERM' };
  const models = ['SelectorStore', 'SelectorStore.alt', 'SelectorStoreCaller',
    'CacheRouter', 'CacheRouter.alt', 'CacheRouterCaller'];
  const call = { command: process.execPath, stdio: 'inherit' };
  expect(intercepted('scripts/check/run.mjs', ['libraries'], killed)).toStrictEqual({
    status: 143, stderr: '', calls: [{ ...call, argv: ['src/cli/model-check.mjs', ...models.flatMap(m => ['--only', m])] }],
  });
  const args = ['pin', 'checkout', 'date'];
  const argv = ['--conditions=react-server', join(here, 'conformance/flight/cases/replies/reply-values.mjs'), ...args];
  expect(intercepted('conformance/flight/run.mjs', ['reply-values', '--mode', 'production', '--', ...args], killed))
    .toStrictEqual({ status: 143, stderr: '', calls: [{ ...call, mode: 'production', argv }] });
});

function partialBuild(cwd, target, node) {
  mkdirSync(join(cwd, 'scripts/build/targets'), { recursive: true });
  for (const file of ['scripts/build/run.sh', `scripts/build/targets/${target}.sh`]) copyFileSync(join(here, file), join(cwd, file));
  const state = join(cwd, '.react');
  mkdirSync(join(state, 'source'), { recursive: true });
  for (const file of ['react.sha', '.react/built.sha', `.react/${target}.sha`]) writeFileSync(join(cwd, file), 'pin\n');
  const result = spawnSync('sh', ['-ec', `
    export RELEASE_CHANNEL=caller
    git() { case "$1" in rev-parse) echo pin ;; diff) : ;; *) exit 99 ;; esac; }
    node() { ${node}; }
    . "$0"
  `, join(cwd, 'scripts/build/run.sh'), target], { cwd, encoding: 'utf8' });
  return { state, result };
}

test('partial Fabric build invalidates its stamp and releases the lock and backup', () => {
  withScratch('build-failure-', cwd => {
    const { state, result } = partialBuild(cwd, 'fabric',
      'test "$RELEASE_CHANNEL" = caller; echo "$*"; test "$2" = react-native-renderer/fabric || return 7');
    expect([result.status, result.signal, result.stderr]).toEqual([7, null, '']);
    expect(result.stdout).toBe(
      'scripts/rollup/build.js react-native-renderer/fabric --type=RN_OSS_DEV,RN_OSS_PROD --unsafe-partial\n' +
      'scripts/rollup/build.js react/jsx-runtime,react/jsx-dev-runtime,react/compiler-runtime --type=NODE_DEV,NODE_PROD --unsafe-partial\n');
    expect(readdirSync(state).sort()).toEqual(['built.sha', 'source']);
    expect(read(state, 'built.sha')).toBe('pin\n');
  });
});

test('Fizz builds its instrumented host without a stamp, then restores and stamps it', () => {
  withScratch('build-fizz-', cwd => {
    const host = 'packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js';
    const file = join(cwd, '.react/source', host);
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, 'clean');
    const { state, result } = partialBuild(cwd, 'fizz', `case "$1" in
      */tree/l4/fizz/instrument.mjs) echo probe > "$2";;
      *) test ! -e ../fizz.sha; test "$(cat ${host})" = probe; echo "$RELEASE_CHANNEL $*";;
    esac`);
    expect([result.status, result.stderr, result.stdout]).toEqual([0, '',
      'experimental scripts/rollup/build.js react-dom-server.node --type=NODE_DEV,NODE_PROD --unsafe-partial\n']);
    expect(readFileSync(file, 'utf8')).toBe('clean');
    expect(read(state, 'fizz.sha')).toBe('pin\n');
  });
});

test('Flight replay requires the named violation and saves the log before grading', () => {
  withScratch('replay-log-', dir => {
    const reject = (status, output) => checkReplayLog(dir, 'trial', { status, output }, true, [1]);
    const violation = 'Error: Invariant Replay is violated.';
    const initial = 'Error: Invariant Replay is violated by the initial state:';
    reject(12, initial + '\nx = 0\nFinished in 00s');
    expect(() => reject(12, violation)).toThrow();
    expect(() => reject(12, initial)).toThrow();
    expect(() => reject(12, initial + '\nx = 0\nError: other\nFinished in 00s')).toThrow();
    expect(() => reject(13, violation)).toThrow();
    expect(() => reject(12, 'Error: Invariant Other is violated by the initial state:\nx = "Invariant Replay is violated"')).toThrow();
    expect(() => reject(12, 'Error: unrelated\n' + violation)).toThrow();
    expect(() => reject(0, violation)).toThrow();
    expect(() => reject(12, 'Invariant Other is violated')).toThrow();
    expect(read(dir, 'trial.log')).toBe('Invariant Other is violated');
    expect(() => checkReplayLog(dir, 'trial', { status: 0, output: '' }, false, [1])).toThrow();
  });
});

test('conformance binds the verdict to every observation and the checked module', () => {
  withScratch('conform-', dir => {
    const trace = [{state: {x: 0}}, {action: 'Tick'}];
    writeFileSync(join(dir, 'word'), JSON.stringify(trace));
    const run = (status, output, supplied = trace) => checkConformance(
      [process.execPath, '-e', 'console.log(' + JSON.stringify(output) + ');process.exitCode=' + status],
      ['-trace', 'word', 'Clock.tla'], {cwd: dir}, status, {trace: supplied});
    const ok = 'Trace conforms: 2 observations matched; the recorded run is a behaviour of Clock.';
    const bad = 'Error: Trace does not conform to Clock: line 1 (observation 2 of 2) cannot be matched.';
    run(0, ok);
    run(20, bad);
    for (const output of ['', bad, ok.replace('Clock', 'Other'), ok.replace('2 observations', '1 observation'),
      ok + '\n' + ok, '  Error: aborted\n' + ok]) expect(() => run(0, output)).toThrow();
    for (const output of ['', ok, bad.replace('Clock', 'Other'), bad.replace('2 of 2', '1 of 1'),
      bad.replace('2 of 2', '3 of 2'), bad + '\n' + ok]) expect(() => run(20, output)).toThrow();
    expect(() => run(0, ok, trace.slice(0, 1))).toThrow('Trace file differs');
    expect(() => run(0, ok, [trace[0], {action: 'Skip'}])).toThrow('Trace file differs');
  });
});

test('a version banner cannot mask a failed or incomplete everystate invocation', () => {
  withScratch('checker-version-', dir => {
    const native = join(everystatePackage, 'native', process.platform + '-' + process.arch,
      process.platform === 'win32' ? 'everystate.exe' : 'everystate');
    checkVersion(native);
    expect(() => checkVersion(native, {maxBuffer: 48})).toThrow();
    expect(() => checkVersion(join(dir, 'missing'))).toThrow();
    const probe = join(dir, process.platform === 'win32' ? 'bad.cmd' : 'bad');
    writeFileSync(probe, process.platform === 'win32'
      ? '@echo everystate 0.4.13 mock\r\n@exit /b 9\r\n'
      : '#!/bin/sh\necho "everystate 0.4.13 mock"\nexit 9\n', {mode: 0o755});
    expect(() => checkVersion(probe, {shell: process.platform === 'win32'})).toThrow('Failed everystate version check');
  });
});

test('Flight conform counts named actions after the reserved initial marker', () => {
  withScratch('flight-initial-', dir => {
    const model = stageProfile(dir, 'FlightTick', [
      '---- MODULE FlightTick ----', 'VARIABLE x', 'Init == x = 0', "Tick == x' = 1", 'Next == Tick', '====',
    ].join('\n'), 'INIT Init NEXT Next');
    const word = join(dir, 'word');
    const command = join(everystatePackage, 'native', process.platform + '-' + process.arch,
      process.platform === 'win32' ? 'everystate.exe' : 'everystate');
    const run = (trace, expected) => {
      writeFileSync(word, JSON.stringify(trace));
      checkConformance(command, ['-trace', word, model], {}, expected, {trace});
    };
    run([{}, {action: 'Tick'}], 0);
    run([{}, {action: 'Tick', state: {x: 2}}], 20);
    run([{state: {}}, {state: {x: 1}}], 0);
    expect(() => run([{state: {x: 0}}, {}], 0)).toThrow('empty observation');
    expect(() => run([{}, {action: 'Tick'}, {}], 0)).toThrow('empty observation');
  });
});

test('Flight conformance keeps exact status, stream order and the failed demand cause', () => {
  withScratch('replay-check-', dir => {
    const file = join(dir, 'trace');
    const child = [process.execPath, '-e',
      'process.stdout.write(process.argv.slice(1).join(" ")); process.stderr.write("!"); process.exitCode = 20'];
    const args = ['-trace', file, 'spec'];
    const trace = [{state: {x: '\n'}}, {action: 'Next'}];
    writeFileSync(file, JSON.stringify(trace));
    const logFile = join(dir, 'child.log');
    expect(() => checkConformance(child, args, {}, 20, {logFile})).toThrow();
    expect(read(dir, 'child.log')).toBe('conform -trace ' + file + ' spec!');
    const demand = () => checkDemandTrace(child, file, trace, ['-arg'], 'spec', 5000, () => 'cut');
    expect(demand).toThrow(expect.objectContaining({
      message: 'Trace failed (cut): conform -arg -trace ' + file + ' spec', cause: expect.objectContaining({ status: 20 }),
    }));
    expect(read(dir, 'trace')).toBe('{"state":{"x":"\\n"}}\n{"action":"Next"}\n');
    const failure = { stdout: 'partial', error: new Error('stopped') };
    expect(() => checkedTraceOutput(file, failure, 0, String)).toThrow('stopped');
    expect(read(dir, 'trace')).toBe('partial');
  });
});

test('Flight slice edges and profile demands retain order and require the last byte', () => {
  expect([...sliceEdges([0, 2, 4, 5], 5)]).toEqual([[2, 5], [4, 5], [5], [2, 4, 5], [2, 5], [4, 5]]);
  expect([...profileCuts(2, [1, 2])]).toEqual([
    [[1, 2], 'early'], [[1, 2], 'late', 'late'], [[1, 2], 'early'], [[2], 'early'], [[2], 'late', 'late'],
  ]);
  expect(() => finishSlices(null, 4, 5)).toThrow(expect.objectContaining({ actual: 4, expected: 5 }));
});

test('suite help names the option groups and quick forwards overrides after its defaults', () => {
  const script = 'scripts/check/run.mjs';
  const help = spawnSync(process.execPath, [join(here, script), '--help'], { encoding: 'utf8' });
  expect(help.status).toBe(0);
  expect(help.stdout).toContain('quick takes model options. gate and conformance take report options');
  const opts = ['--workers', '2', '--list'];
  const [model] = intercepted(script, opts, { status: 0 }).calls;
  expect(model.argv).toEqual(['src/cli/model-check.mjs', ...opts]);
  expect(intercepted(script, ['quick', ...opts], { status: 0 }).calls).toEqual([
    { ...model, argv: ['src/cli/model-check.mjs', '--quick', '--jobs', '16', '--workers', '1', ...opts] },
  ]);
});

test('focused style and replay suites run each selection once and stop on the first failed child', () => {
  const calls = name => intercepted('scripts/check/run.mjs', [name], { status: 0 }).calls.map(c => c.argv);
  expect(calls('style')).toEqual([
    ['node_modules/oxlint/bin/oxlint', '--deny-warnings'],
    ['node_modules/oxfmt/bin/oxfmt', '--check', 'src'],
    ['scripts/check/acceptance/surface.mjs'],
    ['scripts/check/acceptance/derive.mjs'],
  ]);
  const flight = calls('flight-traces');
  expect(new Set(flight.map(args => args.join(' '))).size).toBe(flight.length);
  expect(flight.filter(([, id]) => id === 'action-result')).toHaveLength(4);
  expect(flight.filter(([, id]) => id === 'mixed-callbacks')).toHaveLength(2);
  expect(flight).toContainEqual(['conformance/flight/run.mjs', 'wire']);
  expect(flight).toContainEqual(['conformance/flight/run.mjs', 'binary-current', '--mode', 'production']);
  const addon = calls('devtools-all');
  expect(new Set(addon.map(args => args.join(' '))).size).toBe(addon.length);
  expect(addon).toContainEqual(['tree/addons/devtools/socket.mjs']);
  expect(addon).toContainEqual(['tree/addons/devtools/debug-labels.mjs', 'production']);
  for (const name of ['devtools-all', 'flight-traces', 'style']) {
    const failed = intercepted('scripts/check/run.mjs', [name], { status: 7 });
    expect(failed.status).toBe(7);
    expect(failed.calls).toHaveLength(1);
  }
});

test('Flight flag values use the same positional grammar as the usage message', () => {
  const args = ['record-return', '--', 'report', 'text', '--jobs'];
  const [call] = intercepted('conformance/flight/run.mjs', [...args, '5'], { status: 0 }).calls;
  expect(call.argv.slice(-4)).toEqual(['report', 'text', '--jobs', '5']);
  expect(intercepted('conformance/flight/run.mjs', [...args, '05'], { status: 0 })).toEqual({
    status: 2, calls: [], stderr: 'Flight runner: --jobs requires <jobs:integer>\n',
  });
});

test('Flight rejects retired checker options before launching a case', () => {
  for (const args of [
    ['record-return', '--', 'report', 'text', '--java', '1'],
    ['scalar-record-return', '--', 'report', 'tla-ts'],
    ['ordered-terminal', '--', 'tools.jar', 'report'],
  ]) {
    expect(intercepted('conformance/flight/run.mjs', args, { status: 0 }))
      .toMatchObject({ status: 2, calls: [], stderr: expect.stringContaining('Invalid arguments') });
  }
});

test('explicit quick selection includes the deep model and only its own controls', () => {
  const key = 'l0/update-queue/UpdateQueueRefinement.cfg';
  const { status, stdout } = spawnSync(process.execPath,
    [join(here, 'scripts/check/run.mjs'), 'quick', '--list', '--only', key, '--only', key], { encoding: 'utf8' });
  expect(status).toBe(0);
  const rows = stdout.trim().split('\n').map(line => line.split('\t'));
  expect(rows).toContainEqual(['model', 'run', 'deep', key, 'UpdateQueueRefinement']);
  const selected = rows.filter(row => row[4] === 'UpdateQueueRefinement');
  expect(selected.length).toBeGreaterThan(1);
  expect(rows.filter(row => row[1] === 'run')).toEqual(selected);
});

test('stageProfile creates missing parents and protects an existing profile', () => {
  withScratch('rtla-stage-', dir => {
    const profile = join(dir, 'evidence', 'example', 'pristine');
    const file = stageProfile(profile, 'Sample', 'first', 'cfg');
    expect(() => stageProfile(profile, 'Sample', 'other', 'cfg')).toThrow(/EEXIST/);
    expect(readFileSync(file, 'utf8')).toBe('first');
  });
});

test('stageProfile reuses an existing scratch directory and byte-identical helper files', () => {
  withScratch('rtla-restage-', dir => {
    const helper = join(dir, 'Helper.tla');
    writeFileSync(helper, 'helper');
    const file = stageProfile(dir, 'Sample', 'first', 'cfg', { 'Helper.tla': new TextEncoder().encode('helper') });
    expect(file).toBe(join(dir, 'Sample.tla'));
    expect(stageProfile(dir, 'Sample', 'first', 'cfg', { 'Helper.tla': 'helper' })).toBe(file);
    expect(readFileSync(file, 'utf8')).toBe('first');
    expect(readFileSync(join(dir, 'Sample.cfg'), 'utf8')).toBe('cfg');
    expect(readFileSync(helper, 'utf8')).toBe('helper');
  });
});

test('stageProfile reports the conflicting path before adding any missing files', () => {
  withScratch('rtla-conflict-', dir => {
    for (const path of ['Sample.cfg', 'Helper.tla']) {
      const home = join(dir, path + '-case');
      mkdirSync(home);
      writeFileSync(join(home, path), 'original');
      const stage = () => stageProfile(home, 'Sample', 'source', 'cfg', { 'Helper.tla': 'changed' });
      expect(stage).toThrow(/EEXIST: stageProfile cannot replace .* Use a fresh directory/);
      expect(readdirSync(home)).toEqual([path]);
      expect(readFileSync(join(home, path), 'utf8')).toBe('original');
    }
  });
});

test('action diagnostics match the entire qualified name', () => {
  const good = { status: 0, output: pass + '\nFinished in 00s' };
  const target = { status: 13, output: [
    'Error: Action property Panel!Events!RequestAdmission is violated.',
    'Error: The behavior up to this point is:',
    'State 1: <Initial predicate>', 'x = 0', 'State 2: <Advance>', 'x = 1',
    '2 states generated, 2 distinct states found, 0 states left on queue.', 'Finished in 00s',
  ].join('\n') };
  for (const runs of [target, [good, target, { ...good }]]) {
    expect(mutantVerdict(runs, 'Panel!Events!RequestAdmission', 'PROPERTY').pass).toBe(true);
    for (const name of ['Panel', 'Panel!Events', 'Events!RequestAdmission', 'Other!Events!RequestAdmission', 'RequestAdmission'])
      expect(mutantVerdict(runs, name, 'PROPERTY').pass).toBe(false);
  }
});

test('Flight replay rejects a truncated driver even with an enabled next step and drained queue', () => {
  withScratch('flight-prefix-', dir => {
    const base = fileURLToPath(new URL('../../tree/l4/flight-server/', import.meta.url));
    for (const file of ['FlightServer.tla', 'FlightServerContract.tla', 'TraceFlightServer.trace.cfg'])
      copyFileSync(join(base, file), join(dir, file));
    const source = readFileSync(join(base, 'TraceFlightServer.tla'), 'utf8').replace(/^====$/m,
      'Observations == << <<Event("value",0,"root"),Event("emit",0,"root"),Signal("end")>> >>\nInternal == FALSE\n====');
    const run = text => {
      writeFileSync(join(dir, 'TraceFlightServer.tla'), text);
      return checkModule('TraceFlightServer.tla', 'TraceFlightServer.trace.cfg', dir);
    };
    const whole = run(source);
    checkReplayLog(dir, 'whole', whole, false, [3]);
    const duplicate = source.replace('Signal("end")', 'Event("emit",0,"root"),Signal("end")');
    checkReplayLog(dir, 'duplicate', run(duplicate), true, [4]);
    const prefix = run(duplicate.replace('[][TraceNext]', '[][cursor < 1 /\\ TraceNext]'));
    expect(modelVerdict(prefix).pass).toBe(true);
    expect(() => checkReplayLog(dir, 'prefix', prefix, false, [4])).toThrow('incomplete Flight replay');
    const summary = whole.output.match(/^4 states generated, 4 distinct states found, 0 states left on queue\.$/m)[0];
    for (const output of [
      prefix.output + '\n' + summary,
      prefix.output + '\n' + whole.output,
      whole.output.split('Finished in ')[0],
      whole.output.replace(summary, '').replace(/^Finished in .+$/m, '$&\n' + summary),
      whole.output.replace(summary, '').replace('Model checking completed.', summary + '\nModel checking completed.'),
    ]) {
      const stale = { status: 0, output };
      expect(modelVerdict(stale).pass).toBe(false);
      expect(() => checkReplayLog(dir, 'stale', stale, false, [3])).toThrow();
    }
  });
});

test('a source location identifies only the sole configured action property', () => {
  withScratch('action-location-', dir => {
    const run = (name, selection) => {
      const home = join(dir, name);
      stageProfile(home, 'Actions', String.raw`---- MODULE Actions ----
VARIABLE x
Init == x = TRUE
Next == x' = ~x
Spec == Init /\ [][Next]_x
Live == [][x]_x /\ [][~x]_x
Other == TRUE
====`, 'SPECIFICATION Spec PROPERTY ' + selection);
      return checkModule('Actions.tla', 'Actions.cfg', home);
    };
    const single = run('single', 'Live');
    const both = run('both', 'Live Other');
    for (const result of [single, both]) {
      expect(result.output).toContain('Error: Action property line ');
      expect(mutantVerdict(result, 'Other', 'PROPERTY').pass).toBe(false);
    }
    expect(mutantVerdict(single, 'Live', 'PROPERTY').pass).toBe(true);
    expect(mutantVerdict(both, 'Live', 'PROPERTY').pass).toBe(false);
  });
});
