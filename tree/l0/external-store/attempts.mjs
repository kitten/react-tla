import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tlaTraceValue} from '../../../kit/host-replay.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';
import {captureSelectorWord, inputs, validateSelectorWord} from '../../l5/library-contracts/selector-attempts.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();

const modules = {
  ExternalStoreContract: readFileSync(new URL('../../../public/contracts/ExternalStoreContract.tla', import.meta.url), 'utf8'),
  StoreAttemptEnvironment: readFileSync(new URL('../../../public/environments/StoreAttemptEnvironment.tla', import.meta.url), 'utf8'),
};

// @ref LLP 0447#b1
async function accepts({history, rows, word}) {
  const result = await check({
    source: String.raw`---- MODULE BindingReplay ----
EXTENDS Naturals, Sequences
A == INSTANCE StoreAttemptEnvironment
History == ${tlaTraceValue(history)}
Rows == ${tlaTraceValue(rows)}
Drains == ${tlaTraceValue(word)}
Label(token, p, c) ==
  CASE p = 0 /\ c = 0 -> IF token = "0" THEN "0/0/0" ELSE "1/0/0"
    [] p = 1 /\ c = 2 -> IF token = "0" THEN "0/1/2" ELSE "1/1/2"
    [] OTHER -> "unexpected"
Token(epoch, selector) ==
  LET n == History[epoch+1]
      bit == IF selector = 0 THEN n % 2 ELSE n \div 2
  IN IF bit = 0 THEN "0" ELSE "1"
Select(epoch, selector, p, c) == Label(Token(epoch, selector), p, c)
Project(row, token) == Label(token, row.props, row.context)
VARIABLE cursor
Init == cursor = 1
Next == cursor < Len(Rows) + Len(Drains) /\ cursor' = cursor + 1
Agrees ==
  IF cursor <= Len(Rows)
  THEN LET row == Rows[cursor]
       IN /\ A!Sample(row, Select)
          /\ row.sampled = Token(row.epoch, row.selector)
          /\ A!Publication(row, SubSeq(Rows, 1, cursor-1), row.text, Project)
  ELSE LET end == Drains[cursor - Len(Rows)]
           expected == CASE end.op = "unmount" -> <<>>
                         [] end.op = "remount" -> <<"1:2">>
                         [] end.op = "single" -> <<"1:1">>
                         [] OTHER -> <<"1:1","2:1">>
       IN A!Drain(end.pending, <<>>, expected, end.active)
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules[name],
  });
  if (result.status === 'success') {
    assert.equal(result.distinctStates, rows.length + word.length, 'Incomplete observation scan');
    return true;
  }
  assert.equal(result.status, 'invariant-violation', result.failure?.message ?? JSON.stringify(result));
  assert.equal(result.violation.name, 'Agrees');
  return false;
}

const captures = [];
for (const options of [{first: 1, latest: 3}, {first: 2, latest: 0}]) {
  const schedule = inputs(options);
  const observed = await captureSelectorWord(source, mode, schedule);
  validateSelectorWord(schedule, observed);
  assert(await accepts(observed), '0447#b2 selector history');
  for (const mutate of [
    o => { o.rows[2].text = 'stale'; },
    o => { o.rows[2].returned = '0'; },
    o => { o.word.at(-1).active = ['1:2']; },
    o => { o.word[0].active.push('1:1'); },
    o => { o.word.find(r => r.op === 'queue').pending = ['notify']; },
  ]) {
    const altered = structuredClone(observed);
    mutate(altered);
    assert.throws(() => validateSelectorWord(schedule, altered), assert.AssertionError);
    assert(!await accepts(altered), '0447#b2 accepted a corrupted projection');
  }
  for (const mutate of [
    o => { o.word[2].attempts = []; },
    o => { o.word[11].text = ['old']; },
    o => { o.rows[1].commit++; },
    o => { o.rows[3].reused = false; },
    o => { o.word.splice(4, 1); },
    o => { o.word.push(o.word.at(-1)); },
  ]) {
    const altered = structuredClone(observed);
    mutate(altered);
    assert.throws(() => validateSelectorWord(schedule, altered), assert.AssertionError);
  }
  captures.push({schedule, ...observed});
}
console.log(JSON.stringify({source, mode, captures}));
