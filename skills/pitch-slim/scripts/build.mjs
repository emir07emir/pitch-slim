#!/usr/bin/env node
/**
 * pitch-slim/scripts/build.mjs
 * Instant deck assembler: merges engine.html + work/theme.css + work/slides/*.html,
 * auto-inlines local images as Base64 data URIs (0 LLM tokens wasted),
 * auto-generates pitch-notes.md from slide <aside class="notes"> + work/qna.md,
 * and runs an instant Anti-AI-Slop static check.
 *
 * Usage: node build.mjs [--out pitch-output] [--title "Deck Title"] [--lang en]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENGINE_PATH = path.resolve(__dirname, '../assets/engine.html');

const args = process.argv.slice(2);
let outDir = path.resolve(process.cwd(), 'pitch-output');
let title = 'Pitch Deck';
let lang = 'en';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--out' && args[i + 1]) { outDir = path.resolve(args[++i]); continue; }
  if (args[i] === '--title' && args[i + 1]) { title = args[++i]; continue; }
  if (args[i] === '--lang' && args[i + 1]) { lang = args[++i]; continue; }
}

const workDir = path.join(outDir, 'work');
const slidesDir = path.join(workDir, 'slides');

if (!fs.existsSync(slidesDir)) {
  console.error(`Error: Missing slides directory at ${slidesDir}`);
  process.exit(1);
}

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function resolveAsset(src) {
  if (!src || /^(data:|https?:|blob:|#)/i.test(src)) return null;
  const candidates = [
    path.resolve(slidesDir, src),
    path.resolve(workDir, src),
    path.resolve(outDir, src),
    path.resolve(process.cwd(), src)
  ];
  if (path.isAbsolute(src) && fs.existsSync(src)) return src;
  return candidates.find(p => fs.existsSync(p) && fs.statSync(p).isFile()) || null;
}

function inlineImages(html) {
  let inlinedCount = 0;
  const out = html.replace(/(<img\b[^>]*?\bsrc\s*=\s*["'])([^"']+)(["'][^>]*>)/gi, (full, pre, src, post) => {
    const file = resolveAsset(src.trim());
    if (!file) return full;
    const ext = path.extname(file).toLowerCase();
    const mime = MIME[ext];
    if (!mime) return full;
    const buf = fs.readFileSync(file);
    inlinedCount++;
    return `${pre}data:${mime};base64,${buf.toString('base64')}${post}`;
  });
  return { html: out, inlinedCount };
}

function stripTags(s) {
  return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

const slideFiles = fs.readdirSync(slidesDir)
  .filter(f => f.endsWith('.html'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (!slideFiles.length) {
  console.error(`Error: No .html slide files found in ${slidesDir}`);
  process.exit(1);
}

const headHtml = fs.existsSync(path.join(workDir, 'head.html'))
  ? fs.readFileSync(path.join(workDir, 'head.html'), 'utf8').trim()
  : '';
const themeCss = fs.existsSync(path.join(workDir, 'theme.css'))
  ? fs.readFileSync(path.join(workDir, 'theme.css'), 'utf8').trim()
  : '';

const assembledSlides = [];
const notesEntries = [];
const slopWarnings = [];
let totalInlined = 0;

const BUZZ_RE = /\b(revolutioniz\w*|seamlessly|game[- ]changing|cutting[- ]edge|paradigm shift|supercharg\w* empower\w*|streamline your workflow|çığır açan|kusursuz deneyim|yeni nesil çözüm)\b/i;

for (let idx = 0; idx < slideFiles.length; idx++) {
  const fname = slideFiles[idx];
  let raw = fs.readFileSync(path.join(slidesDir, fname), 'utf8').trim();

  // Ensure outer <section class="slide ..."> carries data-src and data-title
  const hMatch = raw.match(/<h[1-2][^>]*>([\s\S]*?)<\/h[1-2]>/i);
  const autoTitle = hMatch ? stripTags(hMatch[1]).replace(/"/g, '&quot;') : fname.replace(/\.html$/, '');

  raw = raw.replace(/^<section\b([^>]*)>/i, (m, attrs) => {
    let next = attrs;
    if (!/\bclass\s*=/.test(next)) next += ' class="slide"';
    else if (!/\bslide\b/.test(next)) next = next.replace(/class\s*=\s*["']/, '$&slide ');
    if (!/\bdata-src\s*=/.test(next)) next += ` data-src="${fname}"`;
    if (!/\bdata-title\s*=/.test(next)) next += ` data-title="${autoTitle}"`;
    return `<section${next}>`;
  });

  // Extract speaker notes & timing before inlining
  const timeMatch = raw.match(/\bdata-time\s*=\s*["']([0-9.]+)["']/i);
  const noteMatch = raw.match(/<aside\b[^>]*class\s*=\s*["'][^"']*notes[^"']*["'][^>]*>([\s\S]*?)<\/aside>/i);
  notesEntries.push({
    n: idx + 1,
    file: fname,
    title: stripTags(autoTitle),
    seconds: timeMatch ? Number(timeMatch[1]) : 22,
    cue: noteMatch ? stripTags(noteMatch[1]) : ''
  });

  // Fast Anti-AI-Slop checks per slide
  const visibleCopy = raw.replace(/<aside\b[\s\S]*?<\/aside>/gi, '').replace(/<pre\b[\s\S]*?<\/pre>/gi, '');
  const buzz = visibleCopy.match(BUZZ_RE);
  if (buzz) slopWarnings.push(`${fname}: AI buzzword detected ("${buzz[0]}") — rewrite with concrete facts`);
  if (/[✨🚀🔥💡]\s*[A-ZÇĞİÖŞÜ0-9 -]{4,}/.test(visibleCopy)) {
    slopWarnings.push(`${fname}: Emoji pill-badge cliché detected — use clean .kicker text instead`);
  }
  if (/radial-gradient\([^)]*(#8b5cf6|#7c3aed|#6366f1|purple|indigo|violet)/i.test(raw) && !/#8b5cf6|#7c3aed|#6366f1/i.test(themeCss)) {
    slopWarnings.push(`${fname}: Unprompted purple radial glow detected — stick to project Design DNA`);
  }
  if (/border-left\s*:\s*[3-8]px\s+solid/i.test(raw)) {
    slopWarnings.push(`${fname}: Thick left-border callout cliché detected — use typographic hierarchy instead`);
  }

  const { html: withImages, inlinedCount } = inlineImages(raw);
  totalInlined += inlinedCount;
  assembledSlides.push(withImages);
}

let engine = fs.readFileSync(ENGINE_PATH, 'utf8');
engine = engine
  .replace('{{LANG}}', lang)
  .replace('{{TITLE}}', title.replace(/</g, '&lt;'))
  .replace('<!--PITCH:HEAD-->', headHtml)
  .replace('/*PITCH:THEME*/', themeCss)
  .replace('<!--PITCH:SLIDES-->', assembledSlides.join('\n\n'));

