// Slow looping zoom-in / zoom-out image for the About section.
// Usage: <AboutImage src="/images/about.jpg" alt="Our team on site" />
const DEFAULT_SRC =
  'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1400&q=80';

export default function AboutImage({ src = DEFAULT_SRC, alt = 'Tapaswi Infra Projects on site' }) {
  return (
    <div className="about-zoom">
      <img src={src} alt={alt} loading="lazy" />
    </div>
  );
}
