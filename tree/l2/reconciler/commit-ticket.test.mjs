import {test, expect} from 'vitest';
import {observeTicket, validateTicket} from './observe-ticket.mjs';

for (const source of ['main','release']) for (const mode of ['development','production']) {
  test('commit ticket ' + source + ' ' + mode, () => {
    for (const depth of [1,2]) for (const strict of [false,true]) {
      const word = observeTicket(source,mode,depth,strict);
      const check = rows => validateTicket(rows,depth,strict && mode === 'development');
      check(word);
      for (const bad of [word.slice(0,-1), [...word,word[2]], word.with(1,{...word[1],id:1}),
        word.with(2,{...word[2],events:word[2].events.slice(1)}),
        word.with(0,{...word[0],events:word[0].events.filter(([kind])=>kind!=='attach')})]) {
        expect(()=>check(bad)).toThrow();
      }
    }
  });
}
