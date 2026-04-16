import { createSkill, hasSkills, getSkills, db } from "./db.js";

interface SkillParam {
  name: string;
  label: string;
  placeholder: string;
}

interface DefaultSkill {
  role: string;
  name: string;
  description: string;
  taskTemplate: string;
  parameters: SkillParam[];
}

const DEFAULT_SKILLS: DefaultSkill[] = [
  // Marketing
  {
    role: "Marketing",
    name: "Write Blog Post",
    description: "Write a well-structured blog post on any topic",
    taskTemplate: "Write a blog post about {topic} targeting {audience}. Tone: {tone}. Include an engaging intro, clear sections with headers, and a strong conclusion with CTA.",
    parameters: [
      { name: "topic", label: "Topic", placeholder: "e.g. AI in healthcare" },
      { name: "audience", label: "Target Audience", placeholder: "e.g. startup founders" },
      { name: "tone", label: "Tone", placeholder: "e.g. professional, friendly" },
    ],
  },
  {
    role: "Marketing",
    name: "SEO Audit",
    description: "Analyze a page or site for SEO improvements",
    taskTemplate: "Audit the SEO of {url}. Check meta tags, heading structure, keyword usage, internal links, and page performance. Provide actionable recommendations.",
    parameters: [
      { name: "url", label: "URL or Page", placeholder: "e.g. https://example.com or index.html" },
    ],
  },
  {
    role: "Marketing",
    name: "Social Media Copy",
    description: "Write engaging social media posts",
    taskTemplate: "Write {count} social media posts for {platform} promoting {product}. Include relevant hashtags and clear CTAs. Tone: {tone}.",
    parameters: [
      { name: "platform", label: "Platform", placeholder: "e.g. Twitter, LinkedIn, Instagram" },
      { name: "product", label: "Product/Topic", placeholder: "e.g. our new AI tool" },
      { name: "count", label: "Number of Posts", placeholder: "e.g. 5" },
      { name: "tone", label: "Tone", placeholder: "e.g. casual, professional" },
    ],
  },

  // Tech
  {
    role: "Tech",
    name: "Fix Bug",
    description: "Diagnose and fix a bug in the codebase",
    taskTemplate: "Fix this bug: {description}. The issue is in {file}. Expected behavior: {expected}. Current behavior: the bug described above.",
    parameters: [
      { name: "description", label: "Bug Description", placeholder: "e.g. Login form submits twice" },
      { name: "file", label: "File(s)", placeholder: "e.g. src/auth/login.ts" },
      { name: "expected", label: "Expected Behavior", placeholder: "e.g. Form submits once" },
    ],
  },
  {
    role: "Tech",
    name: "Add Feature",
    description: "Implement a new feature",
    taskTemplate: "Implement the following feature: {feature}. Location: {file}. Requirements: {requirements}. Follow existing code patterns.",
    parameters: [
      { name: "feature", label: "Feature", placeholder: "e.g. Dark mode toggle" },
      { name: "file", label: "File(s)", placeholder: "e.g. src/components/Settings.tsx" },
      { name: "requirements", label: "Requirements", placeholder: "e.g. Persist preference, animate transition" },
    ],
  },
  {
    role: "Tech",
    name: "Code Review",
    description: "Review code for bugs, performance, and best practices",
    taskTemplate: "Review the code in {file}. Check for: bugs, performance issues, security vulnerabilities, code style, and suggest improvements. Be specific with line numbers.",
    parameters: [
      { name: "file", label: "File(s) to Review", placeholder: "e.g. src/api/handlers.ts" },
    ],
  },
  {
    role: "Tech",
    name: "Write Tests",
    description: "Write unit or integration tests",
    taskTemplate: "Write tests for {file}. Cover: happy paths, edge cases, error handling. Use the existing test framework in the project. Aim for high coverage of {focus}.",
    parameters: [
      { name: "file", label: "File to Test", placeholder: "e.g. src/utils/parser.ts" },
      { name: "focus", label: "Focus Area", placeholder: "e.g. the parseConfig function" },
    ],
  },

  // Design
  {
    role: "Design",
    name: "Create Component",
    description: "Build a UI component from scratch",
    taskTemplate: "Create a {component} component. Style: {style}. Framework: {framework}. It should: {requirements}.",
    parameters: [
      { name: "component", label: "Component", placeholder: "e.g. Notification Toast" },
      { name: "style", label: "Style", placeholder: "e.g. minimal, pixel-art, material" },
      { name: "framework", label: "Framework", placeholder: "e.g. React, Vue, HTML/CSS" },
      { name: "requirements", label: "Requirements", placeholder: "e.g. auto-dismiss, stackable, animated" },
    ],
  },
  {
    role: "Design",
    name: "UI Audit",
    description: "Audit a page for design consistency and accessibility",
    taskTemplate: "Audit the UI of {page}. Check: accessibility (WCAG), visual consistency, spacing, typography, color contrast, responsive behavior. Suggest specific fixes.",
    parameters: [
      { name: "page", label: "Page/Component", placeholder: "e.g. src/pages/Dashboard.tsx" },
    ],
  },

  // Strategy
  {
    role: "Strategy",
    name: "Market Research",
    description: "Research a market, competitors, and opportunities",
    taskTemplate: "Research the market for {product}. Analyze: top competitors, market size, trends, gaps, and opportunities. Target audience: {audience}. Deliver as a structured report.",
    parameters: [
      { name: "product", label: "Product/Industry", placeholder: "e.g. AI code assistants" },
      { name: "audience", label: "Target Audience", placeholder: "e.g. developers, enterprises" },
    ],
  },
  {
    role: "Strategy",
    name: "Business Plan",
    description: "Draft a business plan section",
    taskTemplate: "Draft the {section} section of a business plan for {product}. Focus: {focus}. Include data-driven insights where possible.",
    parameters: [
      { name: "section", label: "Section", placeholder: "e.g. Go-to-Market, Revenue Model" },
      { name: "product", label: "Product", placeholder: "e.g. Pixel Agents SaaS" },
      { name: "focus", label: "Focus", placeholder: "e.g. pricing strategy, customer acquisition" },
    ],
  },

  // CEO
  {
    role: "CEO",
    name: "Status Report",
    description: "Generate a status report from project activity",
    taskTemplate: "Generate a status report for the team. Check recent git commits, open issues, and project files. Summarize: what was completed, what's in progress, and blockers.",
    parameters: [],
  },
  {
    role: "CEO",
    name: "Team Standup",
    description: "Prepare a standup summary",
    taskTemplate: "Prepare a daily standup summary. Review recent changes in the codebase. Format: what was done yesterday, what's planned today, any blockers. Keep it concise.",
    parameters: [],
  },
];

