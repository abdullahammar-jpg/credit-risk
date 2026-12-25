import '../gaya/kalkulator.css'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type Ref } from 'react'
import { useSearchParams } from 'react-router'
import { CONTOH } from '../kalkulator/contoh'
import { Isian } from '../kalkulator/Isian'
import { FORMULIR_KOSONG, LANGKAH, type Formulir, type NamaKolom } from '../kalkulator/kolom'
import { LayarHasil } from '../kalkulator/LayarHasil'
import { periksa } from '../kalkulator/validasi'
import type { BerkasModel } from '../risiko/jenis'
import { muatBerkasModel } from '../risiko/muat'
import { nilai } from '../risiko/nilai'
import { PilihCara } from '../umum/PilihCara'
import { Samping } from '../umum/Samping'

const HASIL = LANGKAH.length // langkah terakhir, setelah semua isian

const dariAlamat = (s: string | null) => (s === 'result' ? HASIL : Math.min(Math.max(Math.trunc(Number(s)) || 1, 1), HASIL) - 1)
const keAlamat = (n: number): Record<string, string> => (n === 0 ? {} : { step: n === HASIL ? 'result' : `${n + 1}` })

export default function Kalkulator() {
  const [param, setParam] = useSearchParams()
  const [formulir, setFormulir] = useState<Formulir>(FORMULIR_KOSONG)
  const [diperiksa, setDiperiksa] = useState<ReadonlySet<NamaKolom>>(new Set())
  const [berkas, setBerkas] = useState<BerkasModel | null>(null)
  const [gagal, setGagal] = useState(false)
  const [pernahHasil, setPernahHasil] = useState(false)
  const gerakMinimal = useReducedMotion()
  const fokus = useRef<HTMLElement>(null)

  const muat = useCallback(() => {
    setGagal(false)
    muatBerkasModel().then((b) => {
      setBerkas(b)
      // Sub-grade bisa sudah dipilih sebelum model selesai dimuat; bunganya baru bisa diisi sekarang.
      setFormulir((f) => (f.sub_grade && !f.int_rate ? { ...f, int_rate: String(b.konstanta.bungaSubGrade[f.sub_grade]) } : f))
    }, () => setGagal(true))
  }, [])
  useEffect(() => {
    document.title = 'Assess risk | Tera'
    muat()
  }, [muat])

  const { isian, salah, peringatan } = useMemo(() => periksa(formulir, berkas?.konstanta ?? null), [formulir, berkas])
  const belumLengkap = LANGKAH.findIndex((l) => l.kolom.some((k) => salah[k.nama]))
  const batas = belumLengkap === -1 ? HASIL : belumLengkap

  // Langkah ada di alamat supaya tombol Back browser mundur satu langkah, bukan keluar dan menghapus isian.
  const diminta = dariAlamat(param.get('step'))
  const langkah = Math.min(diminta, batas)
  const pindah = (n: number) => setParam(keAlamat(n))
  useEffect(() => {
    if (diminta > batas) setParam(keAlamat(batas), { replace: true })
  }, [diminta, batas, setParam])

  const hasil = useMemo(() => (langkah === HASIL && isian && berkas ? nilai(isian, berkas) : null), [langkah, isian, berkas])

  const sebelum = useRef(langkah)
  const arah = langkah < sebelum.current ? -1 : 1
  useEffect(() => {
    if (langkah === HASIL) setPernahHasil(true)
    if (sebelum.current === langkah) return
    sebelum.current = langkah
    window.scrollTo({ top: 0, behavior: 'instant' })
    fokus.current?.focus({ preventScroll: true })
  }, [langkah])

  function ubah(nama: NamaKolom, v: string) {
    const bunga = nama === 'sub_grade' ? berkas?.konstanta.bungaSubGrade[v] : undefined
    setFormulir((f) => ({ ...f, [nama]: v, ...(bunga === undefined ? null : { int_rate: String(bunga) }) }))
  }

  function maju(e: FormEvent) {
    e.preventDefault()
    const { kolom } = LANGKAH[langkah]
    const pertama = kolom.find((k) => salah[k.nama])
    if (!pertama) return pindah(pernahHasil ? HASIL : langkah + 1)
    setDiperiksa((d) => new Set([...d, ...kolom.map((k) => k.nama)]))
    document.getElementById(pertama.nama)?.focus()
  }

  function mulai(f: Formulir, n: number) {
    setFormulir(f)
    setDiperiksa(new Set())
    setPernahHasil(false)
    pindah(n)
  }

  const isi = LANGKAH[langkah]
  const jumlahSalah = isi ? isi.kolom.filter((k) => diperiksa.has(k.nama) && salah[k.nama]).length : 0

  return (
    <MotionConfig reducedMotion="user">
      <div className="kal">
        <Samping judul="Assess an applicant" langkah={[...LANGKAH.map((l) => l.judul), 'Result']} kini={langkah} batas={batas} privasi="The data stays on this device and isn't saved." pindah={pindah} />

        <main className="kal-utama">
          <motion.div key={langkah} className="kal-layar" initial={gerakMinimal || sebelum.current === langkah ? false : { opacity: 0, x: isi ? arah * 56 : 0 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
            {isi ? (
              <form id="langkah" className="kal-form" onSubmit={maju} noValidate>
                {langkah === 0 && <PilihCara kini="/calculator" />}
                <h2 ref={fokus as Ref<HTMLHeadingElement>} tabIndex={-1}>{isi.tanya}</h2>
                {langkah === 0 && (
                  <div className="kal-contoh" role="group" aria-label="Fictional applicants">
                    <span>Or try a fictional applicant:</span>
                    {CONTOH.map((c) => <button key={c.nama} type="button" onClick={() => mulai(c.formulir, HASIL)}>{c.nama}</button>)}
                  </div>
                )}
                <div className="kal-kisi">
                  {isi.kolom.map((k) => {
                    const tampil = diperiksa.has(k.nama)
                    return (
                      <Isian key={k.nama} kolom={k} nilai={formulir[k.nama]} salah={tampil ? salah[k.nama] : undefined} peringatan={tampil ? peringatan[k.nama] : undefined}
                        ubah={ubah} selesai={(n) => setDiperiksa((d) => new Set(d).add(n))} />
                    )
                  })}
                </div>
              </form>
            ) : (
              <LayarHasil ref={fokus} diam={!!gerakMinimal} hasil={hasil} berkas={berkas} gagal={gagal} formulir={formulir} peringatan={peringatan} ulangi={muat} sunting={pindah} />
            )}
          </motion.div>

          <div className="kal-bawah">
            <div>
              {langkah > 0 && <button className="tombol tombol-garis" type="button" onClick={() => pindah(langkah - 1)}>Back</button>}
              <p role="status">{jumlahSalah > 0 && (jumlahSalah === 1 ? '1 field needs fixing.' : `${jumlahSalah} fields need fixing.`)}</p>
              {isi
                ? <button className="tombol tombol-hijau" type="submit" form="langkah">{pernahHasil || langkah === HASIL - 1 ? 'See result' : 'Next'}</button>
                : <button className="tombol tombol-hijau" type="button" onClick={() => mulai(FORMULIR_KOSONG, 0)}>New applicant</button>}
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  )
}
