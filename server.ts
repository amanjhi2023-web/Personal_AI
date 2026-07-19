import express from "express";
import path from "path";
import fs from "fs";
import os from "os";
import { exec } from "child_process";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import chatRouter from "./server/routes/chatRoutes";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "20mb" }));
app.use("/api", chatRouter);

// Helper: safe relative path resolution in workspace
const workspaceRoot = process.cwd();
function safePath(targetPath: string): string {
  const resolved = path.resolve(workspaceRoot, targetPath);
  if (!resolved.startsWith(workspaceRoot)) {
    throw new Error("Access denied: path is outside workspace root");
  }
  return resolved;
}

// 1. API: System Info (Real-time CPU, Memory, Disk, OS)
app.get("/api/system-info", async (req, res) => {
  try {
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const loadAvg = os.loadavg();
    const platform = os.platform();
    const release = os.release();
    const uptime = os.uptime();

    // Get disk space via df -h on linux
    let diskUsage = { total: "100G", used: "15G", free: "85G", percent: "15%" };
    try {
      await new Promise<void>((resolve) => {
        exec("df -h .", (error, stdout) => {
          if (!error && stdout) {
            const lines = stdout.trim().split("\n");
            if (lines.length > 1) {
              const parts = lines[1].split(/\s+/);
              if (parts.length >= 5) {
                diskUsage = {
                  total: parts[1],
                  used: parts[2],
                  free: parts[3],
                  percent: parts[4],
                };
              }
            }
          }
          resolve();
        });
      });
    } catch {
      // Fallback
    }

    res.json({
      cpu: {
        model: cpus[0]?.model || "Unknown CPU",
        cores: cpus.length,
        loadAverage: loadAvg,
      },
      memory: {
        total: totalMem,
        free: freeMem,
        used: totalMem - freeMem,
        percent: Math.round(((totalMem - freeMem) / totalMem) * 100),
      },
      disk: diskUsage,
      os: {
        platform,
        release,
        hostname: os.hostname(),
        uptime,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. API: Workspace File Operations
// List files recursively (excluding blacklisted folders)
function getFilesRecursively(dir: string, baseDir: string = ""): any[] {
  const absolutePath = path.join(dir, baseDir);
  const items = fs.readdirSync(absolutePath);
  let results: any[] = [];

  for (const item of items) {
    if (
      ["node_modules", ".git", "dist", ".vite", "package-lock.json", "assets"].includes(
        item
      )
    ) {
      continue;
    }

    const relativePath = path.join(baseDir, item);
    const fullPath = path.join(absolutePath, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      results.push({
        name: item,
        path: relativePath,
        type: "directory",
        children: getFilesRecursively(dir, relativePath),
      });
    } else {
      results.push({
        name: item,
        path: relativePath,
        type: "file",
        size: stat.size,
        updatedAt: stat.mtime,
      });
    }
  }
  return results;
}

app.get("/api/workspace/files", (req, res) => {
  try {
    const files = getFilesRecursively(workspaceRoot);
    res.json({ files });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create/Update File
app.post("/api/workspace/write", (req, res) => {
  try {
    const { filePath, content } = req.body;
    if (!filePath) {
      return res.status(400).json({ error: "Missing filePath parameter" });
    }
    const dest = safePath(filePath);
    const parentDir = path.dirname(dest);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(dest, content || "");
    res.json({ success: true, message: `File saved successfully at ${filePath}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Read File Content
app.get("/api/workspace/read", (req, res) => {
  try {
    const { filePath } = req.query;
    if (!filePath || typeof filePath !== "string") {
      return res.status(400).json({ error: "Missing filePath parameter" });
    }
    const dest = safePath(filePath);
    if (!fs.existsSync(dest)) {
      return res.status(404).json({ error: "File not found" });
    }
    const stat = fs.statSync(dest);
    if (stat.isDirectory()) {
      return res.status(400).json({ error: "Path is a directory" });
    }
    const content = fs.readFileSync(dest, "utf-8");
    res.json({ content, size: stat.size, updatedAt: stat.mtime });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete File/Folder
app.post("/api/workspace/delete", (req, res) => {
  try {
    const { filePath } = req.body;
    if (!filePath) {
      return res.status(400).json({ error: "Missing filePath parameter" });
    }
    const dest = safePath(filePath);
    if (!fs.existsSync(dest)) {
      return res.status(404).json({ error: "File or directory not found" });
    }
    const stat = fs.statSync(dest);
    if (stat.isDirectory()) {
      fs.rmSync(dest, { recursive: true, force: true });
    } else {
      fs.unlinkSync(dest);
    }
    res.json({ success: true, message: `${filePath} deleted successfully` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Rename/Move File/Folder
app.post("/api/workspace/rename", (req, res) => {
  try {
    const { oldPath, newPath } = req.body;
    if (!oldPath || !newPath) {
      return res.status(400).json({ error: "Missing oldPath or newPath parameter" });
    }
    const src = safePath(oldPath);
    const dest = safePath(newPath);

    if (!fs.existsSync(src)) {
      return res.status(404).json({ error: "Source path not found" });
    }

    const parentDir = path.dirname(dest);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    fs.renameSync(src, dest);
    res.json({ success: true, message: `Moved/Renamed to ${newPath}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Create Folder
app.post("/api/workspace/folder", (req, res) => {
  try {
    const { folderPath } = req.body;
    if (!folderPath) {
      return res.status(400).json({ error: "Missing folderPath parameter" });
    }
    const dest = safePath(folderPath);
    if (fs.existsSync(dest)) {
      return res.status(400).json({ error: "Directory already exists" });
    }
    fs.mkdirSync(dest, { recursive: true });
    res.json({ success: true, message: `Folder created at ${folderPath}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. API: Container Terminal/Command Executor (Sandbox)
app.post("/api/terminal/execute", (req, res) => {
  const { command } = req.body;
  if (!command) {
    return res.status(400).json({ error: "No command provided" });
  }

  // Execute terminal commands safely within workspace context
  exec(command, { cwd: workspaceRoot, timeout: 30000 }, (error, stdout, stderr) => {
    res.json({
      stdout: stdout || "",
      stderr: stderr || "",
      code: error ? error.code : 0,
      success: !error,
    });
  });
});

// 4. API: Document / File Upload parser for RAG
app.post("/api/rag/upload", (req, res) => {
  const { fileName, content } = req.body;
  if (!fileName || !content) {
    return res.status(400).json({ error: "Missing fileName or content" });
  }
  try {
    const dir = path.join(workspaceRoot, "uploads");
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const dest = safePath(path.join("uploads", fileName));
    fs.writeFileSync(dest, content);
    res.json({ success: true, filePath: path.join("uploads", fileName) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Helper: Intelligent offline fallback rule-based command parser
function fallbackParseCommand(prompt: string, filesContext?: string): any {
  const normalized = prompt.toLowerCase().trim();
  let explanation = `Secondary offline protocol initiated. Running local parser for: "${prompt}".`;
  let voiceResponse = "Secondary core active. Command initialized.";
  let actions: any[] = [];

  // 1. App Launching Rules (English & Hinglish)
  if (
    normalized.includes("terminal") ||
    normalized.includes("command prompt") ||
    normalized.includes("bash") ||
    normalized.includes("cmd") ||
    normalized.includes("shell")
  ) {
    explanation = "Opening the Container Terminal CLI Console.";
    voiceResponse = "Accessing terminal grid.";
    actions.push({ type: "OPEN_APP", params: { appName: "terminal" } });
  } else if (
    normalized.includes("explorer") ||
    normalized.includes("file") ||
    normalized.includes("folder") ||
    normalized.includes("document") ||
    normalized.includes("drive") ||
    normalized.includes("directory")
  ) {
    explanation = "Launching the Virtual File Explorer.";
    voiceResponse = "File explorer open.";
    actions.push({ type: "OPEN_APP", params: { appName: "explorer" } });
  } else if (
    normalized.includes("editor") ||
    normalized.includes("vscode") ||
    normalized.includes("code") ||
    normalized.includes("vs code") ||
    normalized.includes("script") ||
    normalized.includes("program")
  ) {
    explanation = "Launching VS Code Environment.";
    voiceResponse = "Editor initialized.";
    actions.push({ type: "OPEN_APP", params: { appName: "editor" } });
  } else if (
    normalized.includes("browser") ||
    normalized.includes("web") ||
    normalized.includes("chrome") ||
    normalized.includes("internet") ||
    normalized.includes("google") ||
    normalized.includes("website")
  ) {
    explanation = "Launching Hyper-Web Browser.";
    voiceResponse = "Browser active.";
    actions.push({ type: "OPEN_APP", params: { appName: "browser" } });
  } else if (
    normalized.includes("monitor") ||
    normalized.includes("diagnostics") ||
    normalized.includes("system") ||
    normalized.includes("cpu") ||
    normalized.includes("ram") ||
    normalized.includes("memory") ||
    normalized.includes("task manager")
  ) {
    explanation = "Opening System Diagnostics Monitor.";
    voiceResponse = "Diagnostics online.";
    actions.push({ type: "OPEN_APP", params: { appName: "monitor" } });
  } else if (
    normalized.includes("spotify") ||
    normalized.includes("music") ||
    normalized.includes("song") ||
    normalized.includes("playlist") ||
    normalized.includes("audio") ||
    normalized.includes("synth")
  ) {
    explanation = "Activating Spotify Synthesizer.";
    voiceResponse = "Music channel online.";
    actions.push({ type: "OPEN_APP", params: { appName: "spotify" } });
  } else if (
    normalized.includes("calendar") ||
    normalized.includes("tasks") ||
    normalized.includes("todo") ||
    normalized.includes("schedule") ||
    normalized.includes("planner")
  ) {
    explanation = "Opening Calendar & Task Planner.";
    voiceResponse = "Calendar loaded.";
    actions.push({ type: "OPEN_APP", params: { appName: "calendar" } });
  } else if (
    normalized.includes("office") ||
    normalized.includes("spreadsheet") ||
    normalized.includes("excel") ||
    normalized.includes("word") ||
    normalized.includes("powerpoint") ||
    normalized.includes("assembly")
  ) {
    explanation = "Opening Office Document Assembly.";
    voiceResponse = "Office loaded.";
    actions.push({ type: "OPEN_APP", params: { appName: "office" } });
  } 
  
  // 2. Hardware/Luminance Adjustment Rules
  else if (normalized.includes("volume")) {
    let level = 70;
    const match = normalized.match(/volume\s+(\d+)/) || normalized.match(/(\d+)\s*%/);
    if (match) level = Math.min(100, Math.max(0, parseInt(match[1])));
    explanation = `Adjusting system synthesizer volume to ${level}%.`;
    voiceResponse = `Volume level ${level} percent.`;
    actions.push({ type: "ADJUST_VOLUME", params: { level } });
  } else if (normalized.includes("brightness") || normalized.includes("light") || normalized.includes("screen")) {
    let level = 90;
    const match = normalized.match(/(?:brightness|light)\s+(\d+)/) || normalized.match(/(\d+)\s*%/);
    if (match) level = Math.min(100, Math.max(10, parseInt(match[1])));
    explanation = `Adjusting holograph screen brightness to ${level}%.`;
    voiceResponse = `Luminosity updated to ${level} percent.`;
    actions.push({ type: "ADJUST_BRIGHTNESS", params: { level } });
  } 
  
  // 3. System States (Lock, Shutdown, Wi-Fi)
  else if (normalized.includes("lock") || normalized.includes("secure") || normalized.includes("screenlock")) {
    explanation = "Locking system terminal dashboard.";
    voiceResponse = "Console secured.";
    actions.push({ type: "SYSTEM_LOCK", params: {} });
  } else if (
    normalized.includes("shutdown") ||
    normalized.includes("reboot") ||
    normalized.includes("restart") ||
    normalized.includes("band")
  ) {
    explanation = "Triggering system diagnostic reboot.";
    voiceResponse = "Initiating core reset.";
    actions.push({ type: "SYSTEM_SHUTDOWN", params: { delayMinutes: 0 } });
  } 
  
  // 4. File Writing Fallback Rule
  else if (
    normalized.includes("create file") ||
    normalized.includes("write file") ||
    normalized.includes("make file") ||
    normalized.includes("naya file") ||
    normalized.includes("save")
  ) {
    let filePath = "unnamed_script.py";
    let content = "print('Hello from Vexa offline shell!')";
    
    if (normalized.includes("countdown") || normalized.includes("timer")) {
      filePath = "countdown.py";
      content = `import time\nprint("Vexa Countdown Initiated!")\nfor i in range(10, 0, -1):\n    print(f"Time Remaining: {i}s")\n    time.sleep(1)\nprint("System active!")`;
    } else if (normalized.includes("hello") || normalized.includes("world")) {
      filePath = "hello.js";
      content = `console.log("Hello, Administrator! Vexa virtual core has compiled this file successfully.");`;
    } else if (normalized.includes("notes") || normalized.includes("todo")) {
      filePath = "notes.txt";
      content = `Vexa OS Local Notes:\n- Configure GEMINI_API_KEY in Secrets\n- Build amazing full-stack React projects\n- Run custom bash commands in Terminal CLI`;
    }

    explanation = `Generating and compiling file at: ${filePath}`;
    voiceResponse = `File created successfully.`;
    actions.push({ type: "WRITE_FILE", params: { filePath, content } });
  } 
  
  // 5. Default Fallback
  else {
    explanation = `Command parsed: "${prompt}". I am running on local fallback routines. To unlock my advanced neural AI model, please configure your GEMINI_API_KEY in Settings > Secrets.`;
    voiceResponse = "Local protocols ready. To activate full AI, register your API key.";
    actions.push({ type: "NONE", params: {} });
  }

  return { explanation, voiceResponse, actions };
}


// Integrate Vite Middleware for dev or serve index.html in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Vexa AI Core Online. Hyper-interface running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
