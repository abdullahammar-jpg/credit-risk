import type { CSSProperties, Ref } from 'react'
import { dolar, persen } from '../format'
import { FAKTOR_SEDANG } from '../risiko/faktor'
import type { BerkasModel, Faktor, Hasil, Jalur, Konstanta } from '../risiko/jenis'
import { IkonJalur, JALUR } from '../umum/jalur'
import { SeratusTitik } from '../umum/SeratusTitik'
import { Sutra } from '../umum/Sutra'
import { LANGKAH, SEMUA_KOLOM, type Formulir, type NamaKolom } from './kolom'
import { tulis, type PembacaAngka, type Pesan } from './validasi'

interface Sifat {
  ref: Ref<HTMLElement>
  hasil: Hasil | null
  berkas: BerkasModel | null
  gagal: boolean
  diam: boolean
  formulir: Formulir
  peringatan: Pesan
  ulangi: () => void
  /** Kosong bila datanya berasal dari file dan tidak bisa diubah di sini. */
  sunting?: (langkah: number) => void
  /** ID pengajuan, bila hasil ini satu dari banyak. */
  penanda?: string
  baca?: PembacaAngka
}

export function LayarHasil({ ref, hasil, berkas, gagal, diam, formulir, peringatan, ulangi, sunting, penanda, baca }: Sifat) {
  return (
    <section ref={ref} className="hasil" tabIndex={-1} aria-label="Assessment result" aria-busy={!hasil && !gagal}>
      {hasil && berkas ? <Rincian hasil={hasil} berkas={berkas} diam={diam} penanda={penanda} /> : gagal ? (
        <div className="hasil-pesan" role="alert">
          <h2>The model didn't load</h2>
          <p>Your entries are still here. Check your connection, then try again.</p>
          <button className="tombol tombol-hijau" type="button" onClick={ulangi}>Try again</button>
        </div>
      ) : <div className="hasil-pesan"><h2>Loading the model…</h2></div>}
      <Ringkasan formulir={formulir} peringatan={peringatan} sunting={sunting} baca={baca} berisiko={hasil?.berisiko} />
    </section>
  )
}

