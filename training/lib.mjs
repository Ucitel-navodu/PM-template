// Shared helpers for the training material: browser with the demo workspace, a visible cursor,
// smooth clicks / typing for screen recordings, and ElevenLabs speech with a local cache.
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { createServer } from 'node:http'

export const ROOT = resolve(new URL('..', import.meta.url).pathname)
// Served over http://localhost: the browser refuses its private file system to file:// pages.
const server = createServer((_, res) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(readFileSync(join(ROOT, 'dist-portable/index.html')))).listen(0)
server.unref()
await new Promise((r) => server.once('listening', r))
export const APP = `http://localhost:${server.address().port}/`
export const DEMO = readFileSync(join(ROOT, 'training/demo.pmw'), 'utf8')
export const CACHE = join(ROOT, 'training/.cache')
export const W = 1920
export const H = 1080

// ---------------------------------------------------------------- browser

/**
 * A browser context that works like a fresh PC with the demo working file: native file pickers are
 * replaced by files in the browser's private file system (same FileSystemFileHandle API), so
 * "Open file…" opens demo.pmw and "Save to file…" writes PM-projekt.pmw.
 */
export async function demoContext({ video, scale = 1, viewport } = {}) {
  const browser = await chromium.launch({ env: { ...process.env, LANG: 'cs_CZ.UTF-8', LANGUAGE: 'cs' }, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) })
  const ctx = await browser.newContext({
    viewport: viewport ?? { width: W / scale, height: H / scale },
    deviceScaleFactor: scale,
    locale: 'cs-CZ',
    timezoneId: 'Europe/Prague',
    acceptDownloads: true,
    bypassCSP: true, // the cursor, click ripples and spotlight are injected into the page
    ...(video ? { recordVideo: { dir: video, size: { width: Math.round(W / scale), height: Math.round(H / scale) } } } : {}),
  })
  await ctx.addInitScript((demo) => {
    const dir = () => navigator.storage.getDirectory()
    window.showOpenFilePicker = async () => {
      const h = await (await dir()).getFileHandle('demo.pmw', { create: true })
      if ((await h.getFile()).size === 0) {
        const w = await h.createWritable()
        await w.write(demo)
        await w.close()
      }
      return [h]
    }
    window.showSaveFilePicker = async () => (await dir()).getFileHandle('PM-projekt.pmw', { create: true })
    // the date the screens show (training material should not depend on the day it is rebuilt)
    localStorage.setItem('pm-web:userName', JSON.stringify('Jana Nováková'))
  }, DEMO)
  return { browser, ctx }
}

/** Load the demo working file into the page (done before the recorded part; the video is trimmed). */
export async function loadDemo(p, { keepLinked = true, page = 'dashboard' } = {}) {
  await p.goto(`${APP}#/${page}`)
  await p.waitForSelector('nav button')
  await p.getByRole('button', { name: /Soubor/ }).click()
  await p.getByRole('button', { name: 'Otevřít soubor…' }).click()
  await p.waitForFunction(() => document.querySelector('[data-testid=sync-status]')?.getAttribute('data-status') === 'saved')
  if (!keepLinked) {
    await p.getByRole('button', { name: /Soubor/ }).click()
    await p.getByRole('button', { name: /Odpojit/ }).click()
  }
  await p.mouse.move(960, 540)
  await p.waitForTimeout(500)
}

// ---------------------------------------------------------------- cursor + gestures

const CURSOR_CSS = `
#__cur{position:fixed;left:0;top:0;width:22px;height:22px;margin:-3px 0 0 -3px;z-index:2147483647;pointer-events:none;
 background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M3 2l7 19 2.6-7.6L20 11z' fill='%23fff' stroke='%232b3035' stroke-width='1.6' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat;transition:transform .06s}
.__ripple{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;border:3px solid #d81e04;z-index:2147483646;pointer-events:none;animation:__r .55s ease-out forwards}
@keyframes __r{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
.__spot{position:fixed;z-index:2147483645;pointer-events:none;border:3px solid #d81e04;border-radius:10px;box-shadow:0 0 0 9999px rgba(43,48,53,.28);transition:all .35s ease}
`

/** Visible mouse pointer, click ripples and a spotlight for the recording. */
export async function installCursor(page) {
  await page.addInitScript((css) => {
    addEventListener('DOMContentLoaded', () => {
      const st = document.createElement('style')
      st.textContent = css
      document.head.appendChild(st)
      const c = document.createElement('div')
      c.id = '__cur'
      document.body.appendChild(c)
      addEventListener('mousemove', (e) => (c.style.left = `${e.clientX}px`, c.style.top = `${e.clientY}px`), true)
      addEventListener('mousedown', (e) => {
        const r = document.createElement('div')
        r.className = '__ripple'
        r.style.left = `${e.clientX}px`
        r.style.top = `${e.clientY}px`
        document.body.appendChild(r)
        setTimeout(() => r.remove(), 700)
      }, true)
    })
  }, CURSOR_CSS)
}

