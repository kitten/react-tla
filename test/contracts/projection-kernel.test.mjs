import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { readConfig } from '../../src/checker/specs.mjs';

const folder = new URL('../../tree/l2/projection-kernel/', import.meta.url);
const read = name => readFileSync(new URL(name, folder), 'utf8');

// An initial temporal failure names the conjunct by source span. Isolate
// PrivateFrame and check the actual initial binding in both profiles.
test.each(['', '.alt'])('ProjectionKernel%s requires an unstaged opening', suffix => {
  const file = 'ProjectionKernel.tla';
  const config = 'ProjectionKernel' + suffix + '.cfg';
  const { rest, properties } = readConfig(read(config));
  expect(properties.get('PrivateFrame')).toBe('PROPERTY');
  const source = read(file);
  const changed = source.replace('  /\\ intent = Empty\n',
    '  /\\ intent = [i \\in Ports |-> IF i \\in members THEN 1 ELSE 0]\n');
  expect(changed).not.toBe(source);
  withScratch('projection-opening-', cwd => {
    writeFileSync(join(cwd, file), changed);
    writeFileSync(join(cwd, config), [...rest, 'PROPERTY PrivateFrame', ''].join('\n'));
    const result = checkModule(file, config, cwd, 1);
    expect(result.status, result.output).toBe(13);
    expect(result.output).toContain('is violated by the initial state');
    expect(result.output).toMatch(/intent = <<[^>]*1/);
  });
});