export function seedDefaultSkills(workspaceId: string): void {
  if (hasSkills(workspaceId)) return;

  for (const skill of DEFAULT_SKILLS) {
    createSkill(
      workspaceId,
      skill.role,
      skill.name,
      skill.description,
      skill.taskTemplate,
      skill.parameters,
      true,
    );
  }
  console.log(`[Skills] Seeded ${DEFAULT_SKILLS.length} default skills for workspace ${workspaceId.slice(0, 8)}`);
}

export function fillTemplate(template: string, params: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.replace(new RegExp(`\\{${key}\\}`, "g"), value);
  }
  return result;
}

export { getSkills };

export function createSkillForWorkspace(workspaceId: string, role: string, name: string, description: string, taskTemplate: string, parameters: any[]) {
  return createSkill(workspaceId, role, name, description, taskTemplate, parameters, false);
}

export function deleteSkillById(id: string, workspaceId: string): boolean {
  const result = db.prepare("DELETE FROM skill_templates WHERE id = ? AND workspace_id = ?").run(id, workspaceId);
  return result.changes > 0;
}

export function updateSkillById(id: string, workspaceId: string, data: { name?: string; description?: string; taskTemplate?: string; parameters?: any[] }): boolean {
  const fields: string[] = [];
  const values: any[] = [];
  if (data.name !== undefined) { fields.push("name = ?"); values.push(data.name); }
  if (data.description !== undefined) { fields.push("description = ?"); values.push(data.description); }
  if (data.taskTemplate !== undefined) { fields.push("task_template = ?"); values.push(data.taskTemplate); }
  if (data.parameters !== undefined) { fields.push("parameters_json = ?"); values.push(JSON.stringify(data.parameters)); }
  if (fields.length === 0) return false;
  values.push(id, workspaceId);
  const result = db.prepare(`UPDATE skill_templates SET ${fields.join(", ")} WHERE id = ? AND workspace_id = ?`).run(...values);
  return result.changes > 0;
}
