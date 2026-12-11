import type { MatchReport } from "./types";

function list(items: string[]): string {
  return items.length ? items.map((i) => `  - ${i}`).join("\n") : "  (none)";
}

/** Render a MatchReport as a plain, human-readable text report. */
export function formatReport(report: MatchReport): string {
  const yearsLine =
    report.requiredYears === null
      ? "Job description states no years requirement."
      : `Job asks for ${report.requiredYears} years; resume states ${
          report.resumeYears === null ? "no years figure" : `${report.resumeYears} years`
        }.`;
  const degreeLine = `Job degree: ${report.jdDegree ?? "not stated"} | Resume degree: ${
    report.resumeDegree ?? "not stated"
  }`;
  return [
    "=== Resume / JD Match Report ===",
    "",
    `Overall match score: ${report.overallScore}/100`,
    `  Skills score:     ${report.sectionScores.skills}/100`,
    `  Experience score: ${report.sectionScores.experience}/100`,
    `  Education score:  ${report.sectionScores.education}/100`,
    "",
    yearsLine,
    degreeLine,
    "",
    `Matched skills (${report.matchedSkills.length}):`,
    list(report.matchedSkills),
    "",
    `Gap skills (${report.gapSkills.length}) - asked by the job, not found in the resume:`,
    list(report.gapSkills),
    "",
    `Extra resume skills the job did not ask for (${report.extraSkills.length}):`,
    list(report.extraSkills),
    "",
    "Suggestions (only ever based on what your resume actually says):",
    report.suggestions.length
      ? report.suggestions.map((s) => `  - ${s}`).join("\n")
      : "  (none)",
    "",
    "Note: this report is generated only from the two texts provided.",
    "A skill is listed as matched only when it appears in the resume.",
  ].join("\n");
}
