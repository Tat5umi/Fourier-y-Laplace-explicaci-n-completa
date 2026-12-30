// Configuración aparte: el exportador no forma parte de `npm test`. Se usa desde lab-src.
export default { test: { environment: 'node', root: '../lab-src', include: ['../tools/obsidian/exportar.export.ts'] } };
