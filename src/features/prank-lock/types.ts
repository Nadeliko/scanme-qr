export type ConcretePrankGameId =
  | 'blind-timer'
  | 'hold-unlock'
  | 'slippery-slider'
  | 'dodging-boss'
  | 'troll-captcha'
  | 'shaky-maze';

export type PrankGameId =
  | ConcretePrankGameId
  | 'random'
  | 'gauntlet'
  | 'all-games';

export type PrankTargetType = 'url' | 'text';

export interface PrankPayload {
  target: string;
  type: PrankTargetType;
  gameId: PrankGameId;
  title?: string;
}

export interface PrankLockInput {
  target: string;
  type: PrankTargetType;
  gameId: PrankGameId;
  title: string;
}

export interface MinigameProps {
  onWin: () => void;
  onFail: (reason?: string) => void;
}

export const CONCRETE_PRANK_GAMES: ConcretePrankGameId[] = [
  'blind-timer',
  'hold-unlock',
  'slippery-slider',
  'dodging-boss',
  'troll-captcha',
  'shaky-maze',
];
