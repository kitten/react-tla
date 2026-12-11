const file = 'FlightRejectingXTwoCalls.tla';

export default [
  ['unpublished-offer', 'stop <= published', 'stop <= Total', 'Framing'],
  ['premature-dispatch', 'row < ReceivedRows', 'row < Len(Word)', 'Framing'],
  ['premature-grant', 'row >= 2 /\\ root', 'row >= 1 /\\ root', 'Retained'],
  ['lose-item-on-error', '<<cells[1], "reason">>', '<<"reason", "reason">>', 'Retained'],
  ['collapse-reason-binding', '![site] = key', '![site] = IF key = 2 THEN 1 ELSE key', 'Retained'],
  ['notify-absent-handler', 'ELSE IF Matches(i, value)', 'ELSE IF TRUE', 'RegistrationOutcomes'],
  ['omit-demand', ' /\\ WF_vars(MakeCall)', '', 'NormalService'],
  ['omit-native-delivery', ' /\\ WF_vars(RunJ2)', '', 'NormalService'],
].map(([fault, find, replace, property]) => ({
  name: 'rejecting-x-two-calls-' + fault,
  file,
  find,
  replace,
  property,
}));
