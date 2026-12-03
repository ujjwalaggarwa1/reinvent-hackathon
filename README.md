<div align="center">

# 🔍 ClauseLens

**Point your camera or drop any contract. ClauseLens highlights predatory fine-print traps in plain English and drafts the email to push back.**

Built for **Reinvent Hackathon** · Zero AWS Dependencies · Powered by `gemini-2.5-flash` Spatial Vision (`box_2d`)

</div>

---

## 📑 Index

- [Overview](#-overview)
- [Quick Start](#-quick-start)
- [Architecture & How It Works](#️-architecture--how-it-works)
- [Directory Structure](#-directory-structure)
- [API Payloads & Master Prompts](#-api-payloads--master-prompts)
- [Verification & Branching](#-verification--branching)
- [Tech Stack](#️-tech-stack)
- [Contributors](#-contributors)

---

## 📋 Overview

Nobody reads 15-page Terms of Service, gym contracts, apartment leases, or medical consent forms because they are intentionally written in dense legalese. **ClauseLens** turns legal fine print into an instant visual scanner:

| Capability | What It Does |
| :--- | :--- |
| **Live Camera AR** | Scan printed contracts via webcam (`getUserMedia`) with optional **Auto-Check** every 4.5s. |
| **Multi-Source Input** | Supports drag-and-drop image upload, **Paste Text** (rendered onto a crisp document sheet), 4 built-in example contracts, and custom `samples/` files. |
| **Spatial Bounding Boxes** | Draws glowing **red** (`Big Trap`) and **amber** (`Watch Out`) highlights directly over dangerous clauses using normalized `0–1000` `box_2d` coordinates. |
| **3-Second Verdict** | Displays an instant decision (*"Don't sign this yet"*, *"Read these catches first"*, or *"Looks mostly fair"*), a deterministic `0–100` Risk Score (`CountUp`), and a 1-click **Say No** button. |
| **Plain-English Trap Cards** | Leads with a 1-sentence explanation, financial impact tag, **Quick fix**, and collapsible fine-print quote inside `SpotlightCard`s. |
| **Actionable Pushback** | Drafts a ready-to-send opt-out / redline email via `gemini-2.5-flash` (with offline templates) and exports `bs-detector-annotated.png`. |
| **Read Aloud** | Reads detected traps out loud via the Web Speech API with **Play**, **Pause/Resume**, and **Stop** controls. |
| **Fast & Resilient** | Uses `SHA-256` browser response caching (`localStorage`), deterministic scoring, Light & Dark themes (`:root` / `.dark`), and automatic personal API key fallback on static Pages. |

---

## 🚀 Quick Start

### 1. Install Dependencies
```powershell
npm --prefix frontend install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and add your key from [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY=AIza...your_key_here
PORT=8000
BACKEND_PORT=8001
```

### 3. Run Locally (Two Terminals)
```powershell
# Terminal 1 — Backend API proxy (:8001)
npm run dev:backend

# Terminal 2 — Frontend Vite dev server (:8000)
npm run dev:frontend
```

Open **`http://127.0.0.1:8000/`** in your browser.

---

## ⚙️ Architecture & How It Works

```text
Browser (React + Vite :8000) ──▶ /api/* proxy ──▶ Node Backend (:8001) ──▶ Gemini 2.5 Flash
         │                                                 │
         ├── SHA-256 localStorage Cache                    ├── .env Key Management
         ├── Direct Personal-Key Fallback (Pages)          └── samples/ One-Time Hardcoding
         └── Canvas 2D box_2d Spatial Overlay
```

1. **Document Capture (`App.jsx` & `samples.js`)**: Webcam frames, uploaded images, or pasted text (`renderTextAsDocument`) are drawn onto an offscreen `<canvas>` (capped at `1280px` max dimension) and encoded as base64 JPEG.
2. **Backend Proxy (`backend/server.mjs`)**: Serves `/api/health`, `/api/config`, `/api/samples`, `/api/samples/hardcode`, and forwards `/api/gemini` to `gemini-2.5-flash:generateContent` using `.env` or `X-Gemini-Api-Key`.
3. **Static Pages Fallback (`geminiClient.js`)**: When hosted statically (e.g., GitHub Pages) or when `/api/samples` is unreachable, `fetchCustomSamples()` falls back to hardcoded entries in `frontend/src/data/sampleResponses.json` and `./samples/<filename>`, while user-provided API keys call Gemini directly.
4. **Spatial Coordinate Mapping (`canvasOverlay.js`)**: `getRenderedMediaRect()` maps normalized `[ymin, xmin, ymax, xmax]` boxes to exact pixel coordinates inside `object-fit: contain` media with synchronized hover/click/keyboard hit-testing.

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
│   ├── jsconfig.json             # Path alias (@/* -> ./src/*) for shadcn CLI
│   ├── package.json              # React 19, Vite 6, Tailwind CSS v4, motion
│   ├── vite.config.mjs           # Vite dev/preview server (:8000) proxying /api & /samples -> :8001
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
│       │   └── sampleResponses.json # Permanently hardcoded responses for custom samples/ files
│       └── utils/
│           ├── samples.js        # 4 sample contracts + text-to-document canvas renderer
│           ├── geminiClient.js   # /api/config, /api/gemini vision scan, direct fallback & email drafting
│           ├── docCache.js       # SHA-256 document hashing & localStorage response recovery
│           └── canvasOverlay.js  # Aspect-ratio-aware box_2d mapping & canvas hit-testing
├── samples/
│   ├── google.txt                # Custom sample contract (hardcoded in sampleResponses.json)
│   └── README.md                 # Drop custom sample contract images/text here
├── scripts/
│   └── git-sync.ps1              # Helper script for commit & push on dev (protects main & .env)
├── tests/
│   └── verify.mjs                # Automated suite (structure, themes, samples, .env parser, backend API)
├── .env.example                  # Template for GEMINI_API_KEY, PORT, and BACKEND_PORT
├── .gitignore                    # Protects .env*, node_modules/, dist/, .vite/, logs, and local skill caches
├── package.json                  # Root scripts: dev:backend, dev:frontend, build, build:pages, test
└── README.md                     # Project documentation
```

---

## 🔌 API Payloads & Master Prompts

<details>
<summary><strong>1. Health, Config & Vision OCR Payload (<code>/api/health</code>, <code>/api/config</code>, <code>/api/gemini</code>)</strong></summary>

- `GET /api/health` → `{ "ok": true, "service": "bs-detector-backend" }`
- `GET /api/config` → `{ "hasServerKey": true, "model": "gemini-2.5-flash" }`
- `POST /api/gemini` forwards to `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`:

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
              "box_2d": { "type": "ARRAY", "items": { "type": "INTEGER" }, "minItems": 4, "maxItems": 4 },
              "original_snippet": { "type": "STRING" },
              "street_translation": { "type": "STRING" },
              "counter_move": { "type": "STRING" }
            },
            "required": [
              "severity", "category", "financial_risk", "box_2d",
              "original_snippet", "street_translation", "counter_move"
            ]
          }
        }
      },
      "required": ["document_type", "overall_bs_score", "overall_verdict", "clauses"]
    }
  }
}
```

</details>

<details>
<summary><strong>2. Master Prompts (<code>frontend/src/utils/geminiClient.js</code>)</strong></summary>

**Spatial Clause Detection Prompt:**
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

**Opt-Out / Redline Email Prompt:**
```text
Write a concise, firm, polite consumer opt-out / contract redline email for "<document_type>".
Include a clear Subject line, bulleted demands for each clause below, and a signature placeholder.
Clauses to challenge:
[{"category": "...", "issue": "...", "demanded_change": "..."}]
```

</details>

---

## 🧪 Verification & Branching

- **`main`**: Production / GitHub Pages hosted branch.
- **`dev`**: Active development branch (merged into `main` when ready).

```powershell
npm test             # Runs tests/verify.mjs
npm run build        # Builds frontend/dist/
npm run build:pages  # Builds frontend and outputs root index.html, favicon.svg & assets/ for GitHub Pages
```

---

## 🛠️ Tech Stack

<p>
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite_6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Google_Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Google Gemini 2.5 Flash" />
  <img src="https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white" alt="shadcn/ui" />
  <img src="https://img.shields.io/badge/React_Bits-11131A?style=for-the-badge&logo=react&logoColor=18D28B" alt="React Bits" />
</p>

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, accessible shadcn-style UI primitives, and React Bits (`GlareHover`, `CountUp`, `SpotlightCard`, `LatticeLoader`, `ShinyText`)
- **Backend:** Standalone Node.js HTTP proxy (`gemini-2.5-flash`) with `.env` key management and custom `samples/` one-time hardcoding
- **Browser APIs:** `getUserMedia` (Live Camera AR), Canvas 2D (`box_2d` spatial overlay & export), Web Crypto (`SHA-256` caching), Web Speech API (Read Aloud)
- **Zero AWS Dependencies**

---

## 👥 Contributors

- **Ujjwal** ([@ujjwalaggarwa1](https://github.com/ujjwalaggarwa1))
- **Ishita**
- **Sukhdeep**
