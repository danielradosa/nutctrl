import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const skipped = new Set(['node_modules', '.git', 'dist', 'release', '.claude']);
const textExtensions = new Set([
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.svelte',
  '.css',
  '.json',
  '.html',
  '.md',
  '.svg',
  '.yml',
  '.yaml',
  '.txt',
]);
const textDotfiles = new Set(['.gitignore', '.prettierignore', '.prettierrc', '.editorconfig']);

function strip(dir) {
  for (const name of readdirSync(dir)) {
    if (skipped.has(name)) continue;
    const file = join(dir, name);
    if (statSync(file).isDirectory()) strip(file);
    else if (textExtensions.has(extname(name)) || textDotfiles.has(name)) {
      const text = readFileSync(file, 'utf8');
      const trimmed = text.replace(/\s+$/, '');
      if (trimmed !== text) writeFileSync(file, trimmed);
    }
  }
}

strip(process.cwd());