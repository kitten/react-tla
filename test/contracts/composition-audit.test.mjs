import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { join } from 'node:path';
import {
  auditPublicBoundary, checkModule, consumerVerdict, jointGroups, jointProfile,
  moduleIndex, moduleLibraries, stageProfile, tree, withScratch,
} from '../../src/api.mjs';
import { compositionProfile } from '../../src/composition/composition-profiles.mjs';
import { compositionRegister } from '../../src/composition/composition-register.mjs';

const index = moduleIndex(tree);
const notice = 'multiContractComposition';
let serial = 0;
function exercise(home, p, source = p.source, config = p.config, declaredPremises = p.premises) {
  const dir = join(home, String(++serial));
  const file = stageProfile(dir, p.module, source, config);
  return { file, audit: auditPublicBoundary([file], {declaredPremises}),
    run: () => checkModule(p.module + '.tla', p.module + '.cfg', dir, 1, moduleLibraries(tree, index, file)) };
}

test('all exact bounds require the full premise set and unchanged entry', () => {
  withScratch('exact-', dir => {
    let omitted = 0;
    for (const group of Object.keys(jointGroups)) for (const alt of [false,true]) {
      const p = jointProfile(group, alt);
      expect(exercise(dir, p).audit.joint).toEqual({group, bound:p.bound, premises:p.premises});
      for (const id of p.premises) {
        const names = [...p.premises.filter(key => id !== key), notice];
        expect(exercise(dir,p,p.source,p.config,names).audit.notices[0]).toMatchObject({missing:[id], declared:true});
        omitted++;
      }
      expect(exercise(dir,p,p.source,p.config + '\nCONSTRAINT Stop\n').audit.joint).toBeUndefined();
    }
    expect(omitted).toBe(50);
  });
});

test('joint credit requires each generated obligation in its original section at both bounds', () => {
  withScratch('obligations-', dir => {
    for (const group of Object.keys(jointGroups)) for (const alt of [false,true]) {
      const p = jointProfile(group, alt);
      const audit = config => exercise(dir, p, p.source.replace('====', 'Monitor == TRUE\n===='), config).audit;
      const lines = p.config.split('\n');
      const obligation = /^(?:INVARIANTS?|PROPERT(?:Y|IES)) /;
      const base = lines.filter(line => !obligation.test(line));
      const checks = lines.filter(line => obligation.test(line)).flatMap(line => {
        const [section, ...names] = line.split(/\s+/);
        return names.map(name => [section, name]);
      });
      const check = items => audit([...base, ...items.map(item => item.join(' ')), 'INVARIANT Monitor'].join('\n'));
      expect(check(checks).joint?.group).toBe(group);
      const reject = items => {
        const result = check(items);
        expect(result.joint).toBeUndefined();
        expect(result.notices.map(row => row.id)).toContain(notice);
      };
      reject([]);
      for (const [i,[section, name]] of checks.entries()) {
        const rest = checks.toSpliced(i,1);
        reject(rest);
        reject([...rest, [section.startsWith('INV') ? 'PROPERTY' : 'INVARIANT', name]]);
      }
    }
  });
});

test('imports and the notice name alone never prove an edge', () => {
  withScratch('bare-', dir => {
    const file = join(dir, 'Bare.tla');
    for (const {left,right,id} of compositionRegister().values()) {
      writeFileSync(file, ['---- MODULE Bare ----','A == INSTANCE '+left,'B == INSTANCE '+right,'===='].join('\n'));
      for (const declaredPremises of [[],[notice]]) {
        const audit = auditPublicBoundary([file], {declaredPremises});
        expect(audit.notices[0]).toMatchObject({id:notice,declared:!!declaredPremises.length});
        expect(audit.notices[0].reason).toContain('pair:'+id+' ');
      }
    }
  });
}, 60000);

