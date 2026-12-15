// Narration script of all chapters as Markdown (what the captions show), for editing or re-recording.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CHAPTERS } from './chapters.mjs'

const out = join(new URL('..', import.meta.url).pathname, 'training/out')
mkdirSync(out, { recursive: true })
const md = [
  '# Project Manager – školicí videa: scénář komentáře',
  '',
  'Sedm krátkých kapitol. Hlas: Jarvis (ElevenLabs), české titulky jsou zvlášť jako .srt (nejsou vypálené v obraze).',
  '',
  ...CHAPTERS.flatMap((c) => [`## ${c.no}. ${c.title}`, '', ...c.steps.map((s) => `${s.cap ?? s.say}\n`), '']),
].join('\n')
writeFileSync(join(out, 'PM-Web-skoleni-komentar.md'), md)
console.log(`script written (${CHAPTERS.length} chapters)`)