let mouse = { x: W / 2, y: H / 2 }

export async function moveTo(page, locator, { dx = 0.5, dy = 0.5, ms = 650 } = {}) {
  await locator.scrollIntoViewIfNeeded()
  const b = await locator.boundingBox()
  const x = b.x + b.width * dx
  const y = b.y + b.height * dy
  const steps = Math.max(8, Math.round(ms / 16))
  await page.mouse.move(x, y, { steps })
  mouse = { x, y }
  return { x, y }
}

export async function click(page, locator, opts = {}) {
  await moveTo(page, locator, opts)
  await page.waitForTimeout(120)
  await locator.click({ ...(opts.button ? { button: opts.button } : {}), ...(opts.modifiers ? { modifiers: opts.modifiers } : {}) })
  await page.waitForTimeout(250)
}

export async function type(page, locator, text, { delay = 55, clear = false } = {}) {
  await click(page, locator)
  if (clear) await page.keyboard.press('Control+A') // typing replaces the selection (fill('') can bounce back)
  await page.keyboard.type(text, { delay })
}

export async function drag(page, from, to, { dx = 0.5, dy = 0.5, ms = 900 } = {}) {
  const a = await moveTo(page, from)
  await page.mouse.down()
  await page.mouse.move(a.x + 6, a.y + 6, { steps: 4 })
  const b = await to.boundingBox()
  await page.mouse.move(b.x + b.width * dx, b.y + b.height * dy, { steps: Math.round(ms / 16) })
  await page.waitForTimeout(250)
  await page.mouse.up()
  await page.waitForTimeout(300)
}

/** Dim the page around one element (or remove the spotlight with null). */
export async function spot(page, locator, pad = 8) {
  if (!locator) return page.evaluate(() => document.querySelectorAll('.__spot').forEach((e) => e.remove()))
  await locator.scrollIntoViewIfNeeded()
  const b = await locator.boundingBox()
  await page.evaluate(
    ({ b, pad }) => {
      let s = document.querySelector('.__spot')
      if (!s) {
        s = document.createElement('div')
        s.className = '__spot'
        document.body.appendChild(s)
      }
      Object.assign(s.style, { left: `${b.x - pad}px`, top: `${b.y - pad}px`, width: `${b.width + 2 * pad}px`, height: `${b.height + 2 * pad}px` })
    },
    { b, pad },
  )
}

// ---------------------------------------------------------------- speech (ElevenLabs)

// Jarvis' voice ("Jarmil", cloned) and the settings Jarvis uses (Ucitel-navodu/jarvis src/tts/elevenlabs.ts)
export const VOICE = { id: 'AY85dBmE28WW3Yy1aXo1', model: 'eleven_multilingual_v2', settings: { stability: 0.7, similarity_boost: 0.8, style: 0, use_speaker_boost: true, speed: 0.9 } }

/** mp3 of one narration step; cached by text so a rebuild does not spend characters again. */
export async function speech(text) {
  const dir = join(CACHE, 'tts')
  mkdirSync(dir, { recursive: true })
  const key = createHash('sha1').update(JSON.stringify([VOICE, text])).digest('hex').slice(0, 16)
  const file = join(dir, `${key}.mp3`)
  if (!existsSync(file)) {
    // curl goes through the session's proxy, which injects the API key (never stored here);
    // locally set ELEVENLABS_API_KEY instead.
    const body = JSON.stringify({ text, model_id: VOICE.model, voice_settings: VOICE.settings })
    const status = execFileSync('curl', ['-sS', '-o', file, '-w', '%{http_code}', '-X', 'POST', `https://api.elevenlabs.io/v1/text-to-speech/${VOICE.id}?output_format=mp3_44100_128`, '-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY || 'proxy-injected'}`, '-H', 'Content-Type: application/json', '-H', 'Accept: audio/mpeg', '--data-binary', '@-'], { input: body, encoding: 'utf8' }).trim()
    if (status !== '200') {
      const detail = existsSync(file) ? readFileSync(file, 'utf8').slice(0, 300) : ''
      execFileSync('rm', ['-f', file])
      throw new Error(`ElevenLabs ${status}: ${detail}`)
    }
  }
  return { file, duration: duration(file) }
}

export const duration = (file) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim())

/** Escape, and a click on the dimmed backdrop for dialogs that close only that way. */
export async function closeDialog(page) {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(250)
  const backdrop = page.locator('div.fixed.inset-0.bg-black\\/40').last()
  if (await backdrop.isVisible().catch(() => false)) {
    await page.mouse.click(8, (await page.viewportSize()).height - 8)
    await page.waitForTimeout(250)
  }
}
