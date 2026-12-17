# DocGrove

A pixel-art document toolkit powered by **Next.js (App Router)**, **Express**, **TypeScript**, **PyMuPDF**, and **Ghostscript** — featuring 8 ephemeral document tools, an animated day/night pixel grove scene, and automatic temporary file deletion.

- **Live App (Vercel):** https://docgrove-pi.vercel.app/
- **Live API Health (Render):** https://docgrove.onrender.com/api/health

---

## Tools & Features

All 8 tools in **The Grove** are live and share a unified dropzone, live `XMLHttpRequest` upload progress, automatic Render cold-start wake/retry, and receipt-style result cards:

| Tool | Endpoint | Engine / Behavior |
| --- | --- | --- |
| **Compress PDF** | `POST /api/compress` | Hybrid **PyMuPDF + Ghostscript** pipeline: `low` (lossless PyMuPDF structural cleanup), `recommended` (Ghostscript `/ebook`, 150 DPI), `high` (Ghostscript `/screen`, 72 DPI) + strict size-guard returning the smallest output (or original if already optimal). |
| **PDF to Word** | `POST /api/pdf-to-word` | Converts `.pdf` into editable `.docx` via `pdf2docx`. |
| **Word to PDF** | `POST /api/word-to-pdf` | Converts `.docx` into `.pdf` via LibreOffice (when installed) or `python-docx` + `pymupdf.Story` with JPEG image downscaling and Ghostscript `/ebook` compaction. |
| **Merge** | `POST /api/merge` | Combines 2–20 PDFs in user-defined order (with Up/Down/Remove queue controls). |
| **Split** | `POST /api/split` | Splits every page into a `.zip` of single-page PDFs (`all` mode) or extracts custom ranges such as `1-3, 5, 8-10` into a single `.pdf` (`range` mode). |
| **PDF to JPG** | `POST /api/pdf-to-jpg` | Renders every PDF page at 150 DPI JPEG and packages them into a `.zip` archive. |
| **Img to PDF** | `POST /api/img-to-pdf` | Converts 1–20 ordered images (`JPG`, `PNG`, `WebP`, `GIF`, `BMP`, `TIFF`, `SVG`, `PNM/PGM/PPM`) into a multi-page PDF. |
| **Strip Metadata** | `POST /api/strip-metadata` | Clears document info (`set_metadata({})`) and XMP XML metadata while preserving all PDF pages. |

### Pixel Grove UI & Day/Night Scene
- **Automatic Time-of-Day Theme:** Opens in the daytime mint grove (`6:00 AM – 6:59 PM` local time) or the night forest scene (`7:00 PM – 5:59 AM` local time) with zero hydration mismatch (`useSyncExternalStore` + pre-paint inline init). Manual Sun/Moon toggles persist only for the current visit via `sessionStorage`.
- **Animated Day-to-Night Transition:** Daytime clouds drift outward and birds fly up as stars, glowing pixel fireflies, and flanking amber-halo pixel lanterns appear beside the press crate (with subtle warm amber edge highlights on the crate).
- **Theme-Aware Card Micro-Interactions:** Hovering the Privacy & Safety cards triggers sequential pixel birds emerging from behind the top-left icon badge in Light Mode, or glowing pixel fireflies in Dark Mode, respecting `@media (prefers-reduced-motion: reduce)`.
- **Cold-Start Wake & Retry:** [`uploadWithWakeRetry`](frontend/src/lib/api-client.ts) automatically polls `/api/health` on transient `502`/`503`/`504` or network errors when Render's free tier is waking up and retries the upload transparently.

---

## Architecture

```mermaid
flowchart LR
    A["Browser (Next.js 16 / React 19)<br/>Dropzone + XHR Progress + Wake Retry"] -->|"POST /api/*<br/>multipart/form-data"| B["Express API (Render)<br/>helmet + cors + rate-limit"]
    B --> C["Multer Disk Storage<br/>UUID temp files · 25 MB max"]
    C --> D["Extension, MIME & Magic-Byte Checks<br/>(%PDF- / PK ZIP / image/*)"]
    D --> E["Python / Ghostscript Workers<br/>PyMuPDF · Ghostscript · pdf2docx · python-docx"]
    E -->|"200 PDF / DOCX / ZIP<br/>X-Original-Size · X-Converted-Size · X-Page-Count"| A
    E -->|"stream close / error / abort"| F["Temp File Cleanup<br/>safeUnlink(uploads/*)"]
```

---

## Security & Reliability

