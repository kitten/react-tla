// Compile the closed, finite TypeScript dialect used by tree/l0. The input
// is type-checked and interpreted symbolically. No source code is executed.
import { deepStrictEqual, strictEqual } from 'node:assert';
import { basename } from 'node:path';
import { parseModule, parseConfig } from 'tla-ts';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const libraries = new Map();

export class TypeScriptPeerError extends Error {
  constructor() {
    const range = require('../../../package.json').peerDependencies.typescript;
    super(`Model generation requires TypeScript ${range}. Run pnpm add "typescript@${range}" in your project.`);
  }
}

function compiler() {
  let path;
  try {
    path = require.resolve('typescript');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND' && error.code !== 'ERR_PACKAGE_PATH_NOT_EXPORTED') throw error;
    throw new TypeScriptPeerError();
  }
  const ts = require(path);
  if (ts.versionMajorMinor?.split('.')[0] !== '6' || typeof ts.createProgram !== 'function') {
    throw new TypeScriptPeerError();
  }
  return ts;
}

function checked(ts, source, fileName) {
  const options = {
    target: ts.ScriptTarget.ES2025, strict: true, noEmit: true, noResolve: true,
    lib: ['lib.es2025.d.ts'], types: [], skipLibCheck: true,
  };
  const host = ts.createCompilerHost(options, true);
  const file = ts.createSourceFile('model.ts', source, options.target, true);
  if (/@ts-(?:ignore|expect-error|nocheck)\b/.test(source) || file.referencedFiles.length ||
      file.libReferenceDirectives.length || file.typeReferenceDirectives.length || file.hasNoDefaultLib) {
    throw new Error(`${fileName}: Expected self-contained model with no TypeScript directives`);
  }
  // With imports disabled the only other files are TypeScript's ES libraries.
  const load = host.getSourceFile;
  host.getSourceFile = (path, ...args) => {
    if (path === file.fileName) return file;
    if (!libraries.has(path)) libraries.set(path, load(path, ...args));
    return libraries.get(path);
  };
  const program = ts.createProgram([file.fileName], options, host);
  const [error] = ts.getPreEmitDiagnostics(program, file);
  if (error) {
    const where = file.getLineAndCharacterOfPosition(error.start ?? 0);
    throw new Error(`${fileName}:${where.line + 1}: ${ts.flattenDiagnosticMessageText(error.messageText, ' ')}`);
  }
  return { file, checker: program.getTypeChecker() };
}

const operators = new Map([
  ['===', '='], ['!==', '#'], ['&&', '/\\'], ['||', '\\/'],
  ['<', '<'], ['>', '>'], ['<=', '<='], ['>=', '>='], ['+', '+'], ['-', '-'],
]);

// Keep the distinction between an atomic expression and an expression
// requiring parentheses when substituted into another operator.
class Compound {
  constructor(text, relation = false) {
    this.text = String(text);
    this.relation = relation;
  }
  toString() { return this.text; }
}
const group = value => value instanceof Compound ? `(${value})` : value;
const binary = (a, op, b) => new Compound(`${group(a)} ${op} ${group(b)}`,
  ['=', '#', '<', '>', '<=', '>=', '/\\', '\\/', '\\in'].includes(op));
const signature = (name, args) => args.length ? `${name}(${args.join(', ')})` : name;
const prefix = (start, body) => start + String(body).replaceAll('\n', '\n' + ' '.repeat(start.length));
const branch = (test, yes, no) => `IF ${test}\n${prefix('THEN ', yes)}\n${prefix('ELSE ', no)}`;
const bind = (defs, body) => defs.length
  ? `${prefix('LET ', defs.join('\n'))}\n${prefix('IN  ', body)}` : body;
const definition = (name, body) => `${name} ==\n${prefix('  ', body)}`;
const conjunction = terms => terms.map(term => prefix('/\\ ', term)).join('\n');

