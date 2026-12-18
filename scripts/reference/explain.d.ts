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

export type RulingCategory =
  | 'MODEL-CORRECTION' | 'CALLER-CONTRACT-BREACH' | 'REACT-BUG' | 'INTENDED'
  | 'UNDOCUMENTED' | 'Checked bound' | 'Contract qualification' | 'Observation boundary'
  | 'Correspondence gap' | 'Coverage ruling' | 'Refresh confirmation';

export type RulingStatus =
  | 'CORRECTED' | 'SUPERSEDED' | 'EXPECTED-REJECTION' | 'UPSTREAM-BUG'
  | 'FIXED-ON-PIN' | 'ACCEPTED' | 'RECORDED' | 'BOUNDED' | 'SCOPED';

export interface Ruling {
  id: `R-${number}`;
  category: RulingCategory;
  /** Resolution of the original finding, independent of a run's verdict. */
  status: RulingStatus;
  scope: string;
  disposition: string;
  /** Package-relative LLP path and heading anchor. */
  evidence: string;
  /** One-based ledger line in LLP 0003. */
  line: number;
}

export function listRulings(filter?: {
  category?: RulingCategory | 'MODEL-ERROR' | 'CONTRACT-VIOLATION';
  /** Historical gap queries still resolve to an empty set. */
  status?: RulingStatus | 'EVIDENCE-GAP';
}): Ruling[];
