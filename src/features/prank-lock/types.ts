export type PrankDifficulty = 'easy' | 'medium' | 'hard';
export type PrankDifficultyFilter = 'all' | PrankDifficulty;

export type ConcretePrankGameId =
  // Original 6 core games
  | 'blind-timer'
  | 'hold-unlock'
  | 'slippery-slider'
  | 'dodging-boss'
  | 'troll-captcha'
  | 'shaky-maze'
  // 6 Extra games (2 Easy, 2 Medium, 2 Hard)
  | 'fake-loading'
  | 'color-liar'
  | 'reverse-math'
  | 'bomb-defuse'
  | 'invisible-target'
  | 'simon-troll';

export type PrankGameId =
  | ConcretePrankGameId
  | 'random'
  | 'gauntlet'
  | 'all-games'
  | 'custom';

export type PrankTargetType = 'url' | 'text';

export interface PrankPayload {
  target: string;
  type: PrankTargetType;
  gameId: PrankGameId;
  title?: string;
  /** For 'random' mode: how many games to play (1..12) */
  count?: number;
  /** For 'random' mode: difficulty filter */
  difficulty?: PrankDifficultyFilter;
  /** For 'custom' mode: explicit ordered list of games */
  customGames?: ConcretePrankGameId[];
}

export interface PrankLockInput {
  target: string;
  type: PrankTargetType;
  gameId: PrankGameId;
  title: string;
  randomCount: number;
  randomDifficulty: PrankDifficultyFilter;
  customGames: ConcretePrankGameId[];
}

export interface MinigameProps {
  onWin: () => void;
  onFail: (reason?: string) => void;
}

export interface PrankGameMeta {
  id: ConcretePrankGameId;
  difficulty: PrankDifficulty;
  isExtra?: boolean;
}

export const PRANK_GAME_CATALOG: PrankGameMeta[] = [
  // Core 6 (always visible)
  { id: 'troll-captcha', difficulty: 'easy' },
  { id: 'shaky-maze', difficulty: 'easy' },
  { id: 'blind-timer', difficulty: 'medium' },
  { id: 'slippery-slider', difficulty: 'medium' },
  { id: 'hold-unlock', difficulty: 'hard' },
  { id: 'dodging-boss', difficulty: 'hard' },
  // Extra 6 (visible when clicking "More Games / อื่นๆ")
  { id: 'fake-loading', difficulty: 'easy', isExtra: true },
  { id: 'color-liar', difficulty: 'easy', isExtra: true },
  { id: 'reverse-math', difficulty: 'medium', isExtra: true },
  { id: 'bomb-defuse', difficulty: 'medium', isExtra: true },
  { id: 'invisible-target', difficulty: 'hard', isExtra: true },
  { id: 'simon-troll', difficulty: 'hard', isExtra: true },
];

export const CORE_PRANK_GAMES: PrankGameMeta[] = PRANK_GAME_CATALOG.filter(
  (g) => !g.isExtra
);

export const EXTRA_PRANK_GAMES: PrankGameMeta[] = PRANK_GAME_CATALOG.filter(
  (g) => g.isExtra
);

export const CONCRETE_PRANK_GAMES: ConcretePrankGameId[] =
  PRANK_GAME_CATALOG.map((g) => g.id);
