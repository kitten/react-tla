import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const [file, mutation] = process.argv.slice(2);
let source = readFileSync(file, 'utf8');
if (mutation) {
  assert.equal(mutation, 'leave-text-hidden-on-reveal');
  const find = '  textInstance.isHidden = false;';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, '  textInstance.isHidden = true;');
}

for (const name of [
  'createInstance', 'createTextInstance', 'appendInitialChild', 'prepareForCommit',
  'resetAfterCommit', 'appendChild', 'insertBefore', 'removeChild', 'clearContainer',
  'commitUpdate', 'commitTextUpdate', 'hideInstance', 'hideTextInstance',
  'unhideInstance', 'unhideTextInstance', 'detachDeletedInstance',
]) {
  const signature = `export function ${name}(`;
  assert.equal(source.split(signature).length, 2, name);
  source = source.replace(signature, `function original_${name}(`);
  source += `
export function ${name}(...args: Array<any>): any {
  const result = original_${name}(...args);
  const observer = globalThis.__rtlaObserveTestHost;
  if (observer != null) {
    observer('${name}', args, result);
  }
  return result;
}
`;
}
writeFileSync(file, source);
