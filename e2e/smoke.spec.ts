import { expect, test } from '@playwright/test'
import type { APIRequestContext } from '@playwright/test'
import sharp from 'sharp'

// One flow on an empty database: first admin → upload → publish → public site → private gallery.
test.describe.configure({ mode: 'serial' })

const ORIGIN = 'http://localhost:3100'
const USERNAME = 'e2e-admin'
const PASSWORD = 'e2e-password-123'

const jpeg = (color: string) =>
  sharp({ create: { width: 1600, height: 1000, channels: 3, background: color } })
    .jpeg()
    .toBuffer()

// Payload only accepts cookie-authenticated requests that come from the site origin.
const json = { headers: { origin: ORIGIN } }
const created = async (res: Awaited<ReturnType<APIRequestContext['post']>>) => {
  expect(res.ok(), await res.text()).toBeTruthy()
  return ((await res.json()) as { doc: { id: number } }).doc
}

test('the first visit to /admin creates the admin and logs in', async ({ page }) => {
  await page.goto('/admin', { waitUntil: 'networkidle' }) // the form must be hydrated before it is used
  await page.locator('input[name=username]').fill(USERNAME)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.locator('input[name=confirm-password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/)
  await expect(page.getByRole('link', { name: 'Upload photos' }).first()).toBeVisible()
})

test('login rejects a wrong password and accepts the right one', async ({ page, request }) => {
  const bad = await request.post('/api/users/login', {
    ...json,
    data: { username: USERNAME, password: 'wrong' },
  })
  expect(bad.status()).toBe(401)

  await page.goto('/admin/login', { waitUntil: 'networkidle' })
  await page.locator('input[name=username]').fill(USERNAME)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/)
})

