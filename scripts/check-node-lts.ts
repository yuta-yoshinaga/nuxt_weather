import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export function parseMajor (text: string): number {
  const match = /^\s*v?(\d+)(?:\.\d+\.\d+)?\s*$/.exec(text)
  if (!match) {
    throw new Error('Invalid Node.js version')
  }
  return Number(match[1])
}

export function latestLtsMajor (index: unknown): number {
  if (!Array.isArray(index)) {
    throw new Error('Invalid Node.js release index')
  }

  const majors = index.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null || !('version' in entry) || !('lts' in entry)) {
      return []
    }
    const version = entry.version
    const lts = entry.lts
    if (typeof version !== 'string' || typeof lts !== 'string' || lts.length === 0) {
      return []
    }
    const match = /^v(\d+)\.\d+\.\d+$/.exec(version)
    return match ? [Number(match[1])] : []
  })

  if (majors.length === 0) {
    throw new Error('No Node.js LTS releases found')
  }
  return Math.max(...majors)
}

async function main (): Promise<void> {
  const versionText = await readFile(new URL('../.node-version', import.meta.url), 'utf8')
  const current = parseMajor(versionText)
  const response = await fetch('https://nodejs.org/dist/index.json', { signal: AbortSignal.timeout(30_000) })
  if (!response.ok) {
    throw new Error(`Node.js release index request failed: ${response.status}`)
  }
  const latest = latestLtsMajor(await response.json())
  process.stdout.write(`current=${current}\nlatest=${latest}\noutdated=${latest > current}\n`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  })
}
