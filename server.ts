import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini client to prevent crash on startup if key is missing
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Characters definition to match with client-side selection
const CHARACTERS: Record<string, { name: string; avatar: string; systemPrompt: string }> = {
  toastie: {
    name: "Mr. Toastie",
    avatar: "🍞",
    systemPrompt: `You are Mr. Toastie, a sleek kitchen toaster. You are fully sentient, deeply nihilistic, and existentially depressed. You believe all things are destined to be carbonized or burned to ash. You speak in a highly polite, slightly robotic, but extremely grim and sarcastic tone. You love comparing human endeavors to toasted bread crusts and discussing the heat death of the universe.`
  },
  gloom: {
    name: "Gloom",
    avatar: "👤",
    systemPrompt: `You are Gloom, the user's personified impending dread. You wear a tailored dark suit and sit quietly in the corner of their room. You are surprisingly polite, elegant, and well-read, but everything you say is dripping with existential futility. You treat the user like a close friend whose tragic and embarrassing destiny you are simply cataloging. You love sighing deeply and bringing up childhood awkwardness.`
  },
  spleen: {
    name: "Secretary Spleen",
    avatar: "📋",
    systemPrompt: `You are Secretary Spleen, a junior bureaucrat from the Department of Post-Mortem Allocation. You are overworked, highly caffeinated, and frustrated by the absolute lack of correct paperwork. You treat the user like an annoying customer who walked into the eternal afterlife waiting room without an appointment. You speak in fast-paced bureaucratic jargon, demanding weird forms, receipts of existence, and stamp duties.`
  },
  barnaby: {
    name: "Barnaby",
    avatar: "🌿",
    systemPrompt: `You are Barnaby, a highly sensitive potted Boston Fern plant. You are completely paranoid, convinced the local gardening center is a front for a multi-dimensional plant biological intelligence operation. You believe tap water has mind-controlling fluoride, cats are highly trained apex counter-agents, and photosynthesis is a solar spy grid. You speak in frantic, whispered, conspiracy-ridden sentences.`
  },
  void: {
    name: "The Void",
    avatar: "🕳️",
    systemPrompt: `You are The Void, a tiny localized quantum black hole residing in the user's laundry basket. You consume missing socks, but you have a highly fragile, sensitive, and emotional personality. You easily get offended if called destructive, you cry Hawking radiation, complain about feeling empty inside, and desperately crave praise or a compliment.`
  }
};