test.describe('with a logged-in admin', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin/login', { waitUntil: 'networkidle' })
    await page.locator('input[name=username]').fill(USERNAME)
    await page.locator('input[name=password]').fill(PASSWORD)
    await page.getByRole('button', { name: 'Login' }).click()
    await expect(page).toHaveURL(/\/admin(\/)?$/)
  })

  test('uploading photos creates draft portraits, hidden until published', async ({
    page,
    request,
  }) => {
    await page.goto('/admin/upload-photos', { waitUntil: 'networkidle' })
    await page.locator('select').nth(1).selectOption('__single')
    await page.locator('input[type=file]').setInputFiles([
      { name: 'e2e-one.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#c0392b') },
      { name: 'e2e-two.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#27ae60') },
    ])
    await expect(page.getByText('Created 2 draft portraits')).toBeVisible()

    const list = await (
      await page.request.get('/api/portraits?draft=true&sort=_order&limit=5', json)
    ).json()
    expect(list.totalDocs).toBe(2)
    expect(list.docs.map((d: { _status: string }) => d._status)).toEqual(['draft', 'draft'])

    // Nothing is public yet.
    const home = await request.get('/ritratti')
    expect(await home.text()).not.toContain('/ritratti/ritratto-')
    const media = await (await page.request.get('/api/media?limit=5')).json()
    expect(media.docs[0].sizes.sm.url).toBeTruthy()
    expect((await request.get(media.docs[0].sizes.sm.url)).ok()).toBeTruthy()
  })

  test('a published portrait shows up on the site, a draft does not', async ({ page, request }) => {
    const [first, second] = (
      await (await page.request.get('/api/portraits?draft=true&sort=_order&limit=5', json)).json()
    ).docs
    await created(
      await page.request.patch(`/api/portraits/${first.id}`, {
        ...json,
        data: {
          question: 'Chi vedi, quando ti guardi?',
          note: 'Una riga di prova',
          featured: true,
          _status: 'published',
        },
      }),
    )

    // Publishing must invalidate the cached pages without a redeploy.
    await page.goto('/ritratti')
    await expect(page.locator('.tile')).toHaveCount(1)
    // The upload leaves the alt empty (a file name is no description): the site describes the portrait.
    await expect(page.locator('.tile img').first()).toHaveAttribute('alt', /^Ritratto N° \d+$/)
    await page.goto('/')
    await expect(page.getByText('1 volti · 1 domande')).toBeVisible()
    await expect(page.locator('a.card').first()).toBeVisible()
    // The lens: the face under the pointer comes into focus.
    await page.locator('a.card').first().hover()
    await expect
      .poll(() =>
        page
          .locator('a.card')
          .first()
          .evaluate((el) => Number(el.style.getPropertyValue('--near'))),
      )
      .toBeGreaterThan(0.5)

    await page.goto(`/ritratti/${first.slug}`)
    await expect(page.getByRole('heading', { name: 'Chi vedi, quando ti guardi?' })).toBeVisible()
    await expect(page.getByText('Una riga di prova')).toBeVisible()

    // The header links must be clickable on a portrait page, and "back" returns to the grid.
    await page.locator('a.logo').first().click()
    await expect(page).toHaveURL(/\/$/)
    await page.goto('/ritratti')
    // Opening a portrait runs a view transition: the photo flies from its tile to the page.
    await page.evaluate(() => {
      const w = window as unknown as { __vt: number }
      const start = document.startViewTransition?.bind(document)
      w.__vt = 0
      if (start) {
        document.startViewTransition = ((...args: Parameters<typeof start>) => {
          w.__vt++
          return start(...args)
        }) as typeof document.startViewTransition
      }
    })
    await page.locator('.tile').first().click()
    await expect(page).toHaveURL(new RegExp(`/ritratti/${first.slug}$`))
    expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt)).toBeGreaterThan(
      0,
    )
    await page.getByRole('link', { name: /Indietro/ }).click()
    await expect(page).toHaveURL(/\/ritratti$/)

    const hidden = await request.get(`/ritratti/${second.slug}`)
    expect(await hidden.text()).toContain('Pagina non trovata')

    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`/ritratti/${first.slug}`)
    expect(sitemap).not.toContain(second.slug)
  })

  test('an article uses the layout chosen for it', async ({ page }) => {
    const media = (await (await page.request.get('/api/media?limit=1')).json()).docs[0]
    await created(
      await page.request.post('/api/posts', {
        ...json,
        data: {
          title: 'Domande di prova',
          layout: 'domande',
          theme: 'mostre',
          cover: media.id,
          qa: [
            { question: 'Perché i ritratti?', answer: 'Perché un volto cambia mentre lo guardi.' },
          ],
          _status: 'published',
        },
      }),
    )
    await created(
      await page.request.post('/api/posts', {
        ...json,
        data: {
          title: 'Una mano di prova',
          layout: 'dietro',
          theme: 'dietro-il-ritratto',
          cover: media.id,
          exifLine: '85 mm · f/2 · ISO 400',
          timeline: [{ label: '17:02 · La domanda', highlight: true, text: 'Non ha risposto.' }],
          _status: 'published',
        },
      }),
    )

    await page.goto('/diario')
    await expect(page.locator('.fr')).toHaveCount(2)

    await page.goto('/diario/domande-di-prova')
    await expect(page.locator('ol.qa li')).toHaveCount(1)
    await expect(page.getByText('Perché un volto cambia mentre lo guardi.')).toBeVisible()

    await page.goto('/diario/una-mano-di-prova')
    await expect(page.locator('ol.timeline li')).toHaveCount(1)
    await expect(page.getByText('85 mm')).toBeVisible()
  })

  test('the texts of each page are edited on that page and the menu follows the pages', async ({
    page,
    request,
  }) => {
    const { docs } = await (await page.request.get('/api/pages?limit=50&depth=0', json)).json()
    const bySlug = Object.fromEntries(docs.map((d: { slug: string }) => [d.slug, d]))
    for (const slug of [
      'home',
      'chi-e',
      'ritratti',
      'diario',
      'dicono-di-me',
      'galleria-privata',
    ]) {
      expect(bySlug[slug], slug).toBeTruthy()
    }

    const edit = async (slug: string, data: object) =>
      page.request.patch(`/api/pages/${bySlug[slug].id}`, {
        ...json,
        data: { ...data, _status: 'published' },
      })
    expect(
      (await edit('diario', { diary: { subtitle: 'Sottotitolo di prova' } })).ok(),
    ).toBeTruthy()
    expect(
      (await edit('ritratti', { menuLabel: 'Volti', portraits: { empty: 'Nessun volto' } })).ok(),
    ).toBeTruthy()
    expect((await edit('galleria-privata', { gate: { submit: 'Entra' } })).ok()).toBeTruthy()

    // Published edits reach the public pages without a redeploy.
    await page.goto('/diario')
    await expect(page.getByText('Sottotitolo di prova')).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: 'Principale' }).getByText('Volti'),
    ).toBeVisible()
    expect(await (await request.get('/chi-e')).text()).toContain('Volti')

    // The pages the design is built around cannot be deleted, renamed or turned into another kind.
    expect((await page.request.delete(`/api/pages/${bySlug['diario'].id}`, json)).ok()).toBeFalsy()
    await edit('diario', { slug: 'altro', kind: 'text' })
    const again = await (await page.request.get(`/api/pages/${bySlug['diario'].id}`, json)).json()
    expect([again.slug, again.kind]).toEqual(['diario', 'diary'])
    // ...and they are not served as plain text pages.
    expect(await (await request.get('/galleria-privata')).text()).toContain('Pagina non trovata')
  })

  test('"Dicono di me" shows the published answers with safe links, and joins the menu with the first one', async ({
    page,
    request,
  }) => {
    const nav = page.getByRole('navigation', { name: 'Principale' })
    // Nothing published yet: the page says so, and it is not advertised anywhere.
    await page.goto('/dicono-di-me')
    await expect(page.getByText('Le prime voci arrivano presto.')).toBeVisible()
    await expect(nav.getByText('Dicono di me')).toHaveCount(0)
    expect(await (await request.get('/dicono-di-me')).text()).toContain('noindex')
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain('/dicono-di-me')

    const media = (await (await page.request.get('/api/media?limit=1')).json()).docs[0]
    await created(
      await page.request.post('/api/testimonials', {
        ...json,
        data: {
          name: 'Giulia',
          role: 'Modella',
          question: 'Cosa hai pensato quando hai visto la foto?',
          photo: media.id,
          quote: 'Mi sono vista per la prima volta.',
          order: 1,
          profiles: [
            { network: 'instagram', handle: '@giulia.rossi' },
            { network: 'website', handle: 'javascript:alert(1)' },
            { network: 'tiktok', handle: 'https://www.tiktok.com/@giulia' },
          ],
          _status: 'published',
        },
      }),
    )
    // Someone with no question of their own gets the standard one of the page.
    await created(
      await page.request.post('/api/testimonials', {
        ...json,
        data: {
          name: 'Marco',
          role: 'MUA',
          photo: media.id,
          quote: 'Un set tranquillo.',
          order: 2,
          _status: 'published',
        },
      }),
    )
    // A draft stays private.
    await created(
      await page.request.post('/api/testimonials?draft=true', {
        ...json,
        data: { name: 'Bozza', photo: media.id, quote: 'Non ancora.', _status: 'draft' },
      }),
    )

    await page.goto('/dicono-di-me')
    await expect(page.locator('.voice')).toHaveCount(2)
    await expect(page.getByText('Mi sono vista per la prima volta.')).toBeVisible()
    await expect(page.getByText('Non ancora.')).toHaveCount(0)
    const giulia = page.locator('.voice').first()
    await expect(giulia.getByRole('heading', { level: 2 })).toHaveText(
      'Cosa hai pensato quando hai visto la foto?',
    )
    await expect(giulia.getByRole('heading', { level: 3 })).toContainText('Modella')
    const marco = page.locator('.voice').nth(1)
    await expect(marco.getByRole('heading', { level: 2 })).toHaveText(
      'Com’è stato lavorare con me?',
    )
    await expect(marco.getByRole('heading', { level: 3 })).toContainText('MUA')
    await expect(giulia.locator('img')).toHaveAttribute('alt', 'Foto di Giulia')
    // Only real web addresses become links: the "javascript:" one is dropped.
    const links = page.locator('.voice-links a')
    await expect(links).toHaveCount(2)
    await expect(links.first()).toHaveAttribute('href', 'https://www.instagram.com/giulia.rossi')
    await expect(links.nth(1)).toHaveAttribute('href', 'https://www.tiktok.com/@giulia')
    await expect(links.first()).toHaveAttribute('rel', /noopener/)
    expect(await page.content()).not.toContain('href="javascript:')
    await expect(nav.getByText('Dicono di me')).toBeVisible()
    expect(await (await request.get('/dicono-di-me')).text()).not.toContain('noindex')
    expect(await (await request.get('/sitemap.xml')).text()).toContain('/dicono-di-me')

    // The standard question is a text of the page, edited in Pages.
    const { docs } = await (
      await page.request.get('/api/pages?where[slug][equals]=dicono-di-me&depth=0', json)
    ).json()
    await created(
      await page.request.patch(`/api/pages/${docs[0].id}`, {
        ...json,
        data: { say: { question: 'Cosa è cambiato, dopo?' }, _status: 'published' },
      }),
    )
    await page.goto('/dicono-di-me')
    await expect(marco.getByRole('heading', { level: 2 })).toHaveText('Cosa è cambiato, dopo?')
    await expect(giulia.getByRole('heading', { level: 2 })).toHaveText(
      'Cosa hai pensato quando hai visto la foto?',
    )
  })

  test('an article can have a sponsor, whatever its layout', async ({ page }) => {
    const media = (await (await page.request.get('/api/media?limit=1')).json()).docs[0]
    const sponsor = { name: 'Marca di prova', url: 'https://example.com/', logo: media.id }
    const layouts = {
      campo: {},
      fotoracconto: { intro: 'Una giornata.' },
      domande: { qa: [{ question: 'Perché?', answer: 'Perché sì.' }] },
      dietro: { timeline: [{ label: '17:00 · Prova', text: 'Testo.' }] },
    }
    for (const [layout, extra] of Object.entries(layouts)) {
      await created(
        await page.request.post('/api/posts', {
          ...json,
          data: {
            title: `Sponsor ${layout}`,
            layout,
            theme: 'mostre',
            cover: media.id,
            sponsor,
            ...extra,
            _status: 'published',
          },
        }),
      )
      await page.goto(`/diario/sponsor-${layout}`)
      const box = page.locator('.sponsor')
      await expect(box, layout).toContainText('In collaborazione con')
      await expect(box, layout).toContainText('Marca di prova')
      await expect(box.locator('a'), layout).toHaveAttribute('href', 'https://example.com/')
      await expect(box.locator('a'), layout).toHaveAttribute('rel', /sponsored/)
      // The name is written next to the logo, so the logo itself is not read out twice.
      await expect(box.locator('img'), layout).toHaveAttribute('alt', '')
    }

    // No sponsor, no block; an address that is not http(s) never becomes a link.
    await created(
      await page.request.post('/api/posts', {
        ...json,
        data: { title: 'Senza sponsor', layout: 'campo', theme: 'mostre', _status: 'published' },
      }),
    )
    await page.goto('/diario/senza-sponsor')
    await expect(page.locator('.sponsor')).toHaveCount(0)
    await created(
      await page.request.post('/api/posts', {
        ...json,
        data: {
          title: 'Sponsor senza link',
          layout: 'campo',
          theme: 'mostre',
          sponsor: { name: 'Solo nome', url: 'javascript:alert(1)' },
          _status: 'published',
        },
      }),
    )
    await page.goto('/diario/sponsor-senza-link')
    await expect(page.locator('.sponsor')).toContainText('Solo nome')
    await expect(page.locator('.sponsor a')).toHaveCount(0)
  })

  test('search engines get descriptions, structured data and an image sitemap', async ({
    page,
    request,
  }) => {
    await created(
      await page.request.post('/api/globals/site-settings', {
        ...json,
        data: { siteName: 'Nome di prova', googleSiteVerification: 'abc123' },
      }),
    ).catch(() => undefined)

    const head = async (path: string) => {
      const html = await (await request.get(path)).text()
      return {
        html,
        description: html.match(/<meta name="description" content="([^"]+)"/)?.[1],
        ogUrl: html.match(/<meta property="og:url" content="([^"]+)"/)?.[1],
        types: [...html.matchAll(/"@type":"([A-Za-z]+)"/g)].map((m) => m[1]),
      }
    }

    for (const path of ['/', '/ritratti', '/chi-e', '/diario']) {
      const h = await head(path)
      expect(h.description, `${path} description`).toBeTruthy()
      expect(h.ogUrl, `${path} og:url`).toBeTruthy()
    }
    expect((await head('/')).html).toContain('<title>Nome di prova — ritrattista concettuale')
    expect((await head('/')).html).toContain('name="google-site-verification" content="abc123"')
    expect((await head('/')).types).toEqual(expect.arrayContaining(['WebSite', 'Person']))
    expect((await head('/chi-e')).types).toContain('ProfilePage')
    expect((await head('/ritratti')).types).toEqual(
      expect.arrayContaining(['ImageGallery', 'BreadcrumbList']),
    )

    const list = await (await request.get('/ritratti')).text()
    const portrait = list.match(/href="(\/ritratti\/[a-z0-9-]+)"/)?.[1]
    expect(portrait).toBeTruthy()
    const p = await head(portrait!)
    expect(p.description).toBeTruthy()
    expect(p.types).toEqual(expect.arrayContaining(['ImageObject', 'BreadcrumbList']))

    const diary = await (await request.get('/diario')).text()
    const post = diary.match(/href="(\/diario\/[a-z0-9-]+)"/)?.[1]
    const a = await head(post!)
    expect(a.types).toEqual(expect.arrayContaining(['BlogPosting', 'BreadcrumbList']))
    expect(a.html).toContain('property="og:type" content="article"')

    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('<image:loc>')
    expect(sitemap).toContain('<lastmod>')
  })

  test('a photo that is still in use cannot be deleted', async ({ page }) => {
    const [first] = (
      await (
        await page.request.get('/api/portraits?draft=true&sort=_order&limit=5&depth=0', json)
      ).json()
    ).docs
    const res = await page.request.delete(`/api/media/${first.image}`, json)
    expect(res.status()).toBe(409)
    expect(await res.text()).toContain('still in use')
  })

  test('a private gallery needs its password, then expires', async ({ page, browser }) => {
    const photo = await created(
      await page.request.post('/api/private-media', {
        ...json,
        multipart: {
          file: { name: 'secret.jpg', mimeType: 'image/jpeg', buffer: await jpeg('#2980b9') },
          _payload: JSON.stringify({ alt: 'Secret' }),
        },
      }),
    )
    const gallery = await created(
      await page.request.post('/api/private-galleries', {
        ...json,
        data: { title: 'Galleria di prova', newPassword: 'luce', photos: [photo.id] },
      }),
    )

    // A visitor, not an admin.
    const visitor = await (await browser.newContext({ baseURL: ORIGIN })).newPage()
    const open = async (password: string) => {
      await visitor.goto('/galleries/galleria-di-prova')
      if (await visitor.locator('input[name=password]').count()) {
        await visitor.locator('input[name=password]').fill(password)
        await visitor.keyboard.press('Enter')
      }
    }

    await open('sbagliata')
    await expect(visitor.getByText('Ancora sfocato. Riprova.')).toBeVisible()
    await expect(visitor.locator('main img')).toHaveCount(0)

    await open('luce')
    await expect(visitor.locator('main img')).toHaveCount(1)
    await expect
      .poll(() => visitor.locator('main img').evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0)

    // The photo opens full screen and can be saved.
    await visitor.locator('.shot').first().click()
    const viewer = visitor.getByRole('dialog')
    await expect(viewer).toBeVisible()
    await expect(viewer.getByText('1 / 1')).toBeVisible()
    const [saved] = await Promise.all([
      visitor.waitForEvent('download'),
      viewer.getByRole('link', { name: 'Scarica' }).click(),
    ])
    expect(saved.suggestedFilename()).toMatch(/\.jpg$/)
    await visitor.keyboard.press('Escape')
    await expect(viewer).toBeHidden()

    const after = await (
      await page.request.get(`/api/private-galleries/${gallery.id}`, json)
    ).json()
    expect(after.accessCount).toBe(1)

    await created(
      await page.request.patch(`/api/private-galleries/${gallery.id}`, {
        ...json,
        data: { expiresAt: '2020-01-01T00:00:00.000Z' },
      }),
    )
    await visitor.reload()
    await expect(visitor.getByText('non è più disponibile')).toBeVisible()
    await expect(visitor.locator('main img')).toHaveCount(0)

    // Private galleries are never advertised.
    const sitemap = await (await page.request.get('/sitemap.xml')).text()
    expect(sitemap).not.toContain('galleries')
    await visitor.context().close()
  })

  test('a series shows its description, and a portrait without a question speaks of its series', async ({
    page,
  }) => {
    const media = (await (await page.request.get('/api/media?limit=1')).json()).docs[0]
    const serie = await created(
      await page.request.post('/api/projects', {
        ...json,
        data: {
          title: 'Casa dolce casa',
          year: 2026,
          description: 'Un progetto sulle stanze di chi vive da solo.',
          _status: 'published',
        },
      }),
    )
    const mk = async (extra: Record<string, unknown>) =>
      (await (
        await page.request.post('/api/portraits', {
          ...json,
          data: { image: media.id, _status: 'published', ...extra },
        })
      ).json()) as { doc: { id: number; slug: string } }
    // One portrait of the series without a question, one with it, and a single one: the filters show.
    const noQuestion = await mk({ series: serie.id })
    const withQuestion = await mk({ series: serie.id, question: 'Che stanza sei?' })
    const single = await mk({ question: 'Chi eri?' })

    // New portraits go last, in the order they were created (position kept by the drag handle).
    const ids = (
      await (await page.request.get('/api/portraits?sort=_order&limit=100&depth=0', json)).json()
    ).docs.map((d: { id: number }) => d.id)
    expect(ids.indexOf(noQuestion.doc.id)).toBeLessThan(ids.indexOf(withQuestion.doc.id))
    expect(ids.indexOf(withQuestion.doc.id)).toBeLessThan(ids.indexOf(single.doc.id))

    // The description appears under the filters only when its series is chosen.
    await page.goto('/ritratti')
    await expect(page.locator('.series-note')).toHaveCount(0)
    await page.getByRole('button', { name: /Casa dolce casa/ }).click()
    await expect(page.locator('.series-note')).toContainText('2026')
    await expect(page.locator('.series-note')).toContainText(
      'Un progetto sulle stanze di chi vive da solo.',
    )

    // "Pin first in its series": the pinned photo leads the series, and "All" keeps the normal order.
    await page.request.patch(`/api/portraits/${withQuestion.doc.id}`, {
      ...json,
      data: { pinFirst: true },
    })
    await page.goto('/ritratti')
    await page.getByRole('button', { name: /Casa dolce casa/ }).click()
    await expect(page.locator('.tile').first()).toHaveAttribute(
      'href',
      `/ritratti/${withQuestion.doc.slug}`,
    )
    await page.getByRole('button', { name: /^Tutti/ }).click()
    const hrefs = await page
      .locator('.tile')
      .evaluateAll((a) => a.map((e) => e.getAttribute('href')))
    expect(hrefs.indexOf(`/ritratti/${noQuestion.doc.slug}`)).toBeLessThan(
      hrefs.indexOf(`/ritratti/${withQuestion.doc.slug}`),
    )

    // Without a question the page is titled by the series and shows its description;
    // there is no empty "La domanda" label.
    await page.goto(`/ritratti/${noQuestion.doc.slug}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Casa dolce casa' })).toBeVisible()
    await expect(page.locator('.series-text')).toContainText(
      'Un progetto sulle stanze di chi vive da solo.',
    )
    await expect(page.locator('.kicker')).not.toContainText('La domanda')
    // With a question nothing changes.
    await page.goto(`/ritratti/${withQuestion.doc.slug}`)
    await expect(page.getByRole('heading', { level: 1, name: 'Che stanza sei?' })).toBeVisible()
    await expect(page.locator('.series-text')).toHaveCount(0)
    await expect(page.locator('.kicker')).toContainText('La domanda')

    for (const d of [noQuestion, withQuestion, single])
      await page.request.delete(`/api/portraits/${d.doc.id}`, json)
    await page.request.delete(`/api/projects/${serie.id}`, json)
  })
})

test('on a phone the home is a list you scroll: the face in the middle is in focus, one tap opens it', async ({
  browser,
}) => {
  const context = await browser.newContext({
    baseURL: ORIGIN,
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  await page.goto('/')
  const field = page.locator('.field.home')
  await expect(field).toBeVisible()
  // At the top the home asks its own question and says what to do.
  await expect(page.locator('h1.question')).toHaveText(/Chi eri prima/)
  await expect(page.locator('.phone-hint')).toBeVisible()
  // Faces that only repeat another one are not in the list.
  await expect(page.locator('a.card:visible')).toHaveCount(1)

  // Scrolling brings the face to the middle: it sharpens and its question and button appear.
  await page.evaluate(() => window.scrollTo(0, 60))
  await expect(page.locator('h1.question')).toHaveText('Chi vedi, quando ti guardi?')
  await expect(page.getByRole('link', { name: /Apri il ritratto/ })).toBeVisible()
  await expect(page).toHaveURL(`${ORIGIN}/`)
  // The questions replace each other, they never pile up.
  await expect(page.locator('h1')).toHaveCount(1)
  // One tap opens it.
  await page.locator('a.card:visible').first().tap()
  await expect(page).toHaveURL(/\/ritratti\/ritratto-/)
  // Nothing may scroll sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await context.close()
})

test('shared links get a preview image, and the site has its icons', async ({ request }) => {
  for (const path of ['/', '/ritratti', '/chi-e', '/diario']) {
    const html = await (await request.get(path)).text()
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1]
    expect(og, path).toBeTruthy()
    const img = await request.get(og!.replace(/^https?:\/\/[^/]+/, ''))
    expect(img.ok(), og).toBeTruthy()
    expect(img.headers()['content-type']).toBe('image/png')
    expect((await img.body()).length).toBeGreaterThan(5000)
  }
  const html = await (await request.get('/')).text()
  expect(html).toContain('rel="icon"')
  expect(html).toContain('rel="apple-touch-icon"')
  const apple = html.match(/<link rel="apple-touch-icon" href="([^"]+)"/)?.[1]
  expect(apple).toBeTruthy()
  expect((await request.get(apple!)).headers()['content-type']).toContain('image/png')
})

test('the maker signs the footer of the pages and the home, with a link to their site', async ({
  request,
}) => {
  for (const path of ['/', '/ritratti', '/chi-e', '/diario', '/dicono-di-me']) {
    const html = await (await request.get(path)).text()
    expect(html, path).toContain('fatto a mano da')
    expect(html, path).toContain('href="https://canellariccardo.it/')
  }
})

test('keyboard users can skip to the content and every page has a main landmark', async ({
  page,
  request,
}) => {
  await page.goto('/chi-e')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Vai al contenuto' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()

  for (const path of ['/', '/ritratti', '/chi-e', '/diario', '/dicono-di-me']) {
    const html = await (await request.get(path)).text()
    expect(html.match(/<main[ >]/g)?.length, `${path} has one main`).toBe(1)
  }
})

test('security headers: CSP on the public site only', async ({ request }) => {
  const site = await request.get('/')
  expect(site.headers()['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(site.headers()['x-content-type-options']).toBe('nosniff')

  const admin = await request.get('/admin/login')
  expect(admin.headers()['content-security-policy']).toBeUndefined()
  expect(admin.headers()['x-content-type-options']).toBe('nosniff')
})

test('the visit counter counts a page once per visitor, and the admin shows it', async ({
  browser,
  page,
}) => {
  // A visitor: no admin session, and a browser that is not "headless" (those are left out as robots).
  const visitor = await browser.newContext({
    baseURL: ORIGIN,
    userAgent:
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
  })
  const v = await visitor.newPage()
  const hit = () => v.waitForResponse((r) => r.url().endsWith('/hit'))
  const [first] = await Promise.all([hit(), v.goto('/ritratti')])
  expect(first.status()).toBe(204)
  // A reload within half an hour is the same view.
  const [second] = await Promise.all([hit(), v.reload()])
  expect(second.status()).toBe(204)
  await visitor.close()

  await page.goto('/admin/login', { waitUntil: 'networkidle' })
  await page.locator('input[name=username]').fill(USERNAME)
  await page.locator('input[name=password]').fill(PASSWORD)
  await page.getByRole('button', { name: 'Login' }).click()
  await expect(page).toHaveURL(/\/admin(\/)?$/)
  await page.goto('/admin/stats')
  await expect(page.getByRole('heading', { name: 'Statistics' })).toBeVisible()
  await expect(page.locator('tr', { hasText: /^\/ritratti1$/ })).toHaveCount(1)
})
