export default [
  {
    name: 'limit PublishAny to all classes together',
    file: '../../../public/environments/UpdateQueueEnvironment.tla',
    config: 'UpdateQueuePublishAnyCheck.alt.cfg',
    find: '(SUBSET Classes) \\ {{}}',
    replace: '{Classes}',
    property: 'CoversEveryPublication',
  },
  {
    name: 'urgent request uses a non-Sync class',
    file: '../../../public/environments/UpdateQueueEnvironment.tla',
    module: 'UpdateQueueEnvironmentCheck.tla',
    find: 'Queue!Submit(request, Sync, calculations)',
    replace: 'Queue!Submit(request, "urgent-other", calculations)',
    property: 'UrgentSharesSync',
  },
  {
    name: 'deferred request collapses into Sync on two deferred classes',
    file: '../../../public/environments/UpdateQueueEnvironment.tla',
    config: 'UpdateQueueEnvironmentCheck.alt.cfg',
    find: 'Queue!Submit(request, requestClass, calculations)',
    replace: 'Queue!Submit(request, Sync, calculations)',
    property: 'UrgentSharesSync',
  },
  {
    name: 'replace value instead of folding submission order',
    file: 'UpdateQueueEnvironmentCheck.tla',
    find: 'ApplyRequest(current, request) == Append(current, request.id)',
    replace: 'ApplyRequest(current, request) == <<request.id>>',
    property: 'QuiescentMatchesSubmissionOrder',
  },
];
