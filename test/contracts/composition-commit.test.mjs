import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { mutantVerdict, stageProfile } from '../../src/checker/check-report.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';
import mutants from '../../tree/l2/composition-commit/composition-commit.mutants.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const tree = join(root, 'tree');
const name = 'CompositionCommit';
const node = join(tree, 'l2/composition-commit');
const moduleFile = join(node, name + '.tla');
const source = read(moduleFile);
const libraries = moduleLibraries(tree, moduleIndex(tree), moduleFile);
const primary = join(node, name + '.cfg');
const alternate = join(node, name + '.alt.cfg');

function configuration(profile, spec, checks) {
  const { rest } = readConfig(read(profile));
  return [...rest.map(line => line.startsWith('SPECIFICATION ') ? 'SPECIFICATION ' + spec : line), checks, ''].join('\n');
}

function check(sourceText, configText) {
  return withScratch('commit-composition-', dir => {
    const model = stageProfile(dir, name, sourceText, configText);
    return checkModule(model, join(dir, name + '.cfg'), dir, 1, libraries);
  });
}

function complete(result) {
  expect(result.status, result.output).toBe(0);
  expect(result.output).toContain('No error has been found');
  expect(result.output).toContain('0 states left on queue.');
}

function violatedInvariant(result, property) {
  expect(result.status, result.output).toBe(12);
  expect(result.output).toContain('Error: Invariant ' + property + ' is violated.');
  expect(result.output).toContain('State 2:');
}

function replaceOnce(text, before, after) {
  expect(text.split(before), before).toHaveLength(2);
  return text.replace(before, after);
}

test.each([
  [primary, 36698, 28874],
  [alternate, 14174, 11258],
])('exhausts %s with fair ticket service', (profile, generated, distinct) => {
  const result = withScratch('commit-composition-', dir => checkModule(moduleFile, profile, dir, 1, libraries));
  complete(result);
  expect(result.output).toContain('Checking temporal properties for the complete state space');
  expect(result.output).toContain(`${generated} states generated, ${distinct} distinct states found, 0 states left on queue.`);
}, 15_000);

const witnesses = [
  ['retained callback target with both dependency tokens changed', primary, String.raw`
    /\ InMutation /\ Target(prior) = "a" /\ live = "a" /\ held = "a" /\ refDebt = 1
    /\ prior.values = <<0, 0>> /\ screen.values = <<1, 1>> /\ owed = 1`],
  ['retained callback target on a no-effect commit', alternate, String.raw`
    /\ finished /\ Target(prior) = "a" /\ live = "a" /\ held = "a" /\ refDebt = 1
    /\ prior.values = <<0, 0>> /\ screen.values = prior.values
    /\ commits = 2 /\ owed = 0 /\ events = <<>>`],
  ['sealed replacement before mutation, with the old screen and ref', primary, String.raw`
    /\ Before /\ Target(ticket) = "b" /\ Target(screen) = "a" /\ held = "a"
    /\ refWindow = "settled" /\ owed = 1`],
  ['replacement in mutation with passive debt', primary, String.raw`
    /\ InMutation /\ Target(prior) = "a" /\ Target(screen) = "b"
    /\ held = Clear /\ pCause = "update" /\ owed = 1`],
  ['replacement attached at layout without passive debt', alternate, String.raw`
    /\ finished /\ Target(prior) = "a" /\ Target(screen) = "b"
    /\ held = "b" /\ mode = "callback" /\ refDebt = 1 /\ pCause = "update"
    /\ prior.values = screen.values /\ owed = 0 /\ events = <<>> /\ painted < screen.id`],
  ['whole-chain deletion detaches in mutation before passive cleanup', alternate, String.raw`
    /\ InMutation /\ Len(prior.values) = 2 /\ Len(screen.values) = 0
    /\ currentInstance = Clear /\ owed = 1 /\ pCause = "unmount"
    /\ events = <<W!Event(1, 1, "layout-clean"), W!Event(2, 1, "layout-clean")>>`],
  ['suffix deletion and retained update reach the end of passive service', primary, String.raw`
    /\ finished /\ owed = 0 /\ prior.values = <<0, 0>> /\ screen.values = <<1>>
    /\ live = held /\ held # Clear /\ pStage = "settled" /\ cStage = "gone"
    /\ events = <<W!Event(2, 1, "layout-clean"), W!Event(1, 1, "layout-clean"), W!Event(1, 1, "layout-setup"),
                  W!Event(2, 2, "passive-clean"), W!Event(1, 2, "passive-clean"), W!Event(1, 2, "passive-setup")>>`],
  ['an idle offer with an already-held ref', primary, String.raw`
    /\ phase = "idle" /\ owed = 0 /\ ready # W!Empty /\ held = "a" /\ live = "a"
    /\ refWindow = "settled"`],
  ['all three host names occur within the five-commit budget', alternate, String.raw`
    /\ painted = MaxCommits /\ held = "c" /\ retired = {"a", "b"}`],
];

test.each(witnesses)('reaches %s', (_, profile, witness) => {
  const probe = replaceOnce(source, '\n====\n', '\nWitnessAbsent == ~(' + witness + ')\n====\n');
  const result = check(probe, configuration(profile, 'Spec', 'INVARIANT WitnessAbsent'));
  violatedInvariant(result, 'WitnessAbsent');
});

test.each(mutants.filter(({ property }) => property !== 'TicketDrains'))('rejects $name', mutant => {
  const { property, find, replace, config } = mutant;
  const profile = join(node, config);
  const section = readConfig(read(profile)).properties.get(property);
  expect(section).toBeDefined();
  const result = check(replaceOnce(source, find, replace), configuration(profile, 'FairSpec', section + ' ' + property));
  if (section === 'INVARIANT') violatedInvariant(result, property);
  else expect(mutantVerdict(result, property, section).pass, result.output).toBe(true);
});

test('the RenderCommit projection alone accepts omitted cleanup', () => {
  const { find, replace, config } = mutants.find(({ name }) => name === 'EW drops parent layout cleanup');
  complete(check(replaceOnce(source, find, replace),
    configuration(join(node, config), 'Spec', 'PROPERTY TicketProjection')));
}, 15_000);

test('a pending ticket can stutter forever without service fairness', () => {
  const { find, replace, config } = mutants.find(({ property }) => property === 'TicketDrains');
  const result = check(replaceOnce(source, find, replace),
    configuration(join(node, config), 'FairSpec', 'PROPERTY TicketDrains'));
  expect(result.status, result.output).toBe(13);
  expect(result.output).toContain('Checking temporal properties for the complete state space');
  expect(result.output).toMatch(/Error: Temporal (?:property TicketDrains was|properties were) violated/);
  expect(result.output).toMatch(/Stuttering|Back to state/);
}, 15_000);
