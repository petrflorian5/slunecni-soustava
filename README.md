# Sluneční soustava

Český 3D prohlížeč pro WebGL 2. Web pro GitHub Pages používá větev `main`, adresář `/ (root)`. Rozhraní, výpočty a základní mapy jsou v `index.html`. Detailní mapy, fotografie a modely se načítají podle potřeby ze sousední složky `assets`. Při místním vývoji použijte statický HTTP server.

![Pohled na Saturn](nahled.jpg)

Pro sestavení jsou potřeba Node.js a Python 3. Příkazy `npm ci` a `python3 build.py` vytvoří web. Příkaz `python3 build.py --offline` vytvoří samostatný soubor `Slunecni-soustava.html`, který obsahuje také veškeré detailní mapy a modely.

## Prameny a práva

- [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), upravené modely Apollo Lunar Module, Astronaut, ISS B, Voyager A a Saturn V. [Pravidla NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/) pro informativní a vzdělávací užití. NASA projekt nezaštiťuje. Označení a loga zůstávají chráněna.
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

První načtení se kontroluje v testech, velikost celého sestavení není omezena.

Po instalaci závislostí lze spustit `node QA.cjs` pro kontrolu výpočtů a rozhraní a `node QA.cjs flight` pro kontrolu průletu. Cestu k Chromiu lze předat v proměnné prostředí `CHROMIUM`. Výchozí cesta je `/usr/bin/chromium`. Test používá softwarové vykreslování a místní soubory v simulovaném podadresáři webu. Referenční časy ISS v `assets/check` lze přepočítat ze souboru `assets/tle` pomocí `python3 reference.py` s balíčky Skyfield a sgp4.