// Generate the config from the parsed operators. Reject drift from the
// TypeScript interface before the module can be used for a check or replay.
function generateConfig(source, { name, variables, operators, recursive, checks, noDeadlock }) {
  const model = parseModule(source);
  strictEqual(model.name, name);
  deepStrictEqual(model.variables.map(v => v.name), variables, `${name}: variable declarations`);
  const actual = new Map();
  for (const d of model.definitions) {
    strictEqual(d.kind, 'Operator');
    strictEqual(d.isRecursive, recursive.has(d.name), `${name}: recursion for ${d.name}`);
    actual.set(d.name, d.params.length);
    if (d.name === 'vars') {
      strictEqual(d.body.kind, 'Tuple');
      deepStrictEqual(d.body.elements.map(e => e.name), variables, `${name}: state tuple`);
    }
  }
  strictEqual(model.definitions.length, operators.size, `${name}: operator count`);
  deepStrictEqual(actual, operators, `${name}: operator signatures`);

  const lines = ['SPECIFICATION Spec'];
  for (const section of ['INVARIANTS', 'PROPERTIES', 'ACTION_CONSTRAINTS']) {
    const names = model.definitions.filter(d => checks[section].includes(d.name)).map(d => d.name);
    if (names.length) lines.push(`${section} ${names.join(' ')}`);
  }
  if (noDeadlock) lines.push('CHECK_DEADLOCK FALSE');
  const config = lines.join('\n');
  const parsed = parseConfig(config);
  strictEqual(parsed.specification, 'Spec');
  strictEqual(parsed.checkDeadlock, !noDeadlock);
  deepStrictEqual(parsed.invariants, checks.INVARIANTS, `${name}: invariants`);
  deepStrictEqual(parsed.properties, checks.PROPERTIES, `${name}: properties`);
  deepStrictEqual(parsed.actionConstraints, checks.ACTION_CONSTRAINTS, `${name}: action constraints`);
  return config;
}