function Rincian({ hasil, berkas, diam, penanda }: { hasil: Hasil; berkas: BerkasModel; diam: boolean; penanda?: string }) {
  const { nama, arti } = JALUR[hasil.jalur]
  const { pembanding } = hasil
  const lebih = Math.round((berkas.metrik.rasioRugiTerburuk - 1) * 100)
  return (
    <>
      <div className={`panggung jalur-${hasil.jalur}`}>
        <Sutra diam={diam} jalur={hasil.jalur} />
        <div className="panggung-isi">
          <div className="hasil-putusan">
            {penanda && <p className="hasil-penanda">Applicant {penanda}</p>}
            <h2><span className="sr">Recommendation: </span><span className="hasil-kata"><span>{nama}</span></span></h2>
            <p>{arti}</p>
            <dl className="hasil-utama">
              <dt>Chance of default within 12 months</dt>
              <dd>{persen(hasil.pd12)}</dd>
            </dl>
          </div>
          <Piringan jalur={hasil.jalur} letak={posisi(hasil.skor, berkas.konstanta) / 100} />
          <dl className="hasil-fakta">
            <div><dt>Chance of default over all 36 months</dt><dd>{persen(hasil.pd36)}</dd></div>
            <div><dt>Expected loss over 36 months</dt><dd>{dolar(hasil.kerugian)}</dd></div>
            <div><dt>Monthly payment</dt><dd>{dolar(hasil.cicilan)}</dd></div>
          </dl>
        </div>
      </div>

      <div className={`peralihan jalur-${hasil.jalur}`} aria-hidden="true" />

      <div className="hasil-bagian">
        <h3>What drives the chance of default</h3>
        <div className="alasan-timbang">
          <Daftar judul="Lowers risk" arah="turun" faktor={hasil.menurunkan} />
          <Daftar judul="Raises risk" arah="naik" faktor={hasil.menaikkan} />
        </div>
        <p className="hasil-catatan">
          Compared with the average borrower. These are patterns, not causes. The recommendation also weighs interest and the balance at stake, so it doesn't follow the chance of default alone.
        </p>
      </div>

      {hasil.saran.length > 0 && (
        <div className="hasil-bagian hasil-saran">
          <h3>What to check next</h3>
          <ul>{hasil.saran.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}

      <div className="hasil-bagian hasil-serupa">
        <SeratusTitik key={pembanding.macet} macet={pembanding.macet} />
        <div>
          <h3>How similar loans turned out</h3>
          <p className="hasil-nyata">
            In reality, <strong>{persen(pembanding.macet)}</strong> of {berkas.metrik.tahunUji} loans with a chance of{' '}
            {pembanding.sampai === null
              ? `${persen(pembanding.dari)} or more`
              : pembanding.dari === 0 ? `up to ${persen(pembanding.sampai)}` : `${persen(pembanding.dari)} to ${persen(pembanding.sampai)}`}{' '}
            defaulted within 12 months.
          </p>
          <p className="hasil-catatan">Their 36-month outcome wasn't known yet. Hold extra reserves. On 2015 loans, actual losses ran {lebih}% above the estimate.</p>
        </div>
      </div>
    </>
  )
}

function Ringkasan({ formulir, peringatan, sunting, baca, berisiko = [] }: Pick<Sifat, 'formulir' | 'peringatan' | 'sunting' | 'baca'> & { berisiko?: NamaKolom[] }) {
  const jarang = SEMUA_KOLOM.filter((k) => peringatan[k.nama])
  return (
    <div className="hasil-bagian ringkasan">
      <h3>Application details</h3>
      <div className="lembar">
        <div className="lembar-kisi">
          {LANGKAH.map((l, i) => (
            <section key={l.judul} className="lembar-grup">
              <div className="lembar-judul">
                <h4>{l.judul}</h4>
                {sunting && <button type="button" onClick={() => sunting(i)}>Edit<span className="sr"> {l.judul}</span></button>}
              </div>
              <dl>
                {l.kolom.map((k) => (
                  <div key={k.nama} className={`sel-${k.nama}`}>
                    <dt>{k.label}</dt>
                    <dd>{berisiko.includes(k.nama) ? <mark title="Raises risk">{tulis(k, formulir[k.nama], baca)}<span className="sr">, raises risk</span></mark> : tulis(k, formulir[k.nama], baca)}{peringatan[k.nama] && <span className="lembar-tanda">Unusual</span>}</dd>
                  </div>
                ))}
                {i === 0 && <div><dt>Term</dt><dd>36 months</dd></div>}
              </dl>
            </section>
          ))}
        </div>
        {jarang.length > 0 && (
          <ul className="lembar-catatan">
            {jarang.map((k) => <li key={k.nama}><strong>{k.label}</strong> {peringatan[k.nama]}</li>)}
          </ul>
        )}
      </div>
    </div>
  )
}

/** Tiap jalur mendapat lebar tetap supaya jarak ke batas mudah dibaca. */
function posisi(skor: number, k: Konstanta): number {
  const jauh = 0.2
  const sela = (v: number, a: number, b: number) => Math.min(Math.max((v - a) / (b - a), 0), 1)
  if (skor <= k.batasTinjau) return 50 * sela(skor, k.batasTinjau - jauh, k.batasTinjau)
  if (skor <= k.batasTolak) return 50 + 20 * sela(skor, k.batasTinjau, k.batasTolak)
  return 70 + 30 * sela(skor, k.batasTolak, k.batasTolak + jauh)
}

const PUSAT = 220
const SAPUAN = 240 // derajat, dari kiri bawah ke kanan bawah
const GARIS = 96
const titik = (r: number, bagian: number) => {
  const a = ((150 + SAPUAN * bagian) * Math.PI) / 180
  return [PUSAT + r * Math.cos(a), PUSAT + r * Math.sin(a)].map((v) => v.toFixed(2))
}

/** Muka jam: garis menyala sampai posisi nasabah di antara ketiga jalur. Isinya sudah tertulis di sebelahnya. */
function Piringan({ jalur, letak }: { jalur: Jalur; letak: number }) {
  const [x0, y0] = titik(194, 0), [x1, y1] = titik(194, 1)
  return (
    <svg className="piringan" viewBox="0 0 440 350" aria-hidden="true">
      <defs>
        <path id="piringan-busur" d={`M${x0} ${y0}A194 194 0 1 1 ${x1} ${y1}`} />
        <linearGradient id="piringan-satin" x1="0" y1="0.1" x2="1" y2="0.9">
          <stop offset="0" className="satin-tua" /><stop offset="0.38" className="satin-terang" /><stop offset="0.55" className="satin-dasar" /><stop offset="1" className="satin-tua" />
        </linearGradient>
      </defs>
      {Array.from({ length: GARIS + 1 }, (_, i) => {
        const bagian = i / GARIS
        const batas = i === GARIS * 0.5 || i === Math.round(GARIS * 0.7)
        const [ax, ay] = titik(batas ? 140 : 152, bagian), [bx, by] = titik(batas ? 182 : 174, bagian)
        return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} data-batas={batas ? '' : undefined} data-nyala={bagian <= letak ? '' : undefined} style={{ '--tunda': `${300 + bagian * 1100}ms` } as CSSProperties} />
      })}
      {([['Approve', 25], ['Review', 60], ['Decline', 85]] as const).map(([teks, di]) => (
        <text key={teks} textAnchor="middle"><textPath href="#piringan-busur" startOffset={`${di}%`}>{teks}</textPath></text>
      ))}
      <g className="piringan-jarum" style={{ '--sudut': `${150 + SAPUAN * letak}deg` } as CSSProperties}>
        <path d={`M${PUSAT + 80} ${PUSAT - 3.5}L${PUSAT + 144} ${PUSAT - 1}V${PUSAT + 1}L${PUSAT + 80} ${PUSAT + 3.5}Z`} />
      </g>
      <circle cx={PUSAT} cy={PUSAT} r="76" className="piringan-lingkar" />
      <circle cx={PUSAT} cy={PUSAT} r="66" fill="url(#piringan-satin)" />
      <g className="piringan-ikon" transform={`translate(${PUSAT - 34} ${PUSAT - 34})`}><IkonJalur jalur={jalur} ukuran={68} /></g>
    </svg>
  )
}

const kekuatan = (v: number) => (Math.abs(v) >= 0.3 ? 'strong' : Math.abs(v) >= FAKTOR_SEDANG ? 'moderate' : 'slight')

function Daftar({ judul, arah, faktor }: { judul: string; arah: 'naik' | 'turun'; faktor: Faktor[] }) {
  return (
    <div className={`alasan alasan-${arah}`}>
      <h4>{judul}</h4>
      {faktor.length === 0 ? <p>No factor stands out.</p> : (
        <ul>
          {faktor.map((f) => (
            <li key={f.nama}>
              <span>{f.nama}</span>
              <span className="alasan-kuat">{kekuatan(f.nilai)}</span>
              <i aria-hidden="true" style={{ width: `${Math.min(Math.abs(f.nilai) / 0.6, 1) * 100}%` }} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
