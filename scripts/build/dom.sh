stamp=dom
package=build/node_modules/react-dom
mutant_bundle=react-dom-client
bundles=react-dom/index,react-dom/client,react-dom.react-server

prepare_target() {
  instrument_host packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js tree/l3/dom/instrument.mjs "$mutation"
}
