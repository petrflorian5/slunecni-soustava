const { chromium } = require('playwright-core'),
  fs = require('fs'),
  assert = require('node:assert')
const test = async () => {
  const b = await chromium.launch({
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
  const page = await b.newPage({ viewport: { width: 720, height: 580 } })
  const base = 'https://example.test/slunecni-soustava/'
  const requests = []
  await page.route('**/*', async (r) => {
    let u = r.request().url()
    if (!u.startsWith(base)) return r.abort()
    let path = decodeURIComponent(u.slice(base.length)) || 'index.html'
    if (path !== 'index.html' && !/^assets[/][A-Za-z0-9._-]+$/.test(path))
      return r.abort()
    requests.push(path)
    return r.fulfill({ path })
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.error(e.text().slice(0, 200))
    }
  })
  page.on('request', (req) => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith(base))
      errors.push(req.url())
  })
  fs.mkdirSync('tests', { recursive: true })
  let body = fs.readFileSync('index.html', 'utf8')
  try {
    await page.goto(base)
    await page.waitForFunction(() => window.ready)
    await page.waitForTimeout(500)
    let size = requests.reduce((sum, n) => sum + fs.statSync(n).size, 0)
    console.log('První načtení', size, requests)
    assert.equal(size, await page.evaluate(() => window.firstBytes))
    assert.ok(size < 10e6 && !requests.some((n) => n.endsWith('.glb')))
    const act = (x) => page.evaluate((x) => app.act(x), x)
    const capture = async (name, delay = 240) => {
      await page.waitForTimeout(delay)
      await page.screenshot({
        path: 'tests/' + name + '.jpg',
        quality: 90,
        timeout: 60000,
      })
    }
    if (process.argv[2] === 'flight') {
      await act('missions')
      await page.waitForTimeout(1400)
      await act('longflight')
      for (let f of [3480, 4040, 4700, 7000, 8050, 8720, 9050, 9440, 10000]) {
        await page.evaluate((f) => {
          let track = document.querySelector('#route')
          track.value = f
          track.dispatchEvent(new Event('input'))
        }, f)
        await capture('step' + f, 390)
        console.log(f, await page.locator('#remaining').textContent())
      }
      await act('flightpause')
      await act('eagle')
      assert.equal(await page.locator('#timeline').isVisible(), false)
    } else {
      const data = await page.evaluate(() => [
        window.artifactBytes,
        window.stats(),
      ])
      console.log('HTML bytes', data[0])
      assert.equal(data[0], Buffer.byteLength(body))
      assert.ok(data[0] < 10e6)
      let [q, iss, path] = data[1]
      console.log(
        q,
        iss,
        path.map((p) => [p.lat, p.lon]),
      )
      // Independent values from Horizons, including 1 s samples at Saturn and Neptune.
      const expected = [
        348435.27, 184030.01, 721375.46, 160691.258, 107154.19, 29236.032,
      ]
      assert.equal(q.flybys.length, 6)
      q.flybys.forEach(([label, time, distance], i) =>
        assert.ok(
          Math.abs(distance - expected[i]) < 0.05,
          label + ' ' + time + ' ' + distance,
        ),
      )
      assert.ok(q.joinError < 0.001, q.joinError)
      assert.ok(iss.every((v) => v[2] <= 2))
      assert.ok(
        Math.abs(q.a[1] - 1737.4 - 6545) < 5 &&
          Math.abs(q.b[1] - 413000) < 1000 &&
          Math.abs(q.c[1] - 348000) < 1000,
      )
      assert.ok(q.venus < 15.9 && Math.abs(q.angle - 6) < 0.2)
      await page.setViewportSize({ width: 390, height: 844 })
      await capture('phone')
      await page.click('[data-a=search]')
      assert.equal(await page.locator('#results button').count(), 475)
      await page.fill('#query', 'Titan')
      await page.locator('#results button').first().click()
      await capture('phone_titan', 2100)
      await act('sky')
      await page.selectOption('#city', '2')
      await page.click('[data-a=map]')
      await capture('phone_sky')
      await act('missions')
      await page.click('[data-a="iss"]')
      await capture('phone_iss')
      await act('tle')
      await page.click('[data-a=savetle]')
      assert.equal(await page.evaluate(() => app.s.panel), 'iss')
      await page.click('[data-a=close]')
      await act('tests')
      await capture('phone_tests')
      await act('test6')
      await capture('phone_transit')
      await act('hide')
      assert.equal(await page.locator('#ui').isVisible(), false)
      await page.mouse.click(100, 300)
      await act('test4')
      await capture('phone_land', 2600)
      await act('jump2_1')
      await capture('phone_voy', 1800)
      await act('time')
      await page.fill('#when', '1990-02-14T04:48:00')
      await act('apply')
      await act('home')
      await act('play')
      await act('overview')
      await capture('phone_orbits')
      await act('test11')
      await capture('phone_fps', 3100)
      console.log(
        'mobile SwiftShader',
        await page.locator('#fps').textContent(),
      )
      await page.setViewportSize({ width: 1366, height: 768 })
      await act('close')
      await page.evaluate(() => app.select(6, false))
      await act('test11')
      await capture('deskfps', 4400)
      console.log(
        'desktop SwiftShader',
        await page.locator('#fps').textContent(),
      )
    }
    assert.deepEqual(errors, [])
    console.log('OK, bez externích požadavků')
  } finally {
    await b.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
