// Labels stand for independent sibling Suspense boundaries in document order.
export const fixtures = {
  inline: {regions:['a','b'], ready:['a','b'], steps:[]},
  'opening-waits': {regions:[], blocked:true, steps:[['opening-ready']]},
  'reverse-release': {regions:['a','b'], steps:[['available','b'], ['available','a']]},
  'abort-after-release': {regions:['a','b'], steps:[['available','b'], ['abort']]},
  'abort-opening': {regions:[], blocked:true, steps:[['abort']]},
  'postpone-and-continue': {regions:['a','b'], ready:['a'], prelude:true, steps:[['pause'], ['continue','b']]},
};
