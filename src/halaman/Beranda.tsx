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
        <p>A credit risk portfolio project. Not a banking service or financial advice.</p>
      </footer>
    </div>
  )
}
