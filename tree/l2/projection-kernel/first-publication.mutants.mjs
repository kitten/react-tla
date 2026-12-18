const fault = (name, property, find, replace, alt = false) => ({
  name, property, find, replace, file: 'FirstPublication.tla',
  config: alt ? 'FirstPublication.alt.cfg' : 'FirstPublication.cfg',
});

export default [
  fault('consume the queue without a submission', 'PublishedQueue', 'Q!Submit([id |-> 1],1,{})', 'QFrame'),
  fault('exclude the only submitted class', 'PublishedQueue', 'Q!Publish({1},2,<<>>)', 'Q!Publish({},2,<<>>)', true),
  fault('omit commit preparation', 'CanFinish', 'I!Begin(<<1>>,FALSE)', 'IFrame'),
  fault('settle before hydration reuse', 'CanFinish', 'H!Request("reuse",1)', 'H!Request("settle",1)', true),
];
