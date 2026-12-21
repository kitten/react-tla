import {expect, test} from 'vitest';
import {checkObservations} from '../../src/models/replay/check-observations.mjs';

const check = (traces, rejects = []) => checkObservations('l3/dom-hints/DOMHints', traces, {rejects});
const initial = {state: {step: 0}};
const impossible = {state: {step: 2}};

test('observation batches require positive evidence even when a control rejects', () => {
  expect(() => check([], [[impossible]])).toThrow('no positive observations');
  expect(() => check([[]])).toThrow('empty observation trace');
  expect(() => check([[initial]], [[impossible]])).not.toThrow();
});

test('a matching prefix or rejected suffix cannot hide an empty observation', () => {
  for (const missing of [{}, {stats: {step: 1}}, {state: {}}, {state: {step: undefined}}, null]) {
    expect(() => check([[initial, missing]])).toThrow('empty observation at index 1');
    expect(() => check([[initial]], [[missing, impossible]])).toThrow('empty observation at index 0');
  }
});
