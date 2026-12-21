const fault = (name, property, find, replace, alt = false) => ({
  name, property, find, replace, file: 'FirstPublication.tla',
  config: alt ? 'FirstPublication.alt.cfg' : 'FirstPublication.cfg',
});

export default [
  fault('freeze the joint caller clock', 'CanFinish', "turn' = turn + 1\n", "turn' = turn\n"),
  fault('omit both store readings', 'EndpointCut', 'O!Publish([id |-> 1,values |-> <<1,1>>])', 'OFrame'),
  fault('install context in preparation', 'EndpointCut', 'IF turn = 2 THEN (G!Publish', 'IF turn = 1 THEN (G!Publish', true),
  fault('settle without the third hydration step', 'EndpointCut',
    'H!Request("settle",1),H_view\') /\\ H_steps\' = H_steps+1', 'H!Request("settle",1),H_view\') /\\ H_steps\' = H_steps'),
  fault('leave the host ref clear', 'EndpointCut', '(F!Finish)', '(FFrame)', true),
  fault('omit the reconciler paint', 'EndpointCut', '(R!Paint)', '(RFrame)'),
  fault('omit the render commit paint', 'EndpointCut', '(W!Paint)', '(WFrame)', true),
  fault('consume the queue without a submission', 'PublishedQueue', 'Q!Submit([id |-> 1],1,{})', 'QFrame'),
  fault('exclude the only submitted class', 'PublishedQueue', 'Q!Publish({1},2,<<>>)', 'Q!Publish({},2,<<>>)', true),
  fault('omit commit preparation', 'CanFinish', 'I!Begin(<<1>>,FALSE)', 'IFrame'),
  fault('settle before hydration reuse', 'CanFinish', 'H!Request("reuse",1)', 'H!Request("settle",1)', true),
];
