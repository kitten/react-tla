const file = 'DOMPluginContract.tla';
const module = 'DOMPlugins.tla';
export default [
  {name: 'dom-event-admits-right-click', file, module, property: 'SimpleTypes',
    find: 'event.kind = "click" /\\ event.button # 2', replace: 'event.kind = "click"'},
  {name: 'dom-event-change-on-capture', file, module, property: 'ChangeOnBubble',
    find: ' /\\ event.phase = "bubble"', replace: ''},
  {name: 'dom-event-change-before-simple', file, module, property: 'SimpleBeforeChange',
    find: 'simpleQueue \\o changeQueue', replace: 'changeQueue \\o simpleQueue'},
  {name: 'dom-event-change-on-capture-alt', file, config: 'DOMPlugins.alt.cfg', property: 'ChangeOnBubble',
    find: ' /\\ event.phase = "bubble"', replace: ''},
];
