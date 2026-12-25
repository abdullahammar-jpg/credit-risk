import { motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode, type RefObject } from 'react'

export interface Gerak {
  /** 0 saat bagian ini mulai muncul di tepi bawah layar, 1 saat memenuhi layar, lebih dari 1 sesudahnya. */
  masuk: MotionValue<number>
  /** Sama seperti `masuk`, tetapi untuk bagian berikutnya yang menutupi bagian ini. */
  keluar: MotionValue<number>
  tertutup: boolean
}

interface Sifat {
  id?: string
  latar: string
  /** Warna bagian berikutnya, dipakai oleh bilah penutup. */
  berikutnya: string
  diam: boolean
  kabur?: boolean
  children: (g: Gerak) => ReactNode
}

const BILAH = 9
const MULAI_KABUR = 0.3
const LAMA = 0.42 // bagian dari satu layar yang dibutuhkan satu bilah untuk menutup

/** Mengukur penanda biasa, bukan elemen sticky, supaya posisinya tetap benar saat bagian sedang menempel. */
function useMasuk(ref: RefObject<HTMLElement | null>) {
  const nilai = useMotionValue(0)
  useEffect(() => {
    const ukur = () => {
      if (ref.current) nilai.set(1 - ref.current.getBoundingClientRect().top / window.innerHeight)
    }
    const amati = new ResizeObserver(ukur)
    amati.observe(document.body)
    window.addEventListener('scroll', ukur, { passive: true })
    window.addEventListener('resize', ukur)
    ukur()
    return () => {
      amati.disconnect()
      window.removeEventListener('scroll', ukur)
      window.removeEventListener('resize', ukur)
    }
  }, [ref, nilai])
  return nilai
}

/** Bagian yang menempel di layar sementara bagian berikutnya masuk lewat bilah horizontal. */
export function Tumpuk({ id, latar, berikutnya, diam, kabur = true, children }: Sifat) {
  const awal = useRef<HTMLDivElement>(null)
  const akhir = useRef<HTMLDivElement>(null)
  const isi = useRef<HTMLDivElement>(null)
  const masuk = useMasuk(awal)
  const keluar = useMasuk(akhir)
  const [atas, setAtas] = useState(0)
  const [tertutup, setTertutup] = useState(false)
  const [menutup, setMenutup] = useState(false)
  useMotionValueEvent(keluar, 'change', (v) => {
    setTertutup(v >= 1)
    setMenutup(v >= MULAI_KABUR)
  })
  // Kabur naik bertahap, bukan tiap frame, karena setiap perubahan menggambar ulang seluruh bagian.
  const filter = useTransform(keluar, (v) => (diam || !kabur || v < MULAI_KABUR || v >= 1 ? 'none' : `blur(${Math.ceil((v - MULAI_KABUR) * 4.5) * 2}px)`))

  // Bagian yang lebih tinggi dari layar baru menempel setelah tepi bawahnya terlihat.
  useLayoutEffect(() => {
    const el = isi.current!
    const ukur = () => setAtas(Math.min(0, window.innerHeight - el.offsetHeight))
    const amati = new ResizeObserver(ukur)
    amati.observe(el)
    window.addEventListener('resize', ukur)
    ukur()
    return () => {
      amati.disconnect()
      window.removeEventListener('resize', ukur)
    }
  }, [])

  // Fokus keyboard bisa mendarat di bagian yang sedang tertutup; gulir kembali supaya terlihat.
  const saatFokus = (e: FocusEvent) => {
    if (diam || keluar.get() < 0.2 || !e.target.matches(':focus-visible')) return
    const dalam = e.target.getBoundingClientRect().top - isi.current!.getBoundingClientRect().top
    const mulai = awal.current!.getBoundingClientRect().top + window.scrollY
    const batas = akhir.current!.getBoundingClientRect().top + window.scrollY - window.innerHeight
    window.scrollTo({ top: Math.max(mulai, Math.min(batas, mulai + dalam - window.innerHeight * 0.4)) })
  }

  return (
    <>
      <div ref={awal} id={id} className="penanda" />
      <div ref={isi} className="tumpuk" style={{ background: latar, ...(diam ? null : { position: 'sticky', top: atas }) }} data-menutup={menutup ? '' : undefined} onFocusCapture={saatFokus}>
        <motion.div style={{ filter }}>{children({ masuk, keluar, tertutup })}</motion.div>
        {!diam && (
          <div className="bilah" aria-hidden="true" style={{ '--bilah': berikutnya } as CSSProperties}>
            {Array.from({ length: BILAH }, (_, i) => <Bilah key={i} urutan={i} keluar={keluar} />)}
          </div>
        )}
      </div>
      <div ref={akhir} className="penanda" />
    </>
  )
}

/** Tiap bilah selesai menutup tepat saat bagian berikutnya sampai di posisinya, dan terbuka penuh sebelum scroll dimulai. */
function Bilah({ urutan, keluar }: { urutan: number; keluar: MotionValue<number> }) {
  const sampai = 1 - (urutan + 0.5) / BILAH
  const scaleY = useTransform(keluar, [Math.max(0, sampai - LAMA), sampai], [0, 1])
  return <motion.i style={{ scaleY }} />
}