export function compile(source, fileName) {
  const ts = compiler();
  const { file, checker } = checked(ts, source, fileName);
  const statements = node => !node ? [] : ts.isBlock(node) ? node.statements : [node];
  const name = basename(fileName, '.ts').replace(/^./, c => c.toUpperCase());
  function fail(node, message = 'Unsupported model syntax') {
    const pos = file.getLineAndCharacterOfPosition(node.getStart(file));
    throw new Error(`${fileName}:${pos.line + 1}:${pos.character + 1}: ${message}: ${node.getText(file).slice(0, 80)}`);
  }
  const symbol = node => checker.getSymbolAtLocation(node) ?? fail(node, 'Expected binding');
  function identifier(node) {
    if (!ts.isIdentifier(node) || !/^[A-Za-z_]\w*$/.test(node.text)) fail(node, 'Expected simple identifier');
    return node.text;
  }
  function declaration(node) {
    if (!ts.isVariableStatement(node) || node.declarationList.declarations.length !== 1) fail(node);
    const [decl] = node.declarationList.declarations;
    identifier(decl.name);
    return decl;
  }
  function params(fn) {
    if (!ts.isArrowFunction(fn) || fn.modifiers || fn.typeParameters) fail(fn, 'Expected plain arrow');
    return fn.parameters.map(p => {
      if (p.dotDotDotToken || p.questionToken || p.initializer) fail(p);
      identifier(p.name);
      return symbol(p.name);
    });
  }
  const isArray = node => checker.isArrayType(checker.getTypeAtLocation(node));
  const isSet = node => checker.getTypeAtLocation(node).symbol?.name === 'Set';
  const scalar = node => {
    const t = checker.getTypeAtLocation(node);
    if (!(t.flags & ts.TypeFlags.Any)) {
      if (checker.isTypeAssignableTo(t, checker.getBooleanType())) return 'boolean';
      if (checker.isTypeAssignableTo(t, checker.getNumberType())) return 'number';
      if (checker.isTypeAssignableTo(t, checker.getStringType())) return 'string';
    }
    fail(node, 'Expected scalar expression');
  };
  function condition(node, scope) {
    if (scalar(node) !== 'boolean') fail(node, 'Expected boolean condition');
    return expr(node, scope);
  }
  function domain(type, node) {
    if (type.flags & ts.TypeFlags.Boolean) return 'BOOLEAN';
    if (type.symbol?.name === 'Set') return `SUBSET ${domain(checker.getTypeArguments(type)[0], node)}`;
    const choices = type.isUnion() ? type.types : [type];
    return `{${choices.map(c => {
      if (!c.isStringLiteral() && !(c.isNumberLiteral() && Number.isSafeInteger(c.value))) {
        fail(node, 'Expected finite parameter domain');
      }
      return JSON.stringify(c.value);
    }).join(', ')}}`;
  }

  const literal = node => ts.isNumericLiteral(node) || ts.isStringLiteral(node) ||
    node.kind === ts.SyntaxKind.TrueKeyword || node.kind === ts.SyntaxKind.FalseKeyword ||
    (ts.isArrayLiteralExpression(node) && node.elements.every(literal));
  const state = new Map();
  const helpers = new Map();
  const exports = [];
  const used = new Set(['Init', 'Next', 'Spec', 'vars', 'Set']);
  const fresh = base => {
    let key = base;
    for (let i = 1; used.has(key); i++) key = `${base}_${i}`;
    used.add(key);
    return key;
  };
  let noDeadlock = false;
  for (const stmt of file.statements) {
    const tags = ts.getJSDocTags(stmt).map(tag => tag.tagName.text);
    if (ts.isTypeAliasDeclaration(stmt)) {
      if (stmt.name.text === 'Set') fail(stmt, 'Reserved name');
      if (tags.length === 1 && tags[0] === 'noDeadlock') noDeadlock = true;
      else if (tags.length) fail(stmt, 'Unknown annotation');
      continue;
    }
    const decl = declaration(stmt);
    const key = symbol(decl.name);
    const fn = decl.initializer;
    const flags = stmt.declarationList.flags;
    if (used.has(key.name)) fail(decl, 'Reserved name');
    used.add(key.name);
    if (stmt.modifiers?.length === 1 && stmt.modifiers[0].kind === ts.SyntaxKind.ExportKeyword) {
      if (!(flags & ts.NodeFlags.Const) || !fn || tags.length > 1) fail(stmt);
      const parameters = params(fn);
      const result = checker.getReturnTypeOfSignature(checker.getSignatureFromDeclaration(fn));
      const action = !!(result.flags & ts.TypeFlags.Void);
      if (!action && !(result.flags & ts.TypeFlags.BooleanLike)) fail(fn, 'Expected boolean predicate');
      const [tag] = tags;
      if (tag) {
        if (!['always', 'actionConstraint'].includes(tag) || action || parameters.length !== 1 ||
            fn.parameters[0].type?.getText() !== 'Snapshot') fail(stmt, 'Invalid temporal annotation');
      } else if (!action && parameters.length) fail(stmt, 'Expected nullary invariant');
      exports.push({ key, fn, action, parameters, tag });
    } else if (tags.length || stmt.modifiers) fail(stmt);
    else if (flags & ts.NodeFlags.Let) state.set(key, decl);
    else if (flags & ts.NodeFlags.Const) {
      if (!fn || (!ts.isArrowFunction(fn) && !literal(fn))) {
        fail(decl, 'Expected pure helper or literal constant');
      }
      helpers.set(key, fn);
    } else fail(stmt);
  }

  // Declarations are emitted on first use, dependencies before consumers.
  const definitions = [];
  const active = new Set();
  const recursive = new Set();
  const emitted = new Set();
  const dependent = new Set();
  function helper(key) {
    if (active.has(key)) {
      recursive.add(key);
      return;
    }
    if (emitted.has(key)) return;
    active.add(key);
    const fn = helpers.get(key);
    const scope = new Map();
    const args = ts.isArrowFunction(fn) ? params(fn).map(p => {
      const local = fresh(p.name);
      scope.set(p, local);
      return local;
    }) : [];
    const body = ts.isArrowFunction(fn) ? value(fn.body, scope) : expr(fn, scope);
    definitions.push(definition(signature(key.name, args), body));
    active.delete(key);
    emitted.add(key);
  }

  function reference(key, scope, node) {
    if (state.has(key) || dependent.has(key)) for (const parent of active) dependent.add(parent);
    if (scope.has(key)) return scope.get(key);
    if (state.has(key)) return key.name;
    if (helpers.has(key) && !ts.isArrowFunction(helpers.get(key))) {
      helper(key);
      return key.name;
    }
    fail(node, 'Unknown model value');
  }

  function call(node, scope) {
    const key = symbol(node.expression);
    const fn = helpers.get(key) ?? scope.get(key);
    if (!fn || !ts.isArrowFunction(fn)) fail(node, 'Expected model helper');
    if (helpers.has(key)) helper(key);
    if (dependent.has(key)) for (const parent of active) dependent.add(parent);
    const args = node.arguments.map(arg => expr(arg, scope));
    // A helper reading state after an assignment must see the current
    // symbolic values. Module operators would read the old state.
    const changed = [...state.keys()].some(k => scope.has(k));
    if (helpers.has(key) && !(changed && dependent.has(key))) return signature(key.name, args);
    if (recursive.has(key)) fail(node, 'Cannot inline recursive state reader');
    const locals = new Map(scope);
    const defs = params(fn).map((p, i) => {
      const local = fresh(p.name);
      locals.set(p, local);
      return `${local} == ${args[i]}`;
    });
    return new Compound(bind(defs, value(fn.body, locals)));
  }

  function record(node, scope) {
    const fields = new Map();
    let base, keys;
    for (const p of node.properties) {
      if (ts.isSpreadAssignment(p) && !fields.size && !base) {
        base = expr(p.expression, scope);
        keys = checker.getTypeAtLocation(p.expression).getProperties().map(k => k.name);
      } else if (ts.isPropertyAssignment(p)) fields.set(identifier(p.name), expr(p.initializer, scope));
      else if (ts.isShorthandPropertyAssignment(p)) {
        fields.set(identifier(p.name), reference(checker.getShorthandAssignmentValueSymbol(p), scope, p));
      } else fail(p);
    }
    if (!fields.size) fail(node, 'Expected record fields');
    if (base && [...fields.keys()].every(k => keys.includes(k))) {
      return `[${base} EXCEPT ${[...fields].map(([k, v]) => `!.${k} = ${v}`).join(', ')}]`;
    }
    if (base) for (const k of keys) if (!fields.has(k)) fields.set(k, `${base}.${k}`);
    return `[${[...fields].map(([k, v]) => `${k} |-> ${v}`).join(', ')}]`;
  }

  // Array operations use one-based TLA sequences. Give compound receivers
  // a name so a quantifier never duplicates their computation.
  function sequence(receiver, lower) {
    const local = /^\w+$/.test(receiver) ? receiver : fresh('sequence');
    const index = fresh('index');
    const result = lower(local, index);
    return local === receiver ? result : `(LET ${local} == ${receiver} IN ${result})`;
  }

  function iterate(node, scope, set = false) {
    const { expression: target, name: method } = node.expression;
    const op = method.text;
    const [fn] = node.arguments;
    if (node.arguments.length !== 1 || node.questionDotToken || node.expression.questionDotToken) fail(node);
    const ps = params(fn);
    if (op !== 'map' &&
        !(checker.getReturnTypeOfSignature(checker.getSignatureFromDeclaration(fn)).flags & ts.TypeFlags.BooleanLike)) {
      fail(fn, 'Expected boolean predicate');
    }
    const locals = new Map(scope);
    if (!ps.length || ps.length > 2) fail(fn);
    if (set || op === 'filter') {
      if (ps.length !== 1) fail(fn);
      const receiver = set ? asSet(target, scope) : expr(target, scope);
      const item = fresh(ps[0].name);
      locals.set(ps[0], item);
      const body = value(fn.body, locals);
      if (!set) return `SelectSeq(${receiver}, LAMBDA ${item} : ${body})`;
      if (op === 'filter') return `{${item} \\in ${receiver} : ${body}}`;
      if (op === 'map') return `{${body} : ${item} \\in ${receiver}}`;
      return new Compound(`${op === 'every' ? '\\A' : '\\E'} ${item} \\in ${receiver} : ${body}`);
    }
    return sequence(expr(target, scope), (seq, i) => {
      locals.set(ps[0], `${seq}[${i}]`);
      if (ps[1]) locals.set(ps[1], binary(i, '-', '1'));
      const body = value(fn.body, locals);
      if (op === 'map') return `[${i} \\in DOMAIN ${seq} |-> ${body}]`;
      return new Compound(`${op === 'every' ? '\\A' : '\\E'} ${i} \\in DOMAIN ${seq} : ${body}`);
    });
  }

  // A spread over a Set has no meaningful array order in this dialect.
  // Only allow it under set comprehensions or quantifiers.
  function spreadSet(node) {
    if (ts.isArrayLiteralExpression(node) && node.elements.length === 1 && ts.isSpreadElement(node.elements[0])) {
      return isSet(node.elements[0].expression);
    }
    return ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) &&
      ['map', 'filter'].includes(node.expression.name.text) && spreadSet(node.expression.expression);
  }
  function asSet(node, scope) {
    if (!isArray(node)) fail(node, 'Expected array for set construction');
    if (spreadSet(node)) {
      return ts.isArrayLiteralExpression(node) ? expr(node.elements[0].expression, scope) : iterate(node, scope, true);
    }
    if (ts.isArrayLiteralExpression(node)) {
      return `{${node.elements.map(el => expr(el, scope)).join(', ')}}`;
    }
    return sequence(expr(node, scope), (seq, i) => `{${seq}[${i}] : ${i} \\in DOMAIN ${seq}}`);
  }
  function method(node, scope) {
    if (node.arguments.length !== 1 || node.expression.questionDotToken) fail(node);
    const { expression: target, name: { text: op } } = node.expression;
    if (['filter', 'map', 'every', 'some'].includes(op)) {
      if (!isArray(target)) fail(node);
      return iterate(node, scope, ['every', 'some'].includes(op) && spreadSet(target));
    }
    if (op === 'concat') {
      if (!isArray(target) || !isArray(node.arguments[0])) fail(node, 'Expected sequence concatenation');
    } else if (!isSet(target)) fail(node);
    const left = expr(target, scope);
    const right = expr(node.arguments[0], scope);
    if (op === 'has') return binary(right, '\\in', left);
    if (op === 'union') return binary(left, '\\cup', right);
    if (op === 'difference') return binary(left, '\\', right);
    if (op === 'concat') return binary(left, '\\o', right);
    fail(node);
  }
  const before = Symbol('snapshot');
  function expr(node, scope) {
    const lower = child => expr(child, scope);
    if (node.questionDotToken) fail(node);
    if (ts.isIdentifier(node)) return reference(symbol(node), scope, node);
    if (ts.isStringLiteral(node)) return JSON.stringify(node.text);
    if (ts.isNumericLiteral(node) && Number.isSafeInteger(Number(node.text))) return node.text;
    if (node.kind === ts.SyntaxKind.TrueKeyword) return 'TRUE';
    if (node.kind === ts.SyntaxKind.FalseKeyword) return 'FALSE';
    if (ts.isParenthesizedExpression(node)) return lower(node.expression);
    if (ts.isBinaryExpression(node)) {
      const op = operators.get(node.operatorToken.getText());
      if (!op) fail(node);
      // TLA+ lacks JavaScript truthiness, string concatenation by +, and
      // reference equality. Restrict the operators to their common domain.
      const kind = scalar(node.left);
      if (scalar(node.right) !== kind) fail(node);
      if (!['=', '#'].includes(op) && kind !== (['/\\', '\\/'].includes(op) ? 'boolean' : 'number')) fail(node);
      return binary(lower(node.left), op, lower(node.right));
    }
    if (ts.isPrefixUnaryExpression(node)) {
      if (node.operator === ts.SyntaxKind.ExclamationToken) return new Compound(`~${group(condition(node.operand, scope))}`);
      if (node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) return '-' + lower(node.operand);
    }
    if (ts.isConditionalExpression(node)) {
      const test = condition(node.condition, scope), yes = lower(node.whenTrue), no = lower(node.whenFalse);
      return new Compound(`IF ${test} THEN ${yes} ELSE ${no}`, test.relation || yes.relation || no.relation);
    }
    if (ts.isPropertyAccessExpression(node)) {
      const base = lower(node.expression);
      const field = identifier(node.name);
      if (base === before) {
        if (![...state.keys()].some(k => k.name === field)) fail(node, 'Unknown snapshot field');
        return field;
      }
      if (field === 'size' && isSet(node.expression)) return `Cardinality(${base})`;
      if (field === 'length' && isArray(node.expression)) return `Len(${base})`;
      if (!symbol(node.name).declarations?.some(d => d.getSourceFile() === file)) fail(node);
      return `${group(base)}.${field}`;
    }
    if (ts.isArrayLiteralExpression(node)) return `<<${node.elements.map(lower).join(', ')}>>`;
    if (ts.isObjectLiteralExpression(node)) return record(node, scope);
    if (ts.isElementAccessExpression(node)) {
      if (!isArray(node.expression) || scalar(node.argumentExpression) !== 'number') fail(node);
      return `${group(lower(node.expression))}[${group(lower(node.argumentExpression))} + 1]`;
    }
    if (ts.isNewExpression(node) && node.expression.getText() === 'Set' && node.arguments?.length <= 1) {
      return node.arguments.length ? asSet(node.arguments[0], scope) : '{}';
    }
    if (ts.isCallExpression(node)) {
      if (ts.isIdentifier(node.expression)) return call(node, scope);
      if (ts.isPropertyAccessExpression(node.expression)) return method(node, scope);
    }
    fail(node);
  }

  function local(stmt, scope, defs) {
    const decl = declaration(stmt);
    if (!(stmt.declarationList.flags & ts.NodeFlags.Const) || !decl.initializer) fail(stmt);
    const key = symbol(decl.name);
    if (ts.isArrowFunction(decl.initializer)) scope.set(key, decl.initializer);
    else {
      const rhs = expr(decl.initializer, scope);
      const name = fresh(key.name);
      defs.push(`${name} == ${rhs}`);
      scope.set(key, name);
    }
  }

  function value(node, scope) {
    if (!ts.isBlock(node)) return expr(node, scope);
    function path(stmts, env) {
      const defs = [];
      for (const [i, stmt] of stmts.entries()) {
        const rest = stmts.slice(i + 1);
        if (ts.isReturnStatement(stmt) && stmt.expression) return bind(defs, expr(stmt.expression, env));
        if (ts.isIfStatement(stmt)) {
          const side = s => path([...statements(s), ...rest], new Map(env));
          return bind(defs, branch(condition(stmt.expression, env), side(stmt.thenStatement), side(stmt.elseStatement)));
        }
        local(stmt, env, defs);
      }
      fail(node, 'Missing return');
    }
    return path(node.statements, scope);
  }

  function negate(node, scope) {
    if (ts.isParenthesizedExpression(node)) return negate(node.expression, scope);
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
      return binary(negate(node.left, scope), '/\\', negate(node.right, scope));
    }
    if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
      return expr(node.operand, scope);
    }
    return new Compound(`~${group(expr(node, scope))}`);
  }

  // A return before any write disables this branch. Otherwise emit one
  // simultaneous next-state relation, substituting prior writes on reads.
  function finish(scope) {
    const unchanged = [];
    const updates = [];
    for (const key of state.keys()) {
      const rhs = scope.get(key);
      if (rhs === undefined || rhs === key.name) unchanged.push(key.name);
      else {
        updates.push(`${key.name}' = ${rhs.relation ? group(rhs) : rhs}`);
      }
    }
    if (![...state.keys()].some(k => scope.has(k))) return null;
    if (unchanged.length) updates.push(`UNCHANGED <<${unchanged.join(', ')}>>`);
    return conjunction(updates);
  }
  function action(stmts, scope) {
    const defs = [];
    let body;
    for (const [i, stmt] of stmts.entries()) {
      if (ts.isVariableStatement(stmt)) local(stmt, scope, defs);
      else if (ts.isReturnStatement(stmt) && !stmt.expression) break;
      else if (ts.isExpressionStatement(stmt)) {
        const assignment = stmt.expression;
        if (!ts.isBinaryExpression(assignment) || assignment.operatorToken.kind !== ts.SyntaxKind.EqualsToken ||
            !ts.isIdentifier(assignment.left)) fail(stmt);
        const key = symbol(assignment.left);
        if (!state.has(key)) fail(stmt, 'Expected state assignment');
        scope.set(key, expr(assignment.right, scope));
      } else if (ts.isIfStatement(stmt)) {
        const test = condition(stmt.expression, scope);
        const side = s => action([...statements(s), ...stmts.slice(i + 1)], new Map(scope));
        const yes = side(stmt.thenStatement), no = side(stmt.elseStatement);
        // Allocate both guards consistently, even when both branches
        // write and can share a single TLA+ IF.
        const otherwise = negate(stmt.expression, scope);
        if (yes && no) body = branch(test, yes, no);
        else if (yes || no) {
          const tail = yes || no;
          body = prefix('/\\ ', yes ? test : otherwise) + '\n' +
            (tail.startsWith('/\\ ') ? tail : prefix('/\\ ', tail));
        } else return null;
        break;
      } else fail(stmt);
    }
    body ??= finish(scope);
    return body && bind(defs, body);
  }

  const variables = [...state.keys()].map(k => k.name);
  const init = [...state].map(([key, decl]) => decl.initializer
    ? `${key.name} = ${expr(decl.initializer, new Map())}`
    : `${key.name} \\in ${domain(checker.getTypeAtLocation(decl), decl)}`);
  const actions = [], next = [];
  const checks = { ACTION_CONSTRAINTS: [], INVARIANTS: [], PROPERTIES: [] };
  const predicates = new Map();
  for (const { key, fn, parameters, action: isAction, tag } of exports) {
    const scope = new Map();
    if (isAction) {
      if (!ts.isBlock(fn.body)) fail(fn);
      const args = parameters.map(p => {
        const arg = fresh(p.name);
        scope.set(p, arg);
        return arg;
      });
      const sig = signature(key.name, args);
      const domains = fn.parameters.map((p, i) => `${args[i]} \\in ${domain(checker.getTypeAtLocation(p), p)}`);
      actions.push(definition(sig, action(fn.body.statements, scope) ?? fail(fn, 'No state assignment')));
      next.push(domains.length ? `\\E ${domains.join(', ')} : ${sig}` : sig);
    } else {
      if (tag) {
        scope.set(parameters[0], before);
        for (const k of state.keys()) scope.set(k, k.name + "'");
      }
      const body = value(fn.body, scope);
      const category = tag === 'always' ? 'PROPERTIES' : tag ? 'ACTION_CONSTRAINTS' : 'INVARIANTS';
      checks[category].push(key.name);
      predicates.set(key.name, definition(key.name, tag === 'always' ? `[][${body}]_vars` : body));
    }
  }
  if (!state.size || !actions.length) fail(file, 'Expected state variables and exported actions');
  const recursion = [...recursive].map(k => signature(k.name, helpers.get(k).parameters.map(() => '_')));
  const lines = [
    `---- MODULE ${name} ----`,
    'EXTENDS Integers, Sequences, FiniteSets, TLC',
    `VARIABLES ${variables.join(', ')}`,
    `vars == <<${variables.join(', ')}>>`,
    ...recursion.length ? [`RECURSIVE ${recursion.join(', ')}`] : [],
    ...definitions,
    definition('Init', conjunction(init)),
    ...actions,
    definition('Next', next.map(step => `\\/ ${step}`).join('\n')),
    definition('Spec', conjunction(['Init', '[][Next]_vars'])),
    ...Object.values(checks).flat().map(k => predicates.get(k)),
    '====',
  ];
  const signatures = new Map([['vars', 0], ['Init', 0], ['Next', 0], ['Spec', 0]]);
  for (const key of emitted) signatures.set(key.name, helpers.get(key).parameters?.length ?? 0);
  for (const entry of exports) signatures.set(entry.key.name, entry.action ? entry.parameters.length : 0);
  const text = lines.join('\n');
  const config = generateConfig(text, {
    name, variables, operators: signatures, checks, noDeadlock,
    recursive: new Set([...recursive].map(k => k.name)),
  });
  return { name, source: text, config };
}
