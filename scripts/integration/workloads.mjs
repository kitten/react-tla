import { integrationExamples } from 'react-tla/integration';

// One publication is delivered to every subscriber. A second publication
// has to wait for all three receipts, in any order, while host work continues.
export function fanout() {
  const request = integrationExamples().streamTasks;
  request.handoffs = {};
  for (const id of ['A', 'B', 'C']) {
    request.models[id] = 'LaneSelection';
    request.steps.Flush.advance[id] = id + '!Request(' + id + '_Sync)';
    const empty = id + '_pending = {}';
    const pending = id + '_pending # {}';
    request.steps.Flush.when += ' /\\ ' + empty;
    const key = 'Receive' + id;
    request.steps[key] = {
      when: pending,
      advance: { [id]: id + '!Select({' + id + '_Sync}, {})' },
      fair: 'WF',
    };
    request.handoffs[id] = { pending, response: empty, service: [key] };
  }
  request.covers.Drained =
    'F!Successful(F_stream) /\\ A_pending = {} /\\ B_pending = {} /\\ C_pending = {}';
  return request;
}
