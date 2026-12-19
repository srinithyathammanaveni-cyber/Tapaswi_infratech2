import { useEffect, useMemo, useRef, useState } from 'react';
import './book.css';

// One chapter per category, in this order. Categories with no projects are skipped.
const CATS = ['Residential', 'Interior Design', 'Commercial', 'Luxury Villa'];
const pad = (n) => String(n).padStart(2, '0');
const Words = ({ t, o = 0 }) => t.split(' ').map((w, i) => (
  <span key={i}><span className="bk-w"><i style={{ '--i': i + o }}>{w}</i></span>{' '}</span>
));

// projects: [name, place / year, category, description, background]  (same shape as PROJECTS in AethelForm.jsx)
export default function BookPortfolio({ projects, onConsult }) {
  const chapters = useMemo(() => CATS.map((c) => projects.filter((p) => p[2] === c)).filter((g) => g.length), [projects]);
  const n = chapters.length, L = n + 1;
  const [s, setS] = useState(0), [side, setSide] = useState('l'), [mob, setMob] = useState(false), [W, setW] = useState(400);
  const [pick, setPick] = useState({}), [view, setView] = useState(null);
  const book = useRef(null), dlg = useRef(null), sx = useRef(null);

  useEffect(() => {
    const m = () => { setMob(window.innerWidth < 760); if (book.current) setW(book.current.offsetWidth / 2); };
    m(); window.addEventListener('resize', m);
    return () => window.removeEventListener('resize', m);
  }, []);
  useEffect(() => { if (view && dlg.current && !dlg.current.open) dlg.current.showModal(); }, [view]);

  const next = () => { if (mob && s > 0 && s < L && side === 'l') setSide('r'); else if (s < L) { setS(s + 1); setSide('l'); } };
  const prev = () => { if (mob && s > 0 && s < L && side === 'r') setSide('l'); else if (s > 0) { setS(s - 1); setSide('r'); } };
  const jump = (i) => { setS(i + 1); setSide('l'); };
  const onKey = (e) => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); };
  const onPage = (e, back) => {
    if (e.target.closest('button')) return;
    if (mob) return e.clientX > window.innerWidth / 2 ? next() : prev();
    back ? prev() : next();
  };
  const x = s === 0 ? -W / 2 : mob ? (side === 'l' || s === L ? W / 2 : -W / 2) : 0;

  const cover = (
    <>
      <span className="mono">Tapaswi Infra Projects</span>
      <div><span className="mono">{n} chapters · {projects.length} projects</span><h2>The <em>Portfolio</em></h2></div>
      <span className="mono">Turn the page →</span>
    </>
  );
  const photo = (c) => {
    const g = chapters[c], i = pick[c] || 0, p = g[i];
    return (
      <>
        <div className="bk-ph" style={{ background: p[4] }} role="img" aria-label={`${p[0]}, ${p[1]}`}>
          <button className="bk-arr" aria-label={`View ${p[0]}`} onClick={() => setView([c, i])}>↗</button>
        </div>
        {g.length > 1 && <div className="bk-th">{g.map((q, k) => (
          <button key={q[0]} className={k === i ? 'on' : ''} aria-label={`Show ${q[0]}`} style={{ background: q[4] }} onClick={() => setPick({ ...pick, [c]: k })} />
        ))}</div>}
        <div className="bk-cap"><b className="bk-num">{pad(c + 1)}</b><span className="mono">{p[1]}</span></div>
      </>
    );
  };
  const detail = (c) => {
    const g = chapters[c];
    return (
      <>
        <span className="mono">Chapter {pad(c + 1)} · {g.length} {g.length === 1 ? 'project' : 'projects'}</span>
        <h3><Words t={g[0][2]} /></h3>
        <div className="bk-pl">{g.map((p, i) => (
          <button key={p[0]} className="bk-pj" onClick={() => setView([c, i])}>
            <b>{p[0]}</b><span className="bk-loc">{p[1]}</span><span className="bk-pd">{p[3]}</span>
          </button>
        ))}</div>
        <span className="mono bk-pn">{pad(c + 1)} / {pad(n)}</span>
      </>
    );
  };
  const closing = (
    <>
      <span className="mono">Next chapter</span>
      <h3><Words t="Your home could be the" /><em><Words t="next page." o={5} /></em></h3>
      <p className="bk-pd" style={{ marginTop: '1.2em' }}>Tell us about the place you’re imagining.</p>
      <button className="bk-vw" onClick={onConsult}>Start your project ↗</button>
    </>
  );

  const v = view && chapters[view[0]][view[1]];
  return (
    <div className="bk">
      <div className="filt" role="group" aria-label="Jump to a chapter">
        {chapters.map((g, i) => <button key={g[0][2]} aria-pressed={s === i + 1} onClick={() => jump(i)}>{g[0][2]}</button>)}
      </div>
      <div className="bk-book" ref={book} tabIndex={0} aria-label="Project portfolio book. Use the left and right arrow keys to turn pages." onKeyDown={onKey}
        onTouchStart={(e) => { sx.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - sx.current; if (Math.abs(d) > 40) (d < 0 ? next() : prev()); }}>
        <div className="bk-stage" style={{ transform: `translateX(${x}px)` }}>
          <i className="bk-sh" />
          {[...Array(L)].map((_, i) => (
            <div key={i} className={`bk-leaf ${i < s ? 'fl' : ''}`} style={{ zIndex: i < s ? i : L - i }}>
              <div className={`bk-pg f ${i === 0 ? 'cv' : ''} ${i === s ? 'vis' : ''}`} onClick={(e) => onPage(e, false)}>{i === 0 ? cover : detail(i - 1)}</div>
              <div className={`bk-pg b ${i === s - 1 ? 'vis' : ''}`} onClick={(e) => onPage(e, true)}>{i < n ? photo(i) : closing}</div>
            </div>
          ))}
          <div className="bk-bc">A&amp;F</div>
        </div>
      </div>
      <div className="bk-ctl">
        <button onClick={prev} disabled={s === 0} aria-label="Previous page">←</button>
        <span className="mono" aria-live="polite">{s === 0 ? 'Cover' : s > n ? 'End' : `${pad(s)} / ${pad(n)}`}</span>
        <button onClick={next} disabled={s === L} aria-label="Next page">→</button>
      </div>
      <dialog ref={dlg} className="bk-dlg" onClose={() => setView(null)}>
        {v && (<>
          <div className="bk-dimg" style={{ background: v[4] }} role="img" aria-label={v[0]} />
          <div className="bk-db"><span className="mono">{v[2]}</span><h3>{v[0]}</h3><p className="bk-loc">{v[1]}</p><p>{v[3]}</p>
            <div className="bk-row">
              <button onClick={() => { dlg.current.close(); onConsult(); }}>Start a project like this ↗</button>
              <button onClick={() => dlg.current.close()}>Close</button>
            </div></div>
        </>)}
      </dialog>
    </div>
  );
}