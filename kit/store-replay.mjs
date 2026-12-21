import { readFileSync } from 'node:fs';
import { checkModule } from '../src/checker/checker.mjs';
import { replayWordTrace, tlaTraceValue } from './host-replay.mjs';
import { legacyStoreStrings, recordedCodec, replayValues, restoreValue, storeText, tagWord } from './trace-tags.mjs';

const modules = Object.fromEntries(['ExternalStoreContract.tla', 'StrictModeContract.tla'].map(file =>
  [file, readFileSync(new URL('../public/contracts/' + file, import.meta.url), 'utf8')]));
const config = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ';
const storeModel = {
  model: 'StoreReplay', modules, cursorStart: 0,
  safetyConfig: config + 'StoreAgreement\n', acceptConfig: config + 'NeverAccepted\n',
};

function tokenType(value) {
  if (typeof value === 'string' || typeof value === 'boolean' ||
      (Number.isSafeInteger(value) && !Object.is(value, -0))) return typeof value;
  throw new TypeError('Use snapshotToken to map snapshots to Object.is classes of one TLA value kind');
}

// @ref LLP 0443#b1
export function storeReplayModel(rows, project, raw = rows, encodeText = String) {
  const table = new Map();
  let kind;
  for (const [i, row] of rows.entries()) {
    if (typeof raw[i].text !== 'string' || row.snapshots.length !== 1 ||
        !Object.is(row.snapshot, row.snapshots[0])) {
      throw new TypeError('Store replay requires one recorded reader and committed text on every row');
    }
    kind ??= tokenType(row.snapshot);
    for (const [j, token] of [row.snapshot, ...row.gap].entries()) {
      if (tokenType(token) !== kind) throw new TypeError('Use a single TLA value kind for snapshot tokens');
      if (!table.has(token)) {
        const value = j ? raw[i].gap[j - 1] : raw[i].snapshot;
        const text = project(restoreValue(value, token));
        if (typeof text !== 'string') throw new TypeError('project must return the expected text');
        table.set(token, encodeText(text));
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
  return {...storeModel, renderModule};
}

// @ref LLP 0457#b2
export function replayStoreTrace({ rows, reactVersion, project = String, reactTlaRevision,
  events, requiredEvents, codec = recordedCodec(rows), valueFields = [] }) {
  // Treat snapshot, the reader list and the StrictMode window as one alphabet.
  // A projected legacy token can still be used with its original domain.
  const raw = rows;
  const readerFields = ['snapshot', 'snapshots', 'gap', 'gapTrace'];
  if (codec || readerFields.some(field => valueFields.includes(field))) valueFields = [...valueFields, ...readerFields];
  else rows = legacyStoreStrings(raw);
  valueFields = [...valueFields, 'text'];
  // Let word replay check the event requirements before running caller code.
  let model;
  function renderModule(word) {
    model ??= storeReplayModel(replayValues({rows, codec, valueFields, store:true}).rows, project, raw, tagWord());
    return model.renderModule(word);
  }
  const last = rows.at(-1);
  const replay = replayWordTrace({
    rows, reactVersion, reactTlaRevision, events, requiredEvents, codec, valueFields,
    projection: 'drained', ...storeModel, renderModule, checkModule,
    properties: ['StoreAgreement'],
    faults: { StoreAgreement: (_, tampered) => renderModule(tampered) },
    tamperedRows: rows.length ? rows.with(-1, { ...last, text: last.text + '!' }) : [],
  }, storeText);
  if (replay.claim) replay.claim.projection = 'drained';
  if (!replay.accepted && replay.runs?.pristine.status === 12 &&
      /StoreAgreement/.test(replay.runs.pristine.output)) {
    replay.reason = '0443#b1 StoreAgreement failed for the drained projection or StrictMode replay window';
  }
  return replay;
}