- **Defense-in-Depth File Validation:** Enforces a `25 MB` per-file cap, non-zero file size checks, extension & MIME allowlists, and disk magic-byte verification (`%PDF-` for PDFs, `PK` ZIP header for `.docx`) before invoking workers.
- **Safe Subprocess Execution:** Spawns Python workers with argument arrays (`windowsHide: true`, no shell interpolation), a `180s` timeout (`COMPRESSION_TIMEOUT_MS`, `60s` Ghostscript subprocess cap), and a concurrency cap (`MAX_CONCURRENT_JOBS=2`).
- **Zero-Retention Cleanup:** Uses `crypto.randomUUID()` filenames in `backend/uploads/`, kills active workers (`SIGKILL`) on client disconnect, unlinks all input/output temp files on stream close/error, and sweeps stale files on startup.
- **HTTP Hardening:** `helmet()`, strict `CORS_ORIGIN` matching with exposed metadata headers (`X-Original-Size`, `X-Compressed-Size`, `X-Compression-Engine`, `X-Already-Optimized`, `X-Converted-Size`, `X-Page-Count`), `trust proxy` enabled, and rate limiting (`20` requests / `15 min`). Both `GET /` and `GET /api/health` return `200 OK` for uptime cron monitors.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, React Dropzone |
| **Backend** | Node.js (>=22), Express 4, TypeScript, Multer, Helmet, CORS, `express-rate-limit` |
| **Document Engines** | Python 3, PyMuPDF (`pymupdf>=1.24.0`), Ghostscript (`gs` / `gswin64c`), `pdf2docx>=0.5.13`, `python-docx>=1.2.0` |
| **Testing** | Node.js built-in test runner (`node --import tsx --test --test-concurrency=1`) |
| **Hosting** | Vercel (`frontend/`) + Render (`backend/` via `render.yaml`) |

---

## Project Structure

```text
DocGrove/
├── frontend/                       # Next.js App Router application
│   ├── public/favicon.ico          # 32x32 pixel-art pine-in-document favicon
│   ├── .env.example                # NEXT_PUBLIC_API_URL, feedback endpoint/email vars
│   └── src/
│       ├── app/                    # layout (time-of-day theme init), icon.svg, globals.css, page.tsx
│       ├── components/             # PdfPressPanel, GroveToolsSection, TrustSection, Navbar, Footer, ThemeProvider, PixelArt
│       ├── hooks/                  # useCompressPdf, usePdfToWord, useWordToPdf, useMergePdf, useSplitPdf, usePdfToJpg, useImgToPdf, useStripMetadata
│       └── lib/                    # api-client (wake/retry), per-tool XHR clients, format & file validators (25 MB cap)
├── backend/                        # Express + Python/Ghostscript API
│   ├── .env.example                # PORT, CORS_ORIGIN, PYTHON_BINARY, MAX_FILE_SIZE_MB, timeouts
│   ├── requirements.txt            # pymupdf, pdf2docx, python-docx
│   ├── scripts/                    # compress_pdf.py, pdf_to_word.py, word_to_pdf.py, merge_pdfs.py, split_pdf.py, pdf_to_jpg.py, img_to_pdf.py, strip_metadata.py
│   ├── src/
│   │   ├── app.ts                  # Express app factory (used by server & tests)
│   │   ├── server.ts               # Startup upload sweep + HTTP listener
│   │   ├── config/                 # Env parsing, Python venv/pydeps resolution & CORS
│   │   ├── routes/                 # /api/health & all 8 tool routes
│   │   ├── controllers/            # Upload validation, streaming & temp cleanup
│   │   ├── middleware/             # Multer upload configs, rate limiter, centralized error handler
│   │   ├── services/               # Worker spawn wrappers & concurrency guards
│   │   └── utils/                  # AppError, magic-byte checks, temp file cleanup
│   └── tests/                      # 40 integration tests across 8 suites
└── render.yaml                     # Render Blueprint for backend/
```

---

## Local Development

### Prerequisites
- **Node.js** `>= 22`
- **Python** `>= 3.10`
- **Ghostscript** (`gs` on Linux/macOS, `gswin64c` on Windows) for lossy PDF compression & Word-to-PDF compaction (optional; falls back cleanly to PyMuPDF if absent)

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
# Backend typecheck, build, and 40-test integration suite (8 suites)
cd backend
npm run typecheck
npm run build
npm test

# Frontend lint and typecheck
cd frontend
npm run lint
npx tsc --noEmit
```
