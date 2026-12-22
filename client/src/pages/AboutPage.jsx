import { BadgeCheck, Heart, ShieldCheck } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="container section about-page">
      <div className="page-title"><span className="eyebrow">ABOUT HOSTELLER</span><h1>A more considered way to find a place.</h1><p>HOSTELLER helps students discover places to stay and gives hostel owners a clear way to submit and manage their listings.</p></div>
      <div className="about-grid">
        <article className="about-card"><SearchIcon /><h2>For students</h2><p>Search approved hostels by city, price, hostel type, food, and amenities. Save the places you want to compare.</p></article>
        <article className="about-card"><ShieldCheck /><h2>Reviewed listings</h2><p>Owner applications and new hostel listings go through an administrator approval process before publication.</p></article>
        <article className="about-card"><Heart /><h2>For owners</h2><p>Submit your owner application, respond to feedback, and manage the hostel information you’ve provided.</p></article>
      </div>
      <div className="about-note"><BadgeCheck size={21} /><p>HOSTELLER is a discovery platform. Students should verify details and visit a property before making a payment or commitment.</p></div>
    </div>
  )
}

function SearchIcon() {
  return <span className="about-search-icon" aria-hidden="true">⌕</span>
}
