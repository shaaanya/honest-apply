# Verify the actual outputs

Verify every file created or changed in the requested scope. Do not require
unrequested CVs, letters or review reports. A critique that modifies a CV must
rebuild and inspect its PDF; a read-only critique must not modify the CV.
A chat-only factual answer needs the checks in section 1, not a saved artifact.

## 1. Meaning, facts and field constraints

- Trace each material candidate claim to current KB evidence and its limits.
  Search relevant `notes.md` corrections and restrictions. Do not infer an
  earned degree, seniority, ownership, metric, direct tool experience or
  disclosure permission. Contradictions remain unresolved until clarified.
- Company-specific statements need a reliable source; independent company
  research is appropriate when a claim goes beyond the supplied posting.
  No invented personal motivation or praise masquerading as evidence.
- Match actual hiring needs and requested format. Factual answers lead with
  the answer, including honest gaps. Technical details that prove competence
  must survive editing. No CV summary section; the 1-2 line headline from tailoring.md is required unless skipped there.
- Respect exact field limits; check the final text, including greeting and
  paragraph breaks where counted. Legal, immigration, salary, availability,
  demographic and other material personal answers require confirmed values
  valid for this application. Historical values are not permanent permission.
- Re-check Met/Partial/Missing against evidence. Acceptance of a gap does not
  make it Met. If a fix is reported as applied, confirm it in the actual draft.

## 2. Saved application prose

Run from repo root, using only actual files in scope:

```bash
node .claude/skills/cv-tailoring/scripts/lint-message.mjs --format letter applications/<date>/<company>/<role>/cover_letter.txt
node .claude/skills/cv-tailoring/scripts/lint-message.mjs --format form-field applications/<date>/<company>/<role>/answers.md
```

Choose `dm`, `email`, `letter` or `form-field` as appropriate; run only the
applicable command. Missing files are failures, not clean lint. Mixed-format
files need their relevant sections reviewed in context. Fix errors and assess
warnings. Preserve exact labels, technical syntax and times when a punctuation
flag is outside prose; document the exception rather than alter a required value.
Lint does not prove relevance, naturalness or factual accuracy.
Follow `message-craft.md` for the editorial/Humanizer check. Do not report
self-assigned writing scores.

## 3. Compile changed LaTeX documents

Use each document's intended compiler. House defaults are **XeLaTeX for the
CV**, **pdfLaTeX for the English cover-letter template**. Preserve a working
language-specific compiler/font setup in an existing Russian document. If a
required engine is unavailable, report the limitation; never claim PDF verified.

From the application directory:

```bash
xelatex -halt-on-error -interaction=nonstopmode cv.tex
pdflatex -halt-on-error -interaction=nonstopmode cover_letter.tex
```

Run only for changed sources in scope. Check exit status and log errors, plus
`Overfull` warnings. Use `-halt-on-error` so a failed compile cannot masquerade
as a fresh valid PDF. Do not reuse an old PDF after failure. If a second pass
is needed, finish it before checks below. A compatibility-engine experiment
belongs in a temporary directory, not over the delivered PDF.

Compare geometry/font sizes with the relevant template or approved existing
language setup. Do not shrink fonts/margins to force one page. Cut irrelevant
content instead. Preserve house section order, one-column skills, paragraph
projects and coursework-only qualification. No arbitrary page-fill percentage.

## 4. Check the final PDF, then leave it unchanged

```bash
pdfinfo cv.pdf
pdftotext -layout cv.pdf -
node ../../../../.claude/skills/cv-tailoring/scripts/verify-ats.mjs cv.pdf --tex cv.tex
pdftoppm -png -r 150 cv.pdf /tmp/cv-check-<unique-application>
```

Inspect the actual PNG, not just successful rendering: readable type, normal
body weight, no overlap/clipping, balanced whitespace and reasonable density.
Check all pages. CV/house formal letter should each be one page. Inspect plain
text reading order, section recognition, Cyrillic/Latin characters, email and
links. For a letter, run the corresponding `pdfinfo`, `pdftotext` and render
commands; the CV structural helper is not a letter check.

The helper reports local extraction/source issues and checks it could not run.
It is not an employer ATS, score or hiring prediction. Resolve critical issues;
review warnings and report any unchecked limitations. Manually inspect reading
order and font rendering even when the helper passes.

If anything changes after inspection, recompile and repeat affected checks on
the final bytes. Do not inspect one compiler's output and deliver another's.

## 5. Template leftovers and output consistency

For a CV source:

```bash
grep -nE 'FULL-NAME|CITY-COUNTRY|PHONE|EMAIL|LINKEDIN|PORTFOLIO|JOB-TITLE|START-DATE|END-DATE|COMPANY-NAME|KEY-TECH|LOCATION|XYZ-BULLET|PROJECT-|INSTITUTION|DEGREE-AND-MAJOR|COURSEWORK|SKILL-CATEGORY|SKILL-LIST' cv.tex
grep -n '\\href{}{}\|\\href{https://}{}' cv.tex
```

For a letter source:

```bash
grep -nE 'FULL-NAME|CITY-COUNTRY|PHONE|EMAIL|LINKEDIN|HIRING-CONTACT|OPENING-PARAGRAPH|BODY-PARAGRAPH|CLOSING-PARAGRAPH' cover_letter.tex
grep -n 'itemize\|enumerate\|\\item' cover_letter.tex
```

Inspect any hit: distinguish real placeholder from a legitimate technical term
or source comment. Fill/remove placeholders and empty contact fields; letters
use prose. Check prose punctuation in context, not a blanket word blacklist.

Ensure PDF, source and pasted plain-text letter express the same approved
claims. Save plain text with a blank line between paragraphs; read back after
pasting. Confirm uploaded filename matches the chosen verified document and
that the form displays the attachment. Keep filled tabs open; never submit.

Remove only build artifacts from this verification run (`.aux`, `.log`, `.out`
and temporary page images) after examining them. Preserve application history.
Report what was checked, material gaps and actual runtime limitations.

## ATS-safe layout (final PDF)

Run `verify-ats.mjs`, then confirm by reading the extracted text. Pass means
parseable, not ranked.

- Single column, no tables, text boxes, images, skill bars or header/footer
  content. Contact info sits in the body as literal text.
- Standard section names only (Experience, Education, Skills, Projects).
  No creative headings.
- Text-based PDF with standard fonts; extracted text reads in order, no
  `(cid:` glyphs.
- One date format across all entries (e.g. `Mon YYYY - Mon YYYY`).
- Filename `FirstName_LastName_CV.pdf`; no spaces or version suffixes.
