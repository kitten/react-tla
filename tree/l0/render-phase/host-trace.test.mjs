import { expect, test } from 'vitest';
import { checkRenderTrace, renderScript } from './host-trace.mjs';

const pause = { input: 'slice', log: '3', pending: 1, published: 0, fallback: 0 };
const slices = [pause, { ...pause, log: '2' }, { ...pause, log: '1' }];

test.each([
  ['flush', [pause], '2,1'],
  ['slice', slices, ''],
])('HostRender rejects pending work after a publishing deferred %s', async (input, prefix, log) => {
  const completion = { input, log, pending: 0, published: 1, fallback: 0 };
  expect(await checkRenderTrace([...prefix, completion])).toEqual({ accepted: true });

  // Flip only pending. The projection must hand the corrupt bit to the model.
  const trace = [...prefix, { ...completion, pending: 1 }];
  const script = renderScript(trace);
  expect(script.rejected).toBeUndefined();
  expect(script.steps).toContainEqual({
    op: 'complete-deferred', input, logCount: log ? log.split(',').length : 0, pending: true,
  });
  expect(await checkRenderTrace(trace)).toEqual({ accepted: false });
});
