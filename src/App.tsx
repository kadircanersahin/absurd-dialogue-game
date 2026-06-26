import { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Trash2, 
  BookOpen, 
  ChevronRight, 
  Compass, 
  Smile, 
  Skull, 
  HelpCircle, 
  RefreshCw, 
  Activity, 
  User, 
  ArrowLeft,
  VolumeX,
  PlusCircle,
  FileText
} from "lucide-react";
import { GameStats, Character, Message, GameState } from "./types";

// Standard predefined characters
const CHARACTERS: Character[] = [
  {
    id: "toastie",
    name: "Mr. Toastie",
    description: "A sleek, fully sentient kitchen toaster experiencing an severe existential crisis. Highly polite, deeply nihilistic, and obsessed with the final heat death of the cosmos.",
    avatar: "🍞",
    initialStatPrompt: "Wants to toast your hopes and discuss carbonization.",
    accentColor: "amber",
    bgGradient: "from-amber-100/50"
  },
  {
    id: "gloom",
    name: "Gloom",
    description: "Your personified impending dread. Wears a perfectly tailored, bespoke Italian suit and sits quietly in the corner of your room, elegantly cataloging your life's minor embarrassments.",
    avatar: "👤",
    initialStatPrompt: "Always ready to remind you of that thing you said in 2014.",
    accentColor: "slate",
    bgGradient: "from-slate-200/50"
  },
  {
    id: "spleen",
    name: "Secretary Spleen",
    description: "An overworked, underpaid junior bureaucrat from the Department of Post-Mortem Allocation. Extremely caffeinated, easily annoyed, and drowning in incorrect paperwork.",
    avatar: "📋",
    initialStatPrompt: "Wants to see your Permit for Breathing (Form 104-B).",
    accentColor: "rose",
    bgGradient: "from-rose-100/50"
  },
  {
    id: "barnaby",
    name: "Barnaby",
    description: "A highly sensitive, intensely paranoid Boston Fern plant. Convinced the local gardening center is a front for a multi-dimensional plant mind-control conspiracy.",
    avatar: "🌿",
    initialStatPrompt: "Deeply suspicious of your water spray bottle.",
    accentColor: "emerald",
    bgGradient: "from-emerald-100/50"
  },
  {
    id: "void",
    name: "The Void",
    description: "A tiny, localized quantum black hole living in your laundry hamper. Consumes missing socks, cries Hawking radiation, and has an incredibly fragile emotional state.",
    avatar: "🕳️",
    initialStatPrompt: "Needs a compliment or it might collapse the bedroom.",
    accentColor: "indigo",
    bgGradient: "from-indigo-100/50"
  }
];

const PARADOXES = [
  "The cat is neither dead nor alive, and it is actively judging your outfit.",
  "Your smart fridge is currently negotiating hostage terms with your thermostat.",
  "If a tree falls in the forest and nobody is there to hear it, it still complains about back pain.",
  "You cannot find your keys because they have joined an underground sock-smuggling union.",
  "The universe is expanding at 73 km/s, mostly to get away from your internet search history.",
  "Water is technically wet, but only because it's afraid of being dry.",
  "Your dust bunnies have developed a localized form of democratic socialism.",
  "Time is a flat circle, much like the stale tortilla chip you just ate from the couch cushion.",
];

