# Sluneční soustava

[Otevřít Sluneční soustavu](https://petrflorian5.github.io/slunecni-soustava/) · [Výsledky všech 17 zkoušek](OVERENI.md)

Český 3D prohlížeč pro WebGL 2. Vývoj probíhá ve větvi `main`. GitHub Pages používá kořen větve `gh-pages`. Rozhraní, výpočty a základní mapy jsou v `index.html`. Detailní mapy, fotografie a modely se načítají podle potřeby ze sousední složky `assets`. Při místním vývoji použijte statický HTTP server.

![Pohled na Saturn](nahled.jpg)

Pro sestavení jsou potřeba Node.js a Python 3. Příkazy `npm ci` a `python3 build.py` vytvoří web. Příkaz `python3 build.py --offline` vytvoří samostatný soubor `Slunecni-soustava.html`, který obsahuje také veškeré detailní mapy a modely.

## Prameny a práva

- [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), upravené modely Apollo Lunar Module, ISS B a Voyager A. [Pravidla NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/) pro informativní a vzdělávací užití. NASA projekt nezaštiťuje. Označení a loga zůstávají chráněna.
- [Solar System Scope](https://www.solarsystemscope.com/textures/), textury povrchů a prstenců, zmenšeny, rozděleny a převedeny do WebP pod [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) a [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/sats/), NASA/JPL-Caltech. Numerické údaje a odvozené vzorky. [Podmínky JPL](https://www.jpl.nasa.gov/jpl-image-use-policy/).
- [NASA SVS](https://svs.gsfc.nasa.gov/4851/), Scientific Visualization Studio, Ernie Wright, Gaia DR2 a Hipparcos. Mapa oblohy upravena pro WebGL. [D3-Celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn, katalog jasných hvězd, BSD.
- Referenční snímky NASA, Apollo, Cassini (NASA/JPL-Caltech/SSI), Artemis a SDO, zmenšené reprodukce pro vzdělávání. Dráha ISS z CelesTrak GP, katalog 25544, číselné údaje pro výpočty.
- Knihovny Three.js, Astronomy Engine, satellite.js, fflate, dekodér Draco a písmo Manrope mají vlastní podmínky v THIRD_PARTY.txt.
- [Katalog objevů JPL](https://ssd.jpl.nasa.gov/sats/discovery.html) doplňuje jména a označení měsíců. Číselné údaje JPL Solar System Dynamics.
- [NASA Moon Trek](https://trek.nasa.gov/moon/), LRO WAC Global 303ppd v02. NASA/JPL/ASU, podle pravidel JPL. Výřez kolem místa přistání vznikl spojením šestnácti dlaždic.
- [LROC NAC](https://www.lroc.asu.edu/featured_sites/view_site/1), NASA/GSFC/Arizona State University. Veřejná data mise LRO s uvedením původu. Jas pochází z M109080308R, sklon terénu se odhaduje z M177481212R a M150368601R. Výřez 500 × 281 m má vzorkování 0,5 m na pixel. Výšky jsou rekonstrukcí ze stínování. Drobné kameny a stopy jsou generované.
- [NASA Photojournal](https://science.nasa.gov/photojournal/), zejména PIA00585, PIA18434 až PIA18439, PIA18668, PIA19866, PIA20658 a PIA22770. NASA/JPL-Caltech/SSI, JHUAPL/SwRI a další týmy misí. Upravené mapy podle pravidel NASA a JPL.

## Ověření

Testy kontrolují limit 10 MB pro první načtení. Velikost celého sestavení není omezena. Postup ověření publikované i samostatné verze je v [protokolu](OVERENI.md).

Po instalaci závislostí lze spustit `node QA.cjs` pro kontrolu výpočtů a rozhraní a `node QA.cjs flight` pro kontrolu průletu. Cestu k Chromiu lze předat v proměnné prostředí `CHROMIUM`. Výchozí cesta je `/usr/bin/chromium`. Test používá softwarové vykreslování a místní soubory v simulovaném podadresáři webu. Referenční časy ISS v `assets/check` lze přepočítat ze souboru `assets/tle` pomocí `python3 reference.py` s balíčky Skyfield a sgp4.

## Průlety Voyagerů

Horizons, vektory ICRF v km a km/s, čas TDB, bez světelné korekce. Pro sondy −31 a −32 používáme středy 599, 699, 799 a 899. Kolem minima je krok jedna minuta, polohy mezi vzorky se dopočítají kubickou Hermitovou interpolací. Od dvou do 4,75 dne od průletu se dvě řady mísí polynomem pátého stupně s nulovou první i druhou derivací na koncích. Zkoušky a mise používají stejnou funkci polohy.

Minima vycházejí u Voyageru 1 na 348 435,27 a 184 030,01 km. Pro Voyager 2 jsou to postupně 721 375,46, 160 691,26, 107 154,19 a 29 236,03 km. U Saturnu a Neptunu se výsledek liší od zadání o +13,26 a −4,97 km. Přímé sekundové vzorky z JPL pro Voyager_2_ST+refit2022_m, sat441l a nep098_merged dávají 160 691,258 km dne 26. 8. 1981 ve 03:24:57 TDB a 29 236,032 km dne 25. 8. 1989 ve 03:56:36 TDB.

Referenční snímky z [NASA Image and Video Library](https://images.nasa.gov/) zachycují různé fáze průletu. NASA/JPL, PIA01384, ARC-1980-AC80-7003, PIA00371, ARC-1981-AC81-7068, PIA18182 a PIA01492. Použití podle pravidel NASA a JPL.

## Starty

- [NASA CR 61291, AS-506](https://ntrs.nasa.gov/citations/19690026499), tabulka 2.2, metrický profil výšky nad kulovou Zemí a inerciální rychlosti. Výška vůči rampě má odečtených 55,7 m. Rychlost inerciální soustavy zahrnuje rotaci Země, proto při startu ukazuje 409 m/s. Tabulky zachycují operační profil a neobsahují každou odchylku skutečného letu.
- [Artemis II Press Kit](https://www.nasa.gov/artemis-ii-press-kit/), obrázek NASA s časem, rychlostí a výškou během vzletu. Použity hodnoty z grafu včetně času oddělení boosterů T+129 s a centrálního stupně T+495 s. Textová časová osa NASA se o 1–3 s liší. První výška nad rampou je odhad z rychlosti při opuštění věže. Profil mezi uzly je monotónní kubická interpolace. Bod dosažení rychlosti zvuku je odhad. Publikované číselné údaje NASA.
- Směr letu, přechod na parkovací dráhu, rotace a vzdalování odhozených stupňů, světlo plamenů i pára jsou rekonstrukce. Všechny animace jsou funkcí času od startu.

## Kosmodrom a lodě

Mapy USGS Imagery Only z [The National Map](https://www.usgs.gov/programs/national-geospatial-program/national-map) jsou složeny z dlaždic na úrovni 16 pro rampy a 12 pro pobřeží. Podklady USGS pro veřejné použití, původní snímky mohou podléhat podmínkám dodavatelů uvedeným v metadatech USGS. Zachycují novější stav, některé budovy v podkladu v roce 1969 nestály. Každý detail rampy pokrývá 3,22 km, pobřeží 51,53 km.

Vnější plášť [Columbie](https://3d.si.edu/object/3d/command-module-apollo-11:d8c6457e-4ebc-11ea-b77f-2e728ce88125) je z modelu National Air and Space Museum, Smithsonian Institution, Open Access CC0. Zachovává stopy návratu i v pohledech před přistáním. Servisní sekce, Orion s ESM, nosiče, ramena věží a vybavení ramp jsou vlastní geometrické rekonstrukce. Zdroje pro porovnání zahrnují KSC-20260210-PH-JBS01-0080, AS11-37-5445, S69-27741 a snímky startů NASA.

## Manévry a návrat

Časy startu, zážehů, rozpojení, otáčení, připojení a přistání jsou porovnány s [NASA SP-4029, Apollo 11 Timeline](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm). Jde o veřejná číselná data NASA. Události mají přednost před nominálním harmonogramem CR 61291. Výšky a rychlosti při vzletu odpovídají výběru z tabulky, část bodů je zaokrouhlena. Při oddělení, dokování a odhození jsou trajektorie relativního pohybu, natočení i vzdálenosti odhadnuté. Sestup na Měsíc a návrat z něj jsou modelovány mezi známými časy, výškami a místem přistání.

Průchod atmosférou, záření plazmatu, rozvinutí brzdicích a hlavních padáků i kontakt s hladinou jsou časové rekonstrukce. U Orionu je závěrečný úsek odvozen od času přistání. Pro představu o konfiguraci byly použity mj. fotografie AS11-44-6642, AS07-03-1531, jsc2022e046316, jsc2022e045357 a materiály 6902072 (NASA).

## Měsíční detaily

- Východ Země používá 288 dlaždic LROC WAC v jižní oblasti odvrácené strany, úroveň 8, sloupce 388–411 a řádky 137–148. Byly spojeny a zmenšeny na 4096 × 2048 px. Poloha kamery je odvozena z obzoru, polohy Země a souřadnic kráteru [Anders’ Earthrise](https://planetarynames.wr.usgs.gov/Feature/11867). Snímek NASA AS08-14-2383 slouží pouze ke srovnání. Oblaka, expozice, nasvícení detailů v mozaice a profil okraje Měsíce se liší.
- Skafandr pochází ze [sbírky Smithsonian](https://3d.si.edu/object/3d/armstrong-space-suit:d8c63ba6-4ebc-11ea-b77f-2e728ce88125), National Air and Space Museum, CC0. Jde o předlohu Neila Armstronga. Batoh, seismometr a sluneční články jsou rekonstrukce. Z měřítka na GPN-2000-001102 vychází odhad vzdálenosti kamery přibližně 38 m od modulu a 7,9 m od astronauta. Úhel a vzdálenost jsou nastaveny podle kompozice, přesné souřadnice fotografa nejsou ověřené.
- Samostatný soubor pro použití bez připojení je větší než úvodní načtení webu. Na webu se objem úvodního načtení počítá z délek skutečně vyžádaných souborů do prvního měření. Údaj nezahrnuje záhlaví, mezipaměť ani úsporu HTTP kompresí.

## Dráha u Měsíce

`src/lunar.js` odhaduje let v souřadnicích Měsíce se západním směrem a délkou kladnou k východu. Mezi časy z NASA SP-4029 interpoluje přibližné vzdálenosti 480 km před přistáním a 300 km po vzletu podle zadání. Zeměpisná šířka je zjednodušená na rovnoběžku místa přistání. Délka při spojení a relativní rychlosti jsou odhady. Při spojení mají obě interpolace společnou polohu i tečnu. `node Kroky.cjs 1` přepočítá z vykreslovaných vektorů polohy pod loděmi a ověří směr, osvětlení, výšku i návaznost.

## Povrch pod Eaglem

- [SLDEM2015](https://imbrium.mit.edu/DATA/SLDEM2015/TILES/FLOAT_IMG/SLDEM2015_512_00N_30N_000_045_FLOAT.LBL), Barker a kol. 2016, LOLA a Kaguya TC, NASA/MIT a JAXA. Veřejná vědecká data. Výšky ve 512 vzorcích na stupeň jsou převzorkované na 120 × 112 m v pásu sestupu. Globální mozaika LROC WAC z Moon Trek spojuje 120 dlaždic.
- [LROC NAC DTM Apollo 11](https://wms.lroc.asu.edu/lroc/view_rdr_product/NAC_DTM_APOLLO11) v1.9, NASA/GSFC/ASU, veřejná data PDS podle pravidel NASA a JPL. Výřez 2 048 × 2 048 m má krok 2 m. Nad ním se prolínají ortofoto M150368601 s rozlišením 0,5 m na pixel, mozaika NAC_ROI_APOLLO11LOA_E004N0235_5M a původní detail 500 × 281 m. Výšky se vztahují k místu přistání. Vzorky uvnitř West (558 m východně a 103 m jižně) a Little West (76 m východně a 11 m severně) leží přibližně 30 a 4,7 m pod tímto bodem. Reliéf mezi měřenými body, zploštění pod patkami, rozmístění kamenů a příčná odchylka letu jsou odhady.
Výřezy z PDS a Moon Trek lze vytvořit příkazem `python3 scripts/terrain.py` z kořene repozitáře. Skript vyžaduje NumPy, SciPy, Pillow a curl. Všechny výsledky jsou již součástí webu.

## Výstup posádky

Události výstupu v čase od startu vycházejí ze zadání a [Apollo Lunar Surface Journal](https://www.nasa.gov/history/alsj/a11/a11.html). Začínají prvním krokem v 109:24:15 a končí v 111:39:13. [Lunární laserový odražeč](https://science.nasa.gov/mission/apollo-11/) znázorňuje pole 10 × 10 koutových odražečů. Pohyb obou postav, rozložení předmětů a časy jednotlivých otisků jsou rekonstrukce. Výstroj vychází ze stejného skenu Smithsonian CC0. Režim porovnání snímku GPN-2000-001102 zachovává původní kompozici.

## Filmové tempo

Apollo 11 a Artemis II mají každá desetiminutovou osu. Kapitoly vycházejí z událostí výše. Délka kapitoly na obrazovce je režijní volba. Monotónní kubická interpolace převádí čas přehrávače na čas mise se spojitou rychlostí. Táhlo používá stejnou křivku i při ručním tempu. Tlačítko **Film** přepíná na ruční režim a zpět. Dvojité šipky nastaví ruční rychlost, jednoduchá šipka vedle přehrávání obrací směr. Při poklesu snímkové frekvence aplikace postupně sníží vykreslovací rozlišení. Po zastavení ho obnoví.

## Čas a start

Výchozí časové pásmo je Europe/Prague včetně historických změn letního času. V červenci 1969 platil SEČ. Tlačítko s datem nabízí také UTC. Profil AS-506 udává inerciální rychlost. Přibližná rychlost vůči Zemi používá derivaci výšky a vodorovnou složku po odečtení rotace Země se startovním azimutem 72,06°. U SLS vychází odhad z bodů grafu NASA. Florida v pozadí používá ještě širší mapu USGS Imagery Only, vrstvu 9 kolem 28,62° s. š. a 80,61° z. d. Barva otevřeného moře mimo snímky a atmosférický opar jsou modelované.

## Přistaňte s Eaglem

V nabídce Mise spusťte simulátor. Klávesy ← → mění náklon, ↑ ↓ výškové řízení, mezerník brzdí boční let, Shift zapíná Vis, P pozastaví hru a R ji okamžitě restartuje. Dotyková tlačítka umožňují současné povely. Výcvik automaticky zpomaluje klesání. Pilot zadává svislou rychlost a Velitel přímo ovládá tah. V režimu Velitel Vis pouze vyváží tíhu. Při dotyku se vyhodnotí rychlosti, náklon, sklon terénu a balvany. Tyrkysová označuje vhodný terén, oranžová překážky a zakázané pásmo West.

Simulace integruje pohyb v rovině vedené západně přes kráter West, 103 m jižně od historického místa, po 1/60 s. Měsíční tíže je lokálně konstantní 1,62 m/s². Pohonná látka ubývá podle tahu a specifického impulsu. Svislá rychlost a náklon jsou výsledkem řízení, zrychlení a momentu trysek. Pod čtyřmi patkami se vzorkují stejná výšková data jako v misi. Viditelná síť povrchu má mezi vrcholy menší detail než pole pro výpočet kontaktu. Jednotlivé balvany, prach, výchozí podmínky, meze úspěchu, moment setrvačnosti, časová konstanta motoru a zjednodušená hmotnost bez zbývajícího paliva 7 200 kg jsou herní odhady. Spotřeba vlastního paliva orientačních trysek se nepočítá. Hlášení 60 a 30 sekund označují vypočítanou zbývající dobu visu.

- [NASA TN D-7143](https://ntrs.nasa.gov/citations/19730011150), veřejná data NASA, str. 7–8. Jmenovitý tah 10 500 lbf, pevná poloha 92,5 % a koncový specifický impuls 305 s. Proměnnou část rozsahu aproximujeme 10–60 %.
- [Apollo Lunar Surface Journal](https://www.nasa.gov/history/alsj/a11/a11.landing.html), veřejná číselná data NASA. Rychlosti při dotyku ze zprávy o misi byly 1,7 ft/s svisle a 2,1 ft/s doleva. Hra porovnává velikost vodorovné rychlosti bez ohledu na směr.
- Kontroly fyziky spustí `node Pristani.cjs`. Příkaz `node Kroky.cjs 6` otevře sestavenou aplikaci v Chromiu při šířkách 980 a 390 px.

## Kam přistát?

V simulátoru zvolte **Vybrat místo na mapě** nebo za letu stiskněte G. Klepněte na profil terénu. Klávesnice posouvá cíl šipkami o 10 m, se Shiftem o 1 m. Přerušovaná čára je vypočtený sestup. Oranžový křížek označuje odmítnuté místo a tyrkysový kruh navrhovaný cíl. Tlačítko **Přistát zde** nebo **Přistát vedle** spustí automatický sestup. Ruční zásah do řízení jej ihned zruší.

Počítač hledá až pět vhodných míst v okruhu 190 m od volby. Na každém zkusí až tři profily brzdění, nejdřív s krokem 0,1 s. Perspektivní varianty ověří se stejnou fyzikou a krokem 1/60 s jako při letu. Pro první dosažitelné místo vybere ověřenou variantu s největší rezervou. Po potvrzení letí pomocí regulátoru, který podle aktuálního stavu řídí tah a náklon. Při zásahu člověka už předpověď neplatí. Jde o vlastní algoritmus pro model, nikoli o historický software Apolla. Výsledek souhlasí v rámci simulace. Poloha kamenů i přesnost navigace ve skutečném terénu by byly jiné.

### Ověření nových funkcí

Po sestavení spusťte `node Kroky.cjs N` pro N od 1 do 7. Kontrola používá Chromium se softwarovým WebGL na šířkách 980 a 390 px včetně dotykových událostí v kroku 7. Zahrnuje polohy obou lodí vůči Měsíci, průlety Voyagerů, referenční výpočet ISS, přenesená data a chyby konzole. Test filmů projde každou osu po 6 000 krocích po 0,1 s. Délka se ověřuje výpočtem, ne měřením přehrávání na fyzickém telefonu. Příkaz `node Pristani.cjs` ověří fyziku a také reprodukovatelnost předpovědí při různých obtížnostech.

[Volba cíle](docs/volba-cile.jpg) · [Prach nad povrchem](docs/prach.jpg) · [Vyhodnocení přistání na 390 px](docs/dosednuti.jpg)
