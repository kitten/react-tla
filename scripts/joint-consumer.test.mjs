import {expect, test} from 'vitest';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {auditPublicBoundary, jointGroups, jointProfile, proofLookup, withScratch} from 'react-tla';

test('every public joint group and operator resolves with the same profile and premises', async () => {
  const lookup = await proofLookup();
  for (const name of Object.keys(jointGroups)) {
    const {path, operators, premises} = jointProfile(name);
    expect(lookup(name)).toEqual(lookup('react-tla/tree/' + path + '.tla'));
    for (const op of operators) {
      const page = lookup(name + '#' + op);
      expect(page).toEqual(lookup('tree/' + path + '.tla#' + op));
      expect(page[0]).toMatch(/:\d+$/);
      expect(page).toContain('Premises  ' + premises.join(', '));
    }
  }
  for (const name of ['jointProfile', 'jointGroups', 'auditPublicBoundary', 'checkCaptureEvents', 'captureReleaseTrace',
    'captureReleaseTraceAsync', 'tagWord', 'traceValues', 'traceCodecVersion']) {
    expect(lookup(name).join(' ')).toContain(name);
  }
});

for (const group of Object.keys(jointGroups)) {
  test('only a single exact ' + group + ' binding with every premise discharges coupling', () => {
    withScratch('audit-joint-', dir => {
      const {module, source, premises} = jointProfile(group);
      const file = join(dir, module + '.tla');
      function audit(text, declaredPremises = premises) {
        writeFileSync(file, text);
        return auditPublicBoundary([file], {declaredPremises});
      }
      const accepted = audit(source);
      expect(accepted.joint.group).toBe(group);
      expect(accepted.notices).toEqual([]);
      expect(accepted.assumptions.length).toBeGreaterThan(0);
      for (const id of premises) {
        const result = audit(source, premises.filter(p => p !== id));
        expect(result.joint).toBeUndefined();
        expect(result.notices[0]).toMatchObject({id: 'multiContractComposition', missing: [id]});
      }
      for (const near of [
        source.replace('====', 'Other == INSTANCE MemoContract\n===='),
        source.replace('====', source.match(/^Joint == INSTANCE .*$/m)[0].replace('Joint', 'Other') + '\n===='),
        source.replace(/<- .*/, '<- 42'),
        source.replace(/== Joint!\w+/, '== TRUE'),
      ]) {
        const result = audit(near, [...premises, 'multiContractComposition']);
        expect(result.notices[0]).toMatchObject({id: 'multiContractComposition', declared: true});
        expect(result.joint).toBeUndefined();
      }
      expect(() => audit(source.replace('====', 'Hidden == Joint!Private\n===='))).toThrow('Non-public relation');
      const duplicate = join(dir, 'Second.tla');
      writeFileSync(duplicate, source.replace(module, 'Second'));
      expect(audit(source).joint.group).toBe(group);
      expect(auditPublicBoundary([file, duplicate], {declaredPremises: premises}).notices[0].id).toBe('multiContractComposition');
    });
  });
}
