export const GAME_CONFIG = {
     PLAYER_COUNT: 4,
     TOTAL_HANDS: 13,
     DEFAULT_ROUNDS: 5,
     MIN_ROUNDS: 1,
     MAX_ROUNDS: 100,
     MIN_BID: 1,
     MAX_BID: 13,
     MAX_PLAYER_NAME_LENGTH: 30,
} as const;

export const ROUND_OPTIONS = [3, 5, 7, 10, 15, 20];

export const PLAYER_COLORS = [
     "#C5EF85",
     "#82B5FF",
     "#F4BF75",
     "#C5A3FF",
] as const;