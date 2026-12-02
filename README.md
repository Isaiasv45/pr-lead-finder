# PR Lead Finder

[![CI](https://github.com/Isaiasv45/pr-lead-finder/actions/workflows/ci.yml/badge.svg)](https://github.com/Isaiasv45/pr-lead-finder/actions/workflows/ci.yml)
![Node](https://img.shields.io/badge/node-%E2%89%A520-339933?logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

**A lead-generation pipeline for local web services.** It finds small businesses in Puerto Rico that have **no website**, ranks them by how reachable they are, and for each one generates a **personalized demo page**, a **phone-sized screenshot** and a **ready-to-send outreach message**, all tracked from a single dashboard.

One command takes you from "who should I contact?" to a working pitch for 30 businesses.

```
node buscar.mjs --pueblo Aguadilla --rubro barberia,comida --max 30 --fotos --abrir
```

> First real run (island-wide): **4,289 businesses scanned → 640 with no website but a phone or social page → 30 personalized demos + screenshots.**

<table>
  <tr>
    <td width="58%"><img src="docs/panel.png" alt="Lead dashboard"></td>
    <td><img src="docs/demo-barber.png" alt="Generated demo page" width="200"> <img src="docs/demo-barber-booking.png" alt="WhatsApp booking form" width="200"></td>
  </tr>
  <tr>
    <td align="center"><sub>Lead dashboard (sample data)</sub></td>
    <td align="center"><sub>Generated demo, mobile-first: booking goes straight to the owner's WhatsApp</sub></td>
  </tr>
</table>

## The problem

Many local businesses (barbershops, food trucks, nail salons, mechanics) run on WhatsApp and Facebook but have no page where customers can see prices or book. Selling them "a website" is hard: websites are commoditized, and generic pitches get ignored.

This tool flips the pitch: **show the owner their own page before asking for anything.** Every message references the business by name and comes with a screenshot of a demo already built for them.

## How it works

```
 OpenStreetMap (Overpass API)  ─┐
   or Google Places (optional) ─┼─► normalize ─► filter ─► score ─► round-robin ─► per lead:
                                │                                  by category      ├─ demos/<id>.html
                       24h file cache                                               ├─ fotos/<id>.png   (Playwright)
                                                                                    └─ outreach messages
                                                                     ─► leads.csv + panel.html (dashboard)
```

1. **Fetch.** Queries OpenStreetMap through the Overpass API (free, no key) for the chosen categories in one municipality or the whole island. If `GOOGLE_PLACES_API_KEY` is set, it uses Places API (New) Text Search instead, which also confirms the website field and adds ratings and review counts.
2. **Resilience.** Results are cached for 24 h. Requests have a timeout and fall back to a mirror server. If a municipality-boundary query fails, it falls back to the island-wide dataset filtered by address.
3. **Filter.** Drops chains (`brand` tags), closed places, anything with a website, and anything with no contact channel. Phones are normalized and validated as Puerto Rico numbers (787/939).
4. **Score.** Leads are ranked by reachability and data completeness: WhatsApp-able phone, active social page, opening hours, address, and (with Google) reviews and rating.
5. **Diversify.** The top N is picked round-robin across categories, so you don't get 30 restaurants.
6. **Generate.** A single HTML template is filled with each business's name, phone, real opening hours (parsed from OSM `opening_hours`) and a category-specific service list and theme. Every page carries a visible "sample proposal, not the official page" banner, and example prices and hours are labeled as such.
7. **Screenshot.** Playwright (driving the system's Microsoft Edge, so there's no browser download) renders each demo at phone size, ready to attach in a DM.
8. **Track.** `panel.html` is a self-contained dashboard with buttons for verify on Google Maps, open demo, copy each message, and open WhatsApp with the message prefilled. Each lead has a status (New → Contacted → Replied → Client) saved in `localStorage`.

## Generated demo pages

The template is a single dependency-free HTML file, configured by one `NEGOCIO` object:

- **Two modes:** appointments (pick service, day and time) or orders (+/− quantities with a live total). Both send a structured message to the owner's WhatsApp.
- **"Open now / Closed" badge** computed in Puerto Rico time (AST, UTC−4, no DST).
- Sticky mobile action bar (WhatsApp · Call · Directions), accessible labels, `prefers-reduced-motion`, and no horizontal overflow at 390 px.
- Inline SVG hero art per category, plus a monogram fallback.

See [`examples/`](examples) for two fictional businesses.

<p>
  <img src="docs/demo-food-truck.png" alt="Food truck demo" width="200">
  <img src="docs/demo-food-truck-booking.png" alt="Order builder" width="200">
</p>

## Run it

Requires Node.js 20+ and, for screenshots, Microsoft Edge (preinstalled on Windows).

```bash
npm install
node buscar.mjs --pueblo Mayagüez --max 30 --fotos --abrir
npm test
```

| Flag | Description |
|---|---|
| `--pueblo <name>` | Municipality (default: whole island) |
| `--rubro a,b` | `barberia`, `belleza`, `comida`, `taller`, `dentista` (default: all) |
| `--max <n>` | How many top leads get a demo (default 25) |
| `--fotos` | Render a phone screenshot of each demo |
| `--abrir` | Open the dashboard when done (Windows) |
| `--firma <name>` | Name used to sign messages |

On Windows you can also double-click **`Buscar clientes.bat`**. Output goes to `salida/<date>[-municipality]/`. A step-by-step user guide in Spanish is in [`LEEME.md`](LEEME.md).

**Optional, Google Places:** set `GOOGLE_PLACES_API_KEY` (restricted to Places API). Results are cached, so repeated runs don't re-bill.

## Project structure

```
buscar.mjs             CLI: fetch → filter → score → generate → screenshot → dashboard
lib.mjs                Pure helpers (phone parsing, opening-hours parser, scoring, round-robin)
plantilla.html         Demo page template
panel-plantilla.html   Dashboard template
test/                  node:test unit tests (run in CI on Node 20, 22, 24)
examples/              Demo pages for fictional businesses
```

## Responsible use

This is built for **manual, one-to-one outreach** to businesses, not mass messaging.

- It only uses contact details that businesses publish themselves (OpenStreetMap / Google listings).
- It never sends anything. A person reviews every lead, verifies it on Google Maps, and sends each message by hand. The dashboard suggests a cap of 15–20 contacts per week.
- The message flow asks for permission first, and includes a polite "no thanks, I won't write again" reply.
- Demo pages are clearly labeled as unofficial samples and are meant to be shown only to that business owner. **Don't publish them** without the owner's consent.
- Generated output (`salida/`) contains real business data and is git-ignored.

## Tech

Node.js (ES modules, native `fetch`, `AbortSignal.timeout`) · Overpass API / OpenStreetMap · Google Places API (New) · Playwright · vanilla HTML/CSS/JS · `node:test` · GitHub Actions

## License

[MIT](LICENSE) © Isaias Velazquez. Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
