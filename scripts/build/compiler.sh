prepare_target() { :; }

build_bundles() (
  cd compiler
  export COREPACK_HOME="$build_state/corepack"
  export CARGO_HOME="$build_state/cargo"
  corepack yarn install --production=false --frozen-lockfile --non-interactive --cache-folder "$build_state/yarn-cache"
  for workspace in babel-plugin-react-compiler babel-plugin-react-compiler-rust make-read-only-util react-compiler-runtime react-mcp-server; do
    corepack yarn workspace "$workspace" run build
  done
  node packages/react-forgive/scripts/build.mjs -t server
  cargo build --locked -p react_compiler_napi
  case $(uname -s) in
    Darwin) ext=dylib ;;
    Linux) ext=so ;;
    *) echo "Unsupported compiler addon platform" >&2; exit 1 ;;
  esac
  addon=packages/babel-plugin-react-compiler-rust/native/index.node
  cp "target/debug/libreact_compiler_napi.$ext" "$scratch/index.node"
  node -e 'require("node:assert/strict").equal(typeof require(process.argv[1]).compile, "function")' "$scratch/index.node"
  mv "$scratch/index.node" "$addon"
)
