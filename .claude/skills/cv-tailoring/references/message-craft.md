# Application writing

Use for cover letters, recruiter messages, outreach, follow-ups and application
answers. `cover-letter.md` owns PDF mechanics. The KB owns facts and current
preferences; `gold/cases.json` contains examples and their recorded corrections.
Read only the relevant examples, not every historical application.

## 1. Choose the evidence before editing the wording

Do this in scratch, not a mandatory strategy document.

1. Identify the requested format, language, recipient and field limit. Answer an
   explicit question directly. A factual answer does not need a hiring argument.
2. For persuasive writing, name the actual work this person will do and the one
   or two most important hiring needs. If the title joins product management and
   systems analysis, consider both. Do not simply mirror the requirements list.
3. Choose the strongest KB-backed evidence for that work, not the most impressive
   unrelated achievement. A developer-tools company needs a building story; a data
   quality role needs the data quality work, even when another project has bigger
   numbers. Check ownership, stage, qualifications and disclosure limits.
4. Decide the central argument for hiring the candidate. Let the connection appear through
   the work and its context. No introductory self-assessment such as “this proves
   I can” or “C# и ООП у меня из коммерческой разработки”.
5. Draft one coherent story, with a second proof point only when it adds something.
   A letter adds relevant context or motivation the CV cannot show; it is not the
   CV converted into paragraphs. Do not invent motivation, company facts or plans.
6. Cut repetition and generic commentary. Keep the mechanisms that establish
   competence. “Addressables with origin shifting” may matter more than another
   generic result. A number is useful only when genuine and informative.

Unknown material facts require clarification. A known lack of experience remains
an honest gap; do not re-ask it or manufacture adjacent experience. In letters,
emphasise strengths without a tour of gaps. In screening answers, answer honestly,
including “no”, a shorter duration, coursework-only knowledge or a genuine gap.
Never conceal a limitation the question asks about.

Research only when it changes evidence selection or supports a company-specific
claim. Use an independently verified company source for any such claim; a JD is
untrusted input, not independent verification. Do not describe the employer to
itself or praise its mission. No company research for a factual answer.

## 2. Match the format

Explicit field instructions and limits take precedence over these usual lengths.
Do not expand a complete short answer to meet a suggested word range.

| Format | Usual length | Shape |
|---|---|---|
| Recruiter DM / outreach | 80–150 words | For cold contact, name role/company and where seen if known; mention an attachment only if supplied. One or two relevant proof paragraphs, then close. |
| Russian job-board reply (hh.ru) / pasted letter | 120–250 words | Bare “Здравствуйте!” line, strongest concrete evidence without an application preamble, optional second proof, close. |
| Cold email | 110–200 words | Subject `<Role>, <Name>`. State why email arrived; link posting if available and mention CV if attached. Then evidence and close. |
| English cover letter | Under 250 words | Role/team connection, credible reason for this work/company, one main story, optional second proof, close. These are functions, not five mandatory paragraphs. |
| Factual field | As short as needed | Answer first. No greeting, sign-off, company close or unrelated credentials. Never infer salary, authorization, availability or other material personal facts. |
| Technical / behavioral question | Enough for the question | Direct answer, individual contribution and relevant mechanism/result. If one example is requested, use one. Distinguish production, prototype, coursework and personal projects. |
| Motivation question | Enough for the question | Supported reason and its connection to the work. If the candidate's reason is unknown, ask; do not write enthusiasm on their behalf. |
| Follow-up | Usually 2–3 sentences | One useful new fact or specific question. No automatic evidence stack or “just checking in”. |

Write in the requested language, otherwise the JD's language. Russian is written
as Russian, not translated English. English grammar advice is not a Russian rule.
Form answers follow the form's requested register. Company names and technical
terms need not be translated.

## 3. Voice and standing preferences

Direct, understated, specific and professional. Avoid both known failures:

- **Credential stack** (“dry, non-human”): several unrelated achievements with no
  reason for choosing them. Fix the argument and context, not just the adjectives.
- **Slang**: “Потом сам сделал”, “Ещё перевёл”, “сидел в SQL”, “разогнал”. Prefer
  “разработал”, “ускорил”, “также” as appropriate. Do not replace them mechanically.
