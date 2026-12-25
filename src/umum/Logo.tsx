import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Tera, home">
      <svg viewBox="0 0 18 16" width="22" height="20" aria-hidden="true">
        <rect width="18" height="4" rx="2" className="logo-tolak" />
        <rect y="6" width="13" height="4" rx="2" className="logo-tinjau" />
        <rect y="12" width="8" height="4" rx="2" className="logo-setujui" />
      </svg>
      <span>Tera</span>
    </Link>
  )
}
