import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { observeJson } from '../../../kit/host-replay.mjs';

const path = fileURLToPath(new URL('./observe-history.mjs', import.meta.url));
for (const source of ['main','release']) {
  test.each(['production','development'])(source + ' %s tagged lifetime, replacement and recovery words', async mode => {
    const {ordinary, boundaryCount, app} = await observeJson(path, [source, mode], mode);
    expect(ordinary).toHaveLength(25);
    expect(boundaryCount).toBe(8);
    expect(app.map(row => row.draft)).toEqual(['edit','edit','','','','','']);
    expect(app[3]).toMatchObject({body:2,citations:0,printed:false,cache:'saved'});
    expect(app[4]).toMatchObject({body:2,citations:2,printed:true});
    expect(app[5]).toMatchObject({error:true,printed:false});
    expect(app[6]).toMatchObject({error:false,printed:true});
  }, 20000);
}
