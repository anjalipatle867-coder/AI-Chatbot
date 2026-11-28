
import express from "express";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Store conversation histories in memory
const conversations = new Map();
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }

    next();
});
app.use(express.json());
app.use(express.static("."));

app.get("/api/health", (req, res) => {
  res.json({ status: "Server is running" });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || !conversationId) {
      return res.status(400).json({
        error: "Message and conversation ID are required"
      });
    }

    // Get existing conversation history
    const history = conversations.get(conversationId) || [];

    // Add the new user message
    const updatedHistory = [
      ...history,
      {
        role: "user",
        parts: [{ text: message }]
      }
    ];

    // Generate AI response using conversation history
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: updatedHistory
    });

    const reply = response.text;

    if (!reply) {
      throw new Error("Gemini returned an empty response");
    }

    // Save both user message and AI response
    const newHistory = [
      ...updatedHistory,
      {
        role: "model",
        parts: [{ text: reply }]
      }
    ];

    // Keep the latest 20 messages
    conversations.set(conversationId, newHistory.slice(-20));

    res.json({ reply });

  } catch (error) {
    console.error("Gemini error:", error);

    res.status(500).json({
      error: "Sorry, something went wrong. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
