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
export function broadcast(n = 5) {
  const ids = 'ABCDEF'.slice(0, n).split('');
  const every = fn => ids.map(fn).join(' /\\ ');
  const urgent = id => '(' + id + '_Sync \\in ' + id + "_pending')";
  const x = {
    models: {},
    steps: {
      Broadcast: {
        when: every(i => i + '_pending = {}'),
        advance: {},
        where: ids
          .slice(1)
          .map(i => urgent('A') + ' = ' + urgent(i))
          .join(' /\\ '),
        branches: { Urgent: urgent('A'), Deferred: '~' + urgent('A') },
      },
    },
    invariants: { Single: every(i => 'Cardinality(' + i + '_pending) <= 1') },
    covers: { Drained: every(i => i + '_pending = {} /\\ ' + i + '_selected # {}') },
    sameHistory: { Again: ['branch:Broadcast:Deferred', 'step:TakeA', 'branch:Broadcast:Urgent'] },
  };
  for (const id of ids) {
    x.models[id] = 'LaneSelection';
    x.steps.Broadcast.advance[id] = '\\E c \\in ' + id + '!Classes : ' + id + '!Request(c)';
    x.steps['Take' + id] = {
      when: id + '_pending # {}',
      advance: { [id]: id + '!Select(' + id + '_pending, {})' },
    };
  }
  return x;
}
