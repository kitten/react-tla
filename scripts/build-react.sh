#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
pin=$(cat "$root/react.sha")
checkout="$root/.react/source"
mkdir -p "$checkout"
rm -f "$root/.react/built.sha" "$root/.react/test-renderer.sha" "$root/.react/dom.sha"
cd "$checkout"

if [ ! -d .git ]; then
  git init -q
fi
if ! git cat-file -e "$pin^{commit}" 2>/dev/null; then
  git fetch --depth=1 https://github.com/facebook/react.git "$pin"
fi
git checkout --detach "$pin"
for patch in "$root"/patches/*.patch; do
  if git apply --reverse --check "$patch" 2>/dev/null; then
    continue
  fi
  git apply "$patch"
done

export COREPACK_HOME="$root/.react/corepack"
corepack yarn install --production=false --frozen-lockfile --non-interactive --cache-folder "$root/.react/yarn-cache"
if [ "$(uname -s)" = Darwin ]; then
  RTLA_JAVA=$(command -v java)
  export RTLA_JAVA
  PATH="$root/scripts/react-build-bin:$PATH"
  export PATH
fi

targets=react/index,react.react-server,react/jsx-runtime,react/jsx-dev-runtime,react/compiler-runtime,react-reconciler/index,react-reconciler/constants,scheduler/index,scheduler/unstable_mock
time env RELEASE_CHANNEL=experimental node scripts/rollup/build.js "$targets" --type=NODE_DEV,NODE_PROD
printf '%s\n' "$pin" > "$root/.react/built.sha"
sh "$root/scripts/build-test-renderer.sh"
sh "$root/scripts/build-dom.sh"
sh "$root/scripts/build-fizz.sh"
