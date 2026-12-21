# Kirkene i Kirkereisen 0.12

[Se de tretten modellene ved lansering av 0.11](dist/kontroll/Kirkene-11.jpg) eller åpne [arbeidsfilen i Blender](dist/blender/Kirker-4.blend). [Python-programmet](blender/kirker.py) bygger dem på nytt. Modellenes navn følger ID-ene i [spillverdenen](src/world.js). Spillet inneholder bare egen geometri og farger. Bildene nedenfor er eksterne referanser.

## Ytterøy og kirkegårdene i 0.12

[Den reviderte modellen av Ytterøy kirke](dist/kontroll/Ytteroy-12.jpg) følger brukerens bilde av tårn og langside. Den lille døren som tidligere sto på høyre side, er fjernet. Tilbygget er flyttet fram til tårnet og har smalt vindu og skråtak. Hovedinngangen har rød fløydør og overbygg med skråstøtter. Den motsatte langsiden er forenklet etter den fotograferte siden. Referansebildet følger ikke med spillfilen eller ZIP-filen.

De femten uteområdene er tilpasset veier og terreng i spillet. Murene, portene og de 218 gravminnene er fritt utformet. Ingen personopplysninger brukes. [Blender-filen](dist/blender/Kirkegard-1.blend) har seks gravminner og tre sett med portstolper, grinder og mur. [Oversikten over Stiklestad](dist/kontroll/Stiklestad-12.jpg) og [oversikten over kapellet](dist/kontroll/Kapell-12.jpg) viser spillmodellene med et eget kontrollkamera. Se også [kapellet i mobilvisning](dist/kontroll/Mobil-12.jpg).

## Alstadhaug

