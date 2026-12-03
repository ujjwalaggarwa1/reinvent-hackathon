# BS-Detector // The Predatory Clause Translator (Live Camera AR)

A live AR legal scanner powered by **Google Gemini 2.5 Flash** (`gemini-2.5-flash`) spatial OCR (`box_2d`) and plain-language reasoning—built with zero AWS dependencies.

## Features
- **Live Webcam AR (`getUserMedia`)** + **Drag-and-Drop Image Upload** + **Paste Legalese Text** + **4 Built-in Demo Contracts**.
- **Spatial Bounding Boxes (`box_2d`)**: Highlights predatory clauses directly on the document with red (`critical`) and amber (`warning`) AR brackets mapped to exact `[ymin, xmin, ymax, xmax]` coordinates.
- **Street-English Translation**: Translates dense legalese into blunt, one-sentence explanations with financial risk tags.
- **Automated Fight-Back / Redline Generator**: Drafts a ready-to-send opt-out or contract redline email for any clause or the entire document.
- **Export Annotated PNG & Voice Alert**: Download a composite PNG with AR highlights baked in, or toggle Web Speech voice alerts.

## Setup & Run Locally
1. Create a `.env` file in this directory (see `.env.example`):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=8000
   ```
2. Start the server:
   ```powershell
   node server.mjs
   ```
3. Open `http://localhost:8000` in your browser.

## Run Verification Tests
```powershell
node --check server.mjs
node --check samples.js
node --check app.js
node tests/verify.mjs
```
