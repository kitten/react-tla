import {JSDOM} from 'jsdom';
import {expect, test} from 'vitest';
import {watchWindowErrors} from './window-errors.mjs';

test('an exception after a scheduled listener records its delivery still invalidates the trace', async () => {
  const {window} = new JSDOM('<button></button>');
  try {
    const finish = watchWindowErrors(window);
    const button = window.document.querySelector('button');
    const deliveries = [];
    button.addEventListener('click', event => {
      deliveries.push(event.type);
      throw Error('failed after delivery');
    });
    await Promise.resolve().then(() => button.click());
    expect(deliveries).toEqual(['click']);
    expect(finish).toThrow('failed after delivery');
  } finally {
    window.close();
  }
});

test('window reports stay local to their program and preserve the reported message', () => {
  const {window} = new JSDOM();
  try {
    const first = watchWindowErrors(window);
    const report = () => window.dispatchEvent(new window.ErrorEvent('error', {message: 'failed replay', cancelable: true}));
    expect(report()).toBe(false);
    expect(first).toThrow('failed replay');
    expect(report()).toBe(true);
    expect(watchWindowErrors(window)).not.toThrow();
  } finally {
    window.close();
  }
});
