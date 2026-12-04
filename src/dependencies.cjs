const { homedir } = require('node:os');
const { join, resolve } = require('node:path');

function load(name) {
  const bundled = join(homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime',
    'dependencies', 'node', 'node_modules');
  const configured = process.env.MD2PPT_NODE_MODULES;
  for (const candidate of [name, configured && resolve(configured, name), join(bundled, name)]) {
    if (!candidate) continue;
    let entry;
    try {
      entry = require.resolve(candidate);
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
      continue;
    }
    return require(entry);
  }
  throw new Error(`缺少依赖 ${name}。请在项目目录运行 npm install，或设置 MD2PPT_NODE_MODULES。`);
}

module.exports = { load };
