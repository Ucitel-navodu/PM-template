// Training deck (PowerPoint, ORLEN Unipetrol template as in the app's own export): screenshots of
// the demo project + short bullets + speaker notes on every slide.
// Usage: npx vite-node training/deck.mjs
import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import PptxGenJS from 'pptxgenjs'
import { deckAudit } from './audit.mjs'
import { ROOT, closeDialog, demoContext, loadDemo } from './lib.mjs'
import { LOGO_RATIO, logoSvg, symbolSvg } from '../src/lib/brand'

const OUT = join(ROOT, 'training/out')
const SHOTS = join(OUT, 'shots')
mkdirSync(SHOTS, { recursive: true })

const RED = 'D81E04'
const GREY = '676D6F'
const DARK = '2B3035'
const LINE = 'E2E2E0'
const FONT = 'Arial'
const SLIDE = { w: 13.333, h: 7.5, margin: 0.5, contentTop: 1.35, contentBottom: 6.35, footerY: 6.85 }

// ---------------------------------------------------------------- screenshots of the demo project
const { browser, ctx } = await demoContext({ viewport: { width: 1440, height: 900 }, scale: 2 })
const page = await ctx.newPage()
page.on('dialog', (d) => d.accept())
await loadDemo(page, { page: 'dashboard' })
const navTo = async (name) => {
  await page.locator('nav button', { hasText: name }).first().click()
  await page.waitForTimeout(500)
}
const esc = () => closeDialog(page)
const shot = async (name, prepare) => {
  await page.evaluate(() => scrollTo(0, 0))
  if (prepare) await prepare()
  await page.waitForTimeout(450)
  await page.mouse.move(1435, 895)
  const file = join(SHOTS, `${name}.png`)
  await page.screenshot({ path: file })
  return file
}
const file = (n) => page.getByRole('button', { name: /Soubor/ }).first().click().then(() => n && page.getByRole('button', { name: n }).first().click())
const row = (i) => page.locator('tr[data-task-no]').nth(i)

const S = {}
S.dashboard = await shot('dashboard')
S.dark = await shot('dark', () => page.getByRole('button', { name: 'Tmavý' }).click())
await page.getByRole('button', { name: 'Světlý' }).click()
S.projectEdit = await shot('project-edit', () => page.getByRole('button', { name: 'Upravit' }).first().click())
await esc()
S.fileMenu = await shot('file-menu', () => file())
await page.getByRole('button', { name: /Soubor/ }).first().click()
// the "Save to file" dialog as on the first start (no working file yet), then link the demo again
await file('Odpojit soubor')
S.saveAs = await shot('save-as', () => file('Uložit do souboru…'))
await esc()
await file('Otevřít soubor…')
await page.waitForFunction(() => document.querySelector('[data-testid=sync-status]')?.getAttribute('data-status') === 'saved')
S.backups = await shot('backups', () => file('Zálohy v prohlížeči…'))
await esc()
await navTo('Úkoly')
S.tasksMenu = await shot('tasks-menu', () => row(3).locator('[data-row-menu]').click())
await esc()
S.tasksSelect = await shot('tasks-select', async () => {
  await page.getByTestId('select-mode').click()
  await row(4).locator('[data-select]').click()
  await row(7).locator('[data-select]').click({ modifiers: ['Shift'] })
})
await page.getByTestId('select-mode').click()
S.baseline = await shot('baseline', () => page.getByRole('button', { name: 'Baseline…' }).click())
await esc()
await navTo('Gantt')
S.gantt = await shot('gantt', async () => {
  await page.getByRole('button', { name: 'Měsíc', exact: true }).click()
  await page.getByLabel('Zvýraznit kritickou cestu').check()
})
await navTo('Kanban')
S.kanban = await shot('kanban')
await navTo('Milníky')
S.milestones = await shot('milestones')
await navTo('Rozpočet')
S.budget = await shot('budget')
await navTo('RAID')
S.raid = await shot('raid')
await navTo('Změny')
S.changes = await shot('changes')
await navTo('Report')
S.report = await shot('report')
await navTo('Portfolio')
S.portfolio = await shot('portfolio')
await navTo('Dashboard')
S.eye = await shot('eye', () => page.getByTestId('sensitive-toggle').click())
await page.getByTestId('sensitive-toggle').click()
S.import = await shot('import', () => file('Import (MS Project / Excel / CSV)…'))
await esc()
S.settings = await shot('settings', async () => {
  await page.getByRole('button', { name: 'Nastavení' }).first().click()
  await page.locator('[data-settings-nav=statuses]').click()
  await page.locator('[data-icon-picker]').first().click()
})
await esc()
await esc()
S.help = await shot('help', () => page.getByRole('button', { name: 'Nápověda' }).first().click())
await esc()

