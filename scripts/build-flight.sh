#!/bin/sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root/.react/source"
pin=$(cat "$root/react.sha")
test "$(git rev-parse HEAD)" = "$pin"
test "$(cat "$root/.react/built.sha")" = "$pin"
host=packages/react-server/src/ReactFlightServer.js
client=packages/react-client/src/ReactFlightClient.js
git diff --quiet HEAD -- "$host" "$client"
saved=$(mktemp -d)
cp "$host" "$saved/server"
cp "$client" "$saved/client"
trap 'cp "$saved/server" "$host"; cp "$saved/client" "$client"; rm -r "$saved"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
rm -f "$root/.react/flight.sha"
node "$root/tree/l4/flight-server/instrument.mjs" "$host"
node "$root/tree/l4/flight-client/instrument.mjs" "$client"
if [ "$(uname -s)" = Darwin ]; then
  RTLA_JAVA=${RTLA_JAVA:-$(command -v java)}
  export RTLA_JAVA
  PATH="$root/scripts/react-build-bin:$PATH"
  export PATH
fi
env RELEASE_CHANNEL=experimental node scripts/rollup/build.js react.react-server,react-dom.react-server,react-server-dom-webpack-server.node,react-server-dom-webpack-client.node --type=NODE_DEV,NODE_PROD --unsafe-partial
printf '%s\n' "$pin" > "$root/.react/flight.sha"
