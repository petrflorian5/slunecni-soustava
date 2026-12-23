require('fs').mkdirSync('tests', { recursive: true })
const { chromium } = require('playwright-core')
;(async () => {
  let b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: [
      '--no-sandbox',
      '--enable-unsafe-swiftshader',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--disable-dev-shm-usage',
    ],
  })
  let page = await b.newPage({
    viewport: { width: +process.env.W || 1080, height: +process.env.H || 680 },
  })
  page.on('console', (m) => console.log(m.text().slice(0, 1100)))
  page.on('pageerror', (m) => console.log('ERROR', m))
  try {
    const root = 'https://example.test/slunecni-soustava/'
    await page.route('**/*', (r) => {
      let u = r.request().url()
      if (!u.startsWith(root)) return r.abort()
      let path = decodeURIComponent(u.slice(root.length)) || 'index.html'
      if (path !== 'index.html' && !/^assets[/][A-Za-z0-9._-]+$/.test(path))
        return r.abort()
      return r.fulfill({ path })
    })
    await page.goto(root)
    await page.waitForFunction(() => window.ready, null, { timeout: 30000 })
    for (let item of process.argv.slice(2)) {
      let [name, ...a] = item.split(':')
      if (a.length) await page.evaluate(a.join(':'))
      await page.waitForTimeout(+process.env.D || 650)
      await page.screenshot({
        path: 'tests/' + name + '.jpg',
        quality: 94,
        timeout: 45000,
      })
    }
  } finally {
    await b.close()
  }
})()
