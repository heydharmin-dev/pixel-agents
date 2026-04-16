import express from "express";
import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { join, dirname, basename } from "path";
import { homedir } from "os";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import { JsonlWatcher, type WatchedFile } from "./watcher.js";
import { processTranscriptLine } from "./parser.js";
import {
  loadCharacterSprites,
  loadWallTiles,
  loadFloorTiles,
  loadFurnitureAssets,
  loadDefaultLayout,
} from "./assetLoader.js";
import type { TrackedAgent, ServerMessage } from "./types.js";
import { spawnClaudeSession, killClaudeSession, listProjectDirectories, cleanupAll } from "./spawner.js";
import { register, login, verifyToken, getMe } from "./auth.js";
import { getSkills, createSkillForWorkspace, deleteSkillById, updateSkillById } from "./skills.js";
import { getLayout, saveLayout, saveSeats, getCustomAgents, createCustomAgent, deleteCustomAgent } from "./db.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || "3456", 10);

interface AuthedWs extends WebSocket {
  userId?: string;
  workspaceId?: string;
  __isAlive?: boolean;
}

// ── State (per-workspace) ─────────────────────
// workspaceId -> Map<sessionId, TrackedAgent>
const wsAgents = new Map<string, Map<string, TrackedAgent>>();
// workspaceId -> virtualId -> palette
const wsVirtualPalettes = new Map<string, Map<number, number>>();
// encoded working dir -> { name, role, workspaceId }
const pendingSpawns = new Map<string, { name?: string; workspaceId: string }>();
// agentId -> workspaceId (for quick lookup)
const agentToWorkspace = new Map<number, string>();

let nextAgentId = 1;
const clients = new Set<AuthedWs>();

function getAgentsForWorkspace(workspaceId: string): Map<string, TrackedAgent> {
  let map = wsAgents.get(workspaceId);
  if (!map) {
    map = new Map();
    wsAgents.set(workspaceId, map);
  }
  return map;
}

// ── Asset loading ─────────────────────────────
const devAssetsRoot = join(__dirname, "..", "webview-ui", "public", "assets");
const prodAssetsRoot = join(__dirname, "public", "assets");
const assetsRoot = existsSync(devAssetsRoot) ? devAssetsRoot : prodAssetsRoot;

console.log(`[Server] Loading assets from: ${assetsRoot}`);

const characterSprites = loadCharacterSprites(assetsRoot);
const wallTiles = loadWallTiles(assetsRoot);
const floorTiles = loadFloorTiles(assetsRoot);
const furnitureAssets = loadFurnitureAssets(assetsRoot);
const defaultLayout = loadDefaultLayout(assetsRoot);

// ── Team setup ────────────────────────────────
const TEAM = [
  { name: "Shreya", role: "Marketing", palette: 3 },
  { name: "Adam", role: "Tech", palette: 0 },
  { name: "Piyush", role: "CEO", palette: 1 },
  { name: "Milind", role: "Strategy", palette: 2 },
  { name: "Dharmin", role: "Design", palette: 4 },
];

// Store palette + hueShift for virtual agents: agentId -> { palette, hueShift }
const wsVirtualMeta = new Map<string, Map<number, { palette: number; hueShift: number }>>();

function makeVirtualAgent(name: string): TrackedAgent {
  return {
    id: nextAgentId++,
    sessionId: "",
    projectDir: "",
    projectName: name,
    jsonlFile: "",
    fileOffset: 0,
    lineBuffer: "",
    activity: "idle",
    activeTools: new Map(),
    activeToolNames: new Map(),
    activeSubagentToolIds: new Map(),
    activeSubagentToolNames: new Map(),
    isWaiting: false,
    permissionSent: false,
    hadToolsInTurn: false,
    lastActivityTime: Date.now(),
  };
}

function ensureTeamForWorkspace(workspaceId: string): void {
  const agents = getAgentsForWorkspace(workspaceId);
  const virtualPalettes = wsVirtualPalettes.get(workspaceId) ?? new Map<number, number>();
  wsVirtualPalettes.set(workspaceId, virtualPalettes);
  const virtualMeta = wsVirtualMeta.get(workspaceId) ?? new Map<number, { palette: number; hueShift: number }>();
  wsVirtualMeta.set(workspaceId, virtualMeta);

  // Default team (only create if this is a fresh workspace with no custom agents)
  const customAgents = getCustomAgents(workspaceId);
  const hasTeamAlready = Array.from(agents.keys()).some((k) => k.startsWith(`virtual-${workspaceId}-`));

  if (!hasTeamAlready && customAgents.length === 0) {
    // Seed default team
    for (const member of TEAM) {
      const virtualId = `virtual-${workspaceId}-${member.name.toLowerCase()}`;
      if (agents.has(virtualId)) continue;
      const agent = makeVirtualAgent(member.name);
      agent.sessionId = virtualId;
      agents.set(virtualId, agent);
      virtualPalettes.set(agent.id, member.palette);
      virtualMeta.set(agent.id, { palette: member.palette, hueShift: 0 });
      agentToWorkspace.set(agent.id, workspaceId);
    }
  }

  // Custom agents
  for (const ca of customAgents) {
    const virtualId = `custom-${ca.id}`;
    if (agents.has(virtualId)) continue;
    const agent = makeVirtualAgent(ca.name);
    agent.sessionId = virtualId;
    agents.set(virtualId, agent);
    virtualPalettes.set(agent.id, ca.palette);
    virtualMeta.set(agent.id, { palette: ca.palette, hueShift: ca.hue_shift });
    agentToWorkspace.set(agent.id, workspaceId);
  }
}

