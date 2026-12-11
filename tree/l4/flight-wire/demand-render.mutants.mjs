export default [
  ['different-dispatch', 'DispatchTransfer', '.alt', 'Groups(logs["base"])', '<<>>'],
  ['wrong-grant', 'RegistrationTransfer', '', "grant' = cells[slot]", "grant' = Uncalled"],
  ['lost-stability', 'StableDelivery', '',
    'cells[i] = Pending THEN Answer(rows\', i) ELSE cells[i]',
    'cells[i] = Pending THEN Answer(rows\', i) ELSE IF cells[i] = Due(i) THEN Uncalled ELSE cells[i]'],
  ['wrong-container', 'CommitTransfer', '', 'host\' = View(reads)', "host' = <<\"div\", reads>>"],
  ['unfair-commit', 'OwedCommit', '', ' /\\ WF_vars(Commit)', ''],
].map(([fault, property, variant, find, replace]) => ({
  name: 'demand-render-' + fault,
  file: 'FlightDemandRender.tla',
  config: 'FlightDemandRender' + variant + '.cfg',
  find,
  replace,
  property,
}));
