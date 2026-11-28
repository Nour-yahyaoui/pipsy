// Build the static landing page into site/dist (deterministic, no timestamps).
// Consumes the same canonical sources as every other distribution:
// site/src (hand-written) + packages/pipsy/catalog.json + crate illustrations +
// actix-icons (npm) for 24x24 UI icons.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'site', 'dist');
const src = join(root, 'site', 'src');
const catalogPath = join(root, 'packages', 'pipsy', 'catalog.json');
// packages/pipsy/illustrations holds flat copies of every registered item
// (crate-sourced SVGs and math-pack art extracted from its Rust sources).
const artDir = join(root, 'packages', 'pipsy', 'illustrations');
const actixIconsBundle = join(root, 'node_modules', 'actix-icons', 'dist', 'actix-icons.min.js');
const actixIconsNotices = join(root, 'node_modules', 'actix-icons', 'THIRD_PARTY_NOTICES.md');

if (!existsSync(catalogPath)) {
  console.error('packages/pipsy/catalog.json is missing — run `npm run generate` first.');
  process.exit(1);
}
if (!existsSync(actixIconsBundle)) {
  console.error('node_modules/actix-icons is missing — run `npm install` first.');
  process.exit(1);
}

const catalog = readFileSync(catalogPath, 'utf8');
rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'assets', 'illustrations'), { recursive: true });

cpSync(src, dist, { recursive: true });
writeFileSync(join(dist, 'assets', 'catalog.json'), catalog);
cpSync(actixIconsBundle, join(dist, 'assets', 'actix-icons.min.js'));
cpSync(actixIconsNotices, join(dist, 'assets', 'actix-icons-THIRD_PARTY_NOTICES.md'));

let count = 0;
for (const file of readdirSync(artDir).sort()) {
  if (file.endsWith('.svg')) {
    cpSync(join(artDir, file), join(dist, 'assets', 'illustrations', file));
    count += 1;
  }
}

const parsed = JSON.parse(catalog);
console.log(`Built site/dist: ${count} illustration(s), ${parsed.aliases ? Object.keys(parsed.aliases).length : 0} alias(es), catalog v${parsed.version}.`);
