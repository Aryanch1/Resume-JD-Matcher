import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  matchResumeToJob,
  findSkills,
  normalizeText,
  tokenize,
  splitSections,
  extractYears,
  extractDegree,
  formatReport,
} from "../src/index";

const fixtures = join(__dirname, "..", "..", "fixtures");
const sampleResume = readFileSync(join(fixtures, "sample-resume.txt"), "utf8");
const sampleJd = readFileSync(join(fixtures, "sample-jd.txt"), "utf8");

// ---------- normalize ----------

test("normalizeText collapses whitespace and line endings", () => {
  assert.equal(normalizeText("a\r\n\r\n\r\nb  c"), "a\n\nb c");
});

test("tokenize keeps node.js and c++ style tokens readable", () => {
  const tokens = tokenize("I use Node.js daily.");
  assert.ok(tokens.includes("node.js"));
  assert.ok(tokens.includes("daily"));
});

test("splitSections routes text under the right headings", () => {
  const sections = splitSections("Name\nSkills\nJava\nExperience\nBuilt things");
  assert.match(sections.get("skills") ?? "", /Java/);
  assert.match(sections.get("experience") ?? "", /Built things/);
});

test("extractYears returns the largest stated figure", () => {
  assert.equal(extractYears("2 years here, 5+ years overall"), 5);
  assert.equal(extractYears("no figures at all"), null);
});

test("extractDegree returns the highest degree", () => {
  assert.equal(extractDegree("Bachelor's and a Master's degree"), "master");
  assert.equal(extractDegree("no degree mentioned"), null);
});

// ---------- taxonomy ----------

test("findSkills resolves aliases to canonical names", () => {
  const found = findSkills("Worked with NodeJS, Postgres and k8s.");
  assert.ok(found.has("Node.js"));
  assert.ok(found.has("PostgreSQL"));
  assert.ok(found.has("Kubernetes"));
});

test("findSkills does not fire java inside javascript", () => {
  const found = findSkills("Only JavaScript here.");
  assert.ok(found.has("JavaScript"));
  assert.ok(!found.has("Java"));
});

test("findSkills is case insensitive", () => {
  const found = findSkills("JAVA and spring boot");
  assert.ok(found.has("Java"));
  assert.ok(found.has("Spring Boot"));
});

// ---------- matching ----------

test("sample fixtures: known matches and gaps are exact", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  for (const s of ["Java", "Spring Boot", "React", "TypeScript", "PostgreSQL", "AWS", "Docker", "MongoDB", "CI/CD", "Git", "REST APIs"]) {
    assert.ok(report.matchedSkills.includes(s), `expected matched: ${s}`);
  }
  for (const s of ["GraphQL", "Redis", "Kubernetes", "LLM", "RAG", "Unit Testing"]) {
    assert.ok(report.gapSkills.includes(s), `expected gap: ${s}`);
  }
});

test("honesty: a skill absent from the resume is never reported matched", () => {
  const report = matchResumeToJob("Skills\nJava\n", "Requirements\nJava, Kubernetes, Terraform");
  assert.deepEqual(report.matchedSkills, ["Java"]);
  assert.deepEqual(report.gapSkills.sort(), ["Kubernetes", "Terraform"]);
});

test("honesty: empty resume matches nothing and scores zero on skills", () => {
  const report = matchResumeToJob("", sampleJd);
  assert.equal(report.matchedSkills.length, 0);
  assert.equal(report.sectionScores.skills, 0);
  assert.equal(report.gapSkills.length, report.skillDetails.length);
});

test("identical resume and JD give a perfect skills score", () => {
  const text = "Skills\nJava, Python, Docker\nEducation\nBachelor's degree";
  const report = matchResumeToJob(text, text);
  assert.equal(report.sectionScores.skills, 100);
  assert.equal(report.gapSkills.length, 0);
});

test("scores stay within 0 to 100", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  assert.ok(report.overallScore >= 0 && report.overallScore <= 100);
  for (const v of Object.values(report.sectionScores)) {
    assert.ok(v >= 0 && v <= 100);
  }
});

test("years and degree are read from both documents", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  assert.equal(report.requiredYears, 3);
  assert.equal(report.resumeYears, 4);
  assert.equal(report.jdDegree, "bachelor");
  assert.equal(report.resumeDegree, "master");
});

test("education score is full when resume degree beats the JD degree", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  assert.equal(report.sectionScores.education, 100);
});

test("extra skills list only skills the JD did not ask for", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  assert.ok(report.extraSkills.includes("JavaScript"));
  assert.ok(!report.extraSkills.includes("Java"));
});

test("suggestions never tell the user to claim a gap skill", () => {
  const report = matchResumeToJob(sampleResume, sampleJd);
  for (const s of report.suggestions) {
    assert.ok(!/add .* to your resume as experience/i.test(s));
  }
  const gapSuggestion = report.suggestions.find((s) => s.includes("Kubernetes"));
  assert.ok(gapSuggestion && /do not add it unless/i.test(gapSuggestion));
});

test("a matched skill missing from the Skills section gets a visibility suggestion", () => {
  const resume = "Skills\nJava\nExperience\nBuilt Redis caching layers";
  const jd = "Requirements\nJava, Redis";
  const report = matchResumeToJob(resume, jd);
  assert.ok(report.matchedSkills.includes("Redis"));
  assert.ok(report.suggestions.some((s) => s.includes("Redis") && s.includes("Skills section")));
});

test("formatReport renders score, matched and gap sections", () => {
  const out = formatReport(matchResumeToJob(sampleResume, sampleJd));
  assert.match(out, /Overall match score: \d+\/100/);
  assert.match(out, /Matched skills/);
  assert.match(out, /Gap skills/);
  assert.match(out, /Kubernetes/);
});
