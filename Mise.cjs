// Run against the deployed site, or use --offline after python3 build.py --offline.
const { chromium } = require('playwright-core')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const offline = process.argv.includes('--offline')
const prefix = 'https://petrflorian5.github.io/slunecni-soustava/'
async function test() {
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
  const errors = [],
    remote = []
  try {
    const p = await b.newPage({ viewport: { width: 830, height: 570 } })
    p.on('pageerror', (err) => {
      errors.push(err.message)
      console.error(err.message)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') console.error(m.text().slice(0, 200))
    })
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) remote.push(req.url())
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const name = offline ? 'offline' : 'live'
    // Optional verified transport for containers where Chromium and the OS
    // use different certificate stores. The browser still requests the live URLs.
    if (!offline && process.argv.includes('--system-ca')) {
      const exec = require('node:util').promisify(
        require('node:child_process').execFile,
      )
      await p.route('**/*', async (r) => {
        let u = r.request().url()
        if (!u.startsWith(prefix)) return r.abort()
        let path = decodeURIComponent(u.slice(prefix.length)) || 'index.html'
        if (path !== 'index.html' && !/^assets[/][A-Za-z0-9._-]+$/.test(path))
          return r.abort()
        const { stdout } = await exec(
          'curl',
          ['-fsSL', '--max-time', '55', u],
          { encoding: 'buffer', maxBuffer: 24e6 },
        )
        assert.ok(stdout.equals(fs.readFileSync(path)), path)
        return r.fulfill({
          body: stdout,
          contentType: path.endsWith('html')
            ? 'text/html; charset=utf-8'
            : path.endsWith('.webp')
              ? 'image/webp'
              : 'application/octet-stream',
        })
      })
    }
    if (offline) {
      await p.context().setOffline(true)
      await p.setContent(fs.readFileSync('Slunecni-soustava.html', 'utf8'))
    } else await p.goto(prefix, { timeout: 60000 })
    await p.waitForFunction(() => window.ready)
    console.log(
      name,
      await p.evaluate(() => [
        window.firstBytes,
        window.artifactBytes,
        window.stats()[0].joinError,
      ]),
    )
    if (!offline) assert.ok(remote.every((u) => !u.endsWith('.glb')))
    fs.mkdirSync('tests', { recursive: true })
    const shot = async (n) => {
      await p.waitForTimeout(700)
      await p.screenshot({
        path: 'tests/' + name + n + '.jpg',
        quality: 90,
        timeout: 60000,
      })
      console.log(
        n,
        await p
          .locator('#status')
          .innerText()
          .then((s) => s.replace(/\n/g, ' ').slice(0, 105)),
      )
    }
    for (let [action, n] of [
      ['test4', 'Eagle'],
      ['test0', 'Rise'],
      ['test16', 'Neptun'],
    ]) {
      await p.evaluate((a) => app.act(a), action)
      if (n !== 'Neptun') await p.waitForTimeout(3700)
      await shot(n)
    }
    for (const [i, label, displacement] of [
      [0, 'SaturnV', '84,75 m'],
      [1, 'SLS', '162,95 m'],
    ]) {
      await p.evaluate((mission) => {
        app.act('jump' + mission + '_0')
        app.s.t += 9000
        app.refresh()
      }, i)
      await p.waitForFunction(
        (text) => document.querySelector('#tele')?.textContent.includes(text),
        displacement,
        { timeout: 60000 },
      )
      await shot(label)
    }
    await p.evaluate(() => {
      app.act('jump0_0')
      app.s.t += 12243700
      app.refresh()
    })
    await p.waitForTimeout(2800)
    await shot('Dock')
    await p.evaluate(() => {
      app.act('jump1_0')
      app.s.t += 782900000
      app.refresh()
    })
    await shot('Orion')
    if (offline) assert.deepEqual(remote, [])
    else {
      for (const key of [
        'suit.glb',
        'lm.glb',
        'riseWac.webp',
        'columbia.glb',
        'padA.webp',
        'padB.webp',
        'cape.webp',
      ])
        assert.ok(remote.includes(prefix + 'assets/' + key), key)
      assert.ok(remote.every((s) => s.startsWith(prefix)))
    }
    assert.deepEqual(errors, [])
    console.log('OK', name, remote.length)
  } finally {
    await b.close()
  }
}
test().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
