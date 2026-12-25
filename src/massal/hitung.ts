import type { BerkasModel, Isian } from '../risiko/jenis'
import type { HasilRingkas } from '../risiko/nilai'
import type { Kabar, Pesanan } from './pekerja'

/** Menilai di latar belakang supaya halaman tetap bisa dipakai. Mengembalikan fungsi untuk membatalkan. */
export function hitungSemua(pesanan: { berkas: BerkasModel; isian: Isian[] }, saat: { maju: (n: number) => void; selesai: (h: HasilRingkas[]) => void; gagal: () => void }) {
  const pekerja = new Worker(new URL('./pekerja.ts', import.meta.url), { type: 'module' })
  pekerja.onmessage = ({ data }: MessageEvent<Kabar>) => {
    if ('selesai' in data) return saat.maju(data.selesai)
    pekerja.terminate()
    saat.selesai(data.hasil)
  }
  pekerja.onerror = () => {
    pekerja.terminate()
    saat.gagal()
  }
  pekerja.postMessage(pesanan satisfies Pesanan)
  return () => pekerja.terminate()
}
