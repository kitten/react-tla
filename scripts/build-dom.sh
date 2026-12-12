#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root/.react/source"
pin=$(cat "$root/react.sha")
test "$(git rev-parse HEAD)" = "$pin"
test "$(cat "$root/.react/built.sha")" = "$pin"
host=packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js
git diff --quiet HEAD -- "$host"
saved=$(mktemp)
cp "$host" "$saved"
trap 'cp "$saved" "$host"; rm -f "$saved"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
node "$root/tree/l3/dom/instrument.mjs" "$host" "${1:-}"
if [ "$(uname -s)" = Darwin ]; then
  RTLA_JAVA=${RTLA_JAVA:-$(command -v java)}
  export RTLA_JAVA
  PATH="$root/scripts/react-build-bin:$PATH"
  export PATH
fi
stamp="$root/.react/dom.sha"
if [ -n "${1:-}" ]; then
  test "$(cat "$stamp")" = "$pin"
  package=build/node_modules/react-dom
  output=$(CDPATH= cd -- "${2:?pass a directory for the mutant bundles}" && pwd)
  backup=$(mktemp -d)
  mv "$package" "$backup/"
  trap 'cp "$saved" "$host"; rm -f "$saved"; rm -rf "$package"; mv "$backup/react-dom" "$package"; rmdir "$backup"' EXIT
else
  rm -f "$stamp"
fi
env RELEASE_CHANNEL=experimental node scripts/rollup/build.js react-dom/index,react-dom/client,react-dom.react-server --type=NODE_DEV,NODE_PROD --unsafe-partial
if [ -z "${1:-}" ]; then
  printf '%s\n' "$pin" > "$stamp"
else
  cp "$package"/cjs/react-dom-client.*.js "$output/"
fi
