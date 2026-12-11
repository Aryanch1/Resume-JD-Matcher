/**
 * Text extraction and normalization helpers.
 * Input is plain text (export a PDF/DOCX resume to .txt first, or read the
 * file content yourself and pass the string to the library API).
 */

/** Collapse whitespace, unify line endings, trim. */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Lowercase form used for all matching, so case never changes a result. */
export function toMatchForm(text: string): string {
  return text.toLowerCase();
}

/** Split text into word tokens (letters, digits, +, #, . kept inside words like "node.js" / "c++"). */
export function tokenize(text: string): string[] {
  return toMatchForm(text)
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length > 0);
}

const SECTION_HEADINGS: Record<string, string> = {
  "skills": "skills",
  "technical skills": "skills",
  "core skills": "skills",
  "technologies": "skills",
  "tech stack": "skills",
  "experience": "experience",
  "work experience": "experience",
  "professional experience": "experience",
  "employment history": "experience",
  "projects": "projects",
  "personal projects": "projects",
  "side projects": "projects",
  "education": "education",
  "academic background": "education",
  "summary": "summary",
  "professional summary": "summary",
  "objective": "summary",
  "certifications": "certifications",
  "certification": "certifications",
};

/**
 * Split a document into named sections by heading lines.
 * Text before the first heading lands in "header". Unknown headings start
 * an "other" section. Section names are the canonical keys above.
 */
export function splitSections(text: string): Map<string, string> {
  const sections = new Map<string, string>();
  let current = "header";
  const push = (name: string, line: string) => {
    sections.set(name, ((sections.get(name) ?? "") + "\n" + line).trim());
  };
  for (const line of normalizeText(text).split("\n")) {
    const heading = line.trim().replace(/[:\-]+$/, "").toLowerCase();
    if (SECTION_HEADINGS[heading]) {
      current = SECTION_HEADINGS[heading];
      continue;
    }
    push(current, line);
  }
  return sections;
}

/** Parse the largest "N years" / "N+ years" figure in a text, or null. */
export function extractYears(text: string): number | null {
  const matches = [...toMatchForm(text).matchAll(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/g)];
  if (matches.length === 0) return null;
  return Math.max(...matches.map((m) => parseInt(m[1], 10)));
}

const DEGREE_LEVELS: Array<{ level: string; patterns: RegExp[] }> = [
  { level: "phd", patterns: [/\bph\.?d\b/, /\bdoctorate\b/] },
  { level: "master", patterns: [/\bmaster'?s?\b/, /\bm\.?s\.?\b/, /\bm\.?tech\b/, /\bmba\b/] },
  { level: "bachelor", patterns: [/\bbachelor'?s?\b/, /\bb\.?s\.?\b/, /\bb\.?tech\b/, /\bb\.?e\.?\b/] },
];

const DEGREE_RANK: Record<string, number> = { bachelor: 1, master: 2, phd: 3 };

/** Highest degree level mentioned in the text, or null. */
export function extractDegree(text: string): string | null {
  const lower = toMatchForm(text);
  let best: string | null = null;
  for (const { level, patterns } of DEGREE_LEVELS) {
    if (patterns.some((p) => p.test(lower))) {
      if (!best || DEGREE_RANK[level] > DEGREE_RANK[best]) best = level;
    }
  }
  return best;
}

export function degreeRank(level: string | null): number {
  return level ? DEGREE_RANK[level] ?? 0 : 0;
}
