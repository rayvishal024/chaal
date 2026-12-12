import type { Game, RoundInput } from "../../types/game";
import { GAME_CONFIG } from "./game.constants";

export function validateGameSetup(
     names: string[],
     totalRounds: number,
): string | null {
     if (names.length !== GAME_CONFIG.PLAYER_COUNT) {
          return "Exactly four players are required.";
     }

     const cleanedNames = names.map((name) => name.trim());

     if (cleanedNames.some((name) => !name)) {
          return "Please enter all player names.";
     }

     if (
          cleanedNames.some(
               (name) =>
                    name.length > GAME_CONFIG.MAX_PLAYER_NAME_LENGTH,
          )
     ) {
          return "Player names cannot exceed 30 characters.";
     }

     if (
          new Set(cleanedNames.map((name) => name.toLowerCase()))
               .size !== GAME_CONFIG.PLAYER_COUNT
     ) {
          return "Player names must be unique.";
     }

     if (
          !Number.isInteger(totalRounds) ||
          totalRounds < GAME_CONFIG.MIN_ROUNDS ||
          totalRounds > GAME_CONFIG.MAX_ROUNDS
     ) {
          return "Please select a valid number of rounds.";
     }

     return null;
}

export function validateRound(
     game: Game,
     inputs: RoundInput[],
): string | null {
     if (inputs.length !== GAME_CONFIG.PLAYER_COUNT) {
          return "Enter results for all four players.";
     }

     const playerIds = new Set(
          inputs.map((input) => input.playerId),
     );

     if (
          playerIds.size !== GAME_CONFIG.PLAYER_COUNT ||
          game.players.some(
               (player) => !playerIds.has(player.id),
          )
     ) {
          return "Invalid player information.";
     }

     for (const input of inputs) {
          if (
               !Number.isInteger(input.bid) ||
               input.bid < GAME_CONFIG.MIN_BID ||
               input.bid > GAME_CONFIG.MAX_BID
          ) {
               return "Each call must be between 1 and 13.";
          }

          if (
               !Number.isInteger(input.won) ||
               input.won < 0 ||
               input.won > GAME_CONFIG.TOTAL_HANDS
          ) {
               return "Hands won must be between 0 and 13.";
          }
     }

     const totalWon = inputs.reduce(
          (sum, input) => sum + input.won,
          0,
     );

     if (totalWon !== GAME_CONFIG.TOTAL_HANDS) {
          return `Total hands won must be 13. Currently ${totalWon}.`;
     }

     return null;
}