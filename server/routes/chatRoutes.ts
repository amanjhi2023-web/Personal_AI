import { Router } from "express";
import { handleChat, handleParseCommand } from "../controllers/chatController";

const router = Router();

// Connect the requested /api/chat endpoints as requested by requirements #4 and #5
router.post("/chat", handleChat);
router.post("/gemini/chat", handleChat);

// Command parser integration for the digital operating actions
router.post("/gemini/parse-command", handleParseCommand);

export default router;
