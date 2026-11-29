'use strict';
// Bundle only our flat, compiled CommonJS modules. Obsidian and Node/Electron
// modules are intentionally resolved by the host, not copied into the plugin.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, '.build');
const files = fs.readdirSync(dir).filter(name => /^[a-z]+\.js$/.test(name) && name !== 'nativeworker.js').sort();
fs.copyFileSync(path.join(dir,'nativeworker.js'),path.join(root,'nativeworker.js'));
if (!files.includes('main.js')) throw new Error('Missing compiled entry; run tsc first.');
const factories = files.map(name => {
  const id = './' + name.slice(0, -3);
  const code = fs.readFileSync(path.join(dir, name), 'utf8');
  // Our own modules are flat and imported without file extensions.
  for (const match of code.matchAll(/require\("(\.\/[^"\n]+)"\)/g)) {
    if (!files.includes(match[1].slice(2) + '.js')) throw new Error(`Missing module ${match[1]}`);
  }
  return `${JSON.stringify(id)}: function(module, exports, require) {\n${code}\n}`;
});
const bundle = `// GENERATED from src/*.ts by npm run build. Do not edit directly.\n'use strict';\nconst __pdpLoad = (() => {\n  const hostRequire = require;\n  const factories = {\n${factories.join(',\n')}\n  };\n  const cache = Object.create(null);\n  function load(id) {\n    if (!Object.hasOwn(factories, id)) {\n      if (id.startsWith('.')) throw new Error('Unknown bundled module: ' + id);\n      return hostRequire(id);\n    }\n    if (Object.hasOwn(cache, id)) return cache[id].exports;\n    const m = {exports:{}};\n    cache[id] = m;\n    try { factories[id](m, m.exports, load); } catch (error) { delete cache[id]; throw error; }\n    return m.exports;\n  }\n  return load;\n})();\nmodule.exports = __pdpLoad('./main');\n`;
fs.writeFileSync(path.join(root, 'main.js'), bundle, 'utf8');
console.log(`Bundled ${files.length} TypeScript modules into main.js`);
