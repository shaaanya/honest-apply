#!/usr/bin/env node
// Mechanical lint for application messages (cover letters, DMs, emails, form fields).
// Catches only failures that are regex-checkable. Semantic failures (CV recap,
// no argument, could-go-to-any-employer) are the rubric's job, see references/message-craft.md.
//
//   node lint-message.mjs [--format dm|email|letter|form-field] <file>...
//   node lint-message.mjs --corpus applications     report over every saved message + recycled lines
//   node lint-message.mjs --selftest                gold passes, negatives trip their rules
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { spawnSync } from 'child_process';
import { tmpdir } from 'os';

const L = '[\\p{L}\\p{N}]';
const w = (s) => `(?<!${L})(?:${s})(?!${L})`; // \b does not work on Cyrillic

// id, severity, pattern, message. House style: edit, add or drop rules to match your own voice.
const RULES = [
  ['colon', 'error', null, 'colon in prose, house rule: never use ":"'],
  ['em-dash', 'error', /—|\s–\s/u, 'em/en dash, house rule: period or comma instead'],
  ['banned-opener', 'error', new RegExp(`^\\s*(?:${[
    'I am writing to', 'I am excited', "I'm excited", 'I would like to express',
    'Меня заинтересовала', 'Хочу выразить', 'Dear Sir'].join('|')})`, 'iu'), 'banned opener'],
  ['test-task', 'error', /тестов(?:ое|ого|ым) задани|test task|take-home/iu, 'never offer a test task'],
  ['loc-stat', 'error', /\d+\s*(?:k|к|тыс\.?)?\s*(?:lines|строк)|lines of code/iu, 'lines of code is not evidence'],
  ['company-flattery', 'error', /stood out to me|what stood out|I admire|innovative approach|восхища|меня привлекла ваш|вдохновил[аи]? ваш/iu, 'describes/flatters the employer instead of stating own fact'],
  ['jd-echo', 'error', /близка половина|half of your list|match(?:es)? (?:most|half) of|perfect (?:fit|candidate)|идеально подхожу/iu, 'echoes the JD or self-assesses the fit instead of showing evidence'],
  ['solo-thesis', 'error', /(?:Свой|Своё|Свою|Мой|Моё|Мою)\s+[^.\n]{0,40}?\s+я\s+[^.\n]{0,20}?\s+один(?![\p{L}\p{N}])|(?:Свой|Своё|Свою|Мой|Моё|Мою)\s+[^.\n]{0,40}?\s+(?:вёл|делал|сделал|написал|разработал)\s+один(?![\p{L}\p{N}])/iu, 'thesis line claiming solo ownership ("Свой X я сделал один"), state the facts about the work'],
  ['project-on-db', 'error', new RegExp(`(?:проекте|сервисе|приложении|продукте)\\s+на\\s+(?:PostgreSQL|Postgres|MongoDB|MS SQL(?: Server)?|Kafka|Redis|MySQL)${'(?!' + L + ')'}`, 'iu'), 'a project is not "on" a database ("проекте на PostgreSQL"), name the stack the project is built with, then the DB it stores in'],
  ['wrote-on-tech', 'error', /(?:я\s+)?(?:написал|написала|писал|писала|сделал|сделала)\s+на\s+(?:C#|Go|Python|Java|Kotlin|ASP|\.NET|TypeScript|React|Rust)/iu, 'nobody says "я написал на <tech>" in Russian, say what the thing is built with ("бэкенд на ASP.NET Core") or what was done ("занимался бэкендом")'],
  ['slang', 'warn', new RegExp(`${w('Потом сам')}|${w('Ещё перевёл')}|${w('разогнал')}|${w('сидел в')}`, 'iu'), 'street-talk register, use a neutral verb'],
  ['generic-close', 'error', /обсудить детали\.?\s*$|look forward to hearing|at your earliest convenience/imu, 'formulaic close; name the company in messages, omit a sign-off in factual answers'],
  ['gap-admission', 'warn', /опыта (?:с|в|работы с) [^.]{0,30}нет|не имею опыта|не работал[аи]? с|пока не (?:писал|работал)|don't have experience|no experience with/iu, 'gap admission (one bridge line max, never for a must-have)'],
  // Wikipedia:Signs_of_AI_writing (2026-12-09 snapshot). Only regex-checkable signs; the rest is in message-craft.md section 4a.
  ['ai-isms', 'warn', new RegExp(['delve','leverag(?:e|ed|ing)','spearhead','pivotal','intricate|intricacies','showcas(?:e|es|ing)','realm','boasts?','robust','seamless','synergy','passionate about','bolster(?:ed|ing)?','crucial','tapestry','testament','vibrant','enduring','garner(?:ed|s)?','interplay','meticulously','multifaceted','underscor(?:e|es|ed|ing)','fostering|foster','emphasi[sz]ing','align(?:s|ed)? with','prioriti[sz]e','dependable','universally','quietly'].map(w).join('|'), 'iu'), 'AI vocabulary (Wikipedia signs list), use the plain word or the concrete fact'],
  ['neg-parallel', 'warn', /not (?:only|just|merely)\b[^.\n]{0,80}\b(?:but|also)\b|\b(?:it(?:'s| is)|this is|that's) not\b[^.\n]{0,60}[,;]\s*(?:it(?:'s| is)|but)\b|\bno [^.\n,]{1,20}, no [^.\n,]{1,20}, (?:just|only)\b|не (?:просто|только)[^.\n]{0,60}(?:\sа\s|\sно\s)/iu, 'negative parallelism ("not just X, but Y"), state Y directly'],
  ['copula-avoid', 'warn', /\b(?:serves|stands|acts|functions) as (?:a|an|the)\b|\bmarks? (?:a|the) (?:shift|turning|milestone)/iu, 'avoids plain "is/was" ("serves as"), write "is"'],
  ['significance', 'warn', /testament to|plays? an? (?:vital|crucial|key|pivotal|significant) role|rich tapestry|ever-evolving|evolving landscape|broader (?:landscape|context|trend)|lasting (?:impact|legacy)|in today's (?:fast|world|landscape)/iu, 'inflated significance or legacy language'],
  ['ing-tail', 'warn', /,\s+(?:highlighting|underscoring|showcasing|emphasizing|reflecting|contributing to|fostering|demonstrating|illustrating)\b/iu, 'trailing "-ing" phrase adding vague analysis, cut it or state the result'],
  ['vague-attribution', 'warn', /\b(?:experts (?:say|believe|agree)|industry (?:reports|observers)|observers note|many (?:believe|consider)|it is widely (?:known|believed))\b/iu, 'vague attribution, name the source or drop it'],
  ['disclaimer', 'warn', /it(?:'s| is) (?:important|worth) (?:to )?not(?:e|ing)\b|should not be confused with|\bit is worth mentioning\b/iu, 'didactic disclaimer'],
  ['chat-leak', 'error', /as an ai\b|language model|I hope this helps|let me know if (?:you|there)|certainly!|great question/iu, 'chatbot correspondence left in the text'],
  ['challenges-formula', 'warn', /despite (?:its|these|the) [^.\n]{0,40}(?:challenges|faces)|future (?:prospects|outlook)\b/iu, '"Despite... faces challenges / future prospects" formula'],
  ['markup-leak', 'error', /\*\*[^*\n]+\*\*|```|^\s*---+\s*$|\p{Extended_Pictographic}|contentReference|oaicite|utm_source=/mu, 'markdown, emoji or tool artifacts in application text'],
  ['curly-quotes', 'warn', /[\u201c\u201d\u2019]/u, 'curly quotes or apostrophes, use straight ones in plain-text answers'],
  ['transition-open', 'warn', /(?:^|[.!?]\s+)(?:Additionally|Moreover|Furthermore|Notably|Importantly|In conclusion|In summary|Overall),/mu, 'formulaic sentence-opening transition or summary'],
];
const LIMITS = { dm: 150, email: 200, letter: 250, 'form-field': null };

// Structure lines, not prose: email headers, form-field headings.
const HEADER = /^\s*(?:To|Subject|Resume|Кому|Тема|Резюме)\s*:|^\s*#/iu;

export function body(text) {
  return text.split('\n').filter((l) => !HEADER.test(l)).join('\n');
}

export function lint(text, format = 'dm') {
  const b = body(text).replace(/https?:\/\/\S+/g, 'URL');
  const out = [];
  if (!b.trim()) out.push({ id: 'empty', sev: 'error', msg: 'no application prose to check', hit: '' });
  for (const [id, sev, re, msg] of RULES) {
    // Factual answers may need to state a gap or describe a requested test task.
    if (format === 'form-field' && ['gap-admission', 'test-task'].includes(id)) continue;
    if (id === 'colon') {
      const m = b.match(/[^\n]{0,25}:[^\n]{0,15}/u);
      if (m) out.push({ id, sev, msg, hit: m[0].trim() });
    } else {
      const m = b.match(re);
      if (m) out.push({ id, sev, msg, hit: (m[0] || '').trim().slice(0, 60) });
    }
  }
  const words = b.split(/\s+/).filter(Boolean).length;
  const max = LIMITS[format];
  if (max != null && words > max) out.push({ id: 'over-length', sev: 'warn', msg: `${words} words, ${format} cap ${max}`, hit: '' });
  return out;
}

const fmtOf = (f) => (/answers/.test(path.basename(f)) ? 'form-field' : /cover_letter/.test(f) ? 'letter' : 'dm');

function show(file, issues) {
  if (!issues.length) return console.log(`ok    ${file}`);
  for (const i of issues) console.log(`${i.sev === 'error' ? 'ERROR' : 'warn '} ${file} [${i.id}] ${i.msg}${i.hit ? ` <- "${i.hit}"` : ''}`);
}

function selftest() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const { cases } = JSON.parse(fs.readFileSync(path.join(here, '../references/gold/cases.json'), 'utf8'));
  let fail = 0;
  const check = (label, ok, detail) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : '  ' + detail}`); if (!ok) fail++; };
  const missing = (text, fmt, rules) => { const ids = lint(text, fmt).map((i) => i.id); return rules.filter((r) => !ids.includes(r)); };
  for (const c of cases) {
    const fmt = c.format;
    if (c.status === 'gold') {
      const errs = lint(c.final, fmt).filter((i) => i.sev === 'error' && !(c.lintIgnore || []).includes(i.id));
      check(`${c.id}: final has no errors`, !errs.length, errs.map((e) => e.id + ' "' + e.hit + '"').join(', '));
      for (const [key, rules] of [['original', c.originalExpectRules], ['overcorrected_draft', c.overcorrected_expectRules]]) {
        if (rules && c[key]) { const miss = missing(c[key], fmt, rules); check(`${c.id}: ${key} trips ${rules.join('+')}`, !miss.length, 'missed ' + miss.join(',')); }
      }
    } else if (c.expectRules?.length) {
      const miss = missing(c.original, fmt, c.expectRules);
      check(`${c.id}: trips ${c.expectRules.join('+')}`, !miss.length, 'missed ' + miss.join(','));
    } else {
      console.log(`skip  ${c.id}: semantic failure, rubric-only (${c.failure_classes.join(', ')})`);
    }
  }
  check('empty prose fails', lint('').some(i => i.id === 'empty'), 'empty input passed');
  check('form answer can state missing experience', !lint("I don't have experience with Terraform.", 'form-field').some(i => i.id === 'gap-admission'), 'factual gap warned');
  check('form answer can mention requested test task', !lint('I completed the take-home assessment.', 'form-field').some(i => i.id === 'test-task'), 'factual answer blocked');
  check('form answer has no invented default word cap', !lint('word '.repeat(401), 'form-field').some(i => i.id === 'over-length'), 'arbitrary field limit');
  const temporary = fs.mkdtempSync(path.join(tmpdir(), 'message-lint-'));
  try {
    const missingFile = path.join(temporary, 'missing.md');
    const cleanFile = path.join(temporary, 'message.md');
    fs.writeFileSync(cleanFile, 'I improved the payment dashboard.');
    const invoke = (...args) => spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...args], { encoding: 'utf8' });
    const missingResult = invoke(missingFile);
    check('CLI missing input fails explicitly', missingResult.status === 1 && missingResult.stderr.includes('cannot read'), 'missing file passed');
    const mixedResult = invoke(cleanFile, missingFile);
    check('CLI mixed existing and missing inputs fails', mixedResult.status === 1 && mixedResult.stdout.includes('ok'), 'missing input ignored');
    fs.writeFileSync(cleanFile, '# Answer\n');
    check('CLI heading-only file fails', invoke(cleanFile).status === 1, 'empty body passed');
    check('CLI invalid format fails', invoke('--format', 'unknown', cleanFile).status === 2, 'unknown format accepted');
  } finally {
    fs.rmSync(temporary, { recursive: true, force: true });
  }
  console.log(fail ? `\n${fail} FAILED` : '\nall checks passed');
  process.exit(fail ? 1 : 0);
}

function corpus(root) {
  const files = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/^(cover_letter\.txt|message\.md|telegram_message\.md)$/.test(e.name)) files.push(p);
    }
  })(root);
  const shingles = new Map();
  let errs = 0, warns = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const issues = lint(text, fmtOf(f));
    errs += issues.filter((i) => i.sev === 'error').length;
    warns += issues.filter((i) => i.sev === 'warn').length;
    for (const i of issues) if (i.sev === 'error') console.log(`ERROR ${f} [${i.id}] <- "${i.hit}"`);
    const toks = body(text).toLowerCase().replace(/https?:\/\/\S+/g, ' ').split(/[^\p{L}\p{N}#.+/]+/u).filter(Boolean);
    const seen = new Set();
    for (let k = 0; k + 5 <= toks.length; k++) seen.add(toks.slice(k, k + 5).join(' '));
    for (const s of seen) shingles.set(s, (shingles.get(s) || 0) + 1);
  }
  const recycled = [...shingles].filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 12);
  console.log(`\n${files.length} files, ${errs} errors, ${warns} warnings`);
  console.log('\nRecycled 5-word runs (in >=4 different messages). Reused boilerplate means the line was not chosen for this role:');
  for (const [s, n] of recycled) console.log(`  ${n}x  ${s}`);
}

const args = process.argv.slice(2);
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  if (args.includes('--selftest')) selftest();
  else if (args[0] === '--corpus') corpus(args[1] || 'applications');
  else {
    let fmt;
    const files = [];
    for (let i = 0; i < args.length; i++) args[i] === '--format' ? (fmt = args[++i]) : files.push(args[i]);
    if (fmt !== undefined && !Object.hasOwn(LIMITS, fmt)) { console.error('ERROR: unknown format: ' + fmt); process.exit(2); }
    if (args.includes('--format') && fmt === undefined) { console.error('ERROR: --format requires a value'); process.exit(2); }
    if (!files.length) { console.error('usage: lint-message.mjs [--format dm|email|letter|form-field] <file>... | --corpus <dir> | --selftest'); process.exit(2); }
    let bad = 0;
    for (const f of files) {
      try {
        const issues = lint(fs.readFileSync(f, 'utf8'), fmt || fmtOf(f));
        show(f, issues);
        bad += issues.filter((i) => i.sev === 'error').length;
      } catch (err) {
        console.error(`ERROR: cannot read ${f}: ${err.message}`);
        bad++;
      }
    }
    process.exit(bad ? 1 : 0);
  }
}
