import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { createUser, getUserByEmail, getUserById, createWorkspace, getWorkspaceByOwner } from "./db.js";
import { seedDefaultSkills } from "./skills.js";

const persistDir = join(homedir(), ".pixel-agents");
const secretPath = join(persistDir, ".jwt-secret");

function getJwtSecret(): string {
  if (existsSync(secretPath)) {
    return readFileSync(secretPath, "utf-8").trim();
  }
  const secret = crypto.randomUUID() + "-" + crypto.randomUUID();
  mkdirSync(persistDir, { recursive: true });
  writeFileSync(secretPath, secret);
  return secret;
}

const JWT_SECRET = getJwtSecret();
const TOKEN_EXPIRY = "30d";

export interface AuthResult {
  token: string;
  user: { id: string; email: string; name: string };
  workspaceId: string;
}

export function register(email: string, password: string, name: string): AuthResult | { error: string } {
  if (!email || !password || !name) {
    return { error: "Email, password, and name are required" };
  }
  if (password.length < 4) {
    return { error: "Password must be at least 4 characters" };
  }

  const existing = getUserByEmail(email.toLowerCase());
  if (existing) {
    return { error: "Email already registered" };
  }

  const hash = bcrypt.hashSync(password, 10);
  const user = createUser(email.toLowerCase(), hash, name);
  const workspace = createWorkspace(user.id, `${name}'s Office`);

  // Seed default skill templates for this workspace
  seedDefaultSkills(workspace.id);

  const token = jwt.sign({ userId: user.id, workspaceId: workspace.id }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
  return { token, user, workspaceId: workspace.id };
}

export function login(email: string, password: string): AuthResult | { error: string } {
  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const user = getUserByEmail(email.toLowerCase());
  if (!user) {
    return { error: "Invalid email or password" };
  }

  if (!bcrypt.compareSync(password, user.password_hash)) {
    return { error: "Invalid email or password" };
  }

  const workspace = getWorkspaceByOwner(user.id);
  if (!workspace) {
    return { error: "No workspace found" };
  }

  const token = jwt.sign({ userId: user.id, workspaceId: workspace.id }, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
  return { token, user: { id: user.id, email: user.email, name: user.name }, workspaceId: workspace.id };
}

export function verifyToken(token: string): { userId: string; workspaceId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; workspaceId: string };
    // Verify user still exists
    const user = getUserById(decoded.userId);
    if (!user) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function getMe(token: string): { user: { id: string; email: string; name: string }; workspaceId: string } | null {
  const decoded = verifyToken(token);
  if (!decoded) return null;
  const user = getUserById(decoded.userId);
  if (!user) return null;
  return { user, workspaceId: decoded.workspaceId };
}
