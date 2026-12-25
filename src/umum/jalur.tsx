import type { Jalur } from '../risiko/jenis'

export const JALUR: Record<Jalur, { nama: string; arti: string }> = {
  setujui: { nama: 'Approve', arti: 'The expected return justifies the risk. The application can go ahead as usual.' },
  tinjau: { nama: 'Review', arti: 'Not safe enough to approve outright. An analyst should check the details first.' },
  tolak: { nama: 'Decline', arti: 'The risk outweighs the expected return. The final decision still belongs to an analyst.' },
}

const BENTUK: Record<Jalur, string> = {
  setujui: 'M5 12.5l4.5 4.5L19 7.5',
  tinjau: 'M12 6v7.5M12 17.6v.1',
  tolak: 'M7 7l10 10M17 7L7 17',
}

export function IkonJalur({ jalur, ukuran = 24 }: { jalur: Jalur; ukuran?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={ukuran} height={ukuran} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={BENTUK[jalur]} />
    </svg>
  )
}
