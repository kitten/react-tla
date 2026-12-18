const fault = (name, property, find, replace) => ({name:'commit-ticket-'+name, file:'CommitTicket.tla',property,find,replace});
export default [
  fault('truncate-seen','ProfileChecks','O!StrictWord(<<seen,update>>)','O!StrictWord(<<seen>>)'),
  fault('stale-refresh','ProfileChecks','StoreRefresh(before, now, 1)','StoreRefresh(before, now, 0)'),
  fault('abandoned-effects','OneTicket',"effects' = effects","effects' = IF abandon THEN attempt ELSE effects"),
  fault('old-provider','OneTicket',"provider' = cut","provider' = 0"),
  fault('stale-ticket','OneTicket',"exposed' = sealed","exposed' = 0"),
  fault('republish','OneTicket',"exposed' = exposed","exposed' = exposed+1"),
  fault('ref-survives','CompleteLog',"ref' = IF commit = 3 THEN \"clear\" ELSE ref","ref' = ref"),
  fault('lost-setup','CompleteLog','Log("layout-clean", "layout-setup")','<<>>'),
  fault('drop-passive','CompleteLog','Log("passive-clean", "passive-setup")','<<>>'),
  fault('layout-reentry','OneTicket',"provider' = cut","provider' = cut+1"),
  {...fault('blocked-layout','EnabledTurn','stage = "layout" /\\ stage\' = "passive"','FALSE /\\ stage\' = "passive"'), config:'CommitTicket.alt.cfg'},
];
