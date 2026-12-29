# Step: Tailor the CV

Output: `applications/<date>/<company>/<role>/cv.tex`, compiled to
`applications/<date>/<company>/<role>/cv.pdf`.

## Source of truth

Use current facts and claim limits in `knowledge_base/profile.yaml`, plus current
preferences and unresolved restrictions in `knowledge_base/notes.md`. Never invent
or silently reconcile a contradiction. A known missing qualification remains a
gap. Ask only when an unknown fact materially changes the requested document.

An existing strong CV for a similar role can be a starting point, but every claim
must be rechecked against the current KB. Historical wording is not a factual
source. Edit only the requested bullets/sections for a minor adjustment; do not
regenerate the entire document. No generic professional summary; use the headline below instead.

## Headline

Cold screens read title, companies and the top third in seconds, and a recruiter
who cannot answer "does this person work in <JD's core stack> professionally?"
from that area rejects.
Put a 1-2 line plain headline directly under the contact line, no section title:

- Line shape: `<role family> with <core JD stack> and <domain>. <true duration or scale of that stack>, <strongest commercial fact>.`
- Use the JD's own words for stack and domain, only where the KB backs them.
- State true durations (for example months of Go since a dated start in the KB), never
  round up, never count personal projects as commercial. Say "self-run" or "in production"
  as the KB says it.
- Never state a level (no "Junior"), no adjectives ("passionate"), no colons or em-dashes.
- Skip the headline only when the CV's top entry already states the core stack and domain.
- Where the JD's core language is not the newest role's language, also put that language
  first in the tech-stack slot and first in SKILLS, and make its bullet say what the code
  does before naming other components.

## Setup

```bash
mkdir -p applications/<date>/<company>/<role>
cp .claude/skills/cv-tailoring/templates/resume.cls applications/<date>/<company>/<role>/
cp .claude/skills/cv-tailoring/templates/cv_template.tex applications/<date>/<company>/<role>/cv.tex
```

`resume.cls` must live in the same directory as `cv.tex` — the compiler
resolves `\documentclass{resume}` relative to the working directory, not
against the shared copy in `templates/`.

## Emphasis

**EXPERIENCE and EDUCATION are always sorted by latest end date on top (overlapping roles go by end date, never start date), never reordered for JD fit.** Relevance is expressed only through which bullets are kept and their order within a role.

Use the JD-to-evidence comparison (an existing `ats_review.md` when available)
to select and order genuine achievements. Identify the central hiring argument in
scratch. Role emphasis changes; career history does not:

| Target | Prioritise supported evidence |
|---|---|
| Backend engineering | System behavior, implementation, concurrency/reliability, APIs, delivery and operational outcomes. |
| Data analytics | SQL, data quality/modeling, analytical method, definitions and decisions informed. |
| Business/product analytics | Product/business question, metrics, stakeholder interpretation; experimentation only at the evidenced level. |
| Technical product/systems | Requirements/contracts, tradeoffs, collaboration, backlog and delivery; technical depth that explains judgment. |
| Fintech/payments | Actual payment flows, integrations, correctness, reconciliation and domain constraints, alongside target role's core skills. |

Lead with the strongest relevant evidence within each role. Preserve meaningful
secondary competencies; do not rewrite an engineering history as exclusively
analytics or product management. Cut irrelevant material before unique relevant
evidence. Skills are single-column rows, not a table.

Use truthful vacancy terminology where it communicates relevant competence. Do not
inject every keyword or delete useful technical context merely because the JD did
not name it. A term without KB backing stays out. Accepted gaps remain gaps.

**Title/bullet consistency.** When a role's real KB title doesn't match
the target JD's function (an engineering title tailored for an analyst
JD, or vice versa), never rewrite every bullet under that role toward the
new JD's keywords. Keep at least one bullet honest to the title itself
(real code/API/infra/release-pipeline content for an engineering title,
even on an analytics-targeted CV) alongside the bullets pulled toward the
JD. An all-analyst bullet set under an engineer title (or vice versa)
reads as incongruous to a hiring manager, not as clever tailoring.

## Bullet quality: Google XYZ as the main principle

“Accomplished X, as measured by Y, by doing Z.” XYZ is the
main principle, but specific meaningful contributions are allowed without forcing
every bullet into an identical metric formula.

