import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { JUDUL } from '../src/massal/kolomBerkas'

const semua = JSON.parse(readFileSync('src/risiko/__tests__/acuan_python.json', 'utf8')) as { isian: Record<string, unknown>; jalur: string }[]
/** 120 pengajuan. Data acuan urut menurut rekomendasi, jadi diambil merata. Baris 7 dan 11 dirusak. */
const JUMLAH = 120
const acuan = semua.filter((_, i) => i % 4 === 0).slice(0, JUMLAH)
const csv = () => {
  const baris = acuan.map((a, i) => {
    const sel = JUDUL.map(([j, n]) => (i === 5 && j === 'fico_score' ? 640 : i === 9 && j === 'annual_income' ? '' : a.isian[n] ?? 'unknown'))
    return [`RAHASIA-${i}`, ...sel].join(',')
  })
  return [['applicant_id', ...JUDUL.map(([j]) => j)].join(','), ...baris].join('\r\n')
}
const unggah = (p: Page, isi: string, name = 'pengajuan.csv') => p.locator('input[type=file]').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(isi) })
const judul = (p: Page) => p.getByRole('heading', { level: 2 })
const nilai = (p: Page) => p.getByRole('button', { name: /^Assess \d/ })
const baris = (p: Page) => p.locator('.tabel-hasil tbody tr')
const isiUnduhan = async (p: Page, tombol: string) => {
  const tunggu = p.waitForEvent('download')
  await p.getByRole('button', { name: tombol }).click()
  const d = await tunggu
  return { nama: d.suggestedFilename(), teks: readFileSync((await d.path())!, 'utf8') }
}

test('dari kalkulator ke CSV, coba contoh, buka satu pengajuan, lalu kembali', async ({ page }) => {
  await page.goto('/calculator')
  await page.getByRole('link', { name: 'Upload a CSV' }).click()
  await expect(page).toHaveURL(/\/batch$/)
  await page.getByRole('button', { name: 'Try three fictional applicants' }).click()
  await expect(judul(page)).toHaveText('3 applicants are ready')
  await expect(judul(page)).toBeFocused()
  await nilai(page).click()
  await expect(judul(page)).toHaveText('3 applicants assessed')
  await expect(baris(page).locator('th')).toHaveText(['Raka', 'Bimo', 'Nadia']) // terburuk lebih dulu

  await page.getByRole('button', { name: 'Bimo' }).click()
  await expect(judul(page)).toHaveText('Recommendation: Review')
  await expect(page.locator('.hasil-penanda')).toHaveText('Applicant Bimo')
  await expect(page.locator('.hasil-utama')).toContainText('5.3%') // sama dengan kalkulator
  await expect(page.locator('.ringkasan')).toContainText('13.59%')
  await expect(page.locator('.lembar mark')).toHaveText([/^C2/, /^13\.59%/, /^23%/])
  await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to list' }).click()
  await expect(page.getByRole('button', { name: 'Bimo' })).toBeFocused()
  await page.goBack()
  await expect(judul(page)).toHaveText('Recommendation: Review')
  await page.goBack()
  await expect(judul(page)).toHaveText('3 applicants assessed')
})

