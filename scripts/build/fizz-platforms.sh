bundles=react-dom-server-legacy.node,react-dom-server-legacy.browser,react-dom-server.browser,react-dom-server.edge,react-dom-server.bun,react-markup,react-server-dom-fb

prepare_target() { :; }

build_bundles() {
  RELEASE_CHANNEL=experimental node scripts/rollup/build.js "$bundles" \
    --type=NODE_DEV,NODE_PROD,BUN_DEV,BUN_PROD,FB_WWW_DEV,FB_WWW_PROD --unsafe-partial
}
