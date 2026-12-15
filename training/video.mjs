// Training videos: narration (ElevenLabs, Jarvis' voice) + a scripted recording of the app in the
// same rhythm + brand title / end cards + Czech captions (a switchable track and .srt).
// Usage: npx vite-node training/video.mjs [chapter-id ...] [--dry]   (--dry: no speech, estimated timing)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CACHE, ROOT, demoContext, installCursor, loadDemo, speech } from './lib.mjs'
import { CHAPTERS } from './chapters.mjs'
import { logoSvg, symbolSvg } from '../src/lib/brand'

const OUT = join(ROOT, 'training/out/video')
const GAP = 0.45 // seconds of silence after each narration step

const args = process.argv.slice(2)
const dry = args.includes('--dry')
const only = args.filter((a) => !a.startsWith('--'))

const srtTime = (s) => {
  const ms = Math.max(0, Math.round(s * 1000))
  const p = (n, w = 2) => String(n).padStart(w, '0')
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`
}

/** Captions of one step: sentences grouped into chunks of at most ~110 characters, timed by length. */
function captionChunks(text, start, dur) {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text]
  const chunks = []
  for (const s of sentences) {
    const t = s.trim()
    if (!t) continue
    if (chunks.length && (chunks.at(-1) + ' ' + t).length <= 110) chunks[chunks.length - 1] += ' ' + t
    else chunks.push(t)
  }
  const total = chunks.reduce((n, c) => n + c.length, 0)
  let t = start
  return chunks.map((c) => {
    const d = (dur * c.length) / total
    const out = { from: t, to: t + d, text: wrap(c) }
    t += d
    return out
  })
}
const wrap = (t, max = 62) => {
  if (t.length <= max) return t
  const words = t.split(' ')
  let a = ''
  while (words.length && (a + ' ' + words[0]).trim().length <= Math.ceil(t.length / 2) + 6) a = (a + ' ' + words.shift()).trim()
  return `${a}\n${words.join(' ')}`
}

/** Full-screen brand card (title / end) laid over the app page. */
async function card(page, { kicker, title, sub }) {
  await page.evaluate(
    ({ kicker, title, sub, logo, symbol }) => {
      document.getElementById('__card')?.remove()
      document.querySelectorAll('.__spot').forEach((e) => e.remove())
      const c = document.createElement('div')
      c.id = '__card'
      c.innerHTML = `<div style="position:absolute;right:-128px;top:-172px;width:615px;height:615px">${symbol}</div>
        <div style="position:absolute;left:90px;top:248px;right:520px;color:#fff;font-family:Arial,sans-serif">
          <div style="font-size:22px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.9">${kicker}</div>
          <div style="font-size:56px;font-weight:700;line-height:1.08;margin-top:14px">${title}</div>
          ${sub ? `<div style="font-size:22px;margin-top:20px;opacity:.95">${sub}</div>` : ''}
        </div>
        <div style="position:absolute;left:90px;bottom:68px;width:225px">${logo}</div>`
      Object.assign(c.style, { position: 'fixed', inset: '0', background: '#d81e04', zIndex: 2147483600, overflow: 'hidden', transition: 'opacity .5s' })
      document.body.appendChild(c)
    },
    { kicker, title, sub, logo: logoSvg('negative'), symbol: symbolSvg(true) },
  )
}
async function uncard(page) {
  await page.evaluate(() => {
    const c = document.getElementById('__card')
    if (!c) return
    c.style.opacity = '0'
    setTimeout(() => c.remove(), 520)
  })
  await page.waitForTimeout(550)
}

async function recordChapter(ch) {
  console.log(`\n== ${ch.id}: ${ch.title}`)
  // 1) narration first: its length sets the rhythm of the recording
  const steps = []
  for (const st of ch.steps) {
    const voice = dry ? { duration: Math.max(1.5, st.say.length / 14) } : await speech(st.say)
    steps.push({ ...st, voice })
  }
  // 2) recording
  const tmp = join(CACHE, `rec-${ch.id}`)
  rmSync(tmp, { recursive: true, force: true })
  const { browser, ctx } = await demoContext({ video: tmp, scale: 4 / 3 })
  const page = await ctx.newPage()
  const created = Date.now()
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? (ch.prompt ?? 'Nový projekt') : undefined))
  page.on('pageerror', (e) => console.log('  page error:', e.message))
  await installCursor(page)
  await loadDemo(page, { keepLinked: ch.linked !== false, page: ch.start ?? 'dashboard' })
  if (ch.prepare) await ch.prepare(page) // before the first step: cut from the video
  await card(page, { kicker: `Kapitola ${ch.no} z 7`, title: ch.title, sub: 'Project Manager – školení pro projektové manažery' })
  await page.waitForTimeout(400)
  const t0 = Date.now()
  const timeline = []
  for (const [i, st] of steps.entries()) {
    const start = (Date.now() - t0) / 1000
    if (i === 1) await uncard(page)
    if (st.end) await card(page, { kicker: `Kapitola ${ch.no} z 7`, title: st.end, sub: ch.next ? `Další kapitola: ${ch.next}` : 'Děkujeme za pozornost' })
    try {
      if (st.act) await st.act(page)
    } catch (e) {
      console.log(`  step ${i} action failed: ${e.message.split('\n')[0]}`)
      if (!dry) throw e
    }
    const need = st.voice.duration + GAP + (st.hold ?? 0)
    const spent = (Date.now() - t0) / 1000 - start
    if (spent < need) await page.waitForTimeout((need - spent) * 1000)
    timeline.push({ start, dur: st.voice.duration, text: st.cap ?? st.say, file: st.voice.file })
  }
  await page.waitForTimeout(800)
  const total = (Date.now() - t0) / 1000
  const video = page.video()
  await page.close()
  const raw = await video.path()
  await ctx.close()
  await browser.close()
  const offset = (t0 - created) / 1000

  // 3) captions
  mkdirSync(OUT, { recursive: true })
  const base = join(OUT, `${String(ch.no).padStart(2, '0')}-${ch.id}`)
  const cues = timeline.flatMap((t) => captionChunks(t.text, t.start, t.dur))
  writeFileSync(`${base}.srt`, cues.map((c, i) => `${i + 1}\n${srtTime(c.from)} --> ${srtTime(c.to)}\n${c.text}\n`).join('\n'))
  writeFileSync(`${base}.txt`, `${ch.title}\n\n${timeline.map((t) => t.text).join('\n\n')}\n`)

  // 4) audio track: every step at its start time
  const voiced = timeline.filter((t) => t.file)
  const audio = join(tmp, 'voice.m4a')
  if (voiced.length) {
    const inputs = voiced.flatMap((t) => ['-i', t.file])
    const delays = voiced.map((t, i) => `[${i}:a]adelay=${Math.round(t.start * 1000)}:all=1[a${i}]`).join(';')
    const mix = `${voiced.map((_, i) => `[a${i}]`).join('')}amix=inputs=${voiced.length}:normalize=0:dropout_transition=0,apad,atrim=0:${total.toFixed(2)},loudnorm=I=-16:TP=-1.5:LRA=11[out]`
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-filter_complex', `${delays};${mix}`, '-map', '[out]', '-c:a', 'aac', '-b:a', '160k', audio])
  }
  // 5) final video: trimmed to the first step, voice, Czech captions as a separate track (off by
  // default, the player turns them on) - nothing is burned into the picture
  execFileSync('ffmpeg', [
    '-y', '-v', 'error', '-ss', offset.toFixed(3), '-i', raw, ...(voiced.length ? ['-i', audio] : []), '-i', `${base}.srt`,
    '-t', total.toFixed(2), '-vf', 'fps=30,scale=1920:1080:flags=lanczos',
    '-map', '0:v', ...(voiced.length ? ['-map', '1:a', '-c:a', 'copy'] : []), '-map', `${voiced.length ? 2 : 1}:s`,
    '-c:s', 'mov_text', '-metadata:s:s:0', 'language=cze', '-metadata:s:s:0', 'title=Čeština', '-disposition:s:0', '0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${base}.mp4`,
  ])
  console.log(`  ${base}.mp4  ${total.toFixed(1)} s, ${timeline.length} steps`)
  return { file: `${base}.mp4`, total }
}

for (const ch of CHAPTERS.filter((c) => !only.length || only.includes(c.id))) await recordChapter(ch)
for (const f of readdirSync(CACHE)) if (f.startsWith('rec-') && !dry) rmSync(join(CACHE, f), { recursive: true, force: true })
