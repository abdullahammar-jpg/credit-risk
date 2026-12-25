import { motion, useTransform } from 'motion/react'
import { Link } from 'react-router'
import type { Jalur, Metrik } from '../risiko/jenis'
import { JALUR } from '../umum/jalur'
import { SeratusTitik } from '../umum/SeratusTitik'
import { Sutra } from '../umum/Sutra'
import type { Gerak } from './Tumpuk'

const URUTAN: Jalur[] = ['setujui', 'tinjau', 'tolak']

/** Saat digulir, tiga petak mengecil dan kabur ke atas sementara teksnya memudar. */
export function Hero({ metrik, gerak: { keluar, tertutup }, diam }: { metrik: Metrik | null; gerak: Gerak; diam: boolean }) {
  const scale = useTransform(keluar, [0, 0.5], [1, 0.2])
  const y = useTransform(keluar, [0, 0.5], ['0vh', '-5vh'])
  const filter = useTransform(keluar, (v) => (v < 0.12 ? 'none' : `blur(${Math.min(Math.ceil((v - 0.12) * 8) * 2, 6)}px)`))
  const opacity = useTransform(keluar, [0.04, 0.36], [1, 0])
  return (
    <section className="hero">
      <Sutra diam={diam || tertutup} />
      <div className="hero-isi">
        <motion.div className="hero-kartu" style={diam ? undefined : { scale, y, filter }} role="img"
          aria-label="Three lanes: Approve, Review, and Decline. The large dots show how many of every 100 loans default.">
          {URUTAN.map((j) => (
            <div key={j} className={`petak petak-${j}`}>
              <SeratusTitik macet={metrik?.jalur.find((x) => x.nama === j)?.macet12} hias />
              <span>{JALUR[j].nama}</span>
            </div>
          ))}
        </motion.div>
        <motion.div className="hero-teks" style={diam ? undefined : { opacity }}>
          <h1>Weigh the risk before you lend</h1>
          <p>Estimate how likely one applicant is to default, and see why.</p>
          <Link className="tombol tombol-pink" to="/calculator">Assess risk</Link>
        </motion.div>
      </div>
    </section>
  )
}
