import {
  buildIntegration,
  checkIntegration,
  integrationExamples,
  integrationProfiles,
  type Integration,
  type IntegrationReport,
} from '@0no-co/react-tla/integration';

const request = {
  models: { A: 'LaneSelection', B: 'LaneSelection.alt.cfg' },
  state: { done: 'FALSE' },
  steps: {
    Offer: {
      when: '~done',
      advance: { A: 'A!Request(A_Sync)', B: 'B!Request(B_Sync)' },
      set: { done: 'TRUE' },
      fair: 'WF',
      branches: { Sync: "A_Sync \\in A_pending'" },
      bindings: { Same: "A_pending' = B_pending'" },
    },
  },
  terminal: 'done',
  handoffs: { Save: { pending: '~done', service: ['Offer'], response: 'done' } },
  budgetStops: { Lost: 'done /\\ B_pending = {}' },
  covers: { Waiting: '~done' },
  sameHistory: { Delivery: ['cover:Waiting', 'branch:Offer:Sync'] },
} as const satisfies Integration;

const built = buildIntegration(request);
const report: IntegrationReport = await checkIntegration(request);
const execution: 'seam' | 'combined' | 'direct' = report.evidence.execution;
const inputs: string[] = [
  execution,
  report.evidence.seam?.graphs.A.graph.configHash ?? report.evidence.inputs.configHash,
  report.evidence.runs[report.obligations[0].name],
  report.obligations[0].config,
  built.config,
  built.runs[0].formula,
  report.profiles.A.sections.SyncRendersBeforeDeferred,
  report.evidence.checker.version,
  report.evidence.inputs.sources.Integration,
  report.evidence.probes[report.profiles.B.profile][0].configHash,
  report.evidence.request.models.A,
  report.obligations[0].status,
  report.claims[0].formula,
  report.deadlock,
  ...report.coverage.reached,
  ...integrationProfiles([integrationExamples().preemption.models.W]).map(p => p.module),
];
void inputs;
