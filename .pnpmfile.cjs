const { existsSync, readFileSync, unlinkSync } = require('node:fs');
const { join } = require('node:path');

module.exports = {
  hooks: {
    async beforePacking(pkg, dir) {
      if (dir !== join(__dirname, '.react/pack')) return pkg;
      // pnpm runs this hook even with lifecycle scripts disabled. Only the
      // pnpm process that ran prepack may consume the staged manifest.
      const owner = join(dir, '.owner');
      if (!existsSync(owner) || readFileSync(owner, 'utf8') !== String(process.ppid)) {
        throw new Error('Pack requires a fresh stage from prepack.');
      }
      const { headRevision } = await import('./scripts/package/pack-stamp.mjs');
      const stamp = path => readFileSync(join(path, 'react-tla.sha'), 'utf8').trim();
      const revision = existsSync(join(__dirname, '.git')) ? headRevision(__dirname) : stamp(__dirname);
      if (stamp(dir) !== revision) throw new Error('Pack stage no longer matches the source revision.');
      // pnpm already has the manifest, including on dry runs that skip postpack.
      unlinkSync(join(dir, 'package.json'));
      return pkg;
    },
  },
};
