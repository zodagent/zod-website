// Copies the connectors marketplace into the site, so the page does not depend on a repository being public.
//   node scripts/sync-marketplace.mjs [path to a checkout of zodagent/marketplace]     (default ../zod-marketplace)
// Writes src/assets/marketplace/{connectors.json,routines.json,logos/}, which the site serves at /marketplace/.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

// ids that are not offered on this site (for example, an app whose repository is private); the snapshot drops them
const EXCLUDE = ['sheets']
const from = resolve(process.argv[2] || join(import.meta.dirname, '..', '..', 'zod-marketplace'))
const to = join(import.meta.dirname, '..', 'src', 'assets', 'marketplace')
if (!existsSync(join(from, 'connectors.json'))) throw new Error(`no connectors.json in ${from}`)
rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const f of ['connectors.json', 'routines.json']) if (existsSync(join(from, f))) cpSync(join(from, f), join(to, f))
if (existsSync(join(from, 'logos'))) cpSync(join(from, 'logos'), join(to, 'logos'), { recursive: true })
const file = join(to, 'connectors.json')
const list = JSON.parse(readFileSync(file, 'utf8'))
list.connectors = list.connectors.filter((c) => !EXCLUDE.includes(c.id))
writeFileSync(file, JSON.stringify(list, null, 2) + '\n')
for (const id of EXCLUDE) rmSync(join(to, 'logos', `${id}.svg`), { force: true })
console.log(`marketplace: copied from ${from} (without ${EXCLUDE.join(', ')})`)
