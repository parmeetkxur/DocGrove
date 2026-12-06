# DocGrove

A pixel-art document toolkit starting with **real PyMuPDF-powered PDF compression**, built with **Next.js (App Router)**, **Express**, **TypeScript**, and **PyMuPDF**.

- **Live App (Vercel):** https://docgrove-pi.vercel.app/
- **Live API Health (Render):** https://docgrove.onrender.com/api/health

---

## Features

- **Real PyMuPDF Compression (`pymupdf`):** Three compression strategies preserving searchable text, fonts, hyperlinks, annotations, vector graphics, and page dimensions:
  - `low` → **Lossless** (`garbage=4`, `clean=True`, `deflate`, `use_objstms=True`; zero image recompression or downsampling)
  - `recommended` → **Balanced** (`rewrite_images(dpi_threshold=200, dpi_target=175, quality=87)` + structural optimization)
  - `high` → **Aggressive** (`rewrite_images(dpi_threshold=120, dpi_target=110, quality=70)` + structural optimization)
- **Live Upload Progress & Cold-Start Handling:** Uses `XMLHttpRequest` (`xhr.upload.onprogress`) for real upload percentages, transitions to PyMuPDF processing state, warms up the Render free-tier backend on page load, and surfaces a wakeup notice if a request takes >4s.
- **Honest Results & Before/After Comparison:** Reads `X-Original-Size` and `X-Compressed-Size` response headers, visualizes before/after file sizes with pixel paper stacks, and—if PyMuPDF cannot shrink an already-optimized PDF—says so honestly and offers downloading the original file instead.
- **The Pixel Grove UI:** Custom pixel-art SVG illustrations, `Pixelify Sans` + `Space Mono` typography, `3px` ink borders, hard offset shadows, interactive `Sprout Next` roadmap voting, and `prefers-reduced-motion` support.

---

## Architecture

```mermaid
flowchart LR
    A["Browser (Next.js 16 / React 19)<br/>Dropzone + XHR Progress"] -->|"POST /api/compress<br/>multipart/form-data"| B["Express API (Render)<br/>helmet + cors + rate-limit"]
    B --> C["Multer Disk Storage<br/>UUID.pdf · 50 MB max<br/>.pdf + application/pdf"]
    C --> D["Magic-Byte Check<br/>(%PDF- header)"]
    D --> E["PyMuPDF Worker (Python)<br/>lossless / rewrite_images · timeout · concurrency cap"]
    E -->|"200 application/pdf<br/>X-Original-Size / X-Compressed-Size"| A
    E -->|"stream close / error / abort"| F["Temp File Cleanup<br/>safeUnlink(uploads/*)"]
```

---

## Security & Reliability

- **Defense-in-Depth File Validation:** Validates `.pdf` extension, `application/pdf` MIME type, non-zero file size, and actual `%PDF-` magic bytes on disk before invoking PyMuPDF.
- **Safe Subprocess Execution:** Calls `spawn(env.pythonBinary, [script, inputPath, outputPath, level])` with an argument array (no shell interpolation), a 60s timeout (`COMPRESSION_TIMEOUT_MS`), and a concurrency cap (`MAX_CONCURRENT_JOBS=2`).
- **Client-Disconnect & Leak Prevention:** Saves uploads with `crypto.randomUUID()` filenames to prevent path traversal, aborts the worker (`SIGKILL`) if the client disconnects mid-request, unlinks input/output temp files on stream `close`/`error`/exceptions, and sweeps stale files in `backend/uploads/` on server startup.
- **HTTP Hardening:** `helmet()`, strict `CORS_ORIGIN` matching with `exposedHeaders: ['X-Original-Size', 'X-Compressed-Size']`, `trust proxy` enabled for accurate IP rate-limiting (`20` requests / `15 min` on `/api/compress`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, React Dropzone |
| **Backend** | Node.js (>=22), Express 4, TypeScript, Multer, Helmet, CORS, `express-rate-limit` |
| **PDF Engine** | Python 3 + PyMuPDF (`pymupdf>=1.24.0`) |
| **Testing** | Node.js built-in test runner (`node --import tsx --test`) |
| **Hosting** | Vercel (`frontend/`) + Render (`backend/` via `render.yaml`) |

---

## Project Structure

```text
DocGrove/
├── frontend/                   # Next.js App Router application
│   ├── .env.example            # NEXT_PUBLIC_API_URL, feedback vars
│   └── src/
│       ├── app/                # layout, global styles, landing page
│       ├── components/         # PdfPressPanel, PixelArt SVGs, layout sections, UI Button
│       ├── hooks/              # useCompressPdf (XHR state, abort, cold-start warmup)
│       └── lib/                # compress-api (XHR client), format/validation helpers
├── backend/                    # Express + PyMuPDF API
│   ├── .env.example            # PORT, CORS_ORIGIN, PYTHON_BINARY, limits
│   ├── requirements.txt        # pymupdf>=1.24.0
│   ├── scripts/
│   │   └── compress_pdf.py     # PyMuPDF lossless / balanced / aggressive worker
│   ├── src/
│   │   ├── app.ts              # Express app factory (used by server & tests)
│   │   ├── server.ts           # Startup sweep + HTTP listener
│   │   ├── config/             # Environment parsing, Python venv resolution & CORS
│   │   ├── routes/             # /api/health (with PyMuPDF probe) & /api/compress
│   │   ├── controllers/        # Upload validation, streaming & cleanup lifecycle
│   │   ├── middleware/         # Multer upload, rate limiter, centralized error handler
│   │   ├── services/           # PyMuPDF spawn wrapper & concurrency guard
│   │   └── utils/              # AppError, magic-byte check, temp file cleanup
│   └── tests/                  # Integration tests (text, image, scanned, mixed, large, security)
└── render.yaml                 # Render Blueprint for backend/
```

---

## Local Development

### Prerequisites
- **Node.js** `>= 22`
- **Python** `>= 3.10`

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
python -m venv .venv
# Windows: .venv\Scripts\pip install -r requirements.txt
# macOS/Linux: .venv/bin/pip install -r requirements.txt
npm run dev        # Starts Express API on http://localhost:4000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev        # Starts Next.js app on http://localhost:3000
```

### 3. Running Tests & Checks
```bash
# Backend typecheck, build, and 14-case integration suite
cd backend
npm run typecheck
npm run build
npm test

# Frontend lint and typecheck
cd frontend
npm run lint
npx tsc --noEmit
```
