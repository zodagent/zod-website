// Copies the connectors marketplace into the site, so the page does not depend on a repository being public.
//   node scripts/sync-marketplace.mjs [path to a checkout of zodagent/marketplace]     (default ../zod-marketplace)
// Writes src/assets/marketplace/{connectors.json,routines.json,logos/}, which the site serves at /marketplace/.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'

const from = resolve(process.argv[2] || join(import.meta.dirname, '..', '..', 'zod-marketplace'))
const to = join(import.meta.dirname, '..', 'src', 'assets', 'marketplace')
if (!existsSync(join(from, 'connectors.json'))) throw new Error(`no connectors.json in ${from}`)
rmSync(to, { recursive: true, force: true })
mkdirSync(to, { recursive: true })
for (const f of ['connectors.json', 'routines.json']) if (existsSync(join(from, f))) cpSync(join(from, f), join(to, f))
if (existsSync(join(from, 'logos'))) cpSync(join(from, 'logos'), join(to, 'logos'), { recursive: true })
console.log(`marketplace: copied from ${from}`)
