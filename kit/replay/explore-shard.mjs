import { parentPort, workerData } from 'node:worker_threads';
import { exploreShard } from './explore.mjs';

parentPort.postMessage(await exploreShard(workerData));
