# G3D Concept Worx

Concept voor een nieuwe GRØNN-website. Eén schijf aarde, van kale grond tot levende tuin.

- `components/Reis.tsx`: één doorlopend podium. De tuin groeit (slepen of scrollen), daarna schuift dezelfde schijf uit elkaar in vijf lagen en sluit weer
- `components/useVoortgang.ts`: gedeelde, vloeiende scrollvoortgang

```bash
npm install
npm run dev
```

Beelden zijn gemaakt met AI (Higgsfield) en dienen als concept.

## Proef 3D (branch `concept/3d-proef`)

De voorpagina is hier één echte 3D-scène (Three.js) met Oryzo als maatstaf: je draait de tuin, scrolt naar beneden en zakt de bodem in, waar wortels en schimmeldraden oplichten.

- `components/scene.ts`: camera, licht, water, wortels, netwerk en stenen. `components/planten.ts`: gras, varens, bloemen en blad. `components/Diepte.tsx`: scroll, teksten en bediening.
- Het model van aarde, muur en vijver komt uit Higgsfield (Tripo H3.1). De plompe bladeren zijn eraf gehaald; de punten waar ze zaten, zitten als `blad`, `planten` en `water` in het bestand en bepalen waar de eigen planten groeien.
- `scripts/model.mjs` haalt het model op vóór elke build en controleert de inhoud. Zet de twee bestanden later in `public/model` in de repo, dan is de site niet meer afhankelijk van die bron.
- `components/bodem.ts`: wie er onder de grond werkt (stikstofbinders, afbrekers; de schimmels zitten in `scene.ts`).
- `components/tafel.ts`: de opening op de tekentafel. `public/tafel.jpg` is een foto (Higgsfield) die vanuit het standpunt van de fotograaf op een plat vlak ligt; de cameramaten bovenin horen bij precies die foto. De letters van GRØNN worden hier getekend, zodat de bomen ervoor staan.
- `components/leven.ts`: regen, waterdraden, bacteriën en de zeven dieren.
- `components/Spiegel.tsx`: letters die van donker naar licht omslaan waar de tuin eronderdoor schuift. Zet nooit `opacity`, `filter` of een masker op een ouder van zo'n tekst, want dan valt het effect weg; gebruik `--zicht`.
- `STOPS` in `components/stops.ts` regelt waar het scrollen stilstaat en hoe lang.
- Controleren zonder te scrollen: open de pagina met `?proef` en roep in de console `proef(plek, seconden)` aan, bijvoorbeeld `proef(1.3, 3)` voor de regen en `proef(1.62, 6)` voor de dieren.
- `components/muur.ts`: zet het linkerstuk van de muur op één lijn met het rechterstuk (in het bronmodel lag het scheef).
- `components/warmte.ts`: het kijkglas met warmtebeeld (een verbeelding op kleur, geen meting). `components/Laden.tsx`: laadscherm. `components/Naspel.tsx`: formulespel, vergelijking en slot; alle grapjes staan daar in één lijst.
- `components/Stappen.tsx`: stappen aan de rand (bolletjes op de telefoon, beeldjes uit `public/stappen.jpg` op een breed scherm). De stops zelf staan in `components/stops.ts`.
- `components/onderwater.ts`: de vijver van binnen, een eigen scène die na de warmtecamera komt (`proef(2.5, 5)`). Planten, watervlooien en bacteriën maken het water stap voor stap helder; de waterlijn schuift tijdens de duik over het beeld.
- `components/Ontwerp.tsx` en `components/tekentuin.ts`: de bezoeker tekent een vijver, daar groeit een tuin omheen (zelfde planten als boven, uit `planten.ts`). Oppervlak = getekende vorm × opgegeven tuinbreedte; de eend staat op schaal. De schets gaat als afbeelding mee via het deelmenu van de telefoon, of komt bij de downloads.
