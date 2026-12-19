import { useState } from 'react';
import { Building2, Phone, Mail, MapPin, Menu, X, MessageCircle, Clock } from 'lucide-react';
import { BRAND, NAV, HERO, ABOUT, SERVICES, PROJECTS, LOCATION, STATS, TESTIMONIALS, CONTACT, SOCIAL, COMPANY } from './content';
import { useCount, useInView } from './hooks';
import { submitEnquiry } from './api';
import HeroSlides from './components/HeroSlides';
import HeroSlider from './components/HeroSlider';
import Tracking from './components/Tracking';
import Booking from './components/Booking';
import AboutSlider from './components/AboutSlider';
import HouseTour from './components/HouseTour';
import { AfTop, AfEstimator, ConsultDialog } from './AethelForm';

// Optional: if you add src/components/ApartmentBuild.jsx, it appears automatically.
const found = import.meta.glob('./components/ApartmentBuild.jsx', { eager: true });
const ApartmentBuild = Object.values(found)[0]?.default;

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="container nav__in">
        <a href="#top" className="logo"><Building2 size={22} /> {BRAND.name}</a>
        <nav className={open ? 'open' : ''}>
          {NAV.map(([l, h]) => <a key={h} href={h} onClick={() => setOpen(false)}>{l}</a>)}
        </nav>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
      </div>
    </header>
  );
}

function Counter({ n, label, run }) { const v = useCount(n, run); return <div><b>{v}+</b><span>{label}</span></div>; }

function Stats() {
  const [ref, seen] = useInView();
  const years = new Date().getFullYear() - BRAND.since;
  return (
    <section className="stats" ref={ref}><div className="container stats__in">
      <Counter n={years} label="Years of experience" run={seen} />
      {STATS.projects && <Counter n={STATS.projects} label="Projects delivered" run={seen} />}
      {STATS.clients && <Counter n={STATS.clients} label="Happy clients" run={seen} />}
    </div></section>
  );
}

function Contact() {
  const [f, setF] = useState({ name: '', phone: '', email: '', projectType: 'Residential', message: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    try { await submitEnquiry(f, CONTACT); setMsg('Thank you! We will contact you shortly.'); }
    catch { setMsg('Could not send. Please call or email us directly.'); }
  };
  return (
    <section id="contact" className="section"><div className="container grid2">
      <div>
        <h2>Start your project</h2>
        <p>Tell us what you want to build and we will get back to you.</p>
        <div className="ccards">
          <p className="cname">{CONTACT.company}</p>
          <p>CIN: {COMPANY.cin}<br />{COMPANY.category}<br />Incorporated {COMPANY.incorporated}</p>
          {CONTACT.person && <p>{CONTACT.person}</p>}
          {CONTACT.phone && <a href={`tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`}><Phone size={18} /><span><small>Call us</small>{CONTACT.phone}</span></a>}
          {CONTACT.whatsapp && <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={18} /><span><small>WhatsApp</small>Chat with us</span></a>}
          {CONTACT.email && <a href={`mailto:${CONTACT.email}`}><Mail size={18} /><span><small>Email</small>{CONTACT.email}</span></a>}
          {CONTACT.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(CONTACT.address)}`} target="_blank" rel="noreferrer"><MapPin size={18} /><span><small>Registered location</small>{CONTACT.address}</span></a>}
          {CONTACT.hours && <div className="cc-row"><Clock size={18} /><span><small>Working hours</small>{CONTACT.hours}</span></div>}
          {import.meta.env.DEV && !(CONTACT.phone && CONTACT.email) && <p className="note">Dev hint: add phone, email and WhatsApp in <code>src/content.js</code> (CONTACT). This message is hidden on the live site.</p>}
        </div>
      </div>
      <form onSubmit={send} className="form">
        <input required placeholder="Name" value={f.name} onChange={set('name')} />
        <input required placeholder="Phone" value={f.phone} onChange={set('phone')} />
        <input type="email" placeholder="Email" value={f.email} onChange={set('email')} />
        <select value={f.projectType} onChange={set('projectType')}>
          {['Residential', 'Commercial', 'Civil works', 'Interiors'].map((o) => <option key={o}>{o}</option>)}
        </select>
        <textarea rows="4" placeholder="Message" value={f.message} onChange={set('message')} />
        <button className="btn">Send enquiry</button>
        {msg && <p className="msg">{msg}</p>}
      </form>
    </div></section>
  );
}

export default function App() {
  const [dlg, setDlg] = useState(false);
  return (
    <div id="top">
      <AfTop onConsult={() => setDlg(true)} />
      {ApartmentBuild && <ApartmentBuild />}
      <HouseTour />
      <Tracking />
      <Booking />
      <section id="location" className="section alt"><div className="container">
        <div className="section__head"><h2>{LOCATION.title}</h2><p><MapPin size={16} /> {LOCATION.address}</p></div>
        <div className="map"><iframe title="Office location" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=${encodeURIComponent(LOCATION.mapQuery)}&z=14&output=embed`} /></div>
        <a className="btn" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LOCATION.mapQuery)}`}>Get directions</a>
      </div></section>
      <AfEstimator />
      <Contact />
      <footer><div className="container">© {new Date().getFullYear()} {COMPANY.name}. {SOCIAL.map(([l, h]) => <a key={h} href={h} target="_blank" rel="noreferrer"> {l}</a>)}</div></footer>
      <ConsultDialog open={dlg} onClose={() => setDlg(false)} />
    </div>
  );
}
