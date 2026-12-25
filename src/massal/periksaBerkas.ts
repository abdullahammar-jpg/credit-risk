import type { Formulir, NamaKolom } from '../kalkulator/kolom'
import { periksa, type Pesan } from '../kalkulator/validasi'
import type { Isian, Konstanta } from '../risiko/jenis'
import { bukti, pembaca, type Format } from './angka'
import { ambilSel, GalatBerkas, idBaris, type Tabel } from './baca'
import { bacaPilihan, bantuanPilihan, JUDUL, KOLOM, KOLOM_ID } from './kolomBerkas'

export interface BarisSiap {
  nomor: number
  id: string
  isian: Isian
  /** Angkanya sudah dirapikan, jadi harus dibaca dengan `bacaPolos`. */
  formulir: Formulir
  peringatan: Pesan
}
export interface BarisMasalah { nomor: number; id: string; pesan: string[] }
export interface HasilPeriksa { format: Format; siap: BarisSiap[]; masalah: BarisMasalah[]; idGanda: string[] }

export function tentukanFormat(t: Tabel): Format {
  const contoh: Partial<Record<Format, string>> = {}
  for (const b of t.baris) {
    if (kelebihanSel(t, b.sel)) continue // selnya bergeser, jadi bukan bukti yang bisa dipercaya
    for (const [judul, nama] of JUDUL) {
      if (KOLOM[nama].jenis !== 'angka') continue
      const teks = ambilSel(t, b, judul)
      const f = bukti(teks)
      if (f) contoh[f] ??= `"${teks}" (row ${b.nomor}, ${judul})`
    }
    if (contoh.titik && contoh.koma)
      throw new GalatBerkas(`Numbers in this file are written in two ways: ${contoh.titik} and ${contoh.koma}. Write them all the same way, then upload the file again.`)
  }
  return contoh.titik ? 'titik' : contoh.koma ? 'koma' : t.pemisah === ';' ? 'koma' : 'titik'
}

const kelebihanSel = (t: Tabel, sel: string[]) => sel.slice(t.judul.length).some((s) => s.trim() !== '')

export function periksaBerkas(t: Tabel, konstanta: Konstanta | null): HasilPeriksa {
  const format = tentukanFormat(t)
  const baca = pembaca(format)
  const siap: BarisSiap[] = []
  const masalah: BarisMasalah[] = []
  const jumlahId = new Map<string, number>()

  for (const b of t.baris) {
    const { nomor } = b
    const id = idBaris(t, b)
    const idAsli = ambilSel(t, b, KOLOM_ID)
    if (idAsli) jumlahId.set(idAsli, (jumlahId.get(idAsli) ?? 0) + 1)
    if (kelebihanSel(t, b.sel)) {
      masalah.push({ nomor, id, pesan: ['This row has more values than the header. If a number or text contains the column separator, put it in quotation marks.'] })
      continue
    }

    const asli = {} as Formulir
    const formulir = {} as Formulir
    for (const [judul, nama] of JUDUL) {
      asli[nama] = ambilSel(t, b, judul)
      formulir[nama] = KOLOM[nama].jenis === 'pilihan' ? (bacaPilihan(nama, asli[nama]) ?? '') : asli[nama]
    }
    const { isian, salah, peringatan } = periksa(formulir, konstanta, baca)
    if (!isian) {
      const urut = JUDUL.filter(([, nama]) => salah[nama])
      masalah.push({ nomor, id, pesan: urut.map(([judul, nama]) => `${judul}: ${jelaskan(nama, asli[nama], salah[nama]!, baca)}`) })
      continue
    }
    for (const [, nama] of JUDUL) if (KOLOM[nama].jenis === 'angka') formulir[nama] = String(isian[nama])
    siap.push({ nomor, id, isian, formulir, peringatan })
  }
  return { format, siap, masalah, idGanda: [...jumlahId].filter(([, n]) => n > 1).map(([id]) => id) }
}

/** Pesan kalkulator ditujukan untuk isian di layar; di file, sebutkan nilai yang tidak terbaca. */
function jelaskan(nama: NamaKolom, teks: string, pesan: string, baca: (t: string) => number | null): string {
  if (teks === '') return 'This value is missing.'
  if (KOLOM[nama].jenis === 'pilihan') return `"${teks}" isn't an option. ${bantuanPilihan(nama)}`
  return baca(teks) === null ? `Can't read "${teks}" as a number of 0 or more.` : pesan
}
