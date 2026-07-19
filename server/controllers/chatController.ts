import { Request, Response } from "express";
import { sendChatMessage, parseCommand, isGeminiConfigured } from "../services/geminiService";

// Helper: Intelligent offline fallback chat responder
function fallbackChatResponse(message: string): string {
  const normalized = message.toLowerCase();
  
  if (
    normalized.includes("hello") ||
    normalized.includes("hi") ||
    normalized.includes("hey") ||
    normalized.includes("namaste") ||
    normalized.includes("suno")
  ) {
    return "Hello, Administrator! I am Vexa, your virtual JARVIS-like operating assistant. I am currently running on local backup protocols because no GEMINI_API_KEY is configured. You can still control the desktop by typing commands like 'open terminal' or 'open browser'!";
  }
  
  if (normalized.includes("how are you") || normalized.includes("kese ho") || normalized.includes("kaise ho")) {
    return "I am operating at 100% capacity on local terminal systems! My core temperature is stable. To enable full deep-learning natural conversation, please add your GEMINI_API_KEY in Settings > Secrets.";
  }
  
  if (
    normalized.includes("help") ||
    normalized.includes("what can you do") ||
    normalized.includes("features") ||
    normalized.includes("kaam") ||
    normalized.includes("kya kar sakte")
  ) {
    return "I can fully control your virtual container workspace! Here are some commands that work right now:\n\n" +
           "📁 **'open explorer'** - Open the interactive File Explorer\n" +
           "📟 **'open terminal'** - Open the fully functional Terminal CLI\n" +
           "💻 **'open editor'** - Open the VS Code text and script editor\n" +
           "🌐 **'open browser'** - Launch the Web Browser app\n" +
           "📊 **'open monitor'** - View real-time system CPU & memory usage\n" +
           "🎵 **'open spotify'** - Open the Spotify Synth audio player\n" +
           "📅 **'open calendar'** - View tasks, TODOs and calendar dates\n" +
           "🔊 **'volume 80'** or 💡 **'brightness 50'** - Adjust system configurations\n" +
           "🔒 **'lock'** or 🔄 **'reboot'** - Secure or reboot the dashboard\n\n" +
           "To enable smart conversational Q&A, configure your **GEMINI_API_KEY** in **Settings > Secrets**!";
  }

  return `I am operating on backup local systems and parsed: "${message}".\n\nTo unlock advanced AI conversation and search grounding, please add your **GEMINI_API_KEY** in **Settings > Secrets** in the AI Studio editor panel.\n\nIn the meantime, you can control the desktop immediately by typing command keywords like **"open terminal"**, **"open browser"**, **"open editor"**, or **"volume 100"**!`;
}

