# PersonalPage

This repository hosts **Gabriel F. Ushijima’s** personal website and an interactive **Touring Polygons Problem (TPP)** visualizer. Everything is static front-end code you can open locally or deploy as static files.

## Personal site (`index.html`)

A single static page — plain **HTML**, **CSS** and a little **JavaScript**, no framework or build step.

- **Hero (Fig. 1):** a live Touring Polygons instance in SVG. `js/hero.js` imports `tppSolveConvex` from `Visualizer/js/tpp.js`, so the path is computed in the browser by the same solver as the visualizer. Visitors can drag `s`/`t` or generate a new instance.
- **Research:** plain-language explanation, the USP campus tour from the SIICUSP 34 presentation (inlined SVG, themed by CSS), benchmark table against Fekete et al. (SoCG 2026), solver architecture and milestones.
- **Projects, teaching, about, contact**, plus CV PDFs in `cv/`.
- Light/dark theme follows the system, with a manual toggle; typography is **IBM Plex Sans** and **IBM Plex Mono**.

Styles live in `css/site.css`; page behaviour in `js/site.js` and `js/hero.js`. Asset URLs carry a `?v=` query for cache busting — bump it when CSS/JS change.

## TPP Visualizer (`Visualizer/`)

The **`Visualizer`** folder is a self-contained web app titled **TPP Visualizer**. It lets you draw a sequence of polygons on a canvas and explore shortest visiting paths for the Touring Polygons Problem—aligned with the research described on the main site.

Implementation notes:

- **`Visualizer/index.html`** is the entry point; scripts live under **`Visualizer/js/`** (canvas logic, TPP helpers, drawing storage, settings, etc.).
- Uses **Tailwind** (CDN), **polygon-clipping** for geometric operations, and browser APIs for persisting drawings (local library, save/rename/duplicate flows).

From the personal page, the **Touring Polygons — Interactive Visualizer** project links to `Visualizer/index.html` as the demo.

## Running locally

Serve the repo root with any static file server, e.g. `python3 -m http.server`. ES modules don't load from `file://`, so opening `index.html` directly shows Fig. 1 without its solved path.
