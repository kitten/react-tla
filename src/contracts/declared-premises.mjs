/**
 * @param {import('./public-contracts.d.ts').AuditPublicBoundaryOptions['declaredPremises']} declaredPremises
 * @returns {Set<string>} Normalized IDs for contract premises (including noReplayWindowWrites) and caller premises.
 */
export function normalizeDeclaredPremises(declaredPremises) {
  if (declaredPremises === undefined) return new Set();
  if (Array.isArray(declaredPremises) || declaredPremises instanceof Set) {
    const out = new Set();
    for (const item of declaredPremises) {
      if (typeof item !== 'string' || !item.trim()) {
        throw new TypeError('declaredPremises entries must be non-empty strings');
      }
      out.add(item.trim());
    }
    return out;
  }
  if (declaredPremises !== null && typeof declaredPremises === 'object') {
    const out = new Set();
    for (const [key, value] of Object.entries(declaredPremises)) {
      if (value === true || (typeof value === 'string' && value.trim().length > 0)) {
        out.add(key);
      }
    }
    return out;
  }
  throw new TypeError('declaredPremises must be an array, Set, or plain object');
}
