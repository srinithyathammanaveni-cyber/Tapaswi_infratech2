// Construction tracking data. Customers look up their project by code.
// To go live: set VITE_API_URL and make GET {VITE_API_URL}/api/tracking/:code return the same JSON shape as below.
const API = import.meta.env.VITE_API_URL;
const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=75`;
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); // relative dates keep the sample looking "live"

const PROJECTS = {
  'TIP-DEMO': {
    name: 'Sample 2 BHK Residence (demo data)', site: 'Hyderabad, Telangana', manager: 'Site engineer',
    startDate: day(-150), originalCompletion: day(95), expectedCompletion: day(110), updatedAt: day(0),
    // [stage, weight, progress 0-100]
    stages: [['Site preparation and foundation', 15, 100], ['Structure (columns, slabs)', 25, 100], ['Brickwork', 15, 100], ['Plastering', 10, 80],
      ['Electrical and plumbing', 12, 35], ['Flooring and tiling', 10, 0], ['Painting and finishing', 8, 0], ['Handover', 5, 0]],
    media: [
      { type: 'photo', src: U('photo-1503387762-592deb58ef4e'), date: day(0), caption: 'Plastering, first floor' },
      { type: 'photo', src: U('photo-1541888946425-d81bb19240f5'), date: day(-1), caption: 'Conduit work in living room' },
      { type: 'video', src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4', poster: U('photo-1504307651254-35680f356dfd'), date: day(-2), caption: 'Site walkthrough (sample video)' },
      { type: 'photo', src: U('photo-1486325212027-8081e485255e'), date: day(-4), caption: 'External scaffolding removed' },
    ],
    upcoming: [[day(1), 'Complete first floor plastering'], [day(3), 'Electrical wiring, bedrooms'], [day(7), 'Plumbing pressure test'], [day(14), 'Flooring material delivery'], [day(21), 'Tile laying begins']],
    log: [[day(0), 'Plastering reached 80%. Curing in progress.'], [day(-1), 'Conduit laid in living and kitchen.'], [day(-2), 'Rain delay of half a day. Work resumed in the afternoon.']],
  },
};

export async function getProject(code) {
  const c = code.trim().toUpperCase();
  if (API) {
    const r = await fetch(`${API}/api/tracking/${encodeURIComponent(c)}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('Request failed');
    return r.json();
  }
  return PROJECTS[c] || null;
}

export function summarize(p) {
  const tw = p.stages.reduce((a, s) => a + s[1], 0);
  const percent = Math.round(p.stages.reduce((a, s) => a + s[1] * s[2], 0) / tw);
  const idx = p.stages.findIndex((s) => s[2] < 100);
  const left = Math.ceil((new Date(p.expectedCompletion) - new Date(new Date().toDateString())) / 864e5);
  const delay = Math.round((new Date(p.expectedCompletion) - new Date(p.originalCompletion)) / 864e5);
  return { percent, current: idx === -1 ? p.stages.length - 1 : idx, left, delay };
}