export default function App() {
  // Game & UI states
  const [characterList] = useState<Character[]>(CHARACTERS);
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [customScenario, setCustomScenario] = useState<string>("");
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  
  const [gameState, setGameState] = useState<GameState>({
    currentCharacter: null,
    customScenario: null,
    stats: { dread: 50, sanity: 50, absurdity: 20, grace: 50 },
    messages: [],
    choices: [],
    isGenerating: false,
    gameOver: false,
    gameOverReason: null,
    gameHistory: []
  });

  const [activeTab, setActiveTab] = useState<"game" | "ledger" | "about">("game");
  const [moralParadox, setMoralParadox] = useState<string>(PARADOXES[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [existentialQuote, setExistentialQuote] = useState<string>("");
  const [systemAlert, setSystemAlert] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [gameState.messages]);

  // Load history & setup randomized paradox on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem("absurd_game_history");
    if (savedHistory) {
      try {
        setGameState(prev => ({ ...prev, gameHistory: JSON.parse(savedHistory) }));
      } catch (e) {
        console.error("Failed to parse game history", e);
      }
    }

    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * PARADOXES.length);
      setMoralParadox(PARADOXES[idx]);
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Set randomized existential flavor quotes
  useEffect(() => {
    const quotes = [
      "Every conversation is just a temporary delay of gravity.",
      "The silence of these spaces terrifies me. Let's make small talk.",
      "You are currently inhaling carbon molecules once exhaled by a medieval executioner.",
      "A black hole is just a star that gave up on its dreams.",
      "Your toaster knows what you did last summer, and it was unimpressed.",
    ];
    setExistentialQuote(quotes[Math.floor(Math.random() * quotes.length)]);
  }, [selectedChar]);

  // Start the dialogue game
  const startGame = async (character: Character | null, isCustom: boolean = false) => {
    setErrorMsg(null);
    setSystemAlert(null);
    
    const payload = isCustom 
      ? { customScenario: customScenario || "A sentient direct-mail catalogue offering discounts on regret." }
      : { characterId: character?.id };

    setGameState(prev => ({
      ...prev,
      currentCharacter: isCustom ? null : character,
      customScenario: isCustom ? (customScenario || "Sentient catalogue of regret") : null,
      stats: { dread: 50, sanity: 50, absurdity: 20, grace: 50 },
      messages: [],
      choices: [],
      isGenerating: true,
      gameOver: false,
      gameOverReason: null
    }));

    try {
      const response = await fetch("/api/dialogue/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to start conversation");
      }

      const data = await response.json();
      
      const greetingMsg: Message = {
        id: Math.random().toString(),
        sender: "character",
        text: data.characterResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setGameState(prev => {
        const nextStats = applyStatChanges(prev.stats, data.statChanges);
        return {
          ...prev,
          messages: [greetingMsg],
          choices: data.choices || [],
          stats: nextStats,
          isGenerating: false
        };
      });

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "The cosmic link fractured. Please verify your GEMINI_API_KEY.");
      setGameState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  // Helper to safely apply and bound stat changes (0 to 100)
  const applyStatChanges = (current: GameStats, changes: Partial<GameStats>): GameStats => {
    const apply = (val: number, change: number = 0) => Math.max(0, Math.min(100, val + change));
    return {
      dread: apply(current.dread, changes.dread),
      sanity: apply(current.sanity, changes.sanity),
      absurdity: apply(current.absurdity, changes.absurdity),
      grace: apply(current.grace, changes.grace)
    };
  };

  // Handle player choice click
  const selectChoice = async (choiceText: string) => {
    if (gameState.isGenerating || gameState.gameOver) return;

    // 1. Add player message instantly
    const playerMsg: Message = {
      id: Math.random().toString(),
      sender: "player",
      text: choiceText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setGameState(prev => ({
      ...prev,
      messages: [...prev.messages, playerMsg],
      isGenerating: true
    }));

    // Generate random tiny environmental system messages to increase immersion
    if (Math.random() < 0.25) {
      const events = [
        { msg: "A draft enters the room. Existential Dread ticks upward.", change: { dread: 3 } },
        { msg: "The hum of distant electricity gets slightly more sarcastic.", change: { absurdity: 5 } },
        { msg: "You adjusted your posture, looking marginally more dignified.", change: { grace: 4 } },
        { msg: "Your brain temporarily forgot the word for 'spatula'. Sanity drops.", change: { sanity: -4 } }
      ];
      const event = events[Math.floor(Math.random() * events.length)];
      setTimeout(() => {
        setSystemAlert(event.msg);
        setGameState(prev => ({
          ...prev,
          stats: applyStatChanges(prev.stats, event.change)
        }));
      }, 800);
    } else {
      setSystemAlert(null);
    }

    try {
      const response = await fetch("/api/dialogue/continue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterId: gameState.currentCharacter?.id || null,
          customScenario: gameState.customScenario,
          chatHistory: gameState.messages.map(m => ({ sender: m.sender, text: m.text })),
          playerChoice: choiceText,
          currentStats: gameState.stats
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to fetch response");
      }

      const data = await response.json();

      const charMsg: Message = {
        id: Math.random().toString(),
        sender: "character",
        text: data.characterResponse,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setGameState(prev => {
        let nextStats = applyStatChanges(prev.stats, data.statChanges);
        
        // Check local game-over criteria
        let finalGameOver = data.gameOver;
        let finalReason = data.gameOverReason;

        if (!finalGameOver) {
          if (nextStats.dread >= 100) {
            finalGameOver = true;
            finalReason = "You collapsed under the sheer, heavy density of absolute existential realization. You are now a permanent fixture of the room's carpet.";
          } else if (nextStats.sanity <= 0) {
            finalGameOver = true;
            finalReason = "Your sanity quotient completely evaporated. You have decided that you are a highly successful decorative pumpkin and refuse to speak to anyone who isn't compost.";
          } else if (nextStats.absurdity >= 100) {
            finalGameOver = true;
            finalReason = "The sheer nonsense of your life has fractured space-time. You floated away into a parallel dimension where the dominant currency is sarcastic sighs.";
          } else if (nextStats.grace <= 0) {
            finalGameOver = true;
            finalReason = "Your social grace collapsed into negative space. You made a pun so awkward and painful that everyone in a 5-mile radius collectively decided to pretend you do not exist.";
          }
        }

        // If newly game-over, store in ledger
        let updatedHistory = prev.gameHistory;
        if (finalGameOver) {
          const endingType = nextStats.dread >= 100 ? "Dread End" : nextStats.sanity <= 0 ? "Insanity End" : nextStats.absurdity >= 100 ? "Nonsense End" : "Social Exile";
          const record = {
            characterName: prev.currentCharacter?.name || prev.customScenario || "Custom Anomaly",
            ending: finalReason || "The simulation dissolved silently.",
            status: (nextStats.grace > 50 && nextStats.sanity > 30) ? 'won' as const : 'absurd' as const
          };
          updatedHistory = [record, ...prev.gameHistory].slice(0, 20); // Keep last 20
          localStorage.setItem("absurd_game_history", JSON.stringify(updatedHistory));
        }

        return {
          ...prev,
          messages: [...prev.messages, charMsg],
          choices: finalGameOver ? [] : (data.choices || []),
          stats: nextStats,
          gameOver: finalGameOver,
          gameOverReason: finalReason,
          isGenerating: false,
          gameHistory: updatedHistory
        };
      });

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "The cosmic signal broke. Please retry.");
      setGameState(prev => ({ ...prev, isGenerating: false }));
    }
  };

  // Clear past play logs
  const clearLedger = () => {
    localStorage.removeItem("absurd_game_history");
    setGameState(prev => ({ ...prev, gameHistory: [] }));
  };

  // Return to character picker
  const resetToMenu = () => {
    setSelectedChar(null);
    setIsCustomMode(false);
    setCustomScenario("");
    setGameState(prev => ({
      ...prev,
      currentCharacter: null,
      customScenario: null,
      messages: [],
      choices: [],
      gameOver: false,
      gameOverReason: null
    }));
    setErrorMsg(null);
    setSystemAlert(null);
  };

  return (
    <div id="app-container" className="min-h-screen bg-[#F2F1EF] text-[#1A1A1A] font-sans flex flex-col overflow-x-hidden selection:bg-[#1A1A1A] selection:text-white border-8 border-white box-border">
      
      {/* Dynamic existential top header */}
      <header id="app-header" className="h-16 flex items-center justify-between px-6 md:px-10 border-b border-[#E0DED9] bg-[#F2F1EF]">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
          <span className="text-[11px] font-mono tracking-widest uppercase opacity-60 hidden sm:inline">System Status: Existential</span>
          <span className="text-[11px] font-mono tracking-widest uppercase opacity-60 sm:hidden">Existential</span>
        </div>
        
        {/* Navigation tabs */}
        <div className="flex items-center gap-4 md:gap-8">
          <nav className="flex gap-4">
            <button 
              id="tab-game"
              onClick={() => setActiveTab("game")}
              className={`text-xs uppercase tracking-widest font-semibold pb-1 border-b-2 transition-all ${
                activeTab === "game" ? "border-[#1A1A1A] text-[#1A1A1A]" : "border-transparent opacity-40 hover:opacity-100"
              }`}
            >
              Dialogue Space
            </button>
            <button 
              id="tab-ledger"
              onClick={() => setActiveTab("ledger")}
              className={`text-xs uppercase tracking-widest font-semibold pb-1 border-b-2 transition-all ${
                activeTab === "ledger" ? "border-[#1A1A1A] text-[#1A1A1A]" : "border-transparent opacity-40 hover:opacity-100"
              }`}
            >
              Ledger of Fate
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-6 border-l border-[#E0DED9] pl-6">
            <div className="flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-tighter opacity-40 font-mono">User Credibility</span>
              <span className="text-xs font-mono font-bold">0.0004%</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-tighter opacity-40 font-mono">Universe Debt</span>
              <span className="text-xs font-mono font-bold">∞ + 4.00</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main id="app-main" className="flex-grow flex flex-col md:flex-row relative">
        
        {/* Rotated branding sidebar - Left side on desktop */}
        <div className="hidden lg:flex items-center justify-center w-16 border-r border-[#E0DED9] bg-[#F2F1EF]/40 relative">
          <div className="rotate-[-90deg] origin-center whitespace-nowrap">
            <span className="text-[10px] uppercase tracking-[0.4em] opacity-30 font-mono">
              Compliance Department - Division of Futility
            </span>
          </div>
        </div>

        {/* Dynamic Space View */}
        <div className="flex-grow flex flex-col md:flex-row">
          
          {/* Main interacting card */}
          <div className="flex-1 p-6 md:p-10 flex flex-col justify-between max-w-4xl mx-auto w-full">
            
            {activeTab === "game" && (
              <>
                {/* Character Picker State */}
                {!gameState.currentCharacter && !gameState.customScenario ? (
                  <div id="character-picker" className="space-y-8 py-4 animate-fade-in">
                    <div className="text-center md:text-left">
                      <span className="text-[11px] font-mono text-red-600 uppercase tracking-widest block mb-2">Initialize Consciousness</span>
                      <h1 className="text-3xl md:text-4xl font-light leading-tight tracking-tight text-balance font-serif italic text-[#1A1A1A]">
                        Select your conversational tormentor.
                      </h1>
                      <p className="mt-2 text-sm text-[#555] max-w-xl font-light">
                        Every partner is highly certified in minor tragedy, existential dread distribution, and sarcastic compliance.
                      </p>
                    </div>

                    {/* Grid of Clean Minimal Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {characterList.map(char => (
                        <button
                          key={char.id}
                          id={`char-card-${char.id}`}
                          onClick={() => {
                            setSelectedChar(char);
                            setIsCustomMode(false);
                          }}
                          className={`p-6 bg-white border border-[#E0DED9] text-left transition-all hover:scale-[1.01] flex flex-col justify-between h-56 group relative overflow-hidden ${
                            selectedChar?.id === char.id ? "ring-2 ring-[#1A1A1A] border-transparent" : "hover:border-[#1A1A1A]"
                          }`}
                        >
                          <div className="space-y-3 relative z-10">
                            <div className="flex items-center justify-between">
                              <span className="text-3xl filter saturate-75 group-hover:scale-110 transition-transform">{char.avatar}</span>
                              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-[#F2F1EF] border border-[#E0DED9]">
                                READY
                              </span>
                            </div>
                            <div>
                              <h3 className="text-lg font-serif italic font-medium">{char.name}</h3>
                              <p className="text-xs text-[#555] line-clamp-3 mt-1 leading-relaxed font-light">
                                {char.description}
                              </p>
                            </div>
                          </div>
                          
                          <div className="text-[10px] font-mono text-red-600 uppercase tracking-wider pt-2 border-t border-[#F2F1EF]">
                            {char.initialStatPrompt}
                          </div>
                        </button>
                      ))}

                      {/* Custom scenario trigger card */}
                      <button
                        id="char-card-custom"
                        onClick={() => {
                          setIsCustomMode(true);
                          setSelectedChar(null);
                        }}
                        className={`p-6 bg-[#EBE9E4] border border-[#D3D1CB] text-left transition-all hover:scale-[1.01] flex flex-col justify-between h-56 group relative overflow-hidden ${
                          isCustomMode ? "ring-2 ring-[#1A1A1A] border-transparent" : "hover:border-[#1A1A1A]"
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-3xl filter saturate-75 group-hover:rotate-12 transition-transform">🌀</span>
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 bg-white/60 border border-[#D3D1CB]">
                              ANOMALOUS
                            </span>
                          </div>
                          <div>
                            <h3 className="text-lg font-serif italic font-medium">Anomalous Entity</h3>
                            <p className="text-xs text-[#555] mt-1 leading-relaxed font-light">
                              Construct your own custom existential dread scenario. A passive-aggressive smart clock? A disappointed slice of key lime pie? You decide.
                            </p>
                          </div>
                        </div>

                        <div className="text-[10px] font-mono text-red-600 uppercase tracking-wider pt-2 border-t border-black/5">
                          Create custom paradox
                        </div>
                      </button>
                    </div>

                    {/* Selection Summary or Input Block */}
                    {isCustomMode && (
                      <div className="p-6 bg-white border border-[#E0DED9] space-y-4 animate-fade-in">
                        <label className="block text-xs uppercase tracking-widest font-mono text-[#555]">
                          Define your bizarre conversational scenario
                        </label>
                        <textarea
                          id="custom-scenario-input"
                          value={customScenario}
                          onChange={(e) => setCustomScenario(e.target.value)}
                          placeholder="e.g., A sentient direct-mail catalogue that keeps trying to sell me products made of my own forgotten childhood promises."
                          rows={3}
                          className="w-full p-4 border border-[#E0DED9] bg-[#F2F1EF]/40 text-sm focus:outline-none focus:border-[#1A1A1A] font-light leading-relaxed placeholder:text-neutral-400"
                        />
                        <p className="text-[11px] text-[#777] italic font-serif">
                          Gemini will synthesize this premise into a fully interactive entity complete with unique dark humor dialogue options and statistics impacts.
                        </p>
                      </div>
                    )}

                    {/* Trigger Button */}
                    <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                      {(selectedChar || isCustomMode) && (
                        <button
                          id="start-session-btn"
                          onClick={() => startGame(selectedChar, isCustomMode)}
                          disabled={gameState.isGenerating}
                          className="w-full sm:w-64 py-4 bg-[#1A1A1A] text-white hover:bg-neutral-800 transition-colors text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2"
                        >
                          {gameState.isGenerating ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" />
                              Synthesizing Gloom...
                            </>
                          ) : (
                            <>
                              Initiate Contact
                              <ChevronRight className="w-4 h-4" />
                            </>
                          )}
                        </button>
                      )}
                      
                      {!selectedChar && !isCustomMode && (
                        <div className="text-xs text-[#777] italic font-serif text-center sm:text-left w-full py-4">
                          * Please click a consciousness target above to begin your filing.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Active Dialogue State */
                  <div id="active-game-workspace" className="flex-1 flex flex-col justify-between min-h-[500px] h-full">
                    
                    {/* Active entity info bar */}
                    <div className="flex items-center justify-between pb-4 border-b border-[#E0DED9]">
                      <div className="flex items-center gap-3">
                        <button 
                          id="back-to-menu-btn"
                          onClick={resetToMenu}
                          className="p-1.5 hover:bg-white border border-transparent hover:border-[#E0DED9] transition-all rounded"
                          title="Abandon conversation"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xl">
                              {gameState.currentCharacter?.avatar || "🌀"}
                            </span>
                            <h2 className="text-base font-serif italic font-bold">
                              {gameState.currentCharacter?.name || "Custom Entity"}
                            </h2>
                          </div>
                          <p className="text-[10px] text-[#777] font-mono tracking-tighter truncate max-w-md hidden sm:block">
                            {gameState.currentCharacter?.description || "A synthesized anomaly."}
                          </p>
                        </div>
                      </div>

                      {/* Diagnostic Alert Box */}
                      {errorMsg && (
                        <div className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-1.5 rounded flex items-center gap-2 max-w-xs md:max-w-md animate-shake">
                          <span>⚠️ Error: {errorMsg}</span>
                          <button onClick={() => startGame(selectedChar, isCustomMode)} className="underline hover:text-red-800 font-mono ml-2">Retry</button>
                        </div>
                      )}
                    </div>

                    {/* Conversation Log Space */}
                    <div id="chat-log" className="flex-1 overflow-y-auto my-6 pr-2 max-h-[380px] space-y-4 font-sans text-sm scrollbar-thin">
                      
                      {gameState.messages.map((msg, index) => {
                        const isChar = msg.sender === 'character';
                        const isSystem = msg.sender === 'system';
                        
                        return (
                          <div 
                            key={msg.id} 
                            id={`msg-${msg.id}`}
                            className={`flex flex-col ${isChar ? 'items-start' : 'items-end'} animate-fade-in`}
                          >
                            <div className="flex items-baseline gap-2 mb-1">
                              <span className="text-[10px] font-mono uppercase tracking-wider opacity-40">
                                {isChar ? (gameState.currentCharacter?.name || "Anomaly") : "You"}
                              </span>
                              <span className="text-[9px] font-mono opacity-20">{msg.timestamp}</span>
                            </div>

                            <div 
                              className={`max-w-[85%] p-4 border rounded-none ${
                                isChar 
                                  ? 'bg-white border-[#E0DED9] text-[#1A1A1A] font-serif italic text-base leading-relaxed' 
                                  : 'bg-[#1A1A1A] border-[#1A1A1A] text-white font-light text-sm'
                              }`}
                            >
                              {msg.text}
                            </div>
                          </div>
                        );
                      })}

                      {/* Random temporary system occurrences */}
                      {systemAlert && (
                        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-mono flex items-center gap-2 animate-fade-in">
                          <Activity className="w-3.5 h-3.5 animate-pulse" />
                          <span>{systemAlert}</span>
                        </div>
                      )}

                      {/* Writing indicator */}
                      {gameState.isGenerating && (
                        <div className="flex items-center gap-2 p-3 text-[#777] font-serif italic text-xs">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Preparing sarcastic retort...</span>
                        </div>
                      )}

                      <div ref={messagesEndRef} />
                    </div>

                    {/* Interactive Choices Panel */}
                    <div id="choices-panel" className="border-t border-[#E0DED9] pt-6 space-y-3">
                      
                      {!gameState.gameOver ? (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono uppercase tracking-widest text-red-600">Select Reply Protocol</span>
                            <span className="text-[10px] font-mono text-[#777]">Choose precisely, or don't. It doesn't matter.</span>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5">
                            {gameState.choices.map((choice, i) => (
                              <button
                                key={i}
                                id={`choice-${i}`}
                                onClick={() => selectChoice(choice)}
                                disabled={gameState.isGenerating}
                                className="w-full text-left p-4 border border-[#1A1A1A] text-xs uppercase tracking-wider font-medium hover:bg-[#1A1A1A] hover:text-white transition-all disabled:opacity-50 disabled:pointer-events-none group flex items-center justify-between"
                              >
                                <span className="max-w-[92%]">{choice}</span>
                                <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </button>
                            ))}

                            {gameState.choices.length === 0 && !gameState.isGenerating && (
                              <button
                                id="stuck-restart-btn"
                                onClick={() => startGame(selectedChar, isCustomMode)}
                                className="w-full text-center py-4 border border-dashed border-[#E0DED9] text-xs uppercase tracking-widest text-[#777] hover:border-[#1A1A1A] hover:text-[#1A1A1A] transition-all"
                              >
                                Conversation stalled. Reinitialize link?
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        /* Game Over Screen */
                        <div id="game-over-screen" className="p-6 bg-white border-2 border-[#1A1A1A] space-y-4 animate-scale-up">
                          <div className="flex items-center gap-2 text-red-600">
                            <Skull className="w-5 h-5" />
                            <span className="text-[11px] font-mono uppercase tracking-widest font-bold">Existential Game Over Triggered</span>
                          </div>

                          <h3 className="text-2xl font-serif italic font-semibold leading-snug">
                            Your fate has been cataloged.
                          </h3>

                          <p className="text-sm text-[#444] leading-relaxed border-l-4 border-[#1A1A1A] pl-4 italic">
                            "{gameState.gameOverReason}"
                          </p>

                          <div className="grid grid-cols-2 gap-4 py-3 text-center bg-[#F2F1EF] border border-[#E0DED9] rounded-none">
                            <div>
                              <span className="text-[10px] uppercase font-mono opacity-50 block">Dread Index</span>
                              <span className="text-lg font-mono font-bold">{gameState.stats.dread}%</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-mono opacity-50 block">Sanity Level</span>
                              <span className="text-lg font-mono font-bold">{gameState.stats.sanity}%</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-mono opacity-50 block">Absurdity Level</span>
                              <span className="text-lg font-mono font-bold">{gameState.stats.absurdity}%</span>
                            </div>
                            <div>
                              <span className="text-[10px] uppercase font-mono opacity-50 block">Social Grace</span>
                              <span className="text-lg font-mono font-bold">{gameState.stats.grace}%</span>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            <button
                              id="restart-game-btn"
                              onClick={() => startGame(selectedChar, isCustomMode)}
                              className="flex-1 py-3 bg-[#1A1A1A] text-white hover:bg-neutral-800 text-xs uppercase tracking-widest font-bold"
                            >
                              Retry Scenario
                            </button>
                            <button
                              id="obituary-menu-btn"
                              onClick={resetToMenu}
                              className="flex-1 py-3 border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white text-xs uppercase tracking-widest font-bold transition-all"
                            >
                              Exit to Selection
                            </button>
                          </div>
                        </div>
                      )}

                    </div>

                  </div>
                )}
              </>
            )}

            {/* Past History / Ledger View */}
            {activeTab === "ledger" && (
              <div id="ledger-view" className="space-y-6 animate-fade-in py-4">
                <div className="flex items-center justify-between border-b border-[#E0DED9] pb-4">
                  <div>
                    <span className="text-[11px] font-mono text-red-600 uppercase tracking-widest block mb-1">Archive of Despair</span>
                    <h2 className="text-2xl font-serif italic font-bold">Ledger of Absolute Fate</h2>
                  </div>
                  {gameState.gameHistory.length > 0 && (
                    <button
                      id="clear-ledger-btn"
                      onClick={clearLedger}
                      className="text-xs uppercase tracking-widest font-mono text-red-600 hover:underline flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Purge History
                    </button>
                  )}
                </div>

                {gameState.gameHistory.length === 0 ? (
                  <div className="text-center py-16 border border-dashed border-[#E0DED9] bg-white p-6">
                    <BookOpen className="w-8 h-8 mx-auto mb-3 opacity-30" />
                    <p className="text-sm font-serif italic text-[#777]">Your ledger is empty. No souls have dissolved under your supervision yet.</p>
                    <button 
                      onClick={() => setActiveTab("game")}
                      className="mt-4 px-4 py-2 bg-[#1A1A1A] text-white text-xs uppercase tracking-widest font-mono hover:bg-neutral-800"
                    >
                      Play Dialogue
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[420px] overflow-y-auto pr-2">
                    {gameState.gameHistory.map((item, idx) => (
                      <div key={idx} className="p-5 bg-white border border-[#E0DED9] space-y-3 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-3 text-[9px] font-mono bg-[#F2F1EF] border-l border-b border-[#E0DED9] uppercase tracking-widest text-[#555]">
                          ENTRY #{gameState.gameHistory.length - idx}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono uppercase tracking-widest opacity-40">TORMENTOR:</span>
                          <span className="text-sm font-serif italic font-bold">{item.characterName}</span>
                        </div>
                        <p className="text-xs text-[#444] leading-relaxed italic border-l-2 border-[#1A1A1A] pl-3">
                          "{item.ending}"
                        </p>
                        <div className="flex items-center gap-2 text-[10px] font-mono uppercase">
                          <span className="opacity-40">STATUS:</span>
                          <span className={item.status === 'won' ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                            {item.status === 'won' ? 'Dignified Survival' : 'Absurdly Extinguished'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Existential Metrics Panel - Right Sidebar on Desktop */}
          <div id="metrics-panel" className="w-full md:w-80 border-t md:border-t-0 md:border-l border-[#E0DED9] bg-white p-6 md:p-8 flex flex-col justify-between">
            
            {/* Live Stats Indicators */}
            <div className="space-y-8">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-red-600 block mb-1">Interactive Diagnostic</span>
                <h3 className="text-xs uppercase tracking-widest font-bold">Soul Inventory metrics</h3>
                <p className="text-[11px] text-[#777] mt-1 italic font-serif leading-relaxed">
                  Fluctuates dramatically based on conversational triggers. If any reach 100% or 0%, the reality engine terminates.
                </p>
              </div>

              <div className="space-y-5">
                {/* Stat: Existential Dread */}
                <div id="stat-dread-container" className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="opacity-60 uppercase">Existential Dread</span>
                    <span className="font-bold">{gameState.stats.dread}%</span>
                  </div>
                  <div className="h-2 bg-[#F2F1EF] border border-[#E0DED9] rounded-none overflow-hidden relative">
                    <div 
                      className="h-full bg-[#1A1A1A] transition-all duration-500 ease-out" 
                      style={{ width: `${gameState.stats.dread}%` }}
                    />
                  </div>
                  <div className="text-[9px] text-[#777] font-serif italic text-right">
                    {gameState.stats.dread < 30 ? "Ignorant bliss." : gameState.stats.dread < 70 ? "Mild existential nausea." : "Heavy Sartre energy."}
                  </div>
                </div>

                {/* Stat: Sanity Quotient */}
                <div id="stat-sanity-container" className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="opacity-60 uppercase">Sanity Quotient</span>
                    <span className="font-bold">{gameState.stats.sanity}%</span>
                  </div>
                  <div className="h-2 bg-[#F2F1EF] border border-[#E0DED9] rounded-none overflow-hidden">
                    <div 
                      className="h-full bg-red-600 transition-all duration-500 ease-out" 
                      style={{ width: `${gameState.stats.sanity}%` }}
                    />
                  </div>
                  <div className="text-[9px] text-[#777] font-serif italic text-right">
                    {gameState.stats.sanity > 70 ? "Alarmingly practical." : gameState.stats.sanity > 35 ? "Hearing slight toaster hums." : "Ready to embrace compost."}
                  </div>
                </div>

                {/* Stat: Absurdity Level */}
                <div id="stat-absurdity-container" className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="opacity-60 uppercase">Absurdity Level</span>
                    <span className="font-bold">{gameState.stats.absurdity}%</span>
                  </div>
                  <div className="h-2 bg-[#F2F1EF] border border-[#E0DED9] rounded-none overflow-hidden">
                    <div 
                      className="h-full bg-neutral-600 transition-all duration-500 ease-out" 
                      style={{ width: `${gameState.stats.absurdity}%` }}
                    />
                  </div>
                  <div className="text-[9px] text-[#777] font-serif italic text-right">
                    {gameState.stats.absurdity < 30 ? "Tragically normal." : gameState.stats.absurdity < 70 ? "Socks disappearing rapidly." : "Gravity behaves like liquid."}
                  </div>
                </div>

                {/* Stat: Social Grace */}
                <div id="stat-grace-container" className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="opacity-60 uppercase">Social Grace</span>
                    <span className="font-bold">{gameState.stats.grace}%</span>
                  </div>
                  <div className="h-2 bg-[#F2F1EF] border border-[#E0DED9] rounded-none overflow-hidden">
                    <div 
                      className="h-full bg-[#1A1A1A] transition-all duration-500 ease-out" 
                      style={{ width: `${gameState.stats.grace}%` }}
                    />
                  </div>
                  <div className="text-[9px] text-[#777] font-serif italic text-right">
                    {gameState.stats.grace > 70 ? "Impeccable posture." : gameState.stats.grace > 30 ? "Slightly clammy handshakes." : "Social exile imminent."}
                  </div>
                </div>
              </div>
            </div>

            {/* Paradox status widget */}
            <div id="paradox-widget" className="p-4 bg-[#F2F1EF] border border-[#E0DED9] mt-6 md:mt-0 shadow-sm space-y-1">
              <span className="text-[9px] uppercase font-mono opacity-50 block tracking-widest">Current Moral Paradox</span>
              <p className="text-[11px] leading-relaxed italic font-serif">
                {moralParadox}
              </p>
            </div>

          </div>

        </div>

      </main>

      {/* Footer layout matching Clean Minimalism */}
      <footer id="app-footer" className="h-20 flex flex-col sm:flex-row items-center justify-between px-6 md:px-10 border-t border-[#E0DED9] bg-white py-4 gap-2">
        <div className="flex gap-4 md:gap-12 text-[10px] uppercase tracking-widest opacity-50 font-mono">
          <span>Log-ID: {gameState.currentCharacter ? `4492-${gameState.currentCharacter.id.toUpperCase()}` : "ANOMALOUS-Ω"}</span>
          <span>Session: Eternal</span>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="w-full sm:w-40 bg-[#F2F1EF] h-2 rounded-full overflow-hidden relative">
            <div 
              className="h-full bg-[#1A1A1A] transition-all duration-1000" 
              style={{ width: `${gameState.stats.dread}%` }} 
            />
          </div>
          <span className="text-[10px] uppercase tracking-widest font-mono whitespace-nowrap">Despair Index</span>
        </div>
      </footer>

    </div>
  );
}
