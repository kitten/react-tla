import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';

const [file, mutant] = process.argv.slice(2);
let source = readFileSync(file, 'utf8');
if (mutant) {
  assert.equal(mutant, 'reveal-keeps-text-empty');
  const find = '  textInstance.nodeValue = text;';
  assert.equal(source.split(find).length, 2);
  source = source.replace(find, "  textInstance.nodeValue = '';");
}
for (const name of [
  'createInstance', 'createTextInstance', 'appendInitialChild', 'finalizeInitialChildren',
  'prepareForCommit', 'resetAfterCommit', 'appendChild', 'appendChildToContainer',
  'insertBefore', 'insertInContainerBefore', 'removeChild', 'removeChildFromContainer',
  'clearContainer', 'commitUpdate', 'commitTextUpdate', 'resetTextContent',
  'hideInstance', 'hideTextInstance', 'unhideInstance', 'unhideTextInstance',
  'commitMount', 'detachDeletedInstance',
]) {
  if (name === 'detachDeletedInstance') {
    source = source.replace('  detachDeletedInstance,', '  detachDeletedInstance as original_detachDeletedInstance,');
    source = source.replace('export {detachDeletedInstance};', '');
  } else {
    const signature = new RegExp('export function ' + name + '(?=\\(|<)');
    assert.match(source, signature);
    source = source.replace(signature, 'function original_' + name);
  }
  source += `
export function ${name}(...args: Array<any>): any {
  const result = original_${name}(...args);
  const observer = globalThis.__rtlaObserveDOMHost;
  if (observer != null) {
    observer('${name}', args, result);
  }
  return result;
}
`;
}
writeFileSync(file, source);
