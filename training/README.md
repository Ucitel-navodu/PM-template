# Školicí materiály

`npm run training` vytvoří do `training/out/`:

- `PM-Web-skoleni.pptx` – prezentace ve firemní šabloně ORLEN Unipetrol se snímky obrazovky a poznámkami řečníka (po vytvoření projde kontrolou barev, písma, loga a rozložení),
- `video/NN-*.mp4` – 7 krátkých videokapitol (1920×1080, hlas) + české titulky `.srt` (do obrazu se nevypalují) a text komentáře,
- `PM-Web-skoleni-komentar.md` – scénář komentáře všech kapitol.

Ukázková data jsou fiktivní (`demo.ts` → `demo.pmw`). Scénáře kapitol jsou v `chapters.mjs`
(`say` = text pro hlas, `cap` = titulek, `act` = co se děje v aplikaci).

Hlas: ElevenLabs, model `eleven_multilingual_v2`, hlas Jarvise. API klíč se nikam neukládá – lokálně
ho nastavte v proměnné `ELEVENLABS_API_KEY`. Vygenerované věty se ukládají do `training/.cache`
(podle textu), takže opakované sestavení znovu nespotřebuje znaky. `vite-node training/video.mjs --dry`
nahraje videa bez hlasu (odhad tempa), jen pro ladění.

Potřeba: Chromium pro Playwright (`CHROMIUM_PATH`), ffmpeg s libass, Python 3.
