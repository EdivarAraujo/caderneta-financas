/**
 * Copia as migrações do Prisma (server/prisma/migrations/<ts>_<nome>/migration.sql)
 * para o formato do Netlify Database (web/netlify/database/migrations/<n>_<nome>/migration.sql).
 * O Netlify aplica as pendentes automaticamente a cada deploy.
 *
 * Fluxo para mudar o banco: npm run db:migrate (gera a migração do Prisma) → npm run db:sync-netlify → deploy.
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = 'server/prisma/migrations';
const dest = 'web/netlify/database/migrations'; // relativo ao pacote web (deploy com --filter web)
mkdirSync(dest, { recursive: true });

const prismaDirs = readdirSync(src, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort();

prismaDirs.forEach((name, i) => {
  const slug = name.replace(/^\d+_/, '');
  const target = join(dest, `${String(i + 1).padStart(4, '0')}_${slug}`);
  const file = join(target, 'migration.sql');
  const sql = readFileSync(join(src, name, 'migration.sql'), 'utf8');
  if (/\b(COMMIT|ROLLBACK)\b/i.test(sql)) throw new Error(`${name}: o Netlify não aceita COMMIT/ROLLBACK na migração`);
  if (existsSync(file)) return;
  mkdirSync(target, { recursive: true });
  copyFileSync(join(src, name, 'migration.sql'), file);
  console.log(`+ ${file}`);
});
console.log('Migrações do Netlify em dia.');
