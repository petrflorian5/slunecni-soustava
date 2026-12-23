import { panel, btn, row, pair, $ } from './main'
import { read } from './core'
const sources = [
  [
    'Simulátor · motor Eaglu',
    'https://ntrs.nasa.gov/citations/19730011150',
    'NASA TN D-7143, str. 7–8. Veřejná technická data. Jmenovitý tah 10 500 lbf, pevný režim 92,5 %, specifický impuls 305 s. Rozložení hmotnosti, odezva trysek a regulační pásmo 10–60 % jsou zjednodušené.',
  ],
  [
    'Simulátor · dosednutí',
    'https://www.nasa.gov/history/alsj/a11/a11.landing.html',
    'NASA Apollo Lunar Surface Journal, číselné údaje ze zprávy o misi. Svisle 1,7 ft/s a doleva 2,1 ft/s. Hra sleduje jedinou rovinu přes West. Výchozí stav, kameny, prach, asistence a meze úspěchu jsou odhady pro hru.',
  ],

  [
    'Moře klidu · LROC NAC',
    'https://wms.lroc.asu.edu/lroc/view_rdr_product/NAC_DTM_APOLLO11',
    'NASA/GSFC/ASU, veřejná data PDS. Model terénu po 2 m, ortofoto M150368601 po 0,5 m, mozaika NAC LOA po 5 m. Jemné nerovnosti, kameny a dráha letu jsou odhady.',
  ],
  [
    'Sestup · SLDEM2015',
    'https://imbrium.mit.edu/DATA/SLDEM2015/',
    'NASA/MIT a JAXA. Výšky z LOLA a Kaguya TC, 512 vzorků na stupeň. Veřejná vědecká data, Barker a kol. 2016. Osvětlení a mezilehlé detaily povrchu jsou modelované.',
  ],
  [
    'Skafandr · Smithsonian',
    'https://3d.si.edu/object/3d/armstrong-space-suit:d8c63ba6-4ebc-11ea-b77f-2e728ce88125',
    'Armstrong Space Suit, Smithsonian Institution, National Air and Space Museum. CC0. Zastupuje Aldrinovu výstroj s doplněným batohem. Seismometr i rozmístění vybavení jsou rekonstrukce.',
  ],
  [
    'Apollo 11 · letový deník',
    'https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm',
    'NASA SP-4029, veřejné číselné údaje. Skutečné časy oddělení a spojení mají přednost před operačním profilem. Pohyb obou lodí vůči sobě, sestup, vzlet a návrat včetně padáků jsou odhady.',
  ],
  [
    'Kráter Anders’ Earthrise',
    'https://planetarynames.wr.usgs.gov/Feature/11867',
    'Souřadnice kráteru podle USGS a IAU. Podklad NASA/GSFC/ASU, 288 dlaždic LROC WAC z Moon Trek, pravidla JPL. Orientace kamery odvozená z polohy kráteru a Země.',
  ],

  [
    'Kosmodrom · USGS',
    'https://www.usgs.gov/programs/national-geospatial-program/national-map',
    'USGS Imagery Only, veřejná data The National Map. Novější letecké snímky obou ramp a pobřeží. Dobové věže, okolní stavby a nosiče jsou odhady.',
  ],
  [
    'Columbia · Smithsonian',
    'https://3d.si.edu/object/3d/command-module-apollo-11:d8c6457e-4ebc-11ea-b77f-2e728ce88125',
    'National Air and Space Museum, CC0. Sken pláště po návratu. Servisní modul, Orion a ESM jsou vlastní rekonstrukce.',
  ],
  [
    'Apollo 11 · NASA',
    'https://ntrs.nasa.gov/citations/19690026499',
    'CR 61291, tabulka 2.2. Operační profil AS-506, inerciální rychlost a výška od rampy. Veřejné číselné údaje NASA.',
  ],
  [
    'Artemis II · NASA',
    'https://www.nasa.gov/artemis-ii-press-kit/',
    'Profil podle grafu NASA pro vzlet. Časy mezi známými hodnotami, první metry, zážehy, natočení a pohyb odhozených stupňů jsou rekonstrukce. Veřejné číselné údaje NASA.',
  ],

  [
    'JPL Solar System Dynamics',
    'https://ssd.jpl.nasa.gov/sats/elem/',
    'Střední elementy a fyzikální údaje. Sjednocený katalog k 22. 12. 2026 zahrnuje 456 měsíců osmi planet a 5 měsíců Pluta. U měsíce Puck bereme epochu 2025, u S/2009 S 1 odhad podle IAUC 9091. JPL-Caltech, publikované číselné údaje. Neznámé poloměry zastupuje 1 km.',
  ],
  [
    'JPL Horizons',
    'https://ssd.jpl.nasa.gov/horizons/',
    'Vektory ICRF, čas TDB, kubická Hermitova interpolace s rychlostí. Artemis II (−1024), Voyager 1 a 2 (−31, −32), Cassini (−82) a čtyři trpasličí planety. Numerické údaje NASA/JPL-Caltech, podmínky JPL.',
  ],
  [
    'Astronomy Engine',
    'https://github.com/cosinekitty/astronomy',
    'Don Cross, MIT. Heliocentrické souřadnice, orientace, Měsíc, Galileovy měsíce a zdánlivé směry. Analytické přiblížení v letech 1900–2100. Mimo vybrané průlety nejsou vloženy úplné efemeridy DE ani SPICE.',
  ],
  [
    'CelesTrak a SGP4',
    'https://celestrak.org/NORAD/elements/',
    'Veřejný číselný záznam GP, ISS 25544. Pro data platí podmínky CelesTrak a původce GP. Satellite.js má licenci MIT. Srovnávací časy spočítány pomocí Skyfield (MIT) a python-sgp4 (MIT). Stáří TLE měříme od epochy.',
  ],
  [
    'D3-Celestial a NASA SVS',
    'https://svs.gsfc.nasa.gov/4851/',
    'Olaf Frohn, D3-Celestial, BSD-3-Clause. V místní obloze je 5 044 hvězd do 6 mag bez vlastních pohybů. Pozadí NASA SVS, Ernie Wright, Hipparcos a Gaia DR2 (ESA/Gaia/DPAC). Dodatečné slabé body jsou ilustrace. Podmínky NASA.',
  ],
  [
    'Solar System Scope',
    'https://www.solarsystemscope.com/textures/',
    'CC BY 4.0. Zmenšené, převedené a rozdělené textury Slunce, planet, Měsíce, oblaků, světel a prstenců. Dvě úrovně pro Zemi, Mars, Jupiter a Měsíc. Světla a počasí nejsou historické.',
  ],
  [
    'Moon Trek · LROC WAC',
    'https://trek.nasa.gov/moon/',
    'NASA/JPL/ASU. Mozaika LRO WAC Global 303ppd v02 kolem místa přistání. Spojení šestnácti dlaždic, ořez a převod do WebP. Data NASA, pravidla JPL. Mezi měřítky je terén místy dotvořen šumem.',
  ],
  [
    'LROC NAC · NASA/GSFC/ASU',
    'https://www.lroc.asu.edu/featured_sites/view_site/1',
    'Moře klidu, 0,5 m na pixel. M109080308R pro jas, M177481212R a M150368601R pro odhad výšek ze sklonu osvětlení. Odvozená plocha 500 × 281 m. Jemné kameny, stopy a okolí jsou procedurální. Veřejná měsíční data mise LRO, uvedení původu podle LROC.',
  ],
  [
    'NASA Photojournal',
    'https://science.nasa.gov/photojournal/',
    'NASA/JPL-Caltech/SSI, JHUAPL/SwRI a další týmy misí. Snímky PIA00585, 18434–18439, 18668, 19866, 20658 a 22770. Vybrané mapy včetně neúplných a nepravých barev, protažené na kouli. U zbývajících měsíců a trpasličích planet je povrch zástupný. Podmínky NASA a JPL.',
  ],
  [
    'NASA 3D Resources',
    'https://github.com/nasa/NASA-3D-Resources',
    'Upravené modely Apollo Lunar Module, ISS B a Voyager A. Nejde o přesné dobové konfigurace. Pravidla užití NASA pro vzdělávání, chráněná označení zůstávají majetkem vlastníků.',
  ],
  [
    'NASA · fotografie a časové osy',
    'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    'Apollo 8, 11 a 17, Artemis II, Voyager, Cassini, SDO a mapy NASA/GSFC. NASA, NASA/JPL-Caltech/SSI, SDO/AIA a Fred Espenak. Informační užití podle pravidel NASA a JPL. NASA projekt nezaštiťuje.',
  ],
  [
    'JPL · podmínky obrázků',
    'https://www.jpl.nasa.gov/jpl-image-use-policy/',
    'U záznamů a snímků třetích stran platí práva a omezení původců. Bez tvrzení o schválení ze strany NASA, JPL či Caltech.',
  ],
  [
    'Software a písmo',
    'https://creativecommons.org/licenses/by/4.0/',
    'Three.js a fflate (MIT), Google Draco (Apache 2.0), Lucide (ISC a MIT), Manrope (SIL OFL 1.1). Odkaz vede na CC BY 4.0 pro materiály Solar System Scope.',
  ],
]
export function credits() {
  panel(
    'sources',
    'Zdroje a přesnost',
    '<p>Výpočty probíhají v prohlížeči. Web načítá detaily z adresáře assets. Samostatná verze je obsahuje přímo. Odkazy níže vedou k původním zdrojům.</p><h3>Co je modelované</h3><p>Poměr vzdáleností a rozměrů zachováváme ve vesmíru. Značky, odlesky, měřítko lodí v detailu a ilustrace v laboratoři jsou zvýrazněné. Ostatní měsíce mají přibližné Keplerovy dráhy bez poruch a precese.</p><p>Pozice posádky Apolla 11 a krátké úseky kolem startu a návratu jsou rekonstrukce. Vektory Voyagerů končí v prosinci 2027, u Artemis II pokrývají 2.–10. dubna 2026. Mimo tabulku se drží krajní vzorek. Hlavní přístroje, rampy, SLS, Orion a Columbia jsou zjednodušené.</p><p>Atmosféra používá přiblížení jednonásobného rozptylu. Oblaka vycházejí z jedné mapy hustoty. Osvětlení a dráhy nejsou určeny k navigaci.</p>' +
      sources
        .map(
          ([n, link, desc]) =>
            '<details><summary>' +
            n +
            '</summary><p>' +
            desc +
            '</p><a href="' +
            link +
            '" rel="noopener" target="_blank">Otevřít zdroj ↗</a></details>',
        )
        .join('') +
      '<details><summary>Licenční texty</summary><pre id="lic"></pre></details>',
    true,
  )
  $('#lic').textContent = read('licenses')
}
