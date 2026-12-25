import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { BerkasModel, Isian, Jalur } from '../jenis'
import { buatFitur } from '../fitur'
import { kelompokkan } from '../faktor'
import { cariPembanding, kontribusiAwal, nilai, tentukanJalur } from '../nilai'

const baca = (p: string) => JSON.parse(readFileSync(p, 'utf8'))
const berkas: BerkasModel = {
  model: baca('public/model/model.json'),
  konstanta: baca('public/model/konstanta.json'),
  metrik: baca('public/model/metrik.json'),
}
interface Acuan { isian: Isian; pd12: number; pd36: number; skor: number; paparan: number; jalur: Jalur; kontribusi: number[] }
const acuan: Acuan[] = baca('src/risiko/__tests__/acuan_python.json')

describe('kesesuaian dengan Python', () => {
  it('memuat 500 contoh, termasuk semua jalur dan lama kerja kosong', () => {
    expect(acuan).toHaveLength(500)
    expect(new Set(acuan.map((a) => a.jalur)).size).toBe(3)
    expect(acuan.filter((a) => a.isian.lama_kerja === null).length).toBeGreaterThanOrEqual(50)
  })

  it('PD, skor, dan jalur sama', () => {
    for (const a of acuan) {
      const h = nilai(a.isian, berkas)
      expect(Math.abs(h.pd12 - a.pd12)).toBeLessThan(1e-5)
      expect(Math.abs(h.pd36 - a.pd36)).toBeLessThan(1e-5)
      expect(Math.abs(h.skor - a.skor)).toBeLessThan(1e-5)
      expect(Math.abs(h.paparan - a.paparan)).toBeLessThan(1e-5)
      expect(h.jalur).toBe(a.jalur)
    }
  })

  it('kontribusi tiap fitur sama dengan TreeSHAP', () => {
    for (const a of acuan) {
      const k = kontribusiAwal(berkas.model, buatFitur(a.isian, berkas.konstanta))
      const selisih = Math.max(...a.kontribusi.map((v, i) => Math.abs(v - k[i])))
      expect(selisih).toBeLessThan(1e-4)
    }
  })
})

describe('jalur dan faktor', () => {
  it('skor tepat di batas masuk jalur yang lebih rendah risikonya', () => {
    const k = berkas.konstanta
    expect(tentukanJalur(k.batasTinjau, k)).toBe('setujui')
    expect(tentukanJalur(k.batasTinjau + 1e-9, k)).toBe('tinjau')
    expect(tentukanJalur(k.batasTolak, k)).toBe('tinjau')
    expect(tentukanJalur(k.batasTolak + 1e-9, k)).toBe('tolak')
  })

  it('pengelompokan faktor tidak menghilangkan kontribusi', () => {
    const x = berkas.model.fitur.slice(0, -1).map((_, i) => i + 1)
    const total = kelompokkan(berkas.model, [...x, 0]).reduce((s, f) => s + f.nilai, 0)
    expect(total).toBeCloseTo(x.reduce((a, b) => a + b, 0))
  })

  it('kelompok pembanding: pertama, tengah, dan di luar rentang', () => {
    const { desil } = berkas.metrik
    expect(cariPembanding(0.001, berkas.metrik)).toEqual({ dari: 0, sampai: desil[0].sampaiPd, macet: desil[0].macet })
    expect(cariPembanding(desil[4].sampaiPd, berkas.metrik)).toEqual({ dari: desil[3].sampaiPd, sampai: desil[4].sampaiPd, macet: desil[4].macet })
    expect(cariPembanding(0.9, berkas.metrik)).toEqual({ dari: desil[8].sampaiPd, sampai: null, macet: desil[9].macet })
  })

  it('menampilkan paling banyak tiga faktor per arah', () => {
    const h = nilai(acuan[0].isian, berkas)
    expect(h.menaikkan.length).toBeLessThanOrEqual(3)
    expect(h.menurunkan.length).toBeLessThanOrEqual(3)
    expect(h.menaikkan.every((f) => f.nilai > 0)).toBe(true)
    expect(h.menurunkan.every((f) => f.nilai < 0)).toBe(true)
  })
})