for (const name of ['visit reveal','visit visit','dispatch priority','click','readers','attach','fold',
  'cohort','transfer visit','transferSmall visit','visit reveal priority','readers cohort']) {
  test(name + ' has a reachable joint observation under each service and a safety projection', () => {
    withScratch('composition-', dir => {
      const p = compositionProfile(name.split(' '), true);
      const {audit,run} = exercise(dir,p);
      expect(audit.notices).toEqual([]);
      expect(audit.joint).toBeUndefined();
      expect(audit.requiredPremises).toEqual([]);
      const result = run();
      expect(result.status, result.output).toBe(0);
      const noReach = p.config.replace('INVARIANT Safe\nPROPERTY Progress','INVARIANT Never');
      expect(exercise(dir,p,p.source,noReach).run().status).toBe(12);
      expect(exercise(dir,p,p.source,noReach).audit.notices[0].id).toBe(notice);
      expect(exercise(dir,p,p.source.replace(/ \/\\ WF_vars\(\w+\)/,'' )).audit.notices[0].id).toBe(notice);
      for (const id of p.premises) {
        expect(exercise(dir,p,p.source,p.config,p.premises.filter(i => i !== id)).audit.notices[0].reason).toContain(id);
      }
      expect(exercise(dir,compositionProfile(name.split(' '))).audit.notices).toEqual([]);
    });
  });
}

test('rejects reversed implication, partial words, split tickets, hidden inputs and cyclic service', () => {
  withScratch('incompatible-', dir => {
    for (const [parts,from,to] of [
      ['readers','Frame0(x,y).storeReads','<<x>>'],
      ['fold','<<First0,Adjustment0>>','<<First0>>'],
      ['cohort','Ref0!Publish("three")','Ref0!Publish("other")'],
      ['attach',' /\\ Ref0!Publish',' \\/ Ref0!Publish'],
      ['visit reveal','ready1 /\\ screen1','ready1 /\\ visited0 /\\ screen1'],
      ['visit reveal','observation <- screen1','observation <- visited0'],
      ['visit visit','Visit0 \\/ Visit1','Visit0 /\\ Visit1'],
      ['visit reveal priority','~visited0','request2 = "sync" /\\ ~visited0'],
      ['click','"click","none"','"click","sync"'],
      ['transfer visit','Joint0!OwnedListener','TRUE'],
      ['dispatch priority','log0 = <<>> /\\','request1 = "sync" /\\'],
      ['readers cohort','Root0!Init','Root0!Init /\\ value1 = 0'],
    ]) {
      const p = compositionProfile(parts.split(' '));
      const altered = p.source.replace(from,to);
      expect(altered, from).not.toBe(p.source);
      expect(exercise(dir,p,altered).audit.notices[0].id).toBe(notice);
    }
  });
});

const gate = String.raw`---- MODULE Gate ----
EXTENDS Naturals
VARIABLES ready, screen, visited
Items == INSTANCE ChildrenContract
Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen
Init == visited = FALSE /\ ready = FALSE /\ screen = [view |-> "fallback", identity |-> 1]
Settle == ~ready /\ ready' = TRUE /\ UNCHANGED <<screen,visited>>
Reveal == TRUE /\ ready /\ screen' = [view |-> "content", identity |-> 1] /\ UNCHANGED <<ready,visited>>
Visit == ~visited /\ visited' = Items!Only(Items!Leaf("element", 9, "k")) /\ UNCHANGED <<ready,screen>>
Next == Visit \/ Settle \/ Reveal
Spec == Init /\ [][Next]_<<ready, screen, visited>>
Safe == screen.view = "content" => Boundary!ShowContent(screen, screen, ready, 1)
NeverRevealed == ~visited \/ screen.view # "content"
====
`;

test('checks the caller frame and guard, including aliases, and propagates only proved discharge', () => {
  withScratch('private-', dir => {
    const p = {module:'Gate',source:gate,config:'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n'};
    const good = exercise(join(dir,'good'),p);
    expect(good.audit.notices).toEqual([]);
    const helper = gate.replace('Settle ==','Flag == TRUE\nSettle ==').replace("ready' = TRUE","ready' = Flag");
    expect(exercise(dir,p,helper.replaceAll('Items','Traversal')).audit.notices).toEqual([]);
    for (const text of [helper.replace('Flag == TRUE','Flag == visited'),
      gate.replace('Reveal == TRUE','Reveal == visited'),gate.replace('screen,visited>>','screen,ready>>'),
      gate.replace('Visit \\/ Settle','Visit /\\ Settle')]) {
      expect(exercise(dir,p,text).audit.notices[0].id).toBe(notice);
    }
    const fault = exercise(join(dir,'fault'),p,gate.replace('TRUE /\\ ready','TRUE /\\ TRUE')).run();
    const witness = exercise(join(dir,'witness'),p,gate,p.config.replace('Safe','NeverRevealed')).run();
    const pristine = good.run();
    const verdict = modelFiles => consumerVerdict({modelFiles, pristine, pristineConfig:p.config,
      properties:['Safe'], faults:{Safe:fault}, witnesses:[{name:'NeverRevealed',run:witness}]});
    const grade = verdict([good.file]);
    expect(grade.pass,grade.expected).toBe(true);
    expect(grade.claim.notices).toEqual([]);
    expect(grade.claim.joint).toBeUndefined();
    const copy = exercise(dir,p);
    expect(verdict([copy.file]).pass).toBe(true);
    expect(verdict(join(dir,'good')).pass).toBe(true);
    const unrelated = exercise(dir,jointProfile('QueueSearch'));
    writeFileSync(good.file, helper);
    for (const files of [[unrelated.file], [good.file], join(dir,'good')]) {
      const wrong = verdict(files);
      expect(wrong.pass).toBe(false);
      expect(wrong.expected).toContain('checked pristine caller');
      expect(wrong.claim.joint).toBeUndefined();
    }
  });
});

