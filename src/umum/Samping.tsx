import { Logo } from './Logo'

interface Sifat {
  judul: string
  /** Langkah terakhir adalah hasil, jadi tidak dihitung sebagai isian. */
  langkah: string[]
  kini: number
  /** Langkah terjauh yang boleh dibuka. */
  batas: number
  privasi: string
  pindah: (n: number) => void
}

/** Panel gelap berisi daftar langkah. Di ponsel berubah menjadi bilah kemajuan. */
export function Samping({ judul, langkah, kini, batas, privasi, pindah }: Sifat) {
  const akhir = langkah.length - 1
  return (
    <header className="kal-samping">
      <Logo />
      <h1>{judul}</h1>
      <p className="kal-hitung">{kini < akhir ? `Step ${kini + 1} of ${akhir}` : langkah[akhir]}</p>
      <div className="kal-maju" aria-hidden="true">{langkah.slice(0, akhir).map((l, i) => <i key={l} data-penuh={i < kini ? '' : undefined} data-kini={i === kini ? '' : undefined} />)}</div>
      <nav aria-label="Steps">
        <ol>
          {langkah.map((l, i) => (
            <li key={l}>
              <button type="button" disabled={i > batas} aria-current={i === kini ? 'step' : undefined} onClick={() => pindah(i)}>
                <span className="kal-tanda" aria-hidden="true">{i < batas && i !== kini && i < akhir ? <Centang /> : i < akhir ? i + 1 : null}</span>
                {l}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <p className="kal-privasi">{privasi}</p>
    </header>
  )
}

const Centang = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
)
