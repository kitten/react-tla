stamp=$core_stamp
bundles=react/index,react.react-server,$runtimes,react-reconciler/index,react-reconciler/constants,scheduler/index,scheduler/unstable_mock

build_bundles() {
  time env RELEASE_CHANNEL=experimental node "$rollup" "$bundles" --type="$node_types"
}
