# Sluneční soustava

Český 3D prohlížeč pro WebGL 2. Stáhněte soubor **index.html** a otevřete ho v moderním prohlížeči. Výpočet a zobrazení pracují lokálně.

Pro sestavení ze zdrojů jsou potřeba Node.js a Python 3. Příkazy `npm ci` a `python3 build.py` vytvoří samostatný soubor `Slunecni-soustava.html`. Hotová sestavení jsou v historii větve main jako index.html.

## Prameny a práva

- [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), upravené modely Apollo Lunar Module, Astronaut, ISS B, Voyager A a Saturn V. [Pravidla NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/) pro informativní a vzdělávací užití. NASA projekt nezaštiťuje. Označení a loga zůstávají chráněna.
- [Solar System Scope](https://www.solarsystemscope.com/textures/), textury povrchů a prstenců, zmenšeny, rozděleny a převedeny do WebP pod [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) a [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/sats/), NASA/JPL-Caltech. Numerické údaje a odvozené vzorky. [Podmínky JPL](https://www.jpl.nasa.gov/jpl-image-use-policy/).
- [NASA SVS](https://svs.gsfc.nasa.gov/4851/), Scientific Visualization Studio, Ernie Wright, Gaia DR2 a Hipparcos. Mapa oblohy upravena pro WebGL. [D3-Celestial](https://github.com/ofrohn/d3-celestial), Olaf Frohn, katalog jasných hvězd, BSD.
- Referenční snímky NASA, Apollo, Cassini (NASA/JPL-Caltech/SSI), Artemis a SDO, zmenšené reprodukce pro vzdělávání. Dráha ISS z CelesTrak GP, katalog 25544, číselné údaje pro výpočty.
- Knihovny Three.js, Astronomy Engine, satellite.js, fflate, dekodér Draco a písmo Manrope mají vlastní podmínky v THIRD_PARTY.txt.
