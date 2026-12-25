import { angka } from '../format'

export const PER_HALAMAN = 50

/** Nomor halaman mulai dari 0. Tidak tampil bila semuanya muat dalam satu halaman. */
export function Halaman({ jumlah, kini, pindah }: { jumlah: number; kini: number; pindah: (n: number) => void }) {
  if (jumlah <= PER_HALAMAN) return null
  const akhir = Math.ceil(jumlah / PER_HALAMAN) - 1
  return (
    <div className="halaman" role="group" aria-label="Pages">
      <p role="status">{angka(kini * PER_HALAMAN + 1)} to {angka(Math.min((kini + 1) * PER_HALAMAN, jumlah))} of {angka(jumlah)}</p>
      <button type="button" disabled={kini === 0} onClick={() => pindah(kini - 1)}>Previous</button>
      <button type="button" disabled={kini === akhir} onClick={() => pindah(kini + 1)}>Next</button>
    </div>
  )
}
