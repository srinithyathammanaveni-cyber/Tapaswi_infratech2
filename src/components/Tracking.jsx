import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, Loader2, Play, Search, X } from 'lucide-react';
import { getProject, summarize } from '../tracking';

const fmt = (d) => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const KEY = 'tapaswi_track_code';

export default function Tracking() {
  const [code, setCode] = useState(''), [p, setP] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [box, setBox] = useState(null);

  const load = async (c) => {
    if (!c.trim()) return;
    setBusy(true); setErr('');
    try {
      const r = await getProject(c);
      if (!r) { setP(null); setErr('No project found for that code. Please check it and try again.'); }
      else { setP(r); try { localStorage.setItem(KEY, c.trim().toUpperCase()); } catch { /* ignore */ } }
    } catch { setErr('Could not load tracking right now. Please try again later.'); }
    setBusy(false);
  };
  useEffect(() => { try { const c = localStorage.getItem(KEY); if (c) { setCode(c); load(c); } } catch { /* ignore */ } }, []);

  const s = p && summarize(p), R = 54, C = 2 * Math.PI * R;
  return (
    <section id="tracking" className="section alt"><div className="container">
      <div className="section__head"><h2>Live construction tracking</h2><p>See exactly what is happening at your site. Enter the project code we gave you.</p></div>
      <form className="trk-form" onSubmit={(e) => { e.preventDefault(); load(code); }}>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Project code, e.g. TIP-DEMO" aria-label="Project code" />
        <button className="btn" disabled={busy}>{busy ? <Loader2 className="spin" size={16} /> : <Search size={16} />} Track</button>
      </form>
      {err && <p className="msg">{err}</p>}

      {p && (<div className="trk">
        <div className="trk-head"><div><h3>{p.name}</h3><span>{p.site} · Updated {fmt(p.updatedAt)}</span></div></div>

        <div className="trk-top">
          <div className="trk-card trk-ring">
            <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r={R} className="bg" /><circle cx="60" cy="60" r={R} className="fg" strokeDasharray={C} strokeDashoffset={C * (1 - s.percent / 100)} transform="rotate(-90 60 60)" /><text x="60" y="66" textAnchor="middle">{s.percent}%</text></svg>
            <div><small>Overall completion</small><b>{p.stages[s.current][0]}</b><small>Current stage</small></div>
          </div>
          <div className="trk-card"><CalendarClock size={20} /><small>Expected completion</small><b>{fmt(p.expectedCompletion)}</b>
            <span>{s.left > 0 ? `${s.left} days to go` : 'Due now'}{s.delay > 0 ? ` · ${s.delay} days later than planned (${fmt(p.originalCompletion)})` : s.delay < 0 ? ` · ${-s.delay} days ahead of plan` : ' · on schedule'}</span></div>
          <div className="trk-card"><small>Started</small><b>{fmt(p.startDate)}</b><span>{p.manager ? `Site contact: ${p.manager}` : ''}</span></div>
        </div>

        <h4>Construction stages</h4>
        <ol className="stages">{p.stages.map(([n, , pr], i) => (
          <li key={n} className={pr === 100 ? 'done' : i === s.current ? 'now' : ''}>
            {pr === 100 ? <CheckCircle2 size={20} /> : <Circle size={20} />}
            <div><b>{n}</b><div className="pbar"><i style={{ width: pr + '%' }} /></div></div><em>{pr}%</em>
          </li>))}
        </ol>

        <h4>Daily site photos and videos</h4>
        <div className="gal">{p.media.map((m, i) => (
          <button key={i} onClick={() => setBox(m)}><img src={m.type === 'video' ? m.poster : m.src} alt={m.caption} loading="lazy" />
            {m.type === 'video' && <span className="play"><Play size={22} /></span>}<figcaption>{fmt(m.date)} · {m.caption}</figcaption></button>))}
        </div>

        <div className="trk-two">
          <div><h4>Upcoming activities</h4><ul className="tl">{p.upcoming.map(([d, t]) => <li key={d + t}><b>{fmt(d)}</b>{t}</li>)}</ul></div>
          <div><h4>Daily updates</h4><ul className="tl">{p.log.map(([d, t]) => <li key={d + t}><b>{fmt(d)}</b>{t}</li>)}</ul></div>
        </div>
        {p.name.includes('demo') && <p className="note">This is sample data. Real project data is added in <code>src/tracking.js</code> or served from your backend.</p>}
      </div>)}

      {box && (<div className="lbox" onClick={() => setBox(null)}>
        <button aria-label="Close"><X /></button>
        <div onClick={(e) => e.stopPropagation()}>
          {box.type === 'video' ? <video src={box.src} poster={box.poster} controls autoPlay playsInline /> : <img src={box.src} alt={box.caption} />}
          <p>{fmt(box.date)} · {box.caption}</p>
        </div></div>)}
    </div></section>
  );
}
