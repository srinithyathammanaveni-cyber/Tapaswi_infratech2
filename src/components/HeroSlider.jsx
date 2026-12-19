import { useEffect, useState } from 'react';
// Full-bleed sliding building photos behind the home page hero.
export default function HeroSlider({ images = [] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), 5000);
    return () => clearInterval(id);
  }, [images.length]);
  return (
    <div className="hslider" aria-hidden="true">
      <div className="hslider__track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {images.map((src, k) => <div key={src} className={`hslide${k === i ? ' on' : ''}`} style={{ backgroundImage: `url(${src})` }} />)}
      </div>
      <div className="hslider__shade" />
    </div>
  );
}
