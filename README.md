# Eliq Insights – demo skinned for E.ON (hackathon 2026)

A static, offline demo of an Eliq home-energy app (Vite + React + TypeScript, no backend, no runtime network calls).
Structure and features follow the Eliq Home demo (eliq-home-demo.pages.dev); the look uses E.ON Sweden's public colours.
**All data is generated mock data**, and the app says so on every screen. It is a product demo by Eliq, not an E.ON service.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build in dist/
npm run contrast   # WCAG contrast check of the brand colour pairs
```

## Screens (hash routes, so they can be deep-linked)
`#welcome` landing · `#home` · `#usage` (day/week/month/year, kWh/kr, spot-price and temperature overlays, tap a bar to drill down) ·
`#coach` · `#myhome` (`#profile`, `#wrapped`, settings, language, exit demo) · `#bill` · `#compare-month` / `#compare-year` ·
`#performance` (vs similar homes, weather-adjusted 12 months) · `#prices` · `#events` (timeline) · `#report` · `#day-YYYY-MM-DD`

Swedish and English (toggle in the sidebar and in My home). All strings are in `src/i18n.ts`.

## Re-skin
Edit **`src/brand.ts`** (client name, colours, fonts, radii) and replace **`public/assets/logo.svg`** (currently a plain-text placeholder, not E.ON's logo).
E.ON's typeface (EON Brix Sans) is proprietary and not bundled; the font stack falls back to the system UI font. To use it, add licensed font files and an `@font-face` in `src/styles.css`.
Red `#EA1C0A` is 4.5:1 on white, so it is used for fills/graphics; buttons, links and text use the darker `#B30024` (7:1).

## Data
`src/data/gen.ts` generates one household (seeded, deterministic): hourly use per end-use (heating, hot water, car, always-on, cooking, lighting, washing, other), SE3-like spot price in öre/kWh, and outdoor temperature, Jan 2024 to "now" (Wed 9 Dec 2026, 10:00; fixed so the demo always looks the same).
`src/data/calc.ts` derives everything shown (bars, bills, forecasts, comparisons, timeline events). To use real data, replace the arrays in `gen.ts` with your own hourly series of the same shape.
Assumptions to be aware of: fees/taxes are a flat 0.55 kr/kWh, "similar homes" is a made-up benchmark, invoices are estimates built from the hourly data, the monthly budget is a fixed 2 500 kr.

## Energy Coach
Answers are scripted from the mock data (`src/data/coach.ts`): six suggested questions plus simple keyword matching for free text. Photo "Snap & compare" does not analyse the image. Swapping in a real model needs a backend or API key and is not included.

## Data contract (replacing the mock data)
The app reads one data file (format: `src/data/contract.ts`). Order of lookup: file loaded in the app (My home → "Load data file (JSON)") → inline `<script id="eliq-data" type="application/json">` in `index.html` → `public/data/home.json` → built-in mock data. Nothing about the household, dates, currency, budget, fees or invoices is hardcoded any more: they come from the file's `meta`, `hourly`, `invoices` and `benchmark`.
- `node scripts/validate-data.mjs file.json` checks a file with the app's own validator; `node scripts/csv-to-json.mjs --in hours.csv --out public/data/home.json --name Sofia` converts an hourly CSV (columns documented at the top of the script).
- Optional parts degrade gracefully: no end-use breakdown hides those sections, no car data hides the EV insight, less than 13 months of data hides year-over-year views, no invoices means estimated invoices, no benchmark means an illustrative "similar homes" figure (labelled as such).
- Prices are in öre/kWh and the UI is Swedish/English; other markets need new strings.

## Deploy (GitHub Pages)
`.github/workflows/pages.yml` builds and deploys `dist/` on every push to `main`. In the repo: Settings → Pages → Source: "GitHub Actions". Private repos need a plan that supports Pages. Then embed with `<iframe src="https://<owner>.github.io/<repo>/#home" width="100%" height="900" style="border:0"></iframe>`.
