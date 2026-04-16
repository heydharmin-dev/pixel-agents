import { spawn, type ChildProcess } from "child_process";
import { readdirSync, existsSync } from "fs";
import { join, basename } from "path";
import { homedir } from "os";

interface SpawnedProcess {
  pid: number;
  proc: ChildProcess;
  workingDir: string;
  task: string;
}

const spawned = new Map<number, SpawnedProcess>();

const CLAUDE_BIN = "/opt/homebrew/bin/claude";

export function spawnClaudeSession(
  task: string,
  workingDir: string,
): { success: true; pid: number } | { success: false; error: string } {
  try {
    if (!existsSync(workingDir)) {
      return { success: false, error: `Directory not found: ${workingDir}` };
    }

    // Strip CLAUDECODE env var so child process doesn't think it's nested
    const env = { ...process.env };
    delete env.CLAUDECODE;

    const proc = spawn(CLAUDE_BIN, ["--dangerously-skip-permissions"], {
      cwd: workingDir,
      stdio: ["pipe", "pipe", "pipe"],
      detached: false,
      env,
    });

    if (!proc.pid) {
      return { success: false, error: "Failed to start claude process" };
    }

    const pid = proc.pid;

    // Send the task to stdin
    proc.stdin?.write(task + "\n");

    // Track the process
    spawned.set(pid, { pid, proc, workingDir, task });

    // Cleanup on exit
    proc.on("exit", (code) => {
      spawned.delete(pid);
      console.log(`[Spawner] Claude process ${pid} exited with code ${code}`);
    });

    proc.on("error", (err) => {
      spawned.delete(pid);
      console.error(`[Spawner] Claude process ${pid} error:`, err.message);
    });

    // Drain stdout/stderr to prevent pipe backup
    proc.stdout?.resume();
    proc.stderr?.resume();

    console.log(`[Spawner] Spawned claude process ${pid} in ${workingDir}`);
    return { success: true, pid };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { success: false, error: message };
  }
}

export function killClaudeSession(pid: number): boolean {
  const entry = spawned.get(pid);
  if (!entry) return false;

  try {
    entry.proc.kill("SIGTERM");
    spawned.delete(pid);
    console.log(`[Spawner] Killed claude process ${pid}`);
    return true;
  } catch {
    return false;
  }
}

export function listProjectDirectories(): Array<{ path: string; name: string }> {
  const projectsDir = join(homedir(), ".claude", "projects");
  const results: Array<{ path: string; name: string }> = [];

  try {
    const dirs = readdirSync(projectsDir, { withFileTypes: true });
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue;
      // Directory names are encoded paths like "-Users-heydharmin-myproject"
      const encoded = dir.name;
      const decoded = encoded.replace(/^-/, "/").replace(/-/g, "/");
      if (!existsSync(decoded)) continue;
      const name = basename(decoded);
      results.push({ path: decoded, name });
    }
  } catch {
    // ~/.claude/projects/ may not exist
  }

  return results.sort((a, b) => a.name.localeCompare(b.name));
}

export function cleanupAll(): void {
  for (const [pid, entry] of spawned) {
    try {
      entry.proc.kill("SIGTERM");
      console.log(`[Spawner] Cleanup: killed process ${pid}`);
    } catch {
      // already dead
    }
  }
  spawned.clear();
}
