# Bildeflyt i Kirkereisen

## Sikt i testversjon 0.60.0-fly.2 og lokal 0.59.1

[Avstander](src/visibility.js) i spillverdenens enheter. Første tall gjelder til fots, andre i lufta. Tallene for trær og bygninger brukes i tillegg til radiusen på objektet eller gruppen.

| Sikt | Tåka begynner | Horisont | Trær og hus | Faste bygg og landemerker |
| --- | --- | --- | --- | --- |
| Vanlig | 32 / 46 | 137 / 284 | 104 / 104 | 165 / 165 |
| Lang | 48 / 70 | 210 / 360 | 155 / 170 | 238 / 260 |
| Ekstra lang | 64 / 94 | 280 / 440 | 206 / 230 | 308 / 330 |

Vanlig er standard. Blomster, skilt og skygger har samme rekkevidde som før. I hovedspillet går automatisk grafikk tilbake til den opprinnelige sikten på reduserte nivåer (104 eller 83), og gjenoppretter valget når grafikkvaliteten går opp. Flyprøven bruker det valgte nivået direkte. «Ekstra lang» kan gi betydelig høyere belastning. Sammenlign [tur med FPS](https://supple-cipher-24yp.here.now/tur.html?fps=1) eller [flyging med FPS](https://supple-cipher-24yp.here.now/?fps=1) med samme kamera før og etter bytte.

## Mobil og skygger i 0.53.0

På enheter med grov primærpeker er synkronisert bildevisning standard. [Innstillingene](src/settings.js) respekterer tidligere aktivt fravalg. På Samsung S22 meldte spilleren at synkronisering fjernet frysingen også med Høy kvalitet. Ved sammenligning på iPhone så spilleren ingen forskjell. Dette er observasjoner fra testlenkene før versjon 0.53.0.

Veien hadde normalvektorer i hvert hjørne av trekantene. Gress og berg brukte flat belysning og manglet disse vektorene. Three.js r180 bruker dem også til å forskyve skyggeoppslaget. [Terrenget](src/terrain.js) beregner dem nå ved oppstart. Skyggene er fortsatt slått av i Prioriter flyt og på de laveste automatiske nivåene. Tallene nedenfor gjelder den tidligere versjonen.

## Målinger i 0.52.1

Utgangspunktet var 0.52.0, commit `6eaf87a`, med Three.js r180. Kjøringene 22. desember 2026 brukte Chrome på Windows med integrert AMD Radeon 860M via ANGLE og Direct3D 11. Testbygget ba om integrert grafikk og leste av faktisk GPU. Spillet har fortsatt sin vanlige forespørsel om høy ytelse.

I den lokale mappen kan du [sammenligne målingene per sted](dist/kontroll/Bildeflyt.html) og [hente tallene som JSON](dist/kontroll/FPS-resultater.json). Disse filene dokumenterer kjøringene på denne PC-en og følger ikke med nettbygget eller Git.

## Resultat

- Med vanlig bildevisning på **Høy kvalitet** var medianen rundt 30 bilder/s både før og etter. Vi kan ikke slå fast at synlig FPS har økt eller at lange pauser er borte.
- Ved **fast tidssteg på 60 Hz** falt medianen fra 196 til 168 tegnekall og fra 245 900 til 210 232 trekanter per bilde. Tiden mellom kall til spilløkken gikk fra 4,9 til 4,1 ms ved p95 og fra 7,5 til 5,6 ms ved p99. Medianen lå på 2,1 ms i begge kjøringene. Det tregeste enkeltintervallet økte fra 174,8 til 200,1 ms.
- **Forhåndskompilering** fjernet veksten fra 16 til 32 shaderprogrammer på ruten. Nå er 77 programmer klare ved start, også for den andre skyggeprofilen. En egen prøve med fire kvalitetsbytter avdekket tre ekstra dybdeprogrammer da skyggene kom tilbake. Etter retting holdt antallet seg på 77 gjennom alle byttene. Første sammenligning viste 1 089 mot 1 447 ms fra siden startet til spilløkken var klar. Disse tidene inkluderer innlasting av hele det lokale testbygget.
- På **Prioriter flyt** ga lavere pikselbudsjett og avslått MSAA den tydeligste reduksjonen i GPU-tid. Med shaderne klare falt medianen fra 1,067 til 0,606 og videre til 0,264 ms. Den siste endringen krever ny start. Profilen ofrer detaljer i kanter og i det fjerne.
- Det lagrede 3D-bildet fra Levanger hadde identisk SHA-256 før og etter for hvert av tidspunktene dag (360 s), solnedgang (787 s) og natt (990 s). Bildene kontrollerer én kameravinkel, uten HTML-menyene. Skygger i bevegelse og strå på avstand kan endre seg mellom bilder.

## Nettleserens bildeklokke

Vi kjørte ruten to ganger per versjon med vanlig `requestAnimationFrame`, Høy kvalitet, 1600 × 900 piksler og 4× MSAA. I den siste sammenligningen ble de to versjonene kjørt rett etter hverandre da testpakken var ferdig og den andre spilløkten var avsluttet.

| Versjon | Bilder | Median | p95 | p99 | Maks | Kall | Trekanter | Programmer |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 0.52.0, første | 4 562 | 33,3 ms | 33,9 ms | 933,8 ms | 2 134,1 ms | 180 | 253 276 | 16 → 32 |
| 0.52.1, første | 6 690 | 33,3 ms | 33,5 ms | 66,6 ms | 1 033,7 ms | 180 | 240 742 | 77 → 77 |
| 0.52.0, siste | 6 364 | 33,3 ms | 33,9 ms | 34,3 ms | 1 033,8 ms | 188 | 250 557 | 16 → 32 |
| 0.52.1, siste | 3 142 | 33,4 ms | 34,1 ms | 1 000,5 ms | 1 017,3 ms | 197 | 233 225 | 77 → 77 |

I første sammenligning ble det registrert 156 bilder i Levanger før og 1 602 etter på 44 sekunder. I siste sammenligning kom pausene i 0.52.1 fra Verdalsøra og utover. På Frosta og ved Vera kom det bare 47 og 46 bilder på 44 sekunder. Her var medianen mellom bildene 1 000,4 ms, selv om JavaScript brukte 3,8 og 3,0 ms og GPU brukte 3,0 og 2,6 ms. Dette er forenlig med at nettleseren begrenset bildeklokken. Den konkrete årsaken er ukjent. Pausene oppstod også uten den andre spilløkten.

Handlegata hadde omtrent samme antall bilder i alle fire kjøringer. Der var medianen 33,3 ms hver gang. Ved siste sammenligning falt p95 fra 33,9 til 33,5 ms og p99 fra 34,2 til 33,9 ms. Så små forskjeller gir ikke grunnlag for å konkludere med en synlig forbedring. Ulik takt gir stedene ulik vekt og påvirker hvor langt spilleren går. Derfor brukes samme antall bilder og samme tidssteg per sted i sammenligningene nedenfor.

## Målinger per tiltak

Hver trippel viser median / p95 / p99 i millisekunder. Kall og trekanter er medianer per bilde, inkludert skygger og handlingsikoner. Programmene telles fra første til siste bilde. Hver rad er én gjennomkjøring med 13 200 bilder. Prosessorbelastning, klokkefrekvens, opplasting av geometri og hurtigbuffer kan variere. Les små tidsforskjeller med forsiktighet.

| Høy kvalitet, 1600 × 900, MSAA 4× | Intervall | JavaScript | GPU | Kall | Trekanter | Programmer |
|---|---|---|---|---:|---:|---:|
| 0.52.0 | 2,1 / 4,9 / 7,5 | 2,0 / 4,2 / 6,3 | 1,306 / 1,894 / 2,657 | 196 | 245 900 | 16 → 32 |
| + Forhåndskompilering | 2,5 / 4,9 / 6,6 | 2,3 / 4,2 / 5,5 | 1,641 / 2,582 / 3,564 | 196 | 245 900 | 77 → 77 |
| + Skygger annethvert bilde ved 60 Hz | 2,4 / 5,0 / 6,8 | 2,2 / 4,4 / 5,9 | 1,265 / 2,070 / 3,139 | 168 | 215 636 | 77 → 77 |
| + Faste bygg og skilt etter avstand | 2,4 / 4,4 / 6,5 | 2,3 / 3,8 / 5,0 | 1,646 / 2,549 / 3,495 | 168 | 215 636 | 77 → 77 |
| + Plen i fire fliser | 2,1 / 4,1 / 5,6 | 1,9 / 3,5 / 4,5 | 1,279 / 1,969 / 2,918 | 168 | 210 232 | 77 → 77 |

Ved Verdalsøra falt medianen fra 283 462 til 246 958 trekanter etter delingen av plenen. Ved 30 bilder/s tegnes skyggene fortsatt hvert bilde. I den siste raden økte GPU-tidens p95 og p99 litt sammenlignet med 0.52.0. Den klareste gevinsten på høy kvalitet er færre tegnekall og mindre arbeid på CPU-siden i de tregere bildene.

| Prioriter flyt | Intervall | JavaScript | GPU | Kall | Trekanter | Programmer |
|---|---|---|---|---:|---:|---:|
| 0.52.0, 1385 × 779 | 3,1 / 5,1 / 6,9 | 2,8 / 4,2 / 5,1 | 0,948 / 1,765 / 2,675 | 116 | 142 016 | 12 → 24 |
| + Forhåndskompilering | 1,5 / 3,4 / 4,9 | 1,4 / 2,9 / 3,8 | 1,067 / 1,568 / 2,050 | 116 | 142 016 | 77 → 77 |
| + Laveste nivå, 1107 × 622 | 1,1 / 2,9 / 4,1 | 1,0 / 2,5 / 3,5 | 0,606 / 0,876 / 1,438 | 106 | 127 016 | 77 → 77 |
| + MSAA av ved oppstart | 1,0 / 2,5 / 3,6 | 0,9 / 2,2 / 3,0 | 0,264 / 0,392 / 1,098 | 106 | 127 016 | 77 → 77 |
| 0.52.1 med alle tiltak, ny kjøring | 1,0 / 16,7 / 19,5 | 0,9 / 16,0 / 18,1 | 0,275 / 0,832 / 12,896 | 108 | 126 800 | 77 → 77 |

I den nye kjøringen var medianen for JavaScript 13,6 ms i Levanger og 0,8 ms i handlegata. PC-en kjørte samtidig testpakken, og en annen spillfane kan ha brukt ressurser. Dermed er det usikkert hva som ga utslagene ved p95 og p99. Den lave GPU-medianen gjentok seg.

Automatikken er låst ute av disse sammenligningene. [Grafikktestene](tests/graphics.test.mjs) mater inn serier med kjent bildefrekvens. Ved stabilt 30 Hz-tak prøver berøringsprofilen én reduksjon, går tilbake og stopper. Når to nye målevinduer gir minst 2 bilder/s i forbedring, kan den fortsette ett trinn om gangen. Det finnes ingen fysisk Android- eller iPhone-måling her. Kontekstvalget `desynchronized` for berøringsskjerm står uendret.

## Lagring og scenegraf

En direkte sammenligning med `6eaf87a` ga samme rekkefølge, transformasjoner og instansindekser for 13 031 trær og 5 253 steiner. De 399 gullforekomstene hadde samme ID-er og instansindekser. [Funnfilen](src/funn.json) med mynter og sauer var byte for byte uendret.

Ved (254, −125) i Verdalsøra falt antall objekter i landskapets scenegraf fra 2 423 til 1 502. Av disse hadde 1 054 automatisk matriseoppdatering før og 20 etter. Opptellingen gjelder isolert landskap før kameraet velger terrengfliser. Den inkluderer ikke spilleren og de andre bevegelige figurene. [Kameratestene](tests/camera.test.mjs) kontrollerer at tekst og synlighet blir gjenopprettet når et hus forlater scenen og kommer tilbake.

## Forsøk som ble tatt ut

| Variant | Intervall | JavaScript | GPU | Kall | Trekanter | Programmer |
|---|---|---|---|---:|---:|---:|
| Kontroll før ikontest | 2,2 / 4,3 / 6,0 | 2,0 / 3,6 / 4,7 | 1,313 / 2,032 / 3,006 | 168 | 210 232 | 77 → 77 |
| Lagrede ikonmodeller og knappebredder | 2,7 / 5,1 / 8,2 | 2,5 / 4,5 / 6,8 | 1,369 / 2,378 / 3,846 | 168 | 210 232 | 77 → 77 |
| Delvis opplasting av frukt, uten ikonendring | 3,0 / 5,4 / 8,2 | 2,8 / 5,0 / 7,2 | 1,573 / 2,611 / 3,729 | 168 | 210 232 | 77 → 77 |
| Kontroll med spillerskygge | 2,7 / 4,9 / 6,9 | 2,4 / 4,1 / 5,4 | 1,703 / 2,788 / 3,738 | 168 | 210 232 | 77 → 77 |
| Uten spillerskygge | 2,6 / 4,7 / 6,8 | 2,4 / 4,0 / 5,4 | 1,692 / 2,671 / 3,706 | 162 | 206 662 | 77 → 77 |

I skyggeforsøket vekslet testen mellom to bilder med og to uten spillerskygge. Begge delene hadde 6 600 bilder. Å ta bort hele spillerskyggen ga bare 0,011 ms forskjell i median GPU-tid. Det ga lite grunnlag for å gjøre spillerens skygge enklere. Ingen endring i Blender-modeller, materialer, trær, skyggefilter, kompass eller fiskehopp. Nye modeller på avstand, låsing av lyset til skyggeteksler og en nyere Three.js-versjon er ikke testet.

## Gjenta målingen

På en telefon kan du først prøve [vanlig bildevisning med måler](https://reise.kirkepass.no/?fps=1) og deretter [samme spill med synkronisert bildevisning](https://reise.kirkepass.no/?fps=1&sync=1). Fra 0.52.2 må [synkronisering i menyen](README.md#synkronisert-bildevisning-på-mobil) være avslått ved første test for at det skal bli en forskjell. I den andre testen ber spillet om `desynchronized: false` ved oppstart. Bruk samme fane, sted og grafikkvalg. Sjekk både tallet i måleren og om figuren faktisk beveger seg. Måleren kan oppdatere selv om 3D-bildet står stille.

1. Kjør `npm run fps -- --integrated` fra prosjektmappen og åpne [FPS.html](dist/kontroll/FPS.html) i Chrome. Bruk `npm run fps` for samme GPU-preferanse som i spillet. Testen bruker sitt eget minne til lagring. Den vanlige reisen blir ikke åpnet.
2. Hold fanen synlig i liggende format. Testen står i ro i 10 sekunder, dreier kameraet 360 grader på 4 sekunder og går i 30 sekunder med W, D, S og A i 2,5 sekunder hver, tre ganger. Vanlige kollisjoner gjelder. Den gjør dette ved Levanger start, handlegata (27, 8), hurtigreisepunktene ved Verdalsøra kapell og Frosta, og skogen før Vera (900, −125). Klokken er låst til 360 sekunder.
3. Standardkjøringen bruker nettleserens bildeklokke. Legg til `?hz=60` i adressen for målingene i tabellene. Da kjøres simuleringen med faste steg på 1/60 sekund så raskt nettleseren klarer, med en egen klokke for det virkelige intervallet mellom kallene. Dette måler gjennomstrømning. Det gir ingen direkte måling av synlig FPS. JavaScript og GPU arbeider delvis parallelt, så tidene kan ikke summeres. GPU-tiden kommer fra `EXT_disjoint_timer_query_webgl2` når utvidelsen er tilgjengelig. Målinger som driveren merker ugyldige, forkastes.
4. Bruk `?hz=60&mode=speed` for flytprofilen, `?hz=60&switch` for profilbytte mellom hvert sted eller `?hz=60&shots` for tre PNG-bilder. `?native` følger skjermens størrelse og pikseltetthet i stedet for 1600 × 900 og DPR 1. Etter målingen kan du lagre JSON med tall per sted. [Testbygget](tests/fps.mjs) og [ruten](tests/fps-route.js) er atskilt fra den publiserbare spillkoden.
