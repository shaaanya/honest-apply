#!/usr/bin/env node

/**
 * Adapted from career-ops (MIT, Copyright (c) 2026 Santiago Fernández de Valderrama),
 * https://github.com/santifer/career-ops. See THIRD_PARTY_NOTICES.md.
 *
 * Local PDF structure checks, not an ATS ranking or hiring prediction.
 * Usage: node verify-ats.mjs <cv.pdf> [--tex <cv.tex>] [--keywords "a,b,c"] [--json]
 * Exit 0 requires no critical issues and no unchecked source checks.
 */

import { execFileSync, spawnSync } from 'child_process';
import { readFileSync, statSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'fs';
import { isAbsolute, join, basename } from 'path';
import { tmpdir } from 'os';
import { fileURLToPath } from 'url';

const TEXT_MIN_CHARS = 300;

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const PHONE_CANDIDATE_RE = /\+?\(?\d[\d\s().-]{6,23}\d/g;
const PHONE_MIN_DIGITS = 9;
const PHONE_MAX_CANDIDATES = 50;

function hasPhoneNumber(text) {
  const candidates = text.match(PHONE_CANDIDATE_RE);
  if (!candidates) return false;
  for (const candidate of candidates.slice(0, PHONE_MAX_CANDIDATES)) {
    if ((candidate.match(/\d/g) || []).length >= PHONE_MIN_DIGITS) return true;
  }
  return false;
}

// Extraction makes reading order inspectable; it does not reproduce an employer parser.
function extractPdfText(pdfPath) {
  return execFileSync('pdftotext', ['-layout', pdfPath, '-'], { encoding: 'utf-8' });
}

/**
 * Check observable PDF structure and flag source-level layout risks.
 * @param {string} pdfText - `pdftotext -layout` output.
 * @param {string} texSource - the .tex source, or '' if unavailable.
 * @param {{keywords?: string|string[], role?: string}} [opts]
 */
function auditAts(pdfText, texSource, opts = {}) {
  const issues = [];
  const skipped = [];
  const add = (severity, message) => issues.push({ severity, message });

  // 1. Real, non-garbled text layer.
  const cidCount = (pdfText.match(/\(cid:/g) || []).length;
  const replacementCount = (pdfText.match(/\uFFFD/g) || []).length;
  if (pdfText.length < TEXT_MIN_CHARS) {
    add('critical', `Very little extractable text (${pdfText.length} chars, expected >= ${TEXT_MIN_CHARS}). The PDF may be image-based/rasterized.`);
  } else if (cidCount > 0 || replacementCount > 0) {
    add('critical', `Garbled text extraction: ${cidCount} "(cid:" glyph(s), ${replacementCount} replacement character(s). A font is not embedding/mapping correctly for text extraction.`);
  }

  // 2. Standard section headings, each present as its own line (matches how
  // \section renders in this template — a bare heading line, not prose that
  // happens to mention the word).
  const lines = pdfText.split('\n').map(l => l.trim()).filter(Boolean);
  const isHeadingLine = re => lines.some(l => re.test(l));
  const required = [
    { name: 'Experience', re: /^((work\s+)?experience|опыт(\s+работы)?|досвід(\s+роботи)?)$/i }, // Russian CVs use ОПЫТ РАБОТЫ / ОБРАЗОВАНИЕ / НАВЫКИ, Ukrainian ДОСВІД РОБОТИ / ОСВІТА / НАВИЧКИ
    { name: 'Education', re: /^(education|образование|освіта)$/i },
    { name: 'Skills', re: /^((technical\s+)?skills|навыки|навички)$/i },
  ];
  const missing = required.filter(s => !isHeadingLine(s.re));
  if (missing.length) {
    add(missing.length >= 2 ? 'critical' : 'warning',
      `Missing standard section heading line(s): ${missing.map(s => s.name).join(', ')}. Confirm section labels and extracted reading order manually.`);
  }

  // 3. Contact info present as literal text (not just inside a hyperlink
  // annotation with different visible text).
  const hasEmail = EMAIL_RE.test(pdfText);
  const hasPhone = hasPhoneNumber(pdfText);
  if (!hasEmail) add('critical', 'No email address found as literal text. An email reachable only via a hyperlink/icon (not the text itself) is absent from this text extraction.');
  if (!hasPhone) add('info', 'No phone number detected as literal text (optional, but many ATS intake forms expect one).');

  // 4. Layout: no tabular / multicol in the .tex source. A tabular SKILLS
  // block was previously confirmed (by this skill's own template history) to
  // extract broken or out-of-order in real ATS tools.
  if (texSource) {
    const tabularCount = (texSource.match(/\\begin\{tabular\}/g) || []).length;
    const multicol = /\\usepackage(?:\[[^\]]*\])?\{multicol\}|\\begin\{multicols\}/.test(texSource);
    if (tabularCount > 0) {
      add('critical', `Found ${tabularCount} tabular block(s) in the .tex source. This violates the single-column template rule; inspect extraction and use normal text flow.`);
    }
    if (multicol) {
      add('warning', 'multicol package/environment found in the .tex source. Multi-column layouts risk scrambled reading order in ATS extraction.');
    }
    if (/\\color(?:box)?\{white\}|\\textcolor\{white\}/.test(texSource)) {
      add('critical', 'White-colored text found in .tex source. Inspect for hidden content; never use hidden keyword stuffing.');
    }
  } else {
    skipped.push('Source layout and hidden-text checks: no .tex source available.');
  }

  // Literal keyword presence only: no skill, relevance, or screening inference.
  let keywordCoverage = null;
  const kwList = [];
  if (Array.isArray(opts.keywords)) kwList.push(...opts.keywords);
  else if (typeof opts.keywords === 'string' && opts.keywords) kwList.push(...opts.keywords.split(','));
  if (opts.role) kwList.push(...String(opts.role).split(/[,/]|\band\b/i));
  const keywords = [...new Set(kwList.map(k => k.trim()).filter(k => k.length >= 2))];
  if (keywords.length) {
    const haystack = pdfText.toLowerCase();
    const found = keywords.filter(k => haystack.includes(k.toLowerCase()));
    keywordCoverage = {
      total: keywords.length,
      found: found.length,
      missing: keywords.filter(k => !found.includes(k)),
    };
  }

  return { issues, skipped, keywordCoverage };
}

function isPass(result) {
  return !result.skipped.length && !result.issues.some(i => i.severity === 'critical');
}

export { auditAts, isPass, extractPdfText };

// ── Self-test ────────────────────────────────────────────────────────

function runSelfTest() {
  let passed = 0, failed = 0;
  const check = (label, cond) => { if (cond) passed++; else { failed++; console.log(`  FAIL: ${label}`); } };
  const hasIssue = (issues, substr) => issues.some(i => i.message.toLowerCase().includes(substr.toLowerCase()));
  const hasCritical = issues => issues.some(i => i.severity === 'critical');

  const cleanText = `John Smith
john.smith@example.com | +1 415 555 0100 | San Francisco, CA

SUMMARY
Senior backend engineer with a decade of experience designing reliable, high-throughput distributed systems.

EXPERIENCE
Staff Engineer, Acme Corp (2020-present)
Built and operated the core payments platform, reducing incident rates across multiple teams.

PROJECTS
Open-source tracing toolkit adopted by several teams for latency debugging.

EDUCATION
B.S. Computer Science, State University, 2018

SKILLS
Python, Kubernetes, Docker, PostgreSQL, distributed systems, CI/CD pipelines

CERTIFICATIONS
Certified Kubernetes Administrator (CNCF), 2022
`;
  const cleanTex = '\\usepackage{times}\n\\begin{document}\\end{document}';

  const clean = auditAts(cleanText, cleanTex);
  check('no ATS score or grade is returned', !('score' in clean) && !('grade' in clean));
  check('clean CV has no critical issues', !hasCritical(clean.issues));
  check('clean CV passes the default gate', isPass(clean));

  const noSections = auditAts(cleanText.replace(/^EDUCATION$/m, '').replace(/^SKILLS$/m, ''), cleanTex);
  check('missing Education+Skills is flagged', hasIssue(noSections.issues, 'Education') && hasIssue(noSections.issues, 'Skills'));
  check('missing two required sections is critical', hasCritical(noSections.issues));

  const tabularTex = '\\usepackage{times}\n\\begin{tabular}{ll}Python & Kubernetes\\end{tabular}';
  const tabularCv = auditAts(cleanText, tabularTex);
  check('tabular layout is flagged', hasIssue(tabularCv.issues, 'tabular'));
  check('tabular layout is critical', hasCritical(tabularCv.issues));

  const houseFont = auditAts(cleanText, '\\documentclass{resume}');
  check('house font needs no package whitelist', isPass(houseFont) && !hasIssue(houseFont.issues, 'font'));
  const withoutOptional = auditAts(cleanText.replace(/^SUMMARY$/m, '').replace(/^PROJECTS$/m, '').replace(/^CERTIFICATIONS$/m, ''), cleanTex);
  check('optional sections do not affect pass', isPass(withoutOptional));

  const noEmailText = cleanText.replace('john.smith@example.com', 'reach me directly');
  const noEmail = auditAts(noEmailText, cleanTex);
  check('missing email is flagged', hasIssue(noEmail.issues, 'no email'));
  check('missing email is critical', hasCritical(noEmail.issues));

  const garbled = auditAts(cleanText + '(cid:12)(cid:34)', cleanTex);
  check('cid glyphs are flagged as critical', hasCritical(garbled.issues) && hasIssue(garbled.issues, 'garbled'));

  const hiddenTex = cleanTex + '\\textcolor{white}{python kubernetes aws rust golang}';
  const hidden = auditAts(cleanText, hiddenTex);
  check('hidden white text in .tex is flagged', hasIssue(hidden.issues, 'hidden'));

  const yearRangeOnly = auditAts(
    'EXPERIENCE\nEDUCATION\nSKILLS\njane@example.com. Employed 2019 - 2024 building systems.',
    cleanTex
  );
  check('a bare year range is not counted as a phone', hasIssue(yearRangeOnly.issues, 'no phone number'));
  check('a real phone number is detected', !hasIssue(clean.issues, 'no phone number'));

  const noTexProvided = auditAts(cleanText, '');
  check('missing source is explicitly unchecked', noTexProvided.skipped.length === 1);
  check('unchecked source is not a full pass', !isPass(noTexProvided));

  const withKeywords = auditAts(cleanText, cleanTex, { keywords: 'python, kubernetes, rust' });
  check('keyword coverage computed when supplied', withKeywords.keywordCoverage !== null);
  check('literal keyword counts are correct (2/3)', withKeywords.keywordCoverage.found === 2 && withKeywords.keywordCoverage.total === 3);
  check('missing keyword is listed', withKeywords.keywordCoverage.missing.includes('rust'));
  check('supplying keywords does not change structural pass', isPass(withKeywords) === isPass(clean));

  const temporary = mkdtempSync(join(tmpdir(), 'pdf-structure-'));
  try {
    const pdf = join(temporary, 'cv.pdf');
    writeFileSync(pdf, 'source validation runs before PDF extraction');
    const invoke = (...args) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { encoding: 'utf8' });
    const missingSource = invoke(pdf, '--tex', join(temporary, 'missing.tex'));
    check('CLI explicit missing source fails before extraction', missingSource.status === 1 && missingSource.stderr.includes('cannot read .tex source'));
    const tex = join(temporary, 'cv.tex');
    writeFileSync(tex, '   ');
    const emptySource = invoke(pdf, '--tex', tex);
    check('CLI empty source fails', emptySource.status === 1 && emptySource.stderr.includes('source is empty'));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  console.log(`\nverify-ats self-test: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

// ── CLI ──────────────────────────────────────────────────────────────

function printHuman(result, file) {
  const pass = isPass(result);
  console.log(`Local PDF structure check: ${file}`);
  if (result.issues.length) {
    console.log('\nIssues:');
    for (const i of result.issues) console.log(`  [${i.severity}] ${i.message}`);
  }
  for (const item of result.skipped) console.log(`  [unchecked] ${item}`);
  if (result.keywordCoverage) {
    const k = result.keywordCoverage;
    console.log(`\nLiteral keywords present: ${k.found}/${k.total} (advisory)`);
    if (k.missing.length) console.log(`  Missing: ${k.missing.join(', ')}`);
  }
  console.log(`\nLocal structure check ${pass ? 'passed' : result.skipped.length ? 'incomplete' : 'failed'}: ${file}. Manual visual, reading-order, and fact review still required.`);
}

const args = process.argv.slice(2);

if (args.includes('--self-test')) {
  runSelfTest();
} else {
  let pdfArg = '', texArg = '', keywords = '', role = '', asJson = false;
  const missingValue = t => t === undefined || t.startsWith('-');

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--tex') {
      if (missingValue(args[i + 1])) { console.error('ERROR: --tex requires a path'); process.exit(1); }
      texArg = args[++i];
    } else if (arg === '--keywords') {
      if (missingValue(args[i + 1])) { console.error('ERROR: --keywords requires a comma-separated list'); process.exit(1); }
      keywords = args[++i];
    } else if (arg === '--role') {
      if (missingValue(args[i + 1])) { console.error('ERROR: --role requires a value'); process.exit(1); }
      role = args[++i];
    } else if (arg === '--json') {
      asJson = true;
    } else if (arg === '--help' || arg === '-h') {
      // handled below
    } else if (arg.startsWith('--')) {
      console.error(`ERROR: unknown option: ${arg}`);
      process.exit(1);
    } else if (!pdfArg) {
      pdfArg = arg;
    } else {
      console.error(`ERROR: unexpected extra positional argument: ${arg}`);
      process.exit(1);
    }
  }

  const helpRequested = args.includes('--help') || args.includes('-h');
  if (!pdfArg || helpRequested) {
    console.log(`Usage: node verify-ats.mjs <cv.pdf> [--tex <cv.tex>] [--keywords "a,b,c"] [--role "..."] [--json]

Checks extracted text and source-level layout risks. No ATS score or hiring
prediction. Exits 0 with no critical issues and no unchecked source checks.
Source defaults to the sibling .tex; an explicit --tex must be readable.`);
    process.exit(helpRequested ? 0 : 1);
  }

  const pdfPath = isAbsolute(pdfArg) ? pdfArg : join(process.cwd(), pdfArg);
  if (!existsSync(pdfPath) || !statSync(pdfPath).isFile()) {
    console.error(`ERROR: cannot read PDF: ${pdfArg}`);
    process.exit(1);
  }
  const texPath = texArg
    ? (isAbsolute(texArg) ? texArg : join(process.cwd(), texArg))
    : pdfPath.replace(/\.pdf$/i, '.tex');
  let texSource = '';
  try {
    if (texArg || existsSync(texPath)) {
      texSource = readFileSync(texPath, 'utf-8');
      if (!texSource.trim()) throw new Error('source is empty');
    }
  } catch (err) {
    console.error(`ERROR: cannot read .tex source ${texPath}: ${err.message}`);
    process.exit(1);
  }

  let pdfText;
  try {
    pdfText = extractPdfText(pdfPath);
  } catch (err) {
    console.error(`ERROR: pdftotext failed: ${err.message}`);
    process.exit(1);
  }

  const result = auditAts(pdfText, texSource, { keywords, role });
  const pass = isPass(result);
  const file = basename(pdfPath);

  if (asJson) {
    console.log(JSON.stringify({ file, pass, ...result }, null, 2));
  } else {
    printHuman(result, file);
  }
  process.exitCode = pass ? 0 : 1;
}
