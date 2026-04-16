import Database from "better-sqlite3";
import { join } from "path";
import { homedir } from "os";
import { mkdirSync } from "fs";

const persistDir = join(homedir(), ".pixel-agents");
mkdirSync(persistDir, { recursive: true });

const dbPath = join(persistDir, "data.db");
const db = new Database(dbPath);

// WAL mode for better concurrent reads
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS workspaces (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS skill_templates (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    role TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    task_template TEXT NOT NULL,
    parameters_json TEXT NOT NULL DEFAULT '[]',
    is_default INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS office_layouts (
    id TEXT PRIMARY KEY,
    workspace_id TEXT UNIQUE NOT NULL REFERENCES workspaces(id),
    layout_json TEXT,
    seats_json TEXT,
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS custom_agents (
    id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL REFERENCES workspaces(id),
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    palette INTEGER NOT NULL DEFAULT 0,
    hue_shift INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

// Helpers
function uuid(): string {
  return crypto.randomUUID();
}

// User queries
export function createUser(email: string, passwordHash: string, name: string): { id: string; email: string; name: string } {
  const id = uuid();
  db.prepare("INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)").run(id, email, passwordHash, name);
  return { id, email, name };
}

export function getUserByEmail(email: string): { id: string; email: string; name: string; password_hash: string } | undefined {
  return db.prepare("SELECT id, email, name, password_hash FROM users WHERE email = ?").get(email) as any;
}

export function getUserById(id: string): { id: string; email: string; name: string } | undefined {
  return db.prepare("SELECT id, email, name FROM users WHERE id = ?").get(id) as any;
}

// Workspace queries
export function createWorkspace(ownerId: string, name: string): { id: string; name: string } {
  const id = uuid();
  db.prepare("INSERT INTO workspaces (id, owner_id, name) VALUES (?, ?, ?)").run(id, ownerId, name);
  return { id, name };
}

export function getWorkspaceByOwner(ownerId: string): { id: string; name: string } | undefined {
  return db.prepare("SELECT id, name FROM workspaces WHERE owner_id = ?").get(ownerId) as any;
}

// Skill queries
export interface SkillTemplate {
  id: string;
  workspace_id: string;
  role: string;
  name: string;
  description: string;
  task_template: string;
  parameters_json: string;
  is_default: number;
}

export function getSkills(workspaceId: string, role?: string): SkillTemplate[] {
  if (role) {
    return db.prepare("SELECT * FROM skill_templates WHERE workspace_id = ? AND role = ? ORDER BY role, name").all(workspaceId, role) as SkillTemplate[];
  }
  return db.prepare("SELECT * FROM skill_templates WHERE workspace_id = ? ORDER BY role, name").all(workspaceId) as SkillTemplate[];
}

export function createSkill(workspaceId: string, role: string, name: string, description: string, taskTemplate: string, parameters: any[], isDefault = false): SkillTemplate {
  const id = uuid();
  db.prepare(
    "INSERT INTO skill_templates (id, workspace_id, role, name, description, task_template, parameters_json, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(id, workspaceId, role, name, description, taskTemplate, JSON.stringify(parameters), isDefault ? 1 : 0);
  return { id, workspace_id: workspaceId, role, name, description, task_template: taskTemplate, parameters_json: JSON.stringify(parameters), is_default: isDefault ? 1 : 0 };
}

export function hasSkills(workspaceId: string): boolean {
  const row = db.prepare("SELECT COUNT(*) as count FROM skill_templates WHERE workspace_id = ?").get(workspaceId) as any;
  return row.count > 0;
}

// Layout queries
export function getLayout(workspaceId: string): { layout_json: string | null; seats_json: string | null } | undefined {
  return db.prepare("SELECT layout_json, seats_json FROM office_layouts WHERE workspace_id = ?").get(workspaceId) as any;
}

export function saveLayout(workspaceId: string, layoutJson: string, seatsJson?: string): void {
  const existing = getLayout(workspaceId);
  if (existing) {
    if (seatsJson !== undefined) {
      db.prepare("UPDATE office_layouts SET layout_json = ?, seats_json = ?, updated_at = datetime('now') WHERE workspace_id = ?").run(layoutJson, seatsJson, workspaceId);
    } else {
      db.prepare("UPDATE office_layouts SET layout_json = ?, updated_at = datetime('now') WHERE workspace_id = ?").run(layoutJson, workspaceId);
    }
  } else {
    const id = uuid();
    db.prepare("INSERT INTO office_layouts (id, workspace_id, layout_json, seats_json) VALUES (?, ?, ?, ?)").run(id, workspaceId, layoutJson, seatsJson || null);
  }
}

export function saveSeats(workspaceId: string, seatsJson: string): void {
  const existing = getLayout(workspaceId);
  if (existing) {
    db.prepare("UPDATE office_layouts SET seats_json = ?, updated_at = datetime('now') WHERE workspace_id = ?").run(seatsJson, workspaceId);
  } else {
    const id = uuid();
    db.prepare("INSERT INTO office_layouts (id, workspace_id, seats_json) VALUES (?, ?, ?)").run(id, workspaceId, seatsJson);
  }
}

// Custom agents
export interface CustomAgent {
  id: string;
  workspace_id: string;
  name: string;
  role: string;
  palette: number;
  hue_shift: number;
}

export function getCustomAgents(workspaceId: string): CustomAgent[] {
  return db.prepare("SELECT * FROM custom_agents WHERE workspace_id = ? ORDER BY created_at").all(workspaceId) as CustomAgent[];
}

export function createCustomAgent(workspaceId: string, name: string, role: string, palette: number, hueShift: number): CustomAgent {
  const id = uuid();
  db.prepare(
    "INSERT INTO custom_agents (id, workspace_id, name, role, palette, hue_shift) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, workspaceId, name, role, palette, hueShift);
  return { id, workspace_id: workspaceId, name, role, palette, hue_shift: hueShift };
}

export function deleteCustomAgent(id: string, workspaceId: string): boolean {
  const result = db.prepare("DELETE FROM custom_agents WHERE id = ? AND workspace_id = ?").run(id, workspaceId);
  return result.changes > 0;
}

export { db };
