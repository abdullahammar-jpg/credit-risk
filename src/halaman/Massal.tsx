import '../gaya/kalkulator.css'
import '../gaya/massal.css'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from 'react'
import { useSearchParams } from 'react-router'
import { angka } from '../format'
import { LayarHasil } from '../kalkulator/LayarHasil'
import { bacaPolos } from '../massal/angka'
import { bacaTabel, bacaTeks, GalatBerkas, type Tabel } from '../massal/baca'
import { DaftarHasil, TAMPILAN_AWAL } from '../massal/DaftarHasil'
import { hitungSemua } from '../massal/hitung'
import { Periksa } from '../massal/Periksa'
import { periksaBerkas } from '../massal/periksaBerkas'
import { csvHasil, csvMasalah, csvTemplate, unduh } from '../massal/unduhan'
import { Unggah } from '../massal/Unggah'
import type { BerkasModel } from '../risiko/jenis'
import { muatBerkasModel } from '../risiko/muat'
import { nilai, type HasilRingkas } from '../risiko/nilai'
import { Samping } from '../umum/Samping'

const LANGKAH = ['Upload', 'Check', 'Results']
const ALAMAT = [null, 'check', 'results']
const HASIL = 2

export default function Massal() {
  const [param, setParam] = useSearchParams()
  const [berkas, setBerkas] = useState<BerkasModel | null>(null)
  const [gagal, setGagal] = useState(false)
  const [file, setFile] = useState<{ nama: string; tabel: Tabel } | null>(null)
  const [galat, setGalat] = useState<string | null>(null)
  const [hasil, setHasil] = useState<HasilRingkas[] | null>(null)
  const [maju, setMaju] = useState<number | null>(null)
  const [tampilan, setTampilan] = useState(TAMPILAN_AWAL)
  const gerakMinimal = useReducedMotion()
  const fokus = useRef<HTMLElement>(null)
  const batalkan = useRef(() => {})

  const muat = useCallback(() => {
    setGagal(false)
    muatBerkasModel().then(setBerkas, () => setGagal(true))
  }, [])
  useEffect(() => {
    document.title = 'Assess many applicants | Tera'
    muat()
    return () => batalkan.current()
  }, [muat])

  const periksaan = useMemo(() => file && periksaBerkas(file.tabel, berkas?.konstanta ?? null), [file, berkas])

  // Alamat hanya memuat langkah dan nomor baris, tidak pernah ID atau data nasabah.
  const batas = hasil ? HASIL : file ? 1 : 0
  const diminta = Math.max(ALAMAT.indexOf(param.get('step')), 0)
  const langkah = Math.min(diminta, batas)
  const nomor = langkah === HASIL ? Number(param.get('row')) : 0
  const terbuka = (nomor && periksaan?.siap.find((b) => b.nomor === nomor)) || null
  const pindah = useCallback((n: number, baris?: number) => setParam({ ...(ALAMAT[n] && { step: ALAMAT[n] }), ...(baris && { row: String(baris) }) }), [setParam])
  useEffect(() => {
    if (diminta > batas) setParam(ALAMAT[batas] ? { step: ALAMAT[batas] } : {}, { replace: true })
  }, [diminta, batas, setParam])

  const rincian = useMemo(() => (terbuka && berkas ? nilai(terbuka.isian, berkas) : null), [terbuka, berkas])

  const layar = `${langkah}-${terbuka?.nomor ?? ''}`
  const sebelum = useRef({ layar, langkah, nomor: 0 })
  const arah = langkah < sebelum.current.langkah || (langkah === HASIL && sebelum.current.nomor > 0) ? -1 : 1
  useEffect(() => {
    const lama = sebelum.current
    if (lama.layar === layar) return
    sebelum.current = { layar, langkah, nomor: terbuka?.nomor ?? 0 }
    // Kembali dari satu pengajuan: lanjutkan dari barisnya, bukan dari atas daftar.
    const asal = lama.nomor > 0 && !terbuka ? document.getElementById(`baris-${lama.nomor}`) : null
    if (asal) {
      asal.scrollIntoView({ block: 'center', behavior: 'instant' })
      return asal.focus({ preventScroll: true })
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
    fokus.current?.focus({ preventScroll: true })
  }, [layar, langkah, terbuka])

  function buka(nama: string, teks: () => string) {
    batalkan.current()
    setMaju(null)
    try {
      const tabel = bacaTabel(teks())
      periksaBerkas(tabel, null) // menolak file dengan format angka campuran sebelum ditampilkan
      setFile({ nama, tabel })
      setHasil(null)
      setTampilan(TAMPILAN_AWAL)
      setGalat(null)
      pindah(1)
    } catch (e) {
      setGalat(e instanceof GalatBerkas ? e.message : "This file couldn't be read. Save it as CSV again, then retry.")
    }
  }
  const pilih = (f: File) => f.arrayBuffer().then((isi) => buka(f.name, () => bacaTeks(isi)), () => setGalat("This file couldn't be opened. Close it in other programs, then retry."))

  function hitung() {
    if (!berkas || !periksaan || maju !== null) return
    if (hasil) return pindah(HASIL)
    setMaju(0)
    setGalat(null)
    batalkan.current = hitungSemua({ berkas, isian: periksaan.siap.map((b) => b.isian) }, {
      maju: setMaju,
      selesai: (h) => {
        setMaju(null)
        setHasil(h)
        pindah(HASIL)
      },
      gagal: () => {
        setMaju(null)
        setGalat("The assessment couldn't finish. Try again.")
      },
    })
  }

  const dasar = file?.nama.replace(/\.[^.]*$/, '') ?? ''
  const jumlahSiap = periksaan?.siap.length ?? 0
  const judulRef = fokus as Ref<HTMLHeadingElement>

  return (
    <MotionConfig reducedMotion="user">
      <div className="kal">
        <Samping judul="Assess many applicants" langkah={LANGKAH} kini={langkah} batas={batas} privasi="The file stays on this device and isn't saved." pindah={pindah} />

        <main className="kal-utama">
          <motion.div key={layar} className="kal-layar" initial={gerakMinimal || sebelum.current.layar === layar ? false : { opacity: 0, x: terbuka ? 0 : arah * 56 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
            {langkah === 0 || !file || !periksaan ? (
              <Unggah ref={judulRef} galat={galat} pilih={pilih} coba={() => buka('Fictional applicants', () => csvTemplate('titik'))} />
            ) : langkah === 1 ? (
              <>
                <Periksa key={file.nama} ref={judulRef} nama={file.nama} periksaan={periksaan} unduhMasalah={() => unduh(`${dasar}-to-fix.csv`, csvMasalah(file.tabel, periksaan))} />
                {galat && <p className="massal-galat" role="alert">{galat}</p>}
                {gagal && (
                  <div className="massal-galat" role="alert">
                    <p>The model didn't load. Your file is still here. Check your connection, then try again.</p>
                    <button className="tombol tombol-hijau" type="button" onClick={muat}>Try again</button>
                  </div>
                )}
              </>
            ) : terbuka ? (
              <LayarHasil ref={fokus} diam={!!gerakMinimal} hasil={rincian} berkas={berkas} gagal={gagal} formulir={terbuka.formulir} peringatan={terbuka.peringatan} ulangi={muat} penanda={terbuka.id} baca={bacaPolos} />
            ) : hasil && berkas && (
              <DaftarHasil ref={judulRef} siap={periksaan.siap} hasil={hasil} dilewati={periksaan.masalah.length} metrik={berkas.metrik} tampilan={tampilan} atur={setTampilan} buka={(n) => pindah(HASIL, n)} />
            )}
          </motion.div>

          {langkah > 0 && file && periksaan && (
            <div className="kal-bawah">
              <div>
                {terbuka
                  ? <button className="tombol tombol-hijau" type="button" onClick={() => pindah(HASIL)}>Back to list</button>
                  : <button className="tombol tombol-garis" type="button" onClick={() => pindah(langkah - 1)}>Back</button>}
                <p className="massal-maju" role="status">{maju !== null && `Assessing ${angka(maju)} of ${angka(jumlahSiap)}…`}</p>
                {langkah === 1 && jumlahSiap > 0 && (
                  <button className="tombol tombol-hijau" type="button" disabled={!berkas || maju !== null} onClick={hitung}>
                    {berkas || gagal ? (jumlahSiap === 1 ? 'Assess 1 applicant' : `Assess ${angka(jumlahSiap)} applicants`) : 'Loading the model…'}
                  </button>
                )}
                {langkah === HASIL && !terbuka && hasil && (
                  <button className="tombol tombol-hijau" type="button" onClick={() => unduh(`${dasar}-results.csv`, csvHasil(file.tabel, periksaan, hasil))}>Download results</button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </MotionConfig>
  )
}
