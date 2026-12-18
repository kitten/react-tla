import { expect, test } from 'vitest';
import { captureQueue } from './queue-capture.mjs';
import { expectAbsent, expectWitness, traceVerifier } from './verify.mjs';

const verify = traceVerifier('composition-queue/QueueComposition', 'QueueRuntimeTrace', 'CONSTANT Linked = FALSE');

for (const source of ['main', 'release']) {
  const inspect = source === 'main';
  for (const arrival of ['before', 'commit']) {
    test(`${source} sync arrival ${arrival} matches one joint history`, () => {
      const { version, rows, invocations } = captureQueue(source, arrival);
      expect(version).toBe(inspect ? '19.3.0' : '19.3.1');
      const winning = arrival === 'commit' ? [1, 2] : [2, 3];
      expect(invocations).toEqual({ yielded: 1, claimed: winning, published: winning });
      expectWitness(verify(rows, inspect));

      const firstPublish = rows.findIndex(row => row[0] === 'publish');
      for (const last of ['yield', 'begin', 'publish', 'layout', 'passive']) {
        const stop = rows.findIndex(row => row[0] === last) + 1;
        expectWitness(verify(rows.slice(0, stop), inspect, 'PrefixAbsent'), 'PrefixAbsent');
      }
      expectAbsent(verify(rows.slice(0, firstPublish + 1), inspect));

      const tampered = structuredClone(rows);
      tampered[firstPublish][1] = arrival === 'before' ? [1] : [2];
      expectAbsent(verify(tampered, inspect));
    }, 20_000);
  }
}

test('pin rejects tampered selection, queue copies, pending lanes and commit windows', () => {
  const { rows } = captureQueue('main', 'before');
  for (const change of [
    altered => { altered.find(row => row[0] === 'start' && row[1] === 'sync')[1] = 'd'; },
    altered => { altered.find(row => row[0] === 'begin')[6][1][1] = 'sync'; },
    altered => { altered.find(row => row[0] === 'layout')[6] = []; },
    altered => { altered.find(row => row[0] === 'publish')[4] = 1; },
    altered => { altered.find(row => row[0] === 'publish')[3] = [2]; },
    altered => {
      const index = altered.findIndex(row => row[0] === 'begin');
      [altered[index], altered[index + 1]] = [altered[index + 1], altered[index]];
    },
  ]) {
    const altered = structuredClone(rows);
    change(altered);
    expectAbsent(verify(altered, true));
  }
}, 20_000);

test('release rejects moving sync dispatch out of the observed commit window', () => {
  const { rows } = captureQueue('release', 'commit');
  const altered = structuredClone(rows);
  const dispatch = altered.findIndex(row => row[0] === 'submit' && row[1] === 2);
  const [sync] = altered.splice(dispatch, 1);
  altered.splice(altered.findIndex(row => row[0] === 'publish') + 1, 0, sync);
  expectAbsent(verify(altered, false));
}, 20_000);

test('release also admits a sync dispatch between seal and claim', () => {
  const { rows } = captureQueue('release', 'commit');
  const sealed = structuredClone(rows);
  const begin = sealed.findIndex(row => row[0] === 'begin');
  [sealed[begin], sealed[begin + 1]] = [sealed[begin + 1], sealed[begin]];
  expectWitness(verify(sealed, false));
}, 20_000);
