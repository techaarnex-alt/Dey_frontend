# DEY Pathology frontend

React and Vite. During development, Vite sends `/api` requests to the backend on port 5000.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # needs ../backend with its packages installed (formula parity test)
npm run build    # output in dist/
```

For a deployed site, copy `.env.example` to `.env` and set `VITE_API_BASE_URL` before building.

## Where the branding lives

| What | File |
|---|---|
| Lab name, contacts, timings, services, signatory | `src/constants/index.js` |
| Letterhead for reports and bills | `src/components/common/Letterhead.jsx` and `.css` |
| Logo, microscope, signature | `public/dey-logo.png`, `public/dey-microscope.png`, `public/dr-kusum-goyal-signature.png` |
| Colours | `src/demo-theme.css`, `src/dey-brand.css`, `tailwind.config.js` |

Phone numbers, address, email and certificate number on printed documents come from the saved laboratory profile. The values in `src/constants/index.js` are the fallback.
