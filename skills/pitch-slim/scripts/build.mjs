#!/usr/bin/env node
/**
 * pitch-slim/scripts/build.mjs
 * Pure Node.js (zero child_process, zero network) deck assembler & deterministic QA verifier.
 *  - Merges engine.html + work/theme.css + work/slides/*.html into pitch.html
 *  - Safely Base64-inlines workspace-local images (strict path & symlink containment)
 *  - Verifies WCAG theme contrast, broken images, SVG viewBoxes, code/text overflow budgets,
 *    and Anti-AI-Slop rules in <50ms
 *  - Auto-compiles pitch-notes.md from slide <aside class="notes"> + work/qna.md
 *
 * Usage: node build.mjs [--out pitch-output] [--title "Deck Title"] [--lang en]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_PATH = path.resolve(__dirname, '../assets/engine.html');
const CWD = fs.realpathSync(process.cwd());

function isSafeSubpath(targetPath, basePath) {
  const rel = path.relative(basePath, targetPath);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseHex(hex) {
  const m = String(hex || '').trim().match(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function contrastRatio(hexA, hexB) {
  const a = parseHex(hexA), b = parseHex(hexB);
  if (!a || !b) return null;
  const lum = rgb => {
    const [r, g, bl] = rgb.map(v => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const args = process.argv.slice(2);
let outArg = 'pitch-output';
let rawTitle = 'Pitch Deck';
let rawLang = 'en';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && args[i + 1]) { outArg = args[++i]; continue; }
  if (args[i] === '--title' && args[i + 1]) { rawTitle = args[++i]; continue; }
  if (args[i] === '--lang' && args[i + 1]) { rawLang = args[++i]; continue; }
}

const outDir = path.resolve(CWD, outArg);
if (!isSafeSubpath(outDir, CWD)) {
  console.error('Error: --out directory must stay inside the current workspace.');
  process.exit(1);
}

const safeLang = /^[a-zA-Z]{2,5}(-[a-zA-Z0-9]{2,8})?$/.test(rawLang) ? rawLang : 'en';
const safeTitle = escapeHtml(rawTitle.slice(0, 140));

const workDir = path.join(outDir, 'work');
const slidesDir = path.join(workDir, 'slides');

if (!fs.existsSync(slidesDir)) {
  console.error(`Error: Missing slides directory at ${path.relative(CWD, slidesDir)}`);
  process.exit(1);
}

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

function resolveSafeWorkspaceImage(src) {
  if (!src || /^(data:|#)/i.test(src)) return { kind: 'inline', file: null };
  if (/^https?:/i.test(src)) return { kind: 'external', file: null };
  const bases = [slidesDir, workDir, outDir, CWD];
  for (const base of bases) {
    const candidate = path.resolve(base, src);
    if (!fs.existsSync(candidate)) continue;
    try {
      const lst = fs.lstatSync(candidate);
      if (!lst.isFile() || lst.isSymbolicLink() || lst.size > 4 * 1024 * 1024) continue;
      const real = fs.realpathSync(candidate);
      if (!isSafeSubpath(real, CWD)) continue;
      const ext = path.extname(real).toLowerCase();
      if (!MIME[ext]) continue;
      return { kind: 'local', file: real };
    } catch {
      continue;
    }
  }
  return { kind: 'missing', file: null };
}

function stripTags(s) {
  return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function countNarrativeWords(rawSlide) {
  // Measure only slide-level headline/subtitle prose so rich UI mockups, tables,
  // charts, and comparison panels are never penalized or stripped down.
  const proseParts = [];
  for (const m of rawSlide.matchAll(/<(h1|h2)\b[^>]*>([\s\S]*?)<\/\1>/gi)) proseParts.push(stripTags(m[2]));
  for (const m of rawSlide.matchAll(/<p\b[^>]*class\s*=\s*["'][^"']*lede[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi)) proseParts.push(stripTags(m[1]));
  const text = proseParts.join(' ');
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.\-]*/gu) || []).length;
}

