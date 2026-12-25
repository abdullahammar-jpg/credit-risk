import { motion, useTransform, type MotionValue } from 'motion/react'
import { useState, type CSSProperties, type PointerEvent } from 'react'
import { angka, desimal, persen } from '../format'
import type { Metrik } from '../risiko/jenis'

const AWAL = 20
const titik = (kurva: number[]) => kurva.map((v, i) => `${i},${100 - v * 100}`).join(' ')
const bulat = (v: number) => persen(v, 0)

export function Kinerja({ metrik, masuk, diam }: { metrik: Metrik; masuk: MotionValue<number>; diam: boolean }) {
  return (
    <section className="kinerja" aria-labelledby="judul-kinerja">
      <Tangkapan metrik={metrik} masuk={masuk} diam={diam} />
      <Ketepatan metrik={metrik} diam={diam} />
    </section>
  )
}

/** Grafik utama: seret untuk melihat akibat menahan lebih banyak atau lebih sedikit pinjaman. */
function Tangkapan({ metrik, masuk, diam }: { metrik: Metrik; masuk: MotionValue<number>; diam: boolean }) {
  const [tahan, setTahan] = useState(AWAL)
  const { kurva, macetSemua: m } = metrik
  const h = tahan / 100
  const tangkap = kurva.model[tahan]
  const macetDisetujui = tahan === 100 ? null : (m * (1 - tangkap)) / (1 - h)
  const lancarTertahan = (h - tangkap * m) / (1 - m)
  const clipPath = useTransform(masuk, (v) => `inset(-5% ${diam ? 0 : (1 - Math.min(Math.max((v - 0.55) / 0.5, 0), 1)) * 100}% 0 0)`)

  const geser = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && e.buttons === 0) return
    const r = e.currentTarget.getBoundingClientRect()
    setTahan(Math.round(Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1) * 100))
  }

  return (
    <div className="tangkapan">
      <h2 id="judul-kinerja">Hold back the riskiest <output htmlFor="tahan">{tahan}%</output> of loans, and you stop <output htmlFor="tahan" className="tangkapan-hasil">{bulat(tangkap)}</output> of defaults</h2>

      <div className="tangkapan-grafik">
        <div className="bidang-bingkai">
          <dl className="auc" aria-label="AUC of each line">
            <div><dt><i className="garis-model" />Tera</dt><dd>{desimal(metrik.aucModel)}</dd></div>
            <div><dt><i className="garis-sub" />Sub-grade alone</dt><dd>{desimal(metrik.aucSubGrade)}</dd></div>
            <div><dt><i className="garis-acak" />Picking at random</dt><dd>{desimal(0.5)}</dd></div>
          </dl>
          <div className="bidang" onPointerDown={geser} onPointerMove={geser} style={{ '--x': `${tahan}%`, '--y': `${100 - tangkap * 100}%` } as CSSProperties}>
            {[25, 50, 75, 100].map((v) => <span key={v} className="bidang-garis" style={{ bottom: `${v}%` }}>{v}%</span>)}
            <motion.svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ clipPath }}>
              <polygon className="luas" points={`0,100 ${titik(kurva.model.slice(0, tahan + 1))} ${tahan},100`} />
              <line className="garis-acak" x1="0" y1="100" x2="100" y2="0" />
              <polyline className="garis-sub" points={titik(kurva.subGrade)} />
              <polyline className="garis-model" points={titik(kurva.model)} />
            </motion.svg>
            <i className="penunjuk" aria-hidden="true" />
          </div>
        </div>
        <input id="tahan" className="geser" type="range" min="0" max="100" value={tahan} onChange={(e) => setTahan(Number(e.target.value))}
          aria-label="Share of loans held back" aria-valuetext={`${tahan}% held back, ${bulat(tangkap)} of defaults stopped`} style={{ '--isi': `${tahan}%` } as CSSProperties} />
        <p className="tangkapan-sumbu"><span>Approve everyone</span><span>Share of loans held back</span><span>Approve no one</span></p>
      </div>

      <dl className="tangkapan-angka">
        <div>
          <dt>Default rate among approved loans</dt>
          <dd>{macetDisetujui === null ? 'None approved' : persen(macetDisetujui)}</dd>
          <dd className="keterangan">{persen(m)} if you approve everyone</dd>
        </div>
        <div>
          <dt>Good borrowers held back too</dt>
          <dd>{bulat(lancarTertahan)}</dd>
          <dd className="keterangan">The price of stopping more defaults</dd>
        </div>
        <div>
          <dt>Defaults stopped by sub-grade alone</dt>
          <dd>{bulat(kurva.subGrade[tahan])}</dd>
          <dd className="keterangan">Picking at random stops {tahan}%</dd>
        </div>
      </dl>
      <div className="tangkapan-catatan">
        <p>
          The scores in the chart are AUC: the chance that a loan that defaults is ranked riskier than one that doesn't. 0.5 is a coin flip and 1.0 is perfect. Sub-grade already carries most of that signal, so Tera adds a little, not a lot.
        </p>
        <p>
          Ranked by 12-month chance of default on {angka(metrik.jumlahUji)} loans from {metrik.tahunUji}, none of them used in training. Tera's three lanes also weigh expected return,
          so holding back their 20% stops {bulat(kurva.jalur[20])} of defaults.
        </p>
      </div>
    </div>
  )
}

const PUNCAK = 0.12

function Ketepatan({ metrik, diam }: { metrik: Metrik; diam: boolean }) {
  const { desil } = metrik
  const [aktif, setAktif] = useState(desil.length - 1)
  const d = desil[aktif]
  return (
    <div className="ketepatan">
      <div className="ketepatan-kepala">
        <h3>Accurate for most, too low for the riskiest</h3>
        <div>
          <p>Loans split into ten equal groups, from safest to riskiest. Where the bar rises above the line, more loans defaulted than Tera predicted.</p>
          <p className="ketepatan-baca" aria-hidden="true">
            <span>Group {aktif + 1}</span>
            <span><i className="kunci-nyata" />{persen(d.macet)} defaulted</span>
            <span><i className="kunci-prediksi" />{persen(d.pd)} predicted</span>
          </p>
        </div>
      </div>
      <div className="batang" aria-hidden="true">
        {desil.map((x, i) => (
          <div key={i} className="batang-kolom" data-aktif={i === aktif ? '' : undefined} onPointerEnter={() => setAktif(i)} onPointerDown={() => setAktif(i)}>
            <div className="batang-bidang">
              <motion.i style={{ height: `${(x.macet / PUNCAK) * 100}%` }} initial={diam ? false : { scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0 }} transition={{ duration: 0.6, delay: i * 0.04, ease: [0.2, 0.8, 0.2, 1] }} />
              <b style={{ bottom: `${(x.pd / PUNCAK) * 100}%` }} />
              <span className="batang-nilai" style={{ bottom: `${(Math.max(x.pd, x.macet) / PUNCAK) * 100}%` }}>{persen(x.macet)}</span>
            </div>
            <span>{i + 1}</span>
          </div>
        ))}
      </div>
      {/* Grafiknya gambar semata; pembaca layar mendapat angkanya lewat tabel ini. */}
      <div className="sr">
        <table>
          <thead><tr><th scope="col">Group</th><th scope="col">Predicted</th><th scope="col">Defaulted</th></tr></thead>
          <tbody>{desil.map((x, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{persen(x.pd)}</td><td>{persen(x.macet)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
