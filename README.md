# GridCraft Studio

A campaign banner and social media post studio that generates **3 to 6 visually consistent, editable layered SVG posts** from a single product brief, 4-color brand palette, and style preset.

Built for Instagram grids, Facebook campaigns, and product drops, GridCraft Studio lets you click directly on any headline, kicker, badge, or CTA inside a post to edit text live, hide/reorder/restyle individual SVG `<g>` layers, composite transparent product and object PNGs with a blurred backdrop halo, import brand guideline documents, and export clean `.svg` or high-resolution `.png` files.

---

## Key Features

- **Consistent Multi-Post Grids (3–6 Posts)** — Generate 3, 4, 5, or 6 cohesive campaign cards in **4:5**, **1:1**, or **16:9** aspect ratios with alternating surface polarities (`brand`, `light`, `dark`) and unified typography.
- **Editable Layered SVG Engine** — Every post is composed from 8 semantic SVG `<g>` layers (`bg-canvas`, `backdrop-blur`, `brand-header`, `product-subject`, `object-overlay`, `headline-group`, `accent-badges`, `footer-bar`). Hide, toggle, reorder z-index, override per-layer colors, and hover rows in the inspector to isolate layers on the canvas.
- **Click-to-Edit Live SVG Copy** — Click any text element directly on a post card to edit headlines, kickers, multi-line wrapped subcopy, badges, handles, or CTAs in real time (`Enter` to commit, `Escape` to revert).
- **4-Color Brand Palette + Contrast Guard** — Lock campaigns to a strict maximum of 4 brand colors (`Primary`, `Accent`, `Canvas`, `Ink`) with curated quick palettes and automatic WCAG-aware foreground/CTA contrast calculation.
- **6 Campaign Design Presets & Randomizer** — Switch between *Tekvora Tech Drop*, *Sendam Bold Utility*, *SMer Editorial Carousel*, *Ajopro Violet Frame*, *Teegar Gadget Promo*, and *Cobalt Contrast Studio*, or click **Randomize Consistent Set** to explore fresh style/layout/palette pairings while preserving campaign unity.
- **Product & Object PNG Compositing** — Attach transparent product cutouts (with an optional adjustable Gaussian blurred backdrop halo and scale controls) plus floating object PNGs, or fall back to built-in vector device mockups.
- **Brand Document Import** — Upload `.txt`, `.md`, `.json`, `.css`, or `.svg` brand files (or paste guidelines) to extract up to 4 hex colors, font families, brand metadata, and sample headlines automatically.
- **Optional AI Copywriting & Smart Extraction** — When `GEMINI_API_KEY` is configured on the Express backend, generate tailored multi-post campaign copy or smart-extract brand tokens from unstructured docs.
- **Light & Dark Workspace Modes + Undo/Redo** — Switch between Light and Dark studio themes (persisted in `localStorage`) and step through edits with Undo/Redo (`Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z`).
- **One-Click SVG & PNG Export** — Export individual cards as sanitized `.svg` or rasterized `.png`, or batch-export all active campaign posts at once.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, DOMPurify
- **Backend:** Node.js, Express, `@google/genai` (server-side proxy routes)
- **Testing:** Node built-in test runner (`node:test`) via `tsx`

---

## Getting Started

### Prerequisites

- Node.js 20+
- npm (or bun)

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` if you want to enable optional server-side AI copywriting and smart brand document analysis:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
```

> All core campaign generation, SVG layer editing, PNG compositing, brand token parsing, and SVG/PNG exports work completely locally without an API key.

### Development

Start the Express + Vite middleware dev server on port `3000`:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run development server (`tsx server.ts`) on port 3000 |
| `npm run build` | Build production frontend bundle into `dist/` |
| `npm run start` | Serve production build via Express (`node server.ts`) |
| `npm run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npx tsx --test src/utils/campaign.test.ts` | Run unit tests for SVG rendering, text wrapping, palettes, and brand parsing |

---

## Project Structure

```text
├── server.ts                  # Express server, Vite dev middleware & optional /api/* Gemini routes
├── index.html                 # App entry & typography imports (Bricolage Grotesque, Plus Jakarta Sans, JetBrains Mono)
├── src/
│   ├── App.tsx                # Studio workspace shell, theme toggle, Undo/Redo stack & deferred rendering
│   ├── index.css              # Tailwind v4 setup, Light/Dark artboard patterns & SVG layer highlight rules
│   ├── types/
│   │   └── campaign.ts        # Domain types for brand config, posts, layers, assets & parsed docs
│   ├── components/
│   │   ├── TopBar.tsx         # 3-zone header navigation & batch SVG export trigger
│   │   ├── BrandSidebar.tsx   # Campaign brief, 4-color palette, style presets, brand import & PNG assets
│   │   ├── SvgPostCard.tsx    # Memoized SVG post card with live inline editing & SVG/PNG export
│   │   └── LayerInspector.tsx # Post copy editor, polarity/layout controls & z-ordered SVG layer stack
│   └── utils/
│       ├── svgEngine.ts       # Deterministic layered SVG renderer, word wrapping & campaign randomizer
│       ├── brandParser.ts     # Regex/token parser for brand docs + WCAG luminance & contrast helpers
│       ├── presets.ts         # 6 design style presets, curated 4-color palettes & default campaign posts
│       ├── builtinPngs.ts     # Starter transparent product & object PNG generator
│       ├── exportHelpers.ts   # DOMPurify SVG sanitization & SVG/PNG download helpers
│       └── campaign.test.ts   # Unit test suite for core engine utilities
└── .env.example               # Environment variable template
```

---

## API Endpoints

- `GET /api/health` — Returns `{ ok: true, hasGeminiKey: boolean }`
- `POST /api/campaign/copy` — Generates structured multi-post copy (`kicker`, `headlineLine1`, `headlineLine2`, `accentWord`, `subcopy`, `badges`)
- `POST /api/brand/analyze` — Extracts brand metadata, up to 4 hex colors, font families, and sample headlines from raw brand document text
