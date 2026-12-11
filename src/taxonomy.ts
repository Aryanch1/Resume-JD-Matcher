/**
 * Skill taxonomy: canonical skill name -> aliases that count as the same skill.
 * Matching is alias based and case insensitive, so "NodeJS", "Node.js" and
 * "node" all resolve to the canonical "Node.js". Extend this list freely;
 * the matcher picks it up automatically.
 */
export const SKILL_TAXONOMY: Record<string, string[]> = {
  "Java": ["java"],
  "Python": ["python"],
  "JavaScript": ["javascript", "js"],
  "TypeScript": ["typescript", "ts"],
  "C++": ["c++", "cpp"],
  "C#": ["c#", "csharp"],
  "Go": ["golang", "go"],
  "Kotlin": ["kotlin"],
  "SQL": ["sql"],
  "Spring Boot": ["spring boot", "springboot"],
  "Spring": ["spring framework", "spring mvc"],
  "React": ["react", "react.js", "reactjs"],
  "React Native": ["react native"],
  "Angular": ["angular"],
  "Vue.js": ["vue", "vue.js", "vuejs"],
  "Node.js": ["node.js", "nodejs", "node"],
  "Express": ["express", "express.js"],
  "Next.js": ["next.js", "nextjs"],
  "GraphQL": ["graphql"],
  "REST APIs": ["rest", "restful", "rest api", "rest apis", "restful apis"],
  "PostgreSQL": ["postgresql", "postgres"],
  "MySQL": ["mysql"],
  "MongoDB": ["mongodb", "mongo"],
  "DynamoDB": ["dynamodb"],
  "Redis": ["redis"],
  "Kafka": ["kafka", "apache kafka"],
  "Docker": ["docker"],
  "Kubernetes": ["kubernetes", "k8s"],
  "AWS": ["aws", "amazon web services"],
  "Azure": ["azure", "microsoft azure"],
  "GCP": ["gcp", "google cloud", "google cloud platform"],
  "CI/CD": ["ci/cd", "cicd", "continuous integration", "continuous delivery", "continuous deployment"],
  "Git": ["git", "github", "gitlab"],
  "Linux": ["linux"],
  "Machine Learning": ["machine learning", "ml"],
  "Deep Learning": ["deep learning"],
  "LLM": ["llm", "llms", "large language model", "large language models"],
  "RAG": ["rag", "retrieval augmented generation", "retrieval-augmented generation"],
  "LangChain": ["langchain"],
  "LangGraph": ["langgraph"],
  "Vector Databases": ["vector database", "vector databases", "pinecone", "chromadb", "faiss", "weaviate"],
  "Prompt Engineering": ["prompt engineering"],
  "AI Agents": ["ai agents", "ai agent", "agentic"],
  "Microservices": ["microservices", "micro services"],
  "System Design": ["system design"],
  "Unit Testing": ["unit testing", "unit tests", "junit", "pytest", "jest"],
  "Agile": ["agile", "scrum"],
  "Data Structures": ["data structures"],
  "Algorithms": ["algorithms"],
  "HTML/CSS": ["html", "css", "html/css"],
  "Tailwind CSS": ["tailwind", "tailwind css"],
  "Firebase": ["firebase"],
  "Terraform": ["terraform"],
  "Jenkins": ["jenkins"],
  "API Design": ["api design"],
  "OAuth": ["oauth", "oauth2"],
  "JWT": ["jwt", "json web token", "json web tokens"],
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Find every canonical skill present in a text.
 * Returns a map of canonical name -> true. Multi word aliases are matched
 * as phrases; single tokens are matched on word boundaries so "go" never
 * fires inside "good" and "java" never fires inside "javascript".
 */
export function findSkills(text: string): Set<string> {
  const lower = " " + text.toLowerCase().replace(/\s+/g, " ") + " ";
  const found = new Set<string>();
  for (const [canonical, aliases] of Object.entries(SKILL_TAXONOMY)) {
    for (const alias of aliases) {
      const pattern = new RegExp(`(?<![a-z0-9+#])${escapeRegExp(alias)}(?![a-z0-9+#])`);
      if (pattern.test(lower)) {
        found.add(canonical);
        break;
      }
    }
  }
  return found;
}
