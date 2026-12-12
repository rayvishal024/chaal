export interface Player {
     id: string;
     name: string;
}

export interface PlayerRound {
     playerId: string;
     bid: number;
     won: number;
     score: number;
}

export interface Round {
     id: string;
     roundNumber: number;
     results: PlayerRound[];
     completedAt: string;
}

export type GameStatus = "in_progress" | "completed";

export interface Game {
     id: string;
     totalRounds: number;
     players: Player[];
     rounds: Round[];
     status: GameStatus;
     createdAt: string;
     updatedAt: string;
     completedAt?: string;
}

export interface RoundInput {
     playerId: string;
     bid: number;
     won: number;
}

export interface LeaderboardEntry {
     playerId: string;
     name: string;
     totalScore: number;
     totalBids: number;
     totalWon: number;
     successfulRounds: number;
     rank: number;
}