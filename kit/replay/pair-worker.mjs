import { parentPort, workerData } from 'node:worker_threads';
import { gradePair } from '../reporting/report.mjs';

const result = await gradePair(workerData);
parentPort.postMessage(result);
