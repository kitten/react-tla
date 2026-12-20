import { isEntry } from '../../../kit/entry.mjs';
import * as checker from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { fixtureTraceChecks, runFixtureChecks } from '../../../kit/host-replay.mjs';

const blank = {
  op: 'mount', kind: 'none', handle: 'h1', attached: false, held: 'clear',
  cleanup: false, registered: 0, ran: 0,
};

export const { normalize, observation, checkFixture } =
  fixtureTraceChecks(import.meta.url, 'Refs', blank, checker);

const main = isEntry(import.meta.url);
if (main) runFixtureChecks(fixtures, checkFixture);
