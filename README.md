# Banglish Chat · live demo site

The original model vs. our Banglish fine-tune, answering the same message side by side in a chat layout
(two columns on desktop, two tabs on phones). Model names come from the backend (e.g. `CWH+-I 9B`).
NSU CSE 499 · Mashrur and team.

- React + Vite + Tailwind, deployed on Netlify (`netlify.toml`: build `npm run build`, publish `dist`).
- The models run in a Kaggle T4 session (`banglish_demo_backend_kaggle.ipynb`). While it runs, the notebook publishes
  its current public link to `datasets/mashrur991/banglish-demo-link/link.json`; this site reads that file every
  minute and talks to the backend's `/stream` endpoint with `@gradio/client`. When the notebook is off, the site shows
  an offline state.

Local dev: `npm install && npm run dev`. Add `?mock` to the URL to try the UI with a fake backend (canned replies). To point at another link file: `VITE_LINK_URL=... npm run dev`.
