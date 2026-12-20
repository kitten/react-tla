// @ref LLP 0293#b4
import { resolve } from 'node:path';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { checkRetainedPath } from './check-retained-path.mjs';

const artifacts = resolve('.react');
const { load } = openPinnedFlightNode(artifacts);
const { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
await checkRetainedPath(artifacts, renderToPipeableStream, createFromNodeStream);