fs.mkdirSync(outDir, { recursive: true });
const outHtmlPath = path.join(outDir, 'pitch.html');
fs.writeFileSync(outHtmlPath, engine, 'utf8');

// Auto-compile pitch-notes.md so the agent never duplicates speaker notes
const qnaPath = path.join(workDir, 'qna.md');
const qnaText = fs.existsSync(qnaPath) ? fs.readFileSync(qnaPath, 'utf8').trim() : '';
let totalSec = 0;
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const mdLines = [
  `# ${title} — Speaker Notes & Q&A`,
  '',
  `> Press **\`S\`** inside \`pitch.html\` to open the live Speaker HUD timer, **\`F\`** for Fullscreen, and **\`G\`** for Grid Overview.`,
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
if (qnaText) {
  mdLines.push('---', '', qnaText, '');
}
const notesOutPath = path.join(outDir, 'pitch-notes.md');
fs.writeFileSync(notesOutPath, mdLines.join('\n'), 'utf8');

console.log(`Built ${slideFiles.length} slides -> ${outHtmlPath} (${Math.round(Buffer.byteLength(engine) / 1024)} KB, ${totalInlined} image(s) inlined)`);
console.log(`Compiled speaker notes -> ${notesOutPath} (total target duration: ${fmt(totalSec)})`);
if (slopWarnings.length) {
  console.log('\n[ANTI-SLOP WARNINGS — fix only affected slide files]:');
  for (const w of slopWarnings) console.log(`  ! ${w}`);
}
