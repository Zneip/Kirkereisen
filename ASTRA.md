# Lokal overlevering til Astra

Målet er å la brukeren styre med vanlige norske beskjeder. Ta ansvar for modellering, eksport, koding, prøvespilling og korte visuelle sammenligninger. Brukeren har installert Blender og trenger ingen erfaring med verktøyet. Denne mappen er selvstendig og kan flyttes ut av Kirkepass.

## Start her · Kirkereisen 0.64.1 på nett

Åpne [Kirkereisen](https://reise.kirkepass.no/) på mobilen og velg **Admin → På tur → Seil fra Levanger**. Velg **Seil regatta** og seil til start med Auto på. Båten går over til **Manuell** ved flaggene. Bare bruk av Auto fra startsignalet til mål teller i **Autoseil**. Prøven lagrer ingen tider på topplistene. Se [regattaklasser, lagring og tester](#to-regattaklasser).

**Alle nye prøver skal inn i Admin på hovedappen.** Registrer dem i [src/trials.js](src/trials.js) og test i [prøvemenyen](README.md#prøvemeny) med mobilmål. Hold funksjonene i prøvemodus til lansering. Bruk vanlig nettbygg og kontroller at **Tilbake til reisen** gjenoppretter riktig spiller. Separate testadresser brukes bare etter ønske.

I vanlig spill har alle [ni bryggene](KART.md#fri-seiling) både **Seil fritt** og regatta. Fra Levanger går du til brygga øst for ferjekaia. Vil du rett til nedtellingen, velger du **Topplister → Regatta → Vis vei** og går om bord vest for ferjekaia på Ytterøy. [Prøv regattaen lokalt](dist/kontroll/Regatta.html).

I regattaen hører du [vinden, seilene, sjøsprøyten og måkene](LYD.md#ytterøy-rundt). Lydknappen øverst til høyre følger valget på land. Se [endring og tester](#lyd-i-regattaen).

Seil [Ytterøy rundt](README.md#ytterøy-rundt) fra ferjekaia på Ytterøy. Ved Vuku kirke kan du [padle og svinge med én tommel](README.md#kajakk-på-verdalselva). Skyv opp for å padle og skrått opp for å svinge samtidig. «Padle» er fortsatt tilgjengelig.

For en rask mobiltest velger du **På tur → Ytterøy rundt** eller **På tur → Padle kajakk** i [prøvemenyen](README.md#prøvemeny). Fra den vanlige reisen viser **Topplister → Kajakk → Vis vei** veien til brua. Se [regatta og tester](#ytterøy-rundt) og [kajakkstyringen](#padling-med-én-hånd).

Gårdsoppdragene på Frosta, Skogn og Vinne og den nye styringen hos Per og Bjørn er med i hovedspillet. Se [kjøretips](README.md#traktor-og-plenklipping-i-0620), [oppdrag](OPPDRAG.md#traktor) og [overlevering](#gårdsoppdrag-og-plenklipping-i-0620).

Topplistene bruker nå **beste sluttid med tillegg**. Hver bom koster to sekunder i [kajakk](README.md#kajakk-på-verdalselva) og tre i [hangglider](README.md#hangglider-i-0610). Se [tidtaking og lagring](#sluttider-med-tillegg).

Åpne [nettspillet](https://reise.kirkepass.no/), [mobiltesten med FPS](https://reise.kirkepass.no/?fps=1) eller [det lokale spillet](dist/Spill.html). Se [hangglider og styring](README.md#hangglider-i-0610), [overleveringen](#hangglidertoppliste-i-0610), [sikt og ytelse](YTELSE.md) og [main på GitHub](https://github.com/Zneip/Kirkereisen/tree/main). Sjekk `git status -sb` og [package.json](package.json) før du begynner. Flere tråder kan arbeide i samme mappe.

| Når du skal … | Begynn her |
|---|---|
| Prøve spillet eller se hva spilleren får | [README.md](README.md) og [prøvemenyen](src/trials.js) |
| Endre oppdrag eller belønninger | [OPPDRAG.md](OPPDRAG.md), [oppdragsdata](src/oppdrag.json) og [dagsoppdrag](src/daily.js) |
| Flytte veier, elver, bruer eller funn | [KART.md](KART.md), [veinettet](src/world.js) og [generatoren for funn](kart/funn.mjs) |
| Endre kirker, lyd eller appikon | [KIRKER.md](KIRKER.md), [LYD.md](LYD.md) og [APP-IKON.md](APP-IKON.md) |
| Finne bakgrunnen for spillvalgene eller lage film | [SPILLPLAN.md](SPILLPLAN.md) og [filmoppskriften](lansering/README.md) |

I 0.64.1 har kartet 14 kirker og kapeller, 7 andre besøksmål, 10 varder, 500 kollektmynter og 56 vanlige sauer. Diamantsauen lagres separat. **Bevar ID-ene** når du flytter funn. Det er indeksen i [funn.json](src/funn.json) som avgjør om spilleren allerede har hentet en mynt eller sau. Bevar også tre- og steinplasseringer som brukes av gamle lagringer.

### To regattaklasser

- **0.64.1** skiller seilasen til [startlinja](KART.md#ytterøy-rundt) fra den tidtatte runden. [Seiløkta](src/regatta/session.js) slår av Auto ved flaggene. Et valg under nedtellingen kan endres fram til startsignalet. Deretter teller selv et kort trykk. [Båten](src/regatta/race.js) husker dette gjennom pause og grunnstøting. [Det gule varslet](src/index.html) får fire sekunder foran portmeldinger. [Topplistene](src/rankings.js) forklarer regelen. Se [spillerveiledningen](README.md#ytterøy-rundt).
- Lagring, signaturer og tidligere tider er uendret. Historiske tider har ingen informasjon om når Auto ble brukt. 364 spilltester, ni utvalgte [berøringstester](tests/touch.test.mjs) og åtte byggkontroller besto. Testet blant annet seilasen fra Levanger med Auto, omvalg før start og [begge listene](tests/market.test.mjs). Varslet er kontrollert i nettleser ved 568 × 320. Ingen kjente avvik. Fysisk telefon er ikke testet.

- **0.64.0** åpner [fri seiling](README.md#fri-seiling), fritt kamera og regatta fra alle [bryggene](src/regatta/piers.js) i [hovedspillet](src/game.js) og på [kartet](src/atlas.js). Reise og synk husker oppdagede brygger. [Adminprøver](src/trials.js) er fortsatt midlertidige.
- I 0.64.0 telte bruk av Auto også på vei til start. [Skjermen](src/index.html) viser klassen under minikartet og ved mål. Pokalen åpner riktig [toppliste](src/rankings.js).
- [Samlingen](src/collection.js) og [synkroniseringen](src/merge-journey.js) beholder raskeste tid i hundredeler separat for `regattaManual` og `regatta`. [Resultatfeltene](src/regatta/log.js) er henholdsvis `regattamanuell` og `regattaytteroy`. Kun det første er nytt i [dataskjemaet](src/site-data.json). Eldre resultater beholder signaturen og vises i Autoseil fordi Auto var på ved start og spillet manglet historikk for seiltrim.
- 364 spilltester, ni utvalgte [berøringstester](tests/touch.test.mjs) og åtte byggkontroller besto. Testene dekker hele runder, kort bruk av Auto, [deling og sortering](tests/market.test.mjs), [synk](tests/travel.test.mjs) og adskilte bryggebesøk i prøve og vanlig spill. Sjekket i nettleser ved 568 × 320 og 844 × 390. Ingen kjente avvik. Ingen fysisk telefon eller innsending av testtider på nett.

### Gårdsoppdrag og plenklipping i 0.62.0

- [Jordene](src/farm-world.js) og [traktorene](src/tractor.js) er del av samme terreng som spilleren går i. [Kartet](src/atlas.js) følger parkert traktor. [Plasseringene](src/farm-sites.js) holder veiene frie. To sauer har flyttet med samme ID. [Landskapet](src/art.js) beholder resten av kornet ved «Sul 28».
- [Styringen](src/drive-controls.js) brukes også fra du finner klipperen hos Per eller Bjørn. [Kameraet](src/camera.js) følger føreren, og knappen for hele plenen finnes fortsatt. [Gårdsprøven](https://supple-cipher-24yp.here.now/gard.html) er separat.
- [Oppdragslagringen](src/jobs.js) tar vare på utført arbeid, last og traktorens plassering i `worked`, `load` og `pose`. [Dagsoppdrag](src/daily.js) gir 20 sølvmynter per gård etter parkering ved blå P. Samme jorder og radplasseringer brukes ved omspill. Eldre reiser trenger ingen konvertering. [Statistikken](src/activity-data.js) har tre nye oppdrag til slutt. Oppdater [Cloudflare-tjenesten](cloud/activity.mjs) før nettspillet, slik at den godtar alle tre.
- 344 spilltester, 52 [berøringstester](tests/touch.test.mjs) og sju byggkontroller besto. Se [gårder og plen](tests/gard.test.mjs), [Vinne](tests/vinne.test.mjs), [lagring og utbetaling](tests/tractor.test.mjs) og [kajakk](tests/kayak.test.mjs). Sjekket alle fem kjøreturer i nettleser med mobilmål. Ingen fysisk telefon eller ekte topplisteresultater ble brukt i sluttkontrollen.

### Fri seiling

- **0.63.5** gir begge valg ved alle ni bryggene i [Admin → På tur](README.md#fri-seiling). [Seiløkta](src/regatta/session.js) starter direkte fra hovedbrygga. Fra de åtte andre bryggene styrer spilleren selv til [startlinja ved Ytterøy](KART.md#ytterøy-rundt). [Kartet på land](src/atlas.js), [knappene](src/index.html) og [sjøkartet](src/regatta/chart.js) viser valgene. «Fri kurs» eller et bryggevalg avbryter veivisningen til regattaen.
- [Veiviseren](src/regatta/cruise.js) bruker samme startpunkt som banen. Bare [startbøyene](src/regatta/model.js) vises på vei dit. Mellom flaggene stiller tre båter opp med nullstilt klokke og tre sekunders nedtelling. Turen dit gir ingen regattatid. Ingen endringer i lagring eller topplister. Vanlig spill har fortsatt sin opprinnelige start på Ytterøy.
- 364 spilltester, åtte utvalgte [berøringstester](tests/touch.test.mjs) og åtte byggkontroller besto. [Rutetesten](tests/regatta.test.mjs) dekker alle åtte avreisesteder. I tillegg nådde 32 simulerte turer start uten grunnstøting ved fire ulike starttidspunkter. Sjekket valg, kart og flagg i nettleser ved 568 × 320 og 844 × 390. Ingen kjente avvik. Fysisk telefon er ikke testet.

- **0.63.4** flytter [seilbrygga i Levanger](src/regatta/harbors.js) øst for ferjekaia og retter utseilingen nordover. [Admin → På tur → Seil fra Levanger](README.md#fri-seiling), kartene og veiviseren bruker samme [nye plassering](KART.md#fri-seiling). Fergeruta, brygge-ID-en og lagringen er uendret. Prøven er fortsatt midlertidig.
- [Ny test](tests/regatta.test.mjs) sjekker klaring til hele fergeruta ved brygga og under utseiling. 363 spilltester, sju utvalgte [berøringstester](tests/touch.test.mjs) og åtte byggkontroller besto. Åtte simulerte turer mellom Levanger og Ytterøy kom fram uten grunnstøting. Sjekket avstand og avreise lokalt i nettleser ved 844 × 390. Ingen kjente avvik. Fysisk telefon er ikke testet.

- **0.63.3** gir [Admin → På tur](src/trials.js) to valg øverst. «Seil fritt» starter med en kort innføring. «Seil fra Levanger» plasserer spilleren til fots med utsikt til båten. «Ytterøy rundt» lar deg prøve det nye kameraet i regattaen. [Spillet](src/game.js) slår på bryggene, [kartmerkene](src/atlas.js) og kameraet bare i disse prøvene. Vanlige spillere har fortsatt regattaen på Ytterøy.
- [Bryggene](src/regatta/piers.js) har hver sin tomme [seilbåt](src/regatta/model.js) når du er på land. Båtene deler geometri. [Alle ni startstedene](KART.md#fri-seiling) virker fra første besøk. [Kameraet](src/regatta/look.js) følger en egen finger på høyre halvdel av skjermen. **Se fram** i [spillvisningen](src/index.html) eller **C** retter kameraet opp. [Pila på sjøen](src/regatta/chart.js) tar hensyn til utsikten.
- [Seiløkta](src/regatta/session.js) teller en ny brygge ved avreise eller ilandstigning. I prøven er `bag.harbors` midlertidig. Prøven endrer verken den lagrede reisen eller topplistene. Ingen nye lagringsfelt eller endringer i datatjenestene i denne versjonen.
- 362 spilltester, ti utvalgte [berøringstester](tests/touch.test.mjs) og åtte [byggkontroller](tests/web-check.mjs) besto. Kontrollerte [båtplasseringer og ruter](tests/regatta.test.mjs), to samtidige fingre, retur, kodekontroll med simulert tjeneste, regatta, kajakk, kart og ferje. Prøvd lokalt i nettleser ved 568 × 320 og 844 × 390. Ingen fysisk telefon eller ekte adminkode ble brukt. Den gamle testadressen er uendret og viser den forrige prøven.

#### Tidligere separat mobilprøve

- [Mobilprøven 0.63.2-seiling.1](https://supple-cipher-24yp.here.now/seiling.html) bygges med `npm run seiling`. [Byggeskriptet](seiling-build.mjs) bruker [nettbygget](web-build.mjs) med `data-preview="Seil fritt"`. De 61 filene i `dist/seiling-filer.json` supplerer de øvrige prøvene på `supple-cipher-24yp`. Bevar eksisterende filer ved senere oppdateringer. Ingen endring i hovedspillets publiserte filer eller datatjenester.
- I [prøvemenyen](src/trials.js) finnes **På tur → Seil fritt** ved siden av «Ytterøy rundt». Samme prøve starter via direktelenken etter første bilde i liggende format. Åpning av sjøkartet og skjermrotasjon er kontrollert på nett i mobilformat. [Berøringstestene](tests/touch.test.mjs) dekker begge inngangene, liggende format, retur til regattaen og bevaring av reisen. Alle 72 tidligere filer på testadressen er uendret. Fem nye filer ble lagt til.
- [Seiløkta](src/regatta/session.js) og [skjermknappene](src/index.html) tilbyr fri seiling og regatta fra samme båt. Begge bruker samme [seilfysikk](src/regatta/race.js) og [lyd](LYD.md#ytterøy-rundt). Fri seiling har egne [ruter](src/regatta/cruise.js) og [sjøkart](src/regatta/chart.js). [Spillet](src/game.js) tar spilleren tilbake til lands ved valgt brygge. Se [brygger og kart](KART.md#fri-seiling).
- [Samlingen](src/collection.js) lagrer de åtte mulige [brygge-ID-ene](src/regatta/harbors.js) i `bag.harbors`. [Synk](src/merge-journey.js) kombinerer funn uten duplikater. Eldre lagringer starter med tom liste. Turen begynner og slutter på land. Båtens posisjon ute på fjorden lagres ikke. Prøver endrer ikke reisen. Fri seiling gir ingen regattatid eller deling på topplista.
- 361 spilltester, ni utvalgte [berøringstester](tests/touch.test.mjs) og sju byggkontroller besto. Sjekket [alle 72 ruter og grunnstøting](tests/regatta.test.mjs), [adkomst på land](tests/activities.test.mjs), [lagring og synk](tests/travel.test.mjs) og tur til Ytterøy øst med retur. 48 simulerte seilaser fra eller til hovedbrygga ved tre starttidspunkt kom fram uten grunnstøting. Prøvd i nettleser ved 568 × 320 og 844 × 390. Ingen fysisk telefon er testet.

### Toppliste for Ytterøy rundt

- Nytt i 0.63.2 er en egen fane for [Regatta](README.md#ytterøy-rundt) i [Topplister](src/rankings.js). [Pokalene](src/index.html) ved start og mål åpner lista uten å avslutte [seiløkta](src/regatta/session.js). De ti raskeste spillerne vises med én tid hver og delt plass ved lik tid.
- [Båtplassen](KART.md#ytterøy-rundt) er flyttet vest for ferja. [Kartet](src/atlas.js), [prøven](src/trials.js), [veiviseren](src/game.js) og [lagret reisemål](src/checkpoint.js) bruker den nye plasseringen. [Startlinja og de 15 portene](src/regatta/race.js) er uendret.
- [Samlingen](src/collection.js) bruker fortsatt `bag.regatta` i hundredeler. Tidligere [gyldige rekorder](src/regatta/log.js) kan deles med eksisterende delingsvalg. Prøver sender ingen tider. [Nettbygget](web-build.mjs) inkluderer [skjemaet](src/site-data.json) med valgfritt felt `regattaytteroy` som `.herenow/data.json`. Eldre signerte resultater er fortsatt gyldige.
- 356 spilltester, åtte utvalgte [berøringstester](tests/touch.test.mjs) og sju byggkontroller besto. Sjekket [deling med simulert tjeneste](tests/market.test.mjs), [båtplass](tests/regatta.test.mjs), [gjenopptatt reise](tests/travel.test.mjs), ferjetur og en hel regatta. I nettleser ved 568 × 320 og 740 × 360 er pokal, kart, fane og «Vis vei» kontrollert. Spillet kan lese eksisterende resultater fra felleslista. Ingen testtider ble sendt inn. Fysisk telefon er ikke testet.

### Sluttider med tillegg

- I 0.63.1 publiseres tidtakingen sammen med [regattalyden](#lyd-i-regattaen). [Nettbygget](web-build.mjs) har 63 filer. Startfilen, spillkoden, manifestet og begge deler av lydbanken er endret fra 0.63.0. Ingen endring i tjenestene.
- [Kajakk](src/kayak/race.js) har allerede to sekunder per bom i `bag.kayak`. [Topplistene](src/rankings.js) bruker den tiden fra [samlingen](src/collection.js), også for eldre reiser. `kayakPerfect` er fortsatt separat.
- [Ringløp](src/flight/log.js) får tre sekunder per bom ved målgang. Dette endrer verken nedtelling, dagslønn eller krav om målgang. [Resultatskjermen](src/flight/session.js) viser sluttid og regnestykket. `flight.ranked` lagrer beste sluttid i hundredeler per løype, også for trening. Ved innlasting og [synk](src/merge-journey.js) tas laveste sluttid eller kjent feilfri tid fra `perfect`. Gamle `records` i sekunder mangler treffantall og gir ingen topplistetid alene.
- Samme felter i [here.now](src/site-data.json) og uendrede signaturer. [Flytester](tests/flight.test.mjs), [kajakk](tests/kayak.test.mjs), [reise](tests/travel.test.mjs), [signerte resultater](tests/market.test.mjs) og [berøring](tests/touch.test.mjs) dekker tillegg, målgang, lagring og rangering. Ingen testtider sendt til felleslisten.

### Lyd i regattaen

- [Seiløkta](src/regatta/session.js) sender fart, vind og bomstilling til [regattalyden](src/regatta/sound.js) via [spillets lydmotor](src/sound.js). [Lydknappen](src/index.html) bruker eksisterende `kirkereisen.lyd.v1`. Lagring og regattatider er uendret. [Lydkildene](LYD.md#ytterøy-rundt) og [byggeskriptet](lyd/bygg.py) gir fire nye klipp i [lydbanken](src/lyd.json). Kjør `npm run build` for å prøve med ferdig lydbank.
- 353 spilltester inkludert [lydtestene](tests/sound.test.mjs), åtte utvalgte [berøringstester](tests/touch.test.mjs) og sju byggkontroller besto. Testet lyd av og på ved start, på sjøen og tilbake på land i nettleser ved 568 × 320. [Lydprøven](dist/Ytteroy-rundt.mp3) er mikset med spillets lydmotor under en simulert seilas. Fysisk telefon er ikke testet.

### Ytterøy rundt

- Nytt i 0.63.0 sammen med [padling med én hånd](#padling-med-én-hånd). Versjonen står i [spillmalen](src/index.html), [pakken](package.json) og [låsefilen](package-lock.json). [Nettbygget](web-build.mjs) har 63 filer. Spillkoden, startfilen og manifestet er endret siden 0.62.1. Følg [publiseringsreglene](../../AGENTS.md).
- Kjør `npm run build` for [spillet](dist/Spill.html) og [snarveien](dist/kontroll/Regatta.html). Velg «På tur → Ytterøy rundt» i [prøvemenyen](src/trials.js) eller gå til seilbåten på Ytterøy. [Kartet](src/atlas.js) nevner regattaen ved Ytterøy kirke. Se [plassering og løype](KART.md#ytterøy-rundt).
- [Spillet](src/game.js) beholder fjorden og terrenget. [Båter, seil og bøyer](src/regatta/model.js) bruker samme scene. [Styring og kamera](src/regatta/session.js) samarbeider med [instrumentene](src/index.html). [Vinden](src/regatta/race.js) følger [spilldøgnet](src/daylight.js), med lokale kast, le og sterkere vind i sundet. Alle tre båtene har samme vær. Båtene kan passere gjennom hverandre.
- [Samlingen](src/collection.js) lagrer personlig rekord i `bag.regatta` i hundredeler etter 15 porter. [Synk](src/merge-journey.js) velger [raskeste gyldige tid](src/regatta/log.js). Eldre lagringer starter med null. Prøver lagrer ingenting permanent. I 0.63.0 var regattatiden bare en personlig rekord.
- 350 tester uten berøring, sju utvalgte [berøringstester](tests/touch.test.mjs) og sju byggkontroller besto. [Regattatestene](tests/regatta.test.mjs) dekker bane, vind, trim, grunnstøting og plassering. [Reisetestene](tests/travel.test.mjs) dekker lagring og synk. Berøringstesten fulgte pila hele runden og sjekket rekorden etter retur til kaia. Alle tre båtene fullførte uten grunnstøting ved 80 simulerte starttidspunkt gjennom døgnet. Start og seilas er prøvd i nettleser ved 740 × 360 og 568 × 320. Ingen fysisk mobiltest.

### Padling med én hånd

- [Styrespaken](src/kayak/controls.js) starter padling når tommelen skyves opp 32 % av fullt utslag og slipper ved retur til 16 %. Sideutslag styrer som før, også på skrå. [Pil opp](src/kayak/index.html) og [mobilhjelpen](src/kayak/session.js) viser funksjonen. «Padle» og tastatur virker som før. Lagring, toppliste, [løype og bruer](KART.md#kajakk-på-verdalselva) er uendret.
- Tre [berøringstester](tests/touch.test.mjs), tolv [kajakktester](tests/kayak.test.mjs) og sju [byggkontroller](tests/web-check.mjs) besto. Med én simulert berøring traff padleren alle 23 porter og ni stryk uten kollisjoner ved tre spakstørrelser. Ingen fysisk mobiltest.

### Styrespak for kajakk i 0.62.1

- I [kajakkvisningen](src/kayak/index.html) kan venstre tommel starte hvor som helst på venstre skjermhalvdel. [Styrespaken](src/kayak/controls.js) måler bare sideveis bevegelse, med fire piksler dødsone og mykere utslag nær midten. «Padle» virker samtidig. [Spilløkta](src/kayak/session.js) nullstiller styringen ved pause, ny tur og avslutning. Svingfysikk, tastatur, lagring og toppliste er uendret.
- [Nettbygget](web-build.mjs) og [prøven fra Vuku](dist/kontroll/Kajakk-Vuku.html) lages med `npm run build`. Kjør `npm run kajakk` for [den frittstående prøven](dist/Kajakk.html). Versjonen står i [spillmalen](src/index.html), `package.json` og `package-lock.json`. Ingen endring i tjenestene eller dataskjemaet.
- 344 spilltester, de to [berøringstestene for kajakk](tests/touch.test.mjs) og sju [byggkontroller](tests/web-check.mjs) besto. Simulert padling med gradvis utslag ved 108, 120 og 140 pikslers spakdiameter traff alle 23 porter og ni stryk uten kollisjoner. Prøvd i nettleser ved 740 × 360 og 568 × 320. Samtidige berøringer er simulert. Fysisk telefon er ikke testet.

### Kajakk ved Vuku kirke

- Kjør `npm run build` for [Spill.html](dist/Spill.html), [snarveien til brua](dist/kontroll/Kajakk-Vuku.html) og [nettbygget](web-build.mjs). [Spillet](src/game.js) viser [kajakken](src/kayak/vuku.js) ved brua. Stopp på brua eller ved elvekanten og trykk på symbolet eller E. [Kartet](src/atlas.js) opplyser om kajakk ved Vuku. [Prøvemenyen](src/trials.js) har «På tur → Padle kajakk».
- [Padlemenyen](src/kayak/index.html) og [styringen](src/kayak/session.js) bruker hovedspillets tegneflate, modeller, lydvalg og spilløkke. Elvescenen bygges første gang man velger kajakk. [Løypa og bruene](KART.md#kajakk-på-verdalselva) bruker eget veidekke, [kjølvann](src/water.js) og [kamera](src/kayak/river.js). [Svingfysikken](src/kayak/race.js) og [padletakene](src/kayak/model.js) er felles for Elveløp og Rolig tur.
- «Til Vuku» tar spilleren tilbake til startstedet. Etter målgang kan spilleren gå i land ved Verdalsøra. Ved ny innlasting starter en avbrutt tur på land i Vuku. [Samlingen](src/collection.js) lagrer beste sluttid med tillegg i `bag.kayak` og beste feilfrie tid i `bag.kayakPerfect`. Begge bruker hundredeler, med null for ingen tid. [Synk](src/merge-journey.js) tar raskeste tid i hver kategori. [Rekordene](src/kayak/log.js) holder eldre tider uten treffantall utenfor topplista. Prøvemenyen lagrer ingenting. [Frittstående prøve](dist/Kajakk.html) bygges med `npm run kajakk` og har fortsatt egen rekord under `kirkereisen.kajakk.verdalselva.v1`.
- [Topplister → Kajakk](src/index.html) viser inntil ti spillere med 23 av 23 porter. Pokalen i startmenyen og på målskjermen åpner samme liste. Fra reiseboka kan spilleren velge «Vis vei» til brua, også etter [ny innlasting](src/checkpoint.js). [Resultatene](src/rankings.js) følger vanlig deling og moderering. Bare feilfri tid tas med i det valgfrie feltet `kayakverdalselva` i [skjemaet](src/site-data.json). Tidligere signerte rader er gyldige. Skjemaet er med i nettbygget for 0.62.0. Ingen ny sølvutbetaling.
- Etter topplisteendringen besto 344 spilltester uten berøring, tre utvalgte [berøringstester](tests/touch.test.mjs) og sju byggkontroller. [Kajakktestene](tests/kayak.test.mjs) sjekker feilfri målgang, bom og vanlig rekord. [Topplistetestene](tests/market.test.mjs) sjekker signering, delt plass, én tid per spiller og veivisning. [Reisetestene](tests/travel.test.mjs) dekker gamle lagringer og sammenslåing. Begge innganger til lista ble prøvd i nettleser ved 740 × 360 og 568 × 320. Fysisk mobil og deling på produksjon er ikke testet.

### Traktorprøve før 0.62.0

- Samlet [mobilprøve](src/gard-preview.html) bygges med `npm run gard`. [Nettbygget](web-build.mjs) setter `FARM_TRIAL` bare for denne siden. Bruk `dist/gard-filer.json` på den alternative verten. Dette var prøven som ble godkjent før 0.62.0. Behold alle tidligere prøver.
- [Plassering](src/farm-sites.js) og [felles jorder](src/farm-world.js) følger terrenget ved Frosta, Skogn og Vinne. [Gulrøtter, kasser, rundballer og last](src/farm-models.js) brukes også i sammenligningsprøven. [Manuell styring](src/drive-controls.js) deles med begge plenklipperne i [spillet](src/game.js). Klipperen har kortere svingradius og [kamera over capsen](src/camera.js).
- Beholder `worked`, `load`, `pose` og ordinær dagskvittering. Avstigning beholder lasten og arbeidet. Parkering gir lønn. Samme plassering brukes på alle prøvedager. Oppdragsbytte og ny innlasting nullstiller prøven uten å endre reisen. [Nye tester](tests/gard.test.mjs) dekker terreng, manuell kjøring, begge plener, kamerautsnitt, avstigning, lossing, parkering og neste morgen. Fysisk mobiltest gjenstår.
- Verifisert 341 spilltester, fem utvalgte berøringstester og sju byggkontroller. Alle fem oppdrag er prøvd i nettleseren. Sjekket 844 × 390 og 667 × 310, inkludert full henger og lossing ved låven. `gard.html` og `spill-30ec6b5cb8ce04b2.js` er lagt til. Alle 70 eksisterende filer er uendret. Fem direktelenker og 59 ressurser er kontrollert. Hovedspillet var på 0.61.0 da prøven ble lagt ut.

#### Tidligere prøver

- [Gårdene og kjørefysikken](src/farms.js), [3D-visningen](src/farm-view.js) og [styringen](src/tractor.js) gir tre oppdrag i [oversikten](OPPDRAG.md#traktor). [Blender-modellen](blender/traktor.py) bygges med Blender i bakgrunnen. [Landskapet](src/art.js) beholder de tre gamle kollisjonsfeltene og rekkefølgen på trær og steiner. [Spillet](src/game.js) og [oppdragene](src/local-jobs.js) plasserer de kjørbare traktorene der.
- [Lagring](src/jobs.js) bruker `bag.jobs` med ID-ene `gulrot`, `rundball` og `plog`. `worked` holder ferdige felt eller leverte rundballer, `pose` er posisjon og retning, og `load` er lasten. [Synk](src/merge-journey.js) samler fullført arbeid og filtrerer levert last. Vanlig dagslønn på 20 sølv per jobb. Ingen endring i reisekodeformat eller topplisteskjema.
- [Mobilprøven](src/farm-preview.html) bygges med `npm run traktor` fra [farm-build.mjs](farm-build.mjs). Den har ingen reiselagring eller deling av resultater. På den alternative adressen ble bare tre filer lagt til fra `dist/traktor-filer.json`. Flyprøven på rotadressen og `tur.html` er bevart.
- [Pløyeprøven](src/plough-preview.html) bygges separat med `npm run plog`. Bare `plog.html` og en ny versjonert spillfil ble lagt til på prøvesiden. Alle 65 opprinnelige filer ble verifisert uendret. Kun Vinne i dette bygget har [følgekamera, styreutslag, revers og minikart](src/plough-camera.js). Det er fortsatt en egen åkerscene. Lagringen er den samme som i mobilprøven. Avvent brukerens valg av perspektiv.
- [Kjøretester](tests/tractor.test.mjs) og [dialogtester](tests/lokale.test.mjs) dekker fullføring, tapt peker, pause, synk og utbetaling. 319 spilltester og 7 byggkontroller besto etter kameratillegget. Den første prøven besto også 51 berøringstester. Testet alle tre gårdene og det nye kameraet ved 844 × 390 i nettleser. Simulert pløying ved 12, 30, 60 og 90 bilder per sekund dekker alle 119 felt og sjekker at plogen er i bildet i svingene. Fysisk mobil gjenstår.
- `0.62.0-vinne.2` er den nye [Vinne-prøven](https://supple-cipher-24yp.here.now/vinne.html). [Styringen](src/tractor.js) bruker nå [manuell kjøring](src/drive-controls.js). Traktoren beholder valgt vinkel når spilleren slipper sideutslaget. Både automatisk oppretting og korrigering mot midten av raden er fjernet fra [jordet](src/farm-world.js). Den separate sammenligningsprøven har fremdeles den gamle styringen. Uendret lagring, fart, kamera og parkering. [Testene](tests/vinne.test.mjs) dekker utslag med virtuell styrespak, skrå kurs, rygging og alle sju radene med aktiv styring ved fire bildefrekvenser. Styringen er testet med simulert berøring og venter på fysisk mobiltest.
- Tredje mobilprøve `0.62.0-vinne.1` bygges med `npm run vinne`. Bare `vinne.html` og én spillfil ble lagt til på prøveadressen. De 67 eksisterende filene ble kontrollert uendret. [Plasseringen](src/farm-sites.js) og [åkeren](src/farm-world.js) bruker vanlig terreng, kameraovergang, sol og skygger fra [spillet](src/game.js). `VINNE_TRIAL` aktiverer rydding i [landskapet](src/art.js), justering av sau 14 og 33 i [samlingen](src/collection.js) og vern mot [planting og bygging](src/planting.js). Behold ID-ene ved eventuell senere innføring i hovedspillet.
- `worked` og `pose` brukes videre etter avstigning. Arbeidet gir 20 sølv først etter parkering. Dagens kvittering holder jorda pløyd til neste spillmorgen. Ingen lagring til reise eller toppliste i prøven. [Tester for Vinne](tests/vinne.test.mjs) sjekker fri plass, 119 felt, parkering, pause, utbetaling og morgen. 328 spilltester og 7 byggkontroller besto. Kjørte hele oppdraget i nettleser ved 844 × 390 og prøvde avstigning ved 667 × 310. Fysisk mobil gjenstår.
- Før godkjent hovedlansering må [Worker](cloud/worker.mjs) støtte de tre nye statistikkbitene i [aktivitetslisten](src/activity-data.js). Den gjeldende Worker godtar bare de første 19 bitene. Oppdater «Start her», [README](README.md), bygg og test på nytt, sjekk nettmanifestet og følg [publiseringsreglene](../../AGENTS.md).

### Hangglidertoppliste i 0.61.0

- [Topplister → Hangglider](src/index.html) viser de ti raskeste per [løype](src/flight/courses.js). [Resultatlisten](src/rankings.js) teller én tid per spiller og gir delt plass ved lik tid. Åpne løypa for å se egen tid og velge «Vis vei». [Flymenyen](src/flight/session.js) forklarer regelen. Se også [spillereglene](README.md#hangglider-i-0610).
- [Flyloggen](src/flight/log.js) godtar bare målgang med alle ringene, også på trening. [Samlingen](src/collection.js) lagrer `bag.flight.perfect` i hundredeler per løypeversjon. Ved synk beholdes laveste gyldige tid. Eldre `records` mangler treffantall og beholdes som personlige tider. Dagsutbetalingene er uendret. Fire valgfrie felt i [here.now](src/site-data.json) signeres bare når spilleren har en kvalifiserende tid. Ingen endring i reisekoder eller R2.
- [Flytester](tests/flight.test.mjs), [topplistetester](tests/market.test.mjs) og [reisetester](tests/travel.test.mjs) dekker blant annet bom, treningsrekorder, delte plasseringer og sammenslåing. 312 spilltester, 51 berøringstester og 7 byggkontroller besto. Simulert flyging på alle fire topper ga ingen topplistetid for 8 av 9 på Storhavren. Meny og veiviser er sjekket i nettleser ved 720 × 360. Fysisk telefon er ikke testet. Ingen prøveresultater lagt ut. Bruk [nettbygget](web-build.mjs) fra `dist/nett-filer.json` på hovedadressen.

### Daglige ringløp i 0.60.1

- [Løypene](src/flight/courses.js) gir én sølvmynt per treff og 2, 4, 4 eller 8 i målbonus. [Løpet](src/flight/event.js) gir fortsatt tre sekunder per treff. Første målgang per topp per spilldag gir belønning, maksimalt 55 sølvmynter totalt. [Flymenyen](src/flight/session.js) og [visningen](src/flight/preview.html) viser en grønn hake og Treningsløp etterpå. Bestetider kan forbedres hele dagen. Se [styring og satser](README.md#hangglider-i-0610).
- [Samlingen](src/collection.js) lagrer rekorden og hele utbetalingen samtidig. [Flyloggen](src/flight/log.js) bruker `bag.flight.paid[topp][gameDay]` og samme spillmorgen som [dagsoppdragene](src/daily.js). Sølv fra 0.60.0 er bevart i `bag.flight.silver`. Gamle flygninger har ingen dag og sperrer derfor ingen nye løp. Ved [sammenslåing](src/merge-journey.js) teller høyeste utbetaling fra to frakoblede reiser på samme topp og dag én gang. Server og reisekoder er uendret.
- [Flytester](tests/flight.test.mjs) og [reisetester](tests/travel.test.mjs) dekker avbrudd, bom, trening, bestetider, ny spillmorgen, gamle mynter og gjentatt synk. Simulert styrespak i alle fire løyper ga 54 ved én bom og null i trening. 308 spilltester, 51 berøringstester og 7 byggkontroller besto. Fysisk mobil er ikke testet. Publiser [nettbygget](web-build.mjs) fra `dist/nett-filer.json`. Den separate flyprøven på nett er uendret.

### Ringløp og fri flyging i 0.60.0

- [Hovedspillet](src/game.js) har de fire [rampene](src/flight/summits.js) fra flyprøven. [Admin → På tur](src/trials.js) har fire egne prøver sist i listen. [Bygget](web-build.mjs) inkluderer flymenyen lokalt og på nett. Bruk `npm run build` og kun `dist/nett-filer.json` til `cosmic-pillar-k3dq`. Den separate testadressen beholder fly.4.
- [Flymenyen](src/flight/session.js) tilbyr Ringløp og Fly fritt. [Fly videre](src/flight/event.js) fortsetter fra mål med samme flytilstand. Ringer og tidtaking slås av. Ved [landing](src/flight/landing.js) brukes vanlig kollisjon, også sperren ved Vera. Nærmeste gyldige punkt eller siste trygge grunn brukes ved behov. [Sikt](src/visibility.js) huskes lokalt under `kirkereisen.sikt.v1`.
- [Samlingen](src/collection.js) får 5 sølvmynter per ring. Gavespørsmål venter til spilleren er tilbake til fots. [Flyloggen](src/flight/log.js) i `bag.flight` har sølv per enhet og beste tid per løypeversjon. [Sammenslåing](src/merge-journey.js) beholder høyeste sum for hver lokal teller og raskeste tid. Eldre lagringer starter med tom logg. Ingen serverendring. Pågående flyging lagres ikke i lufta.
- [Flytester](tests/flight.test.mjs) og [reisetester](tests/travel.test.mjs) dekker alle fire starter, fortsettelse, landing og gjentatt sammenslåing. 306 spilltester, 51 berøringstester og 7 byggkontroller besto. Simulert styrespak gjennom meny, løp, Fly videre og landing fra alle fire topper. I nettleser ved 844 × 390 er begge starter, pause, sølv, ekstra lang sikt og gange etter landing prøvd. Fysisk telefon er ikke testet.

### Ramper på stolper i 0.60.0-fly.4

- Fire [varder](src/landmarks.js) står lenger fra adkomsten. Selve toppunktene og ID-ene for toppminner er beholdt. [Rampene](src/flight/ramp.js) har tredekke, rekkverk, stolper og kryssavstiving. [Lengde og plassering](src/flight/courses.js) følger terrenget på hver topp. [Landskapet](src/art.js) rydder stein i rampenes fotavtrykk etter at plasseringene er beregnet.
- [Gåprøven](src/flight/summits.js) og [direktestart](src/flight/preview.js) deler modellen. [Spillet](src/game.js) holder spilleren innenfor rekkverket. [Kamera og tilløp](src/flight/sky.js) følger rampen under [nedtellingen](src/flight/session.js). Flytiden begynner ved kanten. Samme ringer, bonuser og lokale rekordnøkler. Tidene er ikke helt sammenlignbare siden starten er flyttet. Ingen endringer i reisekoder eller topplister.
- [Flytestene](tests/flight.test.mjs) måler terreng, stolpeføtter, steiner, gangvei, rekkverk, fri sikt og målgang i 72 flygninger. 296 tester, 51 berøringstester og 7 byggkontroller besto. Alle fire topper prøvd i nettleser ved 844 × 390. Fysisk mobil gjenstår. Se [prøvelenker og styring](README.md#på-vingene--egen-flyprøve) og [sikt](YTELSE.md).
- `npm run fly` lager 62 filer i `dist/fly-filer.json` for testadressen `supple-cipher-24yp`. Hovedspillet på reise.kirkepass.no står fortsatt på 0.59.0.

### Startplasser og ringer i 0.60.0-fly.3

- [Velg topp](README.md#på-vingene--egen-flyprøve) og **Gå til rampen**. [Startplassene](src/flight/summits.js) har tredekke, vindpølse, parkert hangglider, første ring og eget handlingssymbol ved stopp. [Spillet](src/game.js) pauser gåturen mens [flyoppgaven](src/flight/session.js) låner terreng, lys, figurmodell og grafikk. **Tilbake til toppen** gjenoppretter gåkamera og sikt. Se også [YTELSE.md](YTELSE.md).
- [Løypene](src/flight/courses.js) beregner retningen fra rampekanten eller forrige ring. [Porter og sikte](src/flight/sky.js) og [treff](src/flight/event.js) bruker samme skråplan. Noen ringer er flyttet litt for klaring over trær. Avgang fra lavere høyde kompenseres med 14,2 m/s startfart. Tid, bonus, ringantall og lagrede rekorder er beholdt.
- [Nettbygget](web-build.mjs) tar med startplassene bare i gåprøven. Kjør `npm run fly` og bruk kun `dist/fly-filer.json` på `supple-cipher-24yp`. [Flymenyen](src/flight/preview.html) og gåprøven deler `kirkereisen.flyproeve.v1` og `kirkereisen.sikt.v1` i nettleseren. Ingen endring i reisekoder eller topplister. Hovedspillet er fortsatt 0.59.0 på nett.
- [Testene](tests/flight.test.mjs) sjekker stien, retning og treff på begge sider av kanten for alle 37 ringer og fire målporter, klaring og 72 flygninger med 0–2 bom. 296 tester, 51 berøringstester og 7 byggkontroller besto. Start, pause og retur prøvd i nettleser i liggende mobilformat. Fysisk mobil gjenstår.

### Sikt og flyløyper i 0.60.0-fly.2

- Hårskallen er uendret. [Hærvola, Storhavren og Hermannssnasa](src/flight/courses.js) har nye sideforskyvninger, stup og opptrekk. Samme ringantall, tider, belønninger og fysikk. Nye rekordnøkler på disse tre løypene skiller tidene fra gamle flygninger uten å slette dem. Testmynter og egne innstillinger beholdes.
- [Sikt](src/visibility.js) styrer tåke, kamera og rekkevidde for [trær og bygninger](src/art.js) i [spillet](src/game.js) og [flyprøven](src/flight/sky.js). Valget lagres i `kirkereisen.sikt.v1` per nettleser og domene. Ingen endring av reiser. [YTELSE.md](YTELSE.md) viser avstandsgrenser og avveininger.
- `npm run fly` bruker [nettbygget](web-build.mjs) til to sider med delte filer. Publiser kun de 62 filene i `dist/fly-filer.json` fra `dist/fly` til `supple-cipher-24yp`. `tur.html` starter den eksisterende Hårskallen-prøven uten deling av [topplister](src/rankings.js). `npm run build` lager vanlig 0.59.1 separat, uten flyging.
- 288 tester, 51 berøringstester og 7 byggkontroller besto. [Flytestene](tests/flight.test.mjs) verifiserer opptrekk, klaring, målgang med to bom og nytt utsnitt ved stillstand. [Grafikktestene](tests/graphics.test.mjs) dekker sikt, lagring og lav bildeflyt. Sammenlignet utsikten i nettleser på 844 × 390. Måling på fysisk telefon gjenstår.

### Flyprøve 0.60.0-fly.1

- [Løypene](src/flight/courses.js) fra Hårskallen, Hærvola, Storhavren og Hermannssnasa følger høydene i [spillkartet](KART.md). [Flymodellen](src/flight/glide.js) beregner løft, motstand, krenging, fart og steiling i stille luft med 120 fysikksteg i sekundet. Forenklet spillfysikk uten termikk eller vær. Se også NASAs beskrivelser av [løft](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/) og [indusert motstand](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/induced-drag-coefficient/).
- [Løpsreglene](src/flight/event.js) registrerer hver ring én gang. Piloten må gjennom målporten før tiden går ut. [Meny og lagring](src/flight/preview.js) bruker bare `kirkereisen.flyproeve.v1` lokalt for sølv, egne innstillinger og rekorder med standardverdier. Ingen endring av reiser eller topplister. [Modell](src/flight/wing.js), [kamera og ringer](src/flight/sky.js), [stikke](src/flight/controls.js), [lydeffekter](src/flight/effects.js) og [skjermbilder](src/flight/preview.html) ligger samlet.
- [Bygg prøven](fly-build.mjs) med `npm run fly`. [Nettbygget](web-build.mjs) skriver et separat manifest `dist/fly-filer.json` med 48 filer. Bruk kun `supple-cipher-24yp` til flyprøven. `cosmic-pillar-k3dq` og reise.kirkepass.no peker på samme ordinære spill. Alle 61 produksjonsfiler er kontrollert uendret.
- 284 tester uten `touch.test.mjs` og 7 nettbyggkontroller besto. [Flytestene](tests/flight.test.mjs) inkluderer 72 styrte gjennomflyginger med 0–2 bom ved 15–120 bilder/s, kontroll av tretopper, tidsavbrudd og belønning. Testet i nettleser med mobilstørrelser og på publisert adresse. Følsomhet og vanskelighetsgrad må vurderes på fysisk mobil før integrering i [hovedspillet](SPILLPLAN.md).

### Mynter og kollekt i 0.59.0

- [Spillskjermen og samlingen](src/index.html) skiller de 500 kollektpengene fra sølv for oppdrag, salg og belønninger. Se [spillerveiledningen](README.md#mynter-og-kollekt-i-0590) og [spillplanen](SPILLPLAN.md#kollekt-sauer-og-bruer). [Salgsmerker](src/market.js) og [toppbelønninger](src/summits.js) bruker [sølvmerket](src/pop.js). [Myntlista](src/rankings.js) bruker fortsatt samlet antall før gaver. Ingen endring i server eller topplistedata.
- [Samlingen](src/collection.js) beholder mynt-ID-er og leser gamle gaver på 10 og 50. Større gaver lagres med mottaker og beløp i én post. [Sammenslåing](src/merge-journey.js) beholder som før gavehistorikken med størst samlet beløp. Medaljen deles ut ved 500 unike funn. `masterSeen` husker hilsenen fra Solgunn på tvers av enheter. Eldre komplette reiser får den ved neste spillstart. Prøv [Admin → Funn → Kollektmester](src/trials.js).
- [Nettbygget](web-build.mjs) laster portrettene i `lokale.webp` som én egen versjonert bildefil. Den lokale spillfilen er fortsatt selvstendig. Publiser alle 61 filer i `dist/nett-filer.json`, inkludert WebP.
- 331 tester besto, fordelt på 273 øvrige tester, alle 51 [berøringstester](tests/touch.test.mjs) og 7 [nettkontroller](tests/web-check.mjs). Se [gaver og medalje](tests/activities.test.mjs), [rangering](tests/market.test.mjs) og [reisesynkronisering](tests/travel.test.mjs). Visuell kontroll i nettleser ned til 667 × 320. Fysisk telefon er ikke testet.

### Dagsoppdrag i 0.58.2

- Alle 16 [dagsoppdrag](OPPDRAG.md#dagsoppdrag) fornyes ved ny morgen på [spillklokka](src/daylight.js), også etter [søvn i hytta](src/home.js). [Spillet](src/game.js) lagrer dagen gjennom [samlingen](src/collection.js). Se [spillerveiledningen](README.md#dagsoppdrag).
- `bag.gameDay` starter på 1. [Utbetalingene](src/daily.js) bruker 100 000 pluss spilldagen som nøkkel for å holde dem atskilt fra eldre datokvitteringer. Fullførte eldre jobber kan gjentas med én gang. Pågående og utsatte runder beholdes. [Sammenslåing](src/merge-journey.js) tar med klokkeslettet fra den høyeste spilldagen og beholder lokal posisjon. Ingen endring på serveren.
- [Døgntester](tests/home.test.mjs), [oppdragstester](tests/daily.test.mjs) og [mobiltester](tests/touch.test.mjs) dekker morgenskiftet, søvn, pause, eldre kvitteringer og synkronisering. 280 tester besto, inkludert fem utvalgte berøringstester og seks nettkontroller. Fysisk mobil er ikke testet.

### Brettvelger i 0.58.1

- I [Admin → Maskiner](README.md#redigere-et-maskinbrett) har Selmar og Kåre hver sin gruppe med 41 knapper. [Prøvemenyen](src/trials.js) markerer sist åpnet brett i gull. Nedtrekksmenyen er fjernet fra [spillsiden](src/index.html). [Prøven](src/workshop.js) og [redigeringen](src/drive-editor.js) viser samme nummer også på [smale skjermer](src/workshop-style.js).
- Brettnummeret er lagringsindeksen pluss én. [Rekkefølgen](OPPDRAG.md#verkstedet), lagrede endringer, reiser og daglige oppdrag er uendret. Ingen migrering eller ny Worker kreves.
- 276 tester besto, inkludert tre utvalgte berøringstester og seks nettkontroller. [Menytesten](tests/touch.test.mjs) åpner alle 82 brett, sjekker lagringsindeks mot en simulert tjeneste og prøver redigering og løsning. [Lokale prøver](tests/lokale.test.mjs) sjekker fullføring uten endringer i reisen. Kontrollert i nettleser ved 844 × 390, 540 × 280 og 1160 × 720. Fysisk telefon er ikke testet.

### Maskineditor i 0.58.0

- [Admin → Maskiner](README.md#redigere-et-maskinbrett) har fått «Rediger» og «Vis løsning». [Editoren](src/drive-editor.js) kan flytte akslinger, fjerne deler, rydde bort alt overflødig og gjenopprette originalen. Se [oppdrag](OPPDRAG.md#verkstedet) og [spillplan](SPILLPLAN.md#maskinverksted).
- Publiser [Worker](cloud/worker.mjs) med eksisterende hemmeligheter før nettbygget. [Brettlageret](src/drive-store.js) leser ett brett ved åpning via `/drives`. Bare en gyldig Admin-økt får skrive med `saveDrive` på `/admin`. [Serveren](cloud/drives.mjs) lagrer brett, kontrollert løsning og revisjon i R2 under `workshop/v1/{id}/{index}`. Betinget skriving beskytter samtidige endringer. Lokalversjonen lagrer i nettleseren.
- [Lagringen](src/drive-state.js) tar med den aktive brettplanen i `drive.plan` og knytter gjenstående deler til samme akslinger etter en endring. Ingen endring i lønn eller daglige kvitteringer. Nye lagrede brett overstyrer standardbrett uten ny publisering.
- 276 tester besto, inkludert tre berøringstester og seks nettkontroller. [Editortestene](tests/drive-editor.test.mjs) bruker en lokal R2-etterligning for alle 82 varianter, tilgang, revisjonskonflikt og gjenåpning. Prøvd redigering og lagring i nettleser på 844 × 390 og 568 × 280. Fysisk mobil og skriving av endrede brett i produksjon er ikke testet.

### Reimer i 0.57.1

- [Verkstedet](src/workshop.js) fester reima etter 180 ms i ro på et hjul med ledig trinse. [Forhåndsvisningen](src/workshop-art.js) følger [samme lengdegrense](src/drivetrain.js) som trykkmontering og stopper i rødt ved for stor avstand. Bare ferdig montering lagres. Ingen endringer i lagringsformat eller lønn.
- [Hintteksten](src/index.html) ligger under delene. [Mobiloppsettet](src/workshop-style.js) holder knappene unna nedre skjermkant. Se [spillveiledningen](README.md#maskinverksted).
- 272 tester besto, inkludert [sammenhengende drag på alle 82 brett](tests/belt-drag.test.mjs), tre utvalgte berøringstester og seks nettkontroller. Visuelt sjekket i nettleser ved 568 × 280, 667 × 320 og 844 × 390. Fysisk telefon er ikke testet.

### Maskinverksted i 0.57.0

- Selmar og Kåre har seks nivåer hver. [Verkstedet](src/workshop.js) bruker [mekaniske regler](src/drivetrain.js), [animasjoner](src/workshop-art.js) og [lyd](LYD.md#maskinverksted). [Admin → Maskiner](src/trials.js) lar deg prøve alle brett fritt uten å endre reisen. Se [veiledningen](README.md#maskinverksted), [oppdrag og nivåer](OPPDRAG.md#verkstedet) og [brettgeneratoren](SPILLPLAN.md#maskinverksted).
- [Lagringen](src/drive-state.js) bevarer runde, plasseringer, antall feil fram til hint og tidspunkt i `jobs[id].drive`. Gammel `fixed` gir tilsvarende framdrift ved åpning. [Synkronisering](src/merge-journey.js) velger én hel montering. [Lokale oppdrag](src/local-jobs.js) bruker fortsatt den vanlige dagskvitteringen for lønn.
- 316 tester besto, inkludert 50 [berøringstester](tests/touch.test.mjs) og seks [nettkontroller](tests/web-check.mjs). [Løsningssøket](tests/drivetrain.test.mjs) og [prøvespillingen](tests/lokale.test.mjs) dekker alle 82 varianter. Visuelt kontrollert i nettleser på PC og i liggende mobilformat, inkludert Selmars utbetaling og retur til Admin. Fysisk telefon er ikke testet.

### Bilde og tittel i 0.56.4

- [Del fangst](src/fish-share.js) deler igjen én PNG og en tittel med art og fangststed, som i 0.56.2. **reise.kirkepass.no** står fortsatt nederst i bildet. Unngå separat lenke siden Messenger da kunne utelate bildet. Ingen endringer i lagring. Se [spillveiledningen](README.md#fiske-fra-bredden) og [spillplanen](SPILLPLAN.md#fiske-fra-bredden).
- 251 tester inkludert [deling](tests/fish-share.test.mjs), to [berøringstester](tests/touch.test.mjs) og seks [nettkontroller](tests/web-check.mjs) besto. I en lokal nettlesertest mottok en simulert app både «Torsk fra Trondheimsfjorden» og bildet av torsken på 53 cm. Messenger på fysisk telefon er ikke testet.

### Spilladresse på fangstbildet i 0.56.3

- [Fangstbildet](src/fish-share.js) har fått **reise.kirkepass.no** under en egen rad for eventuell personlig rekord. Når delingsmenyen støtter det, følger [den offentlige spilladressen](src/game-origins.js) med som lenke eller tekst. Privat reisekode holdes utenfor. Ingen endringer i lagring. Se [spillveiledningen](README.md#fiske-fra-bredden) og [spillplanen](SPILLPLAN.md#fiske-fra-bredden).
- 251 tester inkludert [deling](tests/fish-share.test.mjs), to [berøringstester](tests/touch.test.mjs) og seks [nettkontroller](tests/web-check.mjs) besto. Kontrollert nedlastet PNG med rekord og simulert deling uten rekord. Mottakerappen avgjør om lenken er klikkbar. Fysisk telefon er ikke testet.

### Del fangst i 0.56.2

- [Fisket](src/angling.js) tar [fangstbildet](src/fish-share.js) etter at vandreren har løftet fisken. [Knappen](src/index.html) under «Kast igjen» deler en PNG via enhetens delingsmeny eller tilbyr «Lagre bilde». [Tastaturstyringen](src/game.js) lar mellomrom aktivere knappen når den har fokus. Se [spillveiledningen](README.md#fiske-fra-bredden) og [spillplanen](SPILLPLAN.md#fiske-fra-bredden).
- Bildet finnes bare i minnet til spilleren kaster igjen eller avslutter fisket. Ingen endringer i lagring, synkronisering eller topplister. [Nettbygget](web-build.mjs) fjerner ekstra mellomrom i SVG og lasteskjerm for å holde startfilen under 400 000 byte.
- 250 tester inkludert [deling](tests/fish-share.test.mjs), to [berøringstester](tests/touch.test.mjs) fra land og båt og seks [nettkontroller](tests/web-check.mjs) besto. Fangstbilder på 10, 44 og 131 cm kontrollert visuelt. PNG lastet ned og åpnet i lokal test. Deling, avbrudd og avvist tilgang ble simulert. Ingen kjente feil. Systemmenyen på fysisk telefon er ikke testet.

### Større fangst i 0.56.1

- [Fangstvisningen](src/landing-fish.js) viser fisk opptil 50 cm i dobbel størrelse i hendene. Lengre fisk får et fast tillegg på 50 cm i modellen. Håndgrep og kamera følger visningslengden. Se [spillveiledningen](README.md#fiske-fra-bredden) og [spillplanen](SPILLPLAN.md#fiske-fra-bredden).
- Fisk i vannet, lagring, lengde, vekt, salgsverdi og rekorder er uendret. [Fisketestene](tests/shoal.test.mjs) sjekker alle åtte modellene i tre skjermformater med lengder fra 10 til 131 cm.
- 246 tester utenom berøringspakken, to [berøringstester](tests/touch.test.mjs) fra land og båt og seks [nettkontroller](tests/web-check.mjs) besto. Visuell kontroll i nettleser med blant annet 44 cm sjøørret og 131 cm torsk. Ingen kjente avvik. Fysisk mobil er ikke testet.

### Fiske i 0.56.0

- Start ved [Skjækerfossen](dist/kontroll/Fiske-56.html) etter `npm.cmd run build`, eller bruk «Fisk i fjorden» i prøvemenyen. Se [kontrollene i README](README.md#fiske-fra-bredden), [spillplanen](SPILLPLAN.md#fiske-fra-bredden) og [lyd](LYD.md).
- [Fiskene](src/shoal.js) får art, størrelse og bevegelsesmønster før de nærmer seg agnet. [Fisket](src/angling.js) knytter duppen og [snøret](src/reeling.js) til den enkelte fisken. [Vann](src/water.js) og [skygger](src/fish.js) støtter opptil fem fisker. [Effekter](src/fishing-effects.js) og [snellelyd](src/sound.js) følger kampen.
- [Fangstvisningen](src/landing-fish.js) bruker vandrerens ledd og de eksisterende Blender-modellene med samme centimeterskala for alle arter. [Spillet](src/game.js) og [fiskevinduet](src/index.html) støtter lokking med knapp eller R. Ingen endring av lagring, arts-ID-er, fiskesalg eller topplister. Kun landet fangst registreres.
- 246 automatiske tester utenom berøringspakken, fem relevante [berøringstester](tests/touch.test.mjs) og seks nettkontroller besto. [Fisketestene](tests/shoal.test.mjs) dekker blant annet 560 kast, strøm, artsvalg, hopp og modellmål. Testet i nettleser ved Skjækerfossen fra kast til fangst, nytt kast og avslutning. Visuelle prøver i liggende mobilformat fra 568 × 280 til 844 × 390. Ingen kjente feil fra testene. Ingen fysisk mobiltest. Startfilen er 399 782 byte.

### Kortere startvindu i 0.55.4

- I [startvinduet](src/index.html) står «Start spillet» og «Hent reise» rett under kallenavnfeltet. Feilmeldinger vises ved behov. [Topplistevalget](README.md#fiskehandel-gullsmed-og-topplister) og lagringen er uendret.
- Seks [nettkontroller](tests/web-check.mjs), ti [markeds- og profiltester](tests/market.test.mjs) og [oppstartstesten med reisekode](tests/touch.test.mjs) besto. Sjekket startvinduet i nettleser ved 568 × 280 og 900 × 450. Ingen kjente avvik. Fysisk mobil er ikke testet.

### Topplister ved spillstart i 0.55.3

- [Startvinduet](src/index.html) viser en bryter nederst under «Start spillet» og «Hent reise». [Topplistene](src/rankings.js) slår på deling for nye nettspillere. Spilleren kan velge det bort før kallenavnet bekreftes. Se [spillveiledningen](README.md#fiskehandel-gullsmed-og-topplister) og [spillplanen](SPILLPLAN.md).
- [Spillet](src/game.js) skiller nye spillere fra eldre reiser uten profil. For slike reiser er deling fortsatt slått av. Eksisterende profiler beholder valget i `paused`. Lagringsformatet er uendret. Den lokale spillfilen skjuler bryteren.
- [Nettbygget](web-build.mjs) fjerner også innrykk foran HTML-attributter. Startfilen er 399 293 byte, tett på testgrensen på 400 000 byte.
- 241 tester utenom berøringspakken, fire utvalgte [berøringstester](tests/touch.test.mjs) og seks [nettkontroller](tests/web-check.mjs) besto. [Profiltestene](tests/market.test.mjs) dekker deling, avmelding og omlasting. Kontrollert i nettleser med isolert startvindu i 568 × 280 og 900 × 450. Ingen kjente avvik, fysisk mobil er ikke testet.

### Tømmersalg i 0.55.2

- [Per Steinar på Stiklestad](OPPDRAG.md#tømmer-til-vikingbyen) har fått en skyveknapp i `src/index.html` og `src/local-jobs.js`. Den starter på ett tre og viser restlager, mynter og frø før bekreftelse. Ved ett tre holder det å bekrefte direkte. `src/errands.js` skjuler salgsvalget i andre samtaler.
- Samme lagringsformat og pris som før. Først når spilleren bekrefter, går valget til `tradeWood`. «Senere» beholder alt tømmeret. Se også [spillveiledningen](README.md).
- 239 tester uten berøringssuiten, fem utvalgte berøringstester og fem kontroller av nettbygget besto. I Chrome fungerte dra- og piltastvalg, og salg av ni av tolv trær lot tre stå igjen. Vinduet fikk plass ved 667 × 320 og 1100 × 640. Kontrollert med nettlesermål og tilgjengelighetstreet. Skjermbildefangst fikk tidsavbrudd. Fysisk telefon er ikke prøvd.

### Gaveåpning i 0.55.1

- [Gaveknappen](README.md#jul-og-automatisk-oppdatering-i-0550) skjuler innholdet til pakken åpnes. I `src/church-christmas.js` følger stjerneglimt og konfetti lokket. `src/collection.js` lagrer belønningen med en gang. Et eventuelt kollektvalg venter i 1,28 sekunder. Lagringsformatet og sammenslåingen av `presents` er uendret.
- [Pakkelyden](LYD.md) kommer fra `lyd/kilder/parcel.mp3` via `lyd/bygg.py`, `src/lyd.json` og `src/sound.js`. Effekten følger spillets lydbryter.
- 238 tester uten berøringssuiten, 5 utvalgte berøringstester og 5 kontroller av nettbygget besto. Kontrollerte gaveknappen, partiklene og kollektvalget i Chrome ved Levanger kirke og lyttet til klippet fra lydbanken. Ingen kjente avvik. Fysisk telefon er ikke prøvd.

### Jul og automatisk oppdatering i 0.55.0

- [Juletrær og gaver](README.md#jul-og-automatisk-oppdatering-i-0550) står ved 14 kirker og kapeller og ved Logtun til 1. januar 2027 kl. 00.00 norsk tid. Se `src/christmas.js`, `src/church-christmas.js`, `src/art.js`, `src/game.js` og `src/planting.js`. [Melodien](LYD.md) i `src/carol.js` har roligere tempo og rettet tone på «så», også for egne trær.
- `src/collection.js` beregner 10 mynter per åpnet pakke fra `presents`. Bevar kirke-ID-ene etter nyttår. `src/merge-journey.js` slår sammen unike ID-er ved synkronisering. Eldre lagringer starter uten åpnede gaver. Ingen endring i skylagringens tjeneste.
- `src/auto-update.js` leser versjonen fra nettmanifestet ved oppstart og retur. `src/game.js` venter på en trygg pause og `src/journey-save.js` bekrefter lokal lagring før bytte. Hold `package.json` og `src/index.html` i takt. `web-build.mjs` sjekker versjonen og `build.mjs` utelater oppdateringen i lokalfilen.
- 238 tester uten berøringssuiten, 10 utvalgte berøringstester og 5 kontroller av nettbygget besto. Prøvde gaveåpning, bevaring av mynter og simulert versjonsbytte ved retur og etter inaktivitet i Chrome. Hjemskjerm på fysisk iPhone er ikke prøvd. Spillere med en eldre versjon åpen må laste inn 0.55.0 én gang.

### Spillstatistikk og kallenavn i 0.54.0

- [Spillerveiledningen](README.md#spillstatistikk-i-0540) og [spillplanen](SPILLPLAN.md) beskriver oppstarten. I [startvinduet](src/index.html) kan man hente en reise før man velger kallenavn. [Navnevalget](src/rankings.js) krever 3–16 tegn og teller ikke mellomrom mot minimum. Eldre korte navn godtas ved innlesing, så spilleren kan beholde profilnøkkelen og velge nytt navn. Offentlig deling er frivillig. Solgunns første mynt i [samlingen](src/collection.js) spør ikke på nytt.
- [Spillet](src/game.js) og [aktivitetsmålingen](src/activity.js) teller fra første aktivitet i nettspillet. De sender summer hvert minutt, ved åpning av Admin og når spillet skjules. [Oppdragslisten](src/activity-data.js) bruker én bit per fullført oppdrag. Legg nye oppdrag sist for å bevare rekkefølgen. [Admin](src/trials.js) viser [statistikk](src/activity-report.js) via [samme økt som topplistene](src/score-store.js).
- Lagring v1 beholder profil og fremdrift. En ny ID i `kirkereisen.statistikk.v1` følger med som valgfri `activityId` i [reisepunktet](src/checkpoint.js). Se [gjenoppretting](src/journey-save.js) og [sammenslåing](src/merge-journey.js). Eldre profiler og eldre navnløse skyreiser får en stabil ID også ved samtidig oppgradering på to enheter. Navneendringer og valg om deling endrer ikke ID-en.
- Publiser [Worker](cloud/worker.mjs) med [ACTIVITY](cloud/wrangler.jsonc) før nettspillet. [Statistikk](cloud/activity.mjs) bruker 16 separate R2-objekter under `activity/v1/` med betinget skriving. De lagrer en hash per identitet, tidsdata, ja/nei for navn og kirkene, oppdragsstatus og de tre siste økttellerne. [Admin](cloud/admin.mjs) returnerer kun summer til en gyldig Admin-økt. Tjenesten trenger ingen tilgang til innholdet i de krypterte reisene.
- [Statistikk](tests/activity.test.mjs), [navn](tests/market.test.mjs), [reisekoder](tests/travel.test.mjs) og [mobilstyring](tests/touch.test.mjs) er testet. Etter første kjøring ble testmiljøet for navnevalg rettet og øksa gjort tilgjengelig ved siden av «Start løp» for plantede trær ved startporten. Alle tre tidligere feil og tre tilstøtende tester besto ved ny kjøring. 230 øvrige tester besto. Chrome mot lokal Worker-kopi viste én spiller med privat navn. Fysisk mobil er ikke prøvd.
- Målingen starter med denne versjonen. «Uten navn» blir normalt null. Rene sidevisninger, prøver og tid før oppgraderingen teller ikke. En spiller med uavhengige lokale reiser kan telles flere ganger. En økt helt uten nett kan mangle.

### Løpsstart i 0.53.1

- Når spilleren stopper ved en port, viser [spillet](src/game.js) «Start løp» med ruteflagg og mål i den vanlige [handlingsknappen](src/actions.js) over hodet. [Løpsportene](src/race.js) tones ned hvis de kommer i veien for kameraet. Klokka og «Avbryt» er fortsatt under kompasset i [spillvinduet](src/index.html). Se [spillerveiledningen](README.md#løp-og-turmål-i-0530).
- Lagringer, tidtaking og topplister er uendret. Fem byggkontroller, 223 tester utenom berøringspakken og tre utvalgte [berøringstester](tests/touch.test.mjs) besto. [Løpstestene](tests/runs.test.mjs) sjekker riktig mål og fri sikt ved alle ti porter. Start med trykk og E er kontrollert i nettleser ved Stiklestad og Stokkvola, med skjermstørrelser fra 640 × 320 til 1120 × 620. Fysisk mobiltest av 0.53.1 gjenstår.

### Løp og Frosta i 0.53.0

- [Spillerveiledningen](README.md#løp-og-turmål-i-0530) beskriver fem toveis løp. [Løypene og tidtakingen](src/runs.js) bruker samme felt for begge retninger. [Portene](src/race.js) viser START og MÅL. Bare pil og luftavstand leder spilleren underveis. Tid i menyer teller. Hurtigreise er sperret, og et pågående forsøk avsluttes ved omlasting. [Spillet](src/game.js) og [kartet](src/atlas.js) skiller mellom aktivt mål og åpent kartkort. [Samlingen](src/collection.js) viser velkomst ved nytt besøk på en topp.
- Personlige tider i hundredeler lagres i `runs` i eksisterende `kirkereisen.samling.v1`. [Sammenslåing](src/merge-journey.js) tar korteste gyldige tid per løp. [Reisepunktet](src/checkpoint.js) husker valgt start. [Topplistene](src/rankings.js) følger fiskelistene og eksisterende frivillig deling. Gamle signerte resultater kan fortsatt leses. Behold rekkefølgen på de fem valgfrie tidsfeltene i signaturen og ta med [Site Data](src/site-data.json) ved publisering. Feilen med full saueflokk fra 0.49.2 er rettet begge steder. 56 sauer pluss diamantsauen gir 57.
- [Kartnotatet](KART.md#0530--tinghaugen-og-vestenden-av-frosta) har kildebilder, plassering og vei. Se [Tinghaugen](src/tinghaugen.js), [Frosta](src/frosta.js), [terreng og fjellhylle](src/world.js), [vegetasjon](src/art.js), [byggegrenser](src/planting.js) og [handlingsikoner](src/actions.js). Den eksisterende gullsauen er beholdt. Tinghaugen gir ingen ekstra oppføring i besøkstelleren.
- [Mobil og skygger](YTELSE.md#mobil-og-skygger-i-0530) forklarer standarden i [innstillingene](src/settings.js) og normalene i [terrenget](src/terrain.js). [Grensesnittet](src/index.html) viser klokka og løpslistene. [Nettbygget](web-build.mjs) komprimerer mellomrom i CSS for å holde startfilen under 400 000 byte.
- Tester omfatter [løp](tests/runs.test.mjs), [terreng og passasje](tests/routes.test.mjs), [grafikk](tests/graphics.test.mjs), [historiske og nye resultater](tests/market.test.mjs), [reise](tests/travel.test.mjs), [funn](tests/activities.test.mjs) og [styrespak](tests/touch.test.mjs). Kontrollert i mobilformat i nettleser ved alle ti linjer og på Tinghaugen. Styrespaktesten løper Stiklestad–Okkenhaug og går fra Tinghaugen til gullsauen i en egen test. Fysisk mobiltest av 0.53.0 gjenstår. Testresultater er holdt utenfor den offentlige topplisten.

Teststatus for 0.53.0 er 49 beståtte berøringstester og 222 beståtte øvrige tester etter ny kjøring av sistnevnte gruppe. Første kjøring fanget opp endret avstand til mynten vest på Frosta. De fem byggkontrollene og fem målrettede berøringstester besto også etter siste justering.

### Synkronisert bildevisning i 0.52.2

- [Menyen](src/index.html) tilbyr synkronisering på berøringsskjermer. [Innstillinger](src/settings.js) lagrer `sync` i `kirkereisen.innstillinger.v1` bare ved et aktivt valg. [Spillet](src/game.js) leser det før WebGL starter. Uten valg fortsetter tidligere standard på alle modeller. Reise, skylagring og grafikkprofil er uendret. Se [brukerveiledningen](README.md#synkronisert-bildevisning-på-mobil).
- På Samsung S22 frøs bildet i 0.52.1 med vanlig adresse, mens [testlenken](https://reise.kirkepass.no/?fps=1&sync=1) virket også med Høy kvalitet. «Behold» gjør dette til nettleserens standard. Ingen modellgjenkjenning. FPS alene viser ikke om nye bilder faktisk når skjermen.
- Fem byggkontroller, 215 tester utenfor berøringspakken og fem utvalgte [berøringstester](tests/touch.test.mjs) besto. Se også [grafikktestene](tests/graphics.test.mjs). Kontrollert i 780 × 360 med simulert berøring, inkludert «Behold», omstart, av og på med Høy kvalitet. Ingen fysisk mobiltest av 0.52.2 ennå.

### Bildeflyt i 0.52.1

- [Nettstarten](src/web-start.js) viser F3-panelet ved `?fps=1`. Med `?fps=1&sync=1` ber [spillet](src/game.js) om `desynchronized: false` ved oppstart også på berøringsskjerm. Å åpne lenken alene endrer ingen lagrede valg.
- Åpner du [HTML-malen](src/index.html) som lokal fil, sender den deg videre til [det ferdige spillet](dist/Spill.html). Kjør `npm run build` først i en ny kopi av repoet. [Byggeverktøyet](web-build.mjs) tar ut videresendingen i alle ferdige bygg, også [FPS-testen](tests/fps.mjs). [Byggkontrollen](tests/web-check.mjs) dekker dette.
- [Spillet](src/game.js) venter på [shaderne](src/shaders.js) og [ikonene](src/actions.js) før første bilde. [Samlingen](src/collection.js), [gruva](src/gruve.js) og [fossen](src/skjaeker.js) bidrar med modeller som ellers mangler ved oppstart. Begge skyggetilstander er med. [Grafikkstyringen](src/graphics.js) gjenbruker skyggekartet i ett bilde ved høy takt og beholder full takt ved 30 bilder/s.
- [Innstillinger](src/settings.js) leser eksisterende grafikkvalg før WebGL starter. [Spillveiledningen](README.md#bildeflyt-i-0521) forklarer automatikk, kantutjevning ved neste start og F3. Ingen endring i lagringsformat, funn, tilfeldige plasseringer eller indekser for trær, steiner og plen.
- [Landskap](src/art.js), [Stiklestad](src/stiklestad.js) og [kamerasikt](src/occlusion.js) holder fjerne, faste grupper utenfor scenen. Kontroller rotens tilknytning til scenen ved uttoning. [Plenene](src/lawn.js) tegnes i fire fliser, med færre strå på avstand og delvise oppdateringer ved klipping.
- `npm test` besto alle 260 tester før mobiladressene ble lagt til. Etterpå besto alle fem byggkontroller i `npm run build`, 15 tester for [grafikk](tests/graphics.test.mjs) og [kamera](tests/camera.test.mjs) og tre [berøringstester](tests/touch.test.mjs) med begge mobiladressene. Se også [områdene](tests/activities.test.mjs). I det lokale nettbygget ble F3, profilvalg og omstart kontrollert i Chrome. Kjør `npm run fps -- --integrated` for å bygge [måleruten](tests/fps-route.js) med midlertidig lagring.
- På Radeon 860M holdt programtallet seg på 77. Kontrollbildene for dag, solnedgang og natt i Levanger var uendret. Oppstarten kan ta lengre tid. Med vanlig bildeklokke var medianen 33,3–33,4 ms. I siste kjøring kom det bare rundt ett bilde i sekundet ved Frosta og Vera. Se [målingene](YTELSE.md) for variasjon mellom kjøringer og gjenstående forsøk. Fysisk Android og iPhone gjenstår.

### Pilegrimene i 0.52.0

- [Spillveiledningen](README.md#ni-savnede-pilegrimer-i-0520) og [oppdragsbeskrivelsen](OPPDRAG.md#ni-savnede-pilegrimer) forklarer engangsoppdragene. I **Prøver → Lokale** finnes «Savnet pilegrim», «Ved Olskjelda» og «Siste pilegrim». [Åpne fjellprøven lokalt](dist/kontroll/Pilegrimer-52.html).
- [Pilegrimene](src/pilgrims.js) har faste indekser. Bevar rekkefølgen. [Følget](src/escort.js) går etter spillerens spor og bruker [gåmodellen](blender/folge.py) i `blender/folge.glb`. [Lokale oppdrag](src/local-jobs.js) viser dialogen. [Spillet](src/game.js) viser retning og gjenkjenner mål etter innlasting. [Plassering](src/daily-places.js) holder møteplassene ledige.
- [Samlingen](src/collection.js) lagrer `pilgrims.following` og `pilgrims.safe`. [Sammenslåing](src/merge-journey.js) tar med unike ID-er og lar ankomst overstyre påbegynt følge. Beløpet beregnes fra antall ankomster. Eldre reiser starter med tomme lister. Ingen nye dagsoppdrag. Einar ved bålet er fortsatt `jobs.pilgrim`.
- [Nettbygget](web-build.mjs) laster Three.js separat før spillstart for å holde hver fil under 1 MB. Bruk hele `dist/nett-filer.json` ved publisering. Den lokale HTML-filen er fortsatt selvstendig.
- [Terreng og ankomster](tests/activities.test.mjs), [reisekoder](tests/daily.test.mjs), [mobilflyt](tests/touch.test.mjs) og [nettstart](tests/web-check.mjs) dekker plasseringer, utbetalinger og sammenslåing. Testet på PC i Chrome og med simulerte berøringer. Ingen fysisk mobiltest. Hvem som står igjen ved kilden, lagres bare mens området er åpent. Ankomsten og betalingen er varige.

### Nesvatnet og plenklipping i 0.51.0

- [Prøv bursdagsjakten](dist/kontroll/Nesvatnet-51.html) eller finn Sabine og Gudlaug gjennom **Samling → Oppdrag**. [Lokale oppdrag](src/local-jobs.js) håndterer to figurer med samme samtale. [Blender-skriptet](blender/lokale.py) lager figurene, gavene og felles portrett i siste rute av `lokale.webp`. Ta med `lokale.glb`, portrettet, [oppdragsdata](src/oppdrag.json), [tekstene](src/oppdrag-tekst.json) og [dagsvariantene](src/daily-spots.json). [Områdenavnet](src/journey.js) er Nesvatnet.
- [Prøv plenen](dist/kontroll/Plen-51.html). [Styringen](src/game.js) bruker vanlig bevegelse med klipperen hele veien. [Plenen](src/lawn.js) starter jobben når klipperen treffer gresset. [Per](src/errands.js) og Bjørn gir 20 for funnet og 20 ved ferdig plen. Se [spillveiledningen](README.md#bursdagsjakt-og-plenklipping-i-0510) og [reglene for dagsoppdrag](OPPDRAG.md#dagsoppdrag).
- [Samlingen](src/collection.js) lagrer gavene i `jobs.birthday.found`. [Dagsoppdragene](src/daily.js) bevarer `firstFind` og samler datoene i `finds` uten duplikater ved sammenslåing. Eldre påbegynte klippejobber godskrives for funnet. Allerede utbetalte jobber beholder beløpet sitt.
- [Mobiltestene](tests/touch.test.mjs), [lokale oppdrag](tests/lokale.test.mjs), [lagring og lønn](tests/daily.test.mjs) og [terrengtestene](tests/activities.test.mjs) dekker blant annet alle 130 gaveplasseringer og begge utbetalingene. `npm.cmd test` besto 248 tester. `npm.cmd run build` besto tre nettkontroller. Førsterundene og alle tolv dagsvariantene ble simulert for de tre oppdragene. Prøvd i Chrome og simulert liggende mobilformat. Ingen fysisk mobiltest. Nettbygget ligger tett på filgrensene med 999 616 byte i spillfilen og 396 677 i startfilen.

### Fisketoppen og iPhone i 0.50.1

[Fisketoppen](src/rankings.js) og [visningen](src/index.html) bruker eksisterende rekorder. Åpne **Topplister → Fisk** og velg flere arter. Den beste fangsten per spiller teller, og like vekter deler plassering. Se [spillveiledningen](README.md#fisketoppen-i-0501) og [testene for topplister](tests/market.test.mjs). Ingen endring i lagring eller deling.

[Spillehjelpen](src/tutorial.js) beholder berøringstips på iPhone selv om nettleseren melder museklikk. [Mobiltesten](tests/touch.test.mjs) simulerer både første åpning og gjenåpning via innstillingene. Ikke prøvd på fysisk iPhone. Nettbygget består størrelseskontrollen med bare 56 byte igjen i spillfilen.

### Ved neste levering

- Oppdater «Start her» og legg et kort avsnitt om den nye versjonen øverst i historikken. Ta med hvilke filer som styrer endringen, hvordan den prøves og hva som skjer med eldre lagringer. Sammenlign versjonsnummeret med README.md, package.json og src/index.html.
- Kjør `npm.cmd test` og `npm.cmd run build` i prosjektmappen på Windows. Se [Modell og bygg](#modell-og-bygg) ved endringer i Blender. Prøv de berørte delene på PC og i liggende mobilformat.
- Ved [publisering](#publisering-fra-0241) på here.now skal samme testede versjon til [main på GitHub](https://github.com/Zneip/Kirkereisen/tree/main). Kontroller at versjonen på [reise.kirkepass.no](https://reise.kirkepass.no/) og filene som er publisert, stemmer med kildene. Hold nøkler, lagringer og genererte bygg utenfor Git.

## Spillehjelp og beskjeder i 0.50.0

- [Spillehjelpen](src/tutorial.js) tilpasser rådene til styring og enhet. [Spillet](src/game.js) tar pause mens dialogen i [startfilen](src/index.html) er åpen. Nettleseren husker valget i `kirkereisen.spillehjelp.v1`. Det følger ikke med reisekoden. Se [Spill først](README.md#spill-først) for å åpne hjelpen igjen.
- [Kartgeneratoren](kart/funn.mjs) flytter ti mynter og to sauer vekk fra [leteområdet i Levanger](KART.md#eknefrosta-og-levanger). De har samme indekser i lagringen. [Myntprøvene](src/trials.js) følger plasseringen av mynt 0. Valgfritt kallenavn ved første mynt vises i vanlig nettspill uten lagret profil.
- [Handlingsknappene](src/actions.js) gir plass til viktige beskjeder over hodet. Test **Bygg bru** uten trevirke ved en fiskeplass i liggende mobilformat. Bruprøven starter med nok trevirke, så [mobiltesten](tests/touch.test.mjs) starter på samme sted med tom sekk.
- Kjør `npm.cmd test` og `npm.cmd run build`. [Karttestene](tests/activities.test.mjs) dekker alle variantene av Gudruns leteområde. [Figurtestene](tests/explorer.test.mjs) sjekker plasseringen av meldinger. [Nettbygget](web-build.mjs) fjerner innrykk i HTML for å holde startfilen liten.

## Admin og felles topplister i 0.49.2

Åpne kirkesymbolet nederst til venstre i nettspillet, tast den sekssifrede koden og velg **Topplister**. Søk etter navn og sammenlign kort ID og poeng før du bekrefter **Fjern**. **Fjernet → Gjenopprett** angrer. Alle ser endringen ved neste oppdatering av listene. Også nye resultater fra samme profil skjules. Lagrede reiser og den offentlige resultathistorikken beholdes.

- [Prøvemenyen](src/trials.js) har 55 prøvevalg. Lokale bygg åpner prøvene uten nett og har ingen adminfane. I nettspillet glemmer menyen adminøkten ved lukking. Prøvespill er midlertidig.
- [Adminpanelet](src/rank-admin.js) trenger ingen nøkkelfil. [Cloudflare Worker](cloud/admin.mjs) kontrollerer koden og signerer endringer på `/admin`. Økten varer i høyst 15 minutter. Grensene for feilforsøk håndheves på serveren. Kun økthasher, utløp og tidspunkt for feilforsøk ligger i R2-objektet `admin/access-v1`. Reisekodene bruker fortsatt `/v1`.
- Hold Worker-hemmelighetene `ADMIN_PIN`, `ADMIN_SIGNING_KEY` og `CODE_KEY` utenfor Git, spillbygg og dokumentasjon. Behold også den tidligere offentlige nøkkelen i [score-store.js](src/score-store.js) når nøkler byttes. Ellers kan gamle fjerninger miste virkning. [Signaturformatet](src/moderation-protocol.js) er felles for klient og server.
- Kjør `node --test tests/moderation.test.mjs tests/travel.test.mjs`. Testene bruker egne nøkler og spillere. Kontroller to like kallenavn, nye poeng etter fjerning og gjenoppretting fra en annen klient.

## Juletre, Levanger og Vinne i 0.49.1

**Lokale → Så trefrø** gir en prøvesekk. Velg juletre og sjekk at lys, stjerne og treslag består etter omlasting av en vanlig reise. [Spilledåsen](src/carol.js) følger det nærmeste juletreet. [Lydmotoren](src/sound.js) spiller én melodi selv ved flere trær. Prøv å gå bort og hogge treet. Testene ligger i [sound.test.mjs](tests/sound.test.mjs) og [touch.test.mjs](tests/touch.test.mjs).

I Levanger krysser elva hovedgata mellom fiskehandelen og krysset ved blomsterbutikken. Sjekk at rekkverkene holder alle fire veier åpne. Ved «Sul 28» tilpasser [landskapet](src/art.js) åkerkanten etter at veien er lagt inn. Kontroller både jord og korn. De tolv opprinnelige lokale oppdragene ligger fra denne versjonen i [oppdrag.json](src/oppdrag.json). [jobs.js](src/jobs.js) legger til Einar og kobler oppdragene til portrettene.

## Jämtlandsvegen, Einar og elvene i 0.49.0

[Jämtlandsvegen](src/jamtland.json) går fra Vinne via Sul og Sandvika til svenskegrensa. [Sul](src/sul.js) definerer avstikkeren til Olskjelda, bautaen, Einar og bålet. [De 50 nye myntene](kart/sul-coins.json) bruker indeks 450–499. Gullsauen ved grensa har indeks 55. Prøv **På tur → Svenskegrensa** og **Lokale → Einar**.

Prøven hos Einar starter med nok ved og fisk. [Bålet](src/camp.js) bruker tre stokker ved opptenning. Snu fisken i det grønne feltet og ta den av ved neste treff. Først da trekkes én fisk fra kurven. Servering gir 20 mynter og første gang også pilegrimsmerket. Kontroller `campLogs`, fiskekurven og utbetalingen ved [sammenslåing](src/merge-journey.js). [Pilegrimen](blender/pilegrim.py) bygges via [lokale.py](blender/lokale.py).

[Elveløpene](kart/elvelop.json) går nedstrøms. Kjør [kartoppskriften](KART.md#bygg-kartet-på-nytt) i rekkefølge, særlig `kart/vann.py` før `kart/elver.py`. Behold det opprinnelige vannlaget for gamle treplasseringer. Kontroller Grønningselva, utløpene ved Tverråsjøan, navnet Skardstjønna og gangbrua ved Hovatnet. Kjør `node --test tests/routes.test.mjs tests/activities.test.mjs tests/water.test.mjs` etter endringer.

## Hyttetun, planting og Stiklestad i 0.48.0–0.48.2

- **0.48.0.** [Trevalget](src/planting.js) bruker rekkefølgen i [timber.js](src/timber.js). `grove.plots` lagrer `[x, z, tidspunkt, treslag]`. Eldre rader uten treslag betyr gran. Vekst tar 120 sekunder. Gran, furu, bjørk og rogn kom først, juletre ble lagt sist i 0.49.1.
- **0.48.0.** [Hytta](src/home.js) har seks tilvalg. [home-data.js](src/home-data.js) definerer prisene og `cabin.extras`. En frittstående gjenstand lagres som `[x, z, dreining]` på tunet og som `true` når den er pakket. Terrassen følger hytta. Ved flytting kan du plassere kjøpt tilbehør gratis. Robåten kommer tilbake med brygga. Fra 0.49.0 forklares dette ved flytting.
- **0.48.1.** [Plassering](src/yard-placement.js) bruker eget nordvendt kamera. Test trykk, dra, piltaster, 45 graders rotasjon og avbrudd. [Stiklestadmonumentet](src/stiklestad.js) står til høyre og litt bak kirka sett fra veien. **På tur → Stiklestad 2030** åpner prøven. Bekreft at jubileumsteksten kan åpnes med trykk og **E**.
- **0.48.2.** [Hyttetomten](src/home-site.js) og [tilbehøret](src/yard-sites.js) tillater større høydeforskjeller. Sjekk trapp, grunnmur, stolper, fri adkomst og at brygga når åpent vann. Bruk **Lokale → Hyttetun** og `node --test tests/home.test.mjs tests/touch.test.mjs`.

## Okkenhaug, Leksdalsvatnet og Kåre i 0.47.0–0.47.1

**0.47.0.** [Veiene](src/tomtvatnet.js) forbinder Mule og Markabygd med Okkenhaug. [Myntene](kart/tomtvatnet-coins.json) har indeks 400–449, først ti fra Mule og så førti fra Markabygd. [Kartgeneratoren](kart/generer.py) åpner land rundt nordenden av Leksdalsvatnet. Gå fra bredd til bredd uten å bygge bru. Kontroller også veiviserne i [signs.js](src/signs.js).

**0.47.1.** Kåre ved Norske Skog ber om hjelp med Papirmaskin 1 og sammenligner den med PM2. Kontroller begge replikkene under **Lokale → Kåre**. Teksten ligger nå i [oppdrag.json](src/oppdrag.json).

## Dagsoppdrag i 0.46.0

[Dagsoppdrag](src/daily.js) følger kalenderen i `Europe/Oslo`. Det er utbetalingsdagen som teller. En fullført runde gir 20 mynter. De 14 opprinnelige oppdragene ble 15 med Einar i 0.49.0, opptil 300 mynter per dag. [De ni leteoppdragene](src/daily-places.js) har [tolv sett med plasseringer hver](src/daily-spots.json).

Prøv **Oppdrag → Dagsoppdrag** og åpne **Samling → Oppdrag**. **Utsett** legger framdriften i `run.held`. **Gi opp** nullstiller den aktive runden og beholder tidligere lønn. Ved synkronisering teller en utbetaling én gang per oppdrags-ID og dato. Sjekk døgnskifte, utsatt oppdrag og to enheter med `node --test tests/daily.test.mjs tests/travel.test.mjs`. [Spillerveiledningen](OPPDRAG.md#dagsoppdrag) forklarer valgene.

## Stokkvola og lysninger i 0.45.1–0.45.3

- **0.45.1.** Etter besøket på Stokkvola kan spilleren åpne kikkerten ved varden med handlingssymbolet eller **E**. Første besøk på hver topp gir 10 mynter. Alle ti gir gullmedalje og 100 ekstra mynter, totalt 200.
- **0.45.2.** [Kikkerten](src/telescope.js) lar spilleren sette kurs mot valgt topp. **Lukk** beholder forrige mål. Kompass og retningsviser står øverst til venstre, kirkeknappen nederst til venstre.
- **0.45.3.** [Lysningene](src/landmarks.js) holder trekroner unna alle ti vardene. `loadGrove` utelater gamle plantinger i lysningene slik at spilleren får frøene tilbake. Test med **Funn → Ti på topp** og [aktivitetstestene](tests/activities.test.mjs).

## Ti på topp i 0.45.0

[Stedene](src/landmarks.js) deler koordinater med kart, kikkert, veiviser og kollisjoner. [Blender-skriptet](blender/landemerker.py) lager ti modeller. Sjekk register og grensemerke, og at kikkertens knapper også virker i liggende mobilformat. [Prøven på Stokkvola](dist/kontroll/Ti-pa-topp-45.html) starter med ni besøk.

[Trimboka](src/summits.js) bruker unike ID-er i `bag.summits`. Første dato i `bag.summitDates` beholdes ved sammenslåing. Beløp og medalje beregnes av listen. Bare eldre lagringer uten feltet for toppbesøk kan få topp godskrevet ut fra sauen. [Kikkerten](src/telescope.js) lager et stilisert panorama av høyderasteret når den åpnes. Pilene viser retningen til målet også om en annen ås er i veien.

## Spillerhytte og døgnrytme i 0.44.0

[Byggeprøven](dist/kontroll/Hytte-44.html) starter med 15 tømmer og solnedgang. [Nattprøven](dist/kontroll/Hyttenatt-44.html) starter med Solgløtt ferdig bygd. Begge finnes under **Lokale** i prøvemenyen.

[Hyttevalgene](src/home.js) styrer [modellene](src/home-model.js) og [tomtekontrollen](src/home-site.js). Lagringen har ett felt `bag.cabin` med plassering, dreining, modell, navn og antall flyttinger. [Tømmerregnskapet](src/timber.js) bruker [prisene](src/home-data.js) for bygging og flytting. Behold listen over felte trær. Ved sammenslåing vinner hytta med flest flyttinger, deretter den lokale ved likt antall.

[Døgnrytmen](src/daylight.js) styrer sol, måne, dis, vannfarge og lys. `point.daytime` angir hele sekunder i syklusen fra 0 til 1199. Klokka går under ferdsel og fiske. Den stopper når spilleren åpner kartet, setter spillet på pause eller forlater fanen. Gamle reiser starter om morgenen. [Testene](tests/home.test.mjs) dekker tidsgrenser, økonomi, tomter og sammenslåing. [Spilltesten](tests/touch.test.mjs) bygger, hviler, reiser hjem, flytter og laster reisen igjen.

## Båtlån og utvidet sørbredd i 0.43.0

Terrengtype 6 i [kartgeneratoren](kart/generer.py) åpner land på sørbredden. [Skogsgeneratoren](src/art.js) beholder den gamle grensen under første passering for å bevare tre-ID-ene i lagrede reiser. De nye granene kommer etterpå. [Hyttas plassering](src/cabins.js) gir fri passasje også langs vestveggen.

[Robåten](src/rowboat.js) ligger ved vestenden under letingen. `paid` gir adgang til gjentatte lån. Posisjonen i lagringen skiller et besøk på land fra en pågående rotur. Fiske fra båten bruker vanlige regler for fangst og rekorder. [Prøv lånet direkte](dist/kontroll/Baatlaan-43.html) eller velg **Lokale → Lån båten** i prøvemenyen.

## Fjellhytter og Hovatnet i 0.42.0

[Fjellmodellene](blender/fjell.py) eksporteres sammen med [de lokale figurene](blender/lokale.py). [Hyttene](src/cabins.js) har felles plassering for visning, kollisjon og planting. Kartbildet gir en omtrentlig posisjon for hytta ved Hovatnet. Plasseringen gir rom til å gå foran verandaen.

[Robåten](src/rowboat.js) bruker `jobs.dagpetter`. Under `active` teller `emptied` hele bøtter. `found` betyr tørr båt. Spillerens posisjon på land eller i vannet avgjør om spilleren sitter ved årene. `finished` betyr fortøyd ved hytta og `paid` betyr at Dag Petter har betalt. Hold båtens leteposisjon utenfor kart og veiviser.

Kjør `npm run build` og åpne [prøven ved hytta](dist/kontroll/Hovatnet-43.html). [Berøringstesten](tests/touch.test.mjs) dekker gåturen, øsingen, roturen, gjenopptak på vannet og levering.

## Ytterøy, Frosta og topplister i 0.41.0

[Øyveiene](src/ytteroy.js) er egne ruter etter de 14 opprinnelige. Terreng, veikart og ferdsel bruker samme geometri. Den opprinnelige skogen sås mot det gamle veinettet før lokale trær som står i veien skjules. [Funn](kart/funn.mjs) beholder gamle ID-er og legger til [50 veimynter](kart/ytteroy-coins.json) som nummer 350–399. Sau 54 er en gullsau på Frosta. Diamantsauen lagres fortsatt som eget flagg. Topplisten tillater nå 56 sauer.

[Prøvemenyen](src/rank-admin.js) administrerer aktive og fjernede spillere i nettutgaven. [Signerte endringer](src/score-store.js) lagres i en egen samling `moderation` i here.now Site Data. Bruk alltid nyeste gyldige revisjon per offentlig spiller-ID når du lager topplister. Historikken i `scores` forblir offentlig. Et fjernet resultat er derfor ingen sletting av persondata.

Se [Admin og felles topplister](#admin-og-felles-topplister-i-0492) for dagens løsning.

## Veivisere i 0.40.5

`src/signs.js` har 15 veivisere med 43 faste skiltarmer, en rett-fram-tavle ved Vuku og 70 steds- og avstandsskilt. Hver arm i `junctions` angir reisemål, vei, punktnummer og fortegnet avstand langs veien. Skiltet peker fra stolpen til et punkt på riktig utgående vei. Forside, bakside og fysisk spiss skal peke mot samme punkt uansett hvor spilleren og kameraet befinner seg.

Kjør `node --test tests/routes.test.mjs` etter endringer. Kontroller også veiarmene fra flere vinkler i spillkameraet. Ved Alstadhaug går Ekne-veien via Skogn, og ved Levanger kirke går Ytterøy-ruten først vest og så nordover til kaia. Hold `clearings` og plantepasset uendret for å bevare ID-ene i gamle lagringer.

## Kartvalg i 0.40.2

`popupPosition` i `src/atlas.js` måler plassen rundt merket i kartets koordinater. Valgene ligger i `#mapFrame`, utenfor området som tolker kartbevegelser. På mobil deler tegnforklaringen plass med fanene. Under 341 piksler høyde ligger valgene på én rad for å holde det valgte merket synlig. Kontroller med `node --test tests/atlas.test.mjs` og mobiltestene i `tests/touch.test.mjs`. Prøv også en besøkt kirke ved 568 × 320 og et eget kartpunkt ved 844 × 390.

## Ricky i 0.40.1

Velg **Lokale → Ricky på sporet**. Gå rett fram mot Markabygda til Ricky bjeffer og pilen forsvinner. Stopp, følg snuten mot åkeren og hent kjeksen. Prøv også en brå sving og en smal passasje. Vri kameraet mens spilleren står stille. Ricky skal beholde plassen sin.

I `src/ricky.js` velger Ricky side ut fra gangretningen, kameraet og ledig plass. Bevegelsen styrer travet. Hodet følger lukten mens han løper, og kroppen vender mot kjeksen når han stanser. Pilen og bjeffet bruker samme avstandsgrense. Kjør `node --test --test-name-pattern="Ricky" tests/lokale.test.mjs tests/activities.test.mjs` og `node --test tests/sound.test.mjs`.

## Lagringskonflikter og reisebok i 0.40.0

`src/guide.js` flytter den felles faneraden mellom kartet, samlingen og topplistene. Kart og besøk deler fortsatt et dialogvindu. Når det lukkes, frigjøres alle aktive berøringer som før.

`src/merge-journey.js` kombinerer normaliserte kopier. Samme funn-ID teller én gang. Salg av gull går foran usolgt gull fra samme stein. Jobbstatus, delmål, oppdagelser og fiskerekorder kombineres. Uten kvitterings-ID brukes største samlede salgsvekt med tilhørende kurv, største antall solgte trær og gavehistorikken med høyest beløp. Bruer og plantinger begrenses av tilgjengelige ressurser. Reisens lokale posisjon, kamera og mål beholdes ved sammenslåing.

`src/travel-store.js` knytter hvert valg til revisjonen spilleren så. Endres den før lagring, må spilleren se resultatet og bekrefte igjen. Valg av skyen leser siste versjon uten å skrive. Før bytte lagres forrige lokale reise med samme mekanisme som ved vanlig henting. Ingen endring i Worker eller format. Kjør `node --test tests/travel.test.mjs` med lokale testreiser. Bruk aldri en ekte spillers kode for å teste skriving.

## Styrespaken i 0.39.2

I `src/game.js` håndterer vinduet `pointerup` og `pointercancel` før knappene på skjermen. Bare bevegelsesfingerens ID skal stoppe spaken. Spillet fanger også opp `lostpointercapture`, tap av bekreftet pekerfangst og siste finger som forlater skjermen. En ny primærberøring kan overta hvis den forrige ble avbrutt uten beskjed. Unngå tidsavbrudd ved stillestående berøring. Spilleren kan holde stø kurs lenge.

Kjør `node --test --test-name-pattern="Styrespaken|Tapt berøring" tests/touch.test.mjs`. På telefon kan du prøve å løfte kamerafingeren først, deretter styrefingeren, og bytte rekkefølge. Sjekk at spaken forsvinner og at neste trykk starter der du setter fingeren.

## Tømmer og hundekjeks i 0.39

Se [Lokale oppdrag](OPPDRAG.md) for modellreferanser og Blender-eksport. `src/stiklestad.js` plasserer hus, tømmerstabler og stier. Bevar fargene fra Blender og den opprinnelige rekkefølgen på tilfeldige plasseringer i `src/art.js`. Sau med indeks 6 er flyttet fra kultursenterets tomt til utkanten av landsbyen med samme lagrings-ID.

`src/timber.js` regner ut frø og tømmer. Solgte stokker gir mynter og frø. Hver plante bruker ett frø. Ved hogst blir treet borte og gir én stokk. `src/planting.js` følger terrenget, sjekker plassen og viser bare trær i nærheten. Lagret plantetid er i sekunder siden 1970. Verken klokke eller visuell vekst trenger periodiske skrivinger.

Sunniva bruker `jobs.sunniva.found` og samme engangsbetaling som de andre lokale oppdragene. Behold rekkefølgen på kjeksene. Per Steinar er fast kjøper og kan brukes om igjen uten å utløse oppdragslønn. Sjekk de fire nye valgene under **Lokale** ved endringer.

## Kirkeinngangene i 0.38

Hold samtaleområdet til hver kirketjener utenfor kirkens besøksområde og på siden av ruta fra hurtigreisepunktet. Kontroller også utsikten fra prøvemenyen. De lokale personene og gjemmestedene ligger i `src/oppdrag.json`. `src/jobs.js` kobler dem til pilegrimen og tømmerhandelen. Per ved kapellet har eget område i `src/errand-sites.js`. Prøvene følger plasseringene i `src/trials.js`.

Gå fra kapellet til Per mens navnet fortsatt står på skjermen. Navnet skal bli stående midt over spilleren. Samtaleknappen velger motsatt side av kirketjeneren og går tilbake til midten når navnet forsvinner. Se `src/pop.js` og `src/actions.js`. Samtaleknappen skal virke hele tiden. Testen med Peter i `tests/touch.test.mjs` sjekker dette på vei ut fra Vuku kirke.

## Peters nøkler i 0.36

Velg **Lokale → Peter** i prøvemenyen. Spilleren finner nøklene til bua, sakristiet og kirka. Behold rekkefølgen i `items`, `models`, `labels` og `clues` ved endring av modellene. Lagrede verdier er indekser, og funn kan skje i valgfri rekkefølge. `blender/lokale.py` henter nøklene fra `blender/vukunokler.py`. Portrettarket er på fire kolonner og fire rader. Peter bruker rute 10, Sunniva 11, Per Steinar 12 og kirkenøkkelen 13. Se `portraitPosition` i `src/jobs.js` og bakgrunnsstørrelsen i `src/index.html`.

## Veien til Vera i 0.35

Velg **På tur** i prøvemenyen. Prøv **Skjækerfossen** og **Gruvegangen**. Sjekk utsikten i begge retninger, bytt til oversikt i gruva og se at utgangspila forsvinner ute. De 50 nye myntene i `kart/vera-coins.json` har ID 300–349. Behold rekkefølgen ved endringer. Kjør `node kart/funn.mjs` fra prosjektmappen og sammenlign med lagret versjon.

`src/verdalen.js` samler plasseringene. `src/skjaeker.js` tegner fossen, og `src/gruve.js` bygger gangen rundt en senket stripe av terrenget. Kameralag 1 viser interiøret når kameraet havner bak fjellet. Gruvas ti steiner bruker samme hakke, lagring og gullsmed som resten av spillet. For nye modeller, kjør `blender --background --factory-startup --python blender/gruve.py -- dist/blender` og kopier `dist/blender/gruve.glb` til `blender/gruve.glb` før bygging.

## Gull og kompass i 0.34.1

`gold` inneholder antall gullklumper per stein. `ore` er fortsatt listen over usolgte steiner. Bruk `oreTotal` til å telle klumpene. Først ved salg øker pengebeholdningen. Kompasset bruker koordinater i SVG med sentrum (40, 40). Bokstavene flyttes på en sirkel med radius 29,5, mens nåla og strekene roterer som én gruppe.

## Oppdrag i 0.34

[De lokale oppdragene](OPPDRAG.md) bruker egne portretter og modeller fra `blender/lokale.py`. Se der for byggerekkefølgen. Oppdragene ligger i `bag.jobs` i den vanlige lagringen. Behold rekkefølgen på funn, maskindeler og vaskeflekker ved oppdateringer. Prøv også rollene under **Lokale** ved 740 × 350. Sjekk at sikten er fri under klipping, at det går an å fullføre begge stiene og alle fire sider av bilen, og at valget om å gi bort penger først vises når takkeboksen lukkes.

## Første økt

1. Sjekk hva som finnes i mappen, inkludert eventuelle manuelt redigerte modeller. Inspiser installert Blender, Python og Node. Du kan spille lokalt uten konto eller nett. Reisekoder, felles topplister og admin krever nettutgaven.
2. Åpne det ferdige spillet om det finnes. Med Node tilgjengelig gir `node dev.mjs` en lokal HTTP-visning av den ferdige filen på [127.0.0.1](http://127.0.0.1:5173/). Serveren lytter kun på maskinen og betjener bare spillsiden. Stopp den med Ctrl+C før du bruker `npm run dev` på samme port.
3. Kjør den komplette arbeidsflyten fra denne mappen med `py -3 astra.py` i Windows eller `python3 astra.py` i macOS/Linux. Verifisert med Python 3.12, Node.js 24, npm og Blender 4.3.2 på Linux. Ved første bygg installeres npm-avhengigheter fra låsefilen hvis de mangler. Det krever nettilgang til npm.
4. Kontroller testresultatet og prøv spillet. Vis brukeren hva som faktisk ble endret med et skjermbilde. Prøv både Levanger, Frosta og Vera og kontroller overgangen fra by til åker og skog.

## Referanse for kameraføring

Bruk [Whisker Bay](https://play.blcnyy.dev/whisker-bay) som visuell referanse og sammenlign med prototypen i samme vindusstørrelse. Behold egen figur, egen verden og eget uttrykk.

- Brukerens skjermbilde viser en figur nær midten vannrett, med toppen av hodet omtrent 45 % og føttene omtrent 83 % ned i bildet. Man ser himmel, horisont og fasader over figuren. Dette er visuelle anslag for det ene utsnittet.
- Publisert klientkode og [kreditering](https://play.blcnyy.dev/assets/licenses.txt) viser Three.js r180 og WebGL 2. Perspektivkameraet bruker 53° vertikalt synsfelt i landskap og et bredere felt i portrett. Typisk startavstand er 4,88 av spillets egne enheter. Kameraet kan roteres, zoomes og sentreres. Det tar hensyn til hindringer og fart. Innstillingene omfatter valgfri automatisk følgefunksjon. Tallene kan ikke overføres direkte til en figur med andre proporsjoner.
- Klientkoden bruker et fast simuleringssteg på 1/120 sekund med interpolering, separat skyggeberegning for bevegelige og faste objekter, sammenslått geometri og automatisk justering av detaljnivå og gjengivelsesoppløsning. Dette er funn i koden, ikke målte bildefrekvenser. Det finnes også minikart, fotomodus og lokal lagring. Prioriter lesbar vei, god kameraføring og mobil ytelse før flere effekter.
- [Kameraet vårt](src/camera.js) starter med 54° synsfelt i landskap, avstand 5,05 og siktepunkt 1,62 spillenheter over bakken. Det har fri rotasjon, enkel hindringshåndtering og en separat oversikt. Bruk V for å sammenligne. Test hvordan spilleren ser kirken på avstand, når veggen er bak kameraet, ved svinger, på brygga og om bord. Kontroller om et tre skjuler figuren, om rotasjonen oppleves naturlig og om pila peker riktig ved 90° dreining. Sammenlign også smal telefonskjerm og bred skjerm. Lagre før- og etterbilder av egen prototype.

### Lokale avklaringer 16.12.2026

Spillet krever liggende format. Test en liten liggende mobilskjerm og et bredt skrivebord. Stående og kvadratiske vinduer skal vise snubeskjeden og stanse spillet. Sjekk dette ved oppstart, med kartet åpent og under overfarten. Når vinduet blir bredt igjen, skal ferja fortsette og tidligere tastetrykk og fingerdrag være avbrutt.

Dra mot høyre for å se mot høyre og mot venstre for å se mot venstre. Kontroller at pila fortsatt peker mot målet. [Kameratestene](tests/camera.test.mjs) sjekker begge retninger og at ulike pekere holdes atskilt.

[Berøringstesten](tests/touch.test.mjs) simulerer fingerbevegelser og rotasjon på turen fra Levanger via kapellet til Ytterøy og tilbake. Den bruker den virkelige spillverdenen med en simulert skjerm. Den kjøres med `npm test`. Prøv også på fysisk telefon for å vurdere betjening og ytelse.

På denne Windows-maskinen er hele byggeløpet prøvd med Blender 5.3.1, Python 3.12, Node.js 26 og npm 11. Om `py` mangler, kan `astra.py` kjøres med full sti til en lokal Python 3.

## Modell og bygg

[astra.py](astra.py) finner Blender i PATH eller vanlige installasjonsmapper for macOS og Windows. Miljøvariabelen `BLENDER` eller `--blender` kan peke på selve programfilen. Skriptet starter Blender i bakgrunnen med tom scene. Det bruker det innebygde Python-grensesnittet `bpy`. Ingen skrivebordsstyring eller Blender-utvidelse er nødvendig.

| Oppgave | Kommando med Python 3 som python |
|---|---|
| Generer modell, kjør testene og pakk spillet | `python astra.py` |
| Bare Blender, uten npm | `python astra.py --kun-modell` |
| Behold eksisterende GLB og test/bygg spillet | `python astra.py --behold-modell` |
| Bruk bestemt Blender-versjon | `python astra.py --blender "full sti til Blender-programfil"` |
| Reproduser JS-avhengigheter i ren kopi | `npm ci` |
| Kontinuerlig bygg under arbeid | `npm run dev`, deretter oppdater nettleseren |
| Kontroller spill og lag HTML | `npm test` og `npm run build` |

[Klokketårnet](blender/modell.py), [Levanger kirke](blender/levanger.py), [Verdalsøra kapell](blender/verdalsora.py), [de øvrige kirkebyggene](blender/kirker.py), [fiskene](blender/fisk.py), [mynten og sauen](blender/funn.py) og [spillfiguren med utstyr](blender/vandrer.py) bygges av navngitte deler. [KART.md](KART.md) har referansefoto og fremgangsmåte for kartbygg. Fargepaletten ligger øverst. Hver kjøring lager en ny nummerert Blender-fil i `dist/blender`. Ved endret eksport tas det kopi av forrige GLB i samme mappe før [spillmodellen](blender/klokketarn.glb) erstattes. En redigert Blender-fil leses ikke inn av generatoren. Bevar manuelle versjoner utenfor `dist`, eksporter valgt kopi til GLB og bruk `--behold-modell` ved bygg. Lag en egen kildefil per ny modell og behold originalene. Kjør modelloppskriften bare i en separat bakgrunnsprosess, siden den starter med en tom scene.

Sett opprinnelsespunkt midt i grunnflaten, Z opp og front mot negativ Y i Blender. Eksporter glTF 2.0 i én GLB med Y opp, enkle materialer, uten kamera, gulv og lys. Importer modellen i [game.js](src/game.js) og plasser den i [art.js](src/art.js). Følg den eksisterende tårnimporten. Levanger kirke er ca. 8,8 × 10,9 spillenheter og 14,8 høy. Øvrige mål har mindre grunnflater. Juster også kollisjon og funnavstand i [world.js](src/world.js) hvis silhuetten krever det.

## Teknisk oversikt

- [src/world.js](src/world.js) leser kartdata og beregner høyde, stier, kaier, vann og kollisjoner. X går østover og Z sørover. Behold eksisterende ID-er ved nye modeller.
- [src/roads.js](src/roads.js) graderer veinettet, avrunder knekkene og senker terrenget under veibanene. [src/terrain.js](src/terrain.js) tegner terreng og veier fra disse dataene. [src/journey.js](src/journey.js) har kartlaget og veiviseren til Vera. [src/atlas.js](src/atlas.js) håndterer kartvisning, berøringsbevegelser, valg av mål og besøkslisten. [kart/generer.py](kart/generer.py) oppdaterer begge kartene via én JSON-fil.
- [src/hydrology.js](src/hydrology.js) leser vannlaget som [kart/vann.py](kart/vann.py) lager etter kartbygg. [Navneoppslaget](kart/vannnavn.py) kobler innsjøene og elveløpene til navn i samme rutenett. [src/water.js](src/water.js) deler kantene mellom gress og vann, tegner breddene og animerer strøm og bølger. Bruk samme terreng og vannlag ved bygg. Se oppskriften i [KART.md](KART.md).
- [src/fish.js](src/fish.js) velger en åpen strekning i synsfeltet og styrer hopp, plask og halebevegelse. Bruk ID-ene i [artslisten](src/species.js) som objektnavn i [fisk.glb](blender/fisk.glb) og som nøkler i samlingen. Behold `Laks` og `Orret` fra tidligere lagringer. Alle åtte modellene har senter i origo og snute mot positiv X. Bruk `swimmer(model)` for en selvstendig kopi med bevegelig hale. [Testene for fisk og strøm](tests/water.test.mjs) dekker bevegelse, vannkontakt, hoppesteder og hviletid.
- [src/signs.js](src/signs.js) plasserer og tegner skilt ved veiene. Kryss og stedsnavn er koblet til rute- og punktnumrene i kartfilen. Ved endring av veinettet må disse sjekkes. Kilometertallene beregnes fra veilengden ved den endelige skiltplasseringen. I 0.29 er alle 111 skilt 30 prosent mindre i bredde og høyde. I 0.40.3 er det 98 skilt, hvorav 28 er veivisere med i alt 37 lesesider. De to veiviserne ved avkjørselen til Verdalsøra kapell er fjernet. `tests/routes.test.mjs` sjekker sikt og plassering fra hver vei inn mot kryssene. Behold de opprinnelige rydningene ved utplassering av trær slik at gamle lagringer fortsatt passer.
- [src/art.js](src/art.js) lager landskapet, ferja, husene og dagens forenklede kirker og ruiner. De to tårnene deler samme GLB. Skog og hus plasseres med fast tilfeldig frø.
- [src/game.js](src/game.js) håndterer Three.js, styring, kart, lydhendelser, ferje, funn og lokal lagring med nøkkelen `kirkereisen.local.v1`. [src/index.html](src/index.html) har grensesnittet.
- [build.mjs](build.mjs) pakker JavaScript, kartet, vannlaget og alle ni GLB-filene i én HTML-fil med esbuild. [dev.mjs](dev.mjs) viser den lokalt. [Låsefilen](package-lock.json) angir versjonene.
- [Testene](tests/routes.test.mjs) kontrollerer faktisk GLB-geometri, samsvar med kartdata, returpunkter, skilt, gangforbindelser og veiviser. Rutetestene sjekker også ganglinjene, kameraklaring og høydene mot GeoJSON. Berøringstesten går hele hovedstien til Vera med simulert styrespak og måler spilletiden ved 60 bilder/s.

- [Samlingen](src/collection.js) bruker en egen nøkkel `kirkereisen.samling.v1`. Indeksene i [funn.json](src/funn.json) er stabile ID-er for samlinger. Bevar rekkefølgen mellom utgaver, og planlegg eventuell flytting av funn sammen med lagrede besøk. Hogst lagres per tre ved hjelp av koordinater. En endring i tilfeldig plassering av trær krever kontroll av tidligere hogst og bruer.
- [Fiske](src/angling.js) bruker egen kameravinkel i samme scene. [Kast fra bredden](src/fishing-spots.js) finner en åpen vannflate i nærheten og sjekker kamerahøyden. De elleve forhåndsvalgte kastene fungerer fortsatt, og hoppende fisk markerer gode steder. Spilleren kan bruke F til å fiske når E har andre funksjoner. [Skiltmalen](src/plaque.js) brukes på butikkene.
- [Bruene](src/bridges.js) beregner ganghøyden av de samme buene som plankene tegnes langs. Når en spiller feller et tre, skjules én forekomst, og både kamera og gangrutiner ser bort fra den. Trevirke teller felte trær minus tre per bru.

## Spillfigur og handlinger

[Blender-filen](dist/blender/Vandrer-2.blend) viser vandreren og utstyret hver for seg. [Generatoren](blender/vandrer.py) setter redskapene tilbake til origo før eksport til [vandrer.glb](blender/vandrer.glb). Behold leddnavn og rotasjonspunkter. [Forhåndsvisningen](blender/vis_vandrer.py) kjøres på den lagrede Blender-filen og skriver [Vandrer.png](dist/Vandrer.png).

[Figurens bevegelser](src/explorer.js) drives av spillet. Ved hogst brukes armen nærmest kameraet. Tre treff gir flis og lyd. Bare det tredje feller treet og gir trevirke. Før siste treff avbryter hurtigreise og nullstilling hele handlingen. Kart, samling og stående skjerm setter tiden på pause.

[Handlingsobjektene](src/actions.js) tegnes med eget ortografisk kamera i samme WebGL-kontekst. Hver modell og tilhørende tekst deler én HTML-knapp på minst 48 CSS-piksler i høyden. Kontroller at ikonene står til venstre for teksten når tre valg vises samtidig. [Spilløkka](src/game.js) måler faktisk forflytning, slik at valg vises etter 0,33 sekunder også når spilleren går mot et tre eller en vannkant.

## Reisekode og lagring i 0.32

[Spillet](src/game.js) beholder de gamle nøklene for samling, besøk og toppliste. [Sjekkpunktet](src/checkpoint.js) legger til `kirkereisen.sted.v1` med plassering, kamera, retning, mål og indeks for gåturen til Vera. Posisjon kontrolleres hvert femte sekund og ved sidebytte. På ferja brukes avgangskaia. Aktive kast, midlertidige fruktbonuser og prøver følger ikke med. Den frittstående HTML-filen bruker lokal lagring.

[Min reise](src/journey-save.js) oppretter bare skylagring etter et aktivt valg i nettutgaven. Den opprinnelige [reisenøkkelen](src/travel-code.js) har 100 tilfeldige bit. HKDF avleder separate nøkler til tilgang og AES-GCM. QR-koden lages lokalt med qrcode-generator, og lenkens fragment fjernes ved åpning. En eventuell signeringsnøkkel for topplisten inngår i det krypterte innholdet. Koden ligger i nettleserens lokale lagring på tilkoblede enheter. Del aldri ekte koder, QR-bilder eller spillerdata i feilrapporter.

Fra 0.32 viser spillet en fast kode på åtte tegn (40 bit). De 20 gamle tegnene er fortsatt reisenøkkelen. Nye og eldre reiser får en kortkode ved første visning på nett. Koden avledes fra nøkkelen, og klienten prøver neste kandidat ved kollisjon. Nettleseren bruker PBKDF2 og HKDF til å avlede en oppslagsverdi og en egen krypteringsnøkkel for overføringen. Worker begrenser nye oppslag og registreringer samlet. Vanlige lagringer fortsetter med det opprinnelige formatet.

**Bevar Worker-hemmeligheten `CODE_KEY` ved oppdatering.** Den beskytter de krypterte koblingene i `codes/v1/` og består av 64 tilfeldige byte kodet som 128 små heksadesimale tegn. Hvis den byttes, slutter eksisterende kortkoder å virke. Send den aldri til klienten. De lange nøklene, QR-bilder fra 0.31 og selve lagringene i `v1/` er uavhengige av den.

[Synkronisering](src/travel-store.js) bruker `kirkereisen.sky.v1` og `kirkereisen.forrige.v1`. Endringer lastes normalt opp innen ett minutt og tidligere etter funn. Ved sidebytte prøver spillet å sende siste endring. Ved avbrudd forblir den merket for nytt forsøk. En annen revisjon gir en forhåndsvisning. Ved gjenoppretting blir den valgte utgaven en ny revisjon. Tilbakerulling av reisen endrer ikke tidligere offentlige resultater.

[Worker](cloud/worker.mjs) tar imot lagringer fra `https://reise.kirkepass.no` og `https://cosmic-pillar-k3dq.here.now`. [Spilladressene](src/game-origins.js) styrer både klienten, QR-kodene og hvilke opphav serveren tillater. Behold den gamle adressen slik at spillere kan hente lokal fremgang med reisekode. Hver reise har ett privat objekt med siste lagring og inntil tre tidligere revisjoner. Betinget skriving mot ETag hindrer overskriving ved samtidig lagring. R2-bøtten `kirkereisen-reiser` er Standard med EU-jurisdiksjon. Bruk `wrangler deploy --config cloud/wrangler.jsonc --keep-vars` med autorisert konto ved endringer på serveren. Endres spilladressen, må tillatt opphav og QR-adressen endres sammen. Bare innholdet i `dist/nett-filer.json` skal til here.now.

Kjør `node --test tests/travel.test.mjs` for kryptering, konflikt, feil og historikk. Nettleserprøven bruker to atskilte lagre. Kontroller en ny kode, en QR-lenke åpnet i stående format, bytte til liggende, avbrutt henting, akseptert bytte og at en ny mynt kan føres tilbake til den første enheten.

## Frukt, kompass og butikkmerker i 0.30

`src/atlas.js` lar de seks butikkene få egne trykkfelt. `shopPositions` flytter symbolene så de kan velges uavhengig av kirker og andre merker. Mål og avstand bruker fortsatt koordinatene ved døra fra `src/market.js`. Kjøpmennene gir ingen besøk eller hurtigreise.

`src/art.js` bruker det eksisterende terrenget og plasserer bringebær med jevne mellomrom langs den avrundede veien fra Vuku til Vera. Hvis vann, skilt eller funn står i veien, prøves motsatt veikant og deretter et nytt punkt lenger fremme. `src/fruit.js` velger tilgjengelige trær og busker og tegner frukten i tre grupper nær spilleren. Kartet har rundt 100 epletrær og nær 300 bringebærbusker. Av disse står 19 busker langs veien fra Vuku til Vera. Sjekk «Plukk bringebær» etter endringer i veier og skilt siden en busk kan bytte side av veien når en plass blir opptatt. Blåbærbuskene har en egen sone.

Hvert eple og bringebær gir opptil ti sekunder med 50 prosent høyere gangfart. `fruitClock` begrenser tiden til 30 sekunder og teller også ned ved stillstand. Måleren viser andelen av 30 sekunder. Kart, menyer, fisking, gressklipper og ferje setter nedtellingen på pause. Merket over hodet viser forskjellen mellom sekundtallene før og etter funnet. Hvis begge viser 30, står det «Maks». Verktøyene venter til fruktmerket har forsvunnet. Frukt vokser tilbake etter 60 sekunder med spillet i gang. Spilleren må forlate plukkestedet og komme tilbake for å plukke på nytt. Nedhogde trær mister eplene.

Måleren følger føttene i begge kameravinkler. `ResizeObserver` sjekker om tittelen, kompasset og knappene får plass på én rad. Hvis raden blir for smal, plasseres kompasset under kirkesymbolet. Prøver har egen fruktstatus. Tidene gjelder inneværende spilløkt. Kontroller interaksjonene i `tests/touch.test.mjs` og plasseringene i `tests/activities.test.mjs`.

## Handel og felles topplister i 0.27

`src/market.js` deler seks dørpunkter mellom butikkfasader, veiviser, kart og prøvevalg. `basket` lagrer antall og gram per art siden siste salg. `soldGrams` gir utbetalte mynter i hele kilo og restvekten til neste handel. `fish` beholder personlige rekorder. `gold` holder alle utvunne steiner borte, og `ore` inneholder bare usolgte ID-er. Tidligere betalte funn beholder verdien sin. Gavene beregnes av innsamlede mynter, lønn og utførte salg.

`src/rankings.js` bruker [here.now Site Data](https://here.now/docs#sitedata). Nettbygget kopierer `src/site-data.json` til `dist/nett/.herenow/data.json`. Ta med denne filen fra byggelista ved publisering. Hold rotmappens lokale .herenow-innstillinger private. Bare nettstedets eier kan endre og slette rader. Bruk [Admin](#admin-og-felles-topplister-i-0492) for å skjule en profil på alle topplistene.

Spilleren velger deling med kallenavn. Spillet signerer målinger med en nøkkel i nettleseren og sender kallenavn, offentlig nøkkel, signatur, tre tellere og gramrekorder for åtte arter. Spillet henter sidene ved visning, verifiserer signaturer og bruker beste verdi per spiller. Flere kan ha samme navn. Signaturen binder målingen til nøkkelen. Lokal spillprogresjon kan manipuleres, så bruk listene til uformell konkurranse. Ved stor trafikk bør spørring og aggregering flyttes til en egen server. Test handel, deling og signering med `node --test tests/market.test.mjs`.

## Oppdragssymboler i 0.26

`src/errands.js` velger en handling ut fra oppdragsstatus og avstand. `src/game.js` viser den med det samme, også mens klipperen kjører eller spilleren skyver den tilbake til Per. Både trykk og E går gjennom `interact`. Avstanden og handlingen kontrolleres igjen ved trykk. Felles visning i `src/actions.js` bruker kopier av Per, bjørnen, klipperen og kollektmynten fra modellbibliotekene. Gresstusten har en egen modell. Test både henting og levering, utsettelse, ny forespørsel og utbetaling.

## Kamera og prøvemeny i 0.25

`src/trials.js` gir startpunkter i både nettbygget og den lokale spillfilen. Trykk på kirkesymbolet nederst til venstre og tast adminkoden i nettutgaven. Lokale prøver har ikke tilgang til administrasjon. `swapTrial` i `src/game.js` tar vare på den vanlige reisen ved første valg. Både besøk og samling har skrivesperre i prøver. Fjern først den forrige reisens bruer, felte trær og ødelagte steiner, og gjenopprett deretter terrenget fra valgt samling. Innstillinger og lyd gjelder hele spillet.

Kamera, lyd og innstillinger nederst til høyre bruker SVG-symboler i `src/index.html`. `showView()` i `src/game.js` oppdaterer `data-wide` og navnet på kameraknappen. `src/sound.js` setter `aria-pressed` på lydknappen. CSS velger piler, lydbølger og kryss fra disse tilstandene.

Plenjobben starter med vanlig kamera og spillerens styringsvalg. `src/camera.js` gir litt avstand til ryggsekken mens spilleren skyver klipperen. Kameraknappen bytter til en oversikt over hele plenen. Den bruker et eget ortografisk kamera med nord opp og direkte styring. I `src/mowing.js` deler figuren og klipperen beregningen av avstand til skjæret på skrånende underlag. Spilleren kan rygge eller gå rundt håndtaket i svinger. `tests/touch.test.mjs` sjekker visningene, styring, slått, lønn, prøver, PIN og retur til reisen.

## Gull og plenarbeid

Kjør `npm.cmd test`, `npm.cmd run build` og deretter `node tests/preview-quests.mjs`. Åpne `dist/kontroll/Oppdrag-26.html` for seks prøver med egen lagring. Bruk nettbygget nedenfor ved publisering.

### Publisering fra 0.24.1

Spillet ligger på [reise.kirkepass.no](https://reise.kirkepass.no/). Oppdater det eksisterende nettstedet `cosmic-pillar-k3dq` hos here.now slik at begge adresser og topplisten fortsetter å virke. Hos Sircon peker DNS-posten `reise` (CNAME) til `fallback.here.now`. Bare underdomenet er koblet til here.now.

På webhotellet for kirkepass.no sender en 301-regel i `public_html/.htaccess` både `/reise` og `/reise/` til spillet, med og uten www. Regelen står før WordPress og hurtigbufferen. Hvis snarveien gir 404 etter en endring i kontrollpanelet, kontroller rekkefølgen. Test begge stiene og forsiden etter endringer.

`npm.cmd run build` lager den selvstendige `dist/Spill.html` til lokal bruk og et separat nettbygg. `web-build.mjs` komprimerer modellene og JSON-dataene i små deler med versjonerte navn. `tests/web-check.mjs` tester startfilen og gjenopptak etter feil. Publiser filene i `dist/nett-filer.json` fra `dist/nett/` i én versjon. `index.html` skal ligge på rot. Bruk HTML, JavaScript og `application/octet-stream` for henholdsvis .html, .js og .bin. Nettleseren pakker selv ut .bin-filene. Behold samme adresse for lokal lagring, kontroller filhashene mot tjenesten og test at Levanger og kartet kommer opp på nett. Den store lokale spillfilen alene ga over ett minutts venting på turkis skjerm ved treg forbindelse.

Øksa bruker tre hugg og hakka fem slag per trykk. `strikePoint` finner treffpunktet på steinen. Hvert treff starter gnister og lyden `pick`. Ved siste treff fjerner `setBroken` den aktuelle steinen fra både visning og kollisjon. Samme lagrede gullfunn fjerner steinen ved innlasting, også for eldre lagringer. Gavevalg fra gull utløses ved salg hos gullsmeden.

`src/gold.js` velger 392 av 5 283 synlige steiner i denne kartversjonen. Koordinatene bestemmer hvor det finnes gull. Gullsjansen øker fra 1,8 til 8,7 prosent med høyden. Gullklumpene ligger i steinens faktiske trekantflate. I `src/collection.js` trekker `goldValue` blant 231 like sannsynlige utfall. 21 gir fem mynter og ett gir 25. `gold` lagrer myntbeløp per stein. `goldIntro` husker den første forklaringen. Kollektbeløpet inkluderer solgt gull, solgt fisk og lønn ved gjenoppretting av gaver.

Etter funn styrer spilleren klipperen. `explorer.push` beregner armstillingen fra håndtakets faktiske posisjon. Tidligere leveringer med `per=done` gir tilgang til jobben. `src/lawn.js` lagrer unike klipte felt under `mowing`. Ved 95 prosent fullføres de siste stråene og tilstanden blir `finished`. Ved samtale med Per går den til `paid` og spilleren får 20 mynter én gang. Gamle oppdrag og besøk kan beholdes.

## Oppdragene i 0.21

Bjørnen bruker ett eksemplar av modellen. På vei gjennom terrenget velger `intercept` en ledig plass ved spilleren. Ved mating finner `escapeFrom` en løperute fra møtestedet. Veien har sin egen faste rute. De tre blåbærbuskene deler geometri. Hver av dem kan alene fullføre sankingen.

`mower` er sentrum for klipperens bane, 60,87 enheter fra kapellet. `mowerAt` gir samme bevegelige posisjon til modellen, lydmotoren og henteknappen. Hver runde tar ti sekunder i spillet. Sjekk fri plass rundt hele sirkelen hvis terrenget endres.

`blender/oppdrag.py` bruker formene i `blender/figur.py` til å bygge Per, bjørnen, klipperen, blåbærlyng og bær. Modellene og portrettene i WebP kan bygges på nytt med Astra. Bruk `src/errand-sites.js` for plasseringer, dalgrense og retningsbestemt motorlyd. `src/errands.js` håndterer samtaler og oppdragsvalg. `src/errand-figures.js` styrer animasjonene.

Lagringen i `kirkereisen.samling.v1` bruker feltene `bear` og `per`. Eldre lagringer beholder alle besøk. Dalsperren sjekkes for begge bevegelsesaksene også på selvbygde broer. Kartet og selve hurtigreisen sjekker samme vilkår for Vera.

Kjør `npm test` og `npm run build`. Lag deretter prøvefilen med `node tests/preview-quests.mjs`. Den publiserte spillsiden starter i Levanger og har egne startpunkter via kirkesymbolet.

## Besøk, sauer og Børge i 0.19

[Merker og symboler](src/pop.js) har to visninger. Navn står i 2,65 sekunder og de små merkene i 1,18 sekunder. Ved gjenbesøk utløses bare navnet. I [spilløkka](src/game.js) er det en liten avstand mellom inn- og utpassering så merket holder seg rolig ved kanten av kirkegården. Prøv også hurtigreise og påfølgende gange mot kirken.

[Første sau](src/collection.js) identifiseres fra antall sauer etter lagring, inkludert diamantsauen. Ved første funn på en topp åpnes toppminnet etter Krølle-fortellingen. Prøv å åpne toppminnet på nytt og kontroller at funnmerket er borte.

[Modellen av Børge](dist/blender/Borge-1.blend) lages med [Blender-skriptet](blender/borge.py). Hovedbygget i astra.py beholder en ny versjon av modellen og legger et transparent portrett i blender/borge.webp. Døra i hilsenen på Mule åpner seg med CSS. Spillet bruker det ferdige portrettet slik at mobilen slipper å tegne en ekstra 3D-scene. Referansebildene er ikke med i prosjektpakken.

Kjør `npm run build` og `node tests/preview.mjs` for å oppdatere [den separate prøvesiden](dist/kontroll/Funn-19.html). Prøven leser stilene og dialogene fra spillet, og spør aldri etter lagrede funn.

## Samleanimasjoner i 0.18

Se [prøven med åtte funn](dist/kontroll/Popp-18.html). Selve spillet bruker [pop.js](src/pop.js) og stilene i [index.html](src/index.html). Prøv en vanlig mynt etter Solgunns oppdrag. Telleren skal øke uten tekstboks. Sjekk også et dobbeltfunn på en fjelltopp og at merket rekker å tone ut etter at lysringen er borte. Med redusert bevegelse skal bare uttoningen vises.

## Lyd i 0.17

[Web Audio](src/sound.js) starter automatisk i 0.18 eller ved første trykk eller tastetrykk der nettleseren krever det. Lydknappen lagrer spillerens valg i `kirkereisen.lyd.v1`. Dekodingen skjer én gang. Ved demping slås lydkildene av og lydkonteksten settes på pause. Når en fane skjules, stopper også hendelser og naturlyd. Kart og dialoger demper bakgrunnen slik at funnmelodien får spille ferdig.

[Omgivelsene](src/soundscape.js) bruker de samme vannpunktene, broene og funnene som spillet. Nærmeste ufunnede sau følger kameraretningen i stereo. Diamantsauen høres først innenfor åtte spillenheter. Skrittene styres av fotbyttene i [vandrerens animasjon](src/explorer.js). Behold koblingen til faktisk bevegelse slik at det er stille når figuren står fast.

Se [lydkilder og testløype](LYD.md) før du endrer opptakene. Et vanlig bygg bruker den ferdige lydbanken. Kontroller `npm test` og prøv også med lyd i en nettleser.

## Mule, funn og gavevalg i 0.16

[Huset og garasjen](dist/blender/Mule-2.blend) bygger på to bilder fra brukeren. [Modelloppskriften](blender/mule.py) eksporterer dem som separate objekter. [Tomta](src/mule.js) er plassert på spillkartet ut fra veien gjennom Mule. Plasseringen er tilpasset spillet. Se [tunet](dist/kontroll/Tun-16.jpg) og [skiltet fra Levanger-siden](dist/kontroll/Mule-16.jpg). Gå til inngangsdøra og stans. Prøv E eller dørhammeren.

Samlingen lagrer engangsbonusen i feltet `borge`. Behold ID-ene til alle de 400 vanlige myntene. Prøv å passere en gavegrense ved å gå fra 36 til 56 mynter. Hilsenen fra Børge skal komme først. Fra 0.16.1 koster hver gave 50 mynter. Med 56 mynter skal spilleren ha 6 igjen etter én gave. Eldre gaver som er lagret med bare mottakerens indeks, regnes som 10 mynter hver. Nå lagres mottaker og beløp sammen. [Poppanimasjonene](src/pop.js) bruker egne felt i dialogene slik at de kan spilles mens spillet er satt på pause.

## Ytelse i 0.15 på Windows

[Grafikkprofilene](src/graphics.js) styrer pikselbudsjett, skygger og sikt. Automatisk modus bruker to langsomme målinger på ca. 1,4 sekunder hver før nedjustering. Pauser og opphold på mer enn 500 ms starter målingen på nytt. Et mislykket forsøk på oppjustering begrenser senere forsøk. F3 viser FPS og 95-persentilen for bildetid. Test endring i grafikk og styring, åpne kartet, gå inn i oversikt og kontroller at grafikkvalget overlever omlasting.

[Terrenget](src/terrain.js) er delt i regioner. Før tegning velges bare synlige terreng-, vei- og vannflater i det aktive kameraet. Test både fisking og oversikt etter hurtigreise. [Sikttesten](src/occlusion.js) sjekker grupper på 32 trekanter før den går ned på enkeltflater. [Grafikktestene](tests/graphics.test.mjs) sammenligner resultatet med Three.js og dekker vendinger og hurtigreise.

Referansemåling i den innebygde nettleseren på PC med 1763 × 992 piksler i 3D-bufferen. Samme kamerabevegelse i fire sekunder per sted etter 1,1 sekunders oppvarming. Tallene er gjennomsnitt per bilde. Tiden er målt i JavaScript fra starten av spilloppdateringen til render-kallet returnerte. Asynkront arbeid på grafikkortet og skjermoppdatering ligger utenfor tiden.

| Sted | Tegnekall 0.14 → 0.15 | Trekanter 0.14 → 0.15 | Tid i ms 0.14 → 0.15 |
| --- | --- | --- | --- |
| Levanger | 178 → 149 | 184 164 → 159 386 | 3,21 → 2,76 |
| Skog | 136 → 126 | 189 234 → 173 686 | 2,67 → 2,36 |
| Kaia | 117 → 93 | 134 255 → 110 229 | 3,36 → 2,25 |

Begge utgavene lå rundt 56 bilder/s. En kunstig belastningstest med fire tegninger per bilde ved 2044 × 855 senket samlet tid i render-kallene fra 10,18 til 7,48 ms i Levanger, 6,18 til 4,97 ms i skogen og 7,25 til 4,88 ms ved kaia. Målingen sier hvor mye lettere tegnearbeidet ble i denne testen. Bruk forgrunnsvindu og F3 på fysisk skjerm for å sjekke opplevd bildeflyt.

## Test av 0.14 på Windows

[Landemerkene](src/landmarks.js) styrer plassering, kollisjon og tekst. [Blender-skriptet](blender/landemerker.py) lager vardene og de to industrianleggene. Sjekk skilt og kameravinkel ved hurtigreise. Spillkartet og besøkslisten bruker `destinations` med 21 steder. De 19 opprinnelige plasseringene i `sites` holder terreng og rekkefølge på trær stabile. Behold gamle tre-ID-er på de nye tomtene, men skjul modellene og deaktiver hogst der.

For steiner og de seks treformene tester `modelVolume` kameraposisjonen mot delene i den lokale modellen. En gullstein skal være synlig fram til femte slag, selv når spilleren står helt inntil den. Gå foran og bak et tre. Det skal bare bli gjennomsiktig mens kameraet er inni, og bli helt tett igjen med én gang kameraet kommer ut. Test tre hugg med ett trykk og pause rett etter det andre hugget.

Gå bort til hver varde uten å ta sauen. Det skal lagres ett kort per topp i `summits`. Sjekk at begge kan åpnes igjen. Eldre lagringer med sau nummer 1 (nullbasert) eller `diamond` får riktig toppminne ved innlasting.

## Test av 0.13 på Windows

[Kameraet](src/camera.js) styrer vinkel og avstand. [Sikttesten](src/occlusion.js) gjør en enkelt forekomst gjennomsiktig og beholder kollisjonen for gange. Drei rundt et tre, gå inntil en kirke og se vekk fra inngangen. Test også butikktekst, veiskilt, hogst, ferje, bro og oversikt. Når du går bort, skal alle deler bli synlige igjen unntatt felte trær.

[Funnkartet](kart/funn.mjs) bygger videre på [de faste plassene fra 0.12](kart/funn-012.json). Kjør `node kart/funn.mjs` fra spillmappen etter endringer i terrenget. Ikke endre rekkefølgen på eksisterende funn. Test at et gammelt spill med 100 mynter og 18 sauer viser 100/350 og 18/54. Sjekk at 350 mynter gir sju gaver i et nytt spill. Hemmeligheten bruker et eget felt `diamond` i samlingen. Inntil funnet skal ingen ekstra rad, teller, kartnål eller knapp røpe den. Kontroller toppminne, omlasting og nullstilling i [aktivitetstestene](tests/activities.test.mjs).

## Test av 0.12 på Windows

[Byggesettet](blender/kirkegard.py) bruker geometri fra [kirker.py](blender/kirker.py) og lager [kirkegard.glb](blender/kirkegard.glb). [Uteområdene](src/churchyards.js) legger ut gjentatte modeller etter skogen slik at gamle tre-ID-er beholdes. Begynnelsen på hver mur er en portstolpe. Koordinatene regnes fra kartpunktet, med positiv Z mot inngangen. Levanger kapell er rotert 180 grader.

[Bygningens plassering](src/world.js) har egen verdi `buildingZ` for modell, kamera og kollisjon. Ved endringer i tomtene må du kontrollere avstanden til trappa og vinkelen mot veien. [Prøvene](tests/routes.test.mjs) kontrollerer kirkegårdene og vinduene på Ytterøy. Kontroller også at brurekkverket ved Vuku har åpning mot grusgangen og at gullsauen bak Vera og mynten ved Ytterøy er tilgjengelige.

## Tidligere tester fra 0.11

[De lokale kirkebyggene](KIRKER.md) eksporteres i origo, én rot per steds-ID i `kirker.glb`. Blender-fila har deretter modellene stilt opp i rader. Kontroller materialene i GLB-fila i nettleseren. Blender 5.3 trenger grunnfargen satt på Principled BSDF. Sjekk [alle 13 modellene](dist/kontroll/Kirkene-11.jpg), østenden av [Alstadhaug](dist/kontroll/Alstadhaug-11.jpg) og gangarealet rundt kirken.

[Vegetasjonen](src/vegetation.js) bruker en funksjon av koordinatene for å variere farge, treslag og høyde. [Scenebyggingen](src/art.js) bevarer rekkefølgen på de eksisterende trærne og setter ut nye trær i Levanger etterpå. [Testene](tests/routes.test.mjs) sammenligner de opprinnelige 12 474 tre-ID-ene med 0.10 og prøver hogst, skjuling på avstand og gjenoppretting av hvert treslag. Kontroller også skilt, samlegjenstander og skog på [mobil ved Alstadhaug](dist/kontroll/Skog-11.jpg) og [ved Vera](dist/kontroll/Vera-11.jpg).

[Innstillinger](src/settings.js) bruker `kirkereisen.innstillinger.v1` med `steering` satt til `free` eller `turn`. Bevar andre felt når du lagrer flere innstillinger. En ny reise tømmer pass og samling, men beholder styremåten. [Kameraet](src/camera.js) bruker figurens retning til bevegelse og lar kameraet følge etter i begge visninger.

[Kameratestene](tests/camera.test.mjs) og [spilltestene](tests/touch.test.mjs) dekker sving på stedet, diagonal gange, tastatur, rygging og bytte av styring. Prøv å bytte modus på en liten liggende skjerm, snu enheten mens dialogen er åpen og last siden på nytt. Valget skal fortsatt være markert.

Den første mynten i en tom samling åpner meldingen om Solgunn etter at funnet er lagret. Prøv med tom samling og med 49 mynter fra før. Sjekk at styringen slipper når spillet tar pause, og at gavevalget ved mynt nummer 50 fortsatt kan utsettes. Mynten heter `Kollekt` i [Blender](dist/blender/Funn-4.blend). Samlingen beholder eksisterende ID-er.

[Veiprøvene](tests/atlas.test.mjs) sjekker begge veikantene i S-svingene ved Markabygd og Åsen. De prøver også 48 retninger rundt hvert gjennomgående kartpunkt og kontrollerer ganghøyden langs ytterbuene i kryss. Ved endringer i [veibyggingen](src/roads.js) kan du sammenligne med [Markabygd](dist/kontroll/MarkaEtter-09.jpg), [krysset på Frosta](dist/kontroll/Kryss-09.jpg) og [brua ved Hoklingen](dist/kontroll/Sving-09.jpg).

[Figurtestene](tests/explorer.test.mjs) dekker ledd, begge sider av hogsten, korte stopp og tre samtidige trykkflater. Prøv i tillegg å trykke på objektene i nærkamera og oversikt. Sjekk at trevirke lagres én gang ved treff, at bru trekker tre enheter og at stanga åpner fisket.

Kjør `npm test` fra prosjektroten. Testene dekker alle innsjøene, ulike arter og størrelser, blindnapp, virkningen av vak og eldre rekorder. Test i tillegg på liggende mobil ved Flåtjønna og ved et lite vann uten navn. Kontroller at kamerabildet holder duppen over vann før fisken biter. Se etter grønn ring rundt fiskestanga etter et hopp. Vent over 30 sekunder i fiskeskjermen og kast på nytt. Den gamle fordelen skal da være borte.

Start med [aktivitetstestene](tests/activities.test.mjs). Kontroller deretter gavevalget for hver 50. mynt, utsatt valg, lagret fordeling og at samlingen viser både gitt og gjenstående. Bruk kun symbolske gaver i spillet. Gå vestover fra Ekne mot Frosta, se etter skilt i begge retninger og kontroller at turen om Åsen fortsatt fungerer.

Fisk ved kaia i Levanger, ved Vuku og i Veresvatnet. Prøv å dra inn for tidlig, for sent og under vann. Sjekk at bare riktig tidspunkt gir en fangst. Hogg tre trær ved elva og bygg ei bru utenfor en eksisterende kryssing. Gå over, last inn på nytt og kontroller at brua er der. Prøv full nullstilling i en egen testprofil.

Åpne et pass med alle de opprinnelige 18 funnene. Det skal vise 13 av 14 kirker og 5 av 7 andre steder. Velg Verdalsøra kapell, gå fra avkjørselen til inngangen, og sjekk at besøket gir 14 av 14 kirker og åpner hurtigreise. En av berøringstestene går denne turen fra Levanger med et simulert pass.

Ved Vuku går strømmen mot fjorden og snur med elva. Se etter laks og sjøørret med et åpent elvestykke i synsfeltet og sjekk at vannringen kommer ved nedslaget. Prøv også fjorden ved Tautra. Sjekk at ferja går som før og at fiskene holder avstand til bryggene.

I liggende mobilstørrelse åpner du Kart, zoomer, drar kartet og setter en gul nål på stien. Sjekk at Velg som mål lukker kartet og at Lukk kartet beholder målet hvis du bare markerer et annet punkt. Prøv rotasjon med kartet åpent og kartbruk under overfarten. Spillet skal fylle skjermen etter hver retur. Nettleseren bestemmer størrelsen på lerretet med CSS, mens Three.js bare setter størrelsen på tegnebufferen. Kartets bevegelser endrer et eget SVG-utsnitt. Tofingerbevegelser testes med simulerte pekere.

Bruk tellerne til å åpne Mine besøk. Kontroller at filtrene viser både kirker og andre steder, med korrekt status. Lokal lagring bruker fortsatt samme nøkkel som i 0.2. Sjekk at hurtigreise bare vises for besøkte, tilgjengelige steder fra både kartmerker og listen. Besøk på Tautra klosterruin skal ikke gi noen knapp for turstart. En allerede påbegynt tur kan fortsatt avsluttes. Under overfarten skjules hurtigreise. Gå til klokketårnet på Tautra og sjekk at «Du har funnet» vises med stjernen og navnet. Gjenbesøk skal bare gi én velkomst.

Ved Levanger kirke sjekker du pilene til Ytterøy, kirken og kapellet. Snu på startstedet og gå mot Alstadhaug. Les det guloransje skiltet, gå forbi det og se etter det blå Levanger-skiltet når du snur. Se også kontrollbildene i `dist/kontroll`.


Kjør `npm test` for å kjøre alle testene. Den simulerte turen tok 417,9 sekunder uten pauser. Bruk F3 til å vise bildehastighet og omtrentlig terrenghøyde. I nettlesertesten av 0.2 holdt den innebygde nettleseren rundt 60 bilder/s. Chrome viste 60 mellom flere av målingene, men sank tidvis helt ned til 1 ved automatisert betjening. Årsaken er uavklart. Mål også ved vanlig manuell spilling og på fysisk telefon. Ved lav bildehastighet reduserer spillet synsvidden og oppløsningen og slår av skygger.

## Kontroll før neste levering

Prøv både tastatur og berøring. Besøk Levanger kirke, kapellet, kaia og Ytterøy. Gå om bord i begge retninger. Test alle sju interessepunkter. Sjekk at gjenbesøk teller én gang og at omlasting, avbrutt nullstilling og fullført ny start virker. Skill mellom det som er testet med automatiserte prøver, i nettleser og på fysisk mobil.

Ved ny overlevering, pakk kildene, kartfilene, den aktuelle HTML-filen og en redigerbar Blender-kopi av hver modell. Utelat `node_modules`, eldre bygg og private data. Behold Three.js-lisensen i HTML-filen. Spillet har ingen kobling til besøk i Kirkepass.
