import type { Konstanta } from './jenis'

export const INTERVAL = 7
const LEBAR = 6
const TENOR = 36

export const angsuran = (r: number) => r / (1 - (1 + r) ** -TENOR)

const sisaPokok = (m: number, r: number, c: number) => Math.max((1 + r) ** m - (c * ((1 + r) ** m - 1)) / r, 0)

/** Untung harapan dan eksposur saat macet, keduanya per $1 pinjaman. Mengikuti fungsi `ekonomi` di notebook. */
export function ekonomi(hazard: number[], bunga: number, k: Konstanta) {
  const r = bunga / 1200
  const c = angsuran(r)
  const saldoTahun: number[] = []
  for (let b = 0, total = 0; b < TENOR; b++) saldoTahun.push((total += sisaPokok(b, r, c)) / 12)

  let bertahan = 1, untung = 0, paparan = 0
  for (let i = 0; i < INTERVAL; i++) {
    const macet = bertahan * hazard[i]
    bertahan *= 1 - hazard[i]
    const m = Math.min(LEBAR * i, TENOR)
    untung += macet * (c * m - 1 - k.biayaDana * (m ? saldoTahun[m - 1] : 0))
    paparan += macet * sisaPokok(m, r, c)
  }
  untung += bertahan * (k.faktorUntung * (c * TENOR - 1) - k.biayaDana * saldoTahun[TENOR - 1] * 0.82)
  return { untung, paparan }
}
