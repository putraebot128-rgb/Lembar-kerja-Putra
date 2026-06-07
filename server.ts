import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON requests
  app.use(express.json());

  // Initialize Gemini client lazily/safely
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY tidak dikonfigurasi di server.");
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  // API endpoint: Workload Analysis with Gemini
  app.post("/api/gemini/analyze", async (req, res) => {
    try {
      const { activeTasks, currentDate } = req.body;

      if (!activeTasks || !Array.isArray(activeTasks)) {
        return res.status(400).json({ error: "Data tugas aktif harus berupa array" });
      }

      const ai = getGeminiClient();

      // Format data tasks for Gemini as requested by user
      const formattedTasks = activeTasks.map((task: any) => ({
        judul: task.title,
        entitas: task.entityName || "Tidak Diketahui",
        kategori: task.category,
        deadlineDJP: task.deadlineDJP || "N/A",
        deadlineInternal: task.deadlineInternal || "N/A",
        status: task.status,
        prioritas: task.prioritas,
        sisaHari: task.sisaHari ?? "N/A",
      }));

      const promptString = `Kamu adalah asisten analisis beban kerja untuk staf accounting pajak. 
Analisis data tugas berikut dan berikan:
1. Ringkasan beban kerja minggu ini vs minggu depan
2. 3 tugas yang harus diprioritaskan SEKARANG (dengan alasan yang valid dan logis berdasarkan urgensi deadline terdekat maupun kepatuhan DJP)
3. Potensi overload atau bottleneck yang mungkin dihadapi
4. Saran manajemen waktu yang spesifik untuk membantu perpajakan mereka berjalan lancar

Data tugas aktif:
${JSON.stringify(formattedTasks, null, 2)}

Hari ini: ${currentDate || new Date().toISOString().split("T")[0]}
Format respons: Berikan dalam bahasa Indonesia, ringkas, gunakan bullet points, terstruktur, mudah dibaca, serta bernada profesional, ramah dan solutif.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptString,
      });

      const analysisText = response.text || "Tidak ada respon dari Gemini.";
      res.json({ analysis: analysisText });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({
        error: error.message || "Terjadi kesalahan saat memproses analisis beban kerja AI.",
      });
    }
  });

  // Serve Vite app in development, or compiled files in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server running on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
