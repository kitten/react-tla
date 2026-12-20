import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, read } from '../../src/checker/specs.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const tree = join(root, 'tree');
const moduleFile = join(tree, 'l2/composition-queue/QueueComposition.tla');
const index = moduleIndex(tree);
const libraries = moduleLibraries(tree, index, moduleFile);
const complete = String.raw`Complete /\ CommitClear /\ Len(commits) = 2
  /\ commits[2].ids = AllIds /\ visible.applied = 1..Urgent
  /\ painted = 2 /\ batchPaint = commits[2].owner`;
const deferredFirst = String.raw`/\ canceled = {}
  /\ commits[1].owner = 1 /\ commits[1].cut = Urgent /\ commits[1].ack = 1..Width`;
const witnesses = [
  ['paused, then aborted and rebased', String.raw`
    /\ arrival = "before" /\ interrupted = <<"paused",FALSE>>
    /\ canceled = {1} /\ commits[1].owner = 2 /\ commits[1].cut = Urgent + 1
    /\ commits[1].ack = {Urgent} /\ commits[2].seen = {Urgent}
    /\ hasPassive /\ policy = "failed" /\ app.result = 0`],
  ['sealed, then sync submitted before begin', String.raw`
    /\ arrival = "sealed" /\ interrupted = <<"sealed",FALSE>>
    ${deferredFirst}
    /\ ~hasPassive /\ policy = "return" /\ early /\ app.result = Final`],
  ['sealed, then sync submitted inside the commit window', String.raw`
    /\ arrival = "commit" /\ interrupted = <<"sealed",TRUE>>
    ${deferredFirst}
    /\ hasPassive /\ policy = "empty" /\ ~early /\ app.events = <<>>`],
];

for (const [profile, counts] of [
  ['QueueComposition', '3640 states generated, 3160 distinct states found, 0 states left on queue.'],
  ['QueueComposition.alt', '4056 states generated, 3448 distinct states found, 0 states left on queue.'],
]) {
  const config = join(dirname(moduleFile), `${profile}.cfg`);
  test(`${profile} exhausts its safety and progress checks`, () => {
    const result = checkModule(moduleFile, config, root, 1, libraries);
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain('No error has been found');
    expect(result.output).toContain(counts);
  }, 15_000);

  test.each(witnesses)(`${profile} reaches %s`, (_label, condition) => {
    withScratch('queue-composition-', scratch => {
      const probeFile = join(scratch, 'QueueComposition.tla');
      const probeConfig = join(scratch, 'Witness.cfg');
      writeFileSync(probeFile, read(moduleFile).replace(/^====$/m,
        `NeverObserved == ~(\n  /\\ ${complete}\n  ${condition}\n)\n====`));
      writeFileSync(probeConfig, read(config)
        .replace(/^(?:INVARIANTS|PROPERTIES) .+\n/gm, '') + 'INVARIANT NeverObserved\n');
      const result = checkModule(probeFile, probeConfig, scratch, 1, libraries);
      expect(result.status, result.output).toBe(12);
      expect(result.output).toMatch(/Invariant NeverObserved is violated/);
    });
  }, 15_000);
}
