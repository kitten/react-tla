import { pathToFileURL } from 'node:url';
import * as checker from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';
import { fixtureTraceChecks, runFixtureChecks } from '../../../kit/host-replay.mjs';

const blank = {
  op: 'passive', k0: 'none', k1: 'none', k2: 'none', d0: 0, d1: 0, d2: 0,
  e0: 0, e1: 0, e2: 0, e3: 0, e4: 0, e5: 0,
};

export const { normalize, observation, checkFixture } =
  fixtureTraceChecks(import.meta.url, 'Effects', blank, checker);

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) runFixtureChecks(fixtures, checkFixture);
