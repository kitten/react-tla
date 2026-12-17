export interface ProofLookupOptions {
  catalogue?: Record<string, unknown>;
}

export type ProofLookupFn = (key: string) => string[] | undefined;

export function proofLookup(options?: ProofLookupOptions): Promise<ProofLookupFn & {
  unknownProof(key: string): string;
}>;
