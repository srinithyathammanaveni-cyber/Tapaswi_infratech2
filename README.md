# Tapaswi Infra Projects: React + Vite construction website

The original construction website, now showing the Tapaswi company details and the Tapaswi 3D house tour.

- Company details (name, CIN, incorporation date, registered location, category): `COMPANY` in `src/content.js`. Shown in the hero, About, "Company profile" section, contact card and footer.
- 3D house tour (morning/night view, X-ray, free 3D explore, Book a visit): `src/components/HouseTour.jsx` + `tour.css`, section `#interior`.
- Kept from the construction site: hero, blueprint-to-building scene, projects portfolio, before/after slider, estimator, consultation popup.

```
npm install
npm run dev        # http://localhost:5173
npm run build
npm run preview
```
