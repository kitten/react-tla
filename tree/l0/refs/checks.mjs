import { pathToFileURL } from 'node:url';
import * as checker from '../../../scripts/checker.mjs';
import { fixtures } from './drive.mjs';
import { fixtureTraceChecks, runFixtureChecks } from '../../../kit/host-replay.mjs';

const blank = {
  op: 'mount', kind: 'none', handle: 'h1', attached: false, held: 'clear',
  cleanup: false, registered: 0, ran: 0,
};

export const { normalize, observation, checkFixture } =
  fixtureTraceChecks(import.meta.url, 'Refs', blank, checker);

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) runFixtureChecks(fixtures, checkFixture);