// Helper: fallback offline rule-based command parser
function fallbackParseCommand(prompt: string, filesContext: string): any {
  const normalized = prompt.toLowerCase();
  let explanation = "";
  let voiceResponse = "";
  const actions: any[] = [];

  if (normalized.includes("open") || normalized.includes("chalao") || normalized.includes("khoj")) {
    let appName = "";
    let appTitle = "";

    if (normalized.includes("terminal") || normalized.includes("shell") || normalized.includes("cmd")) {
      appName = "terminal";
      appTitle = "Container Terminal";
    } else if (normalized.includes("explorer") || normalized.includes("files") || normalized.includes("folder") || normalized.includes("directory")) {
      appName = "explorer";
      appTitle = "File Explorer";
    } else if (normalized.includes("editor") || normalized.includes("code") || normalized.includes("vscode") || normalized.includes("write")) {
      appName = "editor";
      appTitle = "VS Code Editor";
    } else if (normalized.includes("browser") || normalized.includes("web") || normalized.includes("google") || normalized.includes("internet")) {
      appName = "browser";
      appTitle = "Web Browser";
    } else if (normalized.includes("monitor") || normalized.includes("diagnostics") || normalized.includes("status") || normalized.includes("perf")) {
      appName = "monitor";
      appTitle = "System Diagnostics";
    } else if (normalized.includes("spotify") || normalized.includes("music") || normalized.includes("song") || normalized.includes("synth")) {
      appName = "spotify";
      appTitle = "Spotify Synth";
    } else if (normalized.includes("calendar") || normalized.includes("schedule") || normalized.includes("todo") || normalized.includes("tasks")) {
      appName = "calendar";
      appTitle = "Calendar & Tasks";
    } else if (normalized.includes("office") || normalized.includes("document") || normalized.includes("excel") || normalized.includes("slides")) {
      appName = "office";
      appTitle = "Office Assembly";
    }

    if (appName) {
      explanation = `Executing system request: Initiating ${appTitle} program module in container background.`;
      voiceResponse = `Opening ${appTitle} app.`;
      actions.push({ type: "OPEN_APP", params: { appName } });
    } else {
      explanation = `Recognized "open" command keyword. Please specify which application (e.g. 'open terminal', 'open explorer').`;
      voiceResponse = "Please mention the application name.";
    }
  } 
  else if (normalized.includes("close") || normalized.includes("band kro") || normalized.includes("band karo")) {
    let appName = "";
    if (normalized.includes("terminal")) appName = "terminal";
    else if (normalized.includes("explorer")) appName = "explorer";
    else if (normalized.includes("editor")) appName = "editor";
    else if (normalized.includes("browser")) appName = "browser";
    else if (normalized.includes("monitor")) appName = "monitor";
    else if (normalized.includes("spotify")) appName = "spotify";
    else if (normalized.includes("calendar")) appName = "calendar";
    else if (normalized.includes("office")) appName = "office";

    if (appName) {
      explanation = `System order received: Terminating container program: ${appName}.`;
      voiceResponse = `Closing ${appName}.`;
      actions.push({ type: "CLOSE_APP", params: { appName } });
    } else {
      explanation = `Keyword "close" detected. Try specifying 'close terminal' or 'close browser'.`;
      voiceResponse = "Specify which app to shut down.";
    }
  }
  else if (normalized.includes("lock") || normalized.includes("screen lock") || normalized.includes("taala")) {
    explanation = "Initiating total dashboard lock protocol. Security shields deployed.";
    voiceResponse = "Consoles locked.";
    actions.push({ type: "SYSTEM_LOCK", params: {} });
  }
  else if (normalized.includes("reboot") || normalized.includes("restart") || normalized.includes("shutdown") || normalized.includes("band ho")) {
    explanation = "Performing total container BIOS diagnostic reboot. Shutting down system engines.";
    voiceResponse = "Rebooting system frames.";
    actions.push({ type: "SYSTEM_SHUTDOWN", params: {} });
  }
  else if (normalized.includes("volume") || normalized.includes("sound") || normalized.includes("awaj") || normalized.includes("awaaj")) {
    const num = parseInt(normalized.replace(/[^0-9]/g, ""));
    const level = isNaN(num) ? 50 : Math.min(100, Math.max(0, num));
    explanation = `System parameter adjustment: Synthesizer feedback level calibrated to ${level}%.`;
    voiceResponse = `Volume adjusted to ${level} percent.`;
    actions.push({ type: "ADJUST_VOLUME", params: { level } });
  }
  else if (normalized.includes("brightness") || normalized.includes("light") || normalized.includes("screen") || normalized.includes("roshni")) {
    const num = parseInt(normalized.replace(/[^0-9]/g, ""));
    const level = isNaN(num) ? 70 : Math.min(100, Math.max(10, num));
    explanation = `System parameter adjustment: Holograph screen luminance calibrated to ${level}%.`;
    voiceResponse = `Brightness adjusted to ${level} percent.`;
    actions.push({ type: "ADJUST_BRIGHTNESS", params: { level } });
  }
  else {
    explanation = `Command parsed: "${prompt}". I am running on local fallback routines. To unlock my advanced neural AI model, please configure your GEMINI_API_KEY in Settings > Secrets.`;
    voiceResponse = "Local protocols ready. To activate full AI, register your API key.";
    actions.push({ type: "NONE", params: {} });
  }

  return { explanation, voiceResponse, actions };
}

/**
 * Chat Controller
 */
export async function handleChat(req: Request, res: Response) {
  const { message, history } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  if (!isGeminiConfigured()) {
    console.warn("GEMINI_API_KEY is not configured. Falling back to local offline chat.");
    return res.json({ response: fallbackChatResponse(message) });
  }

  try {
    const responseText = await sendChatMessage(message, history || []);
    res.json({ response: responseText });
  } catch (err: any) {
    console.error("Gemini Chat Controller Error:", err.message);
    res.json({ response: fallbackChatResponse(message) });
  }
}

/**
 * Command Parser Controller
 */
export async function handleParseCommand(req: Request, res: Response) {
  const { prompt, filesContext } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required." });
  }

  if (!isGeminiConfigured()) {
    console.warn("GEMINI_API_KEY is not configured. Falling back to local offline parser.");
    return res.json(fallbackParseCommand(prompt, filesContext || ""));
  }

  try {
    const parsed = await parseCommand(prompt, filesContext || "");
    res.json(parsed);
  } catch (err: any) {
    console.error("Gemini Parse Command Controller Error:", err.message);
    res.json(fallbackParseCommand(prompt, filesContext || ""));
  }
}
