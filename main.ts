import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { buildDossier } from './vendor/makefun-game.ts'

const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output')
const limits = {
  game_max_files: 993,
  game_max_bytes: 48 * 1024 ** 2,
  game_path_max_bytes: 1000,
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 262144 }
}

function handIn() {
  const images = readdirSync(join(import.meta.dirname, 'screenshots'))
  if (images.length < 3 || images.length > limits.screenshots.max) throw Error('Expected three or four captures')
  mkdirSync(output, { recursive: true })
  for (const name of ['game', 'screenshots']) {
    cpSync(join(import.meta.dirname, name), join(output, name), { recursive: true })
  }
  const dossier = buildDossier(output, limits)
  if (dossier.byteLength > 1572864) throw Error('Dossier exceeds the 1.5 MiB limit')
  writeFileSync(join(output, 'dossier.json'), dossier)
}

try {
  handIn()
} catch (error) {
  console.error('Hand-in refused.', error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
