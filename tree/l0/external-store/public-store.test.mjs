import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {auditPublicBoundary} from '../../../src/contracts/public-contracts.mjs';

test.each([
  ['../../../public/environments/ExternalStoreEnvironment.tla', 'ExternalStoreContract'],
  ['./StorePublication.tla', 'ExternalStoreContract'],
  ['./ServerSnapshot.tla', 'ExternalStoreContract'],
  ['../strict-mode/StrictModeResiduals.tla', 'StrictModeContract'],
])('%s uses only admitted store observations', (path, assumption) => {
  const file = fileURLToPath(new URL(path, import.meta.url));
  expect(auditPublicBoundary([file])).toMatchObject({
    assumptions: [assumption],
    requiredPremises: [],
    notices: [],
  });
});
