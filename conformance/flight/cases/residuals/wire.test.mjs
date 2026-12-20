import {expect, test} from 'vitest';
import {dateMarker, transportReceipt} from './wire.mjs';

const prefix = 'a:R\n0:{"ordinary":"ok","stream":"$a"}\na:T2,u1a:T2,u2';
const receipt = text => transportReceipt(Buffer.from(text), 'production');

test('Date checks the literal slot before Flight reference resolution', () => {
  expect(dateMarker(Buffer.from(':N12.5\n0:{"d":null}\n'), 'record', 'development')).toBe('null');
  expect(dateMarker(Buffer.from('0:"$Dnull"\n'), 'bare', 'production')).toBe('Dnull');
  for (const word of ['1:null\n0:{"d":"$1"}\n', '0:{"d":"$1"}\n', '0:{"d":null,"extra":"$Dnull"}\n']) {
    expect(() => dateMarker(Buffer.from(word), 'record', 'production')).toThrow();
  }
});

test('count complete Flight units and the terminal only on the referenced stream', () => {
  expect(receipt(prefix)).toEqual({receipt: 3, transport: 'interrupted', effect: 'interruption'});
  expect(receipt(prefix + 'a:C\n')).toEqual({receipt: 4, transport: 'complete', effect: 'done'});
  expect(receipt(prefix + 'a:E{"digest":"stream-failed"}\n').effect).toBe('producer error');
  expect(transportReceipt(Buffer.from(':N12.5\n' + prefix), 'development')).toEqual(receipt(prefix));
  for (const word of [
    ':N12.5\n' + prefix, prefix.replace('$a', '$b'), prefix.replace('a:T2,u1', 'b:T2,u1'),
    prefix.replace('T2,u1', 'T3,u1'), prefix.replace('u2', 'u1'), prefix.slice(0, -1),
    prefix + '9:"extra"\n', prefix + '9:"extra"\na:C\n', prefix + 'a:C\n9:"extra"\n',
    prefix + 'b:C\n', prefix + 'a:C', prefix + 'a:C\na:C\n', prefix + 'a:E{"digest":"wrong"}\n',
  ]) {
    expect(() => receipt(word), word).toThrow();
  }
});
