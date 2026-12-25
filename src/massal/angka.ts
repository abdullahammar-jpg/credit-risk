import type { PembacaAngka } from '../kalkulator/validasi'

/** Tanda desimal yang dipakai seluruh file. */
export type Format = 'titik' | 'koma'

const POLA: Record<Format, RegExp> = {
  titik: /^(\d+|[1-9]\d{0,2}(,\d{3})+)(\.\d+)?$/,
  koma: /^(\d+|[1-9]\d{0,2}(\.\d{3})+)(,\d+)?$/,
}
const bersih = (teks: string) => teks.replace(/[\s$%]/g, '')

/** Beda dengan kalkulator: 12.345 tidak ditebak ribuan, tetapi mengikuti format file. */
export const pembaca = (format: Format): PembacaAngka => (teks) => {
  const t = bersih(teks)
  if (!POLA[format].test(t)) return null
  return Number(format === 'titik' ? t.replaceAll(',', '') : t.replaceAll('.', '').replace(',', '.'))
}

/** Angka yang sudah dirapikan: titik desimal, tanpa pemisah ribuan. */
export const bacaPolos: PembacaAngka = (teks) => (/^\d+(\.\d+)?$/.test(teks) ? Number(teks) : null)

/** Format yang dibuktikan sebuah sel, atau null bila sel itu cocok dengan keduanya atau tidak satu pun. */
export function bukti(teks: string): Format | null {
  const t = bersih(teks)
  const titik = POLA.titik.test(t)
  return titik === POLA.koma.test(t) ? null : titik ? 'titik' : 'koma'
}
