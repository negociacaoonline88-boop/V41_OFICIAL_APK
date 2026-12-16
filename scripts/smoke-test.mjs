import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const requiredFiles = [
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'sw.js',
  'capacitor.config.json',
  'src/app.js',
  'src/core/decision.js',
  'src/core/scenario.js',
  'src/core/simulator.js',
  'src/core/strategies.js',
  'src/core/vision.js',
  'src/data/pairs.js',
];

for (const file of requiredFiles) {
  assert.equal(existsSync(join(root, file)), true, `arquivo obrigatório ausente: ${file}`);
}

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
assert.ok(pkg.scripts && pkg.scripts.build, 'script build ausente no package.json');

console.log('OK — smoke test básico validou arquivos essenciais e package.json.');