Show what changed or mattered, what the candidate actually did and the relevant
method. Use a real number when informative and supported. A concrete qualitative
result is valid. A substantial responsibility or technical contribution may stand
without a separate measured outcome when it establishes relevant competence; do
not cut unique evidence solely because no metric exists.

Avoid routine empty claims (“applied SOLID”, “participated in code review”) unless
the specific contribution matters to this vacancy. Explain the mechanism or scope
rather than rescue the bullet with an invented result. Do not ask for a number
merely to satisfy the formula. Keep it short enough to scan; not a miniature letter.

Ownership must remain accurate: “helped DevOps migrate” must not become sole
migration ownership; team volume growth is context, not proof the candidate caused
it. Keep prototype, research, coursework and production distinctions. Technical
terms are useful when accurate, not banned for appearing on an AI word list.
Apply `message-craft.md`'s fact-preserving editorial principles to bullet language,
with CV exceptions: subjectless verbs, skills lists and technical nouns are valid.

## Section-specific conventions (match the template — keep exact)

- **PROJECTS entries are plain paragraphs, never a bulleted `itemize`.**
  Format: `\textbf{PROJECT-NAME} \,|\, TECH-LIST \\` followed by one
  description paragraph. This is deliberately different from EXPERIENCE's bulleted style —
  don't unify the two.
- **SKILLS section is single-column, never a `tabular`** — one line per
  category, `\textbf{Category} \,|\, item, item, item`, matching
  PROJECTS' `\textbf{NAME} \,|\, TECH-LIST` pattern. The existing single-column convention avoids a known reading-order risk;
  validate actual PDF extraction rather than claiming universal parser behavior.
- **SKILLS rows use meaningful, domain-specific category labels**
  (e.g. "Data & Analytics", "BI & Visualization", "Databases & Infra"),
  chosen per application to fit what's actually being listed — never the
  generic placeholder labels "Primary/Secondary/Tools-Infra" verbatim.
- **Per-section `\vspace` values are tuned, not arbitrary** — see
  `cv_template.tex`'s header comment for the exact values
  (-10pt/-7pt/-5pt/-7pt before EXPERIENCE/PROJECTS/EDUCATION/SKILLS). Keep
  them exact rather than collapsing to one uniform spacing.
- **EDUCATION puts dates on the institution line** (`{\bf INSTITUTION}
  \hfill DATES\\`), degree name bold on its own line below, never a
  separate location line.

## Structure (fixed — do not reorder or rename sections)

`EXPERIENCE` → `PROJECTS` → `EDUCATION` → `SKILLS`, matching
`cv_template.tex`.

If a template section has no KB backing at all (e.g. `PROJECTS` when
`profile.yaml`'s `projects` list is empty), delete the entire
`\begin{rSection}...\end{rSection}` block for that section — do not leave
placeholder tokens, and do not invent content to fill it. Deleting an
empty section is not a reorder of the remaining ones.

Same rule for the `\address{}` block's LinkedIn and Portfolio lines: if
`identity.linkedin` or `identity.portfolio` is empty in the KB, delete
that line entirely rather than leaving an empty `\href{}{}`. Don't fill
it with a placeholder or leave it for the leftover-token grep to catch —
an empty `\href` has no `ALL-CAPS-WITH-HYPHENS` token left in it, so the
grep won't flag it, and it renders as a blank line.

## Filling the template

Replace every `ALL-CAPS-WITH-HYPHENS` token in `cv.tex`. Before
declaring the CV done, grep for leftovers:

```bash
grep -E 'FULL-NAME|CITY-COUNTRY|PHONE|EMAIL|LINKEDIN|PORTFOLIO|JOB-TITLE|START-DATE|END-DATE|COMPANY-NAME|KEY-TECH|LOCATION|XYZ-BULLET|PROJECT-|INSTITUTION|DEGREE-AND-MAJOR|COURSEWORK|SKILL-CATEGORY|SKILL-LIST' applications/<date>/<company>/<role>/cv.tex
```

Expected: no output. Any match means a token was missed.

## One-page constraint

Keep the candidate's one-page convention. Do not change page count, section order
or template merely for a vacancy. If content overflows, cut the least relevant
material or shorten it without losing its meaning. Never shrink fonts/margins
below the existing template, truncate sentences or pad to meet a fill percentage.

Whitespace is acceptable. Add content only when it supplies relevant evidence,
not to reach the bottom of the page. Inspect the final PDF for readability,
spacing, clipping and text extraction per `verification.md`.