// ── Express app ───────────────────────────────
const app = express();
app.use(express.json());

// REST API
app.post("/api/auth/register", (req, res) => {
  const { email, password, name } = req.body;
  const result = register(email, password, name);
  if ("error" in result) {
    res.status(400).json(result);
  } else {
    ensureTeamForWorkspace(result.workspaceId);
    res.json(result);
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const result = login(email, password);
  if ("error" in result) {
    res.status(401).json(result);
  } else {
    ensureTeamForWorkspace(result.workspaceId);
    res.json(result);
  }
});

function requireAuth(req: express.Request, res: express.Response): { userId: string; workspaceId: string } | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(401).json({ error: "No token" });
    return null;
  }
  const decoded = verifyToken(auth.slice(7));
  if (!decoded) {
    res.status(401).json({ error: "Invalid token" });
    return null;
  }
  return decoded;
}

app.get("/api/auth/me", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const me = getMe(req.headers.authorization!.slice(7));
  if (!me) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }
  res.json(me);
});

app.get("/api/skills", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const role = req.query.role as string | undefined;
  const skills = getSkills(decoded.workspaceId, role);
  res.json({ skills });
});

app.post("/api/skills", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const { role, name, description, taskTemplate, parameters } = req.body;
  if (!role || !name || !taskTemplate) {
    res.status(400).json({ error: "role, name, and taskTemplate are required" });
    return;
  }
  const skill = createSkillForWorkspace(decoded.workspaceId, role, name, description || "", taskTemplate, parameters || []);
  res.json({ skill });
});

app.put("/api/skills/:id", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const { name, description, taskTemplate, parameters } = req.body;
  const ok = updateSkillById(req.params.id, decoded.workspaceId, { name, description, taskTemplate, parameters });
  if (!ok) {
    res.status(404).json({ error: "Skill not found" });
    return;
  }
  res.json({ success: true });
});

app.delete("/api/skills/:id", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const ok = deleteSkillById(req.params.id, decoded.workspaceId);
  if (!ok) {
    res.status(404).json({ error: "Skill not found" });
    return;
  }
  res.json({ success: true });
});

// Custom Agents
app.get("/api/agents", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const agents = getCustomAgents(decoded.workspaceId);
  res.json({ agents });
});

app.post("/api/agents", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const { name, role, palette, hueShift } = req.body;
  if (!name || !role) {
    res.status(400).json({ error: "name and role are required" });
    return;
  }
  const p = Math.max(0, Math.min(5, parseInt(palette ?? 0, 10)));
  const h = Math.max(-180, Math.min(180, parseInt(hueShift ?? 0, 10)));
  const agent = createCustomAgent(decoded.workspaceId, name.trim(), role, p, h);

  // Add to in-memory agents map
  const agents = getAgentsForWorkspace(decoded.workspaceId);
  const virtualId = `custom-${agent.id}`;
  const tracked = makeVirtualAgent(agent.name);
  tracked.sessionId = virtualId;
  agents.set(virtualId, tracked);

  const virtualMeta = wsVirtualMeta.get(decoded.workspaceId) ?? new Map();
  wsVirtualMeta.set(decoded.workspaceId, virtualMeta);
  virtualMeta.set(tracked.id, { palette: agent.palette, hueShift: agent.hue_shift });

  const virtualPalettes = wsVirtualPalettes.get(decoded.workspaceId) ?? new Map();
  wsVirtualPalettes.set(decoded.workspaceId, virtualPalettes);
  virtualPalettes.set(tracked.id, agent.palette);

  agentToWorkspace.set(tracked.id, decoded.workspaceId);

  // Broadcast to the workspace so clients update
  broadcastToWorkspace(decoded.workspaceId, { type: "agentCreated", id: tracked.id, folderName: agent.name });

  res.json({ agent, agentId: tracked.id });
});

