import Papa from 'papaparse'
import { CONTOH } from '../kalkulator/contoh'
import { bacaAngka } from '../kalkulator/validasi'
import type { HasilRingkas } from '../risiko/nilai'
import { JALUR } from '../umum/jalur'
import type { Format } from './angka'
import type { Tabel } from './baca'
import { JUDUL, KOLOM, KOLOM_ID } from './kolomBerkas'
import type { HasilPeriksa } from './periksaBerkas'

// Pola bawaan Papa Parse meloloskan teks yang mengandung baris baru.
const MIRIP_RUMUS = /^[=+\-@\t\r]/

/** BOM membuat Excel membaca huruf beraksen dengan benar. */
const susun = (judul: string[], data: string[][], pemisah: string) =>
  `\uFEFF${Papa.unparse({ fields: judul, data }, { delimiter: pemisah, escapeFormulae: MIRIP_RUMUS })}\r\n`

const angkaBerkas = (format: Format) => (v: number) => (format === 'koma' ? v.toFixed(2).replace('.', ',') : v.toFixed(2))

/** File hasil yang diunggah ulang sudah punya kolom ini, jadi beri nomor supaya tidak ganda. */
function judulBaru(lama: string[], tambahan: string[]): string[] {
  const dipakai = new Set(lama.map((s) => s.toLowerCase()))
  return tambahan.map((nama) => {
    let n = 1
    while (dipakai.has(n === 1 ? nama : `${nama}_${n}`)) n++
    return n === 1 ? nama : `${nama}_${n}`
  })
}

const lengkapi = (t: Tabel, sel: string[]) => t.judul.map((_, i) => sel[i] ?? '')

export function csvHasil(t: Tabel, p: HasilPeriksa, hasil: HasilRingkas[]): string {
  const tulis = angkaBerkas(p.format)
  const tambahan = new Map<number, string[]>()
  p.siap.forEach((b, i) => {
    const h = hasil[i]
    const catatan = JUDUL.flatMap(([judul, nama]) => (b.peringatan[nama] ? [`${judul}: ${b.peringatan[nama]}`] : []))
    tambahan.set(b.nomor, ['Assessed', JALUR[h.jalur].nama, tulis(h.pd12 * 100), tulis(h.pd36 * 100), tulis(h.kerugian), tulis(h.cicilan), catatan.join(' ')])
  })
  for (const b of p.masalah) tambahan.set(b.nomor, ['Skipped', '', '', '', '', '', b.pesan.join(' ')])
  const judul = judulBaru(t.judul, ['status', 'recommendation', 'default_chance_12m', 'default_chance_36m', 'expected_loss', 'monthly_payment', 'notes'])
  return susun([...t.judul, ...judul], t.baris.map((b) => [...lengkapi(t, b.sel), ...tambahan.get(b.nomor)!]), t.pemisah)
}

export function csvMasalah(t: Tabel, p: HasilPeriksa): string {
  const pesan = new Map(p.masalah.map((b) => [b.nomor, b.pesan.join(' ')]))
  const data = t.baris.filter((b) => pesan.has(b.nomor)).map((b) => [...lengkapi(t, b.sel), pesan.get(b.nomor)!])
  return susun([...t.judul, ...judulBaru(t.judul, ['problem'])], data, t.pemisah)
}

export function csvTemplate(format: Format): string {
  const data = CONTOH.map((c) => [
    c.nama,
    ...JUDUL.map(([, nama]) => {
      const k = KOLOM[nama], teks = c.formulir[nama]
      if (nama === 'lama_kerja') return teks === '10' ? '10+' : teks
      if (k.jenis === 'pilihan') return k.pilihan.find(([v]) => v === teks)![1]
      const v = String(bacaAngka(teks))
      return format === 'koma' ? v.replace('.', ',') : v
    }),
  ])
  return susun([KOLOM_ID, ...JUDUL.map(([j]) => j)], data, format === 'koma' ? ';' : ',')
}

export function unduh(nama: string, isi: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
