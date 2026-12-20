import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { check } from '../../../src/models/engine/model-check.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const transport = read('../../../public/contracts/FlightTransportContract.tla');
const caller = read('./FlightPanelCaller.tla');
const config = read('./FlightPanelCaller.cfg');

test('a receiver cannot skip publication, repeat a row, demand a hidden handle or end early', async () => {
  const source = caller.replace('====', String.raw`
Offered(e) == ENABLED T!Offer(response,e,response')
Guards ==
  /\ (count = 0 => ~Offered(T!Feed(0)))
  /\ (T!View(response).root = "waiting" => ~Offered(T!Demand(1)))
  /\ (T!View(response).label = "" => ~Offered(T!Finish))
  /\ (T!View(response).label = Label => ~Offered(T!Feed(0)))
====
`);
  const result = await check({ source, config: config + 'INVARIANT Guards\n', loadModule: () => transport });
  expect(result.status).toBe('success');
  expect(result.distinctStates).toBe(182);
});

test('authored position survives reversed arrival and replay', async () => {
  const source = caller.replace('T!Tree(response) = Input',
    'T!Tree(response) = [Input EXCEPT ![1] = Right, ![2] = Left]');
  const result = await check({ source, config, loadModule: () => transport });
  expect(result.status).toBe('invariant-violation');
  expect(result.violation.name).toBe('Panel');
});
