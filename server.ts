import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/campaign/copy', async (req, res) => {
  try {
    const { brandName, productName, productCategory, tagline, postCount, styleName } = req.body ?? {};
    const count = Math.min(6, Math.max(3, Number(postCount) || 4));
    const ai = getGeminiClient();

    const prompt = `Create ${count} cohesive social media campaign posts for a consistent ${count}-post grid.
Brand: ${String(brandName || 'Tekvora')}
Product: ${String(productName || 'AeroPhone X1')} (${String(productCategory || 'Smartphone')})
Tagline: ${String(tagline || 'Flagship Series')}
Visual Style: ${String(styleName || 'Bold Modern Product Drop')}

Requirements:
- All ${count} posts must feel like one unified campaign for the same product.
- Each post covers a distinct angle (e.g. Hero launch, Camera/Detail, Performance/Speed, Everyday Use, Offer/Value, Social Proof).
- Keep headlineLine1 and headlineLine2 punchy (2-4 words each).
- accentWord must be an exact single word or short phrase appearing in headlineLine1 or headlineLine2.
- subcopy must be 1 crisp sentence under 70 characters.
- badges must be 2 to 3 short feature chips (under 18 chars each).`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              kicker: { type: Type.STRING },
              headlineLine1: { type: Type.STRING },
              headlineLine2: { type: Type.STRING },
              accentWord: { type: Type.STRING },
              subcopy: { type: Type.STRING },
              badges: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim());
    res.json({ posts: parsed });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate campaign copy.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/brand/analyze', async (req, res) => {
  try {
    const { documentText } = req.body ?? {};
    if (typeof documentText !== 'string' || !documentText.trim()) {
      res.status(400).json({ error: 'documentText is required.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Extract brand identity tokens from this brand document. Return at most 4 hex colors, brandName, handle, website, tagline, displayFont, bodyFont, and up to 4 sample headlines.\n\nDocument:\n${documentText.slice(0, 8000)}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            brandName: { type: Type.STRING },
            handle: { type: Type.STRING },
            website: { type: Type.STRING },
            tagline: { type: Type.STRING },
            colors: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            fonts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            sampleHeadlines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to analyze brand document.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GridCraft Studio listening on http://localhost:${PORT}`);
  });
}

startServer();
