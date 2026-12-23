const { chromium } = require('playwright-core'),
  fs = require('node:fs'),
  assert = require('node:assert/strict')
const step = +process.argv[2] || 1
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--disable-dev-shm-usage',
    ],
  })
  const errors = []
  try {
    let page = await browser.newPage({
      viewport: { width: 980, height: 660 },
      deviceScaleFactor: 0.8,
      hasTouch: step === 7,
    })
    const base = 'https://example.test/slunecni-soustava/'
    const seen = new Set()
    await page.route('**/*', (r) => {
      const u = r.request().url(),
        path = decodeURIComponent(u.slice(base.length)) || 'index.html'
      if (
        !u.startsWith(base) ||
        !(path === 'index.html' || /^assets[/][A-Za-z0-9._-]+$/.test(path))
      ) {
        errors.push(u)
        return r.abort()
      }
      seen.add(path)
      return r.fulfill({ path })
    })
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.error(m.text().slice(0, 480))
      }
    })
    await page.goto(base, { timeout: 60000 })
    await page.waitForFunction(() => window.ready)
    let bytes = [...seen].reduce((a, p) => a + fs.statSync(p).size, 0)
    console.log('První načtení', bytes)
    assert.ok(bytes < 1e7 && !Array.from(seen).some((p) => p.endsWith('.glb')))
    let values = await page.evaluate(() =>
      [
        360720, 369185, 369940, 447720, 448156, 460979.99, 460980, 460980.01,
      ].map((t) => [t, lunarTrack(t), lunarTrack(t, true)]),
    )
    console.log(JSON.stringify(values))
    if (process.argv.includes('baseline')) return
    let [sep, pdi, down, lift, insert, near, join, after] = values.map(
      (v) => v[1],
    )
    assert.ok(Math.abs(sep.lon - 110) < 3 && sep.sun > 0)
    assert.ok(Math.abs(pdi.lon - 39.3) < 1 && Math.abs(pdi.h - 15) < 0.1)
    assert.ok(Math.abs((pdi.lon - down.lon) * 30.32 - 480) < 15)
    assert.ok(Math.abs((lift.lon - insert.lon) * 30.32 - 300) < 12)
    assert.ok(
      Math.abs(join.lon - values[6][2].lon) < 1e-5 &&
        Math.abs(join.h - values[6][2].h) < 1e-4,
    )
    assert.ok(
      Math.abs(near.lon - after.lon) < 0.002 &&
        near.lon > after.lon &&
        Math.abs(near.h - after.h) < 0.001,
    )
    assert.ok(
      await page.evaluate(() => {
        for (let csm of [true, false])
          for (let t = 360720; t < 468600; t += 29) {
            let a = lunarTrack(t, csm),
              b = lunarTrack(t + 1, csm),
              d = ((a.lon - b.lon + 540) % 360) - 180
            if (!csm && t >= 369940 && t + 1 <= 447720) {
              if (Math.abs(d) > 1e-6) return false
            } else if (d < -1e-6 || d > 0.07) return false
          }
        return true
      }),
    )
    const stats = await page.evaluate(() => window.stats())
    assert.ok(
      stats[0].joinError < 0.001 &&
        stats[0].flybys.length === 6 &&
        stats[1].every((v) => v[2] <= 2),
    )
    fs.mkdirSync('tests', { recursive: true })
    const jump = (t, i = 0) =>
      page.evaluate(
        ([t, i]) => {
          app.act('jump' + i + '_0')
          app.s.t += t * 1000
          app.update()
        },
        [t, i],
      )
    const act = (a) => page.evaluate((a) => app.act(a), a)
    for (let width of [980, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 660 })
      const shot = async (name, delay = 420) => {
        await page.waitForTimeout(delay)
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r(1))),
            ),
        )
        await page.screenshot({
          path: 'tests/k' + step + '-' + width + name + '.jpg',
          quality: 92,
          timeout: 60000,
        })
        console.log(
          width,
          name,
          await page
            .locator('#status')
            .innerText()
            .then((x) => x.slice(0, 115)),
        )
      }
      if (step === 7) {
        await act('landing')
        await page.waitForSelector('[data-op=start]', { timeout: 80000 })
        await page.locator('.brief [data-op=aim]').tap({ timeout: 60000 })
        const chart = page.locator('#choices')
        const { x, y, width: w, height: h } = await chart.boundingBox()
        const choose = (f) => page.touchscreen.tap(x + w * f, y + h * 0.71)
        await choose(0.718)
        await shot('avoid')
        assert.match(await page.locator('#verdict').innerText(), /West.*posun/)
        await choose(0.37)
        await shot('goal')
        const predicted = await page.locator('#verdict').innerText()
        console.log(predicted)
        const fuel = predicted.match(/zbude (\d+) kg/)[1]
        await page.evaluate(() => {
          document.querySelector('[data-op=follow]').click()
          for (let j = 0; j < 800; j++) app.flightStep(0.2)
        })
        await shot('guided')
        assert.equal(await page.locator('#dial3').innerText(), fuel)
        assert.match(
          await page.locator('.brief').innerText(),
          /Automatické přistání/,
        )
        await page.evaluate(() => {
          document.querySelector('[data-op=retry]').click()
          window.dispatchEvent(
            new KeyboardEvent('keydown', { code: 'KeyG', key: 'g' }),
          )
          document.querySelector('[data-op=follow]').click()
          for (let j = 0; j < 30; j++) app.flightStep(0.2)
        })
        await page.waitForFunction(
          () =>
            document.querySelector('#advice').textContent.includes('Autopilot'),
          null,
          { timeout: 60000 },
        )
        const pad = await page.locator('[data-control=right]').boundingBox()
        await page.touchscreen.tap(pad.x + 8, pad.y + 8)
        await page.waitForFunction(
          () =>
            !document
              .querySelector('#advice')
              .textContent.includes('Autopilot'),
          null,
          { timeout: 60000 },
        )
        await page.evaluate(() =>
          document.querySelector('#pilot [data-op=leave]').click(),
        )
      }
      if (step === 6) {
        await act('missions')
        await page.locator('[data-a=landing]').first().click()
        await page.waitForSelector('[data-op=start]', { timeout: 80000 })
        const op = async (a) =>
          page.locator('[data-op=' + a + ']').click({ timeout: 50000 })
        await shot('menu')
        await page.locator('[data-level="2"]').click()
        await op('start')
        await page.keyboard.down('ArrowLeft')
        await page.evaluate(() => {
          for (let i = 0; i < 15; i++) app.flightStep(0.2)
        })
        await page.keyboard.up('ArrowLeft')
        await shot('pilot')
        await page.keyboard.press('p')
        assert.equal(
          await page.locator('#pilot').getAttribute('data-mode'),
          'paused',
        )
        await op('menu')
        await page.locator('[data-level="0"]').click()
        // Dispatch elapsed flight inputs inside one browser task so rendering
        // cost cannot change the instants at which the pilot starts braking.
        const attempt = (seconds, duration) =>
          page.evaluate(
            ([seconds, duration]) => {
              document.querySelector('[data-op=retry]').click()
              for (let i = 0; i < 5 * seconds; i++) app.flightStep(0.2)
              window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }))
              for (let i = 0; i < 5 * (duration - seconds); i++)
                app.flightStep(0.2)
            },
            [seconds, duration],
          )
        await attempt(20, 85)
        assert.match(await page.locator('.brief h2').innerText(), /Balvan/)
        await attempt(22, 58)
        await shot('dust')
        await page.evaluate(() => {
          for (let i = 0; i < 180; i++) app.flightStep(0.2)
        })
        await page.keyboard.up('Space')
        await shot('down')
        assert.match(
          await page.locator('.brief h2').innerText(),
          /Eagle přistál/,
        )
        console.log((await page.locator('.brief').innerText()).slice(0, 200))
        assert.equal(
          await page.locator('#pilot').getAttribute('data-mode'),
          'done',
        )
        await page.keyboard.press('r')
        await page.evaluate(() => {
          for (let i = 0; i < 500; i++) app.flightStep(0.2)
        })
        await shot('hard')
        assert.equal(
          await page.locator('#pilot').getAttribute('data-mode'),
          'done',
        )
        assert.doesNotMatch(
          await page.locator('.brief h2').innerText(),
          /Eagle přistál/,
        )
        await op('leave')
        await jump(393855)
        await shot('back')
        assert.equal(await page.locator('#pilot').count(), 0)
      }
      if (step === 5) {
        for (let i of [0, 1]) {
          await jump(0, i)
          await shot('pad' + i)
          assert.match(await page.locator('#tele').innerText(), / · 0 m\/s$/)
          assert.ok(
            (await page.locator('#date small').innerText()).includes(
              i ? 'SELČ' : 'SEČ',
            ),
          )
          await jump(90, i)
          await shot('sky' + i)
          assert.doesNotMatch(
            await page.locator('#tele').innerText(),
            /profil|model|inerci/,
          )
          await act('precision')
          await shot('precision' + i)
        }
        await act('time')
        const initial = await page.locator('#when').inputValue()
        await act('zoneUTC')
        assert.equal(
          Date.parse(initial + 'Z') -
            Date.parse((await page.locator('#when').inputValue()) + 'Z'),
          7200000,
        )
        await act('zoneCZ')
        assert.equal(initial, await page.locator('#when').inputValue())
        await act('apply')
      }
      if (step === 4) {
        for (let i of [0, 1]) {
          await jump(i ? 433528 : 396583, i)
          const status = await page.evaluate(() => {
            let f = app.s.film,
              err = 0,
              t = f.start,
              min = Infinity
            for (let j = 0; j < 6000; j++) {
              let v = f.sample(j / 10)
              err = Math.max(err, Math.abs(f.seek(v.t) - j / 10))
              min = Math.min(min, v.rate)
              t = f.advance(t, 0.1)
            }
            return [
              f.keys.length,
              err,
              min,
              Math.abs(t - f.end),
              f.advance(f.end, -600) - f.start,
            ]
          })
          console.log('Film', i, status)
          assert.ok(
            status[0] > 18 &&
              status[1] < 0.002 &&
              status[2] > 0 &&
              status[3] < 5 &&
              Math.abs(status[4]) < 5,
          )
          if (!i)
            await page.waitForFunction(() => window.evaState?.()?.[3], null, {
              timeout: 60000,
            })
          await shot('film' + i, 1200)
          const result = await page.evaluate(() => {
            const scrub = document.querySelector('#scrub')
            scrub.value = 500000
            scrub.dispatchEvent(new Event('input'))
            const err = Math.abs(app.s.film.seek(app.s.t) - 300)
            app.act('faster')
            const manual = !app.s.autoFilm && app.s.play && app.s.rate === 10
            app.act('play')
            app.act('autoFilm')
            return err < 0.001 && manual && !app.s.play && app.s.autoFilm
          })
          assert.ok(result)
        }
      }
      if (step === 3) {
        await jump(393855)
        await page.waitForFunction(() => window.evaState?.()?.[0], null, {
          timeout: 60000,
        })
        await shot('neil')
        for (let [t, n] of [
          [393854, 0],
          [393855, 1],
          [394996, 2],
          [395560, 3],
          [396583, 4],
          [399342, 5],
          [399837, 6],
          [401953, 7],
          [447722, 8],
          [393855, 1],
        ]) {
          const v = await page.evaluate((t) => evaState(t), t)
          assert.ok(
            v
              .slice(0, 6)
              .every((a, i) => a === (i < 2 ? n < 7 && n > i : n > i)),
          )
          if (n !== 6 && n !== 8 && n !== 4 && n !== 1) continue
          await page.evaluate((t) => {
            app.s.t = Date.parse('1969-07-16T13:32Z') + t * 1000
            app.refresh()
          }, t)
          await page.waitForFunction(
            (n) => {
              let v = evaState()
              return v
                ?.slice(0, 6)
                .every((a, i) => a === (i < 2 ? n < 7 && n > i : n > i))
            },
            n,
            { timeout: 60000 },
          )
          const state = await page.evaluate(() => evaState())
          assert.equal(
            state[6],
            n === 0 ? 0 : n === 1 ? 1 : n >= 5 ? 104 : state[6],
          )
          if (n === 4 || n === 6 || n === 8) await shot('eva' + n)
        }
      }
      if (step === 2) {
        await jump(369185)
        await page
          .waitForFunction(
            () => Number.isFinite(window.moonGround?.(0, 0)),
            null,
            { timeout: 60000 },
          )
          .catch(() => {})
        await shot('pdi', 1900)
        let h = await page.evaluate(() => [
          moonGround(558, 103),
          moonGround(76, -11),
          moonGround(0, 0),
        ])
        console.log('West, Little West, Eagle', h)
        assert.ok(h[0] < -24 && h[1] < -3.5 && Math.abs(h[2]) < 0.05)
        for (let [t, n] of [
          [369836, 'west'],
          [369893, 'little'],
          [369940, 'down'],
        ]) {
          await jump(t)
          await shot(n)
        }
      }
      if (step === 1) {
        await jump(360720)
        await act('chase')
        await shot('sep')
        await jump(460910)
        await shot('dock', 1550)
      }
    }
    assert.deepEqual(errors, [])
    console.log('OK', step)
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
