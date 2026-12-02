---
name: pitch-slim
description: Fast, low-token pitch deck builder for hackathons, demo days, and launches. Turns an open project (including split frontend + backend folders) into a self-contained HTML presentation engine, 1920x1080 PDF, and Q&A speaker prep styled in the project's exact Design DNA. Use when someone says "/pitch-slim", "make a pitch deck", "hackathon pitch", "demo day slides", or wants to present their project.
---

# /pitch-slim

You built the product. Now take the stage — fast. Use the bundled Node scripts and pre-built stage engine so you spend tokens **only** on reading core product files and crafting sharp slides.

Usage: `/pitch-slim [paths] [options]`

| Option | Default |
|---|---|
| `--mode hackathon\|yc\|showcase\|architecture` | `hackathon` (or inferred from prompt) |
| `--slides <n>` | `8` (`7–10` sweet spot) |
| `--lang <code>` | Matches the user's prompt language (`tr`, `en`, etc.) |

Deliverables go to `pitch-output/` (or `pitch-output-YYYY-MM-DD-HHmmss/` if `pitch-output/` already exists). Keep intermediate files inside `pitch-output/work/`. Resolve `<skill-dir>` as the folder containing this `SKILL.md`.

---

## Strict Token & Speed Rules (Read First)

1. **NEVER read `assets/engine.html` or `scripts/*.mjs`.** They are pre-built black-box tools.
2. **NEVER browse unnecessary files.** Do NOT read config files (`tsconfig`, `vite`, `eslint`, `tailwind` internals), lockfiles, tests, build output (`dist/`, `.next/`), generic UI wrappers (`components/ui/*`), migrations, or `.env`/secrets.
3. **Hard 5-file read budget:** Run `scan.mjs` first, read `work/scan.json`, and open **at most 3–5 files** from `coreFilesToRead` that hold the actual product features, screens, and domain logic.
4. **NEVER write Base64 image strings.** Reference local files normally (`<img src="...">`); `build.mjs` Base64-inlines them automatically.
5. **NEVER rewrite the whole deck on an error.** Each slide lives in its own small file (`work/slides/01-hook.html`, `02-problem.html`, ...). Edit **only** the single slide file flagged by `check.mjs`.

---

## 1. Fast Scan (`~2s`)

1. **Optional `impeccable` check:** Silently check if `pbakaus/impeccable` exists in `~/.agents/skills/` or `.agents/skills/`. If missing, do **not** block unless the user asked for setup; if installed, apply its `distill`/`polish` mindset when writing slides (do not read all of its docs into context).
2. **Run the scanner** across the active workspace (and any sibling frontend/backend path passed by the user):
   ```bash
   node "<skill-dir>/scripts/scan.mjs" <project-dir-1> [project-dir-2] --out pitch-output/work/scan.json
   ```
3. Read `pitch-output/work/scan.json`, then read **only 3–5 top entries** from `coreFilesToRead` to understand:
   - **Split FE + BE synthesis:** If two roots are given, pull visual Design DNA & screens from the Frontend/Mobile root, and system architecture/API/DB depth from the Backend root into **one unified story**.
   - **Backend/CLI only:** If zero UI exists (and no sibling frontend repo was mentioned in `README`/CORS), derive a crisp terminal or architectural blueprint theme — never invent fake web SaaS screens.
   - **Privacy wall:** Never copy real API keys, tokens, internal URLs, or personal user data; substitute realistic placeholders.

---

## 2. Theme & Slide Architecture (`work/`)

Create two tiny theme files plus one small HTML file per slide:

### A. `pitch-output/work/head.html` *(optional)*
Google Fonts `<link>` tags if the project uses custom web fonts (`display=swap`).

### B. `pitch-output/work/theme.css` *(~12 lines)*
Override `:root` tokens extracted in `scan.json` (`designDNA`) so the deck wears the project's exact skin (preserve dark-first vs. light-first polarity and exact corner radii):

