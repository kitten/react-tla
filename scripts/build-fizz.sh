#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
output=
if [ -n "${1:-}" ]; then
  output=$(CDPATH= cd -- "$1" && pwd)
fi
cd "$root/.react/source"
pin=$(cat "$root/react.sha")
test "$(git rev-parse HEAD)" = "$pin"
test "$(cat "$root/.react/built.sha")" = "$pin"
host=packages/react-dom-bindings/src/server/ReactFizzConfigDOM.js
git diff --quiet HEAD -- "$host"
saved=$(mktemp)
cp "$host" "$saved"
trap 'cp "$saved" "$host"; rm -f "$saved"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
package=build/node_modules/react-dom
stamp="$root/.react/fizz.sha"
if [ -n "${1:-}" ]; then
  test "$(cat "$stamp")" = "$pin"
  backup=$(mktemp -d)
  mv "$package" "$backup/"
  trap 'cp "$saved" "$host"; rm -f "$saved"; rm -rf "$package"; mv "$backup/react-dom" "$package"; rmdir "$backup"' EXIT
else
  rm -f "$stamp"
fi
node "$root/tree/l4/fizz/instrument.mjs" "$host" "${1:-}"
if [ "$(uname -s)" = Darwin ]; then
  RTLA_JAVA=${RTLA_JAVA:-$(command -v java)}
  export RTLA_JAVA
  PATH="$root/scripts/react-build-bin:$PATH"
  export PATH
fi
env RELEASE_CHANNEL=experimental node scripts/rollup/build.js react-dom-server.node --type=NODE_DEV,NODE_PROD --unsafe-partial
if [ -z "${1:-}" ]; then
  printf '%s\n' "$pin" > "$stamp"
else
  cp "$package"/cjs/react-dom-server.node.*.js "$output/"
fi
