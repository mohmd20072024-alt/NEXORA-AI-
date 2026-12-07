# NEXORA AI

A complete frontend-only AI tools discovery, comparison, and evaluation platform.

## Run locally

Because the project loads local JSON with `fetch`, serve it through a local static server:

```powershell
cd "C:\Users\VICTUS\Documents\vs code\NEXORA-AI"
python -m http.server 4173
```

Then open `http://localhost:4173`.

No Node.js, backend, database, framework, or API key is required.

## Structure

- `data/`: tool, category, and translation JSON
- `js/app.js`: shared rendering and interactions
- `css/main.css`: complete visual system
- `tools/tool.html`: reusable AI tool profile
- Top-level HTML: main pages
