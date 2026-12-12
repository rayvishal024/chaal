import type {
     Game,
     Round,
     RoundInput,
} from "../../types/game";

import { calculateScore } from "./game.scoring";

import {
     validateGameSetup,
     validateRound,
} from "./game.validation";

export function createGame(
     names: string[],
     totalRounds: number,
): Game {
     const error = validateGameSetup(names, totalRounds);

     if (error) {
          throw new Error(error);
     }

     const now = new Date().toISOString();

     return {
          id: crypto.randomUUID(),
          totalRounds,
          players: names.map((name) => ({
               id: crypto.randomUUID(),
               name: name.trim(),
          })),
          rounds: [],
          status: "in_progress",
          createdAt: now,
          updatedAt: now,
     };
}

function buildRound(
     roundNumber: number,
     inputs: RoundInput[],
     id: string = crypto.randomUUID(),
): Round {
     return {
          id,
          roundNumber,
          results: inputs.map((input) => ({
               ...input,
               score: calculateScore(input.bid, input.won),
          })),
          completedAt: new Date().toISOString(),
     };
}

export function addRound(
     game: Game,
     inputs: RoundInput[],
): Game {
     if (
          game.status === "completed" ||
          game.rounds.length >= game.totalRounds
     ) {
          throw new Error("This game is already completed.");
     }

     const error = validateRound(game, inputs);

     if (error) {
          throw new Error(error);
     }

     const rounds = [
          ...game.rounds,
          buildRound(game.rounds.length + 1, inputs),
     ];

     const isCompleted = rounds.length === game.totalRounds;
     const now = new Date().toISOString();

     return {
          ...game,
          rounds,
          status: isCompleted ? "completed" : "in_progress",
          updatedAt: now,
          completedAt: isCompleted ? now : undefined,
     };
}

export function updateRound(
     game: Game,
     roundId: string,
     inputs: RoundInput[],
): Game {
     const error = validateRound(game, inputs);

     if (error) {
          throw new Error(error);
     }

     const existingRound = game.rounds.find(
          (round) => round.id === roundId,
     );

     if (!existingRound) {
          throw new Error("Round not found.");
     }

     return {
          ...game,
          rounds: game.rounds.map((round) =>
               round.id === roundId
                    ? buildRound(round.roundNumber, inputs, round.id)
                    : round,
          ),
          updatedAt: new Date().toISOString(),
     };
}

export function undoLastRound(game: Game): Game {
     if (game.rounds.length === 0) {
          throw new Error("No rounds to undo.");
     }

     return {
          ...game,
          rounds: game.rounds.slice(0, -1),
          status: "in_progress",
          completedAt: undefined,
          updatedAt: new Date().toISOString(),
     };
}

export function getGameProgress(game: Game): number {
     return (game.rounds.length / game.totalRounds) * 100;
}

export function replayGame(game: Game): Game {
     return createGame(
          game.players.map((player) => player.name),
          game.totalRounds,
     );
}