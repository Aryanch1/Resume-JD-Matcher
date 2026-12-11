export interface SkillMatch {
  /** Canonical skill name, e.g. "Spring Boot". */
  skill: string;
  /** True when the skill was found in the resume. */
  inResume: boolean;
  /** True when the skill was found in the job description. */
  inJobDescription: boolean;
  /** Where in the resume it was found: "skills" | "experience" | "projects" | "other". */
  resumeSections: string[];
}

export interface SectionScores {
  /** 0 to 100. Share of JD skills present anywhere in the resume, weighted by section. */
  skills: number;
  /** 0 to 100. Overlap of experience action/domain keywords between JD and resume experience text. */
  experience: number;
  /** 0 to 100. Whether the resume education meets the JD education expectation. */
  education: number;
}

export interface MatchReport {
  /** Overall weighted score, 0 to 100. */
  overallScore: number;
  sectionScores: SectionScores;
  /** Skills the JD asks for that the resume contains. */
  matchedSkills: string[];
  /** Skills the JD asks for that the resume does NOT contain. Reported honestly as gaps. */
  gapSkills: string[];
  /** Skills in the resume that the JD did not ask for. */
  extraSkills: string[];
  /** Every JD skill with its match detail. */
  skillDetails: SkillMatch[];
  /** Years of experience the JD asks for, or null when the JD states none. */
  requiredYears: number | null;
  /** Years of experience the resume claims, or null when the resume states none. */
  resumeYears: number | null;
  /** Highest degree level found in the JD ("bachelor" | "master" | "phd") or null. */
  jdDegree: string | null;
  /** Highest degree level found in the resume, or null. */
  resumeDegree: string | null;
  /**
   * Suggestions. Honesty rule: a suggestion may only reference content that
   * actually exists in the resume, or name a gap as something to learn.
   * It never tells the user to claim experience they do not have.
   */
  suggestions: string[];
}
