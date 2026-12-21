# Kirkereisen · Fra Frosta til Vera

To utgaver av den samme 40 sekunder lange filmen ligger i Kirkespill-mappen. Begge har 30 bilder per sekund, H.264-video i 16∶9 og AAC-stereo.

## Opptak

Kjør `bygg-film.ps1` i PowerShell 7 fra denne mappen på Windows. Programmet trenger Node, spillets npm-pakker, lokale npm-pakker og Python med NumPy. Det finner også Python i Blender 5.3. FFmpeg leveres av de lokale npm-pakkene. Flytt tidligere eksportfiler hvis du vil beholde dem og kjøre en ny eksport. Eksisterende sluttfiler blir ikke overskrevet.

Kameraene og klipplengdene ligger i `shots.js`. `capture.cjs` bygger spillet i minnet og legger til filmkamera, kontrollerte oppdrag og tidsstyring i den lokale opptaksversjonen. Spillets kildefiler endres ikke. Kameraet tar opp i 2560 × 1440. `design.js` tegner teksten og kirkelogoen. `render.js` styrer lys og bevegelser. Både avslutningen i solnedgang og +1-grafikken er tilpasset filmen.

En rask prøve av noen scener kan kjøres med `node node_modules/electron/cli.js capture.cjs draft fjord,bear,sunset 960 30`. Utsnitt havner under `proofs`.

## Lyd

`musikk.py` lager et originalt musikkspor i 120 slag per minutt. Naturlyder, trinn, dyrelyder og ferja er hentet fra spillets egen lydbank. Kildene står i [LYD.md](../LYD.md). Klokker, mynter og metallklang bruker tonene fra spillets lydmotor.

Kjør `verifiser.py` for å kontrollere lengde, bildeformat, bevegelse og lydspor etter eksport. 
## Stående film for Reels og TikTok

`bygg-staende.ps1` bruker kamerainnstillingene i `portrait.js` og tar opp 1 200 bilder i 1440 × 2560. Under `cache/game-0.41.1` ligger `src` og GLB-filene fra `blender` i 0.41.1-arkivet. Dette bevarer samme spillversjon som i den liggende filmen. `eksporter-staende.ps1` lager en stående MP4 i 1080 × 1920 med en kopi av lydsporet fra den liggende Full HD-filen. Flytt den forrige stående filmen hvis du vil lage en ny.

`nedlasting.html` er siden med tre nedlastinger. `test-nedlasting.cjs` bruker en lokal prøve i `cache/nedlasting` med siden lagret som `index.html`, begge forsidebildene og alle tre filmene. Testen kontrollerer videobytte, dimensjoner, lenker og mobilbredder.
