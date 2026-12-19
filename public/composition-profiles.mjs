// @ref LLP 0458#b2
import { jointProfile } from './joint-profiles.mjs';

// A component closes over only its listed cells. Local actions frame the rest
// of the product. The only shared steps are inside the published components.
const components = {
  visit: {
    cells: ['visited'],
    definitions: ['Items == INSTANCE ChildrenContract'],
    init: 'visited = FALSE',
    moves: { Visit: '~visited /\\ visited\' = Items!Only(Items!Leaf("element", 9, "k"))' },
    safe: 'visited \\in BOOLEAN',
    witness: 'visited',
  },
  reveal: {
    cells: ['ready', 'screen'],
    definitions: [
      'Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen',
    ],
    init: 'ready = FALSE /\\ screen = [view |-> "fallback", identity |-> 1]',
    moves: {
      Settle: "~ready /\\ ready' = TRUE /\\ UNCHANGED screen",
      Reveal: 'ready /\\ screen\' = [view |-> "content", identity |-> 1] /\\ UNCHANGED ready',
    },
    safe: 'screen.view = "content" => Boundary!ShowContent(screen, screen, ready, 1)',
    witness: 'screen.view = "content"',
  },
  dispatch: {
    cells: ['log'],
    definitions: ['Dispatch == INSTANCE DOMDispatchContract'],
    init: 'log = <<>>',
    moves: {
      Deliver:
        'log = <<>> /\\ log\' = Dispatch!Handlers([path |-> <<"target","parent">>, phase |-> "bubble", direct |-> FALSE])',
    },
    safe: 'log = <<>> \\/ log = <<"target","parent">>',
    witness: 'log # <<>>',
    premises: ['suppliedDispatchPath'],
  },
  priority: {
    cells: ['request'],
    definitions: ['Priority == INSTANCE DOMEventPriorityContract'],
    init: 'request = "none"',
    moves: { Click: 'request = "none" /\\ request\' = Priority!UpdateClass("click","none")' },
    safe: 'request \\in {"none","sync"}',
    witness: 'request = "sync"',
    premises: ['isolatedDOMRequest'],
  },
  // One handler at one supplied path issues exactly one ordinary request.
  click: {
    cells: ['log', 'request'],
    definitions: [
      'Dispatch == INSTANCE DOMDispatchContract',
      'Priority == INSTANCE DOMEventPriorityContract',
    ],
    init: 'log = <<>> /\\ request = "none"',
    moves: {
      Click:
        'log = <<>> /\\ log\' = Dispatch!Handlers([path |-> <<"target">>, phase |-> "bubble", direct |-> FALSE]) /\\ request\' = Priority!UpdateClass("click","none")',
    },
    safe: '(log = <<>> /\\ request = "none") \\/ (log = <<"target">> /\\ request = "sync")',
    witness: 'request = "sync"',
    premises: ['suppliedDispatchPath', 'isolatedDOMRequest', 'oneOrdinaryClick'],
  },
  panel: {
    cells: ['response', 'screen'],
    definitions: [
      'Wire == INSTANCE FlightTransportContract WITH Branches <- 2',
      'Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen',
      'Input == [i \\in 0..2 |-> <<"panel","$news","weather">>[i+1]]',
    ],
    init: 'response = Wire!Initial(Input) /\\ screen = [view |-> "fallback", identity |-> 1]',
    moves: {
      Receive:
        "\\E e \\in Wire!Alphabet \\ {Wire!Again} : Wire!Offer(response,e,response') /\\ UNCHANGED screen",
      Reveal:
        'Wire!Ready(response) /\\ screen\' = [view |-> "content", identity |-> 1] /\\ UNCHANGED response',
    },
    safe: 'screen.view = "content" => Boundary!ShowContent(screen,screen,Wire!Ready(response),1) /\\ Wire!Tree(response) = Input',
    witness: 'screen.view = "content"',
    premises: [
      'flightIndependentStrings',
      'flightRowDelivery',
      'flightDemandProgress',
      'sameResponseEpoch',
    ],
  },
  // R -> O. Publication fixes the consecutive ID and both slots. O has no
  // independent choice of width or payload and cannot enable a reverse step.
  readers: {
    cells: [
      'requests',
      'visible',
      'attached',
      'phase',
      'callbacks',
      'painted',
      'retired',
      'published',
    ],
    definitions: [
      'Root == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 1',
      'Batch == INSTANCE ExternalStoresContract WITH Snapshots <- {0,1}',
      'Frame(x,y) == [id |-> 1, applied |-> {}, children |-> <<>>, context |-> 0, contextReads |-> <<0,0>>, storeReads |-> <<x,y>>]',
    ],
    init: 'Root!Init /\\ Batch!Init',
    moves: {
      Publish:
        '\\E x,y \\in {0,1} : Root!Publication(Frame(x,y), <<>>) /\\ Batch!Publish([id |-> Frame(x,y).id, values |-> Frame(x,y).storeReads])',
      Layout: 'Root!Layout(<<>>,FALSE) /\\ UNCHANGED published',
    },
    safe: 'visible.id = published.id /\\ visible.storeReads = published.values /\\ (published.id = 1 => Len(published.values) = 2 /\\ Batch!Coherent(published.values))',
    witness: 'published.id = 1',
    premises: ['sameStoreCut'],
  },
};