test('two demanded handles permit reveal within one response, without assuming settlement', () => {
  withScratch('panel-', dir => {
    const p = compositionProfile(['panel']);
    const panel = exercise(dir,p);
    expect(panel.audit.notices).toEqual([]);
    const run = panel.run();
    expect(run.status,run.output).toBe(0);
    expect(exercise(dir,p,p.source,p.config.replace('Safe','Never')).run().status).toBe(12);
    const early = exercise(dir,p,p.source.replace('Wire0!Ready(response0)','TRUE'));
    expect(early.audit.notices[0].id).toBe(notice);
    expect(early.run().status).toBe(12);
    expect(() => compositionProfile(['panel'],true)).toThrow();
  });
});

test('joint claims bind the actual library search to the shipped closure', () => {
  withScratch('joint-closure-', dir => {
    const p = jointProfile('QueueSearch');
    const source = p.source.replace('====', 'Include == TRUE\nNeverDone == app.phase # "drained"\n====');
    const run = (text, config) => {
      const cwd = join(dir, String(++serial));
      const file = stageProfile(cwd, p.module, text, p.config);
      writeFileSync(join(cwd,'run.cfg'), config);
      const libraries = [library, ...moduleLibraries(tree, index, file)];
      return {file, result:checkModule(p.module + '.tla','run.cfg',cwd,1,libraries)};
    };
    const library = join(dir,'lib');
    mkdirSync(library);
    const installed = readFileSync(join(tree,p.path + '.tla'),'utf8');
    const shadow = join(library,'QueueSearch.tla');
    const grade = (config = p.config, extra = '') => {
      const {file, result:pristine} = run(source,config + extra);
      const fault = run(source.replace('Joint!EveryFrame','app.phase = "idle"'),
        'SPECIFICATION Spec\nINVARIANT EveryFrame\nCHECK_DEADLOCK FALSE\n' + extra).result;
      const witness = run(source,'SPECIFICATION Spec\nINVARIANT NeverDone\nCHECK_DEADLOCK FALSE\n' + extra).result;
      expect([pristine.status,fault.status,witness.status]).toEqual([0,12,12]);
      return consumerVerdict({modelFiles:[file], declaredPremises:p.premises, pristine,
        pristineConfig:p.config, properties:['EveryFrame'], faults:[fault], witnesses:[witness]});
    };
    writeFileSync(shadow,installed);
    const genuine = grade();
    expect(genuine.pass,genuine.expected).toBe(true);
    expect(genuine.claim.joint?.group).toBe('QueueSearch');
    const reduced = grade('SPECIFICATION Spec\nINVARIANT EveryFrame\nCHECK_DEADLOCK FALSE\n');
    const constrained = grade(p.config,'CONSTRAINT Include\n');
    for (const result of [reduced, constrained]) {
      expect(result.pass,result.expected).toBe(true);
      expect(result.claim.joint).toBeUndefined();
      expect(result.claim.notices.map(row => row.id)).toContain(notice);
    }
    writeFileSync(shadow,installed.replace('EveryFrame ==','EveryFrame == app = app\nOldEveryFrame =='));
    const wrong = grade();
    expect(wrong.pass).toBe(false);
    expect(wrong.expected).toContain('canonical dependencies');
    expect(wrong.claim.joint).toBeUndefined();
  });
});
