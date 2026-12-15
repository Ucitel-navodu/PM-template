// Demo workspace for the training deck and videos: the sample project with fictitious people and
// a neutral project name (no real colleagues in material that will be shared).
// Usage: npx vite-node training/demo.ts <out.pmw>
import { writeFileSync } from 'node:fs'
import { createSampleWorkspace, serializeWorkspace } from '../src/domain/workspace'

const RENAME: [string, string][] = [
  ['Mariusz Pniewski', 'Martin Dvořák'],
  ['M. Pniewski', 'M. Dvořák'],
  ['Petr Procházka', 'Pavel Horák'],
  ['P. Procházka', 'P. Horák'],
  ['Vlastimil Šitina', 'Jana Nováková'],
  ['V. Šitina', 'J. Nováková'],
  ['S. Glabinski', 'T. Král'],
  ['TMS program', 'Modernizace skladu (WMS)'],
  ['TMS-2026', 'WMS-2026'],
  ['Integrace TMS', 'Integrace WMS'],
]

export function demoWorkspaceJson(): string {
  const ws = createSampleWorkspace()
  ws.reportSettings = { ...ws.reportSettings, organization: 'IT – řízení projektů' }
  let text = serializeWorkspace(ws)
  for (const [a, b] of RENAME) text = text.split(a).join(b)
  for (const name of ['Pniewski', 'Procházka', 'Šitina', 'Glabinski', 'Vlastimil', 'Mariusz']) {
    if (text.includes(name)) throw new Error(`demo data still contains ${name}`)
  }
  return text
}

const out = process.argv[2]
if (out) {
  writeFileSync(out, demoWorkspaceJson())
  console.log(`demo workspace written to ${out}`)
}
