# Lyden av Kirkereisen

Ved kirketrærne og ved juletrær spilleren planter selv, spiller en spilledåse **Du grønne, glitrende tre, god dag** av C. E. F. Weyse (1833). Melodien er lagt inn etter [notene til salme 52 hos Den norske kirke](https://www.kirken.no/contentassets/0e0ebd671c7b4ef1ab164cd0b354e271/du%20gr%C3%B8nne%20glitrende%20n13%2052.pdf). Spillet lager klokkeklangen i Web Audio. Nærmeste juletre styrer lydstyrken. Det er en liten pause mellom hvert vers. I 0.55.0 ble «så» i «ser så gjerne» rettet fra D til C i Ess-dur og tempoet satt ned fra omtrent 73 til 66 punkterte firedeler i minuttet. [Spilledåsen](src/carol.js) bruker samme melodi ved alle trær og fortsetter ved egenplantede juletrær etter nyttår.

Nøklene i Vuku har en kort, retningsbestemt klirring. Fire toner i Web Audio gir metallklang. Den store kirkenøkkelen klinger dypere enn de to små. Avstanden til den nærmeste nøkkelen som fortsatt mangler, styrer styrken og tiden mellom lydene.

[Lytt til 32 sekunder fra spillets lydmotor](dist/Lydproeve.mp3). Prøven setter sammen noen korte situasjoner. Først går du på grus, finner en mynt og hører klokkene. Etter seks sekunder nærmer du deg en sau ute i gresset. Fra tolv sekunder hører du elva og en fisk som hopper. Til slutt går du ut på kaia og tar ferja. Tiden mellom hendelsene er forkortet i prøven.

## Ytterøy rundt

[Hør starten og de to første portene](dist/Ytteroy-rundt.mp3) eller [prøv regattaen lokalt](dist/kontroll/Regatta.html). [Lydmiksen](src/regatta/sound.js) følger bare spillerens båt. Farten øker styrken og tempoet i bølgene. I en sving høres det ekstra skvulp på utsiden av båten. Vinden følger retningen og styrken du kjenner om bord, også når du vender mot vinden. Seilduken blafrer når bommen går over. Et kort horn markerer starten, en liten klokke hver port og et dunk med plask en grunnstøting.

Sound laget [måkene](lyd/kilder/gulls.mp3), [seilduken](lyd/kilder/sail.mp3) og [baugbølgen](lyd/kilder/bow.mp3). [Byggeskriptet](lyd/bygg.py) klipper ut to korte måkeskrik som veksler med 13 til 28 sekunders mellomrom. Retning, volum og tonehøyde varierer. Vind er filtrert støy fra Web Audio. Bølger, småplask, ferjehorn og treverk kommer fra opptakene nedenfor.

Lydknappen i regattaen og på land styrer samme [lydmotor](src/sound.js). Vind, vann og måker dempes ved pause, målgang og retur til kaia. Den vanlige lyden på land tar over når du går av båten.

## Maskinverksted

Tannhjul får et kort metallklikk og reimer en mykere lyd. Et låst drivverk gir fire raske slag. [Lydmotoren](src/sound.js) bruker eksisterende lydklipp og korte pulser fra Web Audio. Motorlyden følger hastigheten under prøvekjøring og fader ut når motoren stopper eller verkstedet lukkes.

## Fiskesnelle

I [lydmiksen](src/sound.js) lager korte pulser klikkene fra snella. Klikkene blir tettere under belastning. Når fisken tar snøre, høres også en kort høyere lyd. Hopp og landing bruker spillets eksisterende vannlyder. Spillet viser også belastningen på stanga og måleren når lyden er av.

## Oppdrag

Ricky bjeffer én gang når han er med på turen og spilleren kommer nærmere enn 12 spillenheter fra en kjeks som ennå ikke er funnet. Spilleren må mer enn 14 enheter unna før den samme kjeksen kan utløse et nytt bjeff. Litt variasjon i tonehøyden skiller bjeffene.

Pers gressklipper kan høres inntil 53 spillenheter unna. Når spilleren leter etter Bjørns klipper, bruker den samme lydkurve. I begge tilfellene følger panoreringen posisjonen. Ole har tre robotklippere med hvert sitt pip. Nærmeste robot sender et dobbeltpip, som forsvinner når den er hentet. Høytrykkspyleren bruker et raskere opptak av rennende vann mens spilleren holder inne.

## Gaveåpning

[Lyden av pakken](lyd/kilder/parcel.mp3) ble laget med Sound. Papiret rasler og et kort klirr følger stjernene. Lyden spilles én gang ved åpning når spilleren har lyden på.

## Feltopptak

Alle de 15 opptakene var merket [Creative Commons Zero (CC0)](https://creativecommons.org/publicdomain/zero/1.0/) på Freesound da de ble hentet. Tabellen lenker til hver enkelt lyd. Filene under `lyd/kilder` er MP3-utgavene fra Freesound-spilleren, med lydens nummer som filnavn.

| Bruk i spillet | Opptak på Freesound | Opphavsperson | Nummer |
|---|---|---|---|
| Fuglesang og skog | [Forest ambience with singing birds](https://freesound.org/people/priesjensen/sounds/488328/) | priesjensen | 488328 |
| Rennende vann | [Small brook, stream, water sound](https://freesound.org/people/SamsterBirdies/sounds/584269/) | SamsterBirdies | 584269 |
| Lett sildring i overflaten | [Trickling Water 1](https://freesound.org/people/Yoyodaman234/sounds/349074/) | Yoyodaman234 | 349074 |
| Bølger mot land | [Gentle small waves lapping on shore.wav](https://freesound.org/people/Alex_hears_things/sounds/352356/) | Alex_hears_things | 352356 |
| Gressklipper | [LawnMower_Idle_Close](https://freesound.org/people/KieranKeegan/sounds/431477/) | KieranKeegan | 431477 |
| Ferjemotor | [Diesel motor on Fishing Boat.MP3](https://freesound.org/people/Bansemer/sounds/35499/) | Bansemer | 35499 |
| Avgangssignal | [Ferry Horn](https://freesound.org/people/bone666138/sounds/398415/) | bone666138 | 398415 |
| Tre ulike brek | [Sheep bleat.wav](https://freesound.org/people/mikewest/sounds/414342/) | mikewest | 414342 |
| Rickys bjeff | [Single Dog Bark](https://freesound.org/people/kwahmah_02/sounds/277058/) | kwahmah_02 | 277058 |
| Fjellstøvler på grus | [Hiking Boot Footsteps on Gravel](https://freesound.org/people/Fission9/sounds/521588/) | Fission9 | 521588 |
| Gange i gress | [Footsteps grass.wav](https://freesound.org/people/jedg/sounds/505833/) | jedg | 505833 |
| Treff i tre, bankelyd og trinn på tre | [Hitting tree stump with axe.wav](https://freesound.org/people/MioMeg/sounds/707023/) | MioMeg | 707023 |
| Tre som kløyves | [Wood - Chopping 1](https://freesound.org/people/ldezem/sounds/386223/) | ldezem | 386223 |
| Fisk som plasker | [Fish Jumping Splash 1.wav](https://freesound.org/people/paulprit/sounds/507092/) | paulprit | 507092 |
| Dupp, napp og små plask | [Tiny Splash](https://freesound.org/people/dslrguide/sounds/321490/) | dslrguide | 321490 |

## Slik lages lydene

[Byggeskriptet](lyd/bygg.py) klipper og filtrerer opptakene, jevner ut nivåene og fletter endene sammen på de fire lydene som går i sløyfe. Det blander de to bekkene, legger litt tyngde i trinnene og gir ferjehornet et dypere leie. [Lydmotoren](src/sound.js) lager kirkeklokkene og melodiene for funn og belønninger direkte med Web Audio. Tonehøyde og rytme skiller små og store funn.

Den ferdige [lydbanken](src/lyd.json) inneholder 27 klipp i én komprimert lydfil med en tabell over hvor hvert klipp begynner og slutter. Spillet virker uten nettilgang. Du trenger bare å bygge lydbanken på nytt hvis du endrer lydopptak eller klipp.

Kjør disse kommandoene fra prosjektmappen med Python og Node installert. På macOS og Linux kan du bruke `python3` i stedet for `py -3`.

```sh
py -3 -m pip install numpy scipy imageio-ffmpeg
py -3 lyd/bygg.py
npm run build
npm test
```

## Prøv med hodetelefoner

- Lyden er på som standard i 0.18. Gå fra grusveien ved Levanger kirke ut på gress og videre til kaia. Stå stille mellom underlagene.
- Finn en sau, snu kameraet og gå nærmere. Når du tar sauen, skal brekingen vike for funnmelodien. Sauen skal være stille når du kommer tilbake.
- Besøk elvebredden ved Vuku. Lytt etter forskjellen mellom små napp og bitt mens du ser på duppen. Prøv både en for tidlig innsveiving og en fangst.
- Ta ferja til Ytterøy. Den skal tute én gang ved avgang. Motoren skal øke turtallet og roe seg før ankomst.
- Åpne og lukk kartet. Bytt fane og gå tilbake. Slå lyden av og på flere ganger og sjekk at det bare spilles ett lag med naturlyd.
