import { useState, type DragEvent, type Ref } from 'react'
import { angka } from '../format'
import { PilihCara } from '../umum/PilihCara'
import { BARIS_MAKS } from './baca'
import { csvTemplate, unduh } from './unduhan'

export function Unggah({ ref, galat, pilih, coba }: { ref: Ref<HTMLHeadingElement>; galat: string | null; pilih: (f: File) => void; coba: () => void }) {
  const [diAtas, setDiAtas] = useState(false)
  const jatuh = (e: DragEvent) => {
    e.preventDefault()
    setDiAtas(false)
    const f = e.dataTransfer.files[0]
    if (f) pilih(f)
  }
  return (
    <div className="kal-form">
      <PilihCara kini="/batch" />
      <h2 ref={ref} tabIndex={-1}>Which applicants do you want to assess?</h2>
      <p className="massal-pengantar">Upload new applications for 36-month loans, one per row. The file is read on this device, and it's gone when you refresh the page.</p>

      <label className="jatuhkan" data-atas={diAtas ? '' : undefined} onDragOver={(e) => { e.preventDefault(); setDiAtas(true) }} onDragLeave={() => setDiAtas(false)} onDrop={jatuh}>
        <input type="file" accept=".csv,text/csv" aria-describedby="jatuhkan-batas" onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = '' // supaya file yang sama bisa dipilih lagi setelah diperbaiki
          if (f) pilih(f)
        }} />
        <strong>Drop your CSV here</strong>
        <span className="tombol tombol-hijau">Choose a file</span>
        <span id="jatuhkan-batas">Up to {angka(BARIS_MAKS)} applicants</span>
      </label>
      {galat && <p className="massal-galat" role="alert">{galat}</p>}

      <div className="massal-bantuan">
        <div>
          <h3>Start from the template</h3>
          <p>It has the right columns and three fictional applicants to replace.</p>
          <div className="massal-tautan">
            <button type="button" onClick={() => unduh('tera-template.csv', csvTemplate('titik'))}>Standard template</button>
            <button type="button" onClick={() => unduh('tera-template-indonesia.csv', csvTemplate('koma'))}>Template for Indonesian Excel</button>
          </div>
        </div>
        <div>
          <h3>Just looking around?</h3>
          <p>See how it works without a file.</p>
          <div className="massal-tautan"><button type="button" onClick={coba}>Try three fictional applicants</button></div>
        </div>
      </div>
    </div>
  )
}
