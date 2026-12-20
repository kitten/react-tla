#!/bin/sh
set -eu

usage() {
  cat <<'USAGE'
Usage: pnpm build <react|dom|fizz|fizz-platforms|test-renderer|fabric|flight|helpers|compiler|devtools>
       pnpm build <dom|test-renderer> <mutant> <absolute-output-directory>
       pnpm build fizz <mutant-output-directory>
USAGE
}

target=${1:-}
case $target in
  --help|-h) usage; exit 0 ;;
  react|fabric|flight|helpers|compiler|devtools|fizz-platforms) test "$#" -eq 1 ;;
  dom|test-renderer)
    test "$#" -eq 1 || { test "$#" -eq 3 && test -n "$2" && test -n "$3"; } ;;
  fizz) test "$#" -eq 1 || { test "$#" -eq 2 && test -n "$2"; } ;;
  *) false ;;
esac || { usage >&2; exit 2; }
shift

root=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
build_state=$root/.react
checkout=$build_state/source
core_stamp=$build_state/built.sha
modules=build/node_modules
pin=$(cat "$root/react.sha")

# Rollup writes shared packages even when a caller asks for just one target.
mkdir -p "$build_state"
lock=$build_state/build.lock
if ! mkdir "$lock"; then
  echo "Another React build holds $lock" >&2
  exit 1
fi
trap 'rmdir "$lock"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

rollup_node() {
  bundles=$1
  shift
  RELEASE_CHANNEL=experimental node scripts/rollup/build.js "$bundles" --type=NODE_DEV,NODE_PROD "$@"
}

prepare_checkout() {
  mkdir -p "$checkout"
  rm -f "$core_stamp" "$build_state/test-renderer.sha" "$build_state/dom.sha"
  cd "$checkout"
  if [ ! -d .git ]; then
    git init -q
  fi
  if ! git cat-file -e "$pin^{commit}" 2>/dev/null; then
    git fetch --depth=1 https://github.com/facebook/react.git "$pin"
  fi
  git checkout --detach "$pin"
  for patch in "$root"/patches/*.patch; do
    if ! git apply --reverse --check "$patch" 2>/dev/null; then
      git apply "$patch"
    fi
  done
  export COREPACK_HOME="$build_state/corepack"
  corepack yarn install --production=false --frozen-lockfile --non-interactive --cache-folder "$build_state/yarn-cache"
}

configure_java() {
  if [ "$(uname -s)" = Darwin ]; then
    RTLA_JAVA=${RTLA_JAVA:-$(command -v java)}
    PATH="$root/scripts/build/java-bin:$PATH"
    export RTLA_JAVA PATH
  fi
}

restore_build() {
  result=$?
  restored=1
  if [ -d "$scratch/overlay" ]; then
    cp -R "$scratch/overlay/." . || restored=0
  fi
  if [ -n "$package" ] && [ -d "$scratch/package" ]; then
    rm -rf "$package" && mv "$scratch/package" "$package" || restored=0
  fi
  if [ "$restored" -eq 1 ]; then
    if [ "$result" -eq 0 ] && [ "$completed" -eq 1 ] && [ -z "$mutation" ]; then
      printf '%s\n' "$pin" > "$scratch/stamp" && mv "$scratch/stamp" "$stamp" || result=1
    fi
    rm -rf "$scratch" || result=1
  else
    printf 'React build backup preserved at %s\n' "$scratch" >&2
    result=1
  fi
  exit "$result"
}

instrument_host() {
  host=$1
  instrument=$2
  shift 2
  git diff --quiet HEAD -- "$host"
  mkdir -p "$scratch/overlay/$(dirname "$host")"
  cp "$host" "$scratch/saved-host"
  mv "$scratch/saved-host" "$scratch/overlay/$host"
  node "$root/$instrument" "$host" "$@"
}

build_target() (
  target=$1
  shift
  output=
  mutation=${1:-}
  if [ "$target" = fizz ] && [ -n "$mutation" ]; then
    output=$(CDPATH= cd -- "$mutation" && pwd -P)
  fi
  cd "$checkout"
  test "$(git rev-parse HEAD)" = "$pin"
  if [ "$target" != react ]; then
    test "$(cat "$core_stamp")" = "$pin"
  fi

  package=
  stamp=$build_state/$target.sha
  prepare_target() { instrument_host "$host" "$instrument" "$mutation"; }
  build_bundles() { rollup_node "$bundles" --unsafe-partial; }
  . "$root/scripts/build/targets/$target.sh"
  scratch=$(mktemp -d "$build_state/build.XXXXXXXX")
  completed=0
  trap restore_build EXIT
  trap 'exit 130' INT
  trap 'exit 143' TERM

  if [ -n "$mutation" ]; then
    test "$(cat "$stamp")" = "$pin"
    if [ "$target" != fizz ]; then
      output=$(CDPATH= cd -- "$2" && pwd -P)
    fi
    for dir in "$checkout/build" "$root/node_modules" "$root/harness/node_modules"; do
      [ -d "$dir" ] || continue
      bundle_root=$(CDPATH= cd -- "$dir" && pwd -P)
      case "$output/" in
        "$bundle_root/"*) echo "Choose a mutant output directory outside $bundle_root" >&2; exit 2 ;;
      esac
    done
  fi
  prepare_target
  if [ -n "$mutation" ]; then
    mv "$package" "$scratch/package"
  elif [ "$target" = react ]; then
    # A full Rollup build removes the old build directory.
    rm -f "$build_state/devtools.sha" "$build_state/fizz.sha" "$build_state/fizz-platforms.sha" "$build_state/fabric.sha" "$build_state/flight.sha" "$build_state/helpers.sha" "$build_state/compiler.sha"
  else
    rm -f "$stamp"
  fi
  build_bundles
  if [ -n "$mutation" ]; then
    for bundle in "$package"/cjs/"$mutant_bundle".*.js; do
      destination=$output/${bundle##*/}
      if [ -L "$destination" ]; then
        echo "Choose a mutant output directory without a bundle symlink at $destination" >&2
        exit 2
      fi
      cp "$bundle" "$destination"
    done
  fi
  completed=1
)

if [ "$target" = react ]; then
  prepare_checkout
fi
configure_java
# The helper and compiler replays render their controls through the legacy Node wrapper.
case $target in
  helpers|compiler)
    if [ ! -f "$build_state/fizz-platforms.sha" ] || [ "$(cat "$build_state/fizz-platforms.sha")" != "$pin" ]; then
      build_target fizz-platforms
    fi ;;
esac
build_target "$target" "$@"
if [ "$target" = react ]; then
  build_target test-renderer
  build_target dom
  build_target fizz
fi