// ---------------------------------------------------------------- brand pictures (as in the app export)
const brand = await page.evaluate(
  async ({ logo, logoNeg, sym, symRed, ratio, W, H }) => {
    const draw = async (svg, w, h, dx = 0, dy = 0, dw = w, dh = h) => {
      const img = new Image()
      img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`
      await img.decode()
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      c.getContext('2d').drawImage(img, dx, dy, dw, dh)
      return c.toDataURL('image/png')
    }
    // symbol in bleed: pre-cut to the visible part so it lies inside the slide
    const bleed = async (svg, x, y, size, px) => {
      const x0 = Math.max(0, x), y0 = Math.max(0, y)
      const x1 = Math.min(W, x + size), y1 = Math.min(H, y + size)
      const k = px / size
      const data = await draw(svg, Math.round((x1 - x0) * k), Math.round((y1 - y0) * k), (x - x0) * k, (y - y0) * k, px, px)
      return { data, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
    }
    const lh = 240
    return {
      logo: await draw(logo, Math.round(lh * ratio), lh),
      logoNegative: await draw(logoNeg, Math.round(lh * ratio), lh),
      symbol: await bleed(sym, 12.25, 6.55, 1.6, 480),
      symbolOnRed: await bleed(symRed, 8.9, -1.9, 5.4, 1400),
    }
  },
  { logo: logoSvg('color'), logoNeg: logoSvg('negative'), sym: symbolSvg(false), symRed: symbolSvg(true), ratio: LOGO_RATIO, W: SLIDE.w, H: SLIDE.h },
)
await browser.close()

// ---------------------------------------------------------------- deck
const pptx = new PptxGenJS()
pptx.layout = 'LAYOUT_WIDE'
pptx.title = 'Project Manager – školení pro projektové manažery'
pptx.company = 'ORLEN Unipetrol'
pptx.theme = { headFontFace: FONT, bodyFontFace: FONT }
const logoH = 0.36
const logoW = logoH * LOGO_RATIO
pptx.defineSlideMaster({
  title: 'PM',
  background: { color: 'FFFFFF' },
  objects: [
    { image: brand.symbol },
    { image: { data: brand.logo, x: SLIDE.margin, y: SLIDE.footerY, w: logoW, h: logoH } },
    { text: { text: 'IT – řízení projektů · Project Manager – školení', options: { x: SLIDE.margin + logoW + 0.35, y: SLIDE.footerY + 0.02, w: 8, h: 0.3, fontSize: 9, color: GREY, fontFace: FONT } } },
  ],
  slideNumber: { x: 11.4, y: SLIDE.footerY + 0.02, w: 0.6, h: 0.3, fontSize: 9, color: GREY, fontFace: FONT },
})
pptx.defineSlideMaster({
  title: 'RED',
  background: { color: RED },
  objects: [{ image: brand.symbolOnRed }, { image: { data: brand.logoNegative, x: 0.8, y: 6.4, w: 0.48 * LOGO_RATIO, h: 0.48 } }],
})

const red = (title, lines, notes) => {
  const s = pptx.addSlide({ masterName: 'RED' })
  s.addText(title, { x: 0.8, y: 2.2, w: 8.0, h: 1.4, fontSize: 38, bold: true, color: 'FFFFFF', fontFace: FONT, valign: 'bottom' })
  lines.forEach((t, i) => s.addText(t, { x: 0.8, y: 3.7 + i * 0.45, w: 8.0, h: 0.42, fontSize: i ? 13 : 18, color: 'FFFFFF', fontFace: FONT }))
  s.addNotes(notes)
}
const heading = (s, title, sub) => {
  s.addText(title, { x: 0.5, y: 0.3, w: 10.3, h: 0.6, fontSize: 24, bold: true, color: RED, fontFace: FONT })
  if (sub) s.addText(sub, { x: 0.5, y: 0.85, w: 10.3, h: 0.35, fontSize: 12, color: GREY, fontFace: FONT })
}
const bullets = (s, items, box) => {
  // one paragraph per item with an optional bold lead-in
  const para = { bullet: { code: '25A0' }, paraSpaceAfter: 8 }
  const runs = items.flatMap((t) => {
    const [b, rest] = Array.isArray(t) ? t : [null, t]
    return b
      ? [{ text: `${b} `, options: { ...para, bold: true } }, { text: rest, options: { breakLine: true } }]
      : [{ text: rest, options: { ...para, breakLine: true } }]
  })
  s.addText(runs, { fontSize: 14, color: DARK, fontFace: FONT, valign: 'top', ...box })
}
const IMG = { x: 5.2, y: 1.4, w: 7.63, h: 4.77 } // 16:10, inside the content area
/** Content slide: heading, bullets on the left, a screenshot on the right. */
const content = (title, sub, items, img, notes) => {
  const s = pptx.addSlide({ masterName: 'PM' })
  heading(s, title, sub)
  bullets(s, items, { x: 0.5, y: 1.4, w: 4.4, h: 4.85 })
  if (img) {
    s.addImage({ path: img, ...IMG })
    s.addShape('rect', { ...IMG, fill: { color: 'FFFFFF', transparency: 100 }, line: { color: 'CBCCC9', width: 0.75 } })
  }
  s.addNotes(notes)
  return s
}
const table = (title, sub, head, rows, widths, notes) => {
  const s = pptx.addSlide({ masterName: 'PM' })
  heading(s, title, sub)
  const cells = [
    head.map((h) => ({ text: h, options: { bold: true, color: 'FFFFFF', fill: { color: RED } } })),
    ...rows.map((r, ri) => r.map((c, ci) => ({ text: c, options: { bold: ci === 0, ...(ri % 2 ? { fill: { color: 'F8F6F6' } } : {}) } }))),
  ]
  s.addTable(cells, { x: 0.5, y: 1.4, w: widths.reduce((a, b) => a + b, 0), colW: widths, fontSize: 12, fontFace: FONT, color: DARK, border: { type: 'solid', color: LINE, pt: 0.75 }, valign: 'middle', margin: 0.06 })
  s.addNotes(notes)
}

red('Project Manager', ['Školení pro projektové manažery', 'IT – řízení projektů · prosinec 2026'],
  'Úvod školení. Cíl: po hodině umí každý PM založit projekt, vést plán, rizika a rozpočet a připravit status report v PDF i PowerPointu. Ke školení patří sedm krátkých videí, na která se dá vracet.')

table('Program školení', 'Asi 60 minut, podrobnosti ve videích', ['#', 'Téma', 'Video'], [
  ['1', 'Proč Project Manager, první spuštění, ukládání', 'Kapitola 1'],
  ['2', 'Úkoly, plánování, baseline', 'Kapitola 2'],
  ['3', 'Gantt, Kanban, milníky', 'Kapitola 3'],
  ['4', 'Rozpočet CAPEX / OPEX, RAID, změny', 'Kapitola 4'],
  ['5', 'Dashboard, Portfolio, report PDF a PowerPoint', 'Kapitola 5'],
  ['6', 'Sdílení, SharePoint, oko pro dodavatele, import', 'Kapitola 6'],
  ['7', 'Nastavení, tipy a zkratky, časté dotazy', 'Kapitola 7'],
], [0.6, 8.6, 2.0], 'Projděte program. Každý blok odpovídá jedné videokapitole; po školení je pošlete účastníkům jako opakování.')

content('Proč Project Manager', 'Nástupce excelové šablony Project Manager VBA', [
  ['Jeden soubor HTML', '– otevře se v Edgi, nic se neinstaluje.'],
  ['Offline', '– aplikace nepotřebuje internet a nikam data neposílá.'],
  ['Data u vás', '– v pracovním souboru na OneDrivu, síťovém disku nebo SharePointu.'],
  ['Vše na jednom místě', '– úkoly, Gantt, milníky, rozpočet, rizika, změny a report.'],
  ['Firemní vizuál', '– report a PowerPoint podle brand manuálu ORLEN Unipetrol.'],
], S.dark, 'Zdůrazněte bezpečnost: aplikace běží jen v prohlížeči, nemá server a nikam nic neodesílá. Data jsou v souboru, který má PM pod kontrolou. Nahrazuje původní excelovou šablonu, její data jde importovat.')

content('První spuštění', 'Bez pracovního souboru jsou data jen v prohlížeči', [
  'Otevřete soubor HTML v Edgi, například z odkazu na SharePointu.',
  'Žlutý pruh upozorňuje, že data jsou zatím jen v prohlížeči.',
  ['Soubor → Uložit do souboru…', 'a zvolte formát .pmw.'],
  'Vyberte složku (OneDrive, síťový disk, SharePoint) a potvrďte.',
  'Od té chvíle aplikace ukládá automaticky po každé změně.',
], S.saveAs, 'Nejdůležitější krok celého školení: bez uložení do souboru zůstávají data jen v prohlížeči a mohou se ztratit, třeba při čištění prohlížeče. Formát .pmw je doporučený; .xlsx a .txt obsahují stejná data.')

content('Prohlídka obrazovky', 'Záhlaví, záložky, stav ukládání', [
  ['Vlevo nahoře:', 'přepínač projektů.'],
  ['Vpravo nahoře:', 'stav ukládání, Zpět / Znovu, menu Soubor, oko, nastavení, nápověda, tmavý vzhled a jazyk.'],
  ['Záložky:', 'Portfolio, Dashboard, Úkoly, Gantt, Kanban, Milníky, Rozpočet, RAID, Změny, Tým, Report, Historie.'],
  ['Dashboard:', 'zdraví, postup, nejbližší milníky, rizika, rozpočet a odkazy na jedné stránce.'],
], S.dashboard, 'Ukažte živě: přepnutí záložek, stav „Uloženo“ vpravo nahoře, tlačítko Zpět. Dashboard je výchozí stránka pro rychlý přehled o projektu.')

content('Projekt a odkazy', 'Údaje projektu, portfolio projektů', [
  ['Informace o projektu', '– ✏️ Upravit: název, kód, vlastník byznysu, ITPM, termíny, rozpočet.'],
  ['Odkazy', '– Clarity, SharePoint a další, otevírají se v novém okně.'],
  ['Portfolio', '– více projektů v jednom souboru, + Nový projekt.'],
  'Projekty přepínáte v záhlaví.',
], S.projectEdit, 'Vyplněné údaje projektu se propisují do reportu a PowerPointu. Odkazy na Clarity a SharePoint šetří čas při hledání dokumentace.')

content('Úkoly – základy', 'Práce jako v Excelu', [
  'Klikněte do buňky a pište; Tab a Enter posouvají dál.',
  ['+ Přidat úkol', 'nebo + v řádku vloží úkol pod něj.'],
  ['⋯ menu řádku', '(i pravé tlačítko): podúkol, odsadit, předsadit, posunout, smazat.'],
  ['Přetažení', 'za úchyt ⠿ mění pořadí, čára ukazuje cíl.'],
  'Alt+Shift+šipky odsazují a přesouvají úkoly.',
], S.tasksMenu, 'Předveďte živě: přidání úkolu, podúkolu a přesun přetažením. Souhrnné úkoly (fáze) se počítají samy z podúkolů.')

content('Úkoly – sloupce a hromadné úpravy', 'Přizpůsobení tabulky, výběr více úkolů', [
  ['Sloupce ▾', '– které sloupce vidíte; záhlaví lze přetáhnout a změnit pořadí.'],
  ['Uložit pohled…', '– filtry a sloupce pro opakované použití.'],
  ['☑ Vybrat', '– zaškrtávátka, Shift+klik vybere rozsah.'],
  'Vybraným nastavíte stav, fázi, vlastníka, prioritu, Export pro vedení… nebo je smažete.',
  'Každá hromadná změna je jeden krok Zpět.',
], S.tasksSelect, 'Hromadné úpravy šetří čas při aktualizaci stavu před poradou. Příznak Export pro vedení určuje, které úkoly se objeví v reportu pro vedení.')

content('Plánování a baseline', 'Automatické termíny, kritická cesta, srovnávací plán', [
  ['Režim Ručně / Automaticky', '– automatický úkol počítá termíny z doby trvání a předchůdců.'],
  ['Předchůdci', '– např. 3 nebo 5SS+2d; počítá se s pracovním kalendářem a svátky.'],
  ['Kritická cesta', '– úkoly, jejichž zpoždění posune konec projektu.'],
  ['Baseline…', '– uložený plán, proti kterému se měří zpoždění.'],
], S.baseline, 'Doporučený postup: naplánovat, odsouhlasit, uložit hlavní baseline. Po schválené změně uložit novou. Kritickou cestu lze filtrovat v Úkolech i zvýraznit v Ganttu.')

content('Gantt', 'Plán na časové ose', [
  'Měřítko Den / Týden / Měsíc / Rok.',
  ['Zvýraznit kritickou cestu', '– kritické úkoly červeně.'],
  ['Dnes', '– skok na aktuální datum.'],
  'Milníky jsou kosočtverce, souhrnné úkoly tmavé pruhy.',
], S.gantt, 'Gantt je jen pro čtení; plán se upravuje v Úkolech. Hodí se na porady a do reportu, kde je i RoadMapa.')

content('Kanban', 'Úkoly podle stavu', [
  'Sloupce odpovídají stavům úkolů.',
  'Přetažením karty změníte stav i v tabulce úkolů.',
  'Filtry podle fáze a vlastníka.',
  'Vhodné pro týdenní stand-up týmu.',
], S.kanban, 'Kanban používejte s týmem: co je rozpracované, co čeká a co je blokované. Stavy si lze přejmenovat a přidat jim ikonu v nastavení.')

content('Milníky a platby', 'Klíčové body projektu', [
  'Plánovaný a baseline termín, skutečné splnění, stav.',
  ['Platby a faktury', '– podíl na rozpočtu, částka, stav platby.'],
  'Propisují se do rozpočtu, Dashboardu a reportu.',
], S.milestones, 'Milníky s platbou jsou typicky předávky dodavatele. Vyplněný stav platby se ukáže v reportu pro vedení.')

content('Rozpočet', 'CAPEX / OPEX, plán, závazky, skutečnost', [
  ['Položky po kategoriích', 'a druhu CAPEX / OPEX.'],
  'Plán, závazek / PO, skutečnost / fakturováno, forecast a odchylka.',
  ['Kategorie rozpočtu', '– upravíte v nastavení.'],
  'Souhrn CAPEX / OPEX nahoře a na Dashboardu.',
], S.budget, 'Rozdělení na CAPEX a OPEX je povinné pro controlling. Odchylka se počítá proti schválenému rozpočtu z údajů projektu.')

content('RAID', 'Rizika, předpoklady, issues, závislosti', [
  ['Mapa rizik', '– pravděpodobnost × dopad, klik na políčko filtruje.'],
  ['+ Přidat', '– vlastník, opatření, termín, stav.'],
  'Skóre P × I řadí rizika podle závažnosti.',
  'Otevřená rizika jdou do reportu s mapou i registrem.',
], S.raid, 'Připomeňte rozdíl: riziko se může stát, issue už nastalo. Každé riziko potřebuje vlastníka a opatření s termínem.')

content('Změny (change requesty)', 'Formální řízení změn rozsahu, termínu a rozpočtu', [
  ['+ Nový change request', '– popis, dopad na termín (pd) a rozpočet.'],
  ['Schválit', '– aplikace nabídne uložit novou baseline.'],
  'Souhrn schválených dopadů nahoře.',
], S.changes, 'Bez schváleného change requestu neměňte baseline. Souhrn dopadů se hodí při jednání s vlastníkem byznysu.')

content('Dashboard a Portfolio', 'Přehled jednoho projektu i všech projektů', [
  ['Dashboard', '– stav jednoho projektu na jedné stránce.'],
  ['Portfolio', '– všechny projekty: zdraví, postup, milníky, rizika, rozpočet.'],
  ['PPTX pro vedení', '– souhrnná prezentace portfolia.'],
  ['+ Nový projekt', '– další projekt do stejného souboru.'],
], S.portfolio, 'Portfolio je pohled pro vedoucího oddělení nebo pro PM s více projekty. Souhrnný PowerPoint je připravený pro poradu vedení.')

content('Report: PDF a PowerPoint', 'Status report za zvolené období', [
  'Předvyplní se z dat projektu; texty upravíte přímo na stránce.',
  ['Tisk / PDF', '– v dialogu tisku zvolte Uložit jako PDF (A4 na šířku).'],
  ['Stáhnout PPTX', '– prezentace ve firemní šabloně ORLEN Unipetrol.'],
  ['Uložit do historie', '– archiv reportů pro srovnání.'],
], S.report, 'Report obsahuje zdraví, postup, milníky, rozpočet, rizika s mapou a registrem a RoadMapu. Vygenerovaný PowerPoint je editovatelný a odpovídá brand manuálu.')

content('Oko pro dodavatele', 'Skrytí citlivých dat při sdílení', [
  ['👁️ v záhlaví', '– zapne režim pro dodavatele, nahoře se ukáže červený pruh.'],
  'Skryje finance, záložky Rozpočet, Změny a Historie a poznámky.',
  'Platí i pro PDF, PowerPoint, Excel a CSV.',
  'Ručně psané texty v reportu zkontrolujte sami.',
], S.eye, 'Zapínejte před sdílením obrazovky v Teams nebo před exportem pro dodavatele. Pracovní soubor se dál ukládá kompletní.')

content('Import dat', 'MS Project, Excel, CSV, původní šablona', [
  ['Soubor → Import…', '– MS Project XML, Excel .xlsx/.xlsm, CSV.'],
  'Původní šablona Project Manager VBA: úkoly, milníky, rozpočet, rizika, údaje projektu.',
  'Před importem náhled: co přibude, změní se, chybí.',
  'Import jde vrátit přes Zpět.',
], S.import, 'Formát .mpp přímo načíst nejde: v MS Projectu uložte soubor jako XML. Opakovaný import z MS Projectu aktualizuje strukturu a termíny a ponechá vaše doplněné údaje.')

content('Ukládání a zálohy', 'Pracovní soubor, zálohy, kolize', [
  ['Otevřít soubor…', '/ Otevřít jen pro čtení…'],
  ['Stáhnout kopii', '– jednorázová kopie (.pmw, .xlsx, .txt).'],
  ['Zálohy v prohlížeči…', '– automatické průběžné zálohy.'],
  'Když soubor změnil někdo jiný, aplikace nic nepřepíše a nabídne řešení.',
  'Ctrl+S uloží hned, Ctrl+Z vrátí změnu.',
], S.fileMenu, 'Vysvětlete kolize: aplikace hlídá, jestli soubor mezitím nezměnil někdo jiný. Zálohy v prohlížeči jsou pojistka, ne náhrada pracovního souboru.')

table('SharePoint a sdílení', 'Doporučený postup', ['Situace', 'Doporučení'], [
  ['Kde mít pracovní soubor', 'Synchronizovaná složka OneDrivu nebo umístění v síti na SharePointu'],
  ['Kdo upravuje', 'Vždy jen jeden člověk – vlastník projektu'],
  ['Kolegové a vedení', 'Otevřít jen pro čtení… nebo PDF / PowerPoint report'],
  ['Zápis se nepovede', 'Data zůstávají v prohlížeči; Uložit jinam… nebo Stáhnout kopii'],
  ['Dodavatel', 'Zapnout oko 👁️ před sdílením obrazovky nebo exportem'],
  ['Aplikace', 'Soubor HTML z odkazu na SharePointu se otevře v Edgi'],
], [3.6, 8.6], 'Aplikace není víceuživatelská databáze. Souběžné úpravy jednoho souboru nejsou podporované – jeden vlastník, ostatní čtou. Konfiguraci knihovny konzultujte se správcem SharePointu.')

content('Nastavení', 'Číselníky a vzhled podle vašeho projektu', [
  ['Fáze, oblasti, stavy, priority', '– názvy podle projektu.'],
  ['Ikony stavů', '– asi 90 ikon v devíti skupinách.'],
  ['Kalendář', '– svátky a absence pro plánování.'],
  ['Kategorie rozpočtu, pravidla health, report', '– další panely.'],
  'Vzhled: ORLEN světlý a tmavý.',
], S.settings, 'Nastavení je součástí pracovního souboru, takže ho sdílí každý, kdo soubor otevře. Vzhled (světlý / tmavý) platí jen pro váš počítač.')

table('Tipy a klávesové zkratky', 'Rychlejší práce', ['Zkratka / tip', 'Co dělá'], [
  ['Ctrl+Z / Ctrl+Y', 'Zpět / Znovu (mimo textová pole)'],
  ['Ctrl+S', 'Uložit hned do pracovního souboru'],
  ['Alt+Shift+→ / ←', 'Odsadit / předsadit úkol'],
  ['Alt+Shift+↑ / ↓', 'Posunout úkol nahoru / dolů'],
  ['Tab / Enter', 'Další buňka / další řádek v tabulce úkolů'],
  ['Pravé tlačítko na řádku', 'Menu řádku úkolu'],
  ['Shift+klik v režimu Vybrat', 'Výběr rozsahu úkolů'],
  ['❓ Nápověda', 'Návody a časté dotazy, s hledáním'],
], [3.8, 8.4], 'Zkratky Zpět a Znovu fungují mimo textová pole; v rozepsané buňce funguje běžné Zpět prohlížeče.')

table('Časté dotazy', null, ['Otázka', 'Odpověď'], [
  ['Kde jsou moje data?', 'V pracovním souboru (.pmw), který jste uložili; nikam se neodesílají.'],
  ['Můžu pracovat bez internetu?', 'Ano, aplikace je celá offline.'],
  ['Co když soubor otevřou dva lidé?', 'Upravuje jen jeden; ostatní jen pro čtení. Kolizi aplikace pozná.'],
  ['Jak dostanu data z Excelu?', 'Soubor → Import…, i z původní šablony .xlsm.'],
  ['Jak pošlu report vedení?', 'Report → Tisk / PDF nebo Stáhnout PPTX.'],
  ['Omylem jsem něco smazal(a).', 'Ctrl+Z, případně Soubor → Zálohy v prohlížeči.'],
], [4.2, 8.0], 'Další dotazy jsou v nápovědě aplikace (❓). Sbírejte dotazy účastníků a doplňte je do nápovědy v další verzi.')

red('Děkuji', ['Otázky a odpovědi', 'Videa: 7 kapitol · nápověda ❓ v aplikaci'],
  'Závěr: připomeňte uložení do souboru hned při prvním spuštění, oko při sdílení s dodavatelem a videa pro opakování.')

const out = join(OUT, 'PM-Web-skoleni.pptx')
await pptx.writeFile({ fileName: out })
// pptxgenjs writes a second <a:pPr> (no bullet) before every further run of a paragraph, which
// removes the bullet and is not valid in a paragraph: drop those (bold lead-in + text in one bullet)
execFileSync('python3', ['-I', '-c', String.raw`import sys,re,zipfile,shutil
src=sys.argv[1];tmp=src+'.tmp'
zi=zipfile.ZipFile(src);zo=zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED)
for it in zi.infolist():
  d=zi.read(it.filename)
  if re.match(r'ppt/slides/slide\d+\.xml$',it.filename): d=d.decode().replace('</a:r><a:pPr indent="0" marL="0"><a:buNone/></a:pPr>','</a:r>').encode()
  zo.writestr(it,d)
zo.close();zi.close();shutil.move(tmp,src)`, out])
const audit = deckAudit(out)
console.log(`deck written to ${out}: ${audit.slides} slides`)
for (const p of audit.problems) console.log(`  AUDIT  ${p}`)
if (audit.problems.length) process.exitCode = 1
