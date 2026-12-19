import { useEffect, useState } from 'react';
// Full-bleed sliding building photos behind the hero text.
export default function HeroSlides({ images = [] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % images.length), 5000);
    return () => clearInterval(id);
  }, [images.length]);
  return (
    <div className="hslides" aria-hidden="true">
      <div className="hslides__track" style={{ transform: `translateX(-${i * 100}%)` }}>
        {images.map((src, k) => <div className={`hslide${k === i ? ' on' : ''}`} key={src} style={{ backgroundImage: `url(${src})` }} />)}
      </div>
    </div>
  );
}
