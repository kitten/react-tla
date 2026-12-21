import {readFileSync} from 'node:fs';
import {readConfig} from '../../src/checker/specs.mjs';

export function faultConfig(file, {property}) {
  const {rest, properties} = readConfig(readFileSync(file, 'utf8'));
  if (!properties.has(property)) throw new Error(`${file} does not select ${property}`);
  return [...rest, `${properties.get(property)} ${property}`, ''].join('\n');
}
