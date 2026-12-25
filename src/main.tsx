import '@fontsource-variable/outfit'
import './gaya/dasar.css'
import { lazy, StrictMode, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router'
import Beranda from './halaman/Beranda'
import { tirai } from './umum/tirai'

/** `lazy` selalu menampilkan layar tunggu sekejap, juga saat filenya sudah ada. Pilihannya tetap selama halaman terbuka supaya isian tidak hilang. */
function tunda(ambil: () => Promise<{ default: ComponentType }>) {
  let siap: ComponentType | null = null
  const muat = () => ambil().then((m) => {
    siap = m.default
    return m
  })
  const Tunda = lazy(muat)
  function Isi() {
    const [Pilihan] = useState<ComponentType>(() => siap ?? Tunda)
    return <Pilihan />
  }
  return { Isi, muat }
}
const Kalkulator = tunda(() => import('./halaman/Kalkulator'))
const Massal = tunda(() => import('./halaman/Massal'))
const muatHalaman = (alamat: string) => (alamat === '/calculator' ? Kalkulator.muat() : alamat === '/batch' ? Massal.muat() : Promise.resolve()) as Promise<unknown>

/** Halaman berganti di balik tirai bila landing page terlibat. Perangkat yang meminta gerak minimal langsung berganti. */
function Halaman() {
  const lokasi = useLocation()
  const [tampil, setTampil] = useState(lokasi)
  const terbaru = useRef(lokasi)
  const terpasang = useRef(lokasi.pathname)
  const berjalan = useRef(false)

  // Dimuat lebih awal supaya perpindahan pertama tidak menampilkan layar tunggu.
  useEffect(() => { for (const h of [Kalkulator, Massal]) h.muat().catch(() => {}) }, [])

  useEffect(() => {
    terbaru.current = lokasi
    if (berjalan.current) return // perpindahan yang menyusul diurus oleh putaran di bawah
    const ganti = async () => {
      await muatHalaman(terbaru.current.pathname).catch(() => {})
      terpasang.current = terbaru.current.pathname
      flushSync(() => setTampil(terbaru.current))
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    const jalankan = async () => {
      berjalan.current = true
      try {
        while (terbaru.current.pathname !== terpasang.current) {
          const lewatBeranda = [terbaru.current.pathname, terpasang.current].includes('/')
          if (!lewatBeranda || window.matchMedia('(prefers-reduced-motion: reduce)').matches) await ganti()
          else await tirai(ganti, terbaru.current.pathname === '/' ? -1 : 1)
        }
      } finally {
        berjalan.current = false
      }
    }
    if (lokasi.pathname !== terpasang.current) void jalankan()
  }, [lokasi])

  return (
    <Suspense fallback={<main className="sederhana"><p>Loading…</p></main>}>
      <Routes location={lokasi.pathname === tampil.pathname ? lokasi : tampil}>
        <Route path="/" element={<Beranda />} />
        <Route path="/calculator" element={<Kalkulator.Isi />} />
        <Route path="/batch" element={<Massal.Isi />} />
        <Route path="/kalkulator" element={<Navigate to="/calculator" replace />} />
        <Route path="*" element={<TidakAda />} />
      </Routes>
    </Suspense>
  )
}

function TidakAda() {
  return (
    <main className="sederhana">
      <h1>This page doesn't exist</h1>
      <p>The address may be mistyped.</p>
      <Link className="tombol tombol-hijau" to="/">Go to the home page</Link>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Halaman />
    </BrowserRouter>
  </StrictMode>,
)