function queue(ref, reducer) {
  const refs = ['published', 'refValue', 'window'];
  const data = ['requests', 'acknowledged', 'value', 'calculations'];
  const frame = ref ? ' /\\ UNCHANGED <<published,refValue,window>>' : '';
  return {
    cells: [...data, ...(ref ? refs : [])],
    definitions: [
      'Step(x,a) == x * 2 + a.amount',
      'First == [id |-> 1, amount |-> 1]',
      'Adjustment == [id |-> 2, amount |-> 1]',
      'Queue == INSTANCE UpdateQueueContract WITH InitialValue <- 0, Apply <- Step',
      ...(reducer
        ? [
            'Start(x) == x',
            'Hook == INSTANCE UseReducerContract WITH Initialize <- Start, Reduce <- Step',
          ]
        : []),
      ...(ref ? ['Ref == INSTANCE EffectsRefsContract'] : []),
    ],
    init: 'Queue!Init' + (ref ? ' /\\ Ref!Init' : ''),
    moves: {
      Submit: 'requests = <<>> /\\ Queue!Submit(First,"sync",calculations)' + frame,
      Prepare:
        'Len(requests) = 1 /\\ calculations = {} /\\ Queue!Calculate(<<Adjustment>>)' + frame,
      Publish:
        'calculations # {} /\\ Len(requests) = 1 /\\ Queue!Publish({"sync"},2,<<Adjustment>>)' +
        (ref ? ' /\\ Ref!Publish("three")' : ''),
      ...(ref
        ? { Finish: 'Ref!Finish /\\ UNCHANGED <<requests,acknowledged,value,calculations>>' }
        : {}),
    },
    safe: [
      '(acknowledged = {} /\\ value = 0) \\/ (acknowledged = {1,2} /\\ value = 3)',
      ...(reducer ? ['value = 3 => Hook!Dispatch("render",0,<<First,Adjustment>>,value,2,1)'] : []),
      ...(ref
        ? [
            '(value = 0 => published = "clear") /\\ (value = 3 => published = "three" /\\ (window = "settled" => refValue = "three"))',
          ]
        : []),
    ]
      .map(s => '(' + s + ')')
      .join(' /\\ '),
    witness: 'value = 3' + (ref ? ' /\\ refValue = "three"' : ''),
    premises: [
      'noFinishedIdentityNoops',
      'completeSyncWord',
      ...(ref ? ['sameAttachmentTicket'] : []),
    ],
  };
}
components.fold = queue(false, true);
components.attach = queue(true, false);
components.cohort = queue(true, true);

for (const alternate of [true, false]) {
  const group = jointProfile('HydrationOwnership', alternate);
  components[alternate ? 'transferSmall' : 'transfer'] = {
    cells: group.variables,
    definitions: [group.source.match(/^Joint == INSTANCE .*$/m)[0]],
    init: 'Joint!Init',
    moves: { Advance: 'Joint!Next' },
    safe: 'Joint!MarkupAgreement /\\ Joint!OwnedListener',
    witness: 'phase = "removed"',
    premises: group.premises,
  };
}

