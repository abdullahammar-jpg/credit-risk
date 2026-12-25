import { useState, type Ref } from 'react'
import { angka } from '../format'
import { Halaman, PER_HALAMAN } from './Halaman'
import type { HasilPeriksa } from './periksaBerkas'

interface Sifat { ref: Ref<HTMLHeadingElement>; nama: string; periksaan: HasilPeriksa; unduhMasalah: () => void }

export function Periksa({ ref, nama, periksaan: { siap, masalah, format, idGanda }, unduhMasalah }: Sifat) {
  const [halaman, setHalaman] = useState(0)
  const jarang = siap.filter((b) => Object.keys(b.peringatan).length > 0).length
  return (
    <div className="kal-form">
      <h2 ref={ref} tabIndex={-1}>{judul(siap.length, masalah.length)}</h2>
      <p className="massal-pengantar massal-nama">{nama}</p>

      <dl className="massal-periksa">
        <div><dt>Numbers in this file are read like</dt><dd>{format === 'koma' ? '1.234,56' : '1,234.56'}</dd></div>
        {jarang > 0 && <div><dt>Applicants with unusual values, so their results are less certain</dt><dd>{angka(jarang)}</dd></div>}
        {idGanda.length > 0 && <div><dt>IDs used more than once: {idGanda.slice(0, 5).join(', ')}{idGanda.length > 5 && ', and more'}</dt><dd>{angka(idGanda.length)}</dd></div>}
      </dl>

      {masalah.length > 0 && (
        <section className="massal-masalah" aria-labelledby="masalah-judul">
          <div className="massal-kepala">
            <h3 id="masalah-judul">Rows to fix</h3>
            <button type="button" onClick={unduhMasalah}>Download these rows</button>
          </div>
          <p>{siap.length > 0 ? 'You can go on without them, or fix them in your file and upload it again.' : 'Fix them in your file, then upload it again.'}</p>
          <table className="tabel">
            <thead><tr><th scope="col">Row</th><th scope="col">ID</th><th scope="col">Problem</th></tr></thead>
            <tbody>
              {masalah.slice(halaman * PER_HALAMAN, (halaman + 1) * PER_HALAMAN).map((b) => (
                <tr key={b.nomor}><td>{b.nomor}</td><th scope="row">{b.id}</th><td>{b.pesan.map((p) => <p key={p}>{p}</p>)}</td></tr>
              ))}
            </tbody>
          </table>
          <Halaman jumlah={masalah.length} kini={halaman} pindah={setHalaman} />
        </section>
      )}
    </div>
  )
}

function judul(siap: number, masalah: number): string {
  if (siap === 0) return `${masalah === 1 ? "This applicant can't" : `None of the ${angka(masalah)} applicants can`} be assessed yet`
  const awal = siap === 1 ? '1 applicant is ready' : `${angka(siap)} applicants are ready`
  return masalah === 0 ? awal : `${awal}, ${angka(masalah)} ${masalah === 1 ? 'needs' : 'need'} fixing`
}
