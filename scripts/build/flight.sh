stamp=flight
bundles=react.react-server,react-dom.react-server,react-server-dom-webpack-server.node,react-server-dom-webpack-client.node

prepare_target() {
  instrument_host packages/react-server/src/ReactFlightServer.js tree/l4/flight-server/instrument.mjs
  instrument_host packages/react-client/src/ReactFlightClient.js tree/l4/flight-client/instrument.mjs
}
