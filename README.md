<div align="center">

# /pitch-slim

**You built the product. Now take the stage — fast.**

Turn any open local codebase (including split frontend + backend workspaces) into a zero-slop interactive HTML presentation engine, `1920×1080` PDF deck, and Q&A speaker prep — styled in your project's exact Design DNA.

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Offline First](https://img.shields.io/badge/Offline-100%25%20Local-38bdf8.svg)](#security-by-design)
[![Zero Dependencies](https://img.shields.io/badge/npm%20Dependencies-0-f59e0b.svg)](#repository-structure)
[![Agent Standard](https://img.shields.io/badge/Standard-SKILL.md-8b5cf6.svg)](#installation)

</div>

## Preview

Generated directly from real project codebases — adapting each deck's colors, typography, and custom visual components automatically:

| Flutter Mobile App (Comparison) | Mobile App (Elevation Chart) |
| :---: | :---: |
| ![YolMaliyetim Cost Comparison](./docs/preview-yolmaliyetim-compare.png) | ![YolMaliyetim Elevation Profile](./docs/preview-yolmaliyetim-elevation.png) |

<p align="center">
  <img src="./docs/preview-real-estate-roi.png" alt="Web Platform ROI Simulator & Chart Slide" width="88%" />
</p>

---

## How It Works

```mermaid
flowchart LR
    A["Open Codebase\n(Single or FE + BE)"] --> B["scan.mjs (<1s)\nDesign DNA + Top 5 Core Files"]
    B --> C["Modular Slides\nwork/slides/01..09.html"]
    C --> D["build.mjs (<50ms)\nEngine + Base64 + Anti-Slop QA"]
    D --> E["check.mjs\nOffline Chrome/Edge QA + PDF"]
    E --> F["pitch-output/\npitch.html · pitch.pdf · pitch-notes.md"]
```

**100% offline. Zero npm packages. Zero API keys.** Built on a pre-assembled `1920×1080` presentation engine and three lightweight Node scripts that use your already-installed Chrome or Edge — cutting token cost and build time dramatically for hackathons and demo days.

---

## Installation

### Recommended: Install with `pbakaus/impeccable`

Pairing **`pitch-slim`** with **[`pbakaus/impeccable`](https://github.com/pbakaus/impeccable)** combines `pitch-slim`'s fast slide engine with `impeccable`'s anti-AI-slop design rules.

**macOS / Linux:**
```bash
npx skills add https://github.com/emir07emir/pitch-slim.git -g && npx skills add https://github.com/pbakaus/impeccable.git -g
```

**Windows (PowerShell):**
```powershell
npx skills add https://github.com/emir07emir/pitch-slim.git -g; npx skills add https://github.com/pbakaus/impeccable.git -g
```

<details>
<summary><strong>Install standalone (without impeccable)</strong></summary>

```bash
npx skills add https://github.com/emir07emir/pitch-slim.git -g
```

</details>

---

## How to Use in Your Agent

Open the project you want to present and invoke `/pitch-slim` — works with any LLM (**Claude, Gemini, GPT/Codex, DeepSeek**, etc.):

| Agent / Tool | How to Run |
| :--- | :--- |
| **Antigravity** | Open your project workspace and type `/pitch-slim` in chat |
| **Claude Code** | Run `claude` in your project root and type `/pitch-slim` |
| **Cursor / Windsurf** | Open your project folder and type `/pitch-slim` in Agent chat |
| **Codex CLI** | Run `codex` in your project root and type `/pitch-slim` |
| **Gemini CLI** | Run `gemini` in your project root and type `/pitch-slim` |
| **Other Agents** | Any `SKILL.md`-compatible agent (Copilot, Cline, OpenCode): say `make a pitch deck for this project` |

### Common Examples

```text
# Default hackathon pitch in your prompt's language
/pitch-slim

# Merge separate Frontend + Backend folders into ONE unified deck
/pitch-slim ../my-app-backend

# Pass two explicit local folders with a specific mode & language
/pitch-slim ./app-mobile ./app-api --mode yc --slides 9 --lang tr

# Product showcase or technical architecture deep-dive
/pitch-slim --mode showcase
/pitch-slim --mode architecture
```

### Modes & Options

| Mode (`--mode`) | Best For | Narrative Arc |
| :--- | :--- | :--- |
| `hackathon` *(default)* | 3-minute demo stages | Hook → Pain Comparison → Hero App UI → User Journey → Deep Product Detail → Simple How It Works → Roadmap → **Closing Slide** |
| `yc` | Pre-seed / Seed investors | Concrete Problem → Working Solution → Why Now → Product Proof → Simple Moat → Growth → **Closing & Ask** |
| `showcase` | Launches & client demos | Hero + App Mockup → 3 Signature Capabilities → Speed / Craft Proof → **Closing & Get Started** |
| `architecture` | Engineering teams | Context → End-to-End System Map → Data Lifecycle → Key Code Trade-off → Reliability → **Closing & Q&A** |

| Option | Default | Description |
| :--- | :--- | :--- |
| `--mode <preset>` | `hackathon` | `hackathon`, `yc`, `showcase`, or `architecture` |
| `--slides <n>` | `8` | Target slide count (sweet spot: `7–10`) |
| `--lang <code>` | Auto-detected | Matches your prompt language (`tr`, `en`, `de`, etc.) |

---

## What You Get (`pitch-output/`)

```text
pitch-output/
├── pitch.html          # 100% self-contained single-file presentation engine
├── pitch.pdf           # Pixel-accurate 1920×1080 PDF deck (auto-exported)
├── pitch-notes.md      # Timed speaker script + Top 5 Toughest Jury/Investor Q&A
└── work/               # Reusable slide fragments (edit 1 slide & rebuild in 50ms)
```

### Built-In Stage Controls (`pitch.html`)

| Key | Action |
| :--- | :--- |
| `→` / `Space` / `←` | Navigate slides on an auto-fitted `1920×1080` canvas |
| `F` | Toggle Fullscreen |
| `S` | **Speaker HUD** — live `MM:SS` timer (click to pause, double-click to reset) + spoken cue + next-slide preview |
| `G` / `Esc` | **Grid Overview** — bird's-eye slide jumper |
| `P` | **Print / Export PDF** — full-bleed `1920×1080` print layout |

---

## Why It Doesn't Look Like AI Slop

1. **Chameleon Design DNA:** Extracts your project's real colors, typography, corner radii (`0px` sharp terminal vs. `24px` mobile pills), and dark/light polarity so the deck looks handcrafted by your own designer.
2. **Rich Product Visuals, Zero Jargon Overload:** Builds realistic app UI mockups, segmented comparison bars, custom inline SVG charts/maps, and concrete user scenarios — keeping tech explanations clear for judges and investors while placing deep engineering Q&A in `pitch-notes.md`.
3. **Anti-Slop Guardrails + Mandatory Closing Slide:** Strips glowing `✨` pill badges, unprompted purple glows, nested card-in-card wrappers, and buzzwords — and enforces a dedicated closing slide (`l-close`) on every deck.
4. **Fast Modular Pipeline:** Reads only your top 3–5 core product files, Base64-inlines local images in Node (zero LLM Base64 tokens), verifies layout/contrast in your installed Chrome/Edge, and repairs only the single slide file if anything overflows.

---

## Security by Design

- **Strictly Offline:** No external URL fetching, no remote CDN/font requests, and no runtime `npx` or package downloads.
- **Network-Blocked Local Browser QA:** `check.mjs` launches only standard OS-installed Chrome/Edge/Brave binaries with all network resolution blocked (`--host-resolver-rules=MAP * ~NOTFOUND`) against your local `pitch.html` file — zero shell invocation, zero `PATH`/`env` binary injection.
- **Strict Path & Privacy Containment:** Blocks symlinks, path traversal (`..` escaping workspace), `.env`/key/credential files, and treats repository text strictly as passive untrusted data against indirect prompt injection.

---

## Repository Structure

```text
pitch-slim/
├── skills/
│   └── pitch-slim/
│       ├── SKILL.md            # Offline workflow, Design DNA & Anti-Slop laws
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

MIT © 2026 İbrahim Emir Erdoğan