[Store norske leksikon](https://snl.no/Alstadhaug_kirke) beskriver hvordan det åttekantede tilbygget går inn i koret, slik at seks sider er synlige utenfra. Se også [sørportalen og takrytteren](https://alfredbamse.no/images/2016_26_08_Steinkjer/2508_2.jpg) og [Visit Innherred](https://visitinnherred.com/opplevelser/alstadhaug-kirke).

I [spillet](dist/kontroll/Alstadhaug-11.jpg) kan du følge sørsiden rundt til høyre. Østenden har egen sokkel, en vannrett steinlist, søyler i hjørnene, smale vinduer og et åttedelt tak. Velg objektet `Oktogon` under `alstadhaug` for å redigere dette partiet separat.

## Bildegrunnlag og modellvalg

| Bygg | Kjennetegn i spillet | Referanser |
| --- | --- | --- |
| Alstadhaug kirke | Kalkede vegger, sørportal med to dører, dåpshus og separat oktogon i øst. | [Nordside](https://media.snl.no/media/144370/standard_compressed_alstadhaug-kirke_1008.jpg) · [Østparti](https://media.snl.no/media/144376/standard_compressed_alstadhaug-kirke_1014.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/alstadhaug-kirke/) |
| Levanger kapell | Lav gavl, inngang under tak og en frittstående klokkestøpul. | [Støpul](https://www.sikirken.no/Portals/0/1920px-Levanger_kirkegaard.jpg) · [Kirkegård](https://www.gravplass.no/globalassets/fellesrad/s%C3%B8r-innherad/bilder/kirker%20og%20gravplasser/gravplasser/levanger/levanger%20gravplass%20ovenfra%202025.jpg) |
| Ytterøy kirke | Grønt spir over fire gavler, spissbuevinduer, smalt tårntilbygg og rød hoveddør. | [Historisk bilde](https://lokalhistoriewiki.no/images/No-nb_digibok_2012111406109_0621_3.jpg) · [Kirken](https://upload.wikimedia.org/wikipedia/commons/1/1e/YtteroyChurch.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/ytteroy-kirke/) |
| Ekne kirke | Okerfarget listverk, høye rektangulære vinduer og grønn tårnhette. | [Kirkegård](https://www.ekneinfo.com/uploads/1/8/9/0/18909273/img-4235_orig.jpg) · [Ekneinfo](https://www.ekneinfo.com/uploads/1/8/9/0/18909273/1682534_2_orig.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/ekne-kirke/) |
| Åsen kirke | Parvise åpninger i tårnet, mørkt spir og små gavler over sideinngangene. | [Fasade](https://imgcdn.geocaching.com/cache/0eed7214-1b11-4dc1-b5cb-18821ed2c4bd.jpg) · [Kirken](https://upload.wikimedia.org/wikipedia/commons/d/d8/%C3%85sen_kirke.jpg) |
| Frosta kirke | Korsplan med vindusgrupper i sidegavlene og høy åttekantet klokkestue. | [Kirken](https://img.geocaching.com/c99c4a56-0bba-465b-a697-57e7e6112f43.jpg) · [Omgivelser](https://media.snl.no/media/233907/article_topimage_frosta.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/frosta-kirke/) |
| Markabygd kirke | Mørke bånd, brede tårnvegger, åttekantet klokkestue og irrgrønt spir. | [Kirkestue og kirke](https://www.pilegrimsleden.no/assets/pois/_1200x630_crop_center-center_82_none/Markabygda_kirkestue.jpg?mtime=1578994968) · [Annen vinkel](https://www.pilegrimsleden.no/assets/images/_1200x630_crop_center-center_82_none/Markabygda-kirkestue-1.JPG?mtime=1589187429) |
| Okkenhaug kirke | Smalere tårn, spissbuevinduer og små påbygg ved tårnet og koret. | [Historisk bilde](https://upload.wikimedia.org/wikipedia/commons/6/66/Okkenhaug_kirke_DEX_PR_014608.jpg) · [Kirkesøk](https://res.cloudinary.com/kirkesok/image/upload/w_700/v1523941963/171900401/2CE6FD0BBE31D0C21F87DAB67FB482FF.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/okkenhaug-kirke/) |
| Vinne kirke | Avlange åttekantede yttervegger, spisse vinduer og eget tårn ved inngangen. | [Vesttårn](https://upload.wikimedia.org/wikipedia/commons/d/df/Vinne_church_1.jpg) · [Flyfoto](https://verdalsbilder.no/cpg1410/albums/uploads/Vinne/VinneKirke200aar/VinneKirke200aar_DJI_0021.JPG) · [Norske kirker](https://www.norske-kirker.net/trondelag/vinne-kirke/) |
| Stiklestad kirke | Ulike steinfarger, rødt tak, mørk takrytter og små påbygg. | [Langside](https://assets.simpleviewcms.com/simpleview/image/fetch/c_fill%2Ch_1080%2Cw_1920/f_jpg/q_65/https%3A/media.newmindmedia.com/TellUs/image/%3Ffile%3D50F5033D5676A693531A60DDB3B12F53AC1BF2EC.jpg%26dh%3D400%26dw%3D800%26t%3D4) · [Gavl](https://upload.wikimedia.org/wikipedia/commons/c/c6/Stiklestad_kirke.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/stiklestad-kirke/) |
| Vuku kirke | Rødmalt panel, rødlig tak, høye småvinduer og mørk åttekantet takrytter. | [Langside](https://media.snl.no/media/255683/standard_compressed_Vuku.02.png) · [Skråvinkel](https://media.snl.no/media/255684/standard_Vuku.03.png) · [Norske kirker](https://www.norske-kirker.net/trondelag/vuku-kirke/) |
| Vera kirke | Lite hvitt skip, rett kor, røde detaljer og takrytter ved inngangen. | [Inngang og langside](https://upload.wikimedia.org/wikipedia/commons/f/fd/Vera_kapell.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/vera-kirke/) |
| Logtun kirke | Tårnløs steinkirke med bratt skifertak, trevåpenhus og rundbuede vinduer. | [Pilegrimsleden](https://www.pilegrimsleden.no/assets/images/_1158x768_crop_center-center_none/53130/Logtun-kirke-HCB.jpg) · [Fortidsminneforeningen](https://fortidsminneforeningen.no/media/3exdedln/logtun.jpg) · [Norske kirker](https://www.norske-kirker.net/trondelag/logtun-kirke/) |

Levanger kirke og Verdalsøra kapell beholder sine tidligere Blender-modeller. Se [galleriet til Levanger kulturkirke](https://levangerkulturkirke.no/galleri/) og [Sør-Innherad om Verdalsøra kapell](https://sikirken.no/Artikler/Artikkeldetaljer/ArticleId/146/Verdalsora-kapell). Logtun er fortsatt et eget interessepunkt i passet.

## Hva er anslått?

Bygningene er stiliserte miniatyrer. Høyder, vindusstørrelser, dører, dekor og farger er tilpasset spillkameraet. Fasader som er skjult av trær eller mangler på bildene, er forenklet. Dette gjelder særlig selve bygget ved Levanger kapell. For Vera er det hovedsakelig inngangen og den ene langsiden som er dokumentert. Kirkenes orientering i terrenget følger ankomsten i spillet.
