import { captureReleaseTraceAsync } from './release-capture.mjs';

// @ref LLP 0443#b2
export async function captureOutcomes(source, mode) {
  const observed = [];
  for (const expected of [0, false, '', null, 'ready', 'failed']) {
    const { promise, resolve, reject } = Promise.withResolvers();
    const outcome = expected === 'failed' ? 'rejected' : 'fulfilled';
    let boundary = false;
    const { rows } = await captureReleaseTraceAsync({
      source, mode,
      component(R) {
        function Read() {
          return R.createElement('content', null, JSON.stringify(R.use(promise)));
        }
        return R.createElement(R.ErrorBoundary, {
          fallback: error => R.createElement('error', null, JSON.stringify(error.message)),
          onError: () => { boundary = true; },
        }, R.createElement(R.Suspense, { fallback: R.createElement('fallback', null, 'waiting') },
          R.createElement(Read)));
      },
      read: children => ({ view: children.find(child => !child.hidden)?.type ?? 'empty' }),
      steps() {
        if (outcome === 'rejected') reject(new Error(expected));
        else resolve(expected);
      },
    });
    const { view, text } = rows.at(-1);
    observed.push({ outcome, expected, view, payload: view === 'fallback' ? text : JSON.parse(text), boundary, rows });
  }
  return observed;
}