```css
:root {
  --bg: #0b0d10;
  --surface: #13171d;
  --fg: #f3f5f8;
  --muted: #8b95a5;
  --line: #232a34;
  --accent: #10b981;
  --accent-2: #38bdf8;
  --radius: 12px;
  --radius-sm: 8px;
  --font-display: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-body: "Plus Jakarta Sans", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

### C. `pitch-output/work/slides/01-*.html` .. `08-*.html`
Each file is a single `<section>` using the engine's built-in overflow-safe layout classes (which auto-scale typography via `--k` if tight):

- **`l-hero`** — Opening stage: optional `<img class="logo" src="...">`, `<span class="kicker">`, `<h1>`, `<p class="lede">`.
- **`l-statement`** — Single bold thesis or problem statement (`<span class="kicker">`, `<h2>` with `<mark>` accent).
- **`l-split`** (add `.reverse` or `.wide`) — `<div class="copy">` (`38%`) + `<div class="visual">` (`62%` real UI `.frame`, `.device`, SVG `.diagram`, or `pre.code`).
- **`l-ui`** / **`l-code`** — Headline + full-width `<div class="visual">` showcasing real product UI markup, `<div class="frame"><div class="bar">app</div><div class="body">...</div></div>`, mobile `<div class="device">`, or `<pre class="code">` (`<= 12` lines, `<span class="hl">` for key line).
- **`l-flow`** — Architecture or user journey: `<div class="flow"><div class="step on"><span class="n">01</span><b>Step</b><span>Detail</span></div>...</div>` (3–4 steps) or custom inline `<svg class="diagram" viewBox="0 0 1400 520">`.
- **`l-compare`** — `<div class="compare">` two-column Before vs. After (code or workflow).
- **`l-metrics`** — Verifiable repo numbers only (`<div class="metrics"><div class="metric"><b>1 cmd</b><span>replaces 14 manual steps</span></div></div>`). Never fabricate user/revenue stats.
- **`l-close`** — Centered closing thesis + `<div class="cta">` command/URL.

Every slide **must** include speaker cue & seconds budget inside `<aside class="notes">`:
```html
<section class="slide l-split" data-time="25">
  <div class="copy">
    <span class="kicker">02 · Problem</span>
    <h2>Teams lose the last <mark>45 minutes</mark> fighting slide boxes.</h2>
    <p class="lede">The code works, yet the demo fails because the story was rushed.</p>
  </div>
  <div class="visual">
    <!-- Concrete UI / SVG diagram / real code here -->
  </div>
  <aside class="notes">Point to the 45-minute crunch every hackathon team hits right before submission.</aside>
</section>
```

### D. `pitch-output/work/qna.md`
Write `## Top 5 Jury & Investor Q&A` with the 5 hardest technical/product questions grounded in this specific codebase and concise, honest answers (`build.mjs` merges slide notes + `qna.md` into `pitch-notes.md` automatically — do **not** write `pitch-notes.md` by hand).

---

## 3. Slide & Anti-Slop Laws

- **One idea & `<= 28` body words per slide.** Cut prose; show real UI, real code, or real SVG architecture.
- **Zero AI-slop clichés:**
  - NO `✨` / `🚀` glowing pill badges above headings (use plain `.kicker`).
  - NO unprompted purple/indigo radial glows unless literally in the project's CSS.
  - NO 3 identical icon-in-a-circle cards in a row or nested card-inside-card boxes.
  - NO thick `border-left: 4px solid` callouts or buzzwords (*"Revolutionize, Seamlessly, Game-changing, Çığır açan, Kusursuz deneyim"*).

### Narrative Arcs (`--mode`)
- **`hackathon`:** Hook → Concrete Pain → Product Reveal → Real User Flow → Under the Hood Architecture → Hardest Engineering Solve → Impact / Next (`~3 min` total `data-time`).
- **`yc`:** Problem → Working Solution → Why Now / Insight → Product & Technical Moat → Traction / Model → Vision.
- **`showcase`:** Big Thesis → Hero UI Stage → 3 Signature Capabilities (1 per slide) → Craft/Speed Proof → Get Started.
- **`architecture`:** Context → End-to-End System SVG Map → Request/Data Lifecycle → Before/After Code Ergonomics → Reliability.

---

## 4. Build, Check & Surgical Repair (`~5s`)

Assemble and run headless browser QA + PDF export using the machine's installed Chrome/Edge:

```bash
node "<skill-dir>/scripts/build.mjs" --out pitch-output --title "<Project Name>" --lang <lang>
node "<skill-dir>/scripts/check.mjs" --out pitch-output --pdf
```

- If `build.mjs` prints `[ANTI-SLOP WARNINGS]` or `check.mjs` prints `[FAIL]` on specific slide(s):
  1. Inspect `pitch-output/work/qa-slides/slide-XX.png` **only** for the failed slide(s).
  2. Edit **only** the affected `work/slides/XX-*.html` file(s) (shorten copy, shorten code line, or adjust SVG `viewBox`).
  3. Re-run `build.mjs` and `check.mjs --pdf` (maximum **2** repair passes).

---

## 5. Deliver

Confirm `pitch-output/` has `pitch.html`, `pitch.pdf`, and `pitch-notes.md`. In 2–3 concise sentences, report the output paths, summarize the extracted Design DNA, and remind the user of the live stage keys inside `pitch.html`: **`F`** (Fullscreen), **`S`** (Speaker HUD + live timer), and **`G`** (Slide Grid).
