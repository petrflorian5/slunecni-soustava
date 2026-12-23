# Ověření misí

Původní protokol zachycuje verzi 32b9717. Novější testy včetně simulátoru popisuje [aktuální postup ověření](README.md#ověření-nových-funkcí). Panel se nyní jmenuje Srovnání.

[Spustit Sluneční soustavu](https://petrflorian5.github.io/slunecni-soustava/) · [Prameny, licence a metody výpočtů](README.md#prameny-a-práva)

Z původních dvanácti zkoušek zůstalo zachováno pořadí i ovládání. Přibylo pět průletů. Z celkových sedmnácti zkoušek devět splnilo kritérium, čtyři ho nesplnily a u čtyř zůstala přesná shoda neověřená. U fotografií hodnotím shodu záběru. U číselných zkoušek hodnotím vypočtenou veličinu podle zadání.

| Č. | Zkouška | Výsledek | Zjištění |
|---|---|---|---|
| 1 | Východ Země | neověřeno | Výřez LROC WAC má 4 096 × 2 048 px. Polohu Apolla 8 ve výšce 110 km odhaduji podle obzoru a kráteru Anders’ Earthrise. |
| 2 | Modrá planeta | neověřeno | Odhadnutá kamera a ilustrativní oblačnost. Historická oblačnost ze 7. 12. 1972 chybí. |
| 3 | Bleděmodrá tečka | nesplněno | Země zabírá méně než pixel. Bod je zvýrazněný a chybí rozptyl světla v optice Voyageru. |
| 4 | Saturn v protisvětle | neověřeno | Poloha Cassini podle Horizons. Předlohou je mozaika složená z více expozic. |
| 5 | Aldrin u Eaglu | neověřeno | Podle snímku GPN-2000-001102 odhaduji vzdálenost kamery na 38 m od modulu a 7,9 m od astronauta. Přesná poloha a úhel nejsou doložené. |
| 6 | Zatmění 12. 8. 2026 | splněno | Tři polohy středu stínu na elipsoidu WGS84 vycházejí v Grónsku (74,76° N, 27,95° W), u Islandu (65,10° N, 25,20° W) a ve Španělsku (43,30° N, 6,08° W). |
| 7 | Přechod Venuše | splněno | Dne 6. 6. 2012 v 01:29 UTC je střed Venuše 9,23′ od středu Slunce, uvnitř slunečního kotouče. |
| 8 | Velká konjunkce | splněno | Rozestup Jupiteru a Saturnu je 5,928′ dne 21. 12. 2020 v 18:20 UTC. |
| 9 | Artemis II | splněno | Nejmenší výška 6 544,54 km nad Měsícem. Největší vzdálenost 413 144,92 km od středu Země. |
| 10 | Voyager 1 u Jupiteru | splněno | 348 435,27 km od středu, 5. 3. 1979 v 12:04:36 UTC. |
| 11 | Přelety ISS | splněno | Pro 38 východů a západů v Praze, Brně a Madridu dne 22. 12. 2026 byla největší odchylka od Skyfieldu 0,009 s. Oba výpočty používají stejná data TLE. Skutečná chyba dráhy může být vyšší. |
| 12 | Výkon a velikost | nesplněno | První načtení webu se vešlo do 10 MB. Softwarové vykreslování v Chromiu nedosáhlo 30 ani 60 snímků za sekundu. Výkon telefonu a počítače s grafickou kartou zůstává neověřený. |
| 13 | Voyager 1 u Saturnu | splněno | 184 030,01 km, 12. 11. 1980 v 23:45:38 UTC. |
| 14 | Voyager 2 u Jupiteru | splněno | 721 375,46 km, 9. 7. 1979 v 22:29:01 UTC. |
| 15 | Voyager 2 u Saturnu | nesplněno | 160 691,26 km, 26. 8. 1981 v 03:24:05 UTC. Rozdíl proti požadovaným 160 678 km je +13,26 km. |
| 16 | Voyager 2 u Uranu | splněno | 107 154,19 km, 24. 1. 1986 v 17:58:52 UTC. |
| 17 | Voyager 2 u Neptunu | nesplněno | 29 236,03 km, 25. 8. 1989 v 03:55:40 UTC. Rozdíl proti požadovaným 29 241 km je −4,97 km. |

Všechny vzdálenosti Voyagerů se měří od středu planety. Při kontrole sporných dvou minim jsem znovu vyžádal z Horizons vektory sondy −32 po jedné sekundě vůči středům 500@699 a 500@899. Potvrdily obě vypočtené hodnoty. Aplikace uchovává hodnoty ze zadání pro porovnání. Vlastní polohy vycházejí z vektorů. Přes všech 24 hranic, kde se mění váha obou sad dat, se sousední sekundové průměry rychlosti lišily nejvýše o 0,022 m/s.

## Co se změnilo po srovnání se snímky

| Záběr | Předloha | Úpravy a zbývající rozdíly |
|---|---|---|
| Saturn V a věž 39A | Fotografie startu Apolla 11, časová osa SP-4029 a profil AS-506 | Pomalejší počátek vzletu, otočná ramena, příhradové nosníky, kryty motorů, stíny a dvě větve kouře. V T+9 s je posun 84,75 m. Počáteční rychlost 409 m/s zahrnuje rotaci Země. |
| SLS a věž 39B | Snímky NASA ze startu Artemis II a fotografie KSC-20260210-PH-JBS01-0080 | Změněné rozměry a povrch stupňů, propojovací vedení stožárů, světlo od motorů, kouř a dynamické rámování. Prvních devět sekund předpokládá rovnoměrné zrychlení z klidu na 81 mph, tedy odhad zdvihu 162,95 m. |
| Lodě a přestavba | AS11-37-5445, AS07-03-1531, Smithsonian a materiály ESA/NASA | Sken návratové kabiny, antény, plášť, kryty adaptéru, přístrojový prstenec S-IVB a panely ESM. Sken Columbie má známky opálení i před návratem. Snímek Apolla 7 je analogie adaptéru. |
| Let Eaglu | AS11-44-6642 a údaje NASA o událostech | Oddělené části modulu, pozice při přiblížení, plamen, vzdálenost kamery a okamžik po vzletu. Relativní pohyb mezi známými časy je modelovaný. |
| Návrat | NASA jsc2022e046316, jsc2022e045357 a 6902072 | Plazma, brzdicí padáky, tři pruhované vrchlíky, odhoz lan a pěna na hladině. Část předloh pochází z jiných letů nebo zkoušek. Závěr letu Orionu je rekonstrukce podle času přistání. |
| Východ Země | AS08-14-2383 | Změnil jsem náklon kamery, polohu obzoru, výřez, rozlišení povrchu a registraci mapy. Osvětlení a profil terénu na horizontu se stále liší. |
| Aldrin | GPN-2000-001102 | Přiblížil jsem kompozici, velikost modulu, tvar skafandru, batoh a seismometr. Předlohou skafandru je sken Armstrongova obleku ze Smithsonian. Postoj, osvětlení a kameny zůstávají odlišné. |

Letecká mozaika USGS zachycuje novější stav kosmodromu. Věže jsou geometrické rekonstrukce. Výšky a rychlosti mezi body NASA jsou interpolované, kouř tvoří vrstvy stínovaných částic. Kompletní měřená telemetrie a časově přesná fotografie pro každý manévr nejsou k dispozici. Tři samostatná kola porovnání s dobovou předlohou u každé jednotlivé scény jsem nedoložil. Archivní snímky planet v panelu Zkoušky často pocházejí z jiné fáze průletu, proto se liší osvětlení a úhlový průměr.

## Opakování kontroly

Testované sestavení aplikace je [32b9717](https://github.com/petrflorian5/slunecni-soustava/commit/32b9717). Web při startu vyžádal 3 496 609 B v souboru HTML a 397 586 B v šesti mapách Saturnových měsíců. Dohromady je to **3 894 195 B** před případnou kompresí HTTP. Při prvním načtení se nestahoval žádný soubor GLB. Samostatný HTML soubor včetně detailů má 23 663 494 B.

| Příkaz | Co kontroluje |
|---|---|
| `npm ci` a `python3 build.py` | Instalace závislostí a sestavení webu. |
| `node QA.cjs` | Velikost prvního načtení, vyhledání 475 těles, obloha, editor TLE, výpočty a mobilní rozvržení. |
| `node QA.cjs flight` | Devět poloh kamery mezi 36,6 km a 12 cm od cíle v závěru letu k Eaglu. |
| `node Mise.cjs` | Otevření webu na GitHub Pages, načítání modelů podle potřeby a sedm kontrolních záběrů. |
| `python3 build.py --offline` a `node Mise.cjs --offline` | Vložení celého HTML do Chromia s vypnutou sítí a kontrola počtu síťových požadavků. |

Testovací Chromium používá SwiftShader. Při posledním měření v souběhu s dalšími testy zobrazilo 5,1 snímku za sekundu v mobilním rozvržení a 1,2 ve větším okně. Toto měření nepopisuje výkon fyzického telefonu. V testovacím prostředí Chromium nedůvěřovalo certifikátu pro přímé spojení. Pro test publikovaného webu jsem použil `node Mise.cjs --system-ca`. Potřebné soubory v tomto režimu stáhne curl s ověřením certifikátu v systému. Test porovná bajty s místním sestavením a předá je Chromiu na původních URL.

### Laboratoř

Pět původních pokusů zůstalo zachováno. **Únik z měsíční pasti** ukazuje, které oblasti pohybu dovoluje energie v rotující soustavě. **Zelený záblesk** vysvětluje rozdělení barev při lomu v atmosféře. **Lov stínu** měří pohyb měsíčního stínu po zemském elipsoidu. **Ozvěna Voyageru** počítá zpoždění rádiového spojení s pohybující se sondou. **Gravitační prak** ukazuje, jak se změna směru při průletu promítne do energie vůči Slunci.

## Záběry z prohlížeče

Snímky pocházejí z vykreslování v Chromiu. U Aldrina a Východu Země zůstává archivní srovnávací snímek vpravo. Autory a podmínky použití uvádí [přehled pramenů](README.md#prameny-a-práva).

| Apollo 11 | Artemis II |
|---|---|
| ![Saturn V v deváté sekundě letu](docs/saturn-v.jpg) | ![SLS v deváté sekundě letu](docs/sls.jpg) |
| ![První stupeň Saturnu V](docs/prvni-stupen.jpg) | ![Oddělení pomocných motorů](docs/oddeleni-srb.jpg) |
| ![Odpojení Columbie a odhoz krytů](docs/oddeleni-apollo.jpg) | ![Orion s rozvinutými panely na ICPS](docs/orion-icps.jpg) |
| ![Připojení Columbie k Eaglu](docs/spojeni.jpg) | ![Orion na třech hlavních padácích](docs/padaky.jpg) |

| Východ Země | Aldrin u Eaglu |
|---|---|
| ![Srovnání s fotografií Apolla 8](docs/vychod.jpg) | ![Srovnání s fotografií Apolla 11](docs/eagle.jpg) |
