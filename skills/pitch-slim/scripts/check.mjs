#!/usr/bin/env node
/**
 * pitch-slim/scripts/check.mjs
 * Zero-dependency browser QA + 1920x1080 PDF exporter using already-installed Chrome/Edge.
 *  - Runs ?qa=1 inside headless Chrome/Edge and prints text-only slide diagnostics
 *  - Captures screenshots ONLY for slides with layout issues (or all if --shots)
 *  - Prints pixel-accurate 1920x1080 pitch.pdf when clean (or when --pdf is passed)
 *
 * Usage: node check.mjs [--out pitch-output] [--pdf] [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
let outDir = path.resolve(process.cwd(), 'pitch-output');
let wantPdf = args.includes('--pdf');
const wantAllShots = args.includes('--shots');

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && args[i + 1]) { outDir = path.resolve(args[++i]); continue; }
}

const htmlPath = path.join(outDir, 'pitch.html');
if (!fs.existsSync(htmlPath)) {
  console.error(`Error: ${htmlPath} not found. Run build.mjs first.`);
  process.exit(1);
}

function findBrowser() {
  const envBin = process.env.PITCH_BROWSER || process.env.CHROME_PATH;
  if (envBin && fs.existsSync(envBin)) return envBin;

  const winCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'),
    'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'
  ];
  const macCandidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/Applications/Chromium.app/Contents/MacOS/Chromium'
  ];
  const linuxNames = ['google-chrome', 'google-chrome-stable', 'microsoft-edge', 'chromium-browser', 'chromium', 'brave-browser'];

  if (process.platform === 'win32') {
    const hit = winCandidates.find(p => p && fs.existsSync(p));
    if (hit) return hit;
  } else if (process.platform === 'darwin') {
    const hit = macCandidates.find(p => fs.existsSync(p));
    if (hit) return hit;
  } else {
    for (const bin of linuxNames) {
      try {
        const p = execFileSync('which', [bin], { encoding: 'utf8' }).trim();
        if (p) return p;
      } catch {}
    }
  }
  return null;
}

const browser = findBrowser();
if (!browser) {
  console.error('Error: No installed Chrome, Edge, Brave, or Chromium binary found.');
  process.exit(2);
}

const tmpProfile = path.join(outDir, 'work', '.browser-profile');
fs.mkdirSync(tmpProfile, { recursive: true });
const baseUrl = pathToFileURL(htmlPath).href;

function runBrowser(extraArgs) {
  return execFileSync(browser, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-crash-reporter',
    '--disable-breakpad',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--allow-file-access-from-files',
    `--user-data-dir=${tmpProfile}`,
    ...extraArgs
  ], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
}

try {
  // 1. Fast DOM QA pass across all slides in one browser launch
  const dom = runBrowser([
    '--window-size=1920,1080',
    '--virtual-time-budget=3500',
    '--dump-dom',
    `${baseUrl}?qa=1`
  ]);

  const m = dom.match(/<script[^>]*id=["']qa-out["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m || !m[1].trim()) {
    console.error('Error: QA output script block was empty in rendered DOM.');
    process.exit(3);
  }

  const qa = JSON.parse(m[1]);
  let issueCount = 0;
  const failingSlides = [];

  console.log(`QA Checked ${qa.n} slides using ${path.basename(browser)}:`);
  for (const s of qa.slides) {
    const tag = s.src || `slide-${String(s.n).padStart(2, '0')}`;
    if (!s.issues.length && !s.warnings.length) {
      console.log(`  [OK]   #${String(s.n).padStart(2, '0')} (${tag}) — ${s.words}w`);
    } else {
      for (const iss of s.issues) {
        issueCount++;
        console.log(`  [FAIL] #${String(s.n).padStart(2, '0')} (${tag}): ${iss}`);
      }
      for (const w of s.warnings) {
        console.log(`  [WARN] #${String(s.n).padStart(2, '0')} (${tag}): ${w}`);
      }
      if (s.issues.length) failingSlides.push(s.n);
    }
  }
  if (qa.errors && qa.errors.length) {
    for (const err of qa.errors) {
      issueCount++;
      console.log(`  [JS-ERR] ${err}`);
    }
  }

  // 2. Capture PNGs ONLY for failing slides (or all if --shots) to save vision tokens
  const shotsToTake = wantAllShots ? qa.slides.map(s => s.n) : failingSlides;
  if (shotsToTake.length) {
    const shotsDir = path.join(outDir, 'work', 'qa-slides');
    fs.mkdirSync(shotsDir, { recursive: true });
    for (const n of shotsToTake) {
      const shotFile = path.join(shotsDir, `slide-${String(n).padStart(2, '0')}.png`);
      runBrowser([
        '--window-size=1920,1080',
        '--hide-scrollbars',
        '--virtual-time-budget=2000',
        `--screenshot=${shotFile}`,
        `${baseUrl}?shot=1&slide=${n}`
      ]);
      console.log(`  [SHOT] Saved diagnostic screenshot -> ${shotFile}`);
    }
  }

  // 3. Export 1920x1080 PDF when clean or explicitly requested with --pdf
  if (wantPdf || issueCount === 0) {
    const pdfPath = path.join(outDir, 'pitch.pdf');
    runBrowser([
      '--no-pdf-header-footer',
      '--virtual-time-budget=2500',
      `--print-to-pdf=${pdfPath}`,
      baseUrl
    ]);
    if (fs.existsSync(pdfPath)) {
      const kb = Math.round(fs.statSync(pdfPath).size / 1024);
      console.log(`PDF Exported -> ${pdfPath} (${kb} KB, ${qa.n} slides @ 1920x1080)`);
    }
  }

  if (issueCount > 0) {
    console.log(`\nQA Result: ${issueCount} issue(s) found. Edit ONLY the failing file(s) under work/slides/, re-run build.mjs, then re-run check.mjs.`);
    process.exit(1);
  } else {
    console.log('\nQA Result: 0 issues — deck is stage-ready.');
  }
} finally {
  try { fs.rmSync(tmpProfile, { recursive: true, force: true }); } catch {}
}
