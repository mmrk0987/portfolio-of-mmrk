import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);

  app.use(express.json());

  // Initialize Gemini AI
  const apiKey = process.env.GEMINIS_API_KEY || process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({ apiKey: apiKey || 'dummy-key' });

  // AI Chat endpoint for Portfolio Copilot
  app.post('/api/ai-chat', async (req, res) => {
    try {
      const { prompt, history } = req.body;
      
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey === 'dummy-key') {
        return res.json({
          reply: "Hello! I am the AI Copilot for Portfolio of Mmrk. The Gemini API key is not yet configured in this environment, but once set up, I can answer any questions regarding Md Mahfujur Rahman Khan's full-stack development and power generation engineering experience!"
        });
      }

      const contents = [
        {
          role: 'user',
          parts: [{ text: "You are an AI portfolio assistant for Portfolio of Mmrk (Md Mahfujur Rahman Khan), an AI-Powered Full-Stack Developer & Power Generation Engineer. Be professional, technical, helpful, and concise. Help visitors understand Mmrk's experience across web apps, Android, AI/ML, and industrial power generation." }]
        },
        ...(history || []),
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
      });

      res.json({ reply: response.text || "I'm here to help you explore the portfolio!" });
    } catch (error: any) {
      console.error('Gemini API error:', error);
      res.status(500).json({ error: error.message || 'Failed to generate AI response' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

startServer();
