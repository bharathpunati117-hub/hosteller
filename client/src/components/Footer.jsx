import { Link } from 'react-router-dom'

const currentYear = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <Link className="brand footer-brand" to="/">hosteller<span className="brand-dot">.</span></Link>
        <p>Find Your Stay. Feel at Home.</p>
        <span>© {currentYear} HOSTELLER</span>
      </div>
    </footer>
  )
}
