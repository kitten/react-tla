import assert from 'node:assert/strict';

// @ref LLP 0438#b2
// The fixture requests no intermediate passes and produces a single result.
export function compileText(result, error) {
  assert.equal(result.isError === undefined ? false : result.isError, error);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  return result.content[0].text;
}

// @ref LLP 0438#b1
export async function resolveLens(rpc, lens) {
  const outputs = [];
  const listener = rpc.onNotification('window/logMessage', ({message}) => {
    if (message.includes('react/compiler-runtime')) outputs.push(message);
  });
  try {
    const resolved = await rpc.sendRequest('codeLens/resolve', lens);
    assert.deepEqual(lens, resolved);
    assert.equal(outputs.length, 1);
    return outputs[0];
  } finally {
    listener.dispose();
  }
}
