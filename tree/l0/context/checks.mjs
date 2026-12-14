import { pathToFileURL } from 'node:url';
import * as checker from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';
import { fixtureTraceChecks, runFixtureChecks } from '../../../kit/host-replay.mjs';

const blank = {
  op: 'commit', p1: 0, p2: 0, r0: 'plain', r1: 'plain', r2: 'plain', c0: 'a', c1: 'a', c2: 'a',
  fiber: 0, value: 0, read0: 0, read1: 0, read2: 0, rev0: false, rev1: false, rev2: false,
};

export const { normalize, observation, checkFixture } =
  fixtureTraceChecks(import.meta.url, 'Context', blank, checker);

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) runFixtureChecks(fixtures, checkFixture);