const slideFiles = fs.readdirSync(slidesDir)
  .filter(f => /^[a-zA-Z0-9._-]+\.html$/.test(f))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (!slideFiles.length) {
  console.error('Error: No .html slide files found.');
  process.exit(1);
}

const themeFile = path.join(workDir, 'theme.css');
const themeCss = (fs.existsSync(themeFile) && !fs.lstatSync(themeFile).isSymbolicLink())
  ? fs.readFileSync(themeFile, 'utf8').replace(/<\/style/gi, '').trim()
  : '';

const failures = [];
const warnings = [];

// Verify theme contrast ratios if hex colors are specified in theme.css
const themeTokens = {};
for (const m of themeCss.matchAll(/(--(?:bg|surface|fg|muted|accent))\s*:\s*(#[0-9a-fA-F]{3,6})\b/g)) {
  themeTokens[m[1]] = m[2];
}
if (themeTokens['--bg'] && themeTokens['--fg']) {
  const r = contrastRatio(themeTokens['--bg'], themeTokens['--fg']);
  if (r !== null && r < 4.5) failures.push(`theme.css: --fg on --bg contrast is too low (${r.toFixed(1)}:1, minimum 4.5:1)`);
}
if (themeTokens['--bg'] && themeTokens['--accent']) {
  const r = contrastRatio(themeTokens['--bg'], themeTokens['--accent']);
  if (r !== null && r < 3.0) warnings.push(`theme.css: --accent on --bg contrast is low (${r.toFixed(1)}:1, aim >= 3.0:1)`);
}

const assembledSlides = [];
const notesEntries = [];
let totalInlined = 0;

const BUZZ_RE = /\b(revolutioniz\w*|seamlessly|game[- ]changing|cutting[- ]edge|paradigm shift|streamline your workflow|çığır açan|kusursuz deneyim|yeni nesil çözüm)\b/i;

for (let idx = 0; idx < slideFiles.length; idx++) {
  const fname = slideFiles[idx];
  const fullSlidePath = path.join(slidesDir, fname);
  if (fs.lstatSync(fullSlidePath).isSymbolicLink()) continue;

  let raw = fs.readFileSync(fullSlidePath, 'utf8').trim();
  if (!/^<section\b/i.test(raw)) {
    failures.push(`${fname}: Slide must start with a <section class="slide ..."> root element`);
  }

  const hMatch = raw.match(/<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/i);
  const plainTitle = hMatch ? stripTags(hMatch[1]) : fname.replace(/\.html$/, '');
  const attrTitle = escapeHtml(plainTitle);

  if (plainTitle.length > 95) {
    failures.push(`${fname}: Headline too long (${plainTitle.length} chars, max 95) — shorten to prevent overflow`);
  }

  const slideNumLabel = `${String(idx + 1).padStart(2, '0')} / ${String(slideFiles.length).padStart(2, '0')}`;
  raw = raw.replace(/^<section\b([^>]*)>/i, (m, attrs) => {
    let next = attrs;
    if (!/\bclass\s*=/.test(next)) next += ' class="slide"';
    else if (!/\bslide\b/.test(next)) next = next.replace(/class\s*=\s*["']/, '$&slide ');
    if (!/\bdata-src\s*=/.test(next)) next += ` data-src="${escapeHtml(fname)}"`;
    if (!/\bdata-title\s*=/.test(next)) next += ` data-title="${attrTitle}"`;
    if (!/\bdata-brand\s*=/.test(next)) next += ` data-brand="${safeTitle}"`;
    if (!/\bdata-num\s*=/.test(next)) next += ` data-num="${slideNumLabel}"`;
    return `<section${next}>`;
  });

  // Check <pre> code blocks for horizontal & vertical overflow
  for (const pm of raw.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi)) {
    const codeLines = pm[1].replace(/<[^>]+>/g, '').split('\n');
    if (codeLines.length > 15) {
      failures.push(`${fname}: <pre> block has ${codeLines.length} lines (max 15) — trim code to prevent bottom clipping`);
    }
    const maxCols = Math.max(0, ...codeLines.map(l => l.length));
    if (maxCols > 86) {
      failures.push(`${fname}: <pre> line is ${maxCols} chars wide (max 86) — wrap/shorten to prevent horizontal clipping`);
    }
  }

  // Check <svg> elements have viewBox so they scale inside 1920x1080
  for (const sm of raw.matchAll(/<svg\b([^>]*)>/gi)) {
    if (!/\bviewBox\s*=/i.test(sm[1])) {
      failures.push(`${fname}: <svg> missing viewBox attribute — add viewBox="0 0 W H" so it scales cleanly`);
    }
  }

  // Check list density
  const liCount = [...raw.matchAll(/<li\b/gi)].length;
  if (liCount > 6) {
    failures.push(`${fname}: ${liCount} list items on one slide (max 6) — split slide or cut items`);
  }

  // Narrative prose budget (allows rich UI panels, tables, and charts inside the slide)
  const words = countNarrativeWords(raw);
  if (words > 85) {
    failures.push(`${fname}: Headline + subtitle prose is ${words} words (max 85) — keep top narrative punchy`);
  } else if (words > 60) {
    warnings.push(`${fname}: Headline + subtitle prose is ${words} words (target <= 55)`);
  }

  // Inline local images & catch broken/external images
  raw = raw.replace(/(<img\b[^>]*?\bsrc\s*=\s*["'])([^"']+)(["'][^>]*>)/gi, (full, pre, src, post) => {
    const res = resolveSafeWorkspaceImage(src.trim());
    if (res.kind === 'missing') {
      failures.push(`${fname}: Image file not found in workspace ("${src.trim()}")`);
      return full;
    }
    if (res.kind === 'external') {
      failures.push(`${fname}: External image URL disallowed for offline portability ("${src.trim()}")`);
      return full;
    }
    if (res.kind === 'local' && res.file) {
      const ext = path.extname(res.file).toLowerCase();
      const buf = fs.readFileSync(res.file);
      totalInlined++;
      return `${pre}data:${MIME[ext]};base64,${buf.toString('base64')}${post}`;
    }
    return full;
  });

  const timeMatch = raw.match(/\bdata-time\s*=\s*["']([0-9.]+)["']/i);
  const noteMatch = raw.match(/<aside\b[^>]*class\s*=\s*["'][^"']*notes[^"']*["'][^>]*>([\s\S]*?)<\/aside>/i);
  notesEntries.push({
    n: idx + 1,
    file: fname,
    words,
    title: plainTitle,
    seconds: timeMatch ? Number(timeMatch[1]) : 22,
    cue: noteMatch ? stripTags(noteMatch[1]) : ''
  });

  // Anti-AI-Slop checks
  const visibleCopy = raw.replace(/<aside\b[\s\S]*?<\/aside>/gi, '').replace(/<pre\b[\s\S]*?<\/pre>/gi, '');
  const buzz = visibleCopy.match(BUZZ_RE);
  if (buzz) warnings.push(`${fname}: AI buzzword ("${buzz[0]}") — replace with concrete product facts`);
  if (/[✨🚀🔥💡]\s*[A-ZÇĞİÖŞÜ0-9 -]{4,}/.test(visibleCopy)) {
    failures.push(`${fname}: Emoji pill-badge cliché detected — use plain .kicker instead`);
  }
  if (/radial-gradient\([^)]*(#8b5cf6|#7c3aed|#6366f1|purple|indigo|violet)/i.test(raw) && !/#8b5cf6|#7c3aed|#6366f1/i.test(themeCss)) {
    failures.push(`${fname}: Unprompted purple radial glow detected — stick to project Design DNA`);
  }
  if (/border-left\s*:\s*[3-8]px\s+solid/i.test(raw)) {
    warnings.push(`${fname}: Thick left-border callout cliché — prefer typographic hierarchy`);
  }

  assembledSlides.push(raw);
}

// Enforce mandatory closing slide (l-close) on the final slide
const lastSlideRaw = assembledSlides[assembledSlides.length - 1] || '';
const lastSlideName = slideFiles[slideFiles.length - 1] || 'last-slide';
if (assembledSlides.length >= 3 && !/\bl-close\b/.test(lastSlideRaw)) {
  failures.push(`${lastSlideName}: Final slide must be a dedicated closing slide (<section class="slide l-close">) with a memorable takeaway and Q&A / Demo sign-off`);
}

// Warn if deck overuses <pre> code blocks (hurts comprehension for non-technical audiences)
const codeSlideCount = assembledSlides.filter(s => /<pre\b/i.test(s)).length;
if (codeSlideCount > 1) {
  warnings.push(`Deck contains ${codeSlideCount} slides with <pre> code blocks — keep at most 1 technical slide unless --mode architecture was explicitly requested`);
}

let engine = fs.readFileSync(ENGINE_PATH, 'utf8');
engine = engine
  .replace('{{LANG}}', safeLang)
  .replace('{{TITLE}}', safeTitle)
  .replace('<!--PITCH:HEAD-->', '')
  .replace('/*PITCH:THEME*/', themeCss)
  .replace('<!--PITCH:SLIDES-->', assembledSlides.join('\n\n'));

fs.mkdirSync(outDir, { recursive: true });
const outHtmlPath = path.join(outDir, 'pitch.html');
fs.writeFileSync(outHtmlPath, engine, 'utf8');

const qnaPath = path.join(workDir, 'qna.md');
const qnaText = (fs.existsSync(qnaPath) && !fs.lstatSync(qnaPath).isSymbolicLink())
  ? fs.readFileSync(qnaPath, 'utf8').trim()
  : '';

let totalSec = 0;
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const mdLines = [
  `# ${rawTitle.slice(0, 140)} — Speaker Notes & Q&A`,
  '',
  '> Stage keys inside `pitch.html`: **`F`** Fullscreen · **`S`** Speaker HUD + Timer · **`G`** Slide Grid · **`P`** Print / Save `1920×1080` PDF.',
  '',
  '## Slide-by-Slide Script',
  ''
];
for (const item of notesEntries) {
  const start = fmt(totalSec);
  totalSec += item.seconds;
  const end = fmt(totalSec);
  mdLines.push(`### ${String(item.n).padStart(2, '0')}. ${item.title} (\`${start} – ${end}\`)`);
  mdLines.push(item.cue || '_Visual transition — let the slide speak._');
  mdLines.push('');
}
if (qnaText) mdLines.push('---', '', qnaText, '');

const notesOutPath = path.join(outDir, 'pitch-notes.md');
fs.writeFileSync(notesOutPath, mdLines.join('\n'), 'utf8');

console.log(`Built ${assembledSlides.length} slides -> ${path.relative(CWD, outHtmlPath)} (${Math.round(Buffer.byteLength(engine) / 1024)} KB, ${totalInlined} image(s) inlined)`);
console.log(`Compiled speaker notes -> ${path.relative(CWD, notesOutPath)} (target duration: ${fmt(totalSec)})`);
for (const item of notesEntries) {
  console.log(`  Slide #${String(item.n).padStart(2, '0')} (${item.file}) — ${item.words}w`);
}

if (warnings.length) {
  console.log('\n[WARNINGS]:');
  for (const w of warnings) console.log(`  ! ${w}`);
}

if (failures.length) {
  console.error(`\n[QA FAILED — ${failures.length} issue(s)]: Edit ONLY the affected slide file(s) and re-run build.mjs:`);
  for (const f of failures) console.error(`  x ${f}`);
  process.exit(1);
} else {
  console.log('\nQA Result: 0 issues — deck is stage-ready (press P inside pitch.html anytime to save 1920x1080 PDF).');
}
