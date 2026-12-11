#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { matchResumeToJob } from "./score";
import { formatReport } from "./report";

function usage(): string {
  return [
    "Usage: resume-jd-matcher --resume <resume.txt> --jd <jd.txt> [--json]",
    "",
    "  --resume <file>  Path to the resume as a plain text file.",
    "  --jd <file>      Path to the job description as a plain text file.",
    "  --json           Print the full report as JSON instead of text.",
    "  --help           Show this help.",
  ].join("\n");
}

function main(argv: string[]): number {
  let resumePath: string | null = null;
  let jdPath: string | null = null;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--resume") resumePath = argv[++i] ?? null;
    else if (arg === "--jd") jdPath = argv[++i] ?? null;
    else if (arg === "--json") json = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(usage());
      return 0;
    } else {
      console.error(`Unknown argument: ${arg}`);
      console.error(usage());
      return 2;
    }
  }
  if (!resumePath || !jdPath) {
    console.error(usage());
    return 2;
  }
  let resume: string;
  let jd: string;
  try {
    resume = readFileSync(resumePath, "utf8");
  } catch {
    console.error(`Could not read resume file: ${resumePath}`);
    return 1;
  }
  try {
    jd = readFileSync(jdPath, "utf8");
  } catch {
    console.error(`Could not read job description file: ${jdPath}`);
    return 1;
  }
  const report = matchResumeToJob(resume, jd);
  console.log(json ? JSON.stringify(report, null, 2) : formatReport(report));
  return 0;
}

if (require.main === module) {
  process.exit(main(process.argv.slice(2)));
}
