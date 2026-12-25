import type { Model, Pohon } from './jenis'

const keKiri = (p: Pohon, n: number, x: number[]) => {
  const v = x[p.fitur[n]]
  return Number.isNaN(v) ? p.kosongKiri[n] === 1 : v < Math.fround(p.nilai[n]) // batas di JSON adalah float32
}

export function margin(model: Model, x: number[]): number {
  let total = model.marginDasar
  for (const p of model.pohon) {
    let n = 0
    while (p.kiri[n] !== -1) n = keKiri(p, n, x) ? p.kiri[n] : p.kanan[n]
    total += p.nilai[n]
  }
  return total
}

export const peluang = (m: number) => 1 / (1 + Math.exp(-m))

const faktorial = [1, 1, 2, 6, 24, 120]

/**
 * Nilai Shapley berbasis jalur pohon, sama dengan TreeSHAP.
 * Kedalaman pohon hanya 4, jadi semua himpunan bagian bisa dihitung langsung.
 */
export function kontribusi(model: Model, x: number[]): number[] {
  const hasil = new Array<number>(x.length).fill(0)
  // Tumpukan jalur: fitur yang ditemui, apakah x melewatinya, dan porsi data latih yang melewatinya.
  const fitur: number[] = [], ikut: boolean[] = [], porsi: number[] = []

  function telusuri(p: Pohon, n: number, panjang: number) {
    if (p.kiri[n] === -1) return bagikan(p.nilai[n], panjang)
    const f = p.fitur[n]
    const kiri = keKiri(p, n, x)
    let ada = 0
    while (ada < panjang && fitur[ada] !== f) ada++
    const baru = ada === panjang
    const ikutLama = baru ? true : ikut[ada]
    const porsiLama = baru ? 1 : porsi[ada]
    for (const anak of [p.kiri[n], p.kanan[n]]) {
      fitur[ada] = f
      ikut[ada] = ikutLama && (anak === p.kiri[n]) === kiri
      porsi[ada] = porsiLama * (p.bobot[anak] / p.bobot[n])
      telusuri(p, anak, baru ? panjang + 1 : panjang)
    }
    fitur[ada] = f
    ikut[ada] = ikutLama
    porsi[ada] = porsiLama
  }

  function bagikan(nilai: number, n: number) {
    let topengIkut = 0
    for (let b = 0; b < n; b++) if (ikut[b]) topengIkut |= 1 << b
    for (let a = 0; a < n; a++) {
      let jumlah = 0
      for (let himpunan = 0; himpunan < 1 << n; himpunan++) {
        // Himpunan yang memuat fitur di luar jalur x bernilai nol.
        if (himpunan & (1 << a) || himpunan & ~topengIkut) continue
        let kali = 1, ukuran = 0
        for (let b = 0; b < n; b++) {
          if (himpunan & (1 << b)) ukuran++
          else if (b !== a) kali *= porsi[b]
        }
        jumlah += (kali * faktorial[ukuran] * faktorial[n - ukuran - 1]) / faktorial[n]
      }
      hasil[fitur[a]] += nilai * jumlah * ((ikut[a] ? 1 : 0) - porsi[a])
    }
  }

  for (const p of model.pohon) telusuri(p, 0, 0)
  return hasil
}
