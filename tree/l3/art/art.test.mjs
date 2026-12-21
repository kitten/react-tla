import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {JSDOM} from 'jsdom';
import {pressPath} from './dispatch.mjs';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`ART surface ${source} %s`, mode => {
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, rejected} = JSON.parse(output);
    expect(traces).toHaveLength(1);
    expect(rejected).toBe(4);
  }, 30000);
}

test('a throwing listener on a detached ART path is not a silent click', () => {
  const {window} = new JSDOM('<svg><path /></svg>');
  try {
    const path = window.document.querySelector('path');
    path.remove();
    path.addEventListener('click', () => { throw new Error('lingering listener'); }, {once: true});
    expect(() => pressPath(window, path)).toThrow('lingering listener');
    expect(() => pressPath(window, path)).not.toThrow();
  } finally {
    window.close();
  }
});
