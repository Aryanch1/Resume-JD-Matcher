# Resume And JD Matcher

A RAG style matching tool over a resume and a job description. It extracts
skills and keywords from both documents, scores the fit, names the matched
skills, and names the gaps honestly. It runs fully offline: no API key, no
network calls, no model that can hallucinate experience into your resume.

**The honesty rule is the product.** A skill counts as matched only when it
literally appears in the resume. A skill the job asks for that the resume
does not contain is always reported as a gap, and every suggestion either
references content that is really in the resume or names a gap as something
to learn. The tool never invents, assumes, or softens experience.

## What it does

- Extracts skills from both texts using a built in taxonomy of 60+ canonical
  skills with aliases (NodeJS, Node.js and node all resolve to Node.js;
  k8s resolves to Kubernetes; Postgres resolves to PostgreSQL).
- Scores the fit in three section aware parts:
  - **Skills (60%)** — share of JD skills found in the resume, weighted by
    where they appear: a skill in the Skills section counts fully, one only
    buried in a project counts less.
  - **Experience (25%)** — overlap of experience action and domain keywords
    between the JD and the resume experience/projects sections.
  - **Education (15%)** — whether the resume degree meets the JD degree,
    plus years of experience asked vs stated.
- Produces a plain report: overall score, section scores, matched skills,
  gap skills, extra resume skills the job did not ask for, and suggestions.
- Works as a CLI and as a TypeScript library.

## Quick start

```bash
npm install
npm run demo
```

Or against your own files:

```bash
npm run build
node dist/src/cli.js --resume fixtures/sample-resume.txt --jd fixtures/sample-jd.txt
node dist/src/cli.js --resume my-resume.txt --jd the-job.txt --json
```

Input is plain text. Export a PDF or DOCX resume to `.txt` first (any
editor or converter works), or use the library API with strings you already
have.

## Real demo output

Running the demo on the bundled sample fixtures
(`fixtures/sample-resume.txt`, `fixtures/sample-jd.txt`) prints:

```
=== Resume / JD Match Report ===

Overall match score: 68/100
  Skills score:     61/100
  Experience score: 64/100
  Education score:  100/100

Job asks for 3 years; resume states 4 years.
Job degree: bachelor | Resume degree: master

Matched skills (11):
  - AWS
  - CI/CD
  - Docker
  - Git
  - Java
  - MongoDB
  - PostgreSQL
  - REST APIs
  - React
  - Spring Boot
  - TypeScript

Gap skills (7) - asked by the job, not found in the resume:
  - Agile
  - GraphQL
  - Kubernetes
  - LLM
  - RAG
  - Redis
  - Unit Testing

Extra resume skills the job did not ask for (3):
  - JavaScript
  - Microservices
  - Node.js

Suggestions (only ever based on what your resume actually says):
  - Gap: the job asks for Kubernetes and your resume does not mention it.
    Do not add it unless you truly have it; if it is a priority, it is a
    skill to learn or evidence with a real project first.
  ... (one such line per gap skill)
```

## Library API

```ts
import { matchResumeToJob, formatReport } from "resume-jd-matcher";

const report = matchResumeToJob(resumeText, jobDescriptionText);
console.log(report.overallScore);   // 0 to 100
console.log(report.matchedSkills);  // skills in both
console.log(report.gapSkills);      // JD skills missing from the resume
console.log(formatReport(report));  // the plain text report above
```

Also exported: `findSkills`, `splitSections`, `extractYears`,
`extractDegree`, `normalizeText`, `tokenize`, and the `SKILL_TAXONOMY`
map, which you can extend with your own skills and aliases.

## Architecture

```
src/
  normalize.ts  text cleanup, tokenizing, section splitting by headings,
                years and degree extraction
  taxonomy.ts   canonical skill list with aliases, boundary safe matching
                (java never fires inside javascript)
  score.ts      section aware scoring: skills 60, experience 25,
                education 15, plus the honesty checked suggestions
  report.ts     plain text report rendering
  cli.ts        --resume / --jd / --json command line entry point
  index.ts      library exports
fixtures/       sample resume and sample job description used by the demo
test/           node:test suite (19 tests)
```

Scoring is deterministic: the same two texts always produce the same
report, and every number in it can be traced back to words in the inputs.

## Tests

```bash
npm test
```

Real output:

```
tests 19
pass 19
fail 0
```

The suite covers normalization, section splitting, alias resolution,
boundary safety (Java vs JavaScript), the exact matched/gap sets for the
sample fixtures, the honesty rules (an absent skill is never matched, an
empty resume scores zero, suggestions never tell you to claim a gap), and
report rendering.

## Known limits

- Plain text input only; convert PDF/DOCX resumes to text first.
- Single word aliases for very common words (for example "go") can fire on
  ordinary prose; the taxonomy favors precision, but read the gap list
  with the same care you would give any automated screen.
- The score is a guide for tailoring, not a hiring decision.

## License

MIT License. Copyright (c) 2026 Aryanmouli Cherupalli. See [LICENSE](LICENSE).

## Author

Aryanmouli Cherupalli
