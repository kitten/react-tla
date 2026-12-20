import { verifySurface } from '../../../tree/l5/api-coverage/surface.mjs';
import { checkBounds } from './check-bounds.mjs';
import { fileURLToPath } from 'node:url';
import { checkPairing } from './pairing.mjs';

checkBounds();
verifySurface();
const { errors, propertyCount, llpCount } = checkPairing(fileURLToPath(new URL('../../../', import.meta.url)));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked pairing for ${propertyCount} properties across ${llpCount} LLPs`);
}
