import assert from 'node:assert/strict';

// @ref LLP 0438#b2
// The fixture requests no intermediate passes and produces a single result.
export function compileText(result, error) {
  assert.equal(result.isError === undefined ? false : result.isError, error);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, 'text');
  return result.content[0].text;
}
