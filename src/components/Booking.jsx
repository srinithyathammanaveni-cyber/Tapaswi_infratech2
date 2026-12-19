import { useEffect, useState } from 'react';
import { CalendarCheck, Clock, X } from 'lucide-react';
import { submitEnquiry } from '../api';
import { CONTACT, BOOKING } from '../content';

const KEY = 'tapaswi_bookings';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

function EnquiryForm() {
  const [f, setF] = useState({ name: '', phone: '', email: '', projectType: 'Residential', message: '' });
  const [msg, setMsg] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => {
    e.preventDefault();
    try { await submitEnquiry(f, CONTACT); setMsg('Thank you! We will contact you shortly.'); }
    catch { setMsg('Could not send. Please call or email us directly.'); }
  };
  return (
    <form onSubmit={send} className="form" style={{ marginTop: 28 }}>
      <h3 className="bk-h">Send an enquiry</h3>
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
  );
}

export default function Booking() {
  const [f, setF] = useState({ name: '', phone: '', email: '', type: BOOKING.types[0], date: '', slot: '', notes: '' });
  const [msg, setMsg] = useState(''), [ok, setOk] = useState(null), [busy, setBusy] = useState(false), [list, setList] = useState([]);
  useEffect(() => setList(load()), []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const closed = f.date && BOOKING.closedDays.includes(new Date(f.date + 'T00:00').getDay());

  const submit = async (e) => {
    e.preventDefault(); setMsg('');
    if (!f.date || !f.slot) return setMsg('Please choose a date and a time slot.');
    if (closed) return setMsg('We are closed on that day. Please pick another date.');
    const ref = 'TIP-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    setBusy(true);
    try {
      await submitEnquiry({ name: f.name, phone: f.phone, email: f.email, projectType: 'Booking: ' + f.type,
        message: `Ref ${ref}\nDate: ${f.date}\nSlot: ${f.slot}\n${f.notes}` }, CONTACT);
      const b = { ref, name: f.name, type: f.type, date: f.date, slot: f.slot };
      const next = [b, ...load()]; save(next); setList(next); setOk(b);
      setF({ ...f, name: '', phone: '', email: '', date: '', slot: '', notes: '' });
    } catch { setMsg('Could not send your booking. Please call or email us directly.'); }
    setBusy(false);
  };
  const cancel = (ref) => { const next = load().filter((b) => b.ref !== ref); save(next); setList(next); };

  return (
    <section id="booking" className="section"><div className="container">
      <div className="section__head"><h2>Book a visit</h2><p>Pick a date and time. We will confirm your booking shortly.</p></div>
      {ok && <div className="ok"><CalendarCheck size={20} /> Booking request sent. Reference <b>{ok.ref}</b> for {ok.date}, {ok.slot}.</div>}
      <div className="grid2 top">
        <form className="form" onSubmit={submit}>
          <input required placeholder="Your name" value={f.name} onChange={set('name')} />
          <input required type="tel" pattern="[0-9+ ]{10,15}" title="Enter a valid phone number" placeholder="Phone" value={f.phone} onChange={set('phone')} />
          <input type="email" placeholder="Email (optional)" value={f.email} onChange={set('email')} />
          <select value={f.type} onChange={set('type')}>{BOOKING.types.map((t) => <option key={t}>{t}</option>)}</select>
          <input required type="date" min={today()} value={f.date} onChange={set('date')} />
          {closed && <p className="msg">We are closed on that day.</p>}
          <div className="slots">{BOOKING.slots.map((s) => <button type="button" key={s} className={f.slot === s ? 'on' : ''} onClick={() => setF({ ...f, slot: s })}><Clock size={13} /> {s}</button>)}</div>
          <textarea rows="3" placeholder="Anything we should know? (optional)" value={f.notes} onChange={set('notes')} />
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Confirm booking'}</button>
          {msg && <p className="msg">{msg}</p>}
        </form>
        <div>
          <h3 className="bk-h">Your bookings</h3>
          {list.length === 0 && <p>No bookings yet. They will appear here on this device.</p>}
          {list.map((b) => (
            <div className="bk" key={b.ref}><div><b>{b.type}</b><span>{b.date} · {b.slot} · {b.ref}</span></div>
              <button onClick={() => cancel(b.ref)} aria-label="Remove booking"><X size={16} /></button></div>
          ))}
          <EnquiryForm />
        </div>
      </div>
    </div></section>
  );
}
