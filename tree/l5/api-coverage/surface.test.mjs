import { expect, test } from 'vitest';
import { apiSurface, surface, verifySurface } from './surface.mjs';

test('every host sample and field has a reviewed owner', () => {
  const rows = apiSurface();
  expect(verifySurface()).toBe(rows.size);
  expect(rows.get('react-dom/client.createRoot').fields[0].members).toHaveLength(8);
  expect(rows.get('react-dom/client.hydrateRoot').fields[0].members).toHaveLength(11);
  expect(rows.get('react-dom.createRoot').observed).toEqual([]);
  expect(rows.get('react-server-dom-webpack/server.node.renderToPipeableStream').rules).toContain('0091#b1');
  expect(rows.get('react-dom/server.renderToPipeableStream').rules).toContain('0077#b1');
  expect(rows.get('react-native-renderer/fabric.render').disposition).toBe('native');
  expect(rows.get('react-dom.render').disposition).toBe('removed');
  for (const change of [
    s => s.runtime[0].entries.react.push('newExport'),
    s => s.fields[0].members.pop(),
    s => { s.runtime[0].condition = 'react-server'; },
    s => s.runtime.pop(),
    s => { s.fields[0].parents = ['react-dom.createRoot']; },
    s => { s.extra['react-native-renderer/fabric'] = []; },
  ]) {
    const bad = structuredClone(surface);
    change(bad);
    expect(() => verifySurface(bad)).toThrow();
  }
});
