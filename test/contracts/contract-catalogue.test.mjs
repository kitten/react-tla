import { existsSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { filesUnder, read } from '../../src/checker/specs.mjs';
import { contracts, publicRoot, tree } from '../../src/contracts/public-contracts.mjs';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const cataloguePath = join(publicRoot, 'contract-catalogue.json');
const guidePath = join(repoRoot, 'llp/0331-contract-catalogue.guide.md');
const reactPin = read(join(repoRoot, 'react.sha')).trim();

const validSourceTags = new Set(['DOCUMENTED', 'TESTED', 'COMMENTED', 'OBSERVED', 'DERIVED']);
const validSafetyOrProgress = new Set(['safety', 'safety + progress']);
const expectedColumns = [
  'Module',
  'Directory',
  'Callable relations',
  'Shape',
  'Direction of use',
  'Premises',
  'Safety or progress',
  'Source tag',
  'Owning LLP',
  'React pin',
];

function stripTlaComments(source) {
  return source
    .replace(/\(\*[\s\S]*?\*\)/g, ' ')
    .replace(/\\\*[^\n]*/g, ' ');
}

function uncode(cell) {
  const trimmed = cell.trim();
  const match = /^`([^`]+)`$/.exec(trimmed);
  return match ? match[1] : trimmed;
}

function parseProseCatalogue(markdown) {
  const heading = '## Contract catalogue table';
  const start = markdown.indexOf(heading);
  if (start < 0) throw new Error(`Missing "${heading}" section`);
  const after = markdown.slice(start + heading.length);
  const nextSection = after.search(/\n## /);
  const section = nextSection >= 0 ? after.slice(0, nextSection) : after;
  const lines = section
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'));

  if (lines.length < 3) throw new Error('Contract catalogue table has no rows');

  const splitRow = (line) => {
    if (!line.startsWith('|') || !line.endsWith('|')) {
      throw new Error(`Malformed table row: ${line}`);
    }
    return line.slice(1, -1).split('|').map((cell) => cell.trim());
  };

  const headers = splitRow(lines[0]);
  const rows = [];
  for (const line of lines.slice(2)) {
    const cells = splitRow(line);
    if (cells.length !== headers.length) {
      throw new Error(`Row column count mismatch: ${line}`);
    }
    const [
      moduleCell,
      directoryCell,
      callableCell,
      shapeCell,
      directionCell,
      premisesCell,
      safetyCell,
      sourceTagCell,
      owningLlpCell,
      pinCell,
    ] = cells;

    const callableRelations = callableCell === 'not a library interface'
      ? 'not a library interface'
      : callableCell.split(',').map((part) => uncode(part)).filter(Boolean);

    const premises = premisesCell
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = /^@ref LLP (\d{4}#[\w-]+)$/.exec(part);
        if (!match) throw new Error(`Invalid premise cell token "${part}" in ${moduleCell}`);
        return match[1];
      });

    const owningLinks = owningLlpCell
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const match = /^\[(\d{4})\]\(([\w.-]+\.md)\)$/.exec(part);
        if (!match) throw new Error(`Invalid owning LLP link "${part}" in ${moduleCell}`);
        return { id: match[1], file: match[2] };
      });

    rows.push({
      module: uncode(moduleCell),
      directory: uncode(directoryCell),
      callableRelations,
      shape: shapeCell,
      directionOfUse: directionCell,
      premises,
      safetyOrProgress: safetyCell,
      sourceTag: uncode(sourceTagCell),
      owningLinks,
      owningLlp: owningLinks.map((item) => item.id).join(', '),
      reactPin: uncode(pinCell),
    });
  }

  return { headers, rows };
}

const expectedExclusionsColumns = [
  'Module',
  'Operator signatures',
  'Non-guarantees',
];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseExclusionsTable(markdown) {
  const heading = '## Public contract exclusions and signatures';
  const start = markdown.indexOf(heading);
  if (start < 0) throw new Error(`Missing "${heading}" section`);
  const after = markdown.slice(start + heading.length);
  const nextSection = after.search(/\n## /);
  const section = nextSection >= 0 ? after.slice(0, nextSection) : after;
  const lines = section
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('|'));

  if (lines.length < 3) throw new Error('Public contract exclusions and signatures table has no rows');

  const splitRow = (line) => {
    if (!line.startsWith('|') || !line.endsWith('|')) {
      throw new Error(`Malformed table row: ${line}`);
    }
    return line.slice(1, -1).split('|').map((cell) => cell.trim());
  };

  const headers = splitRow(lines[0]);
  const rows = [];
  for (const line of lines.slice(2)) {
    const cells = splitRow(line);
    if (cells.length !== headers.length) {
      throw new Error(`Exclusions row column count mismatch: ${line}`);
    }
    const [moduleCell, sigCell, nonGuaranteesCell] = cells;
    const operatorSignatures = sigCell
      .split(';')
      .map((part) => uncode(part))
      .filter(Boolean);
    const nonGuarantees = nonGuaranteesCell
      .split('; ')
      .map((part) => part.trim())
      .filter(Boolean);
    rows.push({
      module: uncode(moduleCell),
      operatorSignatures,
      nonGuarantees,
    });
  }

  return { headers, rows };
}

function validateContractCatalogue({
  contractFiles,
  catalogue,
  proseMarkdown,
  llpDocs,
  publicContracts,
  expectedPin,
  readModule,
}) {
  const errors = [];
  const { headers, rows } = parseProseCatalogue(proseMarkdown);
  if (JSON.stringify(headers) !== JSON.stringify(expectedColumns)) {
    errors.push(`Unexpected table columns: ${headers.join(', ')}`);
  }

  const exclusions = parseExclusionsTable(proseMarkdown);
  if (JSON.stringify(exclusions.headers) !== JSON.stringify(expectedExclusionsColumns)) {
    errors.push(`Unexpected exclusions table columns: ${exclusions.headers.join(', ')}`);
  }
  const exclusionsByModule = new Map();
  for (const row of exclusions.rows) {
    if (exclusionsByModule.has(row.module)) {
      errors.push(`Duplicate exclusions table module: ${row.module}`);
    }
    exclusionsByModule.set(row.module, row);
  }

  const jsonByPath = new Map();
  const jsonByModule = new Map();
  for (const entry of catalogue.contracts) {
    if (jsonByPath.has(entry.path)) errors.push(`Duplicate JSON catalogue path: ${entry.path}`);
    if (jsonByModule.has(entry.module)) errors.push(`Duplicate JSON catalogue module: ${entry.module}`);
    jsonByPath.set(entry.path, entry);
    jsonByModule.set(entry.module, entry);
  }

  const proseByModule = new Map();
  for (const row of rows) {
    if (proseByModule.has(row.module)) errors.push(`Duplicate prose table module: ${row.module}`);
    proseByModule.set(row.module, row);
  }

  const expectedPaths = [...contractFiles].sort();
  for (const relPath of expectedPaths) {
    const mod = basename(relPath, '.tla');
    const jsonEntry = jsonByPath.get(relPath);
    if (!jsonEntry) {
      errors.push(`Missing JSON catalogue entry for ${relPath}`);
    }
    const proseRow = proseByModule.get(mod);
    if (!proseRow) {
      errors.push(`Missing prose table entry for ${mod} (${relPath})`);
    }
  }

  for (const entry of catalogue.contracts) {
    if (!expectedPaths.includes(entry.path)) {
      errors.push(`Stale JSON catalogue entry with no contract file: ${entry.path}`);
    }
  }
  for (const row of rows) {
    if (!jsonByModule.has(row.module)) {
      errors.push(`Prose table entry absent from JSON catalogue: ${row.module}`);
    }
  }

  for (const entry of catalogue.contracts) {
    const expectedDir = dirname(entry.path);
    if (entry.directory !== expectedDir) {
      errors.push(`${entry.module}: directory ${entry.directory} does not match ${expectedDir}`);
    }

    const isPublic = Object.hasOwn(publicContracts, entry.module);
    if (entry.publicLibraryInterface !== isPublic) {
      errors.push(`${entry.module}: publicLibraryInterface=${entry.publicLibraryInterface} disagrees with allow-list (${isPublic})`);
    }

    if (isPublic) {
      const admitted = [...publicContracts[entry.module][1]];
      if (!Array.isArray(entry.callableRelations) || entry.callableRelations.length === 0) {
        errors.push(`${entry.module}: public library interface must list callable relations`);
      } else if (JSON.stringify(entry.callableRelations) !== JSON.stringify(admitted)) {
        errors.push(`${entry.module}: callableRelations disagree with public allow-list`);
      }

      if (!entry.operatorSignatures || typeof entry.operatorSignatures !== 'object' || Array.isArray(entry.operatorSignatures)) {
        errors.push(`${entry.module}: public library interface must define operatorSignatures`);
      } else if (JSON.stringify(Object.keys(entry.operatorSignatures)) !== JSON.stringify(admitted)) {
        errors.push(`${entry.module}: operatorSignatures keys disagree with callableRelations`);
      } else if (expectedPaths.includes(entry.path)) {
        const source = stripTlaComments(readModule(entry.path));
        for (const [op, sig] of Object.entries(entry.operatorSignatures)) {
          if (typeof sig !== 'string' || !sig.startsWith(op)) {
            errors.push(`${entry.module}: invalid operatorSignature for ${op}: ${String(sig)}`);
            continue;
          }
          const sigPattern = new RegExp(`^\\s*${escapeRegex(sig).replace(/\s+/g, '\\s+')}\\s*==`, 'm');
          if (!sigPattern.test(source)) {
            errors.push(`${entry.module}: operatorSignature "${sig}" does not match ${entry.path}`);
          }
        }
      }

      if (!Array.isArray(entry.nonGuarantees) || entry.nonGuarantees.length === 0 ||
          entry.nonGuarantees.some((item) => typeof item !== 'string' || !item.trim())) {
        errors.push(`${entry.module}: public library interface must list non-empty nonGuarantees`);
      }

      const exclusionRow = exclusionsByModule.get(entry.module);
      if (!exclusionRow) {
        errors.push(`${entry.module}: missing row in exclusions and signatures table`);
      } else {
        const expectedSigs = entry.operatorSignatures ? Object.values(entry.operatorSignatures) : [];
        if (JSON.stringify(exclusionRow.operatorSignatures) !== JSON.stringify(expectedSigs)) {
          errors.push(`${entry.module}: prose operatorSignatures disagree with JSON`);
        }
        if (JSON.stringify(exclusionRow.nonGuarantees) !== JSON.stringify(entry.nonGuarantees)) {
          errors.push(`${entry.module}: prose nonGuarantees disagree with JSON`);
        }
      }
    } else if (entry.callableRelations !== 'not a library interface') {
      errors.push(`${entry.module}: non-public contract must be marked "not a library interface"`);
    } else {
      if (entry.operatorSignatures !== undefined) {
        errors.push(`${entry.module}: non-public contract should not declare operatorSignatures`);
      }
      if (entry.nonGuarantees !== undefined) {
        errors.push(`${entry.module}: non-public contract should not declare nonGuarantees`);
      }
      if (exclusionsByModule.has(entry.module)) {
        errors.push(`${entry.module}: non-public contract should not appear in exclusions table`);
      }
    }

    if (Array.isArray(entry.callableRelations)) {
      const source = stripTlaComments(readModule(entry.path));
      for (const op of entry.callableRelations) {
        const def = new RegExp(`^\\s*${op}(?:\\([^=\\n]*\\))?\\s*==`, 'm');
        if (!def.test(source)) {
          errors.push(`${entry.module}: listed callable relation ${op} is not defined in ${entry.path}`);
        }
      }
    }

    if (!entry.shape || typeof entry.shape !== 'string') {
      errors.push(`${entry.module}: missing shape`);
    }
    if (!entry.directionOfUse || typeof entry.directionOfUse !== 'string') {
      errors.push(`${entry.module}: missing directionOfUse`);
    }
    if (!validSafetyOrProgress.has(entry.safetyOrProgress)) {
      errors.push(`${entry.module}: invalid safetyOrProgress ${entry.safetyOrProgress}`);
    } else if (expectedPaths.includes(entry.path)) {
      const source = stripTlaComments(readModule(entry.path));
      const hasProgress = /~>|(?<!<)<>(?!>)|\b(?:WF|SF)_/.test(source);
      const expectedKind = hasProgress ? 'safety + progress' : 'safety';
      if (entry.safetyOrProgress !== expectedKind) {
        errors.push(`${entry.module}: safetyOrProgress is ${entry.safetyOrProgress} but module is ${expectedKind}`);
      }
    }

    if (!validSourceTags.has(entry.sourceTag)) {
      errors.push(`${entry.module}: invalid sourceTag ${entry.sourceTag}`);
    }
    if (entry.owningLlp !== entry.llps.join(', ')) {
      errors.push(`${entry.module}: owningLlp ${entry.owningLlp} does not match llps ${entry.llps.join(', ')}`);
    }
    if (entry.reactPin !== expectedPin) {
      errors.push(`${entry.module}: reactPin ${entry.reactPin} does not match ${expectedPin}`);
    }

    if (!Array.isArray(entry.premises) || entry.premises.length === 0) {
      errors.push(`${entry.module}: missing premises`);
    } else {
      for (const ref of entry.premises) {
        const match = /^(\d{4})#([\w-]+)$/.exec(ref);
        if (!match) {
          errors.push(`${entry.module}: malformed premise anchor ${ref}`);
          continue;
        }
        const [, id, anchor] = match;
        const doc = llpDocs.get(id);
        if (!doc || !doc.anchors.has(anchor)) {
          errors.push(`${entry.module}: unresolved premise anchor ${ref}`);
        }
      }
    }

    const row = proseByModule.get(entry.module);
    if (!row) continue;

    if (row.directory !== entry.directory) {
      errors.push(`${entry.module}: prose directory ${row.directory} disagrees with JSON ${entry.directory}`);
    }
    if (JSON.stringify(row.callableRelations) !== JSON.stringify(entry.callableRelations)) {
      errors.push(`${entry.module}: prose callableRelations disagree with JSON`);
    }
    if (row.shape !== entry.shape) {
      errors.push(`${entry.module}: prose shape "${row.shape}" disagrees with JSON "${entry.shape}"`);
    }
    if (row.directionOfUse !== entry.directionOfUse) {
      errors.push(`${entry.module}: prose directionOfUse "${row.directionOfUse}" disagrees with JSON "${entry.directionOfUse}"`);
    }
    if (JSON.stringify(row.premises) !== JSON.stringify(entry.premises)) {
      errors.push(`${entry.module}: prose premises disagree with JSON`);
    }
    if (row.safetyOrProgress !== entry.safetyOrProgress) {
      errors.push(`${entry.module}: prose safetyOrProgress "${row.safetyOrProgress}" disagrees with JSON "${entry.safetyOrProgress}"`);
    }
    if (row.sourceTag !== entry.sourceTag) {
      errors.push(`${entry.module}: prose sourceTag "${row.sourceTag}" disagrees with JSON "${entry.sourceTag}"`);
    }
    if (row.owningLlp !== entry.owningLlp) {
      errors.push(`${entry.module}: prose owningLlp "${row.owningLlp}" disagrees with JSON "${entry.owningLlp}"`);
    }
    for (const link of row.owningLinks) {
      const doc = llpDocs.get(link.id);
      if (!doc || basename(doc.file) !== link.file) {
        errors.push(`${entry.module}: prose owning LLP link ${link.id} -> ${link.file} does not resolve`);
      }
    }
    if (row.reactPin !== entry.reactPin) {
      errors.push(`${entry.module}: prose reactPin "${row.reactPin}" disagrees with JSON "${entry.reactPin}"`);
    }
  }

  return errors;
}

describe('contract catalogue and LLP 0331 prose guide', () => {
  const llpDocs = loadLLPs(repoRoot);
  const catalogue = JSON.parse(read(cataloguePath));
  const proseMarkdown = read(guidePath);
  const contractFiles = [...filesUnder(join(publicRoot, 'contracts')), ...filesUnder(tree)]
    .filter((file) => file.endsWith('Contract.tla'))
    .map((file) => relative(repoRoot, file))
    .sort();
  const readModule = (relPath) => read(join(repoRoot, relPath));

  test('every contract file, relation, premise anchor, and prose row agrees with contract-catalogue.json', () => {
    expect(catalogue.proseGuide).toBe('llp/0331-contract-catalogue.guide.md');
    expect(catalogue.reactPin).toBe(reactPin);
    expect(llpDocs.has('0331')).toBe(true);

    const errors = validateContractCatalogue({
      contractFiles,
      catalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(errors).toEqual([]);

    // Every relative Markdown link in LLP 0331 resolves and none points under docs/.
    for (const [, target] of proseMarkdown.matchAll(/\]\(([^)]+)\)/g)) {
      const [relPath, fragment] = target.split('#');
      expect(relPath).not.toMatch(/(?:^|\/)docs\//);
      const abs = resolve(dirname(guidePath), relPath);
      expect(existsSync(abs), `Broken link target ${target}`).toBe(true);
      if (fragment && abs.startsWith(join(repoRoot, 'llp') + '/')) {
        const id = basename(abs).slice(0, 4);
        expect(llpDocs.get(id)?.anchors.has(fragment), `Broken fragment ${target}`).toBe(true);
      }
    }
  });

  test('agrees with public interfaces and keeps HostConfigContract non-public', () => {
    const { rows } = parseProseCatalogue(proseMarkdown);
    const byModule = new Map(rows.map((row) => [row.module, row]));

    for (const pub of [
      'ActivityContract',
      'MemoContract',
      'UseReducerContract',
      'ExternalStoreContract',
      'SuspenseContract',
      'TransitionsContract',
      'SuspenseTransitionsContract',
      'UpdateQueueContract',
      'StrictModeContract',
      'RenderCommitContract',
      'ReconcilerContract',
    ]) {
      const row = byModule.get(pub);
      expect(row, pub).toBeDefined();
      expect(Array.isArray(row.callableRelations), pub).toBe(true);
      expect(row.callableRelations).toEqual([...contracts[pub][1]]);
    }

    const hostConfig = byModule.get('HostConfigContract');
    expect(hostConfig).toBeDefined();
    expect(hostConfig.callableRelations).toBe('not a library interface');
    expect(catalogue.contracts.find((c) => c.module === 'HostConfigContract')?.publicLibraryInterface).toBe(false);

    const nonPublicCount = rows.filter((row) => row.callableRelations === 'not a library interface').length;
    expect(rows.length - nonPublicCount).toBe(Object.keys(contracts).length);
  });

  test('fails when a contract file has no catalogue entry or no prose row', () => {
    const extraFile = 'tree/l0/missing/MissingContract.tla';
    const missingFromBoth = validateContractCatalogue({
      contractFiles: [...contractFiles, extraFile],
      catalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(missingFromBoth).toContain(`Missing JSON catalogue entry for ${extraFile}`);
    expect(missingFromBoth).toContain(`Missing prose table entry for MissingContract (${extraFile})`);

    const proseWithoutHost = proseMarkdown
      .split('\n')
      .filter((line) => !line.startsWith('| `HostConfigContract` |'))
      .join('\n');
    const missingFromProse = validateContractCatalogue({
      contractFiles,
      catalogue,
      proseMarkdown: proseWithoutHost,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(missingFromProse).toContain('Missing prose table entry for HostConfigContract (tree/l3/host-config/HostConfigContract.tla)');

    const jsonWithoutHost = {
      ...catalogue,
      contracts: catalogue.contracts.filter((entry) => entry.module !== 'HostConfigContract'),
    };
    const missingFromJson = validateContractCatalogue({
      contractFiles,
      catalogue: jsonWithoutHost,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(missingFromJson).toContain('Missing JSON catalogue entry for tree/l3/host-config/HostConfigContract.tla');
  });

  test('fails on nonexistent callable relation, unresolved premise anchor, or prose/JSON drift', () => {
    const badOpContracts = {
      ...contracts,
      SuspenseContract: [contracts.SuspenseContract[0], [...contracts.SuspenseContract[1], 'NonExistentOp']],
    };
    const badOpCatalogue = {
      ...catalogue,
      contracts: catalogue.contracts.map((entry) =>
        entry.module === 'SuspenseContract'
          ? { ...entry, callableRelations: [...entry.callableRelations, 'NonExistentOp'] }
          : entry,
      ),
    };
    const badOpErrors = validateContractCatalogue({
      contractFiles,
      catalogue: badOpCatalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: badOpContracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(badOpErrors).toContain(
      'SuspenseContract: listed callable relation NonExistentOp is not defined in public/contracts/SuspenseContract.tla',
    );

    const badPremiseCatalogue = {
      ...catalogue,
      contracts: catalogue.contracts.map((entry) =>
        entry.module === 'UpdateQueueContract'
          ? { ...entry, premises: [...entry.premises, '0010#does-not-exist'] }
          : entry,
      ),
    };
    const badPremiseErrors = validateContractCatalogue({
      contractFiles,
      catalogue: badPremiseCatalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(badPremiseErrors).toContain('UpdateQueueContract: unresolved premise anchor 0010#does-not-exist');

    const driftedProse = proseMarkdown.replace(
      '| `UpdateQueueContract` | `public/contracts` | `Init`, `Submit`, `Publish`, `Calculate`, `AcknowledgeNoops`, `Behavior` | stateful transition |',
      '| `UpdateQueueContract` | `public/contracts` | `Init`, `Submit`, `Publish`, `Calculate`, `AcknowledgeNoops`, `Behavior` | observation offer |',
    );
    expect(driftedProse).not.toBe(proseMarkdown);
    const driftErrors = validateContractCatalogue({
      contractFiles,
      catalogue,
      proseMarkdown: driftedProse,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(driftErrors).toContain(
      'UpdateQueueContract: prose shape "observation offer" disagrees with JSON "stateful transition"',
    );

    const badFrameSigCatalogue = {
      ...catalogue,
      contracts: catalogue.contracts.map((entry) =>
        entry.module === 'SuspenseTransitionsContract'
          ? {
              ...entry,
              operatorSignatures: {
                ...entry.operatorSignatures,
                Frame: 'Frame(view, identity, value, pending, target, base, optimistic, actionPending)',
              },
            }
          : entry,
      ),
    };
    const badSigErrors = validateContractCatalogue({
      contractFiles,
      catalogue: badFrameSigCatalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(badSigErrors).toContain(
      'SuspenseTransitionsContract: operatorSignature "Frame(view, identity, value, pending, target, base, optimistic, actionPending)" does not match public/contracts/SuspenseTransitionsContract.tla',
    );
    expect(badSigErrors).toContain(
      'SuspenseTransitionsContract: prose operatorSignatures disagree with JSON',
    );

    const missingExclusionsCatalogue = {
      ...catalogue,
      contracts: catalogue.contracts.map((entry) =>
        entry.module === 'StrictModeContract'
          ? { ...entry, nonGuarantees: [] }
          : entry,
      ),
    };
    const missingExclErrors = validateContractCatalogue({
      contractFiles,
      catalogue: missingExclusionsCatalogue,
      proseMarkdown,
      llpDocs,
      publicContracts: contracts,
      expectedPin: reactPin,
      readModule,
    });
    expect(missingExclErrors).toContain(
      'StrictModeContract: public library interface must list non-empty nonGuarantees',
    );
  });
});
