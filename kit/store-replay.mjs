import { readFileSync } from 'node:fs';
import { checkModule } from '../scripts/checker.mjs';
import { replayWordTrace, tlaTraceValue } from './host-replay.mjs';

const modules = Object.fromEntries(['ExternalStoreContract.tla', 'StrictModeContract.tla'].map(file =>
  [file, readFileSync(new URL('../public/contracts/' + file, import.meta.url), 'utf8')]));

function tokenType(value) {
  if (typeof value === 'string' || typeof value === 'boolean' ||
      (Number.isSafeInteger(value) && !Object.is(value, -0))) return typeof value;
  throw new TypeError('Use snapshotToken to map snapshots to Object.is classes of one TLA value kind');
}

// @ref LLP 0443#b1
export function storeReplayModel(rows, project) {
  const table = new Map();
  let kind;
  for (const row of rows) {
    if (typeof row.text !== 'string' || row.snapshots.length !== 1 ||
        !Object.is(row.snapshot, row.snapshots[0])) {
      throw new TypeError('Store replay requires one recorded reader and committed text on every row');
    }
    kind ??= tokenType(row.snapshot);
    for (const token of [row.snapshot, ...row.gap]) {
      if (tokenType(token) !== kind) throw new TypeError('Use a single TLA value kind for snapshot tokens');
      if (!table.has(token)) {
        const text = project(token);
        if (typeof text !== 'string') throw new TypeError('project must return the expected text');
        table.set(token, text);
      }
    }
  }
  const cases = Array.from(table, ([token, text]) =>
    'token = ' + tlaTraceValue(token) + ' -> ' + tlaTraceValue(text));
  const renderModule = word => String.raw`---- MODULE StoreReplay ----
EXTENDS Integers, Sequences
VARIABLE cursor
Store == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- cursor
Strict == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- cursor
Word == ${word}
Project(token) == CASE ${cases.join('\n                    [] ')}
WindowAt(i) ==
  LET row == Word[i]
  IN IF Len(row.gap) = 0 THEN "gapTrace" \notin DOMAIN row
     ELSE IF "gapTrace" \notin DOMAIN row \/ row.kind # "frame" \/
             i # 1 \/ i >= Len(Word) \/ Len(row.gap) # 1 THEN FALSE
     ELSE LET next == Word[i+1]
              mount == Strict!Event(TRUE, TRUE, "mount", row.snapshot,
                <<>>, <<<<"setup", "store">>>>, row.gapTrace,
                Strict!Window("store", "seen", row.gap[1]))
              update == Strict!Event(TRUE, TRUE, "update", next.snapshot,
                <<>>, <<>>, <<>>, Strict!NoWindow)
          IN /\ next.kind = "frame" /\ Strict!Allows(mount) /\ Strict!Follows(mount, update)
Valid(i) ==
  /\ WindowAt(i)
  /\ Word[i].kind = "drained" => Store!Projected(Word[i].snapshot, Word[i].text, Project)
Init == cursor = 0
Next == /\ cursor < Len(Word) /\ cursor' = cursor + 1
StoreAgreement == IF cursor = 0 THEN TRUE ELSE Valid(cursor)
NeverAccepted == cursor # Len(Word) \/ ~(\A i \in 1..Len(Word) : Valid(i))
====
`;
  const config = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ';
  return {
    model: 'StoreReplay', modules, renderModule,
    safetyConfig: config + 'StoreAgreement\n', acceptConfig: config + 'NeverAccepted\n',
  };
}

export function replayStoreTrace({ rows, reactVersion, project = String, reactTlaRevision }) {
  const model = storeReplayModel(rows, project);
  const last = rows.at(-1);
  const replay = replayWordTrace({
    rows, reactVersion, reactTlaRevision, projection: 'drained', ...model, checkModule,
    properties: ['StoreAgreement'],
    faults: { StoreAgreement: (_, tampered) => model.renderModule(tampered) },
    tamperedRows: rows.with(-1, { ...last, text: last.text + '!' }),
  });
  if (replay.claim) replay.claim.projection = 'drained';
  if (!replay.accepted && replay.runs?.pristine.status === 12 &&
      /StoreAgreement/.test(replay.runs.pristine.output)) {
    replay.reason = '0443#b1 StoreAgreement failed for the drained projection or StrictMode replay window';
  }
  return replay;
}
