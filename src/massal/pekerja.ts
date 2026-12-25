import type { BerkasModel, Isian } from '../risiko/jenis'
import { nilaiRingkas, type HasilRingkas } from '../risiko/nilai'

export type Pesanan = { berkas: BerkasModel; isian: Isian[] }
export type Kabar = { selesai: number } | { hasil: HasilRingkas[] }

self.onmessage = ({ data: { berkas, isian } }: MessageEvent<Pesanan>) => {
  const kabari = (k: Kabar) => self.postMessage(k)
  const hasil = isian.map((d, i) => {
    if (i > 0 && i % 200 === 0) kabari({ selesai: i })
    return nilaiRingkas(d, berkas)
  })
  kabari({ hasil })
}
