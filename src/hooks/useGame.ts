import { useCallback, useEffect, useRef, useState } from 'react';
import type { Game, RoundInput } from '../types/game';
import type { AppState } from '../types/storage';
import { createGame, addRound, updateRound, undoLastRound } from '../features/game/game.engine';
import { defaultState, loadState, saveState } from '../services/storage.service';

export function useGame() {
  const [state, setState] = useState<AppState>(defaultState);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState<string | null>(null);
  const current = useRef<AppState>(defaultState());
  const ready = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let alive = true;
    loadState().then(saved => {
      if (!alive) return;
      current.current = saved;
      setState(saved);
      ready.current = true;
    }).catch(() => {
      if (alive) setStorageError('Could not read saved games. Existing data has not been overwritten.');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; ready.current = false; };
  }, []);

  const commit = useCallback((update: (s: AppState) => AppState): Promise<void> => {
    if (!ready.current) return Promise.reject(new Error('Storage is not ready.'));
    let next: AppState;
    try { next = update(current.current); }
    catch (err) { return Promise.reject(err); }
    current.current = next;
    setState(next);
    const operation = queue.current.catch(() => undefined).then(() => saveState(next));
    queue.current = operation;
    return operation.then(() => setStorageError(null)).catch(() => {
      setStorageError('Changes could not be saved. Tap Retry save.');
      throw new Error('Unable to save changes on this device.');
    });
  }, []);

  const start = (names: string[], rounds: number) => commit(s => {
    if (s.activeGame) throw new Error('Finish or discard your current game first.');
    const game = createGame(names, rounds);
    return {
      ...s, activeGame: game,
      recentPlayers: game.players.map(p => p.name),
      preferredRounds: rounds, roundDraft: null,
    };
  });
  const draft = (bids: Record<string, number>, wins: Record<string, number>) => commit(s => {
    if (!s.activeGame) throw new Error('No active game.');
    return {
      ...s,
      roundDraft: {
        gameId: s.activeGame.id,
        roundNumber: s.activeGame.rounds.length + 1,
        bids, wins,
      },
    };
  });
  const submit = (inputs: RoundInput[]) => commit(s => {
    if (!s.activeGame) throw new Error('No active game.');
    const game = addRound(s.activeGame, inputs);
    if (game.status === 'completed') return {
      ...s, activeGame: null,
      history: [game, ...s.history.filter(g => g.id !== game.id)],
      roundDraft: null,
    };
    return { ...s, activeGame: game, roundDraft: null };
  });
  const edit = (gameId: string, roundId: string, inputs: RoundInput[]) => commit(s => {
    if (s.activeGame?.id === gameId) return {
      ...s, activeGame: updateRound(s.activeGame, roundId, inputs),
    };
    const existing = s.history.find(g => g.id === gameId);
    if (!existing) throw new Error('Game not found.');
    return {
      ...s, history: s.history.map(g => g.id === gameId ? updateRound(g, roundId, inputs) : g),
    };
  });
  const undo = () => commit(s => {
    if (!s.activeGame) throw new Error('No active game.');
    return { ...s, activeGame: undoLastRound(s.activeGame), roundDraft: null };
  });
  const discard = () => commit(s => ({ ...s, activeGame: null, roundDraft: null }));
  const remove = (id: string) => commit(s => ({ ...s, history: s.history.filter(g => g.id !== id) }));
  const replay = (game: Game) => start(game.players.map(p => p.name), game.totalRounds);
  const retry = () => commit(s => s);

  return { state, loading, storageError, start, draft, submit, edit, undo, discard, remove, replay, retry };
}

export type GameController = ReturnType<typeof useGame>;
