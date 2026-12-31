# Kartgrunnlag

### 0.53.0 · Tinghaugen og vestenden av Frosta

[Tinghaugen](src/tinghaugen.js) ligger nordøst for Logtun kirke. I spillet er avstanden økt for å gi plass til kirkegården, løpslinjen og steinringen. Den lave haugen er en del av gangterrenget. Den høye bautaen og de tolv fylkessteinene har kollisjon. Kjettingene er dekorative og har to åpninger. Stopp på haugen for å lese historiekortet. Tinghaugen er et valgbart navn på kartet og påvirker ikke besøkstallene.

Form og farger bygger på [fotografiet fra Pilegrimsleden](https://www.pilegrimsleden.no/interessepunkter/tinghaugen) og bildene av [bautaen](https://snl.no/norsk_rettshistorie) og [steinringen](https://media.snl.no/media/322423/standard_compressed_frosta.jpg) hos Store norske leksikon. Se [Visit Frosta](https://visitfrosta.no/opplevelse/historiske-frosta/) om fylkessteinene og tradisjonen om lovboka i kirka. [Frosta kommune](https://www.frosta.kommune.no/tjenester/landbruk-miljo-og-naring/landbruk/frostating-utvalgte-kulturlandskap-ukl/) beskriver landskapet. Ingen fotografier følger med spillet.

[Veien vestover](src/frosta.js) er en tilpasset spillvei fra enden av Logtun-veien. Den går rundt neset og ender en kort spasertur fra gullsau 54. En tidligere fjern mynt ved (−802, 463) ligger nå nærmere veien. Alle funn beholdt sine posisjoner. [Terrenget](src/world.js) og [vegetasjonen](src/art.js) lar den opprinnelige skogen beholde nummereringen. Nye trær og bygg holdes unna haugen og [løpslinjene](src/runs.js).

### 0.49.1 · Levanger og Vinne

Levangerelva krysser hovedgata mellom fiskehandelen og krysset ved blomsterbutikken. Løpet er smalere forbi butikken. Ved Vinne tilpasses åkerkanten etter at rv. 72 er lagt inn. Dette bevarer rekkefølgen på trær og steiner i gamle lagringer.

### 0.49.0 · Sul og elveløp

[Veien til svenskegrensa](src/jamtland.json) følger N50-grunnlaget fra Vinne gjennom Sul og Sandvika. Forenklede svinger og lokale tilpasninger gir plass til hus, veiskilt og bruer. Avstikkeren går til [Olskjelda](https://www.pilegrimsleden.no/interessepunkter/olskilda-st-olavs-kilde-i-sul) ved 63,665981° N og 12,013773° Ø. Teksten ved bautaen bygger på sagnet hos Pilegrimsleden og [Store norske leksikon om Sul](https://snl.no/Sul_-_Verdal). Bålplassen og Einar er laget for spillet.

[Elveløpene](kart/elvelop.json) er et forenklet utdrag av [NVEs ELVIS](https://www.nve.no/kart/kartdata/vassdragsdata/elvenettverk-elvis/) i spillkoordinater. Hver linje går nedstrøms. Navnfeltet kan være tomt for korte utløp og sideelver. 74 linjer binder sammen tørre brudd og utløp, også ved Grønningselva, Tverråsjøan og Svarthugguvatnet. Løpene er justert lokalt ved blant annet Levanger, Munkeby og Skogn for å gå utenom bygninger og gjøremål. Skardstjønna i Frosta bruker Kartverkets stedsnummer 316034.

Kjør `kart/elver.py` etter `kart/vann.py` for å bake forbindelsene, oppdatere navnene i `src/fiskevann.json` og lage `src/elver.json` med bredder, høyder, strøm og kartlinjer. Behold det underliggende laget `src/vann.json` for å kunne gjenskape plasseringen av eldre trær. Bruene følger veibanen der den skjærer vannflaten. Gangbrua rundt Hovatnet er en kort, egen strekning.

Spillkartet i 0.14 har 14 hovedmål og sju interessepunkter. Skissen under ble laget før Verdalsøra kapell og de to industristedene kom med.

![Frosta, Levanger og Verdal med 13 hovedmål og fem interessepunkter](kart/kartskisse.png)

## Filer og kildegrunnlag

| Fil | Innhold |
|---|---|
| [Kartskisse](kart/kartskisse.png) | Røde kirker, fem lilla interessepunkter og et forstørret utsnitt av Levanger sentrum. De to tårnene har omtrentlige posisjoner. |
| [Oppdatert GeoPackage](kart/kirkereisen-14.gpkg) | 11 kartlag i ETRS89 / UTM 33N, EPSG 25833. Kommuner, fjord, innsjøer, elver, bebyggelse, veger, ferje, høydepunkter, tettsteder, hovedmål og interessepunkter. |
| [Høydekart](kart/kirkepass-relieff-40m.tif) | GeoTIFF, 40 m rutenett i EPSG 25833. Høyde i hele meter. Hav er 0 og områder uten data har verdien −9999. |
| [14 hovedmål](kart/kirkepass-14-reisemal.geojson) | Koordinater i WGS84 med lengdegrad først, UTM-felt og terrenghøyde fra DTM1 ved kartpunktet. |
| [Fem interessepunkter](kart/kirkepass-5-poi.geojson) | Samme koordinatrekkefølge, bokstav, stabil ID, kategori, kartkilde, presisjon og terrenghøyde. |

Åpne GeoPackage og GeoTIFF sammen i QGIS. Vis først relieffet og legg vann, veier, ferje og mål over. Bruk feltene `navn`, `bokstav` og `presisjon` som etiketter. De 11 tettstedspunktene er omtrentlige og bygger på utvalgte steder i SSBs oversikt for 2026. Vannflater ved kommunegrensene kan være avskåret. Bruk kartlaget Fjord til å skille sjø fra lavt land.

## Okkenhaug og Leksdalsvatnet

I 0.47.0 følger [de to nye veiene](src/tomtvatnet.js) fylkesvei 6884 fra Mule i N50-grunnlaget og Hallanvegen, Øverbygda, Tomtvassvegen og Kolbergvegen fra Markabygda. Sistnevnte er forenklet fra [Statens vegvesen, Nasjonal vegdatabank (NVDB)](https://dataut.vegvesen.no/nb/dataset/nasjonal-vegdatabank), Norsk lisens for offentlige data (NLOD). Kartet og spillverdenen bruker den samme linjen. Svinger, elvekryssingen og innkjøringene er tilpasset plasseringen av hus, vann og kirkegårder i spillet.

[De 50 nye myntene](kart/tomtvatnet-coins.json) legges til etter de gamle i [generatoren](kart/funn.mjs). En gullsau er flyttet et stykke unna den nye veien. Den beholder samme plass i lagringen.

Ved Leksdalsvatnet åpner [kartgeneratoren](kart/generer.py) en passasje over kommunegrensen rundt nordenden med interpolerte høyder. Bare celler utenfor den gamle grensen skifter type. Vannflaten og høydene er uendret.

## Hovatnet

Fra 0.43.0 kan spilleren gå langs hele sørbredden av Hovatnet. [Kartgeneratoren](kart/generer.py) åpner et lite område med interpolerte høyder utenfor kommunegrensen. Dette er en tilpasning for spillet. Strandlinjen, veiene og kildefilene er uendret. Den samme utvidelsen vises i reisekartet. Hytta har fått en passasje langs vestveggen.

## Hovedveiene på Ytterøy

I 0.41.0 er fylkesvei 6890 og 6892 hentet fra `Nummererte_veger` i [GeoPackage-filen](kart/kirkereisen-14.gpkg). De oppdelte linjene er koblet sammen til en vestre og en østre rundvei og forenklet i [ytteroy.js](src/ytteroy.js). Ved kirkegården og ferjeleiet møter de spillveien fra før. Noen kystsvinger er flyttet innover for å holde hele veibredden på land. Hus, gårder og innkjørsler er komponert for spillet.

## Verdalsøra kapell

[Kapellet i Volhaugvegen 27](https://sikirken.no/Artikler/Artikkeldetaljer/ArticleId/146/Verdalsora-kapell) er lagt til sist med ID `verdalsora` og nummer 14. [Kartpunktet](https://mapcarta.com/W557738048) ved 63,79987° N og 11,49532° Ø kommer fra [© OpenStreetMap-bidragsytere](https://www.openstreetmap.org/copyright) via Mapcarta. [Kartverket DTM1](https://ws.geonorge.no/hoydedata/v1/punkt?koordsys=4326&ost=11.49532&nord=63.79987) gir 25,69 moh. i terrenget. De opprinnelige [13 målene](kart/kirkepass-13-reisemal.geojson) og [kartlagene](kart/kirkepass-kartlag.gpkg) beholdes som kilder til [utvidelsen](kart/verdalsora.py).

## To industristeder og ti varder

De nye spillkoordinatene ligger i [landmarks.js](src/landmarks.js). Anleggene er stiliserte miniatyrer. Sentrene er tilpasset kystlinjen og gangbar grunn i spillet. Kartmerkene viser anleggene, og retningspila leder mot besøksområdet.

- F er [Aker Solutions Verdal](https://www.akersolutions.com/contact/offices/europe/norway/verdal/) ved Hamnevegen 7 på Ørin. Verftshallen, krana og stålunderstellet er inspirert av [industriparken](https://verdalindustripark.no/bransjer-og-bedrifter/aker-solutions-i-verdal/) og [verftsbilder](https://ventherm.com/cases/offshore/aker-verdal/).
- G er [Norske Skog Skogn](https://www.norskeskog.com/about-norske-skog/business-units/norske-skog-skogn/) på Fiborgtangen. Se [kommunens planbeskrivelse](https://www.levanger.kommune.no/_f/p1/id8e806a2-8f1f-403e-b6c4-ea100f24f6cd/planbeskrivelse-norske-skog-skogn-23122022pdf.pdf#page=5) og [fabrikkfoto](https://snl.no/Nordenfjelske_Treforedling).

Vardene på [Hårskallen](https://ut.no/turforslag/1113685/harskallen-levanger-kommune) og Hermannssnasa står like ved de tidligere toppunktene slik at spilleren fortsatt kan nå begge sauene. De gir egne minner uten å telle i besøkslisten.

I 0.45.0 står de to sauene rundt ti spillenheter unna de gamle toppene. De åtte nye vardene er plassert etter Kartverkets stedsnavn og N50-høydepunkter, med små justeringer for gangbart underlag. Høyden i trimboka beskriver turmålet i virkeligheten. Spillterrenget er glattet ut. Varder og illustrasjoner er frie tolkninger.

- [Korshylla og Bølåskammen](https://visitinnherred.com/ytteroy-trondheimfjordens-perle) på Ytterøy.
- [Storheia](https://snl.no/Frosta) ved Frosta, [Bukkhaugen](https://ut.no/turforslag/1114766/tur-til-bukkhaugen-levanger-kommune) ved Skogn og [Stokkvola](https://ut.no/turforslag/115333/stokkvola) i Åsen.
- [Marsteinsvola](https://www.steinkjerleksikonet.no/marsteinsvola) ved trekommunegrensa, [Hærvola](https://ut.no/turforslag/1113717/fottur-til-hrvola-fra-holmlitjnna) og [Storhavren](https://ut.no/turforslag/1113719/storhavren) i Verdal.

## Fem opprinnelige interessepunkter

| ID | Grunnlag | Terreng ved punkt |
|---|---|---|
| logtun | N50-bygningspunkt ved Logtun kirke | 31,3 moh. |
| tautra-ruin | Tautra kloster i Kartverkets stedsnavnregister | 17,6 moh. |
| munkeby | Klosterruinen ved Okkenhaug er tolket som Munkeby kloster. De moderne mariaklostrene er egne steder. | 42,4 moh. |
| tautra-taarn | Foreløpig punkt ved bygning på Tautra gravplass | 5,8 moh. |
| gevik | Foreløpig punkt ved Jevikkjerka på gravplassen ved Ekne | 73,6 moh. |

Bekreft de to tårnenes posisjoner med fellesrådet før presis plassering. Oppdater da både GeoJSON og GeoPackage, hent terrenghøyden på nytt og korriger kartskissen. Punktverdiene er høyder i terrenget, ikke høyden på bygningene. De 18 opprinnelige punktene er kontrollert mot kommune og vannflater. Dataene er til spillplanlegging.

## Fra kart til modell

[Generatoren](kart/generer.py) bygger [det ferdige spillkartet](src/kartdata.json) fra de medfølgende kartfilene. Spillet og reisekartet bruker samme høyder, terrengtyper og stinett. Originalfilene forblir uendret.

- Referansepunktet ved Levanger kirke ligger ved 317230,88 øst og 7073916,23 nord i EPSG 25833. X går østover, Z sørover og Y opp. Én spillenhet tilsvarer 40 m i horisontalplanet og 18 m i høyden. Dette gjør høydeforskjellene omtrent 2,2 ganger tydeligere.
- GeoTIFF-en med 40 m rutenett er interpolert fra utvalgte N50-kurver, høydepunkter, kyst og innsjøer. Spillversjonen har et glattet rutenett på 80 m. Høydene lagres i halve meter. De 19 målene i terrenggrunnlaget har avrettet grunn med høyde fra DTM1 ved kartpunktet. Punktkontrollen sier ingenting om nøyaktigheten mellom målene. Terrenget kan avvike særlig nær kartkantene.
- Vannflater, innsjøhøyder og elver kommer fra kartlagene. Stiene beregnes med A* som favoriserer nummererte veier og små høydeforskjeller. De forenkles og får bruer ved kryssing av vann. Moloen, Tautras smale landparti, sentrumsgatene i Levanger, plasseringen av Levanger kapell, kaiene og ferjeleia er tilpasset spillbarhet. Bygninger er forstørret for å være synlige. Stedsnavn underveis viser omtrentlige områder.
- [Veibyggingen](src/roads.js) slår sammen felles strekninger før den tegner veibanen. Når en rute følger samme vei fram og tilbake, som ved Markabygd, fortsetter veien gjennom svingene. Begge veikantene følger sirkelbuer med felles sentrum. Radien tilpasses avstanden til neste sving. I kryss og svært krappe svinger fyller trekanter ut ytterbuen mellom veiene.
- Hvert tverrsnitt er vannrett. Største stigning langs senterlinjen er 18 % i spillverdenen. Kryss deler høyde, og terrenget under veien jevnes ut. Veibanen og ganghøyden beregnes fra de samme trekantene. Dette er lokale tilpasninger i spillmotoren.
- Tautra klosterruin til Vera kirke er omtrent 2868 spillenheter langs hovedstien. Med 6,9 enheter per sekund gir det 6 min 56 s. En simulert tur med styring og avrunding til hele bilder tok 6 min 58 s. Stopp og avstikkere kommer i tillegg.

### Ekne–Frosta og Levanger

Fra Ekne kirke følger rute 13 en forenklet utgave av fylkesvei 6818 i N50-laget `Nummererte_veger`. Veien møter hovedveien øst for Frosta kirke. Se også [Visit Frosta om adkomst via Ekne](https://visitfrosta.no/besok-oss/). Hovedruten gjennom Levanger går østover gjennom trehusbyen. I spillkoordinater står Levanger kapell ved (42, 13,4) sør for veien. Inngangen vender nordover. Avstanden er utvidet for å gi plass til butikkene. Originalkoordinatene ligger fortsatt i GeoJSON. Vera kirke har oppdatert navn i 14-målsutgaven.

Hårskallen bruker trigonometrisk punkt 327377,26 øst og 7062891,20 nord fra Kartverkets N50-lag `Hoydepunkter` på 735 moh. [Funnkartet](kart/funn.mjs) sjekker tilgjengelighet fra veinettet. Av 500 mynter ligger 322 på eller langs veibanen, 128 et stykke unna og 50 minst 25 spillenheter fra veien.

Starten i Levanger og alle variantene av Gudruns leteområde er fri for mynter og sauer. Ti mynter er flyttet ut på veiene mot Skogn, Mule og Okkenhaug. De to sauene står ved innfartsveiene fra Skogn og Mule. Funnene beholder plassene sine i lagrede spill. Ved de øvrige kirkene og kapellene finnes det fortsatt en sau i nærheten av kirkegården.

### Hermannssnasa

[UT.no](https://ut.no/turforslag/1113148) oppgir 1 035 moh. og omtaler Hermannssnasa som den nest høyeste toppen i Verdal. Den ligger på grensen til Meråker ifølge [Visit Innherred](https://visitinnherred.com/en/mountain-hikes-in-innherred). [Peakbook](https://peakbook.org/no/peakbook-element/2465/no/Hermannssnasa.html) angir UTM 32V 639359 7059202. I EPSG:25833 blir det 342127,73 øst og 7060071,31 nord. På spillkartet tilsvarer dette x = 622,42 og z = 346,12.

Det glatte 80-metersrutenettet ga 1 017 moh. på sitt høyeste. [Verdensmodellen](src/world.js) justerer de siste høydemetrene rundt toppen uten å flytte kartgrensen. Det er høyeste punkt i det spillbare utsnittet. [Verdal kommune](https://www.verdal.kommune.no/om-kommunen/om-verdal-kommune/) oppgir Løysmundhatten på 1 090 moh. som kommunens høyeste fjell. Det ligger nord for utsnittet.

### Elver og fjord

[Vannlaget](src/vann.json) bruker en avstand til bredden per 40 m. [Vanngeneratoren](kart/vann.py) tegner N50-elver i et 10 m rutenett, utvider smale løp og glatter kantene før lagring. Elvebunnen og breddene er tilpasset spillmålestokken. Vann og gress møtes langs samme linje som spilleren stoppes ved utenfor veier og bruer.

[Fiskevann](src/fiskevann.json) lages samtidig med vannlaget. For hvert vått innsjøpunkt finner generatoren nærmeste N50-polygon fra laget `Innsjoer` med den samme nedre arealgrensen på 12 000 m² som terrengkartet. Spillet har 387 innsjøer og tjern. N50-uttrekket har navn på 52 av dem. [Navnesøket](kart/vannnavn.py) fyller inn 156 til fra Sentralt stedsnavnregister når ett entydig norsk hovednavn har et punkt inne i vannflaten. Flere vann kan ha samme navn. Arealet i hektar tilhører polygonet, slik at kantutjevning i spillet ikke skal påvirke størrelsen på fisken.

Spillet viser 26 ulike elvenavn. N50-elvene i kartpakken mangler navn. Vi sammenholder hver spillrute med NVEs elvenett innen 110 meter og deler vassdragene i lokale strekninger. Blant annet bruker vi [Levangerelva slik kommunen skriver det](https://www.levanger.kommune.no/tjenester/natur-klima-og-miljo/vannforvaltning/levangerelva/) og skiller [Verdalselva fra Inna og Helgåa ved Vuku](https://www.nve.no/om-nve/nves-listefoerte-kulturminner/vassdragstekniske-anlegg/forbygninger-mot-erosjon-og-skred-i-helgaa-ved-roesgrenda/). Grensene er omtrentlige ved samløp og små sidegrener. Eidsbotn og Trondheimsfjorden bruker fortsatt områdegrenser. Spillet bruker en generell betegnelse der navnet mangler. Art, fiskestørrelse og vak er spillregler. Kartet viser ingen fiskerettigheter eller virkelige bestander.

Strømretningen er et anslag fra elvas form og terrenghøydene. Algoritmen følger hver sammenhengende elv mot et lavpunkt, med større vekt på midten av brede løp. Hastighet, farger og forekomsten av hoppende fisk er visuelle valg for spillet.

### Fri seiling

I Levanger ligger seilbrygga øst for ferjekaia, på samme side av elva som kirka. [Landpunktet](src/regatta/harbors.js) er `[8, -16]`. Båten ligger ved `[8, -21.5]` og seiler ut mot nord, godt klar av [fergeruta](src/world.js).

[Sjøkartet](src/regatta/chart.js) viser ni brygger. Utgangspunktet ligger vest for ferja på Ytterøy. Du kan oppdage to andre brygger på øya og én ved hvert av stedene Levanger, Verdalsøra, Skogn, Ekne, Frosta og Tautra. [Bryggene](src/regatta/harbors.js) er plassert for spillet. Landpunktet er starten på gangbanen, og seilbåten ligger på tvers ved enden. [Bryggemodellene](src/regatta/piers.js) bruker samme høyder som vandreren. [Spillverdenen](src/world.js) regner også den ytterste delen av brygga som en del av øya den tilhører.

Zoom inn på [kartet på land](src/atlas.js) for å finne de ni bryggene. Hver brygge har en tom seilbåt. Du kan gå om bord også ved første besøk. Bare hovedbrygga på Ytterøy er kjent fra start. De øvrige teller som oppdaget både ved avreise og ved ilandstigning. [Reisen](src/merge-journey.js) husker oppdagelsene på tvers av enheter. Besøk i [adminprøvene](README.md#prøvemeny) varer bare ut prøven.

[Veiviseren](src/regatta/cruise.js) beregner ruter i fjorden med svingrom ved grunner, ferjer og brygger. Pila følger [kameravinkelen](src/regatta/look.js) og peker mot neste etappe. Bare roret styrer kursen. Ved en grunnstøting langt fra brygga kan båten rygge ut i eget kjølvann.

### Ytterøy rundt

Du kan velge [regatta eller fri seiling](README.md#fri-seiling) ved alle ni bryggene. Fra Ytterøy øst, Ytterøy vest og de seks bryggene ellers i fjorden fører [veiviseren](src/regatta/cruise.js) deg til startlinja i sjøen. Det gule flagget på [sjøkartet](src/regatta/chart.js) er et eget mål. Velger du brygge nummer 1, går ruta til land ved ferjekaia i stedet. Nedtellingen utløses når båten er mellom bøyene og høyst en halv båtlengde fra startlinja. Bruk av Auto på vei dit teller med i [regattaklassen](README.md#ytterøy-rundt). Klokka starter etter nedtellingen.

[Seilbåten](src/regatta/race.js) ligger i vannet ved `[-158.35, -153.15]` utenfor odden drøyt ti spillmeter vest for ferjerampa på Ytterøy. Vandreren kan gå om bord innen 4,6 spillmeter. [Vis vei](src/regatta/log.js) og [prøven](src/trials.js) bruker samme punkt på land ved `[-158.35, -157.1]`. Fra fastlandet går veien via ferja i Levanger. [Reisen](src/checkpoint.js) husker målet om du tar en pause underveis.

[Banen](src/regatta/race.js) har start og mål ved `[-142, -128]`. Den går først østover og deretter mot klokka rundt øya. De 15 portene er 17 spillmeter brede. [Bøyene](src/regatta/model.js) vises også fra land. [Testene](tests/regatta.test.mjs) sjekker hele portbredden, vannet mellom portene og at banen omslutter Ytterøy kirke én gang.

### Kajakk på Verdalselva

[Kajakken](src/kayak/vuku.js) flyter på nedsiden av brua ved Vuku kirke, ved `[562.1, -42.25]`. Handlingen vises innen 3,65 spillmeter når vandreren stopper. Ved målgang kan spilleren gå i land øst for målporten. Spillet sjekker at bredden og det første skrittet mot Verdalsøra kapell er fri. Hvis hele bredden er blokkert, går turen tilbake til Vuku.

[Løpslinja](src/verdalselva.json) er hentet fra sammenhengende vann med god avstand til land i spillkartet, glattet gjennom svingene og flyttet litt ut fra veien nedenfor Vuku. [Banen](src/kayak/course.js) måler bredden mot vannkanten og veidekket. Kartets målestokk og portavstander gjelder bare spillet. Målet ligger seks spillenheter før siste punkt på linja.

[Kajakkløypa](README.md#kajakk-på-verdalselva) gir [terrengvisningen](src/terrain.js) en egen kopi av veiene ved elva. Ved 294,5 og 439,7 spillmeter følger undersiden av bruene et lokalt vannplan med omtrent 1,26 spillmeter fri høyde. [Padleren og kameraet](src/kayak/river.js) går lavere under bruene. [Testene](tests/kayak.test.mjs) sjekker skrog, padletak, modellens høyde og kamera mot brudekket. Gangveier, fiskeplasser, vannlag og spillerbygde bruer i hovedspillet er uendret.

### Veivisning

[Skiltene](src/signs.js) bruker egne tegninger etter bildeeksemplene fra Statens vegvesen i Store norske leksikon. Se [tabellvegviser 711](https://snl.no/Tabellvegviser_-_trafikkskilt), [vanlig vegviser 713](https://snl.no/Vanlig_vegviser_-_trafikkskilt), [avstandsskilt 725](https://snl.no/Avstandsskilt_%E2%80%93_vegvisning_-_trafikkskilt) og [stedsnavnskilt 727](https://snl.no/Stedsnavnskilt_-_trafikkskilt). De hvite tavlene peker mot lokale mål. Stedsskilt har hvit tekst på blå bunn. Avstandsskiltene har en varmere guloransje tone enn de vanlige gule skiltene.

På lange strekninger er det normalt omtrent 3,2 spillkilometer mellom tavlene. Terrenget kan flytte dem et stykke i begge retninger. Tallene viser gjenværende veilengde avrundet til hele kilometer etter spillets horisontale målestokk. Vi teller fra plasseringen på veien til et valgt punkt i neste bygd eller tettsted. Veiforløp, avstander og skiltplasseringer er tilpasset spillet.

### Bygg kartet på nytt

Vanlig spillbygg bruker de tre ferdige JSON-filene. Etter endring av kartgrunnlaget kan kartet genereres fra prosjektmappen med Python 3.12. Bruk gjerne et eget virtuelt miljø.

```sh
python -m pip install -r kart/requirements.txt
python kart/verdalsora.py
python kart/generer.py
python kart/vann.py
python kart/elver.py
npm ci
node kart/funn.mjs
npm test
npm run build
```

Når vannkartet bygges på nytt, henter `kart/vannnavn.py` offentlige kartdata og mellomlagrer dem i `dist/vannkilder`. Bruk en tom mellomlagerkatalog ved oppdatering av kildene. Vanlig bygg, testing og spilling bruker de ferdige navneoppslagene fra `src/fiskevann.json`.

### Modellreferanser

[Levanger kirke i Blender](blender/levanger.py) er en egen tolkning av eksteriøret med pusset fasade, teglinnramming, sideplassert tårn, ur, spir og vindusrosetter. Proporsjonene er anslått etter [fasadefoto](https://commons.wikimedia.org/wiki/File:Levanger_kirke_2016.jpg), [sidefoto](https://commons.wikimedia.org/wiki/File:LevangerChurch.jpg) og [et annet eksteriørfoto](https://commons.wikimedia.org/wiki/File:Levanger_kirke.jpg). Se også [Norske kirker om Levanger](https://www.norske-kirker.net/trondelag/levanger-kirke/). Fotografiene brukes bare som referanse.

[Verdalsøra kapell i Blender](blender/verdalsora.py) har hvite vegger, mørk trekledd gavl, et smalt vindu, spir og sidefløy. Fasaden og proporsjonene er tolket etter [fasadebildet](https://commons.wikimedia.org/wiki/File:Verdals%C3%B8ra_kirke.jpg) og [Norske kirker](https://www.norske-kirker.net/trondelag/verdalsora-kapell/). Avkjørselen i spillet er laget for å knytte kapellet til veinettet.

[Kirkene i 0.12](KIRKER.md) har egne modeller med lenker til fotogrunnlaget. Alstadhaug står med langsiden mot ankomsten. Oktogonen ligger mot øst. Gangareal og kamera tar høyde for den bredere fasaden. Kartpunktene og besøksradiene er uendret. Noen kirkebygg er flyttet litt bakover på tomten for å gi plass til grusgang og port. [Kirkegårdene](src/churchyards.js) følger terrenget i spillverdenen.

## Kilder og kreditering

- © Kartverket, [Sentralt stedsnavnregister](https://kartverket.no/api-og-data/stedsnavndata) for Frosta, Levanger og Verdal. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Navnepunkter er knyttet til vannflater.
- NVE, [ELVIS elvenett](https://kart.nve.no/enterprise/rest/services/Elvenett1/MapServer/layers). [Norsk lisens for offentlige data](https://data.norge.no/nlod/no/2.0). Navngitte linjer er omarbeidet til lokale navn på spillkartet.

- © Kartverket, [N50 Kartdata](https://kartkatalog.geonorge.no/metadata/uuid/ea192681-d039-42ec-b1bc-f3ce04c189ac) og [Stedsnavn](https://kartkatalog.geonorge.no/metadata/uuid/30caed2f-454e-44be-b5cc-26bb5c0110ca), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kommuneuttrekk 5036, 5037 og 5038. Lagene er valgt ut, bearbeidet og kombinert til denne skissen.
- Kartverket, [punktdata for terrenghøyde](https://ws.geonorge.no/hoydedata/v1/), DTM1. [Høydedata i Geonorge](https://kartkatalog.geonorge.no/metadata/uuid/91bd03b1-54b5-4393-9fd0-3c927b4bb608).
- Statistisk sentralbyrå, [Tettsteders befolkning og areal](https://www.ssb.no/befolkning/folketall/statistikk/tettsteders-befolkning-og-areal), 2026. Folketallene gjelder tettsteder. Kartpunktene er egne tilnærminger.
- [Three.js r180](https://threejs.org/) under MIT-lisens. Lisensen følger bygget. Spillmodeller og lyd er laget for denne skissen.

## Skjækerfossen og gruvegangen i 0.35

[Kartverkets stedsnavnregister](https://ws.geonorge.no/stedsnavn/v1/sted?sok=Skj%C3%A6kerfossen&knr=5038&utkoordsys=25833) har sted 14492 ved 353745,92 øst og 7082290,56 nord i ETRS89 UTM 33. Det tilsvarer (912,876, −209,358) i spillet. [NVE beskriver samløpet med Helgåa](https://www.nve.no/vann-og-vassdrag/vassdragsforvaltning/verneplan-for-vassdrag/trondelag/127-1-verdalsvassdraget/). Fossefallet ligger like oppstrøms for punktet. Høydene rundt kanten er justert lokalt for å få frem fallet i det grove terrengnettet. Formen med et bredt hovedløp og smalere løp mellom steinene bygger på [bildet hos Visit Innherred](https://visitinnherred.com/opplevelser/skjaekerfossen-2).

Ved fossen lå det en smeltehytte. [Verdalsguiden omtaler nikkelgruvene lenger inne i dalen](https://verdalsbilder.no/verdalsguiden.php?s_DelKap=&vgPage=5&vgPageSize=5). Gullgruva i spillet er oppdiktet og lagt nær veien. Fiskeslag og størrelse i kulpen er valgt for spillet.
