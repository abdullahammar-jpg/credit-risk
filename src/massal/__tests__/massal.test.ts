import { readFileSync } from 'node:fs'
import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import { CONTOH } from '../../kalkulator/contoh'
import { TIDAK_DIKETAHUI } from '../../kalkulator/kolom'
import { periksa, tulis } from '../../kalkulator/validasi'
import type { BerkasModel, Isian, Jalur } from '../../risiko/jenis'
import { nilai, nilaiRingkas } from '../../risiko/nilai'
import { bacaPolos, pembaca, type Format } from '../angka'
import { BARIS_MAKS, bacaTabel, bacaTeks } from '../baca'
import { JUDUL, KOLOM } from '../kolomBerkas'
import { periksaBerkas } from '../periksaBerkas'
import { csvHasil, csvMasalah, csvTemplate } from '../unduhan'

const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const berkas: BerkasModel = { model: json('public/model/model.json'), konstanta: json('public/model/konstanta.json'), metrik: json('public/model/metrik.json') }
const judul = ['applicant_id', ...JUDUL.map(([j]) => j)]
const DASAR: Record<string, string> = {
  applicant_id: 'A-1', loan_amount: '14000', purpose: 'Debt consolidation', sub_grade: 'C2', interest_rate: '13.59', annual_income: '58000', dti: '23',
  income_verification: 'Source verified', years_in_job: '3', home_ownership: 'Rents', fico_score: '680', credit_history_years: '11', open_accounts: '12',
  total_accounts: '22', card_balance: '13200', credit_limit_used: '58', inquiries_6m: '1', late_payments_2y: '0', public_records: '0',
}
const buat = (baris: Partial<typeof DASAR>[], pemisah = ',') =>
  Papa.unparse({ fields: judul, data: baris.map((b) => judul.map((j) => ({ ...DASAR, ...b })[j])) }, { delimiter: pemisah })
const jalankan = (teks: string) => {
  const t = bacaTabel(teks)
  const p = periksaBerkas(t, berkas.konstanta)
  return { t, p, hasil: p.siap.map((b) => nilaiRingkas(b.isian, berkas)) }
}
const urai = (csv: string, pemisah = ',') => Papa.parse<Record<string, string>>(csv.replace(/^\uFEFF/, ''), { header: true, delimiter: pemisah, skipEmptyLines: true }).data
const byte = (...b: number[]) => new Uint8Array(b).buffer

describe('angka di file', () => {
  it.each<[Format, string, number | null]>([
    ['titik', '12.345', 12.345], ['koma', '12.345', 12345], ['titik', '1,234.5', 1234.5], ['koma', '1.234,5', 1234.5], ['koma', '13,59', 13.59],
    ['titik', '13,59', null], ['koma', '13.59', null], ['titik', '$1,234', 1234], ['koma', '0,125', 0.125], ['titik', '-5', null], ['titik', '1.2E+05', null], ['titik', '', null],
  ])('%s %s', (f, teks, v) => expect(pembaca(f)(teks)).toBe(v))

  it('memakai satu bukti untuk seluruh file', () => {
    const { p } = jalankan(buat([{ dti: '12.345' }, { interest_rate: '13.59' }]))
    expect([p.format, p.siap[0].isian.dti]).toEqual(['titik', 12.345])
  })
  it('menampilkan 12.345 sebagai desimal juga di layar hasil', () => {
    const b = jalankan(buat([{ dti: '12.345' }])).p.siap[0]
    expect(tulis(KOLOM.dti, b.formulir.dti, bacaPolos)).toBe('12.35%')
    expect(periksa(b.formulir, berkas.konstanta, bacaPolos).isian).toEqual(b.isian)
  })
  it('tanpa bukti, mengikuti pemisah kolom', () => {
    const tanpa = { interest_rate: '13', annual_income: '58.000' }
    expect(jalankan(buat([tanpa], ';')).p.siap[0].isian.annual_inc).toBe(58000)
    expect(jalankan(buat([tanpa], ',')).p.siap[0].isian.annual_inc).toBe(58)
  })
  it('menolak file yang memakai dua format', () =>
    expect(() => jalankan(buat([{ interest_rate: '13.59' }, { interest_rate: '13,59' }]))).toThrow(/"13.59" \(row 2, interest_rate\) and "13,59" \(row 3, interest_rate\)/))
})

