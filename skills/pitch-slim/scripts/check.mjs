#!/usr/bin/env node
/**
 * pitch-slim/scripts/check.mjs
 * Browser QA + 1920x1080 PDF export using the already-installed Chrome / Edge.
 *  - Opens ONLY the locally generated pitch.html (file://), never a remote URL
 *  - All network access is blocked inside the browser (host resolver mapped to nothing)
 *  - Browser binary comes from a fixed list of standard install locations (no PATH / env lookups)
 *  - Arguments are passed as an array (no shell), all paths stay inside the workspace
 *
 * Usage: node check.mjs [--out pitch-output] [--shots]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const CWD = fs.realpathSync(process.cwd());

function isSafeSubpath(targetPath, basePath) {
  const rel = path.relative(basePath, targetPath);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

const args = process.argv.slice(2);
let outArg = 'pitch-output';
const wantAllShots = args.includes('--shots');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && args[i + 1]) { outArg = args[++i]; }
}

const outDir = path.resolve(CWD, outArg);
if (!isSafeSubpath(outDir, CWD)) {
  console.error('Error: --out directory must stay inside the current workspace.');
  process.exit(1);
}

const htmlPath = path.join(outDir, 'pitch.html');
if (!fs.existsSync(htmlPath) || fs.lstatSync(htmlPath).isSymbolicLink()) {
  console.error(`Error: ${path.relative(CWD, htmlPath)} not found. Run build.mjs first.`);
  process.exit(1);
}

const KNOWN_BROWSERS = process.platform === 'win32'
  ? [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'
    ]
  : process.platform === 'darwin'
    ? [
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
        '/Applications/Chromium.app/Contents/MacOS/Chromium'
      ]
    : [
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/microsoft-edge',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium',
        '/snap/bin/chromium'
      ];

const browser = KNOWN_BROWSERS.find(p => fs.existsSync(p));
if (!browser) {
  console.error('No installed Chrome, Edge, Brave or Chromium found — skipping PDF.');
  console.error('Fallback: open pitch.html and press P (or Ctrl+P → Save as PDF).');
  process.exit(2);
}

const profileDir = path.join(outDir, 'work', '.browser-profile');
fs.mkdirSync(profileDir, { recursive: true });
const baseUrl = pathToFileURL(htmlPath).href;

const BASE_FLAGS = [
  '--headless=new',
  '--disable-gpu',
  '--disable-extensions',
  '--disable-sync',
  '--disable-background-networking',
  '--disable-component-update',
  '--disable-default-apps',
  '--disable-crash-reporter',
  '--disable-breakpad',
  '--no-first-run',
  '--no-default-browser-check',
  '--host-resolver-rules=MAP * ~NOTFOUND',
  `--user-data-dir=${profileDir}`
];

let useNoSandbox = false;
function runBrowser(extra) {
  const flags = useNoSandbox ? [...BASE_FLAGS, '--no-sandbox'] : BASE_FLAGS;
  return execFileSync(browser, [...flags, ...extra], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60000,
    windowsHide: true
  });
}
// Some locked-down environments (containers, CI, agent sandboxes) cannot start
// Chrome's own sandbox. Retry once without it — we only ever load our local file.
function runBrowserWithFallback(extra) {
  try {
    return runBrowser(extra);
  } catch (e) {
    if (useNoSandbox) throw e;
    useNoSandbox = true;
    return runBrowser(extra);
  }
}

let exitCode = 0;
try {
  // 1. DOM QA across all slides in one launch
  const dom = runBrowserWithFallback([
    '--window-size=1920,1080',
    '--virtual-time-budget=3500',
    '--dump-dom',
    `${baseUrl}?qa=1`
  ]);
  const m = dom.match(/<script[^>]*id=["']qa-out["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m || !m[1].trim()) throw new Error('QA output block was empty in the rendered page.');

  const qa = JSON.parse(m[1]);
  let issueCount = 0;
  const failing = [];

  console.log(`QA checked ${qa.n} slides in ${path.basename(browser)}:`);
  for (const s of qa.slides) {
    const n = Number(s.n) || 0;
    const tag = String(s.src || `slide-${String(n).padStart(2, '0')}`);
    const num = String(n).padStart(2, '0');
    if (!s.issues.length && !s.warnings.length) {
      console.log(`  [OK]   #${num} (${tag}) — ${s.words}w`);
      continue;
    }
    for (const iss of s.issues) { issueCount++; console.log(`  [FAIL] #${num} (${tag}): ${iss}`); }
    for (const w of s.warnings) console.log(`  [WARN] #${num} (${tag}): ${w}`);
    if (s.issues.length && n >= 1 && n <= 200) failing.push(n);
  }
  for (const err of qa.errors || []) { issueCount++; console.log(`  [JS-ERR] ${err}`); }

  // 2. Screenshots only for failing slides (or all with --shots)
  const shots = wantAllShots ? qa.slides.map(s => Number(s.n)).filter(n => n >= 1 && n <= 200) : failing;
  if (shots.length) {
    const shotsDir = path.join(outDir, 'work', 'qa-slides');
    fs.mkdirSync(shotsDir, { recursive: true });
    for (const n of shots) {
      const file = path.join(shotsDir, `slide-${String(n).padStart(2, '0')}.png`);
      runBrowserWithFallback([
        '--window-size=1920,1080',
        '--hide-scrollbars',
        '--virtual-time-budget=2000',
        `--screenshot=${file}`,
        `${baseUrl}?shot=1&slide=${n}`
      ]);
      console.log(`  [SHOT] ${path.relative(CWD, file)}`);
    }
  }

  // 3. Always export the PDF so the user gets a deliverable even mid-repair
  const pdfPath = path.join(outDir, 'pitch.pdf');
  runBrowserWithFallback([
    '--no-pdf-header-footer',
    '--virtual-time-budget=2500',
    `--print-to-pdf=${pdfPath}`,
    baseUrl
  ]);
  if (fs.existsSync(pdfPath)) {
    const kb = Math.round(fs.statSync(pdfPath).size / 1024);
    console.log(`PDF exported -> ${path.relative(CWD, pdfPath)} (${kb} KB, ${qa.n} slides @ 1920x1080)`);
  } else {
    console.log('PDF export failed — fallback: open pitch.html and press P.');
    issueCount++;
  }

  if (issueCount > 0) {
    console.log(`\nQA Result: ${issueCount} issue(s). Edit ONLY the failing work/slides/ file(s), re-run build.mjs, then check.mjs.`);
    exitCode = 1;
  } else {
    console.log('\nQA Result: 0 issues — deck is stage-ready.');
  }
} catch (e) {
  console.error(`Browser check failed: ${String(e.message || e).split('\n')[0]}`);
  console.error('Fallback: open pitch.html and press P (or Ctrl+P → Save as PDF).');
  exitCode = 3;
} finally {
  try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
process.exit(exitCode);
