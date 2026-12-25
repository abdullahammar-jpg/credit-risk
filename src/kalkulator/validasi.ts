import { angka } from '../format'
import type { Isian, Konstanta } from '../risiko/jenis'
import { FICO_MINIMAL, SEMUA_KOLOM, TIDAK_DIKETAHUI, type Formulir, type Kolom, type NamaKolom } from './kolom'

/** Kalkulator dan file CSV memakai aturan yang sama, tetapi membaca angka dengan cara berbeda. */
export type PembacaAngka = (teks: string) => number | null

export type Pesan = Partial<Record<NamaKolom, string>>

/** Tiga angka setelah pemisah dibaca ribuan (10,000 atau 10.000), selain itu desimal (12.5 atau 12,5). */
export function bacaAngka(teks: string): number | null {
  let t = teks.replace(/[\s$%]/g, '')
  if (/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replaceAll(',', '')
  else if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replaceAll('.', '').replace(',', '.')
  else t = t.replace(',', '.')
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null
}

/** Nilai yang sudah sah, ditulis untuk dibaca orang. */
export function tulis(kol: Kolom, teks: string, baca: PembacaAngka = bacaAngka): string {
  if (kol.jenis === 'pilihan') return kol.pilihan.find(([v]) => v === teks)?.[1] ?? ''
  const v = angka(baca(teks) ?? 0)
  if (kol.satuan === '$') return `$${v}`
  return kol.satuan === '%' ? `${v}%` : kol.satuan ? `${v} ${kol.satuan}` : v
}

export function periksa(f: Formulir, k: Konstanta | null, baca: PembacaAngka = bacaAngka): { isian: Isian | null; salah: Pesan; peringatan: Pesan } {
  const salah: Pesan = {}
  const peringatan: Pesan = {}
  const isi: Record<string, string | number | null> = {}

  for (const kol of SEMUA_KOLOM) {
    const teks = f[kol.nama].trim()
    if (kol.jenis === 'pilihan') {
      if (!kol.pilihan.some(([v]) => v === teks)) salah[kol.nama] = 'Choose an option.'
      isi[kol.nama] = teks
      continue
    }
    const v = baca(teks)
    if (teks === '') salah[kol.nama] = 'Fill in this field.'
    else if (v === null) salah[kol.nama] = 'Enter a number, such as 10,000 or 12.5.'
    else if (kol.bulat && !Number.isInteger(v)) salah[kol.nama] = 'Use a whole number.'
    else if (kol.nama === 'fico_range_low' && v < FICO_MINIMAL)
      salah[kol.nama] = "Scores below 660 can't be assessed, because the model never saw any."
    else if (kol.nama === 'annual_inc' && v < kol.min) salah[kol.nama] = 'Income must be more than 0.'
    else if (v < kol.min || v > kol.maks) salah[kol.nama] = `Enter a value from ${angka(kol.min)} to ${angka(kol.maks)}.`
    else {
      const umum = k?.rentangUmum[kol.nama] // model mungkin belum selesai dimuat
      if (umum && (v < umum[0] || v > umum[1]))
        peringatan[kol.nama] = `Rare in the data (usually ${angka(umum[0])} to ${angka(umum[1])}), so the result is less certain.`
    }
    isi[kol.nama] = v
  }

  if (!salah.open_acc && !salah.total_acc && Number(isi.open_acc) > Number(isi.total_acc))
    salah.open_acc = "Open accounts can't exceed total accounts."

  if (Object.keys(salah).length > 0) return { isian: null, salah, peringatan }
  isi.lama_kerja = f.lama_kerja === TIDAK_DIKETAHUI ? null : Number(f.lama_kerja)
  return { isian: isi as unknown as Isian, salah, peringatan }
}
