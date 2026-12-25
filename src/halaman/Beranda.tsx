import '../gaya/beranda.css'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Hero } from '../beranda/Hero'
import { Kinerja } from '../beranda/Kinerja'
import { TeksMenyala } from '../beranda/TeksMenyala'
import { Tumpuk } from '../beranda/Tumpuk'
import { angka, persen } from '../format'
import { NAMA_FAKTOR } from '../risiko/faktor'
import type { Jalur, Metrik } from '../risiko/jenis'
import { ambil } from '../risiko/muat'
import { IkonJalur, JALUR } from '../umum/jalur'
import { Logo } from '../umum/Logo'

const URUTAN: Jalur[] = ['setujui', 'tinjau', 'tolak']
const LANGKAH = [
  ['Enter the applicant', 'Loan, income, and credit history. Three fictional applicants are ready if you just want to look around.'],
  ['Assess the risk', 'The model estimates the chance of default over 12 and 36 months, right on your device.'],
  ['Read the result', 'See the recommendation, the expected loss, and the factors that matter most. You make the call.'],
]
const BARIS_PIL = [0, 1, 2].map((b) => NAMA_FAKTOR.filter((_, i) => i % 3 === b))
const MALAM = '#14160f', GELAP = '#0c0e08', PASIR = '#f7f1e6', HIJAU = '#4a5333', PINK = '#f4607a'

export default function Beranda() {
  const [metrik, setMetrik] = useState<Metrik | null>(null)
  const [diam] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    document.title = 'Tera: weigh the risk before you lend'
    ambil<Metrik>('metrik').then(setMetrik, () => setMetrik(null)) // tanpa metrik, bagian berangka tidak ditampilkan
  }, [])

  const data = (j: Jalur) => metrik?.jalur.find((x) => x.nama === j)

  return (
    <div data-diam={diam ? '' : undefined}>
      <header className="kepala">
        <Logo />
        <nav aria-label="Page sections">
          <a href="#how-it-works">How it works</a>
          <a href="#performance">Performance</a>
          <a href="#limits">Limits</a>
        </nav>
        <Link className="tombol kepala-tombol" to="/calculator">Assess risk</Link>
      </header>

      <main>
        <Tumpuk latar={MALAM} berikutnya={GELAP} diam={diam} kabur={false}>
          {(gerak) => <Hero metrik={metrik} gerak={gerak} diam={diam} />}
        </Tumpuk>

        <Tumpuk id="how-it-works" latar={GELAP} berikutnya={PASIR} diam={diam}>
          {({ masuk }) => (
            <section className="cara">
              <TeksMenyala teks={`Tera reads ${NAMA_FAKTOR.length} factors from a single application, then weighs the risk of default against the return the bank expects.`} masuk={masuk} diam={diam} />
              <ul className="sr">{NAMA_FAKTOR.map((n) => <li key={n}>{n}</li>)}</ul>
              <div className="pil" aria-hidden="true">
                {BARIS_PIL.map((baris, b) => (
                  <div key={b} className="pil-baris">
                    {[0, 1, 2, 3].flatMap((u) => baris.map((n, i) => <span key={`${u}-${n}`} data-nyala={(i + b) % 2 === 0 ? '' : undefined}>{n}</span>))}
                  </div>
                ))}
              </div>
              <ol className="langkah">
                {LANGKAH.map(([judul, isi]) => <li key={judul}><h3>{judul}</h3><p>{isi}</p></li>)}
              </ol>
            </section>
          )}
        </Tumpuk>

        <Tumpuk latar={PASIR} berikutnya={metrik ? MALAM : HIJAU} diam={diam}>
          {() => (
            <section className="jalur">
              <h2>Three lanes, and you make the call</h2>
              <div className="jalur-kisi">
                {URUTAN.map((j) => (
                  <article key={j} className={`petak-${j}`}>
                    <h3><IkonJalur jalur={j} ukuran={30} />{JALUR[j].nama}</h3>
                    <p>{JALUR[j].arti}</p>
                    {metrik && (
                      <p className="jalur-angka">
                        <strong>{persen(data(j)!.macet12)}</strong>
                        defaulted within 12 months, among the {persen(data(j)!.porsi, 0)} of loans in this lane
                      </p>
                    )}
                  </article>
                ))}
              </div>
              {metrik && <p className="jalur-sumber">Measured on {angka(metrik.jumlahUji)} loans from {metrik.tahunUji} that the model never trained on. The lane cut-offs were set on these same loans, so they need regular review.</p>}
            </section>
          )}
        </Tumpuk>

        {metrik && (
          <Tumpuk id="performance" latar={MALAM} berikutnya={HIJAU} diam={diam}>
            {({ masuk }) => <Kinerja metrik={metrik} masuk={masuk} diam={diam} />}
          </Tumpuk>
        )}

        <Tumpuk id="limits" latar={HIJAU} berikutnya={PINK} diam={diam}>
          {() => (
            <section className="batasan">
              <h2>What to know before you rely on it</h2>
              <dl>
                <div>
                  <dt>It learned from American loans</dt>
                  <dd>The data comes from Lending Club, 2007 to 2017, and covers approved loans only. Results don't carry over directly to borrowers in other countries, including Indonesia.</dd>
                </div>
                <div>
                  <dt>It underestimates high risk</dt>
                  <dd>{metrik
                    ? `In the riskiest group, the model predicted ${persen(metrik.desil[9].pd)} would default. In reality, ${persen(metrik.desil[9].macet)} did.`
                    : 'In the riskiest group, more loans default than the model predicts.'}</dd>
                </div>
                <div>
                  <dt>It is harder on lower incomes</dt>
                  <dd>{metrik
                    ? `${persen(metrik.penghasilan.terendah.baikTertahan, 0)} of good borrowers in the lowest income group miss the Approve lane, compared with ${persen(metrik.penghasilan.tertinggi.baikTertahan, 0)} in the highest.`
                    : 'Good borrowers with lower incomes miss the Approve lane more often.'} That's why an analyst should read every Review and Decline.</dd>
                </div>
              </dl>
            </section>
          )}
        </Tumpuk>

        <section className="penutup">
          <h2>Try it with one applicant</h2>
          <Link className="tombol tombol-tinta" to="/calculator">Assess risk</Link>
        </section>
      </main>

      <footer className="kaki">
        <Logo />
        <p>© 2026 Abdullah Ammar Rabbaniyyin</p>
        <ul>
          {SOSMED.map(([nama, alamat, ikon]) => (
            <li key={nama}>
              <a href={alamat} target="_blank" rel="noopener">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={ikon} /></svg>
                {nama}
              </a>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  )
}

const SOSMED = [
  ['GitHub', 'https://github.com/abdullahammar-jpg', 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'],
  ['LinkedIn', 'https://www.linkedin.com/in/abdullah-ammar-rabbaniyyin', 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z'],
] as const
