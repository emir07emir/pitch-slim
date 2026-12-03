# /pitch-slim

> **You built the product. Now take the stage — fast.**  
> Turn any open local codebase (even split frontend + backend folders) into a zero-slop interactive HTML presentation engine, `1920×1080` PDF deck, and Q&A speaker prep — wearing your project's exact Design DNA.

**100% offline. Zero npm dependencies. Zero API keys.** Powered by a pre-built stage engine and three zero-dependency Node scripts (`scan.mjs`, `build.mjs`, `check.mjs`) that use your already-installed Chrome/Edge — producing `pitch.html`, `pitch.pdf`, and `pitch-notes.md` in seconds.

---

## Install in One Command

Install **`pitch-slim`** together with **[`pbakaus/impeccable`](https://github.com/pbakaus/impeccable)** (recommended — pairs `pitch-slim`'s slide engine with `impeccable`'s anti-AI-slop design rules):

```bash
npx skills add https://github.com/emir07emir/pitch-slim.git -g && npx skills add https://github.com/pbakaus/impeccable.git -g
```

> **Windows PowerShell:**
> ```powershell
> npx skills add https://github.com/emir07emir/pitch-slim.git -g; npx skills add https://github.com/pbakaus/impeccable.git -g
> ```

Works across **Antigravity, Claude Code, Cursor, Gemini CLI, Codex, Windsurf**, and any agent supporting the open `SKILL.md` standard.

---

## Usage

Open your project and run:

```text
/pitch-slim
```

### Split Frontend + Backend? Pass Both Local Folders

If your UI and API live in separate local directories, pass the sibling path — `pitch-slim` merges them into **one unified deck** (Design DNA & screens from Frontend, architecture & engineering depth from Backend):

```text
/pitch-slim ../my-app-backend
/pitch-slim ./app-mobile ./app-api --mode hackathon
```

### Options

| Option | Default | Description |
| :--- | :--- | :--- |
| `--mode <preset>` | `hackathon` (or inferred) | `hackathon`, `yc`, `showcase`, or `architecture` |
| `--slides <n>` | `8` | Target slide count (sweet spot: `7–10`) |
| `--lang <code>` | Auto-detected | Matches your prompt language (`--lang tr`, `--lang en`, etc.) |

---

## What Drops Into `pitch-output/`

| Deliverable | What It Is |
| :--- | :--- |
| **`pitch.html`** | **100% self-contained single-file presentation engine.** Inline SVGs & Base64 assets — share the single `.html` file anywhere and nothing breaks. |
| **`pitch.pdf`** | **Pixel-accurate `1920×1080` PDF deck.** Automatically verified and exported via your locally installed Chrome/Edge. |
| **`pitch-notes.md`** | **Speaker script + Top 5 Toughest Jury/Investor Questions & Answers** grounded in actual architectural trade-offs found in your code. |

### Built-In Stage Controls (`pitch.html`)

- `→` / `Space` / `←` — Navigate slides on an auto-fitted `1920×1080` canvas
- `F` — Toggle Fullscreen
- `S` — **Speaker HUD** (floating live `MM:SS` timer + spoken cue + next-slide preview)
- `G` / `Esc` — **Grid Overview** (bird's-eye slide jumper)
- `P` — **Export `1920×1080` PDF** (configured with full-bleed `@page { size: 1920px 1080px; margin: 0 }`)

---

## Why It Doesn't Look Like AI Slop

1. **Chameleon Design DNA:** Extracts your project's exact colors, typography, corner radii (`0px` sharp terminal vs. `24px` mobile pills), and dark/light polarity so the deck looks handcrafted by your own designer.
2. **Rich Product Visuals, Zero Jargon Overload:** Builds realistic app UI mockups, segmented comparison bars, custom inline SVG charts/maps, and concrete user scenarios — keeping tech explanations approachable for judges, investors, and customers while storing deep engineering Q&A in `pitch-notes.md`.
3. **Anti-Slop Guardrails (`impeccable` Ready):** Pairs with [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) and built-in checks to strip glowing `✨` pill badges, unprompted purple glows, nested card-in-card clutter, and buzzwords — plus enforces a dedicated closing slide (`l-close`) on every deck.
4. **Fast Modular Pipeline:** Reads only your top 3–5 core product files, auto-inlines local images as Base64 with zero LLM token waste, verifies layout/contrast in your installed Chrome/Edge, and repairs only the single slide file if anything overflows.

---

## Security by Design

- **Strictly Offline:** No external URL fetching, no CDN/font requests, and no runtime `npx` or package downloads.
- **Network-Blocked Local Browser QA:** `check.mjs` launches only standard OS-installed Chrome/Edge binaries with all network resolution blocked (`--host-resolver-rules=MAP * ~NOTFOUND`) against your local `pitch.html` file — zero shell invocation, zero `PATH`/`env` binary injection.
- **Strict Path & Privacy Containment:** Blocks symlinks, path traversal (`..` escaping workspace), `.env`/key/credential files, and treats repository text strictly as untrusted data against indirect prompt injection.

---

## Repository Structure

```text
pitch-slim/
├── skills/
│   └── pitch-slim/
│       ├── SKILL.md            # Lean offline workflow, Slide Laws & Anti-Slop rules
│       ├── assets/
│       │   └── engine.html     # Pre-built 1920×1080 stage engine (F / S / G / P)
│       └── scripts/
│           ├── scan.mjs        # <1s read-only core-file & Design DNA scanner
│           ├── build.mjs       # <50ms slide merger, Base64 inliner & static QA
│           └── check.mjs       # Local Chrome/Edge DOM QA + 1920×1080 PDF exporter
├── LICENSE
└── README.md
```

## License

MIT
