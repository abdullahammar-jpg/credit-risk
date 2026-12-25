// Urutan tetap supaya titik macet tersebar tanpa berubah setiap kali digambar.
const SEBARAN = [37, 82, 14, 65, 91, 23, 58, 6, 79, 46, 30, 98, 51, 72, 19, 87, 3, 60, 44, 95, 11, 68, 33, 76, 25, 89, 54, 1, 40, 63]

export function SeratusTitik({ macet, hias = false }: { macet: number | undefined; hias?: boolean }) {
  const jumlah = macet === undefined ? 0 : Math.round(macet * 100)
  const terpilih = SEBARAN.slice(0, jumlah)
  const label = `${jumlah} in 100 loans default within 12 months`
  return (
    <svg className="titik" viewBox="0 0 100 100" {...(hias ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })}>
      {Array.from({ length: 100 }, (_, i) => {
        const urutan = terpilih.indexOf(i)
        return (
          <circle
            key={i} cx={(i % 10) * 10 + 5} cy={Math.floor(i / 10) * 10 + 5} r={urutan >= 0 ? 4.1 : 2.5}
            className={urutan >= 0 ? 'titik-macet' : 'titik-lancar'}
            style={urutan >= 0 ? { animationDelay: `${500 + urutan * 90}ms` } : undefined}
          />
        )
      })}
    </svg>
  )
}