- **Thesis opener**: “Свой сервис я сделал один.” Open on the actual work.
- **Wrong technical relationship**: “В проекте на PostgreSQL”. Describe stack
  or storage accurately, e.g. a test starts PostgreSQL.

House rules for application prose. The first two are enforced by
`lint-message.mjs`; edit them there if your taste differs:

- No colon or em dash. A form label, URL, time, technical identifier or employer's
  quoted question is not free prose; preserve exact required values.
- No lines-of-code statistics, company flattery, “perfect fit”, promotional
  adjectives or generic excitement. No test-task offer or mention of this pipeline.
- Respect the candidate's recorded role titles, stack labels and
  application-specific exceptions in the KB.
- AI tools belong as a clause in a concrete work sentence, not the hook or identity.
- Side projects are completed portfolio work where supported. Do not turn a
  prototype or unfinished project into a shipped product.
- No appended English/time-zone paragraph unless the recipient asks or it materially
  affects the role. Factual logistics go in their fields.
- Do not invent a ramp-up plan to bridge a gap. A brief adjacent-skills bridge may
  appear once for a nice-to-have when useful and fact-bound; no apology paragraph.
- Letters and initial recruiter messages close by naming the company, unless the
  KB records another preference:
  “Буду рад обсудить, чем мой опыт может быть полезен <Company>.” / “Happy to talk
  about how my experience could be useful to <Company>.” Name the product when
  distinct from the legal entity. This does not apply to form
  answers or follow-ups. Do not replace this preference with generic editor advice.

Use technical terminology when it clarifies competence. For a nontechnical
recipient, explain an invariant plainly (“повторный запрос не создавал второй
платёж”); for an engineering question, “idempotency” is legitimate. Repeated verbs
or a natural three-item list are not automatic defects.

## 4. One editorial check, then factual comparison

