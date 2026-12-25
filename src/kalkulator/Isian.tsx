import type { CSSProperties } from 'react'
import type { Kolom, KolomAngka, KolomPilihan, NamaKolom } from './kolom'
import { bacaAngka } from './validasi'

interface Sifat<K extends Kolom> {
  kolom: K
  nilai: string
  salah?: string
  peringatan?: string
  ubah: (nama: NamaKolom, nilai: string) => void
  selesai: (nama: NamaKolom) => void
}

export function Isian(s: Sifat<Kolom>) {
  const { kolom, salah, peringatan } = s
  const pesan = salah ?? peringatan
  const terkait = [kolom.bantuan && `${kolom.nama}-bantuan`, pesan && `${kolom.nama}-pesan`].filter(Boolean).join(' ') || undefined
  const lebar = kolom.jenis === 'pilihan' || kolom.cepat
  return (
    <div className="isian" data-lebar={lebar ? '' : undefined} data-salah={salah ? '' : undefined}>
      {kolom.jenis === 'pilihan' ? <Pilihan {...s} kolom={kolom} terkait={terkait} /> : <Angka {...s} kolom={kolom} terkait={terkait} />}
      {kolom.bantuan && <p id={`${kolom.nama}-bantuan`} className="isian-bantuan">{kolom.bantuan}</p>}
      {pesan && <p id={`${kolom.nama}-pesan`} className={salah ? 'isian-salah' : 'isian-peringatan'}>{pesan}</p>}
    </div>
  )
}

function Angka({ kolom, nilai, salah, ubah, selesai, terkait }: Sifat<KolomAngka> & { terkait?: string }) {
  return (
    <>
      <label className="isian-label" htmlFor={kolom.nama}>{kolom.label}</label>
      <div className={kolom.cepat && !kolom.besar ? 'isian-baris' : undefined}>
        <div className="isian-angka" data-besar={kolom.besar ? '' : undefined}>
          {kolom.satuan === '$' && <span aria-hidden="true">$</span>}
          <input id={kolom.nama} name={kolom.nama} type="text" inputMode="decimal" autoComplete="off" value={nilai} aria-invalid={salah ? true : undefined} aria-describedby={terkait}
            onChange={(e) => ubah(kolom.nama, e.target.value)} onBlur={() => nilai.trim() && selesai(kolom.nama)} />
          {kolom.satuan && kolom.satuan !== '$' && <span aria-hidden="true">{kolom.satuan}</span>}
        </div>
        {kolom.cepat && (
          <div className="isian-cepat">
            {kolom.cepat.map(([v, teks]) => (
              <button key={v} type="button" aria-label={`${kolom.label}: ${teks}`} aria-pressed={bacaAngka(nilai) === bacaAngka(v)} onClick={() => ubah(kolom.nama, v)}>{teks}</button>
            ))}
          </div>
        )}
      </div>
    </>
  )
}

/** Hijau, pasir, dan pink menandai risiko sub-grade dari A sampai G. */
const warnaGrade = (i: number) => {
  const jauh = Math.floor(i / 5) - 3
  return `color-mix(in oklab, var(${jauh < 0 ? '--hijau-muda' : '--pink'}) ${Math.round((Math.abs(jauh) / 3) * 100)}%, var(--pasir))`
}

function Pilihan({ kolom, nilai, salah, ubah, terkait }: Sifat<KolomPilihan> & { terkait?: string }) {
  return (
    <div role="radiogroup" aria-labelledby={`${kolom.nama}-label`} aria-describedby={terkait} aria-invalid={salah ? true : undefined} aria-required="true">
      <p id={`${kolom.nama}-label`} className="isian-label">{kolom.label}</p>
      <div className={`opsi opsi-${kolom.tampilan}`}>
        {kolom.pilihan.map(([v, teks], i) => (
          <label key={v} style={kolom.tampilan === 'kisi' ? { '--warna': warnaGrade(i) } as CSSProperties : undefined}>
            <input type="radio" id={i === 0 ? kolom.nama : undefined} name={kolom.nama} value={v} checked={nilai === v} onChange={() => ubah(kolom.nama, v)} />
            <span>{teks}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
