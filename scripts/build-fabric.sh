#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root/.react/source"
pin=$(cat "$root/react.sha")
test "$(git rev-parse HEAD)" = "$pin"
test "$(cat "$root/.react/built.sha")" = "$pin"
git diff --quiet HEAD -- packages/react-native-renderer packages/react packages/react-reconciler
rm -f "$root/.react/fabric.sha"
if [ "$(uname -s)" = Darwin ]; then
  RTLA_JAVA=${RTLA_JAVA:-$(command -v java)}
  export RTLA_JAVA
  PATH="$root/scripts/react-build-bin:$PATH"
  export PATH
fi
node scripts/rollup/build.js react-native-renderer/fabric --type=RN_OSS_DEV,RN_OSS_PROD --unsafe-partial
node scripts/rollup/build.js react/jsx-runtime,react/jsx-dev-runtime,react/compiler-runtime --type=NODE_DEV,NODE_PROD --unsafe-partial
printf '%s\n' "$pin" > "$root/.react/fabric.sha"
