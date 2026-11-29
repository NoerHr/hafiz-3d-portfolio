export type Skill = {
  id: string;
  name: string;
  /** Shown when the skill is not evidenced by a specific project */
  note?: string;
};

/** The 18 LinkedIn skills (SPEC.md §5). */
export const skills: Skill[] = [
  { id: "typescript", name: "TypeScript" },
  { id: "react", name: "React.js" },
  { id: "nextjs", name: "Next.js" },
  { id: "javascript", name: "JavaScript" },
  { id: "data-analysis", name: "Data Analysis" },
  { id: "data-validation", name: "Data Validation" },
  { id: "qa", name: "Quality Assurance" },
  { id: "excel", name: "Microsoft Excel" },
  { id: "inventory", name: "Inventory Management" },
  { id: "warehouse", name: "Warehouse Management" },
  { id: "git", name: "Git" },
  { id: "github", name: "GitHub" },
  { id: "figma", name: "Figma" },
  { id: "project-mgmt", name: "Project Management" },
  { id: "team-leadership", name: "Team Leadership" },
  { id: "data-annotation", name: "Data Annotation" },
  {
    id: "google-workspace",
    name: "Google Workspace",
    note: "Used across all projects — docs, sheets & planning.",
  },
  { id: "frontend", name: "Front-End Development" },
];
