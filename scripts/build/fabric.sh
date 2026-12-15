stamp=fabric

prepare_target() {
  git diff --quiet HEAD -- packages/react-native-renderer packages/react packages/react-reconciler
}

build_bundles() {
  partial_rollup react-native-renderer/fabric RN_OSS_DEV,RN_OSS_PROD
  partial_rollup "$runtimes" "$node_types"
}
