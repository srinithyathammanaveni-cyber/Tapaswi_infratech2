import { useEffect, useState } from 'react';
// Auto-sliding building images for the About section.
export default function AboutSlider({ images = [], alt = '' }) {
  const [i, setI] = useState(0), [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || images.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), 4000);
    return () => clearInterval(id);
  }, [hold, images.length]);
  return (
    <div className="slider" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="slider__track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {images.map((src, k) => <div className={`slide${k === i ? ' on' : ''}`} key={src}><img src={src} alt={`${alt} ${k + 1}`} loading="lazy" /></div>)}
      </div>
      <div className="slider__dots">{images.map((_, k) => <button key={k} className={k === i ? 'on' : ''} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} />)}</div>
    </div>
  );
}
