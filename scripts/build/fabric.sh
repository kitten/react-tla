stamp=fabric

prepare_target() {
  git diff --quiet HEAD -- packages/react-native-renderer packages/react packages/react-reconciler
}

build_bundles() {
  node scripts/rollup/build.js react-native-renderer/fabric --type=RN_OSS_DEV,RN_OSS_PROD --unsafe-partial
  node scripts/rollup/build.js react/jsx-runtime,react/jsx-dev-runtime,react/compiler-runtime --type=NODE_DEV,NODE_PROD --unsafe-partial
}
