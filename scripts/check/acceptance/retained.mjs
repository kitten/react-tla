import { readFileSync } from 'node:fs';
import { retainedDigests } from '../../../kit/reporting/retained.mjs';
import { release } from '../../../harness/adapter/load-react.mjs';

const root = new URL('../../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const pin = read('react.sha').trim().slice(0, 12);
const checks = ['grey-box-' + pin, 'black-box-' + release.react].flatMap(build =>
  ['development', 'production'].flatMap(mode =>
    JSON.parse(read('conformance/reports/' + build + '-' + mode + '.json')).checks));
console.log(JSON.stringify(retainedDigests(checks), null, 2));
