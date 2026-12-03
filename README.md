# 🔍 ClauseLens — The Predatory Clause Translator

> **Point your camera or drop any contract. We highlight the sneaky traps in plain English and draft the email to push back.**

Built for **Reinvent Hackathon** using **React + Vite + Tailwind CSS**, a standalone **Node.js backend**, and **Google Gemini 2.5 Flash** (`gemini-2.5-flash`) multimodal spatial OCR (`box_2d`)—with **zero AWS dependencies**.

---

## 📋 Project Details

Nobody reads 15-page Terms of Service, gym contracts, apartment leases, or medical consent forms because they are deliberately written in dense legalese. **FinePrint BS-Detector** turns legal fine print into a plain-English visual scanner:

- **Live Camera AR (`getUserMedia`)**: Hold any printed contract, receipt, or terms page up to your webcam (with optional **Auto-Check** every 4.5s).
- **Multi-Source Input**: Supports **Drag-and-Drop / Image Upload**, **Paste Text** (rendered onto a crisp document sheet for spatial OCR), and **4 Built-in Example Contracts** (*Software Terms*, *Gym Membership*, *Medical Consent*, *Apartment Lease*).
- **Spatial Bounding Boxes (`box_2d`)**: Draws glowing **red** (`Big Trap`) and **amber** (`Watch Out`) highlights directly over dangerous paragraphs, aligned to `[ymin, xmin, ymax, xmax]` normalized `0–1000` coordinates.
- **3-Second Verdict Banner**: Displays an instant decision (*"Don't sign this yet"*, *"Read these catches first"*, or *"Looks mostly fair"*), a `0–100` Risk Score, and a 1-click **✉️ Say No** button.
- **Plain-English Trap Cards**: Each card leads with a 1-sentence explanation, financial sting, **Quick fix**, and collapsible fine-print quote so busy users aren't overwhelmed.
- **Read Aloud (Play / Pause / Stop)**: Reads detected traps out loud via the browser Web Speech API with **Play**, **Pause/Resume**, and **Stop** controls.
- **Light & Dark Themes**: Instant `☀️ Light` / `🌙 Dark` toggle powered solely by `:root` and `.dark` CSS variables mapped into Tailwind CSS v4, with a synchronized `240ms` `.theme-transitioning` wave so all surfaces, borders, and text shift together.
- **React Bits UI Components**: Uses `LatticeLoader` (progress + stopwatch), `SpotlightCard` (cursor-following radial spotlight on trap cards), and `ShinyText` (header subtitle sweep) in JavaScript + Tailwind CSS.
- **Sticky Scrollable Trap Feed**: Desktop split view keeps the trap panel sticky and internally scrollable so neither column leaves dead space.
- **SHA-256 Browser Cache & Deterministic Scoring**: Hashes uploaded photos, pasted text, and frames with Web Crypto `SHA-256` (`docCache.js`) so unchanged documents recover instantly from `localStorage` without hitting `/api/gemini`. Fresh Gemini calls use `temperature: 0`, `seed: 42`, a strict severity rubric, and `normalizeAnalysisDeterministically()` so identical clauses always produce the exact same Risk Score, verdict, and top-to-bottom order.
- **Automatic Own-Key Fallback**: If the backend or Gemini model is busy (`429`/`502`/`503`) or unreachable, the `⚙️ API Key` drawer opens automatically and user-provided keys bypass the proxy to call Gemini directly.
- **LatticeLoader (`React Bits`)**: Displays a live animated 3x3 lattice progress indicator with stopwatch (`Checking document` / `Writing email` -> `Checked in X.Xs` / `Failed after X.Xs`) whenever waiting on Gemini or slow networks.
- **Custom `samples/` One-Time Hardcoding**: Drop any contract image (`.png`, `.jpg`, `.jpeg`, `.webp`) or `.txt` contract into `samples/` to show it in the dropdown; `.txt` files render onto a document sheet, and the very first scan calls Gemini once and permanently hardcodes the response into `frontend/src/data/sampleResponses.json`.
- **Actionable Counter-Moves**:
  - **✉️ Help Me Say No**: Drafts a ready-to-send opt-out or contract redline email (powered by `gemini-2.5-flash` or demo templates).
  - **💾 Save Image**: Exports `bs-detector-annotated.png` with highlighted boxes baked onto the document.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, accessible shadcn-style UI primitives, and React Bits (`GlareHover`, `CountUp`, `SpotlightCard`, `LatticeLoader`, `ShinyText`)
- **Backend:** Standalone Node.js HTTP proxy (`gemini-2.5-flash`) with `.env` key management and custom `samples/` one-time hardcoding
- **Browser APIs:** `getUserMedia` (Live Camera AR), Canvas 2D (`box_2d` spatial overlay & export), Web Crypto (`SHA-256` caching), Web Speech API (Read Aloud)
- **Zero AWS Dependencies**

---

