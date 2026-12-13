// npm run db:init — creates the tables and loads the seed data.
import { readFileSync } from 'node:fs'
import { db } from '../src/db/index.js'

for (const name of ['schema', 'seed']) {
  const sql = readFileSync(new URL(`../sql/${name}.sql`, import.meta.url), 'utf8')
  await db.query(sql)
  console.log(`sql/${name}.sql — готово`)
}
await db.end()