app.delete("/api/agents/:id", (req, res) => {
  const decoded = requireAuth(req, res);
  if (!decoded) return;
  const ok = deleteCustomAgent(req.params.id, decoded.workspaceId);
  if (!ok) {
    res.status(404).json({ error: "Agent not found" });
    return;
  }
  // Remove from in-memory
  const agents = getAgentsForWorkspace(decoded.workspaceId);
  const virtualId = `custom-${req.params.id}`;
  const agent = agents.get(virtualId);
  if (agent) {
    agents.delete(virtualId);
    agentToWorkspace.delete(agent.id);
    broadcastToWorkspace(decoded.workspaceId, { type: "agentClosed", id: agent.id });
  }
  res.json({ success: true });
});

// Serve production build
app.use(express.static(join(__dirname, "public")));

const server = createServer(app);
const wss = new WebSocketServer({ server });

// ── Heartbeat ─────────────────────────────────
setInterval(() => {
  for (const ws of clients) {
    if (ws.__isAlive === false) {
      clients.delete(ws);
      ws.terminate();
      continue;
    }
    ws.__isAlive = false;
    ws.ping();
  }
}, 30_000);

// ── Broadcast to workspace ────────────────────
function broadcastToWorkspace(workspaceId: string, msg: ServerMessage): void {
  const data = JSON.stringify(msg);
  for (const client of clients) {
    if (client.workspaceId === workspaceId && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

// ── Send initial data to a workspace client ──
function sendInitialData(ws: AuthedWs): void {
  if (!ws.workspaceId) return;
  ws.send(JSON.stringify({ type: "settingsLoaded", soundEnabled: false }));
  if (characterSprites) ws.send(JSON.stringify({ type: "characterSpritesLoaded", characters: characterSprites.characters }));
  if (wallTiles) ws.send(JSON.stringify({ type: "wallTilesLoaded", sprites: wallTiles.sprites }));
  if (floorTiles) ws.send(JSON.stringify({ type: "floorTilesLoaded", sprites: floorTiles.sprites }));
  if (furnitureAssets) {
    ws.send(JSON.stringify({
      type: "furnitureAssetsLoaded",
      catalog: furnitureAssets.catalog,
      sprites: furnitureAssets.sprites,
    }));
  }

  const agents = getAgentsForWorkspace(ws.workspaceId);
  const virtualMeta = wsVirtualMeta.get(ws.workspaceId) ?? new Map();
  const agentList = Array.from(agents.values());
  const agentIds = agentList.map((a) => a.id);
  const folderNames: Record<number, string> = {};
  const agentMeta: Record<number, { palette?: number; hueShift?: number; seatId?: string }> = {};

  // Load persisted seats from DB
  const layoutRow = getLayout(ws.workspaceId);
  const persistedSeats = layoutRow?.seats_json ? JSON.parse(layoutRow.seats_json) : {};

  for (const a of agentList) {
    folderNames[a.id] = a.projectName;
    const vm = virtualMeta.get(a.id);
    const seat = persistedSeats[a.id];
    agentMeta[a.id] = {
      palette: seat?.palette ?? vm?.palette,
      hueShift: seat?.hueShift ?? vm?.hueShift ?? 0,
      seatId: seat?.seatId ?? undefined,
    };
  }
  ws.send(JSON.stringify({ type: "existingAgents", agents: agentIds, folderNames, agentMeta }));

  const layoutJson = layoutRow?.layout_json ? JSON.parse(layoutRow.layout_json) : defaultLayout;
  ws.send(JSON.stringify({ type: "layoutLoaded", layout: layoutJson, version: layoutJson ? 1 : 0 }));
}

// ── WebSocket handler ─────────────────────────
wss.on("connection", (ws: AuthedWs) => {
  ws.__isAlive = true;
  ws.on("pong", () => { ws.__isAlive = true; });
  clients.add(ws);

  ws.on("message", (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      // Auth handshake
      if (msg.type === "authenticate") {
        const decoded = verifyToken(msg.token);
        if (!decoded) {
          ws.send(JSON.stringify({ type: "authError", error: "Invalid token" }));
          return;
        }
        ws.userId = decoded.userId;
        ws.workspaceId = decoded.workspaceId;
        ensureTeamForWorkspace(decoded.workspaceId);
        const me = getMe(msg.token);
        if (me) {
          ws.send(JSON.stringify({ type: "authenticated", user: me.user, workspaceId: me.workspaceId }));
        }
        return;
      }

      // All other messages require auth
      if (!ws.workspaceId) {
        ws.send(JSON.stringify({ type: "authError", error: "Not authenticated" }));
        return;
      }

      if (msg.type === "webviewReady" || msg.type === "ready") {
        sendInitialData(ws);
      } else if (msg.type === "saveLayout") {
        try {
          saveLayout(ws.workspaceId, JSON.stringify(msg.layout));
          const data = JSON.stringify({ type: "layoutLoaded", layout: msg.layout, version: 1 });
          for (const client of clients) {
            if (client !== ws && client.workspaceId === ws.workspaceId && client.readyState === WebSocket.OPEN) {
              client.send(data);
            }
          }
        } catch (err) {
          console.error(`[Server] Failed to save layout:`, err);
        }
      } else if (msg.type === "saveAgentSeats") {
        try {
          saveSeats(ws.workspaceId, JSON.stringify(msg.seats));
        } catch (err) {
          console.error(`[Server] Failed to save seats:`, err);
        }
      } else if (msg.type === "spawnAgent") {
        if (msg.name) {
          const encoded = msg.workingDir.replace(/\//g, "-");
          pendingSpawns.set(encoded, { name: msg.name, workspaceId: ws.workspaceId });
        } else {
          const encoded = msg.workingDir.replace(/\//g, "-");
          pendingSpawns.set(encoded, { workspaceId: ws.workspaceId });
        }
        const taskWithRole = msg.role
          ? `You are a senior ${msg.role} specialist. Focus on ${msg.role} best practices.\n\n${msg.task}`
          : msg.task;
        const result = spawnClaudeSession(taskWithRole, msg.workingDir);
        if (result.success) {
          ws.send(JSON.stringify({ type: "spawnResult", success: true }));
        } else {
          ws.send(JSON.stringify({ type: "spawnResult", success: false, error: result.error }));
        }
      } else if (msg.type === "killAgent") {
        const killed = killClaudeSession(msg.pid);
        if (killed) {
          broadcastToWorkspace(ws.workspaceId, { type: "agentKilled", pid: msg.pid });
        }
      } else if (msg.type === "listDirectories") {
        const directories = listProjectDirectories();
        ws.send(JSON.stringify({ type: "directoryList", directories }));
      } else if (msg.type === "getSkills") {
        const skills = getSkills(ws.workspaceId);
        ws.send(JSON.stringify({ type: "skillsList", skills }));
      }
    } catch (err) {
      console.error("[Server] Message error:", err);
    }
  });

  ws.on("close", () => clients.delete(ws));
});

// ── File watcher ──────────────────────────────
const watcher = new JsonlWatcher();

watcher.on("fileAdded", (file: WatchedFile) => {
  // Check which workspace this file belongs to via pending spawn
  const dirName = basename(dirname(file.path));
  const pending = pendingSpawns.get(dirName);

  if (!pending) {
    // No pending spawn — this is probably an external claude session
    // We don't know which workspace it belongs to, so skip it
    // (in a real SaaS, you'd need to associate via some other mechanism)
    return;
  }

  const workspaceId = pending.workspaceId;
  const agents = getAgentsForWorkspace(workspaceId);

  if (agents.has(file.sessionId)) return;

  const displayName = pending.name || file.projectName;
  pendingSpawns.delete(dirName);

  const agent: TrackedAgent = {
    id: nextAgentId++,
    sessionId: file.sessionId,
    projectDir: dirname(file.path),
    projectName: displayName,
    jsonlFile: file.path,
    fileOffset: 0,
    lineBuffer: "",
    activity: "idle",
    activeTools: new Map(),
    activeToolNames: new Map(),
    activeSubagentToolIds: new Map(),
    activeSubagentToolNames: new Map(),
    isWaiting: false,
    permissionSent: false,
    hadToolsInTurn: false,
    lastActivityTime: Date.now(),
  };

  agents.set(file.sessionId, agent);
  agentToWorkspace.set(agent.id, workspaceId);
  broadcastToWorkspace(workspaceId, { type: "agentCreated", id: agent.id, folderName: agent.projectName });
  console.log(`[${workspaceId.slice(0, 8)}] Agent ${agent.id} joined: ${displayName} (${file.sessionId.slice(0, 8)})`);
});

watcher.on("fileRemoved", (file: WatchedFile) => {
  for (const [workspaceId, agents] of wsAgents) {
    const agent = agents.get(file.sessionId);
    if (!agent) continue;
    agents.delete(file.sessionId);
    agentToWorkspace.delete(agent.id);
    broadcastToWorkspace(workspaceId, { type: "agentClosed", id: agent.id });
    console.log(`[${workspaceId.slice(0, 8)}] Agent ${agent.id} left: ${agent.projectName}`);
    return;
  }
});

watcher.on("line", (file: WatchedFile, line: string) => {
  for (const [workspaceId, agents] of wsAgents) {
    const agent = agents.get(file.sessionId);
    if (!agent) continue;
    processTranscriptLine(line, agent, (msg) => broadcastToWorkspace(workspaceId, msg));
    return;
  }
});

// Start
watcher.start();
server.listen(PORT, () => {
  console.log(`Pixel Agents server running at http://localhost:${PORT}`);
  console.log(`Watching ~/.claude/projects/ for active sessions...`);
});

function shutdown() {
  cleanupAll();
  watcher.stop();
  server.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
