import { botResponses } from "../constants/responses.js";
import User from "../models/user.model.js";
import Bot from "../models/bot.model.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Primary model with Google Search Grounding for maximum accuracy
const model = genAI.getGenerativeModel({ 
  model: "gemini-2.0-flash",
  tools: [{ googleSearchRetrieval: { dynamicRetrievalConfig: { mode: "MODE_DYNAMIC", dynamicThreshold: 0.3 } } }] 
}); 

const fallbackModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); 
const lastResortModel = genAI.getGenerativeModel({ model: "gemini-1.5-flash-8b" }); 

export const Message = async (req, res) => {
  try {
    const { text } = req.body;
    console.log("User Input:", text);

    if (!text?.trim()) {
      return res.status(400).json({ error: "Text cannot be empty" });
    }

    // Save user message
    await User.create({ sender: "user", text });

    // 1. Exact & Partial Matching (Fast Path to save Quota)
    const normalizedText = text.toLowerCase().trim().replace(/[?.,!]/g, "");
    
    // Check if the input is a simple greeting or identity query from the dictionary
    const dictionaryMatch = Object.keys(botResponses).find(key => 
      normalizedText === key || 
      (normalizedText.length > 2 && normalizedText.includes(key) && ["who is", "what is", "define", "tell me about", "pallabi"].some(v => normalizedText.includes(v)))
    );
    
    let botResponse = dictionaryMatch ? botResponses[dictionaryMatch] : null;
    
    // 2. AI Path (Triple Fallback Strategy)
    if (!botResponse) {
      console.log("Routing to AI Stream...");
      const systemPrompt = `
        SYSTEM IDENTITY:
        You are PallabiX, a state-of-the-art AI Intelligence System developed by Pallabi Kar.
        
        CORE DIRECTIVES:
        - Provide MAXIMUM ACCURACY. Use the provided search grounding if relevant.
        - NEVER Hallucinate. If unsure, state you lack sufficient data.
        - Response Tone: Professional and Authoritative.
        
        USER INPUT: ${text}
      `;

      const generateAIResponse = async (modelInstance) => {
        const result = await modelInstance.generateContent({
          contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
          generationConfig: { temperature: 0, topP: 0.9, topK: 30, maxOutputTokens: 2048 }
        });
        return result.response.text();
      };

      try {
        botResponse = await generateAIResponse(model);
      } catch (err1) {
        console.error("Primary Level Saturated, Failover 1...");
        try {
          botResponse = await generateAIResponse(fallbackModel);
        } catch (err2) {
          console.error("Secondary Level Saturated, Failover 2...");
          try {
            botResponse = await generateAIResponse(lastResortModel);
          } catch (err3) {
            console.error("Neural Cycle Peak Detected. Final attempt in 3s...");
            // Final attempt with primary after a tiny pause to handle burst traffic
            await new Promise(r => setTimeout(r, 3000));
            try {
               botResponse = await generateAIResponse(model);
            } catch (errFinal) {
               botResponse = "⚠️ **Neural Flux Detected**: My high-level clusters are currently undergoing a mandatory cooling cycle. Please try again in 30 seconds for a full-power response, or ask a simpler greeting!";
            }
          }
        }
      }
    }

    // Save bot response
    await Bot.create({ text: botResponse });

    return res.status(200).json({ botMessage: botResponse });

  } catch (error) {
    console.error("Critical Error in Message Controller:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const GetHistory = async (req, res) => {
  try {
    const userMessages = await User.find().lean();
    const botMessages = await Bot.find().lean();

    // Combine and add sender tag to bot messages
    const combined = [
      ...userMessages,
      ...botMessages.map(msg => ({ ...msg, sender: "bot" }))
    ];

    // Sort by timestamp
    const sortedHistory = combined.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

    // Limit to last 50 for performance
    const history = sortedHistory.slice(-50);

    return res.status(200).json(history);
  } catch (error) {
    console.error("Error fetching history:", error);
    return res.status(500).json({ error: "Failed to fetch chat history" });
  }
};

export const ClearHistory = async (req, res) => {
  try {
    await User.deleteMany({});
    await Bot.deleteMany({});
    return res.status(200).json({ message: "Chat history cleared successfully" });
  } catch (error) {
    console.error("Error clearing history:", error);
    return res.status(500).json({ error: "Failed to clear chat history" });
  }
};