// Only assigned state and local definitions are renamed. Identifiers after
// !, record fields and left sides of WITH substitutions belong to the callee.
function project(component, index) {
  const names = new Set([
    ...component.cells,
    ...Object.keys(component.moves),
    ...component.definitions.map(line => line.match(/^\w+/)[0]),
  ]);
  const rename = text =>
    text.replace(/"[^"]*"|(?<![!.])\b\w+\b(?!\s*<-)/g, word =>
      names.has(word) ? word + index : word,
    );
  const cells = component.cells.map(rename);
  const bindings = component.definitions.map(line => {
    const target = line.match(/INSTANCE (\w+)/)?.[1];
    const implicit = {
      ReconcilerContract: [
        'requests',
        'visible',
        'attached',
        'phase',
        'callbacks',
        'painted',
        'retired',
      ],
      ExternalStoresContract: ['published'],
      UpdateQueueContract: ['requests', 'acknowledged', 'value', 'calculations'],
      EffectsRefsContract: ['published', 'refValue', 'window'],
      HydrationOwnership: component.cells,
    }[target];
    return (
      rename(line) +
      (implicit
        ? (line.includes(' WITH ') ? ', ' : ' WITH ') +
          implicit.map(name => name + ' <- ' + rename(name)).join(', ')
        : '')
    );
  });
  return {
    cells,
    bindings,
    init: rename(component.init),
    safe: rename(component.safe),
    moves: Object.entries(component.moves).map(([name, action]) => [rename(name), rename(action)]),
    witness: rename(component.witness),
    premises: component.premises ?? [],
  };
}

export function compositionProfile(parts, fair = false) {
  if (
    !Array.isArray(parts) ||
    !parts.length ||
    parts.length > 6 ||
    (fair && parts.includes('panel')) ||
    parts.some(name => typeof name !== 'string' || !Object.hasOwn(components, name))
  ) {
    throw Error('Unknown composition component or unsupported product size');
  }
  const ports = parts.map((name, i) => project(components[name], i));
  const cells = ports.flatMap(port => port.cells);
  const moves = ports.flatMap(port => {
    const rest = cells.filter(cell => !port.cells.includes(cell));
    return port.moves.map(([name, body]) => [
      name,
      '(' + body + ')' + (rest.length ? ' /\\ UNCHANGED <<' + rest.join(',') + '>>' : ''),
    ]);
  });
  const conjunction = field => ports.map(port => '(' + port[field] + ')').join(' /\\ ');
  const module = 'Composition';
  const source = [
    '---- MODULE Composition ----',
    '\\* Components ' + parts.join(' ') + (fair ? ' fair' : ''),
    'EXTENDS Naturals, Sequences',
    'VARIABLES ' + cells.join(', '),
    ...ports.flatMap(port => port.bindings),
    'vars == <<' + cells.join(',') + '>>',
    'Init == ' + conjunction('init'),
    ...moves.map(([name, body]) => name + ' == ' + body),
    'Next == ' + moves.map(([name]) => name).join(' \\/ '),
    'Spec == Init /\\ [][Next]_vars' +
      (fair ? moves.map(([name]) => ' /\\ WF_vars(' + name + ')').join('') : ''),
    'Safe == ' + conjunction('safe'),
    'Reached == ' + conjunction('witness'),
    'Never == ~Reached',
    ...(fair ? ['Progress == <>Reached'] : []),
    '====',
    '',
  ].join('\n');
  const config =
    'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n' +
    (fair ? 'PROPERTY Progress\n' : '');
  return { module, source, config, premises: [...new Set(ports.flatMap(port => port.premises))] };
}

export function productBinding(source) {
  const words = source.match(/^\\\* Components ([\w ]+)$/m)?.[1].split(' ');
  if (!words) return;
  const fair = words.at(-1) === 'fair';
  if (fair) words.pop();
  if (fair && words.includes('panel')) return;
  if (words.some(word => !Object.hasOwn(components, word)) || !words.length || words.length > 6)
    return;
  const binding = compositionProfile(words, fair);
  if (binding.source === source) return binding;
}
