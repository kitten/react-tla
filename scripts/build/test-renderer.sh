stamp=test-renderer
package=build/node_modules/react-test-renderer
mutant_bundle=react-test-renderer
bundles=react-test-renderer

prepare_target() {
  instrument_host packages/react-test-renderer/src/ReactFiberConfigTestHost.js tree/l3/test/instrument.mjs "$mutation"
}
