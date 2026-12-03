# 🔍 FinePrint BS-Detector — The Predatory Clause Translator

> **Point your camera or drop any contract. We highlight the sneaky traps in plain English and draft the email to push back.**

Built for **Reinvent Hackathon** using **Google Gemini 2.5 Flash** (`gemini-2.5-flash`) multimodal spatial OCR (`box_2d`), plain-language reasoning, and a zero-dependency local API proxy—with **zero AWS dependencies**.

---

## 📋 Project Details

Nobody reads 15-page Terms of Service, gym contracts, apartment leases, or medical consent forms because they are deliberately written in dense legalese. **FinePrint BS-Detector** turns legal fine print into a live **"BS-Detector" AR lens**:

- **Live Camera AR (`getUserMedia`)**: Hold any printed contract, receipt, or terms page up to your webcam (with optional **Auto-Check** every 4.5s).
- **Multi-Source Input**: Supports **Drag-and-Drop / Image Upload**, **Paste Text** (rendered onto a crisp document sheet for spatial OCR), and **4 Built-in Sample Contracts** (*Software Terms*, *Gym Membership*, *Medical Consent*, *Apartment Lease*).
- **Spatial Bounding Boxes (`box_2d`)**: Draws glowing **red** (`Big Trap`) and **amber** (`Watch Out`) AR brackets directly over dangerous paragraphs, aligned to `[ymin, xmin, ymax, xmax]` normalized `0–1000` coordinates.
- **Plain-English Translation & Risk Score**: Translates each trap into one blunt sentence, estimates financial exposure, and shows an overall `0–100` **Risk Score**.
- **Actionable Counter-Moves**:
  - **✉️ Help Me Say No**: Drafts a ready-to-send opt-out or contract redline email (powered by `gemini-2.5-flash` or demo templates).
  - **🔊 Read Aloud**: Speaks critical traps out loud using the browser Web Speech API.
  - **💾 Save Image**: Exports a high-resolution `bs-detector-annotated.png` with AR bounding boxes baked onto the document.

---

## 👥 Contributors

- **Ujjwal** ([@ujjwalaggarwa1](https://github.com/ujjwalaggarwa1))
- **Ishita**
- **Sukhdeep**

---

## 📁 Directory Structure

```text
reinvent-hackathon/
├── index.html          # Main UI (AR viewfinder, plain-English sidebar, Paste & Email modals)
├── styles.css          # Dark-mode design system, glowing AR stage, responsive layout
├── app.js              # Webcam/upload/paste ingestion, /api/gemini client, AR canvas overlay
├── samples.js          # 4 realistic sample contracts + text-to-document canvas renderer
├── server.mjs          # Zero-dependency Node HTTP server, .env loader, and /api/gemini proxy
├── vite.config.mjs     # Vite dev & preview server (port 8000) with /api/config & /api/gemini
├── package.json        # Scripts: dev, build, preview, test
├── .env.example        # Template for GEMINI_API_KEY and PORT
├── .gitignore          # Excludes .env, node_modules/, dist/, and exported PNGs
├── tests/
│   └── verify.mjs      # Automated test suite (DOM wiring, samples, .env, server proxy)
└── README.md           # Project documentation
```

---

## ⚙️ How It Works

1. **Document Capture (`app.js` / `samples.js`)**:
   - Frames from the live webcam (`<video>`), uploaded images (`<img>`), or pasted text (`renderTextAsDocument`) are drawn onto an offscreen `<canvas>` (capped at `1280px` max dimension) and encoded as base64 JPEG.
2. **Secure Local Proxy (`vite.config.mjs` / `server.mjs`)**:
   - On startup, the frontend calls `GET /api/config` to check if `GEMINI_API_KEY` is configured in `.env`.
   - When scanning, the browser sends the payload to `POST /api/gemini`, which attaches the `.env` key (or optional `X-Gemini-Api-Key` header override) and forwards the request to Google's `gemini-2.5-flash:generateContent` endpoint.
3. **Spatial Coordinate Mapping (`app.js`)**:
   - `getRenderedMediaRect()` computes the exact rendered rectangle of the `object-fit: contain` media inside `.ar-stage`.
   - Each normalized `[ymin, xmin, ymax, xmax]` (`0–1000`) box is mapped to pixel coordinates on `<canvas id="overlayCanvas">`, supporting hover/click hit-testing synchronized with the right-hand card list.
4. **Demo / Example Mode**:
   - Without an API key, the 4 built-in contracts render with pre-measured pixel-accurate `box_2d` coordinates and fallback opt-out email templates so anyone can test the full workflow immediately.

---

## 🔌 API Payload Structure

### 1. Server Config Check (`GET /api/config`)
**Response (`200 OK`)**:
```json
{
  "hasServerKey": true,
  "model": "gemini-2.5-flash"
}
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
    "temperature": 0.2,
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

**Response JSON (Parsed from `candidates[0].content.parts[0].text`)**:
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

### Spatial Clause Detection Prompt (`app.js`)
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

### Opt-Out / Redline Email Prompt (`app.js`)
```text
Write a concise, firm, polite consumer opt-out / contract redline email for "<document_type>".
Include a clear Subject line, bulleted demands for each clause below, and a signature placeholder.
Clauses to challenge:
[{"category": "...", "issue": "...", "demanded_change": "..."}]
```

---

## 🚀 Setup & Run Locally

1. **Install dependencies**:
   ```powershell
   npm install
   ```
2. **Configure `.env`** (copy `.env.example` to `.env` and add your free key from [Google AI Studio](https://aistudio.google.com/apikey)):
   ```env
   GEMINI_API_KEY=AIza...your_key_here
   PORT=8000
   ```
3. **Start Vite dev server** (port `8000`):
   ```powershell
   npm run dev
   ```
   *(Or run the standalone Node server without Vite: `node server.mjs`)*
4. Open **`http://127.0.0.1:8000/`** (or `http://localhost:8000/`) in your browser.

---

## 🧪 Verification & Build

```powershell
npm test        # Runs tests/verify.mjs (DOM wiring, samples, .env parser, proxy routes)
npm run build   # Builds production bundle into dist/
```
