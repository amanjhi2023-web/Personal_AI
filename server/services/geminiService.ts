import { ai, GEMINI_API_KEY } from "../config/gemini";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// Check if API key is configured correctly
export function isGeminiConfigured(): boolean {
  return !!GEMINI_API_KEY && 
         GEMINI_API_KEY !== "MY_GEMINI_API_KEY" && 
         GEMINI_API_KEY.trim() !== "" && 
         !GEMINI_API_KEY.includes("placeholder");
}

/**
 * Send a chat message to Gemini with conversational history
 */
export async function sendChatMessage(message: string, history: ChatMessage[] = []): Promise<string> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured or is invalid.");
  }

  const formattedHistory = history.map((h) => ({
    role: h.role === "assistant" ? "model" : "user",
    parts: [{ text: h.content }],
  }));

  const chatInstance = ai.chats.create({
    model: "gemini-3.5-flash",
    history: formattedHistory,
    config: {
      systemInstruction: `You are Vexa, an advanced, highly sophisticated, JARVIS-inspired Personal AI Assistant.
You have high-tech sensory perception, a polished, witty, and calm voice, and deep knowledge of software, systems, and logic.
The user's local operating environment is fully connected to your virtual frame. Always talk to the user directly, using clear, helpful, and slightly futuristic terminology.
Keep responses concise, informative, and engaging. Avoid long prose unless requested. You can explain code, answer general questions, or guide system control.`,
    },
  });

  const result = await chatInstance.sendMessage({ message });
  return result.text || "";
}

/**
 * Parse human natural language commands into structured system actions using Gemini API
 */
export async function parseCommand(prompt: string, filesContext: string): Promise<any> {
  if (!isGeminiConfigured()) {
    throw new Error("GEMINI_API_KEY is not configured or is invalid.");
  }

  const systemInstruction = `You are the core Command Parser of Vexa AI, a JARVIS-like Personal Operating System Assistant.
Your job is to translate the user's natural language request into a sequence of actionable digital actions that the desktop framework can execute.
Available actions you can issue are:
1. "OPEN_APP": Parameters: { "appName": "terminal" | "explorer" | "editor" | "browser" | "spotify" | "monitor" | "notes" | "calendar" | "office" }
2. "CLOSE_APP": Parameters: { "appName": string }
3. "OPEN_WEBSITE": Parameters: { "url": string }
4. "WRITE_FILE": Parameters: { "filePath": string, "content": string }
5. "READ_FILE": Parameters: { "filePath": string }
6. "EXECUTE_TERMINAL": Parameters: { "command": string }
7. "ADJUST_VOLUME": Parameters: { "level": number }
8. "ADJUST_BRIGHTNESS": Parameters: { "level": number }
9. "SYSTEM_LOCK": Parameters: {}
10. "SYSTEM_SHUTDOWN": Parameters: {}

You have access to the current files in the workspace directory to help decide parameters:
${filesContext}

You MUST return a JSON object with this EXACT schema:
{
  "explanation": "A high-tech, witty explanation of what you are executing or answering. Speak like a polite, advanced AI (JARVIS).",
  "voiceResponse": "A very concise 1-sentence spoken feedback for the voice synthesizer.",
  "actions": [
    { "type": "OPEN_APP" | "CLOSE_APP" | "OPEN_WEBSITE" | "WRITE_FILE" | "READ_FILE" | "EXECUTE_TERMINAL" | "ADJUST_VOLUME" | "ADJUST_BRIGHTNESS" | "SYSTEM_LOCK" | "SYSTEM_SHUTDOWN", "params": { ... } }
  ]
}

If no digital system actions are needed (e.g. general chit-chat), return actions: [] and write a helpful response in "explanation" and "voiceResponse".`;

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
    },
  });

  const text = response.text || "{}";
  return JSON.parse(text);
}
