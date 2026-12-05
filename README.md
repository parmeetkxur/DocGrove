# DocGrove

A pixel-art document toolkit starting with **real Ghostscript-powered PDF compression**, built with **Next.js (App Router)**, **Express**, **TypeScript**, and **Ghostscript**.

- **Live App (Vercel):** https://docgrove-pi.vercel.app/
- **Live API Health (Render):** https://docgrove.onrender.com/api/health

---

## Features

- **Real Ghostscript Compression:** Three compression presets mapped directly to Ghostscript `pdfwrite` profiles:
  - `low` → `/prepress` (best quality)
  - `recommended` → `/ebook` (balanced)
  - `high` → `/screen` (smallest file)
- **Live Upload Progress & Cold-Start Handling:** Uses `XMLHttpRequest` (`xhr.upload.onprogress`) for real upload percentages, transitions to Ghostscript processing state, warms up the Render free-tier backend on page load, and surfaces a wakeup notice if a request takes >4s.
- **Honest Results & Before/After Comparison:** Reads `X-Original-Size` and `X-Compressed-Size` response headers, visualizes before/after file sizes with pixel paper stacks, and—if Ghostscript cannot shrink an already-optimized PDF—says so honestly and offers downloading the original file instead.
- **The Pixel Grove UI:** Custom pixel-art SVG illustrations, `Pixelify Sans` + `Space Mono` typography, `3px` ink borders, hard offset shadows, and `prefers-reduced-motion` support.

---

## Architecture

```mermaid
flowchart LR
    A["Browser (Next.js 16 / React 19)<br/>Dropzone + XHR Progress"] -->|"POST /api/compress<br/>multipart/form-data"| B["Express API (Render)<br/>helmet + cors + rate-limit"]
    B --> C["Multer Disk Storage<br/>UUID.pdf · 50 MB max<br/>.pdf + application/pdf"]
    C --> D["Magic-Byte Check<br/>(%PDF- header)"]
    D --> E["Ghostscript (gs -dSAFER)<br/>spawn arg array · timeout · concurrency cap"]
    E -->|"200 application/pdf<br/>X-Original-Size / X-Compressed-Size"| A
    E -->|"stream close / error / abort"| F["Temp File Cleanup<br/>safeUnlink(uploads/*)"]
```

### Why Split Deployment (Vercel + Render)?
Serverless platforms like Vercel have tight payload/execution limits and do not ship native binaries like Ghostscript (`gs`). Hosting the Next.js frontend on **Vercel** and the Express API on **Render's native Node runtime** (which includes `GPL Ghostscript 10.00.0`) lets the backend stream up to 50 MB PDFs through `gs` cleanly without buffering entire files in memory.

---

## Security & Reliability

- **Defense-in-Depth File Validation:** Validates `.pdf` extension, `application/pdf` MIME type, non-zero file size, and actual `%PDF-` magic bytes on disk before invoking Ghostscript.
- **Safe Subprocess Execution:** Calls `spawn(env.gsBinary, args)` with an argument array (no shell interpolation), `-dSAFER` sandbox mode, a 60s timeout (`GS_TIMEOUT_MS`), and a concurrency cap (`MAX_CONCURRENT_JOBS=2`).
- **Client-Disconnect & Leak Prevention:** Saves uploads with `crypto.randomUUID()` filenames to prevent path traversal, aborts Ghostscript (`SIGKILL`) if the client disconnects mid-request, unlinks input/output temp files on stream `close`/`error`/exceptions, and sweeps stale files in `backend/uploads/` on server startup.
- **HTTP Hardening:** `helmet()`, strict `CORS_ORIGIN` matching with `exposedHeaders: ['X-Original-Size', 'X-Compressed-Size']`, `trust proxy` enabled for accurate IP rate-limiting (`20` requests / `15 min` on `/api/compress`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16.5 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, React Dropzone |
| **Backend** | Node.js (>=22), Express 4, TypeScript, Multer, Helmet, CORS, `express-rate-limit` |
| **PDF Engine** | Ghostscript (`gswin64c` on Windows, `gs` on Linux) |
| **Testing** | Node.js built-in test runner (`node --import tsx --test`) |
| **Hosting** | Vercel (`frontend/`) + Render (`backend/` via `render.yaml`) |

---

## Project Structure

```text
DocGrove/
├── frontend/                   # Next.js App Router application
│   ├── .env.example            # NEXT_PUBLIC_API_URL
│   └── src/
│       ├── app/                # layout, global styles, landing page
│       ├── components/         # PdfPressPanel, PixelArt SVGs, layout sections, UI Button
│       ├── hooks/              # useCompressPdf (XHR state, abort, cold-start warmup)
│       └── lib/                # compress-api (XHR client), format/validation helpers
├── backend/                    # Express + Ghostscript API
│   ├── .env.example            # PORT, CORS_ORIGIN, GS_BINARY, limits
│   ├── src/
│   │   ├── app.ts              # Express app factory (used by server & tests)
│   │   ├── server.ts           # Startup sweep + HTTP listener
│   │   ├── config/             # Environment parsing & CORS normalization
│   │   ├── routes/             # /api/health (with gs probe) & /api/compress
│   │   ├── controllers/        # Upload validation, streaming & cleanup lifecycle
│   │   ├── middleware/         # Multer upload, rate limiter, centralized error handler
│   │   ├── services/           # Ghostscript spawn wrapper & concurrency guard
│   │   └── utils/              # AppError, magic-byte check, temp file cleanup
│   └── tests/                  # Integration tests (validation, 413, cleanup, gs)
└── render.yaml                 # Render Blueprint for backend/
```

---

## Local Development

### Prerequisites
- **Node.js** `>= 22`
- **Ghostscript** (`gswin64c` on Windows or `gs` on macOS/Linux) installed and on `PATH`

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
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
# Backend typecheck, build, and integration tests
cd backend
npm run typecheck
npm run build
npm test

# Frontend lint and typecheck
cd frontend
npm run lint
npx tsc --noEmit
```

---

## Roadmap
- Additional Pixel Grove document utilities (PDF merge, split, and image-to-PDF) in future releases.
