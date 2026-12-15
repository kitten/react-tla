import { cpSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { checkerCommand } from './checker.mjs';
import { engine, moduleImports, moduleIndex, moduleLibraries } from './specs.mjs';

let root;
const tree = () => join(root, 'tree');
const module = (path, body) => {
  const file = join(tree(), path);
  mkdirSync(dirname(file), { recursive: true });
  const name = path.match(/([^/]+)\.tla$/)[1];
  writeFileSync(file, `---- MODULE ${name} ----\n${body}\n====\n`);
  return file;
};

beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'specs-test-')); });
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('reads EXTENDS and INSTANCE names outside comments', () => {
  expect(moduleImports([
    '---- MODULE A ----', 'EXTENDS B, Integers,', '  C', '\\* INSTANCE D', '(* EXTENDS E *)',
    'F == INSTANCE G WITH x <- 1', '====', 'INSTANCE H',
  ].join('\n'))).toEqual(['B', 'Integers', 'C', 'G']);
});

test('adds the directory of a module found elsewhere, in the baseline and in a copy', () => {
  module('a/Ready.tla', 'EXTENDS Sequences');
  module('b/View.tla', 'EXTENDS Integers');
  const main = module('b/Main.tla', 'EXTENDS View, FiniteSets\nRow == INSTANCE Ready');
  const index = moduleIndex(tree());
  expect(moduleLibraries(tree(), index, main)).toEqual([join(tree(), 'a')]);
  const copy = join(root, 'copy');
  cpSync(tree(), copy, { recursive: true });
  expect(moduleLibraries(copy, index, join(copy, 'b/Main.tla'))).toEqual([join(copy, 'a')]);
});

test('follows imports of library modules', () => {
  module('a/Ready.tla', 'INSTANCE Words');
  module('c/Words.tla', 'EXTENDS Naturals');
  const main = module('b/Main.tla', 'Row == INSTANCE Ready');
  expect(moduleLibraries(tree(), moduleIndex(tree()), main)).toEqual([join(tree(), 'a'), join(tree(), 'c')]);
});

test('needs no library for local and symlinked modules', () => {
  const shared = module('a/Shared.tla', 'EXTENDS Naturals');
  const main = module('b/Main.tla', 'EXTENDS Shared');
  symlinkSync(shared, join(tree(), 'b/Shared.tla'));
  expect(moduleLibraries(tree(), moduleIndex(tree()), main)).toEqual([]);
});

test('collects only the resolved closure, including local, aliased and transitive imports once', () => {
  const main = module('b/Main.tla', 'EXTENDS View, Shared\nRow == INSTANCE Ready');
  const view = module('b/View.tla', 'EXTENDS Shared');
  const shared = module('a/Shared.tla', 'EXTENDS Naturals');
  symlinkSync(shared, join(tree(), 'b/Shared.tla'));
  const ready = module('c/Ready.tla', 'INSTANCE Words');
  const words = module('d/Words.tla', 'EXTENDS Shared');
  module('c/Unused.tla', 'INSTANCE Missing');
  const files = [];
  const index = moduleIndex(tree());
  expect(moduleLibraries(tree(), index, main, files)).toEqual(moduleLibraries(tree(), index, main));
  expect(files).toEqual([main, view, shared, ready, words].map(file => realpathSync(file)));
});

test('never hands a caller partial, shadowed or substituted model inputs', () => {
  const main = module('b/Main.tla', 'EXTENDS Local\nRow == INSTANCE Shared');
  module('b/Local.tla', '');
  const files = [];
  const collect = () => moduleLibraries(tree(), moduleIndex(tree()), main, files);
  expect(collect).toThrow(/Shared is unresolved/);
  const shared = module('a/Shared.tla', '');
  const other = module('c/Local.tla', '');
  expect(collect).toThrow(/Local is ambiguous/);
  rmSync(other);
  const alias = join(tree(), 'b/Shared.tla');
  symlinkSync(main, alias);
  expect(collect).toThrow(/unexpected source for Shared/);
  rmSync(alias);
  const outside = join(root, 'Shared.tla');
  cpSync(shared, outside);
  symlinkSync(outside, alias);
  expect(collect).toThrow(/outside the model tree/);
  expect(files).toEqual([]);
});

test('fails on unresolved and ambiguous modules', () => {
  const missing = module('b/Missing.tla', 'EXTENDS Absent');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), missing)).toThrow(/Absent is unresolved/);
  module('a/Twin.tla', '');
  module('c/Twin.tla', '');
  const twin = module('b/Twin2.tla', 'INSTANCE Twin');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), twin)).toThrow(/Twin is ambiguous/);
});

test('fails when a library shadows a module the checked module resolves locally', () => {
  module('a/Ready.tla', 'INSTANCE View');
  module('a/View.tla', '');
  const main = module('b/Main.tla', 'EXTENDS View\nRow == INSTANCE Ready');
  module('b/View.tla', '');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), main)).toThrow(/View is ambiguous/);
});

test('passes the library path to everystate, tla-ts and Java TLC', () => {
  const tail = ['-workers', '1', '-config', 'M.cfg', 'M.tla'];
  const flag = `-DTLA-Library=/x${delimiter}/y`;
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], 'cli.js')).toEqual(
    { executable: process.execPath, args: ['cli.js', flag, 'tlc2.TLC', ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], '/bin/everystate')).toEqual(
    { executable: '/bin/everystate', args: [flag, ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y']).args.slice(engine === 'legacy' ? 1 : 0))
    .toEqual(engine === 'legacy' ? [flag, 'tlc2.TLC', ...tail] : [flag, ...tail]);
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], 'java -cp t.jar tlc2.TLC')).toEqual(
    { executable: 'java', args: ['-cp', 't.jar', flag, 'tlc2.TLC', ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], 'java -jar t.jar')).toEqual(
    { executable: 'java', args: [flag, '-jar', 't.jar', ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, [], 'java -cp t.jar tlc2.TLC')).toEqual(
    { executable: 'java', args: ['-cp', 't.jar', 'tlc2.TLC', ...tail] });
  expect(() => checkerCommand('M.tla', 'M.cfg', 1, ['/x'], 'tlc')).toThrow(/must name tlc2.TLC/);
  expect(() => checkerCommand('M.tla', 'M.cfg', 1, ['/x'], 'java -DTLA-Library=/z -cp t.jar tlc2.TLC'))
    .toThrow(/sets TLA-Library/);
});
