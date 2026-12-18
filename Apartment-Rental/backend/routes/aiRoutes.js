
const express = require("express");
const { GoogleGenAI } = require("@google/genai");

const router = express.Router();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

router.post("/generate-description", async (req, res) => {
  try {
    const { keywords } = req.body;

    if (!keywords) {
      return res.status(400).json({
        message: "Please provide property keywords."
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `Write a short, professional rental description in 40 words or less using these details: ${keywords}. Do not invent features.`
    });

    res.json({
      description: response.text
    });

  } catch (error) {
    console.error("Gemini error:", error);

    res.status(500).json({
      message: "Unable to generate property description."
    });
  }
});

module.exports = router;
