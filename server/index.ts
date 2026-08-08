import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// Load environment variables from .env
dotenv.config();

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Configure Ollama settings
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const modelName = process.env.OLLAMA_MODEL || "llama3.2:1b";

/**
 * POST /chat
 * Expects: { message: string, history?: { role: string, content: string }[] }
 */
app.post("/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    console.log("backend received request with message:", message);

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const messages = [
      { role: "system", content: "You are a helpful AI assistant integrated into the user's workspace." },
      ...history,
      { role: "user", content: message }
    ];

    console.log(`Ollama request started using model: ${modelName} at ${OLLAMA_URL}`);
    
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: modelName,
        messages: messages,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API responded with status ${response.status}`);
    }

    const data = await response.json();
    console.log("Ollama response received");

    const reply = data.message?.content || "";
    return res.json({ reply });

  } catch (error: any) {
    console.error("Ollama Error:", error);
    
    // Check for common connection errors
    let errorMessage = error.message || "An unexpected error occurred while communicating with Ollama.";
    if (error.cause?.code === 'ECONNREFUSED' || errorMessage.includes('fetch failed')) {
      errorMessage = "Could not connect to Ollama. Make sure Ollama is installed and running locally.";
    }

    return res.status(500).json({ error: errorMessage });
  }
});

app.listen(port, () => {
  console.log(`✅ Server is running on http://localhost:${port}`);
  console.log(`🤖 Configured to use Ollama model: ${modelName}`);
});
