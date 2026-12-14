// routes/chat.js
// ================================
// AI Assistant Chatbot Endpoint (Gemini Interactions API)
// ================================

import express from "express";

const router = express.Router();

router.post("/", async (req, res) => {
  const { messages = [] } = req.body;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return res.json({ reply: "Please configure a valid GEMINI_API_KEY in the backend .env" });
  }

  // Format previous messages into conversational context
  const conversation = messages
    .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
    .join("\n");

  const prompt = `You are DevMate AI, an expert programming assistant in an online collaborative IDE.
Answer the user's questions clearly, concisely, and helpfully with code examples when relevant.

Conversation history:
${conversation}

Assistant:`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
          "Api-Revision": "2026-05-20",
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: "gemini-3.5-flash-lite",
          input: prompt,
        }),
      }
    );
    clearTimeout(timeoutId);

    const data = await response.json();

    if (data.error) {
      console.warn("Chatbot Gemini API error:", data.error.message || data.error.code);
      return res.json({ reply: `Error from Gemini: ${data.error.message}` });
    }

    let reply = "";
    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (step.type === "model_output" && Array.isArray(step.content)) {
          for (const item of step.content) {
            if (item.type === "text" && item.text) {
              reply += item.text;
            }
          }
        }
      }
    }

    if (!reply && data.output_text) {
      reply = data.output_text;
    }

    res.json({ reply: reply || "I'm here to help with your code! What would you like to build or debug?" });
  } catch (err) {
    console.error("Chat API error:", err.message);
    res.json({ reply: "Sorry, I encountered an issue connecting to the Gemini service. Please try again." });
  }
});

export default router;
