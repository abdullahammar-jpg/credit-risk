import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { BerkasModel } from '../../risiko/jenis'
import { nilai } from '../../risiko/nilai'
import { CONTOH } from '../contoh'
import { bacaAngka, periksa } from '../validasi'

const baca = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const berkas: BerkasModel = {
  model: baca('public/model/model.json'),
  konstanta: baca('public/model/konstanta.json'),
  metrik: baca('public/model/metrik.json'),
}
const dasar = CONTOH[0].formulir
const uji = (ubah: Partial<typeof dasar>) => periksa({ ...dasar, ...ubah }, berkas.konstanta)

describe('bacaAngka', () => {
  it.each([
    ['12,5', 12.5], ['12.5', 12.5], ['10.000', 10000], ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['0.125', 0.125],
    [' 40000 ', 40000], ['$10,000', 10000], ['10,000', 10000], ['1,250,000', 1250000], ['0,125', 0.125], ['0', 0], ['abc', null], ['', null], ['-5', null], ['1.2.3', null], ['1e5', null],
  ])('%s', (teks, hasil) => expect(bacaAngka(teks)).toBe(hasil))
})

describe('periksa', () => {
  it('menerima isian lengkap', () => {
    const h = uji({})
    expect(h.salah).toEqual({})
    expect(h.isian).not.toBeNull()
  })
  it('menolak kolom kosong dan bukan angka', () => {
    expect(uji({ dti: '' }).salah.dti).toMatch(/fill in/i)
    expect(uji({ dti: 'abc' }).salah.dti).toMatch(/number/i)
    expect(uji({ purpose: '' }).salah.purpose).toMatch(/choose/i)
    expect(uji({ dti: '' }).isian).toBeNull()
  })
  it('menjelaskan mengapa FICO di bawah 660 tidak dihitung', () => {
    expect(uji({ fico_range_low: '659' }).salah.fico_range_low).toMatch(/660/)
    expect(uji({ fico_range_low: '660' }).salah.fico_range_low).toBeUndefined()
  })
  it('menolak nilai mustahil', () => {
    expect(uji({ annual_inc: '0' }).salah.annual_inc).toBeDefined()
    expect(uji({ open_acc: '12', total_acc: '10' }).salah.open_acc).toMatch(/total accounts/i)
    expect(uji({ open_acc: '2.5' }).salah.open_acc).toMatch(/whole/i)
    expect(uji({ loan_amnt: '40,001' }).salah.loan_amnt).toBeDefined()
  })
  it('memberi peringatan untuk nilai langka tetapi tetap menghitung', () => {
    const h = uji({ annual_inc: '900,000' })
    expect(h.peringatan.annual_inc).toBeDefined()
    expect(h.isian?.annual_inc).toBe(900000)
  })
  it('meneruskan lama kerja tidak diketahui sebagai kosong', () => {
    expect(uji({ lama_kerja: 'tidak_diketahui' }).isian?.lama_kerja).toBeNull()
    expect(uji({ lama_kerja: '0' }).isian?.lama_kerja).toBe(0)
  })
})

it('ketiga contoh nasabah sah dan jatuh di tiga jalur berbeda', () => {
  const jalur = CONTOH.map((c) => {
    const { isian, peringatan } = periksa(c.formulir, berkas.konstanta)
    expect(peringatan).toEqual({})
    return nilai(isian!, berkas).jalur
  })
  expect(new Set(jalur)).toEqual(new Set(['setujui', 'tinjau', 'tolak']))
})
