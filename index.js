import "dotenv/config";
import express from "express";
import cors from "cors";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";

const upload = multer();
const app = express();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const GEMINI_MODEL = "gemini-2.5-flash";

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Server ready on http://localhost:${PORT}`);
});

// =======================
// CHAT ENDPOINT
// =======================

app.post("/api/chat", async (req, res) => {
  const { conversation } = req.body;

  try {
    if (!Array.isArray(conversation)) {
      return res.status(400).json({
        error: "Conversation must be an array",
      });
    }

    const contents = conversation.map(({ role, text }) => ({
      role,
      parts: [{ text }],
    }));

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents,
      config: {
        temperature: 0.9,
        systemInstruction: `
Kamu adalah HealthTrack AI, asisten kesehatan digital.

Tugasmu membantu pengguna memahami:
- kalori makanan
- nutrisi
- pola hidup sehat

Berikan jawaban yang kreatif tetapi tetap akurat secara nutrisi.
Gunakan bahasa Indonesia yang ramah dan jelas.
`,
      },
    });

    res.status(200).json({
      result: response.text,
    });
  } catch (e) {
    res.status(500).json({
      error: e.message,
    });
  }
});

// =======================
// IMAGE ENDPOINT
// =======================

app.post("/api/image", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "Image file is required",
    });
  }

  const { prompt } = req.body;

  const base64Image = req.file.buffer.toString("base64");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          text:
            prompt ??
            "Ini adalah gambar makanan. Estimasi kalori dan nutrisi dari makanan ini.",
        },
        {
          inlineData: {
            data: base64Image,
            mimeType: req.file.mimetype,
          },
        },
      ],
    });

    res.json({
      result: response.text,
    });
  } catch (e) {
    res.status(500).json({
      error: e.message,
    });
  }
});

// =======================
// AUDIO ENDPOINT
// =======================

app.post("/api/audio", upload.single("audio"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "Audio file is required",
    });
  }

  const { prompt } = req.body;

  const base64Audio = req.file.buffer.toString("base64");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          text: prompt ?? "Transkrip dan jawab pertanyaan dari audio ini.",
        },
        {
          inlineData: {
            data: base64Audio,
            mimeType: req.file.mimetype,
          },
        },
      ],
    });

    res.json({
      result: response.text,
    });
  } catch (e) {
    res.status(500).json({
      error: e.message,
    });
  }
});

// =======================
// DOCUMENT ENDPOINT
// =======================

app.post("/api/document", upload.single("document"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: "Document file is required",
    });
  }

  const { prompt } = req.body;

  const base64Doc = req.file.buffer.toString("base64");

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          text: prompt ?? "Ringkas dokumen diet plan ini menjadi poin-poin.",
        },
        {
          inlineData: {
            data: base64Doc,
            mimeType: req.file.mimetype,
          },
        },
      ],
    });

    res.json({
      result: response.text,
    });
  } catch (e) {
    res.status(500).json({
      error: e.message,
    });
  }
});