describe('isi baris', () => {
  it('menerima teks layar, kode data, dan variasi lama kerja', () => {
    const { p } = jalankan(buat([
      { purpose: 'debt_consolidation', home_ownership: 'RENT', income_verification: 'SOURCE VERIFIED', sub_grade: 'c2' },
      { years_in_job: '10+' }, { years_in_job: 'Unknown' }, { years_in_job: '3.0' }, { years_in_job: 'Less than 1 year' },
    ]))
    expect(p.masalah).toEqual([])
    expect(p.siap[0].isian).toEqual(p.siap[3].isian)
    expect(p.siap.map((b) => b.isian.lama_kerja)).toEqual([3, 10, null, 3, 0])
    expect(p.siap[2].formulir.lama_kerja).toBe(TIDAK_DIKETAHUI)
  })
  it('melaporkan semua masalah dengan nomor baris Excel, walau ada baris kosong', () => {
    const [kepala, a, b] = buat([{}, { fico_score: '600', annual_income: '', purpose: 'yacht', dti: 'n/a', years_in_job: '12' }]).split('\r\n')
    const { p } = jalankan([kepala, a, '', ',,,,', b, ''].join('\r\n'))
    expect(p.siap.map((x) => x.nomor)).toEqual([2])
    expect(p.masalah[0].nomor).toBe(5)
    expect(p.masalah[0].pesan).toHaveLength(5)
    expect(p.masalah[0].pesan.join('\n')).toMatch(/yacht[\s\S]*annual_income: This value is missing[\s\S]*Can't read "n\/a"[\s\S]*Use 0 to 10[\s\S]*Scores below 660/)
  })
  it('menolak baris yang bergeser karena koma tanpa tanda kutip', () => {
    const [kepala, a] = buat([{}]).split('\r\n')
    const { p } = jalankan(`${kepala}\n${a.replace('14000', '14,000')}\n${a}`)
    expect([p.siap.length, p.masalah.length]).toEqual([1, 1])
    expect(p.masalah[0].pesan[0]).toContain('more values than the header')
  })
  it('memberi nama baris tanpa ID, dan mencatat ID ganda', () => {
    const { p } = jalankan(buat([{ applicant_id: '' }, {}, {}, { applicant_id: '' }]))
    expect(p.siap.map((b) => b.id)).toEqual(['Row 2', 'A-1', 'A-1', 'Row 5'])
    expect(p.idGanda).toEqual(['A-1'])
  })
  it('menerima urutan dan huruf judul yang berbeda, serta BOM', () => {
    const [a, b] = buat([{}]).split('\r\n').map((x) => x.split(',').reverse().join(','))
    expect(jalankan(`\uFEFF${a.toUpperCase().replaceAll('_', ' ')}\n${b}`).p.siap).toHaveLength(1)
  })
})

describe('file yang ditolak', () => {
  const satu = buat([{}])
  it.each([
    ['kosong', '', 'no applicants'],
    ['hanya judul', satu.split('\r\n')[0], 'no applicants'],
    ['kolom hilang', satu.replace('fico_score', 'skor'), 'A column is missing: fico_score'],
    ['kolom ganda', satu.replace('applicant_id', 'dti'), '"dti" appears more than once'],
    ['bukan template', 'nama,umur\na,1', 'None of the expected columns'],
    ['kutip tidak ditutup', satu.replace('A-1', '"A-1'), 'never closed'],
  ])('%s', (_, teks, pesan) => expect(() => jalankan(teks)).toThrow(pesan))
  it('terlalu banyak baris', () => {
    const [kepala, a] = satu.split('\r\n')
    const isi = (n: number) => [kepala, ...Array<string>(n).fill(a)].join('\n')
    expect(bacaTabel(isi(BARIS_MAKS)).baris).toHaveLength(BARIS_MAKS)
    expect(() => bacaTabel(isi(BARIS_MAKS + 1))).toThrow('10,001 applicants')
  })
  it('file Excel', () => {
    expect(() => bacaTeks(byte(0x50, 0x4b, 3, 4))).toThrow('Excel workbook')
    expect(() => bacaTeks(byte(0xd0, 0xcf, 0x11, 0xe0))).toThrow('Excel workbook')
  })
  it('membaca UTF-8 dan Windows-1252', () => {
    expect(bacaTeks(byte(0xc3, 0xa9))).toBe('é')
    expect(bacaTeks(byte(0xe9))).toBe('é')
  })
})

describe('kesesuaian dengan Python', () => {
  const acuan = json('src/risiko/__tests__/acuan_python.json') as { isian: Isian; pd12: number; pd36: number; jalur: Jalur }[]
  it.each<[Format, string]>([['titik', ','], ['koma', ';']])('500 kasus lewat CSV, format %s', (format, pemisah) => {
    const sel = (v: unknown) => (v === null ? 'unknown' : typeof v === 'number' && format === 'koma' ? String(v).replace('.', ',') : String(v))
    const csv = Papa.unparse({ fields: JUDUL.map(([j]) => j), data: acuan.map((a) => JUDUL.map(([, n]) => sel(a.isian[n]))) }, { delimiter: pemisah })
    const { p, hasil } = jalankan(csv)
    expect(p.format).toBe(format)
    expect(p.masalah).toEqual([])
    acuan.forEach((a, i) => {
      expect(Math.abs(hasil[i].pd12 - a.pd12)).toBeLessThan(1e-5)
      expect(Math.abs(hasil[i].pd36 - a.pd36)).toBeLessThan(1e-5)
      expect(hasil[i].jalur).toBe(a.jalur)
    })
  })
  it('penilaian ringkas sama dengan penilaian lengkap', () => {
    const { menaikkan: _a, menurunkan: _b, berisiko: _c, saran: _d, ...ringkas } = nilai(acuan[0].isian, berkas)
    expect(nilaiRingkas(acuan[0].isian, berkas)).toEqual(ringkas)
  })
})

describe('unduhan', () => {
  it.each<[Format, string]>([['titik', ','], ['koma', ';']])('template %s memberi hasil yang sama dengan contoh kalkulator', (format, pemisah) => {
    const { t, p, hasil } = jalankan(csvTemplate(format))
    expect([t.pemisah, p.format, p.masalah.length]).toEqual([pemisah, format, 0])
    CONTOH.forEach((c, i) => expect(p.siap[i].isian).toEqual(periksa(c.formulir, berkas.konstanta).isian))
    expect(hasil.map((h) => h.jalur)).toEqual(['setujui', 'tinjau', 'tolak'])
  })
  it('hasil memuat semua baris dan kolom asli sesuai urutan', () => {
    const { t, p, hasil } = jalankan(buat([{ applicant_id: 'x' }, { applicant_id: 'y', fico_score: '600' }, { applicant_id: 'z', annual_income: '9000000' }]))
    const baris = urai(csvHasil(t, p, hasil))
    expect(baris.map((b) => [b.applicant_id, b.status])).toEqual([['x', 'Assessed'], ['y', 'Skipped'], ['z', 'Assessed']])
    expect(baris[0]).toMatchObject({ ...DASAR, applicant_id: 'x', recommendation: 'Review', default_chance_12m: (hasil[0].pd12 * 100).toFixed(2) })
    expect(baris[1].notes).toContain('Scores below 660')
    expect(baris[2].notes).toContain('Rare in the data')
  })
  it('mengikuti format file asal', () => {
    const { t, p, hasil } = jalankan(csvTemplate('koma'))
    expect(urai(csvHasil(t, p, hasil), ';')[2].default_chance_12m).toBe((hasil[2].pd12 * 100).toFixed(2).replace('.', ','))
  })
  it('hasil bisa diunggah ulang tanpa judul ganda atau kolom hilang', () => {
    const a = jalankan(buat([{}, { fico_score: '600' }]))
    const b = jalankan(csvHasil(a.t, a.p, a.hasil))
    const c = jalankan(csvHasil(b.t, b.p, b.hasil))
    expect(c.t.judul.filter((j) => j.startsWith('status'))).toEqual(['status', 'status_2'])
    expect(c.p.siap[0].isian).toEqual(a.p.siap[0].isian)
  })
  it('baris bermasalah diunduh lengkap dengan alasannya', () => {
    const { t, p } = jalankan(buat([{}, { applicant_id: 'y', fico_score: '600' }]))
    const baris = urai(csvMasalah(t, p))
    expect(baris).toHaveLength(1)
    expect(baris[0]).toMatchObject({ applicant_id: 'y', fico_score: '600' })
    expect(baris[0].problem).toContain('Scores below 660')
  })
  it('teks mirip rumus tidak dijalankan Excel', () => {
    const id = ['=1+1', '+62', '-x', '@a', '=1+1\nb']
    const { t, p, hasil } = jalankan(buat(id.map((applicant_id) => ({ applicant_id }))))
    expect(urai(csvHasil(t, p, hasil)).map((b) => b.applicant_id)).toEqual(id.map((s) => `'${s}`))
  })
})
