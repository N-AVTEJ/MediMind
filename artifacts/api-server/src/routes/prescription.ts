import { Router, type Request, type Response } from "express";

const router = Router();

const EXTRACTION_PROMPT = `You are a medical prescription parser. Analyze this prescription image and extract all medicines.

Return ONLY a valid JSON array with no extra text, markdown, or code fences. Each medicine object must have exactly these fields:
{
  "name": "medicine name exactly as written",
  "schedule": "dosage instructions like '1-0-1', '0-0-1', '500mg twice daily'",
  "timing": ["morning", "afternoon", "evening", "night"],
  "days": 30,
  "daysLeft": 30,
  "instruction": "special instructions like 'take with food', 'avoid dairy', or empty string",
  "category": "tablet",
  "bought": false
}

Rules:
- timing: only include values from ["morning", "afternoon", "evening", "night", "with food", "before food", "after food"]
- category: one of ["tablet", "capsule", "syrup", "injection", "drops", "cream", "inhaler", "other"]
- days/daysLeft: default to 30 if not specified
- bought: always false
- If no medicines found, return []`;

interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
  error?: { message: string };
}

router.post(
  "/extract-prescription",
  async (req: Request, res: Response): Promise<void> => {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || !mimeType) {
      res.status(400).json({ error: "imageBase64 and mimeType are required" });
      return;
    }

    const apiKey = process.env["GEMINI_API_KEY"];
    if (!apiKey) {
      req.log.error("GEMINI_API_KEY is not set");
      res.status(500).json({ error: "Gemini API key not configured", medicines: [] });
      return;
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: EXTRACTION_PROMPT },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: imageBase64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        req.log.error(
          { status: response.status, body: errorText },
          "Gemini API error"
        );
        res.status(502).json({ error: "Gemini API error", medicines: [] });
        return;
      }

      const data = (await response.json()) as GeminiResponse;

      if (data.error) {
        req.log.error({ geminiError: data.error }, "Gemini returned an error");
        res.status(502).json({ error: data.error.message, medicines: [] });
        return;
      }

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";

      let medicines: unknown[] = [];
      try {
        const parsed: unknown = JSON.parse(text);
        if (Array.isArray(parsed)) {
          medicines = parsed;
        }
      } catch {
        req.log.warn({ text }, "Failed to parse Gemini JSON response");
      }

      res.json({ medicines });
    } catch (err) {
      req.log.error({ err }, "Error calling Gemini API");
      res.status(500).json({ error: "Internal server error", medicines: [] });
    }
  }
);

export default router;
