export interface GameStats {
  dread: number;      // 0 - 100
  sanity: number;     // 0 - 100
  absurdity: number;   // 0 - 100
  grace: number;      // 0 - 100
}

export interface Character {
  id: string;
  name: string;
  description: string;
  avatar: string; // Emoji or visual representation
  initialStatPrompt: string; // Special flavor for this character
  accentColor: string; // Tailwind color class e.g., 'emerald', 'amber', 'rose'
  bgGradient: string; // Tailwind bg gradient e.g., 'from-red-950/40'
}

export interface Message {
  id: string;
  sender: 'player' | 'character' | 'system';
  text: string;
  timestamp: string;
}

export interface DialogueResponse {
  characterResponse: string;
  choices: string[];
  statChanges: Partial<GameStats>;
  gameOver: boolean;
  gameOverReason?: string;
}

export interface GameState {
  currentCharacter: Character | null;
  customScenario: string | null;
  stats: GameStats;
  messages: Message[];
  choices: string[];
  isGenerating: boolean;
  gameOver: boolean;
  gameOverReason: string | null;
  gameHistory: { characterName: string; ending: string; status: 'won' | 'lost' | 'absurd' }[];
}
