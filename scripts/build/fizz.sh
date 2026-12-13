stamp=fizz
package=build/node_modules/react-dom
mutant_bundle=react-dom-server.node
bundles=react-dom-server.node

prepare_target() {
  instrument_host packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js tree/l4/fizz/instrument.mjs "$mutation"
}
