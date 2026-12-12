import type {
     Game,
     LeaderboardEntry,
} from "../../types/game";

export function calculateScore(
     bid: number,
     won: number,
): number {
     if (
          !Number.isInteger(bid) ||
          !Number.isInteger(won) ||
          bid < 1 ||
          bid > 13 ||
          won < 0 ||
          won > 13
     ) {
          throw new Error("Invalid bid or hands won.");
     }

     if (won < bid) {
          return -bid;
     }

     return (bid * 10 + (won - bid)) / 10;
}

export function formatScore(score: number): string {
     return score.toFixed(1);
}

export function formatRoundScore(score: number): string {
     return `${score > 0 ? "+" : ""}${score.toFixed(1)}`;
}

export function getLeaderboard(
     game: Game,
): LeaderboardEntry[] {
     const entries = game.players.map((player) => {
          const results = game.rounds.flatMap((round) =>
               round.results.filter(
                    (result) => result.playerId === player.id,
               ),
          );

          const totalScore =
               results.reduce(
                    (sum, result) =>
                         sum + Math.round(result.score * 10),
                    0,
               ) / 10;

          return {
               playerId: player.id,
               name: player.name,
               totalScore,
               totalBids: results.reduce(
                    (sum, result) => sum + result.bid,
                    0,
               ),
               totalWon: results.reduce(
                    (sum, result) => sum + result.won,
                    0,
               ),
               successfulRounds: results.filter(
                    (result) => result.won >= result.bid,
               ).length,
               rank: 0,
          };
     });

     entries.sort((a, b) => b.totalScore - a.totalScore);

     return entries.map((entry, index) => ({
          ...entry,
          rank:
               index > 0 &&
                    entry.totalScore === entries[index - 1].totalScore
                    ? entries.findIndex(
                         (item) => item.totalScore === entry.totalScore,
                    ) + 1
                    : index + 1,
     }));
}

export function getWinners(
     game: Game,
): LeaderboardEntry[] {
     if (game.status !== "completed") {
          return [];
     }

     return getLeaderboard(game).filter(
          (player) => player.rank === 1,
     );
}