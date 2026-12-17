const file = 'DOMReplayBridge.tla';
const property = 'RefinesHandoff';
export default [
  {file, property, name: 'forget-notification',
    find: 'phase = "click" -> Abstract!Notify', replace: 'phase = "click" -> UNCHANGED <<host, inputs, queue, log>>'},
  {file, property, config: 'DOMReplayBridge.alt.cfg', name: 'forget-queued-service',
    find: 'phase = "service" -> Abstract!Replay', replace: 'phase = "service" -> UNCHANGED <<host, inputs, queue, log>>'},
];
