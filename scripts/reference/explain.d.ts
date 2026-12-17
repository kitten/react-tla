export interface ProofLookupOptions {
  /** Show follow-up lookups using the repository check script. */
  workspace?: boolean;
  catalogue?: Record<string, unknown>;
}

/** One exact proof key, including a full conformance check ID with an owning rule. */
export type ProofLookupFn = (key: string) => string[] | undefined;

export function proofLookup(options?: ProofLookupOptions): Promise<ProofLookupFn & {
  unknownProof(key: string): string;
}>;