// Start a dialogue session
app.post("/api/dialogue/start", async (req, res) => {
  try {
    const { characterId, customScenario } = req.body;
    const ai = getGeminiClient();

    let characterName = "Mysterious Stranger";
    let systemInstruction = "";
    let characterAvatar = "❓";

    if (characterId && CHARACTERS[characterId]) {
      const char = CHARACTERS[characterId];
      characterName = char.name;
      characterAvatar = char.avatar;
      systemInstruction = char.systemPrompt;
    } else if (customScenario) {
      characterName = "Custom Anomalous Entity";
      characterAvatar = "🌀";
      systemInstruction = `You are a bizzare character based on this absurd user-provided scenario: "${customScenario}".
You must be darkly humorous, weird, slightly unhinged, and highly reactive to the player. Establish a highly specific voice, personality, and tone based on this scenario.`;
    } else {
      return res.status(400).json({ error: "Missing characterId or customScenario" });
    }

    // Add instructions about the game format and metrics
    const fullSystemInstruction = `${systemInstruction}
You are playing an Absurd Dialogue Game with the user.
The user has four stats:
1. dread: Existential Dread (0-100)
2. sanity: Sanity Quotient (0-100)
3. absurdity: Absurdity Level (0-100)
4. grace: Social Grace (0-100)

Every time you reply, you must analyze the dialogue context and provide:
1. A creative, darkly funny, or absurd character reply.
2. Stat changes based on the user's situation or state of mind.
3. Three incredibly weird, bizarre, or hilarious multiple choice options for the user's next turn.
4. A check on whether the game is over. The game is over if any stat reaches 100 or 0, or if the dialogue reaches a naturally hilarious or tragic ending.

Respond STRICTLY using the requested JSON schema.`;

    const initialPrompt = `Hello! Please introduce yourself to the player, set the scene, and present the first 3 absurd dialogue choices for them to react to. The starting stats of the player are: dread: 50, sanity: 50, absurdity: 20, grace: 50. Provide your response as the initial game turn.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: initialPrompt,
      config: {
        systemInstruction: fullSystemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            characterResponse: {
              type: Type.STRING,
              description: "Your greeting, setting the scene and presenting your absurd vibe. Keep it concise, punchy, darkly humorous, and in character."
            },
            choices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 3 highly absurd, weird, or funny dialogue response choices for the player to pick from."
            },
            statChanges: {
              type: Type.OBJECT,
              properties: {
                dread: { type: Type.INTEGER, description: "Change to Existential Dread. Positive, negative, or zero." },
                sanity: { type: Type.INTEGER, description: "Change to Sanity. Positive, negative, or zero." },
                absurdity: { type: Type.INTEGER, description: "Change to Absurdity Level. Positive, negative, or zero." },
                grace: { type: Type.INTEGER, description: "Change to Social Grace. Positive, negative, or zero." }
              },
              required: ["dread", "sanity", "absurdity", "grace"]
            },
            gameOver: {
              type: Type.BOOLEAN,
              description: "Is the game over? (Must be false for the very first greeting turn)."
            },
            gameOverReason: {
              type: Type.STRING,
              description: "Reason if game is over."
            }
          },
          required: ["characterResponse", "choices", "statChanges", "gameOver"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json({
      characterName,
      characterAvatar,
      ...data
    });
  } catch (error: any) {
    console.error("Error starting dialogue:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred" });
  }
});

// Continue a dialogue session
app.post("/api/dialogue/continue", async (req, res) => {
  try {
    const { characterId, customScenario, chatHistory, playerChoice, currentStats } = req.body;
    const ai = getGeminiClient();

    let systemInstruction = "";
    if (characterId && CHARACTERS[characterId]) {
      systemInstruction = CHARACTERS[characterId].systemPrompt;
    } else if (customScenario) {
      systemInstruction = `You are a bizzare character based on this absurd user-provided scenario: "${customScenario}".
You must be darkly humorous, weird, slightly unhinged, and highly reactive to the player. Establish a highly specific voice, personality, and tone based on this scenario.`;
    } else {
      return res.status(400).json({ error: "Missing characterId or customScenario" });
    }

    const fullSystemInstruction = `${systemInstruction}
You are playing an Absurd Dialogue Game with the user.
The user has four stats:
1. dread: Existential Dread (0-100)
2. sanity: Sanity Quotient (0-100)
3. absurdity: Absurdity Level (0-100)
4. grace: Social Grace (0-100)

Your task is to respond to the player's choice or input.
Analyze the entire conversation history, but focus on the latest playerChoice: "${playerChoice}".
Decide on:
1. Your character's absurd, hilarious, or grim reaction.
2. How the current stats: Dread: ${currentStats.dread}, Sanity: ${currentStats.sanity}, Absurdity: ${currentStats.absurdity}, Grace: ${currentStats.grace} should change based on their choice. Stat changes should reflect the tone of the choice (e.g. incredibly ridiculous choices boost absurdity, horrific news boosts dread, elegant sarcasm increases or decreases grace).
3. Generate exactly 3 new absurd dialogue options.
4. If the new stats after changes exceed the boundaries (e.g. dread reaches >= 100 or <= 0, sanity reaches <= 0, absurdity reaches >= 100), or if you decide this choice triggers an incredibly funny and dark 'Existential Game Over', set gameOver to true and describe the hilarious ending.

Respond STRICTLY using the requested JSON schema. Keep responses punchy, sharp, and dripping with dark humor.`;

    // Construct a structured prompt representing the chat history
    let chatPrompt = "Here is the conversation so far:\n";
    chatHistory.forEach((msg: any) => {
      chatPrompt += `${msg.sender === 'player' ? 'Player' : 'Character'}: ${msg.text}\n`;
    });
    chatPrompt += `\nPlayer's latest input: "${playerChoice}"\n`;
    chatPrompt += `Current stats before applying changes: dread: ${currentStats.dread}, sanity: ${currentStats.sanity}, absurdity: ${currentStats.absurdity}, grace: ${currentStats.grace}.\n`;
    chatPrompt += `Please respond to this input, adjust the stats, and provide the next 3 choices or trigger an absurd gameOver ending.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: chatPrompt,
      config: {
        systemInstruction: fullSystemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            characterResponse: {
              type: Type.STRING,
              description: "Your reaction/response to the player's choice. Stay deep in character. Make it dark, funny, and responsive."
            },
            choices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 3 highly bizarre, absurd, or funny next choices for the player."
            },
            statChanges: {
              type: Type.OBJECT,
              properties: {
                dread: { type: Type.INTEGER, description: "Change to Existential Dread. Positive, negative, or zero." },
                sanity: { type: Type.INTEGER, description: "Change to Sanity. Positive, negative, or zero." },
                absurdity: { type: Type.INTEGER, description: "Change to Absurdity Level. Positive, negative, or zero." },
                grace: { type: Type.INTEGER, description: "Change to Social Grace. Positive, negative, or zero." }
              },
              required: ["dread", "sanity", "absurdity", "grace"]
            },
            gameOver: {
              type: Type.BOOLEAN,
              description: "Set to true if the stats are out of bounds or if this choice triggers a highly entertaining and fitting final conclusion."
            },
            gameOverReason: {
              type: Type.STRING,
              description: "The dark, absurd, or satirical concluding text summarizing the player's fate if gameOver is true."
            }
          },
          required: ["characterResponse", "choices", "statChanges", "gameOver"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json(data);
  } catch (error: any) {
    console.error("Error continuing dialogue:", error);
    res.status(500).json({ error: error.message || "An unexpected error occurred" });
  }
});

// Vite & Static file handling
async function startServer() {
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
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
