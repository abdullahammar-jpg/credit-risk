import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const hasil = (p: Page) => p.getByRole('region', { name: 'Assessment result' })
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

async function periksaAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
}

const soal = (p: Page) => p.locator('.kal-form h2')
const lanjut = (p: Page) => p.getByRole('button', { name: 'Next' })
const putusan = (p: Page) => hasil(p).getByRole('heading', { level: 2 })

test('dari beranda, isi tiap langkah sampai hasil, lalu ubah satu bagian', async ({ page }) => {
  const isi = (nama: string, v: string) => page.getByRole('textbox', { name: nama }).fill(v)
  const pilih = (nama: string) => page.getByRole('radio', { name: nama, exact: true }).check()
  await page.goto('/')
  await page.getByRole('main').getByRole('link', { name: 'Assess risk' }).first().click()
  await expect(page).toHaveURL(/\/calculator$/)
  // Bimo, diisi dengan tangan: hasilnya harus sama dengan contoh.
  await isi('Loan amount', '14,000'); await pilih('Debt consolidation'); await lanjut(page).click()
  await expect(soal(page)).toBeFocused()
  await pilih('C2'); await expect(page.getByRole('textbox', { name: 'Annual interest rate' })).toHaveValue('13.59'); await lanjut(page).click()
  await isi('Annual income', '58,000'); await isi('Debt-to-income', '23'); await pilih('Source verified'); await lanjut(page).click()
  await pilih('3 years'); await pilih('Rents'); await lanjut(page).click()
  await isi('FICO score', '680'); await isi('Length of credit history', '11'); await isi('Open accounts', '12'); await isi('Total accounts', '22'); await lanjut(page).click()
  await isi('Credit card balance', '13,200'); await isi('Credit limit used', '58')
  await page.getByRole('button', { name: 'Credit inquiries, last 6 months: 1' }).click()
  await page.getByRole('button', { name: 'Late payments, last 2 years: None' }).click()
  await page.getByRole('button', { name: 'Negative public records: None' }).click()
  await page.getByRole('button', { name: 'See result' }).click()
  await expect(putusan(page)).toHaveText('Recommendation: Review')
  await expect(page.locator('.hasil-utama')).toContainText('5.3%')

  await page.getByRole('button', { name: 'Edit Rate' }).click()
  await pilih('A1')
  await expect(page.getByRole('textbox', { name: 'Annual interest rate' })).toHaveValue('5.32')
  await page.getByRole('button', { name: 'See result' }).click()
  await expect(putusan(page)).toHaveText('Recommendation: Approve')

  await page.getByRole('button', { name: 'New applicant' }).click()
  await expect(page.getByRole('textbox', { name: 'Loan amount' })).toHaveValue('')
  await expect(lanjut(page)).toBeVisible()
})

test('ketiga contoh sampai ke hasil yang berbeda', async ({ page }) => {
  await page.goto('/calculator')
  for (const [nama, jalur] of [['Nadia', 'Approve'], ['Bimo', 'Review'], ['Raka', 'Decline']]) {
    await page.getByRole('button', { name: nama }).click()
    await expect(putusan(page)).toHaveText(`Recommendation: ${jalur}`)
    const saran = page.locator('.hasil-saran')
    if (jalur === 'Approve') await expect(saran).toHaveCount(0)
    else await expect(saran.getByRole('listitem')).toHaveCount(jalur === 'Review' ? 2 : 3)
    if (jalur !== 'Decline') await page.getByRole('button', { name: 'New applicant' }).click()
  }
  await expect(hasil(page)).toContainText('The final decision still belongs to an analyst')
})

