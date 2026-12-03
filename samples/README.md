# Custom Working Samples Folder

Drop any sample contract images (`.png`, `.jpg`, `.jpeg`, `.webp`) or plain-text contracts (`.txt`) into this folder!

## How It Works
1. Any image or `.txt` file placed in `samples/` automatically appears in the **Example / Sample** dropdown in the app (`.txt` files are rendered onto a document sheet automatically).
2. **First Scan Only**: The first time you click **Check for Traps** on a new file here, the app calls Gemini once and automatically hardcodes that exact response into `frontend/src/data/sampleResponses.json`.
3. **Every Time After**: Selecting that sample (even after rebuilding or deploying the frontend) loads the hardcoded answer immediately—**no Gemini or backend call is ever made again** for that sample.
