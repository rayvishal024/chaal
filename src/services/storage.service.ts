import { Preferences } from '@capacitor/preferences';
import type { AppState } from '../types/storage';

const KEY = 'chaal_app_state_v1';

export const defaultState = (): AppState => ({
  version: 1,
  activeGame: null,
  history: [],
  recentPlayers: [],
  preferredRounds: 5,
  roundDraft: null,
});

export async function loadState(): Promise<AppState> {
  const { value } = await Preferences.get({ key: KEY });
  if (!value) return defaultState();
  const data: unknown = JSON.parse(value);
  if (!data || typeof data !== 'object') throw new Error('Saved data is damaged.');
  const parsed = data as Partial<AppState>;
  if (
    parsed.version !== 1 ||
    !Array.isArray(parsed.history) ||
    !Array.isArray(parsed.recentPlayers) ||
    (parsed.activeGame != null &&
      (!Array.isArray(parsed.activeGame.players) || !Array.isArray(parsed.activeGame.rounds)))
  ) {
    throw new Error('Saved data has an unsupported format.');
  }
  return { ...defaultState(), ...parsed } as AppState;
}

export async function saveState(state: AppState): Promise<void> {
  await Preferences.set({ key: KEY, value: JSON.stringify(state) });
}
