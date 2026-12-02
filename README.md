# /pitch-slim

> **You built the product. Now take the stage — fast.**  
> Turn any open codebase (even split frontend + backend repos) into a zero-slop interactive HTML presentation engine, `1920×1080` PDF deck, and Q&A speaker prep — wearing your project's exact Design DNA.

**Zero npm packages. Zero Playwright downloads. Zero API keys.** Powered by a pre-built stage engine and zero-dependency Node scripts that use your already-installed Chrome/Edge — cutting token usage and build time dramatically for last-minute hackathon crunches.

---

## Install in One Command

Install **`pitch-slim`** alongside **[`pbakaus/impeccable`](https://github.com/pbakaus/impeccable)** (recommended — supercharges Step 4.5 to hunt down and replace generic AI UI clichés):

```bash
npx skills add https://github.com/emir07emir/pitch-slim.git -g && npx skills add https://github.com/pbakaus/impeccable.git -g
```

> **Windows PowerShell note:** Use `;` instead of `&&` on PowerShell 5:
> ```powershell
> npx skills add https://github.com/emir07emir/pitch-slim.git -g; npx skills add https://github.com/pbakaus/impeccable.git -g
> ```

Or install standalone (`pitch-slim` includes its own built-in anti-slop engine and can auto-install `impeccable` on demand):

```bash
npx skills add https://github.com/emir07emir/pitch-slim.git -g
```

Works across **Antigravity, Claude Code, Cursor, Gemini CLI, Codex, Windsurf**, and any agent supporting the open `SKILL.md` standard.

---

## Usage

Open your project and run:

```text
/pitch-slim
```

### Split Frontend + Backend? Pass Both Paths

If your UI and API live in separate folders or workspaces, pass the sibling path — `pitch-slim` merges them into **one unified deck** (Design DNA & screens from Frontend, architecture & engineering depth from Backend):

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

Examples:
```text
/pitch-slim --mode yc --slides 9
/pitch-slim ../api --mode hackathon --lang tr
/pitch-slim https://example.com --mode showcase
```

---

## What Drops Into `pitch-output/`

| Deliverable | What It Is |
| :--- | :--- |
| **`pitch.html`** | **100% self-contained single-file presentation engine.** Inline SVGs & Base64 assets — share the single `.html` file over Slack/email and nothing breaks. |
| **`pitch.pdf`** | **Pixel-accurate `1920×1080` PDF deck.** Every slide verified in a headless browser before export. |
| **`pitch-notes.md`** | **Speaker script + Top 5 Toughest Jury/Investor Questions & Answers** grounded in actual architectural trade-offs found in your code. |

### Built-In Stage Controls (`pitch.html`)

- `→` / `Space` / `←` — Navigate slides on a scaled `1920×1080` canvas
- `F` — Toggle Fullscreen
- `S` — **Speaker HUD** (floating live `MM:SS` timer + spoken cue + next-slide preview, invisible when closed)
- `G` / `Esc` — **Grid Overview** (bird's-eye slide jumper)

---

## Why It Never Looks Like "AI Slides"

1. **Chameleon Design DNA:** Extracts your project's real CSS/theme colors, font families, corner radii (`0px` terminal vs. `24px` mobile pills), dark/light polarity, and real UI markup. No UI? Derives an authentic terminal or blueprint engineering aesthetic.
2. **Hard Slide Laws:** One idea per slide, `<= 28` words of body copy, zero invented metrics, and real UI/code/SVG architecture centerpieces on every slide.
3. **Step 4.5 — Anti-AI-Slop Hunter:** Audits the generated HTML (with [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) + built-in rules) to strip glowing `✨` pill badges, unprompted purple radial glows, nested card-in-card wrappers, 3-column icon clichés, and buzzwords.
4. **Step 5 — End-to-End Visual & Overflow QA:** Opens every slide from `1` to `N` at `1920×1080` in a headless browser, checks DOM overflow (`scrollHeight > clientHeight`), inspects slide screenshots, fixes any collision, and re-scans until **0 errors** remain before printing `pitch.pdf`.

---

## Repository Structure

```text
pitch-slim/
├── skills/
│   └── pitch-slim/
│       ├── SKILL.md            # Lean workflow & Design/Anti-Slop laws
│       ├── assets/
│       │   └── engine.html     # Pre-built 1920×1080 stage engine (F / S / G / QA / Print)
│       └── scripts/
│           ├── scan.mjs        # <1s core-file & Design DNA scanner (ignores noise)
│           ├── build.mjs       # Modular slide merger + Base64 inliner + notes compiler
│           └── check.mjs       # System Chrome/Edge headless overflow QA + 1080p PDF exporter
├── LICENSE
└── README.md
```

## License

MIT — inspired by the single-file philosophy of `/brag-slim` and designed to pair with [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable).
