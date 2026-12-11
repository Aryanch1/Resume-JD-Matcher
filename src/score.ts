import {
  normalizeText,
  splitSections,
  extractYears,
  extractDegree,
  degreeRank,
  tokenize,
} from "./normalize";
import { findSkills } from "./taxonomy";
import type { MatchReport, SkillMatch } from "./types";

/** Action/domain words that signal real experience when shared by JD and resume. */
const EXPERIENCE_KEYWORDS = new Set([
  "built", "designed", "developed", "implemented", "deployed", "scaled",
  "optimized", "migrated", "automated", "integrated", "maintained",
  "led", "mentored", "owned", "shipped", "delivered", "improved",
  "reduced", "increased", "backend", "frontend", "fullstack", "full",
  "stack", "api", "apis", "service", "services", "platform", "pipeline",
  "pipelines", "cloud", "testing", "monitoring", "performance",
  "security", "database", "databases", "search", "payments", "realtime",
  "streaming", "caching", "authentication", "deployment", "production",
]);

const SECTION_WEIGHT: Record<string, number> = {
  skills: 1.0,
  experience: 0.9,
  projects: 0.8,
  certifications: 0.7,
  summary: 0.6,
  header: 0.5,
  education: 0.4,
  other: 0.5,
};

function round(n: number): number {
  return Math.round(Math.max(0, Math.min(100, n)));
}

/**
 * Match a resume against a job description.
 *
 * Honesty contract: every number and list in the report is derived only
 * from the two input texts. A skill is "matched" only when it literally
 * appears in the resume. A JD skill missing from the resume is always
 * reported as a gap, never softened or assumed.
 */
export function matchResumeToJob(resumeRaw: string, jdRaw: string): MatchReport {
  const resume = normalizeText(resumeRaw);
  const jd = normalizeText(jdRaw);

  const jdSkills = findSkills(jd);
  const resumeSections = splitSections(resume);
  const resumeAllSkills = findSkills(resume);

  // Per-section skill sets for section-aware scoring.
  const sectionSkills = new Map<string, Set<string>>();
  for (const [name, text] of resumeSections) {
    sectionSkills.set(name, findSkills(text));
  }

  const skillDetails: SkillMatch[] = [];
  let weightedHits = 0;
  for (const skill of jdSkills) {
    const sectionsFound: string[] = [];
    let bestWeight = 0;
    for (const [name, skills] of sectionSkills) {
      if (skills.has(skill)) {
        sectionsFound.push(name);
        bestWeight = Math.max(bestWeight, SECTION_WEIGHT[name] ?? 0.5);
      }
    }
    const inResume = sectionsFound.length > 0;
    if (inResume) weightedHits += bestWeight;
    skillDetails.push({ skill, inResume, inJobDescription: true, resumeSections: sectionsFound });
  }

  const matchedSkills = skillDetails.filter((d) => d.inResume).map((d) => d.skill).sort();
  const gapSkills = skillDetails.filter((d) => !d.inResume).map((d) => d.skill).sort();
  const extraSkills = [...resumeAllSkills].filter((s) => !jdSkills.has(s)).sort();

  const skillsScore = jdSkills.size === 0 ? 0 : round((weightedHits / jdSkills.size) * 100);

  // Experience score: shared experience keywords between the JD and the
  // resume's experience/projects sections (falls back to the whole resume).
  const jdExpWords = new Set(tokenize(jd).filter((t) => EXPERIENCE_KEYWORDS.has(t)));
  const resumeExpText =
    (resumeSections.get("experience") ?? "") + "\n" + (resumeSections.get("projects") ?? "");
  const resumeExpWords = new Set(
    tokenize(resumeExpText.trim() ? resumeExpText : resume).filter((t) => EXPERIENCE_KEYWORDS.has(t)),
  );
  const sharedExp = [...jdExpWords].filter((w) => resumeExpWords.has(w));
  const experienceScore = jdExpWords.size === 0 ? 0 : round((sharedExp.length / jdExpWords.size) * 100);

  // Education score: full marks when the resume degree meets or beats the
  // JD degree; partial when the JD names no degree but the resume has one.
  const jdDegree = extractDegree(jd);
  const resumeDegree = extractDegree(resume);
  let educationScore: number;
  if (!jdDegree) {
    educationScore = resumeDegree ? 80 : 50;
  } else if (!resumeDegree) {
    educationScore = 0;
  } else if (degreeRank(resumeDegree) >= degreeRank(jdDegree)) {
    educationScore = 100;
  } else {
    educationScore = 40;
  }

  const requiredYears = extractYears(jd);
  const resumeYears = extractYears(resume);

  const overallScore = round(skillsScore * 0.6 + experienceScore * 0.25 + educationScore * 0.15);

  const suggestions = buildSuggestions({
    matchedSkills,
    gapSkills,
    skillDetails,
    requiredYears,
    resumeYears,
    jdDegree,
    resumeDegree,
  });

  return {
    overallScore,
    sectionScores: { skills: skillsScore, experience: experienceScore, education: educationScore },
    matchedSkills,
    gapSkills,
    extraSkills,
    skillDetails: skillDetails.sort((a, b) => a.skill.localeCompare(b.skill)),
    requiredYears,
    resumeYears,
    jdDegree,
    resumeDegree,
    suggestions,
  };
}

function buildSuggestions(args: {
  matchedSkills: string[];
  gapSkills: string[];
  skillDetails: SkillMatch[];
  requiredYears: number | null;
  resumeYears: number | null;
  jdDegree: string | null;
  resumeDegree: string | null;
}): string[] {
  const out: string[] = [];
  // Only real resume content may be referenced below this line.
  const buried = args.skillDetails.filter(
    (d) => d.inResume && !d.resumeSections.includes("skills") && d.resumeSections.length > 0,
  );
  for (const d of buried.slice(0, 5)) {
    out.push(
      `You already have ${d.skill} in your ${d.resumeSections[0]} section. Consider also listing it in your Skills section so it is easy to spot.`,
    );
  }
  for (const gap of args.gapSkills) {
    out.push(
      `Gap: the job asks for ${gap} and your resume does not mention it. Do not add it unless you truly have it; if it is a priority, it is a skill to learn or evidence with a real project first.`,
    );
  }
  if (args.requiredYears !== null && args.resumeYears !== null && args.resumeYears < args.requiredYears) {
    out.push(
      `The job asks for ${args.requiredYears} years of experience and your resume states ${args.resumeYears}. State your real total honestly and let your matched skills carry the application.`,
    );
  }
  if (args.jdDegree && !args.resumeDegree) {
    out.push(
      `The job mentions a ${args.jdDegree} degree and your resume states no degree. If you hold one, add it to your Education section; if not, leave the gap visible rather than implying one.`,
    );
  }
  if (args.matchedSkills.length > 0 && out.length === 0) {
    out.push("Your matched skills are already easy to find. No structural changes suggested.");
  }
  return out;
}
