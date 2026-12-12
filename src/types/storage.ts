import type { Game } from "./game";

export interface RoundDraft {
     gameId: string;
     roundNumber: number;
     bids: Record<string, number>;
     wins: Record<string, number>;
}

export interface AppState {
     version: 1;
     activeGame: Game | null;
     history: Game[];
     recentPlayers: string[];
     preferredRounds: number;
     roundDraft: RoundDraft | null;
}