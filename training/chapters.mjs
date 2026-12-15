// Scripts of the training videos. Each step: `say` = what Jarvis' voice reads (numbers and
// abbreviations written out so the Czech voice reads them right), `cap` = the caption when it
// differs from the spoken text, `act` = what happens in the app meanwhile, `end` = closing card.
import { click, closeDialog, drag, moveTo, spot, type } from './lib.mjs'

const navBtn = (p, name) => p.locator('nav button', { hasText: name }).first()
const nav = async (p, name) => {
  await spot(p, null)
  await click(p, navBtn(p, name))
  await p.waitForTimeout(400)
}
const fileMenu = async (p, item) => {
  await click(p, p.getByRole('button', { name: /Soubor/ }).first())
  if (item) await click(p, p.getByRole('button', { name: item }).first())
}
const esc = (p) => closeDialog(p)
const glide = async (p, dy, ms = 1200) => {
  const steps = 12
  for (let i = 0; i < steps; i++) {
    await p.mouse.wheel(0, dy / steps)
    await p.waitForTimeout(ms / steps)
  }
}
const row = (p, i) => p.locator('tr[data-task-no]').nth(i)

export const CHAPTERS = [
  {
    no: 1,
    id: 'zaciname',
    title: 'Začínáme a ukládání',
    next: 'Úkoly a plán',
    start: 'dashboard',
    linked: false,
    steps: [
      { say: 'Vítejte ve školení nástroje Project Manager. V této kapitole si ukážeme, jak aplikaci spustit, jak se v ní vyznat a hlavně jak bezpečně ukládat data.' },
      {
        say: 'Project Manager je jeden soubor HTML. Otevřete ho v Edgi, třeba z odkazu na SharePointu. Nic se neinstaluje, aplikace nepotřebuje internet a data zůstávají u vás.',
        act: async (p) => spot(p, p.locator('header').first(), 2),
      },
      {
        say: 'Vlevo nahoře je přepínač projektů. Jeden pracovní soubor může obsahovat celé vaše portfolio.',
        act: async (p) => {
          await spot(p, p.getByLabel('Projekt').first())
          await moveTo(p, p.getByLabel('Projekt').first())
        },
      },
      {
        say: 'Pod ním jsou záložky: portfolio, dashboard, úkoly, Gantt, kanban, milníky, rozpočet, rizika, změny, tým, report a historie.',
        act: async (p) => {
          await spot(p, p.locator('nav').first(), 4)
          for (const n of ['Portfolio', 'Úkoly', 'Gantt', 'Milníky', 'Rozpočet', 'RAID', 'Report', 'Historie']) await moveTo(p, navBtn(p, n), { ms: 450 })
        },
      },
      {
        say: 'Dashboard ukazuje stav projektu na jedné stránce: zdraví, postup, nejbližší milníky, rizika a důležité odkazy.',
        act: async (p) => {
          await spot(p, null)
          await p.mouse.move(900, 700, { steps: 20 })
          await glide(p, 500)
          await glide(p, -500)
        },
      },
      {
        say: 'Pozor: dokud nemáte pracovní soubor, data jsou jen v prohlížeči. Upozorní vás na to pruh nahoře.',
        act: async (p) => spot(p, p.getByText(/Data jsou zatím jen v tomto prohlížeči/).first()),
      },
      {
        say: 'Proto hned na začátku zvolte Soubor a Uložit do souboru.',
        act: async (p) => {
          await spot(p, null)
          await fileMenu(p, 'Uložit do souboru…')
        },
      },
      {
        say: 'Doporučený formát je pé em vé. Pak vyberte složku, třeba synchronizovanou složku OneDrivu, a potvrďte.',
        cap: 'Doporučený formát je .pmw. Pak vyberte složku, třeba synchronizovanou složku OneDrivu, a potvrďte.',
        act: async (p) => {
          await click(p, p.locator('[data-format=pmw]'))
          await click(p, p.getByTestId('saveas-confirm'))
        },
      },
      {
        say: 'Od této chvíle aplikace ukládá sama po každé změně. Stav ukládání vidíte vpravo nahoře.',
        act: async (p) => {
          await p.waitForTimeout(600)
          await spot(p, p.getByTestId('sync-status'))
          await moveTo(p, p.getByTestId('sync-status'))
        },
      },
      {
        say: 'Příště soubor otevřete přes Soubor, Otevřít soubor. Když ho chcete jen prohlížet, zvolte Otevřít jen pro čtení. Tak ho omylem nepřepíšete.',
        act: async (p) => {
          await spot(p, null)
          await fileMenu(p)
          await moveTo(p, p.getByRole('button', { name: 'Otevřít soubor…' }))
          await p.waitForTimeout(900)
          await moveTo(p, p.getByRole('button', { name: 'Otevřít jen pro čtení…' }))
        },
      },
      {
        say: 'Aplikace si navíc průběžně dělá zálohy v prohlížeči. Najdete je v menu Soubor, Zálohy v prohlížeči.',
        act: async (p) => {
          await click(p, p.getByRole('button', { name: 'Zálohy v prohlížeči…' }))
          await p.waitForTimeout(2500)
          await esc(p)
        },
      },
      {
        say: 'A když se spletete, zkratka kontrol zet vrátí poslední změnu.',
        cap: 'A když se spletete, zkratka Ctrl+Z vrátí poslední změnu.',
      },
      { say: 'To je pro začátek vše. V další kapitole se pustíme do úkolů.', end: 'Začínáme a ukládání' },
    ],
  },
  {
    no: 2,
    id: 'ukoly',
    title: 'Úkoly a plán',
    next: 'Gantt, Kanban a milníky',
    start: 'tasks',
    steps: [
      { say: 'Ve druhé kapitole se podíváme na úkoly a plánování. Tady strávíte nejvíc času.' },
      {
        say: 'Tabulka úkolů funguje podobně jako Excel. Klikněte do buňky a pište. Klávesy Tab a Enter vás posunou dál.',
        act: async (p) => {
          const cell = row(p, 2).locator('td').nth(3)
          await spot(p, row(p, 2), 2)
          await click(p, cell)
        },
      },
      {
        say: 'Nový úkol přidáte tlačítkem Přidat úkol. Plus přímo v řádku vloží úkol hned pod něj.',
        act: async (p) => {
          await spot(p, null)
          await moveTo(p, p.getByRole('button', { name: '+ Přidat úkol' }))
          await p.waitForTimeout(700)
          await click(p, row(p, 3).locator('[data-add-below]'))
          await type(p, row(p, 4).locator('td').nth(3).locator('input').first(), 'Školení uživatelů skladu')
          await p.keyboard.press('Enter')
        },
      },
      {
        say: 'Tři tečky na začátku řádku otevřou menu: přidání podúkolu, odsazení, přesun nahoru a dolů a smazání. Stejné menu vyvoláte i pravým tlačítkem myši.',
        act: async (p) => {
          await p.locator('[data-testid=tasks-scroll]').evaluate((e) => (e.scrollTop = 0))
          await click(p, row(p, 3).locator('[data-row-menu]'))
          await p.waitForTimeout(2600)
          await esc(p)
        },
      },
      {
        say: 'Pořadí změníte přetažením za úchyt vlevo. Barevná čára ukazuje, kam úkol dopadne.',
        act: async (p) => drag(p, row(p, 5).locator('[data-drag-handle]'), row(p, 3), { dy: 0.2, ms: 1400 }),
      },
      {
        say: 'Přetáhnout jde i záhlaví sloupců. Které sloupce vidíte, nastavíte v menu Sloupce.',
        act: async (p) => {
          await drag(p, p.locator('thead th[data-col=owner]'), p.locator('thead th[data-col=start]'), { dx: 0.2, ms: 1200 })
          await click(p, p.getByRole('button', { name: /Sloupce/ }))
          await p.waitForTimeout(1500)
          await click(p, p.getByRole('button', { name: /Sloupce/ }))
        },
      },
      {
        say: 'Tlačítko Vybrat zapne zaškrtávátka. Vybraným úkolům pak najednou nastavíte stav, vlastníka, fázi nebo příznak Export pro vedení. Nebo je smažete.',
        act: async (p) => {
          await click(p, p.getByTestId('select-mode'))
          await click(p, row(p, 4).locator('[data-select]'))
          await click(p, row(p, 7).locator('[data-select]'), { modifiers: ['Shift'] })
          await spot(p, p.getByTestId('select-bar'), 4)
          await p.waitForTimeout(2500)
          await spot(p, null)
          await click(p, p.getByTestId('select-mode'))
        },
      },
      {
        say: 'Termíny umí aplikace počítat sama. U automaticky plánovaného úkolu zadáte dobu trvání a předchůdce a termíny se dopočítají podle pracovního kalendáře.',
        act: async (p) => {
          await spot(p, p.locator('thead th[data-col=predecessors]'), 4)
          await moveTo(p, p.locator('thead th[data-col=predecessors]'))
        },
      },
      {
        say: 'Než plán odsouhlasíte, uložte ho jako baseline. Proti ní pak aplikace ukazuje zpoždění.',
        act: async (p) => {
          await spot(p, null)
          await click(p, p.getByRole('button', { name: 'Baseline…' }))
          await p.waitForTimeout(2600)
          await esc(p)
        },
      },
      { say: 'Plán máme hotový. V další kapitole si ho prohlédneme v Ganttu a na kanbanu.', end: 'Úkoly a plán' },
    ],
  },
  {
    no: 3,
    id: 'gantt',
    title: 'Gantt, Kanban a milníky',
    next: 'Rozpočet, rizika a změny',
    start: 'gantt',
    steps: [
      { say: 'Ve třetí kapitole si plán zobrazíme graficky: v Ganttově diagramu, na kanbanu a v přehledu milníků.' },
      {
        say: 'Gantt ukazuje úkoly na časové ose. Měřítko přepnete na dny, týdny, měsíce nebo celý rok.',
        act: async (p) => {
          await click(p, p.getByRole('button', { name: 'Měsíc', exact: true }))
          await p.waitForTimeout(1200)
          await click(p, p.getByRole('button', { name: 'Týden', exact: true }))
        },
      },
      {
        say: 'Zaškrtněte Zvýraznit kritickou cestu. Uvidíte úkoly, jejichž zpoždění posune konec celého projektu.',
        act: async (p) => click(p, p.getByLabel('Zvýraznit kritickou cestu')),
      },
      {
        say: 'Tlačítko Dnes vás vrátí na dnešní datum.',
        act: async (p) => click(p, p.getByRole('button', { name: 'Dnes', exact: true })),
      },
      {
        say: 'Kanban řadí úkoly podle stavu. Kartu přetáhnete do jiného sloupce a stav se změní i v tabulce úkolů.',
        act: async (p) => {
          await nav(p, 'Kanban')
          const from = p.locator('section[data-status]').nth(0).locator('[data-task-no]').first()
          await drag(p, from, p.locator('section[data-status]').nth(1), { dy: 0.3, ms: 1500 })
        },
      },
      {
        say: 'Milníky jsou klíčové body projektu: předávky, schválení a platby. U každého vidíte plánovaný termín, baseline a stav.',
        act: async (p) => {
          await nav(p, 'Milníky')
          await spot(p, p.locator('table').first(), 4)
        },
      },
      {
        say: 'Platba nebo faktura u milníku se propíše do rozpočtu i do reportu pro vedení.',
        act: async (p) => {
          await spot(p, null)
          await glide(p, 300)
        },
      },
      { say: 'Tolik k plánu. Příště nás čekají peníze, rizika a změny.', end: 'Gantt, Kanban a milníky' },
    ],
  },
  {
    no: 4,
    id: 'rozpocet-raid',
    title: 'Rozpočet, rizika a změny',
    next: 'Report, PDF a PowerPoint',
    start: 'budget',
    steps: [
      { say: 'Čtvrtá kapitola je o penězích, rizicích a změnách.' },
      {
        say: 'Rozpočet sledujete po kategoriích, rozdělený na kapex a opex. Vidíte plán, skutečnost a zbývající částku.',
        cap: 'Rozpočet sledujete po kategoriích, rozdělený na CAPEX a OPEX. Vidíte plán, skutečnost a zbývající částku.',
        act: async (p) => {
          await spot(p, p.getByTestId('capex-opex'), 4)
          await moveTo(p, p.getByTestId('capex-opex'))
        },
      },
      {
        say: 'Kategorie upravíte tlačítkem Kategorie rozpočtu.',
        act: async (p) => {
          await spot(p, p.getByTestId('budget-categories'))
          await moveTo(p, p.getByTestId('budget-categories'))
        },
      },
      {
        say: 'Záložka rejd drží rizika, předpoklady, issues a závislosti.',
        cap: 'Záložka RAID drží rizika, předpoklady, issues a závislosti.',
        act: async (p) => nav(p, 'RAID'),
      },
      {
        say: 'Mapa rizik ukazuje, kolik rizik je v každé kombinaci pravděpodobnosti a dopadu. Kliknutím na políčko seznam vyfiltrujete.',
        act: async (p) => {
          const cell = p.locator('[data-testid=risk-matrix] [data-cell]').filter({ hasText: /\d/ }).first()
          await spot(p, p.getByTestId('risk-matrix'), 6)
          await click(p, cell)
          await p.waitForTimeout(1800)
          await click(p, cell)
        },
      },
      {
        say: 'Nové riziko přidáte tlačítkem Přidat. Vyplňte vlastníka, opatření a termín.',
        act: async (p) => {
          await spot(p, null)
          await moveTo(p, p.getByRole('button', { name: '+ Přidat' }).first())
        },
      },
      {
        say: 'Na záložce Změny evidujete žádosti o změnu rozsahu, termínu nebo rozpočtu. Zapíšete dopad, a když změnu schválíte, aplikace nabídne uložit novou baseline.',
        act: async (p) => {
          await nav(p, 'Změny')
          const r = p.locator('tr[data-cr-id]').first()
          await spot(p, r, 2)
          await moveTo(p, p.getByRole('button', { name: 'Schválit' }).first())
        },
      },
      { say: 'Projekt máme zmapovaný. V další kapitole z něj připravíme report.', end: 'Rozpočet, rizika a změny' },
    ],
  },
  {
    no: 5,
    id: 'report',
    title: 'Report, PDF a PowerPoint',
    next: 'Sdílení, SharePoint a oko',
    start: 'report',
    steps: [
      { say: 'V páté kapitole připravíme status report pro vedení, v PDF i v PowerPointu.' },
      {
        say: 'Report se předvyplní z dat projektu za zvolené období: zdraví, postup, milníky, rozpočet i rizika. Texty, třeba shrnutí nebo další kroky, upravíte přímo na stránce.',
        act: async (p) => {
          await p.mouse.move(900, 650, { steps: 20 })
          await glide(p, 1400, 4000)
        },
      },
      {
        say: 'Na stránce rizik je mapa rizik a vedle ní registr všech otevřených rizik a issues.',
        act: async (p) => {
          await spot(p, p.getByTestId('risk-register'), 6)
        },
      },
      {
        say: 'Tlačítkem Tisk, PDF report vytisknete. V dialogu tisku zvolte Uložit jako PDF.',
        act: async (p) => {
          await spot(p, null)
          await p.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }))
          await p.waitForTimeout(700)
          await moveTo(p, p.getByRole('button', { name: 'Tisk / PDF' }))
        },
      },
      {
        say: 'Stáhnout pé pé té iks vytvoří prezentaci ve firemní šabloně ORLEN Unipetrol, připravenou k odeslání.',
        cap: 'Stáhnout PPTX vytvoří prezentaci ve firemní šabloně ORLEN Unipetrol, připravenou k odeslání.',
        act: async (p) => click(p, p.getByRole('button', { name: 'Stáhnout PPTX' })),
      },
      {
        say: 'Uložit do historie si report schová. Později se k němu vrátíte a porovnáte ho s minulým.',
        act: async (p) => moveTo(p, p.getByRole('button', { name: 'Uložit do historie' })),
      },
      {
        say: 'Na záložce Portfolio vidíte všechny projekty najednou. Tlačítkem pé pé té iks pro vedení stáhnete souhrnnou prezentaci.',
        cap: 'Na záložce Portfolio vidíte všechny projekty najednou. Tlačítkem PPTX pro vedení stáhnete souhrnnou prezentaci.',
        act: async (p) => {
          await nav(p, 'Portfolio')
          await spot(p, p.getByRole('button', { name: 'PPTX pro vedení' }))
          await moveTo(p, p.getByRole('button', { name: 'PPTX pro vedení' }))
        },
      },
      { say: 'Report je hotový. Příště si ukážeme, jak soubor sdílet a jak skrýt citlivá data.', end: 'Report, PDF a PowerPoint' },
    ],
  },
  {
    no: 6,
    id: 'sdileni',
    title: 'Sdílení, SharePoint a oko',
    next: 'Tipy a nastavení',
    start: 'dashboard',
    steps: [
      { say: 'Šestá kapitola: jak se souborem pracovat s kolegy, jak na SharePoint a jak skrýt citlivá data.' },
      {
        say: 'Pracovní soubor může být na síťovém disku, v OneDrivu nebo na SharePointu. Pro SharePoint použijte synchronizovanou složku nebo umístění v síti.',
        act: async (p) => fileMenu(p),
      },
      {
        say: 'Soubor upravuje vždy jen jeden člověk. Ostatní ho otevřou volbou Otevřít jen pro čtení.',
        act: async (p) => {
          const it = p.getByRole('button', { name: 'Otevřít jen pro čtení…' })
          await spot(p, it, 2)
          await moveTo(p, it)
        },
      },
      {
        say: 'Když soubor mezitím změnil někdo jiný, aplikace to pozná a nic nepřepíše. Když se zápis nepovede, data zůstanou v prohlížeči a aplikace nabídne Uložit jinam nebo Stáhnout kopii.',
        act: async (p) => {
          await spot(p, null)
          await click(p, p.getByRole('button', { name: /Soubor/ }).first())
        },
      },
      {
        say: 'Před schůzkou s dodavatelem zapněte tlačítko s okem.',
        act: async (p) => click(p, p.getByTestId('sensitive-toggle')),
      },
      {
        say: 'Skryjí se finance, záložky Rozpočet, Změny a Historie i poznámky. Platí to i pro exporty do PDF, PowerPointu a Excelu.',
        act: async (p) => {
          await spot(p, p.getByTestId('sensitive-banner'), 4)
          await p.waitForTimeout(1500)
          await spot(p, p.locator('nav').first(), 4)
        },
      },
      {
        say: 'Po schůzce oko zase vypněte.',
        act: async (p) => {
          await spot(p, null)
          await click(p, p.getByTestId('sensitive-toggle'))
        },
      },
      {
        say: 'Data z MS Projectu, z Excelu nebo z původní excelové šablony načtete přes Soubor, Import. Před importem vždy uvidíte, co se změní.',
        act: async (p) => {
          await fileMenu(p, 'Import (MS Project / Excel / CSV)…')
          await p.waitForTimeout(2500)
          await esc(p)
        },
      },
      { say: 'Teď už víte, jak sdílet. V poslední kapitole si aplikaci přizpůsobíme.', end: 'Sdílení, SharePoint a oko' },
    ],
  },
  {
    no: 7,
    id: 'tipy',
    title: 'Tipy a nastavení',
    start: 'tasks',
    steps: [
      { say: 'V poslední kapitole si aplikaci přizpůsobíme a ukážeme si pár tipů.' },
      {
        say: 'Ozubené kolečko otevře nastavení. Vlevo je menu panelů, nahoře hledání.',
        act: async (p) => click(p, p.getByRole('button', { name: 'Nastavení' }).first()),
      },
      {
        say: 'Fáze, oblasti a stavy si pojmenujete podle svého projektu.',
        act: async (p) => click(p, p.locator('[data-settings-nav=statuses]')),
      },
      {
        say: 'Každý stav může mít vlastní ikonu. Ikony jsou rozdělené do skupin, třeba průběh, čekání nebo kontrola.',
        act: async (p) => {
          await click(p, p.locator('[data-icon-picker]').first())
          await p.waitForTimeout(2800)
          await esc(p)
        },
      },
      {
        say: 'V kalendáři nastavíte svátky a absence. Plánování s nimi počítá.',
        act: async (p) => click(p, p.locator('[data-settings-nav=calendar]')),
      },
      {
        say: 'Tmavý vzhled zapnete tlačítkem v záhlaví.',
        act: async (p) => {
          await esc(p)
          await esc(p)
          await click(p, p.getByRole('button', { name: 'Tmavý' }))
          await p.waitForTimeout(2200)
          await click(p, p.getByRole('button', { name: 'Světlý' }))
        },
      },
      {
        say: 'Otazník otevře nápovědu s návody a častými dotazy.',
        act: async (p) => {
          await click(p, p.getByRole('button', { name: 'Nápověda' }).first())
          await p.waitForTimeout(2500)
          await esc(p)
        },
      },
      {
        say: 'A pár zkratek na závěr: kontrol zet vrací změny. Alt, šift a šipky odsazují a přesouvají úkoly.',
        cap: 'A pár zkratek na závěr: Ctrl+Z vrací změny. Alt+Shift+šipky odsazují a přesouvají úkoly.',
        act: async (p) => {
          await click(p, row(p, 3).locator('td').nth(3))
          await p.keyboard.press('Alt+Shift+ArrowRight')
          await p.waitForTimeout(900)
          await p.keyboard.press('Alt+Shift+ArrowLeft')
        },
      },
      { say: 'Tím jsme na konci školení. Hodně úspěchů s vašimi projekty.', end: 'Tipy a nastavení' },
    ],
  },
]

export const narrationChars = () => CHAPTERS.flatMap((c) => c.steps).reduce((n, s) => n + s.say.length, 0)
