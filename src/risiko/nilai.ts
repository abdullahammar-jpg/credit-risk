import { ekonomi, INTERVAL } from './ekonomi'
import { kelompokkan, kolomBerisiko } from './faktor'
import { buatFitur, cicilanBulanan } from './fitur'
import type { BerkasModel, Hasil, Isian, Jalur, Konstanta, Metrik, Model } from './jenis'
import { kontribusi, margin, peluang } from './pohon'
import { buatSaran } from './saran'

const INTERVAL_12_BULAN = 2
const FAKTOR_TERKECIL = 0.01

export function tentukanJalur(skor: number, k: Konstanta): Jalur {
  if (skor <= k.batasTinjau) return 'setujui'
  return skor <= k.batasTolak ? 'tinjau' : 'tolak'
}

/** Rata-rata kontribusi pada dua interval pertama, yaitu horizon 12 bulan. */
export function kontribusiAwal(model: Model, x: number[]): number[] {
  const a = kontribusi(model, [...x, 0])
  const b = kontribusi(model, [...x, 1])
  return a.map((v, i) => (v + b[i]) / 2)
}

const pdKumulatif = (hazard: number[]) => 1 - hazard.reduce((s, h) => s * (1 - h), 1)

export function cariPembanding(pd12: number, { desil }: Metrik): Hasil['pembanding'] {
  const akhir = desil.length - 1
  const i = Math.min(desil.findIndex((d) => pd12 <= d.sampaiPd) >>> 0, akhir) // tidak ketemu (-1) berarti kelompok terakhir
  return { dari: i === 0 ? 0 : desil[i - 1].sampaiPd, sampai: i === akhir ? null : desil[i].sampaiPd, macet: desil[i].macet }
}

export type HasilRingkas = Omit<Hasil, 'menaikkan' | 'menurunkan' | 'berisiko' | 'saran'>

/** Tanpa alasan, sekitar lima kali lebih cepat. Dipakai untuk menilai banyak pengajuan. */
export function nilaiRingkas(isian: Isian, berkas: BerkasModel): HasilRingkas {
  return hitung(buatFitur(isian, berkas.konstanta), isian, berkas)
}

export function nilai(isian: Isian, berkas: BerkasModel): Hasil {
  const x = buatFitur(isian, berkas.konstanta)
  const andil = kontribusiAwal(berkas.model, x)
  const faktor = kelompokkan(berkas.model, andil).filter((f) => Math.abs(f.nilai) >= FAKTOR_TERKECIL)
  const ringkas = hitung(x, isian, berkas)
  const menaikkan = faktor.filter((f) => f.nilai > 0).sort((a, b) => b.nilai - a.nilai).slice(0, 3)
  return {
    ...ringkas,
    berisiko: kolomBerisiko(berkas.model, andil),
    menaikkan,
    menurunkan: faktor.filter((f) => f.nilai < 0).sort((a, b) => a.nilai - b.nilai).slice(0, 3),
    saran: buatSaran(isian, { ...ringkas, menaikkan }),
  }
}

function hitung(x: number[], isian: Isian, { model, konstanta, metrik }: BerkasModel): HasilRingkas {
  const hazard = Array.from({ length: INTERVAL }, (_, i) => peluang(margin(model, [...x, i])))
  const { untung, paparan } = ekonomi(hazard, isian.int_rate, konstanta)
  const pd12 = pdKumulatif(hazard.slice(0, INTERVAL_12_BULAN))
  const skor = paparan - untung
  return {
    pd12,
    pd36: pdKumulatif(hazard),
    skor,
    paparan,
    jalur: tentukanJalur(skor, konstanta),
    kerugian: paparan * isian.loan_amnt * konstanta.lgd,
    cicilan: cicilanBulanan(isian),
    pembanding: cariPembanding(pd12, metrik),
  }
}
