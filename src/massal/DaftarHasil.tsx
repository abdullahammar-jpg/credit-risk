import { useMemo, type Ref } from 'react'
import { angka, dolar, persen } from '../format'
import type { Jalur, Metrik } from '../risiko/jenis'
import type { HasilRingkas } from '../risiko/nilai'
import { IkonJalur, JALUR } from '../umum/jalur'
import { Halaman, PER_HALAMAN } from './Halaman'
import type { BarisSiap } from './periksaBerkas'

type Urutan = 'skor' | 'pd12' | 'kerugian' | 'jumlah'
/** Disimpan di halaman induk supaya tetap sama setelah membuka satu pengajuan. */
export interface Tampilan { jalur: Jalur | null; urut: Urutan; naik: boolean; halaman: number }
export const TAMPILAN_AWAL: Tampilan = { jalur: null, urut: 'skor', naik: false, halaman: 0 }

const SEMUA: Jalur[] = ['setujui', 'tinjau', 'tolak']
const KOLOM: [Urutan, string][] = [['skor', 'Recommendation'], ['pd12', '12-month chance'], ['kerugian', 'Expected loss'], ['jumlah', 'Loan amount']]

interface Sifat {
  ref: Ref<HTMLHeadingElement>
  siap: BarisSiap[]
  hasil: HasilRingkas[]
  dilewati: number
  metrik: Metrik
  tampilan: Tampilan
  atur: (t: Tampilan) => void
  buka: (nomor: number) => void
}

export function DaftarHasil({ ref, siap, hasil, dilewati, metrik, tampilan, atur, buka }: Sifat) {
  const { jalur, urut, naik, halaman } = tampilan
  const semua = useMemo(() => siap.map((b, i) => ({ nomor: b.nomor, id: b.id, jumlah: b.isian.loan_amnt, ...hasil[i] })), [siap, hasil])
  const baris = useMemo(() => semua.filter((b) => !jalur || b.jalur === jalur).sort((a, b) => (naik ? a[urut] - b[urut] : b[urut] - a[urut])), [semua, jalur, urut, naik])
  const lebih = Math.round((metrik.rasioRugiTerburuk - 1) * 100)

  return (
    <div className="massal-hasil">
      <h2 ref={ref} tabIndex={-1}>{siap.length === 1 ? '1 applicant assessed' : `${angka(siap.length)} applicants assessed`}</h2>
      {dilewati > 0 && <p className="massal-pengantar">{dilewati === 1 ? '1 row was' : `${angka(dilewati)} rows were`} skipped because of missing or invalid values.</p>}

      <div className="petak-jalur" role="group" aria-label="Filter by recommendation">
        {SEMUA.map((j) => {
          const isi = semua.filter((b) => b.jalur === j)
          const total = (k: 'jumlah' | 'kerugian') => dolar(isi.reduce((s, b) => s + b[k], 0))
          return (
            <button key={j} type="button" className={`petak-${j}`} aria-pressed={jalur === j} onClick={() => atur({ ...tampilan, jalur: jalur === j ? null : j, halaman: 0 })}>
              <span className="petak-nama"><IkonJalur jalur={j} ukuran={26} />{JALUR[j].nama}</span>
              <strong>{angka(isi.length)}</strong>
              <span>{total('jumlah')} requested</span>
              <span>{total('kerugian')} expected loss</span>
            </button>
          )
        })}
      </div>
      <p className="hasil-catatan">Hold extra reserves. On 2015 loans, actual losses ran {lebih}% above the estimate.</p>

      <div className="massal-kepala">
        <h3>{jalur ? `${JALUR[jalur].nama}: ${angka(baris.length)}` : 'All applicants'}</h3>
        {jalur && <button type="button" onClick={() => atur({ ...tampilan, jalur: null, halaman: 0 })}>Show all</button>}
      </div>
      {baris.length === 0 ? <p>No applicants have this recommendation.</p> : (
        <table className="tabel tabel-hasil">
          <thead>
            <tr>
              <th scope="col">ID</th>
              {KOLOM.map(([k, teks]) => (
                <th key={k} scope="col" aria-sort={urut === k ? (naik ? 'ascending' : 'descending') : undefined}>
                  <button type="button" onClick={() => atur({ ...tampilan, urut: k, naik: urut === k && !naik, halaman: 0 })}>{teks}<span aria-hidden="true">{urut === k ? (naik ? '↑' : '↓') : ''}</span></button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.slice(halaman * PER_HALAMAN, (halaman + 1) * PER_HALAMAN).map((b) => (
              <tr key={b.nomor}>
                <th scope="row"><button type="button" id={`baris-${b.nomor}`} onClick={() => buka(b.nomor)}>{b.id}</button></th>
                <td><span className={`lencana lencana-${b.jalur}`}><IkonJalur jalur={b.jalur} ukuran={16} />{JALUR[b.jalur].nama}</span></td>
                <td>{persen(b.pd12)}</td><td>{dolar(b.kerugian)}</td><td>{dolar(b.jumlah)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Halaman jumlah={baris.length} kini={halaman} pindah={(n) => atur({ ...tampilan, halaman: n })} />
    </div>
  )
}
