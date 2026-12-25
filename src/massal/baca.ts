import Papa from 'papaparse'
import { angka } from '../format'
import { JUDUL, KOLOM_ID } from './kolomBerkas'

export const BARIS_MAKS = 10_000
const UKURAN_MAKS = 25 * 1024 * 1024

/** Pesannya ditampilkan apa adanya kepada pengguna. */
export class GalatBerkas extends Error {}

export interface Baris {
  /** Nomor baris seperti di Excel; judul adalah baris 1. */
  nomor: number
  sel: string[]
}
export interface Tabel {
  pemisah: string
  judul: string[]
  /** Letak tiap kolom yang dikenal. */
  letak: Map<string, number>
  baris: Baris[]
}

export function bacaTeks(isi: ArrayBuffer): string {
  if (isi.byteLength > UKURAN_MAKS) throw new GalatBerkas('This file is larger than 25 MB. Split it into smaller files.')
  const b = new Uint8Array(isi)
  const excelBaru = b[0] === 0x50 && b[1] === 0x4b, excelLama = b[0] === 0xd0 && b[1] === 0xcf
  if (excelBaru || excelLama) throw new GalatBerkas('This is an Excel workbook. In Excel, choose Save As, pick CSV, then upload that file.')
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(isi)
  } catch {
    return new TextDecoder('windows-1252').decode(isi)
  }
}

const PEMISAH = [',', ';', '\t']
const cariPemisah = (baris: string) => PEMISAH.reduce((a, b) => (baris.split(b).length > baris.split(a).length ? b : a))
const rapikan = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '_')

export function bacaTabel(teks: string): Tabel {
  const isi = teks.replace(/^\uFEFF/, '')
  const pemisah = cariPemisah(isi.split(/\r?\n|\r/, 1)[0])
  const { data, errors } = Papa.parse<string[]>(isi, { delimiter: pemisah, skipEmptyLines: false })
  const kutip = errors.find((e) => e.code === 'MissingQuotes')
  if (kutip) throw new GalatBerkas(`A quotation mark in row ${angka((kutip.row ?? 0) + 1)} is never closed. Fix that row, then upload the file again.`)

  const judul = (data[0] ?? []).map((s) => s.trim())
  const baris = data.map((sel, i) => ({ nomor: i + 1, sel })).slice(1).filter((b) => b.sel.some((s) => s.trim() !== ''))
  if (judul.every((s) => s === '')) throw new GalatBerkas('This file has no applicants.')

  const letak = new Map<string, number>()
  judul.forEach((s, i) => {
    const nama = rapikan(s)
    if (nama === '') return
    if (letak.has(nama)) throw new GalatBerkas(`The column "${s}" appears more than once. Keep only one.`)
    letak.set(nama, i)
  })
  const hilang = JUDUL.map(([j]) => j).filter((j) => !letak.has(j))
  if (hilang.length === JUDUL.length) throw new GalatBerkas("None of the expected columns were found. Start from the template, and keep its first row as it is.")
  if (hilang.length > 0) throw new GalatBerkas(`${hilang.length === 1 ? 'A column is' : 'Some columns are'} missing: ${hilang.join(', ')}.`)
  if (baris.length === 0) throw new GalatBerkas('This file has no applicants.')
  if (baris.length > BARIS_MAKS) throw new GalatBerkas(`This file has ${angka(baris.length)} applicants. The limit is ${angka(BARIS_MAKS)}, so split it into smaller files.`)
  return { pemisah, judul, letak, baris }
}

export const ambilSel = (t: Tabel, b: Baris, judul: string) => (b.sel[t.letak.get(judul) ?? -1] ?? '').trim()
export const idBaris = (t: Tabel, b: Baris) => ambilSel(t, b, KOLOM_ID) || `Row ${b.nomor}`