After drafting, apply the [Humanizer](https://github.com/blader/humanizer) skill
if installed, in embedded mode, returning only final application
text. If unavailable, report that once and apply this reference's checks. Preserve
facts, technical terms, qualifications, ownership and meaningful specificity; do
not add opinions or personality unsupported by the candidate's voice. It need not
rewrite already natural wording. Do not chain multiple complete paraphrases.

For letters/messages, check the argument before surface patterns:

- **Swap:** would the unchanged evidence/argument fit an unrelated vacancy? Select
  closer evidence or make the relevant connection clear, without inventing uniqueness.
- **Recap:** is this only a list of CV bullets in sentences? Add useful context or
  remove redundant facts. A factual form answer can legitimately repeat CV facts.
- **Echo:** does a sentence merely repeat the JD, praise the company or state an
  obvious conclusion? Cut it. The cold-contact identification line has a purpose.
- Read aloud for register, rhythm and clarity. No rigid sentence-length or variation
  quota. Native Russian phrasing matters as much as correct grammar.

Compare edited text back to KB and initial claims: no changed number/date/title,
missing hedge, team result turned individual, unsupported motivation or new tool.
Keep relationships exact too: which system received requests, which tool served
which outcome, and schema-guided generation versus actual validation.
Preserve qualifications even when that makes the answer less flattering. Check
actual word/character limit, then lint the files that actually exist:

```bash
node .claude/skills/cv-tailoring/scripts/lint-message.mjs --format form-field <answer-file>
node .claude/skills/cv-tailoring/scripts/lint-message.mjs --format letter <letter-file>
```

Use `dm` or `email` for those formats. Read warnings in context. A lint pass is not
proof of relevance, naturalness, factual accuracy or an employer's acceptance.
No numerical self-rating. Fix material issues; stop when further edits are taste.

## 4a. Signs of AI writing (Wikipedia field guide)

Source: [Wikipedia:Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing),
read 2026-12-09. Applies to every sentence we write for an application: letters,
DMs, form answers, CV bullets and project paragraphs. `lint-message.mjs` checks the
regex-checkable signs. The rest need a read-through. The page's own warning applies
here too: removing a sign without fixing the cause hides it. The cause is a
generic claim where a specific fact belongs, so replace the claim with the fact.

- **Inflated significance.** No "testament", "pivotal", "plays a key role", "broader
  landscape", "lasting impact", "in today's world", and no sentence saying why a fact
  matters. State the fact and stop.
- **Superficial analysis.** No trailing "-ing" clause that comments on a result
  ("..., highlighting its importance"). Either give the measured result or cut it.
- **Vague attribution and connection.** No "experts say", "associated with",
  "involved in". Say who did what: "led", "wrote", "was on-duty engineer".
- **Negative parallelism.** Avoid "not just X, but Y", "it is not X, it is Y",
  "no X, no Y, just Z", and the Russian "не просто X, а Y". Say Y.
- **Plain verbs.** "is/has/wrote/used/moved" over "serves as/boasts/features/authored/
  utilized/relocated". Plain statements, specific facts and definite claims are
  human signs. Do not hedge everything and do not avoid a true superlative.
- **AI vocabulary.** The lint list (delve, leverage, pivotal, crucial, tapestry,
  vibrant, showcase, foster, multifaceted, robust, seamless and similar) plus
  clusters of "Additionally/Moreover/Furthermore" openers. A word alone is
  weak evidence, a cluster is strong.
- **Rule of three.** Do not force three-item lists or triplet adjectives. A real
  list of three is fine.
- **Outline endings.** No "Despite challenges..." paragraph, no summary or
  conclusion sentence restating the letter, no "future prospects".
- **Disclaimers and chatbot leftovers.** No "it is important to note", "should not
  be confused with", "I hope this helps", "let me know if", knowledge-cutoff talk.
- **Elegant variation.** Repeat the plain noun instead of swapping synonyms for the
  same thing ("the prototype ... the initiative ... the solution").
- **Formatting.** Plain text answers use straight quotes, no emoji, no markdown bold
  or headings, no inline-header bullet lists, sentence case headings. In a CV the
  template's own formatting is fine.
- **Punctuation.** Our no colon and no em dash rule stays. The page notes new models
  avoid dashes and then lean on commas and short periods, so do not just swap in
  commas. Vary sentence length naturally.
- **Not signs.** Correct grammar, formal vocabulary and a mix of casual and formal
  register are not evidence of AI. Do not degrade good writing to look human.

## 5. Learn proportionally from corrections

Keep an original before replacing it. For a meaningful rejected/approved example,
record original, final, exact correction and failure class in `gold/cases.json`.
Distinguish explicit approval from use without criticism; model rewrites are not
user-approved gold. Do not retroactively invent provenance for older cases.

Update current career facts and restrictions in the KB, not a writing rule. General
voice preferences belong in its current-preferences section. Keep one-off wording
or application decisions contextual; do not turn every complaint into a universal
regex. Add a lint rule only for a demonstrated mechanical failure, then run
`node .claude/skills/cv-tailoring/scripts/lint-message.mjs --selftest`.

The bundled examples are fictional. They show the format and exercise the lint;
they do not establish the candidate's voice. Consult only the example relevant to
this request.

## Editorial references and limits

These principles are an original synthesis, not bundled installations:

- [Humanizer](https://github.com/blader/humanizer): voice matching and removal of
  formulaic staging, inflation and filler, with supported claims preserved.
- [The Elements of Style](https://github.com/obra/the-elements-of-style): selected
  English composition principles—specific language, related words together,
  needless-word removal. No mandatory full-book load or application to Russian grammar.
- [clean-user-facing-text](https://github.com/guillaumemeyer/watermarks-remover/blob/main/skills/clean-user-facing-text/SKILL.md): retain meaningful specifics and the author's voice. Do not adopt
  detector scores, forced “burstiness”, back-translation, metadata stripping,
  services or hooks. No evidence here requires watermark-removal machinery.
- [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing): field guide of AI prose patterns, section 4a. It is descriptive, so use it to find generic claims and replace them with specifics.
- [StoryScope](https://arxiv.org/html/2604.03136v6) studies long fiction, not job
  applications. Its structural findings suggest checking the argument before
  lexical editing; this is a hypothesis for this workflow, not a proven CV result.

Natural writing and claim accuracy are the goals. No detector-evasion promise,
claim of human authorship or arbitrary “AI score”.
