import express from "express";
import { Message, GetHistory, ClearHistory } from "../controllers/chatbot.message.js";

const router = express.Router();

router.post("/message", Message);
router.get("/history", GetHistory);
router.delete("/clear", ClearHistory);

export default router;
