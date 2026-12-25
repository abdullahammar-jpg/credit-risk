import { Link } from 'react-router'

const CARA = [['/calculator', 'One applicant'], ['/batch', 'Upload a CSV']] as const

export function PilihCara({ kini }: { kini: (typeof CARA)[number][0] }) {
  return (
    <nav className="pilih-cara" aria-label="Ways to assess">
      {CARA.map(([ke, teks]) => <Link key={ke} to={ke} aria-current={ke === kini ? 'page' : undefined}>{teks}</Link>)}
    </nav>
  )
}
