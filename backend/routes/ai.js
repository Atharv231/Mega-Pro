// routes/ai.js
// ================================
// AI Code Suggestion Endpoint (Gemini Interactions API)
// Ultra-fast code completions with dynamic thinking disabled
// ================================

import express from "express";

const router = express.Router();

const suggestionCache = new Map();

router.post("/suggest", async (req, res) => {
  const { code = "", language = "javascript", currentLine = "" } = req.body;

  const trimmedLine = (currentLine || "").trim();
  if (!trimmedLine || trimmedLine.length < 2) {
    return res.json({ suggestion: "" });
  }

  const cacheKey = `${language}:${trimmedLine}`;
  if (suggestionCache.has(cacheKey)) {
    return res.json({ suggestion: suggestionCache.get(cacheKey) });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return res.json({ suggestion: "" });
  }

  try {
    const recentCode = code.length > 2000 ? code.slice(-2000) : code;
    const prompt = `You are a real-time inline code completion engine (like GitHub Copilot).
Complete the following ${language} code starting immediately from the cursor.

STRICT INSTRUCTIONS:
- Output ONLY the raw completion characters.
- Do NOT repeat what is already typed.
- Do NOT use markdown code fences or quotes.
- Maximum 3 lines.

Existing code:
${recentCode}

Cursor is at the end of line: "${currentLine}"

Completion:`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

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
          generation_config: {
            thinking_level: "minimal",
          },
        }),
      }
    );
    clearTimeout(timeoutId);

    const data = await response.json();

    if (data.error) {
      console.warn("Gemini suggest error:", data.error.message || data.error.code);
      return res.json({ suggestion: "" });
    }

    let suggestion = "";
    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (step.type === "model_output" && Array.isArray(step.content)) {
          for (const item of step.content) {
            if (item.type === "text" && item.text) {
              suggestion += item.text;
            }
          }
        }
      }
    }

    if (!suggestion && data.output_text) {
      suggestion = data.output_text;
    }

    suggestion = suggestion
      .replace(/^```[\w]*\n?/, "")
      .replace(/\n?```$/, "")
      .trim();

    if (suggestion) {
      suggestionCache.set(cacheKey, suggestion);
      if (suggestionCache.size > 200) {
        const firstKey = suggestionCache.keys().next().value;
        suggestionCache.delete(firstKey);
      }
      console.log(`[AI Suggest] Live: "${trimmedLine.slice(0, 30)}" -> ${suggestion.replace(/\n/g, " ")}`);
    }

    res.json({ suggestion });
  } catch (err) {
    if (err.name === "AbortError") {
      console.warn(`[AI Suggest] Timed out for "${trimmedLine}"`);
    } else {
      console.error("[AI Suggest] Error:", err.message);
    }
    res.json({ suggestion: "" });
  }
});

export default router;
