import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

// Build estático: src/ + arquivos raiz -> dist/
// Não há bundler. O resultado é o que o navegador e o Capacitor carregam.

const root = process.cwd();
const dist = join(root, 'dist');

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const files = ['index.html', 'styles.css', 'manifest.webmanifest', 'sw.js'];
const dirs = ['src', 'icons'];

for (const file of files) {
  const from = join(root, file);
  if (!existsSync(from)) throw new Error(`arquivo ausente: ${file}`);
  cpSync(from, join(dist, file));
}

for (const dir of dirs) {
  const from = join(root, dir);
  if (!existsSync(from)) throw new Error(`pasta ausente: ${dir}`);
  cpSync(from, join(dist, dir), { recursive: true });
}

console.log('build ok → dist/');