## 👥 Contributors

- **Ujjwal** ([@ujjwalaggarwa1](https://github.com/ujjwalaggarwa1))
- **Ishita**
- **Sukhdeep**

---

## 📁 Directory Structure

```text
reinvent-hackathon/
├── backend/
│   ├── package.json              # Backend service manifest
│   └── server.mjs                # Standalone Node HTTP server (.env loader + /api/gemini proxy on :8001)
├── frontend/
│   ├── public/
│   │   └── favicon.svg           # ClauseLens SVG favicon
│   ├── index.html                # React entry HTML
│   ├── components.json           # shadcn/ui & @react-bits MCP registry config
│   ├── package.json              # React 19, Vite 6, Tailwind CSS v4
│   ├── vite.config.mjs           # Vite dev/preview server (:8000) proxying /api -> :8001
│   └── src/
│       ├── main.jsx              # React root mount
│       ├── App.jsx               # Main state, camera, Read Aloud, theme & scan orchestration
│       ├── styles.css            # Tailwind v4 + :root (Light) & .dark (Dark) CSS variables
│       ├── lib/
│       │   └── utils.js          # Classname merge helper (cn)
│       ├── components/
│       │   ├── ui/               # Accessible shadcn-style primitives (Button, Badge, Alert, Dialog)
│       │   ├── Icons.jsx         # Uniform-stroke SVG icon system
│       │   ├── TopBar.jsx        # Header, status pill, Light/Dark toggle, collapsible API Key drawer
│       │   ├── DocumentStage.jsx # Camera/Upload/Paste/Examples toolbar, Read Aloud controls, AR canvas
│       │   ├── ResultsPanel.jsx  # Risk Score (CountUp), GlareHover verdict banner, interactive trap cards
│       │   ├── Modals.jsx        # PasteTextModal & FightBackModal (with LatticeLoader)
│       │   ├── GlareHover.jsx    # React Bits optical glare hover container (@react-bits)
│       │   ├── CountUp.jsx       # React Bits animated risk score counter (@react-bits)
│       │   ├── LatticeLoader.jsx # Animated React Bits lattice status & stopwatch loader
│       │   ├── SpotlightCard.jsx # React Bits cursor-tracking spotlight trap cards
│       │   └── ShinyText.jsx     # React Bits metallic text sweep component
│       ├── data/
│       │   └── sampleResponses.json # Permanently hardcoded responses for custom samples/ images
│       └── utils/
│           ├── samples.js        # 4 sample contracts + text-to-document canvas renderer
│           ├── geminiClient.js   # /api/config, /api/gemini vision scan, direct fallback & email drafting
│           ├── docCache.js       # SHA-256 document hashing & localStorage response recovery
│           └── canvasOverlay.js  # Aspect-ratio-aware box_2d mapping & canvas hit-testing
├── samples/
│   └── README.md                 # Drop custom sample contract images here (scanned once, then hardcoded)
├── scripts/
│   └── git-sync.ps1              # Helper script for micro-commit & push on dev (protects main & .env)
├── tests/
│   └── verify.mjs                # Automated suite (structure, themes, samples, .env parser, backend API)
├── .env.example                  # Template for GEMINI_API_KEY, PORT, and BACKEND_PORT
├── .gitignore                    # Protects .env*, node_modules/, dist/, .vite/, logs, and exports
├── package.json                  # Root scripts: dev:backend, dev:frontend, build, test
└── README.md                     # Project documentation
```

---

## ⚙️ How It Works

1. **Document Capture (`frontend/src/App.jsx` & `samples.js`)**:
   - Frames from the live webcam (`<video>`), uploaded images (`<img>`), or pasted text (`renderTextAsDocument`) are drawn onto an offscreen `<canvas>` (capped at `1280px` max dimension) and encoded as base64 JPEG.
2. **Separate Frontend & Backend Proxy (`frontend/vite.config.mjs` -> `backend/server.mjs`)**:
   - Frontend runs on `http://127.0.0.1:8000` and proxies `/api/*` requests to the backend on `http://127.0.0.1:8001`.
   - On startup, `GET /api/config` checks whether `GEMINI_API_KEY` is loaded from `.env`.
   - `POST /api/gemini` attaches the `.env` key (or optional `X-Gemini-Api-Key` header override) and forwards requests to Google's `gemini-2.5-flash:generateContent` endpoint.
3. **Spatial Coordinate Mapping (`canvasOverlay.js`)**:
   - `getRenderedMediaRect()` computes the exact rendered rectangle of the `object-fit: contain` media inside the stage.
   - Each normalized `[ymin, xmin, ymax, xmax]` (`0–1000`) box is mapped to pixel coordinates on `<canvas>`, supporting hover/click hit-testing synchronized with the right-hand card list.
4. **Example / Demo Mode**:
   - Without an API key, the 4 built-in contracts render with pre-measured pixel-accurate `box_2d` coordinates and fallback opt-out email templates so anyone can test immediately.

---

## 🔌 API Payload Structure

### 1. Health & Config (`GET /api/health`, `GET /api/config`)
```json
{ "ok": true, "service": "bs-detector-backend" }
```
```json
{ "hasServerKey": true, "model": "gemini-2.5-flash" }
```

### 2. Vision OCR & Trap Detection (`POST /api/gemini`)
Forwarded to `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`:

**Request Body**:
```json
{
  "contents": [
    {
      "parts": [
        { "text": "<MASTER_PROMPT>" },
        {
          "inline_data": {
            "mime_type": "image/jpeg",
            "data": "<BASE64_JPEG_STRING>"
          }
        }
      ]
    }
  ],
  "generationConfig": {
    "temperature": 0,
    "seed": 42,
    "responseMimeType": "application/json",
    "responseSchema": {
      "type": "OBJECT",
      "properties": {
        "document_type": { "type": "STRING" },
        "overall_bs_score": { "type": "INTEGER" },
        "overall_verdict": { "type": "STRING" },
        "clauses": {
          "type": "ARRAY",
          "items": {
            "type": "OBJECT",
            "properties": {
              "severity": { "type": "STRING", "enum": ["critical", "warning"] },
              "category": { "type": "STRING" },
              "financial_risk": { "type": "STRING" },
              "box_2d": {
                "type": "ARRAY",
                "items": { "type": "INTEGER" },
                "minItems": 4,
                "maxItems": 4
              },
              "original_snippet": { "type": "STRING" },
              "street_translation": { "type": "STRING" },
              "counter_move": { "type": "STRING" }
            },
            "required": [
              "severity",
              "category",
              "financial_risk",
              "box_2d",
              "original_snippet",
              "street_translation",
              "counter_move"
            ]
          }
        }
      },
      "required": ["document_type", "overall_bs_score", "overall_verdict", "clauses"]
    }
  }
}
```

**Response JSON (`candidates[0].content.parts[0].text`)**:
```json
{
  "document_type": "CloudSync Enterprise SaaS Terms of Service",
  "overall_bs_score": 88,
  "overall_verdict": "REDLINE REQUIRED BEFORE SIGNING",
  "clauses": [
    {
      "severity": "critical",
      "category": "AUTO-RENEWAL TRAP",
      "financial_risk": "+35% Annual Lock-in",
      "box_2d": [324, 91, 412, 909],
      "original_snippet": "Subscriptions automatically renew for successive 12-month periods...",
      "street_translation": "They will auto-charge you for a full extra year at a 35% markup unless you mail a physical letter 60 days early.",
      "counter_move": "Strike Section 2 and require 30-day email cancellation notice."
    }
  ]
}
```

---

## 🧠 Master Prompt

### Spatial Clause Detection Prompt (`frontend/src/utils/geminiClient.js`)
```text
You are "The Predatory Clause Translator", a consumer-rights legal BS-detector.
Inspect the document image and locate predatory, sneaky, or anti-consumer clauses
(auto-renewals, data selling/monetization, forced arbitration, liability waivers, hidden fees, cancellation traps).
Return normalized bounding boxes box_2d as [ymin, xmin, ymax, xmax] integers on a 0-1000 scale.
For each clause, provide:
- street_translation: one blunt, plain-English sentence explaining what it actually does to the user.
- financial_risk: short tag like "$175 Fee", "Unlimited Liability", or "Data Resale".
- counter_move: one actionable redline or opt-out demand.
```

### Opt-Out / Redline Email Prompt (`frontend/src/utils/geminiClient.js`)
```text
Write a concise, firm, polite consumer opt-out / contract redline email for "<document_type>".
Include a clear Subject line, bulleted demands for each clause below, and a signature placeholder.
Clauses to challenge:
[{"category": "...", "issue": "...", "demanded_change": "..."}]
```

---

## 🚀 Setup & Run Locally

1. **Install frontend dependencies**:
   ```powershell
   npm --prefix frontend install
   ```
2. **Configure `.env`** (copy `.env.example` to `.env` and add your free key from [Google AI Studio](https://aistudio.google.com/apikey)):
   ```env
   GEMINI_API_KEY=AIza...your_key_here
   PORT=8000
   BACKEND_PORT=8001
   ```
3. **Start Backend & Frontend** (in two terminals):
   ```powershell
   npm run dev:backend
   ```
   ```powershell
   npm run dev:frontend
   ```
4. Open **`http://127.0.0.1:8000/`** (or `http://localhost:8000/`) in your browser.

---

## 🧪 Verification & Branching

- `main`: Production/hosted branch.
- `dev`: Active development branch (merged into `main` when ready).

```powershell
npm test         # Runs tests/verify.mjs
npm run build    # Builds frontend/dist/
npm run build:pages  # Builds frontend and outputs root index.html + assets/ for GitHub Pages
```
