const file = '../../../public/environments/ExternalStoreEnvironment.tla';
const fault = (name, property, find, replace) => ({
  name, file, config: 'StorePublication.cfg', property, find, replace,
});
export default [
  fault('store-accept-wrong-return', 'SampleAndReview', 'Store!Reading(current, returned)', 'Store!Reading(returned, returned)'),
  fault('store-yield-during-retry', 'SampleAndReview', '~(yielding /\\ retryNeeded)', 'TRUE'),
  fault('store-publish-rejected-review', 'SampleAndReview', 'IF retry THEN "idle" ELSE "ready"', '"ready"'),
  fault('store-drop-install-refresh', 'RefreshAndDelivery', "retryNeeded' = requested", "retryNeeded' = FALSE"),
  fault('store-clear-queued-work', 'RefreshAndDelivery', 'retryNeeded \\/ requested', 'requested'),
  fault('store-forget-replaced-listener', 'ListenerIdentity', "subscription' = desired", "subscription' = subscription"),
  fault('store-trust-independent-text', 'PublishedProjection', 'Store!Projected(sampled, text, Project)', 'TRUE'),
];
