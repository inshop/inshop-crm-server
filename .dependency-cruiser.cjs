// The import rules of the map. The module dependencies come from ARCHITECTURE.md,
// so the rules and the map cannot disagree.
const { readMap } = require('./scripts/checks/map.mjs');

const { modules } = readMap(__dirname);

const moduleRules = modules.flatMap(({ name, depends }) => [
  {
    name: `${name}-reached-through-index`,
    severity: 'error',
    comment: `Other code reaches the ${name} module only through its index.ts.`,
    from: { pathNot: `^src/modules/${name}/` },
    to: { path: `^src/modules/${name}/(?!index\\.ts$)` },
  },
  {
    name: `${name}-imports-only-listed-modules`,
    severity: 'error',
    comment: `The ${name} module imports only the modules the map lists for it.`,
    from: { path: `^src/modules/${name}/` },
    to: {
      path: '^src/modules/[^/]+/',
      pathNot: [
        `^src/modules/${name}/`,
        ...depends.map((dependency) => `^src/modules/${dependency}/`),
      ],
    },
  },
]);

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'No import cycles.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'shared-never-imports-a-module',
      severity: 'error',
      comment: 'A shared place imports no module.',
      from: { path: '^src/shared/' },
      to: { path: '^src/modules/' },
    },
    {
      name: 'product-never-imports-tests',
      severity: 'error',
      comment: 'Product code never imports test code.',
      from: { path: '^src/' },
      to: { path: '^test/' },
    },
    ...moduleRules,
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    moduleSystems: ['es6', 'cjs'],
    tsPreCompilationDeps: true,
  },
};