test('file dengan baris bermasalah: periksa, saring, urutkan, dan unduh', async ({ page }) => {
  await page.goto('/batch?step=results&row=4') // tanpa file, kembali ke awal
  await expect(page).toHaveURL(/\/batch$/)
  await unggah(page, csv())
  await expect(judul(page)).toHaveText('118 applicants are ready, 2 need fixing')
  await expect(page.locator('.massal-periksa')).toContainText('1,234.56')
  await expect(page.locator('.massal-masalah tbody tr')).toContainText([/^7RAHASIA-5.*Scores below 660/, /^11RAHASIA-9.*annual_income: This value is missing/])
  const rusak = await isiUnduhan(page, 'Download these rows')
  expect(rusak.nama).toBe('pengajuan-to-fix.csv')
  expect(rusak.teks.trim().split('\r\n')).toHaveLength(3)

  await nilai(page).click()
  await expect(baris(page)).toHaveCount(50)
  await expect(page.getByText('1 to 50 of 118')).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await expect(page.getByText('51 to 100 of 118')).toBeVisible()

  const ditolak = acuan.filter((a, i) => i !== 5 && i !== 9 && a.jalur === 'tolak').length
  await page.getByRole('group', { name: 'Filter by recommendation' }).getByRole('button', { name: 'Decline' }).click()
  await expect(page.getByRole('heading', { name: `Decline: ${ditolak}` })).toBeVisible()
  await page.getByRole('button', { name: 'Loan amount' }).click()
  await expect(page.getByRole('columnheader', { name: 'Loan amount' })).toHaveAttribute('aria-sort', 'descending')
  const jumlah = (await baris(page).locator('td:last-child').allTextContents()).map((s) => Number(s.replace(/[$,]/g, '')))
  expect(jumlah.length).toBeGreaterThan(5)
  expect(jumlah).toEqual([...jumlah].sort((a, b) => b - a))
  // Saringan dan urutan tetap setelah membuka satu pengajuan.
  await baris(page).nth(2).getByRole('button').click()
  await expect(judul(page)).toHaveText('Recommendation: Decline')
  expect(page.url()).toMatch(/\/batch\?step=results&row=\d+$/)
  await page.getByRole('button', { name: 'Back to list' }).click()
  await expect(page.getByRole('heading', { name: `Decline: ${ditolak}` })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Loan amount' })).toHaveAttribute('aria-sort', 'descending')

  const hasil = await isiUnduhan(page, 'Download results')
  expect(hasil.nama).toBe('pengajuan-results.csv')
  const isi = hasil.teks.trim().split('\r\n')
  expect(isi).toHaveLength(JUMLAH + 1) // semua baris, bukan hanya yang tersaring
  expect(isi.filter((b) => b.includes(',Assessed,'))).toHaveLength(118)
  expect(isi.filter((b) => b.includes(',Decline,'))).toHaveLength(ditolak)
})

test('file yang ditolak menjelaskan sebabnya, lalu file yang benar tetap bisa dipakai', async ({ page }) => {
  await page.goto('/batch')
  const galat = page.getByRole('alert')
  await unggah(page, 'PK\u0003\u0004', 'pengajuan.xlsx')
  await expect(galat).toContainText('Excel workbook')
  await unggah(page, csv().replace('fico_score', 'skor'))
  await expect(galat).toHaveText('A column is missing: fico_score.')
  await unggah(page, `${csv()}\r\n${csv().split('\r\n')[1].replace(/,(\d+)\.(\d+),/, ',"$1,$2",')}`)
  await expect(galat).toContainText('written in two ways')
  await periksaAxe(page)
  // Seret dan lepas
  const data = await page.evaluateHandle((isi) => { const d = new DataTransfer(); d.items.add(new File([isi], 'seret.csv')); return d }, csv())
  await page.locator('.jatuhkan').dispatchEvent('drop', { dataTransfer: data })
  await expect(judul(page)).toHaveText('118 applicants are ready, 2 need fixing')
})

test('kedua template bisa diunduh dan diunggah kembali', async ({ page }) => {
  await page.goto('/batch')
  for (const [tombol, angka] of [['Standard template', '1,234.56'], ['Template for Indonesian Excel', '1.234,56']]) {
    const t = await isiUnduhan(page, tombol)
    await unggah(page, t.teks, t.nama)
    await expect(judul(page)).toHaveText('3 applicants are ready')
    await expect(page.locator('.massal-periksa')).toContainText(angka)
    await page.getByRole('button', { name: 'Back', exact: true }).click()
  }
})

test('isi file tidak dikirim ke jaringan maupun disimpan', async ({ page }) => {
  const mencurigakan: string[] = []
  const fileSendiri = /^(http:\/\/localhost:4173\/(batch|ikon\.svg|assets\/[\w.-]+|model\/(model|konstanta|metrik)\.json)|blob:http:\/\/localhost:4173\/[\w-]+)$/
  page.context().on('request', (r) => {
    if (r.url().startsWith('edge://')) return // panel unduhan milik browser, bukan jaringan
    if (r.method() !== 'GET' || r.postData() !== null || !fileSendiri.test(r.url())) mencurigakan.push(`${r.method()} ${r.url()}`)
  })
  await page.goto('/batch')
  await unggah(page, csv())
  await nilai(page).click()
  await baris(page).first().getByRole('button').click()
  await expect(page.locator('.panggung')).toBeVisible()
  expect(page.url()).not.toContain('RAHASIA')
  await page.getByRole('button', { name: 'Back to list' }).click()
  await isiUnduhan(page, 'Download results')
  await page.waitForTimeout(500)
  expect(mencurigakan).toEqual([])
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0)
})

test('model gagal dimuat: file tetap ada dan bisa dicoba lagi', async ({ page }) => {
  await page.route('**/model/model.json', (r) => r.abort())
  await page.goto('/batch')
  await unggah(page, csv())
  await expect(page.getByRole('alert')).toContainText("The model didn't load")
  await expect(nilai(page)).toBeDisabled()
  await page.unroute('**/model/model.json')
  await page.getByRole('button', { name: 'Try again' }).click()
  await nilai(page).click()
  await expect(judul(page)).toHaveText('118 applicants assessed')
})

test('bisa dipakai dengan keyboard', async ({ page }) => {
  await page.goto('/batch')
  await page.getByRole('button', { name: 'Try three fictional applicants' }).focus()
  await page.keyboard.press('Enter')
  await expect(judul(page)).toBeFocused()
  await nilai(page).focus()
  await page.keyboard.press('Enter')
  await expect(judul(page)).toHaveText('3 applicants assessed')
  await expect(judul(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'Approve: 1' })).toBeVisible()
  await page.getByRole('button', { name: 'Nadia' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('region', { name: 'Assessment result' })).toBeFocused()
})

for (const lebar of [375, 768, 1440]) {
  test(`tampilan dan aksesibilitas CSV pada ${lebar}px`, async ({ page }) => {
    await page.setViewportSize({ width: lebar, height: 900 })
    const cek = async (nama: string) => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
      await periksaAxe(page)
      await page.screenshot({ path: `test-results/tampilan/csv-${lebar}-${nama}.png` })
    }
    await page.goto('/batch')
    await expect(judul(page)).toBeVisible()
    await cek('1-unggah')
    await unggah(page, csv())
    await expect(judul(page)).toContainText('need fixing')
    await cek('2-periksa')
    await nilai(page).click()
    await expect(judul(page)).toContainText('assessed')
    await cek('3-hasil')
    await baris(page).first().getByRole('button').click()
    await expect(page.locator('.panggung')).toBeVisible()
    await cek('4-rincian')
  })
}

async function periksaAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
}
