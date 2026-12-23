// Each row contains elapsed mission seconds, screen-time weight and narration.
// A monotone Hermite curve maps the screen clock to mission time, including in reverse.
const common = [
  [
    0,
    19,
    'Start z Floridy',
    'Raketa se pomalu zvedá podél věže. S úbytkem paliva zrychluje.',
  ],
  [
    19,
    17,
    'Průlet atmosférou',
    'Raketa se stáčí nad Atlantik. Největší tlak vzduchu na konstrukci přijde ještě před oddělením stupňů.',
  ],
]
const apollo = [
  ...common,
  [
    153,
    22,
    'První stupeň odpadá',
    'Pět motorů F-1 dokončilo svou práci. Tah převezmou vodíkové motory druhého stupně.',
  ],
  [
    181,
    13,
    'Nad atmosférou',
    'Odpadá mezistupeň i záchranná věžička. Saturn V nabírá hlavně vodorovnou rychlost.',
  ],
  [
    535,
    22,
    'Poslední stupeň',
    'Druhý stupeň se oddělí. Jediný motor stupně S-IVB navede loď na oběžnou dráhu.',
  ],
  [
    570,
    18,
    'Na oběžné dráze',
    'Posádka zkontroluje loď před odletem k Měsíci.',
  ],
  [
    9810,
    19,
    'Odlet k Měsíci',
    'S-IVB se znovu zažehne. Loď získá rychlost potřebnou k opuštění nízké oběžné dráhy.',
  ],
  [
    10220,
    10,
    'Příprava manévru',
    'Lunární modul je stále uložený pod Columbií. Posádka se pro něj musí otočit.',
  ],
  [
    11717,
    17,
    'Otevření adaptéru',
    'Columbia se odděluje. Čtyři panely uvolní přístup k Eaglu.',
  ],
  [
    11740,
    24,
    'Obrat Columbie',
    'Michael Collins otáčí loď přídí k lunárnímu modulu.',
  ],
  [
    12165,
    21,
    'První spojení',
    'Spojovací trn zapadne do protikusu na Eaglu. Mezi oběma loděmi vzniká průlez.',
  ],
  [
    12265,
    8,
    'Kontrola spojení',
    'Před vytažením Eaglu je třeba zkontrolovat těsnost průlezu.',
  ],
  [
    15402,
    14,
    'Vytažení Eaglu',
    'Columbia vytáhne Eagle ze třetího stupně. Obě lodě pokračují společně.',
  ],
  [
    15590,
    27,
    'Tři dny na cestě',
    'Země se vzdaluje. Posádka kontroluje kurz a připravuje se na brzdicí zážeh.',
  ],
  [
    273000,
    20,
    'U Měsíce',
    'Zážeh za odvrácenou stranou zachytí Apollo na oběžné dráze Měsíce.',
  ],
  [
    360690,
    15,
    'Rozdělení posádky',
    'Armstrong a Aldrin odlétají v Eaglu. Collins zůstává na oběžné dráze v Columbii.',
  ],
  [
    360800,
    16,
    'Snížení dráhy',
    'Eagle letí na západ k Moři klidu. Krátkým zážehem sníží nejnižší bod dráhy k 15 kilometrům.',
  ],
  [
    369185,
    25,
    'Motorický sestup',
    'Eagle brzdí nad měsíční krajinou. Musí ztratit téměř všechnu vodorovnou rychlost.',
  ],
  [
    369744,
    18,
    'Hledání místa',
    'Před posádkou je pole balvanů. Armstrong vede modul za okraj kráteru West.',
  ],
  [
    369834,
    20,
    'Za kráterem West',
    'Pod modulem ubíhá zvlněná planina. Blíží se menší kráter Little West.',
  ],
  [
    369893,
    19,
    'Poslední metry',
    'Posádka hlídá rychlost klesání a zásobu paliva. Prach zhoršuje výhled na zem.',
  ],
  [
    369933,
    15,
    'Základna Tranquility',
    'Kontaktní čidla se dotknou povrchu. Armstrong vypíná motor.',
  ],
  [
    369953,
    10,
    'Příprava na výstup',
    'Posádka kontroluje modul a obléká skafandry.',
  ],
  [
    393849,
    12,
    'První krok',
    'Neil Armstrong sestupuje po žebříku. Jako první člověk vstupuje na Měsíc.',
  ],
  [
    393876,
    11,
    'Druhý muž',
    'Aldrin se připravuje k výstupu. Za chvíli se připojí k Armstrongovi.',
  ],
  [
    394996,
    11,
    'Dva na povrchu',
    'Oba astronauti zkoušejí chůzi v šestinové tíži.',
  ],
  [
    395560,
    10,
    'Pamětní deska',
    'Armstrong čte nápis na desce připevněné k noze modulu.',
  ],
  [
    396583,
    15,
    'Vlajka',
    'Astronauti rozvinou vlajku. Látku drží vodorovná tyč.',
  ],
  [
    399342,
    11,
    'Otřesy Měsíce',
    'Seismometr zachytí vibrace povrchu včetně kroků astronautů.',
  ],
  [
    399837,
    14,
    'Zrcadla pro Zemi',
    'Pole sta odražečů bude vracet laserové pulzy k Zemi a umožní měřit vzdálenost Měsíce.',
  ],
  [
    401953,
    10,
    'Zpět v kabině',
    'Výstup skončil. Po odpočinku čeká astronauty návrat ke Columbii.',
  ],
  [
    447716,
    15,
    'Vzlet z Měsíce',
    'Startuje pouze horní část Eaglu. Spodní stupeň, stopy i přístroje zůstávají na místě.',
  ],
  [
    447738,
    22,
    'Stíhání Columbie',
    'Eagle stoupá k západu na nižší a rychlejší dráhu. Posádka postupně vyrovná rychlosti obou lodí.',
  ],
  [
    460845,
    20,
    'Setkání nad Měsícem',
    'Collins se přibližuje ke vzletovému stupni. Po spojení přenesou astronauti vzorky do Columbie.',
  ],
  [
    461018,
    14,
    'Odhození Eaglu',
    'Posádka je opět spolu. Vzletový stupeň už k cestě domů nebude potřebovat.',
  ],
  [
    468620,
    28,
    'Cesta domů',
    'Zážeh servisního motoru vyšle Columbii zpět k Zemi.',
  ],
  [
    701340,
    15,
    'Oddělení kabiny',
    'Servisní modul odpadá. Posádku při návratu ochrání tepelný štít Columbie.',
  ],
]
const artemis = [
  ...common,
  [
    120,
    21,
    'Oddělení pomocných motorů',
    'Dva postranní motory dohořely. Čtyři motory RS-25 na centrálním stupni pokračují v práci.',
  ],
  [
    143,
    24,
    'Odhoz záchranné věže',
    'Orion opouští husté vrstvy atmosféry. Záchranná věž už není potřeba.',
  ],
  [
    474,
    21,
    'Konec práce centrálního stupně',
    'Po vypnutí motorů se oranžová nádrž vzdálí od horního stupně a Orionu.',
  ],
  [
    513,
    22,
    'Rozvinutí panelů',
    'Čtyři křídla evropského servisního modulu se rozevřou a začnou dodávat elektřinu.',
  ],
  [
    1400,
    24,
    'Zvýšení dráhy',
    'Horní stupeň upraví nejnižší bod dráhy. Pozdější zážeh vzdálí Orion od Země.',
  ],
  [
    12246,
    21,
    'Samostatný Orion',
    'Po oddělení od horního stupně posádka zkouší ruční řízení lodi.',
  ],
  [
    12300,
    36,
    'Zkouška systémů',
    'Na protáhlé dráze posádka ověří systémy pro několikadenní pobyt daleko od Země.',
  ],
  [
    90108,
    31,
    'Znovu u Země',
    'Orion se vrací k nejnižšímu bodu své dráhy. Hlavní motor ho nasměruje k Měsíci.',
  ],
  [
    92688,
    63,
    'Směr Měsíc',
    'Posádka míří po dráze volného návratu. Přitažlivost Měsíce ji stočí zpátky k Zemi.',
  ],
  [
    415248,
    34,
    'Za hranicí Apolla 13',
    'Orion překonává rekord vzdálenosti pilotované lodi od Země.',
  ],
  [
    432648,
    25,
    'Bez spojení',
    'Měsíc zakryje přímou rádiovou cestu mezi Orionem a Zemí.',
  ],
  [
    433488,
    26,
    'Nejblíže Měsíci',
    'Orion prolétá zhruba 6 545 kilometrů nad povrchem.',
  ],
  [
    433767,
    23,
    'Nejdále od Země',
    'Vzdálenost od středu Země vrcholí přibližně na 413 tisících kilometrů.',
  ],
  [
    434928,
    21,
    'Obnovení spojení',
    'Země se znovu objevuje nad měsíčním obzorem. Rádiové spojení je opět možné.',
  ],
  [
    444288,
    64,
    'Návrat k Zemi',
    'Orion odlétá od Měsíce. Před vstupem do atmosféry posádka připraví kabinu na přistání.',
  ],
  [
    781200,
    20,
    'Rozloučení s Evropou',
    'Evropský servisní modul se oddělí. Kabina se otočí tepelným štítem proti směru letu.',
  ],
]
export function film(i, start, end) {
  const total = (end - start) / 1000,
    drogue = total - (i ? 370 : 388),
    main = total - (i ? 276 : 299)
  const rows = [
    ...(i ? artemis : apollo),
    [
      total - (i ? 810 : 929),
      28,
      'Vstup do atmosféry',
      'Vzduch před tepelným štítem se prudce stlačí a zahřeje. Kolem kabiny září plazma.',
    ],
    [
      drogue,
      16,
      'Brzdicí padáky',
      'Malé padáky stabilizují kabinu a připraví ji na otevření hlavních vrchlíků.',
    ],
    [
      main,
      19,
      'Tři hlavní padáky',
      'Pruhované vrchlíky se plní vzduchem. Kabina zpomaluje na rychlost bezpečnou pro přistání.',
    ],
    [
      main + 30,
      22,
      'Nad Pacifikem',
      'Pod kabinou se blíží hladina Tichého oceánu.',
    ],
    [
      total - 9,
      11,
      'Přistání na vodě',
      'Kabina dosedá na hladinu. Posádka je zpátky na Zemi.',
    ],
    [total, 0, 'Konec mise', 'Posádka přistála v Tichém oceánu.'],
  ]
  const scale = 600 / rows.reduce((s, r) => s + r[1], 0)
  let play = 0
  const keys = rows.map(([t, length, name, caption]) => {
    const key = { t, play, name, caption }
    play += length * scale
    return key
  })
  const slopes = keys
    .slice(1)
    .map((b, j) => (b.t - keys[j].t) / (b.play - keys[j].play))
  keys.forEach(
    (v, j) =>
      (v.m =
        j === 0
          ? slopes[0]
          : j === slopes.length
            ? slopes.at(-1)
            : 2 / (1 / slopes[j - 1] + 1 / slopes[j])),
  )
  function sample(p) {
    p = Math.max(0, Math.min(p, 600))
    let j = Math.max(
      0,
      Math.min(
        keys.length - 2,
        keys.findLastIndex((k) => k.play <= p),
      ),
    )
    const a = keys[j],
      b = keys[j + 1],
      h = b.play - a.play,
      x = Math.min(1, (p - a.play) / h)
    const t =
      a.t +
      (b.t - a.t) * x * x * (3 - 2 * x) +
      h * x * (1 - x) * (a.m * (1 - x) - b.m * x)
    const rate =
      6 * slopes[j] * x * (1 - x) +
      (1 - x) * (1 - 3 * x) * a.m +
      x * (3 * x - 2) * b.m
    return { t: start + t * 1000, rate, key: p >= 600 ? keys.at(-1) : a }
  }
  function seek(t) {
    if (t <= start) return 0
    if (t >= end) return 600
    let a = 0,
      b = 600
    for (let j = 0; j < 35; j++) {
      let m = (a + b) * 0.5
      if (sample(m).t < t) a = m
      else b = m
    }
    return b
  }
  function advance(t, dt) {
    return sample(seek(t) + dt).t
  }
  return { sample, seek, advance, start, end, keys }
}
