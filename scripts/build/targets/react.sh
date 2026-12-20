stamp=$core_stamp
bundles=react/index,react.react-server,react/jsx-runtime,react/jsx-dev-runtime,react-jsx-runtime.react-server,react-jsx-dev-runtime.react-server,react/compiler-runtime,react-reconciler/index,react-reconciler/constants,scheduler/index,scheduler/unstable_mock

prepare_target() { :; }

build_bundles() {
  time env RELEASE_CHANNEL=experimental node scripts/rollup/build.js "$bundles" --type=NODE_DEV,NODE_PROD
}
