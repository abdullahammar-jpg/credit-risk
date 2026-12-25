import { motion, useTransform, type MotionValue } from 'motion/react'

const MULAI = 0.42, SELESAI = 0.98

/** Teks yang menyala huruf demi huruf mengikuti scroll. Pembaca layar menerima kalimat utuh. */
export function TeksMenyala({ teks, masuk, diam }: { teks: string; masuk: MotionValue<number>; diam: boolean }) {
  if (diam) return <h2>{teks}</h2>
  const jarak = (SELESAI - MULAI) / teks.length
  let n = 0
  return (
    <h2>
      <span className="sr">{teks}</span>
      <span aria-hidden="true">
        {teks.split(' ').map((kata, k) => (
          <span key={k}>
            <span className="kata">{[...kata].map((h) => <Huruf key={n} huruf={h} masuk={masuk} mulai={MULAI + jarak * n++} />)}</span>{' '}
          </span>
        ))}
      </span>
    </h2>
  )
}

function Huruf({ huruf, masuk, mulai }: { huruf: string; masuk: MotionValue<number>; mulai: number }) {
  const opacity = useTransform(masuk, [mulai, mulai + 0.05], [0.24, 1])
  return <motion.span style={{ opacity }}>{huruf}</motion.span>
}
