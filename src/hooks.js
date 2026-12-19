import { useEffect, useRef, useState } from 'react';
export function useCount(target, run = true, ms = 1400) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    let raf, s;
    const step = (t) => { s ??= t; const p = Math.min((t - s) / ms, 1); setV(Math.round(target * p)); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}
export function useInView() {
  const ref = useRef(null); const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: .3 });
    ref.current && io.observe(ref.current); return () => io.disconnect();
  }, []);
  return [ref, seen];
}