test('isian salah: pesan muncul, fokus pindah, dan langkah tidak bisa dilompati', async ({ page }) => {
  await page.goto('/calculator?step=5')
  await expect(page).toHaveURL(/\/calculator$/)
  await expect(page.getByRole('button', { name: 'Credit history' })).toBeDisabled()
  await page.getByRole('textbox', { name: 'Loan amount' }).fill('10,000')
  await lanjut(page).click()
  await expect(page.getByText('Choose an option.')).toBeVisible()
  await expect(page.getByText('1 field needs fixing.')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Debt consolidation' })).toBeFocused()
  await expect(page.getByRole('textbox', { name: 'Loan amount' })).toHaveValue('10,000')
  await periksaAxe(page)
  await page.getByRole('radio', { name: 'Car', exact: true }).check()
  await expect(page.getByText('Choose an option.')).toBeHidden()
})

test('tombol Back browser mundur satu langkah tanpa menghapus isian', async ({ page }) => {
  await page.goto('/calculator')
  await page.getByRole('button', { name: 'Raka' }).click()
  await page.getByRole('button', { name: 'Edit Credit history' }).click()
  await page.getByRole('textbox', { name: 'FICO score' }).fill('600')
  await page.getByRole('button', { name: 'See result' }).click()
  await expect(page.getByText('Scores below 660 can\'t be assessed')).toBeVisible()
  await page.getByRole('textbox', { name: 'FICO score' }).fill('700')
  await page.goBack()
  await expect(putusan(page)).toBeVisible()
  await expect(hasil(page).locator('.ringkasan')).toContainText('700')
  await page.goBack()
  await expect(page.getByRole('textbox', { name: 'Loan amount' })).toHaveValue('18,000')
})

test('model gagal dimuat: isian tetap ada dan bisa dicoba lagi', async ({ page }) => {
  await page.route('**/model/model.json', (r) => r.abort())
  await page.goto('/calculator')
  await page.getByRole('button', { name: 'Bimo' }).click()
  await expect(page.getByRole('alert')).toContainText('The model didn\'t load')
  await expect(hasil(page).locator('.ringkasan')).toContainText('$14,000')
  await page.unroute('**/model/model.json')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(putusan(page)).toHaveText('Recommendation: Review')
})

test('bunga tetap terisi bila sub-grade dipilih sebelum model selesai dimuat', async ({ page }) => {
  let lepas = () => {}
  const tertahan = new Promise<void>((ok) => { lepas = ok })
  await page.route('**/model/model.json', async (r) => { await tertahan; await r.continue() })
  await page.goto('/calculator')
  await page.getByRole('textbox', { name: 'Loan amount' }).fill('10,000')
  await page.getByRole('radio', { name: 'Car', exact: true }).check()
  await lanjut(page).click()
  await page.getByRole('radio', { name: 'C2', exact: true }).check()
  const bunga = page.getByRole('textbox', { name: 'Annual interest rate' })
  await expect(bunga).toHaveValue('')
  lepas()
  await expect(bunga).toHaveValue('13.59')
})

test('data nasabah tidak dikirim ke jaringan', async ({ page }) => {
  // Semua permintaan sejak halaman dibuka harus berupa unduhan file website sendiri, tanpa query maupun isi.
  const mencurigakan: string[] = []
  const fileSendiri = /^http:\/\/localhost:4173\/(calculator|ikon\.svg|assets\/[\w.-]+|model\/(model|konstanta|metrik)\.json)$/
  page.on('request', (r) => {
    if (r.method() !== 'GET' || r.postData() !== null || !fileSendiri.test(r.url())) mencurigakan.push(`${r.method()} ${r.url()}`)
  })
  await page.goto('/calculator')
  await page.getByRole('button', { name: 'Nadia' }).click()
  await expect(putusan(page)).toHaveText('Recommendation: Approve')
  await page.getByRole('button', { name: 'New applicant' }).click()
  await page.getByRole('button', { name: 'Raka' }).click()
  await expect(putusan(page)).toHaveText('Recommendation: Decline')
  expect(page.url()).toMatch(/\/calculator\?step=result$/) // alamat hanya memuat langkah, bukan data nasabah
  await page.waitForTimeout(500) // beri kesempatan permintaan yang tertunda
  expect(mencurigakan).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('bisa dipakai penuh dengan keyboard', async ({ page }) => {
  await page.goto('/calculator')
  await page.getByRole('button', { name: 'Nadia' }).focus()
  await page.keyboard.press('Enter')
  await expect(hasil(page)).toBeFocused()
  await page.getByRole('button', { name: 'Edit Loan' }).focus()
  await page.keyboard.press('Enter')
  await expect(soal(page)).toBeFocused()
  await page.getByRole('textbox', { name: 'Loan amount' }).focus()
  await page.keyboard.press('Control+A')
  await page.keyboard.type('20,000')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Loan amount: $5,000' })).toBeFocused()
  await page.getByRole('radio', { name: 'Home improvement' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Major purchase' })).toBeChecked()
  await page.keyboard.press('Enter')
  await expect(hasil(page)).toBeFocused()
  await expect(hasil(page).locator('.ringkasan')).toContainText('$20,000')
})

test('semua animasi diam bila perangkat memintanya', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('.pil-baris').first()).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.bilah')).toHaveCount(0)
  await page.evaluate(() => {
    const w = window as unknown as { tirai: number }
    w.tirai = 0
    new MutationObserver((m) => { for (const n of m.flatMap((x) => [...x.addedNodes])) if (n instanceof Element && n.matches('.tirai')) w.tirai++ }).observe(document.body, { childList: true })
  })
  await page.locator('.hero .tombol-pink').click()
  await expect(soal(page)).toBeVisible()
  await page.getByRole('link', { name: 'Tera, home' }).click()
  await expect(page.locator('.hero')).toBeVisible()
  expect(await page.evaluate(() => (window as unknown as { tirai: number }).tirai)).toBe(0)
})

test('tirai antara landing page dan kalkulator di kedua arah', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { tirai: number; tunggu: boolean }
    w.tirai = 0
    w.tunggu = false
    new MutationObserver((m) => {
      for (const n of m.flatMap((x) => [...x.addedNodes])) if (n instanceof Element && n.matches('.tirai')) w.tirai++
      if (document.body?.innerText.includes('Loading…')) w.tunggu = true
    }).observe(document, { childList: true, subtree: true })
  })
  const catatan = () => page.evaluate(() => { const w = window as unknown as { tirai: number; tunggu: boolean }; return [w.tirai, w.tunggu] })
  const beres = () => expect(page.locator('.tirai')).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await expect(page.locator('#performance')).toBeAttached()
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  await page.locator('.penutup').getByRole('link', { name: 'Assess risk' }).click()
  await expect(soal(page)).toBeVisible()
  await beres()
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.getByRole('textbox', { name: 'Loan amount' }).fill('10,000')
  await page.getByRole('radio', { name: 'Car', exact: true }).check()
  await lanjut(page).click()
  await expect(soal(page)).toHaveText('What rate would they pay?')
  expect(await catatan()).toEqual([1, false]) // tanpa layar tunggu, dan pindah langkah tidak memakai tirai
  await page.getByRole('link', { name: 'Tera, home' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Weigh the risk before you lend')
  await beres()
  expect(await catatan()).toEqual([2, false])

  // Berubah pikiran di tengah transisi: halaman akhirnya tetap cocok dengan alamat.
  await page.locator('.hero .tombol-pink').click()
  await expect(page.locator('.tirai')).toHaveCount(1)
  await page.goBack()
  await page.waitForTimeout(200)
  await page.goForward()
  await expect(page).toHaveURL(/\/calculator$/)
  await beres()
  await expect(soal(page)).toBeVisible()
})

test('tanpa WebGL, hero tetap terbaca', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.goto('/')
  await expect(page.locator('.sutra')).toBeHidden()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('grafik performa bisa digeser dengan keyboard dan penunjuk', async ({ page }) => {
  await page.goto('/')
  const judul = page.getByRole('heading', { name: /Hold back the riskiest/ })
  await expect(judul).toHaveText('Hold back the riskiest 20% of loans, and you stop 45% of defaults')
  const geser = page.getByRole('slider', { name: 'Share of loans held back' })
  await geser.focus()
  await page.keyboard.press('ArrowRight')
  await expect(judul).toContainText('21%')
  await geser.fill('0')
  await expect(page.locator('.tangkapan-angka')).toContainText('4.0%')
  await geser.fill('100')
  await expect(page.locator('.tangkapan-angka')).toContainText('None approved')
  await page.locator('.bidang').click() // tengah bidang
  await expect(judul).toContainText('50%')
})

test('scroll: hero menempel, bilah menutup, dan tautan bagian tepat sasaran', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await expect(page.locator('#performance')).toBeAttached()
  const tinggiBilah = () => page.locator('.bilah').first().locator('i').evaluateAll((s) => s.map((e) => new DOMMatrix(getComputedStyle(e).transform).d))
  expect(Math.max(...(await tinggiBilah()))).toBe(0) // hero utuh sebelum digulir
  expect(await page.locator('.hero').evaluate((e) => (e as HTMLElement).offsetHeight)).toBe(720)
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, innerHeight * 0.5) })
  await expect.poll(() => page.evaluate(() => Math.round(document.querySelector('.hero')!.getBoundingClientRect().top))).toBe(0)
  const skala = () => page.locator('.hero .hero-kartu').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)
  await expect.poll(skala).toBeLessThan(0.25)
  const bilah = await tinggiBilah()
  expect(bilah[0]).toBeLessThan(0.3)
  expect(bilah[4]).toBeGreaterThan(0.8)
  // Dari bawah halaman ke atas: bagian yang sedang menempel tidak boleh mengecoh tautan.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  for (const id of ['how-it-works', 'limits', 'performance']) {
    await page.locator(`.kepala a[href="#${id}"]`).click()
    await expect.poll(() => page.evaluate((i) => Math.abs(Math.round(document.getElementById(i)!.getBoundingClientRect().top)), id)).toBeLessThanOrEqual(1)
  }
  // Fokus keyboard ke bagian yang tertutup menggulir kembali ke sana.
  await page.locator('.kepala-tombol').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('.hero .tombol-pink')).toBeFocused()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(80)
})

for (const lebar of [375, 768, 1440]) {
  const geser = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  test(`tampilan dan aksesibilitas landing page pada ${lebar}px`, async ({ page }) => {
    await page.setViewportSize({ width: lebar, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Hold back the riskiest' })).toBeVisible()
    expect(await geser(page)).toBeLessThanOrEqual(0)
    await periksaAxe(page)
    await page.screenshot({ path: `test-results/tampilan/beranda-${lebar}.png`, fullPage: true })
  })

  test(`tampilan dan aksesibilitas kalkulator pada ${lebar}px`, async ({ page }) => {
    await page.setViewportSize({ width: lebar, height: 900 })
    await page.goto('/calculator')
    await page.getByRole('button', { name: 'Raka' }).click()
    await expect(putusan(page)).toHaveText('Recommendation: Decline')
    for (let i = 7; i >= 1; i--) { // dari hasil mundur ke langkah pertama
      expect(await geser(page)).toBeLessThanOrEqual(0)
      await periksaAxe(page)
      await page.screenshot({ path: `test-results/tampilan/kalkulator-${lebar}-${i}.png` })
      if (i > 1) { await page.getByRole('button', { name: 'Back', exact: true }).click(); await expect(soal(page)).toBeFocused() }
    }
  })
}
